import { isIP } from "node:net";
import { getDb } from "./db";
import { countryName } from "./countries";

/**
 * Country-level geolocation for stored player IPs.
 *
 * Lookups go to api.country.is, which returns only an ISO country code — no city,
 * ISP or other personal data. Results are cached in MongoDB so each address is
 * resolved at most once per TTL.
 */
const SUCCESS_TTL = 30 * 24 * 60 * 60 * 1000;
const FAILURE_TTL = 24 * 60 * 60 * 1000;
const MAX_LOOKUPS_PER_PAGE = 40;
const LOOKUP_TIMEOUT_MS = 4_000;
const LOOKUP_CONCURRENCY = 5;

export type IpCountry = {
  code: string;
  name: string;
};

type GeoCacheRow = {
  ip: string;
  country_code: string | null;
  resolved_at: number;
};

export async function resolveCountries(ips: string[]): Promise<Map<string, IpCountry>> {
  const unique = Array.from(
    new Set(ips.map((ip) => ip.trim()).filter((ip) => ip && isIP(ip) !== 0)),
  );
  const resolved = new Map<string, IpCountry>();
  if (unique.length === 0) {
    return resolved;
  }

  const db = await getDb();
  const now = Date.now();
  const rows = await db
    .collection("geo_cache")
    .find({ ip: { $in: unique } }, { projection: { _id: 0, ip: 1, country_code: 1, resolved_at: 1 } })
    .toArray();

  const known = new Map<string, GeoCacheRow>();
  for (const row of rows) {
    const ip = String(row.ip);
    const entry: GeoCacheRow = {
      ip,
      country_code: typeof row.country_code === "string" ? row.country_code : null,
      resolved_at: Number(row.resolved_at) || 0,
    };
    known.set(ip, entry);
    if (entry.country_code) {
      resolved.set(ip, { code: entry.country_code, name: countryName(entry.country_code) });
    }
  }

  const stale = unique.filter((ip) => {
    const entry = known.get(ip);
    if (!entry) {
      return true;
    }
    const ttl = entry.country_code ? SUCCESS_TTL : FAILURE_TTL;
    return now - entry.resolved_at > ttl;
  });

  const toLookup = stale.slice(0, MAX_LOOKUPS_PER_PAGE);
  if (toLookup.length > 0) {
    await runLimited(toLookup, LOOKUP_CONCURRENCY, async (ip) => {
      const code = await lookupCountry(ip);
      try {
        await db.collection("geo_cache").updateOne(
          { ip },
          { $set: { ip, country_code: code, resolved_at: Date.now() } },
          { upsert: true },
        );
      } catch {
        // A cache write failure must not break the page.
      }
      if (code) {
        resolved.set(ip, { code, name: countryName(code) });
      } else {
        resolved.delete(ip);
      }
    });
  }

  return resolved;
}

export type CountrySummary = {
  code: string;
  name: string;
  count: number;
  players: string[];
  lastSeen: number;
};

export type ServerGeo = {
  totalPlayers: number;
  unresolved: number;
  countries: CountrySummary[];
};

/** Distinct players ever seen with a stored IP, grouped by country. */
export async function getServerGeo(serverId: string): Promise<ServerGeo> {
  const db = await getDb();
  const rows = await db
    .collection("player_locations")
    .find(
      { server_id: serverId },
      { projection: { _id: 0, uuid: 1, name: 1, ip: 1, last_seen: 1 } },
    )
    .toArray();

  if (rows.length === 0) {
    return { totalPlayers: 0, unresolved: 0, countries: [] };
  }

  const resolved = await resolveCountries(rows.map((row) => String(row.ip ?? "")));
  const groups = new Map<
    string,
    { count: number; names: Set<string>; lastSeen: number }
  >();
  let unresolved = 0;

  for (const row of rows) {
    const geo = resolved.get(String(row.ip ?? ""));
    if (!geo) {
      unresolved += 1;
      continue;
    }
    let group = groups.get(geo.code);
    if (!group) {
      group = { count: 0, names: new Set(), lastSeen: 0 };
      groups.set(geo.code, group);
    }
    group.count += 1;
    const name = String(row.name ?? "").trim();
    if (name) {
      group.names.add(name);
    }
    group.lastSeen = Math.max(group.lastSeen, Number(row.last_seen) || 0);
  }

  const countries: CountrySummary[] = Array.from(groups.entries())
    .map(([code, group]) => ({
      code,
      name: countryName(code),
      count: group.count,
      players: Array.from(group.names).sort((a, b) => a.localeCompare(b)),
      lastSeen: group.lastSeen,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return { totalPlayers: rows.length, unresolved, countries };
}

async function lookupCountry(ip: string): Promise<string | null> {
  try {
    const response = await fetch(`https://api.country.is/${encodeURIComponent(ip)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return null;
    }
    const data = (await response.json()) as { country?: unknown };
    const code =
      typeof data.country === "string" ? data.country.trim().toUpperCase() : "";
    return /^[A-Z]{2}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

async function runLimited<T>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const item = items[index];
      index += 1;
      await task(item);
    }
  });
  await Promise.all(workers);
}

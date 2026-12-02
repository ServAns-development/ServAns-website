import { getDb } from "./db";
import { resolveCountries, type IpCountry } from "./geo";
import { countryName } from "./countries";
import { listAllServers, isOnline } from "./servers";
import { premiumStatusForUsers } from "./session";

export type OriginCountry = {
  code: string;
  name: string;
  players: number;
  ips: number;
  servers: number;
  lastSeen: number;
};

export type OriginIp = {
  ip: string;
  country: IpCountry | null;
  players: number;
  servers: number;
  lastSeen: number;
};

export type OriginServer = {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  premium: boolean;
  online: boolean;
  software: string | null;
  version: string | null;
  playersOnline: number;
  maxPlayers: number | null;
  locatedPlayers: number;
  ips: number;
  countries: OriginCountry[];
  lastSeen: number;
};

export type NetworkOrigins = {
  generatedAt: number;
  totals: {
    players: number;
    ips: number;
    countries: number;
    servers: number;
    serversWithOrigins: number;
    unresolvedIps: number;
    locations: number;
  };
  countries: OriginCountry[];
  ips: OriginIp[];
  servers: OriginServer[];
  online: {
    located: number;
    unresolved: number;
    countries: Array<{ code: string; name: string; players: number }>;
  };
};

type CountryAccumulator = {
  players: Set<string>;
  ips: Set<string>;
  servers: Set<string>;
  lastSeen: number;
};

type ServerAccumulator = {
  players: Set<string>;
  ips: Set<string>;
  countries: Map<string, Set<string>>;
  lastSeen: number;
};

/**
 * Admin-wide view of where players connect from. Uses the last stored address
 * per player per server, so it only covers servers whose owner enabled IP
 * storage. Country lookups are cached by `resolveCountries`.
 */
export async function getNetworkOrigins(): Promise<NetworkOrigins> {
  const db = await getDb();
  const [rows, onlineRows, servers] = await Promise.all([
    db
      .collection("player_locations")
      .find(
        {},
        { projection: { _id: 0, server_id: 1, uuid: 1, name: 1, ip: 1, last_seen: 1 } },
      )
      .toArray(),
    db
      .collection("online_players")
      .find(
        { ip: { $exists: true, $nin: ["", null] } },
        { projection: { _id: 0, uuid: 1, ip: 1 } },
      )
      .toArray(),
    listAllServers(),
  ]);

  const resolved = await resolveCountries([
    ...rows.map((row) => String(row.ip ?? "")),
    ...onlineRows.map((row) => String(row.ip ?? "")),
  ]);
  const premium = await premiumStatusForUsers(servers.map((server) => server.user_id));

  const globalPlayers = new Set<string>();
  const globalIps = new Set<string>();
  const countryMap = new Map<string, CountryAccumulator>();
  const ipMap = new Map<
    string,
    { players: Set<string>; servers: Set<string>; lastSeen: number }
  >();
  const serverMap = new Map<string, ServerAccumulator>();

  for (const row of rows) {
    const ip = String(row.ip ?? "").trim();
    if (!ip) {
      continue;
    }
    const uuid = String(row.uuid ?? "");
    const serverId = String(row.server_id ?? "");
    const lastSeen = Number(row.last_seen) || 0;
    const geo = resolved.get(ip) ?? null;

    globalIps.add(ip);
    if (uuid) {
      globalPlayers.add(uuid);
    }

    let ipEntry = ipMap.get(ip);
    if (!ipEntry) {
      ipEntry = { players: new Set(), servers: new Set(), lastSeen: 0 };
      ipMap.set(ip, ipEntry);
    }
    if (uuid) ipEntry.players.add(uuid);
    if (serverId) ipEntry.servers.add(serverId);
    ipEntry.lastSeen = Math.max(ipEntry.lastSeen, lastSeen);

    if (geo) {
      let country = countryMap.get(geo.code);
      if (!country) {
        country = { players: new Set(), ips: new Set(), servers: new Set(), lastSeen: 0 };
        countryMap.set(geo.code, country);
      }
      if (uuid) country.players.add(uuid);
      country.ips.add(ip);
      if (serverId) country.servers.add(serverId);
      country.lastSeen = Math.max(country.lastSeen, lastSeen);
    }

    if (serverId) {
      let server = serverMap.get(serverId);
      if (!server) {
        server = { players: new Set(), ips: new Set(), countries: new Map(), lastSeen: 0 };
        serverMap.set(serverId, server);
      }
      if (uuid) server.players.add(uuid);
      server.ips.add(ip);
      if (geo) {
        let group = server.countries.get(geo.code);
        if (!group) {
          group = new Set();
          server.countries.set(geo.code, group);
        }
        if (uuid) group.add(uuid);
      }
      server.lastSeen = Math.max(server.lastSeen, lastSeen);
    }
  }

  const countries: OriginCountry[] = Array.from(countryMap.entries())
    .map(([code, country]) => ({
      code,
      name: countryName(code),
      players: country.players.size,
      ips: country.ips.size,
      servers: country.servers.size,
      lastSeen: country.lastSeen,
    }))
    .sort((a, b) => b.players - a.players || b.ips - a.ips || a.name.localeCompare(b.name));

  const ips: OriginIp[] = Array.from(ipMap.entries())
    .map(([ip, entry]) => ({
      ip,
      country: resolved.get(ip) ?? null,
      players: entry.players.size,
      servers: entry.servers.size,
      lastSeen: entry.lastSeen,
    }))
    .sort(
      (a, b) =>
        b.players - a.players ||
        b.servers - a.servers ||
        b.lastSeen - a.lastSeen ||
        a.ip.localeCompare(b.ip),
    )
    .slice(0, 30);

  const originServers: OriginServer[] = servers
    .map((server) => {
      const aggregate = serverMap.get(server.id);
      const serverCountries: OriginCountry[] = aggregate
        ? Array.from(aggregate.countries.entries())
            .map(([code, players]) => ({
              code,
              name: countryName(code),
              players: players.size,
              ips: 0,
              servers: 1,
              lastSeen: 0,
            }))
            .sort((a, b) => b.players - a.players || a.name.localeCompare(b.name))
        : [];
      return {
        id: server.id,
        name: server.name,
        ownerName: server.owner_name,
        ownerEmail: server.owner_email,
        premium: premium.get(server.user_id) ?? false,
        online: isOnline(server),
        software: server.software,
        version: server.version,
        playersOnline: Number(server.last_players) || 0,
        maxPlayers: server.max_players,
        locatedPlayers: aggregate?.players.size ?? 0,
        ips: aggregate?.ips.size ?? 0,
        countries: serverCountries,
        lastSeen: aggregate?.lastSeen ?? 0,
      };
    })
    .sort(
      (a, b) =>
        b.locatedPlayers - a.locatedPlayers ||
        b.ips - a.ips ||
        b.lastSeen - a.lastSeen ||
        a.name.localeCompare(b.name),
    );

  const onlineCountries = new Map<string, number>();
  let onlineLocated = 0;
  let onlineUnresolved = 0;
  for (const row of onlineRows) {
    const ip = String(row.ip ?? "");
    const geo = resolved.get(ip);
    if (!geo) {
      onlineUnresolved += 1;
      continue;
    }
    onlineLocated += 1;
    onlineCountries.set(geo.code, (onlineCountries.get(geo.code) ?? 0) + 1);
  }

  const unresolvedIps = Array.from(globalIps).filter((ip) => !resolved.has(ip)).length;

  return {
    generatedAt: Date.now(),
    totals: {
      players: globalPlayers.size,
      ips: globalIps.size,
      countries: countries.length,
      servers: servers.length,
      serversWithOrigins: serverMap.size,
      unresolvedIps,
      locations: rows.length,
    },
    countries,
    ips,
    servers: originServers,
    online: {
      located: onlineLocated,
      unresolved: onlineUnresolved,
      countries: Array.from(onlineCountries.entries())
        .map(([code, players]) => ({
          code,
          name: countryName(code),
          players,
        }))
        .sort((a, b) => b.players - a.players || a.name.localeCompare(b.name)),
    },
  };
}

export type ServerOrigins = {
  countries: OriginCountry[];
  ips: OriginIp[];
  locatedPlayers: number;
  distinctIps: number;
  unresolvedIps: number;
  lastSeen: number;
};

/** Origins for a single server, used on the admin server detail page. */
export async function getServerOrigins(serverId: string): Promise<ServerOrigins> {
  const db = await getDb();
  const rows = await db
    .collection("player_locations")
    .find(
      { server_id: serverId },
      { projection: { _id: 0, uuid: 1, ip: 1, last_seen: 1 } },
    )
    .toArray();

  const resolved = await resolveCountries(rows.map((row) => String(row.ip ?? "")));
  const globalPlayers = new Set<string>();
  const globalIps = new Set<string>();
  const countryMap = new Map<string, CountryAccumulator>();
  const ipMap = new Map<string, { players: Set<string>; lastSeen: number }>();
  let lastSeen = 0;

  for (const row of rows) {
    const ip = String(row.ip ?? "").trim();
    if (!ip) {
      continue;
    }
    const uuid = String(row.uuid ?? "");
    const seen = Number(row.last_seen) || 0;
    const geo = resolved.get(ip) ?? null;
    globalIps.add(ip);
    if (uuid) {
      globalPlayers.add(uuid);
    }
    lastSeen = Math.max(lastSeen, seen);

    let entry = ipMap.get(ip);
    if (!entry) {
      entry = { players: new Set(), lastSeen: 0 };
      ipMap.set(ip, entry);
    }
    if (uuid) entry.players.add(uuid);
    entry.lastSeen = Math.max(entry.lastSeen, seen);

    if (geo) {
      let country = countryMap.get(geo.code);
      if (!country) {
        country = { players: new Set(), ips: new Set(), servers: new Set(), lastSeen: 0 };
        countryMap.set(geo.code, country);
      }
      if (uuid) country.players.add(uuid);
      country.ips.add(ip);
      country.servers.add(serverId);
      country.lastSeen = Math.max(country.lastSeen, seen);
    }
  }

  const countries: OriginCountry[] = Array.from(countryMap.entries())
    .map(([code, country]) => ({
      code,
      name: countryName(code),
      players: country.players.size,
      ips: country.ips.size,
      servers: country.servers.size,
      lastSeen: country.lastSeen,
    }))
    .sort((a, b) => b.players - a.players || a.name.localeCompare(b.name));

  const ips: OriginIp[] = Array.from(ipMap.entries())
    .map(([ip, entry]) => ({
      ip,
      country: resolved.get(ip) ?? null,
      players: entry.players.size,
      servers: 1,
      lastSeen: entry.lastSeen,
    }))
    .sort((a, b) => b.players - a.players || b.lastSeen - a.lastSeen)
    .slice(0, 10);

  return {
    countries: countries.slice(0, 10),
    ips,
    locatedPlayers: globalPlayers.size,
    distinctIps: globalIps.size,
    unresolvedIps: Array.from(globalIps).filter((ip) => !resolved.has(ip)).length,
    lastSeen,
  };
}

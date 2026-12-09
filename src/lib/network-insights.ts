import { getDb } from "./db";
import { resolveCountries, type IpCountry } from "./geo";
import { countryName } from "./countries";
import { listAllServers, isOnline } from "./servers";
import { premiumStatusForUsers } from "./session";

export type ServerLocationCountry = {
  code: string;
  name: string;
  servers: number;
  online: number;
  lastSeen: number;
};

export type ServerLocation = {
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
  hostIp: string | null;
  country: IpCountry | null;
  lastSeen: number;
};

export type NetworkServerLocations = {
  generatedAt: number;
  totals: {
    servers: number;
    online: number;
    located: number;
    unlocated: number;
    countries: number;
    onlineLocated: number;
    onlineUnlocated: number;
  };
  countries: ServerLocationCountry[];
  servers: ServerLocation[];
};

/**
 * Admin-wide view of where the reporting servers themselves are hosted.
 *
 * The plugin uploads from the machine that runs the Minecraft server, so the
 * ingest route stores that request address on the server record. We resolve it
 * to a country here, which means the map is about hosts, not players.
 */
export async function getNetworkServerLocations(): Promise<NetworkServerLocations> {
  const servers = await listAllServers();
  const premium = await premiumStatusForUsers(servers.map((server) => server.user_id));
  const resolved = await resolveCountries(servers.map((server) => server.host_ip ?? ""));

  const countryMap = new Map<
    string,
    { servers: number; online: number; lastSeen: number }
  >();

  const locations: ServerLocation[] = servers.map((server) => {
    const online = isOnline(server);
    const lastSeen = Number(server.last_seen_at) || 0;
    const hostIp = server.host_ip;
    const country = hostIp ? resolved.get(hostIp) ?? null : null;

    if (country) {
      let group = countryMap.get(country.code);
      if (!group) {
        group = { servers: 0, online: 0, lastSeen: 0 };
        countryMap.set(country.code, group);
      }
      group.servers += 1;
      if (online) group.online += 1;
      group.lastSeen = Math.max(group.lastSeen, lastSeen);
    }

    return {
      id: server.id,
      name: server.name,
      ownerName: server.owner_name,
      ownerEmail: server.owner_email,
      premium: premium.get(server.user_id) ?? false,
      online,
      software: server.software,
      version: server.version,
      playersOnline: Number(server.last_players) || 0,
      maxPlayers: server.max_players,
      hostIp,
      country,
      lastSeen,
    };
  });

  const countries: ServerLocationCountry[] = Array.from(countryMap.entries())
    .map(([code, group]) => ({
      code,
      name: countryName(code),
      servers: group.servers,
      online: group.online,
      lastSeen: group.lastSeen,
    }))
    .sort(
      (a, b) =>
        b.servers - a.servers || b.online - a.online || a.name.localeCompare(b.name),
    );

  locations.sort((a, b) => {
    const aCountry = a.country?.name ?? "\uffff";
    const bCountry = b.country?.name ?? "\uffff";
    return (
      aCountry.localeCompare(bCountry) ||
      Number(b.online) - Number(a.online) ||
      a.name.localeCompare(b.name)
    );
  });

  const online = locations.filter((location) => location.online);
  const located = locations.filter((location) => location.country).length;

  return {
    generatedAt: Date.now(),
    totals: {
      servers: locations.length,
      online: online.length,
      located,
      unlocated: locations.length - located,
      countries: countries.length,
      onlineLocated: online.filter((location) => location.country).length,
      onlineUnlocated: online.filter((location) => !location.country).length,
    },
    countries,
    servers: locations,
  };
}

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

type CountryAccumulator = {
  players: Set<string>;
  ips: Set<string>;
  servers: Set<string>;
  lastSeen: number;
};

export type ServerOrigins = {
  countries: OriginCountry[];
  ips: OriginIp[];
  locatedPlayers: number;
  distinctIps: number;
  unresolvedIps: number;
  lastSeen: number;
};

/** Player origins for a single server, used on the admin server detail page. */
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
    countries,
    ips,
    locatedPlayers: globalPlayers.size,
    distinctIps: globalIps.size,
    unresolvedIps: Array.from(globalIps).filter((ip) => !resolved.has(ip)).length,
    lastSeen,
  };
}

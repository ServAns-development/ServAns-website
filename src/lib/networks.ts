import type { AnyBulkWriteOperation, Document } from "mongodb";
import { getDb, isDuplicateKeyError } from "./db";
import {
  generateNetworkKey,
  hashServerKey,
  keyDisplayPrefix,
  newId,
} from "./keys";
import {
  findNetworkById,
  isNetworkActive,
  isNetworkOnline,
  toNetwork,
  type NetworkRecord,
} from "./network-membership";
import type {
  NetworkIngestPayload,
  NetworkOnlinePlayer,
  NetworkProxyServer,
} from "./network-validate";
import {
  findUserById,
  isAdmin,
  isPremium,
  networkLimit,
  type SessionUser,
} from "./session";
import {
  listAccessibleServers,
  listAllUsers,
  listServersByNetwork,
  type ServerRecord,
} from "./servers";

export type NetworkPlayerRow = NetworkOnlinePlayer & {
  ip: string | null;
  updated_at: number;
};

export type NetworkProxyServerRow = NetworkProxyServer & {
  updated_at: number;
};

export type NetworkServerView = {
  id: string;
  name: string;
  accessible: boolean;
  serverName: string | null;
  online: boolean;
  players: number | null;
  proxyPlayers: number | null;
  maxPlayers: number | null;
  tps1: number | null;
  mspt: number | null;
  software: string | null;
  version: string | null;
  lastSeenAt: number | null;
  ownerId: string;
};

export type NetworkAltGroup = {
  ip: string;
  players: Array<{ uuid: string; name: string; server: string }>;
};

export type NetworkOverview = {
  network: NetworkRecord;
  active: boolean;
  proxyOnline: boolean;
  linkedServers: NetworkServerView[];
  unlinkedServers: NetworkProxyServerRow[];
  players: NetworkPlayerRow[];
  altGroups: NetworkAltGroup[];
  onlinePlayerCount: number;
  linkedServerCount: number;
  linkedServersOnline: number;
  linkedPlayers: number;
  avgTps: number | null;
};

export class NetworkLimitError extends Error {
  constructor(public readonly limit: number) {
    super(
      `The free plan supports ${limit} network. Upgrade to Premium for unlimited networks.`,
    );
    this.name = "NetworkLimitError";
  }
}

export async function countNetworks(userId: string): Promise<number> {
  const db = await getDb();
  return db.collection("networks").countDocuments({ user_id: userId });
}

export async function listOwnedNetworks(userId: string): Promise<NetworkRecord[]> {
  const db = await getDb();
  const rows = await db
    .collection("networks")
    .find({ user_id: userId })
    .sort({ created_at: 1, id: 1 })
    .toArray();
  return rows
    .map((row) => toNetwork(row as Record<string, unknown>))
    .filter((network): network is NetworkRecord => network !== null);
}

/** Networks the account owns; staff can see every network on the instance. */
export async function listAccessibleNetworks(
  user: SessionUser,
): Promise<NetworkRecord[]> {
  if (isAdmin(user)) {
    const db = await getDb();
    const rows = await db
      .collection("networks")
      .find({})
      .sort({ created_at: 1, id: 1 })
      .toArray();
    return rows
      .map((row) => toNetwork(row as Record<string, unknown>))
      .filter((network): network is NetworkRecord => network !== null);
  }
  return listOwnedNetworks(user.id);
}

export async function getNetworkForUser(
  id: string,
  user: SessionUser,
): Promise<NetworkRecord | null> {
  const network = await findNetworkById(id);
  if (!network) {
    return null;
  }
  if (network.user_id !== user.id && !isAdmin(user)) {
    return null;
  }
  return network;
}

/** Owner or admin only, mirroring getManagedServer(). */
export async function getManagedNetwork(
  id: string,
  user: SessionUser,
): Promise<NetworkRecord | null> {
  const network = await findNetworkById(id);
  if (!network) {
    return null;
  }
  if (network.user_id !== user.id && !isAdmin(user)) {
    return null;
  }
  return network;
}

export async function createNetwork(
  user: SessionUser,
  name: string,
): Promise<{ network: NetworkRecord; key: string }> {
  const safeName = name.trim().slice(0, 80) || "My Network";
  const count = await countNetworks(user.id);
  const limit = networkLimit(user);
  if (Number.isFinite(limit) && count >= limit) {
    throw new NetworkLimitError(limit);
  }

  const key = generateNetworkKey();
  const id = newId();
  const db = await getDb();
  await db.collection("networks").insertOne({
    id,
    user_id: user.id,
    name: safeName,
    key_hash: hashServerKey(key),
    key_prefix: keyDisplayPrefix(key),
    created_at: Date.now(),
    last_seen_at: null,
    host_ip: null,
    software: null,
    version: null,
    proxy_name: null,
    max_players: null,
    last_players: null,
  });
  const network = await findNetworkById(id);
  if (!network) {
    throw new Error("Network was created but could not be loaded");
  }
  return { network, key };
}

export async function renameNetwork(
  id: string,
  user: SessionUser,
  name: string,
): Promise<NetworkRecord | null> {
  const network = await getManagedNetwork(id, user);
  if (!network) {
    return null;
  }
  const safeName = name.trim().slice(0, 80);
  if (!safeName) {
    return null;
  }
  const db = await getDb();
  await db.collection("networks").updateOne({ id }, { $set: { name: safeName } });
  return findNetworkById(id);
}

export async function rotateNetworkKey(
  id: string,
  user: SessionUser,
): Promise<{ network: NetworkRecord; key: string } | null> {
  const network = await getManagedNetwork(id, user);
  if (!network) {
    return null;
  }
  const key = generateNetworkKey();
  const db = await getDb();
  await db
    .collection("networks")
    .updateOne(
      { id },
      { $set: { key_hash: hashServerKey(key), key_prefix: keyDisplayPrefix(key) } },
    );
  const updated = await findNetworkById(id);
  return updated ? { network: updated, key } : null;
}

export async function deleteNetwork(
  id: string,
  user: SessionUser,
): Promise<boolean> {
  const network = await getManagedNetwork(id, user);
  if (!network) {
    return false;
  }
  const db = await getDb();
  await Promise.all([
    db.collection("networks").deleteOne({ id }),
    db.collection("network_players").deleteMany({ network_id: id }),
    db.collection("network_servers").deleteMany({ network_id: id }),
    db.collection("servers").updateMany(
      { network_id: id },
      { $unset: { network_id: "", network_server_name: "", network_joined_at: "" } },
    ),
  ]);
  return true;
}

export function publicNetwork(network: NetworkRecord, active: boolean) {
  return {
    id: network.id,
    name: network.name,
    keyPrefix: network.key_prefix,
    createdAt: network.created_at,
    lastSeenAt: network.last_seen_at,
    software: network.software,
    version: network.version,
    proxyName: network.proxy_name,
    maxPlayers: network.max_players,
    players: network.last_players,
    online: isNetworkOnline(network),
    active,
  };
}

/**
 * Stores one proxy heartbeat. The proxy is the authority for network-wide
 * player counts and for which backend each player is connected to. IP
 * addresses are only kept when the player's current backend has opted in to
 * IP storage, mirroring the per-server privacy rule.
 */
export async function recordNetworkIngest(
  network: NetworkRecord,
  payload: NetworkIngestPayload,
  hostIp: string | null = null,
): Promise<void> {
  const db = await getDb();
  // Heartbeat freshness is judged by the dashboard clock so a proxy whose
  // clock runs behind never looks permanently offline.
  const now = Date.now();
  const update: Record<string, unknown> = {
    last_seen_at: now,
    last_players: payload.players,
    software: payload.software,
    version: payload.version,
    proxy_name: payload.proxyName,
  };
  if (hostIp) {
    update.host_ip = hostIp;
  }
  if (payload.maxPlayers > 0) {
    update.max_players = payload.maxPlayers;
  }
  await db.collection("networks").updateOne({ id: network.id }, { $set: update });

  const linked = await listServersByNetwork(network.id);
  const namesByServer = new Map<string, ServerRecord>();
  for (const server of linked) {
    for (const candidate of serverNames(server)) {
      if (!namesByServer.has(candidate)) {
        namesByServer.set(candidate, server);
      }
    }
  }
  const storeIpsByServer = new Map(
    linked.map((server) => [server.id, server.settings.privacy.storeIps]),
  );

  // Proxy server list, supplemented by any player's reported server so a
  // server never disappears from the table just because the proxy omitted it.
  const proxyServers = new Map<string, NetworkProxyServer>();
  for (const entry of payload.servers) {
    if (!entry.name) continue;
    const existing = proxyServers.get(entry.name);
    proxyServers.set(entry.name, {
      name: entry.name,
      players: Math.max(existing?.players ?? 0, entry.players),
    });
  }
  const counts = new Map<string, number>();
  for (const player of payload.online) {
    if (!player.server) continue;
    counts.set(player.server, (counts.get(player.server) ?? 0) + 1);
  }
  for (const [name, players] of counts) {
    if (!proxyServers.has(name)) {
      proxyServers.set(name, { name, players });
    }
  }

  const players: NetworkPlayerRow[] = [];
  const seenUuids = new Set<string>();
  for (const player of payload.online) {
    if (!player.uuid || seenUuids.has(player.uuid)) continue;
    seenUuids.add(player.uuid);
    const matched = player.server
      ? namesByServer.get(normalizeName(player.server))
      : undefined;
    const canStoreIp = matched ? storeIpsByServer.get(matched.id) === true : false;
    players.push({
      uuid: player.uuid,
      name: player.name,
      server: player.server,
      ping: player.ping,
      ip: canStoreIp ? player.ip : null,
      updated_at: now,
    });
  }

  await Promise.all([
    replaceNetworkRows(
      "network_players",
      network.id,
      "uuid",
      players,
      (player) => player.uuid,
      (player) => ({
        name: player.name,
        server: player.server,
        ping: player.ping,
        ...(player.ip ? { ip: player.ip } : {}),
        updated_at: now,
      }),
    ),
    replaceNetworkRows(
      "network_servers",
      network.id,
      "name",
      Array.from(proxyServers.values()),
      (server) => server.name,
      (server) => ({ players: server.players, updated_at: now }),
    ),
  ]);
}

async function replaceNetworkRows<T>(
  collectionName: "network_players" | "network_servers",
  networkId: string,
  keyField: "uuid" | "name",
  items: T[],
  keyOf: (item: T) => string,
  toDocument: (item: T) => Document,
): Promise<void> {
  const db = await getDb();
  const documents = new Map<string, Document>();
  for (const item of items) {
    const key = keyOf(item);
    if (key && !documents.has(key)) {
      documents.set(key, toDocument(item));
    }
  }
  if (documents.size > 0) {
    const operations: AnyBulkWriteOperation<Document>[] = Array.from(
      documents,
      ([key, document]) => ({
        updateOne: {
          filter: { network_id: networkId, [keyField]: key },
          update: { $set: { ...document, [keyField]: key } },
          upsert: true,
        },
      }),
    );
    for (let attempt = 1; ; attempt += 1) {
      try {
        await db.collection(collectionName).bulkWrite(operations, { ordered: false });
        break;
      } catch (error) {
        if (!isDuplicateKeyWrite(error) || attempt >= 3) {
          throw error;
        }
      }
    }
  }
  const stale =
    documents.size > 0
      ? { network_id: networkId, [keyField]: { $nin: Array.from(documents.keys()) } }
      : { network_id: networkId };
  await db.collection(collectionName).deleteMany(stale);
}

function isDuplicateKeyWrite(error: unknown): boolean {
  if (isDuplicateKeyError(error)) {
    return true;
  }
  if (!error || typeof error !== "object") {
    return false;
  }
  const candidate = error as { writeErrors?: Array<{ code?: unknown }> };
  return (
    Array.isArray(candidate.writeErrors) &&
    candidate.writeErrors.some((entry) => entry?.code === 11000)
  );
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase();
}

/** Every name a proxy might use for a backend server. */
function serverNames(server: ServerRecord): string[] {
  const names = [
    server.network_server_name,
    server.local_name,
    server.local_id,
    server.name,
    server.id,
  ];
  const unique = new Set<string>();
  for (const name of names) {
    if (typeof name === "string" && name.trim()) {
      unique.add(normalizeName(name));
    }
  }
  return Array.from(unique);
}

export async function getNetworkOverview(
  network: NetworkRecord,
  user: SessionUser,
): Promise<NetworkOverview> {
  const db = await getDb();
  const [active, linked, proxyServers, players, accessible] = await Promise.all([
    isNetworkActive(network),
    listServersByNetwork(network.id),
    db
      .collection("network_servers")
      .find({ network_id: network.id }, { projection: { _id: 0, name: 1, players: 1, updated_at: 1 } })
      .sort({ name: 1 })
      .collation({ locale: "en", strength: 2 })
      .toArray(),
    db
      .collection("network_players")
      .find(
        { network_id: network.id },
        { projection: { _id: 0, uuid: 1, name: 1, server: 1, ping: 1, ip: 1, updated_at: 1 } },
      )
      .sort({ name: 1 })
      .collation({ locale: "en", strength: 2 })
      .toArray(),
    listAccessibleServers(user),
  ]);

  const accessibleIds = new Set(accessible.map((server) => server.id));
  const proxyServerRows: NetworkProxyServerRow[] = proxyServers.map((row) => ({
    name: String(row.name),
    players: Number(row.players) || 0,
    updated_at: Number(row.updated_at) || 0,
  }));
  const proxyByName = new Map(
    proxyServerRows.map((row) => [normalizeName(row.name), row]),
  );
  const matchedProxyNames = new Set<string>();

  const linkedServers: NetworkServerView[] = linked.map((server) => {
    const proxyMatch = serverNames(server)
      .map((name) => proxyByName.get(name))
      .find((entry) => entry !== undefined);
    if (proxyMatch) {
      matchedProxyNames.add(normalizeName(proxyMatch.name));
    }
    return {
      id: server.id,
      name: server.name,
      accessible: accessibleIds.has(server.id),
      serverName: server.network_server_name ?? server.local_name,
      online: isOnlineServer(server),
      players: server.last_players,
      proxyPlayers: proxyMatch?.players ?? null,
      maxPlayers: server.max_players,
      tps1: server.last_tps1,
      mspt: server.last_mspt,
      software: server.software,
      version: server.version,
      lastSeenAt: server.last_seen_at,
      ownerId: server.user_id,
    };
  });

  const unlinkedServers = proxyServerRows.filter(
    (server) => !matchedProxyNames.has(normalizeName(server.name)),
  );

  const playerRows: NetworkPlayerRow[] = players.map((row) => ({
    uuid: String(row.uuid),
    name: String(row.name ?? "unknown"),
    server: String(row.server ?? ""),
    ping: Number(row.ping) || 0,
    ip: typeof row.ip === "string" && row.ip ? row.ip : null,
    updated_at: Number(row.updated_at) || 0,
  }));

  const ipGroups = new Map<string, NetworkPlayerRow[]>();
  for (const player of playerRows) {
    if (!player.ip) continue;
    const group = ipGroups.get(player.ip) ?? [];
    group.push(player);
    ipGroups.set(player.ip, group);
  }
  const altGroups: NetworkAltGroup[] = Array.from(ipGroups.entries())
    .filter(([, group]) => new Set(group.map((player) => player.uuid)).size > 1)
    .map(([ip, group]) => ({
      ip,
      players: group.map((player) => ({
        uuid: player.uuid,
        name: player.name,
        server: player.server,
      })),
    }));

  const proxyOnline = isNetworkOnline(network);
  const onlineLinked = linkedServers.filter((server) => server.online);
  const tpsValues = onlineLinked
    .map((server) => server.tps1)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  const linkedPlayers = onlineLinked.reduce(
    (total, server) => total + (server.players ?? 0),
    0,
  );

  return {
    network,
    active,
    proxyOnline,
    linkedServers,
    unlinkedServers,
    players: playerRows,
    altGroups,
    onlinePlayerCount: proxyOnline ? network.last_players ?? playerRows.length : 0,
    linkedServerCount: linkedServers.length,
    linkedServersOnline: onlineLinked.length,
    linkedPlayers,
    avgTps: tpsValues.length
      ? tpsValues.reduce((total, value) => total + value, 0) / tpsValues.length
      : null,
  };
}

function isOnlineServer(server: Pick<ServerRecord, "last_seen_at">): boolean {
  return Boolean(server.last_seen_at && Date.now() - server.last_seen_at < 120_000);
}

export type AdminNetworkRow = NetworkRecord & {
  owner_email: string;
  owner_name: string;
  active: boolean;
  proxy_online: boolean;
  server_count: number;
  online_server_count: number;
  linked_players: number;
};

/**
 * Every network on the instance with owner and linked-backend totals, for the
 * admin network list. Mirrors listAllServers() so both admin sections read the
 * same way while keeping network-specific columns.
 */
export async function listAllNetworks(): Promise<AdminNetworkRow[]> {
  const db = await getDb();
  const cutoff = Date.now() - 120_000;
  const [rows, users, stats] = await Promise.all([
    db.collection("networks").find({}).sort({ created_at: 1, id: 1 }).toArray(),
    listAllUsers(),
    db
      .collection("servers")
      .aggregate([
        { $match: { network_id: { $type: "string" } } },
        {
          $group: {
            _id: "$network_id",
            servers: { $sum: 1 },
            online: {
              $sum: { $cond: [{ $gte: ["$last_seen_at", cutoff] }, 1, 0] },
            },
            players: {
              $sum: {
                $cond: [
                  { $gte: ["$last_seen_at", cutoff] },
                  { $ifNull: ["$last_players", 0] },
                  0,
                ],
              },
            },
          },
        },
      ])
      .toArray(),
  ]);

  const owners = new Map(users.map((entry) => [entry.id, entry]));
  const statsByNetwork = new Map(
    stats.map((row) => [
      String(row._id),
      {
        servers: Number(row.servers) || 0,
        online: Number(row.online) || 0,
        players: Number(row.players) || 0,
      },
    ]),
  );
  const networks = rows
    .map((row) => toNetwork(row as Record<string, unknown>))
    .filter((network): network is NetworkRecord => network !== null);

  return Promise.all(
    networks.map(async (network) => {
      const owner = owners.get(network.user_id);
      const counts = statsByNetwork.get(network.id);
      return {
        ...network,
        owner_email: owner?.email ?? "Unknown account",
        owner_name: owner?.name ?? "Unknown account",
        active: await isNetworkActive(network),
        proxy_online: isNetworkOnline(network),
        server_count: counts?.servers ?? 0,
        online_server_count: counts?.online ?? 0,
        linked_players: counts?.players ?? 0,
      };
    }),
  );
}

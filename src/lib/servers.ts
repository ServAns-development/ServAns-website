import type { AnyBulkWriteOperation, Collection, Db, Document } from "mongodb";
import { getDb } from "./db";
import { dayKey } from "./player-insights";
import { processSampleAlerts } from "./alerts";
import { generateServerKey, hashServerKey, keyDisplayPrefix, newId } from "./keys";
import { findNetworkByKey, isNetworkActive } from "./network-membership";
import {
  findUserById,
  inviteLimit,
  PLAN_INVITE_LIMIT,
  PLAN_SERVER_LIMIT,
  isAdmin,
  isPremium,
  type SessionUser,
} from "./session";
import {
  DEFAULT_SERVER_SHARE_SECTIONS,
  getServerAccess,
  normalizeServerSections,
  normalizeServerShares,
  type ServerAccess,
  type ServerSection,
  type ServerShare,
} from "./server-access";
import {
  DEFAULT_SERVER_SETTINGS,
  normalizeServerSettings,
  type ServerSettings,
} from "./settings";

export type ServerRecord = {
  id: string;
  user_id: string;
  name: string;
  shares: ServerShare[];
  key_prefix: string;
  created_at: number;
  /** Network this server joined by presenting a network key, or null. */
  network_id: string | null;
  /** Name the backend uses in the proxy's server list. */
  network_server_name: string | null;
  /** Local id and name last reported by the backend plugin. */
  local_id: string | null;
  local_name: string | null;
  last_seen_at: number | null;
  /** Public address the plugin last uploaded from, used to locate the host. */
  host_ip: string | null;
  software: string | null;
  version: string | null;
  max_players: number | null;
  last_players: number | null;
  last_tps1: number | null;
  last_tps5: number | null;
  last_tps15: number | null;
  last_mspt: number | null;
  last_ram_used: number | null;
  last_ram_max: number | null;
  last_cpu: number | null;
  last_uptime: number | null;
  last_disk_used: number | null;
  last_disk_total: number | null;
  settings: ServerSettings;
};

export type WorldRecord = {
  world: string;
  chunks: number;
  entities: number;
  players: number;
  /** Per-world tick time in milliseconds, or 0 when the software does not expose it. */
  mspt: number;
  /** In-game time of day in ticks (0 to 24000). */
  time: number;
};

export type PluginRecord = {
  name: string;
  version: string;
  /**
   * The plugin.yml api-version. Empty when the plugin does not declare one,
   * null when an older ServAns plugin did not report this field at all.
   */
  apiVersion: string | null;
  website: string;
  author: string;
  description: string;
};

export type OnlinePlayerRecord = {
  uuid: string;
  name: string;
  world: string;
  ping: number;
  /** Raw address, only stored when the server enables privacy.storeIps. */
  ip: string | null;
};

export type HistoryPoint = {
  ts: number;
  players: number;
  tps1: number;
  mspt: number;
  ramUsed: number;
  cpu: number;
  diskUsed: number;
  diskTotal: number;
};

export type RangeKey = "1h" | "24h" | "7d";

const RANGES: Record<RangeKey, { ms: number; bucket: number }> = {
  "1h": { ms: 60 * 60 * 1000, bucket: 60 * 1000 },
  "24h": { ms: 24 * 60 * 60 * 1000, bucket: 5 * 60 * 1000 },
  "7d": { ms: 7 * 24 * 60 * 60 * 1000, bucket: 30 * 60 * 1000 },
};

export function isRange(value: string | undefined): value is RangeKey {
  return value === "1h" || value === "24h" || value === "7d";
}

function toServer(doc: Record<string, unknown> | null | undefined): ServerRecord | null {
  if (!doc) {
    return null;
  }
  const { _id: _ignored, ...rest } = doc;
  return {
    ...(rest as unknown as ServerRecord),
    network_id: typeof rest.network_id === "string" && rest.network_id ? rest.network_id : null,
    network_server_name:
      typeof rest.network_server_name === "string" && rest.network_server_name
        ? rest.network_server_name
        : null,
    local_id: typeof rest.local_id === "string" && rest.local_id ? rest.local_id : null,
    local_name: typeof rest.local_name === "string" && rest.local_name ? rest.local_name : null,
    host_ip: typeof rest.host_ip === "string" && rest.host_ip ? rest.host_ip : null,
    shares: normalizeServerShares(rest.shares),
    settings: normalizeServerSettings(rest.settings, DEFAULT_SERVER_SETTINGS),
  };
}

export async function countServers(userId: string): Promise<number> {
  const db = await getDb();
  return db.collection("servers").countDocuments({ user_id: userId });
}

export async function listServers(userId: string): Promise<ServerRecord[]> {
  const db = await getDb();
  const rows = await db
    .collection("servers")
    .find({ user_id: userId })
    .sort({ created_at: 1 })
    .toArray();
  return rows.map((row) => toServer(row as Record<string, unknown>) as ServerRecord);
}

/** Servers the account owns plus servers shared with it. */
export async function listAccessibleServers(user: SessionUser): Promise<ServerRecord[]> {
  if (isAdmin(user)) {
    return listAllServers();
  }
  const db = await getDb();
  const rows = await db
    .collection("servers")
    .find({
      $or: [{ user_id: user.id }, { "shares.user_id": user.id }],
    })
    .sort({ created_at: 1 })
    .toArray();
  return rows.map((row) => toServer(row as Record<string, unknown>) as ServerRecord);
}

export async function getServer(id: string): Promise<ServerRecord | null> {
  const db = await getDb();
  const row = await db.collection("servers").findOne({ id });
  return toServer(row as Record<string, unknown> | null);
}

export async function listServersByNetwork(networkId: string): Promise<ServerRecord[]> {
  const db = await getDb();
  const rows = await db
    .collection("servers")
    .find({ network_id: networkId })
    .sort({ created_at: 1 })
    .toArray();
  return rows.map((row) => toServer(row as Record<string, unknown>) as ServerRecord);
}

export async function getServerForUser(
  id: string,
  user: SessionUser,
): Promise<ServerRecord | null> {
  const server = await getServer(id);
  if (!server) {
    return null;
  }
  return getServerAccess(server, user) ? server : null;
}

/** Owner or admin only. Shared viewers cannot change a server. */
export async function getManagedServer(
  id: string,
  user: SessionUser,
): Promise<ServerRecord | null> {
  const server = await getServer(id);
  if (!server) {
    return null;
  }
  if (server.user_id !== user.id && !isAdmin(user)) {
    return null;
  }
  return server;
}

export function accessForServer(
  server: ServerRecord,
  user: SessionUser,
): ServerAccess | null {
  return getServerAccess(server, user);
}

/** Invite limit for a server, based on the owner's plan. `null` means unlimited. */
export async function inviteLimitForServer(server: ServerRecord): Promise<number | null> {
  const owner = await findUserById(server.user_id);
  const limit = owner ? inviteLimit(owner) : PLAN_INVITE_LIMIT;
  return Number.isFinite(limit) ? limit : null;
}

export async function createServer(
  user: SessionUser,
  name: string,
): Promise<{ server: ServerRecord; key: string }> {
  const safeName = name.trim().slice(0, 80) || "Minecraft Server";
  const count = await countServers(user.id);
  if (!isAdmin(user) && !isPremium(user) && count >= PLAN_SERVER_LIMIT) {
    throw new ServerLimitError(PLAN_SERVER_LIMIT);
  }

  const key = generateServerKey();
  const id = newId();
  const db = await getDb();
  await db.collection("servers").insertOne({
    id,
    user_id: user.id,
    name: safeName,
    shares: [],
    key_hash: hashServerKey(key),
    key_prefix: keyDisplayPrefix(key),
    created_at: Date.now(),
    last_seen_at: null,
    host_ip: null,
    software: null,
    version: null,
    max_players: null,
    last_players: null,
    last_tps1: null,
    last_tps5: null,
    last_tps15: null,
    last_mspt: null,
    last_ram_used: null,
    last_ram_max: null,
    last_cpu: null,
    last_uptime: null,
    settings: DEFAULT_SERVER_SETTINGS,
  });

  const server = await getServer(id);
  if (!server) {
    throw new Error("Server was created but could not be loaded");
  }
  return { server, key };
}

export async function renameServer(
  id: string,
  user: SessionUser,
  name: string,
): Promise<ServerRecord | null> {
  const server = await getManagedServer(id, user);
  if (!server) {
    return null;
  }
  const safeName = name.trim().slice(0, 80) || server.name;
  const db = await getDb();
  await db.collection("servers").updateOne({ id }, { $set: { name: safeName } });
  return getServer(id);
}

export async function rotateServerKey(
  id: string,
  user: SessionUser,
): Promise<{ server: ServerRecord; key: string } | null> {
  const server = await getManagedServer(id, user);
  if (!server) {
    return null;
  }
  const key = generateServerKey();
  const db = await getDb();
  await db
    .collection("servers")
    .updateOne(
      { id },
      { $set: { key_hash: hashServerKey(key), key_prefix: keyDisplayPrefix(key) } },
    );
  const updated = await getServer(id);
  return updated ? { server: updated, key } : null;
}

export async function deleteServer(id: string, user: SessionUser): Promise<boolean> {
  const server = await getManagedServer(id, user);
  if (!server) {
    return false;
  }
  const db = await getDb();
  await Promise.all([
    db.collection("servers").deleteOne({ id }),
    db.collection("samples").deleteMany({ server_id: id }),
    db.collection("world_samples").deleteMany({ server_id: id }),
    db.collection("plugins").deleteMany({ server_id: id }),
    db.collection("online_players").deleteMany({ server_id: id }),
    db.collection("player_locations").deleteMany({ server_id: id }),
    db.collection("players").deleteMany({ server_id: id }),
    db.collection("player_days").deleteMany({ server_id: id }),
    db.collection("player_sessions").deleteMany({ server_id: id }),
    db.collection("server_alerts").deleteMany({ server_id: id }),
    db.collection("server_events").deleteMany({ server_id: id }),
  ]);
  return true;
}

/** Admin-only: move a server to another account and drop the new owner's share entry. */
export async function reassignServerOwner(
  id: string,
  userId: string,
): Promise<ServerRecord | null> {
  const server = await getServer(id);
  if (!server) {
    return null;
  }
  const db = await getDb();
  await db.collection("servers").updateOne(
    { id },
    {
      $set: {
        user_id: userId,
        shares: server.shares.filter((share) => share.user_id !== userId),
      },
    },
  );
  return getServer(id);
}

export async function updateServerSettings(
  id: string,
  user: SessionUser,
  patch: unknown,
): Promise<ServerRecord | null> {
  const server = await getManagedServer(id, user);
  if (!server) {
    return null;
  }
  const settings = normalizeServerSettings(patch, server.settings);
  // Webhook delivery is a Premium feature of the account that owns the server.
  const owner = await findUserById(server.user_id);
  if (!isAdmin(owner) && !isPremium(owner)) {
    settings.alerts.discordWebhook = "";
  }
  const db = await getDb();
  await db.collection("servers").updateOne({ id }, { $set: { settings } });
  return getServer(id);
}

export type ShareResult =
  | { ok: true; shares: ServerShare[] }
  | { ok: false; error: string; status: number };

async function saveShares(server: ServerRecord, shares: ServerShare[]): Promise<void> {
  const db = await getDb();
  await db.collection("servers").updateOne({ id: server.id }, { $set: { shares } });
}

export async function addServerShare(
  id: string,
  user: SessionUser,
  email: string,
  permissions: unknown,
): Promise<ShareResult> {
  const server = await getManagedServer(id, user);
  if (!server) {
    return { ok: false, error: "Server not found", status: 404 };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return { ok: false, error: "Enter the email address of an account", status: 400 };
  }

  const db = await getDb();
  const target = await db.collection("users").findOne(
    { email: normalizedEmail },
    { projection: { _id: 0, id: 1, email: 1, name: 1, role: 1 } },
  );
  if (!target) {
    return {
      ok: false,
      error: "No account uses that email address. Ask them to create an account first.",
      status: 404,
    };
  }

  const targetId = String(target.id);
  if (targetId === server.user_id) {
    return { ok: false, error: "That account already owns this server.", status: 400 };
  }
  if (target.role === "admin") {
    return {
      ok: false,
      error: "Staff accounts already have access to every server.",
      status: 400,
    };
  }

  const sections = normalizeServerSections(permissions);
  if (sections.length === 0) {
    return { ok: false, error: "Choose at least one section to share.", status: 400 };
  }

  const shares = [...server.shares];
  const existingIndex = shares.findIndex((share) => share.user_id === targetId);
  if (existingIndex < 0) {
    const limit = await inviteLimitForServer(server);
    if (limit !== null && shares.length >= limit) {
      return {
        ok: false,
        error: `Free accounts can invite ${limit} people per server. Remove someone or upgrade to Premium for unlimited invites.`,
        status: 403,
      };
    }
  }

  const share: ServerShare = {
    user_id: targetId,
    email: String(target.email),
    name: String(target.name || target.email),
    permissions: sections,
    created_at: existingIndex >= 0 ? shares[existingIndex].created_at : Date.now(),
  };
  if (existingIndex >= 0) {
    shares[existingIndex] = share;
  } else {
    shares.push(share);
  }

  await saveShares(server, shares);
  return { ok: true, shares };
}

export async function updateServerShare(
  id: string,
  user: SessionUser,
  targetUserId: string,
  permissions: unknown,
): Promise<ShareResult> {
  const server = await getManagedServer(id, user);
  if (!server) {
    return { ok: false, error: "Server not found", status: 404 };
  }

  const sections = normalizeServerSections(permissions);
  if (sections.length === 0) {
    return { ok: false, error: "Choose at least one section to share.", status: 400 };
  }

  let found = false;
  const shares = server.shares.map((share) => {
    if (share.user_id !== targetUserId) {
      return share;
    }
    found = true;
    return { ...share, permissions: sections };
  });
  if (!found) {
    return { ok: false, error: "That account does not have access", status: 404 };
  }

  await saveShares(server, shares);
  return { ok: true, shares };
}

export async function removeServerShare(
  id: string,
  user: SessionUser,
  targetUserId: string,
): Promise<ShareResult> {
  const server = await getManagedServer(id, user);
  if (!server) {
    return { ok: false, error: "Server not found", status: 404 };
  }

  const shares = server.shares.filter((share) => share.user_id !== targetUserId);
  if (shares.length === server.shares.length) {
    return { ok: false, error: "That account does not have access", status: 404 };
  }

  await saveShares(server, shares);
  return { ok: true, shares };
}

export function defaultShareSections(): ServerSection[] {
  return [...DEFAULT_SERVER_SHARE_SECTIONS];
}

export async function findByKey(key: string): Promise<ServerRecord | null> {
  const db = await getDb();
  const row = await db.collection("servers").findOne({ key_hash: hashServerKey(key) });
  return toServer(row as Record<string, unknown> | null);
}

/**
 * Replaces a server's current-state rows in one collection.
 *
 * The previous delete-then-insert pattern had a window in which two samples
 * for the same server arriving together both deleted and then both inserted,
 * so the second insert hit the unique (server_id, key) index and the request
 * failed 500 with the rows possibly left deleted. Upserting each row and then
 * pruning keys that are no longer reported never leaves the collection empty
 * and is safe to run concurrently.
 */
async function replaceState<T>(
  collection: Collection<Document>,
  serverId: string,
  keyField: "world" | "name" | "uuid",
  items: T[],
  keyOf: (item: T) => string,
  toDocument: (item: T) => Document,
): Promise<void> {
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
          filter: { server_id: serverId, [keyField]: key },
          update: { $set: { ...document, [keyField]: key } },
          upsert: true,
        },
      }),
    );
    for (let attempt = 1; ; attempt += 1) {
      try {
        await collection.bulkWrite(operations, { ordered: false });
        break;
      } catch (error) {
        // Upserts racing on the same unique key can still lose with E11000;
        // the retry turns the loser into a plain update.
        if (!isDuplicateKeyWrite(error) || attempt >= 3) {
          throw error;
        }
      }
    }
  }

  const stale =
    documents.size > 0
      ? { server_id: serverId, [keyField]: { $nin: Array.from(documents.keys()) } }
      : { server_id: serverId };
  await collection.deleteMany(stale);
}

function isDuplicateKeyWrite(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const candidate = error as {
    code?: unknown;
    writeErrors?: Array<{ code?: unknown }>;
  };
  if (candidate.code === 11000) {
    return true;
  }
  return Array.isArray(candidate.writeErrors) && candidate.writeErrors.some((entry) => entry?.code === 11000);
}

/**
 * Plugin metadata changes only when the server restarts or installs something,
 * but the plugin resends its (cached) plugin list with every sample. Returns
 * true when the stored rows already match, so the write can be skipped.
 */
async function pluginsUnchanged(
  db: Db,
  serverId: string,
  plugins: PluginRecord[],
): Promise<boolean> {
  const rows = await db
    .collection("plugins")
    .find(
      { server_id: serverId },
      {
        projection: {
          _id: 0,
          name: 1,
          version: 1,
          api_version: 1,
          website: 1,
          author: 1,
          description: 1,
        },
      },
    )
    .toArray();

  // replaceState keeps one row per name, so a repeated name must not inflate
  // the count comparison.
  const reported = new Map<string, PluginRecord>();
  for (const plugin of plugins) {
    if (!reported.has(plugin.name)) {
      reported.set(plugin.name, plugin);
    }
  }
  if (rows.length !== reported.size) {
    return false;
  }
  return rows.every((row) => {
    const plugin = reported.get(String(row.name));
    if (!plugin) {
      return false;
    }
    return (
      String(row.version ?? "") === plugin.version &&
      // Older plugins do not report apiVersion and do not overwrite the stored one.
      (plugin.apiVersion === null || String(row.api_version ?? "") === plugin.apiVersion) &&
      String(row.website ?? "") === plugin.website &&
      String(row.author ?? "") === plugin.author &&
      String(row.description ?? "") === plugin.description
    );
  });
}

/** Inserts first-seen-today presence rows; a concurrent sample may win the race. */
async function insertPresence(
  db: Db,
  rows: Array<{ server_id: string; uuid: string; day: string; name: string }>,
): Promise<void> {
  if (rows.length === 0) {
    return;
  }
  try {
    await db.collection("player_days").insertMany(rows, { ordered: false });
  } catch (error) {
    if (!isDuplicateKeyWrite(error)) {
      throw error;
    }
  }
}

export type IngestPayload = {
  timestamp: number;
  players: number;
  tps1: number;
  tps5: number;
  tps15: number;
  mspt: number;
  ramUsed: number;
  ramMax: number;
  cpu: number;
  uptime: number;
  diskUsed: number;
  diskTotal: number;
  joins: number;
  leaves: number;
  server: {
    localId?: string;
    name?: string;
    software?: string;
    version?: string;
    maxPlayers?: number;
  };
  worlds: WorldRecord[];
  plugins?: PluginRecord[];
  online: OnlinePlayerRecord[];
  /** Present when the backend is configured with a network key. */
  network?: { key: string; server: string };
};

export async function recordIngest(
  server: ServerRecord,
  payload: IngestPayload,
  hostIp: string | null = null,
): Promise<void> {
  const db = await getDb();
  const now = payload.timestamp;
  const retentionDays = server.settings.retention.rawDays;
  const storeIps = server.settings.privacy.storeIps;
  const sessionGap = Math.max(
    5 * 60 * 1000,
    server.settings.collection.intervalSeconds * 3 * 1000,
  );

  const serverUpdate: Record<string, unknown> = {
    last_seen_at: now,
    last_players: payload.players,
    last_tps1: payload.tps1,
    last_tps5: payload.tps5,
    last_tps15: payload.tps15,
    last_mspt: payload.mspt,
    last_ram_used: payload.ramUsed,
    last_ram_max: payload.ramMax,
    last_cpu: payload.cpu,
    last_uptime: payload.uptime,
  };
  // The upload address tells us where the server itself is hosted. Store it so
  // the admin network map can resolve server locations, not player origins.
  if (hostIp) {
    serverUpdate.host_ip = hostIp;
  }
  // A plugin that predates disk metrics sends zeroes; keep the last real value.
  if (payload.diskTotal > 0) {
    serverUpdate.last_disk_used = payload.diskUsed;
    serverUpdate.last_disk_total = payload.diskTotal;
  }
  // Absent optional metadata must not overwrite values stored by an earlier sample.
  if (payload.server.localId) serverUpdate.local_id = payload.server.localId;
  if (payload.server.name) serverUpdate.local_name = payload.server.name;
  if (payload.server.software) serverUpdate.software = payload.server.software;
  if (payload.server.version) serverUpdate.version = payload.server.version;
  if (payload.server.maxPlayers) serverUpdate.max_players = payload.server.maxPlayers;

  // A backend joins a network by presenting the shared network key on its
  // telemetry request. The server key still identifies the server itself; the
  // network key only proves membership and can never move a server out of a
  // network it already belongs to.
  if (payload.network) {
    const network = await findNetworkByKey(payload.network.key);
    const canJoin =
      network &&
      (server.network_id === null || server.network_id === network.id) &&
      (await isNetworkActive(network));
    if (network && canJoin) {
      serverUpdate.network_id = network.id;
      const proxyServerName = payload.network.server || payload.server.name || "";
      if (proxyServerName) {
        serverUpdate.network_server_name = proxyServerName;
      }
      if (server.network_id !== network.id) {
        serverUpdate.network_joined_at = Date.now();
      }
    }
  }

  await db.collection("servers").updateOne({ id: server.id }, { $set: serverUpdate });

  // Keep the per-world snapshot on the raw sample as well. The current-state
  // `world_samples` collection is replaced on every ingest, but lag insights
  // need to compare world load before and after a TPS drop. Keeping the small
  // array on the sample means existing raw retention prunes it automatically.
  const worldSnapshot = payload.worlds.map((world) => ({
    world: world.world,
    chunks: world.chunks,
    entities: world.entities,
    players: world.players,
    mspt: world.mspt,
    time: world.time,
  }));

  // The plugins list is rescanned at most every few minutes by the plugin but
  // is still reported on every sample. Only rewrite it when something changed.
  const pluginsChanged =
    payload.plugins !== undefined && !(await pluginsUnchanged(db, server.id, payload.plugins));

  await Promise.all([
    db.collection("samples").insertOne({
      server_id: server.id,
      ts: now,
      players: payload.players,
      tps1: payload.tps1,
      tps5: payload.tps5,
      tps15: payload.tps15,
      mspt: payload.mspt,
      ram_used: payload.ramUsed,
      ram_max: payload.ramMax,
      cpu: payload.cpu,
      uptime: payload.uptime,
      disk_used: payload.diskUsed,
      disk_total: payload.diskTotal,
      chunks: worldSnapshot.reduce((total, world) => total + world.chunks, 0),
      entities: worldSnapshot.reduce((total, world) => total + world.entities, 0),
      worlds: worldSnapshot,
      joins: payload.joins,
      leaves: payload.leaves,
      created_at: Date.now(),
    }),
    replaceState(
      db.collection("world_samples"),
      server.id,
      "world",
      worldSnapshot,
      (world) => world.world,
      (world) => ({
        chunks: world.chunks,
        entities: world.entities,
        players: world.players,
        mspt: world.mspt,
        time: world.time,
        updated_at: now,
      }),
    ),
    pluginsChanged && payload.plugins
      ? replaceState(
          db.collection("plugins"),
          server.id,
          "name",
          payload.plugins,
          (plugin) => plugin.name,
          (plugin) => ({
            version: plugin.version,
            ...(plugin.apiVersion !== null ? { api_version: plugin.apiVersion } : {}),
            website: plugin.website,
            author: plugin.author,
            description: plugin.description,
            updated_at: now,
          }),
        )
      : Promise.resolve(),
    replaceState(
      db.collection("online_players"),
      server.id,
      "uuid",
      payload.online,
      (player) => player.uuid,
      (player) => ({
        name: player.name,
        world: player.world,
        ping: player.ping,
        // Only persist an address when the server has opted in to IP storage.
        ...(storeIps && player.ip ? { ip: player.ip } : {}),
        updated_at: now,
      }),
    ),
  ]);

  // Track player identity and daily presence even when IP storage is off. This
  // powers the new-vs-returning and retention views without extra plugin data.
  if (payload.online.length > 0) {
    const today = dayKey(now);
    const uuids = payload.online.map((player) => player.uuid).filter(Boolean);
    const [previous, recordedToday] = await Promise.all([
      uuids.length
        ? db
            .collection("players")
            .find(
              { server_id: server.id, uuid: { $in: uuids } },
              { projection: { _id: 0, uuid: 1, last_seen: 1, session_start: 1 } },
            )
            .toArray()
        : Promise.resolve([]),
      // Daily presence is only ever read by (uuid, day); name and last_seen are
      // not used, so an existing row for today needs no further writes.
      uuids.length
        ? db
            .collection("player_days")
            .find(
              { server_id: server.id, day: today, uuid: { $in: uuids } },
              { projection: { _id: 0, uuid: 1 } },
            )
            .toArray()
        : Promise.resolve([]),
    ]);
    const previousByUuid = new Map(previous.map((row) => [String(row.uuid), row]));
    const seenToday = new Set(recordedToday.map((row) => String(row.uuid)));
    const newPresence = new Map<string, { server_id: string; uuid: string; day: string; name: string }>();
    for (const player of payload.online) {
      if (!player.uuid || seenToday.has(player.uuid) || newPresence.has(player.uuid)) {
        continue;
      }
      newPresence.set(player.uuid, {
        server_id: server.id,
        uuid: player.uuid,
        day: today,
        name: player.name,
      });
    }

    const players = payload.online.map((player) => {
      const before = previousByUuid.get(player.uuid);
      const continuing =
        before &&
        Number(before.last_seen) > 0 &&
        now - Number(before.last_seen) <= sessionGap &&
        Number(before.session_start) > 0;
      const sessionStart = continuing ? Number(before.session_start) : now;
      return {
        updateOne: {
          filter: { server_id: server.id, uuid: player.uuid },
          update: {
            $set: { name: player.name, last_seen: now, session_start: sessionStart },
            $setOnInsert: {
              server_id: server.id,
              uuid: player.uuid,
              first_seen: now,
              first_day: today,
            },
          },
          upsert: true,
        },
      };
    });

    // One row per play session, extended while the player keeps appearing in
    // consecutive samples. Gaps longer than the session window start a new one.
    const sessions = payload.online.map((player) => {
      const before = previousByUuid.get(player.uuid);
      const continuing =
        before &&
        Number(before.last_seen) > 0 &&
        now - Number(before.last_seen) <= sessionGap &&
        Number(before.session_start) > 0;
      const start = continuing ? Number(before.session_start) : now;
      return {
        updateOne: {
          filter: { server_id: server.id, uuid: player.uuid, start },
          update: {
            $set: { name: player.name, end: now, last_seen: now },
            $setOnInsert: { server_id: server.id, uuid: player.uuid, start },
          },
          upsert: true,
        },
      };
    });

    await Promise.all([
      db.collection("players").bulkWrite(players, { ordered: false }),
      db.collection("player_sessions").bulkWrite(sessions, { ordered: false }),
      insertPresence(db, Array.from(newPresence.values())),
    ]);
  }

  // Remember where each distinct player was last seen so the geolocation tab can
  // keep a country leaderboard after players disconnect. Disabling IP storage
  // removes the accumulated addresses with the next sample.
  if (storeIps) {
    const located = payload.online.filter((player) => player.ip);
    if (located.length > 0) {
      await db.collection("player_locations").bulkWrite(
        located.map((player) => ({
          updateOne: {
            filter: { server_id: server.id, uuid: player.uuid },
            update: {
              $set: { name: player.name, ip: player.ip, last_seen: now },
              $setOnInsert: {
                server_id: server.id,
                uuid: player.uuid,
                first_seen: now,
              },
            },
            upsert: true,
          },
        })),
        { ordered: false },
      );
    }
  } else {
    await db.collection("player_locations").deleteMany({ server_id: server.id });
  }

  await processSampleAlerts(server, payload);

  // Keep storage bounded without doing a full cleanup on every sample.
  if (Math.random() < 0.02) {
    await pruneSamples(server.id, retentionDays);
  }
}

export async function pruneSamples(serverId?: string, days = 14): Promise<number> {
  const retentionMs = (Number.isFinite(days) && days > 0 ? days : 14) * 24 * 60 * 60 * 1000;
  const cutoff = Date.now() - retentionMs;
  const db = await getDb();
  const result = await db
    .collection("samples")
    .deleteMany({
      ...(serverId ? { server_id: serverId } : {}),
      ts: { $lt: cutoff },
    });
  // Session rows are small but unbounded; keep a year of play history.
  await db.collection("player_sessions").deleteMany({
    ...(serverId ? { server_id: serverId } : {}),
    end: { $lt: Date.now() - 365 * 24 * 60 * 60 * 1000 },
  });
  await db.collection("player_days").deleteMany({
    ...(serverId ? { server_id: serverId } : {}),
    day: { $lt: dayKey(Date.now() - 730 * 24 * 60 * 60 * 1000) },
  });
  await db.collection("server_events").deleteMany({
    ...(serverId ? { server_id: serverId } : {}),
    at: { $lt: Date.now() - 180 * 24 * 60 * 60 * 1000 },
  });
  return result.deletedCount ?? 0;
}

export async function getHistory(serverId: string, range: RangeKey): Promise<HistoryPoint[]> {
  const config = RANGES[range];
  const since = Date.now() - config.ms;
  const bucket = config.bucket;
  const db = await getDb();
  const rows = await db
    .collection("samples")
    .aggregate([
      { $match: { server_id: serverId, ts: { $gte: since } } },
      {
        $group: {
          _id: { $subtract: ["$ts", { $mod: ["$ts", bucket] }] },
          players: { $avg: "$players" },
          tps1: { $avg: "$tps1" },
          mspt: { $avg: "$mspt" },
          ramUsed: { $avg: "$ram_used" },
          cpu: { $avg: "$cpu" },
          diskUsed: { $avg: "$disk_used" },
          diskTotal: { $max: "$disk_total" },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          ts: "$_id",
          players: { $round: ["$players", 1] },
          tps1: { $round: ["$tps1", 2] },
          mspt: { $round: ["$mspt", 2] },
          ramUsed: { $round: ["$ramUsed", 0] },
          cpu: { $round: ["$cpu", 1] },
          diskUsed: { $round: ["$diskUsed", 0] },
          diskTotal: { $round: ["$diskTotal", 0] },
        },
      },
    ])
    .toArray();
  return rows as HistoryPoint[];
}

export async function getServerDetail(serverId: string, range: RangeKey) {
  const db = await getDb();
  const [history, worlds, plugins, players, sampleCount] = await Promise.all([
    getHistory(serverId, range),
    db
      .collection("world_samples")
      .find({ server_id: serverId }, { projection: { _id: 0 } })
      .sort({ players: -1, world: 1 })
      .toArray(),
    db
      .collection("plugins")
      .find({ server_id: serverId }, {
        projection: {
          _id: 0,
          name: 1,
          version: 1,
          api_version: 1,
          website: 1,
          author: 1,
          description: 1,
        },
      })
      .sort({ name: 1 })
      .collation({ locale: "en", strength: 2 })
      .toArray(),
    db
      .collection("online_players")
      .find({ server_id: serverId }, { projection: { _id: 0, uuid: 1, name: 1, world: 1, ping: 1, ip: 1 } })
      .sort({ name: 1 })
      .collation({ locale: "en", strength: 2 })
      .toArray(),
    db.collection("samples").countDocuments({ server_id: serverId }),
  ]);

  return {
    history,
    worlds: worlds.map((world) => ({
      world: String(world.world),
      chunks: Number(world.chunks),
      entities: Number(world.entities),
      players: Number(world.players),
      mspt: Number(world.mspt) || 0,
      time: Number(world.time) || 0,
    })) as WorldRecord[],
    plugins: plugins.map((plugin) => ({
      name: String(plugin.name),
      version: String(plugin.version),
      apiVersion:
        typeof plugin.api_version === "string" ? plugin.api_version : null,
      website: String(plugin.website ?? ""),
      author: String(plugin.author ?? ""),
      description: String(plugin.description ?? ""),
    })) as PluginRecord[],
    players: players.map((player) => ({
      uuid: String(player.uuid),
      name: String(player.name),
      world: String(player.world),
      ping: Number(player.ping),
      ip: typeof player.ip === "string" && player.ip ? player.ip : null,
    })) as OnlinePlayerRecord[],
    sampleCount,
  };
}

export async function listAllServers(): Promise<
  Array<ServerRecord & { owner_email: string; owner_name: string }>
> {
  const db = await getDb();
  const rows = await db
    .collection("servers")
    .aggregate([
      {
        $lookup: {
          from: "users",
          localField: "user_id",
          foreignField: "id",
          as: "owner",
        },
      },
      {
        $addFields: {
          owner_email: { $ifNull: [{ $arrayElemAt: ["$owner.email", 0] }, ""] },
          owner_name: { $ifNull: [{ $arrayElemAt: ["$owner.name", 0] }, ""] },
        },
      },
      { $project: { _id: 0, owner: 0 } },
      { $sort: { created_at: -1 } },
    ])
    .toArray();

  return rows.map((row) => {
    const server = toServer(row as Record<string, unknown>) as ServerRecord;
    return {
      ...server,
      owner_email: String(row.owner_email ?? ""),
      owner_name: String(row.owner_name ?? ""),
    };
  });
}

export async function listAllUsers(): Promise<
  Array<{
    id: string;
    email: string;
    name: string;
    role: string;
    plan: string;
    premium_until: number;
    created_at: number;
    server_count: number;
  }>
> {
  const db = await getDb();
  const rows = await db
    .collection("users")
    .aggregate([
      {
        $lookup: {
          from: "servers",
          localField: "id",
          foreignField: "user_id",
          as: "server_docs",
        },
      },
      {
        $project: {
          _id: 0,
          id: 1,
          email: 1,
          name: 1,
          role: 1,
          plan: 1,
          premium_until: 1,
          created_at: 1,
          server_count: { $size: "$server_docs" },
        },
      },
      { $sort: { created_at: 1 } },
    ])
    .toArray();

  return rows.map((row) => ({
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role),
    plan: row.plan === "premium" ? "premium" : "free",
    premium_until: Number(row.premium_until) || 0,
    created_at: Number(row.created_at),
    server_count: Number(row.server_count),
  }));
}

export async function countSamples(): Promise<number> {
  const db = await getDb();
  return db.collection("samples").countDocuments();
}

export type RawSampleRecord = {
  ts: number;
  players: number;
  tps1: number;
  tps5: number;
  tps15: number;
  mspt: number;
  ram_used: number;
  ram_max: number;
  cpu: number;
  uptime: number;
  disk_used: number;
  disk_total: number;
  joins: number;
  leaves: number;
};

/** Latest raw samples for a server, newest first, for the admin inspector. */
export async function getRecentSamples(
  serverId: string,
  limit = 50,
): Promise<RawSampleRecord[]> {
  const db = await getDb();
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 200);
  const rows = await db
    .collection("samples")
    .find(
      { server_id: serverId },
      {
        projection: {
          _id: 0,
          ts: 1,
          players: 1,
          tps1: 1,
          tps5: 1,
          tps15: 1,
          mspt: 1,
          ram_used: 1,
          ram_max: 1,
          cpu: 1,
          uptime: 1,
          disk_used: 1,
          disk_total: 1,
          joins: 1,
          leaves: 1,
        },
      },
    )
    .sort({ ts: -1 })
    .limit(safeLimit)
    .toArray();

  return rows.map((row) => ({
    ts: Number(row.ts) || 0,
    players: Number(row.players) || 0,
    tps1: Number(row.tps1) || 0,
    tps5: Number(row.tps5) || 0,
    tps15: Number(row.tps15) || 0,
    mspt: Number(row.mspt) || 0,
    ram_used: Number(row.ram_used) || 0,
    ram_max: Number(row.ram_max) || 0,
    cpu: Number(row.cpu) || 0,
    uptime: Number(row.uptime) || 0,
    disk_used: Number(row.disk_used) || 0,
    disk_total: Number(row.disk_total) || 0,
    joins: Number(row.joins) || 0,
    leaves: Number(row.leaves) || 0,
  }));
}

export function isOnline(server: Pick<ServerRecord, "last_seen_at">): boolean {
  return Boolean(server.last_seen_at && Date.now() - server.last_seen_at < 120_000);
}

export function publicServer(server: ServerRecord, access?: ServerAccess | null) {
  return {
    id: server.id,
    name: server.name,
    keyPrefix: access?.canManage ? server.key_prefix : null,
    networkId: server.network_id,
    createdAt: server.created_at,
    lastSeenAt: server.last_seen_at,
    software: server.software,
    version: server.version,
    maxPlayers: server.max_players,
    players: server.last_players,
    tps1: server.last_tps1,
    tps5: server.last_tps5,
    tps15: server.last_tps15,
    mspt: server.last_mspt,
    ramUsed: server.last_ram_used,
    ramMax: server.last_ram_max,
    cpu: server.last_cpu,
    uptime: server.last_uptime,
    online: isOnline(server),
    shared: access ? access.shared : false,
    permissions: access?.permissions,
  };
}

export class ServerLimitError extends Error {
  constructor(public readonly limit: number) {
    super(`The free plan supports ${limit} servers. Upgrade to Premium for unlimited servers.`);
    this.name = "ServerLimitError";
  }
}

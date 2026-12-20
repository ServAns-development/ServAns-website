import { getDb } from "./db";
import { hashServerKey } from "./keys";
import { findUserById, isAdmin, isPremium } from "./session";

export type NetworkRecord = {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  created_at: number;
  last_seen_at: number | null;
  /** Public address the proxy last uploaded from. */
  host_ip: string | null;
  software: string | null;
  version: string | null;
  proxy_name: string | null;
  max_players: number | null;
  last_players: number | null;
};

export function toNetwork(
  doc: Record<string, unknown> | null | undefined,
): NetworkRecord | null {
  if (!doc) {
    return null;
  }
  const { _id: _ignored, ...rest } = doc;
  return {
    ...(rest as unknown as NetworkRecord),
    last_seen_at: typeof rest.last_seen_at === "number" ? rest.last_seen_at : null,
    host_ip: typeof rest.host_ip === "string" && rest.host_ip ? rest.host_ip : null,
    software: typeof rest.software === "string" ? rest.software : null,
    version: typeof rest.version === "string" ? rest.version : null,
    proxy_name: typeof rest.proxy_name === "string" ? rest.proxy_name : null,
    max_players: typeof rest.max_players === "number" ? rest.max_players : null,
    last_players: typeof rest.last_players === "number" ? rest.last_players : null,
  };
}

export async function findNetworkById(id: string): Promise<NetworkRecord | null> {
  const db = await getDb();
  const row = await db.collection("networks").findOne({ id });
  return toNetwork(row as Record<string, unknown> | null);
}

export async function findNetworkByKey(key: string): Promise<NetworkRecord | null> {
  const db = await getDb();
  const row = await db.collection("networks").findOne({ key_hash: hashServerKey(key) });
  return toNetwork(row as Record<string, unknown> | null);
}

/**
 * A Free account keeps its oldest network active. Any additional networks
 * (for example after a Premium subscription or trial ends) stay readable but
 * paused: proxies cannot send data and new backends cannot join until Premium
 * is restored. Nothing is deleted.
 */
export async function isNetworkActive(network: NetworkRecord): Promise<boolean> {
  const owner = await findUserById(network.user_id);
  if (!owner) {
    return false;
  }
  if (isAdmin(owner) || isPremium(owner)) {
    return true;
  }
  const db = await getDb();
  const older = await db.collection("networks").findOne(
    {
      user_id: network.user_id,
      $or: [
        { created_at: { $lt: network.created_at } },
        { created_at: network.created_at, id: { $lt: network.id } },
      ],
    },
    { projection: { _id: 1 } },
  );
  return !older;
}

export function isNetworkOnline(
  network: Pick<NetworkRecord, "last_seen_at">,
): boolean {
  return Boolean(network.last_seen_at && Date.now() - network.last_seen_at < 120_000);
}

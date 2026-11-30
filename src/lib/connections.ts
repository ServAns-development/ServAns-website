import { getDb } from "./db";

export const DISCORD_OAUTH_COOKIE = "servans_discord_oauth";

export type DiscordConnection = {
  id: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  connectedAt: number;
};

export type UserConnections = {
  discord: DiscordConnection | null;
};

/** Discord app credentials, read at request time so env changes apply without rebuilding. */
export function discordClientId(): string {
  return process.env.DISCORD_CLIENT_ID?.trim() ?? "";
}

export function discordClientSecret(): string {
  return process.env.DISCORD_CLIENT_SECRET?.trim() ?? "";
}

/** The public callback URL registered in the Discord developer portal. */
export function discordRedirectUri(origin?: string): string {
  const explicit = process.env.DISCORD_REDIRECT_URI?.trim();
  if (explicit) {
    return explicit;
  }
  const base = (process.env.APP_URL?.trim() || origin || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/api/connections/discord/callback`;
}

type DiscordRow = {
  id?: unknown;
  username?: unknown;
  global_name?: unknown;
  avatar?: unknown;
  connected_at?: unknown;
} | null;

function normalizeDiscord(row: DiscordRow): DiscordConnection | null {
  if (!row || typeof row.id !== "string" || typeof row.username !== "string") {
    return null;
  }
  return {
    id: row.id,
    username: row.username,
    globalName: typeof row.global_name === "string" && row.global_name ? row.global_name : null,
    avatar: typeof row.avatar === "string" && row.avatar ? row.avatar : null,
    connectedAt: Number(row.connected_at) || 0,
  };
}

export async function getConnections(userId: string): Promise<UserConnections> {
  const db = await getDb();
  const row = await db.collection("users").findOne(
    { id: userId },
    { projection: { _id: 0, "connections.discord": 1 } },
  );
  const discord = (row as { connections?: { discord?: DiscordRow } } | null)?.connections?.discord;
  return { discord: normalizeDiscord(discord ?? null) };
}

/** Returns the ServAns account that already linked this Discord user, if any. */
export async function findUserByDiscordId(
  discordId: string,
): Promise<{ id: string; name: string } | null> {
  const db = await getDb();
  const row = await db.collection("users").findOne(
    { "connections.discord.id": discordId },
    { projection: { _id: 0, id: 1, name: 1 } },
  );
  if (!row) {
    return null;
  }
  return { id: String(row.id), name: String(row.name) };
}

export async function saveDiscordConnection(
  userId: string,
  connection: Omit<DiscordConnection, "connectedAt">,
): Promise<void> {
  const db = await getDb();
  await db.collection("users").updateOne(
    { id: userId },
    {
      $set: {
        "connections.discord": {
          ...connection,
          connected_at: Date.now(),
        },
      },
    },
  );
}

export async function removeDiscordConnection(userId: string): Promise<void> {
  const db = await getDb();
  await db.collection("users").updateOne(
    { id: userId },
    { $unset: { "connections.discord": "" } },
  );
}

export type AdminDiscordConnection = {
  userId: string;
  name: string;
  email: string;
  role: string;
  discord: DiscordConnection;
};

/** Every account with a linked Discord identity, most recently linked first. */
export async function listDiscordConnections(): Promise<AdminDiscordConnection[]> {
  const db = await getDb();
  const rows = await db
    .collection("users")
    .find(
      { "connections.discord.id": { $exists: true } },
      {
        projection: {
          _id: 0,
          id: 1,
          name: 1,
          email: 1,
          role: 1,
          "connections.discord": 1,
        },
      },
    )
    .sort({ "connections.discord.connected_at": -1 })
    .toArray();

  const connections: AdminDiscordConnection[] = [];
  for (const row of rows) {
    const discord = normalizeDiscord(
      (row as { connections?: { discord?: DiscordRow } }).connections?.discord ?? null,
    );
    if (!discord) {
      continue;
    }
    connections.push({
      userId: String(row.id),
      name: String(row.name),
      email: String(row.email),
      role: String(row.role),
      discord,
    });
  }
  return connections;
}

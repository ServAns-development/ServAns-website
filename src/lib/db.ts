import { MongoClient, type Db } from "mongodb";

const DEFAULT_URI = "mongodb://127.0.0.1:27017";
const DEFAULT_DB = "servans";

const globalForDb = globalThis as unknown as {
  servansMongoReady?: Promise<Db>;
};

export function mongoUri(): string {
  return process.env.MONGODB_URI?.trim() || DEFAULT_URI;
}

export function mongoDbName(uri = mongoUri()): string {
  const explicit = process.env.MONGODB_DB?.trim();
  if (explicit) {
    return explicit;
  }
  try {
    const parsed = new URL(uri);
    const name = parsed.pathname.replace(/^\/+/, "").trim();
    if (name) {
      return name;
    }
  } catch {
    // Fall back to the default database name for non-standard URIs.
  }
  return DEFAULT_DB;
}

export async function getDb(): Promise<Db> {
  if (!globalForDb.servansMongoReady) {
    globalForDb.servansMongoReady = connect().catch((error) => {
      globalForDb.servansMongoReady = undefined;
      throw error;
    });
  }
  return globalForDb.servansMongoReady;
}

async function connect(): Promise<Db> {
  const uri = mongoUri();
  // Vercel runs many short-lived serverless instances. Keep the per-instance pool
  // small and let idle connections close so the database is not overwhelmed.
  const client = new MongoClient(uri, {
    appName: "servans",
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    maxPoolSize: 10,
    minPoolSize: 0,
    maxIdleTimeMS: 60_000,
  });
  await client.connect();
  const db = client.db(mongoDbName(uri));
  await createIndexes(db);
  return db;
}

async function createIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection("users").createIndex({ id: 1 }, { unique: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("users").createIndex({ google_id: 1 }, { unique: true, sparse: true }),
    db.collection("users").createIndex(
      { "connections.discord.id": 1 },
      { unique: true, sparse: true },
    ),
    db
      .collection("email_verifications")
      .createIndex({ token_hash: 1 }, { unique: true }),
    // Exactly one active confirmation link per account.
    db
      .collection("email_verifications")
      .createIndex({ user_id: 1 }, { unique: true }),
    db.collection("email_verifications").createIndex({ user_id: 1, created_at: -1 }),
    // MongoDB removes expired confirmation links on its own.
    db
      .collection("email_verifications")
      .createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 }),
    db.collection("rate_limits").createIndex({ reset_at: 1 }, { expireAfterSeconds: 0 }),
    // Unconfirmed signups that were never verified expire instead of holding
    // on to their email and account name forever.
    db.collection("users").createIndex(
      { unverified_expires_at: 1 },
      {
        expireAfterSeconds: 0,
        partialFilterExpression: { email_verified: false },
      },
    ),
    db.collection("servers").createIndex({ id: 1 }, { unique: true }),
    db.collection("servers").createIndex({ user_id: 1 }),
    db.collection("servers").createIndex({ key_hash: 1 }, { unique: true }),
    db.collection("servers").createIndex({ network_id: 1 }),
    db
      .collection("server_addons")
      .createIndex({ server_id: 1, addon_id: 1 }, { unique: true }),
    db.collection("server_addons").createIndex({ server_id: 1, updated_at: -1 }),
    db.collection("networks").createIndex({ id: 1 }, { unique: true }),
    db.collection("networks").createIndex({ user_id: 1 }),
    db.collection("networks").createIndex({ key_hash: 1 }, { unique: true }),
    db.collection("network_players").createIndex(
      { network_id: 1, uuid: 1 },
      { unique: true },
    ),
    db.collection("network_servers").createIndex(
      { network_id: 1, name: 1 },
      { unique: true },
    ),
    db.collection("samples").createIndex({ server_id: 1, ts: 1 }),
    db.collection("world_samples").createIndex({ server_id: 1, world: 1 }, { unique: true }),
    db.collection("plugins").createIndex({ server_id: 1, name: 1 }, { unique: true }),
    db.collection("online_players").createIndex({ server_id: 1, uuid: 1 }, { unique: true }),
    db.collection("player_locations").createIndex(
      { server_id: 1, uuid: 1 },
      { unique: true },
    ),
    db.collection("players").createIndex({ server_id: 1, uuid: 1 }, { unique: true }),
    db.collection("players").createIndex({ server_id: 1, last_seen: -1 }),
    db.collection("player_days").createIndex(
      { server_id: 1, uuid: 1, day: 1 },
      { unique: true },
    ),
    db.collection("player_days").createIndex({ server_id: 1, day: 1 }),
    db.collection("player_sessions").createIndex(
      { server_id: 1, uuid: 1, start: 1 },
      { unique: true },
    ),
    db.collection("player_sessions").createIndex({ server_id: 1, start: -1 }),
    db.collection("server_alerts").createIndex(
      { server_id: 1, kind: 1 },
      { unique: true },
    ),
    db.collection("server_events").createIndex({ server_id: 1, type: 1, at: -1 }),
    db.collection("server_invites").createIndex({ token_hash: 1 }, { unique: true }),
    db.collection("server_invites").createIndex({ server_id: 1, created_at: -1 }),
    db.collection("server_invites").createIndex({ expires_at: 1 }),
    db.collection("applications").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("application_submissions")
      .createIndex({ id: 1 }, { unique: true }),
    db
      .collection("application_submissions")
      .createIndex({ application_id: 1, created_at: -1 }),
    db
      .collection("application_submissions")
      .createIndex({ user_id: 1, application_id: 1, created_at: -1 }),
    db.collection("application_submissions").createIndex({ status: 1, created_at: -1 }),
    db.collection("roadmap_entries").createIndex({ id: 1 }, { unique: true }),
    db.collection("roadmap_entries").createIndex({ isPublic: 1, updatedAt: -1 }),
    db.collection("roadmap_entries").createIndex({ status: 1, updatedAt: -1 }),
    db.collection("roadmap_history").createIndex({ featureId: 1, at: -1 }),
    db.collection("roadmap_history").createIndex({ at: -1 }),
  ]);

  // Account names are unique case-insensitively, matching isNameTaken(). This
  // is created on its own because a database that already contains duplicate
  // names would reject it; log and keep starting rather than taking the whole
  // app down, and let callers still report duplicate-key errors.
  try {
    await db
      .collection("users")
      .createIndex({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });
  } catch (error) {
    console.warn(
      "[db] Could not create the unique users.name index. Resolve duplicate account names and restart.",
      error,
    );
  }
}

/** True for a MongoDB duplicate-key write error (unique index violation). */
export function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === 11000;
}

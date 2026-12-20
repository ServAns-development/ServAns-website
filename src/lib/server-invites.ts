import { createHash, randomBytes } from "node:crypto";
import { getDb } from "./db";
import { findUserById, isAdmin } from "./session";
import {
  normalizeServerSections,
  MAX_ACTIVE_INVITES,
  type ServerSection,
  type ServerShare,
} from "./server-access";
import {
  getServer,
  inviteLimitForServer,
  type ServerRecord,
} from "./servers";
import { newId } from "./keys";

/** Invite links are valid for one day. */
export const SERVER_INVITE_TTL_MS = 24 * 60 * 60 * 1000;

export type ServerInvite = {
  id: string;
  server_id: string;
  permissions: ServerSection[];
  created_at: number;
  expires_at: number;
};

export type InviteLookup =
  | {
      status: "ok";
      serverId: string;
      serverName: string;
      inviterName: string;
      permissions: ServerSection[];
      expiresAt: number;
    }
  | { status: "invalid" | "expired" | "used" };

function generateInviteToken(): string {
  return "svi_" + randomBytes(24).toString("base64url");
}

function hashInviteToken(token: string): string {
  return createHash("sha256").update(token.trim()).digest("hex");
}

function toInvite(row: Record<string, unknown>): ServerInvite {
  return {
    id: String(row.id ?? ""),
    server_id: String(row.server_id ?? ""),
    permissions: normalizeServerSections(row.permissions),
    created_at: Number(row.created_at) || 0,
    expires_at: Number(row.expires_at) || 0,
  };
}

/** Removes expired links for a server so they never linger in the UI. */
async function pruneExpiredInvites(serverId: string): Promise<void> {
  const db = await getDb();
  await db.collection("server_invites").deleteMany({
    server_id: serverId,
    expires_at: { $lte: Date.now() },
  });
}

export async function listServerInvites(serverId: string): Promise<ServerInvite[]> {
  await pruneExpiredInvites(serverId);
  const db = await getDb();
  const rows = await db
    .collection("server_invites")
    .find({ server_id: serverId, used_at: null })
    .sort({ created_at: -1 })
    .toArray();
  return rows.map((row) => toInvite(row as Record<string, unknown>));
}

export async function createServerInvite(
  server: ServerRecord,
  createdBy: string,
  permissions: unknown,
): Promise<
  | { ok: true; token: string; invite: ServerInvite }
  | { ok: false; error: string; status: number }
> {
  const sections = normalizeServerSections(permissions);
  if (sections.length === 0) {
    return { ok: false, error: "Choose at least one section to share.", status: 400 };
  }

  const limit = await inviteLimitForServer(server);
  if (limit !== null && server.shares.length >= limit) {
    return {
      ok: false,
      error: `Free accounts can share each server with ${limit} people. Remove someone or upgrade to Premium for unlimited invites.`,
      status: 403,
    };
  }

  await pruneExpiredInvites(server.id);
  const db = await getDb();
  const activeInvites = await db.collection("server_invites").countDocuments({
    server_id: server.id,
    used_at: null,
    expires_at: { $gt: Date.now() },
  });
  if (activeInvites >= MAX_ACTIVE_INVITES) {
    return {
      ok: false,
      error: `This server already has ${MAX_ACTIVE_INVITES} active invite links. Revoke one or wait for it to expire.`,
      status: 409,
    };
  }

  const now = Date.now();
  const token = generateInviteToken();
  const invite: ServerInvite = {
    id: newId(),
    server_id: server.id,
    permissions: sections,
    created_at: now,
    expires_at: now + SERVER_INVITE_TTL_MS,
  };
  await db.collection("server_invites").insertOne({
    ...invite,
    token_hash: hashInviteToken(token),
    created_by: createdBy,
    used_at: null,
    used_by: null,
  });

  return { ok: true, token, invite };
}

export async function revokeServerInvite(
  serverId: string,
  inviteId: string,
): Promise<boolean> {
  const db = await getDb();
  const result = await db
    .collection("server_invites")
    .deleteOne({ id: inviteId, server_id: serverId });
  return result.deletedCount > 0;
}

/** Looks up a raw link token without consuming it. */
export async function getServerInvite(token: string): Promise<InviteLookup> {
  const trimmed = token.trim();
  if (!trimmed) {
    return { status: "invalid" };
  }
  const db = await getDb();
  const row = await db
    .collection("server_invites")
    .findOne({ token_hash: hashInviteToken(trimmed) });
  if (!row) {
    return { status: "invalid" };
  }
  if (row.used_at) {
    return { status: "used" };
  }
  const expiresAt = Number(row.expires_at) || 0;
  if (expiresAt <= Date.now()) {
    return { status: "expired" };
  }

  const server = await getServer(String(row.server_id ?? ""));
  if (!server) {
    return { status: "invalid" };
  }
  const inviter = await findUserById(String(row.created_by ?? ""));

  return {
    status: "ok",
    serverId: server.id,
    serverName: server.name,
    inviterName: inviter?.name || inviter?.email || "A ServAns user",
    permissions: normalizeServerSections(row.permissions),
    expiresAt,
  };
}

export type AcceptInviteResult =
  | { ok: true; serverId: string }
  | { ok: false; error: string; status: number };

/** Grants the invite's permissions to the signed-in account, once. */
export async function acceptServerInvite(
  token: string,
  user: { id: string; email: string; name: string; role: string },
): Promise<AcceptInviteResult> {
  const lookup = await getServerInvite(token);
  if (lookup.status !== "ok") {
    return {
      ok: false,
      error:
        lookup.status === "used"
          ? "This invite link has already been used."
          : lookup.status === "expired"
            ? "This invite link has expired."
            : "This invite link is not valid.",
      status: 410,
    };
  }

  const server = await getServer(lookup.serverId);
  if (!server) {
    return { ok: false, error: "This server no longer exists.", status: 404 };
  }
  if (server.user_id === user.id || isAdmin(user)) {
    return { ok: true, serverId: server.id };
  }

  const existing = server.shares.find((share) => share.user_id === user.id);
  const shares = [...server.shares];
  if (existing) {
    shares[shares.findIndex((share) => share.user_id === user.id)] = {
      ...existing,
      permissions: normalizeServerSections([
        ...existing.permissions,
        ...lookup.permissions,
      ]),
    };
  } else {
    const limit = await inviteLimitForServer(server);
    if (limit !== null && shares.length >= limit) {
      return {
        ok: false,
        error: "This server has reached its shared-account limit. Ask the owner for a new invite.",
        status: 403,
      };
    }
    const share: ServerShare = {
      user_id: user.id,
      email: user.email,
      name: user.name || user.email,
      permissions: lookup.permissions,
      created_at: Date.now(),
    };
    shares.push(share);
  }

  const db = await getDb();
  const now = Date.now();
  // Consume the link first so two accounts cannot accept the same one.
  const consumed = await db.collection("server_invites").updateOne(
    {
      token_hash: hashInviteToken(token),
      used_at: null,
      expires_at: { $gt: now },
    },
    { $set: { used_at: now, used_by: user.id } },
  );
  if (consumed.modifiedCount === 0) {
    return { ok: false, error: "This invite link has already been used.", status: 410 };
  }

  await db.collection("servers").updateOne({ id: server.id }, { $set: { shares } });
  return { ok: true, serverId: server.id };
}

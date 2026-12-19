import { createHash, randomBytes } from "node:crypto";
import { getDb } from "./db";
import { getAppUrl } from "./url";
import { sendVerificationEmail } from "./email";

/** How long a confirmation link stays valid. */
export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
/** Minimum gap between two confirmation emails for the same account. */
const RESEND_COOLDOWN_MS = 60 * 1000;
/** Maximum confirmation emails per account within a rolling window. */
const RESEND_WINDOW_MS = 60 * 60 * 1000;
const RESEND_WINDOW_LIMIT = 5;

const COLLECTION = "email_verifications";

export type IssueVerificationResult =
  | { ok: true; expiresAt: number }
  | { ok: false; reason: "cooldown" | "limit"; retryAfterSeconds: number }
  | { ok: false; reason: "send"; error: string };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function verificationUrl(appUrl: string, token: string): string {
  return `${appUrl.replace(/\/+$/, "")}/verify-email?token=${encodeURIComponent(token)}`;
}

/**
 * Creates a fresh single-use token, invalidating older ones, then sends the
 * confirmation email. The token itself is never stored: only its SHA-256 hash
 * is, so a database leak cannot be used to confirm accounts.
 */
export async function issueVerificationEmail(
  user: { id: string; email: string; name: string },
  options: { skipCooldown?: boolean; appUrl?: string } = {},
): Promise<IssueVerificationResult> {
  const db = await getDb();
  const collection = db.collection(COLLECTION);
  const now = Date.now();

  if (!options.skipCooldown) {
    const latest = await collection
      .find({ user_id: user.id })
      .sort({ created_at: -1 })
      .limit(1)
      .next();
    if (latest) {
      const elapsed = now - (Number(latest.created_at) || 0);
      if (elapsed < RESEND_COOLDOWN_MS) {
        return {
          ok: false,
          reason: "cooldown",
          retryAfterSeconds: Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000),
        };
      }
    }

    const recentCount = await collection.countDocuments({
      user_id: user.id,
      created_at: { $gt: now - RESEND_WINDOW_MS },
    });
    if (recentCount >= RESEND_WINDOW_LIMIT) {
      return {
        ok: false,
        reason: "limit",
        retryAfterSeconds: Math.ceil(RESEND_WINDOW_MS / 1000),
      };
    }
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = now + VERIFICATION_TTL_MS;

  // One active link per account: clicking an old email must not work twice.
  await collection.deleteMany({ user_id: user.id });
  await collection.insertOne({
    user_id: user.id,
    email: user.email,
    token_hash: hashToken(token),
    created_at: now,
    expires_at: expiresAt,
  });

  const appUrl = options.appUrl ?? (await getAppUrl());
  const sent = await sendVerificationEmail({
    to: user.email,
    name: user.name,
    verificationUrl: verificationUrl(appUrl, token),
  });
  if (!sent.ok) {
    await collection.deleteOne({ token_hash: hashToken(token) });
    return { ok: false, reason: "send", error: sent.error };
  }

  return { ok: true, expiresAt };
}

export type ConsumeVerificationResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; reason: "invalid" | "expired" };

/**
 * Consumes a confirmation token and marks the matching account verified.
 * Tokens are deleted before the account update so a replay cannot succeed,
 * even if two requests race.
 */
export async function consumeVerificationToken(
  token: string,
): Promise<ConsumeVerificationResult> {
  if (!token || token.length > 200) {
    return { ok: false, reason: "invalid" };
  }

  const db = await getDb();
  const collection = db.collection(COLLECTION);
  const row = await collection.findOne({ token_hash: hashToken(token) });
  if (!row) {
    return { ok: false, reason: "invalid" };
  }

  await collection.deleteOne({ _id: row._id });
  if ((Number(row.expires_at) || 0) <= Date.now()) {
    return { ok: false, reason: "expired" };
  }

  const userId = String(row.user_id);
  const email = String(row.email);
  const result = await db.collection("users").updateOne(
    { id: userId, email },
    { $set: { email_verified: true, email_verified_at: Date.now() } },
  );
  if (result.matchedCount === 0) {
    return { ok: false, reason: "invalid" };
  }

  return { ok: true, userId, email };
}

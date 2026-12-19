import { createHash, randomBytes } from "node:crypto";
import { getDb, isDuplicateKeyError } from "./db";
import { durableRateLimit } from "./durable-rate-limit";
import { getAppUrl } from "./url";
import { sendVerificationEmail } from "./email";

/** How long a confirmation link stays valid. */
export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
/** How long an unconfirmed account is kept before MongoDB removes it. */
const UNVERIFIED_ACCOUNT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Minimum gap between two confirmation emails for the same account. */
const RESEND_COOLDOWN_MS = 60 * 1000;
/** Maximum confirmation emails per account within a rolling window. */
const RESEND_WINDOW_MS = 60 * 60 * 1000;
const RESEND_WINDOW_LIMIT = 5;
/** Instance-wide ceiling on confirmation emails, protecting the Resend quota. */
const GLOBAL_SEND_WINDOW_MS = 60 * 60 * 1000;
const DEFAULT_GLOBAL_SEND_LIMIT = 200;

const COLLECTION = "email_verifications";

export type IssueVerificationResult =
  | { ok: true; expiresAt: number }
  | { ok: false; reason: "cooldown" | "limit"; retryAfterSeconds: number }
  | { ok: false; reason: "send"; error: string };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function globalSendLimit(): number {
  const configured = Number(process.env.EMAIL_HOURLY_SEND_LIMIT);
  return Number.isFinite(configured) && configured > 0
    ? Math.floor(configured)
    : DEFAULT_GLOBAL_SEND_LIMIT;
}

export function verificationUrl(appUrl: string, token: string): string {
  return `${appUrl.replace(/\/+$/, "")}/verify-email?token=${encodeURIComponent(token)}`;
}

export function unverifiedAccountExpiry(now = Date.now()): Date {
  return new Date(now + UNVERIFIED_ACCOUNT_TTL_MS);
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

  // Shared across instances, unlike the per-process limiter on the routes.
  const globalLimit = await durableRateLimit(
    "email:verification:global",
    globalSendLimit(),
    GLOBAL_SEND_WINDOW_MS,
  );
  if (!globalLimit.ok) {
    return {
      ok: false,
      reason: "limit",
      retryAfterSeconds: globalLimit.retryAfterSeconds,
    };
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = now + VERIFICATION_TTL_MS;

  // One active link per account: clicking an old email must not work twice.
  await collection.deleteMany({ user_id: user.id });
  try {
    await collection.insertOne({
      user_id: user.id,
      email: user.email,
      token_hash: hashToken(token),
      created_at: now,
      expires_at: expiresAt,
    });
  } catch (error) {
    // The unique user_id index catches a concurrent request for the same account.
    if (isDuplicateKeyError(error)) {
      return { ok: false, reason: "cooldown", retryAfterSeconds: 1 };
    }
    throw error;
  }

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
 * The token is removed with an atomic findOneAndDelete so two concurrent
 * requests cannot both redeem the same link.
 */
export async function consumeVerificationToken(
  token: string,
): Promise<ConsumeVerificationResult> {
  if (!token || token.length > 200) {
    return { ok: false, reason: "invalid" };
  }

  const db = await getDb();
  const collection = db.collection(COLLECTION);
  const row = await collection.findOneAndDelete({ token_hash: hashToken(token) });
  if (!row) {
    return { ok: false, reason: "invalid" };
  }
  if ((Number(row.expires_at) || 0) <= Date.now()) {
    return { ok: false, reason: "expired" };
  }

  const userId = String(row.user_id);
  const email = String(row.email);
  const result = await db.collection("users").updateOne(
    { id: userId, email },
    {
      $set: { email_verified: true, email_verified_at: Date.now() },
      $unset: { unverified_expires_at: "" },
    },
  );
  if (result.matchedCount === 0) {
    return { ok: false, reason: "invalid" };
  }

  return { ok: true, userId, email };
}

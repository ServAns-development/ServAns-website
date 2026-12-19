import { NextResponse } from "next/server";
import { findUserByEmail, getCurrentUser } from "@/lib/session";
import { getDb } from "@/lib/db";
import { createSessionToken, hashPassword, MAX_PASSWORD_LENGTH, verifyPassword } from "@/lib/auth";
import { jsonError, readJson, setAccountsCookie, withSessionToken } from "@/lib/http";
import { mergeAccountTokens, readAccountCookie } from "@/lib/accounts";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";
import { durableRateLimit } from "@/lib/durable-rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in required", 401);
  }

  // A signed-in attacker must not be able to brute-force the current password.
  const passwordLimit = rateLimit(`password:user:${user.id}`, 10, 15 * 60 * 1000);
  if (!passwordLimit.ok) {
    return rateLimitedResponse(passwordLimit.retryAfterSeconds);
  }
  const durablePasswordLimit = await durableRateLimit(
    `password:user:${user.id}`,
    10,
    15 * 60 * 1000,
  );
  if (!durablePasswordLimit.ok) {
    return rateLimitedResponse(durablePasswordLimit.retryAfterSeconds);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const currentPassword =
    typeof input.currentPassword === "string" ? input.currentPassword : "";
  const newPassword = typeof input.newPassword === "string" ? input.newPassword : "";

  if (newPassword.length < 8) {
    return jsonError("Password must be at least 8 characters");
  }
  if (newPassword.length > MAX_PASSWORD_LENGTH) {
    return jsonError("Password is too long");
  }

  const stored = await findUserByEmail(user.email);
  if (!stored) {
    return jsonError("Account not found", 404);
  }

  const hadPassword = stored.password_hash.length > 0;
  if (hadPassword) {
    if (!currentPassword) {
      return jsonError("Enter your current password");
    }
    if (newPassword === currentPassword) {
      return jsonError("Choose a password you have not used before");
    }
    if (!(await verifyPassword(currentPassword, stored.password_hash))) {
      return jsonError("Current password is incorrect", 403);
    }
  }
  // Accounts created through Google have no password yet: the signed-in
  // session is enough to set the first one, so currentPassword is not required.

  const changedAt = Date.now();
  const passwordHash = await hashPassword(newPassword);
  const db = await getDb();
  const result = await db.collection("users").updateOne(
    { id: user.id },
    {
      $set: {
        password_hash: passwordHash,
        password_changed_at: changedAt,
      },
    },
  );
  if (result.matchedCount === 0) {
    return jsonError("Account not found", 404);
  }

  const response = NextResponse.json({ ok: true, hadPassword });
  // Keep this browser signed in while invalidating every other session.
  const token = createSessionToken(user.id, changedAt);
  withSessionToken(response, token);

  // Refresh the saved list too, replacing this account's now-invalid token.
  const { sessionToken, tokens } = await readAccountCookie();
  return setAccountsCookie(response, mergeAccountTokens(token, sessionToken, tokens));
}

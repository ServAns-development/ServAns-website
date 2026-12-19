import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSessionToken, isAdminEmail, MAX_PASSWORD_LENGTH, verifyPassword } from "@/lib/auth";
import { jsonError, readJson, setAccountsCookie, withSessionToken } from "@/lib/http";
import { findUserByLogin } from "@/lib/session";
import { mergeAccountTokens, readAccountCookie } from "@/lib/accounts";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const identifier =
    typeof input.identifier === "string"
      ? input.identifier
      : typeof input.email === "string"
        ? input.email
        : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!identifier.trim() || !password) {
    return jsonError("Email or account name and password are required");
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return jsonError("Invalid email, account name or password", 401);
  }

  const ip = clientIp(request) ?? "unknown";
  const ipLimit = rateLimit(`login:ip:${ip}`, 30, 15 * 60 * 1000);
  if (!ipLimit.ok) {
    return rateLimitedResponse(ipLimit.retryAfterSeconds);
  }
  // Per-source-and-account throttle: enough attempts for typos, far short of
  // what guessing a password needs.
  const accountLimit = rateLimit(
    `login:account:${ip}:${identifier.trim().toLowerCase()}`,
    10,
    15 * 60 * 1000,
  );
  if (!accountLimit.ok) {
    return rateLimitedResponse(accountLimit.retryAfterSeconds);
  }

  const lookup = await findUserByLogin(identifier);
  if (lookup.status === "ambiguous") {
    return jsonError(
      "That account name belongs to more than one account. Sign in with your email address instead.",
      409,
    );
  }
  const user = lookup.status === "found" ? lookup.user : null;
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return jsonError("Invalid email, account name or password", 401);
  }
  if (!user.email_verified) {
    return NextResponse.json(
      {
        error:
          "Confirm your email address before signing in. Check your inbox for the link, or request a new one.",
        code: "email_unverified",
        email: user.email,
      },
      { status: 403 },
    );
  }

  let role = user.role;
  if (isAdminEmail(user.email) && role !== "admin") {
    role = "admin";
    const db = await getDb();
    await db.collection("users").updateOne({ id: user.id }, { $set: { role: "admin" } });
  }

  const { sessionToken, tokens } = await readAccountCookie();
  const token = createSessionToken(user.id, user.password_changed_at);
  const nextTokens = mergeAccountTokens(token, sessionToken, tokens);

  const response = NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, name: user.name, role, plan: user.plan },
  });
  withSessionToken(response, token);
  return setAccountsCookie(response, nextTokens);
}

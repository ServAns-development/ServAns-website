import { NextResponse } from "next/server";
import { getDb, isDuplicateKeyError } from "@/lib/db";
import { createSessionToken, hashPassword, isAdminEmail } from "@/lib/auth";
import { jsonError, readJson, setAccountsCookie, withSessionToken } from "@/lib/http";
import { findUserByEmail, isNameTaken } from "@/lib/session";
import { mergeAccountTokens, readAccountCookie } from "@/lib/accounts";
import { newId } from "@/lib/keys";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, rateLimitedResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const registerLimit = rateLimit(
    `register:ip:${clientIp(request) ?? "unknown"}`,
    10,
    60 * 60 * 1000,
  );
  if (!registerLimit.ok) {
    return rateLimitedResponse(registerLimit.retryAfterSeconds);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 60) : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!name) {
    return jsonError("Enter your name");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonError("Enter a valid email address");
  }
  if (password.length < 8) {
    return jsonError("Password must be at least 8 characters");
  }
  if (password.length > 200) {
    return jsonError("Password is too long");
  }
  if (await findUserByEmail(email)) {
    return jsonError("An account with that email already exists", 409);
  }
  if (await isNameTaken(name)) {
    return jsonError("That account name is already in use. Choose a different one.", 409);
  }

  const id = newId();
  const role = isAdminEmail(email) ? "admin" : "user";
  const plan = "free";
  const db = await getDb();
  try {
    await db.collection("users").insertOne({
      id,
      email,
      name,
      password_hash: await hashPassword(password),
      role,
      plan,
      created_at: Date.now(),
    });
  } catch (error) {
    // The pre-checks above are not atomic; a concurrent signup can claim the
    // same email or name between the check and the insert.
    if (isDuplicateKeyError(error)) {
      return jsonError("An account with that email or account name already exists", 409);
    }
    throw error;
  }

  const { sessionToken, tokens } = await readAccountCookie();
  const token = createSessionToken(id);
  const nextTokens = mergeAccountTokens(token, sessionToken, tokens);

  const response = NextResponse.json({
    ok: true,
    user: { id, email, name, role, plan },
  });
  withSessionToken(response, token);
  return setAccountsCookie(response, nextTokens);
}

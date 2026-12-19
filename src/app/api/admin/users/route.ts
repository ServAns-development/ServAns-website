import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin, findUserByEmail, isNameTaken } from "@/lib/session";
import { getDb, isDuplicateKeyError } from "@/lib/db";
import { hashPassword, isAdminEmail } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { newId } from "@/lib/keys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 60) : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const requestedRole = input.role === "admin" ? "admin" : "user";
  const plan = input.plan === "premium" ? "premium" : "free";

  if (!name) {
    return jsonError("Enter a name for the account");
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
  const role = isAdminEmail(email) ? "admin" : requestedRole;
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
      // Admin-created accounts are trusted; only self-registration needs confirmation.
      email_verified: true,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError("An account with that email or account name already exists", 409);
    }
    throw error;
  }

  return NextResponse.json({
    ok: true,
    user: { id, email, name, role, plan },
  });
}

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdminEmail, verifyPassword } from "@/lib/auth";
import { jsonError, readJson, withSession } from "@/lib/http";
import { findUserByEmail } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!email || !password) {
    return jsonError("Email and password are required");
  }

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return jsonError("Invalid email or password", 401);
  }

  let role = user.role;
  if (isAdminEmail(email) && role !== "admin") {
    role = "admin";
    const db = await getDb();
    await db.collection("users").updateOne({ id: user.id }, { $set: { role: "admin" } });
  }

  const response = NextResponse.json({
    ok: true,
    user: { id: user.id, email: user.email, name: user.name, role, plan: user.plan },
  });
  return withSession(response, user.id, user.password_changed_at);
}

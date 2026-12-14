import { NextResponse } from "next/server";
import { getCurrentUser, isNameTaken } from "@/lib/session";
import { getDb, isDuplicateKeyError } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in required", 401);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 60) : "";
  if (!name) {
    return jsonError("Enter your name");
  }
  if (await isNameTaken(name, user.id)) {
    return jsonError("That account name is already in use. Choose a different one.", 409);
  }

  const db = await getDb();
  let result;
  try {
    result = await db.collection("users").updateOne({ id: user.id }, { $set: { name } });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return jsonError("That account name is already in use. Choose a different one.", 409);
    }
    throw error;
  }
  if (result.matchedCount === 0) {
    return jsonError("Account not found", 404);
  }

  return NextResponse.json({ ok: true, name });
}

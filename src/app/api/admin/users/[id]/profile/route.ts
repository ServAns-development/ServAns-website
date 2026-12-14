import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin, isNameTaken } from "@/lib/session";
import { getDb } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await params;
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid request body");
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 60) : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";

  if (!name) {
    return jsonError("Enter a name for the account");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonError("Enter a valid email address");
  }

  const db = await getDb();
  const target = await db
    .collection("users")
    .findOne({ id }, { projection: { _id: 0, id: 1, email: 1 } });
  if (!target) {
    return jsonError("User not found", 404);
  }

  if (await isNameTaken(name, id)) {
    return jsonError("That account name is already in use. Choose a different one.", 409);
  }

  if (email !== String(target.email)) {
    const existing = await db
      .collection("users")
      .findOne({ email }, { projection: { _id: 0, id: 1 } });
    if (existing && String(existing.id) !== id) {
      return jsonError("An account with that email already exists", 409);
    }
  }

  try {
    const result = await db
      .collection("users")
      .updateOne({ id }, { $set: { name, email } });
    if (result.matchedCount === 0) {
      return jsonError("User not found", 404);
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return jsonError("An account with that email or account name already exists", 409);
    }
    throw error;
  }

  // Shares keep a copy of the account name/email for display; keep them in sync.
  await db.collection("servers").updateMany(
    { "shares.user_id": id },
    { $set: { "shares.$[share].name": name, "shares.$[share].email": email } },
    { arrayFilters: [{ "share.user_id": id }] },
  );

  return NextResponse.json({ ok: true, name, email });
}

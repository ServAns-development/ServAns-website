import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { getDb } from "@/lib/db";
import { isOwnerEmail } from "@/lib/auth";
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
  if (id === user.id) {
    return jsonError("You cannot change your own role", 400);
  }

  const body = await readJson(request);
  const role =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).role === "string"
      ? ((body as Record<string, unknown>).role as string)
      : "";
  if (role !== "admin" && role !== "user") {
    return jsonError("Role must be 'admin' or 'user'");
  }

  const db = await getDb();
  const target = await db
    .collection("users")
    .findOne({ id }, { projection: { _id: 0, email: 1 } });
  if (!target) {
    return jsonError("User not found", 404);
  }
  if (role !== "admin" && isOwnerEmail(String(target.email))) {
    return jsonError("The instance owner cannot be demoted", 400);
  }

  const result = await db.collection("users").updateOne({ id }, { $set: { role } });
  if (result.matchedCount === 0) {
    return jsonError("User not found", 404);
  }
  return NextResponse.json({ ok: true, role });
}

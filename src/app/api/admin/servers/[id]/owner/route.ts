import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { getDb } from "@/lib/db";
import { getServer, reassignServerOwner } from "@/lib/servers";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const admin = await getCurrentUser();
  if (!admin || !isAdmin(admin)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await params;
  const server = await getServer(id);
  if (!server) {
    return jsonError("Server not found", 404);
  }

  const body = await readJson(request);
  const userId =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).userId === "string"
      ? ((body as Record<string, unknown>).userId as string)
      : "";
  if (!userId) {
    return jsonError("Choose an account to own this server");
  }
  if (userId === server.user_id) {
    return jsonError("That account already owns this server");
  }

  const db = await getDb();
  const target = await db
    .collection("users")
    .findOne({ id: userId }, { projection: { _id: 0, id: 1, name: 1, email: 1 } });
  if (!target) {
    return jsonError("User not found", 404);
  }

  const updated = await reassignServerOwner(id, userId);
  if (!updated) {
    return jsonError("Server not found", 404);
  }

  return NextResponse.json({
    ok: true,
    owner: {
      id: String(target.id),
      name: String(target.name),
      email: String(target.email),
    },
  });
}

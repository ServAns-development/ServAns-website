import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { getConnections, removeDiscordConnection } from "@/lib/connections";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const admin = await getCurrentUser();
  if (!admin || !isAdmin(admin)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await params;
  const connections = await getConnections(id);
  if (!connections.discord) {
    return jsonError("That account has no Discord connection", 404);
  }

  await removeDiscordConnection(id);
  return NextResponse.json({ ok: true });
}

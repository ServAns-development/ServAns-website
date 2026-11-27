import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { rotateServerKey } from "@/lib/servers";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const rotated = await rotateServerKey(id, user);
  if (!rotated) {
    return jsonError("Server not found", 404);
  }
  return NextResponse.json({
    ok: true,
    key: rotated.key,
    keyPrefix: rotated.server.key_prefix,
  });
}

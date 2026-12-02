import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { acceptServerInvite } from "@/lib/server-invites";
import { jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in to accept this invite", 401);
  }
  const { token } = await params;
  const result = await acceptServerInvite(token, user);
  if (!result.ok) {
    return jsonError(result.error, result.status);
  }
  return NextResponse.json({ ok: true, serverId: result.serverId });
}

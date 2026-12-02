import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getManagedServer } from "@/lib/servers";
import { createServerInvite, revokeServerInvite } from "@/lib/server-invites";
import { getAppUrl } from "@/lib/url";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const server = await getManagedServer(id, user);
  if (!server) {
    return jsonError("Server not found", 404);
  }
  const body = await readJson(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Expected a JSON object");
  }
  const row = body as Record<string, unknown>;
  const result = await createServerInvite(server, user.id, row.permissions);
  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  const appUrl = await getAppUrl();
  return NextResponse.json({
    ok: true,
    invite: result.invite,
    url: `${appUrl}/invite/${result.token}`,
  });
}

export async function DELETE(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const server = await getManagedServer(id, user);
  if (!server) {
    return jsonError("Server not found", 404);
  }
  const body = await readJson(request);
  const inviteId =
    body && typeof body === "object" && !Array.isArray(body)
      ? String((body as Record<string, unknown>).invite_id ?? "")
      : "";
  if (!inviteId) {
    return jsonError("Missing invite id");
  }
  const removed = await revokeServerInvite(server.id, inviteId);
  if (!removed) {
    return jsonError("Invite not found", 404);
  }
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getServerForUser, updateServerSettings } from "@/lib/servers";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    return jsonError("Server not found", 404);
  }
  return NextResponse.json({ settings: server.settings });
}

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const body = await readJson(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Settings must be a JSON object");
  }

  const updated = await updateServerSettings(id, user, body);
  if (!updated) {
    return jsonError("Server not found", 404);
  }
  return NextResponse.json({ ok: true, settings: updated.settings });
}

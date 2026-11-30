import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import {
  addServerShare,
  getManagedServer,
  removeServerShare,
  updateServerShare,
} from "@/lib/servers";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function GET(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const server = await getManagedServer(id, user);
  if (!server) {
    return jsonError("Server not found", 404);
  }
  return NextResponse.json({ shares: server.shares });
}

export async function POST(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const body = await readJson(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Expected a JSON object");
  }
  const row = body as Record<string, unknown>;
  const result = await addServerShare(id, user, text(row.email), row.permissions);
  if (!result.ok) {
    return jsonError(result.error, result.status);
  }
  return NextResponse.json({ ok: true, shares: result.shares });
}

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const body = await readJson(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError("Expected a JSON object");
  }
  const row = body as Record<string, unknown>;
  const result = await updateServerShare(id, user, text(row.user_id), row.permissions);
  if (!result.ok) {
    return jsonError(result.error, result.status);
  }
  return NextResponse.json({ ok: true, shares: result.shares });
}

export async function DELETE(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  const body = await readJson(request);
  const targetUserId =
    body && typeof body === "object" && !Array.isArray(body)
      ? text((body as Record<string, unknown>).user_id)
      : "";
  const result = await removeServerShare(id, user, targetUserId);
  if (!result.ok) {
    return jsonError(result.error, result.status);
  }
  return NextResponse.json({ ok: true, shares: result.shares });
}

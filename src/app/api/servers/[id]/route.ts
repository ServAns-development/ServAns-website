import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { deleteServer, getManagedServer, renameServer } from "@/lib/servers";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  if (!(await getManagedServer(id, user))) {
    return jsonError("Server not found", 404);
  }

  const body = await readJson(request);
  const name =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).name === "string"
      ? ((body as Record<string, unknown>).name as string)
      : "";
  if (!name.trim()) {
    return jsonError("Enter a server name");
  }

  const updated = await renameServer(id, user, name);
  if (!updated) {
    return jsonError("Server not found", 404);
  }
  return NextResponse.json({ ok: true, name: updated.name });
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  const { id } = await params;
  if (!(await deleteServer(id, user))) {
    return jsonError("Server not found", 404);
  }
  return NextResponse.json({ ok: true });
}

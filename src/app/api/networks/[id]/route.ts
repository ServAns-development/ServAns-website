import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin, isPremium } from "@/lib/session";
import {
  deleteNetwork,
  getNetworkForUser,
  renameNetwork,
} from "@/lib/networks";
import { isNetworkActive } from "@/lib/network-membership";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Networks are not available yet.", 403);
  }
  const { id } = await params;
  const network = await getNetworkForUser(id, user);
  if (!network) {
    return jsonError("Network not found", 404);
  }
  if (!(await isNetworkActive(network)) && !isPremium(user) && user.role !== "admin") {
    return jsonError(
      "This network is paused on the Free plan. Upgrade to Premium to edit it.",
      403,
    );
  }
  const body = await readJson(request);
  const name =
    body && typeof body === "object" && typeof (body as Record<string, unknown>).name === "string"
      ? ((body as Record<string, unknown>).name as string)
      : "";
  if (!name.trim()) {
    return jsonError("Enter a network name");
  }
  const updated = await renameNetwork(id, user, name);
  if (!updated) {
    return jsonError("Network not found", 404);
  }
  return NextResponse.json({ ok: true, name: updated.name });
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Not signed in", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Networks are not available yet.", 403);
  }
  const { id } = await params;
  const removed = await deleteNetwork(id, user);
  if (!removed) {
    return jsonError("Network not found", 404);
  }
  return NextResponse.json({ ok: true });
}

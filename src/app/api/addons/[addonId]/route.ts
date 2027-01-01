import { NextResponse } from "next/server";
import { deleteAddon, getAddon } from "@/lib/addons";
import { authenticateAddonRequest } from "@/lib/addon-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Returns one addon with its tabs and latest tab data. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ addonId: string }> },
) {
  const auth = await authenticateAddonRequest(request);
  if ("response" in auth) {
    return auth.response;
  }
  const { addonId } = await params;
  const addon = await getAddon(auth.server.id, addonId);
  if (!addon) {
    return NextResponse.json({ error: `Addon '${addonId}' is not registered` }, { status: 404 });
  }
  return NextResponse.json({ ok: true, addon, fetchedAt: Date.now() });
}

/** Removes an addon and all of its tabs from the server's dashboard. */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ addonId: string }> },
) {
  const auth = await authenticateAddonRequest(request);
  if ("response" in auth) {
    return auth.response;
  }
  const { addonId } = await params;
  const deleted = await deleteAddon(auth.server.id, addonId);
  if (!deleted) {
    return NextResponse.json({ error: `Addon '${addonId}' is not registered` }, { status: 404 });
  }
  return NextResponse.json({ ok: true, deleted: addonId, deletedAt: Date.now() });
}

import { NextResponse } from "next/server";
import { AddonValidationError, listAddons, registerAddon } from "@/lib/addons";
import { authenticateAddonRequest, readAddonBody } from "@/lib/addon-http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lists every addon registered for the server that owns the bearer key. */
export async function GET(request: Request) {
  const auth = await authenticateAddonRequest(request);
  if ("response" in auth) {
    return auth.response;
  }
  const addons = await listAddons(auth.server.id);
  return NextResponse.json({ ok: true, addons, fetchedAt: Date.now() });
}

/**
 * Registers or updates an addon and its tab definitions for the server.
 * Tabs that omit `blocks` keep the data they already have on the dashboard.
 */
export async function POST(request: Request) {
  const auth = await authenticateAddonRequest(request);
  if ("response" in auth) {
    return auth.response;
  }
  const parsed = await readAddonBody(request);
  if ("response" in parsed) {
    return parsed.response;
  }
  try {
    const addon = await registerAddon(auth.server.id, parsed.body);
    return NextResponse.json({ ok: true, addon, registeredAt: Date.now() });
  } catch (error) {
    if (error instanceof AddonValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Addon registration failed", error);
    return NextResponse.json({ error: "Could not store addon" }, { status: 500 });
  }
}

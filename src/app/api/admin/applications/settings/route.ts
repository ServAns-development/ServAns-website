import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { getApplicationSettings, setApplicationSettings } from "@/lib/applications";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }
  return NextResponse.json({ settings: await getApplicationSettings() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const body = await readJson(request);
  const open =
    body && typeof body === "object" ? (body as Record<string, unknown>).open : undefined;
  if (typeof open !== "boolean") {
    return jsonError("Open must be true or false");
  }

  const settings = await setApplicationSettings(open);
  return NextResponse.json({ ok: true, settings });
}

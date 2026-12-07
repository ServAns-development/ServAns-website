import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { createApplication, parseApplicationDraft } from "@/lib/applications";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const body = await readJson(request);
  const draftValue =
    body && typeof body === "object" ? (body as Record<string, unknown>).application : null;
  const parsed = parseApplicationDraft(draftValue);
  if (!parsed.ok) {
    return jsonError(parsed.error);
  }

  const application = await createApplication(parsed.draft);
  return NextResponse.json({ ok: true, application });
}

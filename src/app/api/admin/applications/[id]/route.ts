import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import {
  deleteApplication,
  parseApplicationDraft,
  setApplicationOpen,
  updateApplication,
} from "@/lib/applications";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await params;
  const body = await readJson(request);
  const input = body && typeof body === "object" ? (body as Record<string, unknown>) : {};

  if ("application" in input) {
    const parsed = parseApplicationDraft(input.application);
    if (!parsed.ok) {
      return jsonError(parsed.error);
    }
    const application = await updateApplication(id, parsed.draft);
    if (!application) {
      return jsonError("Application not found", 404);
    }
    return NextResponse.json({ ok: true, application });
  }

  if (typeof input.open === "boolean") {
    const application = await setApplicationOpen(id, input.open);
    if (!application) {
      return jsonError("Application not found", 404);
    }
    return NextResponse.json({ ok: true, application });
  }

  return jsonError("Nothing to update");
}

export async function DELETE(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await params;
  const deleted = await deleteApplication(id);
  if (!deleted) {
    return jsonError("Application not found", 404);
  }
  return NextResponse.json({ ok: true });
}

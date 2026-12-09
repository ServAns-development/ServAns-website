import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { roadmapStore } from "@/lib/roadmap-store";
import { normalizeRoadmapEntryInput } from "@/lib/roadmap";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in required", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const body = await readJson(request);
  const raw = body && typeof body === "object" && "entry" in body
    ? (body as Record<string, unknown>).entry
    : body;
  const validation = normalizeRoadmapEntryInput(raw);
  if (!validation.ok) {
    return NextResponse.json(
      { error: "Please fix the highlighted fields.", fields: validation.errors },
      { status: 422 },
    );
  }

  const { id } = await context.params;
  try {
    const entry = await roadmapStore.updateEntry(id, validation.value);
    if (!entry) {
      return jsonError("Roadmap entry not found", 404);
    }
    return NextResponse.json({ ok: true, entry });
  } catch (error) {
    console.error("[api] Could not update the roadmap entry:", error);
    return jsonError("Could not update the roadmap entry.", 500);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in required", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const { id } = await context.params;
  try {
    const removed = await roadmapStore.deleteEntry(id);
    if (!removed) {
      return jsonError("Roadmap entry not found", 404);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api] Could not delete the roadmap entry:", error);
    return jsonError("Could not delete the roadmap entry.", 500);
  }
}

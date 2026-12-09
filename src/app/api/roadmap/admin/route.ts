import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import { readAdminRoadmap, roadmapStore } from "@/lib/roadmap-store";
import { normalizeRoadmapEntryInput } from "@/lib/roadmap";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError("Sign in required", 401);
  }
  if (!isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }
  try {
    return NextResponse.json(await readAdminRoadmap(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api] Could not load the roadmap admin data:", error);
    return jsonError("Could not load the roadmap entries.", 500);
  }
}

export async function POST(request: Request) {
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

  try {
    const entry = await roadmapStore.createEntry(validation.value);
    return NextResponse.json({ ok: true, entry }, { status: 201 });
  } catch (error) {
    console.error("[api] Could not create the roadmap entry:", error);
    return jsonError("Could not create the roadmap entry.", 500);
  }
}

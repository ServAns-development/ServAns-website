import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/session";
import {
  getAnnouncement,
  isAnnouncementPlacement,
  isAnnouncementPreset,
  setAnnouncement,
  type Announcement,
} from "@/lib/announcements";
import { jsonError, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }
  return NextResponse.json({ announcement: await getAnnouncement() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) {
    return jsonError("Admin access required", 403);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object" || !("announcement" in body)) {
    return jsonError("Nothing to update");
  }

  const value = (body as Record<string, unknown>).announcement;
  if (value === null) {
    await setAnnouncement(null);
    return NextResponse.json({ ok: true, announcement: null });
  }
  if (!value || typeof value !== "object") {
    return jsonError("Announcement must be an object or null");
  }

  const draft = value as Record<string, unknown>;
  const text = typeof draft.text === "string" ? draft.text.trim() : "";
  if (text.length === 0) {
    return jsonError("Announcement text is required");
  }
  if (text.length > 500) {
    return jsonError("Announcement text must be 500 characters or fewer");
  }
  if (!isAnnouncementPreset(draft.preset)) {
    return jsonError("Preset must be 'danger', 'info' or 'good'");
  }
  if (!isAnnouncementPlacement(draft.placement)) {
    return jsonError("Placement must be 'landing', 'dashboard' or 'both'");
  }

  const announcement: Announcement = {
    preset: draft.preset,
    placement: draft.placement,
    text,
    updated_at: Date.now(),
  };
  await setAnnouncement(announcement);
  return NextResponse.json({ ok: true, announcement });
}

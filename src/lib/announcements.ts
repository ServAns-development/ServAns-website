import { getDb } from "./db";

const SETTINGS_ID = "global";

export type AnnouncementPreset = "danger" | "info" | "good";
export type AnnouncementPlacement = "landing" | "dashboard" | "both";

export interface Announcement {
  preset: AnnouncementPreset;
  placement: AnnouncementPlacement;
  text: string;
  updated_at: number;
}

type SettingsDoc = {
  _id: string;
  announcement?: Announcement | null;
};

export function isAnnouncementPreset(value: unknown): value is AnnouncementPreset {
  return value === "danger" || value === "info" || value === "good";
}

export function isAnnouncementPlacement(value: unknown): value is AnnouncementPlacement {
  return value === "landing" || value === "dashboard" || value === "both";
}

export async function getAnnouncement(): Promise<Announcement | null> {
  try {
    const db = await getDb();
    const doc = await db.collection<SettingsDoc>("settings").findOne({ _id: SETTINGS_ID });
    const value = doc?.announcement;

    if (!value || typeof value.text !== "string" || value.text.trim().length === 0) {
      return null;
    }

    return {
      preset: isAnnouncementPreset(value.preset) ? value.preset : "info",
      placement: isAnnouncementPlacement(value.placement) ? value.placement : "both",
      text: value.text.trim(),
      updated_at: Number(value.updated_at) || 0,
    };
  } catch {
    // The banner is optional. A database hiccup should not take down the
    // landing page or the rest of the dashboard.
    return null;
  }
}

export async function setAnnouncement(announcement: Announcement | null): Promise<void> {
  const db = await getDb();
  await db
    .collection<SettingsDoc>("settings")
    .updateOne({ _id: SETTINGS_ID }, { $set: { announcement } }, { upsert: true });
}

/** Returns the announcement only when it targets the given surface. */
export function announcementFor(
  announcement: Announcement | null,
  placement: "landing" | "dashboard",
): Announcement | null {
  if (!announcement) {
    return null;
  }
  return announcement.placement === placement || announcement.placement === "both"
    ? announcement
    : null;
}

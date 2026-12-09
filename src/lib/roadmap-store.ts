import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import {
  computeRoadmapStats,
  type PublicRoadmap,
  type RoadmapEntry,
  type RoadmapEntryDraft,
  type RoadmapHistory,
  type RoadmapHistoryAction,
} from "./roadmap";

export type AdminRoadmap = {
  entries: RoadmapEntry[];
  history: RoadmapHistory[];
};

type EntryChange = {
  action: RoadmapHistoryAction;
  from: string | null;
  to: string | null;
};

function sameTags(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((tag, index) => tag === b[index]);
}

function describeChange(current: RoadmapEntry, next: RoadmapEntryDraft): EntryChange | null {
  if (current.status !== next.status) {
    return {
      action: next.status === "completed" ? "completed" : "status",
      from: current.status,
      to: next.status,
    };
  }

  if (current.isPublic !== next.isPublic) {
    return {
      action: next.isPublic ? "published" : "unpublished",
      from: current.isPublic ? "private" : "public",
      to: next.isPublic ? "public" : "private",
    };
  }

  const changed =
    current.title !== next.title ||
    current.description !== next.description ||
    current.details !== next.details ||
    current.category !== next.category ||
    current.priority !== next.priority ||
    current.progress !== next.progress ||
    current.estimatedRelease !== next.estimatedRelease ||
    !sameTags(current.tags, next.tags);

  return changed ? { action: "updated", from: null, to: null } : null;
}

function makeHistory(
  entry: RoadmapEntry,
  action: RoadmapHistoryAction,
  from: string | null,
  to: string | null,
  at: string,
  isPublic = entry.isPublic,
): RoadmapHistory {
  return {
    id: randomUUID(),
    featureId: entry.id,
    featureTitle: entry.title,
    action,
    from,
    to,
    at,
    isPublic,
  };
}

function sortEntries(entries: RoadmapEntry[]): RoadmapEntry[] {
  return entries
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title));
}

async function readEntries(): Promise<RoadmapEntry[]> {
  const db = await getDb();
  return (await db
    .collection("roadmap_entries")
    .find({}, { projection: { _id: 0 } })
    .toArray()) as unknown as RoadmapEntry[];
}

async function readHistory(): Promise<RoadmapHistory[]> {
  const db = await getDb();
  return (await db
    .collection("roadmap_history")
    .find({}, { projection: { _id: 0 } })
    .sort({ at: -1 })
    .toArray()) as unknown as RoadmapHistory[];
}

async function insertEntry(entry: RoadmapEntry): Promise<void> {
  const db = await getDb();
  await db.collection("roadmap_entries").insertOne({ ...entry });
}

async function replaceEntry(entry: RoadmapEntry): Promise<void> {
  const db = await getDb();
  await db
    .collection("roadmap_entries")
    .replaceOne({ id: entry.id }, { ...entry }, { upsert: true });
}

async function removeEntry(id: string): Promise<void> {
  const db = await getDb();
  await db.collection("roadmap_entries").deleteOne({ id });
}

async function addHistory(history: RoadmapHistory): Promise<void> {
  const db = await getDb();
  await db.collection("roadmap_history").insertOne({ ...history });
}

async function listEntries(): Promise<RoadmapEntry[]> {
  return sortEntries(await readEntries());
}

async function getEntry(id: string): Promise<RoadmapEntry | null> {
  const entries = await readEntries();
  return entries.find((entry) => entry.id === id) ?? null;
}

async function createEntry(input: RoadmapEntryDraft): Promise<RoadmapEntry> {
  const now = new Date().toISOString();
  const entry: RoadmapEntry = {
    ...input,
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  await insertEntry(entry);
  await addHistory(makeHistory(entry, "created", null, null, now));
  return entry;
}

async function updateEntry(id: string, input: RoadmapEntryDraft): Promise<RoadmapEntry | null> {
  const current = await getEntry(id);
  if (!current) {
    return null;
  }
  const change = describeChange(current, input);
  if (!change) {
    return current;
  }
  const now = new Date().toISOString();
  const updated: RoadmapEntry = {
    ...input,
    id,
    createdAt: current.createdAt,
    updatedAt: now,
  };
  await replaceEntry(updated);
  await addHistory(makeHistory(updated, change.action, change.from, change.to, now));
  return updated;
}

async function deleteEntry(id: string): Promise<boolean> {
  const current = await getEntry(id);
  if (!current) {
    return false;
  }
  await removeEntry(id);
  // The entry no longer exists, so this snapshot is only kept for audits and
  // never appears on the public roadmap.
  await addHistory(
    makeHistory(current, "deleted", null, null, new Date().toISOString(), false),
  );
  return true;
}

async function listHistory(limit = 50, featureIds?: string[]): Promise<RoadmapHistory[]> {
  const wanted = featureIds ? new Set(featureIds) : null;
  return (await readHistory())
    .filter((entry) => (wanted ? wanted.has(entry.featureId) : true))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, Math.max(0, limit));
}

export const roadmapStore = {
  listEntries,
  getEntry,
  createEntry,
  updateEntry,
  deleteEntry,
  listHistory,
};

export function roadmapStoreLabel(): string {
  return "MongoDB";
}

/**
 * Everything the public roadmap is allowed to see: public entries only, and
 * history rows that belonged to a currently-public feature while it was public.
 */
export async function readPublicRoadmap(): Promise<PublicRoadmap> {
  const entries = sortEntries((await listEntries()).filter((entry) => entry.isPublic));
  const ids = entries.map((entry) => entry.id);
  const history =
    ids.length === 0
      ? []
      : (await listHistory(60, ids)).filter(
          (entry) => entry.isPublic && entry.action !== "deleted",
        );

  return {
    entries,
    history,
    stats: computeRoadmapStats(entries),
    lastUpdated: entries[0]?.updatedAt ?? null,
  };
}

export async function readAdminRoadmap(): Promise<AdminRoadmap> {
  return {
    entries: await listEntries(),
    history: await listHistory(200),
  };
}

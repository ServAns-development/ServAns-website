/**
 * Public roadmap types, validation and statistics.
 *
 * This module is intentionally free of Node.js imports so the browser and the
 * server can share the exact same statuses, priority ordering and validation.
 */

export const ROADMAP_STATUSES = [
  "planned",
  "in-progress",
  "completed",
  "on-hold",
  "cancelled",
] as const;

export type RoadmapStatus = (typeof ROADMAP_STATUSES)[number];

export const ROADMAP_PRIORITIES = ["low", "medium", "high", "critical"] as const;

export type RoadmapPriority = (typeof ROADMAP_PRIORITIES)[number];

export const MAX_ROADMAP_TAGS = 8;
export const MAX_TAG_LENGTH = 24;

export type RoadmapEntryDraft = {
  title: string;
  description: string;
  details: string;
  status: RoadmapStatus;
  category: string;
  tags: string[];
  priority: RoadmapPriority;
  progress: number | null;
  estimatedRelease: string | null;
  isPublic: boolean;
};

export type RoadmapEntry = RoadmapEntryDraft & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export type RoadmapHistoryAction =
  | "created"
  | "updated"
  | "status"
  | "completed"
  | "published"
  | "unpublished"
  | "deleted";

export type RoadmapHistory = {
  id: string;
  featureId: string;
  featureTitle: string;
  action: RoadmapHistoryAction;
  /** Previous status or value, when the action has one. */
  from: string | null;
  /** New status or value, when the action has one. */
  to: string | null;
  at: string;
  /** Snapshot of the feature's visibility at the time of the change. */
  isPublic: boolean;
};

export type RoadmapStats = {
  total: number;
  planned: number;
  inProgress: number;
  completed: number;
  onHold: number;
  cancelled: number;
  /** Weighted progress across planned, in-progress and completed entries. */
  completion: number;
};

export type PublicRoadmap = {
  entries: RoadmapEntry[];
  history: RoadmapHistory[];
  stats: RoadmapStats;
  lastUpdated: string | null;
};

export type RoadmapValidationResult =
  | { ok: true; value: RoadmapEntryDraft }
  | { ok: false; errors: Record<string, string> };

export const EMPTY_ROADMAP_DRAFT: RoadmapEntryDraft = {
  title: "",
  description: "",
  details: "",
  status: "planned",
  category: "General",
  tags: [],
  priority: "medium",
  progress: null,
  estimatedRelease: null,
  isPublic: true,
};

export function isRoadmapStatus(value: unknown): value is RoadmapStatus {
  return typeof value === "string" && (ROADMAP_STATUSES as readonly string[]).includes(value);
}

export function isRoadmapPriority(value: unknown): value is RoadmapPriority {
  return typeof value === "string" && (ROADMAP_PRIORITIES as readonly string[]).includes(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function trimmed(value: unknown): string {
  return text(value).trim();
}

function parseTags(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const entry of value) {
    const tag = trimmed(entry).replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);
    if (!tag) {
      continue;
    }
    const key = tag.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    tags.push(tag);
    if (tags.length === MAX_ROADMAP_TAGS) {
      break;
    }
  }
  return tags;
}

function parseEstimatedRelease(value: unknown): string | null {
  const raw = trimmed(value);
  if (!raw) {
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return null;
  }
  const date = new Date(`${raw}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) {
    return null;
  }
  return raw;
}

function parseProgress(value: unknown): { value: number | null; error?: string } {
  if (value === null || value === undefined || value === "") {
    return { value: null };
  }
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) {
    return { value: null, error: "Progress must be a number between 0 and 100." };
  }
  if (number < 0 || number > 100) {
    return { value: null, error: "Progress must be between 0 and 100." };
  }
  return { value: Math.round(number) };
}

/**
 * Normalises and validates an entry coming from the admin API. Every field is
 * bounded so a malformed request can never poison the public roadmap.
 */
export function normalizeRoadmapEntryInput(input: unknown): RoadmapValidationResult {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const title = trimmed(raw.title).replace(/\s+/g, " ");
  if (title.length < 3) {
    errors.title = "Title must be at least 3 characters.";
  } else if (title.length > 120) {
    errors.title = "Title must be 120 characters or fewer.";
  }

  const description = trimmed(raw.description);
  if (description.length < 10) {
    errors.description = "Description must be at least 10 characters.";
  } else if (description.length > 2000) {
    errors.description = "Description must be 2000 characters or fewer.";
  }

  const details = trimmed(raw.details);
  if (details.length > 8000) {
    errors.details = "Additional details must be 8000 characters or fewer.";
  }

  const statusRaw = trimmed(raw.status) || "planned";
  if (!isRoadmapStatus(statusRaw)) {
    errors.status = "Choose a valid status.";
  }
  const status: RoadmapStatus = isRoadmapStatus(statusRaw) ? statusRaw : "planned";

  let category = trimmed(raw.category).replace(/\s+/g, " ");
  if (!category) {
    category = "General";
  }
  if (category.length > 60) {
    errors.category = "Category must be 60 characters or fewer.";
  }

  const priorityRaw = trimmed(raw.priority) || "medium";
  if (!isRoadmapPriority(priorityRaw)) {
    errors.priority = "Choose a valid priority.";
  }
  const priority: RoadmapPriority = isRoadmapPriority(priorityRaw) ? priorityRaw : "medium";

  const estimatedRaw = trimmed(raw.estimatedRelease);
  const estimatedRelease = parseEstimatedRelease(estimatedRaw);
  if (estimatedRaw && !estimatedRelease) {
    errors.estimatedRelease = "Enter a valid date.";
  }

  const tags = parseTags(raw.tags);
  if (raw.tags !== undefined && !Array.isArray(raw.tags)) {
    errors.tags = "Tags must be a list.";
  } else if (Array.isArray(raw.tags) && raw.tags.length > MAX_ROADMAP_TAGS) {
    errors.tags = `Use at most ${MAX_ROADMAP_TAGS} tags.`;
  }

  const parsedProgress = parseProgress(raw.progress);
  if (parsedProgress.error) {
    errors.progress = parsedProgress.error;
  }
  const progress = status === "completed" ? 100 : parsedProgress.value;

  if (raw.isPublic !== undefined && typeof raw.isPublic !== "boolean") {
    errors.isPublic = "Visibility must be public or private.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      title,
      description,
      details,
      status,
      category,
      tags,
      priority,
      progress,
      estimatedRelease,
      isPublic: raw.isPublic !== false,
    },
  };
}

export function roadmapEntryToDraft(entry: RoadmapEntry): RoadmapEntryDraft {
  return {
    title: entry.title,
    description: entry.description,
    details: entry.details,
    status: entry.status,
    category: entry.category,
    tags: entry.tags,
    priority: entry.priority,
    progress: entry.progress,
    estimatedRelease: entry.estimatedRelease,
    isPublic: entry.isPublic,
  };
}

export function computeRoadmapStats(entries: RoadmapEntry[]): RoadmapStats {
  const stats: RoadmapStats = {
    total: entries.length,
    planned: 0,
    inProgress: 0,
    completed: 0,
    onHold: 0,
    cancelled: 0,
    completion: 0,
  };

  let active = 0;
  let points = 0;

  for (const entry of entries) {
    switch (entry.status) {
      case "planned":
        stats.planned += 1;
        active += 1;
        break;
      case "in-progress":
        stats.inProgress += 1;
        active += 1;
        points += Math.min(100, Math.max(0, entry.progress ?? 0));
        break;
      case "completed":
        stats.completed += 1;
        active += 1;
        points += 100;
        break;
      case "on-hold":
        stats.onHold += 1;
        break;
      case "cancelled":
        stats.cancelled += 1;
        break;
    }
  }

  stats.completion = active > 0 ? Math.min(100, Math.round(points / active)) : 0;
  return stats;
}

/** Higher number = more urgent, used for the priority sort. */
export const ROADMAP_PRIORITY_RANK: Record<RoadmapPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

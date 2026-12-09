import {
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Eye,
  EyeOff,
  PauseCircle,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type {
  RoadmapHistory,
  RoadmapHistoryAction,
  RoadmapPriority,
  RoadmapStatus,
} from "@/lib/roadmap";

export type RoadmapStatusMeta = {
  label: string;
  description: string;
  /** Full badge treatment, used on cards and in the admin list. */
  badge: string;
  dot: string;
  /** Icon treatment for the public section headings. */
  iconBox: string;
  icon: LucideIcon;
};

export const ROADMAP_STATUS_META: Record<RoadmapStatus, RoadmapStatusMeta> = {
  planned: {
    label: "Planned",
    description: "Features we intend to develop.",
    badge: "border-sky-400/20 bg-sky-400/10 text-sky-300",
    dot: "bg-sky-400",
    iconBox: "border-sky-400/20 bg-sky-400/10 text-sky-300",
    icon: CalendarClock,
  },
  "in-progress": {
    label: "In progress",
    description: "Features currently being developed.",
    badge: "border-accent/30 bg-accent/10 text-accent",
    dot: "bg-accent",
    iconBox: "border-accent/30 bg-accent/10 text-accent",
    icon: CircleDot,
  },
  completed: {
    label: "Completed",
    description: "Finished and shipped features.",
    badge: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    dot: "bg-emerald-400",
    iconBox: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    icon: CheckCircle2,
  },
  "on-hold": {
    label: "On hold",
    description: "Features temporarily postponed.",
    badge: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    dot: "bg-amber-400",
    iconBox: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    icon: PauseCircle,
  },
  cancelled: {
    label: "Cancelled",
    description: "Features we decided not to implement.",
    badge: "border-rose-400/20 bg-rose-400/10 text-rose-300",
    dot: "bg-rose-400",
    iconBox: "border-rose-400/20 bg-rose-400/10 text-rose-300",
    icon: XCircle,
  },
};

export type RoadmapPriorityMeta = {
  label: string;
  badge: string;
  dot: string;
};

export const ROADMAP_PRIORITY_META: Record<RoadmapPriority, RoadmapPriorityMeta> = {
  low: {
    label: "Low",
    badge: "border-line/10 bg-overlay/[0.03] text-ink-400",
    dot: "bg-ink-500",
  },
  medium: {
    label: "Medium",
    badge: "border-sky-400/20 bg-sky-400/10 text-sky-300",
    dot: "bg-sky-400",
  },
  high: {
    label: "High",
    badge: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    dot: "bg-amber-400",
  },
  critical: {
    label: "Critical",
    badge: "border-rose-400/20 bg-rose-400/10 text-rose-300",
    dot: "bg-rose-400",
  },
};

export type RoadmapActionMeta = {
  icon: LucideIcon;
  iconBox: string;
  label: (history: RoadmapHistory) => string;
};

export const ROADMAP_ACTION_META: Record<RoadmapHistoryAction, RoadmapActionMeta> = {
  created: {
    icon: Plus,
    iconBox: "border-sky-400/20 bg-sky-400/10 text-sky-300",
    label: () => "New feature added",
  },
  updated: {
    icon: RefreshCw,
    iconBox: "border-line/10 bg-overlay/[0.04] text-ink-300",
    label: () => "Feature updated",
  },
  status: {
    icon: ArrowRightLeft,
    iconBox: "border-accent/30 bg-accent/10 text-accent",
    label: (history) =>
      history.to && isKnownStatus(history.to)
        ? `Moved to ${ROADMAP_STATUS_META[history.to].label.toLowerCase()}`
        : "Feature status changed",
  },
  completed: {
    icon: CheckCircle2,
    iconBox: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    label: () => "Feature completed",
  },
  published: {
    icon: Eye,
    iconBox: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    label: () => "Feature published",
  },
  unpublished: {
    icon: EyeOff,
    iconBox: "border-line/10 bg-overlay/[0.04] text-ink-400",
    label: () => "Feature hidden",
  },
  deleted: {
    icon: Trash2,
    iconBox: "border-rose-400/20 bg-rose-400/10 text-rose-300",
    label: () => "Feature removed",
  },
};

function isKnownStatus(value: string): value is RoadmapStatus {
  return value in ROADMAP_STATUS_META;
}

export const DEFAULT_ROADMAP_CATEGORIES = [
  "General",
  "Website",
  "Dashboard",
  "Bot",
  "Integrations",
  "Community",
];

export function formatRoadmapDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatRoadmapDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return `${date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  })} UTC`;
}

export function statusLabel(status: RoadmapStatus): string {
  return ROADMAP_STATUS_META[status].label;
}

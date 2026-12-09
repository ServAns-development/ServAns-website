import { Eye, EyeOff, FolderOpen } from "lucide-react";
import type { RoadmapPriority, RoadmapStatus } from "@/lib/roadmap";
import { ROADMAP_PRIORITY_META, ROADMAP_STATUS_META } from "./meta";

export function RoadmapStatusBadge({
  status,
  className = "",
}: {
  status: RoadmapStatus;
  className?: string;
}) {
  const meta = ROADMAP_STATUS_META[status];
  return (
    <span className={`badge ${meta.badge} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function RoadmapPriorityBadge({
  priority,
  className = "",
}: {
  priority: RoadmapPriority;
  className?: string;
}) {
  const meta = ROADMAP_PRIORITY_META[priority];
  return (
    <span className={`badge ${meta.badge} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label} priority
    </span>
  );
}

export function RoadmapCategoryBadge({
  category,
  className = "",
}: {
  category: string;
  className?: string;
}) {
  return (
    <span className={`badge border-line/10 bg-overlay/[0.03] text-ink-300 ${className}`}>
      <FolderOpen className="h-3 w-3" />
      {category}
    </span>
  );
}

export function RoadmapVisibilityBadge({
  isPublic,
  className = "",
}: {
  isPublic: boolean;
  className?: string;
}) {
  return isPublic ? (
    <span className={`badge border-emerald-400/20 bg-emerald-400/10 text-emerald-300 ${className}`}>
      <Eye className="h-3 w-3" />
      Public
    </span>
  ) : (
    <span className={`badge border-amber-400/20 bg-amber-400/10 text-amber-300 ${className}`}>
      <EyeOff className="h-3 w-3" />
      Private
    </span>
  );
}

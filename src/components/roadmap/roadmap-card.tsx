import { ChevronDown, Clock3, Tag, Target } from "lucide-react";
import type { RoadmapEntry } from "@/lib/roadmap";
import { formatRoadmapDate } from "./meta";
import {
  RoadmapCategoryBadge,
  RoadmapPriorityBadge,
  RoadmapStatusBadge,
} from "./roadmap-badges";

export function RoadmapCard({
  entry,
  expanded,
  onToggle,
}: {
  entry: RoadmapEntry;
  expanded: boolean;
  onToggle: () => void;
}) {
  const panelId = `roadmap-detail-${entry.id}`;
  const visibleTags = entry.tags.slice(0, 2);
  const hiddenTags = entry.tags.length - visibleTags.length;

  return (
    <article className="card card-hover flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full flex-col p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60 sm:p-5"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 flex-1">
            <span className="flex flex-nowrap items-center gap-1.5 overflow-hidden">
              <RoadmapStatusBadge status={entry.status} />
              <RoadmapCategoryBadge category={entry.category} />
            </span>
            <span
              className={`mt-2.5 text-[15px] font-medium leading-6 text-fg ${
                expanded ? "block" : "line-clamp-2 min-h-12"
              }`}
            >
              {entry.title}
            </span>
            <span
              title={entry.description}
              className={`mt-1 whitespace-pre-line text-sm leading-6 text-ink-400 ${
                expanded ? "block" : "line-clamp-2 min-h-12"
              }`}
            >
              {entry.description}
            </span>
          </span>
          <span
            className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.03] text-ink-400 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          >
            <ChevronDown className="h-4 w-4" />
          </span>
        </span>

        <span className="mt-3 flex min-h-5 items-center justify-between gap-3 overflow-hidden whitespace-nowrap text-[11px] text-ink-500">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Target className="h-3 w-3 shrink-0" />
            <RoadmapPriorityBadge priority={entry.priority} className="border-0 bg-transparent px-0 py-0" />
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5">
            <Clock3 className="h-3 w-3" />
            Updated {formatRoadmapDate(entry.updatedAt)}
          </span>
        </span>

        {entry.progress !== null ? (
          <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-overlay/[0.06]">
            <span
              className="block h-full rounded-full bg-accent/80"
              style={{ width: `${Math.max(entry.progress === 0 ? 0 : 3, entry.progress)}%` }}
            />
          </span>
        ) : (
          <span className="mt-3 block h-1.5" aria-hidden="true" />
        )}

        <span className="mt-3 flex h-6 flex-nowrap items-center gap-1.5 overflow-hidden">
          {visibleTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line/[0.08] bg-overlay/[0.03] px-2 py-0.5 text-[10px] text-ink-400"
            >
              <Tag className="h-2.5 w-2.5" />
              {tag}
            </span>
          ))}
          {hiddenTags > 0 && (
            <span className="shrink-0 text-[10px] text-ink-600">+{hiddenTags} more</span>
          )}
        </span>
      </button>

      {expanded && (
        <div
          id={panelId}
          className="animate-fade-up border-t border-line/[0.07] bg-overlay/[0.015] px-4 py-4 sm:px-5"
        >
          {entry.details && (
            <p className="whitespace-pre-line text-sm leading-6 text-ink-300">{entry.details}</p>
          )}

          <dl className="mt-4 grid gap-x-6 gap-y-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Status</dt>
              <dd className="mt-1">
                <RoadmapStatusBadge status={entry.status} />
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Priority</dt>
              <dd className="mt-1">
                <RoadmapPriorityBadge priority={entry.priority} />
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Category</dt>
              <dd className="mt-1 text-ink-200">{entry.category}</dd>
            </div>
            {entry.progress !== null && (
              <div>
                <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
                  Progress
                </dt>
                <dd className="mt-1 text-ink-200">{entry.progress}% complete</dd>
              </div>
            )}
            {entry.estimatedRelease && (
              <div>
                <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
                  Estimated release
                </dt>
                <dd className="mt-1 text-ink-200">
                  <time dateTime={entry.estimatedRelease}>
                    {formatRoadmapDate(entry.estimatedRelease)}
                  </time>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Created</dt>
              <dd className="mt-1 text-ink-200">
                <time dateTime={entry.createdAt}>{formatRoadmapDate(entry.createdAt)}</time>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
                Last updated
              </dt>
              <dd className="mt-1 text-ink-200">
                <time dateTime={entry.updatedAt}>{formatRoadmapDate(entry.updatedAt)}</time>
              </dd>
            </div>
          </dl>

          {entry.tags.length > 0 && (
            <div className="mt-4 border-t border-line/[0.06] pt-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Tags</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {entry.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-line/[0.08] bg-overlay/[0.03] px-2 py-0.5 text-[10px] text-ink-300"
                  >
                    <Tag className="h-2.5 w-2.5" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Map as MapIcon, RotateCcw, Search, SearchX } from "lucide-react";
import {
  ROADMAP_PRIORITY_RANK,
  ROADMAP_STATUSES,
  type RoadmapEntry,
  type RoadmapStatus,
} from "@/lib/roadmap";
import { ROADMAP_STATUS_META } from "./meta";
import { RoadmapCard } from "./roadmap-card";

type StatusFilter = RoadmapStatus | "all";
type SortMode = "updated" | "priority";

const SORT_LABELS: Record<SortMode, string> = {
  updated: "Recently updated",
  priority: "Priority",
};

export function RoadmapBrowser({ entries }: { entries: RoadmapEntry[] }) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [category, setCategory] = useState("all");
  const [tag, setTag] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("updated");
  const [expanded, setExpanded] = useState<string[]>([]);

  const categories = useMemo(
    () =>
      Array.from(new Set(entries.map((entry) => entry.category)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [entries],
  );

  const tags = useMemo(
    () =>
      Array.from(new Set(entries.flatMap((entry) => entry.tags)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [entries],
  );

  const counts = useMemo(() => {
    const next: Record<RoadmapStatus, number> = {
      planned: 0,
      "in-progress": 0,
      completed: 0,
      "on-hold": 0,
      cancelled: 0,
    };
    for (const entry of entries) {
      next[entry.status] += 1;
    }
    return next;
  }, [entries]);

  const hasFilters =
    status !== "all" || category !== "all" || tag !== "all" || query.trim().length > 0 || sort !== "updated";

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    const result = entries.filter((entry) => {
      if (status !== "all" && entry.status !== status) {
        return false;
      }
      if (category !== "all" && entry.category !== category) {
        return false;
      }
      if (tag !== "all" && !entry.tags.includes(tag)) {
        return false;
      }
      if (search) {
        const haystack = [
          entry.title,
          entry.description,
          entry.category,
          ...entry.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) {
          return false;
        }
      }
      return true;
    });

    return result.sort((a, b) => {
      if (sort === "priority") {
        const byPriority = ROADMAP_PRIORITY_RANK[b.priority] - ROADMAP_PRIORITY_RANK[a.priority];
        if (byPriority !== 0) {
          return byPriority;
        }
      }
      return b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title);
    });
  }, [entries, status, category, tag, query, sort]);

  const groups = useMemo(
    () =>
      ROADMAP_STATUSES.map((entryStatus) => ({
        status: entryStatus,
        items: filtered.filter((entry) => entry.status === entryStatus),
      })),
    [filtered],
  );

  function reset() {
    setStatus("all");
    setCategory("all");
    setTag("all");
    setQuery("");
    setSort("updated");
  }

  function toggleExpanded(id: string) {
    setExpanded((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  }

  return (
    <div className="space-y-6">
      <div className="card p-3 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              className="input pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search feature titles and descriptions…"
              aria-label="Search the roadmap"
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap">
            <select
              className="select sm:min-w-[160px]"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">Every category</option>
              {categories.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>
            <select
              className="select sm:min-w-[140px]"
              value={tag}
              onChange={(event) => setTag(event.target.value)}
              aria-label="Filter by tag"
            >
              <option value="all">Every tag</option>
              {tags.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>
            <select
              className="select sm:min-w-[160px]"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortMode)}
              aria-label="Sort roadmap entries"
            >
              {(Object.keys(SORT_LABELS) as SortMode[]).map((entry) => (
                <option key={entry} value={entry}>
                  {SORT_LABELS[entry]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line/[0.06] pt-3">
          <button
            type="button"
            onClick={() => setStatus("all")}
            aria-pressed={status === "all"}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors ${
              status === "all"
                ? "border-line/20 bg-overlay/10 text-fg"
                : "border-line/10 bg-overlay/[0.02] text-ink-400 hover:border-line/20 hover:text-fg"
            }`}
          >
            All
            <span className="font-mono text-[10px] text-ink-500">{entries.length}</span>
          </button>
          {ROADMAP_STATUSES.map((entryStatus) => {
            const meta = ROADMAP_STATUS_META[entryStatus];
            const active = status === entryStatus;
            return (
              <button
                key={entryStatus}
                type="button"
                onClick={() => setStatus(entryStatus)}
                aria-pressed={active}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors ${
                  active
                    ? meta.badge
                    : "border-line/10 bg-overlay/[0.02] text-ink-400 hover:border-line/20 hover:text-fg"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
                <span className="font-mono text-[10px] opacity-70">{counts[entryStatus]}</span>
              </button>
            );
          })}
          <div className="ml-auto flex items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-500" aria-live="polite">
              {filtered.length} of {entries.length} features
            </span>
            <button
              type="button"
              onClick={reset}
              disabled={!hasFilters}
              className="btn-ghost h-8 px-2.5 text-[11px]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="card p-10 text-center">
          <MapIcon className="mx-auto h-6 w-6 text-ink-500" />
          <p className="mt-3 text-sm text-ink-200">The public roadmap is being prepared.</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
            There are no published roadmap entries yet. Check back soon to see what the team is
            working on.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <SearchX className="mx-auto h-6 w-6 text-ink-500" />
          <p className="mt-3 text-sm text-ink-200">No features match these filters.</p>
          <p className="mt-1 text-xs text-ink-500">Try clearing the search or choosing another category or tag.</p>
          <button type="button" onClick={reset} className="btn-secondary mx-auto mt-4">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.map(({ status: entryStatus, items }) => {
            if (items.length === 0) {
              return null;
            }
            const meta = ROADMAP_STATUS_META[entryStatus];
            const Icon = meta.icon;
            return (
              <section key={entryStatus} aria-labelledby={`roadmap-status-${entryStatus}`} className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className={`grid h-7 w-7 place-items-center rounded-md border ${meta.iconBox}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <h2
                    id={`roadmap-status-${entryStatus}`}
                    className="text-sm font-medium text-fg"
                  >
                    {meta.label}
                  </h2>
                  <span className="badge py-0.5">{items.length}</span>
                  <p className="text-xs text-ink-500">{meta.description}</p>
                </div>
                <div className="grid items-start gap-3 lg:grid-cols-2">
                  {items.map((entry) => (
                    <RoadmapCard
                      key={entry.id}
                      entry={entry}
                      expanded={expanded.includes(entry.id)}
                      onToggle={() => toggleExpanded(entry.id)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

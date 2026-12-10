"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CircleDot,
  Database,
  Eye,
  EyeOff,
  ListChecks,
  Plus,
  Search,
  type LucideIcon,
} from "lucide-react";
import {
  EMPTY_ROADMAP_DRAFT,
  roadmapEntryToDraft,
  type RoadmapEntry,
  type RoadmapEntryDraft,
} from "@/lib/roadmap";
import { ConfirmDialog } from "./confirm-dialog";
import { DEFAULT_ROADMAP_CATEGORIES, formatRoadmapDate } from "./meta";
import { RoadmapEntryForm } from "./roadmap-entry-form";
import { RoadmapPriorityBadge, RoadmapStatusBadge, RoadmapVisibilityBadge } from "./roadmap-badges";

type Notice = { tone: "ok" | "error"; text: string } | null;

type EntryResponse = {
  entry?: RoadmapEntry;
  error?: string;
  fields?: Record<string, string>;
};

function sortEntries(entries: RoadmapEntry[]): RoadmapEntry[] {
  return entries
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title));
}

export function RoadmapAdmin({ initialEntries }: { initialEntries: RoadmapEntry[] }) {
  const [entries, setEntries] = useState<RoadmapEntry[]>(sortEntries(initialEntries));
  const [selectedId, setSelectedId] = useState<string | null>(initialEntries[0]?.id ?? null);
  const [draft, setDraft] = useState<RoadmapEntryDraft>(
    initialEntries[0] ? roadmapEntryToDraft(initialEntries[0]) : { ...EMPTY_ROADMAP_DRAFT },
  );
  const [savedDraft, setSavedDraft] = useState<RoadmapEntryDraft>(
    initialEntries[0] ? roadmapEntryToDraft(initialEntries[0]) : { ...EMPTY_ROADMAP_DRAFT },
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoadmapEntry | null>(null);
  const [listQuery, setListQuery] = useState("");

  const selectedEntry = selectedId ? entries.find((entry) => entry.id === selectedId) ?? null : null;
  const dirty = JSON.stringify(draft) !== JSON.stringify(savedDraft);

  const publicCount = entries.filter((entry) => entry.isPublic).length;
  const privateCount = entries.length - publicCount;
  const inProgressCount = entries.filter((entry) => entry.status === "in-progress").length;

  const categories = useMemo(
    () =>
      Array.from(
        new Set([
          ...DEFAULT_ROADMAP_CATEGORIES,
          ...entries.map((entry) => entry.category).filter(Boolean),
        ]),
      ).sort((a, b) => a.localeCompare(b)),
    [entries],
  );

  const tagSuggestions = useMemo(
    () =>
      Array.from(new Set(entries.flatMap((entry) => entry.tags)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [entries],
  );

  const visibleEntries = useMemo(() => {
    const search = listQuery.trim().toLowerCase();
    if (!search) {
      return entries;
    }
    return entries.filter((entry) =>
      [entry.title, entry.category, ...entry.tags].join(" ").toLowerCase().includes(search),
    );
  }, [entries, listQuery]);

  function selectEntry(entry: RoadmapEntry) {
    const next = roadmapEntryToDraft(entry);
    setSelectedId(entry.id);
    setDraft(next);
    setSavedDraft(next);
    setFieldErrors({});
    setNotice(null);
  }

  function startNewEntry() {
    setSelectedId(null);
    setDraft({ ...EMPTY_ROADMAP_DRAFT });
    setSavedDraft({ ...EMPTY_ROADMAP_DRAFT });
    setFieldErrors({});
    setNotice(null);
  }

  function updateDraft(next: RoadmapEntryDraft) {
    setDraft(next);
    if (Object.keys(fieldErrors).length > 0) {
      setFieldErrors({});
    }
  }

  async function save() {
    setBusy(true);
    setNotice(null);
    setFieldErrors({});
    const editing = selectedId !== null;
    try {
      const response = await fetch(
        editing ? `/api/roadmap/admin/${selectedId}` : "/api/roadmap/admin",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entry: draft }),
        },
      );
      const data = (await response.json().catch(() => ({}))) as EntryResponse;
      if (!response.ok || !data.entry) {
        setFieldErrors(data.fields ?? {});
        setNotice({ tone: "error", text: data.error ?? "Could not save the roadmap entry." });
        return;
      }

      const entry = data.entry;
      setEntries((current) => sortEntries([...current.filter((row) => row.id !== entry.id), entry]));
      const next = roadmapEntryToDraft(entry);
      setSelectedId(entry.id);
      setDraft(next);
      setSavedDraft(next);
      setNotice({
        tone: "ok",
        text: `${editing ? "Entry updated" : "Entry created"} and ${
          entry.isPublic ? "published to the public roadmap" : "kept private"
        }.`,
      });
    } catch {
      setNotice({ tone: "error", text: "Could not reach the dashboard. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      const response = await fetch(`/api/roadmap/admin/${deleteTarget.id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setNotice({ tone: "error", text: data.error ?? "Could not delete the roadmap entry." });
        setDeleteTarget(null);
        return;
      }
      const remaining = entries.filter((entry) => entry.id !== deleteTarget.id);
      setEntries(remaining);
      setDeleteTarget(null);
      const next = remaining[0] ?? null;
      if (next) {
        selectEntry(next);
      } else {
        startNewEntry();
      }
      setNotice({ tone: "ok", text: "Roadmap entry deleted." });
    } catch {
      setNotice({ tone: "error", text: "Could not reach the dashboard. Try again." });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Roadmap</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-400">
            Create and manage public roadmap features. Every change is stored in MongoDB and
            recorded in the changelog.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge">
            <Database className="h-3 w-3" />
            MongoDB
          </span>
          <Link href="/roadmap/features" target="_blank" rel="noreferrer" className="btn-secondary">
            <Eye className="h-4 w-4" />
            View public roadmap
          </Link>
          <button type="button" onClick={startNewEntry} className="btn-primary">
            <Plus className="h-4 w-4" />
            New entry
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStat icon={ListChecks} label="Total entries" value={String(entries.length)} hint={`${publicCount} public`} />
        <AdminStat icon={Eye} label="Public" value={String(publicCount)} hint="Visible on /roadmap" />
        <AdminStat icon={CircleDot} label="In progress" value={String(inProgressCount)} hint="Currently being built" />
        <AdminStat icon={EyeOff} label="Private" value={String(privateCount)} hint="Admin only" />
      </div>

      {notice && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-xs leading-5 ${
            notice.tone === "ok"
              ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200"
              : "border-red-500/20 bg-red-500/[0.06] text-red-200"
          }`}
          role="status"
        >
          {notice.tone === "ok" ? (
            <Check className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          {notice.text}
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <aside className="card overflow-hidden">
          <div className="border-b border-line/[0.06] p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-fg">Entries</p>
              <span className="badge py-0.5">{visibleEntries.length}</span>
            </div>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
              <input
                className="input h-9 pl-8 text-xs"
                placeholder="Search entries…"
                value={listQuery}
                onChange={(event) => setListQuery(event.target.value)}
                aria-label="Search admin roadmap entries"
              />
            </div>
          </div>

          <div className="max-h-[620px] overflow-y-auto">
            {visibleEntries.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <ListChecks className="mx-auto h-5 w-5 text-ink-600" />
                <p className="mt-2 text-xs text-ink-400">
                  {entries.length === 0
                    ? "No roadmap entries yet."
                    : "No entries match this search."}
                </p>
                {entries.length === 0 && (
                  <button type="button" onClick={startNewEntry} className="btn-secondary mt-3 h-8 px-2.5 text-[11px]">
                    <Plus className="h-3 w-3" />
                    Create the first entry
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-line/[0.05]">
                {visibleEntries.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => selectEntry(entry)}
                    aria-pressed={selectedId === entry.id}
                    className={`block w-full px-3 py-3 text-left transition-colors ${
                      selectedId === entry.id
                        ? "bg-overlay/[0.06]"
                        : "hover:bg-overlay/[0.025]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0 truncate text-xs font-medium text-fg">
                        {entry.title}
                      </span>
                      <RoadmapVisibilityBadge isPublic={entry.isPublic} className="shrink-0 px-2 py-0.5 text-[10px]" />
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <RoadmapStatusBadge status={entry.status} className="px-2 py-0.5 text-[10px]" />
                      <RoadmapPriorityBadge priority={entry.priority} className="px-2 py-0.5 text-[10px]" />
                    </div>
                    <p className="mt-1.5 text-[10px] text-ink-600">
                      {entry.category} · Updated {formatRoadmapDate(entry.updatedAt)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-3">
          {dirty && (
            <div className="flex items-center justify-between rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[11px] text-amber-200">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Unsaved changes
              </span>
              <span className="text-amber-200/60">Save to publish your edits.</span>
            </div>
          )}
          <RoadmapEntryForm
            draft={draft}
            original={selectedEntry}
            categories={categories}
            tagSuggestions={tagSuggestions}
            fieldErrors={fieldErrors}
            busy={busy}
            onChange={updateDraft}
            onSubmit={save}
            onDelete={() => {
              if (selectedEntry) {
                setDeleteTarget(selectedEntry);
              }
            }}
          />
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this roadmap entry?"
          description={`"${deleteTarget.title}" will be permanently deleted and removed from the public roadmap. This cannot be undone.`}
          confirmLabel="Delete entry"
          busy={deleting}
          onCancel={() => {
            if (!deleting) {
              setDeleteTarget(null);
            }
          }}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

function AdminStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</p>
        <Icon className="h-3.5 w-3.5 text-ink-500" />
      </div>
      <p className="mt-2 font-mono text-2xl font-medium tracking-tight text-fg">{value}</p>
      <p className="mt-1 text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

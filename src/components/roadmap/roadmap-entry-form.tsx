"use client";

import { Loader2, Save, Trash2 } from "lucide-react";
import {
  ROADMAP_PRIORITIES,
  ROADMAP_PRIORITY_RANK,
  ROADMAP_STATUSES,
  type RoadmapEntry,
  type RoadmapEntryDraft,
  type RoadmapStatus,
} from "@/lib/roadmap";
import { ROADMAP_PRIORITY_META, ROADMAP_STATUS_META } from "./meta";
import { RoadmapVisibilityBadge } from "./roadmap-badges";
import { TagInput } from "./tag-input";

export function RoadmapEntryForm({
  draft,
  original,
  categories,
  tagSuggestions,
  fieldErrors,
  busy,
  onChange,
  onSubmit,
  onDelete,
}: {
  draft: RoadmapEntryDraft;
  original: RoadmapEntry | null;
  categories: string[];
  tagSuggestions: string[];
  fieldErrors: Record<string, string>;
  busy: boolean;
  onChange: (draft: RoadmapEntryDraft) => void;
  onSubmit: () => void;
  onDelete: () => void;
}) {
  const completed = draft.status === "completed";
  const tracked = completed || draft.progress !== null;

  return (
    <form
      className="card p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line/[0.07] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
            {original ? "Edit entry" : "New entry"}
          </p>
          <h2 className="mt-1 text-base font-medium text-fg">
            {original ? draft.title || original.title : "Create a roadmap feature"}
          </h2>
          <p className="mt-0.5 text-xs text-ink-500">
            {original
              ? "Changes are saved to the roadmap and recorded in the changelog."
              : "Entries appear on the public roadmap only when marked public."}
          </p>
        </div>
        {original && <RoadmapVisibilityBadge isPublic={draft.isPublic} />}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <FormField
          label="Title"
          className="sm:col-span-2"
          error={fieldErrors.title}
          hint="A short, clear name for the feature."
        >
          <input
            className="input"
            value={draft.title}
            maxLength={120}
            required
            minLength={3}
            placeholder="e.g. Public roadmap"
            onChange={(event) => onChange({ ...draft, title: event.target.value })}
          />
        </FormField>

        <FormField
          label="Description"
          className="sm:col-span-2"
          error={fieldErrors.description}
          hint="Shown on the card. Keep it concise."
        >
          <textarea
            className="textarea"
            rows={3}
            value={draft.description}
            maxLength={2000}
            required
            minLength={10}
            placeholder="What is this feature and why does it matter?"
            onChange={(event) => onChange({ ...draft, description: event.target.value })}
          />
        </FormField>

        <FormField
          label="Additional details"
          className="sm:col-span-2"
          error={fieldErrors.details}
          hint="Optional. Shown when a visitor expands the card."
        >
          <textarea
            className="textarea"
            rows={5}
            value={draft.details}
            maxLength={8000}
            placeholder="Longer context, plans, technical notes or scope…"
            onChange={(event) => onChange({ ...draft, details: event.target.value })}
          />
        </FormField>

        <FormField label="Status" error={fieldErrors.status}>
          <select
            className="select"
            value={draft.status}
            onChange={(event) => {
              const status = event.target.value as RoadmapStatus;
              onChange({
                ...draft,
                status,
                progress:
                  status === "completed"
                    ? 100
                    : draft.status === "completed"
                      ? null
                      : draft.progress,
              });
            }}
          >
            {ROADMAP_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ROADMAP_STATUS_META[status].label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Priority" error={fieldErrors.priority}>
          <select
            className="select"
            value={draft.priority}
            onChange={(event) =>
              onChange({ ...draft, priority: event.target.value as RoadmapEntryDraft["priority"] })
            }
          >
            {ROADMAP_PRIORITIES.slice()
              .sort((a, b) => ROADMAP_PRIORITY_RANK[a] - ROADMAP_PRIORITY_RANK[b])
              .map((priority) => (
                <option key={priority} value={priority}>
                  {ROADMAP_PRIORITY_META[priority].label}
                </option>
              ))}
          </select>
        </FormField>

        <FormField
          label="Category"
          error={fieldErrors.category}
          hint="Group related features together."
        >
          <input
            className="input"
            value={draft.category}
            maxLength={60}
            list="roadmap-category-options"
            placeholder="General"
            onChange={(event) => onChange({ ...draft, category: event.target.value })}
          />
          <datalist id="roadmap-category-options">
            {categories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </FormField>

        <FormField
          label="Estimated release"
          error={fieldErrors.estimatedRelease}
          hint="Optional. Leave empty if there is no date yet."
        >
          <input
            type="date"
            className="input"
            value={draft.estimatedRelease ?? ""}
            onChange={(event) =>
              onChange({ ...draft, estimatedRelease: event.target.value || null })
            }
          />
        </FormField>

        <div className="sm:col-span-2">
          <span className="label">Progress</span>
          <div className="rounded-md border border-line/10 bg-ink-900 p-3">
            <label className="flex items-center gap-2 text-xs text-ink-300">
              <input
                type="checkbox"
                className="h-4 w-4 accent-accent"
                checked={tracked}
                disabled={completed}
                onChange={(event) =>
                  onChange({ ...draft, progress: event.target.checked ? 0 : null })
                }
              />
              Track progress for this feature
            </label>
            {tracked && (
              <div className="mt-3 flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.progress ?? 0}
                  disabled={completed}
                  onChange={(event) =>
                    onChange({ ...draft, progress: Number(event.target.value) })
                  }
                  className="w-full accent-accent disabled:opacity-50"
                  aria-label="Progress percentage"
                />
                <span className="w-12 text-right font-mono text-xs text-ink-200">
                  {draft.progress ?? 0}%
                </span>
              </div>
            )}
            <p className="mt-2 text-[10px] leading-4 text-ink-600">
              Completed features always show 100%. Progress on other statuses is optional.
            </p>
            {fieldErrors.progress && (
              <p className="mt-1.5 text-[11px] text-red-300">{fieldErrors.progress}</p>
            )}
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className="label">Tags</span>
          <TagInput
            value={draft.tags}
            onChange={(tags) => onChange({ ...draft, tags })}
            suggestions={tagSuggestions}
          />
          {fieldErrors.tags && <p className="mt-1.5 text-[11px] text-red-300">{fieldErrors.tags}</p>}
        </div>

        <div className="sm:col-span-2">
          <span className="label">Visibility</span>
          <label className="flex cursor-pointer items-start gap-3 rounded-md border border-line/10 bg-ink-900 p-3">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-accent"
              checked={draft.isPublic}
              onChange={(event) => onChange({ ...draft, isPublic: event.target.checked })}
            />
            <span>
              <span className="block text-xs text-ink-200">Visible on the public roadmap</span>
              <span className="mt-0.5 block text-[10px] leading-4 text-ink-500">
                Private entries stay in this admin area and never appear in the public API,
                statistics or changelog.
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line/[0.07] pt-4">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {original ? "Save changes" : "Create entry"}
        </button>
        {original && (
          <button type="button" className="btn-danger" onClick={onDelete} disabled={busy}>
            <Trash2 className="h-4 w-4" />
            Delete entry
          </button>
        )}
      </div>
    </form>
  );
}

function FormField({
  label,
  hint,
  error,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <span className="label">{label}</span>
      {children}
      {error ? (
        <p className="mt-1.5 text-[11px] text-red-300">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px] text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Megaphone, Trash2 } from "lucide-react";
import { AnnouncementBanner } from "./announcement-banner";
import type {
  Announcement,
  AnnouncementPlacement,
  AnnouncementPreset,
} from "@/lib/announcements";

const PRESETS: { value: AnnouncementPreset; label: string; dot: string }[] = [
  { value: "danger", label: "Danger", dot: "bg-red-400" },
  { value: "info", label: "Info", dot: "bg-sky-400" },
  { value: "good", label: "Good", dot: "bg-emerald-400" },
];

const PLACEMENTS: { value: AnnouncementPlacement; label: string }[] = [
  { value: "landing", label: "Landing" },
  { value: "dashboard", label: "Dashboard" },
  { value: "both", label: "Both" },
];

const EMPTY: Announcement = {
  preset: "info",
  placement: "both",
  text: "",
  updated_at: 0,
};

export function AdminAnnouncementEditor({ initial }: { initial: Announcement | null }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Announcement>(initial ?? EMPTY);
  const [published, setPublished] = useState<Announcement | null>(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const trimmed = draft.text.trim();

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/announcement", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ announcement: { ...draft, text: trimmed } }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        announcement?: Announcement;
      };
      if (!response.ok || !data.announcement) {
        setMessage({ tone: "error", text: data.error ?? "Could not publish the announcement." });
        return;
      }
      setPublished(data.announcement);
      setDraft(data.announcement);
      setMessage({ tone: "ok", text: "Announcement published." });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm("Remove the current announcement?")) {
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/announcement", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ announcement: null }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setMessage({ tone: "error", text: data.error ?? "Could not remove the announcement." });
        return;
      }
      setPublished(null);
      setMessage({ tone: "ok", text: "Announcement removed." });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-md border border-white/10 bg-ink-900 p-0.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => setDraft((current) => ({ ...current, preset: preset.value }))}
              className={`inline-flex h-7 items-center gap-1.5 rounded px-2.5 text-[11px] font-medium transition-colors ${
                draft.preset === preset.value
                  ? "bg-white/10 text-white"
                  : "text-ink-400 hover:text-white"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${preset.dot}`} />
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex rounded-md border border-white/10 bg-ink-900 p-0.5">
          {PLACEMENTS.map((placement) => (
            <button
              key={placement.value}
              type="button"
              onClick={() => setDraft((current) => ({ ...current, placement: placement.value }))}
              className={`h-7 rounded px-2.5 text-[11px] font-medium transition-colors ${
                draft.placement === placement.value
                  ? "bg-white/10 text-white"
                  : "text-ink-400 hover:text-white"
              }`}
            >
              {placement.label}
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={draft.text}
        onChange={(event) => setDraft((current) => ({ ...current, text: event.target.value }))}
        placeholder="Announcement text…"
        maxLength={500}
        rows={3}
        className="mt-3 w-full resize-y rounded-md border border-white/10 bg-ink-900 px-3 py-2 text-sm text-white placeholder:text-ink-500 transition-colors focus:border-white/30 focus:outline-none focus:ring-1 focus:ring-white/20"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={saving || trimmed.length === 0}
          className="btn-primary h-8 px-3 text-xs"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Megaphone className="h-3.5 w-3.5" />}
          {published ? "Update announcement" : "Publish announcement"}
        </button>
        {published && (
          <button
            type="button"
            onClick={remove}
            disabled={saving}
            className="btn-secondary h-8 px-3 text-xs"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove current
          </button>
        )}
        <span className="ml-auto font-mono text-[10px] text-ink-500">{draft.text.length}/500</span>
      </div>

      {message && (
        <p
          className={`mt-3 text-xs ${message.tone === "ok" ? "text-emerald-300" : "text-red-300"}`}
        >
          {message.text}
        </p>
      )}

      {trimmed.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-ink-500">Live preview</p>
          <AnnouncementBanner dismissible={false} announcement={{ ...draft, text: trimmed }} />
        </div>
      ) : published ? (
        <div className="mt-4">
          <p className="mb-2 text-[10px] uppercase tracking-wider text-ink-500">Currently published</p>
          <AnnouncementBanner dismissible={false} announcement={published} />
        </div>
      ) : (
        <p className="mt-4 text-xs text-ink-500">Nothing published — start typing to see a live preview.</p>
      )}
    </div>
  );
}

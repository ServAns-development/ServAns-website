"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { Announcement, AnnouncementPreset } from "@/lib/announcements";

const PRESETS: Record<
  AnnouncementPreset,
  { className: string; label: string; icon: typeof Info }
> = {
  danger: {
    className: "border-red-500/30 bg-red-500/10 text-red-200",
    label: "Danger",
    icon: AlertTriangle,
  },
  info: {
    className: "border-sky-500/30 bg-sky-500/10 text-sky-200",
    label: "Info",
    icon: Info,
  },
  good: {
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
    label: "Good",
    icon: CheckCircle2,
  },
};

export function AnnouncementBanner({
  announcement,
  dismissible = true,
}: {
  announcement: Announcement;
  dismissible?: boolean;
}) {
  const preset = PRESETS[announcement.preset] ?? PRESETS.info;
  const Icon = preset.icon;
  // Dismissal is per browser. A dismissed banner stays hidden most of the time
  // but reappears on roughly 3 in 10 page loads until a new announcement is
  // published, so staff updates are not missed entirely.
  const storageKey = `servans-announcement:${announcement.preset}:${announcement.updated_at ?? 0}:${announcement.text}`;
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!dismissible) {
      return;
    }
    let wasDismissed = false;
    try {
      wasDismissed = localStorage.getItem(storageKey) !== null;
    } catch {
      // Storage can be unavailable in private browsing; keep it visible.
    }
    setDismissed(wasDismissed ? Math.random() >= 0.3 : false);
  }, [storageKey, dismissible]);

  if (dismissible && dismissed) {
    return null;
  }

  function dismiss() {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // Still hide it for this page view when storage is blocked.
    }
    setDismissed(true);
  }

  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-6 ${preset.className}`}
    >
      <Icon className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-ink-100">{announcement.text}</p>
      {dismissible && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          title="Dismiss announcement"
          className="-mr-1 -mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md text-ink-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

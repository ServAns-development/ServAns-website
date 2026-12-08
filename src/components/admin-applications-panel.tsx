"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ClipboardList,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Unlock,
  Lock,
} from "lucide-react";

export type AdminApplicationCard = {
  id: string;
  title: string;
  description: string;
  questionCount: number;
  cooldownHours: number;
  open: boolean;
  submissionCount: number;
  pendingCount: number;
};

export function AdminApplicationsPanel({
  globalOpen,
  applications,
}: {
  globalOpen: boolean;
  applications: AdminApplicationCard[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(globalOpen);
  const [rows, setRows] = useState(applications);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function setGlobal(next: boolean) {
    setBusy("global");
    setMessage(null);
    try {
      const response = await fetch("/api/admin/applications/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ open: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setMessage({ tone: "error", text: data.error ?? "Could not update applications." });
        return;
      }
      setOpen(next);
      setMessage({
        tone: "ok",
        text: next ? "Applications are open." : "Applications are closed for everyone.",
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function setApplication(id: string, next: boolean) {
    setBusy(id);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ open: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setMessage({ tone: "error", text: data.error ?? "Could not update the application." });
        return;
      }
      setRows((current) =>
        current.map((row) => (row.id === id ? { ...row, open: next } : row)),
      );
      setMessage({ tone: "ok", text: next ? "Application opened." : "Application closed." });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string, title: string) {
    if (
      !window.confirm(
        `Delete "${title}"? This also deletes every submission for it. This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusy(id);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/applications/${id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setMessage({ tone: "error", text: data.error ?? "Could not delete the application." });
        return;
      }
      setRows((current) => current.filter((row) => row.id !== id));
      setMessage({ tone: "ok", text: "Application deleted." });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div
        className={`card flex flex-wrap items-center gap-4 p-4 ${
          open ? "border-emerald-400/20 bg-emerald-400/[0.04]" : "border-amber-400/20 bg-amber-400/[0.04]"
        }`}
      >
        <div
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-md border ${
            open
              ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
              : "border-amber-400/20 bg-amber-400/10 text-amber-300"
          }`}
        >
          {open ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-fg">
            Applications are {open ? "open" : "closed"}
          </p>
          <p className="mt-0.5 text-xs text-ink-500">
            {open
              ? "Anyone with an account and linked Discord can submit an open application."
              : "The /apply pages show a closed notice until you reopen them."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setGlobal(!open)}
          disabled={busy === "global"}
          className={`${open ? "btn-danger" : "btn-success"} h-8 px-3 text-xs`}
        >
          {busy === "global" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : open ? (
            <Lock className="h-3.5 w-3.5" />
          ) : (
            <Unlock className="h-3.5 w-3.5" />
          )}
          {open ? "Close all" : "Open all"}
        </button>
      </div>

      {message && (
        <p className={`text-xs ${message.tone === "ok" ? "text-emerald-300" : "text-red-300"}`}>
          {message.text}
        </p>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Application forms</h2>
          <Link href="/admin/applications/new" className="btn-primary h-8 px-3 text-xs">
            <Plus className="h-3.5 w-3.5" /> New application
          </Link>
        </div>

        {rows.length === 0 ? (
          <div className="card grid min-h-[110px] place-items-center p-6 text-center">
            <div>
              <ClipboardList className="mx-auto h-5 w-5 text-ink-500" />
              <p className="mt-2 text-sm text-ink-300">No applications yet.</p>
              <p className="mt-1 text-xs text-ink-500">
                Create your first form to start collecting applications.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {rows.map((application) => (
              <div key={application.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-medium text-fg">{application.title}</h3>
                      <span
                        className={`badge ${
                          application.open
                            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                            : ""
                        }`}
                      >
                        {application.open ? "Open" : "Closed"}
                      </span>
                    </div>
                    {application.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">
                        {application.description}
                      </p>
                    )}
                    <p className="mt-2 text-[11px] text-ink-500">
                      {application.questionCount} question
                      {application.questionCount === 1 ? "" : "s"} · {application.cooldownHours}h
                      cooldown · {application.submissionCount} submission
                      {application.submissionCount === 1 ? "" : "s"}
                      {application.pendingCount > 0
                        ? ` · ${application.pendingCount} pending`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/applications/${application.id}`}
                    className="btn-secondary h-7 px-2.5 text-[11px]"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setApplication(application.id, !application.open)}
                    disabled={busy === application.id}
                    className={`${
                      application.open ? "btn-danger" : "btn-success"
                    } h-7 px-2.5 text-[11px]`}
                  >
                    {busy === application.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : application.open ? (
                      <Lock className="h-3 w-3" />
                    ) : (
                      <Unlock className="h-3 w-3" />
                    )}
                    {application.open ? "Close" : "Open"}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(application.id, application.title)}
                    disabled={busy === application.id}
                    className="btn-danger ml-auto h-7 px-2.5 text-[11px]"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

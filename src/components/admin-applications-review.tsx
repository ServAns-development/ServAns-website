"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  Filter,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import type { ApplicationSubmission, ApplicationSubmissionStatus } from "@/lib/applications-shared";
import { formatDateTime } from "@/lib/format";
import { SearchField } from "./search-field";

const STATUS: Record<ApplicationSubmissionStatus, { label: string; className: string }> = {
  pending: {
    label: "Pending review",
    className: "border-sky-500/20 bg-sky-500/10 text-sky-300",
  },
  rejected: {
    label: "Not accepted",
    className: "border-red-500/20 bg-red-500/10 text-red-300",
  },
};

export function AdminApplicationsReview({
  submissions,
  applications,
}: {
  submissions: ApplicationSubmission[];
  applications: Array<{ id: string; title: string }>;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(submissions);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ApplicationSubmissionStatus>("all");
  const [applicationId, setApplicationId] = useState("all");
  const [sort, setSort] = useState<
    "newest" | "oldest" | "name" | "application" | "status"
  >("newest");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    const matches = rows.filter((submission) => {
      if (applicationId !== "all" && submission.applicationId !== applicationId) {
        return false;
      }
      if (status !== "all" && submission.status !== status) {
        return false;
      }
      if (!normalized) {
        return true;
      }
      return `${submission.userName} ${submission.userEmail} ${submission.applicationTitle} ${submission.discordUsername} ${submission.discordId} ${submission.status}`
        .toLowerCase()
        .includes(normalized);
    });

    return matches.sort((a, b) => {
      switch (sort) {
        case "oldest":
          return a.createdAt - b.createdAt;
        case "name":
          return (
            a.userName.localeCompare(b.userName, undefined, { sensitivity: "base" }) ||
            b.createdAt - a.createdAt
          );
        case "application":
          return (
            a.applicationTitle.localeCompare(b.applicationTitle, undefined, {
              sensitivity: "base",
            }) || b.createdAt - a.createdAt
          );
        case "status":
          return (
            a.status.localeCompare(b.status) || b.createdAt - a.createdAt
          );
        default:
          return b.createdAt - a.createdAt;
      }
    });
  }, [rows, normalized, status, applicationId, sort]);

  const pendingCount = rows.filter((row) => row.status === "pending").length;
  const filtering = applicationId !== "all" || status !== "all" || normalized !== "";

  async function setStatusFor(id: string, next: ApplicationSubmissionStatus) {
    setBusy(id);
    setError("");
    try {
      const response = await fetch(`/api/admin/applications/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update the application.");
        return;
      }
      setRows((current) =>
        current.map((row) => (row.id === id ? { ...row, status: next } : row)),
      );
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-ink-200">Submitted applications</h2>
          <p className="mt-0.5 text-[11px] text-ink-500">
            {pendingCount} pending · {rows.length} total
            {filtering && ` · ${filtered.length} shown`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {applications.length > 1 && (
            <label className="relative inline-flex items-center">
              <ClipboardList className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-500" />
              <select
                value={applicationId}
                onChange={(event) => setApplicationId(event.target.value)}
                aria-label="Filter by application"
                className="h-8 appearance-none rounded-md border border-line/10 bg-ink-900 pl-8 pr-8 text-[11px] text-ink-200 transition-colors hover:border-line/20 focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
              >
                <option value="all">All applications</option>
                {applications.map((application) => (
                  <option key={application.id} value={application.id}>
                    {application.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-ink-500" />
            </label>
          )}
          <label className="relative inline-flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-500" />
            <select
              value={sort}
              onChange={(event) =>
                setSort(
                  event.target.value as
                    | "newest"
                    | "oldest"
                    | "name"
                    | "application"
                    | "status",
                )
              }
              aria-label="Sort submissions"
              className="h-8 appearance-none rounded-md border border-line/10 bg-ink-900 pl-8 pr-8 text-[11px] text-ink-200 transition-colors hover:border-line/20 focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Applicant A–Z</option>
              <option value="application">Application A–Z</option>
              <option value="status">Status</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-ink-500" />
          </label>
          <div className="flex rounded-md border border-line/10 bg-ink-900 p-0.5">
            {(
              [
                { value: "all", label: "All" },
                { value: "pending", label: "Pending" },
                { value: "rejected", label: "Not accepted" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatus(option.value)}
                className={`inline-flex h-7 items-center gap-1 rounded px-2.5 text-[11px] font-medium transition-colors ${
                  status === option.value
                    ? "bg-overlay/10 text-fg"
                    : "text-ink-400 hover:text-fg"
                }`}
              >
                {option.value === "all" && <Filter className="h-3 w-3" />}
                {option.label}
              </button>
            ))}
          </div>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search applicants…"
            label="Search applications"
          />
        </div>
      </div>

      <p className="rounded-md border border-line/10 bg-overlay/[0.03] px-3 py-2 text-[11px] text-ink-500">
        Accepting applications is intentionally disabled until the post-application flow is decided.
        You can reject a submission or move it back to pending.
      </p>

      {error && <p className="text-xs text-red-300">{error}</p>}

      {filtered.length === 0 ? (
        <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
          {rows.length === 0
            ? "No applications have been submitted yet."
            : "No submissions match this filter."}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((submission) => {
            const statusInfo = STATUS[submission.status];
            return (
              <article key={submission.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-start gap-3 p-4">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04] text-xs font-semibold text-ink-200">
                    {submission.userName.trim().slice(0, 1).toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink-100">{submission.userName}</p>
                      <span className={`badge ${statusInfo.className}`}>
                        {submission.status === "pending" ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <X className="h-3 w-3" />
                        )}
                        {statusInfo.label}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-ink-500">
                      {submission.userEmail} · {submission.applicationTitle} ·{" "}
                      {formatDateTime(submission.createdAt)}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-400">
                      <span>
                        Discord:{" "}
                        {submission.discordGlobalName ?? submission.discordUsername}
                        <span className="text-ink-600"> @{submission.discordUsername}</span>
                      </span>
                      {submission.discordId && (
                        <a
                          href={`https://discord.com/users/${submission.discordId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-accent hover:text-fg hover:underline"
                        >
                          Open profile <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {submission.status === "pending" ? (
                      <button
                        type="button"
                        onClick={() => setStatusFor(submission.id, "rejected")}
                        disabled={busy === submission.id}
                        className="btn-danger h-7 px-2.5 text-[11px]"
                      >
                        {busy === submission.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <X className="h-3 w-3" />
                        )}
                        Reject
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStatusFor(submission.id, "pending")}
                        disabled={busy === submission.id}
                        className="btn-secondary h-7 px-2.5 text-[11px]"
                      >
                        {busy === submission.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3 w-3" />
                        )}
                        Move to pending
                      </button>
                    )}
                  </div>
                </div>

                <details className="group border-t border-line/[0.06]">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 px-4 py-2.5 text-[11px] font-medium text-ink-400 transition-colors hover:text-fg">
                    <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                    {submission.answers.length} answer
                    {submission.answers.length === 1 ? "" : "s"}
                  </summary>
                  <dl className="space-y-3 border-t border-line/[0.05] bg-overlay/[0.015] px-4 py-3">
                    {submission.answers.map((answer) => (
                      <div key={answer.questionId}>
                        <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
                          {answer.label || "Question"}
                        </dt>
                        <dd className="mt-1 whitespace-pre-wrap text-xs leading-5 text-ink-200">
                          {answer.answer || "—"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

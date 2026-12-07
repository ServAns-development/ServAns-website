"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2, Send, TriangleAlert } from "lucide-react";
import type { ApplicationQuestion } from "@/lib/applications-shared";

export function ApplicationForm({
  applicationId,
  questions,
}: {
  applicationId: string;
  questions: ApplicationQuestion[];
}) {
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(questions.map((question) => [question.id, ""])),
  );
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/applications/${applicationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not submit the application. Try again.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (submitted) {
    return (
      <div className="card border-emerald-400/20 bg-emerald-400/[0.04] p-6 text-center">
        <div className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-sm font-medium text-fg">Application submitted</h2>
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-400">
          Staff can now review your answers under Applications. If you are not accepted, you can
          apply again after the cooldown period.
        </p>
        <Link href="/apply" className="btn-primary mt-4 h-8 px-3 text-xs">
          Back to applications
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {questions.map((question, index) => (
        <div key={question.id} className="card p-4">
          <label htmlFor={question.id} className="block text-sm font-medium text-ink-100">
            {index + 1}. {question.label}
            {question.required && <span className="ml-1 text-red-300">*</span>}
          </label>
          {question.type === "short" ? (
            <input
              id={question.id}
              value={answers[question.id] ?? ""}
              onChange={(event) =>
                setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
              }
              required={question.required}
              maxLength={300}
              className="mt-2 w-full rounded-md border border-line/10 bg-ink-900 px-3 py-2 text-sm text-fg placeholder:text-ink-500 transition-colors focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
            />
          ) : (
            <textarea
              id={question.id}
              value={answers[question.id] ?? ""}
              onChange={(event) =>
                setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
              }
              required={question.required}
              maxLength={5000}
              rows={4}
              className="mt-2 w-full resize-y rounded-md border border-line/10 bg-ink-900 px-3 py-2 text-sm text-fg placeholder:text-ink-500 transition-colors focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
            />
          )}
        </div>
      ))}

      {error && (
        <p className="flex items-start gap-2 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Link href="/apply" className="text-xs text-ink-400 hover:text-fg">
          Cancel
        </Link>
        <button type="submit" disabled={saving} className="btn-primary h-8 px-3 text-xs">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          {saving ? "Submitting…" : "Submit application"}
        </button>
      </div>
    </form>
  );
}

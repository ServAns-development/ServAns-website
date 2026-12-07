"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  MAX_COOLDOWN_HOURS,
  MAX_QUESTIONS,
  MIN_COOLDOWN_HOURS,
  type ApplicationQuestion,
  type ApplicationQuestionType,
  type ApplicationRecord,
} from "@/lib/applications-shared";

type Draft = {
  title: string;
  description: string;
  cooldownHours: number;
  open: boolean;
  questions: ApplicationQuestion[];
};

function newQuestion(): ApplicationQuestion {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return { id: `q-${suffix}`, label: "", required: true, type: "long" };
}

export function AdminApplicationEditor({ initial }: { initial: ApplicationRecord | null }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => ({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    cooldownHours: initial?.cooldownHours ?? 24,
    open: initial?.open ?? true,
    // Use a deterministic id for the first question so the server and client
    // render the same state before hydration.
    questions: initial?.questions.length
      ? initial.questions
      : [{ id: "q1", label: "", required: true, type: "long" }],
  }));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  function patch(next: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  function patchQuestion(id: string, next: Partial<ApplicationQuestion>) {
    setDraft((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === id ? { ...question, ...next } : question,
      ),
    }));
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.questions.length) {
      return;
    }
    setDraft((current) => {
      const questions = [...current.questions];
      const [moved] = questions.splice(index, 1);
      questions.splice(target, 0, moved);
      return { ...current, questions };
    });
  }

  function addQuestion() {
    if (draft.questions.length >= MAX_QUESTIONS) {
      return;
    }
    setDraft((current) => ({ ...current, questions: [...current.questions, newQuestion()] }));
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch(
        initial ? `/api/admin/applications/${initial.id}` : "/api/admin/applications",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ application: draft }),
        },
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        application?: ApplicationRecord;
      };
      if (!response.ok || !data.application) {
        setMessage({ tone: "error", text: data.error ?? "Could not save the application." });
        return;
      }
      setMessage({ tone: "ok", text: "Application saved." });
      if (!initial) {
        router.push(`/admin/applications/${data.application.id}`);
      }
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Could not reach the server. Try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="card space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-500">
              Title
            </span>
            <input
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
              maxLength={80}
              placeholder="Staff application"
              className="mt-1.5 w-full rounded-md border border-line/10 bg-ink-900 px-3 py-2 text-sm text-fg placeholder:text-ink-500 transition-colors focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-500">
              Cooldown (hours)
            </span>
            <input
              type="number"
              min={MIN_COOLDOWN_HOURS}
              max={MAX_COOLDOWN_HOURS}
              step={1}
              value={draft.cooldownHours}
              onChange={(event) => patch({ cooldownHours: Number(event.target.value) })}
              className="mt-1.5 w-full rounded-md border border-line/10 bg-ink-900 px-3 py-2 text-sm text-fg transition-colors focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
            />
            <span className="mt-1 block text-[10px] text-ink-500">
              {MIN_COOLDOWN_HOURS}–{MAX_COOLDOWN_HOURS}h between submissions
            </span>
          </label>
        </div>

        <label className="block">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-500">
            Description
          </span>
          <textarea
            value={draft.description}
            onChange={(event) => patch({ description: event.target.value })}
            maxLength={800}
            rows={3}
            placeholder="Explain who should apply and what the role involves…"
            className="mt-1.5 w-full resize-y rounded-md border border-line/10 bg-ink-900 px-3 py-2 text-sm text-fg placeholder:text-ink-500 transition-colors focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => patch({ open: !draft.open })}
            className={`inline-flex h-8 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors ${
              draft.open
                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                : "border-line/10 bg-overlay/[0.04] text-ink-300"
            }`}
          >
            {draft.open ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {draft.open ? "Accepting applications" : "Closed"}
          </button>
          <span className="text-[11px] text-ink-500">
            The global switch on the applications page still overrides this.
          </span>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-ink-200">Questions</h2>
            <p className="mt-0.5 text-[11px] text-ink-500">
              {draft.questions.length} of {MAX_QUESTIONS} questions
            </p>
          </div>
          <button
            type="button"
            onClick={addQuestion}
            disabled={draft.questions.length >= MAX_QUESTIONS}
            className="btn-secondary h-8 px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add question
          </button>
        </div>

        <div className="space-y-3">
          {draft.questions.map((question, index) => (
            <div key={question.id} className="card p-4">
              <div className="flex items-start gap-2">
                <GripVertical className="mt-2 h-4 w-4 shrink-0 text-ink-600" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-ink-500">
                      Question {index + 1}
                    </span>
                    <select
                      value={question.type}
                      onChange={(event) =>
                        patchQuestion(question.id, {
                          type: event.target.value as ApplicationQuestionType,
                        })
                      }
                      className="h-7 rounded-md border border-line/10 bg-ink-900 px-2 text-[11px] text-ink-200"
                    >
                      <option value="long">Long answer</option>
                      <option value="short">Short answer</option>
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-400">
                      <input
                        type="checkbox"
                        checked={question.required}
                        onChange={(event) =>
                          patchQuestion(question.id, { required: event.target.checked })
                        }
                        className="h-3.5 w-3.5 rounded border-line/20 bg-ink-900"
                      />
                      Required
                    </label>
                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveQuestion(index, -1)}
                        disabled={index === 0}
                        aria-label="Move question up"
                        className="grid h-6 w-6 place-items-center rounded text-ink-500 hover:bg-overlay/10 hover:text-fg disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestion(index, 1)}
                        disabled={index === draft.questions.length - 1}
                        aria-label="Move question down"
                        className="grid h-6 w-6 place-items-center rounded text-ink-500 hover:bg-overlay/10 hover:text-fg disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            questions: current.questions.filter((item) => item.id !== question.id),
                          }))
                        }
                        disabled={draft.questions.length === 1}
                        aria-label="Remove question"
                        className="grid h-6 w-6 place-items-center rounded text-ink-500 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    value={question.label}
                    onChange={(event) =>
                      patchQuestion(question.id, { label: event.target.value })
                    }
                    maxLength={160}
                    placeholder="What should we know about you?"
                    className="w-full rounded-md border border-line/10 bg-ink-900 px-3 py-2 text-sm text-fg placeholder:text-ink-500 transition-colors focus:border-line/30 focus:outline-none focus:ring-1 focus:ring-line/20"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {message && (
        <p className={`text-xs ${message.tone === "ok" ? "text-emerald-300" : "text-red-300"}`}>
          {message.text}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <button type="button" onClick={save} disabled={saving} className="btn-primary h-8 px-3 text-xs">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {initial ? "Save changes" : "Create application"}
        </button>
      </div>
    </div>
  );
}

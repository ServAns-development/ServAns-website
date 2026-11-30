"use client";

import { Check, Loader2, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function PersonalProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const trimmed = value.trim();
  const changed = trimmed !== name;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed) {
      setError("Enter your name");
      return;
    }

    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not save your profile.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04]">
          <UserRound className="h-4 w-4 text-ink-300" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-white">Profile</h2>
          <p className="mt-1 text-xs leading-5 text-ink-500">
            Your name is shown in the dashboard and on the accounts page. You can sign in with it
            instead of your email.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div>
          <label className="label" htmlFor="personal-name">
            Display name
          </label>
          <input
            id="personal-name"
            className="input"
            type="text"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setSaved(false);
            }}
            placeholder="Your name"
            autoComplete="name"
            maxLength={60}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="personal-email">
            Email
          </label>
          <input
            id="personal-email"
            className="input cursor-not-allowed text-ink-400"
            type="email"
            value={email}
            readOnly
            aria-readonly="true"
          />
          <p className="mt-1.5 text-[11px] text-ink-500">
            Your email is used to sign in and cannot be changed here.
          </p>
        </div>

        {error && <p className="text-xs text-red-300">{error}</p>}
        {saved && (
          <p className="flex items-center gap-1.5 text-xs text-emerald-300">
            <Check className="h-3.5 w-3.5" /> Profile updated.
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !changed}
            className="btn-primary h-9 px-4 text-xs"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );
}

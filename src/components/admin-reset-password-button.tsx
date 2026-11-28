"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2, RefreshCw, X } from "lucide-react";
import { generatePassword } from "@/lib/password";
import { CopyButton } from "./copy-button";

export function AdminResetPasswordButton({
  userId,
  name,
  email,
}: {
  userId: string;
  name: string;
  email: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function start() {
    setPassword("");
    setShowPassword(false);
    setError("");
    setDone(false);
    setOpen(true);
  }

  function close() {
    if (saving) {
      return;
    }
    setOpen(false);
    setPassword("");
    setShowPassword(false);
    setError("");
    setDone(false);
  }

  function generate() {
    setPassword(generatePassword());
    setShowPassword(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${userId}/password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not reset the password.");
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("Could not reset the password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button type="button" onClick={start} className="btn-ghost h-7 px-2 text-[11px]">
        <KeyRound className="h-3 w-3" />
        Reset password
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`reset-password-title-${userId}`}
          className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-white/10 bg-ink-900 p-5 shadow-glow">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2
                  id={`reset-password-title-${userId}`}
                  className="text-lg font-semibold tracking-tight text-white"
                >
                  Reset password
                </h2>
                <p className="mt-1 truncate text-sm text-ink-400">
                  {name} · <span className="font-mono text-xs">{email}</span>
                </p>
              </div>
              <button type="button" onClick={close} className="btn-ghost h-8 w-8 shrink-0 p-0" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            {done ? (
              <div>
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3.5">
                  <p className="text-sm font-medium text-emerald-200">Password updated</p>
                  <p className="mt-1 text-xs leading-5 text-emerald-100/70">
                    Share this new password with the account owner. It will not be shown again.
                  </p>
                  <p className="mt-3 rounded border border-white/10 bg-black/40 px-3 py-2 font-mono text-sm break-all text-white">
                    {password}
                  </p>
                  <CopyButton
                    value={password}
                    label="Copy password"
                    className="btn-secondary mt-3 h-7 px-2.5 text-[11px]"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <button type="button" onClick={close} className="btn-primary h-9 px-4 text-xs">
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit}>
                <label className="label" htmlFor={`reset-password-input-${userId}`}>
                  New password
                </label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <input
                      id={`reset-password-input-${userId}`}
                      className="input pr-10"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={200}
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded text-ink-400 hover:bg-white/5 hover:text-white"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={generate}
                    className="btn-secondary h-10 shrink-0 px-3 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Generate
                  </button>
                </div>

                {error && <p className="mt-2 text-xs text-red-300">{error}</p>}

                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" onClick={close} disabled={saving} className="btn-ghost h-9 px-3 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="btn-primary h-9 px-4 text-xs">
                    {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
                    {saving ? "Saving…" : "Reset password"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

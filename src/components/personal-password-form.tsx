"use client";

import { Check, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { FormEvent, useState } from "react";

export function PersonalPasswordForm({ hasPassword = true }: { hasPassword?: boolean }) {
  const [canChangeExisting, setCanChangeExisting] = useState(hasPassword);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSaved("");

    if (canChangeExisting && !currentPassword) {
      setError("Enter your current password");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters");
      return;
    }
    if (newPassword.length > 200) {
      setError("New password is too long");
      return;
    }
    if (canChangeExisting && newPassword === currentPassword) {
      setError("Choose a password you have not used before");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(canChangeExisting ? { currentPassword } : {}),
          newPassword,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update your password.");
        return;
      }
      const wasSetting = !canChangeExisting;
      setCanChangeExisting(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved(
        wasSetting
          ? "Password set. You can now sign in with your email address and password too."
          : "Password updated. Other sessions have been signed out.",
      );
    } catch {
      setError("Could not update your password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
            <KeyRound className="h-4 w-4 text-ink-300" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-medium text-fg">
              {canChangeExisting ? "Change password" : "Set password"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-ink-500">
              {canChangeExisting
                ? "Changing your password signs out every other browser and device."
                : "You signed in with Google. Add a password to also sign in with your email address."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShow((value) => !value)}
          className="btn-ghost h-7 shrink-0 border border-line/10 bg-overlay/[0.04] px-2 text-[11px] hover:bg-overlay/[0.08]"
          aria-label={show ? "Hide passwords" : "Show passwords"}
        >
          {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {show ? "Hide" : "Show"}
        </button>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-4">
        {canChangeExisting && (
          <div>
            <label className="label" htmlFor="current-password">
              Current password
            </label>
            <input
              id="current-password"
              className="input"
              type={show ? "text" : "password"}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              maxLength={200}
              required
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="new-password">
              {canChangeExisting ? "New password" : "Password"}
            </label>
            <input
              id="new-password"
              className="input"
              type={show ? "text" : "password"}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              maxLength={200}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="confirm-password">
              Confirm {canChangeExisting ? "new " : ""}password
            </label>
            <input
              id="confirm-password"
              className="input"
              type={show ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              maxLength={200}
              required
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-300">{error}</p>}
        {saved && (
          <p className="flex items-center gap-1.5 text-xs text-emerald-300">
            <Check className="h-3.5 w-3.5 shrink-0" /> {saved}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={
              saving ||
              (canChangeExisting && !currentPassword) ||
              !newPassword ||
              !confirmPassword
            }
            className="btn-primary h-9 px-4 text-xs"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving
              ? canChangeExisting
                ? "Updating…"
                : "Setting…"
              : canChangeExisting
                ? "Update password"
                : "Set password"}
          </button>
        </div>
      </form>
    </section>
  );
}

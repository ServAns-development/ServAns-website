"use client";

import {
  Check,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Shield,
  ShieldOff,
  UserRound,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { generatePassword } from "@/lib/password";
import { CopyButton } from "./copy-button";
import type { AdminAccountRow } from "./admin-accounts-table";

type Busy = "role" | "plan" | null;

function initials(name: string) {
  return name.trim().slice(0, 1).toUpperCase() || "?";
}

function Choice({
  active,
  disabled,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: typeof Shield;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || active}
      aria-pressed={active}
      className={`flex items-start gap-2 rounded-lg border p-2.5 text-left transition-colors disabled:pointer-events-none ${
        active
          ? "border-white/20 bg-white/[0.08] text-white"
          : "border-white/10 bg-ink-950/40 text-ink-300 hover:border-white/20 hover:text-white"
      }`}
    >
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0">
        <span className="block text-xs font-medium">{label}</span>
        <span className="mt-0.5 block text-[10px] leading-4 text-ink-500">{hint}</span>
      </span>
      {active && <Check className="ml-auto mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />}
    </button>
  );
}

export function AdminEditUserDialog({
  user,
  currentUserId,
  onClose,
}: {
  user: AdminAccountRow;
  currentUserId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [trialDays, setTrialDays] = useState("7");
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [savingIdentity, setSavingIdentity] = useState(false);

  const isSelf = user.id === currentUserId;
  const trialActive = user.premium_active && user.premium_until > 0;
  const identityChanged = name.trim() !== user.name || email.trim() !== user.email;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  async function changeRole(next: "user" | "admin") {
    if (busy || user.role === next) {
      return;
    }
    const message =
      next === "admin"
        ? `Give ${user.name} admin access to every server and account?`
        : `Remove admin access from ${user.name}?`;
    if (!window.confirm(message)) {
      return;
    }

    setBusy("role");
    setError("");
    setFlash("");
    try {
      const response = await fetch(`/api/admin/users/${user.id}/role`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update the role.");
        return;
      }
      setFlash(`Role changed to ${next}.`);
      router.refresh();
    } catch {
      setError("Could not update the role.");
    } finally {
      setBusy(null);
    }
  }

  async function changePlan(next: "free" | "premium", days?: number) {
    if (busy) {
      return;
    }
    if (!days) {
      if (next === "free" && !user.premium_active) {
        return;
      }
      if (next === "premium" && user.premium_active && user.premium_until === 0) {
        return;
      }
    }
    const message = days
      ? `Give ${user.name} a ${days}-day Premium trial?`
      : next === "premium"
        ? `Give ${user.name} permanent Premium (unlimited servers)?`
        : `Downgrade ${user.name} to the free plan?`;
    if (!window.confirm(message)) {
      return;
    }

    setBusy("plan");
    setError("");
    setFlash("");
    try {
      const response = await fetch(`/api/admin/users/${user.id}/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(days ? { plan: next, days } : { plan: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not update the plan.");
        return;
      }
      setFlash(days ? `${days}-day Premium trial started.` : "Plan updated.");
      router.refresh();
    } catch {
      setError("Could not update the plan.");
    } finally {
      setBusy(null);
    }
  }

  function giveTrial() {
    const days = Number(trialDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      setError("Trial length must be a whole number between 1 and 365 days.");
      return;
    }
    void changePlan("premium", days);
  }

  async function saveIdentity(event: FormEvent) {
    event.preventDefault();
    if (savingIdentity) {
      return;
    }
    const nextName = name.trim();
    const nextEmail = email.trim().toLowerCase();
    if (!nextName) {
      setError("Enter a name for the account.");
      return;
    }
    const emailChanged = nextEmail !== user.email;
    if (
      emailChanged &&
      !window.confirm(
        `Change ${user.name}'s email to ${nextEmail}? They will need to sign in with the new address.`,
      )
    ) {
      return;
    }

    setSavingIdentity(true);
    setError("");
    setFlash("");
    try {
      const response = await fetch(`/api/admin/users/${user.id}/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nextName, email: nextEmail }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        name?: string;
        email?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not update the account.");
        return;
      }
      if (data.name) setName(data.name);
      if (data.email) setEmail(data.email);
      setFlash("Account details updated.");
      router.refresh();
    } catch {
      setError("Could not update the account.");
    } finally {
      setSavingIdentity(false);
    }
  }

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`edit-user-title-${user.id}`}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-white/10 bg-ink-900 p-5 shadow-glow"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-ink-800 text-sm font-semibold text-white">
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <h2
                id={`edit-user-title-${user.id}`}
                className="truncate text-lg font-semibold tracking-tight text-white"
              >
                {user.name}
              </h2>
              <p className="truncate font-mono text-xs text-ink-400">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost h-8 w-8 shrink-0 p-0"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {user.owner ? (
            <span className="badge border-amber-400/25 bg-amber-400/10 text-amber-300">
              <Crown className="h-3 w-3" /> Owner
            </span>
          ) : (
            <span
              className={`badge ${
                user.role === "admin" ? "border-orange-500/25 bg-orange-500/10 text-orange-300" : ""
              }`}
            >
              {user.role}
            </span>
          )}
          <span
            className={`badge ${
              user.premium_active ? "border-accent/20 bg-accent/10 text-accent" : ""
            }`}
            title={trialActive && user.premium_ends ? `Trial ends ${user.premium_ends}` : undefined}
          >
            {user.premium_active ? (trialActive ? "Trial" : "Premium") : "Free"}
          </span>
          <span className="badge">
            {user.server_count} {user.server_count === 1 ? "server" : "servers"}
          </span>
          <span className="text-[11px] text-ink-500">Joined {user.joined}</span>
        </div>

        <section className="mt-5 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-300">
            <UserRound className="h-3.5 w-3.5" /> Account details
          </p>
          <form onSubmit={saveIdentity} className="mt-2.5 space-y-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor={`edit-user-name-${user.id}`}>
                  Name
                </label>
                <input
                  id={`edit-user-name-${user.id}`}
                  className="input h-9 text-xs"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  autoComplete="off"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor={`edit-user-email-${user.id}`}>
                  Email
                </label>
                <input
                  id={`edit-user-email-${user.id}`}
                  className="input h-9 text-xs"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  autoComplete="off"
                  required
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] leading-4 text-ink-500">
                Used for sign-in. Server shares update automatically.
              </p>
              <button
                type="submit"
                disabled={savingIdentity || !identityChanged}
                className="btn-secondary h-8 px-2.5 text-[11px]"
              >
                {savingIdentity ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                {savingIdentity ? "Saving…" : "Save details"}
              </button>
            </div>
          </form>
          {user.owner && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-amber-300/80">
              <Lock className="mt-0.5 h-3 w-3 shrink-0" />
              Owner status is tied to ADMIN_EMAILS. Update that env var when changing this address.
            </p>
          )}
        </section>

        <section className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-300">
            <Shield className="h-3.5 w-3.5" /> Role
          </p>
          {user.owner ? (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-ink-500">
              <Lock className="mt-0.5 h-3 w-3 shrink-0" />
              Set by ADMIN_EMAILS. This account cannot be demoted.
            </p>
          ) : isSelf ? (
            <p className="mt-2 text-[11px] leading-5 text-ink-500">
              You cannot change your own role. Ask another admin instead.
            </p>
          ) : (
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              <Choice
                active={user.role !== "admin"}
                disabled={busy !== null}
                onClick={() => changeRole("user")}
                icon={ShieldOff}
                label="User"
                hint="Can manage their own servers."
              />
              <Choice
                active={user.role === "admin"}
                disabled={busy !== null}
                onClick={() => changeRole("admin")}
                icon={Shield}
                label="Admin"
                hint="Full access to every server and account."
              />
            </div>
          )}
        </section>

        <section className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-300">
            <Crown className="h-3.5 w-3.5" /> Plan
          </p>
          {isSelf ? (
            <p className="mt-2 text-[11px] leading-5 text-ink-500">
              You cannot change your own plan here.
            </p>
          ) : (
            <>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                <Choice
                  active={!user.premium_active}
                  disabled={busy !== null}
                  onClick={() => changePlan("free")}
                  icon={Crown}
                  label="Free"
                  hint="Up to 3 servers."
                />
                <Choice
                  active={user.premium_active && user.premium_until === 0}
                  disabled={busy !== null}
                  onClick={() => changePlan("premium")}
                  icon={Crown}
                  label="Premium"
                  hint="Unlimited servers, permanent."
                />
              </div>

              <div className="mt-2.5 rounded-md border border-dashed border-white/10 bg-ink-950/30 p-2.5">
                <p className="text-[11px] font-medium text-ink-300">Give a trial</p>
                {trialActive ? (
                  <p className="mt-1 text-[11px] leading-4 text-ink-500">
                    Premium trial active until {user.premium_ends}. Giving another trial replaces it.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] leading-4 text-ink-500">
                    Time-limited Premium, then back to Free automatically.
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={trialDays}
                    onChange={(event) => setTrialDays(event.target.value)}
                    aria-label="Trial length in days"
                    className="input h-8 w-16 text-xs"
                  />
                  <span className="text-[11px] text-ink-500">days</span>
                  <button
                    type="button"
                    onClick={giveTrial}
                    disabled={busy !== null}
                    className="btn-secondary h-8 px-2.5 text-[11px]"
                  >
                    {busy === "plan" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Crown className="h-3.5 w-3.5" />
                    )}
                    Give trial
                  </button>
                  <span className="text-[10px] text-ink-600">1–365 days</span>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-medium text-ink-300">
              <KeyRound className="h-3.5 w-3.5" /> Password
            </p>
            {!passwordOpen && (
              <button
                type="button"
                onClick={() => setPasswordOpen(true)}
                className="btn-secondary h-7 px-2.5 text-[11px]"
              >
                Reset password
              </button>
            )}
          </div>
          <p className="mt-1 text-[11px] leading-4 text-ink-500">
            Resetting signs this account out of its existing sessions.
          </p>
          {passwordOpen && (
            <PasswordResetForm
              userId={user.id}
              onDone={() => router.refresh()}
              onClose={() => setPasswordOpen(false)}
            />
          )}
        </section>

        {error && (
          <p className="mt-3 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}
        {flash && !error && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
            <Check className="h-3.5 w-3.5" /> {flash}
          </p>
        )}
      </div>
    </div>
  );
}

function PasswordResetForm({
  userId,
  onDone,
  onClose,
}: {
  userId: string;
  onDone: () => void;
  onClose: () => void;
}) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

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
      onDone();
    } catch {
      setError("Could not reset the password.");
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-3">
        <p className="text-xs font-medium text-emerald-200">Password updated</p>
        <p className="mt-1 text-[11px] leading-4 text-emerald-100/70">
          Share this password with the account owner. It will not be shown again.
        </p>
        <p className="mt-2 break-all rounded border border-white/10 bg-black/40 px-2.5 py-2 font-mono text-sm text-white">
          {password}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <CopyButton
            value={password}
            label="Copy password"
            className="btn-secondary h-7 px-2.5 text-[11px]"
          />
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost h-7 px-2.5 text-[11px]"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3">
      <label className="label" htmlFor={`edit-user-password-${userId}`}>
        New password
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            id={`edit-user-password-${userId}`}
            className="input h-9 pr-9 text-xs"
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
            className="absolute right-0.5 top-0.5 grid h-8 w-8 place-items-center rounded text-ink-400 hover:bg-white/5 hover:text-white"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <button
          type="button"
          onClick={generate}
          className="btn-secondary h-9 shrink-0 px-2.5 text-[11px]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Generate
        </button>
      </div>

      {error && <p className="mt-2 text-[11px] text-red-300">{error}</p>}

      <div className="mt-2 flex justify-end gap-1.5">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="btn-ghost h-8 px-2.5 text-[11px]"
        >
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary h-8 px-3 text-[11px]">
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <KeyRound className="h-3.5 w-3.5" />
          )}
          {saving ? "Saving…" : "Reset password"}
        </button>
      </div>
    </form>
  );
}

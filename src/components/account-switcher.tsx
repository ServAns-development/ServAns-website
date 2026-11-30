"use client";

import { Check, ChevronDown, Loader2, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MAX_SWITCHABLE_ACCOUNTS } from "@/lib/account-limits";

export type AccountOption = {
  id: string;
  name: string;
  email: string;
  active: boolean;
};

function initials(name: string) {
  return name.trim().slice(0, 1).toUpperCase() || "?";
}

export function AccountSwitcher({
  accounts,
  compact = false,
}: {
  accounts: AccountOption[];
  compact?: boolean;
}) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  const current = accounts.find((account) => account.active) ?? accounts[0];
  const atAccountLimit = accounts.length >= MAX_SWITCHABLE_ACCOUNTS;

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function toggle() {
    setError("");
    setOpen((value) => !value);
  }

  async function switchTo(account: AccountOption) {
    if (account.active) {
      setOpen(false);
      return;
    }

    setPending(account.id);
    setError("");
    try {
      const response = await fetch("/api/auth/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: account.id }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not switch accounts");
        return;
      }
      setOpen(false);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setPending(null);
    }
  }

  async function logout() {
    setPending("logout");
    setError("");
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not sign out. Try again.");
      setPending(null);
    }
  }

  if (!current) {
    return null;
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        title={compact ? `${current.name} · Switch account` : "Switch account"}
        className={
          compact
            ? "grid h-8 w-8 place-items-center rounded-md text-ink-400 transition-colors hover:bg-white/5 hover:text-white"
            : "flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-white/[0.04]"
        }
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-ink-800 text-xs font-semibold text-white">
          {initials(current.name)}
        </span>
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-white">{current.name}</span>
              <span className="block truncate text-[11px] text-ink-500">{current.email}</span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-ink-500 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-50 w-64 overflow-hidden rounded-lg border border-white/10 bg-ink-900 shadow-glow ${
            compact ? "right-0 top-full mt-2" : "bottom-full left-0 mb-2"
          }`}
        >
          <p className="px-3 pb-1 pt-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
            Accounts
          </p>
          <div className="px-1 pb-1">
            {accounts.map((account) => (
              <button
                key={account.id}
                type="button"
                role="menuitem"
                onClick={() => switchTo(account)}
                disabled={pending !== null}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.06] disabled:opacity-60"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-ink-800 text-[11px] font-semibold text-white">
                  {initials(account.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-white">{account.name}</span>
                  <span className="block truncate text-[11px] text-ink-500">{account.email}</span>
                </span>
                {pending === account.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-400" />
                ) : account.active ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : null}
              </button>
            ))}
          </div>

          {error && (
            <p className="mx-2 mb-1 rounded border border-red-500/20 bg-red-500/10 px-2 py-1.5 text-[11px] leading-4 text-red-300">
              {error}
            </p>
          )}

          <div className="border-t border-white/[0.07] p-1">
            {atAccountLimit ? (
              <div
                role="menuitem"
                aria-disabled="true"
                title={`You can keep up to ${MAX_SWITCHABLE_ACCOUNTS} accounts on this device. Sign out of one to add another.`}
                className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink-600"
              >
                <Plus className="h-4 w-4" />
                <span className="min-w-0 flex-1">Account limit reached</span>
                <span className="text-[10px] text-ink-600">
                  {accounts.length}/{MAX_SWITCHABLE_ACCOUNTS}
                </span>
              </div>
            ) : (
              <Link
                href="/login?add=1"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink-300 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <Plus className="h-4 w-4" />
                Add another account
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={logout}
              disabled={pending !== null}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-ink-300 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-60"
            >
              {pending === "logout" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              {pending === "logout" ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

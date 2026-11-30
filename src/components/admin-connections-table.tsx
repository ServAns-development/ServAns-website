"use client";

import { Loader2, Search, Unlink, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export type AdminConnectionRow = {
  userId: string;
  name: string;
  email: string;
  role: string;
  owner: boolean;
  discordId: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  connected: string;
};

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127c-.598.35-1.22.645-1.873.891a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function avatarUrl(row: AdminConnectionRow): string {
  if (row.avatar) {
    return `https://cdn.discordapp.com/avatars/${row.discordId}/${row.avatar}.png?size=64`;
  }
  let index = 0;
  try {
    index = Number(BigInt(row.discordId) >> 22n) % 6;
  } catch {
    index = 0;
  }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

export function AdminConnectionsTable({ connections }: { connections: AdminConnectionRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const normalized = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalized) {
      return connections;
    }
    return connections.filter((row) =>
      `${row.name} ${row.email} ${row.username} ${row.globalName ?? ""} ${row.discordId}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [connections, normalized]);

  async function unlink(row: AdminConnectionRow) {
    if (
      !window.confirm(
        `Unlink Discord @${row.username} from ${row.name}? They can reconnect from Settings.`,
      )
    ) {
      return;
    }
    setPending(row.userId);
    setError("");
    try {
      const response = await fetch(
        `/api/admin/connections/discord/${row.userId}/disconnect`,
        { method: "POST" },
      );
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not unlink the Discord account.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not unlink the Discord account.");
    } finally {
      setPending(null);
    }
  }

  if (connections.length === 0) {
    return (
      <div className="card grid min-h-[120px] place-items-center p-6 text-center text-xs text-ink-500">
        No Discord accounts are linked yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-ink-500">
          {normalized
            ? `${filtered.length} of ${connections.length} connections`
            : `${connections.length} linked ${connections.length === 1 ? "account" : "accounts"}`}
        </p>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
              }
            }}
            placeholder="Search accounts or Discord…"
            autoComplete="off"
            aria-label="Search Discord connections"
            className="input h-8 w-64 pl-8 pr-8 text-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-500 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[1.1fr_1fr_0.6fr_0.8fr_82px] gap-4 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
          <span>ServAns account</span>
          <span>Discord</span>
          <span>Role</span>
          <span>Connected</span>
          <span className="text-right">Actions</span>
        </div>

        {filtered.length === 0 ? (
          <div className="grid min-h-[110px] place-items-center px-4 py-8 text-center">
            <div>
              <p className="text-sm text-ink-300">No connections match your search.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-2 text-xs text-accent hover:text-white hover:underline"
              >
                Clear search
              </button>
            </div>
          </div>
        ) : (
          filtered.map((row, index) => (
            <div
              key={row.userId}
              className={`grid gap-2 px-4 py-3 md:grid-cols-[1.1fr_1fr_0.6fr_0.8fr_82px] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-white/[0.05]" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm text-ink-100">{row.name}</p>
                <p className="truncate font-mono text-[11px] text-ink-500">{row.email}</p>
              </div>

              <div className="flex min-w-0 items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={avatarUrl(row)}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-md border border-white/10 object-cover"
                />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-xs text-ink-200">
                    <DiscordIcon className="h-3 w-3 shrink-0 text-[#5865F2]" />
                    {row.globalName ?? row.username}
                  </p>
                  <p className="truncate text-[11px] text-ink-500">@{row.username}</p>
                </div>
              </div>

              <div>
                <span
                  className={`badge ${
                    row.owner
                      ? "border-amber-400/25 bg-amber-400/10 text-amber-300"
                      : row.role === "admin"
                        ? "border-orange-500/25 bg-orange-500/10 text-orange-300"
                        : ""
                  }`}
                >
                  {row.owner ? "Owner" : row.role}
                </span>
              </div>

              <span className="text-xs text-ink-500">{row.connected}</span>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => unlink(row)}
                  disabled={pending !== null}
                  className="btn-ghost h-7 w-7 p-0 text-ink-500 hover:text-red-300"
                  title={`Unlink Discord from ${row.name}`}
                  aria-label={`Unlink Discord from ${row.name}`}
                >
                  {pending === row.userId ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Unlink className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

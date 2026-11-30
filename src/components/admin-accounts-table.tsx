"use client";

import { Crown, Pencil, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { AdminEditUserDialog } from "./admin-edit-user-dialog";
import { CopyButton } from "./copy-button";

export type AdminAccountRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  plan: string;
  premium_until: number;
  premium_ends: string | null;
  premium_active: boolean;
  server_count: number;
  joined: string;
  owner: boolean;
};

export function AdminAccountsTable({
  users,
  currentUserId,
}: {
  users: AdminAccountRow[];
  currentUserId: string;
}) {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const editingUser = users.find((entry) => entry.id === editingId) ?? null;
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalized) {
      return users;
    }
    return users.filter((entry) =>
      `${entry.name} ${entry.email} ${entry.owner ? "owner admin" : entry.role} ${entry.plan}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [users, normalized]);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-ink-200">
          Accounts{" "}
          <span className="ml-1 font-mono text-xs text-ink-500">
            {filtered.length === users.length
              ? users.length
              : `${filtered.length} of ${users.length}`}
          </span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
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
              placeholder="Search name, email, role…"
              autoComplete="off"
              aria-label="Search accounts"
              className="input h-8 w-60 pl-8 pr-8 text-xs"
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
          {filtered.length > 0 && (
            <CopyButton
              value={filtered.map((entry) => entry.email).join(", ")}
              label={
                normalized
                  ? filtered.length === 1
                    ? "Copy email"
                    : `Copy ${filtered.length} emails`
                  : "Copy emails"
              }
              className="btn-secondary h-8 px-2.5 text-[11px]"
            />
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[1.1fr_1.1fr_0.5fr_0.55fr_0.4fr_0.6fr_0.55fr] gap-4 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
          <span>Name</span>
          <span>Email</span>
          <span>Role</span>
          <span>Plan</span>
          <span>Servers</span>
          <span>Joined</span>
          <span className="text-right">Actions</span>
        </div>

        {filtered.length === 0 ? (
          <div className="grid min-h-[110px] place-items-center px-4 py-8 text-center">
            <div>
              <p className="text-sm text-ink-300">
                {normalized ? "No accounts match your search." : "No accounts yet."}
              </p>
              {normalized && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="mt-2 text-xs text-accent hover:text-white hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          </div>
        ) : (
          filtered.map((entry, index) => (
            <div
              key={entry.id}
              className={`grid gap-2 px-4 py-3 md:grid-cols-[1.1fr_1.1fr_0.5fr_0.55fr_0.4fr_0.6fr_0.55fr] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-white/[0.05]" : ""
              }`}
            >
              <span className="truncate text-sm text-ink-100">{entry.name}</span>
              <a
                href={`mailto:${entry.email}`}
                title={entry.email}
                className="break-all font-mono text-[11px] text-ink-400 hover:text-white hover:underline"
              >
                {entry.email}
              </a>
              <span>
                {entry.owner ? (
                  <span
                    title="Set by ADMIN_EMAILS. This account cannot be demoted."
                    className="badge inline-flex items-center gap-1 border-amber-400/25 bg-amber-400/10 text-amber-300"
                  >
                    <Crown className="h-3 w-3" /> Owner
                  </span>
                ) : (
                  <span
                    className={`badge ${
                      entry.role === "admin" ? "border-orange-500/25 bg-orange-500/10 text-orange-300" : ""
                    }`}
                  >
                    {entry.role}
                  </span>
                )}
              </span>
              <span>
                <span
                  title={
                    entry.premium_active && entry.premium_until > 0 && entry.premium_ends
                      ? `Premium trial ends ${entry.premium_ends}`
                      : undefined
                  }
                  className={`badge ${
                    entry.premium_active ? "border-accent/20 bg-accent/10 text-accent" : ""
                  }`}
                >
                  {entry.premium_active
                    ? entry.premium_until > 0
                      ? "Trial"
                      : "Premium"
                    : "Free"}
                </span>
              </span>
              <span className="font-mono text-xs text-ink-300">{entry.server_count}</span>
              <span className="text-xs text-ink-500">{entry.joined}</span>
              <div className="md:text-right">
                <button
                  type="button"
                  onClick={() => setEditingId(entry.id)}
                  className="btn-secondary h-7 px-2.5 text-[11px]"
                  aria-label={`Edit ${entry.name}`}
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {editingUser && (
        <AdminEditUserDialog
          user={editingUser}
          currentUserId={currentUserId}
          onClose={() => setEditingId(null)}
        />
      )}
    </section>
  );
}

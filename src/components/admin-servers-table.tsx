"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import { AdminDeleteButton } from "./admin-delete-button";
import { SearchField } from "./search-field";

export type AdminServerRow = {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  online: boolean;
  keyPrefix: string;
  lastSeen: string;
};

export function AdminServersTable({ servers }: { servers: AdminServerRow[] }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalized) {
      return servers;
    }
    return servers.filter((server) =>
      `${server.name} ${server.ownerName} ${server.ownerEmail} ${server.keyPrefix} ${
        server.online ? "online" : "offline"
      }`
        .toLowerCase()
        .includes(normalized),
    );
  }, [servers, normalized]);

  if (servers.length === 0) {
    return (
      <div className="card grid min-h-[100px] place-items-center p-6 text-xs text-ink-500">
        No servers have been created yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-ink-500">
          {normalized
            ? `${filtered.length} of ${servers.length} servers`
            : `${servers.length} server${servers.length === 1 ? "" : "s"}`}
        </p>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search servers or owners…"
          label="Search servers"
          className="w-full sm:w-64"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[1.4fr_1.2fr_0.7fr_0.7fr_0.9fr_60px] gap-4 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
          <span>Server</span>
          <span>Owner</span>
          <span>Status</span>
          <span>Key</span>
          <span>Last seen</span>
          <span />
        </div>
        {filtered.length === 0 ? (
          <div className="grid min-h-[110px] place-items-center px-4 py-8 text-center">
            <div>
              <p className="text-sm text-ink-300">No servers match your search.</p>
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
          filtered.map((server, index) => (
            <div
              key={server.id}
              className={`grid gap-2 px-4 py-3 md:grid-cols-[1.4fr_1.2fr_0.7fr_0.7fr_0.9fr_60px] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-white/[0.05]" : ""
              }`}
            >
              <Link
                href={`/dashboard/servers/${server.id}`}
                className="flex min-w-0 items-center gap-1.5 text-sm text-ink-100 hover:text-white"
              >
                <span className="truncate">{server.name}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 text-ink-600" />
              </Link>
              <span
                title={server.ownerEmail}
                className="truncate font-mono text-[11px] text-ink-400"
              >
                {server.ownerEmail}
              </span>
              <span className="text-xs text-ink-300">{server.online ? "Online" : "Offline"}</span>
              <span className="font-mono text-[11px] text-ink-400">{server.keyPrefix}…</span>
              <span className="text-xs text-ink-500">{server.lastSeen}</span>
              <div className="md:text-right">
                <AdminDeleteButton serverId={server.id} serverName={server.name} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

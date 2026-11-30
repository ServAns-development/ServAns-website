"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import { SearchField } from "./search-field";

export type ServerTableRow = {
  id: string;
  name: string;
  meta: string;
  shared?: boolean;
  online: boolean;
  status: string;
  players: string;
  maxPlayers: string;
  tps: string;
  tpsWarn: boolean;
  mspt: string;
  lastSeen: string;
};

export function ServersTable({ servers }: { servers: ServerTableRow[] }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalized) {
      return servers;
    }
    return servers.filter((server) =>
      `${server.name} ${server.meta} ${server.status}`.toLowerCase().includes(normalized),
    );
  }, [servers, normalized]);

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
          placeholder="Search servers…"
          label="Search servers"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[1.6fr_0.7fr_0.6fr_0.6fr_0.7fr_0.8fr_32px] gap-4 border-b border-white/[0.07] px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-ink-500 md:grid">
          <span>Server</span>
          <span>Status</span>
          <span>Players</span>
          <span>TPS</span>
          <span>MSPT</span>
          <span>Last seen</span>
          <span />
        </div>
        {filtered.length === 0 ? (
          <div className="grid min-h-[130px] place-items-center px-4 py-8 text-center">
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
            <Link
              key={server.id}
              href={`/dashboard/servers/${server.id}`}
              className={`group grid grid-cols-1 gap-3 px-5 py-4 transition-colors hover:bg-white/[0.025] md:grid-cols-[1.6fr_0.7fr_0.6fr_0.6fr_0.7fr_0.8fr_32px] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-white/[0.06]" : ""
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    server.online ? "bg-emerald-400" : "bg-ink-500"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {server.name}
                    {server.shared && (
                      <span className="ml-2 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 align-middle text-[10px] font-medium text-ink-300">
                        Shared
                      </span>
                    )}
                  </p>
                  <p className="truncate text-[11px] text-ink-500">{server.meta}</p>
                </div>
              </div>
              <span className="text-xs text-ink-300 md:text-sm">{server.status}</span>
              <span className="font-mono text-sm text-ink-200">
                {server.players}
                <span className="text-ink-500">/{server.maxPlayers}</span>
              </span>
              <span
                className={`font-mono text-sm ${
                  server.tpsWarn ? "text-amber-300" : "text-ink-200"
                }`}
              >
                {server.tps}
              </span>
              <span className="font-mono text-sm text-ink-200">{server.mspt}</span>
              <span className="text-xs text-ink-400">{server.lastSeen}</span>
              <ArrowUpRight className="hidden h-4 w-4 text-ink-600 transition-colors group-hover:text-white md:block" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

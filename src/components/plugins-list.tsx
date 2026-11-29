"use client";

import { ExternalLink, Puzzle } from "lucide-react";
import { useMemo, useState } from "react";
import type { PluginRecord } from "@/lib/servers";
import { SearchField } from "./search-field";

export function PluginsList({ plugins }: { plugins: PluginRecord[] }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!normalized) {
      return plugins;
    }
    return plugins.filter((plugin) =>
      `${plugin.name} ${plugin.version} ${plugin.author} ${plugin.description} ${plugin.website}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [plugins, normalized]);

  if (plugins.length === 0) {
    return (
      <div className="card grid min-h-[90px] place-items-center p-4 text-center text-xs text-ink-500">
        No plugin snapshot yet. Plugin scanning may be disabled.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-ink-500">
          {normalized
            ? `${filtered.length} of ${plugins.length} plugins`
            : `${plugins.length} plugin${plugins.length === 1 ? "" : "s"}`}
        </p>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search plugins…"
          label="Search plugins"
        />
      </div>

      <div className="card divide-y divide-white/[0.05] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="grid min-h-[110px] place-items-center px-4 py-8 text-center">
            <div>
              <p className="text-sm text-ink-300">No plugins match your search.</p>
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
          filtered.map((plugin) => {
            const website = safeWebsite(plugin.website);
            return (
              <div key={plugin.name} className="flex items-start gap-3 px-4 py-3.5">
                <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04]">
                  <Puzzle className="h-3.5 w-3.5 text-ink-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-ink-100">{plugin.name}</p>
                    <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-ink-400">
                      v{plugin.version}
                    </span>
                  </div>
                  {plugin.author && (
                    <p className="mt-1 text-xs text-ink-400">by {plugin.author}</p>
                  )}
                  {plugin.description && (
                    <p className="mt-1 text-xs leading-5 text-ink-500">{plugin.description}</p>
                  )}
                  {website && (
                    <a
                      href={website}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex max-w-full items-center gap-1 text-[11px] text-accent hover:text-white hover:underline"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{plugin.website}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function safeWebsite(value: string): string | null {
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  Puzzle,
  ShieldAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import { analyzePlugins, type PluginIssueKind } from "@/lib/plugin-insights";
import type { PluginRecord } from "@/lib/servers";
import { SearchField } from "./search-field";

export function PluginsList({
  plugins,
  serverVersion,
}: {
  plugins: PluginRecord[];
  serverVersion: string;
}) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const diagnostics = useMemo(
    () => analyzePlugins(plugins, serverVersion),
    [plugins, serverVersion],
  );
  const insightFor = useMemo(
    () => new Map(diagnostics.insights.map((insight) => [insight.plugin, insight])),
    [diagnostics.insights],
  );
  const filtered = useMemo(() => {
    if (!normalized) {
      return plugins;
    }
    return plugins.filter((plugin) =>
      `${plugin.name} ${plugin.version} ${plugin.apiVersion ?? ""} ${plugin.author} ${plugin.description} ${plugin.website}`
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

  const problemCount =
    diagnostics.outdatedCount +
    diagnostics.tooNewCount +
    diagnostics.legacyCount +
    diagnostics.duplicateCount;
  const hasErrors = diagnostics.metadataAvailable && diagnostics.tooNewCount > 0;
  const hasProblems = diagnostics.metadataAvailable && problemCount > 0;

  return (
    <div className="space-y-3">
      <div
        className={`card flex items-start gap-3 p-4 ${
          !diagnostics.metadataAvailable
            ? "border-line/10 bg-overlay/[0.03]"
            : hasErrors
              ? "border-red-400/20 bg-red-400/[0.04]"
              : hasProblems
                ? "border-amber-400/20 bg-amber-400/[0.04]"
                : "border-emerald-400/20 bg-emerald-400/[0.04]"
        }`}
      >
        <div
          className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border ${
            !diagnostics.metadataAvailable
              ? "border-line/10 bg-overlay/[0.06] text-ink-400"
              : hasErrors
                ? "border-red-400/20 bg-red-400/10 text-red-300"
                : hasProblems
                  ? "border-amber-400/20 bg-amber-400/10 text-amber-300"
                  : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
          }`}
        >
          {!diagnostics.metadataAvailable ? (
            <Info className="h-4 w-4" />
          ) : hasProblems ? (
            <ShieldAlert className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-100">
            {!diagnostics.metadataAvailable
              ? "Compatibility checks unavailable"
              : hasProblems
                ? "Plugin health"
                : "Plugins look good"}
          </p>
          <ul className="mt-1 space-y-0.5">
            {diagnostics.summary.map((line) => (
              <li key={line} className="text-xs text-ink-400">
                {line}
              </li>
            ))}
          </ul>
          {hasProblems && (
            <p className="mt-1.5 text-[11px] text-ink-500">
              Detected from each plugin&apos;s declared api-version. Affected plugins are marked below.
            </p>
          )}
        </div>
      </div>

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

      <div className="card divide-y divide-line/[0.05] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="grid min-h-[110px] place-items-center px-4 py-8 text-center">
            <div>
              <p className="text-sm text-ink-300">No plugins match your search.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-2 text-xs text-accent hover:text-fg hover:underline"
              >
                Clear search
              </button>
            </div>
          </div>
        ) : (
          filtered.map((plugin) => {
            const website = safeWebsite(plugin.website);
            const insight = insightFor.get(plugin);
            return (
              <div key={plugin.name} className="flex items-start gap-3 px-4 py-3.5">
                <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
                  <Puzzle className="h-3.5 w-3.5 text-ink-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-ink-100">{plugin.name}</p>
                    <span className="rounded border border-line/10 bg-overlay/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-ink-400">
                      v{plugin.version}
                    </span>
                    {insight?.apiVersion && (
                      <span className="rounded border border-line/10 bg-overlay/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-ink-500">
                        API {insight.apiVersion}
                      </span>
                    )}
                  </div>
                  {plugin.author && (
                    <p className="mt-1 text-xs text-ink-400">by {plugin.author}</p>
                  )}
                  {plugin.description && (
                    <p className="mt-1 text-xs leading-5 text-ink-500">{plugin.description}</p>
                  )}
                  {insight && insight.issues.length > 0 && (
                    <ul className="mt-1.5 space-y-1">
                      {insight.issues.map((issue) => (
                        <IssueLine key={`${issue.kind}:${issue.message}`} issue={issue} />
                      ))}
                    </ul>
                  )}
                  {website && (
                    <a
                      href={website}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex max-w-full items-center gap-1 text-[11px] text-accent hover:text-fg hover:underline"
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

function IssueLine({
  issue,
}: {
  issue: { kind: PluginIssueKind; message: string };
}) {
  const Icon = issue.kind === "duplicate" ? Copy : AlertTriangle;
  const tone =
    issue.kind === "too-new"
      ? "text-red-300"
      : issue.kind === "legacy"
        ? "text-ink-400"
        : "text-amber-300";
  return (
    <li className={`flex items-start gap-1.5 text-[11px] leading-4 ${tone}`}>
      <Icon className="mt-0.5 h-3 w-3 shrink-0" />
      <span>{issue.message}</span>
    </li>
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

"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  GitBranch,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  LAYER_META,
  LAYER_ORDER,
  type CelestialBody,
  type UniverseLayerId,
} from "@/lib/roadmap-universe";
import { formatRoadmapDate } from "./meta";

export function UniverseBody({
  body,
  onBack,
}: {
  body: CelestialBody;
  onBack: () => void;
}) {
  const [layerId, setLayerId] = useState<UniverseLayerId>("core");
  const latest = body.layers
    .flatMap((entry) => entry.commits)
    .reduce((newest, commit) => (commit.date > newest ? commit.date : newest), "");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="btn-ghost -ml-2 h-9 px-2 text-xs">
          <ArrowLeft className="h-4 w-4" />
          Solar system
        </button>
        <a
          href={body.repoUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary h-8 px-3 text-xs"
        >
          <GitBranch className="h-3.5 w-3.5" />
          {body.repo}
          <ExternalLink className="h-3 w-3 text-ink-500" />
        </a>
      </div>

      <header>
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-500">
          <Sparkles className="h-3.5 w-3.5" />
          Repository universe · {body.kind === "star" ? "Star" : `Planet ${body.orbit}`}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{body.name}</h2>
          <span className="font-mono text-xs text-ink-500">{body.repo}</span>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-400">{body.tagline}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="badge">
            <GitBranch className="h-3 w-3" />
            {body.totalCommits} commits
          </span>
          <span className="badge">
            <Layers className="h-3 w-3" />3 layers
          </span>
          {latest && (
            <span className="badge">Latest commit {formatRoadmapDate(latest)}</span>
          )}
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          <div className="card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-fg">Cross-section</h3>
              <span className="font-mono text-[10px] uppercase tracking-wider text-ink-600">
                Core → Crust
              </span>
            </div>
            <CrossSection body={body} layerId={layerId} onSelect={setLayerId} />
            <p className="mt-3 text-center text-[11px] text-ink-500">
              Select a layer to read the commits that built it.
            </p>
          </div>

          <div className="space-y-2" role="group" aria-label="Planetary layers">
            {LAYER_ORDER.map((id) => {
              const entry = body.layers.find((candidate) => candidate.id === id);
              if (!entry) return null;
              const selected = id === layerId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayerId(id)}
                  aria-pressed={selected}
                  className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                    selected
                      ? "bg-overlay/[0.05]"
                      : "border-line/[0.08] bg-ink-900/60 hover:border-line/20 hover:bg-ink-850"
                  }`}
                  style={selected ? { borderColor: `${body.accent}66` } : undefined}
                >
                  <span
                    aria-hidden="true"
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      background: body.accent,
                      opacity: 1 - LAYER_ORDER.indexOf(id) * 0.22,
                    }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-fg">
                        {LAYER_META[id].label}{" "}
                        <span className="text-ink-500">· {LAYER_META[id].depth}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-ink-400">
                        {entry.commits.length}
                      </span>
                    </span>
                    <span className="mt-1 block text-[11px] leading-4 text-ink-500">
                      {entry.summary}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <CommitPanel body={body} layerId={layerId} onSelect={setLayerId} />
      </div>
    </div>
  );
}

/** Pick a readable label colour for a body's accent fill. */
function inkOn(hex: string): string {
  const value = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) {
    return "rgba(255,255,255,0.95)";
  }
  const channel = (offset: number) => {
    const component = Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
    return component <= 0.03928
      ? component / 12.92
      : ((component + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  return luminance > 0.42 ? "rgba(10,10,14,0.82)" : "rgba(255,255,255,0.95)";
}

function CrossSection({
  body,
  layerId,
  onSelect,
}: {
  body: CelestialBody;
  layerId: UniverseLayerId;
  onSelect: (id: UniverseLayerId) => void;
}) {
  const counts: Record<UniverseLayerId, number> = {
    core: body.layers.find((layer) => layer.id === "core")?.commits.length ?? 0,
    mantle: body.layers.find((layer) => layer.id === "mantle")?.commits.length ?? 0,
    crust: body.layers.find((layer) => layer.id === "crust")?.commits.length ?? 0,
  };

  const rings: Array<{ id: UniverseLayerId; radius: number; fill: string; opacity: number }> = [
    { id: "crust", radius: 188, fill: `url(#u-crust-${body.id})`, opacity: 0.62 },
    { id: "mantle", radius: 136, fill: `url(#u-mantle-${body.id})`, opacity: 0.78 },
    { id: "core", radius: 82, fill: `url(#u-core-${body.id})`, opacity: 1 },
  ];

  const coreInk = inkOn(body.accent);

  return (
    <div className="relative mx-auto mt-3 aspect-square w-full max-w-[340px] overflow-hidden rounded-xl border border-white/10 bg-[#07070b]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(circle at 50% 46%, ${body.accent}1a, transparent 68%)` }}
      />
      <svg
        viewBox="0 0 400 400"
        className="relative h-full w-full"
        role="group"
        aria-label={`${body.name} cross-section: core, mantle and crust`}
      >
        <defs>
          <radialGradient id={`u-core-${body.id}`} cx="36%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="26%" stopColor={body.accent} stopOpacity="0.98" />
            <stop offset="100%" stopColor={body.accent} stopOpacity="0.5" />
          </radialGradient>
          <radialGradient id={`u-mantle-${body.id}`} cx="42%" cy="34%" r="86%">
            <stop offset="0%" stopColor={body.accent} stopOpacity="0.72" />
            <stop offset="100%" stopColor={body.accent} stopOpacity="0.2" />
          </radialGradient>
          <radialGradient id={`u-crust-${body.id}`} cx="46%" cy="38%" r="92%">
            <stop offset="0%" stopColor={body.accent} stopOpacity="0.34" />
            <stop offset="100%" stopColor={body.accent} stopOpacity="0.07" />
          </radialGradient>
        </defs>

        <circle
          cx="200"
          cy="200"
          r="196"
          fill="none"
          stroke={body.accent}
          strokeOpacity="0.15"
          strokeWidth="2"
        />

        {rings.map((ring) => {
          const selected = ring.id === layerId;
          return (
            <g key={ring.id}>
              <circle
                className="universe-ring"
                cx="200"
                cy="200"
                r={ring.radius}
                fill={ring.fill}
                fillOpacity={ring.opacity}
                stroke={selected ? body.accent : "rgba(255,255,255,0.12)"}
                strokeWidth={selected ? 2.5 : 1}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={`${LAYER_META[ring.id].label}, ${counts[ring.id]} commits. ${LAYER_META[ring.id].description}`}
                onClick={() => onSelect(ring.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(ring.id);
                  }
                }}
              />
              {ring.id !== "core" && (
                <circle
                  cx="200"
                  cy="200"
                  r={ring.radius}
                  fill="none"
                  stroke={body.accent}
                  strokeOpacity={selected ? 0.5 : 0.14}
                  strokeWidth="1"
                  strokeDasharray="3 7"
                  pointerEvents="none"
                />
              )}
            </g>
          );
        })}

        <g pointerEvents="none" className="font-mono uppercase">
          <text
            x="200"
            y="36"
            textAnchor="middle"
            fontSize="9"
            letterSpacing="2.4"
            fill="rgba(255,255,255,0.72)"
          >
            Crust · {counts.crust}
          </text>
          <text
            x="200"
            y="90"
            textAnchor="middle"
            fontSize="9"
            letterSpacing="2.4"
            fill="rgba(255,255,255,0.78)"
          >
            Mantle · {counts.mantle}
          </text>
          <text
            x="200"
            y="198"
            textAnchor="middle"
            fontSize="15"
            fontWeight="600"
            letterSpacing="3"
            fill={coreInk}
          >
            CORE
          </text>
          <text
            x="200"
            y="216"
            textAnchor="middle"
            fontSize="9"
            letterSpacing="2"
            fill={coreInk}
            fillOpacity="0.78"
          >
            {counts.core} commits
          </text>
        </g>
      </svg>
    </div>
  );
}

function CommitPanel({
  body,
  layerId,
  onSelect,
}: {
  body: CelestialBody;
  layerId: UniverseLayerId;
  onSelect: (id: UniverseLayerId) => void;
}) {
  const layer = body.layers.find((entry) => entry.id === layerId) ?? body.layers[0];

  return (
    <section className="card overflow-hidden" aria-labelledby="universe-layer-title">
      <div className="border-b border-line/[0.07] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
              {LAYER_META[layer.id].depth} layer
            </p>
            <h3 id="universe-layer-title" className="mt-0.5 text-lg font-medium text-fg">
              {layer.name}
            </h3>
          </div>
          <span
            className="badge universe-accent-text shrink-0"
            style={{ borderColor: `${body.accent}4d`, ["--accent-ink" as string]: body.accent }}
          >
            {layer.commits.length} {layer.commits.length === 1 ? "commit" : "commits"}
          </span>
        </div>
        <p className="mt-2 text-xs leading-5 text-ink-400">{layer.summary}</p>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Switch layer">
          {LAYER_ORDER.map((id) => {
            const entry = body.layers.find((candidate) => candidate.id === id);
            if (!entry) return null;
            const selected = id === layerId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-pressed={selected}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                  selected
                    ? "border-transparent bg-overlay/10 text-fg"
                    : "border-line/10 text-ink-400 hover:border-line/20 hover:text-fg"
                }`}
              >
                {LAYER_META[id].label}{" "}
                <span className="font-mono text-[10px] text-ink-500">{entry.commits.length}</span>
              </button>
            );
          })}
        </div>
      </div>

      {layer.commits.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-ink-500">
          No commits recorded in this layer yet.
        </p>
      ) : (
        <ol className="max-h-[620px] divide-y divide-line/[0.06] overflow-y-auto">
          {layer.commits.map((commit) => (
            <li key={commit.hash}>
              <a
                href={`${body.repoUrl}/commit/${commit.hash}`}
                target="_blank"
                rel="noreferrer"
                className="group flex gap-3 px-4 py-3 transition-colors hover:bg-overlay/[0.03] focus-visible:bg-overlay/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60 sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className="universe-accent-text font-mono text-[11px]"
                      style={{ ["--accent-ink" as string]: body.accent }}
                    >
                      {commit.short}
                    </span>
                    <span aria-hidden="true" className="text-[10px] text-ink-600">
                      ·
                    </span>
                    <span className="text-[11px] text-ink-500">
                      {formatRoadmapDate(commit.date)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] leading-5 text-fg">{commit.subject}</p>
                  <p className="mt-1 text-[11px] text-ink-500">{commit.author}</p>
                </div>
                <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-600 transition-colors group-hover:text-ink-300" />
              </a>
            </li>
          ))}
        </ol>
      )}

      <div className="border-t border-line/[0.07] px-4 py-3 sm:px-5">
        <a
          href={`${body.repoUrl}/commits`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-ink-400 transition-colors hover:text-fg"
        >
          View the full {body.repo} history on GitHub
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </section>
  );
}

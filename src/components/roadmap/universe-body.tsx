"use client";

import { useState, type MouseEvent as ReactMouseEvent } from "react";
import { ArrowLeft, ArrowUpRight, ExternalLink, GitBranch, Sparkles } from "lucide-react";
import {
  LAYER_META,
  LAYER_ORDER,
  type CelestialBody,
  type UniverseLayerId,
} from "@/lib/roadmap-universe";
import { formatRoadmapDate } from "./meta";
import { crossSectionUrl, pixelArtFor } from "./pixel-art";

export function UniverseBody({
  body,
  onBack,
}: {
  body: CelestialBody;
  onBack: () => void;
}) {
  const [layerId, setLayerId] = useState<UniverseLayerId>(() => {
    const largest = body.layers.reduce(
      (best, layer) => (layer.commits.length > best.commits.length ? layer : best),
      body.layers[0],
    );
    return largest.id;
  });
  const art = pixelArtFor(body);
  const layer = body.layers.find((entry) => entry.id === layerId) ?? body.layers[0];
  const latest = body.layers
    .flatMap((entry) => entry.commits)
    .reduce((newest, commit) => (commit.date > newest ? commit.date : newest), "");

  function handleCutClick(event: ReactMouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) {
      const index = LAYER_ORDER.indexOf(layerId);
      setLayerId(LAYER_ORDER[(index + 1) % LAYER_ORDER.length]);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const x = ((event.clientX - rect.left) / rect.width) * 128;
    const y = ((event.clientY - rect.top) / rect.height) * 128;
    const distance = Math.hypot(x - 63.5, y - 63.5);
    if (distance <= 59) {
      setLayerId(distance < 24 ? "core" : distance < 43 ? "mantle" : "crust");
    }
  }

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
        <h3 className="mt-1 font-mono text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
          {body.name}
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-400">{body.tagline}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="badge">
            <GitBranch className="h-3 w-3" />
            {body.unavailable ? "Commit history unavailable" : `${body.totalCommits} commits`}
          </span>
          {latest && (
            <span className="badge">Latest commit {formatRoadmapDate(latest)}</span>
          )}
        </div>
      </header>

      {body.unavailable ? (
        <p className="card p-6 text-sm leading-6 text-ink-400">
          GitHub could not be reached for this repository right now, so its history is not
          available. Try again in a few minutes.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
          <div className="space-y-4">
            <div className="card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-fg">Cross-section</h4>
                <span className="font-mono text-[10px] uppercase tracking-wider text-ink-600">
                  Center → edge
                </span>
              </div>
              <button
                type="button"
                className="mx-auto mt-3 block w-full max-w-[320px] cursor-pointer rounded-lg border border-white/10 bg-[#090812] p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
                onClick={handleCutClick}
                aria-label={`${body.name} cross-section highlighting the ${LAYER_META[layerId].label} layer. Click the core, mantle or crust to switch layers.`}
              >
                <img
                  src={crossSectionUrl(art.key, layerId)}
                  width={128}
                  height={128}
                  alt=""
                  draggable={false}
                  className="pixel-cross-section block h-auto w-full"
                />
              </button>
              <p className="mt-3 text-center text-[11px] leading-5 text-ink-500">
                Center is the foundations, the outer ring is the polish and fixes.
                Click a layer or select one below to read its commits.
              </p>
            </div>

            <div className="space-y-2" role="group" aria-label="Repository layers">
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
                          {LAYER_META[id].label}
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

          <section className="card overflow-hidden" aria-labelledby="universe-layer-title">
            <div className="border-b border-line/[0.07] p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
                    Selected layer
                  </p>
                  <h4 id="universe-layer-title" className="mt-0.5 text-lg font-medium text-fg">
                    {layer ? LAYER_META[layer.id].label : ""}
                  </h4>
                </div>
                <span
                  className="badge universe-accent-text shrink-0"
                  style={{ borderColor: `${body.accent}4d`, ["--accent-ink" as string]: body.accent }}
                >
                  {layer.commits.length} {layer.commits.length === 1 ? "commit" : "commits"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-ink-400">{layer.summary}</p>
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
        </div>
      )}
    </div>
  );
}

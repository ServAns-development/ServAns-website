"use client";

import { ArrowRight, GitCommitHorizontal, Orbit } from "lucide-react";
import {
  LAYER_META,
  LAYER_ORDER,
  type CelestialBody,
  type UniverseLayerId,
} from "@/lib/roadmap-universe";

type HoverHandler = (id: string | null) => void;

/** Orbit geometry (percent of the square stage) and speed for each planet. */
const ORBIT_LAYOUT: Record<number, { size: number; phase: number; period: number }> = {
  1: { size: 42, phase: 24, period: 36 },
  2: { size: 58, phase: 68, period: 50 },
  3: { size: 72, phase: 40, period: 64 },
  4: { size: 82, phase: 86, period: 78 },
};

const PLANET_DISC: Record<number, string> = {
  1: "h-8 w-8",
  2: "h-9 w-9",
  3: "h-7 w-7",
  4: "h-6 w-6",
};

export function UniverseSystem({
  bodies,
  hoveredId,
  previewId,
  onHover,
  onPreview,
  onSelect,
}: {
  bodies: CelestialBody[];
  hoveredId: string | null;
  previewId: string | null;
  onHover: HoverHandler;
  onPreview: HoverHandler;
  onSelect: (id: string) => void;
}) {
  const star = bodies.find((body) => body.kind === "star") ?? bodies[0];
  const planets = bodies.filter((body) => body.kind === "planet");
  const active = bodies.find((body) => body.id === previewId) ?? star;

  function activate(id: string) {
    onHover(id);
    onPreview(id);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="card overflow-hidden p-3 sm:p-5">
          <div className="universe-stage universe-sky relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-xl border border-white/10">
            {planets.map((planet) => {
              const layout = ORBIT_LAYOUT[planet.orbit] ?? ORBIT_LAYOUT[1];
              const offset = (100 - layout.size) / 2;
              return (
                <div
                  key={planet.id}
                  className="universe-orbit-ring"
                  style={{
                    width: `${layout.size}%`,
                    height: `${layout.size}%`,
                    left: `${offset}%`,
                    top: `${offset}%`,
                  }}
                >
                  <div
                    className="universe-orbit-spin"
                    style={{
                      ["--period" as string]: `${layout.period}s`,
                      ["--phase" as string]: `${layout.phase}deg`,
                    }}
                  >
                    <button
                      type="button"
                      className="universe-planet-anchor group"
                      onClick={() => onSelect(planet.id)}
                      onMouseEnter={() => activate(planet.id)}
                      onMouseLeave={() => onHover(null)}
                      onFocus={() => activate(planet.id)}
                      onBlur={() => onHover(null)}
                      aria-label={`Open ${planet.name}, ${planet.repo}, ${planet.totalCommits} commits`}
                      title={`${planet.name} · ${planet.repo} · ${planet.totalCommits} commits`}
                    >
                      {planet.orbit === 2 && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute h-[150%] w-[150%] rounded-[100%] border"
                          style={{
                            borderColor: `${planet.accent}59`,
                            transform: "rotate(-22deg) scaleY(0.4)",
                          }}
                        />
                      )}
                      <span
                        className={`universe-planet-disc ${PLANET_DISC[planet.orbit] ?? "h-7 w-7"}`}
                        style={{
                          background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.85), transparent 34%), radial-gradient(circle at 60% 68%, ${planet.accent}, #0b0b10 130%)`,
                          boxShadow: `0 0 18px ${planet.accent}66, inset 0 0 10px rgba(0,0,0,0.45)`,
                        }}
                      />
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="universe-star-anchor">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[16%] rounded-full"
                style={{
                  background: `radial-gradient(circle, ${star.accent}4d 34%, transparent 70%)`,
                }}
              />
              <button
                type="button"
                onClick={() => onSelect(star.id)}
                onMouseEnter={() => activate(star.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => activate(star.id)}
                onBlur={() => onHover(null)}
                aria-label={`Open ${star.name}, ${star.repo}, ${star.totalCommits} commits`}
                title={`${star.name} · ${star.repo} · ${star.totalCommits} commits`}
                className="universe-star-anchor-button group relative block h-full w-full rounded-full"
              >
                <span
                  className="universe-star-disc block h-full w-full rounded-full"
                  style={{
                    background: `radial-gradient(circle at 34% 30%, #fff9ef, ${star.accent} 42%, #a4550c 82%, #3a1c04 100%)`,
                    ["--star-glow" as string]: `${star.accent}8c`,
                    ["--star-glow-soft" as string]: `${star.accent}2e`,
                  }}
                />
              </button>
            </div>
          </div>

          <p className="mt-3 text-center text-[10px] uppercase tracking-[0.18em] text-ink-500">
            Select a body to open its cross-section · 5 repositories orbiting the star
          </p>
        </div>

        <BodySummary body={active} highlighted={Boolean(previewId)} onSelect={onSelect} />
      </div>

      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {bodies.map((body) => (
          <li key={body.id}>
            <button
              type="button"
              onClick={() => onSelect(body.id)}
              onMouseEnter={() => activate(body.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => activate(body.id)}
              onBlur={() => onHover(null)}
              aria-label={`Open ${body.name}, ${body.repo}, ${body.totalCommits} commits`}
              className={`group flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                hoveredId === body.id
                  ? "border-line/20 bg-ink-850"
                  : "border-line/[0.08] bg-ink-900/60 hover:border-line/20 hover:bg-ink-850"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: body.accent, boxShadow: `0 0 10px ${body.accent}80` }}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-fg">{body.name}</span>
                <span className="block truncate text-[10px] text-ink-500">{body.repo}</span>
              </span>
              <span className="font-mono text-[10px] text-ink-400">{body.totalCommits}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BodySummary({
  body,
  highlighted,
  onSelect,
}: {
  body: CelestialBody;
  highlighted: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <aside className="card flex flex-col p-4 sm:p-5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
        {highlighted ? "In focus" : "Centre of the system"}
      </p>

      <div className="mt-2 flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-1 h-3 w-3 shrink-0 rounded-full"
          style={{ background: body.accent, boxShadow: `0 0 14px ${body.accent}99` }}
        />
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight text-fg">{body.name}</h3>
          <p className="truncate font-mono text-[11px] text-ink-400">{body.repo}</p>
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-ink-400">{body.tagline}</p>

      <dl className="mt-4 grid grid-cols-2 gap-2 border-y border-line/[0.07] py-3">
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-ink-500">Commits</dt>
          <dd className="mt-0.5 font-mono text-lg text-fg">{body.totalCommits}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wider text-ink-500">Type</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-200">
            {body.kind === "star" ? (
              <>
                <Orbit className="h-3.5 w-3.5" /> Star
              </>
            ) : (
              <>
                <GitCommitHorizontal className="h-3.5 w-3.5" /> Planet {body.orbit}
              </>
            )}
          </dd>
        </div>
      </dl>

      <LayerBars body={body} />

      <button
        type="button"
        onClick={() => onSelect(body.id)}
        className="btn-primary mt-4 w-full"
      >
        Open {body.name} cross-section
        <ArrowRight className="h-4 w-4" />
      </button>
    </aside>
  );
}

function LayerBars({ body }: { body: CelestialBody }) {
  return (
    <div className="mt-3 space-y-2">
      {LAYER_ORDER.map((layerId: UniverseLayerId) => {
        const layer = body.layers.find((entry) => entry.id === layerId);
        const count = layer?.commits.length ?? 0;
        const share = body.totalCommits > 0 ? Math.round((count / body.totalCommits) * 100) : 0;
        return (
          <div key={layerId}>
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="uppercase tracking-wider text-ink-500">
                {LAYER_META[layerId].label}
              </span>
              <span className="font-mono text-ink-400">
                {count} · {share}%
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-overlay/[0.06]">
              <div
                className="h-full rounded-full"
                style={{ width: `${share}%`, background: body.accent, opacity: 1 - LAYER_ORDER.indexOf(layerId) * 0.22 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

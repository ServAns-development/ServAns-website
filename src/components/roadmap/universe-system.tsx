"use client";

import { ArrowRight } from "lucide-react";
import type { CelestialBody } from "@/lib/roadmap-universe";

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
  onSelect,
}: {
  bodies: CelestialBody[];
  onSelect: (id: string) => void;
}) {
  const star = bodies.find((body) => body.kind === "star") ?? bodies[0];
  const planets = bodies.filter((body) => body.kind === "planet");

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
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

        <p className="mt-3 text-center text-[11px] text-ink-500">
          Pick the star or a planet to open its history.
        </p>
      </div>

      <aside className="card p-4 sm:p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Repositories</p>
        <p className="mt-1 text-xs leading-5 text-ink-500">
          The website is the star. The rest orbit around it.
        </p>
        <ul className="mt-3 space-y-1.5">
          {bodies.map((body) => (
            <li key={body.id}>
              <button
                type="button"
                onClick={() => onSelect(body.id)}
                aria-label={`Open ${body.name}, ${body.repo}, ${body.totalCommits} commits`}
                className="group flex w-full items-center gap-2.5 rounded-lg border border-line/[0.08] bg-ink-900/60 px-3 py-2.5 text-left transition-colors hover:border-line/20 hover:bg-ink-850 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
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
                <ArrowRight className="h-3 w-3 shrink-0 text-ink-600 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-300" />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

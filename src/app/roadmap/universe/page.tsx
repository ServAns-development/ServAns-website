import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GitCommitHorizontal, Orbit, Sparkles } from "lucide-react";
import { Copyright } from "@/components/copyright";
import { PublicRoadmapHeader } from "@/components/roadmap/public-header";
import { UniverseExplorer } from "@/components/roadmap/universe-explorer";
import {
  LAYER_META,
  LAYER_ORDER,
  UNIVERSE,
  UNIVERSE_TOTALS,
} from "@/lib/roadmap-universe";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Repository universe",
  description:
    "Explore the five ServAns repositories as a solar system, then zoom into each one to read its Core, Mantle and Crust commits.",
  openGraph: {
    title: "Repository universe · ServAns",
    description:
      "Explore the five ServAns repositories as a solar system, then zoom into each one to read its Core, Mantle and Crust commits.",
  },
};

export default function UniversePage() {
  return (
    <div className="min-h-screen bg-canvas">
      <PublicRoadmapHeader active="universe" />

      <main>
        <section className="relative overflow-hidden border-b border-line/[0.07]">
          <div className="hero-glow pointer-events-none absolute inset-0 opacity-80" />
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-40" />

          <div className="container-page relative py-10 sm:py-14">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-end">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-500">
                  <Sparkles className="h-3.5 w-3.5" />
                  ServAns · Repository universe
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                  Every repository, one solar system
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-400 sm:text-base">
                  The website is the star; the plugin, bot, assets and organisation files orbit
                  around it. Open a body to slice it open and read its history from the core
                  outward — foundations first, then the big features, and finally the polish on the
                  surface.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="badge">
                    <Orbit className="h-3 w-3" />
                    {UNIVERSE_TOTALS.repositories} repositories
                  </span>
                  <span className="badge">
                    <GitCommitHorizontal className="h-3 w-3" />
                    {UNIVERSE_TOTALS.commits} real commits
                  </span>
                  <Link
                    href="/roadmap"
                    className="badge transition-colors hover:border-line/20 hover:text-fg"
                  >
                    Feature roadmap
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              <div className="card p-5 shadow-glow">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  System composition
                </p>
                <div className="mt-3 flex items-end gap-2">
                  <span className="font-mono text-4xl font-medium tracking-tight text-fg">
                    1
                  </span>
                  <span className="pb-1 text-xs text-ink-500">star</span>
                  <span className="pb-1 text-ink-600">+</span>
                  <span className="font-mono text-4xl font-medium tracking-tight text-fg">
                    {UNIVERSE_TOTALS.planets}
                  </span>
                  <span className="pb-1 text-xs text-ink-500">planets</span>
                </div>
                <ul className="mt-4 space-y-2 border-t border-line/[0.07] pt-4">
                  {UNIVERSE.map((body) => (
                    <li key={body.id} className="flex items-center gap-2.5 text-xs">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: body.accent, boxShadow: `0 0 8px ${body.accent}80` }}
                      />
                      <span className="min-w-0 flex-1 truncate text-ink-300">{body.name}</span>
                      <span className="truncate font-mono text-[10px] text-ink-500">
                        {body.repo}
                      </span>
                      <span className="font-mono text-[10px] text-ink-400">
                        {body.totalCommits}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <div className="container-page space-y-6 py-8 sm:py-10">
          <div className="grid gap-3 sm:grid-cols-3">
            {LAYER_ORDER.map((id, index) => (
              <div key={id} className="card flex items-start gap-3 p-4">
                <span className="font-mono text-[10px] text-ink-600">0{index + 1}</span>
                <div>
                  <p className="text-xs font-medium text-fg">
                    {LAYER_META[id].label}{" "}
                    <span className="font-normal text-ink-500">· {LAYER_META[id].depth}</span>
                  </p>
                  <p className="mt-1 text-[11px] leading-4 text-ink-500">
                    {LAYER_META[id].description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <UniverseExplorer bodies={UNIVERSE} />

          <p className="text-center text-[11px] leading-5 text-ink-600">
            Generated from the real commit history of the ServAns-development repositories. Every
            commit appears exactly once, in the layer it helped build.
          </p>

          <Copyright className="border-t border-line/[0.07] pt-5" />
        </div>
      </main>
    </div>
  );
}

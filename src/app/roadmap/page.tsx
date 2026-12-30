import type { Metadata } from "next";
import { GitCommitHorizontal, Layers, Orbit, RefreshCw } from "lucide-react";
import { readPublicRoadmap } from "@/lib/roadmap-store";
import { readPublicUniverse } from "@/lib/roadmap-universe-live";
import { Copyright } from "@/components/copyright";
import { PublicHeader } from "@/components/public-header";
import { RoadmapBrowser } from "@/components/roadmap/roadmap-browser";
import { RoadmapChangelog } from "@/components/roadmap/roadmap-changelog";
import { UniverseExplorer } from "@/components/roadmap/universe-explorer";
import { formatRoadmapDateTime } from "@/components/roadmap/meta";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Roadmap",
  description:
    "Explore the ServAns roadmap: planned features, work in progress, completed improvements and the repositories behind them.",
  openGraph: {
    title: "Roadmap · ServAns",
    description:
      "Explore the ServAns roadmap: planned features, work in progress, completed improvements and the repositories behind them.",
  },
};

export default async function RoadmapPage() {
  const [roadmap, universe] = await Promise.all([readPublicRoadmap(), readPublicUniverse()]);
  const stats = roadmap.stats;
  const universeCommits = universe.reduce((sum, body) => sum + body.totalCommits, 0);

  return (
    <div className="min-h-screen bg-canvas">
      <PublicHeader active="roadmap" />

      <main>
        <section className="relative overflow-hidden border-b border-line/[0.07]">
          <div className="hero-glow pointer-events-none absolute inset-0 opacity-80" />
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-40" />

          <div className="container-page relative py-10 sm:py-14">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  ServAns · Roadmap
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                  What we&apos;re building
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-400 sm:text-base">
                  Planned features, work in progress and everything that has already shipped —
                  along with the repositories that make it all.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="badge">
                    <RefreshCw className="h-3 w-3" />
                    {roadmap.lastUpdated
                      ? `Last updated ${formatRoadmapDateTime(roadmap.lastUpdated)}`
                      : "No updates yet"}
                  </span>
                  <span className="badge">
                    <Layers className="h-3 w-3" />
                    {stats.total} public {stats.total === 1 ? "feature" : "features"}
                  </span>
                </div>
              </div>

              <div className="card p-5 shadow-glow">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  Roadmap progress
                </p>
                <div className="mt-2 flex items-end gap-2">
                  <span className="font-mono text-4xl font-medium tracking-tight text-fg">
                    {stats.completion}%
                  </span>
                  <span className="pb-1 text-xs text-ink-500">complete</span>
                </div>
                <div
                  className="mt-4 h-2 overflow-hidden rounded-full bg-overlay/[0.06]"
                  role="progressbar"
                  aria-label="Overall roadmap completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={stats.completion}
                >
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${stats.completion}%` }}
                  />
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line/[0.07] pt-4 text-xs">
                  <div>
                    <dt className="text-ink-500">Planned</dt>
                    <dd className="mt-0.5 font-mono text-lg text-ink-200">{stats.planned}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-500">In progress</dt>
                    <dd className="mt-0.5 font-mono text-lg text-ink-200">{stats.inProgress}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-500">Completed</dt>
                    <dd className="mt-0.5 font-mono text-lg text-ink-200">{stats.completed}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        <div className="container-page space-y-12 py-8 sm:py-10">
          <section aria-labelledby="features-title" className="space-y-5">
            <div>
              <h2 id="features-title" className="text-xl font-semibold tracking-tight text-fg">
                Features
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-400">
                Follow what is planned, what is being built and what is already done. Open a card
                for details.
              </p>
            </div>
            <RoadmapBrowser entries={roadmap.entries} />
          </section>

          <section aria-labelledby="universe-title" className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  Under the hood
                </p>
                <h2
                  id="universe-title"
                  className="mt-1 flex items-center gap-2 text-xl font-semibold tracking-tight text-fg"
                >
                  <Orbit className="h-5 w-5 text-ink-400" />
                  The ServAns solar system
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-400">
                  Every repository is a body orbiting the website star. Pick one to slice it open
                  and read the real commits behind it — synced automatically from GitHub.
                </p>
              </div>
              <span className="badge">
                <GitCommitHorizontal className="h-3 w-3" />
                {universe.length} repositories · {universeCommits} commits synced from GitHub
              </span>
            </div>
            <UniverseExplorer bodies={universe} />
          </section>

          <RoadmapChangelog history={roadmap.history.slice(0, 12)} />
          <Copyright className="border-t border-line/[0.07] pt-5" />
        </div>
      </main>
    </div>
  );
}

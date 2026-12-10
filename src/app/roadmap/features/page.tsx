import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  GitCommitHorizontal,
  Layers,
  Orbit,
  RefreshCw,
} from "lucide-react";
import { readPublicRoadmap } from "@/lib/roadmap-store";
import { UNIVERSE_TOTALS } from "@/lib/roadmap-universe";
import { Copyright } from "@/components/copyright";
import { PublicRoadmapHeader } from "@/components/roadmap/public-header";
import { RoadmapBrowser } from "@/components/roadmap/roadmap-browser";
import { RoadmapChangelog } from "@/components/roadmap/roadmap-changelog";
import { formatRoadmapDateTime } from "@/components/roadmap/meta";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Feature roadmap",
  description:
    "Explore the ServAns feature roadmap: planned features, work in progress, completed improvements and recent development activity.",
  openGraph: {
    title: "Feature roadmap · ServAns",
    description:
      "Explore the ServAns feature roadmap: planned features, work in progress, completed improvements and recent development activity.",
  },
};

export default async function RoadmapPage() {
  const roadmap = await readPublicRoadmap();
  const stats = roadmap.stats;

  return (
    <div className="min-h-screen bg-canvas">
      <PublicRoadmapHeader active="features" />

      <main>
        <section className="relative overflow-hidden border-b border-line/[0.07]">
          <div className="hero-glow pointer-events-none absolute inset-0 opacity-80" />
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-40" />

          <div className="container-page relative py-10 sm:py-14">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  ServAns · Feature roadmap
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                  Feature roadmap
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-400 sm:text-base">
                  A transparent look at what we are building at ServAns. Explore planned work,
                  follow features in development and see what has already shipped.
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
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                    Overall progress
                  </p>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink-600">
                    Weighted
                  </span>
                </div>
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
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line/[0.07] pt-4 text-xs">
                  <div>
                    <p className="text-ink-500">On hold</p>
                    <p className="mt-0.5 font-mono text-lg text-ink-200">{stats.onHold}</p>
                  </div>
                  <div>
                    <p className="text-ink-500">Cancelled</p>
                    <p className="mt-0.5 font-mono text-lg text-ink-200">{stats.cancelled}</p>
                  </div>
                </div>
                <p className="mt-3 text-[10px] leading-4 text-ink-600">
                  Weighted across planned, in-progress and completed features.
                </p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <RoadmapStat
                icon={Layers}
                label="Total features"
                value={String(stats.total)}
                hint={`${stats.completed} completed`}
              />
              <RoadmapStat
                icon={CalendarClock}
                label="Planned"
                value={String(stats.planned)}
                hint="Features we intend to build"
              />
              <RoadmapStat
                icon={CircleDot}
                label="In progress"
                value={String(stats.inProgress)}
                hint="Currently being developed"
              />
              <RoadmapStat
                icon={CheckCircle2}
                label="Completed"
                value={String(stats.completed)}
                hint="Finished and shipped"
              />
            </div>
          </div>
        </section>

        <div className="container-page space-y-8 py-8 sm:py-10">
          <Link
            href="/roadmap"
            className="card card-hover group flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line/10 bg-ink-850 text-accent">
              <Orbit className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-ink-500">
                Interactive
              </span>
              <span className="mt-0.5 block text-sm font-medium text-fg">
                Repository roadmap
              </span>
              <span className="mt-1 block text-xs leading-5 text-ink-400">
                See the five ServAns repositories as a solar system. Open a body and read its
                Core, Mantle and Crust commits from the real Git history.
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="badge">
                <GitCommitHorizontal className="h-3 w-3" />
                {UNIVERSE_TOTALS.commits} commits
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-fg">
                Open
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </span>
          </Link>

          <RoadmapBrowser entries={roadmap.entries} />
          <RoadmapChangelog history={roadmap.history.slice(0, 12)} />
          <Copyright className="border-t border-line/[0.07] pt-5" />
        </div>
      </main>
    </div>
  );
}

function RoadmapStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Layers;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</p>
        <Icon className="h-3.5 w-3.5 text-ink-500" />
      </div>
      <p className="mt-2 font-mono text-2xl font-medium tracking-tight text-fg">{value}</p>
      <p className="mt-1 text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

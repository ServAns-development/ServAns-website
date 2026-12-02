import { notFound } from "next/navigation";
import { Repeat } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { getPlayerRetention } from "@/lib/player-insights";
import { formatInt } from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";
import { PlayerRangeTabs } from "@/components/player-range-tabs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Player retention" };

const RANGE_OPTIONS = [14, 30, 90];

function parseRange(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return RANGE_OPTIONS.includes(parsed) ? parsed : fallback;
}

function dayLabel(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? day
    : date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
}

function percent(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

export default async function PlayerRetentionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const days = parseRange(query.range, 14);
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "players")) {
    notFound();
  }

  const retention = await getPlayerRetention(id, days);
  const rows = [...retention.rows].reverse();
  const totalCohort = retention.rows.reduce((total, row) => total + row.cohort, 0);

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={60} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Player retention"
        description="Do the players who join for the first time come back?"
        icon={Repeat}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <PlayerRangeTabs
        basePath={`/dashboard/servers/${server.id}/players/retention`}
        current={days}
        options={RANGE_OPTIONS}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Summary label="Day 1 return" value={percent(retention.d1Rate)} />
        <Summary label="Day 7 return" value={percent(retention.d7Rate)} />
        <Summary label={`New in ${days} days`} value={formatInt(totalCohort)} />
        <Summary label="Cohorts measured" value={formatInt(retention.measuredCohorts)} />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Daily cohorts</h2>
          <p className="text-[11px] text-ink-500">First seen day · returned next day · returned a week later</p>
        </div>
        {totalCohort === 0 ? (
          <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
            No new players tracked yet. Cohorts appear once players connect.
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-3 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
              <span>First seen</span>
              <span className="text-right">New</span>
              <span className="text-right">Day 1</span>
              <span className="text-right">Day 7</span>
            </div>
            {rows.map((row, index) => (
              <div
                key={row.day}
                className={`grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3 px-4 py-2.5 ${
                  index > 0 ? "border-t border-white/[0.05]" : ""
                }`}
              >
                <span className="truncate text-sm text-ink-200">{dayLabel(row.day)}</span>
                <span className="text-right font-mono text-xs text-ink-300">
                  {formatInt(row.cohort)}
                </span>
                <span className="text-right font-mono text-xs text-ink-200">
                  {row.d1 === null ? "—" : `${percent(row.cohort ? row.d1 / row.cohort : null)}`}
                </span>
                <span className="text-right font-mono text-xs text-ink-200">
                  {row.d7 === null ? "—" : `${percent(row.cohort ? row.d7 / row.cohort : null)}`}
                </span>
              </div>
            ))}
          </div>
        )}
        <p className="text-[11px] leading-5 text-ink-500">
          Retention is measured from daily presence, not session length. A player&apos;s first seen day
          starts their cohort; day 7 only appears once a full week has passed. Days are UTC.
        </p>
      </section>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-[10px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="metric-value mt-2.5 truncate">{value}</p>
    </div>
  );
}

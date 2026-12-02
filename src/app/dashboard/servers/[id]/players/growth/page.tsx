import Link from "next/link";
import { notFound } from "next/navigation";
import { TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { getPlayerGrowth, getSessionStats } from "@/lib/player-insights";
import { formatDuration, formatInt } from "@/lib/format";
import { DEFAULT_THEME_ACCENT, isHexColor } from "@/lib/theme";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";
import { PlayerGrowthChart } from "@/components/player-growth-chart";
import { PlayerRangeTabs } from "@/components/player-range-tabs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Player growth" };

const RANGE_OPTIONS = [7, 30, 90];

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

function parseRange(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return RANGE_OPTIONS.includes(parsed) ? parsed : fallback;
}

export default async function PlayerGrowthPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const days = parseRange(query.range, 30);
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "players")) {
    notFound();
  }

  const [growth, sessions] = await Promise.all([
    getPlayerGrowth(id, days),
    getSessionStats(id, days),
  ]);
  const accent = isHexColor(server.settings.theme.accentColor)
    ? server.settings.theme.accentColor
    : DEFAULT_THEME_ACCENT;
  const today = growth.points[growth.points.length - 1];
  const recent = growth.points.slice(-14).reverse();
  const base = `/dashboard/servers/${server.id}/players`;
  const maxPlayMs = Math.max(1, ...sessions.players.map((player) => player.playMs));

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={60} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="New vs returning"
        description="How many players are discovering the server versus coming back."
        icon={TrendingUp}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <PlayerRangeTabs basePath={`${base}/growth`} current={days} options={RANGE_OPTIONS} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Summary label="Active today" value={formatInt(growth.activeToday)} />
        <Summary label="New today" value={formatInt(growth.newToday)} />
        <Summary label="Returning today" value={formatInt(today?.returning ?? 0)} />
        <Summary label={`New in ${days} days`} value={formatInt(growth.newInRange)} />
        <Summary label="Avg session" value={formatDuration(sessions.averageMs)} />
      </div>

      <section className="card p-4 sm:p-5">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-white">Daily players</h2>
          <div className="flex items-center gap-3 text-[11px] text-ink-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#60a5fa]" /> New
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ background: accent }} /> Returning
            </span>
          </div>
        </div>
        <PlayerGrowthChart points={growth.points} accent={accent} />
        <p className="mt-2 text-[11px] leading-5 text-ink-500">
          A player counts as new on the first day they are seen online and as returning on every later
          day. Days are UTC and tracking starts from the first sample after this feature was deployed.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Most active players</h2>
          <p className="text-[11px] text-ink-500">
            {formatInt(sessions.sessions)} sessions · {formatDuration(sessions.totalMs)} played ·{" "}
            {formatDuration(sessions.longestMs)} longest
          </p>
        </div>
        {sessions.players.length === 0 ? (
          <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
            No sessions recorded in this range yet.
          </div>
        ) : (
          <div className="card overflow-hidden">
            {sessions.players.map((player, index) => (
              <Link
                key={player.uuid || player.name}
                href={`${base}/${player.uuid}`}
                className={`flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.03] ${
                  index > 0 ? "border-t border-white/[0.05]" : ""
                }`}
              >
                <div className="grid h-6 w-6 shrink-0 place-items-center rounded bg-white/[0.07] text-[10px] font-semibold text-ink-200">
                  {player.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink-100">{player.name}</p>
                  <div className="mt-1.5 h-1 w-full max-w-xs overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, (player.playMs / maxPlayMs) * 100)}%`,
                        background: `${accent}cc`,
                      }}
                    />
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs text-ink-200">{formatDuration(player.playMs)}</p>
                  <p className="text-[11px] text-ink-500">{formatInt(player.sessions)} sessions</p>
                </div>
              </Link>
            ))}
          </div>
        )}
        <p className="text-[11px] leading-5 text-ink-500">
          Session length comes from consecutive samples. A gap longer than three collection intervals
          starts a new session, so short reconnects do not split a visit.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Recent days</h2>
          <div className="flex items-center gap-3">
            <p className="text-[11px] text-ink-500">
              {formatInt(growth.trackedPlayers)} distinct players tracked
            </p>
            <Link href={`${base}/directory`} className="text-[11px] text-accent hover:text-white">
              All players →
            </Link>
          </div>
        </div>
        {recent.length === 0 ? (
          <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
            No player history yet. It fills in as players connect.
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-3 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
              <span>Day</span>
              <span className="text-right">Active</span>
              <span className="text-right">New</span>
              <span className="text-right">Returning</span>
            </div>
            {recent.map((point, index) => (
              <div
                key={point.day}
                className={`grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3 px-4 py-2.5 ${
                  index > 0 ? "border-t border-white/[0.05]" : ""
                }`}
              >
                <span className="truncate text-sm text-ink-200">{dayLabel(point.day)}</span>
                <span className="text-right font-mono text-xs text-ink-300">
                  {formatInt(point.active)}
                </span>
                <span className="text-right font-mono text-xs text-[#60a5fa]">
                  {formatInt(point.newPlayers)}
                </span>
                <span className="text-right font-mono text-xs text-ink-100">
                  {formatInt(point.returning)}
                </span>
              </div>
            ))}
          </div>
        )}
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

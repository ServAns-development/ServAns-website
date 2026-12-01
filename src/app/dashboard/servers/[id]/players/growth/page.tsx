import { notFound } from "next/navigation";
import { TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { getPlayerGrowth } from "@/lib/player-insights";
import { formatInt } from "@/lib/format";
import { DEFAULT_THEME_ACCENT, isHexColor } from "@/lib/theme";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";
import { PlayerGrowthChart } from "@/components/player-growth-chart";

export const dynamic = "force-dynamic";
export const metadata = { title: "Player growth" };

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

export default async function PlayerGrowthPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "players")) {
    notFound();
  }

  const growth = await getPlayerGrowth(id, 30);
  const accent = isHexColor(server.settings.theme.accentColor)
    ? server.settings.theme.accentColor
    : DEFAULT_THEME_ACCENT;
  const today = growth.points[growth.points.length - 1];
  const recent = growth.points.slice(-14).reverse();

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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Summary label="Active today" value={formatInt(growth.activeToday)} />
        <Summary label="New today" value={formatInt(growth.newToday)} />
        <Summary label="Returning today" value={formatInt(today?.returning ?? 0)} />
        <Summary label="New in 30 days" value={formatInt(growth.newInRange)} />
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
          <h2 className="text-sm font-medium text-ink-200">Recent days</h2>
          <p className="text-[11px] text-ink-500">{formatInt(growth.trackedPlayers)} distinct players tracked</p>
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

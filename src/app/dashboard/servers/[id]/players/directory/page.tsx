import Link from "next/link";
import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { dayKey, getPlayerDirectory } from "@/lib/player-insights";
import { formatDate, formatDuration, formatInt, timeAgo } from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";

export const dynamic = "force-dynamic";
export const metadata = { title: "All players" };

export default async function PlayerDirectoryPage({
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

  const players = await getPlayerDirectory(id);
  const base = `/dashboard/servers/${server.id}/players`;
  const today = dayKey(Date.now());
  const activeToday = players.filter(
    (player) => player.lastSeen > 0 && dayKey(player.lastSeen) === today,
  ).length;
  const withSessions = players.filter((player) => player.sessionCount > 0).length;
  const totalPlayMs = players.reduce((total, player) => total + player.playMs, 0);

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={60} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="All players"
        description="Everyone this server has seen, with playtime and the last time they connected."
        icon={Users}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Summary label="Tracked players" value={formatInt(players.length)} />
        <Summary label="Seen today" value={formatInt(activeToday)} />
        <Summary label="With sessions" value={formatInt(withSessions)} />
        <Summary label="Total playtime" value={formatDuration(totalPlayMs)} />
      </div>

      {players.length === 0 ? (
        <div className="card grid min-h-[120px] place-items-center p-6 text-center text-xs text-ink-500">
          No players tracked yet. Names appear as players connect.
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="grid grid-cols-[minmax(0,1.4fr)_auto_auto_auto] gap-3 border-b border-line/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
            <span>Player</span>
            <span className="text-right">Days</span>
            <span className="text-right">Playtime</span>
            <span className="text-right">Last seen</span>
          </div>
          {players.map((player, index) => (
            <Link
              key={player.uuid}
              href={`${base}/${player.uuid}`}
              className={`grid grid-cols-[minmax(0,1.4fr)_auto_auto_auto] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-overlay/[0.03] ${
                index > 0 ? "border-t border-line/[0.05]" : ""
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="grid h-6 w-6 shrink-0 place-items-center rounded bg-overlay/[0.07] text-[10px] font-semibold text-ink-200">
                  {player.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm text-ink-100">{player.name}</p>
                  <p className="truncate text-[11px] text-ink-500">
                    First seen {player.firstSeen ? formatDate(player.firstSeen) : "—"}
                  </p>
                </div>
              </div>
              <span className="text-right font-mono text-xs text-ink-300">
                {formatInt(player.daysActive)}
              </span>
              <span className="text-right font-mono text-xs text-ink-300">
                {formatDuration(player.playMs)}
              </span>
              <span className="text-right text-[11px] text-ink-400">{timeAgo(player.lastSeen)}</span>
            </Link>
          ))}
        </div>
      )}

      <p className="text-[11px] leading-5 text-ink-500">
        Showing up to 200 players, most recently seen first. Playtime is built from consecutive samples
        and is therefore an estimate, not a join/leave log.
      </p>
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

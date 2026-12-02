import Link from "next/link";
import { notFound } from "next/navigation";
import { Crown, UserRound } from "lucide-react";
import { findUserById, isAdmin, isPremium, requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { getPlayerProfile } from "@/lib/player-insights";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatInt,
  timeAgo,
} from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";

export const dynamic = "force-dynamic";
export const metadata = { title: "Player" };

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ id: string; uuid: string }>;
}) {
  const user = await requireUser();
  const { id, uuid } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "players")) {
    notFound();
  }

  const profile = await getPlayerProfile(id, uuid);
  if (!profile) {
    notFound();
  }

  const owner = await findUserById(server.user_id);
  const premium = isAdmin(owner) || isPremium(owner);
  const storeIps = server.settings.privacy.storeIps;
  const base = `/dashboard/servers/${server.id}/players`;

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={60} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title={profile.name}
        description={
          profile.online
            ? `Online now · last seen ${timeAgo(profile.lastSeen)}`
            : `Last seen ${timeAgo(profile.lastSeen)}`
        }
        icon={UserRound}
        theme={server.settings.theme}
        backHref={`${base}/directory`}
        backLabel="All players"
      />

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`badge ${
            profile.online ? "border-emerald-400/30 text-emerald-300" : "text-ink-400"
          }`}
        >
          {profile.online ? "Online" : "Offline"}
        </span>
        <span className="font-mono text-[11px] text-ink-600">{profile.uuid}</span>
        <Link
          href={`${base}/directory`}
          className="ml-auto text-[11px] text-accent hover:text-white"
        >
          Back to all players →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Summary label="First seen" value={formatDate(profile.firstSeen)} />
        <Summary label="Last seen" value={timeAgo(profile.lastSeen)} />
        <Summary label="Days active" value={formatInt(profile.daysActive)} />
        <Summary label="Playtime" value={formatDuration(profile.playMs)} />
        <Summary label="Avg session" value={formatDuration(profile.averageSessionMs)} />
        <Summary label="Sessions" value={formatInt(profile.sessionCount)} />
      </div>

      {storeIps && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-medium text-ink-200">Shared addresses</h2>
            <p className="text-[11px] text-ink-500">Other names seen from the same address</p>
          </div>

          {!premium ? (
            <div className="card flex flex-wrap items-center gap-3 p-5">
              <div className="grid h-8 w-8 place-items-center rounded-md border border-amber-400/25 bg-amber-400/10">
                <Crown className="h-4 w-4 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">Alt-account hints are Premium</p>
                <p className="mt-0.5 text-xs text-ink-400">
                  Grouping players who share an address is available when this server&apos;s owner is on
                  the Premium plan.
                </p>
              </div>
              <Link href="/upgrade" className="btn-secondary h-8 text-xs">
                Upgrade
              </Link>
            </div>
          ) : profile.shared.length === 0 ? (
            <div className="card grid min-h-[90px] place-items-center p-6 text-center text-xs text-ink-500">
              No other player has used this address.
            </div>
          ) : (
            <div className="space-y-3">
              {profile.shared.map((group) => (
                <section key={group.ip} className="card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs text-ink-300">{group.ip}</p>
                    <p className="text-[11px] text-ink-500">
                      Last seen {timeAgo(group.lastSeen)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {group.players.map((player) => (
                      <Link
                        key={player.uuid || player.name}
                        href={`${base}/${player.uuid}`}
                        className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                          player.uuid === profile.uuid
                            ? "border-white/20 bg-white/[0.08] text-white"
                            : "border-white/[0.07] bg-white/[0.03] text-ink-200 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        {player.name}
                        <span className="ml-1.5 text-ink-600">{timeAgo(player.lastSeen)}</span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>
      )}

      {profile.countries.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-ink-200">Countries</h2>
          <div className="flex flex-wrap gap-1.5">
            {profile.countries.map((country) => (
              <span
                key={country.code}
                className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-[11px] text-ink-200"
              >
                {country.name}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Recent sessions</h2>
          <p className="text-[11px] text-ink-500">
            Longest {formatDuration(profile.longestSessionMs)} · newest first
          </p>
        </div>
        {profile.recentSessions.length === 0 ? (
          <div className="card grid min-h-[90px] place-items-center p-6 text-center text-xs text-ink-500">
            No sessions recorded for this player yet.
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
              <span>Started</span>
              <span className="text-right">Ended</span>
              <span className="text-right">Length</span>
            </div>
            {profile.recentSessions.map((session) => (
              <div
                key={session.start}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-t border-white/[0.05] px-4 py-2.5"
              >
                <span className="truncate text-sm text-ink-200">
                  {formatDateTime(session.start)}
                </span>
                <span className="text-right font-mono text-xs text-ink-400">
                  {formatDateTime(session.end)}
                </span>
                <span className="text-right font-mono text-xs text-ink-200">
                  {formatDuration(session.duration)}
                </span>
              </div>
            ))}
          </div>
        )}
        <p className="text-[11px] leading-5 text-ink-500">
          Sessions are inferred from consecutive samples. A gap longer than three collection intervals
          ends a session, so a short reconnect may appear as a new visit.
        </p>
      </section>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-[10px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="metric-value mt-2.5 truncate text-xl">{value}</p>
    </div>
  );
}

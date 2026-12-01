import { notFound } from "next/navigation";
import { Globe, MapPin, Trophy } from "lucide-react";
import { findUserById, isAdmin, isPremium, requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { getServerGeo } from "@/lib/geo";
import { formatInt, timeAgo } from "@/lib/format";
import { DEFAULT_THEME_ACCENT, isHexColor } from "@/lib/theme";
import { AutoRefresh } from "@/components/auto-refresh";
import { ServerSectionHeader } from "@/components/server-section-header";
import { GeoMap } from "@/components/geo-map";
import { PremiumGate } from "@/components/premium-gate";

export const dynamic = "force-dynamic";
export const metadata = { title: "Geolocations" };

function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) {
    return "🏳️";
  }
  return String.fromCodePoint(
    ...code.split("").map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
}

export default async function ServerGeolocationsPage({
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
  if (!canViewSection(access, "geolocations")) {
    notFound();
  }

  const owner = await findUserById(server.user_id);
  const premium = isAdmin(owner) || isPremium(owner);
  const accent = isHexColor(server.settings.theme.accentColor)
    ? server.settings.theme.accentColor
    : DEFAULT_THEME_ACCENT;
  const backHref = canViewSection(access, "overview") ? undefined : "/dashboard/servers";
  const backLabel = canViewSection(access, "overview") ? undefined : "Servers";

  if (!premium) {
    return (
      <div className="space-y-6">
        <ServerSectionHeader
          serverId={server.id}
          serverName={server.name}
          title="Geolocations"
          description="Where the players seen on this server connect from."
          icon={Globe}
          theme={server.settings.theme}
          backHref={backHref}
          backLabel={backLabel}
        />

        <PremiumGate
          accent={accent}
          isOwner={Boolean(access?.isOwner)}
          description="Geolocations maps where this server's players connect from and ranks every country. It is available when the account that owns this server is on the Premium plan."
        />
      </div>
    );
  }

  const geo = await getServerGeo(id);
  const top = geo.countries[0];
  const maxCount = Math.max(1, ...geo.countries.map((country) => country.count));

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={60} />
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Geolocations"
        description="Where the players seen on this server connect from."
        icon={Globe}
        theme={server.settings.theme}
        backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
        backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Summary label="Countries" value={formatInt(geo.countries.length)} />
        <Summary label="Players tracked" value={formatInt(geo.totalPlayers)} />
        <Summary label="Top country" value={top ? top.name : "—"} />
        <Summary label="Unresolved" value={formatInt(geo.unresolved)} />
      </div>

      <section className="card p-4 sm:p-5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
            <MapPin className="h-3.5 w-3.5" /> Player origins
          </h2>
          <p className="text-[11px] text-ink-500">Hover a country for details</p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-[#0b0f14]/60 p-1 sm:p-2">
          <GeoMap
            countries={geo.countries.map((country) => ({
              code: country.code,
              name: country.name,
              count: country.count,
              players: country.players.slice(0, 12),
            }))}
            accent={accent}
            total={geo.totalPlayers}
          />
        </div>
        {geo.totalPlayers === 0 && (
          <p className="mt-3 rounded-md border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] leading-5 text-ink-400">
            No player locations yet. Turn on <strong className="text-ink-200">Store player IPs</strong> in
            this server&apos;s settings, then wait for players to connect.
          </p>
        )}
        <p className="mt-3 text-[11px] leading-5 text-ink-500">
          Locations are approximate and resolved by country only from stored player IPs. New addresses are
          looked up a few at a time and cached, so remaining ones fill in on later refreshes. Players
          connected from private networks or addresses the lookup service cannot resolve count as
          unresolved. Map geometry from <span className="text-ink-400">@svg-maps/world</span> (CC BY 4.0).
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
            <Trophy className="h-3.5 w-3.5" /> Country leaderboard
          </h2>
          <p className="text-[11px] text-ink-500">Distinct players · all time</p>
        </div>

        {geo.countries.length === 0 ? (
          <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
            No countries to rank yet.
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] gap-3 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
              <span>#</span>
              <span>Country</span>
              <span className="text-right">Players</span>
              <span className="hidden text-right sm:block">Last seen</span>
            </div>
            {geo.countries.map((country, index) => (
              <div
                key={country.code}
                className={`grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-2.5 ${
                  index > 0 ? "border-t border-white/[0.05]" : ""
                }`}
              >
                <span className="font-mono text-[11px] text-ink-600">{index + 1}.</span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 truncate text-sm text-ink-100">
                    <span aria-hidden="true">{flagEmoji(country.code)}</span>
                    <span className="truncate">{country.name}</span>
                  </p>
                  <div className="mt-1.5 h-1 w-full max-w-xs overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, (country.count / maxCount) * 100)}%`,
                        background: `${accent}cc`,
                      }}
                    />
                  </div>
                </div>
                <span className="text-right font-mono text-xs text-ink-200">
                  {formatInt(country.count)}
                </span>
                <span className="hidden text-right text-[11px] text-ink-500 sm:block">
                  {timeAgo(country.lastSeen)}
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

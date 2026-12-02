import Link from "next/link";
import { ArrowUpRight, Globe2, MapPin, Network, Server, Users } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getNetworkOrigins } from "@/lib/network-insights";
import { formatDateTime, formatInt, timeAgo } from "@/lib/format";
import { DEFAULT_THEME_ACCENT } from "@/lib/theme";
import { AdminNetworkMap } from "@/components/admin-network-map";

export const dynamic = "force-dynamic";
export const metadata = { title: "Network origins" };

function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) {
    return "🏳️";
  }
  return String.fromCodePoint(
    ...code.split("").map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
}

export default async function AdminNetworkPage() {
  await requireAdmin();
  const network = await getNetworkOrigins();
  const maxCountryPlayers = Math.max(1, ...network.countries.map((country) => country.players));
  const topCountries = network.countries.slice(0, 15);
  const topOnline = network.online.countries.slice(0, 8);
  const maxOnline = Math.max(1, ...topOnline.map((country) => country.players));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Network origins</h1>
        <p className="mt-1 text-sm text-ink-400">
          Where the players on every server connect from, based on the last address stored for each
          player. Snapshot generated {formatDateTime(network.generatedAt)}.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Summary
          icon={Users}
          label="Tracked players"
          value={formatInt(network.totals.players)}
          hint={`${formatInt(network.totals.locations)} stored locations`}
        />
        <Summary
          icon={Network}
          label="Unique IPs"
          value={formatInt(network.totals.ips)}
          hint={`${formatInt(network.totals.unresolvedIps)} not resolved`}
        />
        <Summary
          icon={Globe2}
          label="Countries / regions"
          value={formatInt(network.totals.countries)}
          hint={
            network.countries[0]
              ? `Top: ${network.countries[0].name}`
              : "No resolved regions yet"
          }
        />
        <Summary
          icon={Server}
          label="Servers with origins"
          value={`${formatInt(network.totals.serversWithOrigins)} / ${formatInt(network.totals.servers)}`}
          hint="Owners who enabled IP storage"
        />
        <Summary
          icon={MapPin}
          label="Online now"
          value={formatInt(network.online.located)}
          hint={`${formatInt(network.online.unresolved)} unresolved online IPs`}
        />
      </div>

      {network.totals.locations === 0 ? (
        <div className="card grid min-h-[140px] place-items-center p-8 text-center">
          <div>
            <h2 className="text-sm font-medium text-white">No player addresses are available</h2>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-ink-500">
              Network origins only covers servers whose owners enabled <strong>Store player IPs</strong>.
              Once those servers receive samples with addresses, countries, IPs and per-server breakdowns
              appear here.
            </p>
          </div>
        </div>
      ) : (
        <>
          <section className="card p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
                <Globe2 className="h-3.5 w-3.5" /> Server origins map
              </h2>
              <p className="text-[11px] text-ink-500">
                Hover a country · scroll to zoom · drag to pan
              </p>
            </div>
            <AdminNetworkMap
              aggregate={network.countries.map((country) => ({
                code: country.code,
                name: country.name,
                players: country.players,
              }))}
              servers={network.servers.map((server) => ({
                id: server.id,
                name: server.name,
                online: server.online,
                countries: server.countries.map((country) => ({
                  code: country.code,
                  name: country.name,
                  players: country.players,
                })),
              }))}
              accent={DEFAULT_THEME_ACCENT}
              totalPlayers={network.totals.players}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <section className="card overflow-hidden">
              <div className="border-b border-white/[0.06] px-5 py-4">
                <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
                  <Globe2 className="h-3.5 w-3.5" /> Countries &amp; regions
                </h2>
                <p className="mt-1 text-[11px] text-ink-500">
                  Distinct players by resolved country · top {topCountries.length}
                </p>
              </div>

              <div className="grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] gap-3 border-b border-white/[0.06] px-5 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
                <span>#</span>
                <span>Region</span>
                <span className="text-right">Players</span>
                <span className="text-right">IPs</span>
              </div>

              {topCountries.length === 0 ? (
                <div className="grid min-h-[120px] place-items-center p-6 text-center text-xs text-ink-500">
                  Addresses are stored but none have resolved to a country yet. Lookups fill in over the
                  next refreshes.
                </div>
              ) : (
                topCountries.map((country, index) => (
                  <div
                    key={country.code}
                    className={`grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-3 px-5 py-2.5 ${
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
                          className="h-full rounded-full bg-accent/70"
                          style={{
                            width: `${Math.max(4, (country.players / maxCountryPlayers) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-right font-mono text-xs text-ink-200">
                      {formatInt(country.players)}
                    </span>
                    <span className="text-right font-mono text-xs text-ink-400">
                      {formatInt(country.ips)}
                    </span>
                  </div>
                ))
              )}
            </section>

            <section className="card p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
                <MapPin className="h-3.5 w-3.5" /> Online right now
              </h2>
              <p className="mt-1 text-[11px] text-ink-500">
                Current online players whose server stores addresses
              </p>

              {topOnline.length === 0 ? (
                <div className="mt-5 grid min-h-[120px] place-items-center rounded-md border border-dashed border-white/10 text-center text-xs text-ink-500">
                  No online addresses stored at the moment.
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {topOnline.map((country) => (
                    <div key={country.code} className="flex items-center gap-3">
                      <span className="w-6 shrink-0 text-center text-sm" aria-hidden="true">
                        {flagEmoji(country.code)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-xs text-ink-200">{country.name}</p>
                          <p className="font-mono text-[11px] text-ink-300">
                            {formatInt(country.players)}
                          </p>
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/[0.05]">
                          <div
                            className="h-full rounded-full bg-emerald-400/70"
                            style={{
                              width: `${Math.max(4, (country.players / maxOnline) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4">
                <Stat label="Online located" value={formatInt(network.online.located)} />
                <Stat label="Online unresolved" value={formatInt(network.online.unresolved)} />
              </dl>
            </section>
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <Network className="h-3.5 w-3.5" /> Top addresses
              </h2>
              <p className="text-[11px] text-ink-500">
                {formatInt(network.totals.ips)} unique IPs · showing up to {network.ips.length}
              </p>
            </div>

            <div className="card overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-wider text-ink-500">
                    <th className="px-4 py-2.5 font-medium">Address</th>
                    <th className="px-3 py-2.5 font-medium">Country</th>
                    <th className="px-3 py-2.5 text-right font-medium">Players</th>
                    <th className="px-3 py-2.5 text-right font-medium">Servers</th>
                    <th className="px-4 py-2.5 text-right font-medium">Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {network.ips.map((entry, index) => (
                    <tr
                      key={entry.ip}
                      className={`text-ink-300 ${index > 0 ? "border-t border-white/[0.05]" : ""}`}
                    >
                      <td className="px-4 py-2.5 font-mono text-[11px] text-ink-100">{entry.ip}</td>
                      <td className="px-3 py-2.5">
                        {entry.country ? (
                          <span className="flex items-center gap-1.5">
                            <span aria-hidden="true">{flagEmoji(entry.country.code)}</span>
                            <span className="truncate">{entry.country.name}</span>
                          </span>
                        ) : (
                          <span className="text-ink-600">Unresolved</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[11px]">
                        {formatInt(entry.players)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[11px]">
                        {formatInt(entry.servers)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[11px] text-ink-500">
                        {timeAgo(entry.lastSeen)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <Server className="h-3.5 w-3.5" /> Servers &amp; their player origins
              </h2>
              <p className="text-[11px] text-ink-500">Sorted by tracked players</p>
            </div>

            <div className="card overflow-hidden">
              <div className="hidden grid-cols-[minmax(0,1.4fr)_auto_auto_minmax(0,1fr)_auto] gap-3 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 lg:grid">
                <span>Server</span>
                <span className="text-right">Online</span>
                <span className="text-right">Tracked</span>
                <span>Top region</span>
                <span className="text-right">Last location</span>
              </div>
              {network.servers.map((server) => (
                <Link
                  key={server.id}
                  href={`/admin/servers/${server.id}`}
                  className="grid gap-2 border-t border-white/[0.05] px-4 py-3 transition-colors first:border-t-0 hover:bg-white/[0.03] lg:grid-cols-[minmax(0,1.4fr)_auto_auto_minmax(0,1fr)_auto] lg:items-center lg:gap-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-sm text-ink-100">
                      {server.online && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      )}
                      <span className="truncate">{server.name}</span>
                      <span
                        className={`badge shrink-0 ${
                          server.premium
                            ? "border-amber-400/20 bg-amber-400/10 text-amber-300"
                            : ""
                        }`}
                      >
                        {server.premium ? "Premium" : "Free"}
                      </span>
                    </p>
                    <p className="truncate text-[11px] text-ink-500">
                      {server.ownerName || "Unknown owner"}
                      {server.software ? ` · ${server.software}` : ""}
                      {server.version ? ` ${server.version}` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-ink-400 lg:text-right">
                    {formatInt(server.playersOnline)}
                    {server.maxPlayers ? ` / ${formatInt(server.maxPlayers)}` : ""}
                  </span>
                  <span className="font-mono text-[11px] text-ink-300 lg:text-right">
                    {formatInt(server.locatedPlayers)}
                    <span className="text-ink-600"> · {formatInt(server.ips)} IPs</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink-300">
                    {server.countries[0] ? (
                      <>
                        <span aria-hidden="true">{flagEmoji(server.countries[0].code)}</span>
                        <span className="truncate">{server.countries[0].name}</span>
                        <span className="shrink-0 text-ink-600">
                          ({formatInt(server.countries[0].players)})
                        </span>
                      </>
                    ) : (
                      <span className="text-ink-600">No IP data</span>
                    )}
                  </span>
                  <span className="flex items-center justify-end gap-2 text-[11px] text-ink-500">
                    {server.lastSeen ? timeAgo(server.lastSeen) : "Never"}
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-600" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      <p className="text-[11px] leading-5 text-ink-500">
        Addresses come from servers whose owners enabled <strong>Store player IPs</strong>; toggling that
        off clears them on the next sample. A player is counted once per country even when they use
        several servers, while per-server rows count that server&apos;s players. Countries are resolved from
        the address only through <code className="kbd">api.country.is</code> and cached, so a few
        unresolved addresses may fill in on later loads. This page is admin-only because it shows raw IPs.
      </p>
    </div>
  );
}

function Summary({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Server;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-xs text-ink-400">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="metric-value mt-3 text-xl">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm text-ink-200">{value}</dd>
    </div>
  );
}

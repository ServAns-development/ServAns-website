import Link from "next/link";
import { ArrowUpRight, Globe2, MapPin, Network, Server, Wifi } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getNetworkServerLocations } from "@/lib/network-insights";
import { formatDateTime, formatInt, timeAgo } from "@/lib/format";
import { DEFAULT_THEME_ACCENT } from "@/lib/theme";
import { AdminNetworkMap } from "@/components/admin-network-map";

export const dynamic = "force-dynamic";
export const metadata = { title: "Server locations" };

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
  const network = await getNetworkServerLocations();
  const maxCountryServers = Math.max(1, ...network.countries.map((country) => country.servers));
  const topCountries = network.countries.slice(0, 15);
  const lastLocatedReport = Math.max(
    0,
    ...network.servers
      .filter((server) => server.country)
      .map((server) => server.lastSeen),
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Server locations</h1>
        <p className="mt-1 text-sm text-ink-400">
          Where the servers reporting to this instance are hosted, based on the address each server
          uploads from. Snapshot generated {formatDateTime(network.generatedAt)}.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Summary
          icon={Server}
          label="Servers"
          value={formatInt(network.totals.servers)}
          hint={`${formatInt(network.totals.online)} online now`}
        />
        <Summary
          icon={Wifi}
          label="Online servers"
          value={formatInt(network.totals.online)}
          hint={`${formatInt(network.totals.onlineLocated)} located · ${formatInt(
            network.totals.onlineUnlocated,
          )} pending`}
        />
        <Summary
          icon={Network}
          label="Located servers"
          value={`${formatInt(network.totals.located)} / ${formatInt(network.totals.servers)}`}
          hint={`${formatInt(network.totals.unlocated)} waiting for a location`}
        />
        <Summary
          icon={Globe2}
          label="Countries / regions"
          value={formatInt(network.totals.countries)}
          hint={network.countries[0] ? `Top: ${network.countries[0].name}` : "No host locations yet"}
        />
        <Summary
          icon={MapPin}
          label="Hosting spread"
          value={
            network.countries[0]
              ? `${formatInt(network.countries[0].servers)} server${
                  network.countries[0].servers === 1 ? "" : "s"
                }`
              : "—"
          }
          hint={network.countries[0]?.name ?? "Waiting for the first sample"}
        />
      </div>

      {network.totals.servers === 0 ? (
        <div className="card grid min-h-[140px] place-items-center p-8 text-center">
          <div>
            <h2 className="text-sm font-medium text-fg">No servers are connected yet</h2>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-ink-500">
              Locations appear after a server is created on the dashboard and sends its first
              sample.
            </p>
          </div>
        </div>
      ) : (
        <>
          <section className="card p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-fg">
                <Globe2 className="h-3.5 w-3.5" /> Server hosting map
              </h2>
              <p className="text-[11px] text-ink-500">
                {network.totals.located > 0
                  ? `${formatInt(network.totals.located)} of ${formatInt(
                      network.totals.servers,
                    )} servers located`
                  : "No locations resolved yet"}
              </p>
            </div>
            <AdminNetworkMap
              countries={network.countries.map((country) => ({
                code: country.code,
                name: country.name,
                servers: country.servers,
              }))}
              accent={DEFAULT_THEME_ACCENT}
              totalServers={network.totals.servers}
              unlocated={network.totals.unlocated}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <section className="card overflow-hidden">
              <div className="border-b border-line/[0.06] px-5 py-4">
                <h2 className="flex items-center gap-1.5 text-sm font-medium text-fg">
                  <Globe2 className="h-3.5 w-3.5" /> Servers by country
                </h2>
                <p className="mt-1 text-[11px] text-ink-500">
                  Hosting locations · top {topCountries.length}
                </p>
              </div>

              <div className="grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] gap-3 border-b border-line/[0.06] px-5 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500">
                <span>#</span>
                <span>Region</span>
                <span className="text-right">Servers</span>
                <span className="text-right">Online</span>
              </div>

              {topCountries.length === 0 ? (
                <div className="grid min-h-[120px] place-items-center p-6 text-center text-xs text-ink-500">
                  No server locations resolved yet. A location appears after each server sends
                  its next sample and the country lookup completes.
                </div>
              ) : (
                topCountries.map((country, index) => (
                  <div
                    key={country.code}
                    className={`grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-3 px-5 py-2.5 ${
                      index > 0 ? "border-t border-line/[0.05]" : ""
                    }`}
                  >
                    <span className="font-mono text-[11px] text-ink-600">{index + 1}.</span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate text-sm text-ink-100">
                        <span aria-hidden="true">{flagEmoji(country.code)}</span>
                        <span className="truncate">{country.name}</span>
                      </p>
                      <div className="mt-1.5 h-1 w-full max-w-xs overflow-hidden rounded-full bg-overlay/[0.05]">
                        <div
                          className="h-full rounded-full bg-accent/70"
                          style={{
                            width: `${Math.max(4, (country.servers / maxCountryServers) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-right font-mono text-xs text-ink-200">
                      {formatInt(country.servers)}
                    </span>
                    <span className="text-right font-mono text-xs text-ink-400">
                      {formatInt(country.online)}
                    </span>
                  </div>
                ))
              )}
            </section>

            <section className="card p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-fg">
                <Server className="h-3.5 w-3.5" /> Hosting summary
              </h2>
              <p className="mt-1 text-[11px] text-ink-500">
                What the location data currently covers
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-3">
                <Stat label="Total servers" value={formatInt(network.totals.servers)} />
                <Stat label="Online now" value={formatInt(network.totals.online)} />
                <Stat label="Located" value={formatInt(network.totals.located)} />
                <Stat label="Not located" value={formatInt(network.totals.unlocated)} />
                <Stat label="Countries" value={formatInt(network.totals.countries)} />
                <Stat
                  label="Last located report"
                  value={lastLocatedReport ? timeAgo(lastLocatedReport) : "Never"}
                />
              </dl>

              <p className="mt-5 border-t border-line/[0.06] pt-4 text-[11px] leading-5 text-ink-500">
                A server&apos;s location comes from the machine that uploads its samples, so it
                reflects hosting infrastructure rather than the owner&apos;s country. Servers
                behind a tunnel or proxy may appear at the proxy&apos;s location.
              </p>
            </section>
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <Server className="h-3.5 w-3.5" /> Servers &amp; hosting locations
              </h2>
              <p className="text-[11px] text-ink-500">Sorted by country, then name</p>
            </div>

            <div className="card overflow-hidden">
              <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto_auto] gap-3 border-b border-line/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 lg:grid">
                <span>Server</span>
                <span>Hosting location</span>
                <span className="text-right">Status</span>
                <span className="text-right">Players</span>
                <span className="text-right">Last report</span>
              </div>
              {network.servers.map((server) => (
                <Link
                  key={server.id}
                  href={`/admin/servers/${server.id}`}
                  className="grid gap-2 border-t border-line/[0.05] px-4 py-3 transition-colors first:border-t-0 hover:bg-overlay/[0.03] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto_auto] lg:items-center lg:gap-3"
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

                  <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink-300">
                    {server.country ? (
                      <>
                        <span aria-hidden="true">{flagEmoji(server.country.code)}</span>
                        <span className="truncate">{server.country.name}</span>
                      </>
                    ) : (
                      <span className="text-ink-600">
                        {server.hostIp ? "Not located" : "Waiting for sample"}
                      </span>
                    )}
                  </span>

                  <span className="flex items-center justify-between gap-3 lg:justify-end">
                    <span className="text-[10px] uppercase tracking-wider text-ink-600 lg:hidden">
                      Status
                    </span>
                    <span
                      className={`text-[11px] ${server.online ? "text-emerald-300" : "text-ink-500"}`}
                    >
                      {server.online ? "Online" : "Offline"}
                    </span>
                  </span>

                  <span className="flex items-center justify-between gap-3 lg:justify-end">
                    <span className="text-[10px] uppercase tracking-wider text-ink-600 lg:hidden">
                      Players
                    </span>
                    <span className="font-mono text-[11px] text-ink-300">
                      {formatInt(server.playersOnline)}
                      {server.maxPlayers ? ` / ${formatInt(server.maxPlayers)}` : ""}
                    </span>
                  </span>

                  <span className="flex items-center justify-between gap-2 text-[11px] text-ink-500 lg:justify-end">
                    <span className="text-[10px] uppercase tracking-wider text-ink-600 lg:hidden">
                      Last report
                    </span>
                    <span className="flex items-center gap-2">
                      {server.lastSeen ? timeAgo(server.lastSeen) : "Never"}
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-600" />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      <p className="text-[11px] leading-5 text-ink-500">
        Server locations are resolved from the public address a server uploads from. Only the
        country code is requested and returned by <code className="kbd">api.country.is</code>; no
        player addresses are used on this page. Locations are approximate and reflect where the
        hosting machine connects from, not where the owner or its players live.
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

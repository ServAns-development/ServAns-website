import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Database, Globe2, Server } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getRecentSamples, getServer, isOnline, listAllUsers } from "@/lib/servers";
import { getServerOrigins } from "@/lib/network-insights";
import { formatBytes, formatDateTime, formatInt, formatNumber, timeAgo } from "@/lib/format";
import { getAppUrl } from "@/lib/url";
import { DEFAULT_THEME_ACCENT } from "@/lib/theme";
import { AdminServerManage } from "@/components/admin-server-manage";
import { GeoMap } from "@/components/geo-map";

export const dynamic = "force-dynamic";
export const metadata = { title: "Server management" };

export default async function AdminServerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const server = await getServer(id);
  if (!server) {
    notFound();
  }

  const [samples, users, appUrl, origins] = await Promise.all([
    getRecentSamples(id, 50),
    listAllUsers(),
    getAppUrl(),
    getServerOrigins(id),
  ]);
  const owner = users.find((entry) => entry.id === server.user_id);
  const online = isOnline(server);
  const maxOrigin = Math.max(1, ...origins.countries.map((country) => country.players));

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/servers"
          className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All servers
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin · Server</p>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-white">
              {server.name}
            </h1>
            <p className="mt-1 text-sm text-ink-400">
              Owned by{" "}
              <span className="text-ink-200">{owner?.name ?? "Unknown account"}</span>
              {owner ? ` · ${owner.email}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`badge ${
                online
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                  : ""
              }`}
            >
              {online ? "Online" : "Offline"}
            </span>
            <span className="badge">{samples.length} recent samples</span>
            <span className="font-mono text-[11px] text-ink-500">{server.key_prefix}…</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
              <Server className="h-3.5 w-3.5" /> Snapshot
            </h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <Detail label="Software" value={`${server.software ?? "No data"}${server.version ? ` ${server.version}` : ""}`} />
              <Detail label="Players" value={`${formatInt(server.last_players)} / ${formatInt(server.max_players)}`} />
              <Detail label="TPS (1m)" value={formatNumber(server.last_tps1, 2)} />
              <Detail label="MSPT" value={formatNumber(server.last_mspt, 1)} />
              <Detail label="RAM" value={`${formatBytes(server.last_ram_used)} / ${formatBytes(server.last_ram_max)}`} />
              <Detail label="Disk" value={`${formatBytes(server.last_disk_used)} / ${formatBytes(server.last_disk_total)}`} />
              <Detail label="CPU" value={server.last_cpu === null ? "—" : `${formatNumber(server.last_cpu, 0)}%`} />
              <Detail label="Created" value={formatDateTime(server.created_at)} />
              <Detail label="Last seen" value={timeAgo(server.last_seen_at)} />
            </dl>
          </div>

          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-white">
                <Globe2 className="h-3.5 w-3.5" /> Player origins
              </h2>
              <Link href="/admin/network" className="text-[11px] text-accent hover:text-white">
                Network overview →
              </Link>
            </div>

            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <Detail label="Located players" value={formatInt(origins.locatedPlayers)} />
              <Detail label="Unique IPs" value={formatInt(origins.distinctIps)} />
              <Detail
                label="Unresolved IPs"
                value={`${formatInt(origins.unresolvedIps)} of ${formatInt(origins.distinctIps)}`}
              />
              <Detail
                label="Last location"
                value={origins.lastSeen ? timeAgo(origins.lastSeen) : "Never"}
              />
            </dl>

            {origins.countries.length === 0 ? (
              <p className="mt-4 rounded-md border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] leading-5 text-ink-500">
                No player addresses are stored. Origins appear here when the owner enables{" "}
                <strong className="text-ink-300">Store player IPs</strong>.
              </p>
            ) : (
              <>
                <div className="mt-4 rounded-lg border border-white/[0.06] bg-[#0b0f14]/60 p-1 sm:p-2">
                  <GeoMap
                    countries={origins.countries.map((country) => ({
                      code: country.code,
                      name: country.name,
                      count: country.players,
                      players: [],
                    }))}
                    accent={DEFAULT_THEME_ACCENT}
                    total={origins.locatedPlayers}
                  />
                </div>
                <div className="mt-4 space-y-2.5 border-t border-white/[0.06] pt-4">
                  {origins.countries.slice(0, 5).map((country) => (
                    <div key={country.code} className="flex items-center gap-3">
                      <span className="w-5 shrink-0 font-mono text-[10px] text-ink-600">
                        {country.code}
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
                            className="h-full rounded-full bg-accent/70"
                            style={{
                              width: `${Math.max(4, (country.players / maxOrigin) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <Database className="h-3.5 w-3.5" /> Latest samples
              </h2>
              <p className="text-[11px] text-ink-500">Newest first · up to 50 rows</p>
            </div>

            {samples.length === 0 ? (
              <div className="card grid min-h-[110px] place-items-center p-6 text-xs text-ink-500">
                No samples have been ingested for this server yet.
              </div>
            ) : (
              <div className="card overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-wider text-ink-500">
                      <th className="px-4 py-2.5 font-medium">Time</th>
                      <th className="px-3 py-2.5 text-right font-medium">Players</th>
                      <th className="px-3 py-2.5 text-right font-medium">TPS 1m</th>
                      <th className="px-3 py-2.5 text-right font-medium">TPS 5m</th>
                      <th className="px-3 py-2.5 text-right font-medium">MSPT</th>
                      <th className="px-3 py-2.5 text-right font-medium">RAM</th>
                      <th className="px-3 py-2.5 text-right font-medium">CPU</th>
                      <th className="px-3 py-2.5 text-right font-medium">Joins</th>
                      <th className="px-4 py-2.5 text-right font-medium">Leaves</th>
                    </tr>
                  </thead>
                  <tbody>
                    {samples.map((sample, index) => (
                      <tr
                        key={`${sample.ts}-${index}`}
                        className="border-t border-white/[0.05] text-ink-300"
                      >
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-ink-400">
                          {formatDateTime(sample.ts)}
                        </td>
                        <td className="px-3 py-2.5 text-right">{formatInt(sample.players)}</td>
                        <td className="px-3 py-2.5 text-right">{formatNumber(sample.tps1, 2)}</td>
                        <td className="px-3 py-2.5 text-right">{formatNumber(sample.tps5, 2)}</td>
                        <td className="px-3 py-2.5 text-right">{formatNumber(sample.mspt, 1)}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          {formatBytes(sample.ram_used)}
                        </td>
                        <td className="px-3 py-2.5 text-right">{formatNumber(sample.cpu, 0)}%</td>
                        <td className="px-3 py-2.5 text-right">{formatInt(sample.joins)}</td>
                        <td className="px-4 py-2.5 text-right">{formatInt(sample.leaves)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-6">
          <AdminServerManage
            serverId={server.id}
            serverName={server.name}
            ownerId={server.user_id}
            owners={users.map((entry) => ({
              id: entry.id,
              name: entry.name,
              email: entry.email,
            }))}
            appUrl={appUrl}
          />
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink-200">{value}</dd>
    </div>
  );
}

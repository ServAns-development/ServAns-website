import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Gauge,
  Network,
  Server,
  ShieldAlert,
  Users,
  Wifi,
} from "lucide-react";
import { requireAdmin, findUserById } from "@/lib/session";
import { getNetworkForUser, getNetworkOverview } from "@/lib/networks";
import { getAppUrl } from "@/lib/url";
import { formatDateTime, formatInt, formatNumber, timeAgo } from "@/lib/format";
import { NetworkActions } from "@/components/network-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Network management" };

export default async function AdminNetworkPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAdmin();
  const { id } = await params;
  const network = await getNetworkForUser(id, user);
  if (!network) {
    notFound();
  }

  const [overview, appUrl, owner] = await Promise.all([
    getNetworkOverview(network, user),
    getAppUrl(),
    findUserById(network.user_id),
  ]);
  const { active, proxyOnline, linkedServers, unlinkedServers, players, altGroups } = overview;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/servers#networks"
          className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-fg"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Servers
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
              Admin · Network
            </p>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-fg">
              {network.name}
            </h1>
            <p className="mt-1 text-sm text-ink-400">
              Owned by <span className="text-ink-200">{owner?.name ?? "Unknown account"}</span>
              {owner ? ` · ${owner.email}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`badge ${
                proxyOnline && active
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                  : ""
              }`}
            >
              {proxyOnline ? "Proxy online" : "Proxy offline"}
            </span>
            {!active && <span className="badge border-amber-500/20 text-amber-300">Paused</span>}
            <span className="font-mono text-[11px] text-ink-500">{network.key_prefix}…</span>
          </div>
        </div>
      </div>

      {!active && (
        <div className="flex flex-col gap-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-medium text-amber-200">This network is paused</p>
              <p className="mt-1 text-xs leading-5 text-amber-200/70">
                Free accounts keep their oldest network active. Proxy heartbeats are rejected and
                new backends cannot join paused networks until Premium is restored or another
                network is deleted. Staff can still inspect and manage it.
              </p>
            </div>
          </div>
          <Link href="/upgrade" className="btn-primary h-9 shrink-0 text-xs">
            Upgrade
          </Link>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-medium text-fg">
              <Network className="h-3.5 w-3.5" /> Proxy snapshot
            </h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <Detail
                label="Software"
                value={`${network.software ?? "Waiting for proxy"}${
                  network.version ? ` ${network.version}` : ""
                }`}
              />
              <Detail label="Proxy name" value={network.proxy_name ?? "Unknown"} />
              <Detail
                label="Players"
                value={
                  proxyOnline
                    ? `${formatInt(overview.onlinePlayerCount)}${
                        network.max_players ? ` / ${formatInt(network.max_players)}` : ""
                      }`
                    : "—"
                }
              />
              <Detail
                label="Linked servers"
                value={`${overview.linkedServersOnline} / ${overview.linkedServerCount} online`}
              />
              <Detail label="Proxy-only servers" value={formatInt(unlinkedServers.length)} />
              <Detail label="Average TPS" value={formatNumber(overview.avgTps, 2)} />
              <Detail label="Host address" value={network.host_ip ?? "Unknown"} />
              <Detail label="Created" value={formatDateTime(network.created_at)} />
              <Detail label="Last heartbeat" value={timeAgo(network.last_seen_at)} />
              <Detail label="Network key" value={`${network.key_prefix}…`} />
            </dl>
          </div>

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <Server className="h-3.5 w-3.5" /> Servers in this network
              </h2>
              <p className="text-[11px] text-ink-500">
                {overview.linkedServerCount} linked · {unlinkedServers.length} seen only by the
                proxy
              </p>
            </div>
            {linkedServers.length === 0 && unlinkedServers.length === 0 ? (
              <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
                No servers have reported to this network yet.
              </div>
            ) : (
              <div className="card divide-y divide-line/[0.05] overflow-hidden">
                {linkedServers.map((server) => (
                  <div
                    key={server.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        server.online
                          ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                          : "bg-ink-500"
                      }`}
                    />
                    <div className="min-w-0 flex-1 basis-44">
                      <Link
                        href={`/admin/servers/${server.id}`}
                        className="inline-flex min-w-0 items-center gap-1.5 text-sm font-medium text-ink-100 hover:text-fg"
                      >
                        <span className="truncate">{server.name}</span>
                        <span className="shrink-0 text-ink-600">↗</span>
                      </Link>
                      <p className="mt-0.5 truncate text-[11px] text-ink-500">
                        {server.serverName ? `Proxy name: ${server.serverName} · ` : ""}
                        {server.software ?? "Waiting for backend"}
                        {server.version ? ` ${server.version}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-5 text-right">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-ink-500">Players</p>
                        <p className="font-mono text-xs text-ink-200">
                          {formatInt(server.players)}
                          {server.proxyPlayers !== null && server.proxyPlayers !== server.players
                            ? ` (${formatInt(server.proxyPlayers)} via proxy)`
                            : ""}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-ink-500">TPS</p>
                        <p className="font-mono text-xs text-ink-200">
                          {formatNumber(server.tps1, 2)}
                        </p>
                      </div>
                      <div className="w-20">
                        <p className="text-[10px] uppercase tracking-wider text-ink-500">
                          Last seen
                        </p>
                        <p className="text-[11px] text-ink-400">{timeAgo(server.lastSeenAt)}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {unlinkedServers.map((server) => (
                  <div
                    key={`proxy:${server.name}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-ink-600" />
                    <div className="min-w-0 flex-1 basis-44">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-ink-100">{server.name}</p>
                        <span className="badge">Proxy only</span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-ink-500">
                        Seen by the proxy, but no backend plugin has linked with the network key.
                      </p>
                    </div>
                    <div className="w-20 text-right">
                      <p className="text-[10px] uppercase tracking-wider text-ink-500">Players</p>
                      <p className="font-mono text-xs text-ink-200">{formatInt(server.players)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <Users className="h-3.5 w-3.5" />
                {proxyOnline ? "Online players" : "Last known online players"}
              </h2>
              <p className="text-[11px] text-ink-500">
                {proxyOnline
                  ? "Reported by the proxy, with each player's current backend"
                  : "The proxy is offline; this is the last heartbeat's player list"}
              </p>
            </div>
            {players.length === 0 ? (
              <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
                {proxyOnline
                  ? "Nobody is online right now."
                  : "No player list has been received from the proxy yet."}
              </div>
            ) : (
              <div className="card overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-line/[0.07] text-[10px] uppercase tracking-wider text-ink-500">
                      <th className="px-4 py-2.5 font-medium">Player</th>
                      <th className="px-3 py-2.5 font-medium">UUID</th>
                      <th className="px-3 py-2.5 font-medium">Backend</th>
                      <th className="px-4 py-2.5 text-right font-medium">Ping</th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.map((player) => (
                      <tr
                        key={player.uuid || player.name}
                        className="border-t border-line/[0.05] text-ink-300"
                      >
                        <td className="whitespace-nowrap px-4 py-2.5 text-ink-100">
                          {player.name}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-ink-500">
                          {player.uuid}
                        </td>
                        <td className="px-3 py-2.5">{player.server || "Unknown server"}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-[11px]">
                          {player.ping} ms
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {altGroups.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-300" /> Players sharing an IP
              </h2>
              <div className="card divide-y divide-line/[0.05] overflow-hidden">
                {altGroups.map((group) => (
                  <div
                    key={group.ip}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
                  >
                    <span className="font-mono text-xs text-ink-400">{group.ip}</span>
                    <span className="text-sm text-ink-100">
                      {group.players
                        .map((player) => `${player.name} (${player.server || "unknown"})`)
                        .join(", ")}
                    </span>
                  </div>
                ))}
              </div>
              <p className="px-1 text-[11px] leading-5 text-ink-500">
                IPs are only collected from backends that have Store player IPs enabled.
              </p>
            </section>
          )}
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-6">
          <div className="card p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-medium text-fg">
              <Gauge className="h-3.5 w-3.5" /> Network management
            </h2>
            <p className="mt-1 text-xs leading-5 text-ink-500">
              Admin actions apply immediately. Rotating the key disconnects the proxy and every
              backend until they are updated with the new key.
            </p>
            <div className="mt-4">
              <NetworkActions
                networkId={network.id}
                networkName={network.name}
                appUrl={appUrl}
                redirectTo="/admin/servers#networks"
              />
            </div>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-medium text-fg">
              <Wifi className="h-3.5 w-3.5" /> Owner & access
            </h2>
            <dl className="mt-4 space-y-3">
              <Detail label="Account" value={owner?.name ?? "Unknown account"} />
              <Detail label="Email" value={owner?.email ?? "Unknown"} />
              <Detail label="Account ID" value={network.user_id} />
            </dl>
            <Link
              href={`/dashboard/networks/${network.id}`}
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-ink-400 hover:text-fg"
            >
              Open network dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-ink-200">{value}</dd>
    </div>
  );
}

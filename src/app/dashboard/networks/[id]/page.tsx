import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Clock,
  Crown,
  Gauge,
  KeyRound,
  Network,
  Server,
  ShieldAlert,
  Users,
  Wifi,
} from "lucide-react";
import { getNetworkForUser, getNetworkOverview } from "@/lib/networks";
import { requireAdmin } from "@/lib/session";
import { getAppUrl } from "@/lib/url";
import {
  formatDateTime,
  formatInt,
  formatNumber,
  timeAgo,
} from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { NetworkActions } from "@/components/network-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Network" };

export default async function NetworkDetailPage({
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
  const overview = await getNetworkOverview(network, user);
  const appUrl = await getAppUrl();
  const { active, proxyOnline, linkedServers, unlinkedServers, players, altGroups } = overview;
  const proxyServerCount = linkedServers.length + unlinkedServers.length;

  return (
    <div className="space-y-8">
      <AutoRefresh seconds={30} />

      <div>
        <Link
          href="/dashboard/servers#networks"
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" /> Servers
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-line/10 bg-overlay/[0.04]">
              <Network className="h-5 w-5 text-fg" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    !active
                      ? "bg-amber-400"
                      : proxyOnline
                        ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]"
                        : "bg-ink-500"
                  }`}
                />
                <h1 className="text-2xl font-semibold tracking-tight text-fg">{network.name}</h1>
                <span className="badge">{proxyOnline ? "Proxy online" : "Proxy offline"}</span>
                {!active && <span className="badge">Paused</span>}
              </div>
              <p className="mt-2 text-sm text-ink-400">
                {network.software ?? "Waiting for proxy"}
                {network.version ? ` ${network.version}` : ""}
                {network.proxy_name ? ` \u00b7 ${network.proxy_name}` : ""}
                <span className="mx-2 text-ink-600">&middot;</span>
                <span className="font-mono text-xs">{network.key_prefix}&hellip;</span>
                <span className="mx-2 text-ink-600">&middot;</span>
                {proxyOnline
                  ? "Heartbeat just now"
                  : `Last proxy heartbeat ${timeAgo(network.last_seen_at)}`}
              </p>
            </div>
          </div>
          <NetworkActions
            networkId={network.id}
            networkName={network.name}
            appUrl={appUrl}
            disabled={!active}
          />
        </div>
      </div>

      {!active && (
        <div className="flex flex-col gap-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-medium text-amber-200">This network is paused</p>
              <p className="mt-1 text-xs leading-5 text-amber-200/70">
                Free accounts keep their oldest network active. Extra networks stay readable, but the
                proxy cannot send heartbeats and new backends cannot join until Premium is restored
                or one network is deleted.
              </p>
            </div>
          </div>
          <Link href="/upgrade" className="btn-primary h-9 shrink-0 text-xs">
            <Crown className="h-3.5 w-3.5" /> Upgrade
          </Link>
        </div>
      )}

      {!proxyOnline && active && (
        <div className="card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line/10 bg-overlay/[0.04]">
              <Wifi className="h-5 w-5 text-fg" />
            </div>
            <div className="max-w-2xl">
              <h2 className="text-lg font-semibold tracking-tight text-fg">
                {network.last_seen_at ? "Waiting for the proxy to reconnect" : "Waiting for the first proxy heartbeat"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-400">
                Install <code className="kbd">ServAns-Velocity</code> or{" "}
                <code className="kbd">ServAns-Bungee</code> on your proxy, paste the network key into
                the proxy plugin&apos;s <code className="kbd">config.yml</code>, and restart it. Only
                the proxy needs this network key; each backend keeps its own server key and also gets
                the <code className="kbd">network</code> block.
              </p>
              <pre className="code-block mt-4 whitespace-pre">{`cloud:
  enabled: true
  url: '${appUrl}'
  key: '${network.key_prefix}\u2026'`}</pre>
              <p className="mt-3 text-xs text-ink-500">
                Lost the full key? Use <span className="text-ink-300">Rotate key</span> above to
                generate a new one. Only its hash is stored on the dashboard.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          icon={Users}
          label="Network players"
          value={proxyOnline ? formatInt(overview.onlinePlayerCount) : "\u2014"}
          hint={
            proxyOnline
              ? network.max_players
                ? `of ${formatInt(network.max_players)} slots`
                : "online across the proxy"
              : "waiting for proxy heartbeat"
          }
        />
        <Metric
          icon={Server}
          label="Servers"
          value={`${overview.linkedServersOnline}/${overview.linkedServerCount}`}
          hint={
            unlinkedServers.length > 0
              ? `${unlinkedServers.length} proxy-only \u00b7 ${proxyServerCount} total seen`
              : overview.linkedServerCount > 0
                ? "linked backends online"
                : "no backends linked yet"
          }
        />
        <Metric
          icon={Activity}
          label="Backend players"
          value={formatInt(overview.linkedPlayers)}
          hint="sum across online backends"
        />
        <Metric
          icon={Gauge}
          label="Avg TPS"
          value={formatNumber(overview.avgTps, 2)}
          hint={`${overview.linkedServersOnline} online backend${overview.linkedServersOnline === 1 ? "" : "s"}`}
        />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-ink-400" />
            <h2 className="text-sm font-medium text-ink-200">
              {proxyOnline ? "Online players" : "Last known online players"}
            </h2>
          </div>
          <p className="text-[11px] text-ink-500">
            {proxyOnline
              ? "Reported by the proxy, with each player's current backend"
              : "The proxy is offline; this is the last heartbeat's player list"}
          </p>
        </div>
        {players.length === 0 ? (
          <div className="card grid min-h-[90px] place-items-center p-4 text-center text-xs text-ink-500">
            {proxyOnline ? "Nobody is online right now." : "No player list has been received from the proxy yet."}
          </div>
        ) : (
          <div className="card divide-y divide-line/[0.05] overflow-hidden">
            {players.map((player) => (
              <div key={player.uuid || player.name} className="flex items-center gap-3 px-4 py-2.5">
                <div className="grid h-6 w-6 place-items-center rounded bg-overlay/[0.07] text-[10px] font-semibold text-ink-200">
                  {player.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink-100">{player.name}</p>
                  <p className="truncate font-mono text-[11px] text-ink-500">{player.uuid}</p>
                </div>
                <span className="hidden max-w-[40%] truncate text-xs text-ink-300 sm:block">
                  {player.server || "Unknown server"}
                </span>
                <span className="w-16 text-right font-mono text-[11px] text-ink-400">
                  {player.ping} ms
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {altGroups.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-medium text-ink-200">Players sharing an IP</h2>
          </div>
          <div className="card divide-y divide-line/[0.05] overflow-hidden">
            {altGroups.map((group) => (
              <div key={group.ip} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="font-mono text-xs text-ink-400">{group.ip}</span>
                <span className="text-sm text-ink-100">
                  {group.players.map((player) => `${player.name} (${player.server || "unknown"})`).join(", ")}
                </span>
              </div>
            ))}
          </div>
          <p className="px-1 text-[11px] leading-5 text-ink-500">
            IPs are only collected from backends that have Store player IPs enabled. Players are
            always identified across servers by their Mojang UUID.
          </p>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-ink-400" />
          <h2 className="text-sm font-medium text-ink-200">Servers</h2>
        </div>
        {linkedServers.length === 0 && unlinkedServers.length === 0 ? (
          <div className="card grid min-h-[90px] place-items-center p-4 text-center text-xs text-ink-500">
            No servers have reported to this network yet. Add the network block to a backend server
            or wait for the proxy to report its registered servers.
          </div>
        ) : (
          <div className="card divide-y divide-line/[0.05] overflow-hidden">
            {linkedServers.map((server) => {
              const title = server.accessible ? (
                <Link
                  href={`/dashboard/servers/${server.id}`}
                  className="truncate text-sm font-medium text-ink-100 hover:text-fg hover:underline"
                >
                  {server.name}
                </Link>
              ) : (
                <p className="truncate text-sm font-medium text-ink-100">{server.name}</p>
              );
              return (
                <div key={server.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      server.online
                        ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                        : "bg-ink-500"
                    }`}
                  />
                  <div className="min-w-0 flex-1 basis-44">
                    {title}
                    <p className="mt-0.5 truncate text-[11px] text-ink-500">
                      {server.serverName ? `Proxy name: ${server.serverName} \u00b7 ` : ""}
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
                      <p className="font-mono text-xs text-ink-200">{formatNumber(server.tps1, 2)}</p>
                    </div>
                    <div className="w-20">
                      <p className="text-[10px] uppercase tracking-wider text-ink-500">Last seen</p>
                      <p className="text-[11px] text-ink-400">{timeAgo(server.lastSeenAt)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            {unlinkedServers.map((server) => (
              <div key={`proxy:${server.name}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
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
        {linkedServers.some((server) => !server.accessible) && (
          <p className="px-1 text-[11px] leading-5 text-ink-500">
            Some servers belong to other accounts. Their health is visible here, but opening their
            dashboard requires access from the server owner.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-ink-400" />
          <h2 className="text-sm font-medium text-ink-200">Connection</h2>
        </div>
        <div className="card p-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-ink-400">Backend ingest endpoint</span>
            <span className="truncate font-mono text-xs text-ink-200">{appUrl}/api/ingest</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
            <span className="text-ink-400">Proxy heartbeat endpoint</span>
            <span className="truncate font-mono text-xs text-ink-200">{appUrl}/api/network/ingest</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
            <span className="text-ink-400">Network key</span>
            <span className="font-mono text-xs text-ink-200">{network.key_prefix}&hellip;</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
            <span className="text-ink-400">Created</span>
            <span className="text-xs text-ink-200">{formatDateTime(network.created_at)}</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
            <span className="text-ink-400">Last proxy heartbeat</span>
            <span className="text-xs text-ink-200">{timeAgo(network.last_seen_at)}</span>
          </div>
        </div>
        <Link
          href="/dashboard/servers/new"
          className="inline-flex items-center gap-1.5 text-xs text-ink-400 hover:text-fg"
        >
          Add another backend server <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-500">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className="metric-value mt-2.5">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

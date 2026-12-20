import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Cpu,
  Gauge,
  Network,
  Plus,
  Server,
  Users,
} from "lucide-react";
import { requireUser, isAdmin, isPremium, serverLimit } from "@/lib/session";
import { accessForServer, isOnline, listAccessibleServers } from "@/lib/servers";
import { listAccessibleNetworks } from "@/lib/networks";
import { isNetworkActive, isNetworkOnline } from "@/lib/network-membership";
import { formatInt, formatNumber, formatUptime, timeAgo } from "@/lib/format";
import { ServerScopeToggle, type ServerScope } from "@/components/server-scope-toggle";
import { CreateMenu } from "@/components/create-menu";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  const user = await requireUser();
  const admin = isAdmin(user);
  const scope: ServerScope = (await searchParams).scope === "all" ? "all" : "mine";
  const allServers = await listAccessibleServers(user);
  const owned = allServers.filter((server) => server.user_id === user.id);
  const servers = scope === "mine" ? owned : allServers;
  const limit = isAdmin(user) || isPremium(user) ? null : serverLimit(user);
  const online = servers.filter(isOnline);
  const players = servers.reduce((total, server) => total + (isOnline(server) ? server.last_players ?? 0 : 0), 0);
  const tpsValues = online.map((server) => server.last_tps1 ?? 20);
  const avgTps = tpsValues.length
    ? tpsValues.reduce((total, value) => total + value, 0) / tpsValues.length
    : null;
  const atLimit = limit !== null && owned.length >= limit;
  // Networks are an admin-only preview for now.
  const accessibleNetworks = admin ? await listAccessibleNetworks(user) : [];
  const networkStates = await Promise.all(
    accessibleNetworks.map(async (network) => ({
      network,
      active: await isNetworkActive(network),
      proxyOnline: isNetworkOnline(network),
    })),
  );
  const scopedNetworks =
    scope === "mine"
      ? networkStates.filter(({ network }) => network.user_id === user.id)
      : networkStates;
  const networksOnline = scopedNetworks.filter(
    ({ active, proxyOnline }) => active && proxyOnline,
  ).length;
  const networkCards = scopedNetworks.slice(0, 4).map(
    ({ network, active, proxyOnline }) => ({
      network,
      active,
      proxyOnline,
      players: proxyOnline ? network.last_players ?? 0 : 0,
    }),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Dashboard</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Overview</h1>
          <p className="mt-1 text-sm text-ink-400">
            {scope === "mine"
              ? "Live health for the servers you own."
              : admin
                ? "Live health for all servers."
                : `Live health for ${allServers.length === 1 ? "your server" : "your servers"}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ServerScopeToggle
            scope={scope}
            basePath="/dashboard"
            allCount={allServers.length}
            mineCount={owned.length}
          />
          {atLimit ? (
            <span className="badge">Server limit reached</span>
          ) : (
            <CreateMenu canCreateNetwork={admin} />
          )}
        </div>
      </div>

      <div className={`grid gap-3 sm:grid-cols-2 ${admin ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        <Summary icon={Server} label="Servers" value={String(servers.length)} hint={isAdmin(user) || isPremium(user) ? "No limit" : `${owned.length} of ${limit} in plan`} />
        <Summary icon={Activity} label="Online" value={String(online.length)} hint={`${servers.length - online.length} offline`} />
        {admin && (
          <Summary
            icon={Network}
            label="Networks"
            value={String(scopedNetworks.length)}
            hint={`${networksOnline} prox${networksOnline === 1 ? "y" : "ies"} online`}
          />
        )}
        <Summary icon={Users} label="Players" value={formatInt(players)} hint="across online servers" />
        <Summary icon={Gauge} label="Avg TPS" value={formatNumber(avgTps, 2)} hint="online servers" />
      </div>

      {admin && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink-300">
              {scope === "mine" ? "Your networks" : "Networks"}
            </h2>
            <div className="flex items-center gap-3">
              <Link href="/dashboard/networks/new" className="text-xs text-ink-400 hover:text-fg">
                Create network
              </Link>
              <Link href="/dashboard/servers#networks" className="text-xs text-ink-400 hover:text-fg">
                View all
              </Link>
            </div>
          </div>
          {networkCards.length === 0 ? (
            <div className="card p-8 text-center">
              <Network className="mx-auto h-6 w-6 text-ink-500" />
              <p className="mt-3 text-sm text-ink-300">No networks yet.</p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
                Create a network to see cross-server players, network player counts and proxy
                health on your overview.
              </p>
              <Link href="/dashboard/networks/new" className="btn-primary mt-5">
                <Plus className="h-4 w-4" /> Create network
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {networkCards.map(({ network, active, proxyOnline, players }) => (
                <Link
                  key={network.id}
                  href={`/dashboard/networks/${network.id}`}
                  className="card card-hover group block p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          !active
                            ? "bg-amber-400"
                            : proxyOnline
                              ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]"
                              : "bg-ink-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-medium text-fg">{network.name}</p>
                          {!active && <span className="badge">Paused</span>}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-ink-500">
                          {network.software ?? "Waiting for proxy"}
                          {network.version ? ` ${network.version}` : ""}
                          {network.proxy_name ? ` · ${network.proxy_name}` : ""}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-600 transition-colors group-hover:text-fg" />
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <MiniStat
                      icon={Users}
                      label="Network players"
                      value={proxyOnline ? formatInt(players) : "—"}
                    />
                    <MiniStat
                      icon={Server}
                      label="Max players"
                      value={network.max_players ? formatInt(network.max_players) : "—"}
                    />
                    <MiniStat
                      icon={Network}
                      label="Status"
                      value={!active ? "Paused" : proxyOnline ? "Online" : "Offline"}
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line/[0.06] pt-3 text-[11px] text-ink-500">
                    <span className="font-mono">{network.key_prefix}…</span>
                    <span>
                      {proxyOnline ? "Proxy just reported" : `Seen ${timeAgo(network.last_seen_at)}`}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {servers.length === 0 ? (
        scope === "mine" ? (
          <div className="card p-10 text-center">
            <Server className="mx-auto h-6 w-6 text-ink-500" />
            <p className="mt-3 text-sm text-ink-300">You don&apos;t own any servers.</p>
            <p className="mt-1 text-xs text-ink-500">
              Servers shared with you or managed by staff appear under All servers.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/dashboard?scope=all" className="btn-secondary">
                View all servers
              </Link>
              <Link href="/dashboard/servers/new" className="btn-primary">
                <Plus className="h-4 w-4" /> Create server
              </Link>
            </div>
          </div>
        ) : (
        <div className="card relative overflow-hidden p-8 sm:p-12">
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative max-w-lg">
            <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg border border-line/10 bg-overlay/[0.04]">
              <Server className="h-5 w-5 text-fg" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-fg">Connect your first server</h2>
            <p className="mt-2 text-sm leading-6 text-ink-400">
              Create a server here, copy its key into the plugin config, and metrics will start appearing
              within a minute. No ports to open on your Minecraft machine.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/dashboard/servers/new" className="btn-primary">
                <Plus className="h-4 w-4" /> Create server
              </Link>
              <Link href="/#how-it-works" className="btn-secondary">
                How it works
              </Link>
            </div>
          </div>
        </div>
        )
      ) : (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink-300">
              {scope === "mine" ? "Your servers" : "All servers"}
            </h2>
            <Link
              href={scope === "mine" ? "/dashboard/servers" : "/dashboard/servers?scope=all"}
              className="text-xs text-ink-400 hover:text-fg"
            >
              View all
            </Link>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {servers.slice(0, 6).map((server) => {
              const onlineNow = isOnline(server);
              const access = accessForServer(server, user);
              return (
                <Link
                  key={server.id}
                  href={`/dashboard/servers/${server.id}`}
                  className="card card-hover group block p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          onlineNow ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" : "bg-ink-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-fg">{server.name}</p>
                        <p className="mt-0.5 truncate text-xs text-ink-500">
                          {server.software ?? "Waiting for data"}
                          {server.version ? ` ${server.version}` : ""}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-600 transition-colors group-hover:text-fg" />
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <MiniStat icon={Users} label="Players" value={formatInt(server.last_players)} />
                    <MiniStat icon={Gauge} label="TPS" value={formatNumber(server.last_tps1, 2)} />
                    <MiniStat icon={Cpu} label="CPU" value={server.last_cpu === null ? "—" : `${formatNumber(server.last_cpu, 0)}%`} />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line/[0.06] pt-3 text-[11px] text-ink-500">
                    <span className="font-mono">{access?.shared ? <span className="badge">Shared</span> : `${server.key_prefix}…`}</span>
                    <span>{onlineNow ? `Up ${formatUptime(server.last_uptime)}` : `Seen ${timeAgo(server.last_seen_at)}`}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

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
      <p className="metric-value mt-3">{value}</p>
      <p className="mt-0.5 text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: { icon: typeof Server; label: string; value: string }) {
  return (
    <div>
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-ink-500">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className="mt-1 font-mono text-sm text-ink-100">{value}</p>
    </div>
  );
}

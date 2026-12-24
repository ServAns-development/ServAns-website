import Link from "next/link";
import { Crown, Network, Plus, Server } from "lucide-react";
import { isAdmin, isPremium, networkLimit, requireUser, serverLimit } from "@/lib/session";
import {
  accessForServer,
  isOnline,
  listAccessibleServers,
  listServersByNetwork,
} from "@/lib/servers";
import { listAccessibleNetworks } from "@/lib/networks";
import { isNetworkActive, isNetworkOnline } from "@/lib/network-membership";
import { formatInt, formatNumber, formatUptime, timeAgo } from "@/lib/format";
import { ServersTable } from "@/components/servers-table";
import { ServerScopeToggle, type ServerScope } from "@/components/server-scope-toggle";
import { CreateMenu } from "@/components/create-menu";

export const dynamic = "force-dynamic";

export default async function ServersPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  const user = await requireUser();
  const scope: ServerScope = (await searchParams).scope === "all" ? "all" : "mine";
  const allServers = await listAccessibleServers(user);
  const owned = allServers.filter((server) => server.user_id === user.id);
  const servers = scope === "mine" ? owned : allServers;
  const shared = allServers.filter((server) => accessForServer(server, user)?.shared).length;
  const limit = isAdmin(user) || isPremium(user) ? null : serverLimit(user);
  const atLimit = limit !== null && owned.length >= limit;

  // Networks live in a section at the top of this page and follow the same
  // scope as servers: "Your" networks are the ones the account owns.
  const allNetworks = await listAccessibleNetworks(user);
  const ownedNetworks = allNetworks.filter((network) => network.user_id === user.id);
  const scopedNetworks = scope === "mine" ? ownedNetworks : allNetworks;
  const networkLimitValue = networkLimit(user);
  const networkLimitNumber =
    networkLimitValue !== null && Number.isFinite(networkLimitValue) ? networkLimitValue : null;
  const atNetworkLimit =
    networkLimitNumber !== null && ownedNetworks.length >= networkLimitNumber;
  const networkRows = await Promise.all(
    scopedNetworks.map(async (network) => {
      const [active, networkServers] = await Promise.all([
        isNetworkActive(network),
        listServersByNetwork(network.id),
      ]);
      return {
        network,
        active,
        servers: networkServers.length,
        onlineServers: networkServers.filter(isOnline).length,
        players: networkServers.reduce(
          (total, server) => total + (isOnline(server) ? server.last_players ?? 0 : 0),
          0,
        ),
      };
    }),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Workspace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Servers</h1>
          <p className="mt-1 text-sm text-ink-400">
            {scope === "mine"
              ? `${servers.length} ${servers.length === 1 ? "server" : "servers"} you own`
              : `${servers.length} ${servers.length === 1 ? "server" : "servers"} available${
                  shared > 0 ? ` · ${shared} shared with you` : ""
                }`}
            {limit !== null ? ` · ${limit} included on Free` : " · unlimited"}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ServerScopeToggle
            scope={scope}
            basePath="/dashboard/servers"
            allCount={allServers.length}
            mineCount={owned.length}
          />
          {atLimit && atNetworkLimit ? (
            <span className="badge">Limit reached</span>
          ) : (
            <CreateMenu canCreateNetwork />
          )}
        </div>
      </div>

      <section id="networks" className="scroll-mt-6 space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink-200">
                <Network className="h-4 w-4" /> {scope === "mine" ? "Your networks" : "All networks"}
              </h2>
              <p className="mt-1 text-xs text-ink-500">
                {scopedNetworks.length} {scopedNetworks.length === 1 ? "network" : "networks"}
                {networkLimitNumber !== null
                  ? ` · ${networkLimitNumber} included on Free`
                  : " · unlimited on your plan"}
                .
              </p>
            </div>
            {atNetworkLimit ? (
              <span className="badge">Network limit reached</span>
            ) : (
              <Link
                href="/dashboard/networks/new"
                className="btn-secondary h-8 px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Create network
              </Link>
            )}
          </div>

          {networkRows.length === 0 ? (
            <div className="card p-8 text-center">
              <Network className="mx-auto h-6 w-6 text-ink-500" />
              <p className="mt-3 text-sm text-ink-300">
                {scope === "mine"
                  ? "You don't have any networks yet."
                  : "No networks yet."}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
                Create a network to see cross-server players, network-wide player counts and the
                health of every backend behind your Velocity or BungeeCord proxy.
              </p>
              <Link href="/dashboard/networks/new" className="btn-primary mt-5">
                <Plus className="h-4 w-4" /> Create your first network
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {networkRows.map(({ network, active, servers: serverCount, onlineServers, players }) => {
                const proxyOnline = isNetworkOnline(network);
                return (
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
                      <span className="shrink-0 font-mono text-[11px] text-ink-500">
                        {network.key_prefix}&hellip;
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-3">
                      <MiniStat
                        label="Proxy players"
                        value={proxyOnline ? formatInt(network.last_players) : "—"}
                      />
                      <MiniStat label="Linked servers" value={`${onlineServers}/${serverCount}`} />
                      <MiniStat label="Backend players" value={formatInt(players)} />
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-line/[0.06] pt-3 text-[11px] text-ink-500">
                      <span>{active ? "Active" : "Read-only on Free"}</span>
                      <span>
                        {proxyOnline
                          ? "Proxy online"
                          : `Proxy seen ${timeAgo(network.last_seen_at)}`}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {networkLimitNumber !== null && !atNetworkLimit && (
            <p className="text-xs text-ink-500">
              Need more than {networkLimitNumber} network?{" "}
              <Link
                href="/upgrade"
                className="text-ink-300 underline decoration-line/20 hover:text-fg"
              >
                <Crown className="mr-1 inline h-3 w-3 text-amber-400/90" />
                Upgrade to Premium
              </Link>{" "}
              for unlimited networks.
            </p>
          )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">
          {scope === "mine" ? "Your servers" : "All servers"}
        </h2>

        {servers.length === 0 ? (
          scope === "mine" ? (
            <div className="card p-10 text-center">
              <Server className="mx-auto h-6 w-6 text-ink-500" />
              <p className="mt-3 text-sm text-ink-300">You don&apos;t own any servers.</p>
              <p className="mt-1 text-xs text-ink-500">
                Servers shared with you or managed by staff appear under All servers.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/dashboard/servers?scope=all" className="btn-secondary">
                  View all servers
                </Link>
                <Link href="/dashboard/servers/new" className="btn-primary">
                  <Plus className="h-4 w-4" /> Create server
                </Link>
              </div>
            </div>
          ) : (
            <div className="card p-10 text-center">
              <Server className="mx-auto h-6 w-6 text-ink-500" />
              <p className="mt-3 text-sm text-ink-300">No servers yet.</p>
              <Link href="/dashboard/servers/new" className="btn-primary mt-5">
                <Plus className="h-4 w-4" /> Create your first server
              </Link>
            </div>
          )
        ) : (
          <ServersTable
            servers={servers.map((server) => {
              const onlineNow = isOnline(server);
              const access = accessForServer(server, user);
              return {
                id: server.id,
                name: server.name,
                meta: `${server.software ?? "No data"}${
                  server.version ? ` · ${server.version}` : ""
                }${access?.shared ? " · shared with you" : ` · ${server.key_prefix}…`}`,
                shared: access?.shared ?? false,
                online: onlineNow,
                status: onlineNow ? `Up ${formatUptime(server.last_uptime)}` : "Offline",
                players: formatInt(server.last_players),
                maxPlayers: formatInt(server.max_players),
                tps: formatNumber(server.last_tps1, 2),
                tpsWarn: (server.last_tps1 ?? 20) < 19,
                mspt: formatNumber(server.last_mspt, 1),
                lastSeen: timeAgo(server.last_seen_at),
              };
            })}
          />
        )}

        {limit !== null && !atLimit && (
          <p className="text-xs text-ink-500">
            Need more than {limit} servers?{" "}
            <Link href="/upgrade" className="text-ink-300 underline decoration-line/20 hover:text-fg">
              Upgrade to Premium
            </Link>{" "}
            for unlimited servers.
          </p>
        )}
      </section>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="mt-1 font-mono text-sm text-ink-100">{value}</p>
    </div>
  );
}

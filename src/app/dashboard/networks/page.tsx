import Link from "next/link";
import { Crown, Network, Plus } from "lucide-react";
import { networkLimit, requireAdmin } from "@/lib/session";
import { listAccessibleNetworks } from "@/lib/networks";
import { isNetworkActive, isNetworkOnline } from "@/lib/network-membership";
import { isOnline, listServersByNetwork } from "@/lib/servers";
import { formatInt, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Networks" };

export default async function NetworksPage() {
  const user = await requireAdmin();
  const networks = await listAccessibleNetworks(user);
  const owned = networks.filter((network) => network.user_id === user.id);
  const limitValue = networkLimit(user);
  const limit = Number.isFinite(limitValue) ? limitValue : null;
  const atLimit = limit !== null && owned.length >= limit;

  const rows = await Promise.all(
    networks.map(async (network) => {
      const [active, servers] = await Promise.all([
        isNetworkActive(network),
        listServersByNetwork(network.id),
      ]);
      return {
        network,
        active,
        servers: servers.length,
        onlineServers: servers.filter(isOnline).length,
        players: servers.reduce(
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
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Networks</h1>
          <p className="mt-1 text-sm text-ink-400">
            {networks.length} {networks.length === 1 ? "network" : "networks"}
            {limit !== null
              ? ` \u00b7 ${limit} included on Free`
              : " \u00b7 unlimited on your plan"}
            .
          </p>
        </div>
        {atLimit ? (
          <span className="badge">Network limit reached</span>
        ) : (
          <Link href="/dashboard/networks/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Create network
          </Link>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="card p-10 text-center">
          <Network className="mx-auto h-6 w-6 text-ink-500" />
          <p className="mt-3 text-sm text-ink-300">You don&apos;t have any networks yet.</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
            Create a network to see cross-server players, network-wide player counts and the health
            of every backend behind your Velocity or BungeeCord proxy.
          </p>
          <Link href="/dashboard/networks/new" className="btn-primary mt-5">
            <Plus className="h-4 w-4" /> Create your first network
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map(({ network, active, servers, onlineServers, players }) => {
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
                        {network.proxy_name ? ` \u00b7 ${network.proxy_name}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-ink-500">
                    {network.key_prefix}&hellip;
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <MiniStat label="Proxy players" value={proxyOnline ? formatInt(network.last_players) : "\u2014"} />
                  <MiniStat label="Linked servers" value={`${onlineServers}/${servers}`} />
                  <MiniStat label="Backend players" value={formatInt(players)} />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line/[0.06] pt-3 text-[11px] text-ink-500">
                  <span>{active ? "Active" : "Read-only on Free"}</span>
                  <span>
                    {proxyOnline ? "Proxy online" : `Proxy seen ${timeAgo(network.last_seen_at)}`}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {limit !== null && !atLimit && (
        <p className="text-xs text-ink-500">
          Need more than {limit} network?{" "}
          <Link href="/upgrade" className="text-ink-300 underline decoration-line/20 hover:text-fg">
            <Crown className="mr-1 inline h-3 w-3 text-amber-400/90" />
            Upgrade to Premium
          </Link>{" "}
          for unlimited networks.
        </p>
      )}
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

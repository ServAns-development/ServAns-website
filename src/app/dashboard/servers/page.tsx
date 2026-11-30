import Link from "next/link";
import { Plus, Server } from "lucide-react";
import { isAdmin, isPremium, requireUser, serverLimit } from "@/lib/session";
import { accessForServer, isOnline, listAccessibleServers } from "@/lib/servers";
import { formatInt, formatNumber, formatUptime, timeAgo } from "@/lib/format";
import { ServersTable } from "@/components/servers-table";
import { ServerScopeToggle, type ServerScope } from "@/components/server-scope-toggle";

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

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Workspace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Servers</h1>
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
          {atLimit ? (
            <span className="badge">Limit reached</span>
          ) : (
            <Link href="/dashboard/servers/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Add server
            </Link>
          )}
        </div>
      </div>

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
          <Link href="/upgrade" className="text-ink-300 underline decoration-white/20 hover:text-white">
            Upgrade to Premium
          </Link>{" "}
          for unlimited servers.
        </p>
      )}
    </div>
  );
}

import Link from "next/link";
import { ArrowUpRight, Plus, Server } from "lucide-react";
import { isAdmin, isPremium, requireUser, serverLimit } from "@/lib/session";
import { countServers, isOnline, listServers } from "@/lib/servers";
import { formatInt, formatNumber, formatUptime, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ServersPage() {
  const user = await requireUser();
  const servers = await listServers(user.id);
  const count = await countServers(user.id);
  const limit = isAdmin(user) || isPremium(user) ? null : serverLimit(user);
  const atLimit = limit !== null && count >= limit;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Workspace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Servers</h1>
          <p className="mt-1 text-sm text-ink-400">
            {count} {count === 1 ? "server" : "servers"} connected
            {limit !== null ? ` · ${limit} included on Free` : " · unlimited"}.
          </p>
        </div>
        {atLimit ? (
          <span className="badge">Limit reached</span>
        ) : (
          <Link href="/dashboard/servers/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Add server
          </Link>
        )}
      </div>

      {servers.length === 0 ? (
        <div className="card p-10 text-center">
          <Server className="mx-auto h-6 w-6 text-ink-500" />
          <p className="mt-3 text-sm text-ink-300">No servers yet.</p>
          <Link href="/dashboard/servers/new" className="btn-primary mt-5">
            <Plus className="h-4 w-4" /> Create your first server
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.6fr_0.7fr_0.6fr_0.6fr_0.7fr_0.8fr_32px] gap-4 border-b border-white/[0.07] px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-ink-500 md:grid">
            <span>Server</span>
            <span>Status</span>
            <span>Players</span>
            <span>TPS</span>
            <span>MSPT</span>
            <span>Last seen</span>
            <span />
          </div>
          {servers.map((server, index) => {
            const onlineNow = isOnline(server);
            return (
              <Link
                key={server.id}
                href={`/dashboard/servers/${server.id}`}
                className={`group grid grid-cols-1 gap-3 px-5 py-4 transition-colors hover:bg-white/[0.025] md:grid-cols-[1.6fr_0.7fr_0.6fr_0.6fr_0.7fr_0.8fr_32px] md:items-center md:gap-4 ${
                  index > 0 ? "border-t border-white/[0.06]" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${onlineNow ? "bg-emerald-400" : "bg-ink-500"}`} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{server.name}</p>
                    <p className="truncate text-[11px] text-ink-500">
                      {server.software ?? "No data"}{server.version ? ` · ${server.version}` : ""} · {server.key_prefix}…
                    </p>
                  </div>
                </div>
                <span className="text-xs text-ink-300 md:text-sm">
                  {onlineNow ? `Up ${formatUptime(server.last_uptime)}` : "Offline"}
                </span>
                <span className="font-mono text-sm text-ink-200">
                  {formatInt(server.last_players)}
                  <span className="text-ink-500">/{formatInt(server.max_players)}</span>
                </span>
                <span className={`font-mono text-sm ${(server.last_tps1 ?? 20) >= 19 ? "text-ink-200" : "text-amber-300"}`}>
                  {formatNumber(server.last_tps1, 2)}
                </span>
                <span className="font-mono text-sm text-ink-200">{formatNumber(server.last_mspt, 1)}</span>
                <span className="text-xs text-ink-400">{timeAgo(server.last_seen_at)}</span>
                <ArrowUpRight className="hidden h-4 w-4 text-ink-600 transition-colors group-hover:text-white md:block" />
              </Link>
            );
          })}
        </div>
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

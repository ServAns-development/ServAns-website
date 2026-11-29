import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { isOnline, listAllServers } from "@/lib/servers";
import { timeAgo } from "@/lib/format";
import { AdminDeleteButton } from "@/components/admin-delete-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Servers" };

export default async function AdminServersPage() {
  await requireAdmin();
  const servers = await listAllServers();
  const online = servers.filter(isOnline).length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Servers</h1>
        <p className="mt-1 text-sm text-ink-400">
          {servers.length} server{servers.length === 1 ? "" : "s"} · {online} online across every
          account.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">All servers</h2>
        {servers.length === 0 ? (
          <div className="card grid min-h-[100px] place-items-center p-6 text-xs text-ink-500">
            No servers have been created yet.
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[1.4fr_1.2fr_0.7fr_0.7fr_0.9fr_60px] gap-4 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
              <span>Server</span>
              <span>Owner</span>
              <span>Status</span>
              <span>Key</span>
              <span>Last seen</span>
              <span />
            </div>
            {servers.map((server, index) => {
              const onlineNow = isOnline(server);
              return (
                <div
                  key={server.id}
                  className={`grid gap-2 px-4 py-3 md:grid-cols-[1.4fr_1.2fr_0.7fr_0.7fr_0.9fr_60px] md:items-center md:gap-4 ${
                    index > 0 ? "border-t border-white/[0.05]" : ""
                  }`}
                >
                  <Link
                    href={`/dashboard/servers/${server.id}`}
                    className="flex min-w-0 items-center gap-1.5 text-sm text-ink-100 hover:text-white"
                  >
                    <span className="truncate">{server.name}</span>
                    <ArrowUpRight className="h-3 w-3 shrink-0 text-ink-600" />
                  </Link>
                  <span className="truncate font-mono text-[11px] text-ink-400">{server.owner_email}</span>
                  <span className="text-xs text-ink-300">{onlineNow ? "Online" : "Offline"}</span>
                  <span className="font-mono text-[11px] text-ink-400">{server.key_prefix}…</span>
                  <span className="text-xs text-ink-500">{timeAgo(server.last_seen_at)}</span>
                  <div className="md:text-right">
                    <AdminDeleteButton serverId={server.id} serverName={server.name} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

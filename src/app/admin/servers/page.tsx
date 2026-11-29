import { requireAdmin } from "@/lib/session";
import { isOnline, listAllServers } from "@/lib/servers";
import { timeAgo } from "@/lib/format";
import { AdminServersTable } from "@/components/admin-servers-table";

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
        <AdminServersTable
          servers={servers.map((server) => ({
            id: server.id,
            name: server.name,
            ownerName: server.owner_name,
            ownerEmail: server.owner_email,
            online: isOnline(server),
            keyPrefix: server.key_prefix,
            lastSeen: timeAgo(server.last_seen_at),
          }))}
        />
      </section>
    </div>
  );
}

import Link from "next/link";
import { ArrowUpRight, Database, Server, Shield, Users } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { countSamples, isOnline, listAllServers, listAllUsers } from "@/lib/servers";
import { formatDate, timeAgo } from "@/lib/format";
import { AdminRoleButton } from "@/components/admin-role-button";
import { AdminDeleteButton } from "@/components/admin-delete-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await requireAdmin();
  const users = await listAllUsers();
  const servers = await listAllServers();
  const online = servers.filter(isOnline).length;
  const sampleCount = await countSamples();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Instance</p>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-white">Admin</h1>
          <span className="badge border-accent/20 bg-accent/10 text-accent">
            <Shield className="h-3 w-3" /> Unlimited
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-400">
          Every account and every server on this ServAns instance.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Users" value={String(users.length)} />
        <Stat icon={Shield} label="Admins" value={String(users.filter((entry) => entry.role === "admin").length)} />
        <Stat icon={Server} label="Servers" value={`${servers.length} · ${online} online`} />
        <Stat icon={Database} label="Samples" value={sampleCount.toLocaleString("en-US")} />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">Users</h2>
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.4fr_1.2fr_0.6fr_0.7fr_0.9fr_1fr] gap-4 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
            <span>Name</span>
            <span>Email</span>
            <span>Role</span>
            <span>Servers</span>
            <span>Joined</span>
            <span className="text-right">Action</span>
          </div>
          {users.map((entry, index) => (
            <div
              key={entry.id}
              className={`grid gap-2 px-4 py-3 md:grid-cols-[1.4fr_1.2fr_0.6fr_0.7fr_0.9fr_1fr] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-white/[0.05]" : ""
              }`}
            >
              <span className="truncate text-sm text-ink-100">{entry.name}</span>
              <span className="truncate font-mono text-[11px] text-ink-400">{entry.email}</span>
              <span>
                <span
                  className={`badge ${
                    entry.role === "admin" ? "border-accent/20 bg-accent/10 text-accent" : ""
                  }`}
                >
                  {entry.role}
                </span>
              </span>
              <span className="font-mono text-xs text-ink-300">{entry.server_count}</span>
              <span className="text-xs text-ink-500">{formatDate(entry.created_at)}</span>
              <div className="md:text-right">
                <AdminRoleButton
                  userId={entry.id}
                  role={entry.role}
                  disabled={entry.id === user.id}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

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

      <p className="text-xs leading-5 text-ink-500">
        Admins can create unlimited servers and view every workspace. Add or remove addresses in
        <code className="kbd mx-1.5">ADMIN_EMAILS</code> to control automatic admin access on sign in.
      </p>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Server; label: string; value: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-xs text-ink-400">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="metric-value mt-3 text-xl">{value}</p>
    </div>
  );
}

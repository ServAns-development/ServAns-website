import Link from "next/link";
import { ArrowUpRight, Crown, Database, Server, Shield, Users } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { countSamples, isOnline, listAllServers, listAllUsers } from "@/lib/servers";
import { formatDate, timeAgo } from "@/lib/format";
import { AdminRoleButton } from "@/components/admin-role-button";
import { AdminPlanButton } from "@/components/admin-plan-button";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { AdminAnnouncementEditor } from "@/components/admin-announcement-editor";
import { AdminCreateUserForm } from "@/components/admin-create-user-form";
import { AdminResetPasswordButton } from "@/components/admin-reset-password-button";
import { CopyButton } from "@/components/copy-button";
import { getAnnouncement } from "@/lib/announcements";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await requireAdmin();
  const users = await listAllUsers();
  const servers = await listAllServers();
  const online = servers.filter(isOnline).length;
  const sampleCount = await countSamples();
  const announcement = await getAnnouncement();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Instance</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Admin</h1>
        <p className="mt-1 text-sm text-ink-400">
          Every account and every server on this ServAns instance.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat icon={Users} label="Users" value={String(users.length)} />
        <Stat icon={Crown} label="Premium" value={String(users.filter((entry) => entry.plan === "premium").length)} />
        <Stat icon={Shield} label="Staff" value={String(users.filter((entry) => entry.role === "admin").length)} />
        <Stat icon={Server} label="Servers" value={`${servers.length} · ${online} online`} />
        <Stat icon={Database} label="Samples" value={sampleCount.toLocaleString("en-US")} />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Announcement</h2>
          <p className="text-[11px] text-ink-500">
            One banner at a time. Users can dismiss it; it reappears occasionally until replaced.
          </p>
        </div>
        <AdminAnnouncementEditor initial={announcement} />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Create account</h2>
          <p className="text-[11px] text-ink-500">
            Add an account directly. The owner can sign in with this email and password.
          </p>
        </div>
        <AdminCreateUserForm />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">
            Accounts <span className="ml-1 font-mono text-xs text-ink-500">{users.length}</span>
          </h2>
          {users.length > 0 && (
            <CopyButton
              value={users.map((entry) => entry.email).join(", ")}
              label="Copy emails"
              className="btn-secondary h-7 px-2.5 text-[11px]"
            />
          )}
        </div>
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.15fr_1.2fr_0.55fr_0.6fr_0.45fr_0.65fr_2fr] gap-4 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
            <span>Name</span>
            <span>Email</span>
            <span>Role</span>
            <span>Plan</span>
            <span>Servers</span>
            <span>Joined</span>
            <span className="text-right">Actions</span>
          </div>
          {users.map((entry, index) => (
            <div
              key={entry.id}
              className={`grid gap-2 px-4 py-3 md:grid-cols-[1.15fr_1.2fr_0.55fr_0.6fr_0.45fr_0.65fr_2fr] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-white/[0.05]" : ""
              }`}
            >
              <span className="truncate text-sm text-ink-100">{entry.name}</span>
              <a
                href={`mailto:${entry.email}`}
                title={entry.email}
                className="break-all font-mono text-[11px] text-ink-400 hover:text-white hover:underline"
              >
                {entry.email}
              </a>
              <span>
                <span
                  className={`badge ${
                    entry.role === "admin" ? "border-accent/20 bg-accent/10 text-accent" : ""
                  }`}
                >
                  {entry.role}
                </span>
              </span>
              <span>
                <span
                  className={`badge ${
                    entry.plan === "premium" ? "border-accent/20 bg-accent/10 text-accent" : ""
                  }`}
                >
                  {entry.plan === "premium" ? "Premium" : "Free"}
                </span>
              </span>
              <span className="font-mono text-xs text-ink-300">{entry.server_count}</span>
              <span className="text-xs text-ink-500">{formatDate(entry.created_at)}</span>
              <div className="flex flex-wrap items-start gap-1 md:justify-end">
                <AdminRoleButton
                  userId={entry.id}
                  role={entry.role}
                  disabled={entry.id === user.id}
                />
                {entry.id !== user.id && (
                  <AdminPlanButton userId={entry.id} plan={entry.plan} />
                )}
                <AdminResetPasswordButton
                  userId={entry.id}
                  name={entry.name}
                  email={entry.email}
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
        Staff can create accounts, view every email, reset passwords, manage roles and grant Premium
        (unlimited servers) from this page. Add or remove addresses in{" "}
        <code className="kbd mx-1.5">ADMIN_EMAILS</code> to control automatic staff access on sign in.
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

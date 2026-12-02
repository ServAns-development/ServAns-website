import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Crown,
  Database,
  Globe2,
  Link2,
  Megaphone,
  Server,
  Shield,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { listAllServers, listAllUsers, countSamples, isOnline } from "@/lib/servers";
import { listDiscordConnections } from "@/lib/connections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminPage() {
  await requireAdmin();
  const users = await listAllUsers();
  const servers = await listAllServers();
  const online = servers.filter(isOnline).length;
  const sampleCount = await countSamples();
  const discordConnections = await listDiscordConnections();
  const now = Date.now();
  const premiumCount = users.filter(
    (entry) =>
      entry.plan === "premium" && (entry.premium_until === 0 || entry.premium_until > now),
  ).length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Instance</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Admin</h1>
        <p className="mt-1 text-sm text-ink-400">
          Every account and every server on this ServAns instance.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Stat icon={Users} label="Users" value={String(users.length)} />
        <Stat icon={Crown} label="Premium" value={String(premiumCount)} />
        <Stat icon={Shield} label="Staff" value={String(users.filter((entry) => entry.role === "admin").length)} />
        <Stat icon={Server} label="Servers" value={`${servers.length} · ${online} online`} />
        <Stat icon={Database} label="Samples" value={sampleCount.toLocaleString("en-US")} />
        <Stat icon={Link2} label="Discord" value={String(discordConnections.length)} />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">Manage</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AdminCard
            href="/admin/accounts"
            icon={Users}
            title="Accounts"
            text="Create accounts, edit names and emails, reset passwords and manage plans."
          />
          <AdminCard
            href="/admin/servers"
            icon={Server}
            title="Servers"
            text="Inspect every server, rotate keys, reassign owners and view samples."
          />
          <AdminCard
            href="/admin/network"
            icon={Globe2}
            title="Network origins"
            text="Countries, IPs and per-server player origins across the instance."
          />
          <AdminCard
            href="/admin/connections"
            icon={Link2}
            title="Connections"
            text="See linked Discord identities and force-unlink an account."
          />
          <AdminCard
            href="/admin/announcements"
            icon={Megaphone}
            title="Announcements"
            text="Publish one banner for the landing page, dashboard or both."
          />
          <AdminCard
            href="/admin/usage"
            icon={Activity}
            title="Usage & health"
            text="Sample volume, growth, stale servers and database storage."
          />
        </div>
      </section>

      <p className="text-xs leading-5 text-ink-500">
        Staff can create accounts, view every email, edit account details, reset passwords, manage roles
        and grant Premium or timed trials from this section. Add or remove addresses in{" "}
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

function AdminCard({
  href,
  icon: Icon,
  title,
  text,
}: {
  href: string;
  icon: typeof Server;
  title: string;
  text: string;
}) {
  return (
    <Link href={href} className="card card-hover group flex items-start gap-3 p-4">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.04]">
        <Icon className="h-4 w-4 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-white">{title}</p>
          <ArrowRight className="h-3.5 w-3.5 text-ink-600 transition-colors group-hover:text-white" />
        </div>
        <p className="mt-0.5 text-xs leading-5 text-ink-500">{text}</p>
      </div>
    </Link>
  );
}

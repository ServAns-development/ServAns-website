import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ClipboardList,
  Crown,
  Database,
  Globe2,
  Link2,
  Megaphone,
  Network,
  Server,
  Shield,
  Users,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { listAllServers, listAllUsers, countSamples, isOnline } from "@/lib/servers";
import { listAllNetworks } from "@/lib/networks";
import { listDiscordConnections } from "@/lib/connections";
import { getTranslator } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await requireAdmin();
  const { t } = await getTranslator();
  const users = await listAllUsers();
  const [servers, networks, sampleCount] = await Promise.all([
    listAllServers(),
    listAllNetworks(),
    countSamples(),
  ]);
  const online = servers.filter(isOnline).length;
  const proxiesOnline = networks.filter(
    (network) => network.active && network.proxy_online,
  ).length;
  const discordConnections = await listDiscordConnections();
  const now = Date.now();
  const premiumCount = users.filter(
    (entry) =>
      entry.plan === "premium" && (entry.premium_until === 0 || entry.premium_until > now),
  ).length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
          {t("admin.overview.eyebrow")}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">
          {t("admin.overview.title")}
        </h1>
        <p className="mt-1 text-sm text-ink-400">{t("admin.overview.subtitle")}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <Stat icon={Users} label={t("admin.overview.users")} value={String(users.length)} />
        <Stat icon={Crown} label={t("admin.overview.premium")} value={String(premiumCount)} />
        <Stat
          icon={Shield}
          label={t("admin.overview.staff")}
          value={String(users.filter((entry) => entry.role === "admin").length)}
        />
        <Stat
          icon={Link2}
          label={t("admin.overview.discord")}
          value={String(discordConnections.length)}
        />
        <Stat
          icon={Server}
          label={t("admin.overview.servers")}
          value={t("admin.overview.serversValue", { total: servers.length, online })}
        />
        <Stat
          icon={Network}
          label={t("admin.overview.networks")}
          value={t("admin.overview.networksValue", {
            total: networks.length,
            online: proxiesOnline,
          })}
        />
        <Stat
          icon={Database}
          label={t("admin.overview.samples")}
          value={sampleCount.toLocaleString("en-US")}
        />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">{t("admin.overview.manage")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AdminCard
            href="/admin/accounts"
            icon={Users}
            title={t("admin.overview.accountsTitle")}
            text={t("admin.overview.accountsText")}
          />
          <AdminCard
            href="/admin/servers"
            icon={Server}
            title={t("admin.overview.serversTitle")}
            text={t("admin.overview.serversText")}
          />
          <AdminCard
            href="/admin/servers#networks"
            icon={Network}
            title={t("admin.overview.networksTitle")}
            text={t("admin.overview.networksText")}
          />
          <AdminCard
            href="/admin/network"
            icon={Globe2}
            title={t("admin.overview.networkTitle")}
            text={t("admin.overview.networkText")}
          />
          <AdminCard
            href="/admin/connections"
            icon={Link2}
            title={t("admin.overview.connectionsTitle")}
            text={t("admin.overview.connectionsText")}
          />
          <AdminCard
            href="/admin/applications"
            icon={ClipboardList}
            title={t("admin.overview.applicationsTitle")}
            text={t("admin.overview.applicationsText")}
          />
          <AdminCard
            href="/admin/announcements"
            icon={Megaphone}
            title={t("admin.overview.announcementsTitle")}
            text={t("admin.overview.announcementsText")}
          />
          <AdminCard
            href="/admin/usage"
            icon={Activity}
            title={t("admin.overview.usageTitle")}
            text={t("admin.overview.usageText")}
          />
          {user.owner && (
            <AdminCard
              href="/admin/finance"
              icon={Wallet}
              title={t("admin.overview.financeTitle")}
              text={t("admin.overview.financeText")}
            />
          )}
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
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
        <Icon className="h-4 w-4 text-fg" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-fg">{title}</p>
          <ArrowRight className="h-3.5 w-3.5 text-ink-600 transition-colors group-hover:text-fg" />
        </div>
        <p className="mt-0.5 text-xs leading-5 text-ink-500">{text}</p>
      </div>
    </Link>
  );
}

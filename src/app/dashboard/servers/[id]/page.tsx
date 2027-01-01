import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Clock,
  Cpu,
  Crown,
  Database,
  Gauge,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Network,
  Puzzle,
  Search,
  Settings,
  Share2,
  Users,
  Wifi,
} from "lucide-react";
import { findUserById, isAdmin, isPremium, requireUser } from "@/lib/session";
import { getServerForUser, isOnline } from "@/lib/servers";
import { getServerAlertView } from "@/lib/alerts";
import { getNetworkForUser } from "@/lib/networks";
import { getLagInsights } from "@/lib/lag-insights";
import { listAddonTabsForServer } from "@/lib/addons";
import { addonIcon } from "@/lib/addon-icons";
import {
  canViewSection,
  getServerAccess,
  landingSection,
  serverSectionPath,
} from "@/lib/server-access";
import { formatBytes, formatDateTime, formatInt, formatNumber, formatUptime, timeAgo } from "@/lib/format";
import { AutoRefresh } from "@/components/auto-refresh";
import { LagDetective } from "@/components/lag-detective";
import { ServerActions } from "@/components/server-actions";
import { ThemeLogo } from "@/components/theme-logo";
import { getAppUrl } from "@/lib/url";
import { DEFAULT_THEME_ACCENT, isHexColor } from "@/lib/theme";

export const dynamic = "force-dynamic";
export const metadata = { title: "Server" };

export default async function ServerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  if (!access) {
    notFound();
  }
  if (!canViewSection(access, "overview")) {
    redirect(serverSectionPath(server.id, landingSection(access)));
  }
  const canManage = access.canManage;
  const owner = await findUserById(server.user_id);
  const premium = isAdmin(owner) || isPremium(owner);

  const appUrl = await getAppUrl();
  // Networks are an admin-only preview for now; other owners do not see the link.
  const canSeeNetwork = isAdmin(user);
  const network =
    canSeeNetwork && server.network_id
      ? await getNetworkForUser(server.network_id, user)
      : null;
  const onlineNow = isOnline(server);
  const hasData = Boolean(server.last_seen_at);
  const ramPercent =
    server.last_ram_used && server.last_ram_max
      ? Math.min(100, (server.last_ram_used / server.last_ram_max) * 100)
      : null;
  const diskUsed = Number(server.last_disk_used) || 0;
  const diskTotal = Number(server.last_disk_total) || 0;
  const diskPercent = diskTotal > 0 ? Math.min(100, (diskUsed / diskTotal) * 100) : null;
  const showLagInsights =
    hasData && canViewSection(access, "history") && canViewSection(access, "worlds");
  const [alerts, lagReport, addonTabs] = await Promise.all([
    getServerAlertView(server),
    showLagInsights
      ? getLagInsights(server.id, { tpsThreshold: server.settings.alerts.tpsThreshold })
      : Promise.resolve(null),
    listAddonTabsForServer(server.id),
  ]);
  const visibleAddonTabs = addonTabs.filter((tab) =>
    tab.manageOnly ? canManage : canViewSection(access, tab.section),
  );
  const base = `/dashboard/servers/${server.id}`;
  const theme = server.settings.theme;
  const accent = isHexColor(theme.accentColor) ? theme.accentColor.trim() : DEFAULT_THEME_ACCENT;

  return (
    <div className="space-y-8">
      <AutoRefresh seconds={30} />

      <div>
        <Link
          href="/dashboard/servers"
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" /> Servers
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <ThemeLogo
              url={theme.logoUrl}
              accent={accent}
              label={theme.title}
              className="h-12 w-12"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    onlineNow ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" : "bg-ink-500"
                  }`}
                />
                <h1 className="text-2xl font-semibold tracking-tight text-fg">{server.name}</h1>
                <span className="badge">{onlineNow ? "Online" : "Offline"}</span>
              </div>
              <p className="mt-2 text-sm text-ink-400">
                <span style={{ color: accent }}>{theme.title}</span>
                <span className="mx-2 text-ink-600">·</span>
                {server.software ?? "Waiting for plugin"}
                {server.version ? ` ${server.version}` : ""}
                <span className="mx-2 text-ink-600">·</span>
                {onlineNow ? `Up ${formatUptime(server.last_uptime)}` : `Last seen ${timeAgo(server.last_seen_at)}`}
                <span className="mx-2 text-ink-600">·</span>
                {canManage ? (
                  <span className="font-mono text-xs">{server.key_prefix}…</span>
                ) : (
                  <span className="text-xs text-ink-400">Shared with you by the server owner</span>
                )}
              </p>
            </div>
          </div>
          {canManage && <ServerActions serverId={server.id} serverName={server.name} appUrl={appUrl} />}
        </div>
      </div>

      {access.shared && (
        <div className="flex items-start gap-3 rounded-lg border border-line/[0.08] bg-overlay/[0.02] px-4 py-3">
          <Share2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
          <p className="text-sm text-ink-300">
            This server was shared with you. You can view the sections you were given access to, but
            settings, keys and server management stay with the owner.
          </p>
        </div>
      )}

      {!hasData ? (
        <div className="card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line/10 bg-overlay/[0.04]">
              <Wifi className="h-5 w-5 text-fg" />
            </div>
            <div className="max-w-2xl">
              <h2 className="text-lg font-semibold tracking-tight text-fg">Waiting for the first sample</h2>
              <p className="mt-2 text-sm leading-6 text-ink-400">
                {canManage
                  ? "Add the key below to plugins/ServAns/config.yml and restart the server. Collection, retention and privacy settings live on this server's settings page and sync automatically."
                  : "The server has not sent a sample yet. Once the plugin reports in, the data you have access to will appear here."}
              </p>
              {canManage && (
                <>
                  <pre className="code-block mt-4 whitespace-pre">{`cloud:\n  enabled: true\n  url: '${appUrl}'\n  key: '${server.key_prefix}…'`}</pre>
                  <p className="mt-3 text-xs text-ink-500">
                    Lost the full key? Use <span className="text-ink-300">Rotate key</span> above to generate a new
                    one. Only its hash is stored on the dashboard.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7">
          <Metric
            icon={Users}
            label="Players"
            value={formatInt(server.last_players)}
            hint={server.max_players ? `of ${formatInt(server.max_players)}` : "online"}
          />
          <Metric
            icon={Gauge}
            label="TPS"
            value={formatNumber(server.last_tps1, 2)}
            hint={`${formatNumber(server.last_tps5, 2)} / ${formatNumber(server.last_tps15, 2)}`}
            warn={(server.last_tps1 ?? 20) < server.settings.alerts.tpsThreshold}
          />
          <Metric icon={Activity} label="MSPT" value={formatNumber(server.last_mspt, 1)} hint="avg tick" />
          <Metric
            icon={HardDrive}
            label="Memory"
            value={ramPercent === null ? "—" : `${formatNumber(ramPercent, 0)}%`}
            hint={`${formatBytes(server.last_ram_used)} / ${formatBytes(server.last_ram_max)}`}
          />
          <Metric
            icon={Cpu}
            label="CPU"
            value={server.last_cpu === null ? "—" : `${formatNumber(server.last_cpu, 0)}%`}
            hint="process load"
          />
          <Metric
            icon={Database}
            label="Disk"
            value={diskPercent === null ? "—" : `${formatNumber(diskPercent, 0)}%`}
            hint={
              diskTotal > 0 ? `${formatBytes(diskUsed)} / ${formatBytes(diskTotal)}` : "awaiting plugin"
            }
            warn={Boolean(
              server.settings.alerts.storageLimitGb > 0 &&
                diskUsed >= server.settings.alerts.storageLimitGb * 1024 * 1024 * 1024,
            )}
          />
          <Metric icon={Clock} label="Uptime" value={formatUptime(server.last_uptime)} hint="since last boot" />
        </div>
      )}

      {hasData && alerts.enabled && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink-200">Health &amp; alerts</h2>
            <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
              {alerts.discordConfigured ? (
                "Discord delivery is on · transitions are announced"
              ) : premium ? (
                "Add a Discord webhook in settings to get notified"
              ) : (
                <>
                  <Crown className="h-3 w-3 text-amber-400/90" /> Discord alerts are a Premium feature
                </>
              )}
            </p>
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            {alerts.alerts.map((alert) => (
              <div key={alert.kind} className="card flex items-start gap-3 p-4">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    alert.active
                      ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]"
                      : "bg-emerald-400"
                  }`}
                />
                <div className="min-w-0">
                  <p className={`text-sm font-medium ${alert.active ? "text-amber-200" : "text-ink-100"}`}>
                    {alert.label}
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-ink-500">{alert.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label="TPS below threshold"
              value={`${Math.round(alerts.tpsHealth.percentBelow * 100)}%`}
              hint={`${formatInt(alerts.tpsHealth.below)} of ${formatInt(alerts.tpsHealth.samples)} samples in 24h`}
            />
            <Stat
              label="Worst TPS (24h)"
              value={formatNumber(alerts.tpsHealth.worst, 2)}
              hint={`Average ${formatNumber(alerts.tpsHealth.average, 2)}`}
            />
            <Stat
              label="Restarts (7d)"
              value={formatInt(alerts.restarts.count)}
              hint={
                alerts.restarts.lastAt
                  ? `Last ${timeAgo(alerts.restarts.lastAt)}`
                  : "None recorded"
              }
            />
          </div>
        </section>
      )}

      {lagReport && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-ink-400" />
            <h2 className="text-sm font-medium text-ink-200">Lag detective</h2>
          </div>
          <LagDetective report={lagReport} />
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">Explore this server</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {canViewSection(access, "history") && (
            <QuickLink
              href={`${base}/history`}
              icon={Activity}
              title="History"
              text="TPS, players, memory, disk and MSPT over time."
            />
          )}
          {canViewSection(access, "worlds") && (
            <QuickLink
              href={`${base}/worlds`}
              icon={Layers}
              title="Worlds"
              text="Chunks, entities and players per world."
            />
          )}
          {canViewSection(access, "players") && (
            <QuickLink
              href={`${base}/players`}
              icon={Users}
              title="Players"
              text="Who is online, where they are and their ping."
            />
          )}
          {canViewSection(access, "geolocations") && (
            <QuickLink
              href={`${base}/geolocations`}
              icon={Globe}
              title="Geolocations"
              text="A world map and country leaderboard of player origins."
              locked={!premium}
            />
          )}
          {canViewSection(access, "plugins") && (
            <QuickLink
              href={`${base}/plugins`}
              icon={Puzzle}
              title="Plugins"
              text="The plugin snapshot reported by the server."
            />
          )}
          {visibleAddonTabs.map((tab) => (
            <QuickLink
              key={`addon-${tab.addonId}-${tab.id}`}
              href={`${base}/addons/${tab.addonId}/${tab.id}`}
              icon={addonIcon(tab.icon)}
              title={tab.title}
              text={tab.description || `${tab.addonName} addon tab`}
            />
          ))}
          {canManage && (
            <>
              <QuickLink
                href={`${base}/settings`}
                icon={Settings}
                title="Settings"
                text="Collection, history retention and privacy."
              />
              <QuickLink
                href={`${base}/access`}
                icon={Share2}
                title="Access"
                text="Invite other accounts and choose what they can see."
              />
            </>
          )}
          <QuickLink
            href="/dashboard/servers"
            icon={ArrowLeft}
            title="All servers"
            text="Go back to every server in your workspace."
          />
        </div>
      </section>

      {canManage && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-ink-400" />
            <h2 className="text-sm font-medium text-ink-200">Connection</h2>
          </div>
          <div className="card p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-400">Ingest endpoint</span>
              <span className="truncate font-mono text-xs text-ink-200">{appUrl}/api/ingest</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
              <span className="text-ink-400">Key</span>
              <span className="font-mono text-xs text-ink-200">{server.key_prefix}…</span>
            </div>
            {canSeeNetwork && server.network_id && (
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
                <span className="flex items-center gap-1.5 text-ink-400">
                  <Network className="h-3.5 w-3.5" /> Network
                </span>
                {network ? (
                  <Link
                    href={`/dashboard/networks/${network.id}`}
                    className="text-xs text-ink-200 hover:text-fg hover:underline"
                  >
                    {network.name}
                  </Link>
                ) : (
                  <span className="text-xs text-ink-400">Linked to a network</span>
                )}
              </div>
            )}
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
              <span className="text-ink-400">Created</span>
              <span className="text-xs text-ink-200">{formatDateTime(server.created_at)}</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/[0.06] pt-3">
              <span className="text-ink-400">Last sample</span>
              <span className="text-xs text-ink-200">{timeAgo(server.last_seen_at)}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  hint,
  warn = false,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  hint: string;
  warn?: boolean;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-500">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <p className={`metric-value mt-2.5 ${warn ? "text-amber-300" : ""}`}>{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card p-4">
      <p className="text-[10px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="metric-value mt-1.5 text-xl">{value}</p>
      <p className="mt-0.5 truncate text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  text,
  locked = false,
}: {
  href: string;
  icon: typeof Activity;
  title: string;
  text: string;
  locked?: boolean;
}) {
  return (
    <Link href={href} className="card card-hover group flex items-start gap-3 p-4">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
        <Icon className="h-4 w-4 text-fg" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-fg">{title}</p>
          {locked && (
            <Crown className="h-3.5 w-3.5 text-amber-400/90" aria-label="Premium feature">
              <title>Premium feature</title>
            </Crown>
          )}
          <ArrowRight className="h-3.5 w-3.5 text-ink-600 transition-colors group-hover:text-fg" />
        </div>
        <p className="mt-0.5 text-xs leading-5 text-ink-500">{text}</p>
      </div>
    </Link>
  );
}

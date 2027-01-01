"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState } from "react";
import {
  Activity,
  ChevronDown,
  ClipboardList,
  Crown,
  Download,
  Gauge,
  Globe,
  KeyRound,
  Layers,
  LayoutGrid,
  Link2,
  Map,
  Megaphone,
  Palette,
  Plus,
  Puzzle,
  Repeat,
  Server,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import type { ServerSection } from "@/lib/server-access";
import type { AddonTabSummary } from "@/lib/addons-shared";
import { addonIcon } from "@/lib/addon-icons";
import { settingsTabHref, type SettingsTabId } from "@/lib/settings-tabs";
import { AccountSwitcher, type AccountOption } from "./account-switcher";
import { Logo } from "./logo";
import { useSitePreferences } from "./site-preferences";

type SidebarUser = {
  name: string;
  email: string;
  role: string;
  plan: string;
  owner: boolean;
};

type SidebarServer = {
  id: string;
  name: string;
  permissions: ServerSection[];
  canManage: boolean;
  shared: boolean;
  /** True when the account that owns the server has Premium access. */
  premium: boolean;
};

const nav: Array<{
  href: string;
  labelKey: string;
  icon: typeof LayoutGrid;
  adminOnly?: boolean;
}> = [
  { href: "/dashboard", labelKey: "nav.overview", icon: LayoutGrid },
  { href: "/dashboard/servers", labelKey: "nav.servers", icon: Server },
];

const SERVER_TABS: Array<{
  segment: string;
  labelKey: string;
  icon: typeof LayoutGrid;
  section?: ServerSection;
  manageOnly?: boolean;
  premiumOnly?: boolean;
}> = [
  { segment: "", labelKey: "nav.serverTabs.overview", icon: LayoutGrid, section: "overview" },
  { segment: "history", labelKey: "nav.serverTabs.history", icon: Activity, section: "history" },
  { segment: "worlds", labelKey: "nav.serverTabs.worlds", icon: Layers, section: "worlds" },
  { segment: "players", labelKey: "nav.serverTabs.players", icon: Users, section: "players" },
  {
    segment: "geolocations",
    labelKey: "nav.serverTabs.geolocations",
    icon: Globe,
    section: "geolocations",
    premiumOnly: true,
  },
  { segment: "plugins", labelKey: "nav.serverTabs.plugins", icon: Puzzle, section: "plugins" },
  {
    segment: "settings",
    labelKey: "nav.serverTabs.settings",
    icon: Settings,
    manageOnly: true,
  },
  { segment: "access", labelKey: "nav.serverTabs.access", icon: Share2, manageOnly: true },
];

const PLAYER_SUBTABS: Array<{
  segment: string;
  labelKey: string;
  premiumOnly?: boolean;
}> = [
  { segment: "", labelKey: "nav.playerTabs.online" },
  { segment: "directory", labelKey: "nav.playerTabs.directory" },
  { segment: "growth", labelKey: "nav.playerTabs.growth" },
  { segment: "retention", labelKey: "nav.playerTabs.retention" },
  { segment: "alts", labelKey: "nav.playerTabs.alts", premiumOnly: true },
];

function visibleServerTabs(server: SidebarServer) {
  return SERVER_TABS.filter((tab) => {
    if (tab.manageOnly) {
      return server.canManage;
    }
    return !tab.section || server.permissions.includes(tab.section);
  });
}

const SETTINGS_TABS: Array<{
  tab: SettingsTabId;
  labelKey: string;
  icon: typeof LayoutGrid;
}> = [
  { tab: "design", labelKey: "dashboard.settings.tabs.design", icon: Palette },
  { tab: "profile", labelKey: "dashboard.settings.tabs.profile", icon: UserRound },
  { tab: "security", labelKey: "dashboard.settings.tabs.security", icon: KeyRound },
  { tab: "connections", labelKey: "dashboard.settings.tabs.connections", icon: Link2 },
  { tab: "account", labelKey: "dashboard.settings.tabs.account", icon: ShieldCheck },
];

function isSettingsRoute(pathname: string) {
  return pathname === "/dashboard/settings" || pathname.startsWith("/dashboard/settings/");
}

const ADMIN_TABS: Array<{
  href: string;
  labelKey: string;
  icon: typeof LayoutGrid;
  ownerOnly?: boolean;
}> = [
  { href: "/admin", labelKey: "nav.adminTabs.overview", icon: LayoutGrid },
  { href: "/admin/accounts", labelKey: "nav.adminTabs.accounts", icon: Users },
  { href: "/admin/servers", labelKey: "nav.adminTabs.servers", icon: Server },
  { href: "/admin/network", labelKey: "nav.adminTabs.locations", icon: Globe },
  { href: "/admin/connections", labelKey: "nav.adminTabs.connections", icon: Link2 },
  { href: "/admin/applications", labelKey: "nav.adminTabs.applications", icon: ClipboardList },
  { href: "/admin/roadmap", labelKey: "nav.adminTabs.roadmap", icon: Map },
  { href: "/admin/announcements", labelKey: "nav.adminTabs.announcements", icon: Megaphone },
  { href: "/admin/usage", labelKey: "nav.adminTabs.usage", icon: Activity },
  { href: "/admin/finance", labelKey: "nav.adminTabs.finance", icon: Wallet, ownerOnly: true },
];

function serverBase(id: string) {
  return `/dashboard/servers/${id}`;
}

function serverTabHref(id: string, segment: string) {
  return segment ? `${serverBase(id)}/${segment}` : serverBase(id);
}

function findSelectedServer(servers: SidebarServer[], pathname: string) {
  return servers.find(
    (server) =>
      pathname === serverBase(server.id) || pathname.startsWith(`${serverBase(server.id)}/`),
  );
}

function visibleAddonTabs(
  server: SidebarServer,
  addonTabs: Record<string, AddonTabSummary[]>,
): AddonTabSummary[] {
  return (addonTabs[server.id] ?? []).filter((tab) =>
    tab.manageOnly ? server.canManage : server.permissions.includes(tab.section),
  );
}

function addonTabHref(serverId: string, tab: AddonTabSummary) {
  return `${serverBase(serverId)}/addons/${tab.addonId}/${tab.id}`;
}

function SubLink({
  href,
  label,
  icon: Icon,
  active,
  locked = false,
  expandable = false,
  expanded = false,
  onToggle,
}: {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  active: boolean;
  locked?: boolean;
  expandable?: boolean;
  expanded?: boolean;
  onToggle?: () => void;
}) {
  const { t } = useSitePreferences();
  return (
    <div
      className={`flex items-center rounded-md transition-colors ${
        active ? "bg-overlay/[0.07] text-fg" : "text-ink-400 hover:bg-overlay/[0.04] hover:text-fg"
      }`}
    >
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-[13px]">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{label}</span>
        {locked && (
          <Crown
            className="ml-auto h-3.5 w-3.5 shrink-0 text-amber-400/90"
            aria-label={t("nav.premiumFeature")}
          >
            <title>{t("nav.premiumFeature")}</title>
          </Crown>
        )}
      </Link>
      {expandable && (
        <button
          type="button"
          onClick={onToggle}
          aria-label={expanded ? t("nav.collapsePlayers") : t("nav.expandPlayers")}
          aria-expanded={expanded}
          className="mr-1 grid h-6 w-6 shrink-0 place-items-center rounded text-ink-500 hover:bg-overlay/10 hover:text-fg"
        >
          <ChevronDown
            className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      )}
    </div>
  );
}

export function DashboardSidebar({
  user,
  accounts,
  serverCount,
  limit,
  networkCount,
  networkLimit,
  servers,
  addonTabs,
}: {
  user: SidebarUser;
  accounts: AccountOption[];
  serverCount: number;
  limit: number | null;
  networkCount: number;
  networkLimit: number | null;
  servers: SidebarServer[];
  addonTabs: Record<string, AddonTabSummary[]>;
}) {
  const pathname = usePathname();
  const { t } = useSitePreferences();
  const isOwner = user.owner;
  const isAdmin = user.role === "admin" || user.owner;
  const isPremium = user.plan === "premium";
  const unlimited = isAdmin || isPremium;
  const selectedServer = findSelectedServer(servers, pathname);
  const adminActive = pathname === "/admin" || pathname.startsWith("/admin/");
  const settingsActive = isSettingsRoute(pathname);
  const [playersOpen, setPlayersOpen] = useState<boolean | null>(null);
  const playersBase = selectedServer ? serverTabHref(selectedServer.id, "players") : "";
  const onPlayersRoute = Boolean(
    selectedServer && (pathname === playersBase || pathname.startsWith(`${playersBase}/`)),
  );
  const playersExpanded = playersOpen ?? onPlayersRoute;
  const builtInServerTabs = selectedServer ? visibleServerTabs(selectedServer) : [];
  const dataServerTabs = builtInServerTabs.filter((tab) => !tab.manageOnly);
  const manageServerTabs = builtInServerTabs.filter((tab) => tab.manageOnly);
  const serverAddons = selectedServer ? visibleAddonTabs(selectedServer, addonTabs) : [];

  function active(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  }

  return (
    <aside className="sticky top-0 hidden h-screen flex-col border-r border-line/[0.07] bg-ink-950 px-3 py-4 md:flex">
      <div className="px-2 pb-5">
        <Logo href="/dashboard" />
      </div>

      <nav className="space-y-0.5">
        {nav.filter((item) => !item.adminOnly || isAdmin).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                active(item.href)
                  ? "bg-overlay/[0.07] text-fg"
                  : "text-ink-300 hover:bg-overlay/[0.04] hover:text-fg"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t(item.labelKey)}
            </Link>
          );
        })}

        {selectedServer && (
          <div className="ml-4 mt-1 space-y-0.5 border-l border-line/[0.07] pl-2">
            <p
              className="truncate px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-ink-500"
              title={selectedServer.name}
            >
              {selectedServer.name}
              {selectedServer.shared ? (
                <span className="text-ink-600"> · {t("nav.shared")}</span>
              ) : null}
            </p>
            {dataServerTabs.map((tab) => {
              const href = serverTabHref(selectedServer.id, tab.segment);
              const isActive = tab.segment === "" ? pathname === href : pathname.startsWith(href);
              const isPlayers = tab.segment === "players";
              return (
                <Fragment key={tab.segment || "overview"}>
                  <SubLink
                    href={href}
                    label={t(tab.labelKey)}
                    icon={tab.icon}
                    active={isActive}
                    locked={Boolean(tab.premiumOnly && !selectedServer.premium)}
                    expandable={isPlayers}
                    expanded={isPlayers && playersExpanded}
                    onToggle={() => setPlayersOpen(!playersExpanded)}
                  />
                  {isPlayers && playersExpanded && (
                    <div className="ml-3 space-y-0.5 border-l border-line/[0.06] pl-2">
                      {PLAYER_SUBTABS.map((sub) => {
                        const subHref = sub.segment ? `${href}/${sub.segment}` : href;
                        const subActive =
                          sub.segment === ""
                            ? pathname === subHref
                            : pathname.startsWith(subHref);
                        const SubIcon =
                          sub.segment === ""
                            ? Users
                            : sub.segment === "directory"
                              ? UserRound
                              : sub.segment === "growth"
                                ? TrendingUp
                                : sub.segment === "retention"
                                  ? Repeat
                                  : UserPlus;
                        return (
                          <SubLink
                            key={sub.segment || "online"}
                            href={subHref}
                            label={t(sub.labelKey)}
                            icon={SubIcon}
                            active={subActive}
                            locked={Boolean(sub.premiumOnly && !selectedServer.premium)}
                          />
                        );
                      })}
                    </div>
                  )}
                </Fragment>
              );
            })}
            {serverAddons.map((tab) => {
              const href = addonTabHref(selectedServer.id, tab);
              return (
                <SubLink
                  key={`addon-${tab.addonId}-${tab.id}`}
                  href={href}
                  label={tab.badge ? `${tab.title} · ${tab.badge}` : tab.title}
                  icon={addonIcon(tab.icon)}
                  active={pathname === href || pathname.startsWith(`${href}/`)}
                />
              );
            })}
            {manageServerTabs.map((tab) => {
              const href = serverTabHref(selectedServer.id, tab.segment);
              const isActive = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <SubLink
                  key={tab.segment}
                  href={href}
                  label={t(tab.labelKey)}
                  icon={tab.icon}
                  active={isActive}
                />
              );
            })}
          </div>
        )}

        {isAdmin && (
          <>
            <Link
              href="/admin"
              className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                adminActive
                  ? "bg-overlay/[0.07] text-fg"
                  : "text-ink-300 hover:bg-overlay/[0.04] hover:text-fg"
              }`}
            >
              <Shield className="h-4 w-4" />
              {t("nav.admin")}
            </Link>
            {adminActive && (
              <div className="ml-4 mt-1 space-y-0.5 border-l border-line/[0.07] pl-2">
                {ADMIN_TABS.filter((tab) => !tab.ownerOnly || isOwner).map((tab) => {
                  const isActive =
                    tab.href === "/admin"
                      ? pathname === tab.href
                      : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                  return (
                    <SubLink
                      key={tab.href}
                      href={tab.href}
                      label={t(tab.labelKey)}
                      icon={tab.icon}
                      active={isActive}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}

        <Link
          href="/dashboard/servers/new"
          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-ink-300 transition-colors hover:bg-overlay/[0.04] hover:text-fg"
        >
          <Plus className="h-4 w-4" />
          {t("nav.addServer")}
        </Link>

        <a
          href="/download/plugin"
          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-ink-300 transition-colors hover:bg-overlay/[0.04] hover:text-fg"
          title="Download the latest ServAns plugin jar"
        >
          <Download className="h-4 w-4" />
          {t("nav.downloadPlugin")}
        </a>
      </nav>

      <div className="mt-auto space-y-3">
        <Link
          href="/dashboard/settings"
          className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
            settingsActive
              ? "bg-overlay/[0.07] text-fg"
              : "text-ink-300 hover:bg-overlay/[0.04] hover:text-fg"
          }`}
        >
          <Settings className="h-4 w-4" />
          {t("nav.settings")}
        </Link>

        {settingsActive && (
          <div className="ml-4 space-y-0.5 border-l border-line/[0.07] pl-2">
            {SETTINGS_TABS.map((tab) => {
              const href = settingsTabHref(tab.tab);
              const isActive =
                tab.tab === "design"
                  ? pathname === href
                  : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <SubLink
                  key={tab.tab}
                  href={href}
                  label={t(tab.labelKey)}
                  icon={tab.icon}
                  active={isActive}
                />
              );
            })}
          </div>
        )}

        <div className="rounded-lg border border-line/[0.07] bg-overlay/[0.025] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-400">
            <Sparkles className="h-3.5 w-3.5" />
            {isOwner
              ? t("nav.plan.owner")
              : isAdmin
                ? t("nav.plan.staff")
                : isPremium
                  ? t("nav.plan.premium")
                  : t("nav.plan.free")}
          </div>
          <p className="mt-2 text-sm text-ink-200">
            {unlimited
              ? t("nav.plan.noCap")
              : t("nav.plan.serversUsed", { count: serverCount, limit: limit ?? 3 })}
          </p>
          {isAdmin && (
            <p className="mt-0.5 text-xs text-ink-400">
              {networkLimit === null
                ? t("nav.plan.unlimitedNetworks")
                : t("nav.plan.networksUsed", { count: networkCount, limit: networkLimit })}
            </p>
          )}
          {!unlimited && (
            <>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-overlay/10">
                <div
                  className="h-full rounded-full bg-fg"
                  style={{ width: `${Math.min(100, (serverCount / (limit ?? 3)) * 100)}%` }}
                />
              </div>
              <Link href="/upgrade" className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent hover:text-fg">
                <Crown className="h-3 w-3" /> {t("nav.plan.upgrade")}
              </Link>
            </>
          )}
          {isAdmin ? (
            <p className="mt-1 text-xs text-ink-400">{t("nav.plan.fullAccess")}</p>
          ) : isPremium ? (
            <p className="mt-1 text-xs text-ink-400">{t("nav.plan.unlimited")}</p>
          ) : null}
        </div>

        <AccountSwitcher accounts={accounts} />
      </div>
    </aside>
  );
}

export function MobileNav({
  role,
  plan,
  owner,
  servers,
  addonTabs,
}: {
  role: string;
  plan: string;
  owner: boolean;
  servers: SidebarServer[];
  addonTabs: Record<string, AddonTabSummary[]>;
}) {
  const pathname = usePathname();
  const { t } = useSitePreferences();
  const selectedServer = findSelectedServer(servers, pathname);
  const adminActive = pathname === "/admin" || pathname.startsWith("/admin/");
  const settingsActive = isSettingsRoute(pathname);
  const mobileTabs = selectedServer ? visibleServerTabs(selectedServer) : [];
  const mobileDataTabs = mobileTabs.filter((tab) => !tab.manageOnly);
  const mobileManageTabs = mobileTabs.filter((tab) => tab.manageOnly);
  const mobileAddons = selectedServer ? visibleAddonTabs(selectedServer, addonTabs) : [];
  const links = [
    { href: "/dashboard", labelKey: "nav.overview", icon: Gauge },
    { href: "/dashboard/servers", labelKey: "nav.servers", icon: Server },
    ...(role === "admin" || owner
      ? [{ href: "/admin", labelKey: "nav.admin", icon: Shield }]
      : []),
    ...(role !== "admin" && !owner && plan !== "premium"
      ? [{ href: "/upgrade", labelKey: "nav.upgrade", icon: Crown }]
      : []),
    { href: "/dashboard/servers/new", labelKey: "nav.add", icon: Plus },
    { href: "/download/plugin", labelKey: "nav.downloadPlugin", icon: Download },
  ];

  return (
    <div className="md:hidden">
      <nav className="flex items-center gap-1 overflow-x-auto border-b border-line/[0.07] px-3 py-2">
        {links.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
          const className = `flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
            isActive ? "bg-overlay/[0.08] text-fg" : "text-ink-300"
          }`;
          if (item.href === "/download/plugin") {
            return (
              <a key={item.href} href={item.href} className={className}>
                <Icon className="h-3.5 w-3.5" />
                {t(item.labelKey)}
              </a>
            );
          }
          return (
            <Link key={item.href} href={item.href} className={className}>
              <Icon className="h-3.5 w-3.5" />
              {t(item.labelKey)}
            </Link>
          );
        })}
      </nav>

      {selectedServer && (
        <nav className="flex items-center gap-1 overflow-x-auto border-b border-line/[0.07] px-3 py-2">
          {mobileDataTabs.map((tab) => {
            const href = serverTabHref(selectedServer.id, tab.segment);
            const isActive = tab.segment === "" ? pathname === href : pathname.startsWith(href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.segment || "overview"}
                href={href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                  isActive ? "bg-overlay/[0.08] text-fg" : "text-ink-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t(tab.labelKey)}
                {tab.premiumOnly && !selectedServer.premium && (
                  <Crown
                    className="h-3 w-3 text-amber-400/90"
                    aria-label={t("nav.premiumFeature")}
                  >
                    <title>{t("nav.premiumFeature")}</title>
                  </Crown>
                )}
              </Link>
            );
          })}
          {mobileAddons.map((tab) => {
            const href = addonTabHref(selectedServer.id, tab);
            const isActive = pathname === href || pathname.startsWith(`${href}/`);
            const Icon = addonIcon(tab.icon);
            return (
              <Link
                key={`addon-${tab.addonId}-${tab.id}`}
                href={href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                  isActive ? "bg-overlay/[0.08] text-fg" : "text-ink-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.title}
              </Link>
            );
          })}
          {mobileManageTabs.map((tab) => {
            const href = serverTabHref(selectedServer.id, tab.segment);
            const isActive = pathname === href || pathname.startsWith(`${href}/`);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.segment}
                href={href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                  isActive ? "bg-overlay/[0.08] text-fg" : "text-ink-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t(tab.labelKey)}
              </Link>
            );
          })}
        </nav>
      )}

      {selectedServer &&
        (pathname === serverTabHref(selectedServer.id, "players") ||
          pathname.startsWith(`${serverTabHref(selectedServer.id, "players")}/`)) && (
          <nav className="flex items-center gap-1 overflow-x-auto border-b border-line/[0.07] px-3 py-2 pl-6">
            {PLAYER_SUBTABS.map((sub) => {
              const base = serverTabHref(selectedServer.id, "players");
              const href = sub.segment ? `${base}/${sub.segment}` : base;
              const isActive =
                sub.segment === "" ? pathname === href : pathname.startsWith(href);
              return (
                <Link
                  key={sub.segment || "online"}
                  href={href}
                  className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] ${
                    isActive ? "bg-overlay/[0.08] text-fg" : "text-ink-400"
                  }`}
                >
                  {t(sub.labelKey)}
                  {sub.premiumOnly && !selectedServer.premium && (
                    <Crown
                      className="h-3 w-3 text-amber-400/90"
                      aria-label={t("nav.premiumFeature")}
                    >
                      <title>{t("nav.premiumFeature")}</title>
                    </Crown>
                  )}
                </Link>
              );
            })}
          </nav>
        )}

      {adminActive && (
        <nav className="flex items-center gap-1 overflow-x-auto border-b border-line/[0.07] px-3 py-2">
          {ADMIN_TABS.filter((tab) => !tab.ownerOnly || owner).map((tab) => {
            const isActive =
              tab.href === "/admin"
                ? pathname === tab.href
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                  isActive ? "bg-overlay/[0.08] text-fg" : "text-ink-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t(tab.labelKey)}
              </Link>
            );
          })}
        </nav>
      )}

      {settingsActive && (
        <nav className="flex items-center gap-1 overflow-x-auto border-b border-line/[0.07] px-3 py-2">
          {SETTINGS_TABS.map((tab) => {
            const href = settingsTabHref(tab.tab);
            const isActive =
              tab.tab === "design"
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.tab}
                href={href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                  isActive ? "bg-overlay/[0.08] text-fg" : "text-ink-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t(tab.labelKey)}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

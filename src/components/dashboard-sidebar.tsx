"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState } from "react";
import {
  Activity,
  ChevronDown,
  Crown,
  Gauge,
  Globe,
  Layers,
  LayoutGrid,
  Link2,
  Megaphone,
  Network,
  Plus,
  Puzzle,
  Repeat,
  Server,
  Settings,
  Share2,
  Shield,
  Sparkles,
  TrendingUp,
  UserPlus,
  UserRound,
  Users,
} from "lucide-react";
import type { ServerSection } from "@/lib/server-access";
import { AccountSwitcher, type AccountOption } from "./account-switcher";
import { Logo } from "./logo";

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

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/dashboard/servers", label: "Servers", icon: Server },
];

const SERVER_TABS: Array<{
  segment: string;
  label: string;
  icon: typeof LayoutGrid;
  section?: ServerSection;
  manageOnly?: boolean;
  premiumOnly?: boolean;
}> = [
  { segment: "", label: "Overview", icon: LayoutGrid, section: "overview" },
  { segment: "history", label: "History", icon: Activity, section: "history" },
  { segment: "worlds", label: "Worlds", icon: Layers, section: "worlds" },
  { segment: "players", label: "Players", icon: Users, section: "players" },
  {
    segment: "geolocations",
    label: "Geolocations",
    icon: Globe,
    section: "geolocations",
    premiumOnly: true,
  },
  { segment: "plugins", label: "Plugins", icon: Puzzle, section: "plugins" },
  { segment: "settings", label: "Settings", icon: Settings, manageOnly: true },
  { segment: "access", label: "Access", icon: Share2, manageOnly: true },
];

const PLAYER_SUBTABS: Array<{
  segment: string;
  label: string;
  premiumOnly?: boolean;
}> = [
  { segment: "", label: "Online" },
  { segment: "directory", label: "All players" },
  { segment: "growth", label: "Growth" },
  { segment: "retention", label: "Retention" },
  { segment: "alts", label: "Alt accounts", premiumOnly: true },
];

function visibleServerTabs(server: SidebarServer) {
  return SERVER_TABS.filter((tab) => {
    if (tab.manageOnly) {
      return server.canManage;
    }
    return !tab.section || server.permissions.includes(tab.section);
  });
}

const ADMIN_TABS = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/accounts", label: "Accounts", icon: Users },
  { href: "/admin/servers", label: "Servers", icon: Server },
  { href: "/admin/network", label: "Network", icon: Network },
  { href: "/admin/connections", label: "Connections", icon: Link2 },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { href: "/admin/usage", label: "Usage & health", icon: Activity },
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
  return (
    <div
      className={`flex items-center rounded-md transition-colors ${
        active ? "bg-white/[0.07] text-white" : "text-ink-400 hover:bg-white/[0.04] hover:text-white"
      }`}
    >
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-[13px]">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{label}</span>
        {locked && (
          <Crown
            className="ml-auto h-3.5 w-3.5 shrink-0 text-amber-400/90"
            aria-label="Premium feature"
          >
            <title>Premium feature</title>
          </Crown>
        )}
      </Link>
      {expandable && (
        <button
          type="button"
          onClick={onToggle}
          aria-label={expanded ? "Collapse player views" : "Expand player views"}
          aria-expanded={expanded}
          className="mr-1 grid h-6 w-6 shrink-0 place-items-center rounded text-ink-500 hover:bg-white/10 hover:text-white"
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
  servers,
}: {
  user: SidebarUser;
  accounts: AccountOption[];
  serverCount: number;
  limit: number | null;
  servers: SidebarServer[];
}) {
  const pathname = usePathname();
  const isOwner = user.owner;
  const isAdmin = user.role === "admin";
  const isPremium = user.plan === "premium";
  const unlimited = isAdmin || isPremium;
  const selectedServer = findSelectedServer(servers, pathname);
  const adminActive = pathname === "/admin" || pathname.startsWith("/admin/");
  const [playersOpen, setPlayersOpen] = useState<boolean | null>(null);
  const playersBase = selectedServer ? serverTabHref(selectedServer.id, "players") : "";
  const onPlayersRoute = Boolean(
    selectedServer && (pathname === playersBase || pathname.startsWith(`${playersBase}/`)),
  );
  const playersExpanded = playersOpen ?? onPlayersRoute;

  function active(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  }

  return (
    <aside className="sticky top-0 hidden h-screen flex-col border-r border-white/[0.07] bg-ink-950 px-3 py-4 md:flex">
      <div className="px-2 pb-5">
        <Logo href="/dashboard" />
      </div>

      <nav className="space-y-0.5">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                active(item.href)
                  ? "bg-white/[0.07] text-white"
                  : "text-ink-300 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        {selectedServer && (
          <div className="ml-4 mt-1 space-y-0.5 border-l border-white/[0.07] pl-2">
            <p
              className="truncate px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-ink-500"
              title={selectedServer.name}
            >
              {selectedServer.name}
              {selectedServer.shared ? <span className="text-ink-600"> · Shared</span> : null}
            </p>
            {visibleServerTabs(selectedServer).map((tab) => {
              const href = serverTabHref(selectedServer.id, tab.segment);
              const isActive = tab.segment === "" ? pathname === href : pathname.startsWith(href);
              const isPlayers = tab.segment === "players";
              return (
                <Fragment key={tab.segment || "overview"}>
                  <SubLink
                    href={href}
                    label={tab.label}
                    icon={tab.icon}
                    active={isActive}
                    locked={Boolean(tab.premiumOnly && !selectedServer.premium)}
                    expandable={isPlayers}
                    expanded={isPlayers && playersExpanded}
                    onToggle={() => setPlayersOpen(!playersExpanded)}
                  />
                  {isPlayers && playersExpanded && (
                    <div className="ml-3 space-y-0.5 border-l border-white/[0.06] pl-2">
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
                            label={sub.label}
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
          </div>
        )}

        {isAdmin && (
          <>
            <Link
              href="/admin"
              className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
                adminActive
                  ? "bg-white/[0.07] text-white"
                  : "text-ink-300 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Shield className="h-4 w-4" />
              Admin
            </Link>
            {adminActive && (
              <div className="ml-4 mt-1 space-y-0.5 border-l border-white/[0.07] pl-2">
                {ADMIN_TABS.map((tab) => {
                  const isActive = tab.href === "/admin" ? pathname === tab.href : pathname.startsWith(tab.href);
                  return (
                    <SubLink
                      key={tab.href}
                      href={tab.href}
                      label={tab.label}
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
          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-ink-300 transition-colors hover:bg-white/[0.04] hover:text-white"
        >
          <Plus className="h-4 w-4" />
          Add server
        </Link>
      </nav>

      <div className="mt-auto space-y-3">
        <Link
          href="/dashboard/settings"
          className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
            pathname === "/dashboard/settings"
              ? "bg-white/[0.07] text-white"
              : "text-ink-300 hover:bg-white/[0.04] hover:text-white"
          }`}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>

        <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-400">
            <Sparkles className="h-3.5 w-3.5" />
            {isOwner ? "Owner access" : isAdmin ? "Staff access" : isPremium ? "Premium plan" : "Free plan"}
          </div>
          <p className="mt-2 text-sm text-ink-200">
            {unlimited ? "No server cap" : `${serverCount} of ${limit ?? 3} servers used`}
          </p>
          {!unlimited && (
            <>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-white"
                  style={{ width: `${Math.min(100, (serverCount / (limit ?? 3)) * 100)}%` }}
                />
              </div>
              <Link href="/upgrade" className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent hover:text-white">
                <Crown className="h-3 w-3" /> Upgrade to Premium
              </Link>
            </>
          )}
          {isAdmin ? (
            <p className="mt-1 text-xs text-ink-400">Full access to every server.</p>
          ) : isPremium ? (
            <p className="mt-1 text-xs text-ink-400">Unlimited servers.</p>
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
  servers,
}: {
  role: string;
  plan: string;
  servers: SidebarServer[];
}) {
  const pathname = usePathname();
  const selectedServer = findSelectedServer(servers, pathname);
  const adminActive = pathname === "/admin" || pathname.startsWith("/admin/");
  const links = [
    { href: "/dashboard", label: "Overview", icon: Gauge },
    { href: "/dashboard/servers", label: "Servers", icon: Server },
    ...(role === "admin" ? [{ href: "/admin", label: "Admin", icon: Shield }] : []),
    ...(role !== "admin" && plan !== "premium"
      ? [{ href: "/upgrade", label: "Upgrade", icon: Crown }]
      : []),
    { href: "/dashboard/servers/new", label: "Add", icon: Plus },
  ];

  return (
    <div className="md:hidden">
      <nav className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.07] px-3 py-2">
        {links.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                isActive ? "bg-white/[0.08] text-white" : "text-ink-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {selectedServer && (
        <nav className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.07] px-3 py-2">
          {visibleServerTabs(selectedServer).map((tab) => {
            const href = serverTabHref(selectedServer.id, tab.segment);
            const isActive = tab.segment === "" ? pathname === href : pathname.startsWith(href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.segment || "overview"}
                href={href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                  isActive ? "bg-white/[0.08] text-white" : "text-ink-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
                {tab.premiumOnly && !selectedServer.premium && (
                  <Crown className="h-3 w-3 text-amber-400/90" aria-label="Premium feature">
                    <title>Premium feature</title>
                  </Crown>
                )}
              </Link>
            );
          })}
        </nav>
      )}

      {selectedServer &&
        (pathname === serverTabHref(selectedServer.id, "players") ||
          pathname.startsWith(`${serverTabHref(selectedServer.id, "players")}/`)) && (
          <nav className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.07] px-3 py-2 pl-6">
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
                    isActive ? "bg-white/[0.08] text-white" : "text-ink-400"
                  }`}
                >
                  {sub.label}
                  {sub.premiumOnly && !selectedServer.premium && (
                    <Crown className="h-3 w-3 text-amber-400/90" aria-label="Premium feature">
                      <title>Premium feature</title>
                    </Crown>
                  )}
                </Link>
              );
            })}
          </nav>
        )}

      {adminActive && (
        <nav className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.07] px-3 py-2">
          {ADMIN_TABS.map((tab) => {
            const isActive = tab.href === "/admin" ? pathname === tab.href : pathname.startsWith(tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs ${
                  isActive ? "bg-white/[0.08] text-white" : "text-ink-300"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

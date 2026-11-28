"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, Gauge, LayoutGrid, Plus, Server, Shield, Sparkles } from "lucide-react";
import { Logo } from "./logo";
import { LogoutButton } from "./logout-button";

type SidebarUser = {
  name: string;
  email: string;
  role: string;
  plan: string;
};

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/dashboard/servers", label: "Servers", icon: Server },
];

export function DashboardSidebar({
  user,
  serverCount,
  limit,
}: {
  user: SidebarUser;
  serverCount: number;
  limit: number | null;
}) {
  const pathname = usePathname();
  const isAdmin = user.role === "admin";
  const isPremium = user.plan === "premium";
  const unlimited = isAdmin || isPremium;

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

        {isAdmin && (
          <Link
            href="/admin"
            className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors ${
              pathname.startsWith("/admin")
                ? "bg-white/[0.07] text-white"
                : "text-ink-300 hover:bg-white/[0.04] hover:text-white"
            }`}
          >
            <Shield className="h-4 w-4" />
            Admin
          </Link>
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
        <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-400">
            <Sparkles className="h-3.5 w-3.5" />
            {isAdmin ? "Staff access" : isPremium ? "Premium plan" : "Free plan"}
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
          {isAdmin && (
            <p className="mt-1 text-xs text-ink-400">Full access to every server.</p>
          )}
          {isPremium && (
            <p className="mt-1 text-xs text-ink-400">Unlimited servers.</p>
          )}
        </div>

        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-ink-800 text-xs font-semibold text-white">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-white">{user.name}</p>
            <p className="truncate text-[11px] text-ink-500">{user.email}</p>
          </div>
          <LogoutButton compact />
        </div>
      </div>
    </aside>
  );
}

export function MobileNav({ role, plan }: { role: string; plan: string }) {
  const pathname = usePathname();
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
    <nav className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.07] px-3 py-2 md:hidden">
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
  );
}

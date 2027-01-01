import Link from "next/link";
import { accessForServer, listAccessibleServers } from "@/lib/servers";
import { isAdmin, isPremium, networkLimit, premiumStatusForUsers, requireUser, serverLimit } from "@/lib/session";
import { listOwnedNetworks } from "@/lib/networks";
import { listAddonTabSummariesForServers } from "@/lib/addons";
import { listSwitchableAccounts, toAccountOptions } from "@/lib/accounts";
import { announcementFor, getAnnouncement } from "@/lib/announcements";
import { Settings } from "lucide-react";
import { getTranslator } from "@/lib/i18n-server";
import { AccountSwitcher } from "./account-switcher";
import { AnnouncementBanner } from "./announcement-banner";
import { Copyright } from "./copyright";
import { DashboardSidebar, MobileNav } from "./dashboard-sidebar";
import { Logo } from "./logo";

export async function DashboardShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { t } = await getTranslator();
  const accounts = toAccountOptions(await listSwitchableAccounts(user));
  const allServers = await listAccessibleServers(user);
  const ownerPremium = await premiumStatusForUsers(allServers.map((server) => server.user_id));
  const servers = allServers.map((server) => {
    const access = accessForServer(server, user);
    return {
      id: server.id,
      name: server.name,
      permissions: access?.permissions ?? [],
      canManage: access?.canManage ?? false,
      shared: access?.shared ?? false,
      premium: ownerPremium.get(server.user_id) ?? false,
    };
  });
  // Addon tabs declared by third-party plugins become extra server tabs.
  const addonTabs = await listAddonTabSummariesForServers(allServers.map((server) => server.id));
  const count = allServers.filter((server) => server.user_id === user.id).length;
  // Networks are an admin-only preview for now; skip the lookup for everyone else.
  const canUseNetworks = isAdmin(user);
  const ownedNetworks = canUseNetworks ? await listOwnedNetworks(user.id) : [];
  const premium = isPremium(user);
  const plan = premium ? "premium" : "free";
  const limit = isAdmin(user) || premium ? null : serverLimit(user);
  const networkLimitValue = networkLimit(user);
  const maxNetworks = Number.isFinite(networkLimitValue) ? networkLimitValue : null;
  const announcement = announcementFor(await getAnnouncement(), "dashboard");

  return (
    <div className="min-h-screen bg-canvas md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <DashboardSidebar
        user={{ ...user, plan }}
        accounts={accounts}
        serverCount={count}
        limit={limit}
        networkCount={ownedNetworks.length}
        networkLimit={canUseNetworks ? maxNetworks : null}
        servers={servers}
        addonTabs={addonTabs}
      />
      <div className="min-w-0">
        <div className="flex items-center justify-between border-b border-line/[0.07] px-4 py-3 md:hidden">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1">
            <AccountSwitcher accounts={accounts} compact />
            <Link
              href="/dashboard/settings"
              aria-label={t("nav.settings")}
              className="grid h-8 w-8 place-items-center rounded-md text-ink-400 transition-colors hover:bg-overlay/5 hover:text-fg"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <MobileNav
          role={user.role}
          plan={plan}
          owner={user.owner}
          servers={servers}
          addonTabs={addonTabs}
        />
        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          {announcement && (
            <div className="mb-5">
              <AnnouncementBanner announcement={announcement} />
            </div>
          )}
          {children}
          <Copyright className="mt-10 border-t border-line/[0.06] pt-5" />
        </main>
      </div>
    </div>
  );
}

import { countServers } from "@/lib/servers";
import { isAdmin, isPremium, requireUser, serverLimit } from "@/lib/session";
import { announcementFor, getAnnouncement } from "@/lib/announcements";
import { AnnouncementBanner } from "./announcement-banner";
import { DashboardSidebar, MobileNav } from "./dashboard-sidebar";
import { Logo } from "./logo";
import { LogoutButton } from "./logout-button";

export async function DashboardShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const count = await countServers(user.id);
  const limit = isAdmin(user) || isPremium(user) ? null : serverLimit(user);
  const announcement = announcementFor(await getAnnouncement(), "dashboard");

  return (
    <div className="min-h-screen bg-black md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <DashboardSidebar user={user} serverCount={count} limit={limit} />
      <div className="min-w-0">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 md:hidden">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1">
            <span className="max-w-[150px] truncate text-xs text-ink-400">{user.email}</span>
            <LogoutButton compact />
          </div>
        </div>
        <MobileNav role={user.role} plan={user.plan} />
        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          {announcement && (
            <div className="mb-5">
              <AnnouncementBanner announcement={announcement} />
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

import { requireAdmin } from "@/lib/session";
import { getAnnouncement } from "@/lib/announcements";
import { AdminAnnouncementEditor } from "@/components/admin-announcement-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Announcements" };

export default async function AdminAnnouncementsPage() {
  await requireAdmin();
  const announcement = await getAnnouncement();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Announcements</h1>
        <p className="mt-1 text-sm text-ink-400">
          Publish one banner for the landing page, the dashboard or both.
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Current announcement</h2>
          <p className="text-[11px] text-ink-500">
            Users can dismiss it; it reappears occasionally until replaced.
          </p>
        </div>
        <AdminAnnouncementEditor initial={announcement} />
      </section>
    </div>
  );
}

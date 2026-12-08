import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getApplication, listSubmissions } from "@/lib/applications";
import { AdminApplicationEditor } from "@/components/admin-application-editor";
import { AdminApplicationsReview } from "@/components/admin-applications-review";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit application" };

export default async function EditApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [application, submissions] = await Promise.all([
    getApplication(id),
    listSubmissions({ applicationId: id, limit: 500 }),
  ]);
  if (!application) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/applications"
          className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-fg"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Applications
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-fg">{application.title}</h1>
          <span
            className={`badge ${
              application.open
                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                : ""
            }`}
          >
            {application.open ? "Open" : "Closed"}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-400">
          {submissions.length} submission{submissions.length === 1 ? "" : "s"} ·{" "}
          {application.cooldownHours}h cooldown
        </p>
      </div>

      <AdminApplicationEditor initial={application} />

      <AdminApplicationsReview
        submissions={submissions}
        applications={[{ id: application.id, title: application.title }]}
      />
    </div>
  );
}

import { requireAdmin } from "@/lib/session";
import {
  getApplicationSettings,
  listApplications,
  listSubmissions,
} from "@/lib/applications";
import { AdminApplicationsPanel } from "@/components/admin-applications-panel";
import { AdminApplicationsReview } from "@/components/admin-applications-review";

export const dynamic = "force-dynamic";
export const metadata = { title: "Applications" };

export default async function AdminApplicationsPage() {
  await requireAdmin();
  const [settings, applications, submissions] = await Promise.all([
    getApplicationSettings(),
    listApplications(),
    listSubmissions({ limit: 500 }),
  ]);

  const cards = applications.map((application) => {
    const forApplication = submissions.filter(
      (submission) => submission.applicationId === application.id,
    );
    return {
      id: application.id,
      title: application.title,
      description: application.description,
      questionCount: application.questions.length,
      cooldownHours: application.cooldownHours,
      open: application.open,
      submissionCount: forApplication.length,
      pendingCount: forApplication.filter((submission) => submission.status === "pending").length,
    };
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Applications</h1>
        <p className="mt-1 text-sm text-ink-400">
          Manage the /apply forms, choose their questions and cooldowns, and review every submitted
          application.
        </p>
      </div>

      <AdminApplicationsPanel globalOpen={settings.open} applications={cards} />

      <AdminApplicationsReview
        submissions={submissions}
        applications={applications.map(({ id, title }) => ({ id, title }))}
      />
    </div>
  );
}

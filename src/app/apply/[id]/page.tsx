import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Clock, Link2, Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getConnections } from "@/lib/connections";
import {
  cooldownRemaining,
  getApplication,
  getApplicationSettings,
  getLatestSubmission,
} from "@/lib/applications";
import { formatDateTime } from "@/lib/format";
import { ApplicationForm } from "@/components/application-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Apply" };

export default async function ApplicationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/apply/${id}`)}`);
  }

  const [application, connections, settings] = await Promise.all([
    getApplication(id),
    getConnections(user.id),
    getApplicationSettings(),
  ]);
  if (!application) {
    notFound();
  }

  const latest = await getLatestSubmission(user.id, application.id);
  const remaining = cooldownRemaining(latest, application.cooldownHours);

  return (
    <div className="space-y-5">
      <Link href="/apply" className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-fg">
        <ArrowLeft className="h-3.5 w-3.5" />
        All applications
      </Link>

      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
          Application · {application.cooldownHours}h cooldown
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">{application.title}</h1>
        {application.description && (
          <p className="mt-1 text-sm leading-6 text-ink-400">{application.description}</p>
        )}
      </div>

      {!connections.discord ? (
        <div className="card border-amber-400/20 bg-amber-400/[0.04] p-5">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-amber-400/20 bg-amber-400/10 text-amber-300">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-medium text-fg">Link Discord to apply</h2>
              <p className="mt-1 text-xs leading-5 text-ink-400">
                Applications require a linked Discord account so staff can reach you during review.
              </p>
              <a
                href={`/api/connections/discord/start?next=${encodeURIComponent(`/apply/${application.id}`)}`}
                className="btn-primary mt-3 h-8 px-3 text-xs"
              >
                Connect Discord
              </a>
            </div>
          </div>
        </div>
      ) : !settings.open || !application.open ? (
        <div className="card border-line/10 bg-overlay/[0.03] p-6 text-center">
          <div className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-line/10 bg-overlay/[0.05] text-ink-400">
            <Lock className="h-4 w-4" />
          </div>
          <h2 className="mt-3 text-sm font-medium text-fg">This application is closed</h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
            You cannot submit this application right now. Check the applications page for anything
            else that is open.
          </p>
          <Link href="/apply" className="btn-secondary mt-4 h-8 px-3 text-xs">
            Back to applications
          </Link>
        </div>
      ) : remaining > 0 ? (
        <div className="card border-amber-400/20 bg-amber-400/[0.04] p-6 text-center">
          <div className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-amber-400/20 bg-amber-400/10 text-amber-300">
            <Clock className="h-4 w-4" />
          </div>
          <h2 className="mt-3 text-sm font-medium text-fg">Cooldown in progress</h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
            You can apply to this form again on {formatDateTime(Date.now() + remaining)}. The
            cooldown is {application.cooldownHours} hours between applications.
          </p>
          <Link href="/apply" className="btn-secondary mt-4 h-8 px-3 text-xs">
            Back to applications
          </Link>
        </div>
      ) : (
        <>
          {latest && (
            <p className="rounded-md border border-line/10 bg-overlay/[0.03] px-3 py-2 text-xs text-ink-400">
              {latest.status === "rejected"
                ? "Your previous application was not accepted. You can submit a new one below."
                : "Your previous application is still in review. Submitting again adds a new application."}
            </p>
          )}
          <ApplicationForm applicationId={application.id} questions={application.questions} />
        </>
      )}
    </div>
  );
}

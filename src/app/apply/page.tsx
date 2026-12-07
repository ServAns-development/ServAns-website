import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  Clock,
  Link2,
  Lock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getConnections } from "@/lib/connections";
import {
  cooldownRemaining,
  getApplicationSettings,
  listApplications,
  listSubmissions,
} from "@/lib/applications";
import { formatDuration } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Applications" };

export default async function ApplyPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent("/apply")}`);
  }

  const [connections, settings, applications, submissions] = await Promise.all([
    getConnections(user.id),
    getApplicationSettings(),
    listApplications(),
    listSubmissions({ userId: user.id, limit: 200 }),
  ]);

  // Submissions are newest first; keep the first one per application.
  const latestByApplication = new Map<string, (typeof submissions)[number]>();
  for (const submission of submissions) {
    if (!latestByApplication.has(submission.applicationId)) {
      latestByApplication.set(submission.applicationId, submission);
    }
  }
  const readyCount = applications.filter((application) => {
    const latest = latestByApplication.get(application.id) ?? null;
    return (
      settings.open &&
      application.open &&
      cooldownRemaining(latest, application.cooldownHours) === 0
    );
  }).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">ServAns</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Applications</h1>
        <p className="mt-1 text-sm text-ink-400">
          Choose an application to fill in. Your Discord account is attached automatically so staff
          can review it.
        </p>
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
                Applications require a ServAns account with a linked Discord identity. Connect it
                once from here or from your account settings.
              </p>
              <a
                href={`/api/connections/discord/start?next=${encodeURIComponent("/apply")}`}
                className="btn-primary mt-3 h-8 px-3 text-xs"
              >
                Connect Discord
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      ) : !settings.open ? (
        <div className="card border-line/10 bg-overlay/[0.03] p-6 text-center">
          <div className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-line/10 bg-overlay/[0.05] text-ink-400">
            <Lock className="h-4 w-4" />
          </div>
          <h2 className="mt-3 text-sm font-medium text-fg">Applications are closed</h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-ink-500">
            Staff are not accepting new applications right now. Check back later — any application
            you already submitted is still visible to staff.
          </p>
        </div>
      ) : applications.length === 0 ? (
        <div className="card grid min-h-[120px] place-items-center p-6 text-center">
          <div>
            <ClipboardList className="mx-auto h-5 w-5 text-ink-500" />
            <p className="mt-2 text-sm text-ink-300">No applications have been created yet.</p>
            <p className="mt-1 text-xs text-ink-500">Check back once staff publish one.</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-ink-500">
              {readyCount} of {applications.length} available to you right now
            </p>
            <p className="text-[11px] text-ink-500">
              {connections.discord.globalName ?? connections.discord.username}
              <span className="text-ink-600"> @{connections.discord.username}</span>
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {applications.map((application) => {
              const latest = latestByApplication.get(application.id) ?? null;
              const remaining = cooldownRemaining(latest, application.cooldownHours);
              const available = application.open && remaining === 0;

              return (
                <div
                  key={application.id}
                  className={`card flex flex-col p-5 ${
                    available ? "" : "border-line/[0.06] bg-overlay/[0.015]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
                      <ClipboardList className="h-4 w-4 text-ink-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-medium text-fg">{application.title}</h2>
                        {!application.open ? (
                          <span className="badge">Closed</span>
                        ) : remaining > 0 ? (
                          <span className="badge border-amber-500/20 bg-amber-500/10 text-amber-300">
                            <Clock className="h-3 w-3" /> Cooling down
                          </span>
                        ) : (
                          <span className="badge border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
                            Open
                          </span>
                        )}
                      </div>
                      {application.description && (
                        <p className="mt-1.5 text-xs leading-5 text-ink-500">
                          {application.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-md border border-line/[0.07] bg-overlay/[0.02] px-2.5 py-2">
                      <dt className="text-ink-500">Questions</dt>
                      <dd className="mt-0.5 text-ink-200">{application.questions.length}</dd>
                    </div>
                    <div className="rounded-md border border-line/[0.07] bg-overlay/[0.02] px-2.5 py-2">
                      <dt className="text-ink-500">Cooldown</dt>
                      <dd className="mt-0.5 text-ink-200">{application.cooldownHours}h</dd>
                    </div>
                  </dl>

                  {latest && (
                    <div className="mt-3 flex items-start gap-1.5 text-[11px] leading-4">
                      {latest.status === "pending" ? (
                        <>
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-sky-300" />
                          <span className="text-ink-400">
                            Submitted. Staff are reviewing it
                            {remaining > 0 ? ` — you can reapply in ${formatDuration(remaining)}.` : "."}
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-red-300" />
                          <span className="text-ink-400">
                            Last application was not accepted
                            {remaining > 0 ? ` — you can reapply in ${formatDuration(remaining)}.` : "."}
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  <div className="mt-auto pt-4">
                    {available ? (
                      <Link
                        href={`/apply/${application.id}`}
                        className="btn-primary h-8 w-full justify-center px-3 text-xs"
                      >
                        Start application
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <span className="flex h-8 w-full items-center justify-center rounded-md border border-line/10 text-xs text-ink-500">
                        {!application.open
                          ? "Not accepting applications"
                          : remaining > 0
                            ? `Available again in ${formatDuration(remaining)}`
                            : "Unavailable"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  ArrowRight,
  Server,
  ShieldCheck,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getServerInvite } from "@/lib/server-invites";
import { SERVER_SECTION_INFO } from "@/lib/server-access";
import { formatDateTime } from "@/lib/format";
import { BrandMark } from "@/components/brand-mark";
import { Copyright } from "@/components/copyright";
import { AcceptInvite } from "@/components/accept-invite";

export const dynamic = "force-dynamic";
export const metadata = { title: "Server invite" };

const errorCopy = {
  invalid: {
    title: "This invite link is not valid",
    text: "It may have been revoked, or the server it pointed to no longer exists.",
  },
  used: {
    title: "This invite link has already been used",
    text: "Invite links work once. Ask the server owner for a new one if you still need access.",
  },
  expired: {
    title: "This invite link has expired",
    text: "Invite links last for one day. Ask the server owner to create a new one.",
  },
} as const;

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [invite, user] = await Promise.all([getServerInvite(token), getCurrentUser()]);
  const next = `/invite/${encodeURIComponent(token)}`;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative w-full max-w-[460px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" className="mb-6 inline-flex items-center gap-2.5">
            <BrandMark className="h-9 w-9" />
            <span className="text-xl font-semibold tracking-tight text-white">ServAns</span>
          </Link>
        </div>

        <div className="card p-5 shadow-glow sm:p-6">
          {invite.status !== "ok" ? (
            <div className="text-center">
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-lg border border-amber-500/20 bg-amber-500/10">
                <AlertTriangle className="h-5 w-5 text-amber-300" />
              </div>
              <h1 className="mt-5 text-lg font-semibold tracking-tight text-white">
                {errorCopy[invite.status].title}
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-400">{errorCopy[invite.status].text}</p>
              <div className="mt-6 flex flex-col gap-2">
                <Link href={user ? "/dashboard" : "/login"} className="btn-primary w-full">
                  {user ? "Go to dashboard" : "Sign in"}
                </Link>
                <Link href="/" className="btn-ghost w-full">
                  Back to home
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-accent/20 bg-accent/10">
                  <Server className="h-5 w-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-500">
                    Server invite
                  </p>
                  <h1 className="truncate text-lg font-semibold tracking-tight text-white">
                    {invite.serverName}
                  </h1>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-ink-400">
                <span className="text-ink-200">{invite.inviterName}</span> invited you to view this
                server on ServAns.
              </p>

              <div className="mt-4 rounded-lg border border-white/[0.07] bg-white/[0.02] p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-ink-200">
                  <ShieldCheck className="h-3.5 w-3.5" /> What you can see
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  {invite.permissions.map((section) => (
                    <li key={section} className="flex items-start gap-2 text-sm text-ink-300">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent/80" />
                      {SERVER_SECTION_INFO[section].label}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 border-t border-white/[0.06] pt-3 text-[11px] text-ink-500">
                  View-only. You cannot see keys, settings or manage the server.
                </p>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-500">
                <Clock className="h-3.5 w-3.5" /> Link expires {formatDateTime(invite.expiresAt)}
              </p>

              {user ? (
                <div className="mt-5 space-y-3">
                  <AcceptInvite token={token} />
                  <p className="text-center text-[11px] text-ink-500">
                    Signed in as {user.name || user.email}
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-2">
                  <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-primary w-full">
                    Sign in to accept <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={`/register?next=${encodeURIComponent(next)}`}
                    className="btn-secondary w-full"
                  >
                    Create an account
                  </Link>
                </div>
              )}
            </>
          )}
        </div>

        <Copyright className="mt-6 text-center" />
      </div>
    </div>
  );
}

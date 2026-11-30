import Link from "next/link";
import { ArrowLeft, Check, CreditCard, Crown } from "lucide-react";
import { getCurrentUser, isAdmin, isPremium } from "@/lib/session";
import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Premium" };

export default async function UpgradePage() {
  const user = await getCurrentUser();
  const staff = user ? isAdmin(user) : false;
  const premium = user ? isPremium(user) : false;
  const hasUnlimited = staff || premium;

  return (
    <div className="min-h-screen bg-black">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-black/70 backdrop-blur-xl">
        <div className="container-page flex h-14 items-center justify-between">
          <Logo />
          <Link href={user ? "/dashboard" : "/"} className="btn-ghost h-8 px-3 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
        </div>
      </header>

      <main className="container-page py-14 sm:py-20">
        <div className="mx-auto max-w-2xl">
          <div className="card relative overflow-hidden p-6 sm:p-8">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent/[0.09] via-transparent to-transparent" />
            <div className="relative">
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-accent/20 bg-accent/10">
                  <Crown className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-white">Premium</h1>
                  <p className="mt-1 text-sm text-ink-400">Unlimited Minecraft servers, one time.</p>
                </div>
              </div>

              <p className="mt-7 font-mono text-5xl tracking-tight text-white">
                $4.99
                <span className="ml-2 font-sans text-sm font-normal text-ink-500">once · forever</span>
              </p>

              <ul className="mt-7 grid gap-2.5 text-sm text-ink-300 sm:grid-cols-2">
                {[
                  "Unlimited Minecraft servers",
                  "Unlimited server invites",
                  "Everything in Free",
                  "All future updates included",
                  "No subscription or renewal",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>

              {hasUnlimited ? (
                <div className="mt-8 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3.5">
                  <p className="text-sm font-medium text-emerald-200">
                    {staff ? "Staff accounts already have unlimited servers." : "Premium is already active."}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-emerald-200/70">
                    You can add as many Minecraft servers as you need and invite as many people as you
                    like.
                  </p>
                </div>
              ) : (
                <div className="mt-8 rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3.5">
                  <div className="flex items-center gap-2 text-sm font-medium text-amber-200">
                    <CreditCard className="h-4 w-4" /> You can&apos;t currently pay for this.
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-amber-200/70">
                    Stripe and PayNow aren&apos;t connected yet, so self-service checkout is unavailable.
                    Ask an administrator to grant Premium to your account from the admin page.
                  </p>
                </div>
              )}

              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                {user ? (
                  <Link href="/dashboard" className="btn-primary h-10 px-4">
                    Back to dashboard
                  </Link>
                ) : (
                  <>
                    <Link href="/register" className="btn-primary h-10 px-4">
                      Create free account
                    </Link>
                    <Link href="/login" className="btn-secondary h-10 px-4">
                      Sign in
                    </Link>
                  </>
                )}
              </div>

              <p className="mt-4 text-[11px] leading-5 text-ink-500">
                Free accounts include up to 3 servers with 2 invites per server. Premium is a one-time
                $4.99 upgrade that removes both limits.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

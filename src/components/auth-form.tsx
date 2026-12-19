"use client";

import { ArrowRight, Loader2, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "./brand-mark";
import { Copyright } from "./copyright";
import { GoogleIcon } from "./google-icon";
import { safeNextPath } from "@/lib/next-path";

export function AuthForm({
  mode,
  adding = false,
  next,
  googleEnabled = false,
  initialError = "",
}: {
  mode: "login" | "register";
  adding?: boolean;
  /** Where to go after signing in, such as an invite link. */
  next?: string;
  /** Whether Google OAuth credentials are configured on the server. */
  googleEnabled?: boolean;
  initialError?: string;
}) {
  const router = useRouter();
  const safeNext = safeNextPath(next);
  const target = safeNext ?? "/dashboard";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  const isRegister = mode === "register";
  const googleQuery = new URLSearchParams({ from: mode });
  if (safeNext) {
    googleQuery.set("next", safeNext);
  }
  const googleHref = `/api/auth/google/start?${googleQuery.toString()}`;

  function withNext(href: string): string {
    if (!next) {
      return href;
    }
    return `${href}${href.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`;
  }

  async function resendConfirmation(target: string) {
    setResendState("sending");
    setResendMessage("");
    setResendError("");
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setResendError(data.error ?? "We could not resend the email. Try again in a moment.");
        setResendState("idle");
        return;
      }
      setResendMessage(
        data.message ?? "If that address belongs to an unconfirmed account, a new link is on its way.",
      );
      setResendState("sent");
    } catch {
      setResendError("Could not reach the dashboard. Check your connection and try again.");
      setResendState("idle");
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setUnverifiedEmail("");
    setResendState("idle");
    setResendMessage("");
    setResendError("");
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister ? { name, email, password } : { identifier: email, password },
        ),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        email?: string;
        verificationRequired?: boolean;
      };
      if (!response.ok) {
        if (data.code === "email_unverified") {
          setUnverifiedEmail(data.email ?? email.trim().toLowerCase());
        }
        setError(data.error ?? "Something went wrong");
        return;
      }
      if (data.verificationRequired) {
        setPendingEmail(data.email ?? email.trim().toLowerCase());
        setPassword("");
        return;
      }
      router.push(target);
      router.refresh();
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative w-full max-w-[400px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" className="mb-6 inline-flex items-center gap-2.5">
            <BrandMark className="h-9 w-9" />
            <span className="text-xl font-semibold tracking-tight text-fg">ServAns</span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            {pendingEmail
              ? "Check your inbox"
              : adding
                ? "Add another account"
                : isRegister
                  ? "Create your account"
                  : "Sign in to ServAns"}
          </h1>
          <p className="mt-2 text-sm text-ink-400">
            {pendingEmail
              ? "One more step: confirm your email address to activate your account."
              : adding
                ? "Sign in to a second account without signing out of this one."
                : isRegister
                  ? "Connect your Minecraft servers in a couple of minutes."
                  : "Welcome back. Your servers are waiting."}
          </p>
        </div>

        {pendingEmail ? (
          <div className="card space-y-4 p-5 shadow-glow sm:p-6">
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
                <MailCheck className="h-6 w-6" />
              </span>
              <p className="text-sm leading-6 text-ink-300">
                We sent a confirmation link to{" "}
                <span className="font-medium break-all text-fg">{pendingEmail}</span>. Open it to
                activate your account, then sign in.
              </p>
              <p className="text-[11px] leading-5 text-ink-500">
                The link expires in 24 hours. If it has not arrived within a minute, check your
                spam folder or resend it below.
              </p>
            </div>

            {resendMessage && (
              <p className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                {resendMessage}
              </p>
            )}
            {resendError && (
              <p className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {resendError}
              </p>
            )}

            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => resendConfirmation(pendingEmail)}
              disabled={resendState === "sending"}
            >
              {resendState === "sending" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MailCheck className="h-4 w-4" />
              )}
              {resendState === "sending" ? "Sending…" : "Resend confirmation email"}
            </button>
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={() => {
                setPendingEmail("");
                setResendState("idle");
                setResendMessage("");
                setResendError("");
              }}
            >
              Use a different email
            </button>
            <p className="text-center text-xs text-ink-500">
              Already confirmed?{" "}
              <Link
                href={withNext("/login")}
                className="text-ink-200 underline decoration-line/20 hover:text-fg"
              >
                Sign in
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="card space-y-4 p-5 shadow-glow sm:p-6">
            {googleEnabled && (
              <>
                <a href={googleHref} className="btn-secondary w-full">
                  <GoogleIcon className="h-4 w-4" />
                  Continue with Google
                </a>
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-ink-500">
                  <span className="h-px flex-1 bg-line/10" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-line/10" />
                </div>
              </>
            )}
          {isRegister && (
            <div>
              <label className="label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                placeholder="Steve"
                required
                maxLength={60}
              />
              <p className="mt-1.5 text-[11px] text-ink-500">
                You can sign in with this name or your email.
              </p>
            </div>
          )}
          <div>
            <label className="label" htmlFor={isRegister ? "email" : "identifier"}>
              {isRegister ? "Email" : "Email or account name"}
            </label>
            <input
              id={isRegister ? "email" : "identifier"}
              type={isRegister ? "email" : "text"}
              className="input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete={isRegister ? "email" : "username"}
              placeholder={isRegister ? "you@example.com" : "you@example.com or Steve"}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isRegister ? "new-password" : "current-password"}
              placeholder={isRegister ? "At least 8 characters" : "••••••••"}
              required
              minLength={isRegister ? 8 : undefined}
            />
          </div>

          {error && (
            <p className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          {unverifiedEmail && (
            <div className="space-y-2">
              <button
                type="button"
                className="btn-secondary w-full"
                onClick={() => resendConfirmation(unverifiedEmail)}
                disabled={resendState === "sending"}
              >
                {resendState === "sending" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MailCheck className="h-4 w-4" />
                )}
                {resendState === "sending" ? "Sending…" : "Resend confirmation email"}
              </button>
              {resendMessage && (
                <p className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                  {resendMessage}
                </p>
              )}
              {resendError && (
                <p className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {resendError}
                </p>
              )}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>

          <p className="text-center text-xs text-ink-500">
            {adding ? (
              <Link
                href="/dashboard"
                className="text-ink-200 underline decoration-line/20 hover:text-fg"
              >
                Cancel and return to your dashboard
              </Link>
            ) : (
              <>
                {isRegister ? "Already have an account? " : "New to ServAns? "}
                <Link
                  href={withNext(isRegister ? "/login" : "/register")}
                  className="text-ink-200 underline decoration-line/20 hover:text-fg"
                >
                  {isRegister ? "Sign in" : "Create an account"}
                </Link>
              </>
            )}
          </p>

          {isRegister && (
            <p className="text-center text-[11px] leading-5 text-ink-500">
              By creating an account you agree to the{" "}
              <Link href="/terms" className="text-ink-300 underline decoration-line/20 hover:text-fg">
                terms of service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-ink-300 underline decoration-line/20 hover:text-fg">
                privacy policy
              </Link>.
            </p>
          )}
        </form>
        )}

        <p className="mt-5 text-center text-[11px] leading-5 text-ink-500">
          Free for up to 3 servers. Premium is $4.99 once for unlimited servers. No Minecraft ports to open.
        </p>

        <Copyright className="mt-6 text-center" />
      </div>
    </div>
  );
}

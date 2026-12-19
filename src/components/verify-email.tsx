"use client";

import { ArrowRight, CheckCircle2, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "./brand-mark";
import { Copyright } from "./copyright";

type State = "idle" | "sending" | "success" | "error";

export function VerifyEmail({ token }: { token: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>(token ? "idle" : "error");
  const [error, setError] = useState(
    token ? "" : "This confirmation link is missing its token. Open the link from your email again.",
  );

  async function confirm() {
    if (!token || state === "sending" || state === "success") {
      return;
    }
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "We could not confirm this email address.");
        setState("error");
        return;
      }
      setState("success");
      router.refresh();
      window.setTimeout(() => router.replace("/dashboard"), 900);
    } catch {
      setError("Could not reach the dashboard. Check your connection and try again.");
      setState("error");
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" className="mb-6 inline-flex items-center gap-2.5">
            <BrandMark className="h-9 w-9" />
            <span className="text-xl font-semibold tracking-tight text-fg">ServAns</span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            {state === "success" ? "Email confirmed" : "Confirm your email"}
          </h1>
          <p className="mt-2 text-sm text-ink-400">
            {state === "success"
              ? "Your account is active. Taking you to your dashboard…"
              : "One click activates your ServAns account."}
          </p>
        </div>

        <div className="card space-y-4 p-5 shadow-glow sm:p-6">
          {state === "success" ? (
            <div className="flex items-start gap-3 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-3 py-3 text-sm text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <p>Your email address is verified. You are signed in and ready to go.</p>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-start gap-3 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
              <button
                type="button"
                className="btn-primary w-full"
                onClick={confirm}
                disabled={!token || state === "sending"}
              >
                {state === "sending" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {state === "sending" ? "Confirming…" : "Confirm email address"}
              </button>
              <p className="text-center text-xs text-ink-500">
                Already confirmed?{" "}
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1 text-ink-200 underline decoration-line/20 hover:text-fg"
                >
                  Sign in <ArrowRight className="h-3 w-3" />
                </Link>
              </p>
            </>
          )}
        </div>

        <Copyright className="mt-6 text-center" />
      </div>
    </div>
  );
}

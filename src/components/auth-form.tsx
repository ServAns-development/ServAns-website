"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "./brand-mark";
import { Copyright } from "./copyright";
import { safeNextPath } from "@/lib/next-path";

export function AuthForm({
  mode,
  adding = false,
  next,
}: {
  mode: "login" | "register";
  adding?: boolean;
  /** Where to go after signing in, such as an invite link. */
  next?: string;
}) {
  const router = useRouter();
  const target = safeNextPath(next) ?? "/dashboard";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  function withNext(href: string): string {
    if (!next) {
      return href;
    }
    return `${href}${href.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister ? { name, email, password } : { identifier: email, password },
        ),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong");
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
            <span className="text-xl font-semibold tracking-tight text-white">ServAns</span>
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {adding ? "Add another account" : isRegister ? "Create your account" : "Sign in to ServAns"}
          </h1>
          <p className="mt-2 text-sm text-ink-400">
            {adding
              ? "Sign in to a second account without signing out of this one."
              : isRegister
                ? "Connect your Minecraft servers in a couple of minutes."
                : "Welcome back. Your servers are waiting."}
          </p>
        </div>

        <form onSubmit={submit} className="card space-y-4 p-5 shadow-glow sm:p-6">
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

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>

          <p className="text-center text-xs text-ink-500">
            {adding ? (
              <Link
                href="/dashboard"
                className="text-ink-200 underline decoration-white/20 hover:text-white"
              >
                Cancel and return to your dashboard
              </Link>
            ) : (
              <>
                {isRegister ? "Already have an account? " : "New to ServAns? "}
                <Link
                  href={withNext(isRegister ? "/login" : "/register")}
                  className="text-ink-200 underline decoration-white/20 hover:text-white"
                >
                  {isRegister ? "Sign in" : "Create an account"}
                </Link>
              </>
            )}
          </p>

          {isRegister && (
            <p className="text-center text-[11px] leading-5 text-ink-500">
              By creating an account you agree to the{" "}
              <Link href="/terms" className="text-ink-300 underline decoration-white/20 hover:text-white">
                terms of service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-ink-300 underline decoration-white/20 hover:text-white">
                privacy policy
              </Link>.
            </p>
          )}
        </form>

        <p className="mt-5 text-center text-[11px] leading-5 text-ink-500">
          Free for up to 3 servers. Premium is $4.99 once for unlimited servers. No Minecraft ports to open.
        </p>

        <Copyright className="mt-6 text-center" />
      </div>
    </div>
  );
}

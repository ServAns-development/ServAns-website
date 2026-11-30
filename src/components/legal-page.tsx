import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Copyright } from "./copyright";
import { Logo } from "./logo";

export function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  updated: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-black">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-black/70 backdrop-blur-xl">
        <div className="container-page flex h-14 items-center justify-between">
          <Logo />
          <Link href="/" className="btn-ghost h-8 px-3 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
        </div>
      </header>

      <main className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
          <p className="mt-3 text-xs text-ink-500">Last updated {updated}</p>
          <p className="mt-6 text-sm leading-7 text-ink-400">{intro}</p>

          <article className="legal mt-2">{children}</article>

          <div className="mt-12 border-t border-white/[0.07] pt-6">
            <div className="flex flex-col items-start justify-between gap-3 text-xs text-ink-500 sm:flex-row sm:items-center">
              <span>ServAns · Minecraft analytics</span>
              <div className="flex items-center gap-5">
                <Link href="/privacy" className="hover:text-white">
                  Privacy
                </Link>
                <Link href="/terms" className="hover:text-white">
                  Terms
                </Link>
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
              </div>
            </div>
            <Copyright className="mt-4" />
          </div>
        </div>
      </main>
    </div>
  );
}

import Link from "next/link";
import { Copyright } from "./copyright";
import { PublicHeader } from "./public-header";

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
    <div className="min-h-screen bg-canvas">
      <PublicHeader />

      <main className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">{title}</h1>
          <p className="mt-3 text-xs text-ink-500">Last updated {updated}</p>
          <p className="mt-6 text-sm leading-7 text-ink-400">{intro}</p>

          <article className="legal mt-2">{children}</article>

          <div className="mt-12 border-t border-line/[0.07] pt-6">
            <div className="flex flex-col items-start justify-between gap-3 text-xs text-ink-500 sm:flex-row sm:items-center">
              <span>ServAns · Minecraft analytics</span>
              <div className="flex items-center gap-5">
                <Link href="/privacy" className="hover:text-fg">
                  Privacy
                </Link>
                <Link href="/terms" className="hover:text-fg">
                  Terms
                </Link>
                <Link href="/" className="hover:text-fg">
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

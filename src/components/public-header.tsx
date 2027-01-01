import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { Logo } from "@/components/logo";

type PublicNavSection = "apply" | "roadmap" | "docs";

export async function PublicHeader({ active }: { active?: PublicNavSection }) {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-line/[0.07] bg-canvas/70 backdrop-blur-xl">
      <div className="container-page flex h-14 items-center justify-between">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm text-ink-400 md:flex">
            <Link href="/#features" className="transition-colors hover:text-fg">
              Features
            </Link>
            <Link href="/#how-it-works" className="hidden transition-colors hover:text-fg lg:inline">
              How it works
            </Link>
            <Link href="/#pricing" className="transition-colors hover:text-fg">
              Pricing
            </Link>
            <Link
              href="/docs"
              className={active === "docs" ? "text-fg" : "transition-colors hover:text-fg"}
              aria-current={active === "docs" ? "page" : undefined}
            >
              Docs
            </Link>
            <Link
              href="/apply"
              className={active === "apply" ? "text-fg" : "transition-colors hover:text-fg"}
              aria-current={active === "apply" ? "page" : undefined}
            >
              Apply
            </Link>
            <Link
              href="/roadmap"
              className={active === "roadmap" ? "text-fg" : "transition-colors hover:text-fg"}
              aria-current={active === "roadmap" ? "page" : undefined}
            >
              Roadmap
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/download/plugin"
            className="btn-secondary h-8 px-3 text-xs"
            aria-label="Download plugin"
            title="Download the latest ServAns plugin jar"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download plugin</span>
          </a>
          {user ? (
            <Link href="/dashboard" className="btn-primary h-8 px-3 text-xs">
              Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost h-8 px-3 text-xs">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary h-8 px-3 text-xs">
                Start free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

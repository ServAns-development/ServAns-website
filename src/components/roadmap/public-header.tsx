import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { Logo } from "@/components/logo";

export async function PublicRoadmapHeader({
  active = "roadmap",
}: {
  active?: "roadmap" | "features";
}) {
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
            <Link href="/apply" className="transition-colors hover:text-fg">
              Apply
            </Link>
            <Link
              href="/roadmap"
              className={active === "roadmap" ? "text-fg" : "transition-colors hover:text-fg"}
              aria-current={active === "roadmap" ? "page" : undefined}
            >
              Roadmap
            </Link>
            <Link
              href="/roadmap/features"
              className={`hidden lg:inline ${
                active === "features" ? "text-fg" : "transition-colors hover:text-fg"
              }`}
              aria-current={active === "features" ? "page" : undefined}
            >
              Feature roadmap
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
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

import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { Copyright } from "@/components/copyright";
import { Logo } from "@/components/logo";

export const dynamic = "force-dynamic";

export default async function ApplyLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line/[0.07] bg-canvas/70 backdrop-blur-xl">
        <div className="container-page flex h-14 items-center justify-between">
          <Logo />
          <nav className="flex items-center gap-2 text-xs">
            <Link href="/apply" className="btn-ghost h-8 px-3 text-xs">
              Applications
            </Link>
            {user ? (
              <Link href="/dashboard" className="btn-primary h-8 px-3 text-xs">
                Dashboard
              </Link>
            ) : (
              <Link
                href={`/login?next=${encodeURIComponent("/apply")}`}
                className="btn-primary h-8 px-3 text-xs"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="container-page max-w-4xl py-10">
        {children}
        <Copyright className="mt-10 border-t border-line/[0.06] pt-5" />
      </main>
    </div>
  );
}

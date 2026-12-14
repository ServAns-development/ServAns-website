import { Copyright } from "@/components/copyright";
import { PublicHeader } from "@/components/public-header";

export const dynamic = "force-dynamic";

export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas">
      <PublicHeader active="apply" />
      <main className="container-page max-w-4xl py-10">
        {children}
        <Copyright className="mt-10 border-t border-line/[0.06] pt-5" />
      </main>
    </div>
  );
}

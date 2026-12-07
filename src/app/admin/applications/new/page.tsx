import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { AdminApplicationEditor } from "@/components/admin-application-editor";

export const dynamic = "force-dynamic";
export const metadata = { title: "New application" };

export default async function NewApplicationPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/applications"
          className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-fg"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Applications
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-fg">New application</h1>
        <p className="mt-1 text-sm text-ink-400">
          Choose the questions people answer and how long they must wait before applying again.
        </p>
      </div>

      <AdminApplicationEditor initial={null} />
    </div>
  );
}

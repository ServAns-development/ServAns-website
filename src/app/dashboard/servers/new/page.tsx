import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { getAppUrl } from "@/lib/url";
import { isAdmin, isPremium, requireUser, serverLimit } from "@/lib/session";
import { countServers } from "@/lib/servers";
import { CreateServerForm } from "@/components/create-server-form";

export const dynamic = "force-dynamic";

export default async function NewServerPage() {
  const user = await requireUser();
  const count = await countServers(user.id);
  const limit = isAdmin(user) || isPremium(user) ? null : serverLimit(user);
  const appUrl = await getAppUrl();

  if (limit !== null && count >= limit) {
    return (
      <div className="max-w-xl">
        <Link href="/dashboard" className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="card p-6">
          <div className="grid h-11 w-11 place-items-center rounded-lg border border-amber-500/20 bg-amber-500/10">
            <Lock className="h-5 w-5 text-amber-300" />
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-white">Server limit reached</h1>
          <p className="mt-2 text-sm leading-6 text-ink-400">
            The free plan includes {limit} servers. Delete one from your dashboard first, or upgrade to
            Premium for unlimited servers.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/upgrade" className="btn-primary">
              Upgrade to Premium
            </Link>
            <Link href="/dashboard/servers" className="btn-secondary">
              Manage servers
            </Link>
            <Link href="/dashboard" className="btn-ghost">
              Overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <CreateServerForm appUrl={appUrl} limit={limit} />;
}

import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { getAppUrl } from "@/lib/url";
import { networkLimit, requireAdmin } from "@/lib/session";
import { countNetworks } from "@/lib/networks";
import { CreateNetworkForm } from "@/components/create-network-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create network" };

export default async function NewNetworkPage() {
  const user = await requireAdmin();
  const count = await countNetworks(user.id);
  const limitValue = networkLimit(user);
  const limit = Number.isFinite(limitValue) ? limitValue : null;
  const appUrl = await getAppUrl();

  if (limit !== null && count >= limit) {
    return (
      <div className="max-w-xl">
        <Link
          href="/dashboard/servers#networks"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="card p-6">
          <div className="grid h-11 w-11 place-items-center rounded-lg border border-amber-500/20 bg-amber-500/10">
            <Lock className="h-5 w-5 text-amber-300" />
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-fg">Network limit reached</h1>
          <p className="mt-2 text-sm leading-6 text-ink-400">
            The free plan includes {limit} network. Delete it from your dashboard first, or upgrade to
            Premium for unlimited networks.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/upgrade" className="btn-primary">
              Upgrade to Premium
            </Link>
            <Link href="/dashboard/servers#networks" className="btn-secondary">
              Back to servers
            </Link>
            <Link href="/dashboard" className="btn-ghost">
              Overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <CreateNetworkForm appUrl={appUrl} limit={limit} />;
}

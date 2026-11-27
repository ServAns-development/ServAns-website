import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { ServerSettingsForm } from "@/components/server-settings-form";

export const dynamic = "force-dynamic";

export default async function ServerSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link
          href={`/dashboard/servers/${server.id}`}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> {server.name}
        </Link>
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04]">
            <SlidersHorizontal className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
            <p className="mt-0.5 text-sm text-ink-400">
              These settings are stored on the dashboard and synced to the plugin. The plugin&apos;s
              local config only needs the dashboard URL and server key.
            </p>
          </div>
        </div>
      </div>

      <ServerSettingsForm serverId={server.id} initialSettings={server.settings} />
    </div>
  );
}

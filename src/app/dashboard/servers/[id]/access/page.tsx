import { notFound } from "next/navigation";
import { Share2 } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getManagedServer, inviteLimitForServer } from "@/lib/servers";
import { ServerAccessManager } from "@/components/server-access-manager";
import { ServerSectionHeader } from "@/components/server-section-header";

export const dynamic = "force-dynamic";
export const metadata = { title: "Access" };

export default async function ServerAccessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const server = await getManagedServer(id, user);
  if (!server) {
    notFound();
  }
  const inviteLimit = await inviteLimitForServer(server);

  return (
    <div className="max-w-4xl space-y-6">
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Access"
        description="Share this server with other ServAns accounts and choose exactly which sections they can see."
        icon={Share2}
        theme={server.settings.theme}
      />

      <ServerAccessManager
        serverId={server.id}
        initialShares={server.shares}
        inviteLimit={inviteLimit}
      />
    </div>
  );
}

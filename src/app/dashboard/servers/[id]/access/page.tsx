import { notFound } from "next/navigation";
import { Share2 } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getManagedServer, inviteLimitForServer } from "@/lib/servers";
import { listServerInvites } from "@/lib/server-invites";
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
  const invites = await listServerInvites(server.id);

  return (
    <div className="max-w-4xl space-y-6">
      <ServerSectionHeader
        serverId={server.id}
        serverName={server.name}
        title="Access"
        description="Share this server with other ServAns accounts, by email or with a single-use link that lasts one day."
        icon={Share2}
        theme={server.settings.theme}
      />

      <ServerAccessManager
        serverId={server.id}
        initialShares={server.shares}
        initialInvites={invites}
        inviteLimit={inviteLimit}
      />
    </div>
  );
}

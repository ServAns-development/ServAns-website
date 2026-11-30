import { requireAdmin } from "@/lib/session";
import { listDiscordConnections } from "@/lib/connections";
import { isOwnerEmail } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { AdminConnectionsTable } from "@/components/admin-connections-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Connections" };

export default async function AdminConnectionsPage() {
  await requireAdmin();
  const connections = await listDiscordConnections();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Connections</h1>
        <p className="mt-1 text-sm text-ink-400">
          {connections.length === 0
            ? "No external accounts are linked to any ServAns account."
            : `${connections.length} ServAns ${connections.length === 1 ? "account has" : "accounts have"} a linked Discord identity.`}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-ink-200">Discord</h2>
        <AdminConnectionsTable
          connections={connections.map((entry) => ({
            userId: entry.userId,
            name: entry.name,
            email: entry.email,
            role: entry.role,
            owner: isOwnerEmail(entry.email),
            discordId: entry.discord.id,
            username: entry.discord.username,
            globalName: entry.discord.globalName,
            avatar: entry.discord.avatar,
            connected: entry.discord.connectedAt ? formatDate(entry.discord.connectedAt) : "—",
          }))}
        />
      </section>

      <p className="text-xs leading-5 text-ink-500">
        Unlinking only removes the local connection. The Discord account itself is not changed, and the
        user can reconnect from Settings at any time.
      </p>
    </div>
  );
}

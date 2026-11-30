import { requireAdmin } from "@/lib/session";
import { isOwnerEmail } from "@/lib/auth";
import { listAllUsers } from "@/lib/servers";
import { formatDate } from "@/lib/format";
import { AdminCreateUserForm } from "@/components/admin-create-user-form";
import { AdminAccountsTable } from "@/components/admin-accounts-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Accounts" };

export default async function AdminAccountsPage() {
  const user = await requireAdmin();
  const users = await listAllUsers();
  const now = Date.now();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Accounts</h1>
        <p className="mt-1 text-sm text-ink-400">
          Create accounts, reset passwords and see every email on this instance.
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">Create account</h2>
          <p className="text-[11px] text-ink-500">
            Add an account directly. The owner can sign in with this email and password.
          </p>
        </div>
        <AdminCreateUserForm />
      </section>

      <AdminAccountsTable
        users={users.map((entry) => ({
          id: entry.id,
          name: entry.name,
          email: entry.email,
          role: entry.role,
          plan: entry.plan,
          premium_until: entry.premium_until,
          premium_ends: entry.premium_until ? formatDate(entry.premium_until) : null,
          premium_active:
            entry.plan === "premium" &&
            (entry.premium_until === 0 || entry.premium_until > now),
          server_count: entry.server_count,
          joined: formatDate(entry.created_at),
          owner: isOwnerEmail(entry.email),
        }))}
        currentUserId={user.id}
      />

      <p className="text-xs leading-5 text-ink-500">
        Resetting a password signs that account out of its existing sessions. Passwords are hashed on
        the server and are never visible after they are set.
      </p>
    </div>
  );
}

import { Crown } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { isOwnerEmail } from "@/lib/auth";
import { listAllUsers } from "@/lib/servers";
import { formatDate } from "@/lib/format";
import { AdminRoleButton } from "@/components/admin-role-button";
import { AdminPlanButton } from "@/components/admin-plan-button";
import { AdminResetPasswordButton } from "@/components/admin-reset-password-button";
import { AdminCreateUserForm } from "@/components/admin-create-user-form";
import { CopyButton } from "@/components/copy-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Accounts" };

export default async function AdminAccountsPage() {
  const user = await requireAdmin();
  const users = await listAllUsers();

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

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-ink-200">
            Accounts <span className="ml-1 font-mono text-xs text-ink-500">{users.length}</span>
          </h2>
          {users.length > 0 && (
            <CopyButton
              value={users.map((entry) => entry.email).join(", ")}
              label="Copy emails"
              className="btn-secondary h-7 px-2.5 text-[11px]"
            />
          )}
        </div>
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.1fr_1.1fr_0.5fr_0.55fr_0.4fr_0.6fr_2.5fr] gap-4 border-b border-white/[0.07] px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 md:grid">
            <span>Name</span>
            <span>Email</span>
            <span>Role</span>
            <span>Plan</span>
            <span>Servers</span>
            <span>Joined</span>
            <span className="text-right">Actions</span>
          </div>
          {users.map((entry, index) => (
            <div
              key={entry.id}
              className={`grid gap-2 px-4 py-3 md:grid-cols-[1.1fr_1.1fr_0.5fr_0.55fr_0.4fr_0.6fr_2.5fr] md:items-center md:gap-4 ${
                index > 0 ? "border-t border-white/[0.05]" : ""
              }`}
            >
              <span className="truncate text-sm text-ink-100">{entry.name}</span>
              <a
                href={`mailto:${entry.email}`}
                title={entry.email}
                className="break-all font-mono text-[11px] text-ink-400 hover:text-white hover:underline"
              >
                {entry.email}
              </a>
              <span>
                {isOwnerEmail(entry.email) ? (
                  <span
                    title="Set by ADMIN_EMAILS. This account cannot be demoted."
                    className="badge inline-flex items-center gap-1 border-amber-400/25 bg-amber-400/10 text-amber-300"
                  >
                    <Crown className="h-3 w-3" /> Owner
                  </span>
                ) : (
                  <span
                    className={`badge ${
                      entry.role === "admin" ? "border-accent/20 bg-accent/10 text-accent" : ""
                    }`}
                  >
                    {entry.role}
                  </span>
                )}
              </span>
              <span>
                <span
                  className={`badge ${
                    entry.plan === "premium" ? "border-accent/20 bg-accent/10 text-accent" : ""
                  }`}
                >
                  {entry.plan === "premium" ? "Premium" : "Free"}
                </span>
              </span>
              <span className="font-mono text-xs text-ink-300">{entry.server_count}</span>
              <span className="text-xs text-ink-500">{formatDate(entry.created_at)}</span>
              <div className="flex flex-wrap items-start gap-1 md:justify-end">
                <AdminRoleButton
                  userId={entry.id}
                  role={entry.role}
                  disabled={entry.id === user.id}
                  owner={isOwnerEmail(entry.email)}
                />
                {entry.id !== user.id && (
                  <AdminPlanButton userId={entry.id} plan={entry.plan} />
                )}
                <AdminResetPasswordButton
                  userId={entry.id}
                  name={entry.name}
                  email={entry.email}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs leading-5 text-ink-500">
        Resetting a password signs that account out of its existing sessions. Passwords are hashed on
        the server and are never visible after they are set.
      </p>
    </div>
  );
}

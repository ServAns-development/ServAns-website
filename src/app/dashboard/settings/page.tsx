import Link from "next/link";
import { Crown, Shield, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { PersonalProfileForm } from "@/components/personal-profile-form";
import { PersonalPasswordForm } from "@/components/personal-password-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function PersonalSettingsPage() {
  const user = await requireUser();
  const roleLabel = user.owner ? "Owner" : user.role === "admin" ? "Administrator" : "Member";
  const isPremium = user.plan === "premium";

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">Account</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Settings</h1>
        <p className="mt-1 text-sm text-ink-400">
          Manage your personal profile and sign-in details.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-6">
          <PersonalProfileForm name={user.name} email={user.email} />
          <PersonalPasswordForm />
        </div>

        <aside className="card h-fit p-5 lg:sticky lg:top-6">
          <h2 className="text-sm font-medium text-white">Account</h2>
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Role</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm text-ink-200">
                {user.owner || user.role === "admin" ? (
                  <Shield className="h-3.5 w-3.5 text-accent" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-ink-400" />
                )}
                {roleLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Plan</dt>
              <dd className="mt-1">
                <span
                  className={`badge ${
                    isPremium ? "border-accent/20 bg-accent/10 text-accent" : ""
                  }`}
                >
                  {isPremium ? "Premium" : "Free"}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
                Member since
              </dt>
              <dd className="mt-1 text-sm text-ink-200">{formatDate(user.created_at)}</dd>
            </div>
          </dl>

          {!isPremium && user.role !== "admin" && (
            <Link
              href="/upgrade"
              className="mt-5 inline-flex items-center gap-1 text-xs text-accent hover:text-white"
            >
              <Crown className="h-3.5 w-3.5" /> Upgrade to Premium
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}

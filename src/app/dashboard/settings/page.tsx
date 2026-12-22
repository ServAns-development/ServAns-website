import Link from "next/link";
import { Crown, KeyRound, Link2, Palette, Shield, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { isAdmin, isPremium, isPremiumTrial, requireUser } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { getConnections } from "@/lib/connections";
import { discordRoleSyncConfigured } from "@/lib/discord-roles";
import { ConnectionsSettings, type ConnectionNotice } from "@/components/connections-settings";
import { PersonalProfileForm } from "@/components/personal-profile-form";
import { PersonalPasswordForm } from "@/components/personal-password-form";
import { AppearanceSettings } from "@/components/appearance-settings";
import { SettingsTabs } from "@/components/settings-tabs";
import { getTranslator } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

function discordNotice(status: string | undefined): ConnectionNotice | null {
  switch (status) {
    case "connected":
      return { tone: "success", message: "Discord connected." };
    case "cancelled":
      return { tone: "neutral", message: "Discord connection cancelled." };
    case "taken":
      return {
        tone: "error",
        message: "That Discord account is already connected to another ServAns account.",
      };
    case "state":
      return { tone: "error", message: "The connection request expired. Try again." };
    case "unconfigured":
      return { tone: "error", message: "Discord is not configured on this server yet." };
    case "failed":
      return { tone: "error", message: "Could not connect Discord. Try again." };
    default:
      return null;
  }
}

export default async function PersonalSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ discord?: string }>;
}) {
  const user = await requireUser();
  const { t } = await getTranslator();
  const connections = await getConnections(user.id);
  const notice = discordNotice((await searchParams).discord);
  const roleLabel = user.owner ? "Owner" : user.role === "admin" ? "Administrator" : "Member";
  const premium = isPremium(user);
  const premiumAccess = isAdmin(user) || premium;
  const trial = isPremiumTrial(user);
  const trialEnded = user.plan === "premium" && user.premium_until > 0 && !premium;

  const accountContent = (
    <section className="card p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
          <ShieldCheck className="h-4 w-4 text-ink-300" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-fg">{t("dashboard.settings.account")}</h2>
          <p className="mt-1 text-xs leading-5 text-ink-500">
            {t("dashboard.settings.accountHint")}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-line/[0.07] bg-overlay/[0.02] p-3.5">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Role</dt>
          <dd className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-200">
            {user.owner ? (
              <Crown className="h-3.5 w-3.5 text-amber-400" />
            ) : user.role === "admin" ? (
              <Shield className="h-3.5 w-3.5 text-orange-400" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-ink-400" />
            )}
            {roleLabel}
          </dd>
        </div>
        <div className="rounded-lg border border-line/[0.07] bg-overlay/[0.02] p-3.5">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">Plan</dt>
          <dd className="mt-1.5">
            <span
              className={`badge ${
                premium ? "border-accent/20 bg-accent/10 text-accent" : ""
              }`}
            >
              {trial ? "Premium trial" : premium ? "Premium" : "Free"}
            </span>
            {trial && user.premium_until > 0 && (
              <p className="mt-1 text-[11px] text-ink-500">
                Trial ends {formatDate(user.premium_until)}
              </p>
            )}
            {trialEnded && (
              <p className="mt-1 text-[11px] text-ink-500">
                Trial ended {formatDate(user.premium_until)}
              </p>
            )}
          </dd>
        </div>
        <div className="rounded-lg border border-line/[0.07] bg-overlay/[0.02] p-3.5">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
            Member since
          </dt>
          <dd className="mt-1.5 text-sm text-ink-200">{formatDate(user.created_at)}</dd>
        </div>
      </dl>

      {!premium && !isAdmin(user) && (
        <Link
          href="/upgrade"
          className="mt-5 inline-flex items-center gap-1 text-xs text-accent hover:text-fg"
        >
          <Crown className="h-3.5 w-3.5" /> Upgrade to Premium
        </Link>
      )}
    </section>
  );

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
          {t("dashboard.settings.eyebrow")}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">
          {t("dashboard.settings.title")}
        </h1>
        <p className="mt-1 text-sm text-ink-400">{t("dashboard.settings.subtitle")}</p>
      </div>

      <SettingsTabs
        ariaLabel={t("dashboard.settings.title")}
        tabs={[
          {
            id: "design",
            label: t("dashboard.settings.tabs.design"),
            icon: <Palette />,
            content: <AppearanceSettings premium={premiumAccess} />,
          },
          {
            id: "profile",
            label: t("dashboard.settings.tabs.profile"),
            icon: <UserRound />,
            content: <PersonalProfileForm name={user.name} email={user.email} />,
          },
          {
            id: "security",
            label: t("dashboard.settings.tabs.security"),
            icon: <KeyRound />,
            content: <PersonalPasswordForm hasPassword={user.has_password} />,
          },
          {
            id: "connections",
            label: t("dashboard.settings.tabs.connections"),
            icon: <Link2 />,
            content: (
              <ConnectionsSettings
                discord={connections.discord}
                notice={notice}
                roleSyncEnabled={discordRoleSyncConfigured()}
              />
            ),
          },
          {
            id: "account",
            label: t("dashboard.settings.tabs.account"),
            icon: <Shield />,
            content: accountContent,
          },
        ]}
      />
    </div>
  );
}

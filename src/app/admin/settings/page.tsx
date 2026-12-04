import { requireAdmin } from "@/lib/session";
import { getTranslator } from "@/lib/i18n-server";
import { AppearanceSettings } from "@/components/appearance-settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const { t } = await getTranslator();

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
          {t("admin.settings.eyebrow")}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">
          {t("admin.settings.title")}
        </h1>
        <p className="mt-1 text-sm text-ink-400">{t("admin.settings.subtitle")}</p>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-medium text-ink-200">{t("admin.settings.sectionTitle")}</h2>
          <p className="mt-1 text-[11px] leading-5 text-ink-500">{t("admin.settings.sectionText")}</p>
        </div>
        <AppearanceSettings />
      </section>
    </div>
  );
}

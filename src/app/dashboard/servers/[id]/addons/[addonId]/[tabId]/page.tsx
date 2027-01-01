import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Clock, Inbox } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { getAddonTab } from "@/lib/addons";
import { addonIcon } from "@/lib/addon-icons";
import { accentRgba, DEFAULT_THEME_ACCENT, isHexColor } from "@/lib/theme";
import { AutoRefresh } from "@/components/auto-refresh";
import { AddonBlocks } from "@/components/addon-blocks";
import { timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Addon" };

export default async function ServerAddonTabPage({
  params,
}: {
  params: Promise<{ id: string; addonId: string; tabId: string }>;
}) {
  const user = await requireUser();
  const { id, addonId, tabId } = await params;
  const server = await getServerForUser(id, user);
  if (!server) {
    notFound();
  }
  const access = getServerAccess(server, user);
  const lookup = await getAddonTab(server.id, addonId, tabId);
  if (!access || !lookup) {
    notFound();
  }
  const { addon, tab } = lookup;
  const allowed = tab.manageOnly
    ? access.canManage
    : canViewSection(access, tab.section);
  if (!allowed) {
    notFound();
  }

  const theme = server.settings.theme;
  const accent = isHexColor(theme.accentColor) ? theme.accentColor.trim() : DEFAULT_THEME_ACCENT;
  const Icon = addonIcon(tab.icon || addon.icon);
  const backToOverview = canViewSection(access, "overview");
  const backHref = backToOverview ? `/dashboard/servers/${server.id}` : "/dashboard/servers";
  const description =
    tab.description || addon.description || `Custom tab reported by the ${addon.name} addon.`;

  return (
    <div className="space-y-6">
      {tab.refreshSeconds >= 10 && <AutoRefresh seconds={tab.refreshSeconds} />}

      <div>
        <Link
          href={backHref}
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" /> {backToOverview ? server.name : "Servers"}
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <div
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border"
              style={{
                borderColor: accentRgba(accent, 0.3),
                background: accentRgba(accent, 0.1),
              }}
            >
              <Icon className="h-4 w-4" style={{ color: accent }} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-fg">{tab.title}</h1>
                {tab.badge && <span className="badge">{tab.badge}</span>}
                <span className="badge border-sky-400/20 bg-sky-400/[0.08] text-sky-300">Addon</span>
              </div>
              <p className="mt-0.5 max-w-2xl text-sm leading-6 text-ink-400">{description}</p>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-500">
                <span className="font-medium text-ink-400">{addon.name}</span>
                <span>v{addon.version}</span>
                {addon.author && (
                  <>
                    <span className="text-ink-600">·</span>
                    <span>by {addon.author}</span>
                  </>
                )}
                <span className="text-ink-600">·</span>
                <span>
                  {tab.updated_at ? `Updated ${timeAgo(tab.updated_at)}` : "Waiting for first payload"}
                </span>
                {tab.refreshSeconds >= 10 && (
                  <>
                    <span className="text-ink-600">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Refreshes every {tab.refreshSeconds}s
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          {addon.website && (
            <a
              href={addon.website}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary h-9 px-3 text-xs"
            >
              Addon website <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {tab.blocks.length === 0 ? (
        <div className="card flex items-start gap-3 p-5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line/10 bg-overlay/[0.04]">
            <Inbox className="h-4 w-4 text-ink-300" />
          </div>
          <div>
            <h2 className="text-sm font-medium text-ink-100">No data on this tab yet</h2>
            <p className="mt-1 max-w-xl text-xs leading-5 text-ink-500">
              {addon.name} has registered this tab but has not pushed a payload for it. Once the
              addon sends its first blocks they will appear here automatically.
            </p>
          </div>
        </div>
      ) : (
        <AddonBlocks blocks={tab.blocks} />
      )}
    </div>
  );
}

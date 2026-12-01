import { notFound } from "next/navigation";
import { UserPlus } from "lucide-react";
import { findUserById, isAdmin, isPremium, requireUser } from "@/lib/session";
import { getServerForUser } from "@/lib/servers";
import { canViewSection, getServerAccess } from "@/lib/server-access";
import { getAltAccounts } from "@/lib/player-insights";
import { formatInt, timeAgo } from "@/lib/format";
import { DEFAULT_THEME_ACCENT, isHexColor } from "@/lib/theme";
import { ServerSectionHeader } from "@/components/server-section-header";
import { PremiumGate } from "@/components/premium-gate";

export const dynamic = "force-dynamic";
export const metadata = { title: "Alt accounts" };

export default async function AltAccountsPage({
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
  const access = getServerAccess(server, user);
  if (!canViewSection(access, "players")) {
    notFound();
  }

  const owner = await findUserById(server.user_id);
  const premium = isAdmin(owner) || isPremium(owner);
  const accent = isHexColor(server.settings.theme.accentColor)
    ? server.settings.theme.accentColor
    : DEFAULT_THEME_ACCENT;

  const header = (
    <ServerSectionHeader
      serverId={server.id}
      serverName={server.name}
      title="Alt accounts"
      description="Players who have connected from the same address."
      icon={UserPlus}
      theme={server.settings.theme}
      backHref={canViewSection(access, "overview") ? undefined : "/dashboard/servers"}
      backLabel={canViewSection(access, "overview") ? undefined : "Servers"}
    />
  );

  if (!premium) {
    return (
      <div className="space-y-6">
        {header}
        <PremiumGate
          accent={accent}
          isOwner={Boolean(access?.isOwner)}
          description="Alt accounts compares the addresses stored for this server's players and groups the names that share one. It is available when the account that owns this server is on the Premium plan and IP storage has been enabled."
        />
      </div>
    );
  }

  if (!server.settings.privacy.storeIps) {
    return (
      <div className="space-y-6">
        {header}
        <div className="card p-6">
          <h2 className="text-sm font-medium text-white">IP storage is off</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-400">
            Alt accounts groups players who shared an address, so it needs address storage. Turn on{" "}
            <strong className="text-ink-200">Store player IPs</strong> in this server&apos;s settings; the
            list fills in as players connect and changes addresses are recorded.
          </p>
        </div>
      </div>
    );
  }

  const groups = await getAltAccounts(id);
  const playerCount = new Set(groups.flatMap((group) => group.players.map((player) => player.uuid)))
    .size;

  return (
    <div className="space-y-6">
      {header}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Summary label="Shared addresses" value={formatInt(groups.length)} />
        <Summary label="Players involved" value={formatInt(playerCount)} />
        <Summary
          label="Largest group"
          value={formatInt(groups[0]?.players.length ?? 0)}
        />
      </div>

      {groups.length === 0 ? (
        <div className="card grid min-h-[110px] place-items-center p-6 text-center text-xs text-ink-500">
          No shared addresses recorded yet.
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <section key={group.ip} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs text-ink-300">{group.ip}</p>
                <p className="text-[11px] text-ink-500">
                  {group.players.length} players · last seen {timeAgo(group.lastSeen)}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {group.players.map((player) => (
                  <span
                    key={player.uuid || player.name}
                    className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-[11px] text-ink-200"
                  >
                    {player.name}
                    <span className="ml-1.5 text-ink-600">{timeAgo(player.lastSeen)}</span>
                  </span>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <p className="text-[11px] leading-5 text-ink-500">
        A shared address is a hint, not proof: households, schools, cafés and VPNs can all put unrelated
        players on one IP. Addresses are only stored while the server owner keeps IP storage enabled, and
        turning it off clears them with the next sample.
      </p>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <p className="text-[10px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="metric-value mt-2.5 truncate">{value}</p>
    </div>
  );
}

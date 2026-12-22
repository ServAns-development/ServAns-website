"use client";

import { Check, Link2, Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DiscordConnection } from "@/lib/connections";

export type ConnectionNotice = {
  tone: "success" | "error" | "neutral";
  message: string;
};

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127c-.598.35-1.22.645-1.873.891a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function avatarUrl(discord: DiscordConnection): string {
  if (discord.avatar) {
    return `https://cdn.discordapp.com/avatars/${discord.id}/${discord.avatar}.png?size=64`;
  }
  // Discord's default avatars are derived from the snowflake.
  let index = 0;
  try {
    index = Number(BigInt(discord.id) >> 22n) % 6;
  } catch {
    index = 0;
  }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

export function ConnectionsSettings({
  discord,
  notice,
  compact = false,
  roleSyncEnabled = false,
}: {
  discord: DiscordConnection | null;
  notice?: ConnectionNotice | null;
  compact?: boolean;
  roleSyncEnabled?: boolean;
}) {
  const router = useRouter();
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncingRoles, setSyncingRoles] = useState(false);
  const [roleNotice, setRoleNotice] = useState<ConnectionNotice | null>(null);
  const [error, setError] = useState("");

  async function disconnect() {
    setDisconnecting(true);
    setError("");
    try {
      const response = await fetch("/api/connections/discord/disconnect", { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Could not disconnect Discord.");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not disconnect Discord.");
    } finally {
      setDisconnecting(false);
    }
  }

  async function syncRoles() {
    setSyncingRoles(true);
    setRoleNotice(null);
    setError("");
    try {
      const response = await fetch("/api/connections/discord/roles", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        added?: string[];
        removed?: string[];
        error?: string;
      };
      if (!response.ok) {
        setRoleNotice({
          tone: "error",
          message: data.error ?? "Could not sync Discord roles.",
        });
        return;
      }
      const added = data.added ?? [];
      const removed = data.removed ?? [];
      if (added.length === 0 && removed.length === 0) {
        setRoleNotice({
          tone: "success",
          message: "Your Discord roles are already up to date.",
        });
      } else {
        const parts: string[] = [];
        if (added.length > 0) {
          parts.push(`added ${added.join(", ")}`);
        }
        if (removed.length > 0) {
          parts.push(`removed ${removed.join(", ")}`);
        }
        setRoleNotice({ tone: "success", message: `Roles synced: ${parts.join(" · ")}.` });
      }
    } catch {
      setRoleNotice({ tone: "error", message: "Could not sync Discord roles." });
    } finally {
      setSyncingRoles(false);
    }
  }

  const disconnectButton = (
    <button
      type="button"
      onClick={disconnect}
      disabled={disconnecting}
      className={`btn-danger ${compact ? "h-7 px-2 text-[11px]" : "h-8 px-3 text-xs"}`}
    >
      {disconnecting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {disconnecting ? "Disconnecting…" : "Disconnect"}
    </button>
  );

  const giveRolesButton = (
    <button
      type="button"
      onClick={syncRoles}
      disabled={!roleSyncEnabled || syncingRoles}
      title={roleSyncEnabled ? "Apply the Discord roles for your ServAns account" : "Role sync is not configured"}
      className={`btn-secondary ${compact ? "h-7 px-2 text-[11px]" : "h-8 px-3 text-xs"}`}
    >
      {syncingRoles ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <RefreshCw className="h-3.5 w-3.5" />
      )}
      {syncingRoles ? "Syncing…" : "Sync roles"}
    </button>
  );

  const action = discord ? (
    disconnectButton
  ) : (
    <a
      href={`/api/connections/discord/start?next=${encodeURIComponent("/dashboard/settings/connections")}`}
      className={`btn-secondary ${compact ? "h-8 w-full text-xs" : "h-8 px-3 text-xs"}`}
    >
      Connect
    </a>
  );

  return (
    <section className={`card ${compact ? "p-4" : "p-5"}`}>
      <div className={compact ? "flex items-center gap-2" : "flex items-start gap-3"}>
        <div
          className={`grid shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04] ${
            compact ? "h-7 w-7" : "mt-0.5 h-8 w-8"
          }`}
        >
          <Link2 className={compact ? "h-3.5 w-3.5 text-ink-300" : "h-4 w-4 text-ink-300"} />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-fg">Connections</h2>
          {!compact && (
            <p className="mt-1 text-xs leading-5 text-ink-500">
              Link external accounts to your ServAns profile. More connections will be added over time.
            </p>
          )}
        </div>
      </div>

      {notice && (
        <p
          className={`rounded-md border px-3 py-2 text-xs ${compact ? "mt-3" : "mt-4"} ${
            notice.tone === "success"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
              : notice.tone === "error"
                ? "border-red-500/20 bg-red-500/10 text-red-300"
                : "border-line/10 bg-overlay/[0.03] text-ink-300"
          }`}
        >
          {notice.message}
        </p>
      )}

      <div
        className={`rounded-lg border border-line/[0.07] bg-overlay/[0.02] ${
          compact ? "mt-3 p-2.5" : "mt-5 p-3"
        }`}
      >
        <div className={compact ? "flex items-center gap-2.5" : "flex flex-wrap items-center gap-3"}>
          {discord ? (
            <div className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarUrl(discord)}
                alt=""
                width={40}
                height={40}
                className={`rounded-lg border border-line/10 object-cover ${
                  compact ? "h-9 w-9" : "h-10 w-10"
                }`}
              />
              <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full border-2 border-ink-900 bg-[#5865F2] text-white">
                <DiscordIcon className="h-2.5 w-2.5" />
              </span>
            </div>
          ) : (
            <span
              className={`grid shrink-0 place-items-center rounded-lg bg-[#5865F2] text-white ${
                compact ? "h-9 w-9" : "h-10 w-10"
              }`}
            >
              <DiscordIcon className="h-5 w-5" />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-medium text-fg">
              <DiscordIcon className="h-3.5 w-3.5 text-[#5865F2]" /> Discord
            </p>
            {discord ? (
              <p className="mt-0.5 truncate text-xs text-ink-400">
                {discord.globalName ?? discord.username}{" "}
                <span className="text-ink-600">@{discord.username}</span>
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-ink-500">
                {compact ? "Not connected" : "Connect your Discord account to show it on your profile."}
              </p>
            )}
          </div>

          {!compact && (
            <div className="flex items-center gap-2">
              {discord ? (
                <>
                  <span className="badge border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
                    <Check className="h-3 w-3" /> Connected
                  </span>
                  {giveRolesButton}
                  {disconnectButton}
                </>
              ) : (
                action
              )}
            </div>
          )}
        </div>

        {compact && (
          <div className="mt-2.5">
            {discord ? (
              <div className="space-y-2">
                <span className="badge border-emerald-500/20 bg-emerald-500/10 text-emerald-300">
                  <Check className="h-3 w-3" /> Connected
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {giveRolesButton}
                  {disconnectButton}
                </div>
              </div>
            ) : (
              action
            )}
          </div>
        )}
      </div>

      {roleNotice && (
        <p
          className={`rounded-md border px-3 py-2 text-xs ${compact ? "mt-2" : "mt-3"} ${
            roleNotice.tone === "success"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/20 bg-red-500/10 text-red-300"
          }`}
        >
          {roleNotice.message}
        </p>
      )}

      {discord && (
        <p className={`text-[10px] leading-4 text-ink-600 ${compact ? "mt-2" : "mt-3"}`}>
          {roleSyncEnabled
            ? "Sync roles adds the Premium Discord role when your account has Premium access and removes it when it no longer does. Manually assigned roles are not touched."
            : "Role sync is not configured on this instance yet."}
        </p>
      )}

      {error && <p className="mt-3 text-xs text-red-300">{error}</p>}
    </section>
  );
}

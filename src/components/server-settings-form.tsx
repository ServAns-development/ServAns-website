"use client";

import Link from "next/link";
import {
  Bell,
  Check,
  Crown,
  Database,
  HardDrive,
  Loader2,
  Palette,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import type { ServerSettings } from "@/lib/settings";
import { isHexColor, safeLogoUrl } from "@/lib/theme";
import { ThemePreview } from "./theme-preview";

type Update = (settings: ServerSettings) => ServerSettings;

const SETTINGS_TABS = [
  { id: "collection", label: "Collection", icon: Database },
  { id: "retention", label: "Retention", icon: HardDrive },
  { id: "maintenance", label: "Maintenance", icon: Wrench },
  { id: "privacy", label: "Privacy & diagnostics", icon: ShieldCheck },
  { id: "alerts", label: "Alerts & storage", icon: Bell },
  { id: "theme", label: "Theme", icon: Palette },
] as const;

type SettingsTabId = (typeof SETTINGS_TABS)[number]["id"];

export function ServerSettingsForm({
  serverId,
  serverName,
  initialSettings,
  premium,
}: {
  serverId: string;
  serverName: string;
  initialSettings: ServerSettings;
  /** Whether the account that owns the server has Premium access. */
  premium: boolean;
}) {
  const [settings, setSettings] = useState<ServerSettings>(initialSettings);
  const [activeTab, setActiveTab] = useState<SettingsTabId>("collection");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  function patch(update: Update) {
    setSettings((current) => update(current));
    setSaved(false);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!isHexColor(settings.theme.accentColor)) {
      setError("Accent color must be a six-digit hex color, like #22d3ee.");
      return;
    }
    if (settings.theme.logoUrl.trim() && !safeLogoUrl(settings.theme.logoUrl)) {
      setError("Logo URL must start with http:// or https://.");
      return;
    }
    if (
      premium &&
      settings.alerts.discordWebhook.trim() &&
      !safeLogoUrl(settings.alerts.discordWebhook)
    ) {
      setError("Discord webhook must start with https://.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/servers/${serverId}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        settings?: ServerSettings;
      };
      if (!response.ok || !data.settings) {
        setError(data.error ?? "Could not save settings");
        return;
      }
      setSettings(data.settings);
      setSaved(true);
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div
        role="tablist"
        aria-label="Server settings sections"
        className="flex gap-1 overflow-x-auto rounded-xl border border-line/[0.08] bg-ink-900/70 p-1"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`server-settings-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`server-settings-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
                  return;
                }
                event.preventDefault();
                const index = SETTINGS_TABS.findIndex((item) => item.id === activeTab);
                const nextIndex =
                  event.key === "ArrowRight"
                    ? (index + 1) % SETTINGS_TABS.length
                    : (index - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length;
                const next = SETTINGS_TABS[nextIndex].id;
                setActiveTab(next);
                document.getElementById(`server-settings-tab-${next}`)?.focus();
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line/40 ${
                selected
                  ? "bg-overlay/[0.08] text-fg"
                  : "text-ink-400 hover:bg-overlay/[0.04] hover:text-fg"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="server-settings-panel-collection"
        aria-labelledby="server-settings-tab-collection"
        hidden={activeTab !== "collection"}
      >
      <Section
        title="Collection"
        description="How often the plugin samples the server and which data it includes."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Sample interval (seconds)"
            value={settings.collection.intervalSeconds}
            min={10}
            max={3600}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                collection: { ...current.collection, intervalSeconds: value },
              }))
            }
          />
          <NumberField
            label="Plugin scan interval (minutes)"
            value={settings.collection.pluginScanMinutes}
            min={1}
            max={1440}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                collection: { ...current.collection, pluginScanMinutes: value },
              }))
            }
          />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Toggle
            label="World stats"
            hint="Chunks, entities and players per world."
            checked={settings.collection.worldStats}
            onChange={(checked) =>
              patch((current) => ({
                ...current,
                collection: { ...current.collection, worldStats: checked },
              }))
            }
          />
          <Toggle
            label="Online players"
            hint="Names, worlds and ping for online players."
            checked={settings.collection.onlinePlayers}
            onChange={(checked) =>
              patch((current) => ({
                ...current,
                collection: { ...current.collection, onlinePlayers: checked },
              }))
            }
          />
          <Toggle
            label="Plugin inventory"
            hint="List installed plugins and versions."
            checked={settings.collection.plugins}
            onChange={(checked) =>
              patch((current) => ({
                ...current,
                collection: { ...current.collection, plugins: checked },
              }))
            }
          />
        </div>
      </Section>
      </div>

      <div
        role="tabpanel"
        id="server-settings-panel-retention"
        aria-labelledby="server-settings-tab-retention"
        hidden={activeTab !== "retention"}
      >
      <Section
        title="Retention"
        description="How long the plugin keeps its local history. The dashboard keeps its own copy."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField
            label="Raw samples (days)"
            value={settings.retention.rawDays}
            min={1}
            max={3650}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                retention: { ...current.retention, rawDays: value },
              }))
            }
          />
          <NumberField
            label="Minute rollups (days)"
            value={settings.retention.minuteDays}
            min={1}
            max={3650}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                retention: { ...current.retention, minuteDays: value },
              }))
            }
          />
          <NumberField
            label="Hour rollups (days)"
            value={settings.retention.hourDays}
            min={1}
            max={3650}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                retention: { ...current.retention, hourDays: value },
              }))
            }
          />
        </div>
      </Section>
      </div>

      <div
        role="tabpanel"
        id="server-settings-panel-maintenance"
        aria-labelledby="server-settings-tab-maintenance"
        hidden={activeTab !== "maintenance"}
      >
      <Section
        title="Maintenance"
        description="How often the plugin rolls up samples and applies retention."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Maintenance interval (seconds)"
            value={settings.maintenance.intervalSeconds}
            min={30}
            max={3600}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                maintenance: { ...current.maintenance, intervalSeconds: value },
              }))
            }
          />
        </div>
      </Section>
      </div>

      <div
        role="tabpanel"
        id="server-settings-panel-privacy"
        aria-labelledby="server-settings-tab-privacy"
        hidden={activeTab !== "privacy"}
      >
      <Section
        title="Privacy & diagnostics"
        description="Control what is stored and how much the plugin logs."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            label="Store player IPs"
            hint="Send online player addresses to the dashboard. Anyone with access to the Players or Geolocations tab can see them. Off by default."
            checked={settings.privacy.storeIps}
            onChange={(checked) =>
              patch((current) => ({
                ...current,
                privacy: { ...current.privacy, storeIps: checked },
              }))
            }
          />
          <Toggle
            label="Debug logging"
            hint="Verbose ServAns diagnostics in the Minecraft console."
            checked={settings.logging.debug}
            onChange={(checked) =>
              patch((current) => ({
                ...current,
                logging: { ...current.logging, debug: checked },
              }))
            }
          />
        </div>
      </Section>
      </div>

      <div
        role="tabpanel"
        id="server-settings-panel-alerts"
        aria-labelledby="server-settings-tab-alerts"
        hidden={activeTab !== "alerts"}
      >
      <Section
        title="Alerts & storage"
        description="Thresholds for the alerts shown on the overview. Discord webhook delivery is Premium-only."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            label="Alerts"
            hint="Show TPS, offline, restart, storage, trend, CPU and player warnings on the overview."
            checked={settings.alerts.enabled}
            onChange={(checked) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, enabled: checked },
              }))
            }
          />
          <Toggle
            label="Restart alerts"
            hint="Record restarts and notify when uptime resets."
            checked={settings.alerts.restartAlerts}
            onChange={(checked) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, restartAlerts: checked },
              }))
            }
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <NumberField
            label="Low TPS threshold"
            value={settings.alerts.tpsThreshold}
            min={1}
            max={20}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, tpsThreshold: value },
              }))
            }
          />
          <NumberField
            label="Offline after (minutes)"
            value={settings.alerts.offlineMinutes}
            min={1}
            max={1440}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, offlineMinutes: value },
              }))
            }
          />
          <NumberField
            label="Storage limit (GB, 0 = off)"
            value={settings.alerts.storageLimitGb}
            min={0}
            max={1000000}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, storageLimitGb: value },
              }))
            }
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <NumberField
            label="Memory growth (MB/hour, 0 = off)"
            value={settings.alerts.memoryTrendMbPerHour}
            min={0}
            max={100000}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, memoryTrendMbPerHour: value },
              }))
            }
          />
          <NumberField
            label="Disk-full horizon (days, 0 = off)"
            value={settings.alerts.diskForecastDays}
            min={0}
            max={365}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, diskForecastDays: value },
              }))
            }
          />
          <NumberField
            label="Sustained CPU (%, 0 = off)"
            value={settings.alerts.cpuHighPercent}
            min={0}
            max={100}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, cpuHighPercent: value },
              }))
            }
          />
          <NumberField
            label="CPU window (minutes)"
            value={settings.alerts.cpuSustainedMinutes}
            min={5}
            max={1440}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, cpuSustainedMinutes: value },
              }))
            }
          />
          <NumberField
            label="Player anomaly (%, 0 = off)"
            value={settings.alerts.playerAnomalyPercent}
            min={0}
            max={1000}
            onChange={(value) =>
              patch((current) => ({
                ...current,
                alerts: { ...current.alerts, playerAnomalyPercent: value },
              }))
            }
          />
        </div>
        <div className="mt-4">
          {premium ? (
            <>
              <TextField
                label="Discord webhook URL"
                value={settings.alerts.discordWebhook}
                placeholder="https://discord.com/api/webhooks/…"
                maxLength={500}
                onChange={(value) =>
                  patch((current) => ({
                    ...current,
                    alerts: { ...current.alerts, discordWebhook: value },
                  }))
                }
              />
              <p className="mt-1.5 text-[11px] text-ink-500">
                Alerts also resolve and notify on recovery. An offline server can only be announced once it
                sends a sample again, because nothing is collected while it is down.
              </p>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] p-3.5">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-amber-400/25 bg-amber-400/10">
                <Crown className="h-4 w-4 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink-100">
                  Discord webhook alerts are a Premium feature
                </p>
                <p className="mt-0.5 text-[11px] leading-4 text-ink-500">
                  Webhook delivery is available when the account that owns this server is on Premium.
                  Alerts still appear on the overview without it.
                  {settings.alerts.discordWebhook
                    ? " Your saved webhook is paused until this server is on Premium."
                    : ""}
                </p>
              </div>
              <Link href="/upgrade" className="btn-secondary h-8 text-xs">
                Upgrade
              </Link>
            </div>
          )}
        </div>
      </Section>
      </div>

      <div
        role="tabpanel"
        id="server-settings-panel-theme"
        aria-labelledby="server-settings-tab-theme"
        hidden={activeTab !== "theme"}
      >
      <Section
        title="Theme"
        description="Branding delivered to the plugin alongside the other settings."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Title"
            value={settings.theme.title}
            maxLength={60}
            onChange={(value) =>
              patch((current) => ({ ...current, theme: { ...current.theme, title: value } }))
            }
          />
          <ColorField
            label="Accent color"
            value={settings.theme.accentColor}
            onChange={(value) =>
              patch((current) => ({ ...current, theme: { ...current.theme, accentColor: value } }))
            }
          />
          <div className="sm:col-span-2">
            <TextField
              label="Logo URL"
              value={settings.theme.logoUrl}
              placeholder="https://example.com/logo.png"
              onChange={(value) =>
                patch((current) => ({ ...current, theme: { ...current.theme, logoUrl: value } }))
              }
            />
          </div>
        </div>

        <ThemePreview
          title={settings.theme.title}
          accentColor={settings.theme.accentColor}
          logoUrl={settings.theme.logoUrl}
          serverName={serverName}
        />
      </Section>
      </div>

      {error && (
        <p className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/[0.07] pt-5">
        <p className="text-xs text-ink-500">
          The plugin fetches these settings every 5 minutes. Invalid values are clamped to safe limits.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary h-9 text-xs"
            onClick={() => {
              setSettings(initialSettings);
              setSaved(false);
              setError("");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button type="submit" className="btn-primary h-9 text-xs" disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            {saving ? "Saving…" : saved ? "Saved" : "Save settings"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-sm font-medium text-ink-200">{title}</h2>
      <p className="mt-1 text-xs text-ink-500">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        type="number"
        className="input"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(Number(event.target.value) || min)}
      />
    </label>
  );
}

function TextField({
  label,
  value,
  placeholder,
  maxLength = 500,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  maxLength?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        className="input"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-12 cursor-pointer rounded-md border border-line/10 bg-ink-900 p-1"
        />
        <input
          className="input font-mono"
          value={value}
          maxLength={7}
          onChange={(event) => onChange(event.target.value)}
        />
      </span>
    </label>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line/[0.07] bg-overlay/[0.02] p-3.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-white"
      />
      <span className="min-w-0">
        <span className="block text-sm text-ink-100">{label}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-ink-500">{hint}</span>
      </span>
    </label>
  );
}

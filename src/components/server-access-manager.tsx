"use client";

import Link from "next/link";
import { Check, Crown, Loader2, Save, Share2, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import {
  DEFAULT_SERVER_SHARE_SECTIONS,
  SERVER_SECTIONS,
  SERVER_SECTION_INFO,
  type ServerSection,
  type ServerShare,
} from "@/lib/server-access";

export function ServerAccessManager({
  serverId,
  initialShares,
  inviteLimit,
}: {
  serverId: string;
  initialShares: ServerShare[];
  inviteLimit: number | null;
}) {
  const [shares, setShares] = useState<ServerShare[]>(initialShares);
  const atLimit = inviteLimit !== null && shares.length >= inviteLimit;

  return (
    <div className="space-y-6">
      <InviteCard
        serverId={serverId}
        shareCount={shares.length}
        inviteLimit={inviteLimit}
        atLimit={atLimit}
        onAdded={(next) => setShares(next)}
      />

      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4 text-ink-400" />
          <h2 className="text-sm font-medium text-ink-200">People with access</h2>
        </div>
        <p className="mt-1 text-xs text-ink-500">
          Shared accounts can only view the sections you tick. They never see keys, settings or server
          management.
        </p>

        {shares.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-white/10 px-4 py-8 text-center">
            <UserPlus className="mx-auto h-5 w-5 text-ink-500" />
            <p className="mt-2 text-sm text-ink-300">Only you can see this server.</p>
            <p className="mt-1 text-xs text-ink-500">Invite an account above to share it.</p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {shares.map((share) => (
              <ShareRow
                key={share.user_id}
                serverId={serverId}
                share={share}
                onSaved={(next) => setShares(next)}
                onRemoved={(next) => setShares(next)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function InviteCard({
  serverId,
  shareCount,
  inviteLimit,
  atLimit,
  onAdded,
}: {
  serverId: string;
  shareCount: number;
  inviteLimit: number | null;
  atLimit: boolean;
  onAdded: (shares: ServerShare[]) => void;
}) {
  const [email, setEmail] = useState("");
  const [sections, setSections] = useState<ServerSection[]>([
    ...DEFAULT_SERVER_SHARE_SECTIONS,
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sections.length === 0) {
      setError("Choose at least one section to share.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/servers/${serverId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, permissions: sections }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        shares?: ServerShare[];
      };
      if (!response.ok || !data.shares) {
        setError(data.error ?? "Could not share the server");
        return;
      }
      onAdded(data.shares);
      setEmail("");
      setSections([...DEFAULT_SERVER_SHARE_SECTIONS]);
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-ink-400" />
          <h2 className="text-sm font-medium text-ink-200">Invite someone</h2>
        </div>
        {inviteLimit === null ? (
          <span className="badge border-accent/20 bg-accent/10 text-accent">
            <Crown className="h-3 w-3" /> Unlimited invites
          </span>
        ) : (
          <span className={`badge ${atLimit ? "border-amber-500/20 bg-amber-500/10 text-amber-300" : ""}`}>
            {shareCount} of {inviteLimit} invites used
          </span>
        )}
      </div>
      <p className="mt-1 text-xs text-ink-500">
        Enter the email address of an existing ServAns account. They will see this server in their
        dashboard.
      </p>

      {atLimit ? (
        <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3">
          <p className="text-sm text-ink-200">
            The Free plan includes {inviteLimit} invites per server.
          </p>
          <p className="mt-1 text-xs text-ink-400">
            Remove someone below to invite a different account, or upgrade for unlimited invites.
          </p>
          <Link href="/upgrade" className="btn-secondary mt-3 h-8 px-3 text-xs">
            <Crown className="h-3.5 w-3.5" /> Upgrade to Premium
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4">
          <label className="block">
            <span className="label">Account email</span>
            <input
              type="email"
              className="input"
              value={email}
              placeholder="teammate@example.com"
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <div className="mt-4">
            <span className="label">What they can see</span>
            <SectionPicker value={sections} onChange={setSections} />
          </div>

          {error && (
            <p className="mt-4 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end">
            <button type="submit" className="btn-primary h-9 text-xs" disabled={busy}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
              {busy ? "Sharing…" : "Give access"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function ShareRow({
  serverId,
  share,
  onSaved,
  onRemoved,
}: {
  serverId: string;
  share: ServerShare;
  onSaved: (shares: ServerShare[]) => void;
  onRemoved: (shares: ServerShare[]) => void;
}) {
  const [sections, setSections] = useState<ServerSection[]>(share.permissions);
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (sections.length === 0) {
      setError("Choose at least one section.");
      return;
    }
    setBusy("save");
    setSaved(false);
    setError("");
    try {
      const response = await fetch(`/api/servers/${serverId}/shares`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: share.user_id, permissions: sections }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        shares?: ServerShare[];
      };
      if (!response.ok || !data.shares) {
        setError(data.error ?? "Could not update access");
        return;
      }
      onSaved(data.shares);
      setSaved(true);
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!window.confirm(`Remove access for ${share.email}?`)) {
      return;
    }
    setBusy("remove");
    setError("");
    try {
      const response = await fetch(`/api/servers/${serverId}/shares`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: share.user_id }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        shares?: ServerShare[];
      };
      if (!response.ok || !data.shares) {
        setError(data.error ?? "Could not remove access");
        return;
      }
      onRemoved(data.shares);
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-ink-800 text-xs font-semibold text-white">
            {(share.name || share.email).slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm text-white">{share.name}</p>
            <p className="truncate text-[11px] text-ink-500">{share.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={remove}
          disabled={busy !== null}
          className="btn-danger h-8 px-2.5 text-xs"
        >
          {busy === "remove" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          Remove
        </button>
      </div>

      <div className="mt-4">
        <SectionPicker value={sections} onChange={setSections} />
      </div>

      {error && <p className="mt-3 text-xs text-red-300">{error}</p>}

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={busy !== null}
          className="btn-secondary h-8 px-3 text-xs"
        >
          {busy === "save" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {busy === "save" ? "Saving…" : saved ? "Saved" : "Save access"}
        </button>
      </div>
    </div>
  );
}

function SectionPicker({
  value,
  onChange,
}: {
  value: ServerSection[];
  onChange: (value: ServerSection[]) => void;
}) {
  function toggle(section: ServerSection, checked: boolean) {
    const next = checked
      ? SERVER_SECTIONS.filter((item) => item === section || value.includes(item))
      : value.filter((item) => item !== section);
    onChange(next);
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {SERVER_SECTIONS.map((section) => {
        const info = SERVER_SECTION_INFO[section];
        const checked = value.includes(section);
        return (
          <label
            key={section}
            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors ${
              checked
                ? "border-white/20 bg-white/[0.05]"
                : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => toggle(section, event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-white"
            />
            <span className="min-w-0">
              <span className="block text-sm text-ink-100">{info.label}</span>
              <span className="mt-0.5 block text-[11px] leading-4 text-ink-500">{info.description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

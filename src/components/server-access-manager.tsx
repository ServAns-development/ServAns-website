"use client";

import Link from "next/link";
import {
  Check,
  Clock,
  Copy,
  Crown,
  Link2,
  Loader2,
  Plus,
  Save,
  Share2,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useState, useEffect } from "react";
import {
  DEFAULT_SERVER_SHARE_SECTIONS,
  MAX_ACTIVE_INVITES,
  SERVER_SECTIONS,
  SERVER_SECTION_INFO,
  type ServerSection,
  type ServerShare,
} from "@/lib/server-access";
import type { ServerInvite } from "@/lib/server-invites";
import { formatDateTime } from "@/lib/format";

export function ServerAccessManager({
  serverId,
  initialShares,
  initialInvites,
  inviteLimit,
}: {
  serverId: string;
  initialShares: ServerShare[];
  initialInvites: ServerInvite[];
  inviteLimit: number | null;
}) {
  const [shares, setShares] = useState<ServerShare[]>(initialShares);
  const atLimit = inviteLimit !== null && shares.length >= inviteLimit;

  return (
    <div className="space-y-6">
      <InviteLinkCard
        serverId={serverId}
        initialInvites={initialInvites}
        inviteLimit={inviteLimit}
        atLimit={atLimit}
      />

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

function InviteLinkCard({
  serverId,
  initialInvites,
  inviteLimit,
  atLimit,
}: {
  serverId: string;
  initialInvites: ServerInvite[];
  inviteLimit: number | null;
  atLimit: boolean;
}) {
  const [sections, setSections] = useState<ServerSection[]>([
    ...DEFAULT_SERVER_SHARE_SECTIONS,
  ]);
  const [invites, setInvites] = useState<ServerInvite[]>(initialInvites);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [createdUrl, setCreatedUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const atInviteLimit = invites.length >= MAX_ACTIVE_INVITES;

  useEffect(() => setMounted(true), []);

  async function copy(value: string, id: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    setCopied(id);
    window.setTimeout(() => setCopied(null), 1800);
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (sections.length === 0) {
      setError("Choose at least one section to share.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/servers/${serverId}/invites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions: sections }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        invite?: ServerInvite;
        url?: string;
      };
      if (!response.ok || !data.invite || !data.url) {
        setError(data.error ?? "Could not create an invite link");
        return;
      }
      setInvites((current) => [data.invite!, ...current]);
      setUrls((current) => ({ ...current, [data.invite!.id]: data.url! }));
      setCreatedUrl(data.url);
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    setRevoking(id);
    setError("");
    try {
      const response = await fetch(`/api/servers/${serverId}/invites`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite_id: id }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not revoke the invite link");
        return;
      }
      setInvites((current) => current.filter((invite) => invite.id !== id));
      setUrls((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setRevoking(null);
    }
  }

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-ink-400" />
          <h2 className="text-sm font-medium text-ink-200">Invite with a link</h2>
        </div>
        <span className="badge">
          <Clock className="h-3 w-3" /> Expires after 24 hours
        </span>
      </div>
      <p className="mt-1 text-xs text-ink-500">
        Choose what they can see, then share the link. Each link is single-use and expires one day
        after it is created. A server can have up to {MAX_ACTIVE_INVITES} active links at once.
      </p>

      {atLimit ? (
        <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3">
          <p className="text-sm text-ink-200">
            The Free plan includes {inviteLimit} shared accounts per server.
          </p>
          <p className="mt-1 text-xs text-ink-400">
            Remove someone below or upgrade for unlimited invites before creating a new link.
          </p>
          <Link href="/upgrade" className="btn-secondary mt-3 h-8 px-3 text-xs">
            <Crown className="h-3.5 w-3.5" /> Upgrade to Premium
          </Link>
        </div>
      ) : atInviteLimit ? (
        <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3">
          <p className="text-sm text-ink-200">
            {MAX_ACTIVE_INVITES} of {MAX_ACTIVE_INVITES} active invite links
          </p>
          <p className="mt-1 text-xs text-ink-400">
            Revoke an active link below or wait for one to expire before creating another.
          </p>
        </div>
      ) : (
        <form onSubmit={create} className="mt-4">
          <span className="label">What they can see</span>
          <SectionPicker value={sections} onChange={setSections} />

          {error && (
            <p className="mt-4 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end">
            <button type="submit" className="btn-primary h-9 text-xs" disabled={busy}>
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {busy ? "Creating…" : "Create invite link"}
            </button>
          </div>
        </form>
      )}

      {createdUrl && (
        <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] p-3.5">
          <p className="text-xs font-medium text-emerald-200">Invite link ready</p>
          <div className="mt-2 flex items-stretch gap-2">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-md border border-white/10 bg-[#050506] px-3 py-2 font-mono text-[11px] text-white">
              {createdUrl}
            </code>
            <button
              type="button"
              onClick={() => copy(createdUrl, "created")}
              className="btn-secondary shrink-0 px-3 text-xs"
            >
              {copied === "created" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied === "created" ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-ink-500">
            Share it with one person. The link is shown again only for links you create in this
            session.
          </p>
        </div>
      )}

      {invites.length > 0 && (
        <div className="mt-5 border-t border-white/[0.06] pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-200">Active links</p>
            <p className="text-[11px] text-ink-500">
              {invites.length} of {MAX_ACTIVE_INVITES}
            </p>
          </div>
          <div className="mt-2.5 space-y-2">
            {invites.map((invite) => {
              const url = urls[invite.id];
              return (
                <div
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] text-ink-300">
                      {invite.permissions
                        .map((section) => SERVER_SECTION_INFO[section].label)
                        .join(" · ")}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-500">
                      {mounted
                        ? `Expires ${formatDateTime(invite.expires_at)}`
                        : "Expires within 24 hours"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {url && (
                      <button
                        type="button"
                        onClick={() => copy(url, invite.id)}
                        className="btn-ghost h-7 px-2 text-[11px]"
                      >
                        {copied === invite.id ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copied === invite.id ? "Copied" : "Copy"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => revoke(invite.id)}
                      disabled={revoking !== null}
                      className="btn-ghost h-7 px-2 text-[11px] text-red-300 hover:text-red-200"
                    >
                      {revoking === invite.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Trash2 className="h-3 w-3" />
                      )}
                      Revoke
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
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

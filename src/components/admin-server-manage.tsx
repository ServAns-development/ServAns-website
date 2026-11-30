"use client";

import { Check, KeyRound, Loader2, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyPanel } from "./key-panel";

export type AdminOwnerOption = {
  id: string;
  name: string;
  email: string;
};

export function AdminServerManage({
  serverId,
  serverName,
  ownerId,
  owners,
  appUrl,
}: {
  serverId: string;
  serverName: string;
  ownerId: string;
  owners: AdminOwnerOption[];
  appUrl: string;
}) {
  const router = useRouter();
  const [rotating, setRotating] = useState(false);
  const [reassigning, setReassigning] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState(ownerId);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");

  async function rotate() {
    if (
      !window.confirm(
        "Rotate the key? The current key stops working immediately, so the plugin must be updated with the new one.",
      )
    ) {
      return;
    }
    setRotating(true);
    setError("");
    setFlash("");
    try {
      const response = await fetch(`/api/servers/${serverId}/rotate`, { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as { error?: string; key?: string };
      if (!response.ok || !data.key) {
        setError(data.error ?? "Could not rotate the key.");
        return;
      }
      setNewKey(data.key);
      router.refresh();
    } catch {
      setError("Could not rotate the key.");
    } finally {
      setRotating(false);
    }
  }

  async function reassign() {
    if (selectedOwner === ownerId) {
      return;
    }
    const target = owners.find((owner) => owner.id === selectedOwner);
    if (
      !window.confirm(
        `Make ${target?.name ?? "this account"} the owner of "${serverName}"? The current owner loses access unless it is shared back.`,
      )
    ) {
      return;
    }

    setReassigning(true);
    setError("");
    setFlash("");
    try {
      const response = await fetch(`/api/admin/servers/${serverId}/owner`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedOwner }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not reassign the owner.");
        return;
      }
      setFlash(`Ownership moved to ${target?.name ?? "the selected account"}.`);
      router.refresh();
    } catch {
      setError("Could not reassign the owner.");
    } finally {
      setReassigning(false);
    }
  }

  return (
    <>
      <div className="card p-5">
        <h2 className="text-sm font-medium text-white">Server management</h2>
        <p className="mt-1 text-xs leading-5 text-ink-500">
          Admin actions apply immediately. The owner controls the plugin key and server settings.
        </p>

        <div className="mt-4 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-300">
            <KeyRound className="h-3.5 w-3.5" /> Plugin key
          </p>
          <p className="mt-1 text-[11px] leading-4 text-ink-500">
            Rotating invalidates the current key. The plugin must be updated right away.
          </p>
          <button
            type="button"
            onClick={rotate}
            disabled={rotating}
            className="btn-secondary mt-2.5 h-8 px-2.5 text-[11px]"
          >
            {rotating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" />
            )}
            {rotating ? "Rotating…" : "Rotate key"}
          </button>
        </div>

        <div className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-300">
            <UserRound className="h-3.5 w-3.5" /> Owner
          </p>
          <p className="mt-1 text-[11px] leading-4 text-ink-500">
            Move this server to another account. If the new owner was a share, that share is removed.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <select
              className="input h-8 min-w-0 flex-1 text-xs"
              value={selectedOwner}
              onChange={(event) => setSelectedOwner(event.target.value)}
              aria-label="Server owner"
            >
              {owners.map((owner) => (
                <option key={owner.id} value={owner.id}>
                  {owner.name} — {owner.email}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={reassign}
              disabled={reassigning || selectedOwner === ownerId}
              className="btn-secondary h-8 px-2.5 text-[11px]"
            >
              {reassigning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UserRound className="h-3.5 w-3.5" />
              )}
              {reassigning ? "Saving…" : "Reassign"}
            </button>
          </div>
        </div>

        {error && <p className="mt-3 text-xs text-red-300">{error}</p>}
        {flash && !error && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
            <Check className="h-3.5 w-3.5" /> {flash}
          </p>
        )}
      </div>

      {newKey && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-white/10 bg-ink-900 p-5 shadow-glow">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-white">New server key</h2>
                <p className="mt-1 text-sm text-ink-400">
                  Give this key to the owner, then update the plugin config.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewKey(null)}
                className="btn-ghost h-8 w-8 p-0"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <KeyPanel apiKey={newKey} appUrl={appUrl} />
            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setNewKey(null)} className="btn-primary">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import { KeyRound, Loader2, Pencil, Settings, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyPanel } from "./key-panel";

export function ServerActions({
  serverId,
  serverName,
  appUrl,
}: {
  serverId: string;
  serverName: string;
  appUrl: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"rename" | "delete" | "rotate" | null>(null);
  const [error, setError] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);

  async function rename() {
    const name = window.prompt("Rename server", serverName);
    if (!name || name.trim() === serverName) {
      return;
    }
    setBusy("rename");
    setError("");
    const response = await fetch(`/api/servers/${serverId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setBusy(null);
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not rename the server");
      return;
    }
    router.refresh();
  }

  async function rotate() {
    if (!window.confirm("Rotate the key? The current key stops working immediately, so the plugin must be updated with the new one.")) {
      return;
    }
    setBusy("rotate");
    setError("");
    const response = await fetch(`/api/servers/${serverId}/rotate`, { method: "POST" });
    const data = (await response.json().catch(() => ({}))) as { error?: string; key?: string };
    setBusy(null);
    if (!response.ok || !data.key) {
      setError(data.error ?? "Could not rotate the key");
      return;
    }
    setNewKey(data.key);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(`Delete "${serverName}"? All of its analytics history will be removed.`)) {
      return;
    }
    setBusy("delete");
    setError("");
    const response = await fetch(`/api/servers/${serverId}`, { method: "DELETE" });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not delete the server");
      setBusy(null);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/dashboard/servers/${serverId}/settings`}
          className="btn-secondary h-9 text-xs"
        >
          <Settings className="h-3.5 w-3.5" />
          Settings
        </Link>
        <button type="button" onClick={rename} disabled={busy !== null} className="btn-secondary h-9 text-xs">
          {busy === "rename" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Pencil className="h-3.5 w-3.5" />}
          Rename
        </button>
        <button type="button" onClick={rotate} disabled={busy !== null} className="btn-secondary h-9 text-xs">
          {busy === "rotate" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
          Rotate key
        </button>
        <button type="button" onClick={remove} disabled={busy !== null} className="btn-danger h-9 text-xs">
          {busy === "delete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          Delete
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}

      {newKey && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-xl border border-white/10 bg-ink-900 p-5 shadow-glow">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-white">New server key</h2>
                <p className="mt-1 text-sm text-ink-400">Update the plugin config, then restart the server.</p>
              </div>
              <button type="button" onClick={() => setNewKey(null)} className="btn-ghost h-8 w-8 p-0">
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

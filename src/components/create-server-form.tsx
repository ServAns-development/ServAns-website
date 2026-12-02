"use client";

import { ArrowLeft, ArrowRight, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyPanel } from "./key-panel";
import { InstallPluginCard } from "./install-plugin-card";

type CreatedServer = {
  id: string;
  name: string;
};

export function CreateServerForm({ appUrl, limit }: { appUrl: string; limit: number | null }) {
  const router = useRouter();
  const [name, setName] = useState("My Minecraft Server");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedServer | null>(null);
  const [apiKey, setApiKey] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/servers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = (await response.json()) as {
        error?: string;
        key?: string;
        server?: CreatedServer;
      };
      if (!response.ok || !data.server || !data.key) {
        setError(data.error ?? "Could not create the server");
        return;
      }
      setCreated(data.server);
      setApiKey(data.key);
      router.refresh();
    } catch {
      setError("Could not reach the dashboard. Try again.");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <div className="space-y-6">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Server created
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-white">{created.name}</h1>
          <p className="mt-1 text-sm text-ink-400">
            Download the plugin, then connect it with the key below.
          </p>
        </div>

        <InstallPluginCard />

        <div className="card p-5 sm:p-6">
          <p className="text-[11px] font-medium uppercase tracking-wider text-ink-500">Step 2</p>
          <h2 className="mt-0.5 mb-4 text-base font-semibold text-white">Connect it with your key</h2>
          <KeyPanel apiKey={apiKey} appUrl={appUrl} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/dashboard/servers/${created.id}`} className="btn-primary">
            Open server <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/dashboard" className="btn-secondary">
            Back to overview
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl">
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-white">Add a server</h1>
      <p className="mt-1 text-sm text-ink-400">
        Give it a name. You will get a key to paste into the plugin.
      </p>

      <form onSubmit={submit} className="card mt-6 space-y-5 p-5 sm:p-6">
        <div>
          <label className="label" htmlFor="server-name">
            Server name
          </label>
          <input
            id="server-name"
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            placeholder="My Minecraft Server"
            autoFocus
          />
          <p className="mt-2 text-xs text-ink-500">Shown on the dashboard. You can rename it later.</p>
        </div>

        {error && (
          <p className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
          <p className="text-xs text-ink-500">
            {limit === null
              ? "Unlimited servers on your plan"
              : `Free plan: up to ${limit} servers · Premium: unlimited`}
          </p>
          <button type="submit" className="btn-primary" disabled={loading || !name.trim()}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {loading ? "Creating…" : "Create server"}
          </button>
        </div>
      </form>
    </div>
  );
}

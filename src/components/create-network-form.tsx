"use client";

import { ArrowLeft, ArrowRight, Loader2, Network, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NetworkKeyPanel } from "./network-key-panel";

type CreatedNetwork = {
  id: string;
  name: string;
};

export function CreateNetworkForm({
  appUrl,
  limit,
}: {
  appUrl: string;
  limit: number | null;
}) {
  const router = useRouter();
  const [name, setName] = useState("My Network");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<CreatedNetwork | null>(null);
  const [networkKey, setNetworkKey] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/networks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = (await response.json()) as {
        error?: string;
        key?: string;
        network?: CreatedNetwork;
      };
      if (!response.ok || !data.network || !data.key) {
        setError(data.error ?? "Could not create the network");
        return;
      }
      setCreated(data.network);
      setNetworkKey(data.key);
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
            Network created
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">{created.name}</h1>
          <p className="mt-1 text-sm text-ink-400">
            Install ServAns on your proxy and each backend, then connect them with the key below.
          </p>
        </div>

        <div className="card p-5 sm:p-6">
          <p className="text-[11px] font-medium uppercase tracking-wider text-ink-500">
            Connect proxy and backends
          </p>
          <h2 className="mt-0.5 mb-4 text-base font-semibold text-fg">Your network key</h2>
          <NetworkKeyPanel networkKey={networkKey} appUrl={appUrl} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/dashboard/networks/${created.id}`} className="btn-primary">
            Open network <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/dashboard/servers#networks" className="btn-secondary">
            Back to servers
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl">
      <Link
        href="/dashboard/servers#networks"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-fg"
      >
        <ArrowLeft className="h-4 w-4" /> Servers
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-fg">Create a network</h1>
      <p className="mt-1 text-sm text-ink-400">
        A network links a Velocity or BungeeCord proxy with any number of backend servers.
      </p>

      <form onSubmit={submit} className="card mt-6 space-y-5 p-5 sm:p-6">
        <div>
          <label className="label" htmlFor="network-name">
            Network name
          </label>
          <input
            id="network-name"
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            placeholder="My Network"
            autoFocus
          />
          <p className="mt-2 text-xs text-ink-500">
            Shown on the dashboard. You can rename it later.
          </p>
        </div>

        {error && (
          <p className="rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-line/[0.07] pt-5">
          <p className="text-xs text-ink-500">
            {limit === null
              ? "Unlimited networks on your plan"
              : `Free plan: up to ${limit} network \u00b7 Premium: unlimited`}
          </p>
          <button type="submit" className="btn-primary" disabled={loading || !name.trim()}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Network className="h-4 w-4" />}
            {loading ? "Creating..." : "Create network"}
          </button>
        </div>
      </form>
    </div>
  );
}

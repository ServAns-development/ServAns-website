"use client";

import { AlertTriangle, Check, Copy } from "lucide-react";
import { useState } from "react";

export function NetworkKeyPanel({
  networkKey,
  appUrl,
}: {
  networkKey: string;
  appUrl: string;
}) {
  const [copied, setCopied] = useState<"key" | "backend" | "proxy" | null>(null);

  const backend = `cloud:\n  enabled: true\n  url: '${appUrl}'\n  key: '<server key>'\nnetwork:\n  key: '${networkKey}'\n  server-name: 'lobby'`;
  const proxy = `cloud:\n  enabled: true\n  url: '${appUrl}'\n  key: '${networkKey}'\n  timeout-seconds: 10\nproxy:\n  name: 'My Proxy'\n  interval-seconds: 10`;

  async function copy(value: string, kind: "key" | "backend" | "proxy") {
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
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1800);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] p-3.5 text-sm text-amber-200/90">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          This network key is shown once. Anyone with it can connect a proxy or backend to this
          network, so store it safely.
        </p>
      </div>

      <div>
        <p className="label">Network key</p>
        <div className="flex items-stretch gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto rounded-md border border-line/10 bg-ink-950 px-3 py-2.5 font-mono text-sm text-fg">
            {networkKey}
          </code>
          <button
            type="button"
            onClick={() => copy(networkKey, "key")}
            className="btn-secondary shrink-0 px-3"
          >
            {copied === "key" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied === "key" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="label mb-0">Proxy config (plugins/ServAns/config.yml)</p>
          <button
            type="button"
            onClick={() => copy(proxy, "proxy")}
            className="btn-ghost h-7 px-2 text-xs"
          >
            {copied === "proxy" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === "proxy" ? "Copied" : "Copy proxy config"}
          </button>
        </div>
        <pre className="code-block whitespace-pre">{proxy}</pre>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="label mb-0">Each backend server config</p>
          <button
            type="button"
            onClick={() => copy(backend, "backend")}
            className="btn-ghost h-7 px-2 text-xs"
          >
            {copied === "backend" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === "backend" ? "Copied" : "Copy backend config"}
          </button>
        </div>
        <pre className="code-block whitespace-pre">{backend}</pre>
        <p className="mt-2 text-xs leading-5 text-ink-500">
          Keep each server&apos;s existing <code className="kbd">cloud.key</code>. Add the network key
          under <code className="kbd">network</code> and set{" "}
          <code className="kbd">server-name</code> to the same name the proxy uses for that server.
        </p>
      </div>

      <ol className="space-y-2 text-sm text-ink-300">
        <li className="flex gap-2">
          <span className="font-mono text-xs text-ink-500">1.</span>
          Paste the proxy block into the proxy&apos;s <code className="kbd">config.yml</code>{" "}
          (<code className="kbd">plugins/servans/</code> on Velocity,{" "}
          <code className="kbd">plugins/ServAns/</code> on BungeeCord) and restart it.
        </li>
        <li className="flex gap-2">
          <span className="font-mono text-xs text-ink-500">2.</span>
          Add the network block to every backend server that should appear in this network.
        </li>
        <li className="flex gap-2">
          <span className="font-mono text-xs text-ink-500">3.</span>
          Online players and backend health appear within about 15 seconds.
        </li>
      </ol>
    </div>
  );
}

"use client";

import { AlertTriangle, Check, Copy } from "lucide-react";
import { useState } from "react";

export function KeyPanel({ apiKey, appUrl }: { apiKey: string; appUrl: string }) {
  const [copied, setCopied] = useState<"key" | "config" | null>(null);

  const config = `cloud:\n  enabled: true\n  url: '${appUrl}'\n  key: '${apiKey}'`;

  async function copy(value: string, kind: "key" | "config") {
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
        <p>This key is shown once. Store it safely — anyone with it can push data to this server.</p>
      </div>

      <div>
        <p className="label">Server key</p>
        <div className="flex items-stretch gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto rounded-md border border-white/10 bg-[#050506] px-3 py-2.5 font-mono text-sm text-white">
            {apiKey}
          </code>
          <button
            type="button"
            onClick={() => copy(apiKey, "key")}
            className="btn-secondary shrink-0 px-3"
          >
            {copied === "key" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied === "key" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="label mb-0">Add to plugins/ServAns/config.yml</p>
          <button
            type="button"
            onClick={() => copy(config, "config")}
            className="btn-ghost h-7 px-2 text-xs"
          >
            {copied === "config" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === "config" ? "Copied" : "Copy config"}
          </button>
        </div>
        <pre className="code-block whitespace-pre">{config}</pre>
      </div>

      <ol className="space-y-2 text-sm text-ink-300">
        <li className="flex gap-2">
          <span className="font-mono text-xs text-ink-500">1.</span>
          Paste the block above into the plugin config.
        </li>
        <li className="flex gap-2">
          <span className="font-mono text-xs text-ink-500">2.</span>
          Restart the Minecraft server to load the new key.
        </li>
        <li className="flex gap-2">
          <span className="font-mono text-xs text-ink-500">3.</span>
          Samples appear here within about a minute.
        </li>
      </ol>
    </div>
  );
}

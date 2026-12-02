import { ArrowUpRight, Download, Puzzle } from "lucide-react";

/** Download prompt for the ServAns plugin, shown after a server is created. */
export function InstallPluginCard() {
  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04]">
          <Puzzle className="h-5 w-5 text-accent" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-ink-500">Step 1</p>
          <h2 className="mt-0.5 text-base font-semibold text-white">Install the plugin</h2>
          <p className="mt-1.5 max-w-prose text-sm leading-6 text-ink-400">
            Download the latest ServAns release, then put the <code className="kbd">.jar</code> in your
            server&apos;s <code className="kbd">plugins</code> folder and restart it. Paper, Purpur and
            Folia are supported.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href="https://github.com/ServAns-development/ServAns/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              <Download className="h-4 w-4" />
              Download plugin
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <span className="text-[11px] text-ink-500">Latest release on GitHub</span>
          </div>
        </div>
      </div>
    </div>
  );
}

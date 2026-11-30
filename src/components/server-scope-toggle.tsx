import Link from "next/link";

export type ServerScope = "all" | "mine";

/**
 * Segmented control that switches a server list between everything the account
 * can see and only the servers it owns. The scope lives in the URL so both
 * pages and the back button behave predictably.
 */
export function ServerScopeToggle({
  scope,
  basePath,
  allCount,
  mineCount,
}: {
  scope: ServerScope;
  basePath: string;
  allCount: number;
  mineCount: number;
}) {
  const options = [
    { value: "all" as const, label: "All servers", count: allCount, href: basePath },
    { value: "mine" as const, label: "Your servers", count: mineCount, href: `${basePath}?scope=mine` },
  ];

  return (
    <div
      role="group"
      aria-label="Server scope"
      className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.03] p-0.5"
    >
      {options.map((option) => {
        const active = option.value === scope;
        return (
          <Link
            key={option.value}
            href={option.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              active ? "bg-white/[0.09] text-white" : "text-ink-400 hover:text-white"
            }`}
          >
            {option.label}
            <span className={`ml-1.5 text-[10px] ${active ? "text-ink-300" : "text-ink-600"}`}>
              {option.count}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

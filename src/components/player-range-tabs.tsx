import Link from "next/link";

/**
 * Small link-based range switcher used by the player growth and retention
 * pages. Kept as a server component so the choice survives refreshes.
 */
export function PlayerRangeTabs({
  basePath,
  current,
  options,
}: {
  basePath: string;
  current: number;
  options: number[];
}) {
  return (
    <div className="flex justify-end">
      <div className="flex rounded-md border border-line/10 bg-ink-900 p-0.5">
        {options.map((option) => (
          <Link
            key={option}
            href={`${basePath}?range=${option}`}
            className={`rounded px-2.5 py-1 text-xs transition-colors ${
              option === current ? "bg-fg text-canvas" : "text-ink-400 hover:text-fg"
            }`}
          >
            {option}d
          </Link>
        ))}
      </div>
    </div>
  );
}

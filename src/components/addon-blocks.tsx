import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type {
  AddonBarItem,
  AddonBlock,
  AddonListItem,
  AddonProgressItem,
  AddonStatItem,
  AddonTableBlock,
  AddonTone,
} from "@/lib/addons-shared";
import { addonIcon } from "@/lib/addon-icons";

const TONE_TEXT: Record<AddonTone, string> = {
  default: "text-ink-100",
  accent: "text-fg",
  good: "text-emerald-300",
  warn: "text-amber-300",
  bad: "text-red-300",
};

const TONE_BAR: Record<AddonTone, string> = {
  default: "bg-ink-300",
  accent: "bg-fg",
  good: "bg-emerald-400",
  warn: "bg-amber-400",
  bad: "bg-red-400",
};

const TONE_BADGE: Record<AddonTone, string> = {
  default: "border-line/10 bg-overlay/[0.04] text-ink-300",
  accent: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  good: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  warn: "border-amber-400/25 bg-amber-400/10 text-amber-300",
  bad: "border-red-400/25 bg-red-400/10 text-red-300",
};

function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

function EmptyBlock() {
  return <p className="text-xs text-ink-500">No data reported yet.</p>;
}

function BlockCard({
  title,
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      {(title || subtitle) && (
        <header className="border-b border-line/[0.06] px-4 py-3 sm:px-5">
          {title && <h3 className="text-sm font-medium text-ink-100">{title}</h3>}
          {subtitle && <p className="mt-0.5 text-xs leading-5 text-ink-500">{subtitle}</p>}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function StatGrid({ items, wide }: { items: AddonStatItem[]; wide: boolean }) {
  if (items.length === 0) {
    return <EmptyBlock />;
  }
  const columns = wide
    ? "sm:grid-cols-2 xl:grid-cols-4"
    : items.length <= 3
      ? "sm:grid-cols-3"
      : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid gap-3 ${columns}`}>
      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className="rounded-lg border border-line/[0.07] bg-overlay/[0.02] px-3.5 py-3"
        >
          <p className="truncate text-[10px] uppercase tracking-wider text-ink-500">{item.label}</p>
          <p
            className={`mt-1.5 break-words font-mono text-xl font-medium tracking-tight ${
              TONE_TEXT[item.tone ?? "default"]
            }`}
          >
            {item.value || "—"}
          </p>
          {item.hint && <p className="mt-0.5 text-[11px] leading-4 text-ink-500">{item.hint}</p>}
        </div>
      ))}
    </div>
  );
}

function AddonTableView({ block }: { block: AddonTableBlock }) {
  return (
    <section className="card overflow-hidden">
      {(block.title || block.subtitle) && (
        <header className="border-b border-line/[0.06] px-4 py-3 sm:px-5">
          {block.title && <h3 className="text-sm font-medium text-ink-100">{block.title}</h3>}
          {block.subtitle && (
            <p className="mt-0.5 text-xs leading-5 text-ink-500">{block.subtitle}</p>
          )}
        </header>
      )}
      {block.rows.length === 0 ? (
        <div className="p-4 sm:p-5">
          <p className="text-xs text-ink-500">{block.empty ?? "No rows reported yet."}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead>
              <tr className="border-b border-line/[0.06]">
                {block.columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={`whitespace-nowrap px-4 py-2.5 text-[10px] font-medium uppercase tracking-wider text-ink-500 ${
                      column.align === "right"
                        ? "text-right"
                        : column.align === "center"
                          ? "text-center"
                          : "text-left"
                    }`}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className="border-b border-line/[0.05] last:border-b-0 hover:bg-overlay/[0.02]"
                >
                  {block.columns.map((column, columnIndex) => (
                    <td
                      key={column.key}
                      className={`max-w-[360px] truncate px-4 py-2.5 text-xs ${
                        columnIndex === 0 ? "font-medium text-ink-100" : "text-ink-300"
                      } ${
                        column.align === "right"
                          ? "text-right font-mono"
                          : column.align === "center"
                            ? "text-center"
                            : "text-left"
                      }`}
                      title={row[column.key]}
                    >
                      {row[column.key] || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ListRow({ item }: { item: AddonListItem }) {
  const Icon = addonIcon(item.icon);
  const content = (
    <>
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-overlay/[0.04]">
        <Icon className="h-4 w-4 text-ink-200" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-ink-100">{item.title}</p>
        {item.subtitle && (
          <p className="mt-0.5 text-xs leading-5 text-ink-500">{item.subtitle}</p>
        )}
      </div>
      {item.value && (
        <span className={`shrink-0 font-mono text-sm ${TONE_TEXT[item.tone ?? "default"]}`}>
          {item.value}
        </span>
      )}
      {item.href && <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-500" />}
    </>
  );
  const className =
    "flex items-center gap-3 rounded-lg border border-line/[0.07] bg-overlay/[0.02] px-3.5 py-3";
  if (item.href) {
    return (
      <SmartLink
        href={item.href}
        className={`${className} transition-colors hover:border-line/20 hover:bg-overlay/[0.05]`}
      >
        {content}
      </SmartLink>
    );
  }
  return <div className={className}>{content}</div>;
}

function formatCompact(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  if (Math.abs(value) >= 10_000) {
    return Math.round(value).toLocaleString("en-US");
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function ProgressRows({ items }: { items: AddonProgressItem[] }) {
  if (items.length === 0) {
    return <EmptyBlock />;
  }
  return (
    <div className="space-y-4">
      {items.map((item, index) => {
        const pct = Math.max(0, Math.min(100, (item.value / item.max) * 100));
        const tone = item.tone ?? "default";
        const unit = item.unit ? (item.unit === "%" ? "%" : ` ${item.unit}`) : "";
        return (
          <div key={`${item.label}-${index}`}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-sm text-ink-200">{item.label}</p>
              <p className={`shrink-0 font-mono text-xs ${TONE_TEXT[tone]}`}>
                {formatCompact(item.value)}
                {item.unit === "%" ? "%" : ` / ${formatCompact(item.max)}${unit}`}
              </p>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-overlay/[0.08]">
              <div
                className={`h-full rounded-full ${TONE_BAR[tone]}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {item.hint && <p className="mt-1 text-[11px] text-ink-500">{item.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}

function BarRows({ items }: { items: AddonBarItem[] }) {
  if (items.length === 0) {
    return <EmptyBlock />;
  }
  let peak = 1;
  for (const item of items) {
    peak = Math.max(peak, item.value, item.value2 ?? 0);
  }
  return (
    <div className="space-y-2.5">
      {items.map((item, index) => {
        const tone = item.tone ?? "default";
        const width = Math.max(0, Math.min(100, (item.value / peak) * 100));
        const width2 =
          item.value2 === undefined ? null : Math.max(0, Math.min(100, (item.value2 / peak) * 100));
        return (
          <div
            key={`${item.label}-${index}`}
            className="flex items-center gap-3"
            title={item.hint}
          >
            <span className="w-28 shrink-0 truncate text-xs text-ink-400 sm:w-40">{item.label}</span>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="h-2 overflow-hidden rounded-full bg-overlay/[0.06]">
                <div
                  className={`h-full rounded-full ${TONE_BAR[tone]}`}
                  style={{ width: `${width}%` }}
                />
              </div>
              {width2 !== null && (
                <div className="h-1.5 overflow-hidden rounded-full bg-overlay/[0.06]">
                  <div
                    className="h-full rounded-full bg-ink-500"
                    style={{ width: `${width2}%` }}
                  />
                </div>
              )}
            </div>
            <span className="w-24 shrink-0 text-right font-mono text-xs text-ink-300">
              {formatCompact(item.value)}
              {item.value2 !== undefined ? ` / ${formatCompact(item.value2)}` : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function AddonBlockView({ block }: { block: AddonBlock }) {
  switch (block.type) {
    case "heading":
      return (
        <div className="pt-2">
          <h2 className="text-base font-semibold tracking-tight text-fg">{block.title}</h2>
          {block.subtitle && <p className="mt-1 text-sm text-ink-400">{block.subtitle}</p>}
        </div>
      );
    case "divider":
      return <hr className="border-line/[0.08]" />;
    case "stats":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          <StatGrid items={block.items} wide={block.items.length > 4} />
        </BlockCard>
      );
    case "keyvalue":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          {block.items.length === 0 ? (
            <EmptyBlock />
          ) : (
            <dl className="divide-y divide-line/[0.06]">
              {block.items.map((item, index) => (
                <div
                  key={`${item.label}-${index}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 first:pt-0 last:pb-0"
                >
                  <dt className="text-sm text-ink-400">
                    {item.label}
                    {item.hint && <span className="ml-2 text-[11px] text-ink-500">{item.hint}</span>}
                  </dt>
                  <dd
                    className={`min-w-0 break-words text-right font-mono text-sm ${
                      TONE_TEXT[item.tone ?? "default"]
                    }`}
                  >
                    {item.value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </BlockCard>
      );
    case "text":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-300">
            {block.text}
          </p>
        </BlockCard>
      );
    case "table":
      return <AddonTableView block={block} />;
    case "list":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          {block.items.length === 0 ? (
            <EmptyBlock />
          ) : (
            <div className="space-y-2">
              {block.items.map((item, index) => (
                <ListRow key={`${item.title}-${index}`} item={item} />
              ))}
            </div>
          )}
        </BlockCard>
      );
    case "progress":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          <ProgressRows items={block.items} />
        </BlockCard>
      );
    case "bars":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          <BarRows items={block.items} />
        </BlockCard>
      );
    case "badges":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          {block.items.length === 0 ? (
            <EmptyBlock />
          ) : (
            <div className="flex flex-wrap gap-2">
              {block.items.map((item, index) => (
                <span
                  key={`${item.label}-${index}`}
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    TONE_BADGE[item.tone ?? "default"]
                  }`}
                >
                  {item.label}
                </span>
              ))}
            </div>
          )}
        </BlockCard>
      );
    case "links":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          {block.items.length === 0 ? (
            <EmptyBlock />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {block.items.map((item, index) => (
                <SmartLink
                  key={`${item.label}-${index}`}
                  href={item.href}
                  className="group flex items-start justify-between gap-3 rounded-lg border border-line/[0.07] bg-overlay/[0.02] px-3.5 py-3 transition-colors hover:border-line/20 hover:bg-overlay/[0.05]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink-100">
                      {item.label}
                    </span>
                    {item.description && (
                      <span className="mt-0.5 block text-xs leading-5 text-ink-500">
                        {item.description}
                      </span>
                    )}
                  </span>
                  <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-500 transition-colors group-hover:text-fg" />
                </SmartLink>
              ))}
            </div>
          )}
        </BlockCard>
      );
    case "json":
      return (
        <BlockCard title={block.title} subtitle={block.subtitle}>
          <pre className="code-block whitespace-pre-wrap break-words text-[11.5px]">
            {JSON.stringify(block.data ?? null, null, 2)}
          </pre>
        </BlockCard>
      );
    default:
      return null;
  }
}

export function AddonBlocks({ blocks }: { blocks: AddonBlock[] }) {
  if (blocks.length === 0) {
    return null;
  }
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => (
        <AddonBlockView key={index} block={block} />
      ))}
    </div>
  );
}

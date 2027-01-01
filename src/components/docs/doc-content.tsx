import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import type { DocBlock } from "@/lib/docs/types";

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

/** Renders the tiny inline markdown subset used by docs content. */
export function DocInline({ text }: { text: string }) {
  return <>{renderInline(text, "i")}</>;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let index = 0;
  let match: RegExpExecArray | null;
  INLINE_PATTERN.lastIndex = 0;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${index++}`;

    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key} className="font-medium text-ink-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded border border-line/10 bg-ink-900 px-1 py-0.5 font-mono text-[12px] text-ink-100"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (!linkMatch) {
        nodes.push(token);
      } else {
        const [, label, href] = linkMatch;
        const external = /^https?:\/\//.test(href);
        nodes.push(
          external ? (
            <a
              key={key}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg underline decoration-line/25 underline-offset-4 hover:decoration-fg"
            >
              {label}
            </a>
          ) : (
            <Link
              key={key}
              href={href}
              className="text-fg underline decoration-line/25 underline-offset-4 hover:decoration-fg"
            >
              {label}
            </Link>
          )
        );
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function Callout({ tone = "info", title, text }: { tone?: "info" | "warn"; title?: string; text: string }) {
  const warn = tone === "warn";
  return (
    <div
      className={`rounded-md border-l-2 px-4 py-3 ${
        warn
          ? "border-amber-400/70 bg-amber-400/[0.06]"
          : "border-[var(--accent-ink,#3291ff)] bg-[var(--accent-ink,#3291ff)]/[0.06]"
      }`}
    >
      {title && <p className="text-sm font-medium text-fg">{title}</p>}
      <p className={`text-sm leading-6 text-ink-300 ${title ? "mt-1" : ""}`}>
        <DocInline text={text} />
      </p>
    </div>
  );
}

export function DocBlocks({ blocks }: { blocks: DocBlock[] }) {
  return (
    <div className="mt-5 space-y-4">
      {blocks.map((block, index) => {
        const key = `b-${index}`;
        switch (block.kind) {
          case "p":
            return (
              <p key={key} className="text-sm leading-7 text-ink-300">
                <DocInline text={block.text} />
              </p>
            );
          case "list":
            return block.ordered ? (
              <ol key={key} className="list-decimal space-y-2 pl-5 text-sm leading-7 text-ink-300 marker:text-ink-600">
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`} className="pl-1">
                    <DocInline text={item} />
                  </li>
                ))}
              </ol>
            ) : (
              <ul key={key} className="list-disc space-y-2 pl-5 text-sm leading-7 text-ink-300 marker:text-ink-600">
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`} className="pl-1">
                    <DocInline text={item} />
                  </li>
                ))}
              </ul>
            );
          case "code":
            return (
              <figure key={key} className="overflow-hidden rounded-lg border border-line/10 bg-ink-950">
                <figcaption className="flex items-center justify-between gap-3 border-b border-line/[0.07] px-4 py-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-500">
                    {block.caption ?? block.language ?? "code"}
                  </span>
                  <CopyButton value={block.code} className="btn-ghost h-7 px-2 text-[11px]" />
                </figcaption>
                <pre className="code-block overflow-x-auto rounded-none border-0 bg-transparent p-4">
                  <code className="font-mono text-[12.5px] leading-6 text-ink-200">{block.code}</code>
                </pre>
              </figure>
            );
          case "table":
            return (
              <div key={key} className="overflow-x-auto rounded-lg border border-line/10">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-line/10 bg-overlay/[0.03]">
                      {block.head.map((cell, cellIndex) => (
                        <th
                          key={`${key}-h-${cellIndex}`}
                          className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-ink-400"
                        >
                          <DocInline text={cell} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={`${key}-r-${rowIndex}`} className="border-b border-line/[0.07] last:border-0">
                        {row.map((cell, cellIndex) => (
                          <td
                            key={`${key}-r-${rowIndex}-c-${cellIndex}`}
                            className="px-3 py-2.5 align-top text-[13px] leading-6 text-ink-300"
                          >
                            <DocInline text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "callout":
            return <Callout key={key} tone={block.tone} title={block.title} text={block.text} />;
          case "steps":
            return (
              <ol key={key} className="space-y-4">
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`} className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line/10 bg-overlay/[0.04] font-mono text-[11px] text-ink-300">
                      {itemIndex + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-fg">{item.title}</p>
                      <p className="mt-1 text-sm leading-7 text-ink-300">
                        <DocInline text={item.text} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            );
          case "faq":
            return (
              <dl key={key} className="space-y-3">
                {block.items.map((item, itemIndex) => (
                  <div key={`${key}-${itemIndex}`} className="rounded-lg border border-line/10 bg-overlay/[0.02] p-4">
                    <dt className="text-sm font-medium text-fg">
                      <DocInline text={item.question} />
                    </dt>
                    <dd className="mt-2 text-sm leading-7 text-ink-300">
                      <DocInline text={item.answer} />
                    </dd>
                  </div>
                ))}
              </dl>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

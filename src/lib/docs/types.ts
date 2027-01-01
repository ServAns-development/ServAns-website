export type DocBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; ordered?: boolean; items: string[] }
  | { kind: "code"; code: string; language?: string; caption?: string }
  | { kind: "table"; head: string[]; rows: string[][]; caption?: string }
  | { kind: "callout"; tone?: "info" | "warn"; title?: string; text: string }
  | { kind: "steps"; items: Array<{ title: string; text: string }> }
  | { kind: "faq"; items: Array<{ question: string; answer: string }> };

export type DocSection = {
  /** Anchor id. The section is reachable at /docs/<category>#<id>. */
  id: string;
  title: string;
  /** Short intro rendered under the heading. */
  lead?: string;
  blocks: DocBlock[];
};

export type DocCategory = {
  slug: string;
  /** Icon name understood by addonIcon(). */
  icon: string;
  title: string;
  /** One-line label used in navigation. */
  label: string;
  description: string;
  sections: DocSection[];
};

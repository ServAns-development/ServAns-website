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

export type DocTab = {
  /** Sub-tab id, reachable at /docs/<category>/<id>. */
  id: string;
  title: string;
  icon?: string;
  description?: string;
  /** Source file name under src/lib/docs for the "Edit on GitHub" link. */
  source?: string;
  sections: DocSection[];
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
  /** Optional sub-tabs. When present, sections is typically empty and content lives in tabs. */
  tabs?: DocTab[];
};

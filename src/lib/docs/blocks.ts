import type { DocCategory } from "./types";

export const blocksDoc: DocCategory = {
  slug: "blocks",
  icon: "layers",
  title: "Block reference",
  label: "Block reference",
  description:
    "The typed UI blocks an addon tab can render: fields, limits and rendering behaviour for every block type.",
  sections: [
    {
      id: "overview",
      title: "Overview",
      blocks: [
        {
          kind: "p",
          text: "A tab is a vertical list of blocks rendered top to bottom in one responsive column. Every block has a `type` and optional `title` and `subtitle`. The JSON shape is the same whether you send it over the HTTP API or build it with the Java `AddonBlock` builders.",
        },
        {
          kind: "code",
          language: "json",
          caption: "A block",
          code: `{
  "type": "stats",
  "title": "At a glance",
  "items": [
    { "label": "Players online", "value": 42, "hint": "of 100 slots", "tone": "good" }
  ]
}`,
        },
        {
          kind: "p",
          text: "Every block is sanitised server-side: unknown types and entries without required fields (for example a `text` block with empty text or a `table` with no columns and no derivable columns) are dropped silently. A tab renders at most 32 blocks.",
        },
        {
          kind: "table",
          head: ["Type", "Purpose"],
          rows: [
            ["[`stats`](#stats)", "KPI cards in a responsive grid"],
            ["[`keyvalue`](#keyvalue)", "Label/value detail rows"],
            ["[`text`](#text)", "Plain multi-line text"],
            ["[`table`](#table)", "Tabular data with columns and rows"],
            ["[`list`](#list)", "Entries with icon, subtitle, value and link"],
            ["[`progress`](#progress)", "Bars with a value, a maximum and a unit"],
            ["[`bars`](#bars)", "Comparison bars scaled to the largest value"],
            ["[`badges`](#badges)", "Coloured pills"],
            ["[`links`](#links)", "Grid of link cards"],
            ["[`json`](#json)", "Read-only pretty-printed JSON"],
            ["[`heading`](#heading-and-divider)", "Section heading without a card wrapper"],
            ["[`divider`](#heading-and-divider)", "Horizontal rule"],
          ],
        },
        {
          kind: "p",
          text: "Type aliases accepted by the dashboard: `key-value` / `key_value` / `details` become `keyvalue`; `note` becomes `text`; `bar` / `chart` become `bars`; `tags` become `badges`; `buttons` become `links`; `code` becomes `json`; `header` becomes `heading`; `separator` becomes `divider`.",
        },
      ],
    },
    {
      id: "stats",
      title: "stats",
      blocks: [
        {
          kind: "p",
          text: "KPI cards. Up to 24 cards. Values may be numbers or strings; long values wrap. With up to 3 items the grid is one row; more items wrap into additional rows.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "stats",
  "title": "Server at a glance",
  "subtitle": "Live counts",
  "items": [
    { "label": "Players online", "value": 42, "hint": "of 100 slots", "tone": "good" },
    { "label": "Average balance", "value": 3787.1 }
  ]
}`,
        },
        { kind: "p", text: "Fields: `items: [{ label, value, hint?, tone? }]`." },
      ],
    },
    {
      id: "keyvalue",
      title: "keyvalue",
      blocks: [
        {
          kind: "p",
          text: "Label/value rows for details. `hint` appears next to the label in smaller text. Up to 24 items.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "keyvalue",
  "title": "Settings",
  "items": [
    { "label": "Currency", "value": "Coins" },
    { "label": "Starting balance", "value": 100, "hint": "new players", "tone": "accent" }
  ]
}`,
        },
        { kind: "p", text: "Fields: `items: [{ label, value, hint?, tone? }]`." },
      ],
    },
    {
      id: "text",
      title: "text",
      blocks: [
        {
          kind: "p",
          text: "Plain text only (no HTML or Markdown). Whitespace and line breaks are preserved. Up to 4000 characters.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "text",
  "title": "Maintenance notice",
  "text": "Backups run every night at 03:00 UTC.\\nExpect a short restart."
}`,
        },
        {
          kind: "p",
          text: "`text` may also be sent as `content`, `body` or `message`.",
        },
      ],
    },
    {
      id: "table",
      title: "table",
      blocks: [
        {
          kind: "p",
          text: "Tabular data. Columns drive the order and headers. Rows can be objects keyed by column key or arrays matching column order. If `columns` is omitted but rows are objects, columns are derived from the first rows' keys. `empty` sets the message shown when there are no rows (default: \"No rows reported yet.\").",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "table",
  "title": "Top balances",
  "columns": [
    { "key": "player", "label": "Player" },
    { "key": "balance", "label": "Balance", "align": "right" }
  ],
  "rows": [
    { "player": "Alex", "balance": 98000 },
    { "player": "Steve", "balance": 42100 }
  ],
  "empty": "No players have a balance yet."
}`,
        },
        {
          kind: "p",
          text: "Limits: 12 columns, 300 rows and 300 characters per cell. `align` is `left`, `center` or `right`.",
        },
      ],
    },
    {
      id: "list",
      title: "list",
      blocks: [
        {
          kind: "p",
          text: "Entries with an optional icon, a value on the right and an `href` to make the whole row a link. Up to 200 items.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "list",
  "title": "Recent activity",
  "items": [
    {
      "title": "Alex bought a diamond",
      "subtitle": "2 minutes ago",
      "value": "-500",
      "tone": "warn",
      "icon": "gem",
      "href": "https://example.com/transactions/123"
    }
  ]
}`,
        },
        { kind: "p", text: "Fields: `items: [{ title, subtitle?, value?, tone?, icon?, href? }]`." },
      ],
    },
    {
      id: "progress",
      title: "progress",
      blocks: [
        {
          kind: "p",
          text: "Bars scaled to each item's own `max`. A unit of `%` renders as a percentage; other units append to the value/max label. Up to 48 items.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "progress",
  "title": "Resource usage",
  "items": [
    { "label": "Memory", "value": 612, "max": 1024, "unit": "MB", "hint": "heap used", "tone": "warn" },
    { "label": "Disk", "value": 38, "max": 100, "unit": "%", "tone": "good" }
  ]
}`,
        },
      ],
    },
    {
      id: "bars",
      title: "bars",
      blocks: [
        {
          kind: "p",
          text: "Horizontal bars scaled relative to the largest value in the block. An optional `value2` draws a second comparison bar and shows `value / value2`. Up to 60 items.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "bars",
  "title": "Top balances",
  "items": [
    { "label": "Alex", "value": 98000, "tone": "good" },
    { "label": "Steve", "value": 42100, "value2": 50000, "tone": "accent" }
  ]
}`,
        },
      ],
    },
    {
      id: "badges",
      title: "badges",
      blocks: [
        {
          kind: "p",
          text: "Wrapped coloured pills. Up to 80 items.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "badges",
  "title": "Features",
  "items": [
    { "label": "Economy", "tone": "good" },
    { "label": "Shops", "tone": "accent" },
    { "label": "PvP", "tone": "warn" }
  ]
}`,
        },
      ],
    },
    {
      id: "links",
      title: "links",
      blocks: [
        {
          kind: "p",
          text: "Two-column grid of link cards. Dashboard-relative links use client-side navigation; external links open in a new tab with `rel=\"noopener noreferrer\"`. Up to 40 items.",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "links",
  "title": "Manage",
  "items": [
    { "label": "Open web shop", "href": "https://example.com/shop", "description": "Buy and sell items" },
    { "label": "Server overview", "href": "/dashboard" }
  ]
}`,
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Safe links only",
          text: "Only absolute http(s) URLs and dashboard-relative paths starting with / are kept. Any other scheme such as javascript: or data: is dropped.",
        },
      ],
    },
    {
      id: "json",
      title: "json",
      blocks: [
        {
          kind: "p",
          text: "Read-only pretty-printed arbitrary data. Depth and size are capped (depth 8, 200 array entries, 100 keys per object, 4000 nodes).",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "type": "json",
  "title": "Raw payload",
  "data": { "region": "eu-central", "healthy": true, "nodes": 3 }
}`,
        },
      ],
    },
    {
      id: "heading-and-divider",
      title: "heading and divider",
      blocks: [
        {
          kind: "p",
          text: "Layout helpers. `heading` renders a section heading without a card wrapper and accepts an optional `subtitle`. `divider` renders a horizontal rule and has no fields.",
        },
        {
          kind: "code",
          language: "json",
          code: `[
  { "type": "heading", "title": "Live metrics", "subtitle": "Updated every 15 seconds" },
  { "type": "divider" },
  { "type": "stats", "items": [{ "label": "TPS", "value": 20.0, "tone": "good" }] }
]`,
        },
      ],
    },
    {
      id: "tones",
      title: "Tones",
      blocks: [
        {
          kind: "p",
          text: "Tones colour values consistently across stats, key-value rows, list entries, progress, bars and badges.",
        },
        {
          kind: "table",
          head: ["Tone", "Meaning"],
          rows: [
            ["`default`", "Neutral (also used for unknown tones)"],
            ["`accent`", "Highlighted, matches the dashboard accent colour"],
            ["`good`", "Green, healthy or positive"],
            ["`warn`", "Amber, attention needed"],
            ["`bad`", "Red, problem or negative"],
          ],
        },
        {
          kind: "p",
          text: "Aliases are mapped automatically: `neutral` / `none` become `default`; `info` / `primary` become `accent`; `positive` / `success` / `ok` / `up` become `good`; `warning` / `medium` become `warn`; `danger` / `error` / `critical` / `down` / `high` become `bad`.",
        },
      ],
    },
    {
      id: "value-handling",
      title: "Values and text",
      blocks: [
        {
          kind: "list",
          items: [
            "Values in cells, stats, key-value rows and list entries may be strings, numbers or booleans; they are converted to strings for display.",
            "Text is trimmed and truncated to the limits in the [addons overview](/docs/addon/overview#limits).",
            "Missing or invalid fields fall back to defaults instead of failing the whole request.",
            "Title and subtitle are at most 80 and 300 characters; block text bodies at most 4000.",
          ],
        },
        {
          kind: "p",
          text: "See the [limits section](/docs/addon/overview#limits) for the complete table, and the [icon list](/docs/addon/overview#icons) for valid `icon` names.",
        },
      ],
    },
  ],
};

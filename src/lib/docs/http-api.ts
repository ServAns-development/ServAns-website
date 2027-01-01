import type { DocCategory } from "./types";

export const httpApiDoc: DocCategory = {
  slug: "http-api",
  icon: "terminal",
  title: "HTTP API",
  label: "HTTP API",
  description:
    "Publish and update addon tabs from any language, proxy plugin, cron job or shell script with the server key.",
  sections: [
    {
      id: "authentication",
      title: "Authentication",
      lead: "All addon routes use the server key from plugins/ServAns/config.yml as a bearer token.",
      blocks: [
        {
          kind: "code",
          language: "http",
          caption: "Request header",
          code: "Authorization: Bearer <server key>",
        },
        {
          kind: "p",
          text: "The same key used by `/api/ingest` and `/api/plugin/settings` works for addons. Only a SHA-256 hash is stored on the dashboard; the plain key is shown once when created or rotated.",
        },
        {
          kind: "list",
          items: [
            "Base URL: your dashboard URL (the same `cloud.url` used by the plugin).",
            "`Content-Type: application/json` is required for requests with a body.",
            "Bodies are capped at 256 KB (262144 bytes); larger requests get `413`.",
            "Every addon route is rate-limited per source IP (600 requests per minute) and per server (240 requests per minute); excess requests get `429`.",
          ],
        },
        {
          kind: "callout",
          tone: "info",
          title: "Outbound only",
          text: "Your server always initiates the request over HTTPS to the dashboard. Nothing on the dashboard connects back to your Minecraft server.",
        },
      ],
    },
    {
      id: "routes",
      title: "Routes",
      blocks: [
        {
          kind: "table",
          head: ["Method", "Path", "Purpose"],
          rows: [
            ["`POST`", "`/api/addons`", "Register or update an addon and its tabs."],
            ["`POST`", "`/api/addons/data`", "Replace the blocks of one declared tab."],
            ["`GET`", "`/api/addons`", "List all addons for the server, including tabs and latest blocks."],
            ["`GET`", "`/api/addons/<addonId>`", "One addon, or `404`."],
            ["`DELETE`", "`/api/addons/<addonId>`", "Remove an addon and all of its tabs."],
          ],
        },
        {
          kind: "p",
          text: "Routes only ever operate on data belonging to the server that owns the bearer key. Addon ids and tab ids are lowercased slugs (letters, digits, `_`, `-`; max 40 characters).",
        },
      ],
    },
    {
      id: "register",
      title: "Register or update an addon",
      blocks: [
        {
          kind: "code",
          language: "bash",
          caption: "POST /api/addons",
          code: `curl -X POST "$SERVANS_URL/api/addons" \\
  -H "Authorization: Bearer $SERVANS_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "id": "economy",
    "name": "Economy",
    "version": "1.0.0",
    "description": "Balances and the richest players.",
    "author": "My Network",
    "website": "https://example.com",
    "icon": "coins",
    "tabs": [
      {
        "id": "overview",
        "title": "Economy",
        "icon": "coins",
        "description": "Live balance statistics",
        "order": 10,
        "section": "overview",
        "manageOnly": false,
        "refreshSeconds": 30,
        "badge": "Beta",
        "blocks": []
      }
    ]
  }'`,
        },
        {
          kind: "p",
          text: "Success response (`200`):",
        },
        {
          kind: "code",
          language: "json",
          code: `{
  "ok": true,
  "addon": {
    "server_id": "...",
    "addon_id": "economy",
    "name": "Economy",
    "version": "1.0.0",
    "tabs": [ { "id": "overview", "title": "Economy" } ],
    "created_at": 1767225600000,
    "updated_at": 1767225600000,
    "last_seen_at": 1767225600000
  },
  "registeredAt": 1767225600000
}`,
        },
        {
          kind: "table",
          head: ["Field", "Required", "Notes"],
          rows: [
            ["`id` (or `addonId`, `slug`)", "yes", "Lowercase slug after normalisation; letters, digits, `_`, `-`; max 40."],
            ["`name`, `version`, `description`, `author`, `website`, `icon`", "no", "Metadata shown on tab pages. `name` defaults to the id, `version` to `unknown`, `icon` to `puzzle`."],
            ["`tabs`", "no", "Up to 12 tabs. Tabs without a valid `id` are skipped; duplicate ids keep the first."],
          ],
        },
        {
          kind: "p",
          text: "Tab fields:",
        },
        {
          kind: "table",
          head: ["Field", "Default", "Notes"],
          rows: [
            ["`id`", "required", "Slug, max 40."],
            ["`title`", "id", "Max 80 characters."],
            ["`icon`", "`puzzle`", "Icon name, max 32 characters."],
            ["`description`", "empty", "Max 300 characters; shown on the tab page."],
            ["`order`", "`100`", "Integer, clamped to -1000 to 1000. Tabs sort by order, then addon name, then title."],
            ["`section`", "`overview`", "`overview`, `history`, `worlds`, `players`, `geolocations`, `plugins`."],
            ["`manageOnly`", "`false`", "Restrict to server managers."],
            ["`refreshSeconds`", "`0`", "`0` disables; any positive value is clamped to 10 to 3600."],
            ["`badge`", "none", "Max 24 characters."],
            ["`blocks` (or `data`)", "inherited", "Array of blocks. If omitted on an update, the tab keeps its existing blocks. If present, the array replaces them."],
          ],
        },
        {
          kind: "p",
          text: "The whole payload may also be wrapped in `{ \"addon\": { ... } }`. Re-registering an existing addon preserves `created_at` and updates `updated_at`. A server may have at most 20 addons; registering a 21st returns `400`.",
        },
      ],
    },
    {
      id: "push-data",
      title: "Push tab data",
      blocks: [
        {
          kind: "p",
          text: "`POST /api/addons/data` replaces the blocks of a tab declared by the addon. The addon must already be registered and the tab must be declared in it.",
        },
        {
          kind: "code",
          language: "bash",
          caption: "POST /api/addons/data",
          code: `curl -X POST "$SERVANS_URL/api/addons/data" \\
  -H "Authorization: Bearer $SERVANS_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "addon": "economy",
    "tab": "overview",
    "blocks": [
      {
        "type": "stats",
        "title": "At a glance",
        "items": [
          { "label": "Coins in circulation", "value": 1204500, "tone": "good" },
          { "label": "Players with a balance", "value": 318 }
        ]
      },
      {
        "type": "table",
        "title": "Top balances",
        "columns": [
          { "key": "player", "label": "Player" },
          { "key": "balance", "label": "Balance", "align": "right" }
        ],
        "rows": [
          { "player": "Alex", "balance": 98000 },
          { "player": "Steve", "balance": 42100 }
        ]
      },
      {
        "type": "list",
        "title": "Recent activity",
        "items": [
          {
            "title": "Alex bought a diamond",
            "subtitle": "2 minutes ago",
            "value": "-500",
            "tone": "warn",
            "icon": "gem"
          }
        ]
      }
    ]
  }'`,
        },
        {
          kind: "p",
          text: "Fields: `addon` (or `addonId`), `tab` (or `tabId`), `blocks` (or `data` / `blocksData`). `blocks` must be an array; send `[]` to clear the tab.",
        },
        {
          kind: "code",
          language: "json",
          caption: "Success response (200)",
          code: `{ "ok": true, "addon": "economy", "tab": "overview", "updatedAt": 1767225600000 }`,
        },
        {
          kind: "p",
          text: "Errors: `400` for an invalid body, `404` with `code: \"not_found\"` if the addon is not registered for this server, or `code: \"tab_not_found\"` if the tab is not declared.",
        },
      ],
    },
    {
      id: "manage",
      title: "List, get and remove",
      blocks: [
        {
          kind: "list",
          items: [
            "`GET /api/addons` returns `{ \"ok\": true, \"addons\": [ ... ], \"fetchedAt\": ... }`, newest updated first, each addon including tabs and their latest blocks.",
            "`GET /api/addons/<addonId>` returns `{ \"ok\": true, \"addon\": { ... }, \"fetchedAt\": ... }`, or `404`.",
            "`DELETE /api/addons/<addonId>` returns `{ \"ok\": true, \"deleted\": \"<id>\", \"deletedAt\": ... }`, or `404` when it does not exist. Removes the addon and all of its tabs from the dashboard; data is not recoverable.",
          ],
        },
      ],
    },
    {
      id: "errors",
      title: "Errors",
      blocks: [
        {
          kind: "p",
          text: "Addon routes return JSON errors in the shape `{ \"error\": \"message\" }`; data pushes and `404` responses also include a machine-readable `code`.",
        },
        {
          kind: "table",
          head: ["Status", "When"],
          rows: [
            ["`400`", "Invalid JSON, missing required fields (addon `id`, tab `id`, push `addon`/`tab`, non-array `blocks`), addon limit reached, or invalid slug."],
            ["`401`", "Missing or invalid `Authorization: Bearer` server key."],
            ["`404`", "Addon or tab not found (`code: \"not_found\"` or `\"tab_not_found\"`)."],
            ["`413`", "Request body larger than 256 KB."],
            ["`429`", "IP or per-server rate limit exceeded."],
            ["`500`", "Unexpected server error storing the addon or data."],
          ],
        },
      ],
    },
    {
      id: "scheduling",
      title: "Pushing from scripts",
      blocks: [
        {
          kind: "p",
          text: "Because the API is plain HTTPS JSON, any scheduler can keep a tab fresh. Keep request volume below the rate limit and batch updates into one request per tab instead of one request per item.",
        },
        {
          kind: "code",
          language: "bash",
          caption: "Cron example every minute",
          code: `#!/usr/bin/env bash
set -euo pipefail

payload=$(jq -n --argjson players "$(mcstatus query players)" '{addon:"stats",tab:"players",blocks:[{type:"stats",title:"Online now",items:[{label:"Players",value:$players}]}]}')

curl -fsS -X POST "$SERVANS_URL/api/addons/data" \\
  -H "Authorization: Bearer $SERVANS_KEY" \\
  -H "Content-Type: application/json" \\
  -d "$payload" > /dev/null`,
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Register before pushing",
          text: "A data push never creates the addon or tab. Call POST /api/addons with the tab declaration first; otherwise the push returns 404 not_found or tab_not_found.",
        },
      ],
    },
  ],
};

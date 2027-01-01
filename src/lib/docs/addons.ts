import type { DocCategory } from "./types";

const ICON_LIST = `activity          award             backpack          badge-check       bell
book-open         box               briefcase         building          calendar
chart-column      chart-line        chart-pie         check             clock
coins             compass           credit-card       crown             database
dollar-sign       egg               eye               file-text         flag
flame             gauge             gem               gift              globe
hammer            heart             house             key-round         landmark
layers            leaf              list              lock              map
megaphone         message-square    package           pickaxe           piggy-bank
puzzle            receipt           rocket            scale             scroll
server            settings          share             shield            shopping-bag
shopping-cart     sparkles          star              store             swords
tag               target            terminal          ticket            timer
trending-up       trophy            truck             user              user-plus
users             wallet            wrench            zap`;

export const addonsDoc: DocCategory = {
  slug: "addons",
  icon: "puzzle",
  title: "Addons",
  label: "Addons overview",
  description:
    "Let third-party plugins add their own tabs to a server's ServAns dashboard, with typed UI blocks and no inbound connections.",
  sections: [
    {
      id: "overview",
      title: "Overview",
      lead: "Addons turn a server's dashboard into an extension surface for your own plugin.",
      blocks: [
        {
          kind: "p",
          text: "An addon declares one or more tabs that appear in the sidebar of a server's dashboard. Each tab is filled with **blocks** — small presentation components such as stat cards, tables, lists, progress bars, charts, badges, links, JSON and text. The dashboard renders whatever the addon sends and enforces visibility with the server's normal sharing permissions.",
        },
        {
          kind: "p",
          text: "There are two ways to publish an addon. Both use the same schema and the same server key:",
        },
        {
          kind: "list",
          items: [
            "**Java plugin API** — for Paper, Purpur and Folia plugins. Look up the `ServAnsAddons` service and register an `Addon`. See [Java plugin API](/docs/addon/api#quick-start).",
            "**HTTP API** — for any language, proxy plugin, cron job or shell script. Send JSON with `Authorization: Bearer <server key>`. See [HTTP API](/docs/addon/api#authentication).",
          ],
        },
        {
          kind: "p",
          text: "New to addons? Start with the [setup guide](/docs/setup-guide#requirements) and the [example addon](/docs/addon/overview#example-overview). For the exact fields and rendering rules of every UI component, see the [block reference](/docs/addon/blocks#overview), and for common questions the [FAQ](/docs/faq#general).",
        },
        {
          kind: "callout",
          tone: "info",
          title: "Outbound only",
          text: "Publishing is always a push from your plugin to the dashboard over HTTPS. The dashboard never connects to your Minecraft server and nothing listens on a new port.",
        },
        {
          kind: "p",
          text: "A complete, buildable example plugin lives at [ServAns-development/example-addon](https://github.com/ServAns-development/example-addon). It registers four tabs that cover every block type, a refreshable provider, a manual data push command and a manager-only tab.",
        },
      ],
    },
    {
      id: "concepts",
      title: "Concepts",
      blocks: [
        {
          kind: "table",
          head: ["Term", "Meaning"],
          rows: [
            [
              "**Addon**",
              "A named integration published under one server key, for example `economy`. It has metadata (name, version, description, author, website, icon) and up to 12 tabs.",
            ],
            [
              "**Tab**",
              "One entry in the server's dashboard sidebar with its own page. It has a title, icon, description, order, optional badge, a visibility rule and an optional auto-refresh interval.",
            ],
            [
              "**Block**",
              "One piece of UI on a tab. Blocks render top to bottom in a single responsive column.",
            ],
            [
              "**Data push**",
              "Replaces every block on one declared tab. Push an empty array to clear the tab. The addon and tab must already be registered.",
            ],
          ],
        },
        {
          kind: "p",
          text: "A tab can hold static blocks (sent with the addon definition) or be filled later with data pushes. The Java API picks automatically: static `.blocks(...)` are sent at registration, while a `.content(...)` provider is pulled after registration and on every refresh.",
        },
      ],
    },
    {
      id: "visibility",
      title: "Visibility and auth",
      blocks: [
        {
          kind: "p",
          text: "Every addon request authenticates with the server's key from `plugins/ServAns/config.yml` (`cloud.key`), the same key used for samples and settings. The dashboard stores only a SHA-256 hash of the key.",
        },
        {
          kind: "code",
          language: "http",
          caption: "Authorization header",
          code: "Authorization: Bearer <server key>",
        },
        {
          kind: "p",
          text: "Tabs are filtered on the server for every sidebar render and page load:",
        },
        {
          kind: "list",
          items: [
            "`manageOnly: true` — only the server owner and staff who can manage the server see the tab. Shared users never see it.",
            "`manageOnly: false` (default) — anyone who can view the tab's `section` sees it.",
            "`section` — one of `overview` (default), `history`, `worlds`, `players`, `geolocations` or `plugins`. It matches the permissions owners choose when sharing a server.",
          ],
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Permissions stay server-side",
          text: "Visibility is enforced by the dashboard, not by the plugin. Do not put secrets for managers into a tab that shared users can see; use manageOnly for that.",
        },
      ],
    },
    {
      id: "dashboard",
      title: "Dashboard behaviour",
      blocks: [
        {
          kind: "table",
          head: ["Area", "Behaviour"],
          rows: [
            [
              "Sidebar",
              "Addon tabs appear after the regular built-in sections and before the manage-only sections, sorted by `order`, then addon name, then tab title.",
            ],
            [
              "Mobile navigation",
              "The same visible tabs appear in the horizontal mobile nav.",
            ],
            [
              "Tab page",
              "`/dashboard/servers/<serverId>/addons/<addonId>/<tabId>` shows the tab icon, title, optional badge, description, addon name, version, author, last update time and an addon website button.",
            ],
            [
              "Overview quick links",
              "Visible addon tabs are added as quick links on the server overview page.",
            ],
            [
              "Auto refresh",
              "When `refreshSeconds` is at least 10, the browser reloads the tab page on that interval.",
            ],
            [
              "Empty state",
              "A tab with no blocks shows a short waiting message until the first payload arrives.",
            ],
          ],
        },
        {
          kind: "p",
          text: "Removing a tab from an addon definition on re-registration also removes its page from the dashboard. Removing the addon with `DELETE /api/addons/<addonId>` removes all of its tabs.",
        },
      ],
    },
    {
      id: "limits",
      title: "Limits and normalisation",
      lead: "The dashboard clamps and sanitises everything so a misbehaving addon cannot break a page or bloat the database.",
      blocks: [
        {
          kind: "table",
          head: ["Limit", "Value"],
          rows: [
            ["Request body", "256 KB"],
            ["Addons per server", "20"],
            ["Tabs per addon", "12"],
            ["Blocks per tab", "32"],
            ["Title / subtitle / description", "80 / 300 / 300 characters"],
            ["Block text", "4000 characters"],
            ["Table", "12 columns, 300 rows, 300 characters per cell"],
            ["List items per block", "200"],
            ["Stats / key-value items", "24 per block"],
            ["Progress / bars / badges items", "48 / 60 / 80 per block"],
            ["Links per block", "40"],
            ["JSON blocks", "depth 8, 200 array entries, 100 keys per object"],
            ["`refreshSeconds`", "`0` or 10 to 3600"],
            ["`order`", "-1000 to 1000"],
            ["`badge`", "24 characters"],
          ],
        },
        {
          kind: "p",
          text: "Missing or invalid fields fall back to defaults instead of failing the whole request. Unknown block types and entries without required fields (for example a text block with empty text) are dropped silently. Invalid links are discarded: only absolute `http(s)` URLs and dashboard-relative paths starting with `/` are kept.",
        },
      ],
    },
    {
      id: "icons",
      title: "Icons",
      lead: "Tabs, list entries and addons can request an icon by name. Names are lowercase and hyphenated; unknown names fall back to `puzzle`.",
      blocks: [
        {
          kind: "code",
          language: "text",
          caption: "Built-in icon names",
          code: ICON_LIST,
        },
        {
          kind: "p",
          text: "Aliases are mapped automatically: `announcement`, `announcements` and `news` to `megaphone`; `bank` to `landmark`; `bar-chart`, `bar-chart-2`, `bar-chart-3`, `chart`, `chart-bar`, `stats` and `statistics` to `chart-column`; `cash`, `economy` and `money` to `coins`; `chat` and `info` to `message-square`; `combat`, `pvp` and `sword` to `swords`; `config` to `settings`; `graph` and `line-chart` to `chart-line`; `home` to `house`; `market` and `shop` to `shopping-cart`; `mining` to `pickaxe`; `moderation`, `staff`, `security` and `admin` to `shield`; `pie-chart` to `chart-pie`; `player` to `user`; `players` to `users`; `quest` and `quests` to `scroll`; `vote` and `votes` to `star`.",
        },
      ],
    },
    {
      id: "example",
      title: "Example addon",
      blocks: [
        {
          kind: "p",
          text: "The example plugin in [ServAns-development/example-addon](https://github.com/ServAns-development/example-addon) publishes the addon `example` with four tabs:",
        },
        {
          kind: "table",
          head: ["Tab", "Id", "Demonstrates"],
          rows: [
            [
              "Block showcase",
              "`showcase`",
              "Static blocks using every block type, plus a tab badge and the `DEMO` label.",
            ],
            [
              "Live runtime",
              "`live`",
              "An asynchronous `AddonContentProvider` with `refreshSeconds(15)` showing players, JVM memory, threads, uptime and TPS.",
            ],
            [
              "Online players",
              "`players`",
              "Manual `pushTabData` from `/exampleaddon push`, restricted to the `players` sharing section.",
            ],
            [
              "Addon staff",
              "`staff`",
              "A manager-only tab using `manageOnly()`.",
            ],
          ],
        },
        {
          kind: "p",
          text: "Build it from the ServAns plugin repository with `./gradlew :example-addon:jar`. The jar is written to `example-addon/build/libs/ExampleAddon-<version>.jar`. Drop it into `plugins/` next to the ServAns jar and restart the server.",
        },
      ],
    },
    {
      id: "troubleshooting",
      title: "Troubleshooting",
      blocks: [
        {
          kind: "table",
          head: ["Symptom", "Likely cause and fix"],
          rows: [
            [
              "Tab never appears in the sidebar",
              "Check the tab's `section` against the viewer's sharing permissions and whether `manageOnly` is set. Server managers always see all tabs. Reload the dashboard after registering.",
            ],
            [
              "`401` from addon routes",
              "Missing or wrong server key. Use the key from the server page, or rotate it and update `cloud.key`.",
            ],
            [
              "`404` with `not_found` on push",
              "The addon was not registered for this server yet, or was deleted. Call `POST /api/addons` first.",
            ],
            [
              "`404` with `tab_not_found` on push",
              "The tab id is not declared by the addon. Register the addon including that tab before pushing.",
            ],
            [
              "`429` from addon routes",
              "Rate limit reached (600 requests per minute per IP, 240 per minute per server). Batch updates into fewer pushes.",
            ],
            [
              "A block does not render",
              "Unknown `type`, missing required fields, or an empty items array. Check the block references in the HTTP API and Java API docs.",
            ],
            [
              "Provider tab shows old or no data",
              "Providers only run while the server key is valid and the dashboard is reachable. Check the server console for throttled addon warnings; ServAns retries on reconnect and `/servans reload`.",
            ],
            [
              "Tabs stay after removing the plugin",
              "Disabling the ServAns plugin does not delete tabs. Call `unregister` in your plugin or `DELETE /api/addons/<addonId>`.",
            ],
          ],
        },
      ],
    },
  ],
};

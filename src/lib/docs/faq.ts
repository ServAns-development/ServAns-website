import type { DocCategory } from "./types";

export const faqDoc: DocCategory = {
  slug: "faq",
  icon: "message-square",
  title: "FAQ",
  label: "FAQ",
  description:
    "Answers to common questions about ServAns addons: installation, visibility, data refreshes, limits, security and troubleshooting.",
  sections: [
    {
      id: "general",
      title: "General",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "What is a ServAns addon?",
              answer:
                "An addon is a named integration that adds its own tabs to a server's ServAns dashboard. It declares tabs with a title, icon, order and visibility, and fills them with typed UI blocks such as stat cards, tables, lists, progress bars, charts, badges, links, JSON and text.",
            },
            {
              question: "Do I need to write a plugin?",
              answer:
                "No. The Java plugin API is the recommended path for Paper plugins, but the HTTP API works from any language, proxy plugin, cron job or shell script. Both publish the same schema to the same endpoints.",
            },
            {
              question: "Does an addon need a separate account or key?",
              answer:
                "No. Addons use the server's existing key from plugins/ServAns/config.yml (cloud.key), the same bearer token used for samples and plugin settings.",
            },
            {
              question: "Is there an example I can copy?",
              answer:
                "Yes — the [example addon](/docs/addon/overview#example-overview) registers four tabs covering every block type, a refreshable provider, a manual push command and a manager-only tab. Its source is at [ServAns-development/example-addon](https://github.com/ServAns-development/example-addon).",
            },
          ],
        },
      ],
    },
    {
      id: "installation",
      title: "Installation and setup",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "Where do I put the addon jar?",
              answer:
                "In your server's plugins/ folder, next to the ServAns jar. Restart the server. Java addons should declare softdepend: [ServAns] or depend: [ServAns] in plugin.yml so the addon service is available when they enable.",
            },
            {
              question: "Can I use an addon without ServAns?",
              answer:
                "No. ServAns provides the addon API and the server key used to publish tabs. An addon that looks up ServAnsAddons receives null when ServAns is not installed or has no cloud key.",
            },
            {
              question: "Do I need to restart after deploying?",
              answer:
                "After adding or removing a jar, restart the server. After changing an addon's definition or data, the dashboard reflects it on the next page load; no server restart is needed for data pushes. Plugin reload tools can be unreliable with services, so a normal restart is safest.",
            },
            {
              question: "Why don't the tabs appear after installing?",
              answer:
                "Check that ServAns is connected (run /servans status and confirm cloud.key is set), look for addon warnings in the console, then reload the dashboard. If you are viewing as a shared user, the tab's section may not be shared with you, or the tab may be manageOnly. See the [setup guide](/docs/setup-guide#first-tab).",
            },
            {
              question: "Can an addon publish without the server key?",
              answer:
                "No. Every addon route requires Authorization: Bearer <server key>. Requests without a valid key get 401.",
            },
          ],
        },
      ],
    },
    {
      id: "visibility",
      title: "Visibility and permissions",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "Who can see an addon tab?",
              answer:
                "Owners and staff who can manage the server see every tab. Everyone else only sees tabs whose section is shared with them, unless the tab is marked manageOnly.",
            },
            {
              question: "What is the difference between section and manageOnly?",
              answer:
                "section (overview, history, worlds, players, geolocations or plugins) ties a tab to the server's sharing permissions for that area. manageOnly hides the tab from every shared user, regardless of the sections they can view. Use manageOnly for staff-only information.",
            },
            {
              question: "Is visibility enforced by the plugin or the dashboard?",
              answer:
                "By the dashboard, server-side, on every sidebar render and page load. A hidden tab is not returned to users who cannot see it. Still, do not publish secrets in a tab that shared users can view — treat every visible tab as visible to those users.",
            },
            {
              question: "Can different viewers see different data on the same tab?",
              answer:
                "Not with one tab id. A tab has one block payload and one visibility rule. If managers need extra information, declare a second manageOnly tab instead of mixing audience levels in one tab.",
            },
            {
              question: "Why does a tab disappear after editing the addon?",
              answer:
                "Re-registering an addon replaces its tab definitions. Removing a tab id from the definition removes its page (the old URL returns 404). Tabs that remain and omit blocks on the update keep their existing blocks.",
            },
          ],
        },
      ],
    },
    {
      id: "data-and-refresh",
      title: "Data and refresh",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "How does the dashboard get data?",
              answer:
                "Always by push from your server or script to the dashboard over HTTPS. The dashboard never connects to your Minecraft server and nothing listens on a new port.",
            },
            {
              question: "How often is a tab updated?",
              answer:
                "Static blocks are sent once when the addon registers. Provider tabs are pulled at registration, on reconnect or /servans reload, and every refreshSeconds seconds when that is at least 10. Manual pushes update a tab immediately when you call them. The browser reloads a tab page on the same refreshSeconds interval.",
            },
            {
              question: "Why is my tab empty?",
              answer:
                "A tab shows the waiting state until its first blocks arrive. For a provider tab this can take one refresh interval; for a manual tab you need to call pushTabData or POST /api/addons/data. If blocks arrive but are all invalid, they are dropped and the tab remains empty.",
            },
            {
              question: "Can the provider read the Bukkit API?",
              answer:
                "Providers run on background threads, not the tick thread. Reading worlds, entities or block state there is unsafe. Snapshot main-thread state in a scheduler task and read the snapshot in the provider, or push from your own main-thread task using pushTabData.",
            },
            {
              question: "Is there a limit on push frequency?",
              answer:
                "Yes. Every addon route is limited to 600 requests per minute per IP and 240 requests per minute per server; excess requests get 429. Batch updates into one push per tab rather than one push per item.",
            },
            {
              question: "What happens when the dashboard is unreachable?",
              answer:
                "Published tabs stay as they were. For Java addons, ServAns re-publishes every registered addon and re-pulls providers when the dashboard becomes reachable again, on the five-minute settings refresh, and on /servans reload.",
            },
          ],
        },
      ],
    },
    {
      id: "limits",
      title: "Limits and payloads",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "How many addons and tabs can a server have?",
              answer:
                "Up to 20 addons per server and up to 12 tabs per addon. Registering a 21st addon returns 400; extra tabs beyond 12 are dropped.",
            },
            {
              question: "How large can a request be?",
              answer:
                "Requests are capped at 256 KB. A larger body gets 413. A tab holds at most 32 blocks, and each block type has its own item limits — see the [limits table](/docs/addon/overview#limits).",
            },
            {
              question: "What happens to invalid fields?",
              answer:
                "Missing or invalid fields fall back to defaults and invalid block entries are dropped rather than failing the whole request. The request only fails for non-JSON bodies, missing or invalid addon/tab ids, the addon limit, or a non-array blocks field.",
            },
            {
              question: "Can I send custom block types?",
              answer:
                "You can send any type string, and AddonBlock.of(\"type\") lets you build it in Java, but unknown types are dropped by the current dashboard until support is added. Stick to the documented [block reference](/docs/addon/blocks#overview) for live tabs.",
            },
            {
              question: "Which icons can I use?",
              answer:
                "Any name from the built-in icon list; unknown names fall back to puzzle. Common aliases such as economy, money and cash map to coins, and staff, moderation and admin map to shield. See the [icon list and aliases](/docs/addon/overview#icons).",
            },
          ],
        },
      ],
    },
    {
      id: "security",
      title: "Security and keys",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "How is the server key stored?",
              answer:
                "The dashboard stores only a SHA-256 hash of the key. The plain key is shown once when it is created or rotated and lives in plugins/ServAns/config.yml on your server.",
            },
            {
              question: "What do I do if the server key leaks?",
              answer:
                "Rotate the key on the server's dashboard page and update cloud.key in plugins/ServAns/config.yml, then restart the server or run /servans reload. The old key stops working immediately.",
            },
            {
              question: "Are addon requests isolated between servers?",
              answer:
                "Yes. A key can only read and modify addons owned by its own server. There is no route to target another server's addons.",
            },
            {
              question: "Can a link in an addon tab run JavaScript or open a local file?",
              answer:
                "No. Only absolute http(s) URLs and dashboard-relative paths starting with / are kept. Any other scheme, including javascript: and data:, is dropped by the dashboard.",
            },
            {
              question: "Is text from an addon rendered as HTML?",
              answer:
                "No. Text blocks are plain text; HTML and Markdown are not rendered, and whitespace plus line breaks are preserved. Blocks are sanitised and clamped server-side.",
            },
          ],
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
            ["`401` from addon routes", "Missing or wrong server key. Use the key from the server page, or rotate it and update cloud.key."],
            ["`404` with `not_found`", "The addon was not registered for this server yet, or it was deleted. Register it with POST /api/addons first."],
            ["`404` with `tab_not_found`", "The tab id was not declared in the addon definition (or was removed). Re-register including the tab before pushing."],
            ["`400` on registration", "Invalid JSON, missing addon id, invalid slug, or the server already has 20 addons."],
            ["`413` on a request", "The JSON body is larger than 256 KB. Split the data across tabs or trim rows and items."],
            ["`429` on a request", "IP or per-server rate limit reached. Reduce push frequency or batch updates."],
            ["Plugin logs \"ServAns is not installed\"", "ServAns is not enabled or has no cloud key. Add softdepend or depend on ServAns and configure cloud.key."],
            ["Provider tab shows old data", "Check for provider errors in the console and confirm the dashboard was reachable. ServAns retries on reconnect and on /servans reload."],
            ["Tabs stay after removing the plugin", "Disabling an addon does not always delete its dashboard tabs. Call unregister or DELETE /api/addons/<addonId>."],
          ],
        },
      ],
    },
  ],
};

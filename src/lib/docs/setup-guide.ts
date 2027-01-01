import type { DocCategory } from "./types";

export const setupGuideDoc: DocCategory = {
  slug: "setup-guide",
  icon: "rocket",
  title: "Setup guide",
  label: "Setup guide",
  description:
    "Get started with ServAns: create an account, install the plugin on your Minecraft server, connect it with a server key and explore your dashboard.",
  sections: [
    {
      id: "requirements",
      title: "Before you start",
      lead: "You need a ServAns account, a supported Minecraft server and outbound HTTPS access from that server.",
      blocks: [
        {
          kind: "table",
          head: ["Component", "Requirement"],
          rows: [
            ["Minecraft server", "Paper, Purpur or Folia on Minecraft 1.21.x with Java 21."],
            ["Java", "Java 21 is required to run the ServAns plugin."],
            ["ServAns account", "A free account at the dashboard. Free includes up to 3 servers; Premium removes the server limit."],
            ["Network", "The server must be able to make outbound HTTPS requests to the dashboard. No inbound ports or firewall openings are needed."],
            ["Optional addons", "Other plugins can add their own dashboard tabs. The example addon is optional and covered at the end of this guide."],
          ],
        },
        {
          kind: "callout",
          tone: "info",
          title: "How the plugin connects",
          text: "The ServAns plugin runs inside your Minecraft server and pushes samples out to the dashboard over HTTPS using a server key. The dashboard never connects to your server, and nothing listens on a new port.",
        },
      ],
    },
    {
      id: "create-account",
      title: "1. Create your account",
      blocks: [
        {
          kind: "steps",
          items: [
            {
              title: "Register",
              text: "Open [Register](/register) and create an account with an email and password, or continue with Google.",
            },
            {
              title: "Confirm your email",
              text: "If you signed up with email and password, open the confirmation link sent to your inbox. Check your spam folder if it does not arrive within a few minutes.",
            },
            {
              title: "Sign in",
              text: "Sign in at [Login](/login). You land on your dashboard at [Dashboard](/dashboard).",
            },
          ],
        },
        {
          kind: "p",
          text: "The free plan is enough to try everything: it includes up to 3 servers. You can upgrade later from the [pricing page](/upgrade) if you need more servers.",
        },
      ],
    },
    {
      id: "add-server",
      title: "2. Add your server",
      blocks: [
        {
          kind: "p",
          text: "Servers in ServAns are dashboard entries that represent one Minecraft server. Each one gets its own server key.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Open the add server page",
              text: "Go to [Dashboard → Servers → Add server](/dashboard/servers/new), or use the create menu in the dashboard.",
            },
            {
              title: "Name it",
              text: "Enter a name such as `Survival` or `Lobby`. You can change it later in the server settings.",
            },
            {
              title: "Create the server",
              text: "ServAns creates the server and shows a server key together with a ready-made `cloud` config block.",
            },
            {
              title: "Copy the key now",
              text: "The key is shown only once. Anyone with it can push data to this server. Store it safely and paste it into the plugin next.",
            },
          ],
        },
        {
          kind: "callout",
          tone: "warn",
          title: "The key is only shown once",
          text: "If you lose the key, you cannot view it again. Rotate the key on the server page to get a new one and update plugins/ServAns/config.yml on your server.",
        },
      ],
    },
    {
      id: "install-plugin",
      title: "3. Install the plugin",
      blocks: [
        {
          kind: "p",
          text: "The ServAns plugin is a normal Paper plugin. It collects server telemetry, stores samples locally and uploads them to your dashboard.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Download the jar",
              text: "Get the latest plugin jar from [Download](/download/plugin), or pick a specific release from the [GitHub releases](https://github.com/ServAns-development/ServAns/releases) page.",
            },
            {
              title: "Put it in plugins/",
              text: "Place the jar in your server's `plugins/` folder. On first start the plugin creates `plugins/ServAns/config.yml`, `messages.yml` and its local SQLite database `servans.db`.",
            },
            {
              title: "Check Java and the server",
              text: "Make sure the server runs Java 21 and Paper, Purpur or Folia 1.21.x. ServAns will not load on older Java versions.",
            },
            {
              title: "Start or restart the server",
              text: "Start the server once so the plugin generates its default configuration. It will log a warning and stay idle until a server key is set.",
            },
          ],
        },
        {
          kind: "callout",
          tone: "info",
          title: "Local-first",
          text: "Samples are written to the plugin's local SQLite database before upload, so a dashboard outage never affects gameplay or your history. MySQL can be configured later if you prefer.",
        },
      ],
    },
    {
      id: "connect-server",
      title: "4. Connect the plugin",
      blocks: [
        {
          kind: "p",
          text: "Copy the `cloud` block from the key panel shown after creating the server and paste it into `plugins/ServAns/config.yml`. It looks like this:",
        },
        {
          kind: "code",
          language: "yaml",
          caption: "plugins/ServAns/config.yml",
          code: `cloud:
  enabled: true
  url: 'https://servans.matumaka.com'
  key: 'your-server-key-here'`,
        },
        {
          kind: "list",
          items: [
            "`cloud.enabled` must be `true` for the plugin to upload.",
            "`cloud.url` is your dashboard URL. Use the value shown in the key panel, for example `https://servans.matumaka.com`, without a trailing slash.",
            "`cloud.key` is the server key you copied when creating the server. Keep it secret; it is the only credential the plugin needs.",
          ],
        },
        {
          kind: "p",
          text: "Restart the Minecraft server after saving the file so the new key loads. If you change the key later, `/servans reload` applies `cloud.*` changes immediately, but a restart is the simplest way to be sure.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "No key means no uploads",
          text: "Without cloud.key the plugin logs a warning and disables itself, while the rest of your server keeps running normally. Use the exact key from the server you are connecting; a key from another server is rejected.",
        },
      ],
    },
    {
      id: "verify",
      title: "5. Verify it works",
      blocks: [
        {
          kind: "steps",
          items: [
            {
              title: "Run /servans status",
              text: "In game or in the console run `/servans status`. It shows the server id and name, the dashboard connection state, players, TPS, MSPT, memory, CPU and uptime.",
            },
            {
              title: "Upload a sample right away",
              text: "Run `/servans sample` to collect and send a sample immediately instead of waiting for the next collection interval.",
            },
            {
              title: "Check the dashboard",
              text: "Open your server in the dashboard. Samples should appear within about a minute. The server page shows live TPS, players, memory, worlds and history.",
            },
          ],
        },
        {
          kind: "code",
          language: "text",
          caption: "Useful first checks",
          code: `/servans status   dashboard connection and live values
/servans sample   collect and upload a sample now
/servans stats    full summary including disk and worlds
/servans reload   reload config.yml and refresh dashboard settings`,
        },
        {
          kind: "p",
          text: "If the connection does not come up, check that the server can reach `cloud.url` over HTTPS and that `cloud.key` exactly matches the key from the dashboard. See [Troubleshooting](#troubleshooting).",
        },
      ],
    },
    {
      id: "dashboard",
      title: "6. Explore the dashboard",
      blocks: [
        {
          kind: "p",
          text: "Once samples arrive, your server page fills in automatically. You do not need to configure anything else to see the defaults.",
        },
        {
          kind: "table",
          head: ["Area", "What it shows"],
          rows: [
            ["Overview", "Live players, TPS, MSPT, memory, CPU, uptime and world totals, plus quick links to the other views."],
            ["History", "TPS, player counts and performance charts over time."],
            ["Players", "Online and recent players, sessions, play time, growth, retention and alt detection."],
            ["Worlds", "Per-world players, loaded chunks, entities, in-game time and tick time."],
            ["Geolocations", "Player locations on a map when geolocation data is available."],
            ["Plugins", "Installed plugins and versions scanned by the plugin inventory."],
            ["Addons", "Custom tabs published by third-party plugins using the addon API."],
          ],
        },
        {
          kind: "p",
          text: "Collection interval, retention, privacy and theme are configured per server in the server settings on the dashboard. The plugin fetches these settings at startup and refreshes them every five minutes, so changes apply without editing `config.yml`.",
        },
        {
          kind: "p",
          text: "Privacy defaults: IP addresses of online players are not sent unless you opt in (`privacy.store-ips` in the server settings).",
        },
      ],
    },
    {
      id: "commands",
      title: "Plugin commands and permissions",
      blocks: [
        {
          kind: "p",
          text: "All commands live under `/servans` and require `servans.command` (operators by default). `/servans reload` requires `servans.command.reload` and `/servans sample` requires `servans.command.sample`.",
        },
        {
          kind: "table",
          head: ["Command", "What it does"],
          rows: [
            ["`/servans status`", "Server id and name, dashboard connection, players, TPS, MSPT, memory, CPU, uptime and world totals."],
            ["`/servans stats`", "Overall summary including uptime, players, TPS, MSPT, memory, CPU, disk and worlds."],
            ["`/servans tps`", "1m, 5m and 15m TPS."],
            ["`/servans mspt`", "Average tick time, tick budget usage, headroom and TPS."],
            ["`/servans memory` / `/servans ram`", "JVM memory used, max, free and percent."],
            ["`/servans worlds`", "Players, chunks and entities per world."],
            ["`/servans disk`", "World container disk used, total, free and percent."],
            ["`/servans players`", "Online players with their world and ping."],
            ["`/servans uptime` / `/servans version`", "Server uptime, and plugin/server/runtime versions."],
            ["`/servans sample`", "Collect and upload a sample immediately."],
            ["`/servans reload`", "Reload `config.yml` and refresh dashboard settings in the background."],
            ["`/servans help`", "List every subcommand."],
          ],
        },
        {
          kind: "p",
          text: "PlaceholderAPI is optional. When it is installed, ServAns registers the `servans` expansion with placeholders such as `%servans_status%`, `%servans_tps%`, `%servans_players%`, `%servans_ram_percent%` and `%servans_uptime%` for scoreboards, holograms and other plugins.",
        },
      ],
    },
    {
      id: "sharing",
      title: "Sharing a server",
      blocks: [
        {
          kind: "p",
          text: "Owners can share a server with other ServAns users without giving them the server key or full control. Open [Dashboard → Servers](/dashboard/servers), pick your server and open its Access page.",
        },
        {
          kind: "list",
          items: [
            "Choose which sections a shared user can see: overview, history, worlds, players, geolocations and plugins.",
            "Managers can change server settings and see manage-only addon tabs; regular shared users cannot.",
            "Shared users only see sidebar items and addon tabs whose sections are shared with them.",
            "You can change or remove access at any time; the server key stays private to the owner.",
          ],
        },
      ],
    },
    {
      id: "addons",
      title: "7. Optional: install an addon",
      blocks: [
        {
          kind: "p",
          text: "Addons let other plugins add their own tabs to your server's dashboard. You do not need any addon to use ServAns. The example addon is a ready-made Bukkit plugin that demonstrates every block type and is a good test of the full path.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Get the example addon jar",
              text: "Build it with `./gradlew :example-addon:jar` from the ServAns plugin repository, or download a release from the [example-addon repository](https://github.com/ServAns-development/example-addon/releases). The jar is written to `example-addon/build/libs/ExampleAddon-<version>.jar`.",
            },
            {
              title: "Copy it next to ServAns",
              text: "Put `ExampleAddon-<version>.jar` into `plugins/` next to the ServAns jar. The example declares `depend: [ServAns]`, so it waits for ServAns to enable first.",
            },
            {
              title: "Restart the server",
              text: "Both plugins load on startup. The example registers the addon `example` with four tabs: Block showcase, Live runtime, Online players and Addon staff.",
            },
            {
              title: "Reload the dashboard",
              text: "Open the server in the dashboard. The tabs appear in the sidebar and as quick links on the overview page. Run `/exampleaddon push` as an operator to fill the Online players tab.",
            },
          ],
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Building the example from source",
          text: "The example module is included in the ServAns plugin Gradle build. Build it from the ServAns-plugin directory, not from example-addon directly, so the wrapped paper module classes it compiles against are available.",
        },
        {
          kind: "p",
          text: "Ready to publish your own tabs? The [Addon documentation](/docs/addon/overview#overview) covers how addons work, the [example plugin](/docs/addon/overview#example-overview), the [Java and HTTP APIs](/docs/addon/api#quick-start), and the [block reference](/docs/addon/blocks#overview).",
        },
      ],
    },
    {
      id: "removing",
      title: "Removing ServAns or an addon",
      blocks: [
        {
          kind: "list",
          items: [
            "To stop using ServAns: remove the ServAns jar from `plugins/` and restart the server. You can delete the server entry in the dashboard to clear its stored data.",
            "To remove an addon plugin: delete its jar and restart. Tabs stay on the dashboard unless the addon unregisters itself; Java addons can call `unregister(addonId)` in `onDisable()`, and HTTP addons can send `DELETE /api/addons/<addonId>` with the server key.",
            "To rotate a leaked server key: open the server page, rotate the key, update `cloud.key` in `plugins/ServAns/config.yml`, then restart or run `/servans reload`.",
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
          head: ["Symptom", "Check"],
          rows: [
            ["Plugin disabled itself with a warning about the key", "`cloud.key` is empty. Paste the key from the dashboard into `plugins/ServAns/config.yml` and restart."],
            ["`/servans status` says not connected", "Confirm `cloud.enabled: true` and `cloud.url` is correct, then check that the server can reach it over HTTPS. Run `/servans reload` or restart after editing the config."],
            ["Dashboard rejects the key (401)", "The key does not match this server or was rotated. Copy the current key from the server page, update `cloud.key`, and restart."],
            ["No samples on the dashboard", "Run `/servans sample`. Wait a minute and refresh the dashboard. Check the console for upload warnings and confirm outbound HTTPS is not blocked by your host."],
            ["Plugin does not load at all", "Check the console for the Java version. ServAns requires Java 21 and Paper, Purpur or Folia 1.21.x."],
            ["Dashboard shows no data for a shared user", "The owner has not shared the relevant sections with that account yet. See [Sharing a server](#sharing)."],
            ["Addon tabs do not appear", "Confirm the addon plugin loaded after ServAns, the server key is valid, and the viewing user can see the tab's section. Reload the dashboard after the addon registers."],
            ["Server entry uses the wrong key or URL", "Update `cloud.key` and `cloud.url` in `plugins/ServAns/config.yml`, then run `/servans reload` or restart."],
          ],
        },
        {
          kind: "p",
          text: "Still stuck? More answers are in the [FAQ](/docs/faq#troubleshooting), and addon-specific issues are covered in the [Addon troubleshooting section](/docs/addon/overview#example-troubleshooting).",
        },
      ],
    },
  ],
};

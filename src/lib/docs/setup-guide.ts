import type { DocCategory } from "./types";

export const setupGuideDoc: DocCategory = {
  slug: "setup-guide",
  icon: "rocket",
  title: "Setup guide",
  label: "Setup guide",
  description:
    "Install ServAns and an addon on your Minecraft server, connect it to the dashboard and open your first custom tab.",
  sections: [
    {
      id: "requirements",
      title: "Requirements",
      blocks: [
        {
          kind: "table",
          head: ["Component", "Requirement"],
          rows: [
            ["Server", "Paper, Purpur or Folia on Minecraft 1.21.x with Java 21."],
            ["ServAns plugin", "Installed, enabled and connected to a dashboard (a server key is set)."],
            ["Addon plugin", "Optional for the first steps. The example addon is a ready-made addon plugin."],
            ["Dashboard", "A ServAns account that can manage the server, or a share that includes the tab's section."],
          ],
        },
        {
          kind: "p",
          text: "An addon never opens a port on your server and the dashboard never connects to it. Everything is published by your server outbound over HTTPS using the server key.",
        },
      ],
    },
    {
      id: "install-servans",
      title: "1. Install ServAns",
      blocks: [
        {
          kind: "steps",
          items: [
            {
              title: "Download the plugin",
              text: "Get the latest ServAns jar from [/download/plugin](/download/plugin) or build it from the ServAns repository.",
            },
            {
              title: "Add it to your server",
              text: "Drop the jar into your server's `plugins/` folder and start or restart the server.",
            },
            {
              title: "Connect the server to a dashboard",
              text: "Register the server in the ServAns dashboard and follow the setup instructions shown on the server page. ServAns writes its server key to `plugins/ServAns/config.yml` under `cloud.key`.",
            },
            {
              title: "Confirm the connection",
              text: "Run `/servans status` in game or the console. It reports whether a server key is present and the cloud uploader is enabled. The ServAns plugin disables cloud features without a key.",
            },
          ],
        },
        {
          kind: "callout",
          tone: "info",
          title: "Check cloud settings",
          text: "The plugin needs outbound HTTPS access to the dashboard URL configured under cloud.url (default: the ServAns site). If your host blocks outbound HTTPS, addons and samples cannot be sent.",
        },
      ],
    },
    {
      id: "install-addon",
      title: "2. Install the example addon",
      blocks: [
        {
          kind: "p",
          text: "The example addon is a normal Bukkit plugin. It registers the addon id `example` with four tabs and is a good way to verify the full path before writing your own addon.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Get the jar",
              text: "Build it with `./gradlew :example-addon:jar` from the ServAns plugin repository, or download a release from the [example-addon repository](https://github.com/ServAns-development/example-addon/releases). The output is `example-addon/build/libs/ExampleAddon-<version>.jar`.",
            },
            {
              title: "Copy it next to ServAns",
              text: "Put `ExampleAddon-<version>.jar` into `plugins/` and make sure the ServAns jar is in the same folder.",
            },
            {
              title: "Restart the server",
              text: "Both plugins load on startup. `plugin.yml` declares `depend: [ServAns]`, so the example addon waits for ServAns to enable first.",
            },
            {
              title: "Reload the dashboard",
              text: "Open the server in the dashboard. Four quick links and four sidebar entries appear: Block showcase, Live runtime, Online players and Addon staff.",
            },
          ],
        },
        {
          kind: "code",
          language: "bash",
          caption: "Build the example addon from the plugin repository",
          code: `cd ServAns-plugin
./gradlew :example-addon:jar
# jar is written to ../example-addon/build/libs/ExampleAddon-<version>.jar`,
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Building from source",
          text: "The example module is included in the ServAns plugin Gradle build. Build it from the ServAns-plugin directory, not from example-addon directly, so the wrapped paper module classes it compiles against are available.",
        },
      ],
    },
    {
      id: "first-tab",
      title: "3. Open your first tab",
      blocks: [
        {
          kind: "p",
          text: "Sign in to the dashboard, open your server and reload the page if it was already open. The addon tabs appear in three places:",
        },
        {
          kind: "list",
          items: [
            "The server sidebar, after the built-in sections and before the manage-only sections.",
            "The mobile navigation at the top of the dashboard on small screens.",
            "Quick links on the server overview page.",
          ],
        },
        {
          kind: "p",
          text: "Open **Block showcase** to see every block type with static data, then **Live runtime** to see a provider that refreshes every 15 seconds. Join the server, run `/exampleaddon push` as an operator and open **Online players** to see a manual push.",
        },
        {
          kind: "p",
          text: "If none of the tabs appear, check the server console for addon warnings and confirm the server key is valid. See the [FAQ](/docs/faq#visibility) and [troubleshooting](/docs/addon/overview#troubleshooting).",
        },
      ],
    },
    {
      id: "publish-your-own",
      title: "4. Publish your own addon",
      blocks: [
        {
          kind: "p",
          text: "Once the example works, pick the path that matches your stack. Both produce the same tabs and blocks on the dashboard.",
        },
        {
          kind: "table",
          head: ["Path", "Best for", "Start here"],
          rows: [
            ["Java plugin API", "Paper, Purpur and Folia plugins that already have the addon service available at runtime.", "[Java plugin API quick start](/docs/addon/java#quick-start)"],
            ["HTTP API", "Proxies, scripts, cron jobs, bots and any non-Java tooling.", "[HTTP API authentication](/docs/addon/http#authentication)"],
          ],
        },
        {
          kind: "p",
          text: "Both paths publish the same schema: an addon with metadata and up to 12 tabs, each with a title, icon, order, visibility, optional badge, refresh interval and up to 32 blocks per push. The [block reference](/docs/addon/blocks#overview) lists every block type and its fields.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Design your tabs",
              text: "Decide which tabs you need and which sharing section each belongs in. Use `manageOnly` for anything that should stay hidden from shared users.",
            },
            {
              title: "Register the addon",
              text: "Register once on startup with the tab definitions. Tabs without blocks keep their existing blocks when you re-register, so restarts do not blank them.",
            },
            {
              title: "Push data",
              text: "Fill static tabs with blocks in the registration payload. For live tabs, use a provider in Java or `POST /api/addons/data` from your script.",
            },
            {
              title: "Verify visibility and limits",
              text: "Open each tab as an owner and as a shared user. Check the limits and rate limits so frequent pushes stay inside the allowance.",
            },
          ],
        },
      ],
    },
    {
      id: "uninstall",
      title: "Removing an addon",
      blocks: [
        {
          kind: "p",
          text: "Tabs stay on the dashboard after the addon plugin is disabled unless the addon unregisters itself. To remove them:",
        },
        {
          kind: "list",
          items: [
            "Java plugins: call `servans.unregister(addonId)` in `onDisable()` (the example addon does this).",
            "HTTP or manual cleanup: send `DELETE /api/addons/<addonId>` with the server key.",
            "Removing the jar alone only stops future updates; the last pushed blocks remain visible.",
          ],
        },
      ],
    },
  ],
};

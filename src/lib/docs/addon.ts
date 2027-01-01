import { addonsDoc } from "./addons";
import { blocksDoc } from "./blocks";
import { httpApiDoc } from "./http-api";
import { pluginApiDoc } from "./plugin-api";
import type { DocCategory, DocSection } from "./types";

const exampleSections: DocSection[] = [
    {
      id: "overview",
      title: "Overview",
      blocks: [
        {
          kind: "p",
          text: "ExampleAddon is a small Paper plugin that demonstrates the ServAns Addons API end to end. Use it as a starting point for your own addon: copy the build setup, rename the package and addon id, and replace the tabs with your own data.",
        },
        {
          kind: "p",
          text: "Source, releases and the long-form guide live in [ServAns-development/example-addon](https://github.com/ServAns-development/example-addon). For installation steps see the [setup guide](/docs/setup-guide#install-addon).",
        },
        {
          kind: "p",
          text: "The plugin registers one addon with id `example`, name **Example Addon**, icon `sparkles`, version taken from the plugin, author `ServAns` and website `https://servans.matumaka.com`.",
        },
        {
          kind: "table",
          head: ["Tab title", "Id", "Icon", "Order", "Visibility", "Data source"],
          rows: [
            ["Block showcase", "`showcase`", "`sparkles`", "10", "Anyone who can view `overview`", "Static blocks (badge `DEMO`)"],
            ["Live runtime", "`live`", "`activity`", "20", "Anyone who can view `overview`", "Async provider refreshed every 15 seconds"],
            ["Online players", "`players`", "`users`", "30", "Anyone who can view `players`", "Manual push with `/exampleaddon push`"],
            ["Addon staff", "`staff`", "`shield`", "100", "Server managers only (`manageOnly`)", "Static blocks"],
          ],
        },
        {
          kind: "p",
          text: "The build module is registered in the ServAns plugin repository's Gradle build and lives in the sibling `example-addon` directory. From `ServAns-plugin/` run `./gradlew :example-addon:jar`; the jar is written to `example-addon/build/libs/ExampleAddon-<version>.jar`.",
        },
      ],
    },
    {
      id: "showcase",
      title: "Block showcase",
      blocks: [
        {
          kind: "p",
          text: "`showcaseTab()` renders one of every block type using static data:",
        },
        {
          kind: "list",
          items: [
            "`heading` and `divider` layout blocks.",
            "`stats` cards (players, TPS, MSPT, uptime) with tones.",
            "`keyvalue` details with a highlighted item.",
            "`text` with preserved line breaks.",
            "`table` of top players with right-aligned numeric columns.",
            "`list` of recent events with icons, values and tones.",
            "`progress` bars with units, hints and tones.",
            "`bars` with an optional second comparison value.",
            "`badges` pills in different tones.",
            "`links` including an external link and a dashboard-relative link.",
            "`json` pretty-printing arbitrary data.",
          ],
        },
        {
          kind: "p",
          text: "Static blocks are sent inside the registration payload, so the tab is populated as soon as the addon registers. See the [block reference](/docs/addon/blocks#overview) for the exact fields of each type.",
        },
      ],
    },
    {
      id: "live",
      title: "Live runtime",
      blocks: [
        {
          kind: "p",
          text: "`liveTab()` uses `.refreshSeconds(15)` and `.content(this::buildLiveBlocks)`. Every 15 seconds ServAns calls `buildLiveBlocks()` on a background thread and pushes the result. It shows:",
        },
        {
          kind: "list",
          items: [
            "Online players and max players.",
            "JVM heap used / max and allocated memory.",
            "JVM thread count and uptime.",
            "TPS for the last 1, 5 and 15 minutes as bars (toned green, amber and red).",
            "A heap usage progress bar that turns amber above 50%.",
          ],
        },
        {
          kind: "p",
          text: "The provider only reads thread-safe values (`Runtime`, `ManagementFactory`, `Bukkit.getTPS()` and `Bukkit.getOnlinePlayers().size()`). It never touches worlds, entities or block state from the background thread.",
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Provider threads",
          text: "Providers run off the tick thread and may run concurrently with your plugin's own tasks. Keep them fast and thread-safe; snapshot main-thread state in a scheduler task if you need it.",
        },
      ],
    },
    {
      id: "players",
      title: "Online players",
      blocks: [
        {
          kind: "p",
          text: "`playersTab()` declares a tab with no blocks and no provider, and calls `.section(\"players\")` so only viewers with the Players sharing permission see it. Until `/exampleaddon push` runs, it shows the empty state (\"No data on this tab yet\").",
        },
        {
          kind: "p",
          text: "`/exampleaddon push` runs on the server thread, reads the online players, builds a `stats` block, a `table` (name, world, ping, health), a `list` and a `badges` block, and calls:",
        },
        {
          kind: "code",
          language: "java",
          code: `servans.pushTabData("example", "players", blocks);`,
        },
        {
          kind: "p",
          text: "If nobody is online it pushes a stats block and a text block instead. `pushTabData` queues the push asynchronously and returns `false` when ServAns has no dashboard key.",
        },
      ],
    },
    {
      id: "staff",
      title: "Addon staff",
      blocks: [
        {
          kind: "p",
          text: "`staffTab()` uses `.manageOnly()` and static blocks. Shared users never see it, even when they can view every regular section of the server. Owners and staff who can manage the server always see it.",
        },
      ],
    },
    {
      id: "commands",
      title: "Commands and permissions",
      blocks: [
        {
          kind: "table",
          head: ["Command", "Permission", "Default", "Effect"],
          rows: [
            ["`/exampleaddon push`", "`exampleaddon.push`", "Operators", "Builds the online player snapshot and queues a push for the `players` tab."],
          ],
        },
        {
          kind: "p",
          text: "Running `/exampleaddon` without arguments or with an unknown subcommand prints the usage. The command reports whether the push was queued or whether ServAns is not connected to a dashboard key yet.",
        },
      ],
    },
    {
      id: "usage",
      title: "Using the plugin",
      blocks: [
        {
          kind: "steps",
          items: [
            {
              title: "Start the server",
              text: "Run both ServAns and ExampleAddon. The console logs the registered tab ids.",
            },
            {
              title: "Open the dashboard",
              text: "Open the server: four quick links appear under the overview quick links, and the tabs are listed in the sidebar.",
            },
            {
              title: "Browse the tabs",
              text: "Open Block showcase and Live runtime to see static and dynamic data.",
            },
            {
              title: "Push a snapshot",
              text: "Join the server, run `/exampleaddon push` as an operator, then open Online players.",
            },
            {
              title: "Check visibility",
              text: "Log in as a shared non-manager user to confirm Addon staff is hidden and Online players is visible only when the Players section is shared.",
            },
          ],
        },
        {
          kind: "p",
          text: "Disabling or removing the example jar calls `unregister(\"example\")` in `onDisable()`, which removes the addon from the dashboard. If a plugin does not unregister, its tabs stay with their last blocks; remove them with `DELETE /api/addons/<addonId>`.",
        },
      ],
    },
    {
      id: "walkthrough",
      title: "Code walkthrough",
      blocks: [
        {
          kind: "p",
          text: "The whole plugin lives in `ExampleAddonPlugin.java`. The important parts are below.",
        },
        {
          kind: "p",
          text: "**1. Getting the addon service.** `plugin.yml` declares `depend: [ServAns]` so the service is available in `onEnable()`. In your own plugin use `softdepend: [ServAns]` if ServAns is optional; the lookup returns `null` when ServAns is absent.",
        },
        {
          kind: "code",
          language: "java",
          code: `servans = Bukkit.getServicesManager().load(ServAnsAddons.class);
if (servans == null) {
    getLogger().warning("ServAns is not installed; addon disabled.");
    return;
}`,
        },
        {
          kind: "p",
          text: "**2. Declaring the addon.** `Addon` and `AddonTab` are fluent builders. Ids are normalised to lowercase slugs.",
        },
        {
          kind: "code",
          language: "java",
          code: `return new Addon("example", "Example Addon")
    .version(getDescription().getVersion())
    .description("Demonstrates every ServAns addon block type.")
    .author("ServAns")
    .website("https://servans.matumaka.com")
    .icon("sparkles")
    .tab(showcaseTab())
    .tab(liveTab())
    .tab(playersTab())
    .tab(staffTab());`,
        },
        {
          kind: "p",
          text: "**3. Static blocks** are sent with the registration payload and need no push.",
        },
        {
          kind: "code",
          language: "java",
          code: `new AddonTab("showcase", "Block showcase")
    .icon("sparkles")
    .order(10)
    .badge("DEMO")
    .blocks(
        AddonBlock.stats("Server at a glance")
            .stat("Players online", 42, "of 100 slots", AddonTone.GOOD),
        AddonBlock.table("Top players")
            .column("player", "Player")
            .column("votes", "Votes", "right")
            .row("player", "Alex", "votes", 18)
    );`,
        },
        {
          kind: "p",
          text: "**4. Dynamic providers** receive a `() -> Collection<AddonBlock>` lambda. The provider runs asynchronously at registration, on reconnect or reload, and every `refreshSeconds` seconds when that is at least 10. Throwing from a provider logs a warning and skips that refresh; the previously pushed blocks stay visible.",
        },
        {
          kind: "code",
          language: "java",
          code: `new AddonTab("live", "Live runtime")
    .refreshSeconds(15)
    .content(this::buildLiveBlocks);

private List<AddonBlock> buildLiveBlocks() {
    Runtime runtime = Runtime.getRuntime();
    long usedMb = (runtime.totalMemory() - runtime.freeMemory()) / (1024 * 1024);
    return List.of(
        AddonBlock.stats("Live server")
            .stat("Memory used", usedMb + " MB")
    );
}`,
        },
        {
          kind: "p",
          text: "**5. Cleanup** stops refresh tasks and removes the tabs on plugin disable.",
        },
        {
          kind: "code",
          language: "java",
          code: `@Override
public void onDisable() {
    if (servans != null) {
        servans.unregister("example");
        servans = null;
    }
}`,
        },
      ],
    },
    {
      id: "customising",
      title: "Customising the example",
      blocks: [
        {
          kind: "p",
          text: "**Rename the addon and package.** Change `com.example.exampleaddon` and the addon id `\"example\"` in `ExampleAddonPlugin.java` (and every `pushTabData(\"example\", ...)` call), plus `plugin.yml`.",
        },
        {
          kind: "p",
          text: "**Add a tab.** Add another `.tab(...)` to `buildAddon()`. For static content use `.blocks(...)`; for periodic content use `.refreshSeconds(n).content(...)`; for event-driven content use `pushTabData` from your own listener or command.",
        },
        {
          kind: "p",
          text: "**Push from a game event.** In a listener on the server thread, build the blocks and push, debouncing if events are frequent:",
        },
        {
          kind: "code",
          language: "java",
          code: `@EventHandler
public void onPlayerJoin(PlayerJoinEvent event) {
    ServAnsAddons addons = Bukkit.getServicesManager().load(ServAnsAddons.class);
    if (addons != null && addons.connected()) {
        addons.pushTabData("example", "players", buildOnlinePlayerBlocks());
    }
}`,
        },
        {
          kind: "p",
          text: "**Change visibility.** Swap `.section(\"players\")` for `overview`, `history`, `worlds`, `geolocations` or `plugins`, or add `.manageOnly()`.",
        },
        {
          kind: "p",
          text: "**Change the refresh rate.** `refreshSeconds(0)` disables automatic refresh for a provider tab (it is still pulled on register and reconnect); the minimum positive value is 10 seconds, the maximum is 3600.",
        },
        {
          kind: "p",
          text: "**Use custom block types.** `AddonBlock.of(\"type\").title(\"...\").put(\"key\", value)` builds a block whose dashboard support is newer than the API. Unsupported types are dropped server-side until the dashboard knows them.",
        },
      ],
    },
    {
      id: "troubleshooting",
      title: "Troubleshooting",
      blocks: [
        {
          kind: "table",
          head: ["Problem", "Check"],
          rows: [
            ["Plugin does nothing on enable", "ServAns must be installed, enabled and have `cloud.key` set. Without it ExampleAddon receives no service and logs that it stays idle."],
            ["Tabs do not appear in the dashboard", "Reload the dashboard page after the server logs the registration. Check the console for throttled addon warnings from ServAns and confirm the server key is valid."],
            ["Live runtime stays on the empty state", "Wait up to 15 seconds or run `/servans reload` to re-pull providers. Check that the server can reach `cloud.url` over HTTPS."],
            ["`/exampleaddon push` says ServAns is not connected", "ServAns is still starting or its server key is missing or invalid. Check `/servans status` and the ServAns startup banner."],
            ["Online players hidden for someone", "The `players` section is not shared with that account. Managers always see it; otherwise share the Players section or change the tab's `section`."],
            ["Addon staff hidden", "Expected for non-managers. `manageOnly()` tabs are only shown to the owner and staff who can manage the server."],
            ["Provider refresh stops after an error", "Look for `provider failed` in the console. The provider may throw; the last successful blocks stay on the dashboard until the next successful run."],
          ],
        },
        {
          kind: "p",
          text: "More general answers are in the [FAQ](/docs/faq), and the full API reference is in the [Java plugin API](/docs/addon/api#quick-start) and [HTTP API](/docs/addon/api#authentication) docs.",
        },
      ],
    },
];

const examplePrefixedSections: DocSection[] = exampleSections.map((section) => ({
  ...section,
  id: `example-${section.id}`,
  title:
    section.id === "overview"
      ? "Example plugin"
      : section.id === "troubleshooting"
        ? "Example troubleshooting"
        : section.title,
}));

// The addons overview has its own short "Example addon" section; the full example
// documentation follows in the same tab, so the short duplicate is dropped.
const overviewSections: DocSection[] = [
  ...addonsDoc.sections.filter((section) => section.id !== "example"),
  ...examplePrefixedSections,
];

const apiSections: DocSection[] = [...pluginApiDoc.sections, ...httpApiDoc.sections];

export const addonDoc: DocCategory = {
  slug: "addon",
  icon: "sparkles",
  title: "Addon",
  label: "Addon",
  description:
    "Everything about ServAns addons: how they work, the example plugin, the Java and HTTP APIs, and the block reference.",
  sections: [],
  tabs: [
    {
      id: "overview",
      title: "Overview",
      icon: "puzzle",
      description: "How addons work, their visibility, limits, icons and the example plugin.",
      source: "addon.ts",
      sections: overviewSections,
    },
    {
      id: "api",
      title: "API",
      icon: "wrench",
      description: "Reference for the Java plugin API and the HTTP API.",
      source: "addon.ts",
      sections: apiSections,
    },
    {
      id: "blocks",
      title: "Blocks",
      icon: "layers",
      description: blocksDoc.description,
      source: "blocks.ts",
      sections: blocksDoc.sections,
    },
  ],
};

import type { DocCategory } from "./types";

export const pluginApiDoc: DocCategory = {
  slug: "plugin-api",
  icon: "puzzle",
  title: "Java plugin API",
  label: "Java plugin API",
  description:
    "Register an addon from a Paper, Purpur or Folia plugin using the ServAnsAddons service and typed block builders.",
  sections: [
    {
      id: "quick-start",
      title: "Quick start",
      lead: "Add one dependency, look up the service and register an Addon from onEnable().",
      blocks: [
        {
          kind: "p",
          text: "ServAns registers `ServAnsAddons` in Bukkit's `ServicesManager` and exposes it from `ServAnsPlugin#addons()`. Add `softdepend: [ServAns]` (or `depend: [ServAns]`) to your `plugin.yml`.",
        },
        {
          kind: "code",
          language: "yaml",
          caption: "plugin.yml",
          code: "name: EconomyAddon\nversion: 1.0.0\nmain: com.example.economy.EconomyAddonPlugin\napi-version: '1.21'\nsoftdepend: [ServAns]",
        },
        {
          kind: "p",
          text: "At runtime the server provides the ServAns classes, so depend on them at compile time only. Compile against the ServAns plugin jar, or against the `paper` module when building inside the plugin repository:",
        },
        {
          kind: "code",
          language: "kotlin",
          caption: "build.gradle.kts",
          code: 'dependencies {\n    compileOnly("io.papermc.paper:paper-api:1.21.8-R0.1-SNAPSHOT")\n    compileOnly(files(rootProject.file("paper/build/classes/java/main")))\n}\n\ntasks.named("compileJava") {\n    dependsOn(":paper:classes")\n}',
        },
        {
          kind: "code",
          language: "java",
          caption: "EconomyAddonPlugin.java",
          code: `import java.util.List;
import org.bukkit.Bukkit;
import org.bukkit.plugin.java.JavaPlugin;
import xyz.matumaka.servans.paper.addon.*;

public final class EconomyAddonPlugin extends JavaPlugin {
    private ServAnsAddons servans;

    @Override
    public void onEnable() {
        servans = Bukkit.getServicesManager().load(ServAnsAddons.class);
        if (servans == null) {
            getLogger().warning("ServAns is not installed; addon disabled.");
            return;
        }

        Addon addon = new Addon("economy", "Economy")
            .version(getDescription().getVersion())
            .description("Balances and the richest players.")
            .author("My Network")
            .website("https://example.com")
            .icon("coins")
            .tab(new AddonTab("overview", "Economy")
                .icon("coins")
                .order(10)
                .refreshSeconds(30)
                .content(this::buildOverview))
            .tab(new AddonTab("staff", "Economy admin")
                .icon("shield")
                .manageOnly()
                .blocks(
                    AddonBlock.keyValue("Settings")
                        .item("Currency", "Coins")
                        .item("Starting balance", 100)
                ));

        servans.register(addon);
    }

    @Override
    public void onDisable() {
        if (servans != null) {
            servans.unregister("economy");
            servans = null;
        }
    }

    private List<AddonBlock> buildOverview() {
        return List.of(
            AddonBlock.stats("At a glance")
                .stat("Coins in circulation", 1_204_500, "All players", AddonTone.GOOD)
                .stat("Players with a balance", 318)
                .stat("Average balance", 3_787.1),
            AddonBlock.bars("Top balances")
                .bar("Alex", 98_000, AddonTone.GOOD)
                .bar("Steve", 42_100, AddonTone.ACCENT),
            AddonBlock.table("Recent transactions")
                .column("player", "Player")
                .column("amount", "Amount", "right")
                .row("player", "Alex", "amount", "+500")
                .row("player", "Steve", "amount", "-120"),
            AddonBlock.links("Manage")
                .link("Open web shop", "https://example.com/shop", "Buy and sell items")
        );
    }
}`,
        },
        {
          kind: "p",
          text: "A complete, buildable version of this is in the [example addon](https://github.com/ServAns-development/example-addon).",
        },
      ],
    },
    {
      id: "lifecycle",
      title: "Lifecycle",
      blocks: [
        {
          kind: "list",
          items: [
            "`register(Addon)` stores the addon and asynchronously sends the definition to the dashboard, then pulls every tab that has a `content(...)` provider and pushes its blocks. It never blocks the calling thread and never performs network I/O on it.",
            "Registering the same addon id again updates the definition (name, version, tabs, metadata). A tab whose definition omits blocks keeps the blocks already stored on the dashboard, so a plugin can re-register on every startup without blanking its tabs.",
            "Tabs with static `.blocks(...)` send their blocks inside the registration payload.",
            "Tabs with a `.content(...)` provider are pulled immediately after registration. When `refreshSeconds >= 10`, the provider is called again at that interval on a ServAns background thread (never the tick thread). `refreshSeconds` of `0` (the default) means only on register or reconnect.",
            "`pushTabData(addonId, tabId, blocks)` manually replaces one tab's blocks, for example after a transaction or from a command. It is queued asynchronously.",
            "`unregister(addonId)` removes the addon and all of its tabs from the dashboard.",
            "When the dashboard becomes reachable (initial connection, the five-minute settings refresh, or `/servans reload`), every registered addon is re-published and provider tabs are pulled again. Plugins may therefore register before the connection is up.",
            "On plugin disable, refresh tasks are cancelled, but published tabs stay on the dashboard with their last blocks. Call `unregister` yourself if you want them gone.",
            "`connected()` reports whether ServAns has a server key and cloud uploads enabled.",
          ],
        },
        {
          kind: "callout",
          tone: "warn",
          title: "Provider threads",
          text: "Providers run off the tick thread and may run concurrently with your plugin's own tasks. Keep them fast and thread-safe. If you need world, entity or player state that must be read on the main thread, snapshot it in a scheduler task and read the snapshot from the provider, or call pushTabData directly from your own task.",
        },
      ],
    },
    {
      id: "service",
      title: "ServAnsAddons",
      lead: "The service interface you look up from Bukkit.",
      blocks: [
        {
          kind: "table",
          head: ["Method", "Description"],
          rows: [
            ["`boolean connected()`", "True when the plugin has a server key and cloud is enabled."],
            ["`void register(Addon addon)`", "Register or update an addon and publish it in the background."],
            ["`boolean unregister(String addonId)`", "Remove an addon locally and from the dashboard. Returns true when it was registered."],
            ["`boolean pushTabData(String addonId, String tabId, Collection<AddonBlock> blocks)`", "Queue a data push for one declared tab. Returns false when not connected."],
            ["`Set<String> registeredAddons()`", "Ids registered during this runtime."],
          ],
        },
        {
          kind: "p",
          text: "`Addon`, `AddonTab`, `AddonBlock` and `AddonTone` are immutable-or-fluent value builders; they are safe to construct on any thread and serialize to JSON-ready maps via `Addon#toRegistrationMap()`, `AddonTab#toDefinitionMap()` (package-private) and `AddonBlock#toMap()`.",
        },
      ],
    },
    {
      id: "addon",
      title: "Addon",
      blocks: [
        {
          kind: "table",
          head: ["Method", "Description"],
          rows: [
            ["`new Addon(String id, String name)`", "Creates an addon. `id` is lowercased and slugified (max 40 chars)."],
            ["`id()`, `name()`", "Current id and display name."],
            ["`name(String)`, `version(String)`, `description(String)`, `author(String)`, `website(String)`, `icon(String)`", "Fluent metadata setters. `website` must be an absolute http(s) URL."],
            ["`tab(AddonTab)`", "Adds a tab (max 12, unique ids)."],
            ["`tabs(AddonTab...)`", "Adds several tabs."],
            ["`tabs()`, `tab(String tabId)`, `hasTab(String tabId)`", "Read tabs."],
            ["`toRegistrationMap()`", "JSON-ready registration payload used by the HTTP API."],
          ],
        },
      ],
    },
    {
      id: "tab",
      title: "AddonTab",
      blocks: [
        {
          kind: "table",
          head: ["Method", "Description"],
          rows: [
            ["`new AddonTab(String id, String title)`", "Creates a tab. `id` is slugified (max 40 chars)."],
            ["`title(String)`, `icon(String)`, `description(String)`", "Fluent presentation setters."],
            ["`order(int)`", "Sidebar sort position (lower first, clamp -1000 to 1000, default 100)."],
            ["`section(String)`", "Sharing section controlling visibility: `overview`, `history`, `worlds`, `players`, `geolocations`, `plugins`."],
            ["`manageOnly()` / `manageOnly(boolean)`", "Restrict the tab to server managers."],
            ["`refreshSeconds(int)`", "Browser auto-refresh and provider pull interval. 0 disables; values below 10 are raised to 10; max 3600."],
            ["`badge(String)`", "Optional short pill shown next to the title (max 24 chars)."],
            ["`block(AddonBlock)`, `blocks(AddonBlock...)`, `blocks(Collection<? extends AddonBlock>)`", "Append static blocks."],
            ["`replaceBlocks(Collection<? extends AddonBlock>)`", "Replace static blocks."],
            ["`content(AddonContentProvider)`", "Set a dynamic provider. Takes precedence over static blocks."],
            ["`id()`, `title()`, `provider()`, `refreshSeconds()`, `hasProvider()`, `provideBlocks()`", "Read state. `provideBlocks()` runs the provider if present."],
          ],
        },
        {
          kind: "p",
          text: "`AddonContentProvider` is a functional interface:",
        },
        {
          kind: "code",
          language: "java",
          code: `@FunctionalInterface
public interface AddonContentProvider {
    Collection<AddonBlock> provide();
}`,
        },
      ],
    },
    {
      id: "blocks",
      title: "AddonBlock builders",
      blocks: [
        {
          kind: "table",
          head: ["Factory", "Content methods"],
          rows: [
            ["`AddonBlock.stats(title)`", "`.stat(label, value[, hint[, tone]])`"],
            ["`AddonBlock.keyValue(title)`", "`.item(label, value[, hint[, tone]])`"],
            ["`AddonBlock.text(title, text)`", "Plain text, line breaks preserved"],
            ["`AddonBlock.table(title)`", "`.column(key, label[, align])`, `.row(key, value, ...)`, `.row(Map)`, `.rows(Collection<Map>)`"],
            ["`AddonBlock.list(title)`", "`.entry(title[, subtitle[, value[, tone[, icon]]]])`"],
            ["`AddonBlock.progress(title)`", "`.progress(label, value, max, unit[, hint, tone])` or `.progress(label, value, max, unit[, tone])`"],
            ["`AddonBlock.bars(title)`", "`.bar(label, value[, tone])` or `.bar(label, value, value2, tone)`"],
            ["`AddonBlock.badges(title)`", "`.badge(label[, tone])`"],
            ["`AddonBlock.links(title)`", "`.link(label, href[, description])`"],
            ["`AddonBlock.json(title, data)`", "Pretty-printed arbitrary data"],
            ["`AddonBlock.heading(title[, subtitle])`", "Section heading"],
            ["`AddonBlock.divider()`", "Horizontal rule"],
            ["`AddonBlock.of(String type)`", "Custom or forward-compatible block type"],
          ],
        },
        {
          kind: "p",
          text: "Common methods on every block: `title(String)`, `subtitle(String)` and `put(String key, Object value)`. `toMap()` returns a deep copy of the JSON-ready map.",
        },
        {
          kind: "p",
          text: "`align` is `left`, `center` or `right`. Passing `null` for `title` or `text` is allowed and simply omits that field. For block types or fields added in a newer dashboard, use the generic builder:",
        },
        {
          kind: "code",
          language: "java",
          code: `AddonBlock.of("stats")
    .title("Custom")
    .put("items", List.of(Map.of("label", "Value", "value", 42)));`,
        },
        {
          kind: "p",
          text: "`href` values must be absolute http(s) URLs or dashboard-relative paths starting with `/`. Any other scheme (`javascript:`, `data:`, and so on) is dropped by the dashboard.",
        },
        {
          kind: "p",
          text: "See the [block reference](/docs/addon/blocks#overview) for the rendering details of every type.",
        },
      ],
    },
    {
      id: "tones",
      title: "AddonTone",
      blocks: [
        {
          kind: "p",
          text: "`AddonTone` has the values `DEFAULT`, `ACCENT`, `GOOD`, `WARN` and `BAD`. `AddonTone#id()` returns the JSON value. The dashboard maps tones to its theme colours (good = green, warn = amber, bad = red, accent = highlighted, default = neutral).",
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
            ["Plugin logs \"ServAns is not installed\"", "ServAns is not enabled. Add `softdepend: [ServAns]` (or `depend`) and make sure ServAns has `cloud.key` configured; it disables itself without a key."],
            ["Tab never appears in the sidebar", "Check the tab's `section` against the viewer's sharing permissions, or whether `manageOnly` is set. Viewers who can manage the server always see all tabs. Reload the dashboard page after registering."],
            ["Provider tab shows old data or nothing", "Providers only run when ServAns has a valid key and the dashboard is reachable. Check the console for throttled addon warnings; ServAns retries when the dashboard reconnects and on `/servans reload`."],
            ["Tabs vanished after removing the plugin", "Addons are not auto-deleted on plugin disable unless you call `unregister`. Use `DELETE /api/addons/<id>` or register a disable hook."],
            ["`ClassNotFoundException` for addon classes at runtime", "The ServAns plugin must be installed and loaded before your addon. Use `depend: [ServAns]` instead of `softdepend` if your addon cannot run without it."],
          ],
        },
      ],
    },
  ],
};

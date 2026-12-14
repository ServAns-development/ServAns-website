/**
 * The ServAns repository universe.
 *
 * Generated from the real commit history of the five ServAns-development
 * repositories (130 commits) and the Core / Mantle / Crust grouping supplied
 * for the roadmap. Regenerate this file from GitHub commit data rather than
 * editing it by hand, so the roadmap never invents history:
 *
 *   npm run universe:build
 *
 * Every commit appears exactly once, inside exactly one layer.
 */

export type UniverseLayerId = "core" | "mantle" | "crust";

export type UniverseCommit = {
  /** Full 40 character SHA, used for GitHub links. */
  hash: string;
  /** Seven character SHA, shown in the UI. */
  short: string;
  author: string;
  /** ISO 8601 timestamp. */
  date: string;
  /** First line of the commit message. */
  subject: string;
};

export type UniverseLayer = {
  id: UniverseLayerId;
  /** Geological name for this layer, e.g. "Stellar core". */
  name: string;
  /** What lives in this layer. */
  summary: string;
  /** Newest first. */
  commits: UniverseCommit[];
};

export type CelestialBody = {
  id: string;
  kind: "star" | "planet";
  /** Display name; the repository name by default. */
  name: string;
  /** GitHub repository name. */
  repo: string;
  repoUrl: string;
  /** 0 for the central star, 1-4 for planets from the inside out. */
  orbit: number;
  /** Accent colour used by the orbit, cross-section and commit panel. */
  accent: string;
  tagline: string;
  totalCommits: number;
  layers: UniverseLayer[];
};

export const LAYER_ORDER: UniverseLayerId[] = ["core", "mantle", "crust"];

export const LAYER_META: Record<
  UniverseLayerId,
  { label: string; depth: string; description: string }
> = {
  core: {
    label: "Core",
    depth: "Innermost",
    description: "The foundations everything else is built on.",
  },
  mantle: {
    label: "Mantle",
    depth: "Middle",
    description: "The large features and systems between core and surface.",
  },
  crust: {
    label: "Crust",
    depth: "Surface",
    description: "Polish, hotfixes and small changes on the surface.",
  },
};

export const UNIVERSE: CelestialBody[] = [
  {
    id: "website-star",
    kind: "star",
    name: "ServAns-website",
    repo: "ServAns-website",
    repoUrl: "https://github.com/ServAns-development/ServAns-website",
    orbit: 0,
    accent: "#ffc46b",
    tagline: "The central star. Accounts, dashboards, analytics and the admin tools that hold the whole ecosystem together.",
    totalCommits: 65,
    layers: [
      {
        id: "core",
        name: "Stellar core",
        summary: "Initial scaffolding, Vercel hosting, branding, accounts, plans, Discord sign-in and multi-account sessions.",
        commits: [
          { hash: "ef57e733c65c29a15d7ca7acb6916a9af79ab65c", short: "ef57e73", author: "MatuMaKa", date: "2026-11-30T18:22:30.000Z", subject: "Add time-limited Premium trials" },
          { hash: "afe294669d103aa2cd8b8361428ba6dc4a6f6159", short: "afe2946", author: "MatuMaKa", date: "2026-11-30T17:59:46.000Z", subject: "Log Discord OAuth callback failures" },
          { hash: "509076985a2438ed81ec0dc03d97ffc1d5eaa9e1", short: "5090769", author: "MatuMaKa", date: "2026-11-30T17:48:34.000Z", subject: "Add Discord connection to account settings" },
          { hash: "fa853a22e4fdd20d8d8976f57280d47a424d5657", short: "fa853a2", author: "MatuMaKa", date: "2026-11-30T17:28:35.000Z", subject: "Limit saved accounts to three" },
          { hash: "ac9258a0668b3007fbeca3acac456e5bfa8ce827", short: "ac9258a", author: "MatuMaKa", date: "2026-11-30T17:25:15.000Z", subject: "Add multi-account switcher to dashboard" },
          { hash: "415f1d90c439fe3a8dcdb8a7905fcaf680ac0f40", short: "415f1d9", author: "MatuMaKa", date: "2026-11-30T14:47:33.000Z", subject: "Allow signing in with an account name" },
          { hash: "41ddcf31796b40d0ba8cb1f9296251b5c9e1d7b8", short: "41ddcf3", author: "garfieldOnTop", date: "2026-11-29T11:50:00.000Z", subject: "Add privacy policy and terms of service pages" },
          { hash: "800357db97a708a9f0a2bb88e090488454d2199a", short: "800357d", author: "MatuMaKa", date: "2026-11-29T10:31:50.000Z", subject: "Add personal settings for profile and password" },
          { hash: "fefce076015eb24c0af162fbbd5b1df8640cb2a4", short: "fefce07", author: "MatuMaKa", date: "2026-11-28T21:03:45.000Z", subject: "Add plans, announcements, and admin account tools" },
          { hash: "73719fd9c0449cf737284ef7d12da25fc480f117", short: "73719fd", author: "MatuMaKa", date: "2026-11-27T15:19:19.000Z", subject: "Added branding" },
          { hash: "c18c112e71a4020f090b3804cb74b856a7e00136", short: "c18c112", author: "MatuMaKa", date: "2026-11-27T15:03:45.000Z", subject: "Added vercel.json" },
          { hash: "f5b4f11255308145a5f04cb20397950bd716287d", short: "f5b4f11", author: "MatuMaKa", date: "2026-11-27T14:58:47.000Z", subject: "Initial Commit" },
        ],
      },
      {
        id: "mantle",
        name: "Radiative mantle",
        summary: "Server administration, analytics, player insights, geolocation maps, sharing, applications and the public roadmap.",
        commits: [
          { hash: "69277c58db2448eba5921d9c921f051acea435a9", short: "69277c5", author: "garfieldontop", date: "2026-12-09T22:21:14.000Z", subject: "Add public roadmap with protected admin management" },
          { hash: "93c7b80fb893cea8cc3c8f3f339c00ff95f66b8d", short: "93c7b80", author: "MatuMaKa", date: "2026-12-09T17:03:04.000Z", subject: "Show server hosting locations in the admin network view" },
          { hash: "6f9f5fb2e4ea2049f06807260e0bd524228418f6", short: "6f9f5fb", author: "MatuMaKa", date: "2026-12-07T20:31:26.000Z", subject: "Add application forms, submissions and admin review" },
          { hash: "fa1ea0fd4f2ecea68b134a7e6c94765d820d39f0", short: "fa1ea0f", author: "MatuMaKa", date: "2026-12-07T20:09:43.000Z", subject: "Add plugin update and duplicate diagnostics" },
          { hash: "94419cd6c83e43c2dac0549ab7569ae205dcb267", short: "94419cd", author: "MatuMaKa", date: "2026-12-05T11:11:27.000Z", subject: "Sync the Premium Discord role from account plan" },
          { hash: "e1f7835cb40973d39ede924ce8182cc9cad83478", short: "e1f7835", author: "MatuMaKa", date: "2026-12-05T10:39:46.000Z", subject: "Add owner-only finance section to the admin panel" },
          { hash: "f02cc3b285dbf8317c66ce86a62ee9137ca48e70", short: "f02cc3b", author: "garfieldontop", date: "2026-12-04T18:29:43.000Z", subject: "Add light/dark themes and JSON language support" },
          { hash: "f0cbe3dbe796c3a5ca2563407737507274e4fceb", short: "f0cbe3d", author: "MatuMaKa", date: "2026-12-02T14:49:56.000Z", subject: "Limit servers to four active invite links" },
          { hash: "487eaf5f14e7f43463f5e4e3691209e2feec6f1f", short: "487eaf5", author: "MatuMaKa", date: "2026-12-02T14:42:41.000Z", subject: "Add single-use invite links with chosen permissions" },
          { hash: "ce55ab82e0b7f90c58c036f1ecf019bb3a206663", short: "ce55ab8", author: "MatuMaKa", date: "2026-12-02T14:23:48.000Z", subject: "Add map zoom and an admin server origins map" },
          { hash: "d3d449f2498ed77c0da4f66dc89adf14fe4f057b", short: "d3d449f", author: "MatuMaKa", date: "2026-12-02T14:17:16.000Z", subject: "Add admin network origins view" },
          { hash: "a929ef833c7fbb26c9bd4a06ae05608d18dde4f6", short: "a929ef8", author: "MatuMaKa", date: "2026-12-02T14:09:42.000Z", subject: "Make Discord webhook alerts a Premium feature" },
          { hash: "de02e846b2548caca8b623c8e357a3f4d0d02a29", short: "de02e84", author: "MatuMaKa", date: "2026-12-02T14:00:52.000Z", subject: "Add player profiles, session length, data ranges and server health alerts" },
          { hash: "92a2fc3977acaa15aebcfa005787dea1a4a165a4", short: "92a2fc3", author: "MatuMaKa", date: "2026-12-01T13:05:27.000Z", subject: "Add player growth, retention and alt-account views" },
          { hash: "e30f6a169569f71e9a3f4ab3e710eda9a2ccb6d2", short: "e30f6a1", author: "MatuMaKa", date: "2026-12-01T12:48:17.000Z", subject: "Gate Geolocations behind Premium for the server owner" },
          { hash: "3757f5359146c3dc1af28c16ddcd5e8d9d2a43d7", short: "3757f53", author: "MatuMaKa", date: "2026-12-01T12:45:18.000Z", subject: "Keep geolocation lookups responsive on first load" },
          { hash: "7c4afcc5f73b29e0ac341a32ed900f8c04ab83f5", short: "7c4afcc", author: "MatuMaKa", date: "2026-12-01T12:44:31.000Z", subject: "Open player IPs to all server viewers and add Geolocations tab" },
          { hash: "0d25547da19062d1e7b69936d23e53c6b332b28a", short: "0d25547", author: "MatuMaKa", date: "2026-12-01T12:33:49.000Z", subject: "Add opt-in player IP collection and display" },
          { hash: "f7921af73bdb2ed4ae6df9d3366961d04d6ed4ef", short: "f7921af", author: "MatuMaKa", date: "2026-11-30T18:40:50.000Z", subject: "Add admin usage and health page" },
          { hash: "0bddb3171b702eab7021fbf176ca7c6308fd21d9", short: "0bddb31", author: "MatuMaKa", date: "2026-11-30T18:38:39.000Z", subject: "Expand admin account, server and Discord management" },
          { hash: "3f28c3f3d3dd06dc58c2704ed479ced97f4f54a4", short: "3f28c3f", author: "MatuMaKa", date: "2026-11-30T18:16:18.000Z", subject: "Add edit dialog for admin account management" },
          { hash: "8e2217cb737e19bd09a52f0f36a650d0db4bd686", short: "8e2217c", author: "MatuMaKa", date: "2026-11-30T17:33:52.000Z", subject: "Add all/your servers toggle to overview and servers list" },
          { hash: "725c0bee808318fd72f3d4516d7b594cf7be920b", short: "725c0be", author: "MatuMaKa", date: "2026-11-30T17:30:37.000Z", subject: "Show all servers to admins on dashboard overview" },
          { hash: "02bcbcfcccb21b3035b54f86bdc44e5cb00524a1", short: "02bcbcf", author: "MatuMaKa", date: "2026-11-30T14:42:56.000Z", subject: "Limit Free servers to two invites and keep Premium unlimited" },
          { hash: "c2653f7b6c77fd803e02f7bec2d3a78d4327e714", short: "c2653f7", author: "MatuMaKa", date: "2026-11-30T14:37:09.000Z", subject: "Share servers with other accounts and control visible sections" },
          { hash: "1685c32d264d5a05627aaf0703f449829e68c88d", short: "1685c32", author: "MatuMaKa", date: "2026-11-30T14:18:53.000Z", subject: "Preview and apply server themes" },
          { hash: "7cb114ac32b788a123653a3ffccac1d3a2ebf09b", short: "7cb114a", author: "MatuMaKa", date: "2026-11-29T10:25:04.000Z", subject: "Add search to servers and plugins lists" },
          { hash: "2b25744c66fccbcc9939f26b6b858779d09bc852", short: "2b25744", author: "MatuMaKa", date: "2026-11-29T10:21:40.000Z", subject: "Add account search to admin accounts" },
          { hash: "335ab7884779bd031acbb4317be5cd2a097837bd", short: "335ab78", author: "MatuMaKa", date: "2026-11-29T10:08:30.000Z", subject: "Show plugin website, author and description" },
          { hash: "79c22156341dee613e62c471d8262c0bb82ee246", short: "79c2215", author: "MatuMaKa", date: "2026-11-29T09:59:30.000Z", subject: "Add nested server and admin navigation" },
          { hash: "3c8a2b242e483a160db4954e25bc469072805f74", short: "3c8a2b2", author: "MatuMaKa", date: "2026-11-28T21:07:12.000Z", subject: "Show unlimited server limit for Premium and staff" },
        ],
      },
      {
        id: "crust",
        name: "Photosphere",
        summary: "Badges, footer links, OpenGraph previews, copy tweaks and the small surface patches that finish a release.",
        commits: [
          { hash: "3447d9a3f3ace44b815d063e3aaa4a08cdea4c97", short: "3447d9a", author: "MatuMaKa", date: "2026-12-08T20:18:33.000Z", subject: "Add sorting to admin application submissions" },
          { hash: "bd0f31be3024c824249a7d36295e2b23afda305b", short: "bd0f31b", author: "MatuMaKa", date: "2026-12-08T20:17:25.000Z", subject: "Color application open and close controls" },
          { hash: "e7b950a354bfb038e1ea1a32e71bdd64677cb106", short: "e7b950a", author: "MatuMaKa", date: "2026-12-08T20:16:23.000Z", subject: "Remove Applications from dashboard navigation" },
          { hash: "aa933991bcf0707f35cb2198517946e27422d89e", short: "aa93399", author: "MatuMaKa", date: "2026-12-08T20:15:12.000Z", subject: "Filter admin application submissions by form" },
          { hash: "cf7d6e8db5f53e417e6940e3ca073723ffba6630", short: "cf7d6e8", author: "MatuMaKa", date: "2026-12-06T17:01:23.000Z", subject: "Redirect /discord to the community invite" },
          { hash: "da3c3b64c25d4bca0ee8f1ad2e723b14bab92d74", short: "da3c3b6", author: "garfieldontop", date: "2026-12-04T18:52:00.000Z", subject: "Simplify appearance settings copy" },
          { hash: "aed88de0f9fd5a9f77f2807016a303f0809ba1f8", short: "aed88de", author: "MatuMaKa", date: "2026-12-03T16:33:31.000Z", subject: "Replaced Opengraph Image + Updated config.yml showcase" },
          { hash: "5870d8aec7f2d0cba5b4e4688306d597eee0b235", short: "5870d8a", author: "MatuMaKa", date: "2026-12-03T16:28:35.000Z", subject: "Typo Xd" },
          { hash: "fc8cad2e096ec08d261e938fb83ebc3ad3d5c9cb", short: "fc8cad2", author: "MatuMaKa", date: "2026-12-03T16:25:40.000Z", subject: "Use banner_background.png for Twitter/OpenGraph preview images instead of banner.png" },
          { hash: "577d37db834c447818e6d42f74f21ad85fcd214e", short: "577d37d", author: "MatuMaKa", date: "2026-12-02T14:31:02.000Z", subject: "Show a plugin download step after creating a server" },
          { hash: "8785160bb2a187fd9281a2197ffc62fffb6145a9", short: "8785160", author: "MatuMaKa", date: "2026-12-01T12:52:24.000Z", subject: "Mark Geolocations with a crown when the server owner is on Free" },
          { hash: "654ca480e29da7b045efb5a1bac6ebdc96353eea", short: "654ca48", author: "MatuMaKa", date: "2026-11-30T18:29:34.000Z", subject: "Use a crown for the owner role" },
          { hash: "534a744196f7f592dfe579f223dd056b1aec1e6e", short: "534a744", author: "MatuMaKa", date: "2026-11-30T18:27:35.000Z", subject: "Show admin roles in orange" },
          { hash: "c2a8cebacea0c97b952255cbb5bdab5783cc7ef8", short: "c2a8ceb", author: "MatuMaKa", date: "2026-11-30T18:26:13.000Z", subject: "Disable add account at the switcher limit" },
          { hash: "fde041dba990dd46e9f70f054ed752d903054a30", short: "fde041d", author: "MatuMaKa", date: "2026-11-30T18:23:48.000Z", subject: "Default server scope to your servers" },
          { hash: "2af6d0b676f2b056c2a058f31fa7b6e97cb9b0cb", short: "2af6d0b", author: "MatuMaKa", date: "2026-11-30T18:13:17.000Z", subject: "Polish Discord connection card" },
          { hash: "09f5cee516874fde7af08b91c9bda0340c433d4c", short: "09f5cee", author: "MatuMaKa", date: "2026-11-30T17:55:11.000Z", subject: "Move connections card under account summary" },
          { hash: "f398110df0abd3262bd72b485864eadc6327ea94", short: "f398110", author: "MatuMaKa", date: "2026-11-30T17:26:08.000Z", subject: "Add Yapin link to footer" },
          { hash: "699b7850f881ca46cf4371fd72c5dce6f77a4224", short: "699b785", author: "MatuMaKa", date: "2026-11-30T16:55:55.000Z", subject: "Add Discord link to footer" },
          { hash: "cccfb7f45a601d0186e0d1aa3a7b2850cf3863a0", short: "cccfb7f", author: "MatuMaKa", date: "2026-11-30T16:46:30.000Z", subject: "Add GitHub organization link to footer" },
          { hash: "34d90eb95122e388296b68a4c2f728ab27314e21", short: "34d90eb", author: "MatuMaKa", date: "2026-11-30T14:23:38.000Z", subject: "Add MatuMaKa copyright with matumaka.com link" },
          { hash: "8bf9b18e53e922eb1b098291434a1c6aa410dc4d", short: "8bf9b18", author: "MatuMaKa", date: "2026-11-29T10:18:03.000Z", subject: "Add protected owner badge for ADMIN_EMAILS" },
        ],
      },
    ],
  },
  {
    id: "plugin-planet",
    kind: "planet",
    name: "ServAns",
    repo: "ServAns",
    repoUrl: "https://github.com/ServAns-development/ServAns",
    orbit: 1,
    accent: "#f97362",
    tagline: "The inner rocky world. A lightweight Java plugin streaming live telemetry from every Minecraft server to the star.",
    totalCommits: 9,
    layers: [
      {
        id: "core",
        name: "Iron core",
        summary: "Repository genesis and the plugin's startup and shutdown lifecycle.",
        commits: [
          { hash: "939f4362a5e5277f58946e4db468671954399d83", short: "939f436", author: "MatuMaKa", date: "2026-12-02T14:07:35.000Z", subject: "Disable only ServAns when no dashboard key is configured" },
          { hash: "4873677fc13ba277d772cefe023fa9cb3ccd2575", short: "4873677", author: "MatuMaKa", date: "2026-11-24T18:31:05.000Z", subject: "Initial Commit" },
          { hash: "b36a2aec913c43455648ce7ff376e51c42492263", short: "b36a2ae", author: "MatuMaKa", date: "2026-11-24T18:28:22.000Z", subject: "Initial commit" },
        ],
      },
      {
        id: "mantle",
        name: "Magma mantle",
        summary: "Telemetry payloads, opt-in IP reporting, API version handshakes and the 1.1-alpha feature release.",
        commits: [
          { hash: "692abdcb084da23d9a8e12b00f59abee2d39373d", short: "692abdc", author: "MatuMaKa", date: "2026-12-07T20:09:43.000Z", subject: "Report plugin api-version for compatibility checks" },
          { hash: "ab3258687887e7a1869180acb1ff1279cf4d4973", short: "ab32586", author: "MatuMaKa", date: "2026-12-07T19:45:35.000Z", subject: "Release 1.1-alpha with commands and placeholders" },
          { hash: "90118e8fa48e897b23dfccc776aede82cc540d36", short: "90118e8", author: "MatuMaKa", date: "2026-12-01T12:33:49.000Z", subject: "Send player IPs when dashboard privacy setting is enabled" },
          { hash: "6657aad08daad41172dc99e8ca75ede03269f53f", short: "6657aad", author: "MatuMaKa", date: "2026-11-29T10:08:30.000Z", subject: "Report plugin website, authors and description" },
        ],
      },
      {
        id: "crust",
        name: "Basalt crust",
        summary: "Quick field patches and small surface adjustments.",
        commits: [
          { hash: "80ba63cd58da10767166fd16c8badc21ee908e08", short: "80ba63c", author: "MatuMaKa", date: "2026-12-01T18:36:50.000Z", subject: "A few more changes UwU" },
          { hash: "924c81c8b488297cff622338ab4ea389ad35aace", short: "924c81c", author: "MatuMaKa", date: "2026-11-27T15:10:38.000Z", subject: "Update SLAY" },
        ],
      },
    ],
  },
  {
    id: "bot-planet",
    kind: "planet",
    name: "ServAns-discord-bot",
    repo: "ServAns-discord-bot",
    repoUrl: "https://github.com/ServAns-development/ServAns-discord-bot",
    orbit: 2,
    accent: "#8b9cff",
    tagline: "The ringed world. Tickets, live web chat and moderation, bridging Discord threads with the dashboard.",
    totalCommits: 45,
    layers: [
      {
        id: "core",
        name: "Tectonic core",
        summary: "Bot scaffolding, MongoDB configuration, private-thread tickets, hosting and interaction handling.",
        commits: [
          { hash: "aeec09cf1ad1a2f6fa7da302ce6d748b865c2a5e", short: "aeec09c", author: "MatuMaKa", date: "2026-12-02T19:56:27.000Z", subject: "Log the bot's storage backend and database name at startup" },
          { hash: "6e73fde1a36e92c5cbad156b7240d7be59482a3f", short: "6e73fde", author: "MatuMaKa", date: "2026-12-02T19:36:14.000Z", subject: "Defer interactions before slow work to avoid Unknown interaction (10062)" },
          { hash: "050d3dec5a6350b945464333d3c762804a4a040c", short: "050d3de", author: "MatuMaKa", date: "2026-12-02T19:08:49.000Z", subject: "Add bot host entry point and SparkedHost deploy notes" },
          { hash: "4ca3c6812f8a2e6b29b43b0c6302b36d7b25f980", short: "4ca3c68", author: "garfieldontop", date: "2026-12-02T17:54:44.000Z", subject: "Move configuration to MongoDB with private-thread tickets and website chat" },
          { hash: "17a17da68a131fd429b0fc7beaa51a38960e6abc", short: "17a17da", author: "garfieldontop", date: "2026-12-01T16:54:19.000Z", subject: "Add Vercel deployment config and hosting notes" },
          { hash: "08bd89d98696526a6eeca5194a67e4e87df27a3a", short: "08bd89d", author: "ServAns Development", date: "2026-12-01T16:50:45.000Z", subject: "Update Discord guild, channels and ticket categories" },
          { hash: "d7e4cbfcf4998af47a75bd0469e950ad79a85c9c", short: "d7e4cbf", author: "ServAns Development", date: "2026-12-01T15:52:18.000Z", subject: "Initial commit: ServAns ticket bot with web dashboard" },
        ],
      },
      {
        id: "mantle",
        name: "Convective mantle",
        summary: "Ticket workflows, claims and transfers, transcripts, the container editor, snippets, audit logs, moderation and slash commands.",
        commits: [
          { hash: "a4c873efdc32545c9171b94385462ebde72257b9", short: "a4c873e", author: "MatuMaKa", date: "2026-12-08T20:25:10.000Z", subject: "Add public /faq slash command from config snippets" },
          { hash: "401d3c9bdecfbc5f8ff743a3eae7b8c5bcc11e3b", short: "401d3c9", author: "MatuMaKa", date: "2026-12-06T10:55:22.000Z", subject: "Add ticket filters, helper thread chat and close DMs" },
          { hash: "28254024bbf02a40d4ca87fcb0444d883b4d103d", short: "2825402", author: "MatuMaKa", date: "2026-12-06T10:36:42.000Z", subject: "Add moderation commands, warnings and audit entries" },
          { hash: "e87fd42120e50eaad4a9550993131205221bc2f4", short: "e87fd42", author: "MatuMaKa", date: "2026-12-05T17:22:45.000Z", subject: "Add ticket and link buttons to container editor" },
          { hash: "09768d1ec2e033bac7583b9cd1de5e3d4338859b", short: "09768d1", author: "MatuMaKa", date: "2026-12-04T15:40:12.000Z", subject: "Add premium priority for premium-role tickets" },
          { hash: "323172b95c090bc92d199a620fd852e5384a2257", short: "323172b", author: "MatuMaKa", date: "2026-12-04T15:30:07.000Z", subject: "Add slash command palette to ticket composer" },
          { hash: "000407d178e6a063c0005e6b5e72fc1d20112912", short: "000407d", author: "MatuMaKa", date: "2026-12-04T15:07:58.000Z", subject: "Add utility and ticket slash commands" },
          { hash: "2703dae11de47029261add85249706abc1e3c9f9", short: "2703dae", author: "MatuMaKa", date: "2026-12-04T14:55:13.000Z", subject: "Add site-wide staff audit log" },
          { hash: "df2273e508662a22586bc7325977520166ea4d98", short: "df2273e", author: "MatuMaKa", date: "2026-12-04T14:49:02.000Z", subject: "Add canned responses / snippets" },
          { hash: "f3f3a62d9d7e5a06cfcea1d99c99efa3714c92c1", short: "f3f3a62", author: "MatuMaKa", date: "2026-12-04T14:35:35.000Z", subject: "Add ticket escalation and helper removal" },
          { hash: "5bf3efdb1c890deb78dfcf931ef2810c74288ce6", short: "5bf3efd", author: "MatuMaKa", date: "2026-12-04T14:10:18.000Z", subject: "Add manual Awaiting user ticket status and filter" },
          { hash: "a2b4672458868aed330a0fc279d7699a7ed83d96", short: "a2b4672", author: "MatuMaKa", date: "2026-12-04T14:07:00.000Z", subject: "Add ticket transfer/reassign between staff" },
          { hash: "1f4fa7102ac06c72cc33fedb129a998f14108975", short: "1f4fa71", author: "MatuMaKa", date: "2026-12-04T14:01:43.000Z", subject: "Render ticket notification and transcript messages as Components V2 containers" },
          { hash: "5b675c5ea50ae3613aa3ccabcf524a0c675459e6", short: "5b675c5", author: "MatuMaKa", date: "2026-12-03T15:59:23.000Z", subject: "Add unread indicators, tag multi-select and internal notes" },
          { hash: "c665148bc1c96cedcb959c4e6894d622a446c769", short: "c665148", author: "MatuMaKa", date: "2026-12-03T15:51:57.000Z", subject: "Add container JSON export and import to the Create tab" },
          { hash: "3223a4b8470b679297be5c6fa5bdf07efbf2a61a", short: "3223a4b", author: "MatuMaKa", date: "2026-12-03T15:45:45.000Z", subject: "Add changelog composer with premium channel and role pings" },
          { hash: "ce5915912ad29f6688407ef45159a1341c1ea79d", short: "ce59159", author: "MatuMaKa", date: "2026-12-03T15:08:10.000Z", subject: "Paginate the ticket queue and transcripts list" },
          { hash: "33455eeb1e16052c959d690c3634d42cfd490be7", short: "33455ee", author: "MatuMaKa", date: "2026-12-03T15:00:19.000Z", subject: "Show claimer, tags and close reason on transcripts" },
          { hash: "874e9f46f7347c1bc07a0671ede02c835039fecd", short: "874e9f4", author: "MatuMaKa", date: "2026-12-03T14:55:43.000Z", subject: "Add configurable premade ticket tags" },
          { hash: "01d3956f8893b013d6379ac165e4b3fafbc859d7", short: "01d3956", author: "MatuMaKa", date: "2026-12-03T14:43:12.000Z", subject: "Add ticket management: call for help, close requests and unclaim" },
          { hash: "0a142a57f4af54ffdba440979251fb3f477de1e4", short: "0a142a5", author: "MatuMaKa", date: "2026-12-03T14:30:04.000Z", subject: "Relay web messages as user: message and filter open tickets" },
          { hash: "4885129000cf0361c58c8050660cb86d7d91b066", short: "4885129", author: "MatuMaKa", date: "2026-12-03T14:26:33.000Z", subject: "Split container editor into Create, Tickets and Welcome tabs" },
          { hash: "0ddc63fd5cbaaec213c732211fbe3b964aa1a627", short: "0ddc63f", author: "MatuMaKa", date: "2026-12-03T14:21:41.000Z", subject: "Announce claims and add @/# pickers to ticket chat" },
          { hash: "6b2e28e1cfd141a988489863c0ed655726db3c81", short: "6b2e28e", author: "MatuMaKa", date: "2026-12-03T14:15:37.000Z", subject: "Split container editor from config manager" },
          { hash: "6a17ef9af0de8881d9827290b0d142481f7ac0d8", short: "6a17ef9", author: "MatuMaKa", date: "2026-12-03T14:02:23.000Z", subject: "Restrict tickets to opener and claimer; add one-off container send" },
        ],
      },
      {
        id: "crust",
        name: "Atmospheric crust",
        summary: "Badge rules, responsive polish, hierarchy tweaks, reverts and command clean-ups.",
        commits: [
          { hash: "9cf982b337eda89ce7a8d4a20bc82ea552caaf37", short: "9cf982b", author: "MatuMaKa", date: "2026-12-04T15:10:53.000Z", subject: "Remove claim, unclaim, transfer and awaiting slash commands" },
          { hash: "6c251fdd849fdcecb2b1cc1495df510b2feda9b9", short: "6c251fd", author: "MatuMaKa", date: "2026-12-04T15:02:49.000Z", subject: "Set CEO above administrator in staff hierarchy" },
          { hash: "3e97590a7f4ea98e3f49dce018f50dbdcb16462e", short: "3e97590", author: "MatuMaKa", date: "2026-12-04T14:58:57.000Z", subject: "Improve mobile navigation and responsive layouts" },
          { hash: "12af6af012f9905bb2af17061fecd4febe901c7e", short: "12af6af", author: "MatuMaKa", date: "2026-12-04T14:37:16.000Z", subject: "Exclude self-handled tickets from staff stats" },
          { hash: "de0763ccf8396b2cd18f568ca72f4ffcd01d4fcc", short: "de0763c", author: "MatuMaKa", date: "2026-12-03T16:20:23.000Z", subject: "Revert transcript container - use plain content for file upload" },
          { hash: "1941b4f7272ca50a6e6a2ecb08aaab6a1e3fbc51", short: "1941b4f", author: "MatuMaKa", date: "2026-12-03T16:17:24.000Z", subject: "Revert \"Make transcript message a Components V2 container\"" },
          { hash: "3c5ba1c1c4cf8913a992025b38607fc8b9917d5e", short: "3c5ba1c", author: "MatuMaKa", date: "2026-12-03T16:13:22.000Z", subject: "Make transcript message a Components V2 container" },
          { hash: "a5b2d706b7d7f114eafc0c26ea51a5434163f3e4", short: "a5b2d70", author: "MatuMaKa", date: "2026-12-03T16:13:22.000Z", subject: "Make transcript message a Components V2 container" },
          { hash: "6f66cee3b8540a462e7f5fa3ca153fdc97ed6c3d", short: "6f66cee", author: "MatuMaKa", date: "2026-12-03T16:00:18.000Z", subject: "Only show unread badges to ticket staff" },
          { hash: "8203761cbc77ce1b868f611bb9d3da229226fd7f", short: "8203761", author: "MatuMaKa", date: "2026-12-03T14:50:21.000Z", subject: "Show claim and unclaim events in the website conversation" },
          { hash: "edfde3ebb0b8a0bd2bef7d343317420ca046d6ff", short: "edfde3e", author: "MatuMaKa", date: "2026-12-03T14:49:04.000Z", subject: "Show close requests and outcomes in the website conversation" },
          { hash: "b2df15625381be90011e061a5165246c8a79a753", short: "b2df156", author: "MatuMaKa", date: "2026-12-03T14:34:07.000Z", subject: "Bold the username prefix in relayed ticket messages" },
          { hash: "391cb5b60fb73276e5f5e99ef09fa2e1a702f724", short: "391cb5b", author: "MatuMaKa", date: "2026-12-03T14:02:56.000Z", subject: "Allow staff to step into tickets claimed before rank tracking" },
        ],
      },
    ],
  },
  {
    id: "assets-planet",
    kind: "planet",
    name: "assets",
    repo: "assets",
    repoUrl: "https://github.com/ServAns-development/assets",
    orbit: 3,
    accent: "#5eead4",
    tagline: "A crystalline world. Logos, banners and teaser videos that give ServAns its face.",
    totalCommits: 6,
    layers: [
      {
        id: "core",
        name: "Crystal core",
        summary: "The first vector logos, icons and banners.",
        commits: [
          { hash: "f3f1b8147250c75bdebbee6f2cff1e00052ce77b", short: "f3f1b81", author: "MatuMaKa", date: "2026-11-26T16:12:24.000Z", subject: "Add ServAns SVG assets (banner, icons, logo)" },
          { hash: "7e5b0f66a256efdcddd98b6b3a5b25bceb1329a6", short: "7e5b0f6", author: "MatuMaKa", date: "2026-11-26T16:11:38.000Z", subject: "Initial commit" },
        ],
      },
      {
        id: "mantle",
        name: "Media mantle",
        summary: "Teaser videos one through five, tracked with Git LFS.",
        commits: [
          { hash: "05e0e714bbcc05543c6a3db8b9389e3d2f8c11e4", short: "05e0e71", author: "MatuMaKa", date: "2026-12-07T20:41:14.000Z", subject: "Add ServAns teaser video 5" },
          { hash: "d094ff87b22a63c546f5fe25aedc291cc5cc43f3", short: "d094ff8", author: "MatuMaKa", date: "2026-12-06T19:41:07.000Z", subject: "Add teaser videos 3 and 4 via Git LFS" },
          { hash: "efc63829d8d12334b856359674e0657427125ce3", short: "efc6382", author: "MatuMaKa", date: "2026-12-06T18:57:06.000Z", subject: "Add ServAns teaser videos" },
        ],
      },
      {
        id: "crust",
        name: "Surface crust",
        summary: "Reorganising exports into clean svg/ and png/ directories.",
        commits: [
          { hash: "8071603d9e7c2f7c099ada899d79d26d03ef6149", short: "8071603", author: "MatuMaKa", date: "2026-11-26T16:17:45.000Z", subject: "Reorganize assets into svg/ and png/ directories" },
        ],
      },
    ],
  },
  {
    id: "github-planet",
    kind: "planet",
    name: ".github",
    repo: ".github",
    repoUrl: "https://github.com/ServAns-development/.github",
    orbit: 4,
    accent: "#cbd5e1",
    tagline: "The outer guardian. Organisation profile docs, issue forms and community templates.",
    totalCommits: 5,
    layers: [
      {
        id: "core",
        name: "Foundation core",
        summary: "The first upload of organisation-wide community files.",
        commits: [
          { hash: "751cefc54f3087e3f231884cbaf6af094e22249d", short: "751cefc", author: "MatuMaKa", date: "2026-11-29T11:05:46.000Z", subject: "Add files via upload" },
        ],
      },
      {
        id: "mantle",
        name: "Template mantle",
        summary: "The bug report issue form.",
        commits: [
          { hash: "09d47be9fd7e171a3147d10a37b1c090f071be09", short: "09d47be", author: "MatuMaKa", date: "2026-11-29T11:06:56.000Z", subject: "Update bug report template" },
        ],
      },
      {
        id: "crust",
        name: "Orbital crust",
        summary: "Moving config, feature requests and the profile README into GitHub's expected paths.",
        commits: [
          { hash: "cea1bcd7a7dd18be7a4808f06fedd6c2fb0982fd", short: "cea1bcd", author: "MatuMaKa", date: "2026-11-29T11:07:39.000Z", subject: "Rename README.md to profile/README.md" },
          { hash: "5a26d62a3910efb1f5c5756686dab5409140e626", short: "5a26d62", author: "MatuMaKa", date: "2026-11-29T11:07:24.000Z", subject: "Rename feature_request.yml to ISSUE_TEMPLATE/feature_request.yml" },
          { hash: "070294a0185e7b5aa26184ae145ed9abeae0ad33", short: "070294a", author: "MatuMaKa", date: "2026-11-29T11:07:06.000Z", subject: "Rename config.yml to ISSUE_TEMPLATE/config.yml" },
        ],
      },
    ],
  },
];

export const UNIVERSE_STAR = UNIVERSE[0];
export const UNIVERSE_PLANETS = UNIVERSE.filter((body) => body.kind === "planet");

export const UNIVERSE_TOTALS = {
  repositories: UNIVERSE.length,
  commits: 130,
  planets: UNIVERSE_PLANETS.length,
};

/**
 * The ServAns repository universe.
 *
 * The repository list, colours and taglines are fixed here. The commits that
 * fill each body are read from the public GitHub API at request time (with a
 * short cache), so the roadmap follows the real history instead of a snapshot.
 *
 * The three stages are deliberately plain names:
 *   Foundations   - setup and scaffolding
 *   Main features - the larger systems built on top
 *   Polish & fixes - smaller tweaks, fixes and cleanup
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
  /** What lives in this layer. */
  summary: string;
  /** Newest first. */
  commits: UniverseCommit[];
};

export type UniverseBodyConfig = {
  id: string;
  kind: "star" | "planet";
  /** Display name; the repository name. */
  name: string;
  /** GitHub repository name. */
  repo: string;
  /** 0 for the central star, 1-4 for planets from the inside out. */
  orbit: number;
  /** Accent colour used by the orbit, cross-section and commit panel. */
  accent: string;
  tagline: string;
};

export type CelestialBody = UniverseBodyConfig & {
  repoUrl: string;
  totalCommits: number;
  layers: UniverseLayer[];
  /** True when GitHub could not be reached for this repository. */
  unavailable?: boolean;
};

export const LAYER_ORDER: UniverseLayerId[] = ["core", "mantle", "crust"];

export const LAYER_META: Record<
  UniverseLayerId,
  { label: string; description: string }
> = {
  core: {
    label: "Foundations",
    description: "Setup, scaffolding and the basics everything else is built on.",
  },
  mantle: {
    label: "Main features",
    description: "The larger features and systems added once the foundation was in place.",
  },
  crust: {
    label: "Polish & fixes",
    description: "Smaller tweaks, fixes and cleanup on top of the finished work.",
  },
};

export const UNIVERSE_BODIES: UniverseBodyConfig[] = [
  {
    id: "website-star",
    kind: "star",
    name: "ServAns-website",
    repo: "ServAns-website",
    orbit: 0,
    accent: "#ffc46b",
    tagline:
      "The central star. Accounts, dashboards, analytics and the admin tools that hold the whole ecosystem together.",
  },
  {
    id: "plugin-planet",
    kind: "planet",
    name: "ServAns",
    repo: "ServAns",
    orbit: 1,
    accent: "#f97362",
    tagline:
      "The inner rocky world. A lightweight Java plugin streaming live telemetry from every Minecraft server to the star.",
  },
  {
    id: "bot-planet",
    kind: "planet",
    name: "ServAns-discord-bot",
    repo: "ServAns-discord-bot",
    orbit: 2,
    accent: "#8b9cff",
    tagline:
      "The ringed world. Tickets, live web chat and moderation, bridging Discord threads with the dashboard.",
  },
  {
    id: "assets-planet",
    kind: "planet",
    name: "assets",
    repo: "assets",
    orbit: 3,
    accent: "#5eead4",
    tagline: "A crystalline world. Logos, banners and teaser videos that give ServAns its face.",
  },
  {
    id: "github-planet",
    kind: "planet",
    name: ".github",
    repo: ".github",
    orbit: 4,
    accent: "#cbd5e1",
    tagline: "The outer guardian. Organisation profile docs, issue forms and community templates.",
  },
];

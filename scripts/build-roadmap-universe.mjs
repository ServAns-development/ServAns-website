import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const csvPath = path.join(scriptDir, "servans-commits.csv");
const outPath = path.join(root, "src/lib/roadmap-universe.ts");

/** Minimal CSV parser that handles quoted fields, escaped quotes and newlines. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...data] = rows;
  return data
    .filter((values) => values.length === header.length)
    .map((values) => Object.fromEntries(header.map((key, index) => [key, values[index]])));
}

const commits = parseCsv(readFileSync(csvPath, "utf8").replace(/^\uFEFF/, ""));
const byRepo = new Map();
for (const commit of commits) {
  if (!byRepo.has(commit.repo)) byRepo.set(commit.repo, new Map());
  byRepo.get(commit.repo).set(commit.sha, commit);
}

const BODIES = [
  {
    id: "website-star",
    kind: "star",
    name: "ServAns-website",
    repo: "ServAns-website",
    orbit: 0,
    accent: "#ffc46b",
    tagline:
      "The central star. Accounts, dashboards, analytics and the admin tools that hold the whole ecosystem together.",
    layers: {
      core: {
        name: "Stellar core",
        summary:
          "Initial scaffolding, Vercel hosting, branding, accounts, plans, Discord sign-in and multi-account sessions.",
        commits: [
          "f5b4f11", "c18c112", "73719fd", "fefce07", "800357d", "41ddcf3",
          "415f1d9", "ac9258a", "fa853a2", "5090769", "afe2946", "ef57e73",
        ],
      },
      mantle: {
        name: "Radiative mantle",
        summary:
          "Server administration, analytics, player insights, geolocation maps, sharing, applications and the public roadmap.",
        commits: [
          "3c8a2b2", "79c2215", "335ab78", "2b25744", "7cb114a", "1685c32",
          "c2653f7", "02bcbcf", "725c0be", "8e2217c", "3f28c3f", "0bddb31",
          "f7921af", "0d25547", "7c4afcc", "3757f53", "e30f6a1", "92a2fc3",
          "de02e84", "a929ef8", "d3d449f", "ce55ab8", "487eaf5", "f0cbe3d",
          "f02cc3b", "e1f7835", "94419cd", "fa1ea0f", "6f9f5fb", "93c7b80",
          "69277c5",
        ],
      },
      crust: {
        name: "Photosphere",
        summary:
          "Badges, footer links, OpenGraph previews, copy tweaks and the small surface patches that finish a release.",
        commits: [
          "8bf9b18", "34d90eb", "cccfb7f", "699b785", "f398110", "09f5cee",
          "2af6d0b", "fde041d", "c2a8ceb", "534a744", "654ca48", "8785160",
          "577d37d", "fc8cad2", "5870d8a", "aed88de", "da3c3b6", "cf7d6e8",
          "aa93399", "e7b950a", "bd0f31b", "3447d9a",
        ],
      },
    },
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
    layers: {
      core: {
        name: "Iron core",
        summary: "Repository genesis and the plugin's startup and shutdown lifecycle.",
        commits: ["b36a2ae", "4873677", "939f436"],
      },
      mantle: {
        name: "Magma mantle",
        summary:
          "Telemetry payloads, opt-in IP reporting, API version handshakes and the 1.1-alpha feature release.",
        commits: ["6657aad", "90118e8", "ab32586", "692abdc"],
      },
      crust: {
        name: "Basalt crust",
        summary: "Quick field patches and small surface adjustments.",
        commits: ["924c81c", "80ba63c"],
      },
    },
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
    layers: {
      core: {
        name: "Tectonic core",
        summary:
          "Bot scaffolding, MongoDB configuration, private-thread tickets, hosting and interaction handling.",
        commits: [
          "d7e4cbf", "08bd89d", "17a17da", "4ca3c68", "050d3de", "6e73fde",
          "aeec09c",
        ],
      },
      mantle: {
        name: "Convective mantle",
        summary:
          "Ticket workflows, claims and transfers, transcripts, the container editor, snippets, audit logs, moderation and slash commands.",
        commits: [
          "6a17ef9", "6b2e28e", "0ddc63f", "4885129", "0a142a5", "01d3956",
          "874e9f4", "33455ee", "ce59159", "3223a4b", "c665148", "5b675c5",
          "1f4fa71", "a2b4672", "5bf3efd", "f3f3a62", "df2273e", "2703dae",
          "000407d", "323172b", "09768d1", "e87fd42", "2825402", "401d3c9",
          "a4c873e",
        ],
      },
      crust: {
        name: "Atmospheric crust",
        summary:
          "Badge rules, responsive polish, hierarchy tweaks, reverts and command clean-ups.",
        commits: [
          "391cb5b", "b2df156", "edfde3e", "8203761", "6f66cee", "3c5ba1c",
          "a5b2d70", "1941b4f", "de0763c", "12af6af", "3e97590", "6c251fd",
          "9cf982b",
        ],
      },
    },
  },
  {
    id: "assets-planet",
    kind: "planet",
    name: "assets",
    repo: "assets",
    orbit: 3,
    accent: "#5eead4",
    tagline:
      "A crystalline world. Logos, banners and teaser videos that give ServAns its face.",
    layers: {
      core: {
        name: "Crystal core",
        summary: "The first vector logos, icons and banners.",
        commits: ["7e5b0f6", "f3f1b81"],
      },
      mantle: {
        name: "Media mantle",
        summary: "Teaser videos one through five, tracked with Git LFS.",
        commits: ["efc6382", "d094ff8", "05e0e71"],
      },
      crust: {
        name: "Surface crust",
        summary: "Reorganising exports into clean svg/ and png/ directories.",
        commits: ["8071603"],
      },
    },
  },
  {
    id: "github-planet",
    kind: "planet",
    name: ".github",
    repo: ".github",
    orbit: 4,
    accent: "#cbd5e1",
    tagline:
      "The outer guardian. Organisation profile docs, issue forms and community templates.",
    layers: {
      core: {
        name: "Foundation core",
        summary: "The first upload of organisation-wide community files.",
        commits: ["751cefc"],
      },
      mantle: {
        name: "Template mantle",
        summary: "The bug report issue form.",
        commits: ["09d47be"],
      },
      crust: {
        name: "Orbital crust",
        summary: "Moving config, feature requests and the profile README into GitHub's expected paths.",
        commits: ["070294a", "5a26d62", "cea1bcd"],
      },
    },
  },
];

const errors = [];
const seen = new Set();
const bodies = [];

for (const body of BODIES) {
  const repoCommits = byRepo.get(body.repo);
  if (!repoCommits) {
    errors.push(`Missing commit data for repository ${body.repo}`);
    continue;
  }
  const layers = [];
  for (const layerId of ["core", "mantle", "crust"]) {
    const layer = body.layers[layerId];
    const resolved = [];
    for (const short of layer.commits) {
      const matches = [...repoCommits.values()].filter((commit) => commit.sha.startsWith(short));
      if (matches.length !== 1) {
        errors.push(`${body.repo}: ${short} matched ${matches.length} commits`);
        continue;
      }
      const commit = matches[0];
      const key = `${body.repo}@${commit.sha}`;
      if (seen.has(key)) {
        errors.push(`Duplicate mapping: ${key}`);
        continue;
      }
      seen.add(key);
      resolved.push({
        hash: commit.sha,
        short: commit.sha.slice(0, 7),
        author: commit.author,
        date: new Date(commit.date.replace(" ", "T").replace(" +0000", "Z")).toISOString(),
        subject: commit.subject,
      });
    }
    resolved.sort((a, b) => b.date.localeCompare(a.date));
    layers.push({ id: layerId, name: layer.name, summary: layer.summary, commits: resolved });
  }

  const totalMapped = layers.reduce((sum, layer) => sum + layer.commits.length, 0);
  const unmapped = [...repoCommits.values()].filter((commit) => !seen.has(`${body.repo}@${commit.sha}`));
  if (unmapped.length) {
    errors.push(`${body.repo}: ${unmapped.length} commits not mapped (${unmapped.map((c) => c.sha.slice(0, 7)).join(", ")})`);
  }
  if (totalMapped !== repoCommits.size) {
    errors.push(`${body.repo}: mapped ${totalMapped} of ${repoCommits.size} commits`);
  }

  bodies.push({
    id: body.id,
    kind: body.kind,
    name: body.name,
    repo: body.repo,
    orbit: body.orbit,
    accent: body.accent,
    tagline: body.tagline,
    totalCommits: totalMapped,
    layers,
  });
}

const unmappedRepos = [...byRepo.keys()].filter((repo) => !BODIES.some((body) => body.repo === repo));
if (unmappedRepos.length) {
  errors.push(`Repositories with no celestial body: ${unmappedRepos.join(", ")}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const total = bodies.reduce((sum, body) => sum + body.totalCommits, 0);

function commitLiteral(commit) {
  return `          { hash: ${JSON.stringify(commit.hash)}, short: ${JSON.stringify(commit.short)}, author: ${JSON.stringify(commit.author)}, date: ${JSON.stringify(commit.date)}, subject: ${JSON.stringify(commit.subject)} },`;
}

function layerLiteral(layer) {
  return [
    `      {`,
    `        id: ${JSON.stringify(layer.id)},`,
    `        name: ${JSON.stringify(layer.name)},`,
    `        summary: ${JSON.stringify(layer.summary)},`,
    `        commits: [`,
    ...layer.commits.map(commitLiteral),
    `        ],`,
    `      },`,
  ].join("\n");
}

function bodyLiteral(body) {
  return [
    `  {`,
    `    id: ${JSON.stringify(body.id)},`,
    `    kind: ${JSON.stringify(body.kind)},`,
    `    name: ${JSON.stringify(body.name)},`,
    `    repo: ${JSON.stringify(body.repo)},`,
    `    repoUrl: ${JSON.stringify(`https://github.com/ServAns-development/${body.repo}`)},`,
    `    orbit: ${body.orbit},`,
    `    accent: ${JSON.stringify(body.accent)},`,
    `    tagline: ${JSON.stringify(body.tagline)},`,
    `    totalCommits: ${body.totalCommits},`,
    `    layers: [`,
    ...body.layers.map(layerLiteral),
    `    ],`,
    `  },`,
  ].join("\n");
}

const header = `/**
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
`;

const footer = `];

export const UNIVERSE_STAR = UNIVERSE[0];
export const UNIVERSE_PLANETS = UNIVERSE.filter((body) => body.kind === "planet");

export const UNIVERSE_TOTALS = {
  repositories: UNIVERSE.length,
  commits: ${total},
  planets: UNIVERSE_PLANETS.length,
};
`;

writeFileSync(outPath, header + bodies.map(bodyLiteral).join("\n") + "\n" + footer, "utf8");

console.log(
  JSON.stringify(
    {
      repositories: bodies.length,
      commits: total,
      perBody: Object.fromEntries(bodies.map((body) => [body.id, body.totalCommits])),
      perLayer: Object.fromEntries(
        bodies.map((body) => [body.id, body.layers.map((layer) => `${layer.id}:${layer.commits.length}`)]),
      ),
    },
    null,
    2,
  ),
);

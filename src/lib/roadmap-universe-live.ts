import { unstable_cache } from "next/cache";
import {
  LAYER_META,
  LAYER_ORDER,
  UNIVERSE_BODIES,
  type CelestialBody,
  type UniverseBodyConfig,
  type UniverseCommit,
  type UniverseLayerId,
} from "./roadmap-universe";

const GITHUB_ORG = "ServAns-development";
const GITHUB_API = "https://api.github.com";
const PER_PAGE = 100;
const MAX_PAGES = 3;

/** How long a GitHub fetch is reused before the roadmap asks again. */
export const UNIVERSE_REVALIDATE_SECONDS = 900;

type GitHubCommit = {
  sha: string;
  commit: {
    author: { name?: string | null; date?: string | null } | null;
    message: string;
  };
};

/**
 * Commits that are clearly polish, docs or housekeeping rather than a new
 * feature. Anything that does not match lands in "Main features".
 */
const POLISH_PREFIX =
  /^(fix|hotfix|revert|tweak|polish|chore|clean(?:up)?|rename|move|remove|delete|bump|docs?|style|lint|format|test|ci|build|deps?|update\s+(?:readme|docs?|deps|dependencies|lock|version|package|config|copy|text|icon|screenshot))/i;

const POLISH_WORDS =
  /\b(typo|typos|readme|changelog|badge|footer|responsive|screenshot|whitespace|dependencies|lockfile)\b/i;

async function fetchRepoCommits(repo: string): Promise<UniverseCommit[]> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "servans-website-roadmap",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const commits: UniverseCommit[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch(
      `${GITHUB_API}/repos/${GITHUB_ORG}/${repo}/commits?per_page=${PER_PAGE}&page=${page}`,
      { headers, cache: "no-store" },
    );
    if (!response.ok) {
      throw new Error(
        `GitHub commits request for ${repo} failed: ${response.status} ${response.statusText}`,
      );
    }
    const rows = (await response.json()) as GitHubCommit[];
    for (const row of rows) {
      commits.push({
        hash: row.sha,
        short: row.sha.slice(0, 7),
        author: row.commit.author?.name ?? "Unknown",
        date: row.commit.author?.date ?? new Date(0).toISOString(),
        subject: row.commit.message.split("\n")[0] ?? "",
      });
    }
    if (rows.length < PER_PAGE) {
      break;
    }
  }
  return commits;
}

/**
 * Split a repository's history into the three stages. The oldest commits are
 * the foundations, then anything that looks like a fix or cleanup goes to the
 * outer layer and the rest counts as main features. Input is newest first and
 * the output keeps that order inside each layer.
 */
export function groupCommits(
  commits: UniverseCommit[],
): Record<UniverseLayerId, UniverseCommit[]> {
  const buckets: Record<UniverseLayerId, UniverseCommit[]> = {
    core: [],
    mantle: [],
    crust: [],
  };
  if (commits.length === 0) {
    return buckets;
  }

  const oldestFirst = [...commits].sort((a, b) => a.date.localeCompare(b.date));
  const foundationCount = Math.min(8, Math.max(1, Math.ceil(commits.length * 0.1)));
  const foundations = new Set(oldestFirst.slice(0, foundationCount).map((commit) => commit.hash));

  for (const commit of commits) {
    if (foundations.has(commit.hash)) {
      buckets.core.push(commit);
    } else if (POLISH_PREFIX.test(commit.subject) || POLISH_WORDS.test(commit.subject)) {
      buckets.crust.push(commit);
    } else {
      buckets.mantle.push(commit);
    }
  }
  return buckets;
}

function buildBody(
  config: UniverseBodyConfig,
  commits: UniverseCommit[],
  unavailable = false,
): CelestialBody {
  const grouped = groupCommits(commits);
  return {
    ...config,
    repoUrl: `https://github.com/${GITHUB_ORG}/${config.repo}`,
    totalCommits: commits.length,
    unavailable,
    layers: LAYER_ORDER.map((id) => ({
      id,
      summary: LAYER_META[id].description,
      commits: grouped[id],
    })),
  };
}

async function loadUniverse(): Promise<CelestialBody[]> {
  const results = await Promise.allSettled(
    UNIVERSE_BODIES.map(async (config) =>
      buildBody(config, await fetchRepoCommits(config.repo)),
    ),
  );
  return results.map((result, index) => {
    if (result.status === "fulfilled") {
      return result.value;
    }
    console.error("[roadmap-universe] GitHub fetch failed:", result.reason);
    return buildBody(UNIVERSE_BODIES[index], [], true);
  });
}

/**
 * The live repository universe, cached so visitors share one GitHub fetch per
 * revalidation window. Set GITHUB_TOKEN to raise the API rate limit.
 */
export const readPublicUniverse = unstable_cache(loadUniverse, ["roadmap-universe"], {
  revalidate: UNIVERSE_REVALIDATE_SECONDS,
  tags: ["roadmap-universe"],
});

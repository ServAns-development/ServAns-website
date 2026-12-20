import { NextResponse } from "next/server";

const LATEST_RELEASE_API =
  "https://api.github.com/repos/ServAns-development/ServAns/releases/latest";
const RELEASES_PAGE = "https://github.com/ServAns-development/ServAns/releases/latest";

export const dynamic = "force-dynamic";

type ReleaseAsset = {
  name?: string;
  browser_download_url?: string;
};

/**
 * One-click download for the Paper/Purpur/Folia plugin jar. Resolves the main
 * plugin asset on the latest GitHub release and redirects to it; if GitHub is
 * unreachable or no matching asset exists, falls back to the releases page.
 */
export async function GET() {
  let target = RELEASES_PAGE;
  try {
    const response = await fetch(LATEST_RELEASE_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "ServAns-website",
      },
      cache: "no-store",
    });
    if (response.ok) {
      const release = (await response.json()) as { assets?: ReleaseAsset[] };
      const jar = release.assets?.find(
        (asset) =>
          typeof asset.name === "string" &&
          asset.name.startsWith("ServAns-") &&
          asset.name.endsWith(".jar") &&
          !/velocity|bungee/i.test(asset.name) &&
          Boolean(asset.browser_download_url),
      );
      if (jar?.browser_download_url) {
        target = jar.browser_download_url;
      }
    }
  } catch {
    // Fall back to the GitHub releases page.
  }
  return NextResponse.redirect(target, 302);
}

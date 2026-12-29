import type { Metadata } from "next";
import Link from "next/link";
import { Copyright } from "@/components/copyright";
import { PublicRoadmapHeader } from "@/components/roadmap/public-header";
import { UniverseExplorer } from "@/components/roadmap/universe-explorer";
import { PIXEL_LAYER, PIXEL_UI, pixelArtFor } from "@/components/roadmap/pixel-art";
import {
  LAYER_META,
  LAYER_ORDER,
  UNIVERSE,
  UNIVERSE_TOTALS,
} from "@/lib/roadmap-universe";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Roadmap",
  description:
    "Explore the ServAns roadmap as a pixel-art solar system: five real repositories, each with Core, Mantle and Crust commits from its actual history.",
  openGraph: {
    title: "Roadmap · ServAns",
    description:
      "Explore the ServAns roadmap as a pixel-art solar system: five real repositories, each with Core, Mantle and Crust commits from its actual history.",
  },
};

export default function RoadmapUniversePage() {
  return (
    <div className="min-h-screen bg-canvas">
      <PublicRoadmapHeader active="roadmap" />

      <main className="roadmap-pixel">
        <section className="relative">
          <div className="container-page relative py-10 sm:py-14">
            <div className="pixel-hero">
              <div className="pixel-hero-copy">
                <p className="pixel-kicker">ServAns · Repository roadmap</p>
                <h1 className="pixel-title">Repository Universe</h1>
                <p className="pixel-lede">
                  The website is the star. The rest orbit around it. Pick a body to slice it open
                  and read the real commits behind it.
                </p>
                <div className="pixel-chips">
                  <span className="pixel-chip">
                    <img src={PIXEL_UI.iconRepo} alt="" />
                    {UNIVERSE_TOTALS.repositories} repositories
                  </span>
                  <span className="pixel-chip">
                    <img src={PIXEL_UI.iconCommit} alt="" />
                    {UNIVERSE_TOTALS.commits} real commits
                  </span>
                  <Link href="/roadmap/features" className="pixel-chip pixel-chip-link">
                    Feature roadmap →
                  </Link>
                </div>
              </div>

              <div className="pixel-panel pixel-composition">
                <p className="pixel-kicker">System composition</p>
                <div className="pixel-big-stat">
                  <span className="pixel-num pixel-big-num">{UNIVERSE_TOTALS.repositories}</span>
                  <span>repositories</span>
                </div>
                <p className="pixel-composition-sub">
                  1 star · {UNIVERSE_TOTALS.planets} planets · 3 layers
                </p>
                <ul className="pixel-body-list">
                  {UNIVERSE.map((body) => {
                    const art = pixelArtFor(body);
                    return (
                      <li key={body.id}>
                        <span
                          aria-hidden="true"
                          className="pixel-dot"
                          style={{ background: art.color }}
                        />
                        <span className="pixel-body-name">{body.name}</span>
                        <span className="pixel-body-repo pixel-num">{body.repo}</span>
                        <span className="pixel-body-count pixel-num">{body.totalCommits}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="relative">
          <div className="container-page pb-10 sm:pb-14">
            <div className="pixel-layer-cards">
              {LAYER_ORDER.map((id) => (
                <div key={id} className="pixel-panel pixel-layer-card">
                  <img className="pixel-icon" src={PIXEL_LAYER[id].icon} alt="" />
                  <div>
                    <p className="pixel-layer-card-title">
                      {LAYER_META[id].label}{" "}
                      <span>· {PIXEL_LAYER[id].artName}</span>
                    </p>
                    <p className="pixel-layer-card-desc">{LAYER_META[id].description}</p>
                  </div>
                </div>
              ))}
            </div>

            <UniverseExplorer bodies={UNIVERSE} />

            <p className="pixel-provenance">
              Generated from the real commit history of the ServAns-development repositories. Every
              commit appears exactly once, in the layer it helped build.
            </p>

            <div className="pixel-footer-wrap">
              <Copyright className="pixel-footer" />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

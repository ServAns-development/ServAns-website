import type { Metadata } from "next";
import { readPublicRoadmap } from "@/lib/roadmap-store";
import { readPublicUniverse } from "@/lib/roadmap-universe-live";
import { Copyright } from "@/components/copyright";
import { PublicHeader } from "@/components/public-header";
import { RoadmapBrowser } from "@/components/roadmap/roadmap-browser";
import { RoadmapChangelog } from "@/components/roadmap/roadmap-changelog";
import { UniverseExplorer } from "@/components/roadmap/universe-explorer";
import { PIXEL_LAYER, PIXEL_UI, pixelArtFor } from "@/components/roadmap/pixel-art";
import { formatRoadmapDateTime } from "@/components/roadmap/meta";
import { LAYER_META, LAYER_ORDER } from "@/lib/roadmap-universe";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Roadmap",
  description:
    "Explore the ServAns roadmap as a pixel-art solar system: planned features, work in progress and five real repositories with Core, Mantle and Crust histories.",
  openGraph: {
    title: "Roadmap · ServAns",
    description:
      "Explore the ServAns roadmap as a pixel-art solar system: planned features, work in progress and five real repositories with Core, Mantle and Crust histories.",
  },
};

export default async function RoadmapPage() {
  const [roadmap, universe] = await Promise.all([readPublicRoadmap(), readPublicUniverse()]);
  const stats = roadmap.stats;
  const universeCommits = universe.reduce((sum, body) => sum + body.totalCommits, 0);
  const liveRepositories = universe.filter((body) => !body.unavailable).length;

  return (
    <div className="min-h-screen bg-canvas">
      <PublicHeader active="roadmap" />

      <main className="roadmap-pixel" data-theme="dark">
        <section className="relative">
          <div className="container-page relative py-10 sm:py-14">
            <div className="pixel-hero">
              <div className="pixel-hero-copy">
                <p className="pixel-kicker">ServAns · Roadmap</p>
                <h1 className="pixel-title">What we&apos;re building</h1>
                <p className="pixel-lede">
                  Planned features, work in progress and everything that has already shipped —
                  along with the five real repositories that make it all.
                </p>
                <div className="pixel-chips">
                  <span className="pixel-chip">
                    <img src={PIXEL_UI.iconRepo} alt="" />
                    {universe.length} repositories
                  </span>
                  <span className="pixel-chip">
                    <img src={PIXEL_UI.iconCommit} alt="" />
                    {stats.total} public {stats.total === 1 ? "feature" : "features"}
                  </span>
                  <span className="pixel-chip">
                    <img src={PIXEL_UI.iconBranch} alt="" />
                    {roadmap.lastUpdated
                      ? `Updated ${formatRoadmapDateTime(roadmap.lastUpdated)}`
                      : "No updates yet"}
                  </span>
                </div>
              </div>

              <div className="pixel-panel pixel-composition">
                <p className="pixel-kicker">Roadmap progress</p>
                <div className="pixel-big-stat">
                  <span className="pixel-num pixel-big-num">{stats.completion}%</span>
                  <span>complete</span>
                </div>
                <div
                  className="pixel-progress"
                  role="progressbar"
                  aria-label="Overall roadmap completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={stats.completion}
                >
                  <span style={{ width: `${stats.completion}%` }} />
                </div>
                <dl className="pixel-stats-grid">
                  <div>
                    <dt>Planned</dt>
                    <dd className="pixel-num">{stats.planned}</dd>
                  </div>
                  <div>
                    <dt>In progress</dt>
                    <dd className="pixel-num">{stats.inProgress}</dd>
                  </div>
                  <div>
                    <dt>Completed</dt>
                    <dd className="pixel-num">{stats.completed}</dd>
                  </div>
                </dl>
                <p className="pixel-composition-sub">
                  {liveRepositories}/{universe.length} repositories live · {universeCommits} commits
                  synced from GitHub
                </p>
                <ul className="pixel-body-list">
                  {universe.map((body) => {
                    const art = pixelArtFor(body);
                    return (
                      <li key={body.id}>
                        <span
                          aria-hidden="true"
                          className="pixel-dot"
                          style={{ background: art.color }}
                        />
                        <span className="pixel-body-name">{body.name}</span>
                        <span className="pixel-body-count pixel-num">
                          {body.unavailable ? "—" : body.totalCommits}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="relative">
          <div className="container-page space-y-12 pb-10 sm:pb-14">
            <section aria-labelledby="features-title" className="space-y-5">
              <div className="pixel-section-head">
                <p className="pixel-kicker">Public roadmap</p>
                <h2 id="features-title" className="pixel-section-title">
                  Features
                </h2>
                <p className="pixel-section-desc">
                  Follow what is planned, what is being built and what is already done. Open a card
                  for details.
                </p>
              </div>
              <RoadmapBrowser entries={roadmap.entries} />
            </section>

            <section aria-labelledby="universe-title" className="space-y-5">
              <div className="pixel-section-head">
                <p className="pixel-kicker">Under the hood</p>
                <h2 id="universe-title" className="pixel-section-title">
                  <img className="pixel-icon" src={PIXEL_UI.iconRepo} alt="" />
                  The ServAns solar system
                </h2>
                <p className="pixel-section-desc">
                  Every repository is a body orbiting the website star. Pick one to slice it open
                  and read the real commits behind it — synced automatically from GitHub.
                </p>
              </div>

              <div className="pixel-layer-cards">
                {LAYER_ORDER.map((id) => (
                  <div key={id} className="pixel-panel pixel-layer-card">
                    <img className="pixel-icon" src={PIXEL_LAYER[id].icon} alt="" />
                    <div>
                      <p className="pixel-layer-card-title">{LAYER_META[id].label}</p>
                      <p className="pixel-layer-card-desc">{LAYER_META[id].description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <UniverseExplorer bodies={universe} />

              <p className="pixel-provenance">
                Five repositories, one star. Commit history is read live from GitHub and grouped
                into Foundations, Main features and Polish &amp; fixes. Every commit links back to
                the real commit on GitHub.
              </p>
            </section>

            <RoadmapChangelog history={roadmap.history.slice(0, 12)} />

            <div className="pixel-footer-wrap">
              <Copyright className="pixel-footer" />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

"use client";

import { useState, type MouseEvent as ReactMouseEvent } from "react";
import {
  LAYER_META,
  LAYER_ORDER,
  type CelestialBody,
  type UniverseLayerId,
} from "@/lib/roadmap-universe";
import { formatRoadmapDate } from "./meta";
import {
  PIXEL_LAYER,
  PIXEL_UI,
  crossSectionUrl,
  panelUrl,
  pixelArtFor,
} from "./pixel-art";

export function UniverseBody({
  body,
  onBack,
}: {
  body: CelestialBody;
  onBack: () => void;
}) {
  const [layerId, setLayerId] = useState<UniverseLayerId>(() => {
    const largest = body.layers.reduce(
      (best, layer) => (layer.commits.length > best.commits.length ? layer : best),
      body.layers[0],
    );
    return largest.id;
  });
  const art = pixelArtFor(body);
  const layer = body.layers.find((entry) => entry.id === layerId) ?? body.layers[0];
  const latest = body.layers
    .flatMap((entry) => entry.commits)
    .reduce((newest, commit) => (commit.date > newest ? commit.date : newest), "");
  const rowPanel = `url(${panelUrl(art.key)})`;

  function handleCutClick(event: ReactMouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) {
      const index = LAYER_ORDER.indexOf(layerId);
      setLayerId(LAYER_ORDER[(index + 1) % LAYER_ORDER.length]);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const x = ((event.clientX - rect.left) / rect.width) * 128;
    const y = ((event.clientY - rect.top) / rect.height) * 128;
    const distance = Math.hypot(x - 63.5, y - 63.5);
    if (distance <= 59) {
      setLayerId(distance < 24 ? "core" : distance < 43 ? "mantle" : "crust");
    }
  }

  return (
    <div className="pixel-detail" style={{ ["--accent" as string]: art.color }}>
      <div className="pixel-detail-top">
        <button type="button" className="pixel-back" onClick={onBack}>
          <img className="pixel-icon" src={PIXEL_UI.iconBack} alt="" />
          Solar system
        </button>
        <a
          href={body.repoUrl}
          target="_blank"
          rel="noreferrer"
          className="pixel-btn pixel-btn-ghost"
        >
          <img className="pixel-icon" src={PIXEL_UI.iconRepo} alt="" />
          {body.repo}
          <img className="pixel-icon" src={PIXEL_UI.iconExternal} alt="" />
        </a>
      </div>

      <header className="pixel-detail-head">
        <p className="pixel-kicker">
          Repository universe · {body.kind === "star" ? "Star" : `Planet ${body.orbit}`}
        </p>
        <h3 className="pixel-detail-name" style={{ color: art.color }}>
          {body.name}
        </h3>
        <p className="pixel-lede">{body.tagline}</p>
        <div className="pixel-chips">
          <span className="pixel-chip">
            <img src={PIXEL_UI.iconCommit} alt="" />
            {body.unavailable ? "Commit history unavailable" : `${body.totalCommits} commits`}
          </span>
          <span className="pixel-chip">
            <img src={PIXEL_UI.iconRepo} alt="" />3 layers
          </span>
          {latest && (
            <span className="pixel-chip">
              <img src={PIXEL_UI.iconBranch} alt="" />
              Latest {formatRoadmapDate(latest)}
            </span>
          )}
        </div>
      </header>

      {body.unavailable ? (
        <div className="pixel-panel pixel-unavailable">
          <p className="pixel-unavailable-title">GitHub could not be reached</p>
          <p className="pixel-unavailable-desc">
            This repository&apos;s history is not available right now. Try again in a few minutes.
          </p>
        </div>
      ) : (
        <div className="pixel-detail-grid">
          <div className="pixel-detail-left">
            <div className="pixel-panel pixel-cut-panel">
              <button
                type="button"
                className="pixel-cut-btn"
                onClick={handleCutClick}
                aria-label={`${body.name} cross-section highlighting the ${LAYER_META[layerId].label} layer. Click the core, mantle or crust to switch layers.`}
              >
                <img
                  src={crossSectionUrl(art.key, layerId)}
                  width={128}
                  height={128}
                  alt=""
                  draggable={false}
                />
              </button>
              <p className="pixel-hint">Center to edge. Click a layer.</p>
            </div>

            <div className="pixel-layer-list" role="group" aria-label="Repository layers">
              {LAYER_ORDER.map((id) => {
                const entry = body.layers.find((candidate) => candidate.id === id);
                if (!entry) return null;
                const selected = id === layerId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setLayerId(id)}
                    aria-pressed={selected}
                    className={`pixel-row pixel-layer-row${selected ? " is-on" : ""}`}
                    style={{ ["--row-panel" as string]: rowPanel }}
                  >
                    <img className="pixel-icon" src={PIXEL_LAYER[id].icon} alt="" />
                    <span className="pixel-row-name">{LAYER_META[id].label}</span>
                    <small className="pixel-num">{entry.commits.length}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <section className="pixel-panel pixel-commit-panel" aria-labelledby="pixel-layer-title">
            <header className="pixel-commit-head">
              <div>
                <p className="pixel-kicker">Selected layer</p>
                <h3 id="pixel-layer-title">{layer ? LAYER_META[layer.id].label : ""}</h3>
              </div>
              <span className="pixel-count" style={{ borderColor: art.color, color: art.color }}>
                {layer.commits.length} {layer.commits.length === 1 ? "commit" : "commits"}
              </span>
            </header>
            <p className="pixel-commit-summary">{layer.summary}</p>

            {layer.commits.length === 0 ? (
              <p className="pixel-commit-empty">No commits recorded in this layer yet.</p>
            ) : (
              <ol className="pixel-commits">
                {layer.commits.map((commit) => (
                  <li key={commit.hash}>
                    <a
                      className="pixel-commit"
                      href={`${body.repoUrl}/commit/${commit.hash}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="pixel-commit-meta">
                        <b style={{ color: art.color }}>{commit.short}</b>
                        <span>{formatRoadmapDate(commit.date)}</span>
                        <span>{commit.author}</span>
                      </span>
                      <p className="pixel-commit-msg">{commit.subject}</p>
                    </a>
                  </li>
                ))}
              </ol>
            )}

            <footer className="pixel-commit-foot">
              <a href={`${body.repoUrl}/commits`} target="_blank" rel="noreferrer">
                View the full {body.repo} history on GitHub
                <img className="pixel-icon pixel-icon-sm" src={PIXEL_UI.iconExternal} alt="" />
              </a>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

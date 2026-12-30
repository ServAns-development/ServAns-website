"use client";

import {
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ArrowRight } from "lucide-react";
import {
  LAYER_META,
  LAYER_ORDER,
  type CelestialBody,
} from "@/lib/roadmap-universe";
import { PIXEL_ART, pixelArtFor, type PixelArtKey } from "./pixel-art";

const STAGE_W = 360;
const STAGE_H = 300;
const CENTER_X = 180;
const CENTER_Y = 150;
const SPRITE_FRAME_MS = 120;
const STAR_FRAME_MS = 400;
const COMET_STEP_MS = 45;
const SATELLITE_BOB_MS = 900;

const ASSET_URLS: Array<[string, string]> = [
  ["bg", "/roadmap-art/background/nebula-360x300.png"],
  ["stars", "/roadmap-art/background/stars-sheet-4f.png"],
  ["orbits", "/roadmap-art/background/orbits.png"],
  ["comet", "/roadmap-art/fx/comet-sheet-4f.png"],
  ["satellite", "/roadmap-art/fx/sync-satellite.png"],
  ...(Object.keys(PIXEL_ART) as PixelArtKey[]).map(
    (key): [string, string] => [`planet:${key}`, PIXEL_ART[key].sprite],
  ),
];

type Point = [number, number];

export function UniverseSystem({
  bodies,
  hoveredId,
  onHover,
  onSelect,
}: {
  bodies: CelestialBody[];
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef<string | null>(hoveredId);
  const onHoverRef = useRef(onHover);
  const onSelectRef = useRef(onSelect);
  const bodiesRef = useRef(bodies);
  const positionsRef = useRef<Point[]>(bodies.map(() => [CENTER_X, CENTER_Y]));

  useEffect(() => {
    hoveredRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    onHoverRef.current = onHover;
    onSelectRef.current = onSelect;
    bodiesRef.current = bodies;
  }, [onHover, onSelect, bodies]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.imageSmoothingEnabled = false;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stageBodies = bodiesRef.current;
    const angles = stageBodies.map((body) => pixelArtFor(body).orbit?.angle ?? 0);
    const positions: Point[] = stageBodies.map(() => [CENTER_X, CENTER_Y]);
    positionsRef.current = positions;

    const images: Record<string, HTMLImageElement> = {};
    for (const [key, src] of ASSET_URLS) {
      const image = new Image();
      image.onload = () => {
        images[key] = image;
      };
      image.src = src;
      if (image.complete && image.naturalWidth > 0) {
        images[key] = image;
      }
    }

    let cancelled = false;
    let raf = 0;
    let last = 0;

    const draw = (now: number) => {
      if (cancelled) {
        return;
      }
      const dt = last === 0 ? 0 : Math.min((now - last) / 1000, 0.05);
      last = now;

      const frame = reduced ? 0 : Math.floor(now / SPRITE_FRAME_MS) % 32;
      const starFrame = reduced ? 0 : Math.floor(now / STAR_FRAME_MS) % 4;

      if (!reduced) {
        stageBodies.forEach((body, index) => {
          const orbit = pixelArtFor(body).orbit;
          if (orbit) {
            angles[index] += orbit.speed * dt;
          }
        });
      }

      stageBodies.forEach((body, index) => {
        const orbit = pixelArtFor(body).orbit;
        if (orbit) {
          positions[index] = [
            CENTER_X + orbit.rx * Math.cos(angles[index]),
            CENTER_Y + orbit.ry * Math.sin(angles[index]),
          ];
        } else {
          positions[index] = [CENTER_X, CENTER_Y];
        }
      });

      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      if (images.bg) {
        ctx.drawImage(images.bg, 0, 0);
      }
      if (images.stars) {
        ctx.drawImage(images.stars, starFrame * STAGE_W, 0, STAGE_W, STAGE_H, 0, 0, STAGE_W, STAGE_H);
      }
      if (images.orbits) {
        ctx.drawImage(images.orbits, 0, 0);
      }
      if (!reduced && images.comet) {
        const progress = (now / COMET_STEP_MS) % 900;
        if (progress < 420) {
          const cometFrame = Math.floor(now / 100) % 4;
          ctx.drawImage(
            images.comet,
            cometFrame * 40,
            0,
            40,
            16,
            Math.round(progress - 40),
            30,
            40,
            16,
          );
        }
      }
      if (images.satellite) {
        const bob = reduced ? 0 : Math.sin(now / SATELLITE_BOB_MS) * 2;
        ctx.drawImage(images.satellite, 310, Math.round(228 + bob));
      }

      const order = stageBodies.map((_, index) => index).sort((a, b) => positions[a][1] - positions[b][1]);
      for (const index of order) {
        const art = pixelArtFor(stageBodies[index]);
        const sprite = images[`planet:${art.key}`];
        if (!sprite) {
          continue;
        }
        const [x, y] = positions[index];
        ctx.drawImage(
          sprite,
          frame * art.frameWidth,
          0,
          art.frameWidth,
          art.frameHeight,
          Math.round(x - art.frameWidth / 2),
          Math.round(y - art.frameHeight / 2),
          art.frameWidth,
          art.frameHeight,
        );
      }

      const hoverId = hoveredRef.current;
      const hoverIndex = hoverId ? stageBodies.findIndex((body) => body.id === hoverId) : -1;
      if (hoverIndex >= 0) {
        const art = pixelArtFor(stageBodies[hoverIndex]);
        const [x, y] = positions[hoverIndex];
        const size = Math.max(art.frameWidth, art.frameHeight) / 2 + 2;
        ctx.fillStyle = "#ffeb9a";
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const) {
          const px = Math.round(x + sx * size);
          const py = Math.round(y + sy * size);
          ctx.fillRect(sx < 0 ? px : px - 5, py, 6, 1);
          ctx.fillRect(px, sy < 0 ? py : py - 5, 1, 6);
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, []);

  function hitTest(clientX: number, clientY: number): string | null {
    const canvas = canvasRef.current;
    if (!canvas) {
      return null;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return null;
    }
    const x = ((clientX - rect.left) / rect.width) * STAGE_W;
    const y = ((clientY - rect.top) / rect.height) * STAGE_H;
    const stageBodies = bodiesRef.current;
    const positions = positionsRef.current;
    let bestId: string | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < stageBodies.length; index += 1) {
      const art = pixelArtFor(stageBodies[index]);
      const position = positions[index];
      if (!position) {
        continue;
      }
      const distance = Math.hypot(x - position[0], y - position[1]);
      if (distance <= art.hitRadius && distance < bestDistance) {
        bestDistance = distance;
        bestId = stageBodies[index].id;
      }
    }
    return bestId;
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const id = hitTest(event.clientX, event.clientY);
    if (id !== hoveredRef.current) {
      hoveredRef.current = id;
      onHoverRef.current(id);
    }
  }

  function handlePointerLeave() {
    if (hoveredRef.current !== null) {
      hoveredRef.current = null;
      onHoverRef.current(null);
    }
  }

  function handleClick(event: ReactMouseEvent<HTMLCanvasElement>) {
    const id = hitTest(event.clientX, event.clientY);
    if (id) {
      onSelectRef.current(id);
    }
  }

  const star = bodies.find((body) => body.kind === "star") ?? bodies[0];
  const preview = bodies.find((body) => body.id === hoveredId) ?? star;
  const commitLabel = (body: CelestialBody) =>
    body.unavailable ? "commits unavailable" : `${body.totalCommits} commits`;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
      <div className="card overflow-hidden p-3 sm:p-5">
        <div className="relative mx-auto aspect-[6/5] w-full max-w-[600px] overflow-hidden rounded-xl border border-white/10 bg-[#090812]">
          <canvas
            ref={canvasRef}
            width={STAGE_W}
            height={STAGE_H}
            className="pixel-canvas block h-full w-full cursor-pointer touch-manipulation"
            aria-label="Pixel-art solar system of the five ServAns repositories. Hover a body to preview it, click to open its cross-section, or use the repository list."
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onClick={handleClick}
          />
        </div>
        <p className="mt-3 text-center text-[11px] text-ink-500" aria-live="polite">
          {hoveredId
            ? `${preview.name} · ${commitLabel(preview)} — click to open`
            : "Pick the star or a planet to open its history."}
        </p>
      </div>

      <aside className="card p-4 sm:p-5" aria-label="Repositories">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-ink-500">
            Repositories
          </h3>
          <span className="font-mono text-[10px] text-ink-500">
            {bodies.filter((body) => !body.unavailable).length}/{bodies.length} live
          </span>
        </div>
        <p className="mt-1 text-xs leading-5 text-ink-500">
          The website is the star. The rest orbit around it.
        </p>
        <ul className="mt-3 space-y-1.5">
          {bodies.map((body) => {
            const active = hoveredId === body.id;
            return (
              <li key={body.id}>
                <button
                  type="button"
                  onClick={() => onSelect(body.id)}
                  onMouseEnter={() => onHover(body.id)}
                  onMouseLeave={() => onHover(null)}
                  onFocus={() => onHover(body.id)}
                  onBlur={() => onHover(null)}
                  aria-label={`Open ${body.name}, ${body.repo}, ${commitLabel(body)}`}
                  className={`group flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                    active
                      ? "border-line/20 bg-ink-850"
                      : "border-line/[0.08] bg-ink-900/60 hover:border-line/20 hover:bg-ink-850"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: body.accent, boxShadow: `0 0 10px ${body.accent}80` }}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-medium text-fg">
                    {body.name}
                  </span>
                  <span className="font-mono text-[10px] text-ink-400">
                    {body.unavailable ? "—" : body.totalCommits}
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-ink-600 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-300" />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 border-t border-line/[0.07] pt-4">
          <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
            {hoveredId ? "In focus" : "Star of the system"}
          </p>
          <h4 className="mt-1 font-mono text-base font-semibold tracking-tight text-fg">
            {preview.name}
          </h4>
          <p className="mt-0.5 font-mono text-[10px] text-ink-500">{preview.repo}</p>
          <p className="mt-2 text-xs leading-5 text-ink-400">{preview.tagline}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {LAYER_ORDER.map((layerId) => {
              const entry = preview.layers.find((layer) => layer.id === layerId);
              return (
                <span key={layerId} className="badge px-2 py-0.5 text-[10px]">
                  {LAYER_META[layerId].label} {entry?.commits.length ?? 0}
                </span>
              );
            })}
          </div>
          <button
            type="button"
            className="btn-primary mt-4 h-8 w-full px-3 text-xs"
            onClick={() => onSelect(preview.id)}
          >
            Open cross-section
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>
    </div>
  );
}

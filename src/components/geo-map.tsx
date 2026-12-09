"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import worldMap from "@svg-maps/world";
import { accentRgba, isHexColor, DEFAULT_THEME_ACCENT } from "@/lib/theme";
import { useSitePreferences } from "./site-preferences";

export type GeoMapCountry = {
  code: string;
  name: string;
  count: number;
  players: string[];
};

type Hover = {
  code: string;
  name: string;
  count: number;
  players: string[];
  x: number;
  y: number;
};

type ViewBox = { x: number; y: number; w: number; h: number };

function parseViewBox(value: string): ViewBox {
  const [x, y, w, h] = value.split(/[\s,]+/).map(Number);
  return { x, y, w, h };
}

const BASE = parseViewBox(worldMap.viewBox);
const MAX_ZOOM = 12;

/** Keeps the visible box inside the map and preserves its aspect ratio. */
function clampView(view: ViewBox): ViewBox {
  const ratio = BASE.h / BASE.w;
  const w = Math.min(BASE.w, Math.max(BASE.w / MAX_ZOOM, view.w));
  const h = w * ratio;
  const x = Math.min(BASE.x + BASE.w - w, Math.max(BASE.x, view.x));
  const y = Math.min(BASE.y + BASE.h - h, Math.max(BASE.y, view.y));
  return { x, y, w, h };
}

export function GeoMap({
  countries,
  accent,
  total,
  entity = "player",
}: {
  countries: GeoMapCountry[];
  accent: string;
  total: number;
  /** What the counts represent, so labels and tooltips read naturally. */
  entity?: "player" | "server";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ px: number; py: number; view: ViewBox } | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [view, setView] = useState<ViewBox>(BASE);
  const [dragging, setDragging] = useState(false);
  const { theme } = useSitePreferences();
  const isDefaultAccent = accent.trim().toLowerCase() === DEFAULT_THEME_ACCENT;
  const color = isHexColor(accent) && !(theme === "light" && isDefaultAccent)
    ? accent
    : theme === "light"
      ? "#3291ff"
      : DEFAULT_THEME_ACCENT;

  const byCode = useMemo(
    () => new Map(countries.map((country) => [country.code.toLowerCase(), country])),
    [countries],
  );
  const max = Math.max(1, ...countries.map((country) => country.count));
  const zoomed = view.w < BASE.w - 0.001;
  const singular = entity === "server" ? "server" : "player";
  const plural = entity === "server" ? "servers" : "players";

  // Zoom around the pointer. Registered natively so preventDefault works and
  // the page does not scroll while the map is under the cursor.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const rect = svg!.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const factor = event.deltaY < 0 ? 0.82 : 1 / 0.82;
      setView((previous) => {
        const w = previous.w * factor;
        const h = previous.h * factor;
        return clampView({
          x: previous.x + px * (previous.w - w),
          y: previous.y + py * (previous.h - h),
          w,
          h,
        });
      });
    }
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  const zoomBy = useCallback((factor: number) => {
    setView((previous) => {
      const w = previous.w * factor;
      const h = previous.h * factor;
      const cx = previous.x + previous.w / 2;
      const cy = previous.y + previous.h / 2;
      return clampView({ x: cx - w / 2, y: cy - h / 2, w, h });
    });
  }, []);

  function show(event: MouseEvent<SVGPathElement>, id: string, fallbackName: string) {
    if (dragRef.current) {
      return;
    }
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const rect = container.getBoundingClientRect();
    const country = byCode.get(id);
    const x = Math.min(Math.max(event.clientX - rect.left, 132), Math.max(132, rect.width - 132));
    const y = event.clientY - rect.top;
    setHover({
      code: id,
      name: country?.name ?? fallbackName,
      count: country?.count ?? 0,
      players: country?.players ?? [],
      x,
      y,
    });
  }

  function startDrag(event: ReactPointerEvent<SVGSVGElement>) {
    if (event.button !== 0) {
      return;
    }
    dragRef.current = { px: event.clientX, py: event.clientY, view };
    event.currentTarget.setPointerCapture(event.pointerId);
    setHover(null);
    setDragging(true);
  }

  function moveDrag(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    const svg = svgRef.current;
    if (!drag || !svg) {
      return;
    }
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    const dx = ((event.clientX - drag.px) * drag.view.w) / rect.width;
    const dy = ((event.clientY - drag.py) * drag.view.h) / rect.height;
    setView(clampView({ ...drag.view, x: drag.view.x - dx, y: drag.view.y - dy }));
  }

  function endDrag(event: ReactPointerEvent<SVGSVGElement>) {
    if (!dragRef.current) {
      return;
    }
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <svg
        ref={svgRef}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        role="img"
        aria-label={`World map of ${singular} locations`}
        className={`h-auto w-full select-none ${dragging ? "cursor-grabbing" : zoomed ? "cursor-grab" : "cursor-default"}`}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
      >
        {worldMap.locations.map((location) => {
          const country = byCode.get(location.id);
          const active = Boolean(country);
          const intensity = active ? 0.35 + 0.65 * (country!.count / max) : 0;
          const hovered = hover?.code === location.id;
          return (
            <path
              key={location.id}
              d={location.path}
              className="transition-[fill,stroke] duration-150"
              style={{
                fill: active ? accentRgba(color, intensity) : "var(--map-land)",
                stroke: hovered
                  ? "rgb(var(--fg) / 0.75)"
                  : active
                    ? accentRgba(color, 0.8)
                    : "rgb(var(--line) / 0.08)",
                strokeWidth: hovered ? 1.2 : 0.5,
                cursor: dragRef.current ? "grabbing" : "pointer",
              }}
              onMouseEnter={(event) => show(event, location.id, location.name)}
              onMouseMove={(event) => show(event, location.id, location.name)}
              onMouseLeave={() => setHover(null)}
            >
              <title>{`${location.name}${
                country ? ` — ${country.count} ${country.count === 1 ? singular : plural}` : ""
              }`}</title>
            </path>
          );
        })}
      </svg>

      <div className="absolute right-2 top-2 z-10 flex flex-col overflow-hidden rounded-md border border-line/10 bg-ink-900/85 shadow-lg backdrop-blur">
        <button
          type="button"
          aria-label="Zoom in"
          className="grid h-7 w-7 place-items-center text-sm text-ink-300 transition-colors hover:bg-overlay/10 hover:text-fg"
          onClick={() => zoomBy(0.75)}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          className="grid h-7 w-7 place-items-center border-t border-line/[0.07] text-sm text-ink-300 transition-colors hover:bg-overlay/10 hover:text-fg"
          onClick={() => zoomBy(1 / 0.75)}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Reset zoom"
          className="grid h-7 w-7 place-items-center border-t border-line/[0.07] text-[10px] text-ink-300 transition-colors hover:bg-overlay/10 hover:text-fg disabled:opacity-40"
          onClick={() => setView(BASE)}
          disabled={!zoomed}
        >
          ⟲
        </button>
      </div>

      <p className="pointer-events-none absolute bottom-1.5 left-2 z-10 rounded bg-ink-900/70 px-1.5 py-0.5 text-[10px] text-ink-500 backdrop-blur">
        Scroll to zoom · drag to pan
      </p>

      {hover && (
        <div
          className="pointer-events-none absolute z-10 w-60 rounded-lg border border-line/10 bg-ink-900/95 p-3 shadow-xl backdrop-blur"
          style={{ left: hover.x, top: hover.y + 14, transform: "translateX(-50%)" }}
        >
          <p className="text-xs font-medium text-fg">{hover.name}</p>
          {hover.count > 0 ? (
            <>
              <p className="mt-1 text-[11px] text-ink-400">
                {hover.count} {hover.count === 1 ? singular : plural}
                {total > 0 ? ` · ${Math.round((hover.count / total) * 100)}%` : ""}
              </p>
              {hover.players.length > 0 && (
                <p className="mt-1 line-clamp-4 break-words text-[11px] leading-4 text-ink-300">
                  {hover.players.slice(0, 6).join(", ")}
                  {hover.players.length > 6 ? ` +${hover.players.length - 6} more` : ""}
                </p>
              )}
            </>
          ) : (
            <p className="mt-1 text-[11px] text-ink-500">
              No {plural} tracked here.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo, useRef, useState, type MouseEvent } from "react";
import worldMap from "@svg-maps/world";
import { accentRgba, isHexColor, DEFAULT_THEME_ACCENT } from "@/lib/theme";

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

export function GeoMap({
  countries,
  accent,
  total,
}: {
  countries: GeoMapCountry[];
  accent: string;
  total: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const color = isHexColor(accent) ? accent : DEFAULT_THEME_ACCENT;

  const byCode = useMemo(
    () => new Map(countries.map((country) => [country.code.toLowerCase(), country])),
    [countries],
  );
  const max = Math.max(1, ...countries.map((country) => country.count));

  function show(
    event: MouseEvent<SVGPathElement>,
    id: string,
    fallbackName: string,
  ) {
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

  return (
    <div ref={containerRef} className="relative">
      <svg
        viewBox={worldMap.viewBox}
        role="img"
        aria-label="World map of player locations"
        className="h-auto w-full"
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
              className="cursor-pointer transition-[fill,stroke] duration-150"
              style={{
                fill: active ? accentRgba(color, intensity) : "rgba(255,255,255,0.045)",
                stroke: hovered
                  ? "rgba(255,255,255,0.75)"
                  : active
                    ? accentRgba(color, 0.8)
                    : "rgba(255,255,255,0.08)",
                strokeWidth: hovered ? 1.2 : 0.5,
              }}
              onMouseEnter={(event) => show(event, location.id, location.name)}
              onMouseMove={(event) => show(event, location.id, location.name)}
              onMouseLeave={() => setHover(null)}
            >
              <title>{`${location.name}${
                country ? ` — ${country.count} player${country.count === 1 ? "" : "s"}` : ""
              }`}</title>
            </path>
          );
        })}
      </svg>

      {hover && (
        <div
          className="pointer-events-none absolute z-10 w-60 rounded-lg border border-white/10 bg-ink-900/95 p-3 shadow-xl backdrop-blur"
          style={{ left: hover.x, top: hover.y + 14, transform: "translateX(-50%)" }}
        >
          <p className="text-xs font-medium text-white">{hover.name}</p>
          {hover.count > 0 ? (
            <>
              <p className="mt-1 text-[11px] text-ink-400">
                {hover.count} player{hover.count === 1 ? "" : "s"}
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
            <p className="mt-1 text-[11px] text-ink-500">No players tracked here.</p>
          )}
        </div>
      )}
    </div>
  );
}

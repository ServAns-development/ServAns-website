"use client";

import { useMemo } from "react";
import { GeoMap } from "./geo-map";

export type AdminMapCountry = { code: string; name: string; servers: number };

/**
 * World map for the admin network page. It shows where the servers themselves
 * are hosted, not where their players connect from.
 */
export function AdminNetworkMap({
  countries,
  accent,
  totalServers,
  unlocated,
}: {
  countries: AdminMapCountry[];
  accent: string;
  totalServers: number;
  unlocated: number;
}) {
  const mapped = useMemo(
    () =>
      countries.map((country) => ({
        code: country.code,
        name: country.name,
        count: country.servers,
        players: [] as string[],
      })),
    [countries],
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-ink-500">
          {countries.length === 0
            ? `No server locations resolved yet${totalServers > 0 ? ` · ${totalServers} server${totalServers === 1 ? "" : "s"} tracked` : ""}`
            : `${countries.length} countr${countries.length === 1 ? "y" : "ies"} with servers${
                unlocated > 0
                  ? ` · ${unlocated} server${unlocated === 1 ? "" : "s"} not located`
                  : ""
              }`}
        </p>
        <p className="text-[11px] text-ink-500">
          Hover a country · scroll to zoom · drag to pan
        </p>
      </div>

      <div className="rounded-lg border border-line/[0.06] bg-canvas/60 p-1 sm:p-2">
        <GeoMap
          countries={mapped}
          accent={accent}
          total={totalServers}
          entity="server"
        />
      </div>

      {countries.length === 0 && (
        <p className="mt-3 rounded-md border border-line/[0.06] bg-overlay/[0.02] px-3 py-2 text-[11px] leading-5 text-ink-400">
          A server is located from the address it uploads samples from. Locations appear after the
          server sends its next sample; newer servers may need one refresh for the country lookup.
        </p>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { GeoMap } from "./geo-map";

export type AdminMapCountry = { code: string; name: string; players: number };
export type AdminMapServer = {
  id: string;
  name: string;
  online: boolean;
  countries: AdminMapCountry[];
};

/**
 * World map for the admin network page. Shows every server's origins combined,
 * or one server at a time when picked in the selector.
 */
export function AdminNetworkMap({
  aggregate,
  servers,
  accent,
  totalPlayers,
}: {
  aggregate: AdminMapCountry[];
  servers: AdminMapServer[];
  accent: string;
  totalPlayers: number;
}) {
  const [selected, setSelected] = useState("all");
  const server = servers.find((entry) => entry.id === selected) ?? null;

  const countries = useMemo(() => {
    const source = server ? server.countries : aggregate;
    return source.map((country) => ({
      code: country.code,
      name: country.name,
      count: country.players,
      players: [] as string[],
    }));
  }, [aggregate, server]);

  const total = server
    ? server.countries.reduce((sum, country) => sum + country.players, 0)
    : totalPlayers;

  const withData = servers.filter((entry) => entry.countries.length > 0).length;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-ink-500">
          {server
            ? `${server.name} · ${server.countries.length} countr${server.countries.length === 1 ? "y" : "ies"}`
            : `All ${servers.length} servers combined${withData < servers.length ? ` · ${withData} store addresses` : ""}`}
        </p>
        <label className="flex items-center gap-2 text-[11px] text-ink-400">
          <span className="hidden sm:inline">Show</span>
          <select
            className="input h-8 w-full max-w-[220px] py-0 text-xs"
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            <option value="all">All servers</option>
            {servers.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.online ? "● " : ""}
                {entry.name}
                {entry.countries.length === 0 ? " (no IP data)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-lg border border-white/[0.06] bg-[#0b0f14]/60 p-1 sm:p-2">
        <GeoMap countries={countries} accent={accent} total={total} />
      </div>

      {countries.length === 0 && (
        <p className="mt-3 rounded-md border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] leading-5 text-ink-400">
          {server
            ? "This server has no stored player addresses. Origins appear when its owner enables Store player IPs."
            : "No stored player addresses yet. Turn on Store player IPs on a server, then players show up here."}
        </p>
      )}
    </div>
  );
}

import type { IngestPayload, OnlinePlayerRecord, PluginRecord, WorldRecord } from "./servers";
import { isIP } from "node:net";

type UnknownObject = Record<string, unknown>;

export class IngestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IngestValidationError";
  }
}

export function parseIngestPayload(value: unknown): IngestPayload {
  if (!isObject(value)) {
    throw new IngestValidationError("Body must be a JSON object");
  }

  const server = isObject(value.server) ? value.server : {};
  // A sample is never dated in the future: a plugin whose clock runs ahead is
  // pinned to now rather than writing far-future rows that would then make
  // every genuine sample look stale.
  const now = Date.now();
  const timestamp = finite(value.timestamp, now, 0, now);

  return {
    timestamp: Math.round(timestamp),
    players: integer(value.players, 0, 0, 100_000),
    tps1: number(value.tps1, 20, 0, 20),
    tps5: number(value.tps5, 20, 0, 20),
    tps15: number(value.tps15, 20, 0, 20),
    mspt: number(value.mspt, 0, 0, 1_000_000),
    ramUsed: integer(value.ramUsed, 0, 0, Number.MAX_SAFE_INTEGER),
    ramMax: integer(value.ramMax, 0, 0, Number.MAX_SAFE_INTEGER),
    cpu: number(value.cpu, 0, 0, 100),
    uptime: integer(value.uptime, 0, 0, Number.MAX_SAFE_INTEGER),
    diskUsed: integer(value.diskUsed, 0, 0, Number.MAX_SAFE_INTEGER),
    diskTotal: integer(value.diskTotal, 0, 0, Number.MAX_SAFE_INTEGER),
    joins: integer(value.joins, 0, 0, 1_000_000),
    leaves: integer(value.leaves, 0, 0, 1_000_000),
    server: {
      localId: shortText(server.localId, 64),
      name: shortText(server.name, 128),
      software: shortText(server.software, 64),
      version: shortText(server.version, 64),
      maxPlayers: integer(server.maxPlayers, 0, 0, 100_000),
    },
    worlds: array(value.worlds, 100).map(parseWorld),
    plugins: value.plugins === undefined ? undefined : array(value.plugins, 500).map(parsePlugin),
    online: array(value.online, 500).map(parseOnline),
    network: parseNetwork(value.network),
  };
}

function parseNetwork(value: unknown):
  | { key: string; server: string }
  | undefined {
  if (!isObject(value)) {
    return undefined;
  }
  const key = shortText(value.key, 256);
  if (!key) {
    return undefined;
  }
  return { key, server: shortText(value.server, 128) ?? "" };
}

function parseWorld(value: unknown): WorldRecord {
  const item = isObject(value) ? value : {};
  return {
    world: shortText(item.world, 128) || "world",
    chunks: integer(item.chunks, 0, 0, 10_000_000),
    entities: integer(item.entities, 0, 0, 10_000_000),
    players: integer(item.players, 0, 0, 100_000),
    mspt: number(item.mspt, 0, 0, 1_000_000),
    time: integer(item.time, 0, 0, 1_000_000_000),
  };
}

function parsePlugin(value: unknown): PluginRecord {
  const item = isObject(value) ? value : {};
  return {
    name: shortText(item.name, 128) || "unknown",
    version: shortText(item.version, 64) || "unknown",
    apiVersion: shortText(item.apiVersion, 32) ?? null,
    website: shortText(item.website, 500) || "",
    author: shortText(item.author, 200) || "",
    description: shortText(item.description, 500) || "",
  };
}

function parseOnline(value: unknown): OnlinePlayerRecord {
  const item = isObject(value) ? value : {};
  return {
    uuid: shortText(item.uuid, 36) || "",
    name: shortText(item.name, 32) || "unknown",
    world: shortText(item.world, 128) || "world",
    ping: integer(item.ping, 0, 0, 1_000_000),
    ip: parseIp(item.ip),
  };
}

/** Accepts a bare IPv4/IPv6 address; rejects ports, hostnames and garbage. */
function parseIp(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const text = value.trim();
  if (!text || text.length > 45) {
    return null;
  }
  const family = isIP(text);
  return family === 4 || family === 6 ? text : null;
}

function isObject(value: unknown): value is UnknownObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function array(value: unknown, max: number): unknown[] {
  return Array.isArray(value) ? value.slice(0, max) : [];
}

function finite(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

function number(value: unknown, fallback: number, min: number, max: number): number {
  return finite(value, fallback, min, max);
}

function integer(value: unknown, fallback: number, min: number, max: number): number {
  return Math.round(finite(value, fallback, min, max));
}

function shortText(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const text = value.trim();
  return text ? text.slice(0, max) : undefined;
}

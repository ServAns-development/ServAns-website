import { isIP } from "node:net";

export type NetworkOnlinePlayer = {
  uuid: string;
  name: string;
  server: string;
  ping: number;
  ip: string | null;
};

export type NetworkProxyServer = {
  name: string;
  players: number;
};

export type NetworkIngestPayload = {
  timestamp: number;
  players: number;
  maxPlayers: number;
  software: string;
  version: string;
  proxyName: string;
  online: NetworkOnlinePlayer[];
  servers: NetworkProxyServer[];
};

export class NetworkValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NetworkValidationError";
  }
}

export function parseNetworkIngestPayload(value: unknown): NetworkIngestPayload {
  if (!isObject(value)) {
    throw new NetworkValidationError("Body must be a JSON object");
  }
  const now = Date.now();
  const timestamp = finite(value.timestamp, now, 0, now);
  return {
    timestamp: Math.round(timestamp),
    players: integer(value.players, 0, 0, 100_000),
    maxPlayers: integer(value.maxPlayers, 0, 0, 100_000),
    software: shortText(value.software, 64) ?? "Proxy",
    version: shortText(value.version, 64) ?? "",
    proxyName: shortText(value.proxyName, 128) ?? "Proxy",
    online: array(value.online, 2000).map(parseOnline),
    servers: array(value.servers, 1000).map(parseServer),
  };
}

function parseOnline(value: unknown): NetworkOnlinePlayer {
  const item = isObject(value) ? value : {};
  return {
    uuid: shortText(item.uuid, 36) ?? "",
    name: shortText(item.name, 32) ?? "unknown",
    server: shortText(item.server, 128) ?? "",
    ping: integer(item.ping, 0, 0, 1_000_000),
    ip: parseIp(item.ip),
  };
}

function parseServer(value: unknown): NetworkProxyServer {
  const item = isObject(value) ? value : {};
  return {
    name: shortText(item.name, 128) ?? "",
    players: integer(item.players, 0, 0, 100_000),
  };
}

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

function isObject(value: unknown): value is Record<string, unknown> {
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

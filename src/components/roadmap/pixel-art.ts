import type { CelestialBody, UniverseLayerId } from "@/lib/roadmap-universe";

export type PixelArtKey = "website" | "servans" | "discord-bot" | "assets" | "github";
export type PixelLayerState = "foundations" | "features" | "polish";

export type PixelBodyArt = {
  key: PixelArtKey;
  /** Accent colour from the pixel art pack. */
  color: string;
  /** 32-frame horizontal sprite sheet. */
  sprite: string;
  frameWidth: number;
  frameHeight: number;
  /** Hit radius on the 360x300 stage. */
  hitRadius: number;
  /** Elliptical orbit around the star, or null for the central star. */
  orbit: { rx: number; ry: number; angle: number; speed: number } | null;
};

const SPRITES = "/roadmap-art/planets";

export const PIXEL_ART: Record<PixelArtKey, PixelBodyArt> = {
  website: {
    key: "website",
    color: "#ffd35e",
    sprite: `${SPRITES}/sun-website-sheet-32f.png`,
    frameWidth: 128,
    frameHeight: 128,
    hitRadius: 46,
    orbit: null,
  },
  servans: {
    key: "servans",
    color: "#ff9f7a",
    sprite: `${SPRITES}/rocky-servans-sheet-32f.png`,
    frameWidth: 30,
    frameHeight: 30,
    hitRadius: 20,
    orbit: { rx: 72, ry: 46, angle: 0.15, speed: 0.16 },
  },
  "discord-bot": {
    key: "discord-bot",
    color: "#8b9cff",
    sprite: `${SPRITES}/ringed-discord-bot-sheet-32f.png`,
    frameWidth: 72,
    frameHeight: 48,
    hitRadius: 26,
    orbit: { rx: 100, ry: 68, angle: 0.9, speed: 0.11 },
  },
  assets: {
    key: "assets",
    color: "#58e6c6",
    sprite: `${SPRITES}/crystal-assets-sheet-32f.png`,
    frameWidth: 28,
    frameHeight: 28,
    hitRadius: 18,
    orbit: { rx: 130, ry: 94, angle: -0.55, speed: 0.08 },
  },
  github: {
    key: "github",
    color: "#d8dfea",
    sprite: `${SPRITES}/guardian-github-sheet-32f.png`,
    frameWidth: 24,
    frameHeight: 24,
    hitRadius: 18,
    orbit: { rx: 160, ry: 122, angle: 2.45, speed: 0.055 },
  },
};

export const PIXEL_BODY_KEY: Record<string, PixelArtKey> = {
  "website-star": "website",
  "plugin-planet": "servans",
  "bot-planet": "discord-bot",
  "assets-planet": "assets",
  "github-planet": "github",
};

export function pixelArtFor(body: CelestialBody | string): PixelBodyArt {
  const id = typeof body === "string" ? body : body.id;
  return PIXEL_ART[PIXEL_BODY_KEY[id] ?? "website"];
}

export const PIXEL_LAYER: Record<
  UniverseLayerId,
  { state: PixelLayerState; icon: string; artName: string }
> = {
  core: {
    state: "foundations",
    icon: "/roadmap-art/ui/icon-foundations.png",
    artName: "Foundations",
  },
  mantle: {
    state: "features",
    icon: "/roadmap-art/ui/icon-features.png",
    artName: "Main features",
  },
  crust: {
    state: "polish",
    icon: "/roadmap-art/ui/icon-polish.png",
    artName: "Polish & fixes",
  },
};

export const PIXEL_UI = {
  panel: "/roadmap-art/ui/panel-9slice.png",
  iconRepo: "/roadmap-art/ui/icon-repo.png",
  iconCommit: "/roadmap-art/ui/icon-commit.png",
  iconBranch: "/roadmap-art/ui/icon-branch.png",
  iconExternal: "/roadmap-art/ui/icon-external.png",
  iconBack: "/roadmap-art/ui/icon-arrow-back.png",
} as const;

export function panelUrl(key: PixelArtKey): string {
  return `/roadmap-art/ui/panel-${key}-9slice.png`;
}

export function crossSectionUrl(key: PixelArtKey, layerId: UniverseLayerId | null): string {
  const state = layerId ? PIXEL_LAYER[layerId].state : "base";
  return `/roadmap-art/cross-sections/${key}-${state}.png`;
}

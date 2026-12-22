export const DEFAULT_THEME_ACCENT = "#ededed";

/** Convert #rrggbb to the space-separated RGB channels used by CSS variables. */
export function hexToRgbChannels(value: string): string | null {
  const match = /^#([0-9a-fA-F]{6})$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const number = parseInt(match[1], 16);
  return `${(number >> 16) & 255} ${(number >> 8) & 255} ${number & 255}`;
}

/** Accept only http(s) image URLs; anything else is ignored. */
export function safeLogoUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

/** Turn a theme accent into an rgba() color for translucent panels and rings. */
export function accentRgba(value: string, alpha: number): string {
  const match = /^#([0-9a-fA-F]{6})$/.exec(value.trim());
  if (!match) {
    return `rgba(237, 237, 237, ${alpha})`;
  }
  const number = parseInt(match[1], 16);
  const red = (number >> 16) & 255;
  const green = (number >> 8) & 255;
  const blue = number & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

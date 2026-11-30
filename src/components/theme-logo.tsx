"use client";

import { useState } from "react";
import { accentRgba, safeLogoUrl } from "@/lib/theme";

export function ThemeLogo({
  url,
  accent,
  label,
  className = "h-12 w-12",
  onError,
}: {
  url: string;
  accent: string;
  label: string;
  className?: string;
  onError?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const logo = safeLogoUrl(url);
  const initial = (label.trim()[0] || "S").toUpperCase();
  const border = { borderColor: accentRgba(accent, 0.35), background: accentRgba(accent, 0.12) };

  if (!logo || failed) {
    return (
      <div
        aria-hidden="true"
        className={`${className} grid shrink-0 place-items-center rounded-xl border text-base font-semibold`}
        style={{ ...border, color: accent }}
      >
        {initial}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        setFailed(true);
        onError?.();
      }}
      className={`${className} shrink-0 rounded-xl border object-cover`}
      style={border}
    />
  );
}

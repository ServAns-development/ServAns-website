"use client";

import { Eye, ImageOff } from "lucide-react";
import { useEffect, useState } from "react";
import { accentRgba, isHexColor, safeLogoUrl, DEFAULT_THEME_ACCENT } from "@/lib/theme";
import { ThemeLogo } from "./theme-logo";

export function ThemePreview({
  title,
  accentColor,
  logoUrl,
  serverName,
}: {
  title: string;
  accentColor: string;
  logoUrl: string;
  serverName: string;
}) {
  const [brokenLogo, setBrokenLogo] = useState(false);
  const accent = isHexColor(accentColor) ? accentColor.trim() : DEFAULT_THEME_ACCENT;
  const invalidLogo = logoUrl.trim().length > 0 && !safeLogoUrl(logoUrl);

  useEffect(() => {
    setBrokenLogo(false);
  }, [logoUrl]);

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-500">
          <Eye className="h-3.5 w-3.5" /> Live preview
        </p>
        {(invalidLogo || brokenLogo) && (
          <p className="flex items-center gap-1.5 text-[11px] text-amber-300">
            <ImageOff className="h-3.5 w-3.5" />
            {invalidLogo ? "Use an http(s) image URL" : "That image could not be loaded"}
          </p>
        )}
      </div>

      <div
        className="mt-2 overflow-hidden rounded-xl border"
        style={{
          borderColor: accentRgba(accent, 0.22),
          background: `linear-gradient(120deg, ${accentRgba(accent, 0.14)}, rgba(0,0,0,0) 55%)`,
        }}
      >
        <div
          className="flex flex-wrap items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: accentRgba(accent, 0.14) }}
        >
          <ThemeLogo
            key={logoUrl}
            url={logoUrl}
            accent={accent}
            label={title}
            className="h-10 w-10"
            onError={() => setBrokenLogo(true)}
          />
          <div className="min-w-0 flex-1">
            <p
              className="truncate text-[10px] font-medium uppercase tracking-[0.18em]"
              style={{ color: accent }}
            >
              {title.trim() || "ServAns"}
            </p>
            <p className="truncate text-sm font-semibold text-white">{serverName || "Your server"}</p>
          </div>
          <span
            className="badge"
            style={{
              borderColor: accentRgba(accent, 0.3),
              background: accentRgba(accent, 0.1),
              color: accent,
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
            Online
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 p-4">
          <PreviewMetric label="Players" value="37" hint="of 100" accent={accent} />
          <PreviewMetric label="TPS" value="19.94" hint="1m average" accent={accent} />
          <PreviewMetric label="MSPT" value="7.2" hint="avg tick" accent={accent} />
        </div>

        <div className="px-4 pb-4">
          <div className="rounded-lg border border-white/[0.07] bg-black/25 px-3 py-2.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-ink-400">Players · last 24h</span>
              <span className="font-mono" style={{ color: accent }}>
                37 / 100
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{ width: "62%", background: accent }}
              />
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 text-[11px] text-ink-500">
        Save settings to apply this branding to the server pages. The plugin receives the same values.
      </p>
    </div>
  );
}

function PreviewMetric({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent: string;
}) {
  return (
    <div className="rounded-lg border border-white/[0.07] bg-black/25 p-2.5">
      <p className="text-[10px] uppercase tracking-wider text-ink-500">{label}</p>
      <p className="mt-1 font-mono text-sm text-white">{value}</p>
      <p className="text-[10px]" style={{ color: accent }}>
        {hint}
      </p>
    </div>
  );
}

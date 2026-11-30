import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ThemeSettings } from "@/lib/settings";
import { accentRgba, DEFAULT_THEME_ACCENT, isHexColor } from "@/lib/theme";

export function ServerSectionHeader({
  serverId,
  serverName,
  title,
  description,
  icon: Icon,
  theme,
  backHref,
  backLabel,
}: {
  serverId: string;
  serverName: string;
  title: string;
  description: string;
  icon: typeof ArrowLeft;
  theme?: ThemeSettings;
  backHref?: string;
  backLabel?: string;
}) {
  const accent = theme && isHexColor(theme.accentColor) ? theme.accentColor : DEFAULT_THEME_ACCENT;
  return (
    <div>
      <Link
        href={backHref ?? `/dashboard/servers/${serverId}`}
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> {backLabel ?? serverName}
      </Link>
      <div className="flex items-start gap-2.5">
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border"
          style={{
            borderColor: accentRgba(accent, 0.3),
            background: accentRgba(accent, 0.1),
          }}
        >
          <Icon className="h-4 w-4" style={{ color: accent }} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
          <p className="mt-0.5 text-sm text-ink-400">{description}</p>
        </div>
      </div>
    </div>
  );
}

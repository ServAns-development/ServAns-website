import Link from "next/link";
import { Crown } from "lucide-react";

/** Shown in place of a Premium-only server section when the server owner is on Free. */
export function PremiumGate({
  accent,
  isOwner,
  description,
}: {
  accent: string;
  isOwner: boolean;
  description: string;
}) {
  return (
    <section className="card overflow-hidden">
      <div
        className="h-1 w-full"
        style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
      />
      <div className="flex flex-col items-center px-6 py-14 text-center">
        <span
          className="grid h-14 w-14 place-items-center rounded-full border"
          style={{
            borderColor: `${accent}55`,
            background: `${accent}1a`,
            color: accent,
          }}
        >
          <Crown className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-lg font-semibold text-white">This is a premium feature</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-ink-400">{description}</p>
        {isOwner ? (
          <>
            <Link href="/upgrade" className="btn btn-primary mt-6 inline-flex items-center gap-2">
              <Crown className="h-4 w-4" /> Upgrade to Premium
            </Link>
            <p className="mt-3 text-[11px] text-ink-500">
              Your player IPs stay exactly as they are; the map unlocks as soon as the plan is active.
            </p>
          </>
        ) : (
          <p className="mt-6 max-w-md rounded-md border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px] leading-5 text-ink-500">
            Ask the server owner to upgrade their account to Premium to unlock this view.
          </p>
        )}
      </div>
    </section>
  );
}

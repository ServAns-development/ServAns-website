import Link from "next/link";

export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <span className="relative grid h-7 w-7 place-items-center rounded-md bg-white text-black shadow-[0_0_24px_-6px_rgba(255,255,255,0.5)]">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
          <path
            d="M5 16.5c.8 1.4 2.4 2.4 4.9 2.4 2.8 0 4.9-1.3 4.9-3.4 0-1.9-1.3-3-3.9-3.5l-1.4-.3c-1.3-.3-1.9-.7-1.9-1.4 0-.8.8-1.4 2.1-1.4 1.4 0 2.3.6 2.7 1.5l2-1.3c-.8-1.4-2.4-2.3-4.6-2.3-2.7 0-4.6 1.4-4.6 3.5 0 1.9 1.3 3 3.8 3.5l1.4.3c1.4.3 2 .6 2 1.4 0 .8-.8 1.3-2.2 1.3-1.5 0-2.6-.7-3.2-1.8L5 16.5Z"
            fill="currentColor"
          />
          <circle cx="18" cy="6.5" r="2" fill="#3291ff" />
        </svg>
      </span>
      {!compact && <span className="text-[15px] font-semibold tracking-tight text-white">ServAns</span>}
    </Link>
  );
}

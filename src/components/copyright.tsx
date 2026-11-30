export function Copyright({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs text-ink-500 ${className}`}>
      © {new Date().getFullYear()}{" "}
      <a
        href="https://matumaka.com"
        target="_blank"
        rel="noreferrer"
        className="font-medium text-ink-300 underline decoration-white/20 underline-offset-2 transition-colors hover:text-white hover:decoration-white/50"
      >
        MatuMaKa
      </a>
      . All rights reserved.
    </p>
  );
}

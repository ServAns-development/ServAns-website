"use client";

import { ChevronDown, Network, Plus, Server } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Header "Create" button. Admins get a menu to create either a server or a
 * network; everyone else goes straight to the server create page because
 * networks are still an admin-only preview.
 */
export function CreateMenu({
  canCreateNetwork,
  align = "right",
  className = "",
}: {
  canCreateNetwork: boolean;
  align?: "left" | "right";
  className?: string;
}) {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (!canCreateNetwork) {
    return (
      <Link href="/dashboard/servers/new" className={`btn-primary ${className}`}>
        <Plus className="h-4 w-4" /> Create
      </Link>
    );
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn-primary"
      >
        <Plus className="h-4 w-4" /> Create
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute top-full z-50 mt-2 w-72 overflow-hidden rounded-lg border border-line/10 bg-ink-900 p-1 shadow-glow ${
            align === "left" ? "left-0" : "right-0"
          }`}
        >
          <Link
            href="/dashboard/servers/new"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-start gap-3 rounded-md px-2.5 py-2.5 transition-colors hover:bg-overlay/[0.06]"
          >
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-ink-800">
              <Server className="h-4 w-4 text-ink-200" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">Server</span>
              <span className="mt-0.5 block text-[11px] leading-4 text-ink-500">
                Connect a Paper, Purpur or Folia server
              </span>
            </span>
          </Link>

          <Link
            href="/dashboard/networks/new"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-start gap-3 rounded-md px-2.5 py-2.5 transition-colors hover:bg-overlay/[0.06]"
          >
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line/10 bg-ink-800">
              <Network className="h-4 w-4 text-ink-200" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-fg">Network</span>
              <span className="mt-0.5 block text-[11px] leading-4 text-ink-500">
                Link a Velocity or BungeeCord proxy with backends
              </span>
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { CelestialBody } from "@/lib/roadmap-universe";
import { UniverseBody } from "./universe-body";
import { UniverseSystem } from "./universe-system";

export function UniverseExplorer({ bodies }: { bodies: CelestialBody[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const selected = bodies.find((body) => body.id === selectedId) ?? null;

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const node = rootRef.current;
    if (!node) {
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [selectedId]);

  return (
    <div ref={rootRef} className="scroll-mt-20">
      {selected ? (
        <UniverseBody key={selected.id} body={selected} onBack={() => setSelectedId(null)} />
      ) : (
        <UniverseSystem bodies={bodies} onSelect={setSelectedId} />
      )}
    </div>
  );
}

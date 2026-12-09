"use client";

import { useEffect, useRef, useState } from "react";
import type { CelestialBody } from "@/lib/roadmap-universe";
import { UniverseBody } from "./universe-body";
import { UniverseSystem } from "./universe-system";

export function UniverseExplorer({ bodies }: { bodies: CelestialBody[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const selected = bodies.find((body) => body.id === selectedId) ?? null;

  function openBody(id: string) {
    setPreviewId(id);
    setSelectedId(id);
  }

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
        <UniverseBody
          key={selected.id}
          body={selected}
          onBack={() => {
            setSelectedId(null);
            setHoveredId(null);
          }}
        />
      ) : (
        <UniverseSystem
          bodies={bodies}
          hoveredId={hoveredId}
          previewId={previewId}
          onHover={setHoveredId}
          onPreview={setPreviewId}
          onSelect={openBody}
        />
      )}
    </div>
  );
}

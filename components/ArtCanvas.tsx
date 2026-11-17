"use client";

import { useEffect, useRef } from "react";
import { useInView } from "@/hooks/useInView";
import { paintArt } from "@/lib/placeholderArt";

/** Generated placeholder artwork. Paints once it's near the viewport and repaints on resize. */
export function ArtCanvas({ seed }: { seed: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const near = useInView(ref, { rootMargin: "400px", once: true });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !near) return;
    let t = 0;
    let lastW = 0;
    let lastH = 0;
    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (Math.round(width) === lastW && Math.round(height) === lastH) return;
      lastW = Math.round(width);
      lastH = Math.round(height);
      paintArt(canvas, seed);
    };
    draw();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(draw, 120);
    });
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [near, seed]);

  return <canvas ref={ref} className="art" aria-hidden="true" />;
}

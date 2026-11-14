import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Project } from "../types/project";
import { resolveMediaUrl } from "../services/media";
import { MediaImage } from "./MediaImage";

/** Large single-image viewer with prev / next, arrow keys and swipe. */
export function PhotoViewer({ project, onIndexChange }: { project: Project; onIndexChange?: (i: number, total: number) => void }) {
  const images = useMemo(() => (project.images?.length ? project.images : [project.thumbnail]), [project]);
  const total = images.length;
  const [index, setIndex] = useState(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback((d: number) => setIndex((i) => (i + d + total) % total), [total]);

  useEffect(() => onIndexChange?.(index, total), [index, total, onIndexChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // warm the next photo so navigation feels instant
  useEffect(() => {
    if (total < 2) return;
    const next = resolveMediaUrl(images[(index + 1) % total]);
    if (next) {
      const img = new Image();
      img.decoding = "async";
      img.src = next;
    }
  }, [index, images, total]);

  return (
    <div
      className="photos"
      onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const s = swipe.current;
        swipe.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="photos__frame" key={images[index]}>
        <MediaImage
          src={images[index]}
          alt={`${project.title} — photograph ${index + 1} of ${total}`}
          seed={`${project.id}-${index}`}
          tone={index === 0 ? project.placeholderColor : undefined}
          fit="contain"
          className="photos__img"
          eager
        />
      </div>

      {total > 1 && (
        <>
          <button type="button" className="photos__nav photos__nav--prev" onClick={() => go(-1)} aria-label="Previous photograph">
            <span>Prev</span>
          </button>
          <button type="button" className="photos__nav photos__nav--next" onClick={() => go(1)} aria-label="Next photograph">
            <span>Next</span>
          </button>
        </>
      )}
    </div>
  );
}

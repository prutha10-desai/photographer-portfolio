"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Project } from "@/types/project";
import { getImageProps } from "next/image";
import { isRemoteMedia, resolveMediaUrl } from "@/lib/media";
import { projectImages } from "@/lib/projectImages";
import { MediaImage } from "./Media";

const PHOTO_SIZES = "100vw";

/** Large single-image viewer with prev / next, arrow keys and swipe. */
interface Props {
  project: Project;
  /** Photo to open on (defaults to the first). */
  startIndex?: number;
  onIndexChange?: (i: number, total: number) => void;
}

export function PhotoViewer({ project, startIndex = 0, onIndexChange }: Props) {
  const images = useMemo(() => projectImages(project), [project]);
  const total = images.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(0, startIndex), total - 1));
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
    const next = resolveMediaUrl(images[(index + 1) % total].src);
    if (next) {
      // ask for the same optimised file the viewer will show
      const { props } = getImageProps({ src: next, alt: "", fill: true, sizes: PHOTO_SIZES, unoptimized: isRemoteMedia(next) });
      const img = new window.Image();
      img.decoding = "async";
      if (props.sizes) img.sizes = props.sizes;
      if (props.srcSet) img.srcset = props.srcSet;
      img.src = props.src;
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
      <div className="photos__frame" key={`${index}-${images[index].src}`}>
        <MediaImage
          src={images[index].src}
          alt={images[index].title ?? `${project.title} — photograph ${index + 1} of ${total}`}
          seed={`${project.id}-${index}`}
          tone={index === 0 ? project.placeholderColor : undefined}
          fit="contain"
          className="photos__img"
          sizes={PHOTO_SIZES}
          eager
          art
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

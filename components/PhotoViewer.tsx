"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Project, ProjectImage } from "@/types/project";
import { getImageProps } from "next/image";
import { isRemoteMedia, resolveMediaUrl } from "@/lib/media";
import { projectImages } from "@/lib/projectImages";
import { cldUrl, hasCloudinary } from "@/lib/cloudinary";
import { MediaImage } from "./Media";

const PHOTO_SIZES = "100vw";
/** Width asked of Cloudinary for a photo shown full-screen in the modal. */
const CLD_WIDTH = 2400;

/** Where a photo loads from: its Cloudinary id (rooms) or its path. No Cloudinary: placeholder art. */
function photoSrc(img: ProjectImage): string | undefined {
  if (img.id) return hasCloudinary ? cldUrl(img.id, CLD_WIDTH) : undefined;
  return img.src;
}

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

  // warm the next and previous photos so navigation feels instant
  useEffect(() => {
    if (total < 2) return;
    const around = new Set([(index + 1) % total, (index - 1 + total) % total]);
    around.forEach((i) => {
      const url = resolveMediaUrl(photoSrc(images[i]));
      if (!url) return;
      // ask for the same file the viewer will show
      const { props } = getImageProps({ src: url, alt: "", fill: true, sizes: PHOTO_SIZES, unoptimized: isRemoteMedia(url) });
      const img = new window.Image();
      img.decoding = "async";
      if (props.sizes) img.sizes = props.sizes;
      if (props.srcSet) img.srcset = props.srcSet;
      img.src = props.src;
    });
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
      <div className="photos__frame" key={`${index}-${images[index].id ?? images[index].src}`}>
        <MediaImage
          src={photoSrc(images[index])}
          alt={images[index].title ?? `${project.title} — photograph ${index + 1} of ${total}`}
          seed={images[index].id ?? `${project.id}-${index}`}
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

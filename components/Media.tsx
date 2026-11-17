"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { isRemoteMedia, placeholderTone, resolveMediaUrl } from "@/lib/media";
import { ArtCanvas } from "./ArtCanvas";

/** Remembers which URLs failed so repeated cards don't re-request them. */
const failed = new Set<string>();
const loaded = new Set<string>();

interface Props {
  src?: string;
  alt: string;
  /** Seed / colour for the neutral placeholder shown until (or instead of) the image. */
  seed: string;
  tone?: string;
  fit?: "cover" | "contain";
  className?: string;
  eager?: boolean;
  /** Fetch after more important images (decorative pictures). */
  lowPriority?: boolean;
  /** How wide the image is drawn, so the right file size is requested. */
  sizes: string;
  /** Show generated placeholder artwork while the image is loading or missing. */
  art?: boolean;
  /** Called with the pixel size of the image once it loads (use it for proportions). */
  onNaturalSize?: (width: number, height: number) => void;
}

/**
 * Image with a graceful placeholder: a soft, tinted panel (or generated art)
 * sits underneath, the photo fades in on load, and a missing file simply
 * leaves the placeholder. Fills its parent, which must have a size.
 */
export function MediaImage({ src, alt, seed, tone, fit = "cover", className = "", eager, lowPriority, sizes, art, onNaturalSize }: Props) {
  const url = resolveMediaUrl(src);
  const [state, setState] = useState<"loading" | "ok" | "fail">(() =>
    !url || failed.has(url) ? "fail" : loaded.has(url) ? "ok" : "loading",
  );
  // no art for images that are already cached and showing
  const [withArt] = useState(() => !!art && state !== "ok");
  const color = placeholderTone(seed, tone);

  return (
    <div
      className={`media media--${fit} ${state === "ok" ? "is-loaded" : ""} ${withArt ? "media--art" : ""} ${className}`}
      style={{ "--tone": color } as CSSProperties}
    >
      {withArt && <ArtCanvas seed={src || seed} />}
      {url && state !== "fail" && (
        <Image
          src={url}
          alt={alt}
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={lowPriority ? "low" : undefined}
          decoding="async"
          draggable={false}
          // files outside `public` (a CDN, a blob) are used as they are
          unoptimized={isRemoteMedia(url)}
          onLoad={(e) => {
            loaded.add(url);
            setState("ok");
            onNaturalSize?.(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
          }}
          onError={() => {
            failed.add(url);
            setState("fail");
          }}
        />
      )}
    </div>
  );
}

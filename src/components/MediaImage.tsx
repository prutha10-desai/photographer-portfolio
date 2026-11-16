import { useState, type CSSProperties } from "react";
import { placeholderTone, resolveMediaUrl } from "../services/media";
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
  sizes?: string;
  /** Show generated placeholder artwork while the image is loading or missing. */
  art?: boolean;
  /** Called with the image's real pixel size once it loads. */
  onNaturalSize?: (width: number, height: number) => void;
}

/**
 * Image with a graceful placeholder: a soft, tinted panel (or generated art)
 * sits underneath, the photo fades in on load, and a missing file simply
 * leaves the placeholder.
 */
export function MediaImage({ src, alt, seed, tone, fit = "cover", className = "", eager, sizes, art, onNaturalSize }: Props) {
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
        <img
          src={url}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          sizes={sizes}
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

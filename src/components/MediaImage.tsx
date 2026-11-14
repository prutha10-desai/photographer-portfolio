import { useState, type CSSProperties } from "react";
import { placeholderTone, resolveMediaUrl } from "../services/media";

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
}

/**
 * Image with a graceful placeholder: a soft, tinted panel sits underneath,
 * the photo fades in on load, and a missing file simply leaves the panel.
 */
export function MediaImage({ src, alt, seed, tone, fit = "cover", className = "", eager, sizes }: Props) {
  const url = resolveMediaUrl(src);
  const [state, setState] = useState<"loading" | "ok" | "fail">(() =>
    !url || failed.has(url) ? "fail" : loaded.has(url) ? "ok" : "loading",
  );
  const color = placeholderTone(seed, tone);

  return (
    <div
      className={`media media--${fit} ${state === "ok" ? "is-loaded" : ""} ${className}`}
      style={{ "--tone": color } as CSSProperties}
    >
      {url && state !== "fail" && (
        <img
          src={url}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          sizes={sizes}
          onLoad={() => {
            loaded.add(url);
            setState("ok");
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

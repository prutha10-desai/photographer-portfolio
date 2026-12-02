"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ALL, shuffledIndices } from "@/lib/catalog";

/** Matches the list's opacity transition in styles/catpage.css. */
const FADE_MS = 180;

interface Options {
  /** The ?c= value from the URL (null when absent). */
  urlSlug: string | null;
  /** Valid category slugs; anything else falls back to ALL. */
  slugs: string[];
  /** How many items ALL holds (the shuffle covers 0…total-1). */
  total: number;
  /** The line read out when the category changes, e.g. "Wildlife, 8 photographs". */
  describe: (slug: string) => string;
}

/**
 * The current category of a /photography or /videos page, kept in ?c=<slug>
 * (no param for ALL). Switching fades the list out and in; ALL is reshuffled
 * on every click. The shuffle only ever runs on the client, after mount, so
 * `order` is null on the server and in the first client render.
 */
export function useCategory({ urlSlug, slugs, total, describe }: Options) {
  const router = useRouter();
  const pathname = usePathname();
  const fromUrl = urlSlug && slugs.includes(urlSlug) ? urlSlug : ALL;

  const [active, setActive] = useState(fromUrl);
  // follow the URL when it changes from outside (back / forward)
  const [seen, setSeen] = useState(fromUrl);
  if (fromUrl !== seen) {
    setSeen(fromUrl);
    setActive(fromUrl);
  }

  const [order, setOrder] = useState<number[] | null>(null);
  const [fading, setFading] = useState(false);
  const [announce, setAnnounce] = useState("");
  const timer = useRef(0);
  const frame = useRef(0);

  // first shuffle, after mount
  useEffect(() => {
    const r = requestAnimationFrame(() => setOrder(shuffledIndices(total)));
    return () => cancelAnimationFrame(r);
  }, [total]);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const select = useCallback(
    (slug: string) => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.clearTimeout(timer.current);
      cancelAnimationFrame(frame.current);
      setFading(true);
      timer.current = window.setTimeout(
        () => {
          setActive(slug);
          if (slug === ALL) setOrder(shuffledIndices(total));
          // a trailing no-break space toggles so the same line (ALL twice) is read again
          setAnnounce((prev) => {
            const text = describe(slug);
            return prev === text ? `${text} ` : text;
          });
          router.replace(slug === ALL ? pathname : `${pathname}?c=${encodeURIComponent(slug)}`, { scroll: false });
          frame.current = requestAnimationFrame(() => setFading(false));
        },
        reduce ? 0 : FADE_MS,
      );
    },
    [describe, pathname, router, total],
  );

  return { active, order, fading, announce, select };
}

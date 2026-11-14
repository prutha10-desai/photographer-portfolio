import { useEffect, useState, type RefObject } from "react";

interface Options {
  rootMargin?: string;
  threshold?: number;
  /** Stay true after the first time the element is seen. */
  once?: boolean;
}

/** True while the element is in (or near, via rootMargin) the viewport. */
export function useInView<T extends Element>(ref: RefObject<T | null>, { rootMargin = "0px", threshold = 0, once = false }: Options = {}) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) setInView(false);
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, threshold, once]);

  return inView;
}

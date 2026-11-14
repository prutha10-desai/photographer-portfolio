import { useEffect, useState } from "react";

/**
 * Keeps an element mounted long enough to play its exit transition.
 * `mounted` → render it; `visible` → apply the "shown" class.
 */
export function usePresence(open: boolean, exitMs = 500) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      // two frames so the initial (hidden) styles paint before transitioning
      let r2 = 0;
      const r1 = requestAnimationFrame(() => {
        r2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(r1);
        cancelAnimationFrame(r2);
      };
    }
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), exitMs);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);

  return { mounted, visible };
}

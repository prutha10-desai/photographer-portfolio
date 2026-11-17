import { useEffect, useState } from "react";

/**
 * Keeps an element mounted long enough to play its exit transition.
 * `mounted` → render it; `visible` → apply the "shown" class.
 */
export function usePresence(open: boolean, exitMs = 500) {
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);

  // mount straight away when opening
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) {
      // two frames so the initial (hidden) styles paint before transitioning
      let r2 = 0;
      const r1 = requestAnimationFrame(() => {
        r2 = requestAnimationFrame(() => setEntered(true));
      });
      return () => {
        cancelAnimationFrame(r1);
        cancelAnimationFrame(r2);
      };
    }
    const t = window.setTimeout(() => {
      setEntered(false);
      setMounted(false);
    }, exitMs);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);

  return { mounted, visible: open && entered };
}

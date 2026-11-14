import { useEffect } from "react";

/**
 * Eases mouse-wheel scrolling of the page so it glides instead of jumping in
 * steps. Touch, keyboard and scrollbar scrolling stay native. Turned off for
 * visitors who prefer reduced motion.
 */
export function useSmoothScroll(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.scrollingElement ?? document.documentElement;
    let target = window.scrollY;
    let current = target;
    let raf = 0;
    let last = 0;

    const max = () => Math.max(0, root.scrollHeight - window.innerHeight);

    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      current += (target - current) * (1 - Math.exp(-dt * 9));
      if (Math.abs(target - current) < 0.5) current = target;
      window.scrollTo(0, current);
      raf = current !== target ? requestAnimationFrame(frame) : 0;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented) return; // pinch-zoom
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 16;
      else if (e.deltaMode === 2) d *= window.innerHeight;
      e.preventDefault();
      if (!raf) {
        target = current = window.scrollY;
        last = performance.now();
      }
      target = Math.min(max(), Math.max(0, target + d));
      if (!raf) raf = requestAnimationFrame(frame);
    };

    // keep in sync with scrolling we didn't drive (keys, scrollbar, "back to top")
    const onScroll = () => {
      if (!raf) target = current = window.scrollY;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);
}

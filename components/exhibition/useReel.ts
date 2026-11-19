"use client";

import { useCallback, useRef } from "react";
import { clamp, type WallSetup } from "./useWallPager";

/**
 * "Film Reel" renderer for useWallPager (Videos): the walls sit on a turning
 * 3D reel, 38° per wall around an axis 0.95 × the viewport height behind the
 * screen (30° and 0.85 under 640px). Label lines trail the film, and the
 * rail's playhead dot glides with `cur`.
 */
export function useReel() {
  const marks = useRef<(HTMLElement | null)[]>([]);
  const dot = useRef<HTMLSpanElement | null>(null);

  const setup = useCallback<WallSetup>((els) => {
    const N = els.length;
    const shades = els.map((el) => el.querySelector<HTMLElement>(":scope > .wall__shade"));
    const lines = els.map((el) => Array.from(el.querySelectorAll<HTMLElement>("[data-ln]")));
    const smallMq = window.matchMedia("(max-width: 640px)");
    let R = 0;
    let tilt = 38;
    let railTop = 0;
    let railStep = 0;

    return {
      resize() {
        const small = smallMq.matches;
        R = window.innerHeight * (small ? 0.85 : 0.95);
        tilt = small ? 30 : 38;
        const m0 = marks.current[0];
        const m1 = marks.current[1];
        railTop = m0 ? m0.offsetTop + m0.offsetHeight / 2 - 2.5 : 0;
        railStep = m0 && m1 ? m1.offsetTop - m0.offsetTop : 0;
      },
      render(c, reduce) {
        for (let i = 0; i < N; i++) {
          const st = els[i].style;
          const d = i - c;
          const a = Math.abs(d);
          if (a >= 1.4) {
            st.visibility = "hidden";
            continue;
          }
          st.visibility = "visible";
          st.zIndex = String(100 - Math.round(a * 10));
          const shade = shades[i];
          if (reduce) {
            st.transform = "";
            st.opacity = String(clamp(1 - a, 0, 1));
            if (shade) shade.style.opacity = "0";
            lines[i].forEach((ln) => {
              ln.style.transform = "";
              ln.style.opacity = "";
            });
            continue;
          }
          st.transform = `translateZ(${-R}px) rotateX(${-d * tilt}deg) translateZ(${R}px)`;
          st.opacity = String(clamp(1 - (a - 0.25) / 0.85, 0, 1));
          if (shade) shade.style.opacity = String(Math.min(a, 1) * 0.55);
          const dd = clamp(d, -1, 1);
          const lo = String(clamp(1 - Math.abs(dd) * 1.7, 0, 1));
          lines[i].forEach((ln, li) => {
            ln.style.transform = `translate3d(0, ${dd * (24 + li * 18)}px, 0)`;
            ln.style.opacity = lo;
          });
        }
        if (dot.current) dot.current.style.transform = `translateY(${railTop + c * railStep}px)`;
      },
    };
  }, []);

  const markRef = useCallback(
    (i: number) => (el: HTMLElement | null) => {
      marks.current[i] = el;
    },
    [],
  );

  return { setup, markRef, dot };
}

"use client";

import { useCallback, useRef } from "react";
import { clamp, type WallSetup } from "./useWallPager";

/**
 * "Rack Focus" renderer for useWallPager (Photography): the current wall
 * drifts up and goes out of focus while the next rises from below, out of
 * focus, and snaps sharp. Green brackets lock on in the last ~14% of the pull
 * and the focus-distance needle swings to ∞ and back.
 *
 * Each wall marks the element that moves with `data-inner` and the element
 * that blurs with `data-blur` (its value is the strength: 1 for a photo, 0.6
 * for text). Photos on touch devices use two layers instead of a filter: a
 * statically blurred copy (`.print__soft`) is faded over the sharp one.
 */
export function useRack() {
  const needle = useRef<HTMLSpanElement | null>(null);
  const bar = useRef<HTMLSpanElement | null>(null);

  const setup = useCallback<WallSetup>((els) => {
    const N = els.length;
    const inners = els.map((el) => el.querySelector<HTMLElement>("[data-inner]"));
    const blurs = els.map((el) => el.querySelector<HTMLElement>("[data-blur]"));
    const strength = blurs.map((el) => Number(el?.dataset.blur) || 0);
    const sharps = els.map((el) => el.querySelector<HTMLElement>(".print__img"));
    const softs = els.map((el) => el.querySelector<HTMLElement>(".print__soft"));
    const brackets = els.map((el) => Array.from(el.querySelectorAll<HTMLElement>(".fb")));
    const lines = els.map((el) => Array.from(el.querySelectorAll<HTMLElement>("[data-ln]")));
    /** Last blur written per wall (px, 0.5 steps; -1 = filter: none). */
    const lastBlur = els.map(() => -2);

    const smallMq = window.matchMedia("(max-width: 640px)");
    const coarseMq = window.matchMedia("(pointer: coarse)");
    let rise = 28;
    let drift = 20;
    let maxBlur = 16;
    let twoLayer = false;

    const setBlur = (i: number, px: number) => {
      const el = blurs[i];
      if (!el) return;
      const v = px <= 0 ? -1 : Math.round(px * 2) / 2;
      if (v === lastBlur[i]) return;
      lastBlur[i] = v;
      el.style.filter = v <= 0 ? "none" : `blur(${v}px)`;
    };

    return {
      resize() {
        const small = smallMq.matches;
        rise = small ? 18 : 28;
        drift = small ? 13 : 20;
        maxBlur = small ? 10 : 16;
        twoLayer = coarseMq.matches;
      },
      render(c, reduce) {
        for (let i = 0; i < N; i++) {
          const st = els[i].style;
          const d = i - c;
          if (Math.abs(d) >= 1.4) {
            st.visibility = "hidden";
            continue;
          }
          const a = Math.min(Math.abs(d), 1);
          st.visibility = "visible";
          st.zIndex = String(i);
          const inner = inners[i];
          const soft = softs[i];
          const sharp = sharps[i];

          if (reduce) {
            st.opacity = String(clamp(1 - a, 0, 1));
            if (inner) inner.style.transform = "";
            setBlur(i, 0);
            if (soft) soft.style.opacity = "0";
            if (sharp) sharp.style.opacity = "";
            brackets[i].forEach((b) => (b.style.opacity = "1"));
            lines[i].forEach((ln) => {
              ln.style.transform = "";
              ln.style.opacity = "";
            });
            continue;
          }

          st.opacity = String(clamp(1 - a * 1.15, 0, 1));
          if (inner) {
            inner.style.transform =
              d > 0
                ? `translate3d(0, ${a * rise}vh, 0) scale(${1 - a * 0.08})` // rises from below, slightly small
                : `translate3d(0, ${-a * drift}vh, 0) scale(${1 + a * 0.08})`; // drifts up, slightly large
          }

          // the photo blurs; a label never does
          if (twoLayer && soft) {
            setBlur(i, 0);
            soft.style.opacity = String(a);
            if (sharp) sharp.style.opacity = String(1 - a * 0.6);
          } else {
            if (soft) soft.style.opacity = "0";
            if (sharp) sharp.style.opacity = "";
            setBlur(i, a * maxBlur * strength[i]);
          }

          const bo = String(clamp(1 - a * 7, 0, 1));
          brackets[i].forEach((b) => (b.style.opacity = bo));

          const dd = clamp(d, -1, 1);
          const lo = String(clamp(1 - Math.abs(dd) * 1.8, 0, 1));
          lines[i].forEach((ln, li) => {
            ln.style.transform = `translate3d(0, ${dd * (22 + li * 16)}px, 0)`;
            ln.style.opacity = lo;
          });
        }

        // focus scale: ∞ at the middle of every pull, 1 m (sharp) at rest
        if (needle.current) {
          const frac = c - Math.floor(c);
          const at = reduce ? 1 : Math.abs(frac - 0.5) * 2;
          needle.current.style.transform = `translateX(${(at * 100).toFixed(2)}%)`;
        }
        if (bar.current) bar.current.style.transform = `scaleX(${N > 1 ? c / (N - 1) : 0})`;
      },
    };
  }, []);

  return { setup, needle, bar };
}

"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

/**
 * Shared wall-paging engine for the exhibitions (Film Reel on Videos, Rack
 * Focus on Photography). There is no native scroll: wheel, touch and keys
 * pull a float `target` within one wall of the current `page`, and `cur` eases
 * toward it in a requestAnimationFrame loop that stops itself once still.
 *
 * What a position looks like is up to the renderer that `setup` returns. It
 * is called with `cur` every frame and writes straight to the DOM. React only
 * hears about movement through `onPageChange`.
 */

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How long a wheel pause has to be before a released gesture settles. */
const IDLE_MS = 140;
/** After a page change, wheel input waits for a gap this long (trackpad inertia). */
const INERTIA_GAP_MS = 200;
/** Past this fraction of a wall, a released gesture moves on. */
const THRESHOLD = 0.1;
/** Wheel sensitivity is measured against at most this height, so one mouse-wheel click (~100px) always passes THRESHOLD. */
const WHEEL_REF_H = 800;

export interface WallRenderer {
  /** Draw position `cur` (0 = first wall … N−1 = last). `reduce`: prefers-reduced-motion. */
  render: (cur: number, reduce: boolean) => void;
  /** Re-measure after a resize or font load; `render` follows. */
  resize?: () => void;
}

/** Builds a renderer once the walls are mounted (cache elements here, never in `render`). */
export type WallSetup = (walls: HTMLElement[]) => WallRenderer;

interface Options {
  /** The `.exhibition` element; the pager never lets it scroll. */
  container: RefObject<HTMLDivElement | null>;
  /** False keeps the engine off entirely (snap mode). */
  active: boolean;
  count: number;
  /** False while a modal or the Index is open: all input is ignored. */
  enabled: boolean;
  /** The only bridge to React state. `fromKey` is true for keyboard moves. */
  onPageChange: (page: number, fromKey: boolean) => void;
  setup: WallSetup;
}

interface Engine {
  goTo: (p: number, onArrive?: () => void) => void;
  jump: (p: number) => void;
}

export function useWallPager({ container, active, count, enabled, onPageChange, setup }: Options) {
  const walls = useRef<(HTMLElement | null)[]>([]);
  const engine = useRef<Engine | null>(null);
  const enabledRef = useRef(enabled);
  const changeRef = useRef(onPageChange);
  const setupRef = useRef(setup);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);
  useEffect(() => {
    changeRef.current = onPageChange;
  }, [onPageChange]);
  useEffect(() => {
    setupRef.current = setup;
  }, [setup]);

  useEffect(() => {
    const root = container.current;
    if (!active || !root || count === 0) return;
    const N = count;
    const els = walls.current.slice(0, N).filter((el): el is HTMLElement => !!el);
    if (els.length !== N) return;
    const renderer = setupRef.current(els);

    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = reduceMq.matches;

    let page = 0;
    let target = 0;
    let cur = 0;
    let raf = 0;
    let running = false;
    let last = 0;
    let idle = 0;
    let lockTimer = 0;
    let locked = false;
    let touching = false;
    let lastY = 0;
    let arrive: { p: number; cb: () => void } | null = null;

    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const k = reduce ? 0.2 : 0.085;
      const a = 1 - Math.pow(1 - k, dt / 16.67); // frame-rate independent
      cur += (target - cur) * a;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      renderer.render(cur, reduce);
      if (cur !== target) {
        raf = requestAnimationFrame(tick);
        return;
      }
      running = false;
      if (arrive && arrive.p === cur) {
        const cb = arrive.cb;
        arrive = null;
        cb();
      }
    };

    const wake = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const lockWheel = () => {
      locked = true;
      window.clearTimeout(lockTimer);
      lockTimer = window.setTimeout(() => {
        locked = false;
      }, INERTIA_GAP_MS);
    };

    const settle = () => {
      window.clearTimeout(idle);
      const before = page;
      const diff = target - page;
      if (diff > THRESHOLD && page < N - 1) page++;
      else if (diff < -THRESHOLD && page > 0) page--;
      target = page;
      if (page !== before) lockWheel();
      changeRef.current(page, false);
      wake();
    };

    const nudge = (delta: number, withIdle = true) => {
      // one wall per gesture: the pull never reaches past the neighbours
      target = clamp(target + delta, Math.max(0, page - 1), Math.min(N - 1, page + 1));
      if (withIdle) {
        window.clearTimeout(idle);
        idle = window.setTimeout(settle, IDLE_MS);
      }
      wake();
    };

    const goTo = (p: number, onArrive?: () => void, fromKey = false) => {
      window.clearTimeout(idle);
      page = clamp(Math.round(p), 0, N - 1);
      target = page;
      arrive = onArrive ? { p: page, cb: onArrive } : null;
      changeRef.current(page, fromKey);
      wake();
    };

    /** Straight to wall `p`, with no animation (landing on a category from Home). */
    const jump = (p: number) => {
      window.clearTimeout(idle);
      arrive = null;
      page = clamp(Math.round(p), 0, N - 1);
      target = page;
      cur = page;
      renderer.render(cur, reduce);
      changeRef.current(page, false);
    };

    engine.current = { goTo: (p, cb) => goTo(p, cb), jump };

    /* ── input ── */
    const onWheel = (e: WheelEvent) => {
      if (!enabledRef.current || e.ctrlKey) return;
      e.preventDefault();
      if (locked) {
        lockWheel();
        return;
      }
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      nudge((dy / Math.min(window.innerHeight, WHEEL_REF_H)) * 0.9);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!enabledRef.current || e.touches.length !== 1) return;
      touching = true;
      lastY = e.touches[0].clientY;
      window.clearTimeout(idle);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touching || !enabledRef.current) return;
      e.preventDefault();
      const y = e.touches[0].clientY;
      nudge((-(y - lastY) / window.innerHeight) * 1.4, false);
      lastY = y;
    };
    const onTouchEnd = () => {
      if (!touching) return;
      touching = false;
      settle();
    };

    const onKey = (e: KeyboardEvent) => {
      if (!enabledRef.current || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
      let to: number | null = null;
      switch (e.key) {
        case "ArrowDown":
        case "PageDown":
        case "j":
          to = page + 1;
          break;
        case "ArrowUp":
        case "PageUp":
        case "k":
          to = page - 1;
          break;
        case " ":
          if (t?.closest("button, a")) return; // let Space press the focused control
          to = e.shiftKey ? page - 1 : page + 1;
          break;
        case "Home":
          to = 0;
          break;
        case "End":
          to = N - 1;
          break;
      }
      if (to === null) return;
      e.preventDefault();
      goTo(to, undefined, true);
    };

    const redraw = () => {
      renderer.resize?.();
      renderer.render(cur, reduce);
    };
    const onReduce = () => {
      reduce = reduceMq.matches;
      redraw();
    };
    // focus() can scroll an overflow:hidden box; the pager never scrolls
    const onScroll = () => {
      root.scrollTop = 0;
      root.scrollLeft = 0;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", redraw);
    reduceMq.addEventListener("change", onReduce);
    root.addEventListener("scroll", onScroll);
    // measurements shift slightly once the web fonts arrive
    let alive = true;
    document.fonts?.ready
      .then(() => {
        if (alive) redraw();
      })
      .catch(() => {});

    redraw();

    return () => {
      alive = false;
      engine.current = null;
      cancelAnimationFrame(raf);
      window.clearTimeout(idle);
      window.clearTimeout(lockTimer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", redraw);
      reduceMq.removeEventListener("change", onReduce);
      root.removeEventListener("scroll", onScroll);
    };
  }, [container, active, count]);

  const goTo = useCallback((p: number, onArrive?: () => void) => {
    engine.current?.goTo(p, onArrive);
  }, []);

  const jump = useCallback((p: number) => {
    engine.current?.jump(p);
  }, []);

  const wallRef = useCallback(
    (i: number) => (el: HTMLElement | null) => {
      walls.current[i] = el;
    },
    [],
  );

  return { wallRef, goTo, jump };
}

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

/**
 * Infinite, horizontally scrolling gallery engine.
 *
 * Position is a continuous number measured in "items": 0 means item 0 sits in
 * the centre, 2.5 means we are halfway between items 2 and 3. Each rendered
 * slot gets its transform written directly to the DOM every animation frame,
 * so scrolling never re-renders React — only the slot range changes.
 *
 * Inputs supported: mouse wheel, trackpad (both axes), click-and-drag,
 * touch swipe, and programmatic steps (keyboard arrows).
 */

export interface GalleryDims {
  /** Large (active) card size in px. */
  lw: number;
  lh: number;
  /** Small card width in px (same aspect ratio as the large one). */
  sw: number;
  gap: number;
}

const ASPECT = 1.5;
const START_POS = 1.6;

export function computeDims(vw: number, vh: number): GalleryDims {
  let lw: number;
  let ratio: number;
  let gap: number;
  if (vw < 640) {
    // phones: one dominant card with neighbours peeking in
    lw = Math.min(vw * 0.64, (vh * 0.42) * ASPECT);
    ratio = 0.52;
    gap = 4;
  } else if (vw < 1024) {
    lw = Math.min(vw * 0.4, (vh * 0.42) * ASPECT);
    ratio = 0.56;
    gap = 4;
  } else {
    // desktop — proportions taken from the reference (240 / 873 ≈ 0.275)
    lw = Math.min(vw * 0.275, (vh * 0.44) * ASPECT);
    ratio = 0.585;
    gap = Math.max(3, Math.round(vw * 0.0035));
  }
  lw = Math.round(lw);
  return { lw, lh: Math.round(lw / ASPECT), sw: Math.round(lw * ratio), gap };
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const wrap = (i: number, n: number) => ((i % n) + n) % n;

interface Options {
  count: number;
  /** Disable input (e.g. while a modal is open). */
  enabled: boolean;
  /** Reset key — changing it recentres the gallery (e.g. a filter change). */
  resetKey?: string;
  /** Called when the visitor scrolls up while the first card is centred. */
  onLeaveStart?: () => void;
}

/** Viewport size as "width x height"; the server (and first paint) assume a desktop. */
const SERVER_VIEWPORT = "1440x900";
const readViewport = () => `${window.innerWidth}x${window.innerHeight}`;
function watchViewport(onChange: () => void) {
  let t = 0;
  const onResize = () => {
    window.clearTimeout(t);
    t = window.setTimeout(onChange, 60);
  };
  window.addEventListener("resize", onResize);
  return () => {
    window.removeEventListener("resize", onResize);
    window.clearTimeout(t);
  };
}

export function useHorizontalGallery({ count, enabled, resetKey, onLeaveStart }: Options) {
  const stageRef = useRef<HTMLElement | null>(null);
  const slotEls = useRef(new Map<number, HTMLElement>());
  const refCache = useRef(new Map<number, (el: HTMLElement | null) => void>());

  const viewport = useSyncExternalStore(watchViewport, readViewport, () => SERVER_VIEWPORT);
  const [vw, vh] = viewport.split("x").map(Number);
  const dims = useMemo(() => computeDims(vw, vh), [vw, vh]);
  const [base, setBase] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  /** Slot the visitor has selected by hovering (null = the centred card is current). */
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);

  // mutable engine state
  const pos = useRef(START_POS); // start slightly offset so the row glides in on load
  const target = useRef(0);
  const raf = useRef(0);
  const lastT = useRef(0);
  const baseRef = useRef(0);
  // latest values for the event handlers and the animation loop
  const dimsRef = useRef(dims);
  const enabledRef = useRef(enabled);
  const countRef = useRef(count);
  const leaveRef = useRef(onLeaveStart);
  useLayoutEffect(() => {
    dimsRef.current = dims;
    enabledRef.current = enabled;
    countRef.current = count;
    leaveRef.current = onLeaveStart;
  });
  const snapTimer = useRef(0);
  /** Card the current wheel gesture started from (null = no gesture). */
  const wheelStart = useRef<number | null>(null);
  const drag = useRef({ active: false, startX: 0, startPos: 0, lastX: 0, lastT: 0, vel: 0, moved: 0 });
  const suppressClick = useRef(false);
  const isDraggingRef = useRef(false);
  // which card is enlarged: follows the centre, or the hovered card
  const hover = useRef<number | null>(null);
  const focusPos = useRef(START_POS);
  const tracking = useRef(true); // true → focus is locked to the scroll position

  const unit = dims.sw + dims.gap;

  /** Write every slot's transform for the current position. */
  const apply = useCallback(() => {
    const { lw, sw, gap } = dimsRef.current;
    const u = sw + gap;
    const extra = (lw - sw) / 2;
    const p = pos.current;
    const f = tracking.current ? p : focusPos.current;
    slotEls.current.forEach((el, i) => {
      // size comes from distance to the enlarged card; the row is laid out
      // around it so the enlarged card stays where it is and neighbours make room
      const d = i - f;
      const ad = Math.abs(d);
      const e = smooth(Math.min(ad, 1));
      const x = (i - p) * u + Math.sign(d) * e * extra;
      const w = sw + (lw - sw) * (1 - e);
      el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      el.style.setProperty("--s", (w / lw).toFixed(4));
      el.style.setProperty("--focus", clamp(1 - ad * 2.5, 0, 1).toFixed(3));
      el.style.zIndex = String(100 - Math.min(99, Math.round(ad * 10)));
    });
    const r = Math.round(p);
    if (r !== baseRef.current) {
      baseRef.current = r;
      setBase(r);
    }
  }, []);

  const tickRef = useRef<(t: number) => void>(() => {});
  useEffect(() => {
    tickRef.current = (t: number) => {
      const dt = Math.min(0.05, (t - lastT.current) / 1000 || 0.016);
      lastT.current = t;
      if (!drag.current.active) {
        const k = 1 - Math.exp(-dt * 8.5);
        pos.current += (target.current - pos.current) * k;
        if (Math.abs(target.current - pos.current) < 0.0005) pos.current = target.current;
      }
      if (!tracking.current) {
        const goal = hover.current ?? pos.current;
        const kf = 1 - Math.exp(-dt * 9);
        focusPos.current += (goal - focusPos.current) * kf;
        if (Math.abs(goal - focusPos.current) < 0.0005) {
          focusPos.current = goal;
          if (hover.current === null) tracking.current = true; // back on the centre card
        }
      }
      apply();
      const focusSettled = tracking.current || focusPos.current === (hover.current ?? pos.current);
      if (drag.current.active || pos.current !== target.current || !focusSettled) {
        raf.current = requestAnimationFrame((n) => tickRef.current(n));
      } else {
        raf.current = 0;
      }
    };
  }, [apply]);

  const kick = useCallback(() => {
    if (!raf.current) {
      lastT.current = performance.now();
      raf.current = requestAnimationFrame((n) => tickRef.current(n));
    }
  }, []);

  const scheduleSnap = useCallback(
    (ms: number) => {
      window.clearTimeout(snapTimer.current);
      snapTimer.current = window.setTimeout(() => {
        const from = wheelStart.current;
        wheelStart.current = null;
        const t = target.current;
        if (from === null) {
          target.current = Math.round(t);
        } else {
          // even a small, deliberate scroll advances one card
          const moved = t - from;
          if (Math.abs(moved) < 0.12) target.current = from;
          else if (Math.abs(moved) < 1) target.current = from + Math.sign(moved);
          else target.current = Math.round(t);
        }
        kick();
      }, ms);
    },
    [kick],
  );

  /** Hand the enlargement back to the centred card. */
  const releaseHover = useCallback(() => {
    if (hover.current === null) return;
    hover.current = null;
    setHoverSlot(null);
    kick();
  }, [kick]);

  /** Enlarge the hovered card; the previously current card shrinks back. */
  const hoverOn = useCallback(
    (slot: number) => {
      if (drag.current.active || !enabledRef.current) return;
      if (tracking.current) {
        focusPos.current = pos.current;
        tracking.current = false;
      }
      hover.current = slot;
      setHoverSlot(slot);
      kick();
    },
    [kick],
  );

  /** Move by n items (keyboard / buttons), starting from the current card. */
  const step = useCallback(
    (n: number) => {
      const from = hover.current ?? Math.round(target.current);
      releaseHover();
      target.current = from + n;
      kick();
    },
    [kick, releaseHover],
  );

  /** Bring a given slot to the centre. */
  const goTo = useCallback(
    (slot: number) => {
      target.current = slot;
      kick();
    },
    [kick],
  );

  /** Put a given slot in the centre straight away, gliding in the last little bit. */
  const jumpTo = useCallback(
    (slot: number) => {
      window.clearTimeout(snapTimer.current);
      wheelStart.current = null;
      hover.current = null;
      setHoverSlot(null);
      tracking.current = true;
      // under half a card, so the slot is the centred one from the first frame
      pos.current = slot + 0.45;
      target.current = slot;
      apply();
      kick();
    },
    [apply, kick],
  );

  /** Stable ref callback per slot index. */
  const slotRef = useCallback(
    (i: number) => {
      let fn = refCache.current.get(i);
      if (!fn) {
        fn = (el: HTMLElement | null) => {
          if (el) slotEls.current.set(i, el);
          else {
            slotEls.current.delete(i);
            refCache.current.delete(i);
          }
        };
        refCache.current.set(i, fn);
      }
      return fn;
    },
    [],
  );

  /** True once after a drag, so the release doesn't count as a click. */
  const consumeDragClick = useCallback(() => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return true;
    }
    return false;
  }, []);

  // initial glide-in + clean up
  useEffect(() => {
    kick();
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      window.clearTimeout(snapTimer.current);
    };
  }, [kick]);

  // recentre when the list changes (filtering)
  const firstReset = useRef(true);
  useEffect(() => {
    if (firstReset.current) {
      firstReset.current = false;
      return;
    }
    pos.current = 0.9;
    target.current = 0;
    hover.current = null;
    setHoverSlot(null);
    tracking.current = true;
    kick();
  }, [resetKey, count, kick]);

  // whenever the slot range or sizes change, position the new nodes immediately
  useLayoutEffect(() => {
    apply();
  }, [apply, base, dims, count]);

  // wheel + trackpad (anywhere on the page, like the reference)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!enabledRef.current || countRef.current === 0) return;
      e.preventDefault();
      let delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= window.innerWidth;
      // scrolling up while resting on the first card leaves the gallery
      if (
        leaveRef.current &&
        delta < 0 &&
        Math.abs(e.deltaY) >= Math.abs(e.deltaX) &&
        wheelStart.current === null &&
        Math.round(target.current) === 0 &&
        Math.abs(pos.current) < 0.05
      ) {
        leaveRef.current();
        return;
      }
      releaseHover();
      if (wheelStart.current === null) wheelStart.current = Math.round(target.current);
      const u = dimsRef.current.sw + dimsRef.current.gap;
      // cap a single event so a mouse "notch" moves roughly one card
      target.current += clamp(delta / u, -1.2, 1.2) * 0.85;
      kick();
      scheduleSnap(140);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [kick, scheduleSnap, releaseHover]);

  // drag / swipe
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onDown = (e: PointerEvent) => {
      if (!enabledRef.current || e.button !== 0 || countRef.current === 0) return;
      window.clearTimeout(snapTimer.current);
      wheelStart.current = null;
      const d = drag.current;
      d.active = true;
      d.startX = d.lastX = e.clientX;
      d.startPos = pos.current;
      d.lastT = performance.now();
      d.vel = 0;
      d.moved = 0;
      suppressClick.current = false;
      kick();
    };
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active) return;
      const u = dimsRef.current.sw + dimsRef.current.gap;
      const dx = e.clientX - d.startX;
      d.moved = Math.max(d.moved, Math.abs(dx));
      if (d.moved > 6) {
        if (!isDraggingRef.current) {
          isDraggingRef.current = true;
          releaseHover();
          setIsDragging(true);
        }
        if (e.cancelable) e.preventDefault();
      }
      const now = performance.now();
      const dt = Math.max(1, now - d.lastT) / 1000;
      const instant = -(e.clientX - d.lastX) / u / dt;
      d.vel = d.vel * 0.7 + instant * 0.3;
      d.lastX = e.clientX;
      d.lastT = now;
      pos.current = d.startPos - dx / u;
      target.current = pos.current;
    };
    const onUp = () => {
      const d = drag.current;
      if (!d.active) return;
      d.active = false;
      if (d.moved > 6) suppressClick.current = true;
      isDraggingRef.current = false;
      setIsDragging(false);
      // stale velocity (finger held still) shouldn't fling
      const idle = performance.now() - d.lastT > 90;
      const fling = idle ? 0 : clamp(d.vel * 0.22, -4, 4);
      target.current = Math.round(pos.current + fling);
      kick();
    };

    stage.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      stage.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [kick, releaseHover]);

  const radius = Math.ceil(vw / 2 / unit) + 2;
  const slots = useMemo(() => {
    if (count === 0) return [];
    const out: number[] = [];
    for (let i = base - radius; i <= base + radius; i++) out.push(i);
    return out;
  }, [base, radius, count]);

  /** The enlarged ("current") slot: the hovered card, otherwise the centred one. */
  const current = hoverSlot ?? base;
  const activeIndex = count ? wrap(current, count) : -1;

  return { stageRef, dims, slots, base, current, activeIndex, isDragging, slotRef, step, goTo, jumpTo, hoverOn, consumeDragClick };
}

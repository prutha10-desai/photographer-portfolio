"use client";

import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import Image from "next/image";
import { info, type Polaroid } from "@/data/info";
import { loaderFor } from "@/lib/cloudinary";

/** ms without input before the light starts to wander by itself. */
const IDLE_MS = 2500;
/** Each frame the light covers this share of the distance to its target. */
const EASE = 0.18;
const PHONE = "(max-width: 640px)";
const TABLET = "(max-width: 1024px)";
/** Largest print scale on tablets and phones (desktop: full size). */
const TABLET_SCALE = 0.78;
const PHONE_SCALE = 0.5;
/** Phones: a band gets another row of prints rather than shrinking them below this. */
const PHONE_MIN_SCALE = 0.4;
/** Phones: minimum space between prints, in px. */
const PHONE_GAP = 10;
/** Vertical travel of the float animation (±12px), in px. */
const FLOAT = 24;

/** A print's frame size and the box it fills once tilted, at full size. */
function bounds(p: Polaroid) {
  const fw = p.w + 24;
  const fh = p.h + 12 + 46;
  const r = (p.rot * Math.PI) / 180;
  const cos = Math.abs(Math.cos(r));
  const sin = Math.abs(Math.sin(r));
  return { fw, fh, bw: fw * cos + fh * sin, bh: fw * sin + fh * cos };
}

interface Props {
  /** The portrait: polaroids are kept out of a column as wide as it. */
  portraitRef: RefObject<HTMLElement | null>;
  /** The layer that holds the polaroids (InfoPage writes --dim on it while scrolling). */
  layerRef: RefObject<HTMLDivElement | null>;
}

/**
 * Fixed background of the Info page: floating polaroids, a spotlight that
 * follows the pointer or finger (and wanders when idle), and a ring cursor.
 * Everything here is decorative (aria-hidden) and never takes pointer events.
 * Nothing re-renders after mount: layout and light are written straight to styles.
 */
export function Darkroom({ portraitRef, layerRef }: Props) {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ringRef = useRef<HTMLSpanElement | null>(null);

  // ───────── Layout: keep every polaroid in the side margins, clear of the portrait ─────────
  useEffect(() => {
    const layer = layerRef.current;
    const portrait = portraitRef.current;
    if (!layer || !portrait) return;

    const phoneQuery = window.matchMedia(PHONE);
    const tabletQuery = window.matchMedia(TABLET);

    const layout = () => {
      const vw = layer.clientWidth;
      const vh = layer.clientHeight;
      const pw = portrait.getBoundingClientRect().width;
      const phone = phoneQuery.matches;
      const gutter = phone ? 14 : 44;
      const band = Math.max(0, (vw - pw) / 2 - gutter);
      const slot = vh / 4;
      // prints never grow past this: full size on desktop, smaller on tablets and phones
      const cap = phone ? PHONE_SCALE : tabletQuery.matches ? TABLET_SCALE : 1;

      if (phone) {
        layoutPhone(vw, vh, gutter);
        layer.classList.add("is-laid-out");
        return;
      }

      info.polaroids.forEach((p, i) => {
        const el = cardRefs.current[i];
        if (!el) return;
        el.hidden = false;
        const { fw, fh, bw, bh: bh0 } = bounds(p);
        const bh = bh0 + FLOAT; // + the float travel

        let s = Math.min(cap, (0.96 * band) / bw, (0.92 * slot) / bh);
        // too narrow: show half-size prints peeking in from the edge, inner edge on the keep-out line
        const peek = s < 0.5;
        if (peek) s = Math.min(0.5, (0.92 * slot) / bh);
        const half = (s * bw) / 2;
        const d = peek ? band - half : half + p.inset * Math.max(0, band - 2 * half);

        const cx = p.side === "L" ? d : vw - d;
        const cy = p.y * vh;
        el.style.transform = `translate(${(cx - fw / 2).toFixed(1)}px, ${(cy - fh / 2).toFixed(1)}px) rotate(${p.rot}deg) scale(${s.toFixed(4)})`;
      });
      layer.classList.add("is-laid-out");
    };

    /**
     * Phones: a band of prints at the top of the screen and one at the bottom.
     * Each band is split into as few rows as keeps the prints readable, and each
     * row is spread across the width using the prints' rotated bounding boxes,
     * so no two prints (float travel included) ever overlap.
     */
    const layoutPhone = (vw: number, vh: number, gutter: number) => {
      const bands: Record<"top" | "bottom", number[]> = { top: [], bottom: [] };
      info.polaroids.forEach((p, i) => {
        const el = cardRefs.current[i];
        if (!el) return;
        el.hidden = !p.phone;
        if (p.phone) bands[p.phone].push(i);
      });

      const avail = vw - 2 * gutter;
      const place = (idx: number[], fromTop: boolean) => {
        if (!idx.length) return;
        const boxes = idx.map((i) => bounds(info.polaroids[i]));
        // fewest rows that still lets the prints reach PHONE_MIN_SCALE
        let rows: number[][] = [];
        let s = 0;
        for (let n = 1; n <= idx.length; n++) {
          const per = Math.ceil(idx.length / n);
          const split = Array.from({ length: n }, (_, r) => boxes.map((_, k) => k).slice(r * per, (r + 1) * per)).filter((r) => r.length);
          const fit = Math.min(
            PHONE_SCALE,
            ...split.map((r) => (avail - PHONE_GAP * (r.length - 1)) / r.reduce((a, k) => a + boxes[k].bw, 0)),
          );
          rows = split;
          s = fit;
          if (fit >= PHONE_MIN_SCALE) break;
        }

        const rowH = rows.map((r) => Math.max(...r.map((k) => boxes[k].bh * s)) + FLOAT);
        const total = rowH.reduce((a, h) => a + h, 0) + PHONE_GAP * (rows.length - 1);
        let y = fromTop ? vh * 0.04 : vh * 0.97 - total;
        rows.forEach((r, ri) => {
          const widths = r.map((k) => boxes[k].bw * s);
          const free = avail - widths.reduce((a, w) => a + w, 0);
          const gap = free / (r.length + 1); // spread evenly, with equal space at the edges
          let x = gutter + gap;
          const cy = y + rowH[ri] / 2;
          r.forEach((k, j) => {
            const p = info.polaroids[idx[k]];
            const { fw, fh } = boxes[k];
            const cx = x + widths[j] / 2;
            // the card shrinks and turns about its centre: translate its unscaled box so the centre lands on (cx, cy)
            cardRefs.current[idx[k]]!.style.transform = `translate(${(cx - fw / 2).toFixed(1)}px, ${(cy - fh / 2).toFixed(1)}px) rotate(${p.rot}deg) scale(${s.toFixed(4)})`;
            x += widths[j] + gap;
          });
          y += rowH[ri] + PHONE_GAP;
        });
      };
      place(bands.top, true);
      place(bands.bottom, false);
    };

    layout();
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(layout);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(portrait);
    ro.observe(layer);
    window.addEventListener("resize", schedule);
    phoneQuery.addEventListener("change", schedule);
    tabletQuery.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", schedule);
      phoneQuery.removeEventListener("change", schedule);
      tabletQuery.removeEventListener("change", schedule);
    };
  }, [layerRef, portraitRef]);

  // ───────── Spotlight + ring: one rAF loop writing --mx / --my on <html> ─────────
  useEffect(() => {
    const root = document.documentElement;
    const ring = ringRef.current;
    // reduced motion: the light rests at 50vw / 45vh (CSS), nothing follows or wanders
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let x = window.innerWidth / 2;
    let y = window.innerHeight * 0.45;
    let tx = x;
    let ty = y;
    let lastX = NaN;
    let lastY = NaN;
    let lastInput = -Infinity;
    let idleSince = 0;
    let raf = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - lastInput > IDLE_MS) {
        // idle: drift along a slow figure, easing in from wherever the pointer was left
        if (!idleSince) idleSince = now;
        const t = now / 1000;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const wx = w / 2 + Math.sin(t * 0.42) * w * 0.38;
        const wy = h / 2 + Math.sin(t * 0.67) * h * 0.3;
        const k = Math.min(1, (now - idleSince) / 2000) * 0.25 + 0.01;
        tx += (wx - tx) * k;
        ty += (wy - ty) * k;
      } else idleSince = 0;

      x += (tx - x) * EASE;
      y += (ty - y) * EASE;
      if (Math.abs(x - lastX) < 0.1 && Math.abs(y - lastY) < 0.1) return;
      lastX = x;
      lastY = y;
      root.style.setProperty("--mx", `${x.toFixed(1)}px`);
      root.style.setProperty("--my", `${y.toFixed(1)}px`);
    };

    const aim = (cx: number, cy: number) => {
      tx = cx;
      ty = cy;
      lastInput = performance.now();
    };
    const onPointer = (e: PointerEvent) => {
      aim(e.clientX, e.clientY);
      if (e.pointerType === "mouse") ring?.classList.add("is-on");
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) aim(t.clientX, t.clientY);
    };

    const start = () => {
      if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    start();
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      document.removeEventListener("visibilitychange", onVisibility);
      root.style.removeProperty("--mx");
      root.style.removeProperty("--my");
    };
  }, []);

  return (
    <>
      <div className="dr-layer" ref={layerRef} aria-hidden="true">
        {info.polaroids.map((p, i) => (
          <PolaroidCard
            key={p.caption}
            p={p}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
          />
        ))}
      </div>
      <div className="dr-spot" aria-hidden="true" />
      <span className="dr-ring" ref={ringRef} aria-hidden="true" />
    </>
  );
}

function PolaroidCard({ p, ref }: { p: Polaroid; ref: (el: HTMLDivElement | null) => void }) {
  const fw = p.w + 24;
  const fh = p.h + 12 + 46;
  return (
    <div className="dr-card" ref={ref} style={{ width: fw, height: fh }}>
      <div className="dr-float" style={{ animationDelay: `${p.delay}s` }}>
        <div className="pol">
          <div className="pol__photo" style={{ width: p.w, height: p.h, "--tone": p.tone } as CSSProperties}>
            {p.src && <Image src={p.src} loader={loaderFor(p.src)} alt="" fill sizes={`${p.w}px`} className="pol__img" />}
          </div>
          <p className="pol__caption">{p.caption}</p>
        </div>
      </div>
    </div>
  );
}

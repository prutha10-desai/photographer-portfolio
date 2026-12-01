"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import { isRemoteMedia, resolveMediaUrl } from "@/lib/media";
import { INTRO_DONE_EVENT, introPending } from "@/lib/intro/gate";

/**
 * Entrance wall with a "focus pull": moving the pointer across the wall racks
 * focus between the title and the photo behind it, like a lens.
 *
 * Everything that changes per frame is written as CSS variables on the root
 * (`--f`, `--tblur`, `--bgblur`, `--bgmix`) inside requestAnimationFrame, so
 * React never re-renders while the pointer moves. The background never
 * animates a blur radius: a sharp copy and a copy blurred once are crossfaded.
 */

interface Props {
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Scrolls to the first room. Leave out to hide ENTER (nothing to show yet). */
  onEnter?: () => void;
  /** Full-bleed background photo (path in public/ or URL). */
  image?: string;
  /**
   * Set by the Rack Focus pager, where the entrance never leaves the DOM:
   * false stops the pointer tracking and idle wander, true resumes them.
   * Left out, an IntersectionObserver decides.
   */
  active?: boolean;
}

const SCALE = ["0.5", "0.7", "1", "1.5", "3", "∞ m"];
const IN_FOCUS = 0.12;
const IDLE_AFTER = 2500;
const TAP_HOLD = 3000;

/** Seeded PRNG, so the bokeh lands in the same places on server and client. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BOKEH_COLOURS = ["rgba(240,163,94,.55)", "rgba(242,238,230,.35)", "rgba(217,167,127,.5)", "rgba(159,180,192,.35)"];

const BOKEH: CSSProperties[] = (() => {
  const rand = mulberry32(20260517);
  return Array.from({ length: 16 }, () => {
    const size = Math.round(40 + rand() * 140);
    return {
      width: size,
      height: size,
      left: `${(rand() * 100).toFixed(2)}%`,
      top: `${(rand() * 100).toFixed(2)}%`,
      "--c": BOKEH_COLOURS[Math.floor(rand() * BOKEH_COLOURS.length)],
      animationDelay: `-${(rand() * 12).toFixed(2)}s`,
    } as CSSProperties;
  });
})();

export function FocusEntrance({ eyebrow, title, subtitle, onEnter, image, active }: Props) {
  const root = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(active);
  /** Set by the focus effect while it runs: tells it whether it's on screen. */
  const setOnScreen = useRef<((on: boolean) => void) | null>(null);
  const state = useRef<HTMLSpanElement | null>(null);
  const holdUntil = useRef(0);
  const url = resolveMediaUrl(image);

  useEffect(() => {
    const el = root.current;
    const caption = state.current;
    if (!el || !caption) return;

    let focused = true;
    let painted = -1;
    const paint = (f: number) => {
      if (Math.abs(f - painted) < 0.0005) return;
      painted = f;
      const off = Math.min(1, Math.abs(f - 0.5) * 2);
      el.style.setProperty("--f", f.toFixed(4));
      el.style.setProperty("--tblur", `${(off * 14).toFixed(2)}px`);
      el.style.setProperty("--bgblur", `${(2 + (1 - off) * 16).toFixed(2)}px`);
      el.style.setProperty("--bgmix", (1 - off).toFixed(3));
      const now = off < IN_FOCUS;
      if (now !== focused) {
        focused = now;
        el.classList.toggle("is-focused", now);
        caption.textContent = now ? "In focus" : "Focusing…";
      }
    };

    // reduced motion: a still, in-focus entrance
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(0.5);
      return;
    }

    const speed = window.matchMedia("(pointer: coarse)").matches ? 0.35 : 0.5;
    let f = 0.5;
    let target = 0.5;
    let lastInput = performance.now();
    let raf = 0;
    let onScreen = false;
    // waits while the first-visit intro still covers the page
    let visible = !document.hidden && !introPending();
    let left = 0;
    let width = 1;

    const measure = () => {
      const r = el.getBoundingClientRect();
      left = r.left;
      width = r.width || 1;
    };

    const tick = (now: number) => {
      raf = 0;
      const idle = now - lastInput > IDLE_AFTER;
      if (now < holdUntil.current) target = 0.5;
      else if (idle) target = 0.5 + Math.sin((now / 1000) * speed) * 0.45;
      f += (target - f) * (idle ? 0.05 : 0.18);
      paint(f);
      raf = requestAnimationFrame(tick);
    };

    const aim = (x: number) => {
      target = Math.min(1, Math.max(0, (x - left) / width));
      lastInput = performance.now();
      holdUntil.current = 0;
    };
    const onMove = (e: PointerEvent) => {
      // fingers come in through the touch events below (pointer events stop once a pan starts)
      if (e.pointerType === "touch") return;
      aim(e.clientX);
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) aim(t.clientX);
    };

    let running = false;
    const sync = () => {
      const run = onScreen && visible;
      if (run === running) return;
      running = run;
      if (run) {
        measure();
        lastInput = performance.now();
        el.addEventListener("pointermove", onMove, { passive: true });
        el.addEventListener("touchstart", onTouch, { passive: true });
        el.addEventListener("touchmove", onTouch, { passive: true });
        window.addEventListener("resize", measure);
        raf = requestAnimationFrame(tick);
      } else {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("touchstart", onTouch);
        el.removeEventListener("touchmove", onTouch);
        window.removeEventListener("resize", measure);
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    let io: IntersectionObserver | null = null;
    if (activeRef.current === undefined) {
      io = new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        sync();
      });
      io.observe(el);
    } else {
      onScreen = activeRef.current;
      sync();
    }
    setOnScreen.current = (on) => {
      onScreen = on;
      sync();
    };
    const onVisibility = () => {
      visible = !document.hidden && !introPending();
      sync();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(INTRO_DONE_EVENT, onVisibility);

    return () => {
      setOnScreen.current = null;
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(INTRO_DONE_EVENT, onVisibility);
      onScreen = false;
      sync();
    };
  }, []);

  // the pager says whether this wall is the current one
  useEffect(() => {
    activeRef.current = active;
    if (active !== undefined) setOnScreen.current?.(active);
  }, [active]);

  // tapping the title snaps it sharp for a moment
  const snap = () => {
    holdUntil.current = performance.now() + TAP_HOLD;
  };

  const photo = (cls: string, lead: boolean) =>
    url && (
      <div className={`fe__photo ${cls}`}>
        <Image
          src={url}
          alt=""
          fill
          sizes="100vw"
          {...(lead ? { preload: true } : { loading: "eager" as const })}
          unoptimized={isRemoteMedia(url)}
          draggable={false}
        />
      </div>
    );

  return (
    <div
      ref={root}
      className="fe is-focused"
      data-inner=""
      style={{ "--f": 0.5, "--tblur": "0px", "--bgblur": "18px", "--bgmix": 1 } as CSSProperties}
    >
      <div className="fe__bg" aria-hidden="true">
        {photo("fe__photo--sharp", true)}
        <div className="fe__soft">
          {photo("fe__photo--soft", false)}
          {BOKEH.map((style, i) => (
            <span key={i} className="fe__disc" style={style} />
          ))}
        </div>
        <div className="fe__vignette" />
      </div>

      <div className="fe__brackets" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <div className="fe__text" data-blur="0.6">
        <p className="smallcaps fe__eyebrow fe__rise" style={{ "--i": 0 } as CSSProperties} data-ln="">
          {eyebrow}
        </p>
        <h1 className="fe__title fe__rise" style={{ "--i": 1 } as CSSProperties} onClick={snap} data-ln="">
          {title}
        </h1>
        <p className="entrance__line fe__line fe__rise" style={{ "--i": 2 } as CSSProperties} data-ln="">
          {subtitle}
        </p>
        {onEnter && (
          <button
            type="button"
            className="link entrance__enter fe__enter fe__rise"
            style={{ "--i": 3 } as CSSProperties}
            onClick={onEnter}
            data-entrance-enter=""
            data-wall-focus=""
            data-ln=""
          >
            Enter
            <span className="entrance__stem" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="fe__scale" aria-hidden="true">
        <div className="xs fe__labels">
          {SCALE.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div className="fe__ruler">
          <span className="fe__track">
            <span className="fe__index" />
          </span>
        </div>
        <p className="xs fe__caption">
          <span className="fine">Move across to pull focus</span>
          <span className="coarse">Drag across to pull focus</span> · <span ref={state}>In focus</span>
        </p>
      </div>
    </div>
  );
}

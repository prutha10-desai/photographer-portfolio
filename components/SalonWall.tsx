"use client";

import { memo, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type Ref } from "react";
import type { Project } from "@/types/project";
import type { Via } from "./HomeStage";
import { hangSalon, type HungWork } from "@/data/salon";
import { resolveMediaUrl } from "@/lib/media";
import { MediaImage } from "./Media";
import { CategoryIndex } from "./home/CategoryIndex";

/**
 * Home, after "Enter": the works hang salon-style on a dark wall. The wall and
 * each frame drift with the pointer at different depths, like looking around
 * a room. Pointer input only writes --nx / --ny on the section (in rAF); every
 * transform is a calc() in salon.css, so nothing re-renders as the mouse moves.
 *
 * Frames hang inside a safe area (clear of the nav, the bottom bar and the
 * screen edges) and are scaled together to the largest size at which no two
 * frames or labels touch, so the wall fits any screen without crowding.
 *
 * Tablets held upright rehang the wall as 3 · 3 · 2 (salon.css + TABLET_HANG).
 * On phones (≤ 640px, or a phone held sideways) the wall becomes a vertical
 * column instead, and the Category Index hangs at its end (elsewhere it is
 * Home's third scene).
 *
 * The entrance from the hero is played by HomeStage, on the elements parts() hands out.
 */
export interface SalonParts {
  /** The scene element (a direct child of the stage). */
  root: HTMLElement;
  scroller: HTMLElement;
  /** The frame container; it carries the perspective for the frames' rise. */
  wall: HTMLElement;
  /** The wall background and its shading, which fade in behind the frames. */
  layers: HTMLElement[];
  bar: HTMLElement | null;
  slots: HTMLElement[];
}

export interface SalonHandle {
  parts: () => SalonParts | null;
  focusFirst: () => void;
  /** Column: scroll straight to the Category Index at the end (no animation) and focus its title. */
  showIndex: () => void;
}

interface Props {
  projects: Project[];
  /** Another scene is showing. */
  hidden: boolean;
  /** Input is live (false while hidden, mid-move, or while a project is open). */
  enabled: boolean;
  /** A move between the scenes is playing: frames sit still at their slots. */
  busy: boolean;
  onOpen: (project: Project) => void;
  /** "Back", ↑ / PageUp, or a scroll up / swipe down while at the top: back to the hero. */
  onBack?: (via?: Via) => void;
  /** Down / PageDown / Space, a scroll down or a swipe up at the bottom: on to the Category Index (not in the column). */
  onNext?: (via?: Via) => void;
  /** The phone / touch column is showing (COLUMN matches): the Category Index is rendered at its end. */
  column?: boolean;
  ref?: Ref<SalonHandle>;
}

export const COLUMN = "(max-width: 640px), (orientation: landscape) and (max-height: 560px)";
/** Tablet held upright: the 3 · 3 · 2 rehang, frames at 68% of the 834px design. */
const TABLET_PORTRAIT = "(min-width: 641px) and (max-width: 1024px) and (orientation: portrait)";
const STILL = "(prefers-reduced-motion: reduce)";
/** Frame scale (--k) limits: design px × k. */
const K_MIN = 0.3;
const K_MAX = 1.15;
const K_MAX_TABLET = 0.9;
const IDLE_MS = 2500;

const pad = (n: number) => String(n).padStart(2, "0");

export function SalonWall({ projects, hidden, enabled, busy, onOpen, onBack, onNext, column = false, ref }: Props) {
  const { works, height, tabletHeight } = useMemo(() => hangSalon(projects), [projects]);
  const shown = !hidden;
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const wallRef = useRef<HTMLDivElement | null>(null);
  const hangRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLElement | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      parts: () => {
        const root = sectionRef.current;
        const scroller = scrollRef.current;
        const wall = wallRef.current;
        if (!root || !scroller || !wall) return null;
        return {
          root,
          scroller,
          wall,
          layers: Array.from(root.querySelectorAll<HTMLElement>(".salon__bg, .salon__fade")),
          bar: barRef.current,
          slots: Array.from(wall.querySelectorAll<HTMLElement>(".salon-slot")),
        };
      },
      focusFirst: () => wallRef.current?.querySelector<HTMLElement>(".fr")?.focus({ preventScroll: true }),
      showIndex: () => {
        const scroller = scrollRef.current;
        const index = scroller?.querySelector<HTMLElement>(".qa");
        if (!scroller || !index) return;
        scroller.scrollTop = index.offsetTop;
        index.querySelector<HTMLElement>("#qa-title")?.focus({ preventScroll: true });
      },
    }),
    [],
  );

  // mid-move the frames sit at their neutral place, so the rise lands exactly in the slot
  useEffect(() => {
    if (!busy) return;
    sectionRef.current?.style.setProperty("--nx", "0");
    sectionRef.current?.style.setProperty("--ny", "0");
  }, [busy]);

  // Frame scale: the largest --k at which every frame and its label fits the
  // safe area with clear space around it. Frames are measured (their labels
  // wrap, and real images can change a frame's height), so this reruns
  // whenever the screen or a frame changes size.
  useEffect(() => {
    const section = sectionRef.current;
    const hang = hangRef.current;
    if (!section || !hang) return;
    const columnQ = window.matchMedia(COLUMN);
    const tabletQ = window.matchMedia(TABLET_PORTRAIT);
    let raf = 0;

    const fit = () => {
      raf = 0;
      if (columnQ.matches) return;
      const W = hang.clientWidth;
      const H = hang.clientHeight;
      if (!W || !H) return; // hidden: refit when shown
      const tablet = tabletQ.matches;
      const slots = Array.from(hang.querySelectorAll<HTMLElement>(":scope > .salon-slot"));
      const anchors = works.map((w) => (tablet ? w.tablet : w.slot));
      const gx = Math.max(28, W * 0.028);
      const gy = Math.max(22, H * 0.045);

      const fits = (k: number) => {
        section.style.setProperty("--k", k.toFixed(3));
        const boxes = slots.map((el, i) => {
          const w = el.offsetWidth;
          const h = el.offsetHeight;
          const a = anchors[i] ?? { left: 0, top: 0 };
          return { l: (a.left / 100) * (W - w), t: (a.top / 100) * (H - h), w, h };
        });
        for (let i = 0; i < boxes.length; i++) {
          const a = boxes[i];
          if (a.w > W || a.h > H) return false;
          for (let j = i + 1; j < boxes.length; j++) {
            const b = boxes[j];
            const apartX = a.l + a.w + gx <= b.l || b.l + b.w + gx <= a.l;
            const apartY = a.t + a.h + gy <= b.t || b.t + b.h + gy <= a.t;
            if (!apartX && !apartY) return false;
          }
        }
        return true;
      };

      const max = tablet ? K_MAX_TABLET : K_MAX;
      let k = max;
      if (!fits(max)) {
        let lo = K_MIN;
        let hi = max;
        for (let n = 0; n < 12; n++) {
          const mid = (lo + hi) / 2;
          if (fits(mid)) lo = mid;
          else hi = mid;
        }
        k = lo;
      }
      section.style.setProperty("--k", k.toFixed(3));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(fit);
    };

    // the hang box (screen size) and every frame (image ratio, fonts, label wrap)
    const ro = new ResizeObserver(schedule);
    ro.observe(hang);
    hang.querySelectorAll(":scope > .salon-slot").forEach((el) => ro.observe(el));
    columnQ.addEventListener("change", schedule);
    tabletQ.addEventListener("change", schedule);
    fit();
    return () => {
      ro.disconnect();
      columnQ.removeEventListener("change", schedule);
      tabletQ.removeEventListener("change", schedule);
      cancelAnimationFrame(raf);
    };
  }, [works]);

  // Desktop: pointer parallax, and an idle drift after 2.5s without movement.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !enabled) return;
    const column = window.matchMedia(COLUMN);
    const still = window.matchMedia(STILL);
    let raf = 0;
    let lastMove = performance.now();
    let pointer: { nx: number; ny: number } | null = null;

    const write = (nx: number, ny: number) => {
      section.style.setProperty("--nx", nx.toFixed(4));
      section.style.setProperty("--ny", ny.toFixed(4));
    };
    const frame = (t: number) => {
      if (pointer) {
        write(pointer.nx, pointer.ny);
        pointer = null;
      } else if (t - lastMove > IDLE_MS) {
        const s = t / 1000;
        write(Math.sin(s * 0.25) * 0.6, Math.sin(s * 0.37) * 0.5);
      }
      raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      lastMove = performance.now();
      pointer = {
        nx: (e.clientX / window.innerWidth) * 2 - 1,
        ny: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    const sync = () => {
      const run = !column.matches && !still.matches && !document.hidden;
      if (run && !raf) {
        lastMove = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (!run) write(0, 0);
    };

    section.addEventListener("pointermove", onMove);
    column.addEventListener("change", sync);
    still.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      section.removeEventListener("pointermove", onMove);
      column.removeEventListener("change", sync);
      still.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);

  // Column (phones / touch): frames hang in as they enter, with a gentle scroll parallax.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !shown) return;
    const column = window.matchMedia(COLUMN);
    const still = window.matchMedia(STILL);
    const slots = Array.from(scroller.querySelectorAll<HTMLElement>(".salon-slot"));
    const visible = new Set<HTMLElement>();
    let raf = 0;

    // where scroll-driven animations exist, salon.css runs the parallax itself
    const cssParallax = CSS.supports("animation-timeline: view()");
    const parallax = () => {
      raf = 0;
      if (!column.matches || still.matches || cssParallax) return;
      const half = window.innerHeight / 2;
      visible.forEach((el) => {
        const r = el.getBoundingClientRect();
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - half) / half));
        el.style.setProperty("--py", `${(p * 12).toFixed(2)}px`);
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(parallax);
    };
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            visible.add(el);
            el.classList.add("is-in");
          } else visible.delete(el);
        });
        onScroll();
      },
      { root: scroller, rootMargin: "0px 0px -8% 0px" },
    );
    slots.forEach((el) => io.observe(el));
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [shown, works]);

  // ↑ / PageUp, a scroll up or a swipe down at the top of the wall goes back to the hero;
  // ↓ / PageDown / Space, a scroll down or a swipe up at the bottom goes on to the Category Index
  // (not in the column, where the index is simply further down)
  useEffect(() => {
    if (!enabled || (!onBack && !onNext)) return;
    const atTop = () => (scrollRef.current?.scrollTop ?? 0) <= 0;
    const atBottom = () => {
      const s = scrollRef.current;
      if (!s) return true;
      // a wall that doesn't scroll is always at its end, however far its frames and parallax overhang
      const overflow = getComputedStyle(s).overflowY;
      if (overflow !== "auto" && overflow !== "scroll") return true;
      return s.scrollTop + s.clientHeight >= s.scrollHeight - 2;
    };
    const forward = () => !!onNext && !window.matchMedia(COLUMN).matches && atBottom();
    let touch: { x: number; y: number; top: boolean; bottom: boolean } | null = null;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowUp" || e.key === "PageUp") {
        if (!onBack || !atTop()) return;
        e.preventDefault();
        onBack();
        return;
      }
      const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      if (!down || !forward()) return;
      // Space on a focused frame opens it
      if (e.key === " " && (e.target as HTMLElement | null)?.closest("button, a")) return;
      e.preventDefault();
      onNext?.();
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if (e.deltaY < -4 && onBack && atTop()) onBack("wheel");
      else if (e.deltaY > 4 && forward()) onNext?.("wheel");
    };
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      // only a swipe that starts at the end counts, not one that scrolls to it
      touch = t ? { x: t.clientX, y: t.clientY, top: atTop(), bottom: atBottom() } : null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      const from = touch;
      const t = e.changedTouches[0];
      touch = null;
      if (!from || !t) return;
      const dy = t.clientY - from.y;
      if (Math.abs(dy) <= 40 || Math.abs(dy) <= Math.abs(t.clientX - from.x)) return;
      if (dy > 0 && from.top && onBack && atTop()) onBack();
      else if (dy < 0 && from.bottom && forward()) onNext?.();
    };
    const section = sectionRef.current;
    window.addEventListener("keydown", onKey);
    section?.addEventListener("wheel", onWheel, { passive: true });
    section?.addEventListener("touchstart", onTouchStart, { passive: true });
    section?.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      section?.removeEventListener("wheel", onWheel);
      section?.removeEventListener("touchstart", onTouchStart);
      section?.removeEventListener("touchend", onTouchEnd);
    };
  }, [enabled, onBack, onNext]);

  // Column: the round button at the end of the index scrolls back up to the first frame
  const toTopOfColumn = () => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const focusFirst = () => wallRef.current?.querySelector<HTMLElement>(".fr")?.focus({ preventScroll: true });
    if (window.matchMedia(STILL).matches) {
      scroller.scrollTo({ top: 0, behavior: "auto" });
      focusFirst();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      scroller.removeEventListener("scrollend", finish);
      window.clearTimeout(fallback);
      focusFirst();
    };
    // scrollend where supported; a timer for browsers without it
    const fallback = window.setTimeout(finish, 1500);
    scroller.addEventListener("scrollend", finish);
    scroller.scrollTo({ top: 0, behavior: "smooth" });
  };

  const style = { "--H": height, "--Ht": tabletHeight } as CSSProperties;
  const count = `${pad(works.length)} ${works.length === 1 ? "work" : "works"} on the wall`;

  const bar = (
    <footer className={`salon__bar ${column ? "salon__bar--column" : ""}`} ref={barRef}>
      <div className="salon__title">
        <h1 className="salon__h">Selected Works</h1>
        <span className="xs salon__count">{count}</span>
      </div>
    </footer>
  );

  return (
    <section
      ref={sectionRef}
      className="salon scene"
      style={style}
      data-hidden={hidden}
      inert={hidden}
      tabIndex={-1}
      aria-label="Selected works"
    >
      {/* the wall itself, apart from the frames so it can fade up behind them */}
      <div className="salon__bg" aria-hidden="true" />
      <div className={`salon__scroll ${height > 1 || tabletHeight > 1 ? "is-tall" : ""}`} ref={scrollRef}>
        <div className="salon__wall" ref={wallRef}>
          {/* phone column only: the wall's title opens the column (the bar's h1 stays for screen readers) */}
          <div className="salon__intro" aria-hidden="true">
            <p className="xs salon__count">{count}</p>
            <p className="salon__intro-h">Selected Works</p>
          </div>
          <div className="salon__hang" ref={hangRef}>
            {works.map((work, i) => (
              <SalonFrame key={work.project.id} work={work} index={i} focusable={enabled} onOpen={onOpen} />
            ))}
          </div>
        </div>
        {/* phone column: the bar is part of the column, between the frames and the index */}
        {column && bar}
        {column && <CategoryIndex projects={projects} variant="column" onTop={toTopOfColumn} />}
      </div>

      {/* soft shading under the nav (column only) and behind the bottom bar */}
      <div className="salon__fade salon__fade--top" aria-hidden="true" />
      <div className="salon__fade salon__fade--bottom" aria-hidden="true" />

      {!column && bar}
    </section>
  );
}

interface FrameProps {
  work: HungWork;
  index: number;
  focusable: boolean;
  onOpen: (project: Project) => void;
}

/** One framed work with its picture light and museum label. */
const SalonFrame = memo(function SalonFrame({ work, index, focusable, onOpen }: FrameProps) {
  const { project, slot, tablet, phone } = work;
  // width stays the slot's; height follows the real image once it loads
  const [ratio, setRatio] = useState(slot.w / slot.h);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isFilm = project.type === "video";
  const preview = isFilm ? resolveMediaUrl(project.preview) : undefined;

  const play = () => {
    const v = videoRef.current;
    if (v) v.play().catch(() => {});
  };
  const stop = () => {
    const v = videoRef.current;
    if (v && !v.paused) v.pause();
  };

  const style = {
    "--x": `${slot.left}%`,
    "--y": `${slot.top}%`,
    "--w": slot.w,
    "--r": ratio,
    "--d": slot.depth,
    "--i": index,
    "--tx": `${tablet.left}%`,
    "--ty": `${tablet.top}%`,
    "--mw": `${phone.width}%`,
  } as CSSProperties;

  return (
    // data-order: the entrance lands the bottom row first, rippling left → right
    <div className={`salon-slot salon-slot--${phone.side}`} style={style} data-order={slot.top + slot.left * 0.08}>
      <div className="salon-slot__depth">
        <div className="salon-slot__in">
          <button
            type="button"
            className="fr"
            tabIndex={focusable ? 0 : -1}
            aria-label={`Open ${project.title} — ${project.category}`}
            onClick={() => onOpen(project)}
            onPointerEnter={(e) => e.pointerType === "mouse" && play()}
            onPointerLeave={stop}
            onFocus={play}
            onBlur={stop}
          >
            <span className="light" aria-hidden="true" />
            <span className="fr__img">
              <MediaImage
                src={project.thumbnail}
                alt=""
                seed={project.id}
                tone={project.placeholderColor}
                sizes="(max-width: 640px) 92vw, 420px"
                eager={index < 4}
                onNaturalSize={(w, h) => w > 0 && h > 0 && setRatio(w / h)}
              />
              {preview && (
                <video
                  ref={videoRef}
                  className="fr__preview"
                  src={preview}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-hidden="true"
                  onPlaying={(e) => e.currentTarget.classList.add("is-on")}
                  onPause={(e) => e.currentTarget.classList.remove("is-on")}
                />
              )}
              <span className="fr__cue xs" aria-hidden="true">
                {isFilm ? "Play" : "View"}
              </span>
            </span>
          </button>
          <p className="plaque" aria-hidden="true">
            <span className="xs plaque__no">{pad(index + 1)}</span>
            <span className="plaque__title">{project.title}</span>
            <span className="xs plaque__cat">{project.category}</span>
          </p>
        </div>
      </div>
    </div>
  );
});

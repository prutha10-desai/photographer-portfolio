"use client";

import { memo, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type Ref } from "react";
import type { Project } from "@/types/project";
import type { Via } from "./HomeStage";
import { hangSalon, type SalonSlot } from "@/data/salon";
import { resolveMediaUrl } from "@/lib/media";
import { MediaImage } from "./Media";

/**
 * Home, after "Enter": the works hang salon-style on a dark wall. The wall and
 * each frame drift with the pointer at different depths, like looking around
 * a room. Pointer input only writes --nx / --ny on the section (in rAF); every
 * transform is a calc() in salon.css, so nothing re-renders as the mouse moves.
 *
 * Under 760px or on touch screens the wall becomes a vertical column instead.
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
  ref?: Ref<SalonHandle>;
}

export const COLUMN = "(max-width: 759px), (pointer: coarse)";
const STILL = "(prefers-reduced-motion: reduce)";
/** The wall's design size; other screens scale the frames by --k. */
const DESIGN_W = 1440;
const DESIGN_H = 900;
const IDLE_MS = 2500;

const pad = (n: number) => String(n).padStart(2, "0");

export function SalonWall({ projects, hidden, enabled, busy, onOpen, onBack, ref }: Props) {
  const { works, height } = useMemo(() => hangSalon(projects), [projects]);
  const shown = !hidden;
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const wallRef = useRef<HTMLDivElement | null>(null);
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
    }),
    [],
  );

  // mid-move the frames sit at their neutral place, so the rise lands exactly in the slot
  useEffect(() => {
    if (!busy) return;
    sectionRef.current?.style.setProperty("--nx", "0");
    sectionRef.current?.style.setProperty("--ny", "0");
  }, [busy]);

  // frame scale for screens other than the design size
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const fit = () => {
      const k = Math.min(window.innerWidth / DESIGN_W, Math.max(680, window.innerHeight) / DESIGN_H);
      section.style.setProperty("--k", Math.min(1.25, Math.max(0.6, k)).toFixed(3));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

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

    const parallax = () => {
      raf = 0;
      if (!column.matches || still.matches) return;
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

  // ↑ / PageUp, a scroll up or a swipe down at the top of the wall goes back to the hero
  useEffect(() => {
    if (!enabled || !onBack) return;
    const atTop = () => (scrollRef.current?.scrollTop ?? 0) <= 0;
    let touch: { x: number; y: number } | null = null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "PageUp") return;
      if (e.metaKey || e.ctrlKey || e.altKey || !atTop()) return;
      e.preventDefault();
      onBack();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY < -4 && Math.abs(e.deltaY) >= Math.abs(e.deltaX) && atTop()) onBack("wheel");
    };
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      // only a swipe that starts at the top counts, not one that scrolls up to it
      touch = t && atTop() ? { x: t.clientX, y: t.clientY } : null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      const from = touch;
      const t = e.changedTouches[0];
      touch = null;
      if (!from || !t || !atTop()) return;
      const dy = t.clientY - from.y;
      if (dy > 40 && dy > Math.abs(t.clientX - from.x)) onBack();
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
  }, [enabled, onBack]);

  const style = { "--H": height } as CSSProperties;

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
      <div className={`salon__scroll ${height > 1 ? "is-tall" : ""}`} ref={scrollRef}>
        <div className="salon__wall" ref={wallRef}>
          {works.map(({ project, slot }, i) => (
            <SalonFrame
              key={project.id}
              project={project}
              slot={slot}
              index={i}
              focusable={enabled}
              onOpen={onOpen}
            />
          ))}
        </div>
      </div>

      {/* soft shading under the nav (column only) and behind the bottom bar */}
      <div className="salon__fade salon__fade--top" aria-hidden="true" />
      <div className="salon__fade salon__fade--bottom" aria-hidden="true" />

      <footer className="salon__bar" ref={barRef}>
        <div className="salon__title">
          <h1 className="salon__h">Selected Works</h1>
          <span className="xs salon__count">
            {pad(works.length)} {works.length === 1 ? "work" : "works"} on the wall
          </span>
        </div>
        <div className="salon__end">
          <p className="xs salon__hint">
            <span className="salon__hint--fine">Move to look around · Click a frame to open</span>
            <span className="salon__hint--touch">Tap a frame to open</span>
          </p>
          {onBack && (
            <button type="button" className="link xs salon__back" onClick={() => onBack()}>
              Back
              <svg className="hero__arrow is-up" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M6 1v10M1.5 6.5 6 11l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
              </svg>
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}

interface FrameProps {
  project: Project;
  slot: SalonSlot;
  index: number;
  focusable: boolean;
  onOpen: (project: Project) => void;
}

/** One framed work with its picture light and museum label. */
const SalonFrame = memo(function SalonFrame({ project, slot, index, focusable, onOpen }: FrameProps) {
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
  } as CSSProperties;

  return (
    // data-order: the entrance lands the bottom row first, rippling left → right
    <div className="salon-slot" style={style} data-order={slot.top + slot.left * 0.08}>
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
                sizes="(max-width: 759px) 86vw, 420px"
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

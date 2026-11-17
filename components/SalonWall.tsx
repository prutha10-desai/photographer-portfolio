"use client";

import { memo, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type Ref } from "react";
import type { Project } from "@/types/project";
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
 */
export interface SalonHandle {
  focus: () => void;
}

interface Props {
  projects: Project[];
  /** The wall is on screen (frames hang in). */
  shown: boolean;
  /** Input is live (false while hidden or while a project is open). */
  enabled: boolean;
  onOpen: (project: Project) => void;
  /** ↑, or a scroll up while at the top: back to the hero. */
  onLeave?: () => void;
  ref?: Ref<SalonHandle>;
}

const COLUMN = "(max-width: 759px), (pointer: coarse)";
const STILL = "(prefers-reduced-motion: reduce)";
/** The wall's design size; other screens scale the frames by --k. */
const DESIGN_W = 1440;
const DESIGN_H = 900;
const IDLE_MS = 2500;

const pad = (n: number) => String(n).padStart(2, "0");

export function SalonWall({ projects, shown, enabled, onOpen, onLeave, ref }: Props) {
  const { works, height } = useMemo(() => hangSalon(projects), [projects]);
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useImperativeHandle(ref, () => ({ focus: () => sectionRef.current?.focus({ preventScroll: true }) }), []);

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

  // ↑ at the top of the wall goes back to the hero
  useEffect(() => {
    if (!enabled || !onLeave) return;
    const atTop = () => (scrollRef.current?.scrollTop ?? 0) <= 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" || e.metaKey || e.ctrlKey || e.altKey || !atTop()) return;
      e.preventDefault();
      onLeave();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY < -4 && Math.abs(e.deltaY) >= Math.abs(e.deltaX) && atTop()) onLeave();
    };
    const section = sectionRef.current;
    window.addEventListener("keydown", onKey);
    section?.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      section?.removeEventListener("wheel", onWheel);
    };
  }, [enabled, onLeave]);

  const style = { "--H": height } as CSSProperties;

  return (
    <section
      ref={sectionRef}
      className={`salon ${shown ? "is-shown" : ""}`}
      style={style}
      tabIndex={-1}
      aria-label="Selected works"
      aria-hidden={shown ? undefined : true}
    >
      <div className={`salon__scroll ${height > 1 ? "is-tall" : ""}`} ref={scrollRef}>
        <div className="salon__wall">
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

      <footer className="salon__bar">
        <div className="salon__title">
          <h1 className="salon__h">Selected Works</h1>
          <span className="xs salon__count">
            {pad(works.length)} {works.length === 1 ? "work" : "works"} on the wall
          </span>
        </div>
        <p className="xs salon__hint">
          <span className="salon__hint--fine">Move to look around · Click a frame to open</span>
          <span className="salon__hint--touch">Tap a frame to open</span>
        </p>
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
    <div className="salon-slot" style={style}>
      <div className="salon-slot__depth">
        <div className="salon-slot__hang">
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

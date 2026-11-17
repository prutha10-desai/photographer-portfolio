"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import type { Project } from "@/types/project";
import { readEntered, writeEntered } from "@/lib/session";
import { SalonWall, type SalonHandle } from "./SalonWall";
import { MediaImage } from "./Media";
import { ProjectModal } from "./ProjectModal";

/**
 * Home. A contact-sheet hero (two slanted film strips behind the big name)
 * that straightens and hands over to the Salon Wall gallery on "Enter".
 *
 *   hero ──enter──▶ entering ──1.2s──▶ gallery ──back──▶ leaving ──▶ hero
 */
type Phase = "hero" | "entering" | "gallery" | "leaving";

/** Time for the strip to straighten before the gallery takes over. */
const HANDOFF_MS = 1200;
/** Time for the hero to fade back in before the strip tilts again. */
const RETURN_MS = 700;
/**
 * The frame list is repeated so the loop never shows its end: twice is enough
 * for most screens, very wide ones need four. Either way one loop = two lists.
 */
const WIDE = "(min-width: 1800px)";
const watchWide = (onChange: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const isWide = () => window.matchMedia(WIDE).matches;
/** The REC timecode is hidden on phones, so it has no need to tick there. */
const PHONE = "(max-width: 640px)";
const FPS = 24;

const pad = (n: number) => String(n).padStart(2, "0");
const timecode = (frames: number) =>
  `00:${pad(Math.floor(frames / (FPS * 60)) % 60)}:${pad(Math.floor(frames / FPS) % 60)}:${pad(frames % FPS)}`;

const noSubscription = () => () => {};

export function ContactSheetHero({ projects }: { projects: Project[] }) {
  // a visitor who already entered during this session goes straight to the gallery
  const remembered = useSyncExternalStore(noSubscription, readEntered, () => false);
  const [moved, setMoved] = useState<Phase | null>(null);
  const phase: Phase = moved ?? (remembered ? "gallery" : "hero");

  const copies = useSyncExternalStore(watchWide, isWide, () => false) ? 4 : 2;

  const [hovered, setHovered] = useState<Project | null>(null);
  const [open, setOpen] = useState<Project | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const clockRef = useRef<HTMLSpanElement | null>(null);
  const wallRef = useRef<SalonHandle | null>(null);
  const timer = useRef(0);
  const press = useRef<{ x: number; y: number } | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  // the boot script's flag has done its job once React is in charge
  useEffect(() => {
    delete document.documentElement.dataset.entered;
    return () => window.clearTimeout(timer.current);
  }, []);

  /** Hand over to the Salon Wall once the strip has straightened. */
  const enter = useCallback(() => {
    if (phase !== "hero" || open) return;
    setHovered(null);
    writeEntered(true);
    setMoved("entering");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setMoved("gallery");
      wallRef.current?.focus();
    }, HANDOFF_MS);
  }, [phase, open]);

  const back = useCallback(() => {
    if (phase !== "gallery" || open) return;
    writeEntered(false);
    setMoved("leaving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMoved("hero"), RETURN_MS);
  }, [phase, open]);

  const closeProject = useCallback(() => setOpen(null), []);

  // Enter / ↓ / PageDown / Space enter the gallery, and so does a click anywhere
  // that isn't on a link or control (the nav keeps working as normal)
  useEffect(() => {
    if (phase !== "hero" || open) return;
    const CONTROLS = "a, button, input, textarea, select, label, summary, [role='button'], [role='link']";
    const onControl = (t: EventTarget | null) => t instanceof Element && !!t.closest(CONTROLS);
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const arrows = e.key === "ArrowDown" || e.key === "PageDown";
      if (arrows || ((e.key === "Enter" || e.key === " ") && !onControl(e.target))) {
        e.preventDefault();
        enter();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.defaultPrevented || onControl(e.target)) return;
      if (dragged.current) {
        dragged.current = false; // this release ended a drag, which already entered
        return;
      }
      enter();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, [phase, open, enter]);

  // Running timecode, written straight to the DOM (no re-render 24 times a second).
  // It and the strips rest while the hero is off screen or the tab is hidden.
  useEffect(() => {
    const section = sectionRef.current;
    const clock = clockRef.current;
    if (!section || !clock) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = window.matchMedia(PHONE);
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let shown = -1;
    let inView = true;

    const frame = (t: number) => {
      elapsed += t - last;
      last = t;
      const f = Math.floor((elapsed / 1000) * FPS);
      if (f !== shown) {
        shown = f;
        clock.textContent = timecode(f);
      }
      raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      const run = inView && !document.hidden;
      section.toggleAttribute("data-paused", !run);
      const tick = run && !still && !phone.matches;
      if (tick && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!tick && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    io.observe(section);
    document.addEventListener("visibilitychange", sync);
    phone.addEventListener("change", sync);
    sync();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      phone.removeEventListener("change", sync);
      cancelAnimationFrame(raf);
    };
  }, []);

  /* ── hero gestures: scroll down, swipe up, or drag the strips sideways ── */
  const onWheel = (e: ReactWheelEvent) => {
    if (e.deltaY > 4 && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) enter();
  };
  const onTouchStart = (e: ReactTouchEvent) => {
    const t = e.touches[0];
    touch.current = t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: ReactTouchEvent) => {
    const from = touch.current;
    const t = e.changedTouches[0];
    touch.current = null;
    if (!from || !t) return;
    const dy = t.clientY - from.y;
    if (dy < -40 && Math.abs(dy) > Math.abs(t.clientX - from.x)) enter();
  };
  const onReelDown = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    press.current = { x: e.clientX, y: e.clientY };
    dragged.current = false;
  };
  const onReelMove = (e: ReactPointerEvent) => {
    const from = press.current;
    if (!from) return;
    const dx = e.clientX - from.x;
    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(e.clientY - from.y)) {
      press.current = null;
      dragged.current = true; // the release must not open a frame
      enter();
    }
  };
  const onReelUp = () => {
    press.current = null;
  };

  /** Clicking a frame enters the gallery too. */
  const pickFrame = () => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    enter();
  };

  const inHero = phase === "hero";
  const inGallery = phase === "gallery";

  /** One film strip. `offset` rotates the list; only the first copy of strip A can be tabbed to. */
  const strip = (letter: "A" | "B", offset: number) => {
    const n = projects.length;
    const frames = [];
    for (let k = 0; k < n * copies; k++) {
      const index = (k + offset) % n;
      const p = projects[index];
      const reachable = letter === "A" && k < n && inHero;
      frames.push(
        <button
          key={k}
          type="button"
          className="frame"
          data-index={index}
          tabIndex={reachable ? 0 : -1}
          aria-hidden={k >= n ? true : undefined}
          aria-label={`${p.title} — ${p.category}`}
          onClick={pickFrame}
          onPointerEnter={(e) => e.pointerType === "mouse" && inHero && setHovered(p)}
          onPointerLeave={() => setHovered(null)}
          onFocus={() => inHero && setHovered(p)}
          onBlur={() => setHovered(null)}
        >
          <span className="frame__img">
            <MediaImage
              src={p.thumbnail}
              alt=""
              seed={p.id}
              tone={p.placeholderColor}
              sizes="(max-width: 640px) 200px, 300px"
              eager={letter === "A" && k < 4}
            />
          </span>
          <span className="frame__no xs">
            {pad(index + 1)}
            {letter}
          </span>
        </button>,
      );
    }
    return (
      <div
        className={`strip ${letter === "B" ? "rev strip--b" : ""} ${copies === 4 ? "strip--x4" : ""}`}
        // the repeats exist only to make the loop seamless
        aria-hidden={letter === "B" ? true : undefined}
      >
        {frames}
      </div>
    );
  };

  // the hovered frame's title, in the hero only (the wall has its own plaques)
  const caption = inHero && hovered ? { key: hovered.id, title: hovered.title, category: hovered.category } : null;

  return (
    <>
      <main className="app home" aria-hidden={open ? true : undefined}>
        <section
          ref={sectionRef}
          className={`hero ${inHero ? "" : "is-in"} ${inGallery ? "is-gone" : ""}`}
          aria-label="Contact sheet of selected works"
          onWheel={onWheel}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {projects.length > 0 && (
            <div
              className="reel"
              onPointerDown={onReelDown}
              onPointerMove={onReelMove}
              onPointerUp={onReelUp}
              onPointerCancel={onReelUp}
            >
              {strip("A", 0)}
              {strip("B", Math.floor(projects.length / 2))}
            </div>
          )}

          <h1 className="hero__name">
            <span className="hero__line hero__line--first">
              <span>Jainam</span>
            </span>
            <span className="hero__line hero__line--last">
              <span>Bhavsar</span>
            </span>
          </h1>
        </section>

        <div className={`home__gallery ${inGallery ? "is-ready" : ""}`}>
          <SalonWall
            ref={wallRef}
            projects={projects}
            shown={inGallery}
            enabled={inGallery && !open}
            onOpen={setOpen}
            onLeave={back}
          />
        </div>

        <footer className="caption">
          {caption && (
            <div className="caption__inner" key={caption.key}>
              {caption.title && <p className="caption__title">{caption.title}</p>}
              {caption.category && <p className="caption__category">{caption.category}</p>}
            </div>
          )}
        </footer>

        <div className={`hero__bar xs ${inGallery ? "is-hidden" : ""}`} aria-hidden={inGallery ? true : undefined}>
          <p className="hero__rec" aria-hidden="true">
            <span className="hero__dot" />
            <span className="hero__rec-label">Rec</span>
            <span className="hero__clock" ref={clockRef}>
              00:00:00:00
            </span>
          </p>
          <button type="button" className="link hero__enter" onClick={inHero ? () => enter() : back}>
            {inHero ? "Enter the gallery" : "Back"}
            <svg className={`hero__arrow ${inHero ? "" : "is-up"}`} viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <path d="M6 1v10M1.5 6.5 6 11l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
            </svg>
          </button>
        </div>
      </main>

      <ProjectModal project={open} onClose={closeProject} />
    </>
  );
}

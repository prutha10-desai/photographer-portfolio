"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import type { Project } from "@/types/project";
import type { Via } from "./HomeStage";
import { MediaImage } from "./Media";

/**
 * Home, first scene: a contact sheet (two slanted film strips behind the big
 * name). Scroll, swipe, a key or "Enter the gallery" asks HomeStage to move on
 * to the Salon Wall; HomeStage plays the move itself.
 */
export interface HeroHandle {
  /** The scene element (a direct child of the stage). */
  root: () => HTMLElement | null;
  /** The pieces that drop back in, top first: strip A, strip B, the two name lines, the bottom bar. */
  pieces: () => HTMLElement[];
  focusEnter: () => void;
}

interface Props {
  projects: Project[];
  /** Another scene is showing. */
  hidden: boolean;
  /** Input is live (false while hidden, mid-move, or under a project). */
  active: boolean;
  onEnter: (via?: Via) => void;
  /** Touch: the second tap on a selected frame opens its project. */
  onOpen?: (project: Project) => void;
  ref?: Ref<HeroHandle>;
}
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
/** No hover: a tap selects a frame first (caption + PLAY / VIEW), a second tap opens it. */
const TOUCH = "(hover: none)";
const FPS = 24;

const pad = (n: number) => String(n).padStart(2, "0");
const timecode = (frames: number) =>
  `00:${pad(Math.floor(frames / (FPS * 60)) % 60)}:${pad(Math.floor(frames / FPS) % 60)}:${pad(frames % FPS)}`;

export function ContactSheetHero({ projects, hidden, active, onEnter, onOpen, ref }: Props) {
  const copies = useSyncExternalStore(watchWide, isWide, () => false) ? 4 : 2;

  const [hovered, setHovered] = useState<Project | null>(null);
  /** Touch: the frame picked by the first tap ("A3", "B0"…), so its twin in the other strip isn't. */
  const [selected, setSelected] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const clockRef = useRef<HTMLSpanElement | null>(null);
  const enterRef = useRef<HTMLButtonElement | null>(null);
  const hiddenRef = useRef(hidden);
  const syncClock = useRef<(() => void) | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  useImperativeHandle(
    ref,
    () => ({
      root: () => sectionRef.current,
      pieces: () => Array.from(sectionRef.current?.querySelectorAll<HTMLElement>(".hero__piece") ?? []),
      focusEnter: () => enterRef.current?.focus({ preventScroll: true }),
    }),
    [],
  );

  const enter = (via?: Via) => {
    if (!active) return;
    setHovered(null);
    setSelected(null);
    onEnter(via);
  };

  // leaving the hero drops the selection
  useEffect(() => {
    if (active) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the hero goes inactive
    setSelected(null);
  }, [active]);

  // Enter / ↓ / PageDown / Space enter the gallery, and so does a click anywhere
  // that isn't on a link or control (the nav keeps working as normal)
  useEffect(() => {
    if (!active) return;
    const CONTROLS = "a, button, input, textarea, select, label, summary, [role='button'], [role='link']";
    const onControl = (t: EventTarget | null) => t instanceof Element && !!t.closest(CONTROLS);
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const arrows = e.key === "ArrowDown" || e.key === "PageDown";
      if (arrows || ((e.key === "Enter" || e.key === " ") && !onControl(e.target))) {
        e.preventDefault();
        onEnter();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.defaultPrevented || onControl(e.target)) return;
      if (dragged.current) {
        dragged.current = false; // this release ended a drag, which already entered
        return;
      }
      onEnter();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, [active, onEnter]);

  // Running timecode, written straight to the DOM (no re-render 24 times a second).
  // It and the strips rest while the hero is off screen, behind the wall, or the tab is hidden.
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
      const run = inView && !hiddenRef.current && !document.hidden;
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
    syncClock.current = sync;
    document.addEventListener("visibilitychange", sync);
    phone.addEventListener("change", sync);
    sync();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      phone.removeEventListener("change", sync);
      cancelAnimationFrame(raf);
      syncClock.current = null;
    };
  }, []);

  useEffect(() => {
    hiddenRef.current = hidden;
    syncClock.current?.();
  }, [hidden]);

  /* ── hero gestures: scroll down, swipe up, or drag the strips sideways ── */
  const onWheel = (e: ReactWheelEvent) => {
    if (e.deltaY > 4 && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) enter("wheel");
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

  /**
   * Clicking a frame enters the gallery too. On touch the first tap selects
   * the frame (caption + PLAY / VIEW cue) and the second tap opens it.
   */
  const pickFrame = (p: Project, key: string) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (onOpen && window.matchMedia(TOUCH).matches) {
      if (!active) return;
      if (selected === key) {
        setSelected(null);
        setHovered(null);
        onOpen(p);
      } else {
        setSelected(key);
        setHovered(p);
      }
      return;
    }
    enter();
  };

  const inHero = !hidden;

  /** One film strip. `offset` rotates the list; only the first copy of strip A can be tabbed to. */
  const strip = (letter: "A" | "B", offset: number) => {
    const n = projects.length;
    const frames = [];
    for (let k = 0; k < n * copies; k++) {
      const index = (k + offset) % n;
      const p = projects[index];
      const reachable = letter === "A" && k < n && inHero;
      const key = `${letter}${k}`;
      const isSelected = selected === key;
      frames.push(
        <button
          key={k}
          type="button"
          className={`frame ${isSelected ? "is-selected" : ""}`}
          data-index={index}
          tabIndex={reachable ? 0 : -1}
          aria-hidden={k >= n ? true : undefined}
          aria-label={`${p.title} — ${p.category}`}
          aria-pressed={selected ? isSelected : undefined}
          onClick={() => pickFrame(p, key)}
          onPointerEnter={(e) => e.pointerType === "mouse" && inHero && setHovered(p)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(null)}
          onFocus={() => inHero && !selected && setHovered(p)}
          onBlur={() => !selected && setHovered(null)}
        >
          <span className="frame__img">
            <MediaImage
              src={p.thumbnail}
              alt=""
              seed={p.id}
              tone={p.placeholderColor}
              sizes="(max-width: 640px) 168px, (max-width: 1024px) 240px, 300px"
              eager={letter === "A" && k < 4}
            />
          </span>
          <span className="frame__cue xs" aria-hidden="true">
            {p.type === "video" ? "Play" : "View"}
          </span>
          <span className="frame__no xs">
            {pad(index + 1)}
            {letter}
          </span>
        </button>,
      );
    }
    return (
      // the wrapper drops in on "Back"; the strip inside keeps its own slide
      <div className="hero__piece hero__strip">
      <div
        className={`strip ${letter === "B" ? "rev strip--b" : ""} ${copies === 4 ? "strip--x4" : ""}`}
        // the repeats exist only to make the loop seamless
        aria-hidden={letter === "B" ? true : undefined}
      >
        {frames}
      </div>
      </div>
    );
  };

  // the hovered frame's title, in the hero only (the wall has its own plaques)
  const caption = inHero && hovered ? { key: hovered.id, title: hovered.title, category: hovered.category } : null;

  return (
    <section
      ref={sectionRef}
      className="hero scene"
      data-hidden={hidden}
      data-selected={selected ? "" : undefined}
      inert={hidden}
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
        <span className="hero__piece hero__line hero__line--first">
          <span>Jainam</span>
        </span>
        <span className="hero__piece hero__line hero__line--last">
          <span>Bhavsar</span>
        </span>
      </h1>

      <footer className="caption">
        {caption && (
          <div className="caption__inner" key={caption.key}>
            {caption.title && <p className="caption__title">{caption.title}</p>}
            {caption.category && <p className="caption__category">{caption.category}</p>}
          </div>
        )}
      </footer>

      <div className="hero__piece hero__bar xs">
        <p className="hero__rec" aria-hidden="true">
          <span className="hero__dot" />
          <span className="hero__rec-label">Rec</span>
          <span className="hero__clock" ref={clockRef}>
            00:00:00:00
          </span>
        </p>
        <button ref={enterRef} type="button" className="link hero__enter" onClick={() => enter()}>
          Enter the gallery
          <svg className="hero__arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d="M6 1v10M1.5 6.5 6 11l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.1" />
          </svg>
        </button>
      </div>
    </section>
  );
}

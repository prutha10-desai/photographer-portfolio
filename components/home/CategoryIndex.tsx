"use client";

import { useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type Ref } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { Project } from "@/types/project";
import type { Via } from "@/components/HomeStage";
import { photoCategories, videoCategories, type Category } from "@/lib/catalog";
import { writeScene } from "@/lib/session";
import { BackToTop } from "@/components/exhibition/BackToTop";

/**
 * Home's quick actions, below the Salon Wall: the same categories the
 * /photography and /videos pages show (lib/catalog), Photography on the left
 * and Videos on the right. A row opens that category: /photography?c=<slug>
 * or /videos?c=<slug>. Add a room in data/photography.ts or a video in
 * data/videos.ts and it shows up here too.
 *
 * Two placements:
 *   scene   desktop and tablet: Home's third scene, moved in by HomeStage
 *           (which also plays the rows' rise from the elements rows() hands out).
 *   column  phones and touch: the end of the Salon Wall's scroll column; the
 *           rows rise in here, once, as they scroll into view.
 */
export interface CategoryIndexHandle {
  root: () => HTMLElement | null;
  /** Every row, in DOM order (stills, then films). */
  rows: () => HTMLElement[];
  focusTitle: () => void;
}

interface Props {
  projects: Project[];
  variant: "scene" | "column";
  /** Scene: another scene is showing. */
  hidden?: boolean;
  /** Scene: input is live (false while hidden, mid-move, or while a project is open). */
  enabled?: boolean;
  /** The round arrow button: back to the Salon Wall. */
  onTop: () => void;
  /** Scene: ↑ / PageUp, a scroll up or a swipe down while at the top. */
  onBack?: (via?: Via) => void;
  ref?: Ref<CategoryIndexHandle>;
}

const EASE_OUT = "cubic-bezier(.16,1,.3,1)";
const STILL = "(prefers-reduced-motion: reduce)";
/** A wheel-up right after the section was scrolled is inertia reaching the top, not a request to leave. */
const SCROLL_SETTLE_MS = 250;

const noSubscribe = () => () => {};
const pad = (n: number) => String(n).padStart(2, "0");

export function CategoryIndex({ variant, hidden = false, enabled = true, onTop, onBack, ref }: Props) {
  const stills = photoCategories;
  const films = videoCategories;
  const sectionRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const scene = variant === "scene";
  // the floating button lives on <body>: only once we're in the browser
  const portalTarget = useSyncExternalStore(
    noSubscribe,
    () => document.body,
    () => null,
  );
  // scene: shown while this scene is the one on screen; column: while the index is in view
  const [colInView, setColInView] = useState(false);
  const inView = scene ? !hidden : colInView;
  useEffect(() => {
    const el = sectionRef.current;
    if (scene || !el) return;
    const io = new IntersectionObserver(([e]) => setColInView(e.isIntersecting), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, [scene]);

  useImperativeHandle(
    ref,
    () => ({
      root: () => sectionRef.current,
      rows: () => Array.from(sectionRef.current?.querySelectorAll<HTMLElement>(".qa-row") ?? []),
      focusTitle: () => titleRef.current?.focus({ preventScroll: true }),
    }),
    [],
  );

  // Scene: back to the wall from the very top of the index; further down, input scrolls it as usual.
  useEffect(() => {
    const section = sectionRef.current;
    if (!scene || !enabled || !onBack || !section) return;
    const atTop = () => section.scrollTop <= 0;
    let lastScroll = 0;
    let touch: { x: number; y: number } | null = null;
    const onScroll = () => {
      lastScroll = performance.now();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "PageUp") return;
      if (e.metaKey || e.ctrlKey || e.altKey || !atTop()) return;
      e.preventDefault();
      onBack();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY >= -4 || Math.abs(e.deltaY) < Math.abs(e.deltaX) || !atTop()) return;
      if (performance.now() - lastScroll < SCROLL_SETTLE_MS) return;
      onBack("wheel");
    };
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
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
    window.addEventListener("keydown", onKey);
    section.addEventListener("scroll", onScroll, { passive: true });
    section.addEventListener("wheel", onWheel, { passive: true });
    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      section.removeEventListener("scroll", onScroll);
      section.removeEventListener("wheel", onWheel);
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchend", onTouchEnd);
    };
  }, [scene, enabled, onBack]);

  // Column: the rows rise in once as they enter the view.
  useEffect(() => {
    const section = sectionRef.current;
    if (scene || !section) return;
    const rows = Array.from(section.querySelectorAll<HTMLElement>(".qa-row"));
    if (window.matchMedia(STILL).matches || typeof IntersectionObserver === "undefined") return;
    rows.forEach((row) => row.classList.add("is-waiting"));
    const io = new IntersectionObserver(
      (entries) => {
        let n = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const row = entry.target as HTMLElement;
          io.unobserve(row);
          row.classList.remove("is-waiting");
          row.animate(
            [
              { opacity: 0, transform: "translateY(18px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 700, delay: n++ * 40, easing: EASE_OUT, fill: "backwards" },
          );
        });
      },
      { root: section.closest(".salon__scroll"), threshold: 0.12 },
    );
    rows.forEach((row) => io.observe(row));
    return () => {
      io.disconnect();
      rows.forEach((row) => row.classList.remove("is-waiting"));
    };
  }, [scene, stills, films]);

  const remember = () => writeScene("categories");

  return (
    <section
      ref={sectionRef}
      className={`qa ${scene ? "scene qa--scene" : "qa--column"}`}
      aria-labelledby="qa-title"
      data-hidden={scene ? hidden : undefined}
      inert={(scene && hidden) || undefined}
    >
      {/* 1 · the wall's warm centre fades into the section */}
      <div className="qa__seam" aria-hidden="true">
        <span className="xs qa__seam-label">↓ Below the Salon Wall</span>
      </div>

      {/* 2 · header */}
      <div className="qa__head">
        <div>
          <p className="xs qa__muted qa__eyebrow">Quick actions</p>
          <h2 id="qa-title" className="qa__title" ref={titleRef} tabIndex={-1}>
            Go straight to a room
          </h2>
        </div>
        <p className="xs qa__muted qa__counts">
          {pad(stills.length)} {stills.length === 1 ? "still" : "stills"} · {pad(films.length)}{" "}
          {films.length === 1 ? "film" : "films"}
          <br />
          <span className="fine">Click a category to jump to it</span>
          <span className="coarse">Tap a category to jump to it</span>
        </p>
      </div>

      {/* 3 · two columns, numbered straight across */}
      <div className="qa__cols">
        {stills.length > 0 && (
          <Column
            title="Photography"
            kind="Stills"
            navLabel="Photography categories"
            path="/photography"
            noun="photographs"
            list={stills}
            start={1}
            onPick={remember}
          />
        )}
        {films.length > 0 && (
          <Column
            title="Videos"
            kind="Films"
            navLabel="Film categories"
            path="/videos"
            noun="films"
            list={films}
            start={stills.length + 1}
            onPick={remember}
          />
        )}
      </div>

      {/* 5 · footer: signature, then the credit, under one rule */}
      <footer className="xs qa__muted qa__credit">
        <span className="qa__sign">Jainam Bhavsar · Photography &amp; Film</span>
        <span>© Made by Prutha Desai</span>
      </footer>

      {/* the same floating round button as the exhibitions; portalled, since the scene is transformed */}
      {portalTarget &&
        createPortal(
          <BackToTop label="Back to the Salon Wall" shown={inView} hidden={scene && (hidden || !enabled)} onTop={onTop} />,
          portalTarget,
        )}
    </section>
  );
}

interface ColumnProps {
  title: string;
  kind: string;
  navLabel: string;
  /** The category page: "/photography" or "/videos". */
  path: string;
  /** For the row's label: "photographs" or "films". */
  noun: string;
  list: Category[];
  /** Number of the first row. */
  start: number;
  onPick: () => void;
}

function Column({ title, kind, navLabel, path, noun, list, start, onPick }: ColumnProps) {
  return (
    <div className="qa__col">
      <div className="qa__col-head">
        <span className="xs">{title}</span>
        <span className="xs qa__muted">{kind}</span>
      </div>
      <nav className="qa-list" aria-label={navLabel}>
        {list.map((c, i) => {
          return (
            <Link
              key={c.slug}
              href={`${path}?c=${encodeURIComponent(c.slug)}`}
              className="qa-row"
              aria-label={`${c.label}, go to ${noun}`}
              onClick={onPick}
            >
              <span className="xs qa__muted qa-row__no">{pad(start + i)}</span>
              <span className="qa-row__name">{c.label}</span>
              <span className="qa-row__fill" aria-hidden="true" />
              <svg className="qa-row__arw" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                <path d="M4 12h15M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

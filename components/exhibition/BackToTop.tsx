"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

interface Props {
  /** The exhibition's own scroll container (`.exhibition`), not the window. Not needed with `onTop`. */
  scroller?: RefObject<HTMLElement | null>;
  /** Hide while a modal or the Index covers the page. */
  hidden?: boolean;
  /**
   * Film Reel mode: there is no scroll to watch, so the reel says when to show
   * the button (`shown`) and walks back itself (`onTop`, which also focuses ENTER).
   */
  shown?: boolean;
  onTop?: () => void;
  /**
   * "fixed" (default): floats bottom-right and shows once the walk has moved on.
   * "inline": sits in the page's flow, always visible; `onTop` does the work.
   * "page": the window scrolls (/photography, /videos). Shows once `sentinel`
   * (placed one viewport down) has scrolled past, lifts itself clear of `avoid`,
   * and focuses `focusSelector` after scrolling to the top.
   */
  variant?: "fixed" | "inline" | "page";
  /** Spoken name (default "Back to the entrance"). */
  label?: string;
  /** "page": an element one viewport height down the page. */
  sentinel?: RefObject<HTMLElement | null>;
  /** "page": a row the button must stay 16px above once it scrolls into view. */
  avoid?: RefObject<HTMLElement | null>;
  /** "page": what gets focus after the scroll (the first match). */
  focusSelector?: string;
}

const SHOW_AFTER = 120;
/** "page": space kept between the button and the `avoid` row. */
const AVOID_GAP = 16;

/** Round button that walks back to the entrance wall (or the top of the page) and focuses its first control. */
export function BackToTop({
  scroller,
  hidden = false,
  shown,
  onTop,
  variant = "fixed",
  label = "Back to the entrance",
  sentinel,
  avoid,
  focusSelector,
}: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [pastFold, setPastFold] = useState(false);
  const btn = useRef<HTMLButtonElement | null>(null);
  const inline = variant === "inline";
  const page = variant === "page";
  const external = inline || page || shown !== undefined;

  useEffect(() => {
    const s = scroller?.current;
    if (!s || external) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      setScrolled(s.scrollTop > SHOW_AFTER);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    onScroll();
    s.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      s.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [scroller, external]);

  // "page": shown while the sentinel (one viewport down) is above the viewport
  useEffect(() => {
    const el = sentinel?.current;
    if (!page || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPastFold(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [page, sentinel]);

  // "page": while the avoid row is on screen, lift the button above it (a CSS variable, no re-render)
  useEffect(() => {
    const row = avoid?.current;
    const b = btn.current;
    if (!page || !row || !b || typeof IntersectionObserver === "undefined") return;
    let raf = 0;
    const place = () => {
      raf = 0;
      const bottom = parseFloat(getComputedStyle(b).bottom) || 0;
      const restingBottom = window.innerHeight - bottom;
      const lift = Math.max(0, restingBottom - (row.getBoundingClientRect().top - AVOID_GAP));
      b.style.setProperty("--lift", `${lift}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        onScroll();
      } else {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        b.style.setProperty("--lift", "0px");
      }
    });
    io.observe(row);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [page, avoid]);

  const visible = inline || ((page ? pastFold : external ? shown : scrolled) && !hidden);

  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (page) {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      // preventScroll: the focus move must not cut the smooth scroll short
      if (focusSelector) document.querySelector<HTMLElement>(focusSelector)?.focus({ preventScroll: true });
      return;
    }
    if (onTop) {
      onTop();
      return;
    }
    const s = scroller?.current;
    if (!s) return;
    const focusEnter = () => {
      const enter = s.querySelector<HTMLElement>("[data-entrance-enter]");
      (enter ?? s).focus({ preventScroll: true });
    };
    if (reduce) {
      s.scrollTo({ top: 0, behavior: "auto" });
      focusEnter();
      return;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      s.removeEventListener("scrollend", finish);
      window.clearTimeout(fallback);
      focusEnter();
    };
    // `scrollend` where supported; a timer for browsers without it
    const fallback = window.setTimeout(finish, 1200);
    s.addEventListener("scrollend", finish);
    s.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <button
      ref={btn}
      type="button"
      className={`totop ${inline ? "totop--inline" : ""} ${page ? "totop--page" : ""} ${visible ? "is-visible" : ""}`}
      aria-label={label}
      tabIndex={visible ? undefined : -1}
      aria-hidden={visible ? undefined : true}
      onClick={toTop}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 19V5M6 11l6-6 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

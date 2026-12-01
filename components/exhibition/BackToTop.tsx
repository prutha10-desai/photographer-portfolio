"use client";

import { useEffect, useState, type RefObject } from "react";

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
   */
  variant?: "fixed" | "inline";
  /** Spoken name (default "Back to the entrance"). */
  label?: string;
}

const SHOW_AFTER = 120;

/** Round button that walks back to the entrance wall and focuses its ENTER. */
export function BackToTop({ scroller, hidden = false, shown, onTop, variant = "fixed", label = "Back to the entrance" }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const inline = variant === "inline";
  const external = inline || shown !== undefined;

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

  const visible = inline || ((external ? shown : scrolled) && !hidden);

  const toTop = () => {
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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
      type="button"
      className={`totop ${inline ? "totop--inline" : ""} ${visible ? "is-visible" : ""}`}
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

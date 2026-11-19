"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { VT323 } from "next/font/google";
import type { Project } from "@/types/project";
import { resolveMediaUrl } from "@/lib/media";
import { MediaImage } from "../Media";
import { INTRO_DONE_EVENT, introPending } from "@/lib/intro/gate";

/**
 * Videos entrance, "Tape Rewind": the films play behind the title like a VHS
 * tape. Each plays for PLAY_MS, then rewinds for REW_MS and cuts to the
 * previous film in the list.
 *
 * The cycle is driven by one timer and the tape counter by requestAnimationFrame.
 * Both write classes and textContent straight to the DOM through refs, so
 * React does not re-render while the tape runs.
 */

const osd = VT323({ subsets: ["latin"], weight: "400", variable: "--font-osd", display: "swap" });

const PLAY_MS = 7000;
const REW_MS = 1300;
const REW_SPEED = 40;
/** The counter starts at 0:04:12. */
const COUNTER_START = 4 * 60 + 12;
/** Clips that can't play within this long are swapped for posters. */
const CLIP_GRACE_MS = 2000;

const pad = (n: number) => String(n).padStart(2, "0");

function clock(total: number): string {
  const s = Math.max(0, Math.floor(total));
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

interface Props {
  eyebrow: string;
  title: string;
  subtitle: string;
  /** The video projects, in exhibition order. */
  films: Project[];
  /** Scrolls to the first film. Leave out to hide ENTER (nothing to show yet). */
  onEnter?: () => void;
  /**
   * Set by the Film Reel, where the entrance never leaves the DOM: false pauses
   * the timers, clip and band, true resumes where it stopped. Left out, an
   * IntersectionObserver decides.
   */
  active?: boolean;
}

export function TapeEntrance({ eyebrow, title, subtitle, films, onEnter, active }: Props) {
  const root = useRef<HTMLDivElement | null>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const mode = useRef<HTMLSpanElement | null>(null);
  const counter = useRef<HTMLSpanElement | null>(null);
  const tape = useRef<HTMLSpanElement | null>(null);
  const tapeCat = useRef<HTMLSpanElement | null>(null);
  // preview clips are only mounted on the client, and never with Save-Data on
  const [clips, setClips] = useState(false);
  const activeRef = useRef(active);
  /** Set by the tape effect while it runs: tells it whether it's on screen. */
  const setOnScreen = useRef<((on: boolean) => void) | null>(null);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off client capability check
    if (!conn?.saveData) setClips(true);
  }, []);

  useEffect(() => {
    const el = root.current;
    const n = films.length;
    if (!el || n === 0) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let index = 0;
    let phase: "play" | "rew" = "play";
    let phaseLeft = PLAY_MS;
    let phaseFrom = 0;
    let timer = 0;
    let raf = 0;
    let last = 0;
    let count = COUNTER_START;
    let shown = -1;
    let posters = !clips;
    let clipCheck = 0;
    let running = false;
    let onScreen = false;
    // waits while the first-visit intro still covers the page
    let visible = !document.hidden && !introPending();

    const writeCounter = () => {
      const s = Math.floor(count);
      if (s === shown || !counter.current) return;
      shown = s;
      counter.current.textContent = phase === "rew" ? clock(s) : `SP ${clock(s)}`;
    };

    const switchToPosters = () => {
      if (posters) return;
      posters = true;
      el.classList.add("is-posters");
      videos.current.forEach((v) => {
        if (!v) return;
        v.pause();
        v.removeAttribute("src");
        v.load(); // abort any download still in flight
      });
    };

    const syncVideos = () => {
      window.clearTimeout(clipCheck);
      videos.current.forEach((v, i) => {
        if (!v) return;
        if (posters || !running || i !== index) {
          v.pause();
          return;
        }
        v.play().catch(() => {});
        if (v.readyState < 3) {
          clipCheck = window.setTimeout(() => {
            if (v.readyState < 3) switchToPosters();
          }, CLIP_GRACE_MS);
        }
      });
    };

    const show = (i: number) => {
      index = i;
      layers.current.forEach((layer, j) => layer?.classList.toggle("is-on", j === i));
      const film = films[i];
      if (tape.current) tape.current.textContent = `TAPE ${pad(i + 1)} · ${film.title.toUpperCase()}`;
      if (tapeCat.current) tapeCat.current.textContent = film.category ? ` · ${film.category.toUpperCase()}` : "";
      syncVideos();
    };

    const setPhase = (p: "play" | "rew") => {
      phase = p;
      el.classList.toggle("is-rew", p === "rew");
      if (mode.current) mode.current.textContent = p === "rew" ? "◀◀ REW" : "PLAY ▶";
      shown = -1;
      writeCounter();
    };

    const schedule = () => {
      phaseFrom = performance.now();
      timer = window.setTimeout(step, phaseLeft);
    };

    function step() {
      if (reduce) {
        // reduced motion: a plain cut to the next film, no rewind
        show((index + 1) % n);
        phaseLeft = PLAY_MS;
      } else if (phase === "play") {
        setPhase("rew");
        phaseLeft = REW_MS;
      } else {
        show((index - 1 + n) % n);
        setPhase("play");
        phaseLeft = PLAY_MS;
      }
      schedule();
    }

    const tick = (now: number) => {
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      count = phase === "rew" ? Math.max(0, count - dt * REW_SPEED) : count + dt;
      writeCounter();
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      const run = onScreen && visible;
      if (run === running) return;
      running = run;
      el.classList.toggle("is-paused", !run);
      if (run) {
        last = 0;
        raf = requestAnimationFrame(tick);
        schedule();
      } else {
        cancelAnimationFrame(raf);
        window.clearTimeout(timer);
        // remember how much of this phase is left, to resume where it stopped
        phaseLeft = Math.max(0, phaseLeft - (performance.now() - phaseFrom));
      }
      syncVideos();
    };

    show(0);
    setPhase("play");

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
      window.clearTimeout(clipCheck);
    };
  }, [films, clips]);

  // the reel says whether this wall is the current one
  useEffect(() => {
    activeRef.current = active;
    if (active !== undefined) setOnScreen.current?.(active);
  }, [active]);

  const rise = (i: number) => ({ "--i": i }) as CSSProperties;
  const n = films.length;

  return (
    <div ref={root} className={`te is-paused ${clips ? "" : "is-posters"} ${osd.variable}`}>
      <div className="te__films" aria-hidden="true">
        {films.map((film, i) => {
          const clip = clips ? resolveMediaUrl(film.preview) : undefined;
          return (
            <div
              key={film.id}
              ref={(node) => {
                layers.current[i] = node;
              }}
              className={`te__film ${i === 0 ? "is-on" : ""}`}
            >
              <MediaImage
                src={film.thumbnail}
                alt=""
                seed={film.id}
                tone={film.placeholderColor}
                sizes="100vw"
                // the first film and the one the first rewind lands on
                eager={i === 0 || i === n - 1}
              />
              {clip && (
                <video
                  ref={(node) => {
                    videos.current[i] = node;
                  }}
                  className="te__clip"
                  src={clip}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="te__scan" aria-hidden="true" />
      <div className="te__track" aria-hidden="true">
        <span className="te__band" />
      </div>
      <div className="te__vignette" aria-hidden="true" />

      <div className="te__text">
        <p className="smallcaps te__eyebrow te__rise" style={rise(0)} data-ln="">
          {eyebrow}
        </p>
        <h1 className="te__title te__rise" style={rise(1)} data-ln="">
          {title}
        </h1>
        <p className="entrance__line te__line te__rise" style={rise(2)} data-ln="">
          {subtitle}
        </p>
        {onEnter && (
          <button
            type="button"
            className="link entrance__enter te__enter te__rise"
            style={rise(3)}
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

      {n > 0 && (
        <div className="te__osd" aria-hidden="true">
          <span ref={mode} className="te__mode">
            PLAY ▶
          </span>
          <span ref={counter} className="te__counter">
            SP {clock(COUNTER_START)}
          </span>
          <span className="te__tape">
            <span ref={tape}>
              TAPE 01 · {films[0].title.toUpperCase()}
            </span>
            <span ref={tapeCat} className="te__cat" />
          </span>
        </div>
      )}
    </div>
  );
}

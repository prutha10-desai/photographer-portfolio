"use client";

import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { btsCards, contact, info } from "@/data/info";
import { cameFromInside } from "@/lib/session";
import JBMark from "./JBMark";
import { MediaImage } from "./Media";

/** Seconds without input before the light starts to wander by itself. */
const IDLE_MS = 2500;

/**
 * Info page. Behind-the-scenes prints float in the dark around the text;
 * a soft spotlight follows the pointer (mouse or finger) and "develops" them.
 */
export function Darkroom() {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const lightRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLSpanElement | null>(null);

  /** Back to where the visitor came from; home when they landed here directly. */
  const close = useCallback(() => {
    if (cameFromInside()) router.back();
    else router.push("/");
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // The spotlight: --mx / --my are written straight to the light and the ring
  // (which only move by transform), once per frame. No React state.
  useEffect(() => {
    const panel = panelRef.current;
    const light = lightRef.current;
    const ring = ringRef.current;
    if (!panel || !light || !ring) return;
    // reduced motion: the light stays in the middle (set in CSS), nothing moves
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let x = panel.clientWidth / 2;
    let y = panel.clientHeight / 2;
    let lastInput = -Infinity;
    let wanderFrom = 0;

    const paint = () => {
      const mx = `${x.toFixed(1)}px`;
      const my = `${y.toFixed(1)}px`;
      light.style.setProperty("--mx", mx);
      light.style.setProperty("--my", my);
      ring.style.setProperty("--mx", mx);
      ring.style.setProperty("--my", my);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - lastInput < IDLE_MS) {
        wanderFrom = 0;
        return;
      }
      // idle: drift on a slow figure, easing away from wherever the pointer was left
      if (!wanderFrom) wanderFrom = now;
      const t = now / 1000;
      const w = panel.clientWidth;
      const h = panel.clientHeight;
      const tx = w / 2 + Math.sin(t * 0.42) * w * 0.38;
      const ty = h / 2 + Math.sin(t * 0.67) * h * 0.3;
      const k = Math.min(1, (now - wanderFrom) / 1800) * 0.06 + 0.004;
      x += (tx - x) * k;
      y += (ty - y) * k;
      paint();
    };

    let moveRaf = 0;
    const onMove = (e: PointerEvent) => {
      const r = panel.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      lastInput = performance.now();
      panel.classList.add("has-pointer");
      if (!moveRaf) {
        moveRaf = requestAnimationFrame(() => {
          moveRaf = 0;
          paint();
        });
      }
    };

    const start = () => {
      if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    paint();
    start();
    panel.addEventListener("pointermove", onMove);
    panel.addEventListener("pointerdown", onMove);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      cancelAnimationFrame(moveRaf);
      panel.removeEventListener("pointermove", onMove);
      panel.removeEventListener("pointerdown", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="darkroom" role="main" aria-label="About Jainam Bhavsar">
      <div className="darkroom__panel" ref={panelRef}>
        {/* decorative prints */}
        <div className="darkroom__cards" aria-hidden="true">
          {btsCards.map((c) => (
            <div
              key={c.label}
              className="bts"
              style={
                {
                  left: c.left,
                  top: c.top,
                  width: c.w,
                  height: c.h,
                  "--rot": `${c.rot}deg`,
                  "--delay": `${c.delay}s`,
                } as CSSProperties
              }
            >
              <div className="bts__inner">
                <MediaImage src={c.src} alt="" seed={c.label} tone={c.tone} sizes={`${c.w}px`} lowPriority />
              </div>
              <span className="bts__label">{c.label}</span>
            </div>
          ))}
        </div>

        <div className="darkroom__light" ref={lightRef} aria-hidden="true" />

        <div className="darkroom__top">
          {/* a real link, so it also works before the page is interactive */}
          <Link
            href="/"
            className="xs link"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              close();
            }}
          >
            Close
          </Link>
        </div>

        <div className="darkroom__text">
          <JBMark className="darkroom__mark" title="" />
          <h1 className="darkroom__name">{info.name}</h1>
          <p className="darkroom__role">{info.role}</p>
          <p className="darkroom__intro">{info.intro}</p>

          <dl className="darkroom__contact xs">
            {contact.map((row) => (
              <div key={row.label}>
                <dt>{row.label}:</dt>
                <dd>
                  {row.href ? (
                    <a
                      href={row.href}
                      {...(row.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                    >
                      {row.value}
                    </a>
                  ) : (
                    row.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="darkroom__hint xs" aria-hidden="true">
          Move to develop the frames
        </p>

        <span className="darkroom__ring" ref={ringRef} aria-hidden="true" />
      </div>
    </div>
  );
}

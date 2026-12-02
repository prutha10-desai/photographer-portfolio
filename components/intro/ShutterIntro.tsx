"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { INTRO_DONE_EVENT, introCreep } from "@/lib/intro/gate";
import { createLoadProgress } from "@/lib/intro/loadProgress";
import type { IntroScene } from "@/lib/intro/scene";
import "./intro.css";

type Mode = "play" | "fade" | "skip";

declare global {
  interface Window {
    /** Last value the boot script showed on the counter (0–1). */
    __jbIntroP?: number;
    /** Set once this component drives the counter, which stops the boot script's loop. */
    __jbIntroLive?: boolean;
  }
}

// Start fetching three.js + the scene as soon as this chunk runs, not after hydration.
type SceneModule = typeof import("@/lib/intro/scene");
let scenePromise: Promise<SceneModule> | null = null;
const loadScene = () => (scenePromise ??= import("@/lib/intro/scene"));
if (typeof window !== "undefined" && document.documentElement.dataset.intro === "play") {
  loadScene().catch(() => {});
}

const noSubscribe = () => () => {};
const readMode = (): Mode => {
  const m = document.documentElement.dataset.intro;
  return m === "play" || m === "fade" ? m : "skip";
};

/**
 * "Shutter" intro, played on every full page load (see docs/intro-reference.html). Mounted once in
 * the root layout as the first child of <body>; the markup is server-rendered
 * so the dark shell and HUD are there at first paint. three.js and the scene
 * load with a dynamic import, only when the intro actually plays.
 */
export function ShutterIntro() {
  // the server (and hydration) always render the shell; the boot script's verdict is read after
  const mode = useSyncExternalStore<Mode>(noSubscribe, readMode, () => "play");
  const [gone, setGone] = useState(false);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<HTMLSpanElement | null>(null);
  const ltRef = useRef<HTMLSpanElement | null>(null);
  const brkRef = useRef<HTMLDivElement | null>(null);
  const afRef = useRef<HTMLSpanElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);
  const blkRef = useRef<HTMLDivElement | null>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    // Read the boot script's verdict from <html> itself: during hydration `mode` is still the
    // server value ("play"), and acting on it would make a skipped visit inert and fetch three.js.
    const real = readMode();
    if (real === "skip") return;
    const html = document.documentElement;
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) return;

    const site = document.getElementById("site");
    site?.setAttribute("inert", "");

    let cancelled = false;
    let finished = false;
    let raf = 0;
    let scene: IntroScene | null = null;
    const timers: number[] = [];

    /** The page is usable under the last of the overlay. */
    const open = () => {
      if (html.dataset.introState) return;
      html.dataset.introState = "open";
      site?.removeAttribute("inert");
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      scene?.dispose();
      scene = null;
      html.dataset.introState = "done";
      html.style.removeProperty("--intro-p");
      site?.removeAttribute("inert");
      setGone(true);
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
    };
    /** Plain 400 ms fade (reduced motion, or no WebGL). WAAPI, so the global reduced-motion rule doesn't flatten it. */
    const fadeOut = () => {
      open();
      shell.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: "ease", fill: "forwards" });
      timers.push(window.setTimeout(finish, 400));
    };

    if (real === "fade") {
      raf = requestAnimationFrame(fadeOut);
      return () => {
        cancelAnimationFrame(raf);
        timers.forEach((t) => window.clearTimeout(t));
        if (!finished) site?.removeAttribute("inert");
      };
    }

    // ───────── play ─────────
    const hud = {
      phase: phaseRef.current!,
      lt: ltRef.current!,
      brk: brkRef.current!,
      af: afRef.current!,
      flash: flashRef.current!,
      blk: blkRef.current!,
    };
    const progress = createLoadProgress();
    let noGL = false;
    let fading = false;
    let skipRequested = false;
    let sceneFrames = 0;
    // pick up exactly where the boot script's counter was, then stop its loop
    let shown = window.__jbIntroP ?? 0;
    window.__jbIntroLive = true;
    let last = performance.now();
    let lastPct = -1;
    const pointer = { x: 0, y: 0 };

    const doSkip = () => {
      skipRequested = true;
      scene?.skip();
    };
    skipRef.current = doSkip;

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    if (fine) window.addEventListener("pointermove", onPointer, { passive: true });
    // capture phase, so the page's own Escape handlers (e.g. Info's Close) never see it
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || finished) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      doSkip();
    };
    window.addEventListener("keydown", onKey, true);

    const noWebGL = () => {
      noGL = true;
      canvas.classList.add("is-off");
      progress.sceneReady();
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      // capped so a long stall doesn't skip the motion, but loosely, so a slow GPU doesn't drag it out
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      // three.js still hasn't rendered after 20 s: plain counter + fade instead
      if (!scene && !noGL && progress.sceneGaveUp()) noWebGL();
      const loaded = progress.done();
      // real progress or the time-based creep, whichever is ahead; eased and never going backwards
      const target = loaded ? 1 : Math.max(progress.value(), introCreep(now));
      shown = Math.max(shown, shown + (target - shown) * Math.min(1, dt * (loaded ? 6 : 4)));
      const pct = Math.round(shown * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        if (pctRef.current) pctRef.current.textContent = String(pct).padStart(3, "0");
      }
      html.style.setProperty("--intro-p", shown.toFixed(4));

      if (scene) {
        const out = scene.frame(dt, pointer, loaded);
        if (++sceneFrames === 1) {
          progress.sceneReady();
          shell.classList.add("is-live"); // fades the canvas in and the CSS placeholder out
        }
        if (out.k !== null) {
          // cut a growing, rotating hexagon out of the overlay (even-odd), centred on the lens
          const w = shell.clientWidth,
            h = shell.clientHeight,
            { k, cx, cy } = out;
          const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) / Math.cos(Math.PI / 6) + 4;
          const r = far * (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
          const rot = -Math.PI / 6 + (k * Math.PI) / 3;
          const hex = Array.from({ length: 6 }, (_, i) => {
            const a = rot + (i * Math.PI) / 3;
            return `${(cx + Math.cos(a) * r).toFixed(1)}px ${(cy + Math.sin(a) * r).toFixed(1)}px`;
          });
          shell.style.clipPath = `polygon(evenodd, 0 0, ${w}px 0, ${w}px ${h}px, 0 ${h}px, 0 0, ${hex.join(",")}, ${hex[0]})`;
          if (k > 0.4) open();
          if (k >= 1) finish();
        }
      } else if (noGL && loaded && !fading && shown > 0.995) {
        fading = true;
        fadeOut();
      }
    };
    raf = requestAnimationFrame(tick);

    loadScene()
      .then(({ createIntroScene }) => {
        if (cancelled || finished || noGL) return;
        try {
          scene = createIntroScene(canvas, hud);
          last = performance.now();
          if (skipRequested) scene.skip();
        } catch {
          noWebGL();
        }
      })
      .catch(() => !cancelled && noWebGL());

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      progress.dispose();
      html.style.removeProperty("--intro-p");
      scene?.dispose();
      scene = null;
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("keydown", onKey, true);
      if (!finished) site?.removeAttribute("inert");
    };
  }, [mode]);

  if (mode === "skip" || gone) return null;

  return (
    <div id="intro-shell" ref={shellRef}>
      {/* CSS-only placeholder: animates from first paint, before React or three.js have loaded */}
      <div className="intro-pre" aria-hidden="true">
        <div className="intro-pre-glow" />
        <div className="intro-pre-brk">
          <i />
          <i />
          <i />
          <i />
          <span className="intro-af">AF · searching</span>
        </div>
      </div>
      <canvas className="intro-gl" ref={canvasRef} aria-hidden="true" />
      <div className="intro-hud" aria-hidden="true">
        <div className="intro-tl">
          <b>Jainam Bhavsar</b>
          <br />
          <span>f/2.8 · 1/250 · ISO 400</span>
        </div>
        <div className="intro-brk" ref={brkRef}>
          <i />
          <i />
          <i />
          <i />
          <span className="intro-af" ref={afRef}>
            AF · searching
          </span>
        </div>
        <div className="intro-foot">
          <div className="intro-bl">
            <span className="intro-phase" ref={phaseRef}>
              Setting up the shot
            </span>
            <span className="intro-lt" ref={ltRef}>
              Loading
            </span>
          </div>
          <div className="intro-pct">
            {/* the boot script counts here before hydration */}
            <span id="intro-pct" ref={pctRef} suppressHydrationWarning>
              000
            </span>
            <sup>%</sup>
          </div>
        </div>
        <div className="intro-bar">
          <i />
        </div>
      </div>
      <div className="intro-blk" ref={blkRef} />
      <div className="intro-flash" ref={flashRef} />
      <button type="button" className="intro-skip" aria-label="Skip intro" onClick={() => skipRef.current()}>
        Skip ›
      </button>
    </div>
  );
}

/**
 * Intro (every full page load): the boot script and helpers other components use to
 * wait for it. No three.js here, so this is safe to import anywhere.
 *
 * <html data-intro> is set before first paint by INTRO_BOOT_SCRIPT:
 *   play  → the 3D intro runs (every full page load)
 *   fade  → 400 ms fade (reduced motion)
 *   skip  → nothing is shown (only if the script fails in an unexpected way; client-side
 *           navigation never remounts the intro, so it can't replay there)
 * <html data-intro-state> is set by the intro: "open" once the page is usable
 * under the last of the aperture, "done" when the overlay has gone.
 */

export const INTRO_DONE_EVENT = "jb:intro-done";

/**
 * Time-based "creep" for the load counter, so it moves from the very first paint (before React
 * or three.js have arrived) and never sits still. Real progress takes over whenever it is ahead.
 * Shared by the boot script (as a string) and ShutterIntro, so the hand-over is seamless.
 */
export const CREEP_MAX = 0.85;
export const CREEP_TAU_MS = 2400;
export const introCreep = (ms: number) => CREEP_MAX * (1 - Math.exp(-ms / CREEP_TAU_MS));

/**
 * Runs in <head>, before first paint, on every full page load (reloads included). `?intro=1` forces
 * the 3D version even with reduced motion. While the page is still loading it also drives the
 * counter and the progress bar (--intro-p on <html>) until ShutterIntro sets window.__jbIntroLive.
 */
export const INTRO_BOOT_SCRIPT = `(function(){var d=document.documentElement,w=window;try{var q=location.search.indexOf('intro=1')>-1;var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;d.dataset.intro=q?'play':(rm?'fade':'play')}catch(e){d.dataset.intro='play'}if(d.dataset.intro!=='play'||!w.requestAnimationFrame||!w.performance)return;w.__jbIntroP=0;(function f(){if(w.__jbIntroLive)return;var p=${CREEP_MAX}*(1-Math.exp(-performance.now()/${CREEP_TAU_MS}));w.__jbIntroP=p;d.style.setProperty('--intro-p',p.toFixed(4));var e=document.getElementById('intro-pct');if(e)e.textContent=('00'+Math.round(p*100)).slice(-3);requestAnimationFrame(f)})()})();`;

/** True while the intro is still covering the page (or about to). */
export function introPending(): boolean {
  if (typeof document === "undefined") return false;
  const d = document.documentElement.dataset;
  return (d.intro === "play" || d.intro === "fade") && d.introState !== "done";
}

/** Calls `fn` once the intro is over (straight away when there is none). Returns an unsubscribe. */
export function whenIntroDone(fn: () => void): () => void {
  if (!introPending()) {
    fn();
    return () => {};
  }
  const on = () => fn();
  window.addEventListener(INTRO_DONE_EVENT, on, { once: true });
  return () => window.removeEventListener(INTRO_DONE_EVENT, on);
}

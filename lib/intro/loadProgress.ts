/**
 * Real load progress for the intro (replaces the reference's simLoad()).
 * Items: fonts ready, each eager <img> on the page, window load, and the
 * intro's first WebGL frame. Progress stays ≤ 0.97 until every item is done,
 * then jumps to 1. After 8 s from navigation start the page items count as done regardless,
 * but the 3D scene is still waited for (the photographer is the point of the intro); only
 * if it hasn't rendered after 20 s does sceneGaveUp() report true and the caller fall back.
 */

const HARD_TIMEOUT_MS = 8000;
const SCENE_TIMEOUT_MS = 20000;

export interface LoadProgress {
  /** 0–1. */
  value(): number;
  done(): boolean;
  /** The 3D scene rendered its first frame (or 3D was skipped). */
  sceneReady(): void;
  /** The scene still hasn't rendered after SCENE_TIMEOUT_MS: give up on it. */
  sceneGaveUp(): boolean;
  dispose(): void;
}

export function createLoadProgress(): LoadProgress {
  let total = 0;
  let finished = 0;
  let timedOut = false;
  let sceneTimedOut = false;
  let sceneDone = false;
  const cleanups: (() => void)[] = [];

  const item = () => {
    total += 1;
    let settled = false;
    return () => {
      if (settled) return;
      settled = true;
      finished += 1;
    };
  };

  // 1. fonts
  const fonts = item();
  if (document.fonts?.ready) document.fonts.ready.then(fonts, fonts);
  else fonts();

  // 2. every <img> that isn't lazy
  Array.from(document.images)
    .filter((img) => img.loading !== "lazy" && !img.closest("#intro-shell"))
    .forEach((img) => {
      const done = item();
      if (img.complete) return done();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
      cleanups.push(() => {
        img.removeEventListener("load", done);
        img.removeEventListener("error", done);
      });
    });

  // 3. window load
  const loaded = item();
  if (document.readyState === "complete") loaded();
  else {
    window.addEventListener("load", loaded, { once: true });
    cleanups.push(() => window.removeEventListener("load", loaded));
  }

  // 4. first WebGL frame
  const sceneItem = item();
  const scene = () => {
    sceneDone = true;
    sceneItem();
  };

  // hard timeout, measured from navigation start (≈ when the shell first painted)
  const timer = window.setTimeout(() => (timedOut = true), Math.max(0, HARD_TIMEOUT_MS - performance.now()));
  const sceneTimer = window.setTimeout(() => (sceneTimedOut = true), Math.max(0, SCENE_TIMEOUT_MS - performance.now()));
  cleanups.push(() => window.clearTimeout(timer), () => window.clearTimeout(sceneTimer));

  // the page items may time out, the scene may not (until sceneGaveUp)
  const done = () => finished >= total || (timedOut && (sceneDone || sceneTimedOut));
  return {
    value: () => (done() ? 1 : Math.min(0.97, finished / total)),
    done,
    sceneReady: scene,
    sceneGaveUp: () => sceneTimedOut && !sceneDone,
    dispose: () => cleanups.forEach((c) => c()),
  };
}

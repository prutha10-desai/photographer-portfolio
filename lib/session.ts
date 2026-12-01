/** Small pieces of per-visit state shared between the nav, the home hero and the Info page. */

const ENTERED_KEY = "jb-entered";

/** True once the visitor has gone from the hero into the gallery during this session. */
export function readEntered(): boolean {
  try {
    return window.sessionStorage.getItem(ENTERED_KEY) === "1";
  } catch {
    return false; // storage unavailable
  }
}

export function writeEntered(entered: boolean) {
  try {
    if (entered) window.sessionStorage.setItem(ENTERED_KEY, "1");
    else {
      window.sessionStorage.removeItem(ENTERED_KEY);
      window.sessionStorage.removeItem(SCENE_KEY);
    }
  } catch {
    /* ignore */
  }
}

/** Home's scenes: the hero, the Salon Wall, and the Category Index below the wall. */
export type HomeScene = "hero" | "gallery" | "categories";

/** "categories" while the visitor is on (or left Home from) the Category Index. */
const SCENE_KEY = "jb-scene";

/** The Home scene to reopen: the hero, the wall, or the Category Index. */
export function readScene(): HomeScene {
  if (!readEntered()) return "hero";
  try {
    return window.sessionStorage.getItem(SCENE_KEY) === "categories" ? "categories" : "gallery";
  } catch {
    return "gallery";
  }
}

export function writeScene(scene: HomeScene) {
  if (scene === "hero") return writeEntered(false);
  writeEntered(true);
  try {
    if (scene === "categories") window.sessionStorage.setItem(SCENE_KEY, "categories");
    else window.sessionStorage.removeItem(SCENE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Runs before first paint on a full page load, so a returning visitor never sees the hero flash
 * (data-entered), or the wall flash before the Category Index (data-scene).
 */
export const ENTERED_BOOT_SCRIPT = `try{if(sessionStorage.getItem("${ENTERED_KEY}")==="1"){document.documentElement.dataset.entered="1";if(sessionStorage.getItem("${SCENE_KEY}")==="categories")document.documentElement.dataset.scene="categories"}}catch(e){}`;

/** How many pages have been shown since the site was loaded (1 = the landing page). */
let pagesSeen = 0;
export function notePageView() {
  pagesSeen += 1;
}
/** True when the current page was reached by a link inside the site, so "back" stays on the site. */
export function cameFromInside(): boolean {
  return pagesSeen > 1;
}

/** Fired by the INDEX button in the nav; the open exhibition listens for it. */
export const INDEX_EVENT = "jb:index";

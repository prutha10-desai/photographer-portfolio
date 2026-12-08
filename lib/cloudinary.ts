/**
 * Cloudinary URLs for the photographs (they are not stored in the repo).
 *
 * Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME (and optionally a folder prefix,
 * NEXT_PUBLIC_CLOUDINARY_PREFIX, e.g. "portfolio/") in .env.local. Without a
 * cloud name the site shows its generated placeholder art instead.
 */
const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
const PREFIX = process.env.NEXT_PUBLIC_CLOUDINARY_PREFIX ?? "";

/** False when no cloud name is set: show placeholders instead of requesting photos. */
export const hasCloudinary = CLOUD !== "";

export const cldId = (id: string) => `${PREFIX}${id}`;

/** Plain URL, e.g. for the modal or a CSS background. */
export function cldUrl(id: string, width = 1600, quality: number | "auto" = "auto") {
  return `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_${quality},c_limit,w_${width}/${cldId(id)}`;
}

/** next/image loader: Next picks the width from `sizes`, Cloudinary resizes and picks AVIF/WebP. */
export const cldLoader = ({ src, width, quality }: { src: string; width: number; quality?: number }) =>
  cldUrl(src, width, quality ?? "auto");

/**
 * For a `src` that may be either a local file ("/media/...") or a Cloudinary
 * public id ("info/portrait"): the loader to give next/image, or undefined
 * for a local file.
 */
export const loaderFor = (src: string) => (src.startsWith("/") || src.startsWith("http") ? undefined : cldLoader);

let warned = false;
/** Logs, once per page load, that the cloud name is missing (call from the browser). */
export function warnIfNoCloudinary() {
  if (hasCloudinary || warned) return;
  warned = true;
  console.warn(
    "[cloudinary] NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is not set, so placeholder art is shown instead of the photographs and videos. " +
      "Add it to .env.local and restart the dev server.",
  );
}

/* ───────────────────────── Video (/videos) ───────────────────────── */

const VPREFIX = process.env.NEXT_PUBLIC_CLOUDINARY_VIDEO_PREFIX ?? "";
const VBASE = () => `https://res.cloudinary.com/${CLOUD}/video/upload`;
const vid = (id: string) => `${VPREFIX}${id}`;

/** Only these widths are ever requested, so Cloudinary makes (and bills) few variants. */
export const VIDEO_WIDTHS = [720, 1280, 1920] as const;
export type VideoWidth = (typeof VIDEO_WIDTHS)[number];

/** The smallest allowed width that covers `w` (1920 at most). */
export const snapWidth = (w: number): VideoWidth => VIDEO_WIDTHS.find((x) => x >= w) ?? 1920;

/** Full playback, progressive MP4. */
export const cldVideo = (id: string, w: VideoWidth = 1280) => `${VBASE()}/f_auto:video,q_auto,c_limit,w_${w}/${vid(id)}`;

/** Poster frame grabbed at `at` seconds. No separate thumbnail upload needed. */
export const cldPoster = (id: string, at = 2, w = 1280) =>
  `${VBASE()}/so_${at},f_auto,q_auto,c_limit,w_${snapWidth(w)}/${vid(id)}.jpg`;

/** next/image loader factory for posters (widths snap to VIDEO_WIDTHS). */
export const posterLoader =
  (at = 2) =>
  ({ src, width }: { src: string; width: number }) =>
    cldPoster(src, at, width);

/** Silent 5-second hover preview, trimmed from `start`. */
export const cldPreview = (id: string, start = 2, w: VideoWidth = 720) =>
  `${VBASE()}/so_${start},du_5,ac_none,f_auto:video,q_auto,c_limit,w_${w}/${vid(id)}`;

/**
 * Playback width for the modal, picked from the viewport when it opens.
 * Vertical videos: `w` is the short side, so 720 on phones and 1280 elsewhere.
 */
export function playbackWidth(aspect: "16:9" | "9:16"): VideoWidth {
  const vw = window.innerWidth;
  if (vw < 640) return 720;
  if (aspect === "9:16" || vw < 1440) return 1280;
  return 1920;
}

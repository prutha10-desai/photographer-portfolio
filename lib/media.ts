/**
 * Turns a media path from project data into a URL the browser can load.
 *
 * Local paths like "/media/projects/project-01/thumbnail.jpg" are served from
 * the `public` folder. Absolute URLs (Cloudinary, Supabase Storage, …) pass
 * through unchanged, so switching storage later needs no component changes.
 */
/** True for media that doesn't live in `public` (so Next's image optimiser is skipped for it). */
export function isRemoteMedia(path: string): boolean {
  return /^(https?:)?\/\//.test(path) || path.startsWith("data:") || path.startsWith("blob:");
}

export function resolveMediaUrl(path?: string): string | undefined {
  if (!path) return undefined;
  if (isRemoteMedia(path)) return path;
  return path.startsWith("/") ? path : `/${path}`;
}

/** Neutral placeholder tones used when a project has no colour of its own. */
const TONES = ["#2B2622", "#7A3C3C", "#6F8A5F", "#21364F", "#4B4038", "#8B7B66", "#5C5F63", "#3D4A3F"];

export function placeholderTone(seed: string, explicit?: string): string {
  if (explicit) return explicit;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}

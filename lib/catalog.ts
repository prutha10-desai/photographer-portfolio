/**
 * Derived shapes for the /photography and /videos category pages.
 * Reads data/photography.ts and data/videos.ts; never changes them.
 */
import { rooms, shown, type Photo, type Room } from "@/data/photography";
import { shownPart, walls, type Video } from "@/data/videos";
import type { Project } from "@/types/project";

export const ALL = "all";

export interface Category {
  slug: string;
  label: string;
}

/** "Pre-wedding teaser" → "pre-wedding-teaser", "Vishv & Krishna" → "vishv-and-krishna". */
export function slugify(label: string): string {
  return label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Fisher–Yates: the numbers 0…n-1 in random order. Call on the client only (after mount or on click). */
export function shuffledIndices(n: number): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** [a, b, c, d, e] → [[a, b], [c, d], [e]]. */
export function pairs<T>(list: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2));
  return out;
}

/* ───────────────────────── Photography ───────────────────────── */

export interface PhotoItem {
  photo: Photo;
  room: Room;
  /** Unique across the site: "wildlife/leopard_01_zzylx3". */
  key: string;
}

/**
 * The rooms as the page shows them: photos without a Cloudinary id yet
 * (p('', …) slots still to fill) are left out, so are rooms with none left,
 * and only the first room of a repeated slug is kept (a slug must be unique).
 */
const shownRooms: { room: Room; photos: Photo[] }[] = (() => {
  const seen = new Set<string>();
  const out: { room: Room; photos: Photo[] }[] = [];
  for (const room of rooms) {
    const photos = room.photos.filter((ph) => ph.id.trim() !== "");
    if (seen.has(room.slug)) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[photography] two rooms use the slug "${room.slug}" (data/photography.ts): "${room.title}" is hidden until it has its own slug.`);
      }
      continue;
    }
    seen.add(room.slug);
    if (photos.length) out.push({ room, photos });
  }
  return out;
})();

/** One category per room with photos, in rooms order. */
export const photoCategories: Category[] = shownRooms.map(({ room }) => ({ slug: room.slug, label: shown(room.title) || room.slug }));

/** Every shown photo of every room, in data order. */
export const allPhotos: PhotoItem[] = shownRooms.flatMap(({ room, photos }) =>
  photos.map((photo, i) => ({ photo, room, key: `${room.slug}/${i}/${photo.id}` })),
);

export const photosByRoom: Record<string, PhotoItem[]> = Object.fromEntries(
  shownRooms.map(({ room }) => [room.slug, allPhotos.filter((it) => it.room === room)]),
);

/** The photo modal's project for a mixed list (ALL): the photos in the order shown. */
export function listProject(id: string, title: string, items: PhotoItem[]): Project {
  return {
    id,
    title,
    category: "",
    categoryId: "",
    type: "photography",
    thumbnail: "",
    images: items.map(({ photo }) => ({
      src: "",
      id: photo.id,
      title: shown(photo.title) || undefined,
      caption: shown(photo.caption) || undefined,
    })),
    order: 0,
  };
}

/* ───────────────────────── Videos ───────────────────────── */

export const REELS_LABEL = "Reels";

/** "Reel", "Restaurant reel"… all go under one REELS category. */
export const isReel = (category: string) => /reel/i.test(category);

/** The category a video is listed under. */
export const videoLabel = (v: Video) => (isReel(v.category) ? REELS_LABEL : shownPart(v.category) || "Other");

/** The walls flattened: a film or vertical wall gives its video, the reels wall gives its videos. */
export const allVideos: Video[] = walls.flatMap((w) => (w.kind === "reels" ? w.videos : [w.video]));

/** Distinct categories in order of first appearance, REELS last. */
export const videoCategories: Category[] = (() => {
  const labels: string[] = [];
  let reels = false;
  for (const v of allVideos) {
    if (isReel(v.category)) reels = true;
    else {
      const label = videoLabel(v);
      if (!labels.includes(label)) labels.push(label);
    }
  }
  if (reels) labels.push(REELS_LABEL);
  return labels.map((label) => ({ slug: slugify(label), label }));
})();

export const videosByCategory: Record<string, Video[]> = Object.fromEntries(
  videoCategories.map((c) => [c.slug, allVideos.filter((v) => slugify(videoLabel(v)) === c.slug)]),
);

export interface VideoRow {
  /** "wide": one 16:9 at full width · "pair": two 9:16 side by side · "tall": a lone 9:16, centred. */
  kind: "wide" | "pair" | "tall";
  videos: Video[];
}

/** Rows for the current list: 16:9 alone, neighbouring 9:16s paired, a lone 9:16 centred. */
export function videoRows(list: Video[]): VideoRow[] {
  const rows: VideoRow[] = [];
  for (let i = 0; i < list.length; ) {
    const v = list[i];
    const next = list[i + 1];
    if (v.aspect === "16:9") {
      rows.push({ kind: "wide", videos: [v] });
      i += 1;
    } else if (next && next.aspect === "9:16") {
      rows.push({ kind: "pair", videos: [v, next] });
      i += 2;
    } else {
      rows.push({ kind: "tall", videos: [v] });
      i += 1;
    }
  }
  return rows;
}

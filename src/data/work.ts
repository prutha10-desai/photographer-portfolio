/**
 * ─────────────────────────────────────────────────────────────────────────
 *  EVERYTHING ON THE "VIDEOS & PHOTOGRAPHY" PAGE LIVES HERE.
 *
 *  • Put files in   public/media/work/
 *  • Paths below start with /media/work/... (the `public` part is left out)
 *  • Items appear top to bottom in the order they are listed.
 *  • Leave `src` out (or point it at a file that isn't there yet) and a
 *    soft placeholder is shown instead — nothing breaks.
 *
 *  kind:   "edit"  → video edit (landscape, usually 16:9)
 *          "reel"  → vertical reel (usually 9:16)
 *          "photo" → photograph
 *  ratio:  width:height of the file, e.g. "16:9", "9:16", "3:2", "4:5", "2:3".
 *          Set it to match your file so nothing gets cropped.
 *  poster: videos only — a still frame shown before the video loads.
 *  align:  optional "left" | "center" | "right" (otherwise it alternates).
 *  hidden: true hides an item without deleting it.
 * ─────────────────────────────────────────────────────────────────────────
 */

export type WorkKind = "edit" | "reel" | "photo";

export interface WorkItem {
  id: string;
  kind: WorkKind;
  title: string;
  description: string;
  src?: string;
  poster?: string;
  ratio?: string;
  year?: string;
  place?: string;
  align?: "left" | "center" | "right";
  hidden?: boolean;
  /** Placeholder colour while the file is missing, e.g. "#6F8A5F". */
  placeholderColor?: string;
}

export const work: WorkItem[] = [
  {
    id: "edit-01",
    kind: "edit",
    title: "Wedding Memories",
    description: "A short line about this piece — where it was shot, the mood, or the story behind it.",
    src: "/media/work/edit-01.mp4",
    poster: "/media/work/edit-01-poster.jpg",
    ratio: "16:9",
    year: "2026",
    placeholderColor: "#2B2622",
  },
  {
    id: "photo-01",
    kind: "photo",
    title: "Morning Light",
    description: "A quiet frame from an early start. Replace this with a sentence about the photograph.",
    src: "/media/work/photo-01.jpg",
    ratio: "4:5",
    year: "2026",
    placeholderColor: "#8B7B66",
  },
  {
    id: "reel-01",
    kind: "reel",
    title: "Night Market",
    description: "A vertical cut made for Instagram — colour, noise and movement.",
    src: "/media/work/reel-01.mp4",
    poster: "/media/work/reel-01-poster.jpg",
    ratio: "9:16",
    year: "2026",
    placeholderColor: "#21364F",
  },
  {
    id: "photo-02",
    kind: "photo",
    title: "Quiet Fields",
    description: "Wide open land and soft weather. A line or two about the place goes here.",
    src: "/media/work/photo-02.jpg",
    ratio: "3:2",
    year: "2025",
    placeholderColor: "#6F8A5F",
  },
  {
    id: "edit-02",
    kind: "edit",
    title: "Golden Hour",
    description: "A cinematic edit cut to music. Mention the client, the brief or the feeling.",
    src: "/media/work/edit-02.mp4",
    poster: "/media/work/edit-02-poster.jpg",
    ratio: "16:9",
    year: "2025",
    placeholderColor: "#4B4038",
  },
  {
    id: "photo-03",
    kind: "photo",
    title: "Editorial Portrait",
    description: "Natural light, one take. Describe the subject or the session.",
    src: "/media/work/photo-03.jpg",
    ratio: "2:3",
    year: "2025",
    placeholderColor: "#7A3C3C",
  },
  {
    id: "reel-02",
    kind: "reel",
    title: "Celebration",
    description: "Highlights from an evening event, edited for a vertical screen.",
    src: "/media/work/reel-02.mp4",
    poster: "/media/work/reel-02-poster.jpg",
    ratio: "9:16",
    year: "2025",
    placeholderColor: "#5C5F63",
  },
  {
    id: "photo-04",
    kind: "photo",
    title: "The Atelier",
    description: "Texture, fabric and hands at work. Replace with your own words.",
    src: "/media/work/photo-04.jpg",
    ratio: "3:2",
    year: "2024",
    placeholderColor: "#3D4A3F",
  },
  {
    id: "edit-03",
    kind: "edit",
    title: "Form & Light",
    description: "A commercial piece for a product launch. One sentence is enough.",
    src: "/media/work/edit-03.mp4",
    poster: "/media/work/edit-03-poster.jpg",
    ratio: "16:9",
    year: "2024",
    placeholderColor: "#2B2622",
  },
  {
    id: "photo-05",
    kind: "photo",
    title: "Still Water",
    description: "The last frame of the day. A short note about it goes here.",
    src: "/media/work/photo-05.jpg",
    ratio: "4:5",
    year: "2024",
    placeholderColor: "#8B7B66",
  },
];

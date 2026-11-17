/**
 * ─────────────────────────────────────────────────────────────────────────
 *  INFO PAGE (/info): bio, contact and the behind-the-scenes cards.
 *
 *  • Contact: a row with no `href` is shown as plain text.
 *  • Cards: put images in public/media/info/ and set `src`. A card without
 *    an image shows its `tone` colour instead.
 * ─────────────────────────────────────────────────────────────────────────
 */
export const info = {
  name: "Jainam Bhavsar",
  role: "Photographer & Video Editor",
  intro:
    "Capturing moments, creating stories, and bringing visuals to life through photography and filmmaking.",
};

export interface ContactRow {
  label: string;
  value: string;
  href?: string;
}

export const contact: ContactRow[] = [
  { label: "Email", value: "bhavsarjainam1310@gmail.com", href: "mailto:bhavsarjainam1310@gmail.com" },
  { label: "Instagram", value: "@thatboiiijnm", href: "https://www.instagram.com/thatboiiijnm/" },
  { label: "Location", value: "[LOCATION]" },
];

export interface BtsCard {
  /** Optional image, e.g. "/media/info/on-set.jpg". */
  src?: string;
  label: string;
  /** Colour shown while there is no image. */
  tone: string;
  /** Position of the top-left corner of the card, as a share of the panel. */
  left: string;
  top: string;
  /** Size in px. */
  w: number;
  h: number;
  /** Tilt in degrees. */
  rot: number;
  /** Float animation offset in seconds (negative = already under way). */
  delay: number;
}

/** All cards start at the edges so the centre text stays clear. */
export const btsCards: BtsCard[] = [
  { label: "Behind the lens", left: "4%", top: "11%", w: 210, h: 270, rot: -6, tone: "#7A3C3C", delay: -1 },
  { label: "On set · Golden Hour", left: "17%", top: "60%", w: 260, h: 172, rot: 5, tone: "#21364F", delay: -4 },
  { label: "Night Market", left: "2%", top: "74%", w: 168, h: 116, rot: -10, tone: "#8B7B66", delay: -6.5 },
  { label: "Location scout", left: "31%", top: "5%", w: 170, h: 114, rot: 3, tone: "#6F8A5F", delay: -2.5 },
  { label: "The Atelier · BTS", left: "73%", top: "8%", w: 240, h: 160, rot: 6, tone: "#4B4038", delay: -5 },
  { src: "/media/info/portrait.jpg", label: "Self portrait", left: "83%", top: "37%", w: 196, h: 262, rot: -4, tone: "#2B2622", delay: -3 },
  { label: "Colour suite", left: "69%", top: "70%", w: 268, h: 178, rot: -3, tone: "#5C5F63", delay: -7.5 },
  { label: "Wedding day", left: "57%", top: "84%", w: 150, h: 100, rot: 8, tone: "#3D4A3F", delay: -8 },
];

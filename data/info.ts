/**
 * ─────────────────────────────────────────────────────────────────────────
 *  INFO PAGE (/info): bio, contact details and the darkroom polaroids.
 *
 *  • Images (portrait and polaroid `src`): either a Cloudinary public id,
 *    e.g. "info/behind-the-lens" (no file extension), or a local file in
 *    public/, e.g. "/media/info/on-set.jpg". A print without `src` shows its
 *    `tone` colour.
 *  • The WhatsApp number comes from NEXT_PUBLIC_WHATSAPP_NUMBER (.env.local).
 * ─────────────────────────────────────────────────────────────────────────
 */

export interface Polaroid {
  caption: string;
  /** Which margin the print hangs in. */
  side: "L" | "R";
  /** Centre y, as a fraction of the viewport height. */
  y: number;
  /** Photo size in px (the frame adds 24 × 58). */
  w: number;
  h: number;
  /** Tilt in degrees. */
  rot: number;
  /** Colour shown while there is no photo. */
  tone: string;
  /** Float animation offset in seconds (negative = already under way). */
  delay: number;
  /** 0 = against the screen edge, 1 = against the portrait. */
  inset: number;
  /** Optional photo: a Cloudinary public id ("info/on-set") or a local path ("/media/info/on-set.jpg"). */
  src?: string;
  /**
   * Phones (≤ 640px): the band the print sits in, at the top or bottom of the
   * screen (laid out left to right in list order, never overlapping);
   * null hides it on phones.
   */
  phone: "top" | "bottom" | null;
}

const polaroids: readonly Polaroid[] = [
  { caption: "Behind the lens",      side: "L", y: 0.17, w: 200, h: 240, rot: -6, tone: "#7A3C3C", delay: -1,   inset: 0.3, phone: "top", src: "jainam_b_w_lrk_dv1k6q" },
  { caption: "Location scout",       side: "L", y: 0.42, w: 210, h: 150, rot:  4, tone: "#6F8A5F", delay: -2.5, inset: 0.75, phone: "top", src: "Snapchat-1939284975_1_q3rhot" },
  { caption: "On set · Golden Hour", side: "L", y: 0.64, w: 230, h: 160, rot:  5, tone: "#21364F", delay: -4,   inset: 0.2, phone: "bottom", src: "IMG_20240504_061242_makxde" },
  { caption: "Night Market",         side: "L", y: 0.88, w: 170, h: 130, rot: -9, tone: "#8B7B66", delay: -6.5, inset: 0.65, phone: null, src: "Picsart_24-01-23_01-52-35-601_fqx9an" },
  { caption: "The Atelier · BTS",    side: "R", y: 0.15, w: 220, h: 160, rot:  6, tone: "#4B4038", delay: -5,   inset: 0.7, phone: "top", src: "IMG_20250920_152946_x4zku2" },
  { caption: "Self portrait",        side: "R", y: 0.4,  w: 180, h: 230, rot: -4, tone: "#2B2622", delay: -3,   inset: 0.25, phone: "top", src: "DSC05230_mp1ead" },
  { caption: "Colour suite",         side: "R", y: 0.66, w: 240, h: 170, rot: -3, tone: "#5C5F63", delay: -7.5, inset: 0.6, phone: "bottom", src: "DSC00935_c6tlq1" },
  { caption: "Wedding day",          side: "R", y: 0.89, w: 170, h: 125, rot:  8, tone: "#3D4A3F", delay: -8,   inset: 0.3, phone: null, src: "Videoshot_20250426_133800_epkxjd" },
];

export const info = {
  name: "JAINAM BHAVSAR",
  quote: "“I was CREATED to CREATE.”",
  bio: "Jainam Bhavsar is a creative photographer, graphic designer, and video editor with over 6 years of hands-on visual storytelling experience. Currently working full-time at Front Door Media Production in Gandhinagar, he specializes in wildlife, astrophotography, portrait, pre-wedding, and commercial product shoots. He handles the entire creative pipeline—from shoot planning, composition, and lighting to post-production using tools like Adobe Photoshop, Lightroom, and CapCut. In addition to photography, he designs brand assets including logos, posters, and merchandise. He combines technical precision with artistic flair to deliver impactful, high-quality visuals tailored to client needs.",
  portrait: { src: "/media/info/portrait.jpg", alt: "Jainam Bhavsar holding a grey kitten", width: 1200, height: 1500 },
  contact: {
    instagram: { label: "@thatboiiijnm", href: "https://instagram.com/thatboiiijnm" },
    phone: { label: "+91 80000 76049", href: "tel:+918000076049" },
    email: { label: "bhavsarjainam1310@gmail.com", href: "mailto:bhavsarjainam1310@gmail.com" },
    location: "Gandhinagar, Gujarat, India",
    whatsappGreeting: "Hi Jainam, I saw your portfolio and would like to talk about a project.",
    replyTime: "I usually reply within 48 hours.",
  },
  credit: "© Made by Prutha Desai",
  polaroids,
} as const;

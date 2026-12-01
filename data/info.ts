/**
 * ─────────────────────────────────────────────────────────────────────────
 *  INFO PAGE (/info): bio, contact details and the darkroom polaroids.
 *
 *  • Polaroids: put an image in public/media/info/ and set `src` on a print
 *    to show the photo; without one, the print shows its `tone` colour.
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
  /** Optional photo, e.g. "/media/info/on-set.jpg". */
  src?: string;
  /**
   * Phones (≤ 640px): the print's top-left corner as fractions of the screen,
   * in a band above or below the text; null hides it on phones.
   */
  phone: { x: number; y: number } | null;
}

const polaroids: readonly Polaroid[] = [
  { caption: "Behind the lens",      side: "L", y: 0.17, w: 200, h: 240, rot: -6, tone: "#7A3C3C", delay: -1,   inset: 0.3, phone: { x: -0.06, y: 0.06 } },
  { caption: "Location scout",       side: "L", y: 0.42, w: 210, h: 150, rot:  4, tone: "#6F8A5F", delay: -2.5, inset: 0.75, phone: { x: 0.3, y: 0.07 } },
  { caption: "On set · Golden Hour", side: "L", y: 0.64, w: 230, h: 160, rot:  5, tone: "#21364F", delay: -4,   inset: 0.2, phone: { x: -0.02, y: 0.79 } },
  { caption: "Night Market",         side: "L", y: 0.88, w: 170, h: 130, rot: -9, tone: "#8B7B66", delay: -6.5, inset: 0.65, phone: null },
  { caption: "The Atelier · BTS",    side: "R", y: 0.15, w: 220, h: 160, rot:  6, tone: "#4B4038", delay: -5,   inset: 0.7, phone: { x: 0.6, y: 0.09 } },
  { caption: "Self portrait",        side: "R", y: 0.4,  w: 180, h: 230, rot: -4, tone: "#2B2622", delay: -3,   inset: 0.25, phone: { x: 0.78, y: 0.14 } },
  { caption: "Colour suite",         side: "R", y: 0.66, w: 240, h: 170, rot: -3, tone: "#5C5F63", delay: -7.5, inset: 0.6, phone: { x: 0.52, y: 0.81 } },
  { caption: "Wedding day",          side: "R", y: 0.89, w: 170, h: 125, rot:  8, tone: "#3D4A3F", delay: -8,   inset: 0.3, phone: null },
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

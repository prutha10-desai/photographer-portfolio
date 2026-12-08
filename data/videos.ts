/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE FILM REEL (/videos), in the order the walls turn.
 *
 *  • `id` is the video's Cloudinary public id (without the folder prefix,
 *    see NEXT_PUBLIC_CLOUDINARY_VIDEO_PREFIX). No video files in the repo:
 *    posters and hover previews are cut from the video by Cloudinary.
 *  • `film` = a 16:9 wall, `vertical` = a 9:16 wall, `reels` = 4 short
 *    vertical reels side by side on one wall.
 *  • Anything still set to 'TODO' is hidden on the page and listed in the
 *    browser console during development.
 *  • `categoryId` (optional) is a video category from data/categories.ts,
 *    so Home's "Go straight to a room" links land on that wall.
 * ─────────────────────────────────────────────────────────────────────────
 */

export type Video = {
  id: string; title: string; category: string;
  client: string; role: string; year: string;
  aspect: '16:9' | '9:16';
  poster?: number;        // seconds for the poster frame, default 2
  previewStart?: number;  // seconds where the 5 s hover preview starts, default 2
  fullUrl?: string;       // optional Vimeo/YouTube link; if set the modal embeds it instead of the MP4
  categoryId?: string;    // optional: a video category from data/categories.ts (Home's index links here)
};
export type Wall =
  | { kind: 'film' | 'vertical'; video: Video }
  | { kind: 'reels'; title: string; desc: string; videos: Video[] };

const v = (id: string, title: string, category: string, client: string, role: string, year: string, aspect: Video['aspect'], extra: Partial<Video> = {}): Video =>
  ({ id, title, category, client, role, year, aspect, ...extra });

export const walls: Wall[] = [
  { kind: 'vertical', video: 
    v('Copy_of_Dhi_by_dhara_emoziu', 'Dhii Brooch', 'Product ad', 'Dhi by Dhara', 'Shot & edited', 'TODO', '9:16', { categoryId: 'commercial', poster: 8, previewStart: 7 }) /* opens on black: poster at 8 s shows the umbrella brooch */ },
  { kind: 'vertical', video: 
    v('DHII_BROOCH_AD_by_JAINAM_4K_60FPS_bm46lb', 'Dhii Brooch', 'Product ad', 'Dhi by Dhara', 'Shot & edited', 'TODO', '9:16', { categoryId: 'commercial' }) },
  // Hidden: 'vk-teaser' is not on Cloudinary (404). Put the real public id here and uncomment.
  // { kind: 'film',     video:
  //   v('vk-teaser', 'Vishv & Krishna', 'Pre-wedding teaser', 'Vishv & Krishna', 'Shot & edited', 'TODO', '16:9') },
  { kind: 'vertical', video: 
    v('Copy_of_Welcome_to_Zanskar_JAINAM_BHAVSAR_xpvnbn', 'Welcome to Zanskar', 'Travel film', 'Personal', 'Shot & edited', 'TODO', '9:16', { categoryId: 'cinematography' }) },
  { kind: 'film',     video: 
    v('REWYND_AMAZON_VIDEO_FINAL_4K_yrrwgl', 'Rewynd', 'Animated product film', 'Rewynd', 'Animation & edit', '2024', '16:9') },
  { kind: 'vertical', video: 
    v('Copy_of_A_ride_to_Sainj_Jainam_Bhavsar_bya7hs', 'A Ride to Sainj', 'Travel film', 'Personal', 'Shot & edited', 'TODO', '9:16') },
  { kind: 'film',     video: 
    v('Copy_of_Interior_Reception_work_space_ifqs58', 'Reception & Workspace', 'Interior film', 'TODO', 'Shot & edited', 'TODO', '16:9') },
  { kind: 'vertical', video: 
    v('Copy_of_DWARKA_keytvu', 'Dwarka', 'Travel film', 'Personal', 'Shot & edited', '2025', '9:16', { categoryId: 'documentary' }) },
  { kind: 'vertical', video: 
    v('Copy_of_AADHYA_BIRTHDAY_txebme', 'Aadhya Birthday', 'Reel', 'Aadhya', 'Shot & edited', '2025', '9:16', { categoryId: 'documentary' }) },
  { kind: 'film',     video: 
    v('Copy_of_Kankotri_lekhan_01_h2zooc', 'Kankotri Lekhan', 'Wedding ritual', 'TODO', 'Shot & edited', 'TODO', '16:9', { categoryId: 'wedding-film' }) },
  { kind: 'reels', title: 'Reels', desc: 'Short-form work for local brands.', videos: [
    v('FORTUNER_PPF_WORK_z0rmsk', 'Fortuner PPF', 'Reel', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16'),
    v('Scorpio_Classic_CERAMIC_COATING_hbldpa', 'Scorpio Ceramic', 'Reel', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16'),
    v('Velar_floor_mats_dh8bg2', 'Velar Floor Mats', 'Reel', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16'),
    v('Copy_of_Achija_Restaurant_video_by_JAINAM_i3cs75', 'Achija', 'Restaurant reel', 'Achija Restaurant', 'Shot & edited', 'TODO', '9:16'),
    v('Matheran_01_guojnc', 'Matheran', 'Travel reel', 'Matheran', 'Shot & edited', 'TODO', '9:16'),
  ]},
  // Optional extras: uncomment to add two more 16:9 walls before Reels
  { kind: 'film', video: v('Copy_of_Jay_ambe_flower_mart_01_cxpbrr', 'Jay Ambe Flower Mart', 'Wedding decor', 'Jay Ambe Flower Mart', 'Shot & edited', 'TODO', '16:9') },
  { kind: 'film', video: v('Copy_of_Jay_ambe_flower_mart_02_ogpvi7', 'Jay Ambe Flower Mart II', 'Wedding decor', 'Jay Ambe Flower Mart', 'Shot & edited', 'TODO', '16:9') },
];

/* ───────────────────────── TODO placeholders ───────────────────────── */

/** A label part as shown on the page: '' while it still says exactly 'TODO'. */
export const shownPart = (text: string | undefined): string => (!text || text.trim() === 'TODO' ? '' : text);

/** Every field that still says TODO, e.g. "vk-teaser.year". */
export function todoFields(list: Wall[] = walls): string[] {
  const out: string[] = [];
  const check = (video: Video) => {
    for (const key of ['title', 'category', 'client', 'role', 'year'] as const) {
      if (video[key].trim() === 'TODO') out.push(`${video.id}.${key}`);
    }
  };
  for (const w of list) {
    if (w.kind === 'reels') {
      if (w.title.trim() === 'TODO') out.push('reels.title');
      if (w.desc.trim() === 'TODO') out.push('reels.desc');
      w.videos.forEach(check);
    } else check(w.video);
  }
  return out;
}

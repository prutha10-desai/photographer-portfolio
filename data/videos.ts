/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE VIDEO CATEGORIES (/videos), in display order.
 *
 *  Add a category below with a unique slug, title, and one or more videos.
 *  Set `layout: 'reels'` to hang its vertical videos together on one wall.
 *
 *  • `id` is the video's Cloudinary public id (without the folder prefix,
 *    see NEXT_PUBLIC_CLOUDINARY_VIDEO_PREFIX).
 *  • `film` videos use 16:9; `vertical` videos use 9:16.
 *  • Anything still set to 'TODO' is hidden on the page and listed in the
 *    browser console during development.
 * ─────────────────────────────────────────────────────────────────────────
 */

export type Video = {
  id: string;
  title: string;
  category: string;
  client: string;
  role: string;
  year: string;
  aspect: '16:9' | '9:16';
  poster?: number;
  previewStart?: number;
  fullUrl?: string;
  categoryId?: string;
};

type VideoEntry = Omit<Video, 'category'>;

export type VideoCategory =
  | { slug: string; title: string; desc: string; layout: 'reels'; videos: VideoEntry[] }
  | { slug: string; title: string; desc?: string; layout?: 'individual'; videos: VideoEntry[] };

export type Wall =
  | { kind: 'film' | 'vertical'; video: Video }
  | { kind: 'reels'; title: string; desc: string; videos: Video[] };

const v = (
  id: string,
  title: string,
  client: string,
  role: string,
  year: string,
  aspect: Video['aspect'],
  extra: Partial<Pick<Video, 'poster' | 'previewStart' | 'fullUrl' | 'categoryId'>> = {},
): VideoEntry => ({ id, title, client, role, year, aspect, ...extra });

export const categories: VideoCategory[] = [
  {
    slug: 'wedding-ritual',
    title: 'Wedding ritual',
    videos: [
      v('Copy_of_Kankotri_lekhan_01_h2zooc', 'Kankotri Lekhan', 'TODO', 'Shot & edited', 'TODO', '16:9', {
        categoryId: 'wedding-film',
      }),
      v('Dhrumil_Ruchita_1080p_1_pnssx1', 'Gol Dhana', 'TODO', 'Shot & edited', 'TODO', '16:9'),
      
    ],
  },
  {
    slug: 'wedding-decor',
    title: 'Wedding decor',
    videos: [
      v('Copy_of_Jay_ambe_flower_mart_02_ogpvi7', 'Jay Ambe Flower Mart ', 'Jay Ambe Flower Mart', 'Shot & edited', 'TODO', '16:9'),
      v('Copy_of_Jay_ambe_flower_mart_01_cxpbrr', 'Jay Ambe Flower Mart II', 'Jay Ambe Flower Mart', 'Shot & edited', 'TODO', '16:9'),
      v('Jay_Ambe_Reel_-compressed_urtg4u', 'Jay Ambe Flower Mart III', 'Jay Ambe Flower Mart', 'Shot & edited', 'TODO', '16:9'),
      v('copy_1751CFBA-5857-41F7-BFE7-02372F6C0B1B-compressed_1_twfafb', 'Jay Ambe Flower Mart IV', 'Jay Ambe Flower Mart', 'Shot & edited', 'TODO', '16:9'),
      
    ],
  },
  {
    slug: 'wedding-film',
    title: 'Wedding film ',
    videos: [
      v('Copy_of_V_K_Always_hwbxau', 'V&K Always', 'Vishv & Krishna', 'Shot & edited', 'TODO', '16:9'),
      v('Copy_of_V_K_all_my_life_ecjwrv', 'V&K All My Life', 'Vishv & Krishna', 'Shot & edited', 'TODO', '16:9'),
      v('Copy_of_V_K_Teaser_1_dzb4ml', 'V&K Wedding Teaser', 'Vishv & Krishna', 'Shot & edited', 'TODO', '16:9'),
    ],
  },
  {
    slug: 'product-ad',
    title: 'Product ad',
    videos: [
      v('Copy_of_Dhi_by_dhara_emoziu', 'Dhii Brooch', 'Dhi by Dhara', 'Shot & edited', 'TODO', '9:16', {
        categoryId: 'commercial',
        poster: 8,
        previewStart: 7,
      }),
      v('DHII_BROOCH_AD_by_JAINAM_4K_60FPS_bm46lb', 'Dhii Brooch', 'Dhi by Dhara', 'Shot & edited', 'TODO', '9:16', {
        categoryId: 'commercial',
      }),
    ],
  },
  {
    slug: 'car-accessories',
    title: 'Car Accessories',
    desc: 'Reels made by Jainam Bhavsar for car accessories.',
    layout: 'reels',
    videos: [
      v('FORTUNER_PPF_WORK_z0rmsk', 'Fortuner PPF', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 5,
      }),
      v('Scorpio_Classic_CERAMIC_COATING_hbldpa', 'Scorpio Ceramic', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 8,
      }),
      v('Velar_floor_mats_dh8bg2', 'Velar Floor Mats', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 2,
      }),
      v('Tata_nexon_01_seat_cover_gzkxin', 'Tata Nexon Seatcover Glazing', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 11,
      }),
      v('KIA_SONET_CERAMIC_MAINTENANCE_wuewtd', 'Kia Sonet Ceramic Maintenance', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 35,
      }),
      v('Wagon_R_seat_covers_gqch9o', 'Wagon R Seatcover Glazing', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 8,
      }),
      v('Toyota_hyrider_seat_covers_j2qu5v', 'Toyota Hyrider Seatcovers Glazing', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 8,
      }),
      v('Tata_Altroz_Seat_coverz_vxqpyd', 'Tata Altroz Seatcovers Glazing', 'Dharti Car Accessories', 'Shot & edited', '2025', '9:16', {
        poster: 5,
      }),
    ],
  },
  {
    slug: 'travel-film',
    title: 'Travel film',
    videos: [
      v('Copy_of_Welcome_to_Zanskar_JAINAM_BHAVSAR_xpvnbn', 'Welcome to Zanskar', 'Personal', 'Shot & edited', 'TODO', '9:16', {
        categoryId: 'cinematography',
      }),
      v('Copy_of_A_ride_to_Sainj_Jainam_Bhavsar_bya7hs', 'A Ride to Sainj', 'Personal', 'Shot & edited', 'TODO', '9:16'),
      v('Copy_of_DWARKA_keytvu', 'Dwarka', 'Personal', 'Shot & edited', '2025', '9:16', {
        categoryId: 'documentary',
      }),
    ],
  },
  {
    slug: 'animated-product-film',
    title: 'Animated product film',
    videos: [
      v('REWYND_AMAZON_VIDEO_FINAL_4K_yrrwgl', 'Rewynd', 'Rewynd', 'Animation & edit', '2024', '16:9'),
    ],
  },
  {
    slug: 'interior-film',
    title: 'Interior film',
    videos: [
      v('INTERIOR_01_FINAL_KAIROS_MEDIAmp4_ifbol2', 'Kairos Media Interior', 'TODO', 'Shot & edited', 'TODO', '16:9'),
      
      v('Copy_of_Achija_Restaurant_video_by_JAINAM_i3cs75', 'Achija', 'Achija Restaurant', 'Shot & edited', 'TODO', '9:16'),
      v('Copy_of_Interior_Reception_work_space_ifqs58', 'Reception & Workspace', 'TODO', 'Shot & edited', 'TODO', '16:9'),
    ],
  },
  {
    slug: 'reels',
    title: 'Reels',
    desc: 'Short-form work for local brands.',
    layout: 'reels',
    videos: [
      v('Copy_of_AADHYA_BIRTHDAY_txebme', 'Aadhya Birthday', 'Aadhya', 'Shot & edited', '2025', '9:16', {
        categoryId: 'documentary',
      }),
      v('HABITAT_DESTRUCTION_FINAL_isxtza', 'Habitat Destruction', 'TODO', 'Shot & edited', 'TODO', '16:9'),
      v('Matheran_01_guojnc', 'Matheran', 'Matheran', 'Shot & edited', 'TODO', '9:16'),
    ],
  },
  
];

const withCategory = (category: VideoCategory, entry: VideoEntry): Video => ({
  ...entry,
  category: category.title,
});

export const walls: Wall[] = categories.flatMap((category): Wall[] => {
  const videos = category.videos.map((entry) => withCategory(category, entry));
  if (category.layout === 'reels') {
    return [{ kind: 'reels', title: category.title, desc: category.desc, videos }];
  }
  return videos.map((video) => (video.aspect === '16:9' ? { kind: 'film', video } : { kind: 'vertical', video }));
});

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
  for (const wall of list) {
    if (wall.kind === 'reels') {
      if (wall.title.trim() === 'TODO') out.push('reels.title');
      if (wall.desc.trim() === 'TODO') out.push('reels.desc');
      wall.videos.forEach(check);
    } else {
      check(wall.video);
    }
  }
  return out;
}

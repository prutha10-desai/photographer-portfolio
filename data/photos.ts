import sizes from './photo-sizes.json';

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE PHOTOS ROOMS (/photos), in the order they hang.
 *
 *  • `id` is the photo's Cloudinary public id (without the folder prefix,
 *    see NEXT_PUBLIC_CLOUDINARY_PREFIX). The photos are not in the repo.
 *  • Width / height come from data/photo-sizes.json — run `npm run sizes`
 *    after adding photos.
 *  • Room numbers (I, II, III…) come from the order below.
 *  • Anything still set to 'TODO' is hidden on the page and listed in the
 *    browser console during development.
 * ─────────────────────────────────────────────────────────────────────────
 */

export type Photo = { id: string; title: string; caption: string; w?: number; h?: number };
export type Room = {
  slug: string;
  title: string;
  desc: string;
  place: string;
  year: string;
  photos: Photo[];
  /** Optional: a category id from data/categories.ts, so Home's index can link here. */
  categoryId?: string;
};

const S = sizes as Record<string, { w: number; h: number }>;
const p = (id: string, title: string, caption: string): Photo => ({ id, title, caption, ...S[id] });

export const rooms: Room[] = [
  { slug: 'couple', title: 'Love Stories', categoryId: 'wedding', desc: 'An easy afternoon by the water.', place: 'TODO', year: 'TODO', photos: [
    p('DSC03790_zkvegr', 'A Quiet Afternoon', 'TODO'),
    p('DSC04259-2_vmsjup', 'Framed in Time', 'TODO'),
    p('DSC03412_iapslo', 'The Quiet Between', 'TODO'),
    p('DSC03629_trteig', 'A Walk Together', 'TODO'),
    p('DSC01805_bb6gbz', 'A Walk in White', 'TODO'),
    p('DSC04089_lzkxw2', 'Old-World Romance', 'TODO'),
    p('DSC04010_a6muwv', 'An Intimate Embrace', 'TODO'),
    p('DSC01160_d2rbi7', 'Into the Tide', 'TODO'),
    p('03614_o7qxrw', 'Red Among the Green', 'TODO'),
    p('DSC03398_sixxsu', 'The Ring Moment', 'TODO'),
    p('DSC01782_sklr8x', 'In Step', 'TODO'),
    p('IMG_0904_or2ght', 'Along the Shore', 'TODO'),
    p('DSC01925_bjrbx7', 'A Classic Embrace', 'TODO'),
    p('01_kbzfae', 'Beneath the Bare Tree', 'TODO'),
    p('DSC03582_r0pvrr', 'A Walk Through Green', 'TODO'),
  ]},
  { slug: 'portraits-1', title: 'Portraits', categoryId: 'portraits', desc: 'Storytelling through everyday moments.', place: 'TODO', year: 'TODO', photos: [
    p('f13927680_lcjpkb', 'Portrait in the Garden', 'TODO'),
    p('f5678592_oabv1y', 'Sunlit Mustard', 'TODO'),p('DSC07576_bhha2l', 'Electric Stage', 'TODO'),
    p('DSC07395_bi1rvm', 'The Guitarist', 'TODO'),
    p('DSC03943_tpj86i', 'A Moment in Red', 'TODO'),
    p('DSC04096_vxtlhe', 'The Bridal Gaze', 'TODO'),
    p('DSC04061_kqocpy', 'A Bridal Portrait', 'TODO'),
    p('DSC04423-3_ics4xn', 'A Quiet Glance', 'TODO'),
    p('DSC07358_sib1nt', 'Blue-Lit Performance', 'TODO'),
    p('DSC04096_2_kbdgyz', 'Monochrome Bride', 'TODO'),
    p('DSC04021_k2gqgp', 'Bridal Gold', 'TODO'),
    
  ]},
  { slug: 'wildlife', title: 'Wildlife', categoryId: 'wildlife', desc: 'Patience, low light, and the moment an animal looks back.', place: 'TODO', year: '2024–25', photos: [
    p('leopard_01_zzylx3', 'Eyes in the Dark', 'TODO place'),
    p('Common_Kestrel_gqvahz', 'Kestrel Portrait', 'TODO place'),
    p('Bamboo_Pit_Viper_New_05__mdj8m3', 'Coiled in Green', 'TODO place'),
    p('IMG_20240801_084118_ba2uuo', 'Stillwater Pelican', 'TODO place · 2024'),
    p('559A1754-3_h9ptqi', 'Owl in the Meadow', 'TODO place · 2024'),
    p('IMG_20240104_225252.png_lrhsjo', 'Desert Fox Pair', 'TODO place · 2024'),
    p('chinkara_tvsy7i', 'Night Watch', 'TODO place'),
    p('Indian_Rock_Python_02_Portrait_lhvbmr', 'Python in Shadow', 'TODO place'),
  ]},
  
  { slug: 'auto-mobiles', title: 'Automobiles', categoryId: 'automobiles', desc: 'Panning at track speed.', place: 'TODO', year: '2025', photos: [
    p('DSC02843_eksaxc', 'Redline Motion', 'TODO track · 2025'),
    p('DSC03058_gfzldw', 'Chrome and Coil', 'TODO track · 2025'),
    p('DSC03513_j6uttu', 'Cornering at Speed', 'TODO track · 2025'),
    p('DSC02674_zfwxnc', 'Classic Twins', 'TODO track · 2025'),
    p('DSC00874_1_xqk1ma', 'Three-Point Star', 'TODO · 2025'),
    p('DSC00942_o9uihp', 'Mustang in Monochrome', 'TODO · 2025'),
    p('DSC01019_ayfsky', 'Blue Stripes, Yellow Mustang', 'TODO · 2025'),
    p('DSC00883_j3ue1i', 'Under the Hood', 'TODO · 2025'),
    p('DSC01006_jbigya', 'The Orange Classic', 'TODO · 2025'),
    p('DSC03322_gpkn62', 'Race Day', 'TODO track · 2025'),
  ]},
  
  
  { slug: 'dhi-by-dhara', title: 'Dhi by Dhara', desc: 'Product stills for a handmade brooch label.', place: 'Studio', year: 'TODO', categoryId: 'fashion', photos: [
    p('DSC09816_ci1dnw', 'Beaded Parasol', 'Studio'),
    p('DSC09858_zlonym', 'Jewel-Tone Paisley', 'Studio'),
    p('IMG-20250829-WA0004_vziedm', 'Golden Elephant', 'Studio'),
    p('DSC09874_vdjf1s', 'Blush Petal', 'Studio'),
    p('DSC09890_rggfy5', 'Embroidered Paisley', 'Studio'),
    p('DSC09825_mfkdll','Embroidered Dholki', 'Studio'),
    p('DSC09866_bjkzih','Blue Leaf', 'Studio'),
    p('DSC09828_fdzeth','Colorful Paisleys', 'Studio'),

  ]},
  
  { slug: 'product', title: 'Product Shoot', categoryId: 'product', desc: 'Packaging and table shots for a snack brand.', place: 'Studio', year: 'TODO', photos: [
    p('Copy_of_Black_pepper_peanut_krj48s', 'Black Pepper Peanuts', 'Studio'),
    p('lime_chilli_peanut_vycqs0', 'Lime & Chilli Peanuts', 'Studio'),
    p('hing_jera_chana_05_aic1sq', 'Hing Jeera Chana', 'Studio'),
    p('rewynd_product_shoot_eayfz4', 'Snack-Time Pairing', 'Studio'),
  ]},
  
  { slug: 'jeff', title: 'Jeff', desc: 'My most patient model.', place: 'Home', year: '2025', photos: [
    p('DSC05096_hltmjo', 'Golden-Eyed Glance', 'Home · 2025'),
    p('DSC05230_k91rua', 'Window-Light Nap', 'Home · 2025'),
    p('DSC05148-2_-_Copy_wi63f2', 'On the Sill', 'Home · 2025'),
    p('DSC05399_mq7ohd', 'Neon Night', 'Home · 2025'),
  ]},
  { slug: 'everyday-frames', title: 'Everyday Frames', categoryId: 'everyday-frames', desc: 'Storytelling through everyday moments.', place: 'TODO', year: 'TODO', photos: [
    p('Snapchat-1939284975_1_q3rhot', 'Flock on the Hillside', 'TODO'),
    p('IMG_20250920_152638_f6jdzc', 'Street-Side Snack Cart', 'TODO'),
    p('Seputar_Gcam27_May_18_05._Natural_HD_Blur_2_2_yw6wht', 'Waiting at the Platform', 'TODO'),
    p('IMG_20240504_061242_makxde', 'Sunset Over the Old Town', 'TODO'),
    p('DSC_0234_wpb6c8', 'Through the Narrow Lane', 'TODO'),
    p('DSC01403_afepn3', 'Carved Corridor', 'TODO'),
    p('DSC01445_uddxqz', 'Sunlit Stone Pavilion', 'TODO'),
    
    p('IMG_20250806_110739_obzthu', 'Into the Fog', 'TODO · 2025'),
    p('IMG_20250807_125426_wym8q8', 'Tracks into the Mist', 'TODO · 2025'),
    p('IMG_20250807_125401_qh7qjq', 'Fogbound Platform', 'TODO · 2025'),
  ]},
  
  
  
  
];

/** Lookup by id, so Home and Info can reuse photos later. */
export const photoById = Object.fromEntries(rooms.flatMap(r => r.photos.map(ph => [ph.id, ph])));

/* ───────────────────────── TODO placeholders ───────────────────────── */

const IS_TODO = /\bTODO\b/;

/**
 * Text as it may appear on the page: parts of a "a · b · c" line that still
 * say TODO are dropped ('TODO place · 2024' → '2024', 'TODO' → '').
 */
export function shown(text: string | undefined): string {
  if (!text) return '';
  return text
    .split(' · ')
    .filter((part) => part.trim() && !IS_TODO.test(part))
    .join(' · ');
}

/** Every field that still says TODO, e.g. "wildlife.place" or "wildlife/wildlife-kestrel.caption". */
export function todoFields(list: Room[] = rooms): string[] {
  const out: string[] = [];
  for (const r of list) {
    for (const key of ['title', 'desc', 'place', 'year'] as const) {
      if (IS_TODO.test(r[key])) out.push(`${r.slug}.${key}`);
    }
    for (const ph of r.photos) {
      if (IS_TODO.test(ph.title)) out.push(`${r.slug}/${ph.id}.title`);
      if (IS_TODO.test(ph.caption)) out.push(`${r.slug}/${ph.id}.caption`);
    }
  }
  return out;
}

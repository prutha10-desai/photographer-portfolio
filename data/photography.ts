import sizes from './photo-sizes.json';

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE PHOTOGRAPHY ROOMS (/photography), in the order they hang.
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
  { slug: 'wildlife', title: 'Wildlife', desc: 'Patience, low light, and the moment an animal looks back.', place: 'TODO', year: '2024–25', photos: [
    p('leopard_01_zzylx3', 'Leopard', 'TODO place'),
    p('Common_Kestrel_gqvahz', 'Common kestrel', 'TODO place'),
    p('Bamboo_Pit_Viper_New_05__mdj8m3', 'Bamboo pit viper', 'TODO place'),
    p('IMG_20240801_084118_ba2uuo', 'Pelican', 'TODO place · 2024'),
    p('wildlife-barn-owl', 'Barn owl', 'TODO place · 2024'),
    p('IMG_20240104_225252.png_lrhsjo', 'Desert foxes', 'TODO place · 2024'),
    p('chinkara_tvsy7i', 'Chinkara', 'TODO place'),
    p('Indian_Rock_Python_02_Portrait_lhvbmr', 'Indian rock python', 'TODO place'),
  ]},
  { slug: 'stepwell', title: 'Stepwell', desc: 'Carved stone, and light falling five storeys down.', place: 'TODO', year: 'TODO', photos: [
    p('DSC01403_afepn3', 'Corridor', 'TODO'),
    p('DSC01445_uddxqz', 'Light at the end', 'TODO'),
    p('DSC01491_qu0lrr', 'Steps', 'TODO'),
    p('stepwell-looking-up', 'Looking up', 'TODO'),
  ]},
  { slug: 'vishv-krishna', title: 'Vishv & Krishna', desc: 'A pre-wedding story told through old streets and windows.', place: 'TODO', year: 'TODO', photos: [
    p('vk-wind', 'Wind', 'TODO'),
    p('vk-window', 'Window', 'TODO'),
    p('vk-close', 'Close', 'TODO'),
    p('vk-old-city', 'Old city', 'TODO'),
  ]},
  { slug: 'gt-cup', title: 'GT Cup', desc: 'Panning at track speed.', place: 'TODO', year: '2025', photos: [
    p('DSC02843_eksaxc', 'Pan I', 'TODO track · 2025'),
    p('DSC03058_gfzldw', 'Leaning in', 'TODO track · 2025'),
    p('DSC03513_j6uttu', 'Exhaust', 'TODO track · 2025'),
    p('DSC02982_fqdrbc', 'Pan II', 'TODO track · 2025'),
  ]},
  { slug: 'monsoon', title: 'Monsoon', desc: 'Fog on the tracks after the rain.', place: 'TODO', year: '2025', photos: [
    p('IMG_20250806_110739_obzthu', 'Path in fog', 'TODO · 2025'),
    p('IMG_20250807_125426_wym8q8', 'Rails I', 'TODO · 2025'),
    p('IMG_20250807_125401_qh7qjq', 'Rails II', 'TODO · 2025'),
  ]},
  { slug: 'couple', title: 'Two of us', desc: 'An easy afternoon by the water.', place: 'TODO', year: 'TODO', photos: [
    p('couple-piggyback', 'Piggyback', 'TODO'),
    p('couple-walk', 'Walk', 'TODO'),
    p('couple-lake', 'By the lake', 'TODO'),
    p('couple-red', 'Red', 'TODO'),
  ]},
  { slug: 'dhi-by-dhara', title: 'Dhi by Dhara', desc: 'Product stills for a handmade brooch label.', place: 'Studio', year: 'TODO', categoryId: 'fashion', photos: [
    p('dhi-umbrella', 'Umbrella', 'Studio'),
    p('dhi-paisley', 'Paisley', 'Studio'),
    p('IMG-20250829-WA0004_vziedm', 'Leaf', 'Studio'),
    p('dhi-bird', 'Bird', 'Studio'),
  ]},
  { slug: 'classic-cars', title: 'Classic cars', desc: 'Chrome and paint at a vintage car show.', place: 'TODO', year: '2025', photos: [
    p('DSC00874_1_xqk1ma', 'Mercedes grille', 'TODO · 2025'),
    p('DSC00942_o9uihp', 'Black Mustang', 'TODO · 2025'),
    p('cars-red-camaro', 'Red Camaro', 'TODO · 2025'),
    p('DSC01019_ayfsky', 'Yellow and blue', 'TODO · 2025'),
    p('DSC00883_j3ue1i', 'Open Car', 'TODO · 2025')
  ]},
  { slug: 'engagement', title: 'Engagement', desc: 'Rings, family and a lot of laughing.', place: 'TODO', year: 'TODO', photos: [
    p('DSC03398_sixxsu', 'Rings', 'TODO'),
    p('DSC03373_pop92n', 'Laugh', 'TODO'),
    p('DSC03010_h8szz0', 'Hands', 'TODO'),
    p('engagement-garden', 'Garden', 'TODO'),
  ]},
  { slug: 'rewynd', title: 'Rewynd', desc: 'Packaging and table shots for a snack brand.', place: 'Studio', year: 'TODO', photos: [
    p('rewynd-black-pepper', 'Black pepper', 'Studio'),
    p('rewynd-lime-chilli', 'Lime & chilli', 'Studio'),
    p('rewynd-hing-jeera', 'Hing jeera chana', 'Studio'),
    p('rewynd-spread', 'Spread', 'Studio'),
  ]},
  { slug: 'first-pre-wedding', title: 'First pre-wedding', desc: 'Where the wedding work started.', place: 'TODO', year: 'TODO', photos: [
    p('01_kbzfae', 'Under the tree', 'TODO'),
    p('prewed-white', 'White', 'TODO'),
    p('prewed-arch', 'Arch', 'TODO'),
    p('prewed-hills', 'Hills', 'TODO'),
  ]},
  { slug: 'jeff', title: 'Jeff', desc: 'My most patient model.', place: 'Home', year: '2025', categoryId: 'portraits', photos: [
    p('DSC05096_hltmjo', 'Amber eyes', 'Home · 2025'),
    p('DSC05230_k91rua', 'Window light', 'Home · 2025'),
    p('DSC05148-2_-_Copy_wi63f2', 'Sill', 'Home · 2025'),
    p('DSC05399_mq7ohd', 'Pink', 'Home · 2025'),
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

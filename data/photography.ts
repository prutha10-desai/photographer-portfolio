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
  { slug: 'wildlife', title: 'Wildlife', categoryId: 'wildlife', desc: 'Patience, low light, and the moment an animal looks back.', place: 'TODO', year: '2024–25', photos: [
    p('leopard_01_zzylx3', 'Leopard', 'TODO place'),
    p('Common_Kestrel_gqvahz', 'Common kestrel', 'TODO place'),
    p('Bamboo_Pit_Viper_New_05__mdj8m3', 'Bamboo pit viper', 'TODO place'),
    p('IMG_20240801_084118_ba2uuo', 'Pelican', 'TODO place · 2024'),
    p('IMG_20240101_031017.png_1_fiixoh', 'Barn owl', 'TODO place · 2024'),
    p('IMG_20240104_225252.png_lrhsjo', 'Desert foxes', 'TODO place · 2024'),
    p('chinkara_tvsy7i', 'Chinkara', 'TODO place'),
    p('Indian_Rock_Python_02_Portrait_lhvbmr', 'Indian rock python', 'TODO place'),
  ]},
  { slug: 'stepwell', title: 'Stepwell', categoryId: 'architecture', desc: 'Carved stone, and light falling five storeys down.', place: 'TODO', year: 'TODO', photos: [
    p('DSC01403_afepn3', 'Corridor', 'TODO'),
    p('DSC01445_uddxqz', 'Light at the end', 'TODO'),
    p('DSC01491_qu0lrr', 'Steps', 'TODO'),
    //p('stepwell-looking-up', 'Looking up', 'TODO'),
  ]},
  { slug: 'vishv-krishna', title: 'Vishv & Krishna', categoryId: 'pre-wedding', desc: 'A pre-wedding story told through old streets and windows.', place: 'TODO', year: 'TODO', photos: [
    p('DSC04301_vkqnlx', 'Wind', 'TODO'),
    p('DSC04259-2_vmsjup', 'Window', 'TODO'),
    p('DSC04402_r3l0zo', 'Close', 'TODO'),
    p('DSC03776_bzmndf', 'Old city', 'TODO'),
    p('DSC04139_u1l3ji', 'Old city', 'TODO'),
    p('DSC00875-3_osxyk1', 'Old city', 'TODO'),
  ]},
  { slug: 'gt-cup', title: 'GT Cup', categoryId: 'motorsport', desc: 'Panning at track speed.', place: 'TODO', year: '2025', photos: [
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
    p('DSC03790_zkvegr', 'Piggyback', 'TODO'),
    p('DSC03629_trteig', 'Walk', 'TODO'),
    p('DSC03943_tpj86i', 'By the lake', 'TODO'),
    p('03614_o7qxrw', 'Red', 'TODO'),
    p('DSC03582_r0pvrr', 'Red', 'TODO'),
  ]},
  { slug: 'dhi-by-dhara', title: 'Dhi by Dhara', desc: 'Product stills for a handmade brooch label.', place: 'Studio', year: 'TODO', categoryId: 'fashion', photos: [
    p('DSC09816_ci1dnw', 'Umbrella', 'Studio'),
    p('DSC09858_zlonym', 'Paisley', 'Studio'),
    p('IMG-20250829-WA0004_vziedm', 'Leaf', 'Studio'),
    p('DSC09874_vdjf1s', 'Bird', 'Studio'),
    p('DSC09890_rggfy5', 'Paisley', 'Studio'),
    p('DSC09825_mfkdll','dholki', 'Studio'),
    p('DSC09866_bjkzih','dholki', 'Studio'),
    p('DSC09828_fdzeth','dholki', 'Studio'),

  ]},
  { slug: 'classic-cars', title: 'Classic cars', desc: 'Chrome and paint at a vintage car show.', place: 'TODO', year: '2025', photos: [
    p('DSC00874_1_xqk1ma', 'Mercedes grille', 'TODO · 2025'),
    p('DSC00942_o9uihp', 'Black Mustang', 'TODO · 2025'),
    p('DSC01019_ayfsky', 'Yellow and blue', 'TODO · 2025'),
    p('DSC00883_j3ue1i', 'Open Car', 'TODO · 2025'),
    p('DSC01006_jbigya', 'Open Car', 'TODO · 2025'),
  ]},
  { slug: 'engagement', title: 'Engagement', desc: 'Rings, family and a lot of laughing.', place: 'TODO', year: 'TODO', photos: [
    p('DSC03398_sixxsu', 'Rings', 'TODO'),
    p('DSC03373_pop92n', 'Laugh', 'TODO'),
    p('DSC03010_h8szz0', 'Hands', 'TODO'),
    p('DSC03412_iapslo', 'Garden', 'TODO'),
  ]},
  { slug: 'rewynd', title: 'Rewynd', categoryId: 'product', desc: 'Packaging and table shots for a snack brand.', place: 'Studio', year: 'TODO', photos: [
    p('Copy_of_Black_pepper_peanut_krj48s', 'Black pepper', 'Studio'),
    p('lime_chilli_peanut_vycqs0', 'Lime & chilli', 'Studio'),
    p('hing_jera_chana_05_aic1sq', 'Hing jeera chana', 'Studio'),
    p('rewynd_product_shoot_eayfz4', 'Spread', 'Studio'),
  ]},
  { slug: 'first-pre-wedding', title: 'First pre-wedding', desc: 'Where the wedding work started.', place: 'TODO', year: 'TODO', photos: [
    p('01_kbzfae', 'Under the tree', 'TODO'),
    //p('prewed-white', 'White', 'TODO'),
    //p('prewed-arch', 'Arch', 'TODO'),
    //p('prewed-hills', 'Hills', 'TODO'),
  ]},
  { slug: 'jeff', title: 'Jeff', desc: 'My most patient model.', place: 'Home', year: '2025', photos: [
    p('DSC05096_hltmjo', 'Amber eyes', 'Home · 2025'),
    p('DSC05230_k91rua', 'Window light', 'Home · 2025'),
    p('DSC05148-2_-_Copy_wi63f2', 'Sill', 'Home · 2025'),
    p('DSC05399_mq7ohd', 'Pink', 'Home · 2025'),
  ]},
  { slug: 'everyday-frames', title: 'Everyday Frames', desc: 'Storytelling through everyday moments.', place: 'TODO', year: 'TODO', photos: [
    p('Snapchat-1939284975_1_q3rhot', 'Under the tree', 'TODO'),
    p('IMG_20250920_152638_f6jdzc', 'White', 'TODO'),
    p('Seputar_Gcam27_May_18_05._Natural_HD_Blur_2_2_yw6wht', 'Arch', 'TODO'),
    p('IMG_20240504_061242_makxde', 'Hills', 'TODO'),
    p('DSC_0234_wpb6c8', 'Hills', 'TODO'),
  ]},
  { slug: 'portraits-1', title: 'Portraits1', categoryId: 'portraits', desc: 'Storytelling through everyday moments.', place: 'TODO', year: 'TODO', photos: [
    p('f13927680_lcjpkb', 'Under the tree', 'TODO'),
    p('f5678592_oabv1y', 'White', 'TODO'),
    p('DSC04423-3_ics4xn', 'Arch', 'TODO'),
  ]},
  { slug: 'portraits-2', title: 'portraits 2', desc: 'Storytelling through everyday moments.', place: 'TODO', year: 'TODO', photos: [
    p('DSC04096_vxtlhe', 'Under the tree', 'TODO'),
    p('DSC04061_kqocpy', 'White', 'TODO'),
    p('DSC04096_2_kbdgyz', 'Arch', 'TODO'),
    p('DSC04021_k2gqgp', 'Hills', 'TODO'),
    //p('', 'Hills', 'TODO'),
  ]},
  { slug: 'portraits-3', title: 'portraits 3', desc: 'Storytelling through everyday moments.', place: 'TODO', year: 'TODO', photos: [
    p('DSC07576_bhha2l', 'Under the tree', 'TODO'),
    p('DSC07395_bi1rvm', 'White', 'TODO'),
    p('DSC07494_kkwjca', 'Arch', 'TODO'),
    p('DSC07358_sib1nt', 'Hills', 'TODO'),
    //p('', 'Hills', 'TODO'),
  ]},
  { slug: 'couple-3', title: 'couple 3', desc: 'Storytelling through everyday moments.', place: 'TODO', year: 'TODO', photos: [
    p('DSC01769_ixigdj', 'Under the tree', 'TODO'),
    p('DSC02299_jycacx', 'White', 'TODO'),
    p('DSC01925_bjrbx7', 'Arch', 'TODO'),
    p('DSC01805_bb6gbz', 'Hills', 'TODO'),
    p('DSC02214_l5eymj', 'Hills', 'TODO'),
    p('DSC02156_ukf89n', 'Hills', 'TODO'),
    p('DSC01856_ssoktv', 'Hills', 'TODO'),
    p('DSC02003_pxo53b', 'Hills', 'TODO'),
    p('DSC02240_cp0ksc', 'Hills', 'TODO'),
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

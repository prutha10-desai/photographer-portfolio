import type { Project, ProjectImage } from "@/types/project";
import { cldPoster, cldPreview, cldUrl, cldVideo, hasCloudinary } from "@/lib/cloudinary";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE HOME PAGE WORK: the Contact Sheet hero, the Salon Wall and the
 *  category index all show these projects. Media is on Cloudinary.
 *
 *  • Video project: spread `...film("<video public id>")` into it. The
 *    poster, the silent hover preview and the full video all come from that
 *    one id. Use film(id, { poster: 8, previewStart: 7 }) to pick the poster
 *    frame and where the 5 s preview starts (in seconds, default 2).
 *  • Photo project: `thumbnail: cover("<photo public id>")` is the picture on
 *    the wall; `images: photos([...])` are the photos it opens, each
 *    ["<public id>", "Title"] (the title is optional).
 *  • Public ids are written without a file extension, as Cloudinary shows them.
 *  • The wall has 8 hand-placed frames (data/salon.ts): project-01 / 03 / 06
 *    / 07 / 08 are wide, project-02 and 05 are tall, project-04 is a small
 *    3:2. Put a vertical video or picture only in 02 or 05.
 *  • `categoryId` is one of the ids in data/categories.ts (Home's index
 *    links to it); `category` is the text shown on plaques and labels.
 *  • Change `order` to reorder, `hidden: true` to hide, `featured: true`
 *    to feature.
 * ─────────────────────────────────────────────────────────────────────────
 */

/** The picture shown on the wall and in the hero. */
const cover = (id: string) => (hasCloudinary ? cldUrl(id, 1000) : "");

/** The photos a photo project opens: ["public id", "optional title"]. */
const photos = (list: [id: string, title?: string][]): ProjectImage[] =>
  list.map(([id, title]) => ({ src: "", id, title }));

/** Poster, hover preview and full video, all from one Cloudinary video id. */
const film = (id: string, { poster = 2, previewStart = 2 } = {}) =>
  hasCloudinary
    ? { thumbnail: cldPoster(id, poster, 1280), preview: cldPreview(id, previewStart), video: cldVideo(id, 1280) }
    : { thumbnail: "" };

export const projects: Project[] = [
  {
    // wide · large, top left
    id: "project-01",
    title: "Pre-wedding Stories",
    category: "PRE-WEDDING",
    categoryId: "pre-wedding",
    type: "photography",
    thumbnail: cover("DSC02240_cp0ksc"),
    images: photos([
      ["DSC02240_cp0ksc"],
      ["DSC02299_jycacx"],
      ["DSC01856_ssoktv"],
      ["DSC02156_ukf89n"],
      ["DSC03776_bzmndf", "Through the window"],
      ["DSC00875-3_osxyk1", "Wind"],
      ["03614_o7qxrw", "Red"],
      ["DSC03412_iapslo", "Engagement"],
    ]),
    description: "Couples, old streets and easy afternoons.",
    director: "Jainam Bhavsar",
    order: 1,
    featured: true,
    placeholderColor: "#7A3C3C",
  },
  {
    // tall
    id: "project-02",
    title: "Welcome to Zanskar",
    category: "TRAVEL FILM",
    categoryId: "cinematography",
    type: "video",
    ...film("Copy_of_Welcome_to_Zanskar_JAINAM_BHAVSAR_xpvnbn"),
    location: "Zanskar, Ladakh",
    client: "Personal",
    director: "Jainam Bhavsar",
    order: 2,
    featured: true,
    placeholderColor: "#21364F",
  },
  {
    // wide
    id: "project-03",
    title: "GT Cup",
    category: "MOTORSPORT",
    categoryId: "motorsport",
    type: "photography",
    thumbnail: cover("DSC02843_eksaxc"),
    images: photos([
      ["DSC02843_eksaxc", "Pan I"],
      ["DSC03513_j6uttu", "Exhaust"],
      ["DSC03058_gfzldw", "Leaning in"],
      ["DSC02982_fqdrbc", "Pan II"],
    ]),
    description: "Panning at track speed.",
    director: "Jainam Bhavsar",
    year: "2025",
    order: 3,
    placeholderColor: "#5C5F63",
  },
  {
    // small 3:2
    id: "project-04",
    title: "Portraits",
    category: "PORTRAITS",
    categoryId: "portraits",
    type: "photography",
    thumbnail: cover("DSC04423-3_ics4xn"),
    images: photos([
      ["DSC04061_kqocpy"],
      ["DSC04096_vxtlhe"],
      ["DSC04423-3_ics4xn"],
      ["DSC07395_bi1rvm"],
      ["DSC07494_kkwjca"],
    ]),
    director: "Jainam Bhavsar",
    order: 4,
    placeholderColor: "#2B2622",
  },
  {
    // tall
    id: "project-05",
    title: "Wildlife",
    category: "WILDLIFE",
    categoryId: "wildlife",
    type: "photography",
    thumbnail: cover("leopard_01_zzylx3"),
    images: photos([
      ["leopard_01_zzylx3", "Leopard"],
      ["Common_Kestrel_gqvahz", "Common kestrel"],
      ["Bamboo_Pit_Viper_New_05__mdj8m3", "Bamboo pit viper"],
      ["IMG_20240101_031017.png_1_fiixoh", "Barn owl"],
      ["IMG_20240104_225252.png_lrhsjo", "Desert foxes"],
      ["IMG_20240801_084118_ba2uuo", "Pelican"],
    ]),
    description: "Patience, low light, and the moment an animal looks back.",
    director: "Jainam Bhavsar",
    order: 5,
    featured: true,
    placeholderColor: "#3D4A3F",
  },
  {
    // wide · the largest frame, centre
    id: "project-06",
    title: "Jay Ambe Flower Mart",
    category: "WEDDING DECOR",
    categoryId: "wedding-film",
    type: "video",
    ...film("Copy_of_Jay_ambe_flower_mart_01_cxpbrr"),
    client: "Jay Ambe Flower Mart",
    director: "Jainam Bhavsar",
    order: 6,
    featured: true,
    placeholderColor: "#8B7B66",
  },
  {
    // wide
    id: "project-07",
    title: "Product Stills",
    category: "COMMERCIAL",
    categoryId: "product",
    type: "photography",
    thumbnail: cover("Copy_of_Black_pepper_peanut_krj48s"),
    images: photos([
      ["Copy_of_Black_pepper_peanut_krj48s", "Rewynd · Black pepper"],
      ["lime_chilli_peanut_vycqs0", "Rewynd · Lime & chilli"],
      ["DSC09816_ci1dnw", "Dhi by Dhara · Umbrella"],
      ["IMG-20250829-WA0004_vziedm", "Dhi by Dhara · Gift box"],
      ["DSC09874_vdjf1s", "Dhi by Dhara · Bird"],
      ["DSC01019_ayfsky", "Yellow and blue"],
    ]),
    description: "Packaging, products and chrome.",
    director: "Jainam Bhavsar",
    order: 7,
    placeholderColor: "#4B4038",
  },
  {
    // small wide
    id: "project-08",
    title: "Stepwell",
    category: "ARCHITECTURE",
    categoryId: "architecture",
    type: "photography",
    thumbnail: cover("DSC01445_uddxqz"),
    images: photos([
      ["DSC01445_uddxqz", "Light at the end"],
      ["DSC01403_afepn3", "Corridor"],
      ["DSC01491_qu0lrr", "Steps"],
    ]),
    description: "Carved stone, and light falling five storeys down.",
    director: "Jainam Bhavsar",
    order: 8,
    placeholderColor: "#6F8A5F",
  },
];

import type { Project, ProjectImage } from "@/types/project";
import { cldPoster, cldPreview, cldUrl, cldVideo, hasCloudinary } from "@/lib/cloudinary";
import { rooms } from "@/data/photos";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE HOME PAGE WORK: the Contact Sheet hero, the Salon Wall and the
 *  category index all show these projects. Media is on Cloudinary.
 *
 *  • Photo project: the first argument to photoWork is its thumbnail image's
 *    Cloudinary public id; the remaining arguments are photo room slugs.
 *  • Video project: spread `...film("<video public id>")` into it. Set
 *    `thumbnailId` to a Cloudinary image public id to use a custom thumbnail;
 *    leave it blank to use a frame from the video. `poster` selects that frame
 *    and `previewStart` sets where the 5 s preview starts (default 2).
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

/** Keep homepage photo projects in sync with the photos rooms. */
const photoWork = (thumbnailId: string, ...slugs: string[]): Pick<Project, "thumbnail" | "images"> => {
  const selectedRooms = slugs.map((slug) => {
    const room = rooms.find((candidate) => candidate.slug === slug);
    if (!room) throw new Error(`Unknown photos room "${slug}" in data/projects.ts.`);
    return room;
  });
  const images: ProjectImage[] = selectedRooms.flatMap((room) =>
    room.photos.map(({ id, title, caption }) => ({ src: "", id, title, caption })),
  );
  const first = images[0];
  if (!first?.id) throw new Error(`Photos rooms ${slugs.join(", ")} have no photos.`);
  return { thumbnail: cover(thumbnailId), images };
};

/** Poster, hover preview and full video, all from one Cloudinary video id. */
const film = (
  id: string,
  { poster = 2, previewStart = 2, thumbnailId = "" }: { poster?: number; previewStart?: number; thumbnailId?: string } = {},
) =>
  hasCloudinary
    ? {
        thumbnail: thumbnailId ? cover(thumbnailId) : cldPoster(id, poster, 1280),
        preview: cldPreview(id, previewStart),
        video: cldVideo(id, 1280),
      }
    : { thumbnail: "" };

export const projects: Project[] = [
  {
    // wide · large, top left
    id: "project-01",
    title: "Love Stories",
    category: "WEDDING",
    categoryId: "wedding",
    type: "photos",
    ...photoWork("DSC03790_zkvegr", "couple"),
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
    ...film("Copy_of_Welcome_to_Zanskar_JAINAM_BHAVSAR_xpvnbn", {
      thumbnailId: "", // Optional Cloudinary image public id; blank uses the video poster.
    }),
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
    title: "Automobiles",
    category: "AUTOMOBILES",
    categoryId: "automobiles",
    type: "photos",
    ...photoWork("DSC02843_eksaxc", "auto-mobiles"),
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
    type: "photos",
    ...photoWork("f13927680_lcjpkb", "portraits-1"),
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
    type: "photos",
    ...photoWork("leopard_01_zzylx3", "wildlife"),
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
    ...film("Copy_of_Jay_ambe_flower_mart_01_cxpbrr", {
      thumbnailId: "jaiambe_thumbnail_ji8aus", // Optional Cloudinary image public id; blank uses the video poster.
    }),
    client: "Jay Ambe Flower Mart",
    director: "Jainam Bhavsar",
    order: 6,
    featured: true,
    placeholderColor: "#8B7B66",
  },
  {
    // wide
    id: "project-07",
    title: "Product Shoot",
    category: "COMMERCIAL",
    categoryId: "product",
    type: "photos",
    ...photoWork("Copy_of_Black_pepper_peanut_krj48s", "product", "dhi-by-dhara"),
    description: "Packaging, products and chrome.",
    director: "Jainam Bhavsar",
    order: 7,
    placeholderColor: "#4B4038",
  },
  {
    // small wide
    id: "project-08",
    title: "Street Photos",
    category: "EVERYDAY FRAMES",
    categoryId: "everyday-frames",
    type: "photos",
    ...photoWork("Snapchat-1939284975_1_q3rhot", "everyday-frames"),
    description: "Storytelling through everyday moments.",
    director: "Jainam Bhavsar",
    order: 8,
    placeholderColor: "#6F8A5F",
  },
];

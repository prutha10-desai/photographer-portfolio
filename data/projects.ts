import type { Project } from "@/types/project";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  ALL PROJECT DETAILS LIVE HERE.
 *
 *  • Media goes in   public/media/projects/<project-id>/
 *  • Paths below start with /media/... (relative to the public folder)
 *  • Missing files are fine — the site shows a neutral placeholder instead.
 *  • `categoryId` is one of the ids in data/categories.ts (Home's index
 *    links to it); `category` is the text shown on plaques and labels.
 *  • Change `order` to reorder, `hidden: true` to hide, `featured: true`
 *    to feature.
 *  • The /photography page reads its rooms from data/photography.ts
 *    (photos on Cloudinary). The photography projects below only feed the
 *    Home page (Salon Wall, contact sheet, category index).
 * ─────────────────────────────────────────────────────────────────────────
 */
export const projects: Project[] = [
  {
    id: "project-01",
    title: "Wedding Decoration",
    category: "WEDDING",
    categoryId: "wedding-film",
    type: "video",
    thumbnail: "/media/projects/project-01/thumbnail.png",
    video: "/media/projects/project-01/video.mov",
    client: "Jai Ambe Flower Mart",
    director: "Jainam Bhavsar",
    year: "2026",
    order: 1,
    featured: true,
    placeholderColor: "#2B2622",
  },
  {
    id: "project-02",
    title: "Dwarka Film",
    category: "Video Edits",
    categoryId: "cinematography",
    type: "video",
    thumbnail: "/media/projects/project-02/thumbnail.png",
    // images can be plain paths, or objects with a title / caption / exposure
    video: "/media/projects/project-02/video.mp4",
    location: "Dwarka",
    description: "A short series of quiet portraits made with natural light and very little else.",
    client: "Self",
    director: "Jainam Bhavsar",
    year: "2026",
    order: 2,
    placeholderColor: "#7A3C3C",
  },
  {
    id: "project-03",
    title: "Kankotri Lekhan",
    category: "Wedding",
    categoryId: "wedding-film",
    type: "video",
    thumbnail: "/media/projects/project-03/thumbnail.png",
    video: "/media/projects/project-03/video.mp4",
    client: "Dr. Pankti",
    director: "Jainam Bhavsar",
    year: "2025",
    order: 3,
    featured: true,
    placeholderColor: "#21364F",
  },
  {
    id: "project-04",
    title: "Jeff",
    category: "Cat Photography",
    categoryId: "portraits",
    type: "photography",
    thumbnail: "/media/projects/project-04/thumbnail.jpg",
    images: [
      {
        src: "/media/projects/project-04/image-01.jpg",
        title: "First Light over the Fields",
        exposure: "24mm · f/8 · 1/60s · ISO 100",
      },
      {
        src: "/media/projects/project-04/image-02.jpg",
        title: "Mist, 6:40 am",
      },
      {
        src: "/media/projects/project-04/image-03.jpg",
        title: "First Light over the Fields",
        exposure: "24mm · f/8 · 1/60s · ISO 100",
      },
      {
        src: "/media/projects/project-04/image-04.jpg",
        title: "First Light over the Fields",
        exposure: "24mm · f/8 · 1/60s · ISO 100",
      },
    ],
    location: "Gandhinagar",
    description: "Early mornings on the edge of the city, before the mist lifts.",
    client: "Personal Work",
    director: "Jainam Bhavsar",
    year: "2026",
    order: 4,
    placeholderColor: "#6F8A5F",
  },
  {
    id: "project-05",
    title: "The Atelier",
    category: "FASHION",
    categoryId: "fashion",
    type: "photography",
    thumbnail: "/media/projects/project-05/thumbnail.jpg",
    images: [
      "/media/projects/project-05/image-01.jpg",
      "/media/projects/project-05/image-02.jpg",
      "/media/projects/project-05/image-03.jpg",
    ],
    client: "Client Name",
    director: "Jainam Bhavsar",
    year: "2025",
    order: 5,
    placeholderColor: "#4B4038",
  },
  {
    id: "project-06",
    title: "Night Market",
    category: "DOCUMENTARY",
    categoryId: "documentary",
    type: "video",
    thumbnail: "/media/projects/project-06/thumbnail.png",
    video: "/media/projects/project-06/video.mp4",
    client: "Client Name",
    director: "Jainam Bhavsar",
    year: "2024",
    order: 6,
    placeholderColor: "#8B7B66",
  },
  {
    id: "project-07",
    title: "Celebration",
    category: "EVENT FILMS",
    categoryId: "event-films",
    type: "video",
    thumbnail: "/media/projects/project-07/thumbnail.jpg",
    video: "/media/projects/project-07/video.mp4",
    client: "Client Name",
    director: "Jainam Bhavsar",
    year: "2024",
    order: 7,
    placeholderColor: "#5C5F63",
  },
  {
    id: "project-08",
    title: "Form & Light",
    category: "COMMERCIAL",
    categoryId: "commercial",
    type: "video",
    thumbnail: "/media/projects/project-08/thumbnail.jpg",
    video: "/media/projects/project-08/video.mp4",
    client: "Client Name",
    director: "Jainam Bhavsar",
    year: "2024",
    order: 8,
    placeholderColor: "#3D4A3F",
  },
];

import type { Project } from "../types/project";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  ALL PROJECT DETAILS LIVE HERE.
 *
 *  • Media goes in   public/media/projects/<project-id>/
 *  • Paths below start with /media/... (relative to the public folder)
 *  • Missing files are fine — the site shows a neutral placeholder instead.
 *  • Change `order` to reorder, `hidden: true` to hide, `featured: true`
 *    to feature.
 * ─────────────────────────────────────────────────────────────────────────
 */
export const projects: Project[] = [
  {
    id: "project-01",
    title: "Wedding Decoration",
    category: "WEDDING",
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

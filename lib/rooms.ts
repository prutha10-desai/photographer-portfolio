import type { Project } from "@/types/project";
import { shown, type Room } from "@/data/photography";

const cache = new WeakMap<Room, Project>();

/**
 * A photography room in the shape the project modal and photo viewer read.
 * Photos carry their Cloudinary id; TODO text is already removed. The same
 * object comes back for the same room.
 */
export function roomProject(room: Room, order = 0): Project {
  const known = cache.get(room);
  if (known) return known;
  const project: Project = {
    id: `room-${room.slug}`,
    title: room.title,
    category: "",
    categoryId: room.categoryId ?? "",
    type: "photography",
    thumbnail: "",
    images: room.photos.map((ph) => ({
      src: "",
      id: ph.id,
      title: ph.title,
      caption: shown(ph.caption) || undefined,
    })),
    location: shown(room.place) || undefined,
    year: shown(room.year) || undefined,
    description: shown(room.desc) || undefined,
    order,
  };
  cache.set(room, project);
  return project;
}

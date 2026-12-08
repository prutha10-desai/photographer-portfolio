import { closeSync, existsSync, openSync, readSync, statSync } from "node:fs";
import path from "node:path";
import type { Project, ProjectImage } from "@/types/project";
import { isRemoteMedia } from "./media";

/**
 * Server only. Drops media paths whose file isn't in `public/` yet, so the
 * site shows its placeholder straight away instead of requesting a missing
 * file (no 404s). Git LFS pointer files (video not downloaded) count as missing.
 * Add the real file and it's picked up automatically — nothing else to edit.
 */
const PUBLIC = path.join(process.cwd(), "public");

function isAvailable(src?: string): boolean {
  if (!src) return false;
  if (isRemoteMedia(src)) return true;
  const file = path.join(PUBLIC, decodeURIComponent(src.replace(/^\//, "")));
  if (!file.startsWith(PUBLIC) || !existsSync(file)) return false;
  const { size } = statSync(file);
  if (size === 0) return false;
  if (size < 1024) {
    // a tiny file may be a Git LFS pointer rather than the real media
    const buf = Buffer.alloc(40);
    const fd = openSync(file, "r");
    readSync(fd, buf, 0, 40, 0);
    closeSync(fd);
    if (buf.toString("utf8").startsWith("version https://git-lfs")) return false;
  }
  return true;
}

export function withAvailableMedia(project: Project): Project {
  const images = project.images
    ?.map((img): ProjectImage => (typeof img === "string" ? { src: img } : img))
    // a Cloudinary id needs no local file
    .filter((img) => !!img.id || isAvailable(img.src));
  return {
    ...project,
    thumbnail: isAvailable(project.thumbnail) ? project.thumbnail : "",
    video: isAvailable(project.video) ? project.video : undefined,
    images,
  };
}

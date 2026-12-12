"use client";

import { useCallback, useMemo, useState, type CSSProperties } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { shown, type Photo } from "@/data/photography";
import { roomProject } from "@/lib/rooms";
import { cldLoader, hasCloudinary } from "@/lib/cloudinary";
import { ALL, allPhotos, listProject, pairs, photoCategories, photosByRoom, type PhotoItem } from "@/lib/catalog";
import { MediaImage } from "@/components/Media";
import { ProjectModal } from "@/components/ProjectModal";
import { CategoryShell } from "./CategoryShell";
import { useCategory } from "./useCategory";

const SIZES = "(max-width:900px) 92vw, 46vw";
/** Proportions assumed until a photo with no size in photo-sizes.json has loaded. */
const FALLBACK_RATIO = 3 / 2;
const SLUGS = photoCategories.map((c) => c.slug);

const photographs = (n: number) => `${n} ${n === 1 ? "photograph" : "photographs"}`;

function describe(slug: string): string {
  if (slug === ALL) return `All work, ${photographs(allPhotos.length)}, shuffled`;
  const label = photoCategories.find((c) => c.slug === slug)?.label ?? slug;
  return `${label}, ${photographs(photosByRoom[slug]?.length ?? 0)}`;
}

/** Reads ?c= (needs a Suspense boundary, see app/photography/page.tsx). */
export function PhotographyFromUrl() {
  const params = useSearchParams();
  return <PhotographyView urlSlug={params.get("c")} />;
}

/** /photography: ALL plus one category per room, photos in pairs, never cropped. */
export function PhotographyView({ urlSlug }: { urlSlug: string | null }) {
  const { active, order, fading, announce, select } = useCategory({
    urlSlug,
    slugs: SLUGS,
    total: allPhotos.length,
    describe,
  });
  /** Proportions measured on load, for photos without a size in the data. */
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<number | null>(null);

  // null: ALL before the client-side shuffle has run (empty frames only)
  const items: PhotoItem[] | null = useMemo(() => {
    if (active !== ALL) return photosByRoom[active] ?? [];
    // filter: an order shuffled for a longer list (before a hot reload) may point past the end
    return order ? order.map((i) => allPhotos[i]).filter(Boolean) : null;
  }, [active, order]);

  // the modal steps through exactly the list on screen
  const project = useMemo(() => {
    if (!items) return null;
    if (active !== ALL) {
      const room = items[0]?.room;
      if (!room) return null;
      // the room's own project when nothing was left out, so the modal shows its place / year as before
      if (room.photos.length === items.length) return roomProject(room);
      return { ...listProject(`room-${room.slug}`, shown(room.title), items), ...roomMeta(room) };
    }
    return listProject("all-work", "All work", items);
  }, [active, items]);

  const ratioOf = useCallback(
    (photo: Photo) => (photo.w && photo.h ? photo.w / photo.h : (measured[photo.id] ?? FALLBACK_RATIO)),
    [measured],
  );

  const onMeasure = useCallback((photo: Photo, w: number, h: number) => {
    if ((photo.w && photo.h) || !(w > 0 && h > 0)) return;
    setMeasured((m) => (m[photo.id] === w / h ? m : { ...m, [photo.id]: w / h }));
  }, []);

  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <CategoryShell
        navLabel="Photo categories"
        categories={photoCategories}
        active={active}
        onSelect={select}
        fading={fading}
        announce={announce}
        covered={open !== null}
      >
        <div className="cp-photos">
          {items
            ? pairs(items).map((pair, r) => (
                <div className="cp-pair" key={pair.map((it) => it.key).join("+")}>
                  {pair.map((it, k) => {
                    const i = r * 2 + k;
                    return (
                      <PhotoTile
                        key={it.key}
                        photo={it.photo}
                        ratio={ratioOf(it.photo)}
                        alone={pair.length === 1}
                        preload={i < 2}
                        onOpen={() => setOpen(i)}
                        onMeasure={onMeasure}
                      />
                    );
                  })}
                </div>
              ))
            : // before the shuffle: the empty frames, so the page doesn't jump
              pairs(allPhotos).map((pair, r) => (
                <div className="cp-pair" key={r} aria-hidden="true">
                  {pair.map((it) => (
                    <span key={it.key} className={`cp-photo cp-photo--empty ${pair.length === 1 ? "cp-photo--alone" : ""}`} style={tileStyle(ratioOf(it.photo))} />
                  ))}
                </div>
              ))}
        </div>
      </CategoryShell>

      <ProjectModal project={open !== null ? project : null} startIndex={open ?? 0} onClose={close} />
    </>
  );
}

/** The room details the modal shows (place, year, note), without its photos. */
function roomMeta(room: PhotoItem["room"]) {
  const { location, year, description, categoryId } = roomProject(room);
  return { location, year, description, categoryId };
}

const tileStyle = (ratio: number) =>
  ({ flex: `${ratio} 1 0`, aspectRatio: String(ratio), "--ratio": ratio } as CSSProperties);

interface TileProps {
  photo: Photo;
  ratio: number;
  alone: boolean;
  preload: boolean;
  onOpen: () => void;
  onMeasure: (photo: Photo, w: number, h: number) => void;
}

function PhotoTile({ photo, ratio, alone, preload, onOpen, onMeasure }: TileProps) {
  const title = shown(photo.title);
  return (
    <button
      type="button"
      className={`cp-photo ${alone ? "cp-photo--alone" : ""}`}
      style={tileStyle(ratio)}
      onClick={(e) => {
        // Safari doesn't focus a clicked button: the modal returns focus here on close
        e.currentTarget.focus({ preventScroll: true });
        onOpen();
      }}
      aria-label={title ? undefined : "Photograph"}
    >
      {hasCloudinary ? (
        <Image
          loader={cldLoader}
          src={photo.id}
          alt={title}
          fill
          sizes={SIZES}
          style={{ objectFit: "contain" }}
          {...(preload ? { preload: true } : { loading: "lazy" as const })}
          draggable={false}
          onLoad={(e) => onMeasure(photo, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
        />
      ) : (
        // no Cloudinary account configured: the generated placeholder, as elsewhere on the site
        <MediaImage alt={title} seed={photo.id} sizes={SIZES} art />
      )}
    </button>
  );
}

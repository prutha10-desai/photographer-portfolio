"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { shown, type Photo, type Room } from "@/data/photography";
import { cldLoader, cldUrl, hasCloudinary } from "@/lib/cloudinary";
import { hangPhotos, type Frame } from "@/lib/roomLayout";
import { MediaImage } from "../Media";

/** One photograph on a room wall: its place in the room and in the whole exhibition. */
export interface HungPhoto {
  photo: Photo;
  /** Position in the room (0-based), so the modal opens on it. */
  index: number;
  /** Position in the exhibition (1-based), as the counter shows it. */
  num: number;
}

interface Props {
  room: Room;
  /** "Room II" / "Room I · 1/2". */
  label: string;
  photos: HungPhoto[];
  onOpen: (index: number) => void;
  /** False keeps the photos unrequested (paged: walls more than one step away). */
  load: boolean;
  /** Paged walls: the touch two-layer blur copy is drawn. */
  eager: boolean;
  /** The first room wall: its photos are preloaded. */
  first: boolean;
}

const SIZES = "(max-width:640px) 90vw, (max-width:900px) 70vw, 45vw";
/** Proportions assumed until a photo without a known size has loaded. */
const FALLBACK_RATIO = 3 / 2;

const pad = (n: number) => String(n).padStart(2, "0");
const reported = new Set<string>();

const at = (f: Frame): CSSProperties => ({ left: f.x, top: f.y, width: f.w, height: f.h });

/**
 * A room wall on /photography: the room's label (number, title, note, meta,
 * numbered captions) beside its photographs, hung in justified rows from
 * their real proportions so nothing is cropped or stretched.
 *
 * For the Rack Focus: the wall moves as one ([data-inner]), the photos blur
 * as one ([data-blur] on the lens), and on touch devices `.print__soft`
 * holds tiny blurred copies faded over the sharp `.print__img` group.
 */
export function RoomWall({ room, label, photos, onOpen, load, eager, first }: Props) {
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  /** Proportions measured on load, for photos missing from photo-sizes.json. */
  const [measured, setMeasured] = useState<Record<string, number>>({});

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      const w = Math.round(el.clientWidth || r.width);
      const h = Math.round(el.clientHeight || r.height);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // say once which photos have no size yet (they are measured when they load)
  useEffect(() => {
    const missing = photos.filter(({ photo }) => !(photo.w && photo.h) && !reported.has(photo.id)).map(({ photo }) => photo.id);
    if (!missing.length) return;
    missing.forEach((id) => reported.add(id));
    console.warn(`[photography] no size in data/photo-sizes.json for: ${missing.join(", ")}. Measuring on load instead (run \`npm run sizes\`).`);
  }, [photos]);

  const ratios = useMemo(
    () => photos.map(({ photo }) => (photo.w && photo.h ? photo.w / photo.h : measured[photo.id] ?? FALLBACK_RATIO)),
    [photos, measured],
  );

  const hanging = useMemo(() => {
    if (!size) return null;
    const gap = size.w < 520 ? 8 : 14;
    return hangPhotos(ratios, size.w, size.h, gap);
  }, [ratios, size]);

  const desc = shown(room.desc);
  const count = room.photos.length;
  const meta = [`${count} ${count === 1 ? "photograph" : "photographs"}`, shown(room.place), shown(room.year)].filter(Boolean).join(" · ");

  const onNatural = (photo: Photo, w: number, h: number) => {
    if (photo.w && photo.h) return;
    if (w > 0 && h > 0) setMeasured((m) => (m[photo.id] === w / h ? m : { ...m, [photo.id]: w / h }));
  };

  return (
    <div className="rw" data-inner="">
      <div className="rw__label">
        <span className="smallcaps rw__no" data-ln="">
          {label}
        </span>
        <h2 className="display room__title rw__title" data-ln="" tabIndex={-1}>
          {shown(room.title)}
        </h2>
        {desc && (
          <p className="rw__desc" data-ln="">
            {desc}
          </p>
        )}
        <p className="smallcaps rw__meta" data-ln="">
          {meta}
        </p>
        <ol className="rw__captions" data-ln="">
          {photos.map(({ photo, index }) => {
            const caption = shown(photo.caption);
            return (
              <li key={photo.id}>
                <span className="rw__cap-no">{pad(index + 1)}</span> · <span className="rw__cap-title">{shown(photo.title)}</span>
                {caption && <span className="rw__cap-text"> · {caption}</span>}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="rw__hang" ref={box}>
        <div className="rw__lens" data-blur="1">
          <div className="print__img rw__sharp">
            {hanging?.frames.map((f, i) => {
              const { photo, index } = photos[i];
              const title = shown(photo.title);
              return (
                <button
                  key={photo.id}
                  type="button"
                  className="rw__photo"
                  style={at(f)}
                  onClick={() => onOpen(index)}
                  aria-label={`View ${pad(index + 1)}, ${title}`}
                  data-wall-focus={i === 0 ? "" : undefined}
                >
                  {load &&
                    (hasCloudinary ? (
                      <Image
                        loader={cldLoader}
                        src={photo.id}
                        alt={title}
                        fill
                        sizes={SIZES}
                        {...(first ? { preload: true } : { loading: "lazy" as const })}
                        draggable={false}
                        onLoad={(e) => onNatural(photo, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
                      />
                    ) : (
                      // no Cloudinary account configured: the generated placeholder
                      <MediaImage alt={title} seed={photo.id} sizes={SIZES} art />
                    ))}
                </button>
              );
            })}
          </div>
          {/* touch devices: tiny blurred copies, faded in instead of animating a filter.
              The wrapper (like the brackets) is always there: useRack finds it once, when the pager starts. */}
          {eager && hasCloudinary && (
            <div className="print__soft rw__soft" aria-hidden="true">
              {load &&
                hanging?.frames.map((f, i) => (
                  <span key={photos[i].photo.id} className="rw__soft-frame" style={at(f)}>
                    <Image src={cldUrl(photos[i].photo.id, 64, 30)} alt="" fill sizes="64px" unoptimized loading="lazy" draggable={false} />
                  </span>
                ))}
            </div>
          )}
        </div>
        <div
          className="rw__brackets"
          style={hanging?.frames.length ? at(hanging.bounds) : { display: "none" }}
          aria-hidden="true"
        >
          <span className="fb tl" />
          <span className="fb tr" />
          <span className="fb bl" />
          <span className="fb br" />
        </div>
      </div>
    </div>
  );
}

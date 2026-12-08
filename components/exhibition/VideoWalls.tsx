"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Image from "next/image";
import { shownPart, type Video } from "@/data/videos";
import { cldPreview, hasCloudinary, posterLoader } from "@/lib/cloudinary";
import { MediaImage } from "../Media";

/**
 * The Film Reel's three wall types (/videos): `film` (16:9, the original
 * wall), `vertical` (one 9:16 video beside its label) and `reels` (four
 * short vertical reels on one wall). Every label line carries data-ln, so
 * useReel trails them line by line as before.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/* ───────────────────────── Previews ───────────────────────── */

/** The one preview playing anywhere on the page. */
let playing: HTMLVideoElement | null = null;

/** Previews never autoplay with reduced motion or Save-Data. */
function canPreview(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !conn?.saveData;
}

const checked = new Set<string>();
/** Development: warn once when a video's real shape isn't the one in data/videos.ts (the layout stays). */
export function checkAspect(video: Video, w: number, h: number) {
  if (process.env.NODE_ENV !== "development" || !w || !h || checked.has(video.id)) return;
  checked.add(video.id);
  const vertical = h > w;
  if (vertical !== (video.aspect === "9:16")) {
    console.warn(`[videos] "${video.id}" is ${w}×${h}, but data/videos.ts says aspect '${video.aspect}'.`);
  }
}

interface MediaProps {
  video: Video;
  sizes: string;
  /** False keeps the poster unrequested (walls more than one step away). */
  load: boolean;
  /** The current wall: its poster loads first. */
  current: boolean;
  /** True while the preview should play (hovered / tapped, on the current wall). */
  active: boolean;
}

/**
 * Poster (a frame of the video, from Cloudinary) with a silent 5-second
 * preview over it. The preview's src is set on first use, and it pauses as
 * soon as it stops being active or its wall stops being current.
 */
export function VideoMedia({ video, sizes, load, current, active }: MediaProps) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const on = active && current && hasCloudinary;

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (on && canPreview()) {
      if (!v.getAttribute("src")) v.src = cldPreview(video.id, video.previewStart ?? 2);
      if (playing && playing !== v) playing.pause();
      playing = v;
      void v.play().catch(() => {});
    } else if (!v.paused) {
      v.pause();
    }
  }, [on, video.id, video.previewStart]);

  // a preview never outlives its wall
  useEffect(
    () => () => {
      if (playing === ref.current) playing = null;
    },
    [],
  );

  if (!hasCloudinary) {
    // no Cloudinary account configured: the generated placeholder
    return <MediaImage alt="" seed={video.id} sizes={sizes} art />;
  }

  return (
    <span className="vmedia">
      {load && (
        <Image
          loader={posterLoader(video.poster ?? 2)}
          src={video.id}
          alt=""
          fill
          sizes={sizes}
          loading="eager"
          fetchPriority={current ? "high" : "low"}
          draggable={false}
        />
      )}
      <video
        ref={ref}
        className="vmedia__preview"
        muted
        playsInline
        loop
        preload="none"
        aria-hidden="true"
        onPlaying={(e) => e.currentTarget.classList.add("is-playing")}
        onPause={(e) => e.currentTarget.classList.remove("is-playing")}
        onLoadedMetadata={(e) => checkAspect(video, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
      />
    </span>
  );
}

/* ───────────────────────── Label ───────────────────────── */

function Label({ num, video, className = "" }: { num: number; video: Video; className?: string }) {
  const credits = [
    ["Client", shownPart(video.client)],
    ["Role", shownPart(video.role)],
    ["Year", shownPart(video.year)],
  ].filter(([, v]) => v) as [string, string][];
  const category = shownPart(video.category);

  return (
    <div className={`label ${className}`}>
      <span className="smallcaps label__num" data-ln="">
        {pad(num)}
      </span>
      <div className="label__body">
        <h2 className="label__title" data-ln="">
          {shownPart(video.title)}
        </h2>
        {category && (
          <p className="smallcaps label__cat" data-ln="">
            {category}
          </p>
        )}
        {credits.length > 0 && (
          <dl className="label__rule label__credits smallcaps" data-ln="">
            {credits.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── film / vertical ───────────────────────── */

interface WorkProps {
  video: Video;
  num: number;
  hang: "center" | "left" | "right";
  onOpen: () => void;
  load: boolean;
  current: boolean;
}

/** Hover with a mouse plays the preview; any click (or Enter) opens the film. */
function usePointerHover() {
  const [hover, setHover] = useState(false);
  return {
    hover,
    handlers: {
      onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && setHover(true),
      onPointerLeave: () => setHover(false),
    },
  };
}

/** The original 16:9 wall, now with real media. */
export function FilmWork({ video, num, hang, onOpen, load, current }: WorkProps) {
  const { hover, handlers } = usePointerHover();
  return (
    <div className={`hang hang--${hang}`}>
      <div className="film">
        <button
          type="button"
          className="print print--film"
          onClick={onOpen}
          aria-label={`Play ${shownPart(video.title)}`}
          data-wall-focus=""
          {...handlers}
        >
          <span className="print__img">
            <VideoMedia video={video} sizes="(max-width: 760px) 100vw, 64vw" load={load} current={current} active={hover} />
          </span>
          <span className="smallcaps print__cue">Play</span>
        </button>
      </div>
      <Label num={num} video={video} />
    </div>
  );
}

/** One 9:16 video at full wall height, its label beside it (below it on phones). */
export function VerticalWork({ video, num, onOpen, load, current }: Omit<WorkProps, "hang">) {
  const { hover, handlers } = usePointerHover();
  return (
    <div className="vwall">
      <Label num={num} video={video} className="vwall__label" />
      {/* the cell is a size container, so the media is the largest 9:16 box that fits (never cropped) */}
      <div className="vwall__cell">
        <div className="film film--v vwall__media">
          <button
            type="button"
            className="print print--v"
            onClick={onOpen}
            aria-label={`Play ${shownPart(video.title)}`}
            data-wall-focus=""
            {...handlers}
          >
            <span className="print__img">
              <VideoMedia video={video} sizes="(max-width: 900px) 62vw, 30vw" load={load} current={current} active={hover} />
            </span>
            <span className="smallcaps print__cue">Play</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── reels ───────────────────────── */

interface ReelsProps {
  title: string;
  desc: string;
  videos: Video[];
  onOpen: (index: number) => void;
  load: boolean;
  current: boolean;
}

/** "01 · Fortuner PPF · Dharti": the client's first word keeps the caption to one line. */
function reelCaption(video: Video, i: number): string {
  const title = shownPart(video.title);
  const client = shownPart(video.client).split(" ")[0];
  // "04 · Achija", not "04 · Achija · Achija"
  return [pad(i + 1), title, client.toLowerCase() === title.toLowerCase() ? "" : client].filter(Boolean).join(" · ");
}

/**
 * Four phone frames side by side (2 × 2 on phones). A mouse hover plays that
 * reel's preview and dims the others; on touch the first tap plays it and
 * the second opens it. Click or Enter opens the modal at that reel.
 */
export function ReelsWall({ title, desc, videos, onOpen, load, current }: ReelsProps) {
  const [hover, setHover] = useState<number | null>(null);
  /** Touch: the reel tapped once (previewing); a second tap opens it. */
  const [armed, setArmed] = useState<number | null>(null);
  const [sel, setSel] = useState(0);
  const touch = useRef(false);
  const clients = [...new Set(videos.map((v) => shownPart(v.client)).filter(Boolean))];
  const meta = [`${videos.length} ${videos.length === 1 ? "reel" : "reels"}`, clients.join(", ")].filter(Boolean).join(" · ");
  const playingIndex = hover ?? armed;
  const label = shownPart(title);
  const note = shownPart(desc);

  // leaving the wall disarms the tapped reel
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets when the wall stops being current
    if (!current) setArmed(null);
  }, [current]);

  return (
    <div className="reels">
      <div className="label reels__label">
        <span className="smallcaps label__num" data-ln="">
          Reels
        </span>
        <div className="label__body">
          {label && (
            <h2 className="label__title reels__title" data-ln="">
              {label}
            </h2>
          )}
          {note && (
            <p className="label__caption" data-ln="">
              {note}
            </p>
          )}
          <p className="smallcaps label__rule reels__meta" data-ln="">
            {meta}
          </p>
        </div>
      </div>

      <div className="reels__stage">
        <ul className="reels__row" style={{ "--reels": Math.min(4, videos.length), "--reel-rows": Math.ceil(Math.min(4, videos.length) / 2) } as CSSProperties} data-dim={playingIndex !== null ? "" : undefined}>
          {videos.map((video, i) => (
            <li key={video.id} className={`reels__item ${playingIndex === i ? "is-on" : ""}`}>
              <button
                type="button"
                className="reels__frame"
                aria-label={`Play ${reelCaption(video, i)}`}
                data-wall-focus={i === 0 ? "" : undefined}
                onPointerDown={(e) => (touch.current = e.pointerType !== "mouse")}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  setHover(i);
                  setSel(i);
                }}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setSel(i)}
                onClick={() => {
                  if (touch.current && armed !== i) {
                    touch.current = false;
                    setArmed(i);
                    setSel(i);
                    return;
                  }
                  touch.current = false;
                  onOpen(i);
                }}
              >
                <VideoMedia video={video} sizes="(max-width: 900px) 40vw, 15vw" load={load} current={current} active={playingIndex === i} />
                <span className="smallcaps reels__cue">Play</span>
              </button>
              <span className="xs reels__cap" aria-hidden="true">
                {reelCaption(video, i)}
              </span>
            </li>
          ))}
        </ul>
        {/* tablets and phones: the selected reel's caption, one line under the grid */}
        <p className="xs reels__now" aria-hidden="true">
          {reelCaption(videos[sel] ?? videos[0], videos[sel] ? sel : 0)}
        </p>
      </div>
    </div>
  );
}

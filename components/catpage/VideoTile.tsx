"use client";

import { useRef } from "react";
import Image from "next/image";
import { shownPart, type Video } from "@/data/videos";
import { cldPreview, hasCloudinary, posterLoader } from "@/lib/cloudinary";
import { videoLabel } from "@/lib/catalog";

/** The one hover preview playing right now (only one at a time). */
let playing: HTMLVideoElement | null = null;

/** Hover previews only on pointer devices, never with reduced motion or Data Saver. */
function canPreview(): boolean {
  if (!hasCloudinary) return false;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !conn?.saveData;
}

interface Props {
  video: Video;
  sizes: string;
  preload: boolean;
  onOpen: () => void;
}

/** A video on /videos: poster, PLAY cue, TITLE · CATEGORY, and a silent preview on hover. */
export function VideoTile({ video, sizes, preload, onOpen }: Props) {
  const preview = useRef<HTMLVideoElement | null>(null);
  const title = shownPart(video.title);
  const label = [title, videoLabel(video)].filter(Boolean).join(" · ");

  const start = () => {
    const v = preview.current;
    if (!v || !canPreview()) return;
    if (!v.getAttribute("src")) v.src = cldPreview(video.id, video.previewStart);
    if (playing && playing !== v) playing.pause();
    playing = v;
    v.play().catch(() => {
      // autoplay refused or the source failed: the poster stays
    });
  };

  const stop = () => {
    const v = preview.current;
    if (!v) return;
    v.pause();
    if (playing === v) playing = null;
  };

  return (
    <button
      type="button"
      className="cp-vid"
      style={{ aspectRatio: video.aspect === "9:16" ? "9 / 16" : "16 / 9" }}
      aria-label={`Play ${label || "video"}`}
      onClick={(e) => {
        // Safari doesn't focus a clicked button: the modal returns focus here on close
        e.currentTarget.focus({ preventScroll: true });
        stop();
        onOpen();
      }}
      onPointerEnter={(e) => e.pointerType === "mouse" && start()}
      onPointerLeave={stop}
    >
      {hasCloudinary && (
        <>
          <Image
            loader={posterLoader(video.poster)}
            src={video.id}
            alt={title}
            fill
            sizes={sizes}
            style={{ objectFit: "cover" }}
            {...(preload ? { preload: true } : { loading: "lazy" as const })}
            draggable={false}
          />
          <video
            ref={preview}
            className="cp-vid__preview"
            muted
            playsInline
            loop
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={(e) => e.currentTarget.classList.add("is-on")}
            onPause={(e) => e.currentTarget.classList.remove("is-on")}
          />
        </>
      )}
      <span className="cp-vid__play" aria-hidden="true">
        <svg width="20" height="22" viewBox="0 0 20 22" fill="none">
          <path d="M3 2.5v17l14.5-8.5L3 2.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      </span>
      {label && (
        <span className="cp-vid__label" aria-hidden="true">
          {label}
        </span>
      )}
    </button>
  );
}

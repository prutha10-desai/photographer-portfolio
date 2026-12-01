"use client";

import { useEffect, useState } from "react";
import { shownPart, type Video } from "@/data/videos";
import { cldPoster, cldVideo, hasCloudinary, playbackWidth } from "@/lib/cloudinary";
import { checkAspect } from "./exhibition/VideoWalls";
import { Overlay } from "./Overlay";

export interface VideoOpen {
  /** The videos the modal can move through (one, or the four reels). */
  videos: Video[];
  index: number;
}

interface Props {
  open: VideoOpen | null;
  onClose: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** A Vimeo or YouTube page link as an embeddable player URL (autoplaying), or undefined. */
function embedUrl(url: string): string | undefined {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean).find((p) => /^\d+$/.test(p));
      return id ? `https://player.vimeo.com/video/${id}?autoplay=1` : undefined;
    }
    if (host === "youtu.be") return `https://www.youtube.com/embed/${u.pathname.slice(1)}?autoplay=1&playsinline=1`;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1];
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1` : undefined;
    }
  } catch {
    // not a URL
  }
  return undefined;
}

/**
 * The video modal for /videos: the same overlay and panel as the project
 * modal, with a box shaped like the video (16:9 width-limited, 9:16
 * height-limited). Plays the Cloudinary MP4 with native controls and sound,
 * or embeds `fullUrl` (Vimeo / YouTube) when set. ← → move through the list.
 * Closing unmounts the player (so it stops) and the overlay returns focus to
 * the frame that opened it.
 */
export function VideoModal({ open, onClose }: Props) {
  // keep the last content around so it stays visible during the fade-out
  const [last, setLast] = useState<VideoOpen | null>(open);
  const [index, setIndex] = useState(open?.index ?? 0);
  if (open && open !== last) {
    setLast(open);
    setIndex(open.index);
  }
  const shown = open ?? last;
  const list = shown?.videos ?? [];
  const total = list.length;
  const video = list[Math.min(index, total - 1)];

  useEffect(() => {
    if (!open || total < 2) return;
    const onKey = (e: KeyboardEvent) => {
      // the native controls use the arrows to seek while the video has focus
      if ((e.target as HTMLElement | null)?.tagName === "VIDEO") return;
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % total);
      if (e.key === "ArrowLeft") setIndex((i) => (i - 1 + total) % total);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, total]);

  const title = video ? shownPart(video.title) : "";

  return (
    <Overlay open={!!open} onClose={onClose} label={title ? `${title} — video` : "Video"} className="modal">
      {video && (
        <div className="modal__panel">
          <div className="modal__top">
            <h2 className="modal__title">{title}</h2>
            {total > 1 && (
              <span className="modal__counter">
                {pad(index + 1)} / {pad(total)}
              </span>
            )}
            <button type="button" className="link link--light" onClick={onClose} data-autofocus>
              Close
            </button>
          </div>

          <div className="modal__stage vstage">
            <div className={`vbox ${video.aspect === "9:16" ? "vbox--v" : "vbox--h"}`}>
              {/* mounted only while open, and keyed per video: closing or moving on stops playback */}
              {open && <Player key={video.id} video={video} />}
            </div>
            {total > 1 && (
              <>
                <button
                  type="button"
                  className="photos__nav photos__nav--prev"
                  onClick={() => setIndex((i) => (i - 1 + total) % total)}
                  aria-label="Previous reel"
                >
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  className="photos__nav photos__nav--next"
                  onClick={() => setIndex((i) => (i + 1) % total)}
                  aria-label="Next reel"
                >
                  <span>Next</span>
                </button>
              </>
            )}
          </div>

          <div className="modal__bottom">
            <span>{shownPart(video.client)}</span>
            <span>{shownPart(video.role)}</span>
            <span>{shownPart(video.year)}</span>
          </div>
        </div>
      )}
    </Overlay>
  );
}

function Player({ video }: { video: Video }) {
  const embed = video.fullUrl ? embedUrl(video.fullUrl) : undefined;
  // picked once, from the viewport when the modal opens
  const [w] = useState(() => playbackWidth(video.aspect));

  if (embed) {
    return (
      <iframe
        className="vbox__media"
        src={embed}
        title={shownPart(video.title) || "Video"}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    );
  }
  if (!hasCloudinary) return <p className="stage-cue stage-cue--static">Video coming soon</p>;
  return (
    <video
      className="vbox__media"
      src={cldVideo(video.id, w)}
      poster={cldPoster(video.id, video.poster ?? 2, w)}
      controls
      playsInline
      autoPlay
      preload="auto"
      onLoadedMetadata={(e) => checkAspect(video, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
    />
  );
}

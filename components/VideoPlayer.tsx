"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { Project } from "@/types/project";
import { resolveMediaUrl } from "@/lib/media";
import { MediaImage } from "./Media";

const fmt = (seconds: number) => {
  const s = isFinite(seconds) && seconds > 0 ? seconds : 0;
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

/**
 * Minimal video stage. Nothing is downloaded until PLAY is pressed: before
 * that only the thumbnail shows; the <video> element is created on demand.
 */
export function VideoPlayer({ project }: { project: Project }) {
  const src = resolveMediaUrl(project.video);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showUi, setShowUi] = useState(true);
  const hideTimer = useRef(0);

  const toggle = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) void v.play().catch(() => setPlaying(false));
    else v.pause();
  }, []);

  const start = useCallback(() => {
    if (!src) {
      setError(true);
      return;
    }
    setStarted(true);
  }, [src]);

  // play as soon as the element exists (still inside the click's user activation)
  useEffect(() => {
    if (!started) return;
    const v = videoRef.current;
    if (v) void v.play().catch(() => setPlaying(false));
  }, [started]);

  // controls fade out after a moment of stillness while playing
  const poke = useCallback(() => {
    setShowUi(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowUi(false), 2400);
  }, []);
  const onPlaying = useCallback(() => {
    setPlaying(true);
    poke();
  }, [poke]);
  const onStopped = useCallback(() => {
    setPlaying(false);
    window.clearTimeout(hideTimer.current);
  }, []);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);
  // the controls always show while paused
  const uiVisible = !playing || showUi;

  // space bar toggles playback
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      if (!started) start();
      else toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, start, toggle]);

  const seek = (e: MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    v.currentTime = ((e.clientX - r.left) / r.width) * duration;
  };

  const fullscreen = () => {
    const el = wrapRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (el?.requestFullscreen) void el.requestFullscreen();
    else v?.webkitEnterFullscreen?.(); // iOS Safari
  };

  return (
    <div
      ref={wrapRef}
      className={`player ${started ? "is-started" : ""} ${uiVisible ? "" : "is-idle"}`}
      onMouseMove={started ? poke : undefined}
      onTouchStart={started ? poke : undefined}
    >
      {!started && (
        <MediaImage
          src={project.thumbnail}
          alt=""
          seed={project.id}
          tone={project.placeholderColor}
          className="player__poster"
          sizes="100vw"
          eager
        />
      )}

      {started && src && (
        <video
          ref={videoRef}
          className="player__video"
          src={src}
          preload="none"
          playsInline
          muted={muted}
          onClick={toggle}
          onPlay={onPlaying}
          onPause={onStopped}
          onEnded={onStopped}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onError={() => setError(true)}
        />
      )}

      {error ? (
        <p className="stage-cue stage-cue--static">Video coming soon</p>
      ) : (
        !playing && (
          <button type="button" className="stage-cue" onClick={started ? toggle : start} aria-label="Play video">
            Play
          </button>
        )
      )}

      {started && !error && (
        <div className="player__bar" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="link link--light" onClick={toggle}>
            {playing ? "Pause" : "Play"}
          </button>
          <span className="player__time">{fmt(time)}</span>
          <div
            className="player__progress"
            onClick={seek}
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(time)}
            tabIndex={0}
            onKeyDown={(e) => {
              const v = videoRef.current;
              if (!v) return;
              if (e.key === "ArrowRight") v.currentTime = Math.min(duration, v.currentTime + 5);
              if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
            }}
          >
            <span style={{ transform: `scaleX(${duration ? time / duration : 0})` }} />
          </div>
          <span className="player__time">{fmt(duration)}</span>
          <button type="button" className="link link--light" onClick={() => setMuted((m) => !m)}>
            {muted ? "Sound off" : "Sound on"}
          </button>
          <button type="button" className="link link--light" onClick={fullscreen}>
            Full
          </button>
        </div>
      )}
    </div>
  );
}

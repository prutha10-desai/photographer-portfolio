import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { WorkItem, WorkKind } from "../data/work";
import { placeholderTone, resolveMediaUrl } from "../services/media";
import { useInView } from "../hooks/useInView";
import { MediaImage } from "./MediaImage";

const KIND_LABEL: Record<WorkKind, string> = {
  edit: "Video Edit",
  reel: "Reel",
  photo: "Photograph",
};
const DEFAULT_RATIO: Record<WorkKind, string> = { edit: "16:9", reel: "9:16", photo: "3:2" };
const AUTO_ALIGN = ["center", "left", "right"] as const;

function parseRatio(r: string): number {
  const [w, h] = r.split(/[:/x]/).map(Number);
  return w > 0 && h > 0 ? w / h : 1.5;
}

/** Layout width bucket, so tall reels sit narrow and wide edits sit large. */
function shapeOf(r: number) {
  if (r >= 1.6) return "wide";
  if (r >= 1.1) return "land";
  if (r >= 0.9) return "square";
  if (r >= 0.7) return "portrait";
  return "tall";
}

const pad = (n: number) => String(n).padStart(2, "0");

export function WorkPiece({ item, index }: { item: WorkItem; index: number }) {
  const ref = useRef<HTMLElement | null>(null);
  const shown = useInView(ref, { threshold: 0.12, once: true });

  const ratioText = item.ratio ?? DEFAULT_RATIO[item.kind];
  const ratio = parseRatio(ratioText);
  const align = item.align ?? AUTO_ALIGN[index % AUTO_ALIGN.length];
  const meta = [KIND_LABEL[item.kind], item.place, item.year].filter(Boolean).join(" · ");

  return (
    <figure
      ref={ref}
      className={`piece ${shown ? "is-in" : ""}`}
      data-shape={shapeOf(ratio)}
      data-align={align}
      data-kind={item.kind}
    >
      <div
        className="piece__frame"
        style={{ aspectRatio: String(ratio), "--tone": placeholderTone(item.id, item.placeholderColor) } as CSSProperties}
      >
        {item.kind === "photo" ? (
          <>
            <MediaImage src={item.src} alt={item.title} seed={item.id} tone={item.placeholderColor} className="piece__media" />
            <span className="piece__placeholder" aria-hidden="true">
              Photograph — {ratioText}
            </span>
          </>
        ) : (
          <WorkVideo item={item} ratioText={ratioText} />
        )}
      </div>

      <figcaption className="piece__caption">
        <div className="piece__meta">
          <span className="piece__index">{pad(index + 1)}</span>
          <span className="piece__title">{item.title}</span>
          <span className="piece__kind">{meta}</span>
        </div>
        {item.description && <p className="piece__desc">{item.description}</p>}
      </figcaption>
    </figure>
  );
}

/**
 * Plays silently on a loop while on screen and pauses when scrolled away.
 * The file isn't requested until the visitor scrolls close to it.
 */
function WorkVideo({ item, ratioText }: { item: WorkItem; ratioText: string }) {
  const wrap = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const src = resolveMediaUrl(item.src);
  const near = useInView(wrap, { rootMargin: "400px 0px", once: true });
  const visible = useInView(wrap, { threshold: 0.35 });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = muted;
  }, [muted, near]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (visible) void v.play().catch(() => {});
    else v.pause();
  }, [visible, near, failed]);

  const missing = !src || failed;

  return (
    <div ref={wrap} className={`piece__video ${ready ? "is-ready" : ""}`}>
      <MediaImage src={item.poster} alt="" seed={item.id} tone={item.placeholderColor} className="piece__media" />

      {!missing && near && (
        <video
          ref={video}
          src={src}
          poster={resolveMediaUrl(item.poster)}
          muted
          loop
          playsInline
          preload="metadata"
          onLoadedData={() => setReady(true)}
          onError={() => setFailed(true)}
          aria-label={item.title}
        />
      )}

      {missing && (
        <span className="piece__placeholder piece__placeholder--on" aria-hidden="true">
          {item.kind === "reel" ? "Reel" : "Video"} — {ratioText}
        </span>
      )}

      {!missing && ready && (
        <button type="button" className="piece__sound" onClick={() => setMuted((m) => !m)} aria-pressed={!muted}>
          {muted ? "Sound off" : "Sound on"}
        </button>
      )}
    </div>
  );
}

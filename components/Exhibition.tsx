"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Project, ProjectImage, ProjectType } from "@/types/project";
import { projectImages } from "@/lib/projectImages";
import { exhibitions } from "@/data/exhibitions";
import { MediaImage } from "./Media";
import { FocusEntrance } from "./exhibition/FocusEntrance";
import { TapeEntrance } from "./exhibition/TapeEntrance";
import { BackToTop } from "./exhibition/BackToTop";
import Link from "next/link";

/**
 * A quiet gallery walk: one work per full-screen "wall", snapping vertically.
 * Shared by the Videos and Photography pages.
 */

type Hang = "center" | "left" | "right";
type Shape = "film" | "landscape" | "portrait" | "wide";

export type Wall =
  | { kind: "entrance"; key: string; place: string; seen: number }
  | { kind: "room"; key: string; place: string; seen: number; project: Project; room: number; photos: number }
  | { kind: "video"; key: string; place: string; seen: number; project: Project; num: number; hang: Hang }
  | {
      kind: "photo";
      key: string;
      place: string;
      seen: number;
      project: Project;
      image: ProjectImage;
      index: number;
      count: number;
      num: number;
      hang: Hang;
      fallback: Shape;
    }
  | { kind: "exit"; key: string; place: string; seen: number };

const HANGS: Hang[] = ["center", "left", "right"];
/** Shape rhythm used until a photo's real proportions are known. */
const RHYTHM: Shape[] = ["portrait", "landscape", "portrait", "landscape", "wide", "landscape"];

export const pad = (n: number) => String(n).padStart(2, "0");

export function roman(n: number): string {
  const table: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let out = "";
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}

function yearSpan(projects: Project[]): string {
  const years = projects.map((p) => Number(p.year)).filter((y) => y > 0);
  if (!years.length) return "";
  const lo = Math.min(...years);
  const hi = Math.max(...years);
  return lo === hi ? String(lo) : `${lo} – ${hi}`;
}

/** The title shown on a photograph's label (and in the Index). */
export function photoTitle(wall: Extract<Wall, { kind: "photo" }>): string {
  return wall.image.title ?? (wall.count > 1 ? `${wall.project.title}, ${pad(wall.index + 1)}` : wall.project.title);
}

function shapeFromRatio(r: number): Shape {
  if (r < 0.95) return "portrait";
  if (r > 1.9) return "wide";
  return "landscape";
}

export function buildWalls(type: ProjectType, projects: Project[]): { walls: Wall[]; works: number } {
  const walls: Wall[] = [{ kind: "entrance", key: "entrance", place: "Entrance", seen: 0 }];
  let num = 0;
  if (type === "video") {
    projects.forEach((project) => {
      num++;
      walls.push({ kind: "video", key: project.id, place: project.category, seen: num, project, num, hang: HANGS[(num - 1) % 3] });
    });
  } else {
    let photoNo = 0;
    projects.forEach((project, r) => {
      const images = projectImages(project);
      const place = `Room ${roman(r + 1)} · ${project.title}`;
      walls.push({ kind: "room", key: `room-${project.id}`, place, seen: num, project, room: r + 1, photos: images.length });
      images.forEach((image, index) => {
        num++;
        walls.push({
          kind: "photo",
          key: `${project.id}-${index}`,
          place,
          seen: num,
          project,
          image,
          index,
          count: images.length,
          num,
          hang: HANGS[(num - 1) % 3],
          fallback: RHYTHM[photoNo++ % RHYTHM.length],
        });
      });
    });
  }
  walls.push({ kind: "exit", key: "exit", place: "Exit", seen: num });
  return { walls, works: num };
}

interface Props {
  type: ProjectType;
  projects: Project[];
  /** False while a modal is open — keyboard navigation pauses. */
  enabled: boolean;
  onOpen: (project: Project, startIndex?: number) => void;
  /** Set by the Index: jump straight to the wall with this key (`n` makes repeat clicks count). */
  jump?: { key: string; n: number } | null;
}

export function Exhibition({ type, projects, enabled, onOpen, jump }: Props) {
  const { walls, works } = useMemo(() => buildWalls(type, projects), [type, projects]);
  const scroller = useRef<HTMLDivElement | null>(null);
  const wallEls = useRef<(HTMLElement | null)[]>([]);
  const [here, setHere] = useState(0);
  const hereRef = useRef(0);
  const pending = useRef<number | null>(null);

  // each opening starts at the top, with focus on the walk
  useEffect(() => {
    const s = scroller.current;
    if (!s) return;
    s.scrollTop = 0;
    s.focus({ preventScroll: true });
  }, [type]);

  // which wall is in front of the visitor
  useEffect(() => {
    const root = scroller.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number((e.target as HTMLElement).dataset.index);
          hereRef.current = i;
          if (pending.current === i) pending.current = null;
          setHere(i);
        });
      },
      { root, threshold: 0.6 },
    );
    wallEls.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [walls]);

  const goTo = useCallback(
    (i: number, instant = false) => {
      const s = scroller.current;
      const target = Math.max(0, Math.min(walls.length - 1, i));
      const el = wallEls.current[target];
      if (!s || !el) return;
      pending.current = target;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      s.scrollTo({ top: el.offsetTop, behavior: reduce || instant ? "auto" : "smooth" });
    },
    [walls.length],
  );

  // the Index asked for a particular work
  useEffect(() => {
    if (!jump) return;
    const i = walls.findIndex((w) => w.key === jump.key);
    if (i >= 0) goTo(i, true);
  }, [jump, walls, goTo]);

  // keyboard walking
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      const onControl = !!t?.closest("button, a");
      const from = pending.current ?? hereRef.current;
      let to: number | null = null;
      switch (e.key) {
        case "ArrowDown":
        case "PageDown":
        case "j":
          to = from + 1;
          break;
        case "ArrowUp":
        case "PageUp":
        case "k":
          to = from - 1;
          break;
        case " ":
          if (onControl) return; // let Space press the focused button
          to = e.shiftKey ? from - 1 : from + 1;
          break;
        case "Home":
          to = 0;
          break;
        case "End":
          to = walls.length - 1;
          break;
      }
      if (to === null) return;
      e.preventDefault();
      goTo(to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, goTo, walls.length]);

  const current = walls[Math.min(here, walls.length - 1)];
  const seen = current?.seen ?? 0;
  const other = type === "video" ? "/photography" : "/videos";

  const renderWall = (wall: Wall): ReactNode => {
    switch (wall.kind) {
      case "entrance": {
        if (type === "photography") {
          const text = entranceText(type, projects, works);
          const first = walls.find((w) => w.kind === "photo");
          return (
            <FocusEntrance
              eyebrow={text.eyebrow}
              title={text.title}
              subtitle={text.line}
              onEnter={works > 0 ? () => goTo(1) : undefined}
              image={exhibitions.photography.entranceImage ?? (first?.kind === "photo" ? first.image.src : undefined)}
            />
          );
        }
        if (type === "video") {
          const text = entranceText(type, projects, works);
          return (
            <TapeEntrance
              eyebrow={text.eyebrow}
              title={text.title}
              subtitle={text.line}
              films={projects}
              onEnter={works > 0 ? () => goTo(1) : undefined}
            />
          );
        }
        return (
          <Entrance
            type={type}
            projects={projects}
            works={works}
            onEnter={() => goTo(1)}
          />
        );
      }
      case "room":
        return <Room wall={wall} />;
      case "video":
        return <VideoWork wall={wall} onOpen={onOpen} />;
      case "photo":
        return <PhotoWork wall={wall} onOpen={onOpen} />;
      case "exit":
        return (
          <div className="exit">
            <p className="smallcaps exit__count">
              {pad(works)} / {pad(works)}
            </p>
            <h2 className="display exit__title">{type === "video" ? "Thank you for watching." : "Thank you for visiting."}</h2>
            <nav className="exit__links smallcaps" aria-label="Continue">
              <button type="button" className="link" onClick={() => goTo(0)}>
                Back to the entrance
              </button>
              <span aria-hidden="true">·</span>
              <Link href={other} className="link">
                {type === "video" ? "See photography" : "See videos"}
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/" className="link">
                All work
              </Link>
            </nav>
          </div>
        );
    }
  };

  return (
    <>
      <div
        ref={scroller}
        className="exhibition"
        tabIndex={-1}
        aria-label={type === "video" ? "Videos exhibition" : "Photography exhibition"}
      >
        {walls.map((wall, i) => (
          <section
            key={wall.key}
            ref={(el) => {
              wallEls.current[i] = el;
            }}
            data-index={i}
            className={`wall wall--${wall.kind} ${i === here ? "is-here" : ""}`}
            aria-label={wall.place}
          >
            {renderWall(wall)}
          </section>
        ))}
      </div>

      <div className="exh-chrome" aria-hidden="true">
        <span className="smallcaps exh-chrome__place">{current?.place}</span>
        <span className="smallcaps exh-chrome__count">
          <span>
            {pad(seen)} / {pad(works)}
          </span>
          <span className="exh-chrome__bar">
            <span style={{ transform: `scaleX(${works ? seen / works : 0})` }} />
          </span>
        </span>
      </div>
      <BackToTop scroller={scroller} hidden={!enabled} />
      <p className="sr-only" aria-live="polite">
        {current?.place}
      </p>
    </>
  );
}

/* ───────────────────────── Walls ───────────────────────── */

/** The entrance wall's words, worked out from the exhibition's data. */
function entranceText(type: ProjectType, projects: Project[], works: number) {
  const isVideo = type === "video";
  const years = yearSpan(projects);
  const eyebrow = [isVideo ? "Selected films" : "Selected photographs", years].filter(Boolean).join(" · ");
  const line =
    works === 0
      ? "New work is on its way."
      : isVideo
        ? `${pad(works)} ${works === 1 ? "film" : "films"}, one per wall.`
        : `${pad(works)} ${works === 1 ? "photograph" : "photographs"} in ${projects.length} ${projects.length === 1 ? "series" : "series"}.`;
  return { eyebrow, title: isVideo ? "Videos" : "Photography", line };
}

function Entrance({ type, projects, works, onEnter }: { type: ProjectType; projects: Project[]; works: number; onEnter: () => void }) {
  const { eyebrow, title, line } = entranceText(type, projects, works);

  return (
    <div className="entrance">
      <p className="smallcaps entrance__eyebrow">{eyebrow}</p>
      <h1 className="display entrance__title">{title}</h1>
      {works === 0 ? (
        <p className="entrance__line">New work is on its way.</p>
      ) : (
        <>
          <p className="entrance__line">{line}</p>
          <button type="button" className="link entrance__enter" onClick={onEnter} data-entrance-enter="">
            Enter
            <span className="entrance__stem" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}

function Room({ wall }: { wall: Extract<Wall, { kind: "room" }> }) {
  const p = wall.project;
  const meta = [p.category, p.location, p.client, p.year, `${pad(wall.photos)} ${wall.photos === 1 ? "photograph" : "photographs"}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="room">
      <div className="room__head">
        <span className="smallcaps room__no">Room {roman(wall.room)}</span>
        <h2 className="display room__title">{p.title}</h2>
      </div>
      <div className="room__body">
        {p.description && <p className="room__note">{p.description}</p>}
        <p className="smallcaps room__meta">{meta}</p>
      </div>
    </div>
  );
}

function VideoWork({ wall, onOpen }: { wall: Extract<Wall, { kind: "video" }>; onOpen: Props["onOpen"] }) {
  const p = wall.project;
  const credits = [
    ["Client", p.client],
    ["Director", p.director],
    ["Year", p.year],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className={`hang hang--${wall.hang}`}>
      <button type="button" className="print print--film" onClick={() => onOpen(p)} aria-label={`Play ${p.title}`}>
        <span className="print__img">
          <MediaImage src={p.thumbnail} alt="" seed={p.id} tone={p.placeholderColor} sizes="(max-width: 760px) 100vw, 64vw" art />
        </span>
        <span className="smallcaps print__cue">Play</span>
      </button>
      <div className="label">
        <span className="smallcaps label__num">{pad(wall.num)}</span>
        <div className="label__body">
          <h2 className="label__title">{p.title}</h2>
          <p className="smallcaps label__cat">{p.category}</p>
          {credits.length > 0 && (
            <dl className="label__rule label__credits smallcaps">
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
    </div>
  );
}

function PhotoWork({ wall, onOpen }: { wall: Extract<Wall, { kind: "photo" }>; onOpen: Props["onOpen"] }) {
  const p = wall.project;
  const [shape, setShape] = useState<Shape>(wall.fallback);
  const title = photoTitle(wall);
  const placeYear = [p.location, p.year].filter(Boolean).join(", ");

  return (
    <div className={`hang hang--${wall.hang}`}>
      <button
        type="button"
        className={`print print--${shape}`}
        onClick={() => onOpen(p, wall.index)}
        aria-label={`View ${title}`}
      >
        <span className="print__img">
          <MediaImage
            src={wall.image.src}
            alt={title}
            seed={`${p.id}-${wall.index}`}
            tone={p.placeholderColor}
            sizes="(max-width: 760px) 100vw, 70vw"
            art
            onNaturalSize={(w, h) => h > 0 && setShape(shapeFromRatio(w / h))}
          />
        </span>
      </button>
      <div className="label">
        <span className="smallcaps label__num">{pad(wall.num)}</span>
        <div className="label__body">
          <h2 className="label__title">{title}</h2>
          {wall.image.caption && <p className="label__caption">{wall.image.caption}</p>}
          {placeYear && <p className="label__place">{placeYear}</p>}
          {wall.image.exposure && <p className="smallcaps label__rule label__exposure">{wall.image.exposure}</p>}
        </div>
      </div>
    </div>
  );
}

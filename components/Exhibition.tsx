"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Project, ProjectImage, ProjectType } from "@/types/project";
import { projectImages } from "@/lib/projectImages";
import { exhibitions } from "@/data/exhibitions";
import { MediaImage } from "./Media";
import { FocusEntrance } from "./exhibition/FocusEntrance";
import { TapeEntrance } from "./exhibition/TapeEntrance";
import { BackToTop } from "./exhibition/BackToTop";
import { ReelRail, type RailMark } from "./exhibition/ReelRail";
import { useReel } from "./exhibition/useReel";
import { useRack } from "./exhibition/useRack";
import { useWallPager } from "./exhibition/useWallPager";
import { FocusScale } from "./exhibition/FocusScale";
import Link from "next/link";
import Image from "next/image";
import { isRemoteMedia, resolveMediaUrl } from "@/lib/media";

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
  /**
   * "snap": native scroll-snap (default). "reel": the 3D Film Reel (Videos).
   * "rack": the Rack Focus pull (Photography). Both of those page through
   * the walls with useWallPager instead of scrolling.
   */
  transition?: "snap" | "reel" | "rack";
}

/** Walls whose images load in paged mode: the current one and its neighbours. */
function withNeighbours(prev: Set<number>, p: number): Set<number> {
  if (prev.has(p - 1) && prev.has(p) && prev.has(p + 1)) return prev;
  const next = new Set(prev);
  next.add(p - 1);
  next.add(p);
  next.add(p + 1);
  return next;
}

export function Exhibition({ type, projects, enabled, onOpen, jump, transition = "snap" }: Props) {
  const reel = transition === "reel";
  const rack = transition === "rack";
  /** Reel or rack: no native scroll, one wall per gesture. */
  const paged = reel || rack;
  const { walls, works } = useMemo(() => buildWalls(type, projects), [type, projects]);
  const scroller = useRef<HTMLDivElement | null>(null);
  const wallEls = useRef<(HTMLElement | null)[]>([]);
  const [here, setHere] = useState(0);
  const hereRef = useRef(0);
  const pending = useRef<number | null>(null);
  const [near, setNear] = useState<Set<number>>(() => new Set([0, 1]));
  /** Set when the next page change should move focus into the new wall. */
  const focusNext = useRef(false);

  const onPage = useCallback((p: number, fromKey: boolean) => {
    const changed = p !== hereRef.current;
    if (fromKey && changed) focusNext.current = true;
    else if (!changed) focusNext.current = false;
    hereRef.current = p;
    setHere(p);
    setNear((prev) => withNeighbours(prev, p));
  }, []);

  const { setup: reelSetup, markRef, dot } = useReel();
  const { setup: rackSetup, needle, bar } = useRack();
  const { wallRef, goTo: pageTo } = useWallPager({
    container: scroller,
    active: paged,
    count: walls.length,
    enabled,
    onPageChange: onPage,
    setup: rack ? rackSetup : reelSetup,
  });

  // each opening starts at the top, with focus on the walk
  useEffect(() => {
    const s = scroller.current;
    if (!s) return;
    s.scrollTop = 0;
    s.focus({ preventScroll: true });
  }, [type]);

  // paged: a page change by keyboard (or from a button on the old wall) moves focus to the new wall
  useEffect(() => {
    if (!paged || !focusNext.current) return;
    focusNext.current = false;
    const wall = scroller.current?.querySelector<HTMLElement>(`[data-index="${here}"]`);
    // a Room wall has no control: the wall itself takes focus
    (wall?.querySelector<HTMLElement>("[data-wall-focus]") ?? wall)?.focus({ preventScroll: true });
  }, [here, paged]);

  // which wall is in front of the visitor
  useEffect(() => {
    const root = scroller.current;
    if (paged || !root || typeof IntersectionObserver === "undefined") return;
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
  }, [walls, paged]);

  const snapTo = useCallback(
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

  /** Walk to wall `i`. `focus` moves focus into it once it's current (paged). */
  const goTo = useCallback(
    (i: number, focus = false) => {
      if (!paged) return snapTo(i);
      if (focus) focusNext.current = true;
      pageTo(i);
    },
    [paged, pageTo, snapTo],
  );

  // the Index asked for a particular work
  useEffect(() => {
    if (!jump) return;
    const i = walls.findIndex((w) => w.key === jump.key);
    if (i < 0) return;
    if (paged) pageTo(i);
    else snapTo(i, true);
  }, [jump, walls, paged, pageTo, snapTo]);

  // keyboard walking (the pager handles its own keys)
  useEffect(() => {
    if (!enabled || paged) return;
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
      snapTo(to);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, paged, snapTo, walls.length]);

  const current = walls[Math.min(here, walls.length - 1)];
  const seen = current?.seen ?? 0;
  const other = type === "video" ? "/photography" : "/videos";

  const railMarks = useMemo<RailMark[]>(
    () =>
      walls.map((w) => {
        if (w.kind === "entrance") return { label: "In", title: "the entrance" };
        if (w.kind === "exit") return { label: "Out", title: "the end of the reel" };
        if (w.kind === "room") return { label: pad(w.seen + 1), title: w.project.title };
        return { label: pad(w.num), title: w.kind === "photo" ? photoTitle(w) : w.project.title };
      }),
    [walls],
  );

  const announce = (() => {
    if (!paged) return current?.place;
    if (!current || current.kind === "entrance") return "Entrance";
    if (current.kind === "exit") return reel ? "End of reel" : "End of the exhibition";
    if (current.kind === "video") return `Film ${current.num} of ${works}, ${current.project.title}`;
    if (current.kind === "room") return `Room ${roman(current.room)}, ${current.project.title}`;
    return `Photo ${current.num} of ${works}, ${photoTitle(current)}`;
  })();

  const backToEntrance = useCallback(() => {
    pageTo(0, () => {
      scroller.current?.querySelector<HTMLElement>("[data-entrance-enter]")?.focus({ preventScroll: true });
    });
  }, [pageTo]);

  const renderWall = (wall: Wall, i: number): ReactNode => {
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
              onEnter={works > 0 ? () => goTo(1, true) : undefined}
              active={paged ? here === 0 : undefined}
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
              onEnter={works > 0 ? () => goTo(1, true) : undefined}
              active={paged ? here === 0 : undefined}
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
        return <VideoWork wall={wall} onOpen={onOpen} load={!paged || near.has(i)} eager={paged} />;
      case "photo":
        return <PhotoWork wall={wall} onOpen={onOpen} load={!paged || near.has(i)} eager={paged} />;
      case "exit":
        return (
          <div className="exit" data-inner="" data-blur="0.6">
            <p className="smallcaps exit__count" data-ln="">
              {pad(works)} / {pad(works)}
            </p>
            <h2 className="display exit__title" data-ln="">
              {type === "video" ? "Thank you for watching." : "Thank you for visiting."}
            </h2>
            <nav className="exit__links smallcaps" aria-label="Continue" data-ln="">
              <button type="button" className="link" onClick={() => goTo(0, true)} data-wall-focus="">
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
        data-transition={transition}
        tabIndex={-1}
        aria-label={type === "video" ? "Videos exhibition" : "Photography exhibition"}
      >
        {walls.map((wall, i) => {
          const away = paged && i !== here;
          return (
            <section
              key={wall.key}
              ref={(el) => {
                wallEls.current[i] = el;
                wallRef(i)(el);
              }}
              data-index={i}
              className={`wall wall--${wall.kind} ${i === here ? "is-here" : ""}`}
              aria-label={wall.place}
              tabIndex={paged ? -1 : undefined}
              inert={away || undefined}
              aria-hidden={away || undefined}
            >
              {renderWall(wall, i)}
              {reel && <div className="wall__shade" aria-hidden="true" />}
            </section>
          );
        })}
      </div>

      {reel && (
        <>
          <div className="reel-fade" aria-hidden="true" />
          <ReelRail marks={railMarks} current={here} onSelect={pageTo} markRef={markRef} dotRef={dot} />
        </>
      )}
      {rack && (
        <>
          <div className="rack-fade" aria-hidden="true" />
          <FocusScale trackRef={needle} />
        </>
      )}

      <div className="exh-chrome" aria-hidden="true">
        <span className="smallcaps exh-chrome__place">{current?.place}</span>
        <span className="smallcaps exh-chrome__count">
          <span>
            {pad(seen)} / {pad(works)}
          </span>
          <span className="exh-chrome__bar">
            {rack ? (
              // moved every frame with the pull (useRack)
              <span ref={bar} />
            ) : (
              <span style={{ transform: `scaleX(${works ? seen / works : 0})` }} />
            )}
          </span>
        </span>
      </div>
      {paged ? (
        <BackToTop scroller={scroller} hidden={!enabled} shown={here > 0} onTop={backToEntrance} />
      ) : (
        <BackToTop scroller={scroller} hidden={!enabled} />
      )}
      <p className="sr-only" aria-live="polite">
        {announce}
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
    <div className="room" data-inner="" data-blur="0.6">
      <div className="room__head">
        <span className="smallcaps room__no" data-ln="">
          Room {roman(wall.room)}
        </span>
        <h2 className="display room__title" data-ln="">
          {p.title}
        </h2>
      </div>
      <div className="room__body">
        {p.description && (
          <p className="room__note" data-ln="">
            {p.description}
          </p>
        )}
        <p className="smallcaps room__meta" data-ln="">
          {meta}
        </p>
      </div>
    </div>
  );
}

function VideoWork({
  wall,
  onOpen,
  load,
  eager,
}: {
  wall: Extract<Wall, { kind: "video" }>;
  onOpen: Props["onOpen"];
  /** False keeps the poster unrequested (reel: walls more than one step away). */
  load: boolean;
  /** Fetch the poster straight away (reel: the walls are never off-screen to the browser). */
  eager: boolean;
}) {
  const p = wall.project;
  const credits = [
    ["Client", p.client],
    ["Director", p.director],
    ["Year", p.year],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className={`hang hang--${wall.hang}`}>
      <div className="film">
        <button
          type="button"
          className="print print--film"
          onClick={() => onOpen(p)}
          aria-label={`Play ${p.title}`}
          data-wall-focus=""
        >
          <span className="print__img">
            <MediaImage
              key={load ? "poster" : "waiting"}
              src={load ? p.thumbnail : undefined}
              alt=""
              seed={p.id}
              tone={p.placeholderColor}
              sizes="(max-width: 760px) 100vw, 64vw"
              eager={eager || undefined}
              art
            />
          </span>
          <span className="smallcaps print__cue">Play</span>
        </button>
      </div>
      <div className="label">
        <span className="smallcaps label__num" data-ln="">
          {pad(wall.num)}
        </span>
        <div className="label__body">
          <h2 className="label__title" data-ln="">
            {p.title}
          </h2>
          <p className="smallcaps label__cat" data-ln="">
            {p.category}
          </p>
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
    </div>
  );
}

function PhotoWork({
  wall,
  onOpen,
  load,
  eager,
}: {
  wall: Extract<Wall, { kind: "photo" }>;
  onOpen: Props["onOpen"];
  /** False keeps the photo unrequested (paged: walls more than one step away). */
  load: boolean;
  /** Fetch straight away (paged: the walls are never off-screen to the browser). */
  eager: boolean;
}) {
  const p = wall.project;
  const softUrl = load ? resolveMediaUrl(wall.image.src) : undefined;
  const [shape, setShape] = useState<Shape>(wall.fallback);
  const title = photoTitle(wall);
  const placeYear = [p.location, p.year].filter(Boolean).join(", ");

  return (
    <div className={`hang hang--${wall.hang}`} data-inner="">
      {/* the shot carries the print's size; the lens is what blurs, so the edges soften too */}
      <div className={`shot print--${shape}`}>
        <div className="shot__lens" data-blur="1">
          <button
            type="button"
            className="print"
            onClick={() => onOpen(p, wall.index)}
            aria-label={`View ${title}`}
            data-wall-focus=""
          >
            <span className="print__img">
              <MediaImage
                key={load ? "photo" : "waiting"}
                src={load ? wall.image.src : undefined}
                alt={title}
                seed={`${p.id}-${wall.index}`}
                tone={p.placeholderColor}
                sizes="(max-width: 760px) 100vw, 70vw"
                eager={eager || undefined}
                art
                onNaturalSize={(w, h) => h > 0 && setShape(shapeFromRatio(w / h))}
              />
            </span>
            {/* touch devices: a statically blurred copy, faded in instead of animating a filter */}
            {eager && softUrl && (
              <span className="print__soft" aria-hidden="true">
                <Image
                  src={softUrl}
                  alt=""
                  fill
                  sizes="(max-width: 760px) 100vw, 70vw"
                  loading="lazy"
                  unoptimized={isRemoteMedia(softUrl)}
                  draggable={false}
                />
              </span>
            )}
          </button>
        </div>
        <span className="fb tl" aria-hidden="true" />
        <span className="fb tr" aria-hidden="true" />
        <span className="fb bl" aria-hidden="true" />
        <span className="fb br" aria-hidden="true" />
      </div>
      <div className="label">
        <span className="smallcaps label__num" data-ln="">
          {pad(wall.num)}
        </span>
        <div className="label__body">
          <h2 className="label__title" data-ln="">
            {title}
          </h2>
          {wall.image.caption && (
            <p className="label__caption" data-ln="">
              {wall.image.caption}
            </p>
          )}
          {placeYear && (
            <p className="label__place" data-ln="">
              {placeYear}
            </p>
          )}
          {wall.image.exposure && (
            <p className="smallcaps label__rule label__exposure" data-ln="">
              {wall.image.exposure}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

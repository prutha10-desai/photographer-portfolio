"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Project, ProjectType } from "@/types/project";
import { exhibitions } from "@/data/exhibitions";
import { shown, todoFields, type Room } from "@/data/photography";
import { roomProject } from "@/lib/rooms";
import { splitRoom } from "@/lib/roomLayout";
import { cldPoster, cldPreview, cldUrl, hasCloudinary, warnIfNoCloudinary } from "@/lib/cloudinary";
import { shownPart, todoFields as videoTodoFields, type Video, type Wall as VideoWall } from "@/data/videos";
import { FocusEntrance } from "./exhibition/FocusEntrance";
import { TapeEntrance } from "./exhibition/TapeEntrance";
import { BackToTop } from "./exhibition/BackToTop";
import { ReelRail, type RailMark } from "./exhibition/ReelRail";
import { useReel } from "./exhibition/useReel";
import { useRack } from "./exhibition/useRack";
import { useWallPager } from "./exhibition/useWallPager";
import { FocusScale } from "./exhibition/FocusScale";
import { RoomWall, type HungPhoto } from "./exhibition/RoomWall";
import { FilmWork, ReelsWall, VerticalWork } from "./exhibition/VideoWalls";
import Link from "next/link";
import { findCategory } from "@/data/categories";

/**
 * A quiet gallery walk: one work per full-screen "wall", snapping vertically.
 * Shared by the Videos and Photography pages.
 */

type Hang = "center" | "left" | "right";

export type Wall =
  | { kind: "entrance"; key: string; place: string; seen: number }
  | {
      /** Photography: one room (or one balanced part of a big room) per wall. */
      kind: "room";
      key: string;
      place: string;
      /** The last photograph number on this wall (what the counter shows). */
      seen: number;
      room: Room;
      /** Room number, from the order in data/photography.ts. */
      roomNo: number;
      /** Which part of the room this wall is (1-based), out of `parts`. */
      part: number;
      parts: number;
      /** "Room II" or "Room I · 1/2". */
      label: string;
      photos: HungPhoto[];
      /** The first room wall (its photos are preloaded). */
      first: boolean;
    }
  | {
      /** Videos: a 16:9 film wall or a 9:16 vertical wall, numbered 01, 02… */
      kind: "film" | "vertical";
      key: string;
      place: string;
      seen: number;
      video: Video;
      num: number;
      hang: Hang;
    }
  | {
      /** Videos: four short vertical reels on one wall (labelled "Reels", not numbered). */
      kind: "reels";
      key: string;
      place: string;
      seen: number;
      title: string;
      desc: string;
      videos: Video[];
    }
  | { kind: "exit"; key: string; place: string; seen: number };

const HANGS: Hang[] = ["center", "left", "right"];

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

function yearSpan(list: { year?: string }[]): string {
  // "2025", "2024–25" (→ 2024, 2025); TODO and other text is ignored
  const years = list.flatMap((p) => {
    const m = shown(p.year).match(/^(\d{4})(?:\s*[–-]\s*(\d{2,4}))?$/);
    if (!m) return [];
    const lo = Number(m[1]);
    return m[2] ? [lo, Number(m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2])] : [lo];
  });
  if (!years.length) return "";
  const lo = Math.min(...years);
  const hi = Math.max(...years);
  return lo === hi ? String(lo) : `${lo} – ${hi}`;
}

/** The label a room wall carries: "Room II", or "Room I · 1/2" for part of a split room. */
function roomLabel(roomNo: number, part: number, parts: number): string {
  return parts > 1 ? `Room ${roman(roomNo)} · ${part}/${parts}` : `Room ${roman(roomNo)}`;
}

export function buildWalls(
  type: ProjectType,
  /** Kept for callers; both pages now hang their own data (rooms, videoWalls). */
  _projects: Project[],
  rooms: Room[] = [],
  videoWalls: VideoWall[] = [],
): { walls: Wall[]; works: number } {
  const walls: Wall[] = [{ kind: "entrance", key: "entrance", place: "Entrance", seen: 0 }];
  let num = 0;
  if (type === "video") {
    videoWalls.forEach((w) => {
      if (w.kind === "reels") {
        walls.push({ kind: "reels", key: "reels", place: shownPart(w.title) || "Reels", seen: num, title: w.title, desc: w.desc, videos: w.videos });
        return;
      }
      num++;
      walls.push({
        kind: w.kind,
        key: w.video.id,
        place: shownPart(w.video.category) || shownPart(w.video.title),
        seen: num,
        video: w.video,
        num,
        hang: HANGS[(num - 1) % 3],
      });
    });
  } else {
    rooms.forEach((room, r) => {
      const roomNo = r + 1;
      const hung = room.photos.map((photo, index): HungPhoto => ({ photo, index, num: ++num }));
      const parts = splitRoom(hung);
      parts.forEach((photos, p) => {
        const label = roomLabel(roomNo, p + 1, parts.length);
        walls.push({
          kind: "room",
          key: parts.length > 1 ? `room-${room.slug}-${p + 1}` : `room-${room.slug}`,
          place: `${label} · ${shown(room.title)}`,
          seen: photos[photos.length - 1].num,
          room,
          roomNo,
          part: p + 1,
          parts: parts.length,
          label,
          photos,
          first: walls.length === 1,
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
  /** Photography: the rooms from data/photography.ts (videos leave it out). */
  rooms?: Room[];
  /** False while a modal is open — keyboard navigation pauses. */
  enabled: boolean;
  onOpen: (project: Project, startIndex?: number) => void;
  /** Videos: the walls from data/videos.ts. */
  videoWalls?: VideoWall[];
  /** Videos: open the video modal on `videos[index]`. */
  onOpenVideo?: (videos: Video[], index: number) => void;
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

const NO_ROOMS: Room[] = [];
const NO_VIDEO_WALLS: VideoWall[] = [];

export function Exhibition({
  type,
  projects,
  rooms = NO_ROOMS,
  videoWalls = NO_VIDEO_WALLS,
  enabled,
  onOpen,
  onOpenVideo,
  jump,
  transition = "snap",
}: Props) {
  const reel = transition === "reel";
  const rack = transition === "rack";
  /** Reel or rack: no native scroll, one wall per gesture. */
  const paged = reel || rack;
  const { walls, works } = useMemo(() => buildWalls(type, projects, rooms, videoWalls), [type, projects, rooms, videoWalls]);
  /** The Tape Rewind entrance's films: the numbered walls, with Cloudinary posters and previews. */
  const tapeFilms = useMemo<Project[]>(
    () =>
      walls.flatMap((w, order) =>
        w.kind === "film" || w.kind === "vertical"
          ? [
              {
                id: w.video.id,
                title: shownPart(w.video.title),
                category: shownPart(w.video.category),
                categoryId: w.video.categoryId ?? "",
                type: "video" as const,
                thumbnail: hasCloudinary ? cldPoster(w.video.id, w.video.poster ?? 2, 1280) : "",
                preview: hasCloudinary ? cldPreview(w.video.id, w.video.previewStart ?? 2) : undefined,
                year: shownPart(w.video.year) || undefined,
                order,
              },
            ]
          : [],
      ),
    [walls],
  );
  const scroller = useRef<HTMLDivElement | null>(null);
  const wallEls = useRef<(HTMLElement | null)[]>([]);
  const [here, setHere] = useState(0);
  const hereRef = useRef(0);
  const pending = useRef<number | null>(null);
  const [near, setNear] = useState<Set<number>>(() => new Set([0, 1]));
  /** Set when the next page change should move focus into the new wall. */
  const focusNext = useRef(false);
  /** Landed on a category from Home (#<id>): focus and announce that wall once it's current. */
  const landing = useRef<{ index: number; announce: string } | null>(null);
  const [landed, setLanded] = useState<{ index: number; announce: string } | null>(null);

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
  const { wallRef, goTo: pageTo, jump: pageJump } = useWallPager({
    container: scroller,
    active: paged,
    count: walls.length,
    enabled,
    onPageChange: onPage,
    setup: rack ? rackSetup : reelSetup,
  });

  // once per page load: say if Cloudinary isn't set up, and (in development) what still says TODO
  useEffect(() => {
    warnIfNoCloudinary();
    if (process.env.NODE_ENV !== "development") return;
    const [todo, file] = type === "photography" ? [todoFields(rooms), "photography"] : [videoTodoFields(videoWalls), "videos"];
    if (todo.length) console.warn(`[${file}] ${todo.length} fields in data/${file}.ts still say TODO (hidden on the page):\n  ${todo.join("\n  ")}`);
  }, [type, rooms, videoWalls]);

  // each opening starts at the top, with focus on the walk
  useEffect(() => {
    const s = scroller.current;
    if (!s) return;
    s.scrollTop = 0;
    s.focus({ preventScroll: true });
  }, [type]);

  // paged: a page change by keyboard (or from a button on the old wall) moves focus to the new wall
  useEffect(() => {
    const land = landing.current;
    if (land && land.index === here) {
      // a category from Home: focus the Room's title (Photography) or the film (Videos)
      landing.current = null;
      focusNext.current = false;
      const wall = scroller.current?.querySelector<HTMLElement>(`[data-index="${here}"]`);
      (wall?.querySelector<HTMLElement>(".room__title") ?? wall?.querySelector<HTMLElement>("[data-wall-focus]") ?? wall)?.focus({
        preventScroll: true,
      });
      return;
    }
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

  // Home's Category Index links here as /photography#<id> or /videos#<id>: open straight at the
  // category's first Room wall (Photography) or first film (Videos). On arrival it jumps with no
  // animation; a later hash change walks there as usual.
  useEffect(() => {
    const land = (instant: boolean) => {
      let id = "";
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return false; // a malformed hash: just the entrance
      }
      const category = id ? findCategory(id, type) : undefined;
      // Photography also takes a room's slug: /photography#wildlife
      const room = !category && id && type === "photography" ? rooms.find((r) => r.slug === id) : undefined;
      if (!category && !room) return false;
      const i = walls.findIndex((w) =>
        w.kind === "room"
          ? room
            ? w.room === room
            : w.room.categoryId === category?.id
          : (w.kind === "film" || w.kind === "vertical") && !!category && w.video.categoryId === category.id,
      );
      if (i < 0) return false;
      const wall = walls[i];
      const name = category?.label ?? shown(room?.title);
      const announce =
        wall.kind === "room"
          ? `${wall.label} · ${name}`
          : wall.kind === "film" || wall.kind === "vertical"
            ? `Film ${wall.num} of ${works} · ${name}, ${shownPart(wall.video.title)}`
            : name;
      // already standing there (the pager won't report a change): only the focus moves
      if (i !== hereRef.current) landing.current = { index: i, announce };
      else
        scroller.current
          ?.querySelector<HTMLElement>(`[data-index="${i}"] :is(.room__title, [data-wall-focus])`)
          ?.focus({ preventScroll: true });
      setLanded({ index: i, announce });
      if (paged) {
        if (instant) pageJump(i);
        else pageTo(i);
      } else snapTo(i, instant);
      // a refresh shouldn't keep forcing this position
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      return true;
    };
    // the router may update the URL a moment after the page mounts
    let raf = 0;
    if (!land(true)) raf = requestAnimationFrame(() => land(true));
    const onHash = () => land(false);
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("hashchange", onHash);
    };
  }, [type, rooms, walls, works, paged, pageJump, pageTo, snapTo]);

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
        if (w.kind === "room") return { label: pad(w.photos[0].num), title: shown(w.room.title) };
        if (w.kind === "reels") return { label: "R", title: "Reels" };
        return { label: pad(w.num), title: shownPart(w.video.title) };
      }),
    [walls],
  );

  const announce = (() => {
    if (landed && landed.index === here) return landed.announce;
    if (!paged) return current?.place;
    if (!current || current.kind === "entrance") return "Entrance";
    if (current.kind === "exit") return reel ? "End of reel" : "End of the exhibition";
    if (current.kind === "film" || current.kind === "vertical") {
      // "Film 3 of 8, Welcome to Zanskar, travel film"
      const v = current.video;
      return [`Film ${current.num} of ${works}`, shownPart(v.title), shownPart(v.category).toLowerCase()].filter(Boolean).join(", ");
    }
    if (current.kind === "reels") return `Reels, ${current.videos.length} short films`;
    if (current.kind !== "room") return current.place;
    // "Room I, part 1 of 2, Wildlife, photographs 1 to 4 of 51"
    const first = current.photos[0].num;
    const last = current.seen;
    return [
      `Room ${roman(current.roomNo)}`,
      current.parts > 1 ? `part ${current.part} of ${current.parts}` : "",
      shown(current.room.title),
      first === last ? `photograph ${first} of ${works}` : `photographs ${first} to ${last} of ${works}`,
    ]
      .filter(Boolean)
      .join(", ");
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
          const text = entranceText(type, rooms, works);
          const firstPhoto = rooms.find((r) => r.photos.length)?.photos[0];
          return (
            <FocusEntrance
              eyebrow={text.eyebrow}
              title={text.title}
              subtitle={text.line}
              onEnter={works > 0 ? () => goTo(1, true) : undefined}
              active={paged ? here === 0 : undefined}
              image={
                exhibitions.photography.entranceImage ?? (firstPhoto && hasCloudinary ? cldUrl(firstPhoto.id, 2400) : undefined)
              }
            />
          );
        }
        if (type === "video") {
          const text = entranceText(type, tapeFilms, works);
          return (
            <TapeEntrance
              eyebrow={text.eyebrow}
              title={text.title}
              subtitle={text.line}
              films={tapeFilms}
              onEnter={works > 0 ? () => goTo(1, true) : undefined}
              active={paged ? here === 0 : undefined}
            />
          );
        }
        return (
          <Entrance
            type={type}
            projects={type === "photography" ? rooms : projects}
            works={works}
            onEnter={() => goTo(1)}
          />
        );
      }
      case "room":
        return (
          <RoomWall
            room={wall.room}
            label={wall.label}
            photos={wall.photos}
            onOpen={(index) => onOpen(roomProject(wall.room, wall.roomNo), index)}
            load={!paged || near.has(i)}
            eager={paged}
            first={wall.first}
          />
        );
      case "film":
      case "vertical": {
        const Work = wall.kind === "film" ? FilmWork : VerticalWork;
        return (
          <Work
            video={wall.video}
            num={wall.num}
            hang={wall.hang}
            onOpen={() => onOpenVideo?.([wall.video], 0)}
            load={!paged || near.has(i)}
            current={i === here}
          />
        );
      }
      case "reels":
        return (
          <ReelsWall
            title={wall.title}
            desc={wall.desc}
            videos={wall.videos}
            onOpen={(index) => onOpenVideo?.(wall.videos, index)}
            load={!paged || near.has(i)}
            current={i === here}
          />
        );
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
              data-category={
                wall.kind === "room"
                  ? wall.room.categoryId
                  : wall.kind === "film" || wall.kind === "vertical"
                    ? wall.video.categoryId
                    : undefined
              }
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
function entranceText(type: ProjectType, projects: { year?: string }[], works: number) {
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

function Entrance({ type, projects, works, onEnter }: { type: ProjectType; projects: { year?: string }[]; works: number; onEnter: () => void }) {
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

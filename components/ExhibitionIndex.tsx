"use client";

import { useMemo } from "react";
import type { Project, ProjectType } from "@/types/project";
import { shown, type Room } from "@/data/photography";
import { shownPart, type Wall as VideoWall } from "@/data/videos";
import { Overlay } from "./Overlay";
import { buildWalls, pad, roman } from "./Exhibition";

interface Row {
  key: string;
  /** The wall to walk to. */
  wall: string;
  num: number;
  title: string;
  place?: string;
  year?: string;
}

interface Group {
  key: string;
  label: string;
  title: string;
  rows: Row[];
}

/**
 * Builds the Index from the same walls the exhibition hangs, so numbers and
 * titles always match what is on the wall.
 *   Photography → one room per room, one row per photograph.
 *   Videos      → the numbered films, then the reels.
 */
function buildGroups(type: ProjectType, projects: Project[], rooms?: Room[], videoWalls?: VideoWall[]): Group[] {
  const { walls } = buildWalls(type, projects, rooms, videoWalls);
  const groups: Group[] = [];

  for (const wall of walls) {
    if (wall.kind === "room") {
      // a split room stays one group; each row walks to the wall its photo hangs on
      const r = wall.room;
      if (wall.part === 1) groups.push({ key: wall.key, label: `Room ${roman(wall.roomNo)}`, title: shown(r.title), rows: [] });
      const group = groups[groups.length - 1];
      wall.photos.forEach(({ photo, num }) =>
        group?.rows.push({
          key: `${wall.key}-${photo.id}`,
          wall: wall.key,
          num,
          title: shown(photo.title),
          place: shown(r.place) || undefined,
          year: shown(r.year) || undefined,
        }),
      );
    } else if (wall.kind === "film" || wall.kind === "vertical") {
      const v = wall.video;
      let group = groups[groups.length - 1];
      if (!group || group.key !== "films") {
        group = { key: "films", label: `Room ${roman(groups.length + 1)}`, title: "Films", rows: [] };
        groups.push(group);
      }
      group.rows.push({
        key: wall.key,
        wall: wall.key,
        num: wall.num,
        title: shownPart(v.title),
        place: shownPart(v.client) || undefined,
        year: shownPart(v.year) || undefined,
      });
    } else if (wall.kind === "reels") {
      groups.push({
        key: wall.key,
        label: `Room ${roman(groups.length + 1)}`,
        title: shownPart(wall.title) || "Reels",
        rows: wall.videos.map((v, i) => ({
          key: `${wall.key}-${v.id}`,
          wall: wall.key,
          num: i + 1,
          title: shownPart(v.title),
          place: shownPart(v.client) || undefined,
          year: shownPart(v.year) || undefined,
        })),
      });
    }
  }
  return groups.filter((g) => g.rows.length);
}

interface Props {
  open: boolean;
  type: ProjectType;
  projects: Project[];
  rooms?: Room[];
  videoWalls?: VideoWall[];
  onClose: () => void;
  /** Called with the wall key of the chosen work. */
  onSelect: (key: string) => void;
}

/** Full-screen list of every work on the page, grouped into rooms. */
export function ExhibitionIndex({ open, type, projects, rooms, videoWalls, onClose, onSelect }: Props) {
  const groups = useMemo(() => buildGroups(type, projects, rooms, videoWalls), [type, projects, rooms, videoWalls]);

  return (
    <Overlay open={open} onClose={onClose} label={type === "video" ? "Index of videos" : "Index of photographs"} className="index">
      <div className="index__top">
        <button type="button" className="link" onClick={onClose} data-autofocus>
          Close <span className="header__x" aria-hidden="true">×</span>
        </button>
      </div>

      <div className="index__scroll">
        {groups.length === 0 ? (
          <p className="index__empty">New work is on its way.</p>
        ) : (
          groups.map((g) => (
            <section key={g.key} className="index__room" aria-label={`${g.label}, ${g.title}`}>
              <h2 className="index__head">
                <span className="index__label">{g.label}</span>
                <span className="display index__room-title">{g.title}</span>
              </h2>
              <ol className="index__list">
                {g.rows.map((r) => (
                  <li key={r.key}>
                    <button type="button" className="index__row" onClick={() => onSelect(r.wall)}>
                      <span className="index__num">{pad(r.num)}</span>
                      <span className="index__title">{r.title}</span>
                      <span className="index__place">{r.place ?? ""}</span>
                      <span className="index__year">{r.year ?? ""}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ))
        )}
      </div>
    </Overlay>
  );
}

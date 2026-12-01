import type { Project } from "@/types/project";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE SALON WALL HANG (home, after "Enter").
 *
 *  One entry per project id. Edit these numbers to rearrange the wall —
 *  the component never needs to change.
 *
 *  • left / top   position of the frame's top-left corner, in % of the wall
 *                 (the wall is 120% of the screen, starting 10% off each edge)
 *  • w / h        image size in px at a 1440×900 screen (the wall scales to fit
 *                 other screens). If the real image has a different ratio,
 *                 the width is kept and the height follows the image.
 *  • depth        parallax depth: 1 = average, higher moves more (closer).
 *
 *  Projects that aren't listed are hung automatically in extra rows of 4
 *  below the first two, and the wall grows ~45% taller per extra row.
 *
 *  Tablets held upright (≤ 1024px, portrait) rehang the wall as 3 · 3 · 2:
 *  TABLET_HANG gives each frame's left / top there (same units). Phones get a
 *  scrolling column instead, frames alternating left / right at the widths in
 *  PHONE_WIDTHS (% of the column).
 * ─────────────────────────────────────────────────────────────────────────
 */
export interface SalonSlot {
  left: number;
  top: number;
  w: number;
  h: number;
  depth: number;
}

export const SALON_HANG: Record<string, SalonSlot> = {
  "project-01": { left: 9, top: 15, w: 360, h: 203, depth: 1.3 },
  "project-02": { left: 35, top: 10, w: 220, h: 275, depth: 0.8 },
  "project-03": { left: 53, top: 17, w: 330, h: 186, depth: 1.1 },
  "project-04": { left: 76, top: 12, w: 240, h: 160, depth: 0.7 },
  "project-05": { left: 13, top: 55, w: 200, h: 260, depth: 0.9 },
  "project-06": { left: 31, top: 53, w: 380, h: 214, depth: 1.4 },
  "project-07": { left: 59, top: 56, w: 300, h: 169, depth: 1.0 },
  "project-08": { left: 79, top: 48, w: 220, h: 124, depth: 0.75 },
};

/** Tablet portrait: 3 · 3 · 2. */
export const TABLET_HANG: Record<string, { left: number; top: number }> = {
  "project-01": { left: 11, top: 16 },
  "project-02": { left: 41, top: 16 },
  "project-04": { left: 63, top: 16 },
  "project-05": { left: 13, top: 40 },
  "project-06": { left: 33, top: 40 },
  "project-08": { left: 64, top: 40 },
  "project-03": { left: 17, top: 64 },
  "project-07": { left: 50, top: 64 },
};
/** Tablet portrait: frames that aren't listed hang in extra rows of 3, borrowing these columns. */
const TABLET_ROWS = [
  [11, 41, 63],
  [13, 33, 64],
];
const TABLET_PER_ROW = 3;
const TABLET_FIRST_EXTRA_ROW = 88;
const TABLET_ROW_GROWTH = 0.24;

/** Phone column: each frame's width in % of the column, in hanging order (repeats). */
export const PHONE_WIDTHS = [88, 64, 84, 70, 62, 92, 80, 72];

/** How many frames hang in each automatic row. */
const PER_ROW = 4;
/** Extra wall height per automatic row, as a share of the base wall. */
const ROW_GROWTH = 0.45;
/** Top of the first automatic row, in % of the base wall. */
const FIRST_EXTRA_ROW = 95;

/** Layouts the automatic rows borrow from (alternating), so they look hand-hung. */
const TEMPLATE_ROWS: SalonSlot[][] = [
  [SALON_HANG["project-01"], SALON_HANG["project-02"], SALON_HANG["project-03"], SALON_HANG["project-04"]],
  [SALON_HANG["project-05"], SALON_HANG["project-06"], SALON_HANG["project-07"], SALON_HANG["project-08"]],
];

export interface HungWork {
  project: Project;
  /** Position with `top` already in % of the (possibly taller) wall. */
  slot: SalonSlot;
  /** Tablet portrait position, `top` in % of the (possibly taller) tablet wall. */
  tablet: { left: number; top: number };
  /** Phone column: width in % and which side it hangs on. */
  phone: { width: number; side: "l" | "r" };
}

/**
 * Places every project on the wall.
 * `height` is the wall height relative to the base wall (1 = no extra rows).
 */
export function hangSalon(projects: Project[]): { works: HungWork[]; height: number; tabletHeight: number } {
  let extra = 0;
  const placed = projects.map((project) => {
    const known = SALON_HANG[project.id];
    if (known) return { project, slot: known };
    const k = extra++;
    const row = Math.floor(k / PER_ROW);
    const template = TEMPLATE_ROWS[row % TEMPLATE_ROWS.length];
    const base = template[k % PER_ROW];
    // keep the template's small up/down offsets around its row line
    const rowLine = Math.min(...template.map((s) => s.top));
    const top = FIRST_EXTRA_ROW + row * ROW_GROWTH * 100 + (base.top - rowLine);
    return { project, slot: { ...base, top } };
  });

  const height = 1 + Math.ceil(extra / PER_ROW) * ROW_GROWTH;

  let tabletExtra = 0;
  const tabletPlaced = projects.map((project) => {
    const known = TABLET_HANG[project.id];
    if (known) return known;
    const k = tabletExtra++;
    const row = Math.floor(k / TABLET_PER_ROW);
    return {
      left: TABLET_ROWS[row % TABLET_ROWS.length][k % TABLET_PER_ROW],
      top: TABLET_FIRST_EXTRA_ROW + row * TABLET_ROW_GROWTH * 100,
    };
  });
  const tabletHeight = 1 + Math.ceil(tabletExtra / TABLET_PER_ROW) * TABLET_ROW_GROWTH;

  const works = placed.map(({ project, slot }, i) => ({
    project,
    slot: { ...slot, top: slot.top / height },
    tablet: { left: tabletPlaced[i].left, top: tabletPlaced[i].top / tabletHeight },
    phone: { width: PHONE_WIDTHS[i % PHONE_WIDTHS.length], side: i % 2 === 0 ? ("l" as const) : ("r" as const) },
  }));
  return { works, height, tabletHeight };
}

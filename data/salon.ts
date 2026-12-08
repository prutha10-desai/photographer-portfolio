import type { Project } from "@/types/project";

/**
 * ─────────────────────────────────────────────────────────────────────────
 *  THE SALON WALL HANG (home, after "Enter").
 *
 *  One entry per project id. Edit these numbers to rearrange the wall —
 *  the component never needs to change.
 *
 *  • left / top   where the frame hangs inside the wall's safe area (the
 *                 space between the nav, the bottom bar and the screen
 *                 edges), as 0–100. The number is an anchor, not a corner:
 *                 left 0 = flush with the left edge, 100 = flush with the
 *                 right edge, 50 = centred. So a frame can never hang off
 *                 the screen, whatever its size. Rows are 100 apart (row 1
 *                 around 0, row 2 around 100); small offsets give the
 *                 hand-hung look.
 *  • w / h        image size in design px. Only the proportions matter:
 *                 SalonWall scales every frame together (--k) to the largest
 *                 size at which no two frames or labels touch. If the real
 *                 image has a different ratio, the width is kept and the
 *                 height follows the image.
 *  • depth        parallax depth: 1 = average, higher moves more (closer).
 *
 *  Projects that aren't listed are hung automatically in extra rows of 4
 *  below the first two, and the wall grows taller and scrolls.
 *
 *  Tablets held upright (≤ 1024px, portrait) rehang the wall as 3 · 3 · 2:
 *  TABLET_HANG gives each frame's left / top there (same anchors, rows 50
 *  apart). Phones get a scrolling column instead, frames alternating left /
 *  right at the widths in PHONE_WIDTHS (% of the column).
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
  "project-01": { left: 0, top: 8, w: 360, h: 203, depth: 1.3 },
  "project-02": { left: 34, top: 0, w: 220, h: 275, depth: 0.8 },
  "project-03": { left: 67, top: 12, w: 330, h: 186, depth: 1.1 },
  "project-04": { left: 100, top: 3, w: 240, h: 160, depth: 0.7 },
  "project-05": { left: 3, top: 100, w: 200, h: 260, depth: 0.9 },
  "project-06": { left: 33, top: 90, w: 380, h: 214, depth: 1.4 },
  "project-07": { left: 69, top: 100, w: 300, h: 169, depth: 1.0 },
  "project-08": { left: 98, top: 86, w: 220, h: 124, depth: 0.75 },
};

/** Tablet portrait: 3 · 3 · 2. */
export const TABLET_HANG: Record<string, { left: number; top: number }> = {
  "project-01": { left: 0, top: 2 },
  "project-02": { left: 50, top: 0 },
  "project-04": { left: 100, top: 4 },
  "project-05": { left: 4, top: 50 },
  "project-06": { left: 50, top: 47 },
  "project-08": { left: 96, top: 53 },
  "project-03": { left: 18, top: 100 },
  "project-07": { left: 82, top: 97 },
};
/** Tablet portrait: frames that aren't listed hang in extra rows of 3, borrowing these columns. */
const TABLET_ROWS = [
  [0, 50, 100],
  [4, 50, 96],
];
const TABLET_PER_ROW = 3;
/** Tablet rows are 50 apart; the first extra row. */
const TABLET_FIRST_EXTRA_ROW = 150;
const TABLET_ROW_STEP = 50;
/** Extra tablet wall height per extra row, in screens. */
const TABLET_ROW_GROWTH = 0.34;

/** Phone column: each frame's width in % of the column, in hanging order (repeats). */
export const PHONE_WIDTHS = [88, 64, 84, 70, 62, 92, 80, 72];

/** How many frames hang in each automatic row. */
const PER_ROW = 4;
/** Extra wall height per automatic row, in screens. */
const ROW_GROWTH = 0.5;
/** The first automatic row (rows are 100 apart). */
const FIRST_EXTRA_ROW = 200;

/** Layouts the automatic rows borrow from (alternating), so they look hand-hung. */
const TEMPLATE_ROWS: SalonSlot[][] = [
  [SALON_HANG["project-01"], SALON_HANG["project-02"], SALON_HANG["project-03"], SALON_HANG["project-04"]],
  [SALON_HANG["project-05"], SALON_HANG["project-06"], SALON_HANG["project-07"], SALON_HANG["project-08"]],
];

export interface HungWork {
  project: Project;
  /** Position, with `left` / `top` as 0–100 anchors in the (possibly taller) wall's safe area. */
  slot: SalonSlot;
  /** Tablet portrait anchors, the same way. */
  tablet: { left: number; top: number };
  /** Phone column: width in % and which side it hangs on. */
  phone: { width: number; side: "l" | "r" };
}

/**
 * Places every project on the wall.
 * `height` / `tabletHeight`: the wall's height in screens (1 = no extra rows).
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
    const top = FIRST_EXTRA_ROW + row * 100 + (base.top - rowLine);
    return { project, slot: { ...base, top } };
  });
  const maxTop = Math.max(100, ...placed.map((p) => p.slot.top));
  const height = 1 + Math.max(0, Math.ceil(maxTop / 100 - 1.2)) * ROW_GROWTH;

  let tabletExtra = 0;
  const tabletPlaced = projects.map((project) => {
    const known = TABLET_HANG[project.id];
    if (known) return known;
    const k = tabletExtra++;
    const row = Math.floor(k / TABLET_PER_ROW);
    return {
      left: TABLET_ROWS[row % TABLET_ROWS.length][k % TABLET_PER_ROW],
      top: TABLET_FIRST_EXTRA_ROW + row * TABLET_ROW_STEP,
    };
  });
  const tabletMax = Math.max(100, ...tabletPlaced.map((t) => t.top));
  const tabletHeight = 1 + Math.ceil(tabletExtra / TABLET_PER_ROW) * TABLET_ROW_GROWTH;

  const works = placed.map(({ project, slot }, i) => ({
    project,
    slot: { ...slot, top: (slot.top / maxTop) * 100 },
    tablet: { left: tabletPlaced[i].left, top: (tabletPlaced[i].top / tabletMax) * 100 },
    phone: { width: PHONE_WIDTHS[i % PHONE_WIDTHS.length], side: i % 2 === 0 ? ("l" as const) : ("r" as const) },
  }));
  return { works, height, tabletHeight };
}

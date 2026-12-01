/**
 * Room walls on /photography: how a room's photographs are shared between
 * walls, and where each one hangs on its wall.
 */

/** A wall never holds more than this many photographs. */
export const MAX_PER_WALL = 6;

/**
 * Splits a room into balanced walls: as few walls as MAX_PER_WALL allows,
 * with sizes differing by at most one (8 → 4 + 4, 7 → 4 + 3, 13 → 5 + 4 + 4).
 */
export function splitRoom<T>(items: T[]): T[][] {
  if (items.length === 0) return [];
  const parts = Math.ceil(items.length / MAX_PER_WALL);
  const base = Math.floor(items.length / parts);
  const extra = items.length % parts;
  const out: T[][] = [];
  let at = 0;
  for (let i = 0; i < parts; i++) {
    const n = base + (i < extra ? 1 : 0);
    out.push(items.slice(at, at + n));
    at += n;
  }
  return out;
}

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Hanging {
  /** One per photo, in order, in px from the box's top-left corner. */
  frames: Frame[];
  /** The rectangle around all of them (where the focus brackets sit). */
  bounds: Frame;
}

/** Every way to cut `n` photos, in order, into 1…maxRows rows. */
function partitions(n: number, maxRows: number): number[][] {
  const out: number[][] = [];
  const walk = (left: number, rows: number[]) => {
    if (left === 0) {
      out.push(rows);
      return;
    }
    if (rows.length === maxRows) return;
    for (let k = 1; k <= left; k++) walk(left - k, [...rows, k]);
  };
  walk(n, []);
  return out;
}

/**
 * Hangs photos of the given aspect ratios (width / height) in a box, in
 * justified rows: every photo in a row shares its height, every row shares
 * its width, and nothing is cropped. Tries every way to cut the photos into
 * rows and keeps the one that fills the box best while keeping the photos
 * similar in size.
 */
export function hangPhotos(ratios: number[], boxW: number, boxH: number, gap: number): Hanging {
  const n = ratios.length;
  const empty = { frames: [], bounds: { x: 0, y: 0, w: 0, h: 0 } };
  if (n === 0 || boxW <= 0 || boxH <= 0) return empty;

  let best: { score: number; rows: number[]; width: number } | null = null;

  for (const rows of partitions(n, Math.min(n, 4))) {
    // per row: the sum of ratios, and its photo count
    let at = 0;
    const sums = rows.map((k) => {
      let s = 0;
      for (let i = 0; i < k; i++) s += ratios[at + i];
      at += k;
      return s;
    });
    // height of the stack at a row width w: Σ (w − gap·(k−1)) / R + gap·(rows−1)
    const heightAt = (w: number) =>
      sums.reduce((t, s, r) => t + (w - gap * (rows[r] - 1)) / s, 0) + gap * (rows.length - 1);
    let width = boxW;
    if (heightAt(width) > boxH) {
      const inv = sums.reduce((t, s) => t + 1 / s, 0);
      const fixed = sums.reduce((t, s, r) => t + (gap * (rows[r] - 1)) / s, 0);
      width = (boxH - gap * (rows.length - 1) + fixed) / inv;
    }
    // too narrow to hold a row's gaps
    if (rows.some((k) => width - gap * (k - 1) <= 0)) continue;

    let area = 0;
    let minA = Infinity;
    let maxA = 0;
    at = 0;
    rows.forEach((k, r) => {
      const h = (width - gap * (k - 1)) / sums[r];
      for (let i = 0; i < k; i++) {
        const a = h * h * ratios[at + i];
        area += a;
        minA = Math.min(minA, a);
        maxA = Math.max(maxA, a);
      }
      at += k;
    });
    const score = area * Math.pow(minA / maxA, 0.25);
    if (!best || score > best.score) best = { score, rows, width };
  }
  if (!best) return empty;

  const { rows, width } = best;
  const frames: Frame[] = [];
  let y = 0;
  let at = 0;
  for (const k of rows) {
    let sum = 0;
    for (let i = 0; i < k; i++) sum += ratios[at + i];
    const h = (width - gap * (k - 1)) / sum;
    let x = 0;
    for (let i = 0; i < k; i++) {
      const w = h * ratios[at + i];
      frames.push({ x, y, w, h });
      x += w + gap;
    }
    y += h + gap;
    at += k;
  }
  const height = y - gap;
  // centre the group in the box
  const dx = (boxW - width) / 2;
  const dy = (boxH - height) / 2;
  for (const f of frames) {
    f.x += dx;
    f.y += dy;
  }
  return { frames, bounds: { x: dx, y: dy, w: width, h: height } };
}

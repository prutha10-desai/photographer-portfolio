/**
 * Generated stand-in artwork for missing photographs: soft, grainy, cinematic
 * abstractions. Deterministic — the same seed (the media path) always paints
 * the same picture.
 *
 * The scene is painted small and scaled up, which gives a natural soft-focus
 * blur for free; fine details, vignette and grain are added at full size.
 */

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;
/** Paints the soft background; may return a function that adds sharp details at full size. */
type Scene = (c: Ctx, w: number, h: number, r: Rand) => ((c: Ctx, w: number, h: number) => void) | void;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): Rand {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h.toFixed(1)},${s.toFixed(1)}%,${l.toFixed(1)}%,${a})`;

function vgrad(c: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}

function glow(c: Ctx, x: number, y: number, r: number, color: string, fade: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, fade);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Dusk horizon with a tiny figure. */
const dusk: Scene = (c, w, h, r) => {
  const hue = 210 + r() * 50;
  const horizon = h * (0.6 + r() * 0.1);
  c.fillStyle = vgrad(c, 0, horizon, [
    [0, hsl(hue, 28, 13)],
    [0.55, hsl(hue + 35, 22, 30)],
    [1, hsl(18 + r() * 18, 55, 62)],
  ]);
  c.fillRect(0, 0, w, horizon);
  const sx = w * (0.25 + r() * 0.5);
  glow(c, sx, horizon, w * 0.5, hsl(32, 85, 72, 0.5), hsl(32, 85, 60, 0));
  c.fillStyle = vgrad(c, horizon, h, [
    [0, hsl(hue, 18, 13)],
    [1, hsl(hue, 22, 5)],
  ]);
  c.fillRect(0, horizon, w, h - horizon);
  const fx = (0.2 + r() * 0.6) * w;
  const hy = horizon / h;
  return (c2, W, H) => {
    const x = (fx / w) * W;
    const y = hy * H;
    const fh = H * 0.045;
    c2.fillStyle = hsl(hue, 25, 6);
    c2.fillRect(x - fh * 0.08, y - fh * 0.78, fh * 0.16, fh * 0.8);
    c2.beginPath();
    c2.arc(x, y - fh * 0.9, fh * 0.1, 0, Math.PI * 2);
    c2.fill();
  };
};

/** Misty field with a soft tree line. */
const mist: Scene = (c, w, h, r) => {
  const hue = 80 + r() * 70;
  c.fillStyle = vgrad(c, 0, h, [
    [0, hsl(hue, 8, 80)],
    [0.5, hsl(hue, 10, 68)],
    [1, hsl(hue, 16, 28)],
  ]);
  c.fillRect(0, 0, w, h);
  const line = h * (0.48 + r() * 0.1);
  for (let i = 0; i < 46; i++) {
    const rr = h * (0.03 + r() * 0.07);
    c.fillStyle = hsl(hue, 14, 34 + r() * 14, 0.45);
    c.beginPath();
    c.ellipse(r() * w, line - rr * 0.3, rr * 0.7, rr, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = vgrad(c, line, h, [
    [0, hsl(hue, 14, 46)],
    [1, hsl(hue, 18, 18)],
  ]);
  c.fillRect(0, line, w, h - line);
  for (let i = 0; i < 6; i++) {
    const y = h * (0.3 + r() * 0.45);
    const bh = h * (0.06 + r() * 0.08);
    c.fillStyle = vgrad(c, y - bh, y + bh, [
      [0, "rgba(240,240,234,0)"],
      [0.5, `rgba(240,240,234,${(0.22 + r() * 0.3).toFixed(2)})`],
      [1, "rgba(240,240,234,0)"],
    ]);
    c.fillRect(0, y - bh, w, bh * 2);
  }
};

/** Warm window light in a dark room. */
const room: Scene = (c, w, h, r) => {
  const warm = 26 + r() * 14;
  c.fillStyle = hsl(warm, 18, 7);
  c.fillRect(0, 0, w, h);
  const ww = w * (0.16 + r() * 0.12);
  const wh = h * (0.34 + r() * 0.14);
  const wx = w * (0.15 + r() * 0.55);
  const wy = h * (0.16 + r() * 0.1);
  glow(c, wx + ww / 2, wy + wh / 2, Math.max(ww, wh) * 1.6, hsl(warm + 8, 80, 58, 0.35), hsl(warm, 80, 40, 0));
  // light spilling onto the floor
  const floor = h * 0.78;
  c.fillStyle = hsl(warm + 10, 70, 62, 0.16);
  c.beginPath();
  c.moveTo(wx, wy + wh);
  c.lineTo(wx + ww, wy + wh);
  c.lineTo(wx + ww * 2.4, floor + h * 0.2);
  c.lineTo(wx - ww * 0.6, floor + h * 0.2);
  c.closePath();
  c.fill();
  c.fillStyle = vgrad(c, wy, wy + wh, [
    [0, hsl(warm + 14, 85, 78)],
    [1, hsl(warm, 75, 52)],
  ]);
  c.fillRect(wx, wy, ww, wh);
  c.fillStyle = hsl(warm, 25, 9);
  c.fillRect(wx + ww / 2 - ww * 0.03, wy, ww * 0.06, wh);
  c.fillRect(wx, wy + wh * 0.45, ww, wh * 0.04);
};

/** Blurred portrait silhouette against a soft backdrop. */
const portrait: Scene = (c, w, h, r) => {
  const hue = r() * 360;
  const bg = c.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.4, Math.max(w, h) * 0.8);
  bg.addColorStop(0, hsl(hue, 14, 46));
  bg.addColorStop(1, hsl(hue, 16, 16));
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  const cx = w * (0.4 + r() * 0.2);
  const s = Math.min(w, h);
  // rim light on one side
  glow(c, cx + (r() > 0.5 ? 1 : -1) * s * 0.22, h * 0.38, s * 0.45, hsl(36, 60, 78, 0.35), hsl(36, 60, 60, 0));
  c.fillStyle = hsl(hue, 18, 9);
  c.beginPath();
  c.ellipse(cx, h * 0.4, s * 0.13, s * 0.17, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.ellipse(cx, h * 0.98, s * 0.42, s * 0.34, 0, Math.PI, Math.PI * 2);
  c.fill();
  c.fillRect(cx - s * 0.07, h * 0.5, s * 0.14, h * 0.2);
};

/** Light falling through blinds onto a wall. */
const blinds: Scene = (c, w, h, r) => {
  const warm = 24 + r() * 20;
  c.fillStyle = vgrad(c, 0, h, [
    [0, hsl(warm, 22, 30)],
    [1, hsl(warm, 24, 14)],
  ]);
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w * (0.3 + r() * 0.4), h * 0.45);
  c.rotate(-0.5 + r() * 0.3);
  const step = h * (0.05 + r() * 0.03);
  for (let y = -h; y < h; y += step) {
    c.fillStyle = hsl(warm + 14, 75, 76, 0.32);
    c.fillRect(-w * 0.45, y, w * 0.9, step * 0.42);
  }
  c.restore();
  // fade the light patch out towards the edges
  const shade = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.15, w / 2, h / 2, Math.max(w, h) * 0.7);
  shade.addColorStop(0, "rgba(0,0,0,0)");
  shade.addColorStop(1, hsl(warm, 25, 8, 0.85));
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
};

const SCENES: Scene[] = [dusk, mist, room, portrait, blinds];
const SOFTEN = 5; // paint the scene 5× smaller, then scale up

export function paintArt(canvas: HTMLCanvasElement, seed: string) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const W = Math.round(rect.width * dpr);
  const H = Math.round(rect.height * dpr);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const rand = mulberry32(hashString(seed));
  const scene = SCENES[Math.floor(rand() * SCENES.length)];

  const soft = document.createElement("canvas");
  const w = (soft.width = Math.max(8, Math.round(W / SOFTEN)));
  const h = (soft.height = Math.max(8, Math.round(H / SOFTEN)));
  const sctx = soft.getContext("2d");
  if (!sctx) return;
  const details = scene(sctx, w, h, rand);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(soft, 0, 0, W, H);
  details?.(ctx, W, H);

  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.62);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);

  // film grain
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const tctx = tile.getContext("2d");
  if (!tctx) return;
  const img = tctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = Math.round(rand() * 255);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  tctx.putImageData(img, 0, 0);
  const pattern = ctx.createPattern(tile, "repeat");
  if (pattern) {
    ctx.globalAlpha = 0.09;
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
}

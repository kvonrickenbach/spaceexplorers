import { makeNoise2D, mulberry32, clamp } from './rng';

/** Visual-bible palette. */
export const PAL = {
  space: '#101B32',
  spaceLift: '#26354F',
  cream: '#F4E8D0',
  starlight: '#FFF4B3',
  icy: '#C4D9EF',
  amber: '#E9B76B',
  teal: '#85C4D8',
  lavender: '#BAA6E1',
  lunarMid: '#AAA9A3',
  lunarLit: '#E5E1D5',
  lunarDark: '#646C78',
  text: '#FAF6EA',
};

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/** Light comes from the upper left in every illustration. */
const LIGHT = (() => {
  const v = [-0.5, -0.62, 0.6];
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
})();

/* ------------------------------------------------------------------ */
/* Craters                                                              */
/* ------------------------------------------------------------------ */

function wobblyCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number, amt = 0.035) {
  const rnd = mulberry32(seed);
  const p1 = rnd() * Math.PI * 2;
  const p2 = rnd() * Math.PI * 2;
  const p3 = rnd() * Math.PI * 2;
  const steps = 48;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r * (1 + amt * (Math.sin(a * 3 + p1) * 0.6 + Math.sin(a * 5 + p2) * 0.3 + Math.sin(a * 7 + p3) * 0.2));
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export interface CraterStyle {
  /** 0 = old, soft, low contrast (existing art); 1 = fresh (new impact). */
  fresh: number;
  /** 0..1 emergence (scale/darkness) */
  emerge?: number;
}

/**
 * Paint one bowl-shaped crater lit from the upper left, in pixel space.
 * `angle`/`squash` foreshorten craters near the limb.
 */
export function paintCrater(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  seed: number,
  style: CraterStyle,
  angle = 0,
  squash = 1,
) {
  const fresh = style.fresh;
  const e = style.emerge ?? 1;
  if (r < 0.6 || e <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(squash, 1);
  // Light direction in the crater's local (rotated, squashed) frame.
  const ca = Math.cos(-angle);
  const sa = Math.sin(-angle);
  let lx = LIGHT[0] * ca - LIGHT[1] * sa;
  let ly = LIGHT[0] * sa + LIGHT[1] * ca;
  lx /= squash;
  const ll = Math.hypot(lx, ly) || 1;
  lx /= ll;
  ly /= ll;
  const rr = r * (0.35 + 0.65 * e);
  const rnd = mulberry32(seed);

  const rimLit: RGB = fresh > 0.5 ? [250, 243, 226] : [208, 205, 196];
  const rimShade: RGB = fresh > 0.5 ? [160, 160, 158] : [158, 158, 156];
  const shadow: RGB = fresh > 0.5 ? [62, 70, 88] : [120, 124, 133];
  const wallDark: RGB = fresh > 0.5 ? [104, 110, 124] : [140, 143, 148];
  const wallLit: RGB = fresh > 0.5 ? [196, 194, 186] : [176, 175, 170];

  // Fresh craters: soft bright ejecta blanket + a few short rays (marks "our" craters).
  if (fresh > 0) {
    const ejA = 0.3 * fresh * e;
    const g = ctx.createRadialGradient(0, 0, rr * 0.9, 0, 0, rr * 2.0);
    g.addColorStop(0, `rgba(244,236,218,${ejA})`);
    g.addColorStop(1, 'rgba(244,236,218,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rr * 2.0, 0, Math.PI * 2);
    ctx.fill();
    const rays = 7;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + rnd() * 0.6;
      const len = rr * (1.45 + rnd() * 0.6);
      ctx.strokeStyle = `rgba(244,236,218,${0.26 * fresh * e})`;
      ctx.lineWidth = rr * (0.09 + rnd() * 0.05);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rr * 1.05, Math.sin(a) * rr * 1.05);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
  }

  // Shadow the raised rim casts outside, on the down-light side.
  ctx.fillStyle = `rgba(70,74,86,${0.22 + 0.14 * fresh})`;
  wobblyCircle(ctx, -lx * rr * 0.1, -ly * rr * 0.1, rr * 1.12, seed + 1);
  ctx.fill();

  // Raised rim, lit toward the light.
  const rimG = ctx.createLinearGradient(lx * rr, ly * rr, -lx * rr, -ly * rr);
  rimG.addColorStop(0, rgb(rimLit));
  rimG.addColorStop(1, rgb(rimShade));
  ctx.fillStyle = rimG;
  wobblyCircle(ctx, 0, 0, rr * 1.07, seed + 2);
  ctx.fill();

  // Bowl: a dark hole with a crisp shadow crescent on the light side and a lit far wall.
  const ir = rr * 0.9;
  ctx.save();
  wobblyCircle(ctx, 0, 0, ir, seed + 3, 0.025);
  ctx.clip();
  ctx.fillStyle = rgb(shadow, 0.5 + 0.5 * e);
  ctx.fillRect(-ir * 1.2, -ir * 1.2, ir * 2.4, ir * 2.4);
  const ox = -lx * ir * 0.42;
  const oy = -ly * ir * 0.42;
  const wg = ctx.createLinearGradient(lx * ir, ly * ir, -lx * ir, -ly * ir);
  wg.addColorStop(0.25, rgb(wallDark));
  wg.addColorStop(1, rgb(wallLit));
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(ox, oy, ir * 0.98, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Thin bright lip where the far inner wall meets the rim.
  ctx.strokeStyle = rgb(rimLit, 0.7);
  ctx.lineWidth = Math.max(1, rr * 0.06);
  ctx.lineCap = 'round';
  const la = Math.atan2(-ly, -lx);
  ctx.beginPath();
  ctx.arc(0, 0, ir * 0.98, la - 0.9, la + 0.9);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Moon globe                                                           */
/* ------------------------------------------------------------------ */

/** Pre-existing illustrated craters (disk units), kept clear of the first impact sites. */
export const EXISTING_CRATERS = [
  { x: -0.64, y: -0.28, r: 0.13, seed: 11 },
  { x: 0.7, y: -0.42, r: 0.1, seed: 12 },
  { x: -0.12, y: 0.72, r: 0.12, seed: 13 },
  { x: 0.46, y: 0.62, r: 0.09, seed: 14 },
  { x: -0.2, y: -0.4, r: 0.075, seed: 15 },
  { x: 0.74, y: 0.18, r: 0.07, seed: 16 },
  { x: 0.1, y: 0.05, r: 0.055, seed: 17 },
  { x: -0.72, y: 0.36, r: 0.08, seed: 18 },
  { x: 0.33, y: -0.72, r: 0.065, seed: 19 },
  { x: -0.42, y: -0.72, r: 0.05, seed: 20 },
  { x: 0.6, y: -0.06, r: 0.045, seed: 21 },
  { x: -0.2, y: 0.5, r: 0.045, seed: 22 },
  { x: 0.38, y: 0.02, r: 0.04, seed: 23 },
  { x: -0.8, y: -0.05, r: 0.04, seed: 24 },
  { x: 0.18, y: 0.82, r: 0.04, seed: 25 },
];

export function craterTransform(x: number, y: number) {
  const d = Math.min(0.98, Math.hypot(x, y));
  const squash = Math.max(0.42, Math.sqrt(1 - d * d));
  return { angle: Math.atan2(y, x), squash };
}

const moonCache = new Map<number, HTMLCanvasElement>();

/** Illustrated lunar globe ("painted paper"), cached per pixel diameter. */
export function moonGlobe(diameter: number): HTMLCanvasElement {
  const D = Math.max(16, Math.round(diameter / 4) * 4);
  const hit = moonCache.get(D);
  if (hit) return hit;
  const c = makeCanvas(D, D);
  const ctx = c.getContext('2d')!;
  const R = D / 2;
  const img = ctx.createImageData(D, D);
  const data = img.data;
  const n1 = makeNoise2D(4242);
  const n2 = makeNoise2D(99);
  const grain = mulberry32(5);
  const lit: RGB = [229, 225, 213];
  const mid: RGB = [176, 175, 169];
  const mare: RGB = [138, 141, 148];
  const limb: RGB = [112, 117, 128];
  for (let py = 0; py < D; py++) {
    for (let px = 0; px < D; px++) {
      const nx = (px + 0.5 - R) / R;
      const ny = (py + 0.5 - R) / R;
      const rr = nx * nx + ny * ny;
      const i = (py * D + px) * 4;
      if (rr > 1) {
        data[i + 3] = 0;
        continue;
      }
      const nz = Math.sqrt(1 - rr);
      const lam = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      // Sample noise on the sphere so features compress near the limb.
      const u = nx / (0.55 + 0.45 * nz);
      const v = ny / (0.55 + 0.45 * nz);
      const maria = smoothstep(0.5, 0.64, n1(u * 1.5 + 3.1, v * 1.5 + 1.7, 4));
      const tex = n2(u * 7 + 10, v * 7 + 4, 3);
      let col = mix(mid, lit, smoothstep(0.15, 0.95, lam));
      col = mix(col, mare, maria * 0.72);
      // Lifted (projector-friendly) shading toward the down-light limb.
      const shade = 0.66 + 0.34 * lam;
      col = mix(limb, col, shade);
      const t = (tex - 0.5) * 22 + (grain() - 0.5) * 9;
      // anti-aliased disk edge
      const edge = clamp((1 - Math.sqrt(rr)) * R * 1.2);
      data[i] = clamp(col[0] + t, 0, 255);
      data[i + 1] = clamp(col[1] + t, 0, 255);
      data[i + 2] = clamp(col[2] + t * 0.9, 0, 255);
      data[i + 3] = 255 * edge;
    }
  }
  ctx.putImageData(img, 0, 0);
  // Existing craters (softer, older look).
  ctx.save();
  ctx.beginPath();
  ctx.arc(R, R, R, 0, Math.PI * 2);
  ctx.clip();
  for (const k of EXISTING_CRATERS) {
    const { angle, squash } = craterTransform(k.x, k.y);
    paintCrater(ctx, R + k.x * R, R + k.y * R, k.r * R, k.seed, { fresh: 0 }, angle, squash);
  }
  // Tiny pock marks for texture.
  const rnd = mulberry32(31);
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 0.92;
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    const { angle, squash } = craterTransform(x, y);
    paintCrater(ctx, R + x * R, R + y * R, (0.012 + rnd() * 0.018) * R, 100 + i, { fresh: 0 }, angle, squash);
  }
  // Down-light soft terminator shading, painted over craters so they sit in the sphere.
  const sh = ctx.createRadialGradient(R - R * 0.45, R - R * 0.5, R * 0.2, R - R * 0.2, R - R * 0.25, R * 1.5);
  sh.addColorStop(0, 'rgba(40,48,70,0)');
  sh.addColorStop(0.62, 'rgba(40,48,70,0)');
  sh.addColorStop(1, 'rgba(40,48,70,0.38)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, D, D);
  ctx.restore();
  // Lit rim on the upper-left edge (cut-paper highlight).
  ctx.save();
  ctx.lineWidth = Math.max(1.5, R * 0.018);
  const rg = ctx.createLinearGradient(0, 0, D, D);
  rg.addColorStop(0, 'rgba(255,248,230,0.85)');
  rg.addColorStop(0.45, 'rgba(255,248,230,0.0)');
  ctx.strokeStyle = rg;
  ctx.beginPath();
  ctx.arc(R, R, R - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  moonCache.set(D, c);
  if (moonCache.size > 6) moonCache.delete(moonCache.keys().next().value!);
  return c;
}

/** Soft halo + offset paper shadow behind a globe. */
export function globeBacking(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, glow = 'rgba(244,232,208,', glowA = 0.13) {
  const halo = ctx.createRadialGradient(x, y, R * 0.9, x, y, R * 1.45);
  halo.addColorStop(0, `${glow}${glowA})`);
  halo.addColorStop(1, `${glow}0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, R * 1.45, 0, Math.PI * 2);
  ctx.fill();
  const off = R * 0.05;
  const sh = ctx.createRadialGradient(x + off, y + off, R * 0.85, x + off, y + off, R * 1.08);
  sh.addColorStop(0, 'rgba(4,8,20,0.55)');
  sh.addColorStop(1, 'rgba(4,8,20,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(x + off, y + off, R * 1.08, 0, Math.PI * 2);
  ctx.fill();
}

/* ------------------------------------------------------------------ */
/* Space rocks                                                          */
/* ------------------------------------------------------------------ */

const rockCache = new Map<string, HTMLCanvasElement>();

/** Faceted, hand-painted irregular rock sprite (diameter px). */
export function rockSprite(diameter: number, seed: number): HTMLCanvasElement {
  const D = Math.max(8, Math.round(diameter / 2) * 2);
  const key = `${D}:${seed}`;
  const hit = rockCache.get(key);
  if (hit) return hit;
  const pad = Math.ceil(D * 0.12);
  const S = D + pad * 2;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d')!;
  const R = D / 2;
  const cx = S / 2;
  const cy = S / 2;
  const rnd = mulberry32(seed);
  const N = 9;
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + (rnd() - 0.5) * 0.45;
    const r = R * (0.78 + rnd() * 0.22);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9]);
  }
  const peak: [number, number] = [cx - R * 0.16, cy - R * 0.2];
  const dark: RGB = [84, 74, 70];
  const litC: RGB = [232, 206, 164];
  // Silhouette outline (thick, warm-dark) for legibility on navy.
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.lineWidth = Math.max(2, R * 0.13);
  ctx.strokeStyle = 'rgba(38,30,30,0.95)';
  ctx.stroke();
  // Facets.
  for (let i = 0; i < N; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % N];
    const mx = (a[0] + b[0]) / 2 - cx;
    const my = (a[1] + b[1]) / 2 - cy;
    const ml = Math.hypot(mx, my) || 1;
    const dot = (mx / ml) * LIGHT[0] + (my / ml) * LIGHT[1];
    const t = clamp(0.5 + 0.62 * dot + (rnd() - 0.5) * 0.12);
    ctx.fillStyle = rgb(mix(dark, litC, t * t));
    ctx.beginPath();
    ctx.moveTo(peak[0], peak[1]);
    ctx.lineTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgb(mix(dark, litC, t * t), 1);
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Top facet highlight near the peak.
  const hg = ctx.createRadialGradient(peak[0], peak[1], 0, peak[0], peak[1], R * 0.6);
  hg.addColorStop(0, 'rgba(255,240,210,0.55)');
  hg.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.fill();
  // Paper grain.
  const g = mulberry32(seed + 9);
  ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < D * 3; i++) {
    ctx.fillStyle = g() > 0.5 ? 'rgba(255,245,225,0.08)' : 'rgba(30,20,20,0.1)';
    ctx.fillRect(cx - R + g() * D, cy - R + g() * D, 1.2, 1.2);
  }
  ctx.globalCompositeOperation = 'source-over';
  rockCache.set(key, c);
  if (rockCache.size > 24) rockCache.delete(rockCache.keys().next().value!);
  return c;
}

/** Draw a rock sprite centred at x,y with diameter d. */
export function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, d: number, seed: number, rot = 0, alpha = 1) {
  const spr = rockSprite(d, seed);
  const s = spr.width;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.drawImage(spr, -s / 2, -s / 2);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Earth                                                                */
/* ------------------------------------------------------------------ */

const earthCache = new Map<number, HTMLCanvasElement>();

export function earthGlobe(diameter: number): HTMLCanvasElement {
  const D = Math.max(16, Math.round(diameter / 8) * 8);
  const hit = earthCache.get(D);
  if (hit) return hit;
  // Render at reduced resolution for speed; the painted look tolerates it.
  const scale = D > 1700 ? 0.6 : 1;
  const d = Math.round(D * scale);
  const c = makeCanvas(d, d);
  const ctx = c.getContext('2d')!;
  const R = d / 2;
  const img = ctx.createImageData(d, d);
  const data = img.data;
  const land = makeNoise2D(7);
  const cloud = makeNoise2D(17);
  const grain = mulberry32(3);
  const ocean: RGB = [64, 112, 158];
  const oceanDeep: RGB = [40, 76, 120];
  const green: RGB = [150, 182, 132];
  const sand: RGB = [226, 212, 170];
  for (let py = 0; py < d; py++) {
    for (let px = 0; px < d; px++) {
      const nx = (px + 0.5 - R) / R;
      const ny = (py + 0.5 - R) / R;
      const rr = nx * nx + ny * ny;
      const i = (py * d + px) * 4;
      if (rr > 1) {
        data[i + 3] = 0;
        continue;
      }
      const nz = Math.sqrt(1 - rr);
      const lam = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
      const u = nx / (0.5 + 0.5 * nz);
      const v = ny / (0.5 + 0.5 * nz);
      const l = land(u * 1.4 + 5, v * 1.4 + 2, 3);
      const isLand = smoothstep(0.56, 0.566, l);
      let col = mix(oceanDeep, ocean, smoothstep(0.2, 0.9, lam));
      const lc = mix(green, sand, smoothstep(0.6, 0.72, l));
      col = mix(col, lc, isLand);
      const cl = smoothstep(0.6, 0.72, cloud(u * 2.0 + 9, v * 3.0 + 1, 3));
      col = mix(col, [246, 242, 232], cl * 0.85);
      const shade = 0.55 + 0.45 * lam;
      col = mix([28, 42, 74], col, shade);
      const t = (grain() - 0.5) * 8;
      const edge = clamp((1 - Math.sqrt(rr)) * R * 1.2);
      data[i] = clamp(col[0] + t, 0, 255);
      data[i + 1] = clamp(col[1] + t, 0, 255);
      data[i + 2] = clamp(col[2] + t, 0, 255);
      data[i + 3] = 255 * edge;
    }
  }
  ctx.putImageData(img, 0, 0);
  let out = c;
  if (scale !== 1) {
    out = makeCanvas(D, D);
    const o = out.getContext('2d')!;
    o.imageSmoothingQuality = 'high';
    o.drawImage(c, 0, 0, D, D);
  }
  earthCache.set(D, out);
  if (earthCache.size > 4) earthCache.delete(earthCache.keys().next().value!);
  return out;
}

export function drawEarth(ctx: CanvasRenderingContext2D, x: number, y: number, R: number) {
  // Atmosphere glow.
  const g = ctx.createRadialGradient(x, y, R * 0.96, x, y, R * 1.14);
  g.addColorStop(0, 'rgba(133,196,216,0.55)');
  g.addColorStop(1, 'rgba(133,196,216,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, R * 1.14, 0, Math.PI * 2);
  ctx.fill();
  const spr = earthGlobe(R * 2);
  ctx.drawImage(spr, x - R, y - R, R * 2, R * 2);
}

/* ------------------------------------------------------------------ */
/* Starfield                                                            */
/* ------------------------------------------------------------------ */

let starCache: { key: string; canvas: HTMLCanvasElement } | null = null;

export interface Twinkler {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  color: string;
}

let twinklers: Twinkler[] = [];

export function starfield(w: number, h: number): HTMLCanvasElement {
  const key = `${w}x${h}`;
  if (starCache?.key === key) return starCache.canvas;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const S = Math.min(w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0E1830');
  bg.addColorStop(0.65, '#16233D');
  bg.addColorStop(1, '#25344E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Very faint painterly haze patches.
  const rnd = mulberry32(2024);
  const hazeCols = ['186,166,225', '133,196,216', '233,183,107'];
  for (let i = 0; i < 7; i++) {
    const x = rnd() * w;
    const y = rnd() * h * 0.8;
    const r = S * (0.25 + rnd() * 0.35);
    const hg = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = hazeCols[i % hazeCols.length];
    hg.addColorStop(0, `rgba(${col},${0.045 + rnd() * 0.03})`);
    hg.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, w, h);
  }
  // Stars.
  const n = Math.round((w * h) / 3600);
  const cols = ['244,232,208', '255,244,179', '196,217,239', '250,246,234'];
  for (let i = 0; i < n; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const big = rnd();
    const r = (big > 0.985 ? 1.9 : big > 0.92 ? 1.25 : 0.75) * Math.max(1, S / 1080);
    const col = cols[Math.floor(rnd() * cols.length)];
    const a = 0.45 + rnd() * 0.5;
    if (big > 0.985) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
      g.addColorStop(0, `rgba(${col},${a * 0.5})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(${col},${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine film grain (subtle).
  const gw = 256;
  const gc = makeCanvas(gw, gw);
  const gctx = gc.getContext('2d')!;
  const gi = gctx.createImageData(gw, gw);
  for (let i = 0; i < gi.data.length; i += 4) {
    const v = rnd() * 255;
    gi.data[i] = v;
    gi.data[i + 1] = v;
    gi.data[i + 2] = v;
    gi.data[i + 3] = 10;
  }
  gctx.putImageData(gi, 0, 0);
  const pat = ctx.createPattern(gc, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  // Twinkle stars (animated separately, gently).
  twinklers = [];
  for (let i = 0; i < 26; i++) {
    twinklers.push({
      x: rnd() * w,
      y: rnd() * h,
      r: (1.6 + rnd() * 1.4) * Math.max(1, S / 1080),
      phase: rnd() * Math.PI * 2,
      speed: 0.4 + rnd() * 0.6,
      color: cols[Math.floor(rnd() * cols.length)],
    });
  }
  starCache = { key, canvas: c };
  return c;
}

export function drawTwinkles(ctx: CanvasRenderingContext2D, tSec: number, still: boolean, alphaMul = 1) {
  for (const s of twinklers) {
    const a = still ? 0.7 : 0.45 + 0.4 * Math.sin(tSec * s.speed + s.phase);
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4);
    g.addColorStop(0, `rgba(${s.color},${a * alphaMul})`);
    g.addColorStop(0.25, `rgba(${s.color},${a * 0.4 * alphaMul})`);
    g.addColorStop(1, `rgba(${s.color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ------------------------------------------------------------------ */
/* Destination icons (progress strip, finale)                           */
/* ------------------------------------------------------------------ */

export type IconKind = 'moon' | 'sun' | 'comet' | 'nebula' | 'galaxy';

export function drawIcon(ctx: CanvasRenderingContext2D, kind: IconKind, x: number, y: number, size: number, lit: boolean) {
  const r = size / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= lit ? 1 : 0.4;
  if (lit) {
    const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.6);
    g.addColorStop(0, 'rgba(233,183,107,0.35)');
    g.addColorStop(1, 'rgba(233,183,107,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const cream = lit ? PAL.cream : '#9AA3B5';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (kind) {
    case 'moon': {
      ctx.fillStyle = lit ? '#D9D5CA' : '#7F889A';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lit ? '#8D929C' : '#5E667A';
      for (const [cx, cy, cr] of [
        [-0.25, -0.2, 0.2],
        [0.3, 0.1, 0.15],
        [-0.05, 0.38, 0.12],
      ])
        ctx.beginPath(), ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2), ctx.fill();
      break;
    }
    case 'sun': {
      ctx.strokeStyle = lit ? '#F7B45C' : '#8A92A4';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
        ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
        ctx.stroke();
      }
      ctx.fillStyle = lit ? '#F49A4A' : '#7F889A';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lit ? '#7A3414' : '#5E667A';
      ctx.beginPath();
      ctx.arc(-r * 0.15, r * 0.08, r * 0.08, 0, Math.PI * 2);
      ctx.arc(r * 0.18, -r * 0.16, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'comet': {
      const g = ctx.createLinearGradient(r * 0.3, -r * 0.3, -r, r * 0.8);
      g.addColorStop(0, lit ? 'rgba(196,217,239,0.95)' : 'rgba(154,163,181,0.9)');
      g.addColorStop(1, 'rgba(196,217,239,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, -r * 0.6);
      ctx.quadraticCurveTo(-r * 0.4, -r * 0.1, -r * 0.95, r * 0.9);
      ctx.quadraticCurveTo(-r * 0.1, r * 0.1, r * 0.15, -r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = lit ? PAL.icy : '#9AA3B5';
      ctx.beginPath();
      ctx.arc(r * 0.42, -r * 0.42, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'nebula': {
      const blobs: [number, number, number, string][] = [
        [-0.35, 0.1, 0.45, lit ? '186,166,225' : '130,138,160'],
        [0.3, -0.1, 0.42, lit ? '229,150,140' : '120,128,150'],
        [0.05, 0.3, 0.38, lit ? '133,196,216' : '110,120,140'],
      ];
      for (const [bx, by, br, col] of blobs) {
        const g = ctx.createRadialGradient(bx * r, by * r, 0, bx * r, by * r, br * r * 1.3);
        g.addColorStop(0, `rgba(${col},0.95)`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx * r, by * r, br * r * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = cream;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'galaxy': {
      ctx.strokeStyle = cream;
      ctx.rotate(-0.4);
      for (let arm = 0; arm < 2; arm++) {
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) {
          const t = i / 30;
          const a = arm * Math.PI + t * Math.PI * 1.5;
          const rr = r * (0.12 + t * 0.78);
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr * 0.62;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = lit ? PAL.starlight : cream;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

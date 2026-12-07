import { makeCanvas } from './art';
import { clamp, easeInOut, easeOutBack, lerp, mulberry32 } from './rng';
import { arrivalTitleAlpha, background, FONT, title, type View } from './scenes';
import { tag } from './tags';


/*
 * The Sun — "Safe Sun Watching".
 *   stage 0  The Sun as it is: far too bright (soft glare, slow rays — never a flash).
 *            The presenter says NEVER look at the Sun; the class covers their eyes.
 *   stage 1  A special solar filter slides over the view; the glare goes and a calm
 *            orange disc with five sunspots is revealed.
 *   2..6     Each Space circles the next sunspot and pops its number: 1, 2, 3, 4, 5.
 *   stage 7  What are sunspots? A label by sunspot 1 (cooler spots, still super hot) and a
 *            picture of shade under a tree on a sunny day as the comparison.
 *   stage 8  A tiny dot appears beside the biggest sunspot: our whole Earth, drawn to
 *            the same scale as the Sun (Earth is 1/109 of the Sun's width).
 * The disc here is drawn, so the counting rings always land on real spots; the
 * presenter's own photo follows on the next Space.
 */

export const SUN_STAGES = 8;
/** the 'what are sunspots?' step */
export const SUN_EXPLAIN = 7;
export const SUN_EXPLAIN_MS = 1400;
export const SUN_FILTER_MS = 1600;
export const SUN_COUNT_MS = 650;
export const SUN_EARTH_MS = 1100;
export const SUN_SPOTS = 5;

const TAU = Math.PI * 2;
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Sunspots in disc units (x, y relative to the centre, r = penumbra radius), in counting order. */
export const SUN_SPOT_LIST: { x: number; y: number; r: number }[] = [
  { x: -0.42, y: -0.24, r: 0.05 }, // the biggest: about 5 Earths across
  { x: 0.22, y: -0.44, r: 0.024 },
  { x: 0.05, y: 0.24, r: 0.03 },
  { x: 0.5, y: 0.06, r: 0.032 },
  { x: 0.3, y: 0.6, r: 0.026 },
];
export const BIG_SPOT = 0;
/** Earth's diameter is 1/109 of the Sun's: radius in disc units. */
export const EARTH_R = 1 / 109;

export function sunLayout(w: number, h: number) {
  const S = Math.min(w, h);
  const R = S * 0.36;
  return { S, R, cx: w * 0.5, cy: h * 0.54 };
}

/** Pixel position and radius of sunspot i (for tests). */
export function sunSpotPx(w: number, h: number, i: number) {
  const L = sunLayout(w, h);
  const s = SUN_SPOT_LIST[i];
  return { x: L.cx + s.x * L.R, y: L.cy + s.y * L.R, r: s.r * L.R, R: L.R };
}

/** Earth position beside the biggest spot, in disc units. */
const EARTH_AT = { x: SUN_SPOT_LIST[BIG_SPOT].x + 0.02, y: SUN_SPOT_LIST[BIG_SPOT].y + 0.2 };

export function sunEarthPx(w: number, h: number) {
  const L = sunLayout(w, h);
  return { x: L.cx + EARTH_AT.x * L.R, y: L.cy + EARTH_AT.y * L.R, r: Math.max(1.5, EARTH_R * L.R) };
}

/** Mottled surface (granulation hint + limb darkening), cached per pixel size. */
let surface: { key: number; c: HTMLCanvasElement } | null = null;
function surfaceTile(Rpx: number): HTMLCanvasElement {
  const size = Math.max(64, Math.round(Rpx * 2));
  if (surface && surface.key === size) return surface.c;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, '#FFC27A');
  g.addColorStop(0.55, '#F7A75A');
  g.addColorStop(0.85, '#E58A3E');
  g.addColorStop(1, '#C9692A');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(r, r, r, 0, TAU);
  ctx.fill();
  // fine mottling
  ctx.save();
  ctx.beginPath();
  ctx.arc(r, r, r, 0, TAU);
  ctx.clip();
  const rnd = mulberry32(909);
  const n = Math.round(size * 6);
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU;
    const d = Math.sqrt(rnd()) * r;
    const x = r + Math.cos(a) * d;
    const y = r + Math.sin(a) * d;
    const s = size * (0.002 + rnd() * 0.004);
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,236,190,0.08)' : 'rgba(150,70,20,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  surface = { key: size, c };
  return c;
}

function drawSpot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(120,52,18,0.75)'; // penumbra
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.86, 0.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3A1608'; // umbra
  ctx.beginPath();
  ctx.ellipse(x + r * 0.05, y, r * 0.55, r * 0.47, 0.4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** The calm, filtered Sun: disc + spots. */
export function filteredSun(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, spotAlpha: number) {
  const halo = ctx.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.12);
  halo.addColorStop(0, 'rgba(240,140,60,0.35)');
  halo.addColorStop(1, 'rgba(240,140,60,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.12, 0, TAU);
  ctx.fill();
  ctx.drawImage(surfaceTile(R), cx - R, cy - R, R * 2, R * 2);
  for (const s of SUN_SPOT_LIST) drawSpot(ctx, cx + s.x * R, cy + s.y * R, s.r * R, spotAlpha);
}

/** The unfiltered Sun: white-hot disc, wide soft glare, slow rays. */
function glareSun(v: View, cx: number, cy: number, R: number, alpha: number) {
  const { ctx, w, h, now, still } = v;
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  // warm wash over the whole sky (gentle, constant — no flashing)
  ctx.fillStyle = 'rgba(255,214,150,0.07)';
  ctx.fillRect(0, 0, w, h);
  const rot = still ? 0 : now / 9000;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const len = R * (i % 2 ? 1.9 : 2.5);
    const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    g.addColorStop(0, 'rgba(255,246,214,0.55)');
    g.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.08) * R * 1.04, Math.sin(a - 0.08) * R * 1.04);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.08) * R * 1.04, Math.sin(a + 0.08) * R * 1.04);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const glow = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.4);
  glow.addColorStop(0, 'rgba(255,240,200,0.85)');
  glow.addColorStop(0.35, 'rgba(255,214,140,0.35)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 2.4, 0, TAU);
  ctx.fill();
  const disc = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.05);
  disc.addColorStop(0, '#FFFFFF');
  disc.addColorStop(0.8, '#FFF8E4');
  disc.addColorStop(1, '#FFF0C8');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.05, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function countRing(v: View, x: number, y: number, r: number, n: number, q: number) {
  const { ctx, S } = v;
  const sc = easeOutBack(q);
  if (sc <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = '#BFF3FF';
  ctx.lineWidth = Math.max(3, S * 0.006);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = S * 0.01;
  const rr = Math.max(r * 1.8, S * 0.03);
  ctx.beginPath();
  ctx.arc(x, y, rr * sc, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q * 1.6));
  ctx.stroke();
  // big number above-left of the ring, on a dark chip so it reads on the bright disc
  const px = Math.round(clamp(S * 0.075, 34, 110) * sc);
  const nx = x - rr * 0.9 - px * 0.35;
  const ny = y - rr * 0.9 - px * 0.35;
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(10,16,32,0.78)';
  ctx.beginPath();
  ctx.arc(nx, ny, px * 0.62, 0, TAU);
  ctx.fill();
  ctx.font = `800 ${px}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(String(n), nx, ny + px * 0.04);
  ctx.restore();
}

function drawEarth(v: View, q: number) {
  const { ctx, w, h, S, now, still } = v;
  const e = sunEarthPx(w, h);
  if (q <= 0) return;
  ctx.save();
  // pulsing pointer ring so the class can find a dot this small
  const pulse = still ? 0 : (Math.sin(now / 420) + 1) * 0.5;
  const rr = S * (0.035 + 0.006 * pulse);
  ctx.globalAlpha *= smooth(0, 0.5, q);
  ctx.strokeStyle = '#BFF3FF';
  ctx.lineWidth = Math.max(3, S * 0.005);
  ctx.setLineDash([S * 0.012, S * 0.01]);
  ctx.beginPath();
  ctx.arc(e.x, e.y, rr * easeOutBack(clamp(q * 1.3)), 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  // the Earth itself, true to scale
  ctx.globalAlpha = smooth(0.3, 0.8, q);
  ctx.fillStyle = '#2F7BD8';
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5FBF6A';
  ctx.beginPath();
  ctx.arc(e.x - e.r * 0.25, e.y - e.r * 0.2, e.r * 0.45, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1, e.r * 0.35);
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r, 0, TAU);
  ctx.stroke();
  // magnified Earth callout outside the Sun, joined by a line, so the class sees it is Earth
  const L = sunLayout(w, h);
  const bx = L.cx - L.R * 1.62;
  const by = L.cy + EARTH_AT.y * L.R;
  const br = S * 0.055;
  const qa = smooth(0.45, 1, q);
  if (qa > 0.01 && bx - br > 0) {
    ctx.globalAlpha = qa;
    ctx.strokeStyle = 'rgba(191,243,255,0.7)';
    ctx.lineWidth = Math.max(2, S * 0.003);
    ctx.beginPath();
    ctx.moveTo(e.x - rr * 1.05, e.y);
    ctx.lineTo(bx + br * 1.05, by);
    ctx.stroke();
    const g = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, br * 0.1, bx, by, br);
    g.addColorStop(0, '#5DA2F0');
    g.addColorStop(1, '#1F4FA0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#5FBF6A';
    for (const [ox, oy, orr] of [
      [-0.3, -0.25, 0.38],
      [0.35, 0.2, 0.3],
      [-0.05, 0.5, 0.2],
    ]) {
      ctx.beginPath();
      ctx.arc(bx + ox * br, by + oy * br, orr * br, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(2, br * 0.06);
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.stroke();
    title(v, 'Earth', bx, by + br + S * 0.055, 'center', 0.6, qa);
  }
  ctx.restore();
}

export function drawSunScene(v: View) {
  const { ctx, w, h, S } = v;
  const a = v.c.sun;
  const L = sunLayout(w, h);
  background(v);

  // filter: 0 = off (glare), 1 = in place
  const f = a.stage === 0 ? 0 : a.stage === 1 && a.prevStage === 0 ? easeInOut(a.progress()) : 1;

  // the filtered view inside the filter's glass
  const glassR = L.R * 1.12;
  const gx = lerp(-glassR * 1.3, L.cx, f);
  // glare outside the glass fades only once the filter has arrived
  glareSun(v, L.cx, L.cy, L.R, 1 - smooth(0.55, 1, f));

  if (f > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(gx, L.cy, glassR, 0, TAU);
    ctx.clip();
    ctx.fillStyle = '#05060A';
    ctx.fillRect(gx - glassR, L.cy - glassR, glassR * 2, glassR * 2);
    filteredSun(ctx, L.cx, L.cy, L.R, smooth(0.6, 1, f));
    ctx.restore();
    // filter cell rim
    ctx.save();
    ctx.strokeStyle = '#1B1E26';
    ctx.lineWidth = S * 0.035;
    ctx.beginPath();
    ctx.arc(gx, L.cy, glassR + S * 0.0175, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244,232,208,0.25)';
    ctx.lineWidth = Math.max(2, S * 0.003);
    ctx.beginPath();
    ctx.arc(gx, L.cy, glassR + S * 0.034, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // counting rings
  for (let i = 0; i < SUN_SPOTS; i++) {
    const st = i + 2;
    if (a.stage < st) break;
    const q = a.stage === st && a.prevStage === st - 1 ? a.progress() : 1;
    const p = sunSpotPx(w, h, i);
    countRing(v, p.x, p.y, p.r, i + 1, q);
  }

  if (a.stage >= SUN_EXPLAIN) {
    const q = a.stage === SUN_EXPLAIN ? (a.prevStage === SUN_EXPLAIN - 1 ? a.progress() : 1) : 0;
    // shown on its step, then tucked away for the Earth step
    if (a.stage === SUN_EXPLAIN) drawSunspotExplain(v, q);
  }

  if (a.stage >= SUN_STAGES) {
    const q = a.prevStage === SUN_STAGES - 1 && a.stage === SUN_STAGES ? a.progress() : 1;
    drawEarth(v, q);
  }

  title(v, 'THE SUN', Math.max(w * 0.07, S * 0.09), h * 0.12, 'left', 1, arrivalTitleAlpha(v));
}

/** A sunny playground with a tree and its shade: the picture we compare sunspots to. */
function shadePicture(v: View, x: number, y: number, bw: number, bh: number, q: number) {
  const { ctx, S } = v;
  ctx.save();
  ctx.globalAlpha *= smooth(0, 0.6, q);
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, S * 0.015);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + bh * 0.5);
  sky.addColorStop(0, '#7EC8F4');
  sky.addColorStop(1, '#BFE6FA');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, bw, bh);
  // the sunshine
  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.arc(x + bw * 0.14, y + bh * 0.16, bh * 0.08, 0, TAU);
  ctx.fill();
  // bright sunny grass
  const gy = y + bh * 0.5;
  ctx.fillStyle = '#9BE15D';
  ctx.fillRect(x, gy, bw, bh - (gy - y));
  // the shade: same grass, just darker and cooler
  ctx.fillStyle = '#3E7A33';
  ctx.beginPath();
  ctx.ellipse(x + bw * 0.66, gy + bh * 0.3, bw * 0.24, bh * 0.1, -0.08, 0, TAU);
  ctx.fill();
  // the tree
  ctx.fillStyle = '#7A4B2A';
  ctx.fillRect(x + bw * 0.55 - bw * 0.025, gy - bh * 0.02, bw * 0.05, bh * 0.3);
  ctx.fillStyle = '#2F8F3A';
  for (const [dx, dy, r] of [
    [0, -0.12, 0.17],
    [-0.1, -0.04, 0.12],
    [0.1, -0.04, 0.12],
  ]) {
    ctx.beginPath();
    ctx.arc(x + bw * (0.55 + dx), gy + bh * dy - bh * 0.05, bh * r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= smooth(0, 0.6, q);
  ctx.strokeStyle = 'rgba(244,232,208,0.8)';
  ctx.lineWidth = Math.max(2, S * 0.004);
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, S * 0.015);
  ctx.stroke();
  ctx.restore();
}

function drawSunspotExplain(v: View, q: number) {
  const { w, h, S } = v;
  const L = sunLayout(w, h);
  const sp = sunSpotPx(w, h, BIG_SPOT);
  // label by sunspot 1
  tag(v, 'cooler spots on the Sun. They look dark next to the rest — but they are still SUPER hot!', L.cx - L.R * 1.18, sp.y, {
    side: 'left',
    head: 'SUNSPOTS:',
    maxW: Math.min(S * 0.5, L.cx - L.R * 1.18 - S * 0.03),
    p: q,
    to: [{ x: sp.x, y: sp.y, r: sp.r * 1.6 }],
    size: 0.9,
  });
  // the comparison picture on the right
  const room = w - (L.cx + L.R * 1.2) - S * 0.04;
  const bw = Math.min(S * 0.5, Math.max(S * 0.3, room));
  const bh = bw * 0.62;
  const bx = w - bw - S * 0.03;
  const by = L.cy - bh * 0.75;
  const pq = smooth(0.3, 1, q);
  shadePicture(v, bx, by, bw, bh, pq);
  tag(v, 'Like the shade under a tree on a sunny day: a little cooler, so it looks darker.', bx + bw / 2, by + bh + S * 0.07, {
    side: 'center',
    maxW: bw * 1.05,
    p: pq,
    size: 0.85,
  });
}

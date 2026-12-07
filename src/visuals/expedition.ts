import { cameraFinalPhoto, cameraMode, photoById, type ResolvedPhoto } from '../content/content';
import { EXPOSURE_MS } from '../chapters/staged';
import { makeCanvas, PAL } from './art';
import { placeholderFor } from './placeholderPhotos';
import { clamp, easeInOut, easeOut, easeOutBack, lerp, mulberry32 } from './rng';
import { arrivalTitleAlpha, background, smallLabel, title, type View } from './scenes';
import { tag } from './tags';

/*
 * Task C destinations: comet, space cloud, galaxy, space camera, finale recap.
 * Same language as the Moon: cut-paper shapes on the lifted night sky, one focal
 * object, soft motion, holds after every step. All positions are seeded so a
 * reset replays identically.
 */

const TAU = Math.PI * 2;
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const chapterTitle = (v: View, text: string) =>
  title(v, text, Math.max(v.w * 0.07, v.S * 0.09), v.h * 0.12, 'left', 1, arrivalTitleAlpha(v));

/** Soft round sprite per colour (cached). */
const dotCache = new Map<string, HTMLCanvasElement>();
export function softDot(rgb: string, hard = 0.35): HTMLCanvasElement {
  const key = `${rgb}|${hard}`;
  const hit = dotCache.get(key);
  if (hit) return hit;
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(hard, `rgba(${rgb},0.75)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dotCache.set(key, c);
  return c;
}

/* ------------------------------------------------------------------ */
/* Comet — Grow a Tail                                                  */
/* ------------------------------------------------------------------ */

export function cometLayout(w: number, h: number) {
  const S = Math.min(w, h);
  const narrow = w / h < 1.5;
  const sun = { x: w * (narrow ? 1.0 : 0.97), y: h * 0.47, r: S * 0.21 };
  const P0 = { x: w * (narrow ? 0.17 : 0.16), y: h * 0.7 };
  const P1 = { x: w * (narrow ? 0.36 : 0.38), y: h * 0.52 };
  const P2 = { x: w * (narrow ? 0.55 : 0.6), y: h * 0.4 };
  // Quadratic through P1 at t = 0.5.
  const C = { x: 2 * P1.x - (P0.x + P2.x) / 2, y: 2 * P1.y - (P0.y + P2.y) / 2 };
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * P0.x + 2 * (1 - t) * t * C.x + t * t * P2.x,
    y: (1 - t) * (1 - t) * P0.y + 2 * (1 - t) * t * C.y + t * t * P2.y,
  });
  const tangent = (t: number) => {
    const dx = 2 * (1 - t) * (C.x - P0.x) + 2 * t * (P2.x - C.x);
    const dy = 2 * (1 - t) * (C.y - P0.y) + 2 * t * (P2.y - C.y);
    const l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
  };
  return { S, sun, at, tangent, nucleusR: S * 0.045 };
}

/** Comet pose at continuous stage s (0..2): nucleus, direction away from the Sun, tail length. */
export function cometPose(w: number, h: number, s: number) {
  const L = cometLayout(w, h);
  const t = s / 2;
  const p = L.at(t);
  const dx = p.x - L.sun.x;
  const dy = p.y - L.sun.y;
  const dl = Math.hypot(dx, dy) || 1;
  const len = L.S * (s <= 1 ? lerp(0.01, 0.2, s) : lerp(0.2, 0.5, s - 1));
  return { L, t, p, away: { x: dx / dl, y: dy / dl }, len, tan: L.tangent(t) };
}

let nucleusShape: { a: number; r: number }[] | null = null;
export function drawNucleus(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, heat: number) {
  if (!nucleusShape) {
    const rnd = mulberry32(919);
    nucleusShape = Array.from({ length: 11 }, (_, i) => ({ a: (i / 11) * TAU + (rnd() - 0.5) * 0.3, r: 0.8 + rnd() * 0.25 }));
  }
  ctx.save();
  ctx.translate(x, y);
  const path = new Path2D();
  nucleusShape.forEach((p, i) => {
    const px = Math.cos(p.a) * r * p.r;
    const py = Math.sin(p.a) * r * p.r * 0.85;
    if (i === 0) path.moveTo(px, py);
    else path.lineTo(px, py);
  });
  path.closePath();
  const g = ctx.createLinearGradient(r, -r, -r, r);
  g.addColorStop(0, '#DCE6EF');
  g.addColorStop(0.5, '#9FB0C4');
  g.addColorStop(1, '#6D7C92');
  ctx.fillStyle = g;
  ctx.fill(path);
  // facets
  ctx.save();
  ctx.clip(path);
  const rnd = mulberry32(31);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(40,50,70,0.14)';
    ctx.beginPath();
    ctx.moveTo((rnd() - 0.5) * r * 2, (rnd() - 0.5) * r * 2);
    ctx.lineTo((rnd() - 0.5) * r * 2, (rnd() - 0.5) * r * 2);
    ctx.lineTo((rnd() - 0.5) * r * 2, (rnd() - 0.5) * r * 2);
    ctx.fill();
  }
  // icy sparkle on the Sun side grows with warmth
  ctx.fillStyle = `rgba(232,244,255,${0.15 + heat * 0.35})`;
  ctx.beginPath();
  ctx.arc(r * 0.35, -r * 0.2, r * 0.45, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(27,34,56,0.55)';
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.stroke(path);
  ctx.restore();
}

export function drawSun(v: View, sun: { x: number; y: number; r: number }) {
  const { ctx, now, still } = v;
  const pulse = still ? 0 : Math.sin(now / 1400) * 0.03;
  const g = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.8, sun.x, sun.y, sun.r * (1.9 + pulse));
  g.addColorStop(0, 'rgba(255,214,130,0.45)');
  g.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.r * 2, 0, TAU);
  ctx.fill();
  const d = ctx.createRadialGradient(sun.x - sun.r * 0.3, sun.y - sun.r * 0.3, sun.r * 0.1, sun.x, sun.y, sun.r);
  d.addColorStop(0, '#FFF1C4');
  d.addColorStop(0.6, '#F7CB72');
  d.addColorStop(1, '#EBA752');
  ctx.fillStyle = d;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.r, 0, TAU);
  ctx.fill();
  // The presenter's own Sun photo (sun.jpg), when supplied, replaces the drawn disc.
  const disc = sunDisc();
  if (disc) {
    const k = sun.r / disc.r;
    ctx.save();
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r, 0, TAU);
    ctx.clip();
    ctx.drawImage(disc.img, sun.x - disc.cx * k, sun.y - disc.cy * k, disc.img.naturalWidth * k, disc.img.naturalHeight * k);
    ctx.restore();
  }
}

/** Finds the bright solar disc in sun.jpg (centre + radius in image pixels); null until loaded or if absent. */
let sunDiscCache: { img: HTMLImageElement; cx: number; cy: number; r: number } | null | undefined;
function sunDisc() {
  if (sunDiscCache !== undefined) return sunDiscCache;
  const src = photoById('sun-hero')?.src;
  if (!src) return (sunDiscCache = null);
  const img = loadImg(src);
  if (!img.complete || !img.naturalWidth) return null; // try again next frame
  const n = 256;
  const sc = n / Math.max(img.naturalWidth, img.naturalHeight);
  const cw = Math.max(1, Math.round(img.naturalWidth * sc));
  const ch = Math.max(1, Math.round(img.naturalHeight * sc));
  const c = makeCanvas(cw, ch);
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, cw, ch);
  const px = g.getImageData(0, 0, cw, ch).data;
  let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      if (0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2] > 60) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  if (x1 < 0 || x1 - x0 < cw * 0.1) return (sunDiscCache = null); // no usable disc: keep the drawn Sun
  // Slightly inset so the black sky edge never shows inside the clip.
  const r = (Math.max(x1 - x0, y1 - y0) / 2 / sc) * 0.97;
  return (sunDiscCache = { img, cx: ((x0 + x1 + 1) / 2) / sc, cy: ((y0 + y1 + 1) / 2) / sc, r });
}

/** Comet tails + coma + nucleus at p. `green` tints the coma (carbon gas glowing in sunlight). */
export function drawCometBody(
  v: View,
  p: { x: number; y: number },
  away: { x: number; y: number },
  tan: { x: number; y: number },
  len: number,
  heat: number,
  rN: number,
  green = 0,
  comaAmt = 1,
) {
  const { ctx, S, now, still } = v;
  if (len > S * 0.02) {
    const nx = -away.y;
    const ny = away.x;
    const wd = rN * (0.9 + heat * 1.3);
    const dustA = 0.1 + 0.32 * smooth(0, 0.4, heat);
    const ionA = 0.12 + 0.45 * smooth(0, 0.3, heat);
    // Dust tail: broad, warm, curving gently behind the motion — built from soft puffs.
    const N = 46;
    for (let i = N; i >= 1; i--) {
      const u = i / N;
      const along = u * len;
      const bend = -u * u * len * 0.28;
      const x = p.x + away.x * along + tan.x * bend;
      const y = p.y + away.y * along + tan.y * bend;
      const r = wd * (0.7 + u * 1.5);
      ctx.globalAlpha = dustA * Math.pow(1 - u, 1.3);
      ctx.drawImage(softDot('244,232,208', 0.15), x - r, y - r, r * 2, r * 2);
    }
    // Ion (gas) tail: straight, narrow, icy blue, exactly away from the Sun.
    for (let i = N; i >= 1; i--) {
      const u = i / N;
      const along = u * len * 1.1;
      const x = p.x + away.x * along;
      const y = p.y + away.y * along;
      const r = rN * (0.55 + u * 0.35);
      ctx.globalAlpha = ionA * Math.pow(1 - u, 1.1);
      ctx.drawImage(softDot('196,225,250', 0.2), x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    const rnd = mulberry32(404);
    for (let i = 0; i < 70; i++) {
      const speed = 0.5 + rnd() * 0.8;
      const ph = rnd();
      const lat = (rnd() - 0.5) * 2;
      const u = still ? ph : (ph + (now / 2600) * speed) % 1;
      const along = u * len * 1.05;
      const bend = -u * u * len * 0.28;
      const x = p.x + away.x * along + tan.x * bend + nx * lat * wd * (0.4 + u * 1.2);
      const y = p.y + away.y * along + tan.y * bend + ny * lat * wd * (0.4 + u * 1.2);
      const al = (1 - u) * 0.7 * smooth(0.05, 0.4, heat);
      if (al < 0.02) continue;
      ctx.globalAlpha = al;
      const r = S * (0.003 + rnd() * 0.004);
      ctx.drawImage(softDot(rnd() > 0.5 ? '244,232,208' : '196,225,250'), x - r * 2, y - r * 2, r * 4, r * 4);
    }
    ctx.globalAlpha = 1;
  }
  // Coma: the fuzzy head; green when the carbon gas glows in sunlight.
  if (comaAmt > 0.01) {
    const coma = rN * (1.4 + heat * 2.2) * (0.4 + 0.6 * comaAmt);
    const cr = Math.round(lerp(214, 120, green));
    const cgc = Math.round(lerp(234, 240, green));
    const cb = Math.round(lerp(250, 150, green));
    const cg = ctx.createRadialGradient(p.x, p.y, rN * 0.5, p.x, p.y, coma);
    cg.addColorStop(0, `rgba(${cr},${cgc},${cb},${(0.25 + heat * 0.5) * comaAmt})`);
    cg.addColorStop(0.55, `rgba(${cr},${cgc},${cb},${(0.12 + heat * 0.25) * comaAmt})`);
    cg.addColorStop(1, `rgba(${cr},${cgc},${cb},0)`);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, coma, 0, TAU);
    ctx.fill();
  }
  drawNucleus(ctx, p.x, p.y, rN, heat);
}

/** Comet path position per stage: far → nearer (coma) → same (why green) → nearest (tails). */
const COMET_T = [0, 0.45, 0.45, 1];
export const COMET_STAGES = 4;
export const COMET_MS = [0, 1500, 1200, 1700];

export function cometState(w: number, h: number, stage: number, prevStage: number, prog: number) {
  const f = easeInOut(prog);
  const t = lerp(COMET_T[prevStage] ?? 0, COMET_T[stage] ?? 1, f);
  const L = cometLayout(w, h);
  const p = L.at(t);
  const dx = p.x - L.sun.x;
  const dy = p.y - L.sun.y;
  const dl = Math.hypot(dx, dy) || 1;
  const tail = stage >= 3 ? (prevStage < 3 ? f : 1) : 0;
  const coma = stage >= 1 ? (prevStage < 1 ? f : 1) : 0;
  const green = stage >= 2 ? (prevStage < 2 ? f : 1) : stage >= 1 ? 0.55 * coma : 0;
  return { L, t, p, away: { x: dx / dl, y: dy / dl }, tan: L.tangent(t), len: L.S * 0.5 * tail, tail, coma, green };
}

export function drawComet(v: View) {
  const { ctx, w, h, S, now } = v;
  const a = v.c.comet;
  const L = cometLayout(w, h);
  background(v);
  drawSun(v, L.sun);

  // The path, faint and dashed, so the class sees where the comet will go.
  ctx.save();
  ctx.setLineDash([S * 0.012, S * 0.018]);
  ctx.strokeStyle = 'rgba(196,217,239,0.22)';
  ctx.lineWidth = Math.max(2, S * 0.004);
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const q = L.at(i / 40);
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  }
  ctx.stroke();
  ctx.restore();

  const stage = a.stage;
  const prog = a.progress();
  const st = cometState(w, h, stage, a.prevStage, prog);
  const rN = L.nucleusR;
  const pulse = stage === 2 ? 1 + 0.12 * Math.sin(now / 260) * smooth(0.2, 0.6, a.prevStage === 2 ? 1 : prog) : 1;
  drawCometBody(v, st.p, st.away, st.tan, st.len, st.t, rN, st.green, st.coma * pulse);
  // glow-stick sparkles while we talk about the green
  if (stage === 2) {
    const sp = a.prevStage === 2 ? 1 : prog;
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU + now / 1500;
      const rr = rN * (2.2 + 0.4 * Math.sin(now / 300 + i));
      const r = S * 0.012 * (0.6 + 0.4 * Math.sin(now / 200 + i * 2));
      ctx.globalAlpha = smooth(0, 0.5, sp) * 0.9;
      ctx.drawImage(softDot('150,255,170', 0.3), st.p.x + Math.cos(ang) * rr - r, st.p.y + Math.sin(ang) * rr - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  // Labels: one new part per press; earlier ones stay, dimmed.
  const pIn = (s: number) => (stage > s ? 1 : stage === s ? (a.prevStage === s ? 1 : prog) : 0);
  const dim = (s: number) => (stage === s ? 1 : 0.75);
  const coma = rN * (1.4 + st.t * 2.2);
  tag(v, 'a giant dirty snowball of ice, dust and rock', w * 0.42, h * 0.88, { head: 'NUCLEUS:', to: [{ x: st.p.x, y: st.p.y, r: rN }], p: stage === 0 ? smooth(0, 1, (now - v.c.beatEnteredAt) / 900) : 1, alpha: dim(0), maxW: w * 0.42 });
  if (stage >= 1) tag(v, 'the fuzzy head. The Sun melts the ice into gas.', w * 0.57, h * 0.13, { head: 'COMA:', to: [{ x: st.p.x, y: st.p.y - coma * 0.6, r: 0 }], p: pIn(1), alpha: dim(1), maxW: w * 0.36 });
  if (stage >= 2) tag(v, 'A gas with carbon in it glows green in sunlight — like a glow stick!', w * 0.66, h * 0.72, { head: 'Why GREEN?', to: [{ x: st.p.x, y: st.p.y, r: coma * 0.7 }], p: pIn(2), alpha: dim(2), maxW: w * 0.3 });
  if (stage >= 3) {
    const dust = { x: st.p.x + st.away.x * st.len * 0.55 + st.tan.x * -0.3 * 0.3 * st.len, y: st.p.y + st.away.y * st.len * 0.55 + st.tan.y * -0.3 * 0.3 * st.len };
    const gas = { x: st.p.x + st.away.x * st.len * 0.8, y: st.p.y + st.away.y * st.len * 0.8 };
    tag(v, 'curvy and dusty', w * 0.2, h * 0.62, { head: 'DUST TAIL:', to: [{ x: dust.x, y: dust.y + S * 0.03, r: 0 }], p: pIn(3), maxW: w * 0.3 });
    tag(v, 'always points AWAY from the Sun', w * 0.2, h * 0.17, { head: 'GAS TAIL:', to: [{ x: gas.x, y: gas.y, r: 0 }], p: pIn(3), maxW: w * 0.34 });
  }
  chapterTitle(v, 'A COMET');
}

/* ------------------------------------------------------------------ */
/* Space cloud — Make a Baby Star                                       */
/* ------------------------------------------------------------------ */

interface CloudParticle {
  hx: number;
  hy: number;
  r: number;
  col: string;
  a: number;
  weight: number;
  ph: number;
}
const CLOUD_COLS = ['186,166,225', '132,126,214', '229,150,140', '133,196,216', '214,140,190', '244,200,160'];
let cloud: CloudParticle[] | null = null;
function cloudParticles(): CloudParticle[] {
  if (cloud) return cloud;
  const rnd = mulberry32(5150);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const blobs = [
    [0, 0, 0.55, 0.42],
    [-0.55, -0.15, 0.4, 0.35],
    [0.6, 0.12, 0.42, 0.36],
    [-0.2, 0.35, 0.5, 0.25],
    [0.25, -0.38, 0.45, 0.25],
  ];
  const out: CloudParticle[] = [];
  for (let i = 0; i < 1300; i++) {
    const b = blobs[Math.floor(rnd() * blobs.length)];
    const hx = b[0] + gauss() * b[2];
    const hy = b[1] + gauss() * b[3];
    const big = rnd() < 0.035;
    const d = Math.hypot(hx * 0.8, hy);
    out.push({
      hx,
      hy,
      r: big ? 0.018 + rnd() * 0.02 : 0.0022 + rnd() * 0.0045,
      col: CLOUD_COLS[Math.floor(rnd() * CLOUD_COLS.length)],
      a: big ? 0.22 + rnd() * 0.15 : 0.5 + rnd() * 0.5,
      weight: 1 - smooth(0.3, 0.6, d),
      ph: rnd() * TAU,
    });
  }
  cloud = out;
  return out;
}

const hazeCache = new Map<string, HTMLCanvasElement>();
function cloudHaze(w: number, h: number): HTMLCanvasElement {
  const key = `${Math.round(w)}x${Math.round(h)}`;
  const hit = hazeCache.get(key);
  if (hit) return hit;
  const sc = 0.5;
  const c = makeCanvas(Math.max(8, Math.round(w * sc)), Math.max(8, Math.round(h * sc)));
  const ctx = c.getContext('2d')!;
  ctx.scale(sc, sc);
  const S = Math.min(w, h);
  const rnd = mulberry32(77);
  const cols = ['132,126,214', '186,166,225', '229,150,140', '133,196,216', '200,130,180'];
  for (let i = 0; i < 26; i++) {
    const x = w * 0.5 + (rnd() - 0.5) * w * 0.95;
    const y = h * 0.5 + (rnd() - 0.5) * h * 0.75;
    const r = S * (0.15 + rnd() * 0.3);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = cols[i % cols.length];
    g.addColorStop(0, `rgba(${col},${0.2 + rnd() * 0.12})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  hazeCache.set(key, c);
  return c;
}

export const IGNITE_MS = 1800;
export function nebulaCentre(w: number, h: number) {
  return { x: w * 0.5, y: h * 0.5 };
}

export function drawNebula(v: View) {
  const { ctx, w, h, S, now, still } = v;
  const a = v.c.nebula;
  background(v);
  ctx.drawImage(cloudHaze(w, h), 0, 0, w, h);
  const C = nebulaCentre(w, h);
  const s = Math.min(2, a.position(easeInOut)); // 0 diffuse, 1 gathering, 2 dense
  const k = s <= 1 ? lerp(1, 0.5, s) : lerp(0.5, 0.1, s - 1);
  const swirl = (1 - k) * 0.9;
  const sx = w * 0.5;
  const sy = h * 0.42;
  for (const p of cloudParticles()) {
    const kk = lerp(1, k, p.weight);
    const ang = swirl * p.weight;
    const ox = p.hx * sx;
    const oy = p.hy * sy;
    const rx = ox * Math.cos(ang) - oy * Math.sin(ang);
    const ry = ox * Math.sin(ang) + oy * Math.cos(ang);
    const drift = still ? 0 : Math.sin(now / 2200 + p.ph) * S * 0.004;
    const x = C.x + rx * kk + drift;
    const y = C.y + ry * kk + drift * 0.6;
    const r = p.r * S * (1 + (1 - kk) * 0.25);
    ctx.globalAlpha = Math.min(1, p.a * (1 + (1 - kk) * 0.8));
    ctx.drawImage(softDot(p.col), x - r * 2, y - r * 2, r * 4, r * 4);
  }
  ctx.globalAlpha = 1;

  // Dense, warm clump (not yet a star).
  const dense = smooth(0.6, 2, s);
  if (dense > 0) {
    const R = S * lerp(0.24, 0.12, dense);
    const g = ctx.createRadialGradient(C.x, C.y, 0, C.x, C.y, R);
    g.addColorStop(0, `rgba(255,214,160,${0.55 * dense})`);
    g.addColorStop(0.5, `rgba(233,160,120,${0.28 * dense})`);
    g.addColorStop(1, 'rgba(233,160,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(C.x, C.y, R, 0, TAU);
    ctx.fill();
  }

  // Ignition: a new keypress, soft bloom ~1.8 s, then a steady star. No flash.
  if (a.stage >= 3) {
    const q = a.stage === 3 && a.prevStage === 2 ? a.progress() : 1;
    const e = easeOut(q);
    const halo = S * lerp(0.05, 0.36, e);
    const ha = lerp(0.5, 0.22, e);
    const hg = ctx.createRadialGradient(C.x, C.y, 0, C.x, C.y, halo);
    hg.addColorStop(0, `rgba(255,244,200,${ha})`);
    hg.addColorStop(0.4, `rgba(255,214,150,${ha * 0.5})`);
    hg.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(C.x, C.y, halo, 0, TAU);
    ctx.fill();
    const core = S * 0.04 * easeOutBack(clamp(q / 0.6));
    const tw = still ? 1 : 1 + Math.sin(now / 500) * 0.04;
    ctx.save();
    ctx.translate(C.x, C.y);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      const L = core * 2.6 * tw;
      const sg = ctx.createLinearGradient(0, 0, L, 0);
      sg.addColorStop(0, `rgba(255,248,220,${0.5 * e})`);
      sg.addColorStop(1, 'rgba(255,248,220,0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = Math.max(2, core * 0.22);
      ctx.beginPath();
      ctx.moveTo(core * 0.4, 0);
      ctx.lineTo(L, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.drawImage(softDot('255,250,232', 0.5), C.x - core * 1.6, C.y - core * 1.6, core * 3.2, core * 3.2);
  }

  chapterTitle(v, 'A SPACE CLOUD');
}

/* ------------------------------------------------------------------ */
/* Galaxy — MORE STARS!                                                 */
/* ------------------------------------------------------------------ */

/** Rendered counts per stage (deliberately not real galaxy populations). */
export const GALAXY_COUNTS = [1, 10, 100, 1000, 4200];
export const GALAXY_STEP_MS = 900;
export const GALAXY_PULLBACK_MS = 2200;
/** After the zoom-out, three STIR! presses wind the round star cloud into a spiral. */
export const GALAXY_STIRS = 3;
export const GALAXY_STAGES = 4 + GALAXY_STIRS;
export const GALAXY_STIR_MS = 1900;
const STIR_SPIN = 1.6;

/** Per-star scramble so the cloud starts round and stirring winds the arms in. */
const scramble = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return (x - Math.floor(x) - 0.5) * TAU;
};

interface GStar {
  sx: number;
  sy: number;
  gx: number;
  gy: number;
  col: string;
  delay: number;
  tw: number;
}
let gstars: GStar[] | null = null;
function galaxyStars(): GStar[] {
  if (gstars) return gstars;
  const rnd = mulberry32(2024);
  const cols = ['255,244,179', '244,232,208', '196,217,239', '255,214,170'];
  const out: GStar[] = [];
  const N = GALAXY_COUNTS[4];
  for (let i = 0; i < N; i++) {
    // Scatter position (normalised to the screen; later groups spread wider).
    let sx: number;
    let sy: number;
    if (i === 0) {
      sx = 0;
      sy = 0;
    } else if (i < 10) {
      // ten clearly separate stars around the first
      const a = (i / 9) * TAU + rnd() * 0.4;
      const r = 0.22 + rnd() * 0.18;
      sx = Math.cos(a) * r * 1.5;
      sy = Math.sin(a) * r;
    } else if (i < 1000) {
      sx = (rnd() - 0.5) * 1.9;
      sy = (rnd() - 0.5) * 1.8;
    } else {
      // arrive from beyond the edges during the pull-back
      const a = rnd() * TAU;
      const r = 0.7 + rnd() * 1.6;
      sx = Math.cos(a) * r * 1.4;
      sy = Math.sin(a) * r;
    }
    // Spiral position: bright bulge + two arms + thin disc.
    let gx: number;
    let gy: number;
    const kind = rnd();
    if (i === 0 || kind < 0.18) {
      const r = Math.abs((rnd() + rnd() + rnd() - 1.5) / 1.5) * 0.16;
      const a = rnd() * TAU;
      gx = Math.cos(a) * r;
      gy = Math.sin(a) * r;
    } else if (kind < 0.88) {
      const arm = rnd() < 0.5 ? 0 : Math.PI;
      const t = Math.pow(rnd(), 0.8);
      const ang = arm + t * 1.7 * Math.PI;
      const r = 0.1 + t * 0.9;
      const j = (rnd() - 0.5) * 0.18 * (0.4 + t);
      gx = Math.cos(ang) * r + j;
      gy = Math.sin(ang) * r + (rnd() - 0.5) * 0.18 * (0.4 + t);
    } else {
      const a = rnd() * TAU;
      const r = Math.sqrt(rnd()) * 1.0;
      gx = Math.cos(a) * r;
      gy = Math.sin(a) * r;
    }
    out.push({ sx, sy, gx, gy, col: cols[Math.floor(rnd() * cols.length)], delay: rnd() * 0.55, tw: rnd() * TAU });
  }
  gstars = out;
  return out;
}

function groupOf(i: number) {
  return i === 0 ? 0 : i < 10 ? 1 : i < 100 ? 2 : i < 1000 ? 3 : 4;
}

export function drawGalaxy(v: View) {
  const { ctx, w, h, S, now, still } = v;
  const a = v.c.galaxy;
  background(v);
  const stage = a.stage;
  const prog = a.progress();
  const pb = stage >= 4 ? easeInOut(a.prevStage === 3 && stage === 4 ? prog : 1) : 0;
  // stirring: 0 = a round cloud of stars, 1 = the finished spiral
  const stirsDone = Math.max(0, stage - 4);
  const stirNow = stage > 4 && a.prevStage === stage - 1 ? easeInOut(prog) : 1;
  const form = stage > 4 ? (stirsDone - 1 + stirNow) / GALAXY_STIRS : 0;
  const spin = stage > 4 ? -(stirsDone - 1 + (stage > 4 && a.prevStage === stage - 1 ? easeOut(prog) : 1)) * STIR_SPIN : 0;
  const unwind = 1 - easeInOut(clamp(form));
  const cx = w * 0.5;
  const cy = h * 0.5;
  const span = { x: w * 0.5, y: h * 0.5 };
  const Rg = S * 0.48;
  const tilt = -0.35;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  // Diffuse glow of the galaxy body during the pull-back.
  if (pb > 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(1, 0.52);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Rg * 1.05);
    g.addColorStop(0, `rgba(255,236,190,${0.55 * pb})`);
    g.addColorStop(0.18, `rgba(240,214,190,${0.25 * pb})`);
    g.addColorStop(0.6, `rgba(170,170,225,${0.1 * pb})`);
    g.addColorStop(1, 'rgba(170,170,225,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, Rg * 1.05, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  const stars = galaxyStars();
  for (let i = 0; i < stars.length; i++) {
    const g = groupOf(i);
    if (g > stage) break;
    const st = stars[i];
    // bloom-in for the newest group, staggered across the step
    let al = 1;
    if (g === stage && g > 0 && a.prevStage === stage - 1) {
      const q = g === 4 ? prog : clamp((prog - st.delay) / 0.4);
      al = g === 4 ? smooth(0, 0.7, prog) : easeOut(q);
      if (al <= 0) continue;
    }
    const scx = cx + st.sx * span.x;
    const scy = cy + st.sy * span.y;
    const gr = Math.hypot(st.gx, st.gy);
    const ga = Math.atan2(st.gy, st.gx) + scramble(i) * unwind + spin * (1.25 - 0.5 * Math.min(1, gr));
    const gxr = Math.cos(ga) * gr * Rg;
    const gyr = Math.sin(ga) * gr * Rg * 0.52;
    const gx = cx + gxr * cosT - gyr * sinT;
    const gy = cy + gxr * sinT + gyr * cosT;
    const x = lerp(scx, gx, pb);
    const y = lerp(scy, gy, pb);
    const base = g === 0 ? 0.03 : g === 1 ? 0.0095 : g === 2 ? 0.0055 : g === 3 ? 0.0034 : 0.0024;
    const shrink = lerp(1, g === 0 ? 0.22 : g === 1 ? 0.4 : 0.7, pb);
    const twk = still ? 1 : 0.85 + 0.15 * Math.sin(now / 700 + st.tw);
    const r = S * base * shrink;
    ctx.globalAlpha = al * twk;
    if (g === 0) {
      ctx.drawImage(softDot('255,246,200', 0.55), x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
    } else if (r > S * 0.004) {
      ctx.drawImage(softDot(st.col, 0.4), x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
    } else {
      ctx.fillStyle = `rgb(${st.col})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.9, r * 0.85), 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // The very first star gets a gentle halo so it reads from the back of the room.
  if (pb < 1) {
    const r0 = S * 0.11 * (1 - pb);
    const g0 = ctx.createRadialGradient(cx, cy, 0, cx, cy, r0);
    g0.addColorStop(0, 'rgba(255,236,170,0.4)');
    g0.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = g0;
    ctx.beginPath();
    ctx.arc(cx, cy, r0, 0, TAU);
    ctx.fill();
  }

  // STIR! prompt with swirling arrows while each stir plays
  if (stage > 4 && a.prevStage === stage - 1 && prog < 1) {
    const al = smooth(0, 0.12, prog) * (1 - smooth(0.75, 1, prog));
    ctx.save();
    ctx.globalAlpha = al;
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(1, 0.52);
    ctx.strokeStyle = '#FFD37A';
    ctx.lineWidth = Math.max(3, S * 0.007);
    ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      const a0 = -prog * 4 + k * Math.PI;
      const R = Rg * 1.12;
      ctx.beginPath();
      ctx.arc(0, 0, R, a0, a0 - 1.3, true);
      ctx.stroke();
      const ex = Math.cos(a0 - 1.3) * R;
      const ey = Math.sin(a0 - 1.3) * R;
      const tx = Math.sin(a0 - 1.3);
      const ty = -Math.cos(a0 - 1.3);
      const L = S * 0.045;
      ctx.beginPath();
      ctx.moveTo(ex + (-tx * 0.2 + Math.cos(a0 - 1.3)) * L * 0.6 - tx * L * 0.6, ey + (-ty * 0.2 + Math.sin(a0 - 1.3)) * L * 0.6 - ty * L * 0.6);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex - Math.cos(a0 - 1.3) * L * 0.6 - tx * L * 0.6, ey - Math.sin(a0 - 1.3) * L * 0.6 - ty * L * 0.6);
      ctx.stroke();
    }
    ctx.restore();
    title(v, 'STIR!', cx, h * 0.1, 'center', 1.3, al);
  }
  if (stage === GALAXY_STAGES && !a.isBusy()) {
    title(v, 'A GALAXY!', cx, h * 0.1, 'center', 1.1, clamp((now - a.stageStart - GALAXY_STIR_MS) / 600));
  }
  chapterTitle(v, 'MORE STARS!');
}

/* ------------------------------------------------------------------ */
/* Space Camera — Collect the Light                                     */
/* ------------------------------------------------------------------ */

const imgCache = new Map<string, HTMLImageElement>();
function loadImg(src: string): HTMLImageElement {
  let im = imgCache.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    imgCache.set(src, im);
  }
  return im;
}
const srcOf = (p: ResolvedPhoto | undefined) => (p ? p.src ?? placeholderFor(p) : null);

let grain: HTMLCanvasElement | null = null;
function grainTile(): HTMLCanvasElement {
  if (grain) return grain;
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  const rnd = mulberry32(99);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.pow(rnd(), 3) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grain = c;
  return c;
}

/** Pretend frames: display-level brightness + grain only. No invented features. */
const PRETEND = [
  { bright: 0, grain: 0.35 },
  { bright: 0.3, grain: 0.55 },
  { bright: 0.68, grain: 0.22 },
  { bright: 1, grain: 0 },
];

export function cameraBox(w: number, h: number, aspect: number) {
  const maxW = w * 0.74;
  const maxH = h * 0.64;
  let bw = maxW;
  let bh = bw / aspect;
  if (bh > maxH) {
    bh = maxH;
    bw = bh * aspect;
  }
  return { x: (w - bw) / 2, y: h * 0.47 - bh / 2, w: bw, h: bh };
}

function drawCameraFrame(v: View, k: number, box: { x: number; y: number; w: number; h: number }, alpha: number) {
  const { ctx } = v;
  if (alpha <= 0) return;
  const mode = cameraMode();
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.fillStyle = '#05070A';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  let src: string | null = null;
  let bright = 1;
  let gr = 0;
  if (mode === 'partial') {
    if (k === 1) src = srcOf(photoById('exposure-single'));
    else if (k >= 2) src = srcOf(photoById('exposure-final'));
    if (k === 2) bright = PRETEND[2].bright;
    gr = k === 0 || k === 2 ? PRETEND[k].grain : 0;
  } else if (mode === 'matched') {
    if (k === 1) src = srcOf(photoById('exposure-single'));
    else if (k === 2) src = srcOf(photoById('exposure-stack'));
    else if (k >= 3) src = srcOf(photoById('exposure-final'));
    gr = k === 0 ? PRETEND[0].grain : 0;
  } else {
    src = k === 0 ? null : srcOf(cameraFinalPhoto());
    bright = PRETEND[k].bright;
    gr = PRETEND[k].grain;
  }
  if (src) {
    const im = loadImg(src);
    if (im.complete && im.naturalWidth) {
      const ar = im.naturalWidth / im.naturalHeight;
      let dw = box.w;
      let dh = dw / ar;
      if (dh > box.h) {
        dh = box.h;
        dw = dh * ar;
      }
      const s = v.c.settings;
      const f: string[] = [];
      if (bright !== 1) f.push(`brightness(${bright})`);
      if (s.photoBrightness !== 1) f.push(`brightness(${s.photoBrightness})`);
      if (s.photoContrast !== 1) f.push(`contrast(${s.photoContrast})`);
      ctx.filter = f.length ? f.join(' ') : 'none';
      ctx.drawImage(im, box.x + (box.w - dw) / 2, box.y + (box.h - dh) / 2, dw, dh);
      ctx.filter = 'none';
    }
  }
  if (gr > 0) {
    ctx.globalAlpha *= gr;
    ctx.globalCompositeOperation = 'screen';
    const t = grainTile();
    const sc = Math.max(1, v.S / 540);
    for (let y = box.y; y < box.y + box.h; y += 256 * sc) for (let x = box.x; x < box.x + box.w; x += 256 * sc) ctx.drawImage(t, x, y, 256 * sc, 256 * sc);
  }
  ctx.restore();
}

export function drawCamera(v: View) {
  const { ctx, w, h, S } = v;
  const a = v.c.camera;
  ctx.fillStyle = '#07090D';
  ctx.fillRect(0, 0, w, h);
  const fin = srcOf(cameraFinalPhoto());
  const im = fin ? loadImg(fin) : null;
  const aspect = im && im.naturalWidth ? im.naturalWidth / im.naturalHeight : 1.5;
  const box = cameraBox(w, h, aspect);
  const k = Math.min(3, a.stage);
  drawCameraFrame(v, k, box, 1);
  if (a.exposing) drawCameraFrame(v, Math.min(3, k + 1), box, a.progress());
  // frame
  ctx.strokeStyle = 'rgba(244,232,208,0.4)';
  ctx.lineWidth = Math.max(2, S * 0.004);
  ctx.strokeRect(box.x - S * 0.006, box.y - S * 0.006, box.w + S * 0.012, box.h + S * 0.012);
  // gentle exposure bar (no text)
  const bw = Math.min(w * 0.34, S * 0.5);
  const bx = (w - bw) / 2;
  const by = box.y + box.h + S * 0.05;
  const bh = Math.max(6, S * 0.014);
  ctx.fillStyle = 'rgba(244,232,208,0.16)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, bh / 2);
  ctx.fill();
  const fillW = a.exposing ? bw * a.progress() : 0;
  if (fillW > 0) {
    ctx.fillStyle = PAL.amber;
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(bh, fillW), bh, bh / 2);
    ctx.fill();
  }
  // completed-exposure pips
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < a.stage ? PAL.amber : 'rgba(244,232,208,0.25)';
    ctx.beginPath();
    ctx.arc(w / 2 + (i - 1) * S * 0.035, by + bh + S * 0.035, S * 0.009, 0, TAU);
    ctx.fill();
  }
  // honest labelling
  const mode = cameraMode();
  if (mode === 'pretend' || (mode === 'partial' && k === 2)) smallLabel(v, mode === 'partial' ? 'Many pictures together — illustration' : 'Pretend exposure — illustration', box.x + box.w, box.y - S * 0.04, 'right');
  else if (k > 0) {
    const p = photoById(k === 1 ? 'exposure-single' : k === 2 ? 'exposure-stack' : 'exposure-final');
    if (p?.title) smallLabel(v, p.title, box.x + box.w, box.y - S * 0.04, 'right');
  }
  chapterTitle(v, 'SPACE CAMERA');
  void EXPOSURE_MS;
}

/* ------------------------------------------------------------------ */
/* Finale: back at school, recap icons, then the photo collage          */
/* ------------------------------------------------------------------ */

export function drawCollageBackdrop(v: View) {
  background(v);
  title(v, 'Official Space Explorers!', v.w * 0.5, v.h * 0.09, 'center', 0.95, 1);
}

import { softDot } from './expedition';
import { clamp, easeInOut, lerp, mulberry32 } from './rng';
import { background, FONT, type View } from './scenes';
import { GOLD, smooth, stepHeading, tag } from './tags';

/**
 * N06 "What is a nebula?" — a short picture explainer right before the naming game.
 * 0 the word · 1 = a cloud in space · 2 GIANT (our whole solar system < a dot) ·
 * 3 why it glows (stars inside light it up) · 4 two kinds: star nursery / star leftovers.
 */
export const NEBULA_WHAT_STAGES = 4;
export const NEBULA_WHAT_MS = [0, 1300, 1700, 2200, 1500];

const TAU = Math.PI * 2;
const COLS = ['236,120,170', '150,130,230', '110,190,235', '245,170,120', '200,120,210'];

interface Puff {
  x: number;
  y: number;
  r: number;
  col: string;
  a: number;
}
let puffs: Puff[] | null = null;
function nebulaPuffs(): Puff[] {
  if (puffs) return puffs;
  const rnd = mulberry32(7171);
  const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const lobes = [
    [0, 0, 0.6],
    [-0.45, -0.2, 0.42],
    [0.5, 0.15, 0.45],
    [0.1, -0.45, 0.35],
    [-0.2, 0.45, 0.38],
  ];
  const out: Puff[] = [];
  for (let i = 0; i < 190; i++) {
    const l = lobes[i % lobes.length];
    out.push({ x: l[0] + g() * l[2], y: (l[1] + g() * l[2]) * 0.75, r: 0.12 + rnd() * 0.22, col: COLS[Math.floor(rnd() * COLS.length)], a: 0.12 + rnd() * 0.16 });
  }
  puffs = out;
  return out;
}

function drawNebulaBlob(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, lit: number) {
  for (const p of nebulaPuffs()) {
    const r = p.r * R;
    const x = cx + p.x * R;
    const y = cy + p.y * R;
    // unlit: dull grey-blue gas; lit: its own colour
    ctx.globalAlpha = p.a * (0.45 + 0.55 * lit);
    ctx.drawImage(softDot(lit > 0.5 ? p.col : '70,78,100', 0.1), x - r, y - r, r * 2, r * 2);
    if (lit > 0 && lit < 1) {
      ctx.globalAlpha = p.a * lit;
      ctx.drawImage(softDot(p.col, 0.1), x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
}

/** Cartoon sky cloud (the kind we see from the playground). */
function skyCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, a: number) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= a;
  // blue sky disc
  const g = ctx.createRadialGradient(cx, cy - s * 0.2, s * 0.2, cx, cy, s * 1.2);
  g.addColorStop(0, '#8EC9F2');
  g.addColorStop(1, '#4D8FD1');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 1.15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  for (const [dx, dy, r] of [
    [-0.45, 0.12, 0.38],
    [0, -0.12, 0.5],
    [0.45, 0.08, 0.4],
    [0.2, 0.25, 0.35],
    [-0.2, 0.28, 0.33],
  ]) {
    ctx.beginPath();
    ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function starGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, col = '255,250,230') {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.drawImage(softDot(col, 0.35), x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  ctx.fillStyle = '#FFFBEA';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.3;
    ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawNebulaWhat(v: View) {
  const { ctx, w, h, S, now } = v;
  const a = v.c.nebulaWhat;
  background(v);
  const st = a.stage;
  const prog = a.progress();
  const fresh = a.prevStage === st - 1;
  const p = fresh ? prog : 1;
  const f = easeInOut(p);
  const sinceEnter = clamp((now - v.c.beatEnteredAt) / 800);

  // blob placement per stage
  const place = (s: number) =>
    s === 0
      ? { x: w * 0.5, y: h * 0.58, R: S * 0.34, lit: 0.55 }
      : s === 1
        ? { x: w * 0.7, y: h * 0.55, R: S * 0.3, lit: 1 }
        : s === 2
          ? { x: w * 0.5, y: h * 0.55, R: S * 0.62, lit: 1 }
          : s === 3
            ? { x: w * 0.5, y: h * 0.56, R: S * 0.42, lit: 1 }
            : { x: w * 0.27, y: h * 0.58, R: S * 0.26, lit: 1 };
  const A = place(fresh ? st - 1 : st);
  const B = place(st);
  const cx = lerp(A.x, B.x, f);
  const cy = lerp(A.y, B.y, f);
  const R = lerp(A.R, B.R, f);
  // step 3: the cloud starts dark, then stars switch on inside and it glows
  const glowOn = st === 3 ? smooth(0.35, 0.9, p) : 1;
  const lit = st === 3 ? glowOn : lerp(A.lit, B.lit, f);
  drawNebulaBlob(ctx, cx, cy, R, lit);

  if (st === 0) {
    stepHeading(v, 'NEBULA', h * 0.3, sinceEnter, 1.9);
    ctx.save();
    ctx.globalAlpha *= smooth(0.3, 1, sinceEnter);
    ctx.font = `800 ${Math.round(clamp(S * 0.045, 22, 60))}px ${FONT}`;
    ctx.fillStyle = '#F4E8D0';
    ctx.textAlign = 'center';
    ctx.fillText('Say it: NEB – yuh – luh!', w / 2, h * 0.43);
    ctx.restore();
  }
  if (st === 1) {
    skyCloud(ctx, w * 0.27, h * 0.55, S * 0.2, smooth(0, 0.5, p));
    stepHeading(v, '=', h * 0.55, smooth(0.2, 0.6, p), 1.6);
    stepHeading(v, 'A nebula is a CLOUD in space!', h * 0.13, p, 0.85);
    tag(v, 'made of gas and dust', w * 0.7, h * 0.88, { p: smooth(0.4, 1, p), maxW: w * 0.4 });
    tag(v, 'a cloud in our sky', w * 0.27, h * 0.88, { p: smooth(0.4, 1, p), maxW: w * 0.3 });
  }
  if (st === 2) {
    const dx = cx + R * 0.18;
    const dy = cy - R * 0.08;
    const ring = smooth(0.5, 0.8, p);
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = ring;
    ctx.beginPath();
    ctx.arc(dx, dy, Math.max(1.5, S * 0.0025), 0, TAU);
    ctx.fill();
    ctx.globalAlpha = ring;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(2.5, S * 0.004);
    ctx.setLineDash([S * 0.008, S * 0.008]);
    ctx.beginPath();
    ctx.arc(dx, dy, S * 0.03 * (1 + 0.08 * Math.sin(now / 250)), 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    stepHeading(v, 'GIANT!', h * 0.13, p, 1.2);
    tag(v, 'Our Sun and ALL its planets would be smaller than this tiny dot!', w * 0.78, h * 0.78, { p: smooth(0.55, 1, p), to: [{ x: dx, y: dy, r: S * 0.032 }], maxW: w * 0.3 });
  }
  if (st === 3) {
    const stars: [number, number, number][] = [
      [-0.1, 0.05, 1],
      [0.18, -0.12, 0.75],
      [0.05, 0.22, 0.65],
    ];
    stars.forEach(([sx, sy, sc], i) => {
      const on = smooth(0.15 + i * 0.1, 0.35 + i * 0.1, p);
      starGlyph(ctx, cx + sx * R, cy + sy * R, S * 0.03 * sc * (1 + 0.06 * Math.sin(now / 300 + i)), on);
    });
    stepHeading(v, 'Why does it glow?', h * 0.12, p, 0.95);
    tag(v, 'Hot stars inside light it up — like a flashlight in fog!', w * 0.5, h * 0.9, { p: smooth(0.5, 1, p), maxW: w * 0.6 });
  }
  if (st === 4) {
    // nursery: baby stars twinkling inside the cloud on the left
    for (let i = 0; i < 6; i++) {
      const ang = i * 1.7;
      const rr = R * (0.12 + (i % 3) * 0.14);
      starGlyph(ctx, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.7, S * 0.013 * (0.8 + 0.3 * Math.sin(now / 260 + i * 2)), smooth(0.2 + i * 0.05, 0.5 + i * 0.05, p));
    }
    // leftovers: a star went BOOM — an expanding shell with wisps, on the right
    const bx = w * 0.73;
    const by = h * 0.58;
    const br = S * 0.24 * (0.25 + 0.75 * easeInOut(smooth(0.2, 1, p)));
    const rnd = mulberry32(31337);
    for (let i = 0; i < 90; i++) {
      const ang = rnd() * TAU;
      const rr = br * (0.85 + rnd() * 0.25);
      const r = S * (0.02 + rnd() * 0.035);
      ctx.globalAlpha = smooth(0.15, 0.5, p) * (0.12 + rnd() * 0.18);
      ctx.drawImage(softDot(rnd() > 0.5 ? '245,170,110' : '120,200,240', 0.1), bx + Math.cos(ang) * rr - r, by + Math.sin(ang) * rr - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    const flash = smooth(0.1, 0.25, p) * (1 - smooth(0.25, 0.7, p));
    starGlyph(ctx, bx, by, S * 0.06 * (1 + flash), Math.max(flash, 0.35), '255,230,170');
    stepHeading(v, 'Two kinds of nebula', h * 0.12, p, 0.9);
    tag(v, 'new stars are born', cx, h * 0.9, { head: 'Star nursery:', p: smooth(0.3, 0.8, p), maxW: w * 0.42 });
    tag(v, 'a big star went BOOM!', bx, h * 0.9, { head: 'Star leftovers:', p: smooth(0.5, 1, p), maxW: w * 0.42 });
  }
}

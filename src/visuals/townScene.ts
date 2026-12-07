import { drawEarth, drawIcon } from './art';
import { softDot } from './expedition';
import { clamp, easeInOut, lerp, mulberry32 } from './rng';
import { background, FONT, type View } from './scenes';
import { CREAM, GOLD, smooth, tag } from './tags';

/**
 * G05 "A galaxy is like a town": a night-time side view that zooms out.
 * 0 our house = Earth · 1 our street = the Sun and its planets ·
 * 2 our whole town = our galaxy (every lit window is like a star) ·
 * 3 a far-away town's glow on the horizon = Andromeda.
 * Sizes are an analogy, not to scale (the guide says so).
 */
export const TOWN_STAGES = 3;
export const TOWN_MS = [0, 1800, 2200, 2600];

const TAU = Math.PI * 2;

interface House {
  x: number;
  row: number;
  s: number;
  roof: number;
  body: string;
  lit: boolean[];
  tree: boolean;
}
let houses: House[] | null = null;
function townHouses(): House[] {
  if (houses) return houses;
  const rnd = mulberry32(8282);
  const bodies = ['#3B4A6B', '#4A3F63', '#2F4C5C', '#51465A', '#3E5470'];
  const out: House[] = [];
  for (let row = 5; row >= 0; row--) {
    const s = 1 - row * 0.13;
    let x = -46 - rnd() * 2;
    while (x < 46) {
      const isOurs = row === 0 && Math.abs(x) < 0.7;
      out.push({
        x,
        row,
        s,
        roof: 0.35 + rnd() * 0.2,
        body: bodies[Math.floor(rnd() * bodies.length)],
        lit: [rnd() > 0.25, rnd() > 0.35, rnd() > 0.5],
        tree: !isOurs && rnd() < 0.18,
      });
      x += (1.35 + rnd() * 0.5) * s;
    }
  }
  // our house sits exactly at x = 0, front row
  const front = out.filter((h) => h.row === 0);
  let best = front[0];
  for (const h of front) if (Math.abs(h.x) < Math.abs(best.x)) best = h;
  best.x = 0;
  best.tree = false;
  best.lit = [true, true, true];
  houses = out;
  return out;
}

const rowY = (row: number) => -row * 0.95;

const FAR = { x: 165, y: -5.6 };

function camera(stage: number) {
  return stage === 0 ? { x: 0, y: -0.45, W: 4.6 } : stage === 1 ? { x: 0, y: -1.6, W: 17 } : stage === 2 ? { x: 0, y: -3.6, W: 100 } : { x: 78, y: -5.2, W: 235 };
}

export function drawTownScene(v: View) {
  const { ctx, w, h, S, now } = v;
  const a = v.c.town;
  background(v);
  const st = a.stage;
  const fresh = a.prevStage === st - 1;
  const p = fresh ? a.progress() : 1;
  const f = easeInOut(p);
  const A = camera(fresh ? st - 1 : st);
  const B = camera(st);
  const W = Math.exp(lerp(Math.log(A.W), Math.log(B.W), f));
  const cx = lerp(A.x, B.x, f);
  const cy = lerp(A.y, B.y, f);
  const k = w / W;
  const X = (x: number) => w / 2 + (x - cx) * k;
  const Y = (y: number) => h * 0.6 + (y - cy) * k;

  // distant hills along the horizon, with the far town's glow sitting on them
  // (hidden close up, where they would only be a big dark slab)
  ctx.globalAlpha = smooth(22, 60, W);
  ctx.fillStyle = '#121A2C';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i <= 40; i++) {
    const wx = cx - W / 2 + (W * i) / 40;
    ctx.lineTo(X(wx), Y(-5.4 - 0.9 * Math.sin(wx * 0.05) - 0.5 * Math.sin(wx * 0.13)));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // far town: a soft oval glow made of many tiny lights (just like a galaxy looks from far away)
  {
    const gx = X(FAR.x);
    const gy = Y(FAR.y);
    const gw = Math.max(11 * k, S * 0.05);
    if (gx > -gw * 2 && gx < w + gw * 2) {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, gw * 2);
      g.addColorStop(0, 'rgba(255,226,170,0.95)');
      g.addColorStop(0.25, 'rgba(255,210,140,0.45)');
      g.addColorStop(1, 'rgba(255,200,130,0)');
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(1, 0.45);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, gw * 2, 0, TAU);
      ctx.fill();
      ctx.restore();
      const rnd = mulberry32(99);
      for (let i = 0; i < 140; i++) {
        const ang = rnd() * TAU;
        const rr = Math.sqrt(rnd());
        const lx = gx + Math.cos(ang) * rr * gw;
        const ly = gy + Math.sin(ang) * rr * gw * 0.28;
        ctx.fillStyle = `rgba(255,${200 + Math.floor(rnd() * 50)},140,${0.5 + rnd() * 0.5})`;
        ctx.fillRect(lx, ly, Math.max(1.6, k * 0.12), Math.max(1.6, k * 0.12));
      }
    }
  }

  // our town's hillside: each row of houses stands on its own strip of ground
  // close up we only see our own street; the rows behind appear as we zoom out
  const backA = smooth(22, 60, W);
  for (let row = 5; row >= 0; row--) {
    if (row > 0 && backA <= 0.01) continue;
    ctx.globalAlpha = row > 0 ? backA : 1;
    const y0 = Y(rowY(row));
    ctx.fillStyle = row === 0 ? '#1D2B24' : `rgb(${22 + row * 2},${32 + row * 2},${42 + row * 3})`;
    ctx.fillRect(0, y0, w, h - y0 + 2);
  }
  ctx.globalAlpha = 1;
  const twk = st >= 2 ? 1 : 0;
  for (const hs of townHouses()) {
    if (hs.row > 0 && backA <= 0.01) continue;
    ctx.globalAlpha = hs.row > 0 ? backA : 1;
    const s = hs.s;
    const bx = X(hs.x);
    const bw = 0.9 * s * k;
    if (bx + bw < -10 || bx - bw > w + 10) continue;
    const base = Y(rowY(hs.row));
    const bh = 0.65 * s * k;
    const left = bx - bw / 2;
    if (hs.tree && bw > 4) {
      ctx.fillStyle = '#16261E';
      ctx.beginPath();
      ctx.arc(bx + bw * 0.75, base - bh * 0.9, bw * 0.45, 0, TAU);
      ctx.fill();
    }
    if (bw < 3) {
      // too small to draw a house: just its window light
      if (hs.lit[0]) {
        ctx.fillStyle = `rgba(255,214,120,${0.75 + 0.25 * twk * Math.sin(now / 300 + hs.x * 3)})`;
        ctx.fillRect(bx - 0.7, base - Math.max(1.5, bh * 0.6), Math.max(1.4, bw * 0.4), Math.max(1.4, bw * 0.4));
      }
      continue;
    }
    ctx.fillStyle = hs.body;
    ctx.fillRect(left, base - bh, bw, bh);
    ctx.fillStyle = '#2A2238';
    ctx.beginPath();
    ctx.moveTo(left - bw * 0.06, base - bh);
    ctx.lineTo(bx, base - bh - hs.roof * s * k);
    ctx.lineTo(left + bw * 1.06, base - bh);
    ctx.closePath();
    ctx.fill();
    // windows
    const ww = bw * 0.2;
    const wins = bw > 30 ? [0.22, 0.58] : [0.4];
    wins.forEach((fx, i) => {
      const on = hs.lit[i];
      const glow = on ? 0.85 + 0.15 * twk * Math.sin(now / 280 + hs.x * 5 + i) : 0;
      ctx.fillStyle = on ? `rgba(255,214,120,${glow})` : 'rgba(20,24,40,0.9)';
      ctx.fillRect(left + bw * fx, base - bh * 0.72, ww, ww);
      if (on && bw > 12) {
        ctx.globalAlpha = 0.35 * glow;
        ctx.drawImage(softDot('255,214,120', 0.2), left + bw * fx - ww, base - bh * 0.72 - ww, ww * 3, ww * 3);
        ctx.globalAlpha = 1;
      }
    });
    if (bw > 30) {
      ctx.fillStyle = '#1B1628';
      ctx.fillRect(left + bw * 0.62 + (wins.length > 1 ? 0.12 * bw : 0) - bw * 0.1, base - bh * 0.5, bw * 0.18, bh * 0.5);
    }
  }
  ctx.globalAlpha = 1;

  // highlights for each step
  const ours = { x: X(0), y: Y(0) - 0.6 * k };
  const hl = (s: number) => (st === s ? smooth(0.5, 1, p) : 0);
  if (hl(0) > 0.01 || st === 0) {
    const al = st === 0 ? smooth(0, 1, (now - v.c.beatEnteredAt) / 900) : hl(0);
    ctx.save();
    ctx.globalAlpha *= al;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(3, S * 0.005);
    ctx.setLineDash([S * 0.012, S * 0.01]);
    ctx.beginPath();
    ctx.arc(ours.x, ours.y, 0.75 * k, 0, TAU);
    ctx.stroke();
    ctx.restore();
    drawEarth(ctx, ours.x + 0.95 * k, ours.y - 0.55 * k, Math.min(S * 0.06, 0.22 * k));
  }
  const bracket = (x0: number, x1: number, y: number, al: number) => {
    if (al <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= al;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(3, S * 0.005);
    ctx.beginPath();
    ctx.moveTo(x0, y + S * 0.02);
    ctx.lineTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.lineTo(x1, y + S * 0.02);
    ctx.stroke();
    ctx.restore();
  };
  if (st === 1) bracket(X(-6), X(6), Y(0) + S * 0.04, hl(1));
  if (st === 2) bracket(X(-46), X(46), Y(0) + S * 0.04, hl(2));

  // the growing legend: one row per step, newest bright
  const rows: [string, string, 'earth' | 'sun' | 'galaxy' | 'far'][] = [
    ['EARTH =', 'our house', 'earth'],
    ['THE SUN + ITS PLANETS =', 'our street', 'sun'],
    ['OUR GALAXY (the Milky Way) =', 'our whole town. Every light is like a star!', 'galaxy'],
    ['ANDROMEDA =', 'another town, far, far away. We only see its glow!', 'far'],
  ];
  const px = Math.round(clamp(S * 0.034, 17, 44));
  let legendY = S * 0.03;
  rows.forEach(([head, text, icon], i) => {
    if (i > st) return;
    const rp = i === st ? (i === 0 ? smooth(0, 1, (now - v.c.beatEnteredAt) / 900) : smooth(0.4, 1, p)) : 1;
    const y = legendY + px * 1.1;
    const al = i === st ? 1 : 0.7;
    const iconX = S * 0.05;
    ctx.save();
    ctx.globalAlpha *= smooth(0.25, 0.7, rp) * al;
    if (icon === 'earth') drawEarth(ctx, iconX, y, px * 0.6);
    else if (icon === 'sun') drawIcon(ctx, 'sun', iconX, y, px * 1.2, true);
    else if (icon === 'galaxy') drawIcon(ctx, 'galaxy', iconX, y, px * 1.3, true);
    else {
      ctx.drawImage(softDot('255,214,140', 0.3), iconX - px * 0.8, y - px * 0.35, px * 1.6, px * 0.7);
    }
    ctx.restore();
    const target = icon === 'far' && i === st ? [{ x: X(FAR.x), y: Y(FAR.y) - S * 0.02, r: S * 0.02 }] : undefined;
    const r = tag(v, text, iconX + px * 1.1, y, { side: 'right', head, p: rp, alpha: al, maxW: w * 0.62, to: target });
    legendY = r.y + r.h + px * 0.45;
  });
  ctx.save();
  ctx.font = `700 ${Math.round(clamp(S * 0.02, 12, 24))}px ${FONT}`;
  ctx.fillStyle = CREAM;
  ctx.globalAlpha = 0.55;
  ctx.textAlign = 'right';
  ctx.fillText('A pretend picture — real space is MUCH bigger', w - S * 0.03, h - S * 0.03);
  ctx.restore();
}

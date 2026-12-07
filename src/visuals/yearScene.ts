import { drawEarth } from './art';
import { clamp, easeInOut, easeOutBack } from './rng';
import { arrivalTitleAlpha, background, FONT, title, type View } from './scenes';
import { fillShape } from './shapes';
import { filteredSun } from './sun';

const TAU = Math.PI * 2;
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Earth starts at the bottom of its circle and goes round anticlockwise (as seen from above the north pole). */
const A0 = Math.PI / 2;
const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'] as const;
/** It is winter now (December), so the year starts with winter. Indexes into SEASONS / seasonIcon. */
const ORDER = [3, 0, 1, 2];

export function yearLayout(w: number, h: number) {
  const S = Math.min(w, h);
  const cx = w * 0.46;
  const cy = h * 0.55;
  // a plain circle: the drawing must not suggest that seasons come from being nearer the Sun
  const R = h * 0.31;
  return { S, cx, cy, R, sunR: S * 0.085, earthR: S * 0.034, cakeX: Math.min(w * 0.84, cx + R * 1.95), cakeY: h * 0.64 };
}

/** Earth's angle on its circle. */
function earthAngle(v: View) {
  const a = v.c.year;
  if (a.trips > 0) {
    // steady speed so each candle lights exactly as Earth gets back to the start
    return A0 - TAU - TAU * a.lapsDone();
  }
  const q = a.quarter > 0 ? a.quarter - 1 + easeInOut(a.quarterProgress()) : 0;
  return A0 - (TAU / 4) * q;
}

function badge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rim: string) {
  ctx.fillStyle = 'rgba(14,20,36,0.92)';
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

function seasonIcon(ctx: CanvasRenderingContext2D, i: number, x: number, y: number, r: number) {
  ctx.save();
  if (i === 0) {
    badge(ctx, x, y, r, '#E58FB4');
    fillShape(ctx, 'flower', { x, y, size: r * 1.25 }, '#F2A7C8');
    ctx.fillStyle = '#F7D774';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.17, 0, TAU);
    ctx.fill();
  } else if (i === 1) {
    badge(ctx, x, y, r, '#F7C65A');
    ctx.strokeStyle = '#F7C65A';
    ctx.lineWidth = r * 0.1;
    ctx.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48);
      ctx.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFD86B';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.34, 0, TAU);
    ctx.fill();
  } else if (i === 2) {
    badge(ctx, x, y, r, '#E58A3E');
    ctx.translate(x, y);
    ctx.rotate(-0.6);
    ctx.fillStyle = '#E58A3E';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.62);
    ctx.quadraticCurveTo(r * 0.5, -r * 0.1, 0, r * 0.5);
    ctx.quadraticCurveTo(-r * 0.5, -r * 0.1, 0, -r * 0.62);
    ctx.fill();
    ctx.strokeStyle = '#8A4A1C';
    ctx.lineWidth = r * 0.06;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.5);
    ctx.lineTo(0, r * 0.68);
    ctx.stroke();
  } else {
    badge(ctx, x, y, r, '#BFE3F5');
    ctx.strokeStyle = '#E8F6FF';
    ctx.lineWidth = r * 0.08;
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      const ex = x + Math.cos(a) * r * 0.62;
      const ey = y + Math.sin(a) * r * 0.62;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      for (const s of [-1, 1]) {
        const mx = x + Math.cos(a) * r * 0.4;
        const my = y + Math.sin(a) * r * 0.4;
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(a + s * 0.8) * r * 0.18, my + Math.sin(a + s * 0.8) * r * 0.18);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

function label(v: View, text: string, x: number, y: number, px: number, alpha: number, color = '#F4E8D0') {
  const { ctx } = v;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `800 ${Math.round(px)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function cake(v: View, x: number, y: number, size: number, candles: number, litUpTo: number, num: number | null, pop: number) {
  const { ctx, now, still } = v;
  if (pop <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  const s = easeOutBack(pop);
  ctx.scale(s, s);
  const W = size;
  const H = size * 0.5;
  // plate
  ctx.fillStyle = '#C9CED8';
  ctx.beginPath();
  ctx.ellipse(0, H * 0.5, W * 0.62, H * 0.12, 0, 0, TAU);
  ctx.fill();
  // body
  ctx.fillStyle = '#F2A7C8';
  ctx.beginPath();
  ctx.roundRect(-W / 2, -H / 2, W, H, W * 0.06);
  ctx.fill();
  // frosting drips
  ctx.fillStyle = '#FBF3E2';
  ctx.beginPath();
  ctx.moveTo(-W / 2, -H / 2 + W * 0.04);
  for (let i = 0; i <= 8; i++) {
    const px = -W / 2 + (i / 8) * W;
    ctx.lineTo(px, -H / 2 + (i % 2 ? H * 0.32 : H * 0.18));
  }
  ctx.lineTo(W / 2, -H / 2);
  ctx.lineTo(-W / 2, -H / 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-W / 2, -H / 2 - W * 0.03, W, W * 0.07, W * 0.03);
  ctx.fill();
  // big number on the front
  if (num !== null) label(v, String(num), 0, H * 0.12, H * 0.5, 1, '#7A2E55');
  // candles
  const n = Math.max(1, candles);
  const gap = Math.min(W * 0.2, (W * 0.86) / n);
  for (let i = 0; i < candles; i++) {
    const cxp = (i - (candles - 1) / 2) * gap;
    const top = -H / 2 - W * 0.24;
    ctx.fillStyle = ['#4F86C6', '#E9B76B', '#8CCB8A', '#E58FB4'][i % 4];
    ctx.fillRect(cxp - W * 0.022, top, W * 0.044, W * 0.22);
    if (i < litUpTo) {
      const fl = 1 + (still ? 0 : 0.12 * Math.sin(now / 90 + i * 1.7));
      const g = ctx.createRadialGradient(cxp, top - W * 0.05, 0, cxp, top - W * 0.05, W * 0.08);
      g.addColorStop(0, 'rgba(255,236,170,0.9)');
      g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cxp, top - W * 0.05, W * 0.08, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFD86B';
      ctx.beginPath();
      ctx.ellipse(cxp, top - W * 0.045, W * 0.022, W * 0.045 * fl, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawYearScene(v: View) {
  const { ctx, w, h, S } = v;
  const a = v.c.year;
  const L = yearLayout(w, h);
  background(v);

  // the path: dotted circle
  ctx.save();
  ctx.strokeStyle = 'rgba(244,232,208,0.35)';
  ctx.lineWidth = Math.max(2, S * 0.004);
  ctx.setLineDash([S * 0.006, S * 0.018]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(L.cx, L.cy, L.R, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // trail of the part already travelled this year
  const ang = earthAngle(v);
  if (a.quarter > 0 && a.trips === 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(133,196,216,0.55)';
    ctx.lineWidth = Math.max(3, S * 0.008);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(L.cx, L.cy, L.R, ang, A0, false);
    ctx.stroke();
    ctx.restore();
  }

  filteredSun(ctx, L.cx, L.cy, L.sunR, 0);

  // seasons (winter first — it's winter now): each pops up beside the stretch Earth just travelled
  for (let i = 0; i < 4; i++) {
    if (a.quarter < i + 1) break;
    const q = a.quarter === i + 1 ? smooth(0.35, 0.8, a.quarterProgress()) : 1;
    const mid = A0 - (TAU / 4) * (i + 0.5);
    const rr = L.R * 1.36;
    const x = L.cx + Math.cos(mid) * rr;
    const y = L.cy + Math.sin(mid) * rr;
    const r = S * 0.058;
    ctx.save();
    ctx.globalAlpha *= q;
    ctx.translate(x, y);
    const sc = easeOutBack(q);
    ctx.scale(sc, sc);
    seasonIcon(ctx, ORDER[i], 0, 0, r);
    ctx.restore();
    label(v, SEASONS[ORDER[i]], x, y + r * 1.55, S * 0.032, q);
  }

  // Earth
  const ex = L.cx + Math.cos(ang) * L.R;
  const ey = L.cy + Math.sin(ang) * L.R;
  drawEarth(ctx, ex, ey, L.earthR);

  // birthday cake after the fourth season
  const yearDone = a.quarter >= 4;
  const pop = yearDone ? (a.trips > 0 ? 1 : a.quarter === 4 ? smooth(0.75, 1, a.quarterProgress()) : 1) : 0;
  if (pop > 0) {
    const laps = a.lapsDone();
    const candles = a.trips > 0 ? a.trips : 1;
    const lit = a.trips > 0 ? Math.floor(laps + 1e-6) : 1;
    const num = a.trips > 0 ? Math.floor(laps + 1e-6) || null : 1;
    const size = S * 0.26;
    cake(v, L.cakeX, L.cakeY, size, candles, lit, num, pop);
    const ty = L.cakeY - size * 0.95;
    const head = a.trips === 0 ? 'Happy birthday, Earth!' : laps >= a.trips ? `${a.trips} trips — you are ${a.trips}!` : 'Count the trips!';
    label(v, head, L.cakeX, ty, S * 0.042, pop, '#FFD86B');
    if (a.trips === 0) label(v, 'One trip around the Sun = 1 year', L.cakeX, L.cakeY + size * 0.55, S * 0.03, pop);
    else label(v, 'trips around the Sun', L.cakeX, L.cakeY + size * 0.55, S * 0.03, 1);
  }

  const t = a.quarter >= 4 && a.trips === 0 && pop >= 1 ? 'How many times have YOU gone around the Sun?' : 'ONE TRIP AROUND THE SUN';
  title(v, t, Math.max(w * 0.05, S * 0.07), h * 0.1, 'left', 0.8, a.quarter >= 4 ? 1 : arrivalTitleAlpha(v, true));
}

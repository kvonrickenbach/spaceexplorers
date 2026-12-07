import { clamp, easeInOut } from './rng';
import { FONT, type View } from './scenes';
import { drawAction, type ActionKind } from './actions';

export const GOLD = '#FFD37A';
export const CREAM = '#F4E8D0';

export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export interface TagTarget {
  x: number;
  y: number;
  /** radius to stop the connector short of */
  r?: number;
}

export interface TagOpts {
  /** a picture badge on the left showing what to do (for children who can't read yet) */
  icon?: ActionKind;
  /** 'left': the pill ends at x · 'right': the pill starts at x · 'center' */
  side?: 'left' | 'right' | 'center';
  /** max pill width in px (defaults to 30% of the screen width) */
  maxW?: number;
  /** text size multiplier */
  size?: number;
  /** bold heading shown before the text, in gold */
  head?: string;
  /** connector targets */
  to?: TagTarget[];
  /** 0..1 reveal (pill fades in, connector draws) */
  p?: number;
  /** overall alpha (older tags dim) */
  alpha?: number;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let cur = '';
    for (const wd of para.split(' ')) {
      const t = cur ? `${cur} ${wd}` : wd;
      if (cur && ctx.measureText(t).width > maxW) {
        lines.push(cur);
        cur = wd;
      } else cur = t;
    }
    if (cur) lines.push(cur);
  }
  return lines;
}

/** A rounded label pill with optional gold connector lines. Returns the pill rectangle. */
export function tag(v: View, text: string, x: number, y: number, o: TagOpts = {}) {
  const { ctx, w, S } = v;
  const p = o.p ?? 1;
  const alpha = (o.alpha ?? 1) * smooth(0.25, 0.7, p);
  const px = Math.round(clamp(S * 0.034 * (o.size ?? 1), 17, 46));
  ctx.save();
  ctx.font = `800 ${px}px ${FONT}`;
  const maxW = o.maxW ?? w * 0.3;
  const full = o.head ? `${o.head} ${text}` : text;
  const lines = wrap(ctx, full, Math.max(px * 5, maxW - px * 1.2));
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lh = px * 1.18;
  const bh = lines.length * lh + px * 0.7;
  const iconD = o.icon ? Math.max(bh * 1.0, px * 2.5) : 0;
  const iconPad = o.icon ? iconD * 0.92 : 0;
  const bw = tw + px * 1.2 + iconPad;
  const side = o.side ?? 'center';
  let bx = side === 'left' ? x - bw : side === 'right' ? x : x - bw / 2;
  bx = clamp(bx, S * 0.015, w - bw - S * 0.015);
  const by = clamp(y - bh / 2, S * 0.015, v.h - bh - S * 0.015);
  if (alpha <= 0.01) {
    ctx.restore();
    return { x: bx, y: by, w: bw, h: bh };
  }
  for (const t of o.to ?? []) {
    const sx = clamp(t.x, bx, bx + bw);
    const sy = clamp(t.y, by, by + bh);
    const d = Math.hypot(t.x - sx, t.y - sy) || 1;
    const rr = (t.r ?? 0) * 1.1;
    if (d <= rr) continue;
    const ex = t.x - ((t.x - sx) / d) * rr;
    const ey = t.y - ((t.y - sy) / d) * rr;
    const f = easeInOut(smooth(0.3, 0.75, p));
    ctx.save();
    ctx.globalAlpha *= (o.alpha ?? 1) * smooth(0.3, 0.4, p);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(2, S * 0.0028);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (ex - sx) * f, sy + (ey - sy) * f);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + (ex - sx) * f, sy + (ey - sy) * f, Math.max(2.5, S * 0.004), 0, Math.PI * 2);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(6,9,18,0.84)';
  ctx.strokeStyle = 'rgba(255,211,122,0.75)';
  ctx.lineWidth = Math.max(1.5, S * 0.002);
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, px * 0.5);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (o.icon) drawAction(ctx, o.icon, bx + iconD * 0.36, by + bh / 2, iconD, v.now, v.still);
  const tx0 = bx + iconPad;
  lines.forEach((l, i) => {
    const ly = by + px * 0.35 + lh * (i + 0.5);
    if (i === 0 && o.head && l.startsWith(o.head)) {
      ctx.fillStyle = GOLD;
      ctx.fillText(o.head, tx0 + px * 0.6, ly);
      const hw = ctx.measureText(`${o.head} `).width;
      ctx.fillStyle = CREAM;
      ctx.fillText(l.slice(o.head.length + 1), tx0 + px * 0.6 + hw, ly);
    } else {
      ctx.fillStyle = CREAM;
      ctx.fillText(l, tx0 + px * 0.6, ly);
    }
  });
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

/** Big centred heading for explainer steps (fades in with p). */
export function stepHeading(v: View, text: string, y: number, p = 1, sizeMul = 1, icon?: ActionKind) {
  const { ctx, w, S } = v;
  const a = smooth(0, 0.5, p);
  if (a <= 0.01) return;
  const px = Math.round(clamp(S * 0.07 * sizeMul, 30, 110));
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = `900 ${px}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = px * 0.12;
  ctx.strokeStyle = 'rgba(10,14,28,0.85)';
  ctx.strokeText(text, icon ? w / 2 + px * 0.75 : w / 2, y);
  ctx.fillStyle = GOLD;
  const tx = icon ? w / 2 + px * 0.75 : w / 2;
  ctx.fillText(text, tx, y);
  if (icon) drawAction(ctx, icon, tx - ctx.measureText(text).width / 2 - px * 0.95, y, px * 1.45, v.now, v.still);
  ctx.restore();
}

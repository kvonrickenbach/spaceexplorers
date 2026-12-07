import { clamp, easeOutBack } from './rng';
import { FONT, type View } from './scenes';

/*
 * The class's robot helper: a small, friendly, silent robot drawn in code. It never talks
 * out loud — it pops up with a speech bubble that the presenter reads to the class.
 * Its name is chosen by the class at the start (keys 1–3) from three names set on the setup screen.
 */

export type RobotMood = 'happy' | 'surprised' | 'sleep' | 'silly';

const BODY = '#9FD8E8';
const BODY_DARK = '#5FA9C2';
const INK = '#14202E';
const CHEEK = 'rgba(255,140,160,0.55)';

/** Robot centred on (x, y); `size` = overall height in px. */
export function drawRobot(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, now: number, still: boolean, mood: RobotMood = 'happy', wave = false) {
  const u = size / 100;
  const bob = still ? 0 : Math.sin(now / 420) * 1.6 * u;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const lw = Math.max(2, 3.2 * u);

  // antenna
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(0, -38 * u);
  ctx.lineTo(0, -50 * u);
  ctx.stroke();
  const glow = mood === 'sleep' ? 0.35 : still ? 1 : 0.7 + 0.3 * Math.sin(now / 200);
  ctx.fillStyle = `rgba(255,211,122,${glow})`;
  ctx.beginPath();
  ctx.arc(0, -53 * u, 5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // arms (behind the body)
  const armY = 14 * u;
  const waveA = wave && !still ? Math.sin(now / 160) * 0.5 : 0;
  ctx.fillStyle = BODY_DARK;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 22 * u, armY);
    const up = side === 1 && wave ? -2.2 + waveA : side * 0.35;
    ctx.rotate(up);
    ctx.beginPath();
    ctx.roundRect(-4.5 * u, 0, 9 * u, 22 * u, 4.5 * u);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 24 * u, 5.5 * u, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD37A';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = BODY_DARK;
    ctx.restore();
  }

  // body
  ctx.fillStyle = BODY;
  ctx.beginPath();
  ctx.roundRect(-22 * u, 4 * u, 44 * u, 40 * u, 9 * u);
  ctx.fill();
  ctx.stroke();
  // chest light
  ctx.fillStyle = mood === 'sleep' ? '#6C7A8C' : '#FFD37A';
  ctx.beginPath();
  ctx.arc(0, 24 * u, 6 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // feet
  ctx.fillStyle = BODY_DARK;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(side * 12 * u - 7 * u, 44 * u, 14 * u, 7 * u, 3 * u);
    ctx.fill();
    ctx.stroke();
  }

  // head
  ctx.fillStyle = BODY;
  ctx.beginPath();
  ctx.roundRect(-30 * u, -38 * u, 60 * u, 42 * u, 14 * u);
  ctx.fill();
  ctx.stroke();
  // face screen
  ctx.fillStyle = '#1D2A3E';
  ctx.beginPath();
  ctx.roundRect(-23 * u, -31 * u, 46 * u, 28 * u, 9 * u);
  ctx.fill();

  // eyes
  const blink = !still && mood !== 'sleep' && Math.sin(now / 1900) > 0.985;
  ctx.fillStyle = '#9FF0FF';
  ctx.strokeStyle = '#9FF0FF';
  for (const side of [-1, 1]) {
    const ex = side * 10 * u;
    const ey = -19 * u;
    if (mood === 'sleep' || blink) {
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.arc(ex, ey - 2 * u, 5 * u, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    } else if (mood === 'silly' && side === 1) {
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(ex - 5 * u, ey - 3 * u);
      ctx.lineTo(ex + 4 * u, ey);
      ctx.lineTo(ex - 5 * u, ey + 3 * u);
      ctx.stroke();
    } else {
      const r = (mood === 'surprised' ? 6.5 : 5) * u;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // mouth
  ctx.lineWidth = lw * 0.9;
  ctx.beginPath();
  if (mood === 'surprised') {
    ctx.arc(0, -9 * u, 3.6 * u, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mood === 'sleep') {
    ctx.moveTo(-4 * u, -8 * u);
    ctx.lineTo(4 * u, -8 * u);
    ctx.stroke();
  } else {
    ctx.arc(0, -12 * u, 6 * u, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // cheeks
  ctx.fillStyle = CHEEK;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 19 * u, -10 * u, 3.4 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  // ear bolts
  ctx.fillStyle = BODY_DARK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(side * 30 * u - (side > 0 ? 0 : 6 * u), -24 * u, 6 * u, 14 * u, 3 * u);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // sleepy Zzz
  if (mood === 'sleep') {
    ctx.save();
    ctx.fillStyle = 'rgba(244,232,208,0.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const t = still ? i / 3 : ((now / 1400 + i / 3) % 1);
      ctx.globalAlpha = Math.sin(t * Math.PI);
      ctx.font = `900 ${Math.round((10 + i * 4) * u + t * 6 * u)}px ${FONT}`;
      ctx.fillText('z', x + 30 * u + t * 26 * u + i * 6 * u, y - 46 * u - t * 40 * u);
    }
    ctx.restore();
  }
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

export interface SayOpts {
  /** robot position (centre); defaults to the lower-left corner */
  x?: number;
  y?: number;
  /** robot height in px (defaults to 17 % of the short edge) */
  size?: number;
  /** where the bubble sits relative to the robot */
  bubble?: 'right' | 'left' | 'above';
  /** 0..1 pop-in */
  p?: number;
  mood?: RobotMood;
  wave?: boolean;
  maxW?: number;
  /** text size multiplier */
  textSize?: number;
}

/** The robot with a speech bubble. `text` may contain {name}. Returns the bubble rect. */
export function robotSays(v: View, text: string, o: SayOpts = {}) {
  const { ctx, w, h, S, now, still } = v;
  const p = o.p ?? 1;
  if (p <= 0.01) return null;
  const size = o.size ?? S * 0.17;
  const x = o.x ?? Math.max(w * 0.03, S * 0.03) + size * 0.4;
  const y = o.y ?? h - size * 0.62;
  const pop = still ? 1 : easeOutBack(clamp(p / 0.7));
  const msg = text.replace(/\{name\}/g, v.c.robotName);

  // robot pops up from below
  ctx.save();
  ctx.globalAlpha *= clamp(p * 2);
  drawRobot(ctx, x, y + (1 - pop) * size * 0.5, size * Math.max(0.2, pop), now, still, o.mood ?? 'happy', o.wave);
  ctx.restore();

  // bubble
  const bp = still ? 1 : clamp((p - 0.25) / 0.5);
  if (bp <= 0.01) return null;
  const px = Math.round(clamp(S * 0.032 * (o.textSize ?? 1), 16, 44));
  ctx.save();
  ctx.globalAlpha *= bp;
  ctx.font = `800 ${px}px ${FONT}`;
  const side = o.bubble ?? 'right';
  const maxW = o.maxW ?? Math.min(w * 0.42, S * 0.8);
  const lines = wrap(ctx, msg, maxW - px * 1.4);
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const bw = tw + px * 1.4;
  const lh = px * 1.2;
  const bh = lines.length * lh + px * 0.9;
  let bx: number;
  let by: number;
  if (side === 'right') {
    bx = x + size * 0.48;
    by = y - size * 0.45 - bh / 2;
  } else if (side === 'left') {
    bx = x - size * 0.48 - bw;
    by = y - size * 0.45 - bh / 2;
  } else {
    bx = x - size * 0.2;
    by = y - size * 0.78 - bh;
  }
  bx = clamp(bx, S * 0.01, w - bw - S * 0.01);
  by = clamp(by, S * 0.01, h - bh - S * 0.01);
  // tail toward the robot's head
  const hx = x;
  const hy = y - size * 0.3;
  const tx = clamp(hx, bx + px, bx + bw - px);
  const ty = clamp(hy, by + px * 0.6, by + bh - px * 0.6);
  ctx.fillStyle = '#FFFDF6';
  ctx.strokeStyle = '#14202E';
  ctx.lineWidth = Math.max(2, S * 0.0035);
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, px * 0.7);
  ctx.fill();
  ctx.stroke();
  // tail (drawn over the outline so it reads as one shape)
  const dx = hx - tx;
  const dy = hy - ty;
  const d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d;
  const ny = dx / d;
  const base = px * 0.45;
  const tipX = tx + (dx / d) * Math.min(d * 0.6, px * 1.4);
  const tipY = ty + (dy / d) * Math.min(d * 0.6, px * 1.4);
  ctx.beginPath();
  ctx.moveTo(tx + nx * base, ty + ny * base);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(tx - nx * base, ty - ny * base);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tx + nx * base, ty + ny * base);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(tx - nx * base, ty - ny * base);
  ctx.stroke();
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath();
  ctx.arc(tx, ty, base * 0.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#14202E';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + px * 0.7, by + px * 0.45 + lh * (i + 0.5)));
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

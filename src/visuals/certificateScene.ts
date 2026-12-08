import { drawIcon } from './art';
import { DISCOVERIES } from './discoveries';
import { drawRobot } from './robot';
import { clamp, easeOutBack, mulberry32 } from './rng';
import { background, FONT, type View } from './scenes';

/**
 * F03 — the official Space Explorer certificate, the last screen of the show.
 * 0  the certificate slides in; the seal spot pulses "STAMP!"
 * 1  (Space, after the class counts 3-2-1) the gold seal stamps down with a burst of stars.
 * Then it holds.
 */
export const CERT_STAGES = 1;
export const CERT_MS = [0, 1400];

const NAVY = '#1E3A6E';
const INK = '#3A3226';
const GOLD_DEEP = '#C8922E';

function line(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, weight: number, color: string, maxW: number, italic = false) {
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${Math.round(px)}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && px > 10) {
    px -= 1;
    ctx.font = `${italic ? 'italic ' : ''}${weight} ${Math.round(px)}px ${FONT}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** The gold seal: a starburst rosette with a little rocket. */
function seal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.fillStyle = GOLD_DEEP;
  star(ctx, x, y, r, 18, 0.84);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 0.8);
  g.addColorStop(0, '#FFE9B0');
  g.addColorStop(1, '#E3A946');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#A8741F';
  ctx.lineWidth = Math.max(2, r * 0.04);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  // rocket
  ctx.translate(x, y - r * 0.04);
  const s = r * 0.34;
  ctx.fillStyle = '#FFF8E6';
  ctx.strokeStyle = '#7A5418';
  ctx.lineWidth = Math.max(1.5, r * 0.035);
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.15);
  ctx.quadraticCurveTo(s * 0.55, -s * 0.6, s * 0.42, s * 0.6);
  ctx.lineTo(-s * 0.42, s * 0.6);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.6, 0, -s * 1.15);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3F79C9';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * s * 0.42, s * 0.1);
    ctx.lineTo(d * s * 0.8, s * 0.75);
    ctx.lineTo(d * s * 0.42, s * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, -s * 0.3, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FF9A3C';
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, s * 0.65);
  ctx.lineTo(0, s * 1.15);
  ctx.lineTo(s * 0.25, s * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function today() {
  try {
    return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

export function drawCertificate(v: View) {
  const { ctx, w, h, now, still } = v;
  const a = v.c.certificate;
  const st = a.stage;
  background(v);

  // the card
  const cw = Math.min(w * 0.9, h * 1.42);
  const ch = Math.min(h * 0.9, cw * 0.7);
  const cx = w / 2;
  const cy = h / 2;
  const enter = still ? 1 : clamp((now - v.c.beatEnteredAt) / 900);
  const sc = 0.9 + 0.1 * easeOutBack(enter);
  ctx.save();
  ctx.globalAlpha *= clamp(enter * 1.6);
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.translate(-cx, -cy);
  const x0 = cx - cw / 2;
  const y0 = cy - ch / 2;
  const u = ch / 100; // card unit

  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = u * 4;
  const paper = ctx.createLinearGradient(x0, y0, x0 + cw, y0 + ch);
  paper.addColorStop(0, '#FFF9EA');
  paper.addColorStop(1, '#F6E8C6');
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(x0, y0, cw, ch, u * 2.5);
  ctx.fill();
  ctx.shadowBlur = 0;
  // double gold border
  ctx.strokeStyle = GOLD_DEEP;
  ctx.lineWidth = u * 1.2;
  ctx.beginPath();
  ctx.roundRect(x0 + u * 2.5, y0 + u * 2.5, cw - u * 5, ch - u * 5, u * 1.5);
  ctx.stroke();
  ctx.lineWidth = u * 0.4;
  ctx.beginPath();
  ctx.roundRect(x0 + u * 4.3, y0 + u * 4.3, cw - u * 8.6, ch - u * 8.6, u);
  ctx.stroke();
  // corner stars
  ctx.fillStyle = GOLD_DEEP;
  for (const [sx, sy] of [
    [x0 + u * 8, y0 + u * 8],
    [x0 + cw - u * 8, y0 + u * 8],
    [x0 + u * 8, y0 + ch - u * 8],
    [x0 + cw - u * 8, y0 + ch - u * 8],
  ]) {
    star(ctx, sx, sy, u * 2.6);
    ctx.fill();
  }

  const inner = cw - u * 24;
  line(ctx, '★  OFFICIAL  ★', cx, y0 + u * 10, u * 4.2, 900, GOLD_DEEP, inner);
  line(ctx, 'Space Explorer Certificate', cx, y0 + u * 19, u * 8.6, 900, NAVY, inner);
  line(ctx, 'This certifies that', cx, y0 + u * 28.5, u * 4, 700, INK, inner, true);
  line(ctx, 'MKA Junior K Blue', cx, y0 + u * 38, u * 9.5, 900, GOLD_DEEP, inner);
  line(ctx, 'are OFFICIAL SPACE EXPLORERS!', cx, y0 + u * 47.5, u * 5.2, 900, NAVY, inner);

  // the five discoveries
  const tile = u * 11.5;
  const gap = tile * 1.35;
  const tx0 = cx - (gap * (DISCOVERIES.length - 1)) / 2;
  const ty = y0 + u * 60.5;
  DISCOVERIES.forEach((d, i) => {
    const x = tx0 + i * gap;
    ctx.fillStyle = 'rgba(233,183,107,0.95)';
    ctx.strokeStyle = GOLD_DEEP;
    ctx.lineWidth = u * 0.5;
    ctx.beginPath();
    ctx.roundRect(x - tile / 2, ty - tile / 2, tile, tile, tile * 0.2);
    ctx.fill();
    ctx.stroke();
    drawIcon(ctx, d.kind, x, ty, tile * 0.78, true);
  });
  line(ctx, 'We explored the Moon, the Sun, a comet, a nebula and a galaxy!', cx, y0 + u * 72, u * 3.6, 800, INK, inner);

  // signatures: robot helper (left), mission date (right)
  const sy = y0 + ch - u * 15;
  const colW = cw * 0.26;
  const lx = x0 + cw * 0.22;
  const rx = x0 + cw * 0.78;
  drawRobot(ctx, lx - colW * 0.42, sy - u * 3.5, u * 9, now, still, 'happy', st >= 1);
  line(ctx, v.c.robotName, lx + u * 2, sy - u * 3.5, u * 5.4, 900, NAVY, colW * 0.8, true);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1, u * 0.3);
  for (const x of [lx, rx]) {
    ctx.beginPath();
    ctx.moveTo(x - colW / 2, sy);
    ctx.lineTo(x + colW / 2, sy);
    ctx.stroke();
  }
  line(ctx, 'Robot Helper', lx, sy + u * 3.5, u * 3, 700, INK, colW);
  line(ctx, today(), rx, sy - u * 3.5, u * 4, 800, NAVY, colW);
  line(ctx, 'Mission Date', rx, sy + u * 3.5, u * 3, 700, INK, colW);

  // the seal spot
  const sealX = cx;
  const sealY = y0 + ch - u * 15;
  const sealR = u * 10;
  if (st === 0) {
    const pulse = still ? 1 : 1 + 0.06 * Math.sin(now / 260);
    ctx.save();
    ctx.setLineDash([u * 1.6, u * 1.2]);
    ctx.strokeStyle = GOLD_DEEP;
    ctx.lineWidth = u * 0.6;
    ctx.beginPath();
    ctx.arc(sealX, sealY, sealR * 0.8 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    line(ctx, 'STAMP!', sealX, sealY, u * 4.2 * pulse, 900, GOLD_DEEP, sealR * 1.5);
  } else {
    const fresh = a.prevStage === 0;
    const t = fresh && !still ? clamp((now - a.stageStart) / 450) : 1;
    const drop = 1 + 1.6 * (1 - easeOutBack(t));
    ctx.save();
    ctx.globalAlpha *= clamp(t * 3);
    ctx.translate(sealX, sealY);
    ctx.scale(drop, drop);
    ctx.rotate(-0.12);
    seal(ctx, 0, 0, sealR);
    ctx.restore();
    // a burst of stars when it lands
    const b = fresh && !still ? (now - a.stageStart - 380) / 1100 : 2;
    if (b > 0 && b < 1) {
      const rnd = mulberry32(7);
      ctx.save();
      for (let k = 0; k < 16; k++) {
        const ang = rnd() * Math.PI * 2;
        const dist = sealR * (1 + b * (1.6 + rnd() * 1.4));
        ctx.globalAlpha = 1 - b;
        ctx.fillStyle = k % 2 ? '#FFD37A' : '#FFF1C4';
        star(ctx, sealX + Math.cos(ang) * dist, sealY + Math.sin(ang) * dist, u * (1.2 + rnd() * 1.4));
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

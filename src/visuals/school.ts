import { mulberry32 } from './rng';

/**
 * Illustrated school + rocket for the opening and the finale.
 * The school is a friendly GENERIC building (no real photo of the MKA building was
 * supplied) — swap the shapes here if a reference photo arrives.
 */

const K_BLUE = '#4F86C6';
const K_BLUE_DARK = '#2F5E98';
const OUTLINE = '#1B2238';

export interface SchoolLayout {
  groundY: number;
  schoolX: number;
  schoolW: number;
  padX: number;
  rocketH: number;
  /** rocket centre when parked on the pad */
  rocketRestY: number;
}

export function schoolLayout(w: number, h: number): SchoolLayout {
  const S = Math.min(w, h);
  const aspect = w / h;
  const groundY = h * 0.8;
  const schoolW = Math.min(w * (aspect < 1.5 ? 0.56 : 0.48), S * 0.95);
  const schoolX = w * (aspect < 1.5 ? 0.34 : 0.33);
  const padX = w * (aspect < 1.5 ? 0.8 : 0.76);
  const rocketH = S * 0.42;
  return { groundY, schoolX, schoolW, padX, rocketH, rocketRestY: groundY - S * 0.035 - rocketH * 0.5 };
}

/** Dusk sky drawn OVER the starfield: transparent at the top, warm near the horizon. */
export function duskSky(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number, night = false) {
  if (alpha <= 0) return;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (night) {
    g.addColorStop(0, 'rgba(16,27,50,0)');
    g.addColorStop(0.6, 'rgba(38,53,79,0.35)');
    g.addColorStop(0.82, 'rgba(70,72,120,0.55)');
  } else {
    g.addColorStop(0, 'rgba(16,27,50,0)');
    g.addColorStop(0.35, 'rgba(46,61,99,0.55)');
    g.addColorStop(0.65, 'rgba(142,127,176,0.8)');
    g.addColorStop(0.82, 'rgba(233,183,107,0.85)');
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function tree(ctx: CanvasRenderingContext2D, x: number, groundY: number, s: number, seed: number) {
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#4A3A34';
  ctx.fillRect(x - s * 0.07, groundY - s * 0.55, s * 0.14, s * 0.56);
  const blobs: [number, number, number][] = [
    [0, -0.95, 0.42],
    [-0.28, -0.7, 0.32],
    [0.3, -0.72, 0.33],
    [0.05, -0.62, 0.34],
  ];
  for (const [bx, by, br] of blobs) {
    ctx.fillStyle = rnd() > 0.5 ? '#4E7A63' : '#5A8A6E';
    ctx.beginPath();
    ctx.arc(x + bx * s, groundY + by * s, br * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(244,232,208,0.12)';
  ctx.beginPath();
  ctx.arc(x - s * 0.12, groundY - s * 1.05, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

/** Ground, school, trees and launch pad. `dy` shifts the whole world (lift-off pan). */
export function drawSchoolWorld(ctx: CanvasRenderingContext2D, w: number, h: number, dy: number, night: boolean) {
  const L = schoolLayout(w, h);
  const S = Math.min(w, h);
  ctx.save();
  ctx.translate(0, dy);
  const gy = L.groundY;

  // Rolling ground.
  const gg = ctx.createLinearGradient(0, gy - S * 0.05, 0, h);
  gg.addColorStop(0, night ? '#35594C' : '#4A7A62');
  gg.addColorStop(1, night ? '#1F3836' : '#2C4A45');
  ctx.fillStyle = gg;
  ctx.beginPath();
  ctx.moveTo(0, gy + S * 0.02);
  ctx.quadraticCurveTo(w * 0.25, gy - S * 0.03, w * 0.5, gy);
  ctx.quadraticCurveTo(w * 0.75, gy + S * 0.025, w, gy - S * 0.01);
  ctx.lineTo(w, h * 1.6);
  ctx.lineTo(0, h * 1.6);
  ctx.closePath();
  ctx.fill();

  // School building.
  const bw = L.schoolW;
  const bx = L.schoolX - bw / 2;
  const bh = S * 0.24;
  const by = gy - bh;
  const brick = night ? '#A86A58' : '#C47E63';
  const trim = '#F1E4CC';
  ctx.fillStyle = 'rgba(10,14,28,0.35)';
  ctx.fillRect(bx + S * 0.012, by + S * 0.012, bw, bh);
  ctx.fillStyle = brick;
  ctx.fillRect(bx, by, bw, bh);
  // subtle brick courses
  ctx.strokeStyle = 'rgba(80,40,30,0.18)';
  ctx.lineWidth = 1;
  for (let y = by + S * 0.018; y < gy; y += S * 0.018) {
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(bx + bw, y);
    ctx.stroke();
  }
  // flat roof with parapet
  ctx.fillStyle = '#3B4660';
  ctx.fillRect(bx - S * 0.01, by - S * 0.022, bw + S * 0.02, S * 0.026);
  // central entrance block with a gable
  const ew = bw * 0.24;
  const ex = L.schoolX - ew / 2;
  const eh = bh * 1.18;
  const ey = gy - eh;
  ctx.fillStyle = night ? '#B37462' : '#CF8A6D';
  ctx.fillRect(ex, ey, ew, eh);
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(ex - S * 0.014, ey);
  ctx.lineTo(L.schoolX, ey - ew * 0.38);
  ctx.lineTo(ex + ew + S * 0.014, ey);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3B4660';
  ctx.beginPath();
  ctx.moveTo(ex + S * 0.006, ey - S * 0.004);
  ctx.lineTo(L.schoolX, ey - ew * 0.3);
  ctx.lineTo(ex + ew - S * 0.006, ey - S * 0.004);
  ctx.closePath();
  ctx.fill();
  // round window in the gable area
  ctx.fillStyle = night ? '#F6CF84' : '#F3C77A';
  ctx.beginPath();
  ctx.arc(L.schoolX, ey + eh * 0.2, ew * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.max(2, S * 0.005);
  ctx.stroke();
  // double door
  const dw = ew * 0.46;
  const dh = bh * 0.42;
  ctx.fillStyle = trim;
  ctx.fillRect(L.schoolX - dw / 2 - S * 0.006, gy - dh - S * 0.006, dw + S * 0.012, dh + S * 0.006);
  ctx.fillStyle = K_BLUE_DARK;
  ctx.fillRect(L.schoolX - dw / 2, gy - dh, dw, dh);
  ctx.strokeStyle = trim;
  ctx.beginPath();
  ctx.moveTo(L.schoolX, gy - dh);
  ctx.lineTo(L.schoolX, gy);
  ctx.stroke();
  // windows, warm and lit
  const lit = night ? '#F6CF84' : '#F3C77A';
  const cols = 3;
  const rows = 2;
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? bx + bw * 0.05 : ex + ew + bw * 0.04;
    const span = (bw - ew) / 2 - bw * 0.09;
    const ww = (span / cols) * 0.62;
    const wh = bh * 0.26;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = x0 + (span / cols) * c + (span / cols - ww) / 2;
        const wy = by + bh * 0.14 + r * bh * 0.42;
        ctx.fillStyle = 'rgba(243,199,122,0.18)';
        ctx.fillRect(wx - S * 0.008, wy - S * 0.008, ww + S * 0.016, wh + S * 0.016);
        ctx.fillStyle = lit;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(2, S * 0.004);
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.beginPath();
        ctx.moveTo(wx + ww / 2, wy);
        ctx.lineTo(wx + ww / 2, wy + wh);
        ctx.stroke();
      }
    }
  }
  // path to the door
  ctx.fillStyle = 'rgba(241,228,204,0.35)';
  ctx.beginPath();
  ctx.moveTo(L.schoolX - dw * 0.45, gy);
  ctx.lineTo(L.schoolX + dw * 0.45, gy);
  ctx.lineTo(L.schoolX + dw * 1.3, h * 1.2);
  ctx.lineTo(L.schoolX - dw * 1.3, h * 1.2);
  ctx.closePath();
  ctx.fill();

  tree(ctx, bx - S * 0.07, gy + S * 0.01, S * 0.16, 3);
  tree(ctx, bx + bw + S * 0.06, gy + S * 0.005, S * 0.13, 7);

  // Launch pad with a small gantry.
  const pw = L.rocketH * 0.62;
  const padTop = gy - S * 0.035;
  ctx.fillStyle = '#5B6478';
  ctx.fillRect(L.padX - pw / 2, padTop, pw, S * 0.035);
  ctx.fillStyle = '#7A8399';
  ctx.fillRect(L.padX - pw / 2, padTop, pw, S * 0.008);
  const gx = L.padX + L.rocketH * 0.3;
  const gTop = padTop - L.rocketH * 0.72;
  ctx.strokeStyle = '#8A93A8';
  ctx.lineWidth = Math.max(3, S * 0.006);
  ctx.beginPath();
  ctx.moveTo(gx, padTop);
  ctx.lineTo(gx, gTop);
  ctx.moveTo(gx + S * 0.03, padTop);
  ctx.lineTo(gx + S * 0.03, gTop);
  for (let y = padTop; y > gTop; y -= S * 0.04) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + S * 0.03, y - S * 0.04);
  }
  ctx.stroke();
  ctx.restore();
}

/** Classic rounded rocket, cream body with K-Blue nose and fins. Centre (x, y), height H. */
export function drawRocket(ctx: CanvasRenderingContext2D, x: number, y: number, H: number, flame: number, t: number, tilt = 0) {
  const W = H * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const top = -H / 2;
  const bodyTop = top + H * 0.3;
  const bodyBot = H * 0.32;
  const lw = Math.max(2, H * 0.018);

  // Flame (soft, gentle flicker).
  if (flame > 0.01) {
    const fl = H * (0.22 + 0.18 * flame) * (1 + 0.06 * Math.sin(t * 0.03) + 0.04 * Math.sin(t * 0.071));
    const fy = bodyBot + H * 0.08;
    const g = ctx.createLinearGradient(0, fy, 0, fy + fl);
    g.addColorStop(0, `rgba(255,244,179,${0.95 * flame})`);
    g.addColorStop(0.45, `rgba(233,183,107,${0.85 * flame})`);
    g.addColorStop(1, 'rgba(233,140,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-W * 0.26, fy);
    ctx.quadraticCurveTo(-W * 0.3, fy + fl * 0.5, 0, fy + fl);
    ctx.quadraticCurveTo(W * 0.3, fy + fl * 0.5, W * 0.26, fy);
    ctx.closePath();
    ctx.fill();
  }

  // Fins.
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = sgn < 0 ? K_BLUE : K_BLUE_DARK;
    ctx.beginPath();
    ctx.moveTo(sgn * W * 0.45, bodyBot - H * 0.2);
    ctx.quadraticCurveTo(sgn * W * 0.95, bodyBot - H * 0.02, sgn * W * 0.95, bodyBot + H * 0.12);
    ctx.lineTo(sgn * W * 0.42, bodyBot + H * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Nozzle.
  ctx.fillStyle = '#6B7388';
  ctx.beginPath();
  ctx.moveTo(-W * 0.26, bodyBot);
  ctx.lineTo(W * 0.26, bodyBot);
  ctx.lineTo(W * 0.32, bodyBot + H * 0.08);
  ctx.lineTo(-W * 0.32, bodyBot + H * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Body (lit from the upper left).
  const body = new Path2D();
  body.moveTo(0, top);
  body.bezierCurveTo(W * 0.42, top + H * 0.08, W * 0.5, bodyTop - H * 0.05, W * 0.5, bodyTop);
  body.lineTo(W * 0.46, bodyBot);
  body.lineTo(-W * 0.46, bodyBot);
  body.lineTo(-W * 0.5, bodyTop);
  body.bezierCurveTo(-W * 0.5, bodyTop - H * 0.05, -W * 0.42, top + H * 0.08, 0, top);
  body.closePath();
  const bg = ctx.createLinearGradient(-W / 2, 0, W / 2, 0);
  bg.addColorStop(0, '#FBF3E2');
  bg.addColorStop(0.55, '#EDE0C6');
  bg.addColorStop(1, '#C7BBA6');
  ctx.fillStyle = bg;
  ctx.fill(body);
  // Blue nose cap (clipped to body).
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = K_BLUE;
  ctx.fillRect(-W, top - 2, W * 2, H * 0.17);
  ctx.fillStyle = '#E9B76B';
  ctx.fillRect(-W, bodyBot - H * 0.1, W * 2, H * 0.045);
  ctx.restore();
  ctx.stroke(body);

  // Porthole.
  const wy = top + H * 0.36;
  ctx.fillStyle = '#F1E4CC';
  ctx.beginPath();
  ctx.arc(0, wy, W * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const wg = ctx.createRadialGradient(-W * 0.06, wy - W * 0.06, 0, 0, wy, W * 0.17);
  wg.addColorStop(0, '#CDE9F2');
  wg.addColorStop(1, '#5FA6C0');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(0, wy, W * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Soft exhaust puffs on the pad (world coordinates), progress p in 0..1. */
export function drawPuffs(ctx: CanvasRenderingContext2D, x: number, y: number, S: number, p: number) {
  if (p <= 0) return;
  const rnd = mulberry32(55);
  for (let i = 0; i < 18; i++) {
    const side = rnd() > 0.5 ? 1 : -1;
    const delay = rnd() * 0.35;
    const q = Math.max(0, Math.min(1, (p - delay) / 0.65));
    if (q <= 0) continue;
    const dx = side * (0.02 + rnd() * 0.16) * S * q;
    const dyp = -rnd() * 0.04 * S * q;
    const r = S * (0.02 + rnd() * 0.03) * (0.5 + q);
    ctx.fillStyle = `rgba(236,228,214,${0.55 * (1 - q)})`;
    ctx.beginPath();
    ctx.arc(x + dx, y + dyp, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

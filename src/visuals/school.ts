import { mulberry32 } from './rng';

/**
 * Illustrated school + rocket for the opening and the finale.
 * The school is a simplified drawing of the Montclair Kimberley Academy primary
 * building, from the presenter's reference photos: low pavilion with a grey
 * panelled upper storey, brick + glass ground floor under a flat canopy on thin
 * dark posts, the name above the canopy, a two-storey brick wing to the right,
 * coloured bollards along the kerb and big trees behind.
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
  const left = w * 0.045;
  const right = w * (aspect < 1.5 ? 0.66 : 0.635);
  const schoolW = right - left;
  const schoolX = (left + right) / 2;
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

  drawMKA(ctx, L, S, night);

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

function brickFill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, S: number, night: boolean) {
  ctx.fillStyle = night ? '#7E4A40' : '#9A5646';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = night ? 'rgba(30,14,12,0.22)' : 'rgba(50,20,15,0.2)';
  ctx.lineWidth = 1;
  for (let yy = y + S * 0.012; yy < y + h; yy += S * 0.012) {
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x + w, yy);
    ctx.stroke();
  }
}

function litWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, S: number, night: boolean, frame = '#22262E') {
  ctx.fillStyle = frame;
  ctx.fillRect(x - S * 0.004, y - S * 0.004, w + S * 0.008, h + S * 0.008);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, night ? '#F6CF84' : '#F0C27A');
  g.addColorStop(1, night ? '#E9B76B' : '#D9A766');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function bigTree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number, night: boolean) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 7; i++) {
    const bx = x + (rnd() - 0.5) * s * 1.3;
    const by = y - rnd() * s * 0.55;
    const r = s * (0.28 + rnd() * 0.22);
    ctx.fillStyle = night ? (rnd() > 0.5 ? '#2C4A3F' : '#335446') : rnd() > 0.5 ? '#3F6A52' : '#4A775C';
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The MKA primary building (see file header). */
function drawMKA(ctx: CanvasRenderingContext2D, L: SchoolLayout, S: number, night: boolean) {
  const gy = L.groundY;
  const left = L.schoolX - L.schoolW / 2;
  const T = L.schoolW;
  const mainW = T * 0.7;
  const lowH = S * 0.115; // brick + glass ground floor
  const upH = S * 0.115; // panelled upper storey
  const mainTop = gy - lowH - upH;
  const wingX = left + mainW - T * 0.03;
  const wingW = left + T - wingX;
  const wingH = S * 0.205;

  // Big trees behind the building.
  bigTree(ctx, left + T * 0.12, mainTop + S * 0.01, S * 0.16, 11, night);
  bigTree(ctx, left + mainW * 0.95, mainTop + S * 0.02, S * 0.12, 12, night);
  bigTree(ctx, left + T * 0.98, gy - wingH + S * 0.01, S * 0.12, 13, night);

  // Two-storey brick wing (right, set back).
  brickFill(ctx, wingX, gy - wingH, wingW, wingH, S, night);
  ctx.fillStyle = '#3A3F4A';
  ctx.fillRect(wingX - S * 0.004, gy - wingH - S * 0.008, wingW + S * 0.008, S * 0.01);
  const cols = 3;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      const cw = (wingW - T * 0.04) / cols;
      const ww = cw * 0.5;
      const wx = wingX + T * 0.04 + c * cw + (cw - ww) / 2;
      const wy = gy - wingH + wingH * (0.16 + r * 0.46);
      litWindow(ctx, wx, wy, ww, wingH * 0.22, S, night);
    }
  }

  // Main pavilion — ground floor brick with a long glass front.
  ctx.fillStyle = 'rgba(10,14,28,0.3)';
  ctx.fillRect(left + S * 0.01, mainTop + S * 0.01, mainW, lowH + upH);
  brickFill(ctx, left, gy - lowH, mainW, lowH, S, night);
  const gx0 = left + mainW * 0.2;
  const gx1 = left + mainW * 0.93;
  const gTop = gy - lowH * 0.78;
  litWindow(ctx, gx0, gTop, gx1 - gx0, lowH * 0.78, S, night, '#2A2F38');
  ctx.strokeStyle = '#2A2F38';
  ctx.lineWidth = Math.max(2, S * 0.004);
  for (let x = gx0; x < gx1; x += S * 0.045) {
    ctx.beginPath();
    ctx.moveTo(x, gTop);
    ctx.lineTo(x, gy);
    ctx.stroke();
  }

  // Upper storey: grey-taupe panels with fine horizontal ribs and a louvred end.
  const panel = night ? '#7D7B72' : '#A8A596';
  ctx.fillStyle = panel;
  ctx.fillRect(left, mainTop, mainW, upH);
  ctx.strokeStyle = night ? 'rgba(20,20,20,0.18)' : 'rgba(40,40,30,0.16)';
  ctx.lineWidth = 1;
  for (let y = mainTop + S * 0.006; y < mainTop + upH; y += S * 0.006) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + mainW, y);
    ctx.stroke();
  }
  ctx.strokeStyle = night ? 'rgba(20,20,20,0.35)' : 'rgba(40,40,30,0.3)';
  ctx.lineWidth = Math.max(1, S * 0.002);
  for (let x = left + mainW * 0.11; x < left + mainW; x += S * 0.034) {
    ctx.beginPath();
    ctx.moveTo(x, mainTop);
    ctx.lineTo(x, mainTop + upH);
    ctx.stroke();
  }
  // louvred left end
  ctx.fillStyle = night ? '#6A6961' : '#8F8C80';
  ctx.fillRect(left, mainTop + upH * 0.12, mainW * 0.1, upH * 0.88);
  ctx.strokeStyle = 'rgba(30,30,30,0.35)';
  for (let y = mainTop + upH * 0.16; y < mainTop + upH; y += S * 0.009) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + mainW * 0.1, y);
    ctx.stroke();
  }
  // dark upper windows
  ctx.fillStyle = night ? '#1E2430' : '#2B3240';
  ctx.fillRect(left + mainW * 0.24, mainTop + upH * 0.14, mainW * 0.2, upH * 0.42);
  ctx.fillRect(left + mainW * 0.55, mainTop + upH * 0.14, mainW * 0.2, upH * 0.42);
  ctx.fillStyle = 'rgba(205,233,242,0.12)';
  ctx.fillRect(left + mainW * 0.24, mainTop + upH * 0.14, mainW * 0.2, upH * 0.12);
  ctx.fillRect(left + mainW * 0.55, mainTop + upH * 0.14, mainW * 0.2, upH * 0.12);
  // roof edge
  ctx.fillStyle = '#3A3F4A';
  ctx.fillRect(left - S * 0.003, mainTop - S * 0.006, mainW + S * 0.006, S * 0.008);

  // Flat canopy on thin dark posts.
  const cy = gy - lowH;
  const cx0 = left - S * 0.015;
  const cx1 = left + mainW * 0.97;
  ctx.fillStyle = '#2A2F38';
  ctx.fillRect(cx0, cy - S * 0.004, cx1 - cx0, S * 0.012);
  ctx.fillStyle = night ? 'rgba(246,207,132,0.18)' : 'rgba(240,194,122,0.14)';
  ctx.fillRect(cx0, cy + S * 0.008, cx1 - cx0, S * 0.012);
  ctx.fillStyle = '#2A2F38';
  const postW = Math.max(2, S * 0.006);
  for (let i = 0; i <= 7; i++) {
    const px = cx0 + S * 0.02 + ((cx1 - cx0 - S * 0.04) * i) / 7;
    ctx.fillRect(px - postW / 2, cy, postW, lowH + S * 0.012);
  }

  // Name above the canopy, in silver letters.
  const text = 'MONTCLAIR KIMBERLEY ACADEMY';
  const maxW = mainW * 0.8;
  let fs = S * 0.028;
  ctx.font = `600 ${fs}px Nunito, system-ui, sans-serif`;
  const tw = ctx.measureText(text).width;
  if (tw > maxW) {
    fs *= maxW / tw;
    ctx.font = `600 ${fs}px Nunito, system-ui, sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(20,20,26,0.45)';
  ctx.fillText(text, left + mainW * 0.55 + 1.5, cy - S * 0.012 + 1.5);
  ctx.fillStyle = '#F1F1EE';
  ctx.fillText(text, left + mainW * 0.55, cy - S * 0.012);

  // Kerb, drive and the coloured bollards.
  ctx.fillStyle = night ? 'rgba(120,126,136,0.55)' : 'rgba(150,156,164,0.6)';
  ctx.fillRect(left - S * 0.02, gy, T + S * 0.03, S * 0.012);
  const bollards = ['#2E8B57', '#D9443B', '#E9C23B', '#2F6FB8'];
  const bh = S * 0.04;
  const bwid = S * 0.012;
  bollards.forEach((col, i) => {
    const x = left + mainW * (0.36 + i * 0.13);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(x - bwid / 2, gy + S * 0.012 - bh, bwid, bh, [bwid / 2, bwid / 2, 1, 1]);
    ctx.fill();
  });
  // Shrubs along the front.
  const rnd = mulberry32(21);
  for (let i = 0; i < 9; i++) {
    const x = left + (mainW * 0.32 * i) / 8 - S * 0.02;
    const r = S * (0.022 + rnd() * 0.015);
    ctx.fillStyle = night ? '#2F5242' : rnd() > 0.5 ? '#4E7A57' : '#5B8A60';
    ctx.beginPath();
    ctx.arc(x, gy + S * 0.005 - r * 0.6, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

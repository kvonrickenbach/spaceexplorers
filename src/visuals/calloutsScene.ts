import { CALLOUTS, type CalloutMarker, type CalloutSetId, type CalloutStep } from '../content/callouts';
import { photoById, type ResolvedPhoto } from '../content/content';
import { bigText } from './finaleScene';
import { placeholderFor } from './placeholderPhotos';
import { clamp, easeInOut } from './rng';
import { FONT, smallLabel, type View } from './scenes';

const GOLD = '#FFD37A';
const CREAM = '#F4E8D0';
const ROSE = '#FF9EC4';

const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

const imgs = new Map<string, HTMLImageElement>();
function img(p: ResolvedPhoto): HTMLImageElement {
  const src = p.src ?? placeholderFor(p);
  let im = imgs.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    imgs.set(src, im);
  }
  return im;
}

type Box = { x: number; y: number; w: number; h: number };

export function calloutPhotoBox(w: number, h: number, aspect: number, labelRoom = 0): Box {
  const maxH = h * 0.9;
  // labelRoom: keep at least this much (× short edge) free on each side for the labels
  const maxW = labelRoom ? Math.min(w * 0.62, w - 2 * labelRoom * Math.min(w, h)) : w * 0.62;
  let bw = maxW;
  let bh = bw / aspect;
  if (bh > maxH) {
    bh = maxH;
    bw = bh * aspect;
  }
  return { x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh };
}

/** Deterministic little offsets for the twinkling baby stars. */
const TWINKLES: [number, number, number][] = [
  [0, 0, 1],
  [-0.45, -0.3, 0.7],
  [0.5, -0.15, 0.8],
  [0.2, 0.5, 0.6],
  [-0.35, 0.45, 0.75],
  [0.7, 0.35, 0.55],
  [-0.7, 0.05, 0.6],
  [0.1, -0.65, 0.65],
];

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6);
  g.addColorStop(0, 'rgba(255,250,230,0.9)');
  g.addColorStop(0.3, 'rgba(255,230,160,0.35)');
  g.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFBEA';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.28;
    ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function glowStroke(ctx: CanvasRenderingContext2D, color: string, lw: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = lw * 3;
}

function drawMarker(v: View, m: CalloutMarker, box: Box, p: number) {
  const { ctx, S, now } = v;
  const u = Math.min(box.w, box.h);
  const X = (x: number) => box.x + x * box.w;
  const Y = (y: number) => box.y + y * box.h;
  const lw = Math.max(2.5, S * 0.0045);
  ctx.save();
  switch (m.kind) {
    case 'ring': {
      const sweep = easeInOut(smooth(0, 0.6, p));
      const pulse = 1 + 0.05 * Math.sin(now / 260) * smooth(0.6, 1, p);
      glowStroke(ctx, GOLD, lw);
      ctx.beginPath();
      ctx.arc(X(m.x), Y(m.y), m.r * u * pulse, -Math.PI / 2, -Math.PI / 2 + sweep * Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'rays': {
      const grow = easeInOut(smooth(0.3, 0.9, p));
      glowStroke(ctx, 'rgba(255,211,122,0.75)', lw * 0.6);
      ctx.setLineDash([lw * 1.5, lw * 1.8]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.2;
        const r0 = m.r * u * 1.15;
        const r1 = r0 + m.len * u * grow;
        if (grow < 0.02) continue;
        ctx.beginPath();
        ctx.moveTo(X(m.x) + Math.cos(a) * r0, Y(m.y) + Math.sin(a) * r0);
        ctx.lineTo(X(m.x) + Math.cos(a) * r1, Y(m.y) + Math.sin(a) * r1);
        ctx.stroke();
      }
      break;
    }
    case 'twinkle': {
      const rr = m.r * u;
      TWINKLES.forEach(([dx, dy, s], i) => {
        const appear = smooth(i * 0.08, i * 0.08 + 0.3, p);
        const tw = 0.75 + 0.25 * Math.sin(now / 300 + i * 1.7);
        sparkle(ctx, X(m.x) + dx * rr, Y(m.y) + dy * rr, S * 0.018 * s * tw, appear);
      });
      break;
    }
    case 'blow': {
      const rr = m.r * u;
      const cx = X(m.x);
      const cy = Y(m.y);
      // three puffs ripple out to the edge of the hole, then a dashed edge holds
      for (let k = 0; k < 3; k++) {
        const t = clamp((p - k * 0.18) / 0.6);
        if (t <= 0 || t >= 1) continue;
        ctx.save();
        ctx.globalAlpha *= 1 - t;
        glowStroke(ctx, CREAM, lw * (1.4 - t));
        ctx.beginPath();
        ctx.arc(cx, cy, rr * easeInOut(t), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // little wind arrows pushing outwards
      const go = easeInOut(smooth(0.05, 0.85, p));
      ctx.save();
      ctx.globalAlpha *= 1 - smooth(0.8, 1, p) * 0.55;
      glowStroke(ctx, GOLD, lw * 0.8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const d = rr * (0.35 + 0.55 * go);
        const ax = cx + Math.cos(a) * d;
        const ay = cy + Math.sin(a) * d;
        const L = rr * 0.16;
        ctx.beginPath();
        ctx.moveTo(ax - Math.cos(a) * L, ay - Math.sin(a) * L);
        ctx.lineTo(ax, ay);
        ctx.moveTo(ax + Math.cos(a + 2.5) * L * 0.5, ay + Math.sin(a + 2.5) * L * 0.5);
        ctx.lineTo(ax, ay);
        ctx.lineTo(ax + Math.cos(a - 2.5) * L * 0.5, ay + Math.sin(a - 2.5) * L * 0.5);
        ctx.stroke();
      }
      ctx.restore();
      const edge = smooth(0.7, 1, p);
      if (edge > 0.01) {
        ctx.save();
        ctx.globalAlpha *= edge;
        glowStroke(ctx, GOLD, lw * 0.8);
        ctx.setLineDash([lw * 2.5, lw * 2.5]);
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const word = smooth(0, 0.12, p) * (1 - smooth(0.6, 0.85, p));
      bigText(v, 'BLOW!', cx, cy - rr * 1.35, S * 0.11, word, GOLD, 0.85 + 0.15 * smooth(0, 0.2, p));
      break;
    }
    case 'path': {
      const pts = m.pts.map(([x, y]) => [X(x), Y(y)] as const);
      const lens: number[] = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        lens.push(l);
        total += l;
      }
      let left = total * easeInOut(smooth(0, 0.8, p));
      glowStroke(ctx, GOLD, lw);
      ctx.setLineDash([lw * 2.4, lw * 2]);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length && left > 0; i++) {
        const f = Math.min(1, left / lens[i - 1]);
        ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
        left -= lens[i - 1];
      }
      ctx.stroke();
      break;
    }
    case 'blackhole': {
      const rr = m.r * u;
      const cx = X(m.x);
      const cy = Y(m.y);
      const a = smooth(0, 0.5, p);
      const pulse = 1 + 0.08 * Math.sin(now / 240);
      // a dashed target ring: the hole itself is far too small to photograph
      ctx.save();
      ctx.globalAlpha *= a;
      glowStroke(ctx, GOLD, lw);
      ctx.setLineDash([lw * 2, lw * 2]);
      ctx.beginPath();
      ctx.arc(cx, cy, rr * 2.2 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      // cartoon black hole: a dark dot with a glowing swirl
      const s = easeInOut(smooth(0.3, 0.9, p));
      ctx.save();
      ctx.globalAlpha *= s;
      ctx.translate(cx, cy);
      ctx.rotate(now / 900);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,170,90,0.9)';
      ctx.lineWidth = rr * 0.28;
      ctx.beginPath();
      ctx.ellipse(0, 0, rr * 1.15 * s, rr * 0.5 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(0, 0, rr * 0.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'petals': {
      const cx = X(m.x);
      const cy = Y(m.y);
      const R = m.r * u;
      glowStroke(ctx, ROSE, lw);
      for (let i = 0; i < m.n; i++) {
        const t = easeInOut(smooth(i / m.n * 0.6, i / m.n * 0.6 + 0.4, p));
        if (t <= 0.01) continue;
        const a = (i / m.n) * Math.PI * 2 - Math.PI / 2;
        const pr = R * 0.45;
        const px = cx + Math.cos(a) * R * 0.66;
        const py = cy + Math.sin(a) * R * 0.66;
        ctx.beginPath();
        ctx.arc(px, py, pr, a - Math.PI * 0.62, a - Math.PI * 0.62 + Math.PI * 1.24 * t);
        ctx.stroke();
      }
      break;
    }
    case 'question':
      break;
  }
  ctx.restore();
}

function markerAnchors(step: CalloutStep, box: Box): { x: number; y: number; r: number }[] {
  const u = Math.min(box.w, box.h);
  if (step.noLine) return [];
  if (step.to) return [{ x: box.x + step.to[0] * box.w, y: box.y + step.to[1] * box.h, r: 0.04 * u }];
  const out: { x: number; y: number; r: number }[] = [];
  for (const m of step.markers) {
    if (m.kind === 'question' || m.kind === 'path' || m.kind === 'rays') continue;
    const r = m.kind === 'blackhole' ? m.r * 2.2 : m.kind === 'petals' ? m.r * 1.05 : m.r;
    out.push({ x: box.x + m.x * box.w, y: box.y + m.y * box.h, r: r * u });
    if (m.kind !== 'ring') break;
  }
  return out;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const wd of words) {
    const t = cur ? `${cur} ${wd}` : wd;
    if (cur && ctx.measureText(t).width > maxW) {
      lines.push(cur);
      cur = wd;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawLabel(v: View, step: CalloutStep, box: Box, p: number, dim: number) {
  const { ctx, w, S } = v;
  const a = smooth(0.35, 0.75, p) * dim;
  if (a <= 0.01) return;
  const px = Math.round(clamp(S * 0.036, 18, 46));
  ctx.save();
  ctx.font = `800 ${px}px ${FONT}`;
  const side = step.lx < 0 ? 'left' : step.lx > 1 ? 'right' : 'inside';
  const gap = S * 0.03;
  const maxW = side === 'left' ? box.x - gap * 2 : side === 'right' ? w - (box.x + box.w) - gap * 2 : box.w * 0.8;
  const lines = wrap(ctx, step.label, Math.max(px * 5, maxW - px * 1.2));
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const bw = tw + px * 1.2;
  const lh = px * 1.18;
  const bh = lines.length * lh + px * 0.7;
  const bx = side === 'left' ? box.x - gap - bw : side === 'right' ? box.x + box.w + gap : box.x + step.lx * box.w - bw / 2;
  const by = clamp(box.y + step.ly * box.h - bh / 2, S * 0.02, v.h - bh - S * 0.02);
  // connector
  for (const tgt of markerAnchors(step, box)) {
    const sx = side === 'left' ? bx + bw : side === 'right' ? bx : bx + bw / 2;
    const sy = by + bh / 2;
    const d = Math.hypot(tgt.x - sx, tgt.y - sy) || 1;
    const ex = tgt.x - ((tgt.x - sx) / d) * tgt.r * 1.08;
    const ey = tgt.y - ((tgt.y - sy) / d) * tgt.r * 1.08;
    const f = easeInOut(smooth(0.3, 0.7, p));
    ctx.save();
    ctx.globalAlpha *= dim * smooth(0.3, 0.4, p);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(2, S * 0.0028);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (ex - sx) * f, sy + (ey - sy) * f);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(6,9,18,0.82)';
  ctx.strokeStyle = 'rgba(255,211,122,0.75)';
  ctx.lineWidth = Math.max(1.5, S * 0.002);
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, px * 0.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + px * 0.6, by + px * 0.35 + lh * (i + 0.5)));
  ctx.restore();
  if (step.markers.some((m) => m.kind === 'question')) {
    const bounce = 1 + 0.06 * Math.sin(v.now / 280);
    bigText(v, '?', bx + bw / 2, by - S * 0.13, S * 0.2, a, GOLD, bounce * (0.6 + 0.4 * smooth(0.35, 0.7, p)));
  }
}

export function drawCalloutsScene(v: View) {
  const { ctx, w, h, S } = v;
  ctx.fillStyle = '#06080C';
  ctx.fillRect(0, 0, w, h);
  const setId = v.c.beat.callouts as CalloutSetId | undefined;
  if (!setId) return;
  const set = CALLOUTS[setId];
  const photo = photoById(set.photoId);
  if (!photo) return;
  const im = img(photo);
  const [cy0, cy1] = set.cropY ?? [0, 1];
  const ch = cy1 - cy0;
  const aspect = im.naturalWidth && im.naturalHeight ? im.naturalWidth / (im.naturalHeight * ch) : 1;
  const box = calloutPhotoBox(w, h, aspect, set.cropY ? 0.34 : 0);
  // the whole photo's box (extends past the screen box when cropped): markers and labels use it
  const full: Box = { x: box.x, y: box.y - (cy0 / ch) * box.h, w: box.w, h: box.h / ch };
  const a = v.c.callouts;
  if (im.complete && im.naturalWidth) {
    ctx.drawImage(im, 0, cy0 * im.naturalHeight, im.naturalWidth, ch * im.naturalHeight, box.x, box.y, box.w, box.h);
  }
  // the photo dims a little once we start pointing at things, so the gold reads
  const dimPhoto = a.stage > 0 ? 0.18 * (a.stage === 1 && a.prevStage === 0 ? a.progress() : 1) : 0;
  if (dimPhoto > 0) {
    ctx.fillStyle = `rgba(6,8,12,${dimPhoto})`;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  const stage = Math.min(a.stage, set.steps.length);
  for (let i = 0; i < stage; i++) {
    const step = set.steps[i];
    const p = i === stage - 1 ? a.progress() : 1;
    for (const m of step.markers) drawMarker(v, m, full, p);
  }
  for (let i = 0; i < stage; i++) {
    const p = i === stage - 1 ? a.progress() : 1;
    drawLabel(v, set.steps[i], full, p, i === stage - 1 ? 1 : 0.7);
  }
  if (stage === 0) {
    smallLabel(v, set.heading, box.x - S * 0.03, box.y + S * 0.04, 'right');
  }
  smallLabel(v, photo.src ? `Real photograph${photo.credit ? ` · ${photo.credit}` : ''}` : 'Placeholder — replace before presentation', w - S * 0.025, h - S * 0.035, 'right');
}

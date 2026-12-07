import type { ResolvedPhoto, ShapeKind } from '../content/content';
import { makeCanvas } from './art';
import { mulberry32 } from './rng';

/*
 * Simple cut-paper silhouettes for the "What is this cloud named after?" game.
 * Every shape lives in a 100 × 100 box centred on (50, 50). The same shape is used
 * for the choice card and for the outline laid over the photo.
 */

type Part = (p: Path2D) => void;
const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0): Part => (p) => {
  p.moveTo(cx + rx * Math.cos(rot), cy + rx * Math.sin(rot));
  p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
};
const svg = (d: string): Part => (p) => p.addPath(new Path2D(d));

const PARTS: Record<ShapeKind, Part[]> = {
  horse: [
    svg(
      'M60 6 L66 0 L70 10 C82 16 90 30 90 48 C90 66 84 82 84 100 L42 100 C44 88 50 78 54 70 C46 68 38 70 30 70 C18 70 8 64 8 56 C8 48 14 44 22 40 C32 34 40 26 46 18 C50 12 54 8 60 6 Z',
    ),
  ],
  elephant: [
    svg('M54 14 C70 4 92 14 94 36 C96 56 84 70 68 68 C62 67 58 62 56 56 Z'),
    ell(46, 36, 24, 23),
    svg('M30 40 C22 54 18 70 20 86 C21 94 29 98 34 93 C32 90 28 90 28 86 C27 72 32 58 42 48 Z'),
  ],
  flame: [
    svg('M50 2 C58 22 78 32 78 60 C78 82 66 98 50 98 C34 98 22 82 22 62 C22 48 30 40 34 28 C38 40 42 44 47 46 C45 32 45 18 50 2 Z'),
  ],
  tree: [
    svg('M50 8 L70 36 L60 36 L78 60 L64 60 L86 86 L14 86 L36 60 L22 60 L40 36 L30 36 Z'),
    svg('M44 84 L56 84 L56 98 L44 98 Z'),
    svg('M50 0 L53 6 L59 6 L54 10 L56 16 L50 12 L44 16 L46 10 L41 6 L47 6 Z'),
  ],
  fish: [ell(44, 50, 34, 20), svg('M74 50 L98 30 L98 70 Z')],
  cat: [ell(50, 58, 32, 30), svg('M22 44 L26 8 L46 30 Z'), svg('M78 44 L74 8 L54 30 Z')],
  rabbit: [ell(50, 70, 26, 24), ell(38, 28, 8, 26, -0.15), ell(62, 28, 8, 26, 0.15)],
  bird: [ell(56, 58, 30, 19), ell(28, 40, 14, 14), svg('M15 38 L2 44 L16 47 Z'), svg('M82 52 L99 42 L95 64 Z')],
  flower: [0, 1, 2, 3, 4, 5].map((i) => ell(50 + Math.cos((i / 6) * Math.PI * 2) * 24, 50 + Math.sin((i / 6) * Math.PI * 2) * 24, 17, 17)).concat([ell(50, 50, 15, 15)]),
};

/** Where a little eye goes (or null). */
const EYE: Partial<Record<ShapeKind, [number, number, number]>> = {
  horse: [52, 30, 3.2],
  elephant: [40, 30, 2.8],
  fish: [24, 46, 3],
  cat: [40, 56, 3],
  rabbit: [42, 68, 2.6],
  bird: [24, 37, 2.4],
};

export const SHAPE_WORD: Record<ShapeKind, string> = {
  horse: 'horse',
  elephant: 'elephant',
  flame: 'fire',
  tree: 'Christmas tree',
  fish: 'fish',
  cat: 'cat',
  rabbit: 'rabbit',
  bird: 'bird',
  flower: 'flower',
};

const pathCache = new Map<ShapeKind, Path2D[]>();
function paths(kind: ShapeKind): Path2D[] {
  let hit = pathCache.get(kind);
  if (!hit) {
    hit = PARTS[kind].map((part) => {
      const p = new Path2D();
      part(p);
      return p;
    });
    pathCache.set(kind, hit);
  }
  return hit;
}

export interface ShapePose {
  x: number;
  y: number;
  /** height of the 100-unit box in pixels */
  size: number;
  rot?: number;
  flip?: boolean;
}

function withPose(ctx: CanvasRenderingContext2D, pose: ShapePose, fn: () => void) {
  ctx.save();
  ctx.translate(pose.x, pose.y);
  if (pose.rot) ctx.rotate(pose.rot);
  const k = pose.size / 100;
  ctx.scale(pose.flip ? -k : k, k);
  ctx.translate(-50, -50);
  fn();
  ctx.restore();
}

/** Offscreen layer so overlapping parts read as ONE silhouette (no seams, no double alpha). */
let layer: HTMLCanvasElement | null = null;
function scratch(wpx: number, hpx: number): CanvasRenderingContext2D {
  if (!layer) layer = makeCanvas(wpx, hpx);
  if (layer.width < wpx) layer.width = wpx;
  if (layer.height < hpx) layer.height = hpx;
  const c = layer.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.shadowBlur = 0;
  c.filter = 'none';
  c.clearRect(0, 0, layer.width, layer.height);
  return c;
}

/** Draws `paint` (in shape units) into a padded offscreen box, then stamps it onto ctx. */
function viaLayer(ctx: CanvasRenderingContext2D, pose: ShapePose, pad: number, paint: (c: CanvasRenderingContext2D, k: number) => void) {
  const t = ctx.getTransform();
  const dpr = Math.hypot(t.a, t.b) || 1;
  const half = pose.size * 0.75 + pad; // rotated 100-unit box fits inside
  const side = Math.ceil(half * 2 * dpr);
  const c = scratch(side, side);
  c.scale(dpr, dpr);
  withPose(c, { ...pose, x: half, y: half }, () => paint(c, pose.size / 100));
  ctx.drawImage(layer!, 0, 0, side, side, pose.x - half, pose.y - half, half * 2, half * 2);
}

/** Solid silhouette (choice cards, placeholders). */
export function fillShape(ctx: CanvasRenderingContext2D, kind: ShapeKind, pose: ShapePose, color: string, eye: string | null = null) {
  viaLayer(ctx, pose, 2, (c) => {
    c.fillStyle = color;
    for (const p of paths(kind)) c.fill(p);
    const e = EYE[kind];
    if (eye && e) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = eye;
      c.beginPath();
      c.arc(e[0], e[1], e[2], 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** Glowing outline of the whole silhouette, laid over the real photo. `lineWidth` in screen pixels. */
export function outlineShape(ctx: CanvasRenderingContext2D, kind: ShapeKind, pose: ShapePose, lineWidth: number) {
  ctx.save();
  ctx.shadowColor = 'rgba(120,220,255,0.9)';
  ctx.shadowBlur = lineWidth * 3;
  viaLayer(ctx, pose, lineWidth * 2, (c, k) => {
    const all = paths(kind);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(214,248,255,1)';
    c.lineWidth = (lineWidth * 2) / k;
    for (const p of all) c.stroke(p);
    // keep only the outer half of the stroke: the union's interior is cut away
    c.globalCompositeOperation = 'destination-out';
    for (const p of all) c.fill(p);
    const e = EYE[kind];
    if (e) {
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = 'rgba(214,248,255,1)';
      c.beginPath();
      c.arc(e[0], e[1], Math.max(e[2], (lineWidth * 0.9) / k), 0, Math.PI * 2);
      c.fill();
    }
  });
  ctx.restore();
}

/** Map a photo-relative pose to screen pixels inside the drawn photo box. */
export function poseOnPhoto(photo: ResolvedPhoto, box: { x: number; y: number; w: number; h: number }): ShapePose {
  const g = photo.game!.pose;
  return { x: box.x + g.x * box.w, y: box.y + g.y * box.h, size: g.h * box.h, rot: g.rot ?? 0, flip: !!g.flip };
}

/**
 * Generated stand-in for a missing game photo: a glowing cloud with the answer's
 * shape hidden in it (dark dust for the horse and the trunk, glowing gas for the flame),
 * in the same place the outline will land. Deliberately rough; stamped PLACEHOLDER.
 */
export function gamePlaceholder(photo: ResolvedPhoto): HTMLCanvasElement {
  const W = 1500;
  const H = 1000;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#040306';
  ctx.fillRect(0, 0, W, H);
  const g = photo.game!;
  const rnd = mulberry32(photo.id.length * 977 + 13);
  const glowRGB = g.answer === 'flame' || g.answer === 'tree' ? ['214,70,60', '120,150,230', '235,120,90'] : ['200,50,70', '230,90,110', '160,40,90'];
  for (let i = 0; i < 70; i++) {
    const x = W * (0.15 + rnd() * 0.7);
    const y = H * (0.1 + rnd() * 0.8);
    const r = 80 + rnd() * 260;
    const col = glowRGB[Math.floor(rnd() * glowRGB.length)];
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${0.08 + rnd() * 0.1})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`;
    ctx.beginPath();
    ctx.arc(rnd() * W, rnd() * H, 0.6 + rnd() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const pose = poseOnPhoto(photo, { x: 0, y: 0, w: W, h: H });
  ctx.save();
  ctx.filter = 'blur(10px)';
  if (g.answer === 'tree') {
    // a faint triangle of young blue-white stars in a red glow
    fillShape(ctx, 'tree', pose, 'rgba(230,90,90,0.35)');
    ctx.filter = 'none';
    const pr = mulberry32(31);
    for (let i = 0; i < 46; i++) {
      const t = pr();
      const y = pose.y - pose.size * 0.4 + t * pose.size * 0.8;
      const half = pose.size * 0.34 * t;
      const x = pose.x + (pr() * 2 - 1) * half;
      ctx.fillStyle = `rgba(210,225,255,${0.6 + pr() * 0.4})`;
      ctx.beginPath();
      ctx.arc(x, y, 2 + pr() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (g.answer === 'flame') {
    fillShape(ctx, 'flame', pose, 'rgba(240,110,80,0.55)');
    fillShape(ctx, 'flame', { ...pose, size: pose.size * 0.6, y: pose.y + pose.size * 0.12 }, 'rgba(255,200,150,0.5)');
  } else {
    // dark dust shape with a faint bright rim
    fillShape(ctx, g.answer, { ...pose, size: pose.size * 1.04 }, 'rgba(255,150,140,0.35)');
    fillShape(ctx, g.answer, pose, 'rgba(6,3,8,0.96)');
  }
  ctx.restore();
  return c;
}

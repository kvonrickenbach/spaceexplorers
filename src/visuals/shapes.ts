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
  jellyfish: [
    svg('M12 52 C12 22 30 6 50 6 C70 6 88 22 88 52 C82 57 76 50 70 56 C64 50 56 57 50 52 C44 57 36 50 30 56 C24 50 18 57 12 52 Z'),
    ...[22, 39, 56, 72].map((x) => svg(`M${x} 50 C${x - 7} 64 ${x + 7} 78 ${x} 98 L${x + 6} 98 C${x + 13} 78 ${x - 1} 64 ${x + 6} 50 Z`)),
  ],
  eagle: [
    svg(
      'M50 8 C56 8 59 13 58 19 C66 22 72 26 80 22 C88 18 94 12 99 10 C96 22 92 30 84 36 C90 36 94 34 97 33 C92 42 84 46 74 47 C80 48 84 48 87 47 C80 55 70 56 62 54 C62 66 64 76 70 88 L58 84 L50 96 L42 84 L30 88 C36 76 38 66 38 54 C30 56 20 55 13 47 C16 48 20 48 26 47 C16 46 8 42 3 33 C6 34 10 36 16 36 C8 30 4 22 1 10 C6 12 12 18 20 22 C28 26 34 22 42 19 C41 13 44 8 50 8 Z',
    ),
    svg('M56 13 L66 17 L57 21 Z'),
  ],
  crab: [
    ell(50, 60, 30, 19),
    svg('M28 54 L17 37 L23 33 L35 50 Z'),
    svg('M72 54 L83 37 L77 33 L65 50 Z'),
    svg('M8 30 C6 18 16 10 26 14 L20 24 L30 22 C30 32 20 38 12 36 Z'),
    svg('M92 30 C94 18 84 10 74 14 L80 24 L70 22 C70 32 80 38 88 36 Z'),
    svg('M22 62 L5 66 L6 70 L22 67 Z'),
    svg('M24 70 L8 79 L10 83 L26 74 Z'),
    svg('M30 76 L18 89 L22 91 L33 79 Z'),
    svg('M78 62 L95 66 L94 70 L78 67 Z'),
    svg('M76 70 L92 79 L90 83 L74 74 Z'),
    svg('M70 76 L82 89 L78 91 L67 79 Z'),
    ell(42, 40, 3.5, 7),
    ell(58, 40, 3.5, 7),
  ],
  cactus: [
    svg('M40 92 L40 20 C40 7 60 7 60 20 L60 92 Z'),
    svg('M40 64 L28 64 C21 64 19 59 19 53 L19 34 C19 25 31 25 31 34 L31 53 L40 53 Z'),
    svg('M60 52 L71 52 L71 28 C71 19 83 19 83 28 L83 47 C83 56 78 62 70 62 L60 62 Z'),
    svg('M26 91 L74 91 L74 98 L26 98 Z'),
  ],
  fish: [ell(44, 50, 34, 20), svg('M74 50 L98 30 L98 70 Z')],
  cat: [ell(50, 58, 32, 30), svg('M22 44 L26 8 L46 30 Z'), svg('M78 44 L74 8 L54 30 Z')],
  rabbit: [ell(50, 70, 26, 24), ell(38, 28, 8, 26, -0.15), ell(62, 28, 8, 26, 0.15)],
  bird: [ell(56, 58, 30, 19), ell(28, 40, 14, 14), svg('M15 38 L2 44 L16 47 Z'), svg('M82 52 L99 42 L95 64 Z')],
  flower: [0, 1, 2, 3, 4, 5].map((i) => ell(50 + Math.cos((i / 6) * Math.PI * 2) * 24, 50 + Math.sin((i / 6) * Math.PI * 2) * 24, 17, 17)).concat([ell(50, 50, 15, 15)]),
};

/** Where the eyes go: one for side views, two for faces seen from the front. */
const EYE: Partial<Record<ShapeKind, [number, number, number][]>> = {
  horse: [[52, 30, 3.2]],
  elephant: [[40, 30, 2.8]],
  fish: [[24, 46, 3]],
  cat: [[39, 54, 3.2], [61, 54, 3.2]],
  rabbit: [[42, 64, 2.8], [58, 64, 2.8]],
  bird: [[24, 37, 2.4]],
};

export const SHAPE_WORD: Record<ShapeKind, string> = {
  horse: 'horse',
  elephant: 'elephant',
  flame: 'fire',
  tree: 'Christmas tree',
  jellyfish: 'jellyfish',
  eagle: 'eagle',
  crab: 'crab',
  cactus: 'cactus',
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
      for (const [ex, ey, er] of e) {
        c.beginPath();
        c.arc(ex, ey, er, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
}

/** Glowing outline of the whole silhouette, laid over the real photo. `lineWidth` in screen pixels. */
export function outlineShape(ctx: CanvasRenderingContext2D, kind: ShapeKind, pose: ShapePose, lineWidth: number, warm = false) {
  const ink = warm ? 'rgba(255,226,170,1)' : 'rgba(214,248,255,1)';
  ctx.save();
  ctx.shadowColor = warm ? 'rgba(233,160,80,0.9)' : 'rgba(120,220,255,0.9)';
  ctx.shadowBlur = lineWidth * 3;
  viaLayer(ctx, pose, lineWidth * 2, (c, k) => {
    const all = paths(kind);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = ink;
    c.lineWidth = (lineWidth * 2) / k;
    for (const p of all) c.stroke(p);
    // keep only the outer half of the stroke: the union's interior is cut away
    c.globalCompositeOperation = 'destination-out';
    for (const p of all) c.fill(p);
    const e = EYE[kind];
    if (e) {
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = ink;
      for (const [ex, ey, er] of e) {
        c.beginPath();
        c.arc(ex, ey, Math.max(er, (lineWidth * 0.9) / k), 0, Math.PI * 2);
        c.fill();
      }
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

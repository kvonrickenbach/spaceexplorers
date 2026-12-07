import type { ResolvedPhoto } from '../content/content';
import { drawIcon, makeCanvas, type IconKind } from './art';
import { FONT } from './scenes';
import { clamp, makeNoise2D, mulberry32 } from './rng';
import { gamePlaceholder } from './shapes';

/**
 * Generated stand-ins used ONLY when a presenter photo is missing. They are
 * deliberately grey/plain, carry a baked "PLACEHOLDER" mark, and the viewer
 * labels them "Placeholder — replace before presentation". Never credited.
 */
const cache = new Map<string, string>();

function moonPlaceholder(): HTMLCanvasElement {
  const W = 1500;
  const H = 1000;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const D = 860;
  const R = D / 2;
  const ox = W / 2 - R;
  const oy = H / 2 - R;
  const img = ctx.getImageData(ox, oy, D, D);
  const d = img.data;
  const n1 = makeNoise2D(71);
  const n2 = makeNoise2D(72);
  const g = mulberry32(73);
  const L = [-0.62, -0.35, 0.7];
  for (let y = 0; y < D; y++) {
    for (let x = 0; x < D; x++) {
      const nx = (x + 0.5 - R) / R;
      const ny = (y + 0.5 - R) / R;
      const rr = nx * nx + ny * ny;
      if (rr > 1) continue;
      const nz = Math.sqrt(1 - rr);
      const lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const u = nx / (0.5 + 0.5 * nz);
      const v = ny / (0.5 + 0.5 * nz);
      const mare = clamp((n1(u * 1.3 + 2, v * 1.3 + 7, 5) - 0.48) * 6);
      const crat = n2(u * 9, v * 9, 4);
      let val = 205 - mare * 70 + (crat - 0.5) * 70 + (g() - 0.5) * 14;
      val *= 0.25 + 0.85 * Math.pow(lam, 0.8);
      const i = (y * D + x) * 4;
      const e = clamp((1 - Math.sqrt(rr)) * R);
      d[i] = d[i + 1] = d[i + 2] = clamp(val, 0, 255);
      d[i + 3] = 255 * e;
    }
  }
  ctx.putImageData(img, ox, oy);
  return c;
}

function genericPlaceholder(photo: ResolvedPhoto): HTMLCanvasElement {
  const W = 1500;
  const H = 1000;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d')!;
  const bg = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.6);
  bg.addColorStop(0, '#1c1f26');
  bg.addColorStop(1, '#050608');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const kind: IconKind = photo.chapterId === 'sun' ? 'sun' : photo.chapterId === 'comet' ? 'comet' : photo.chapterId === 'nebula' ? 'nebula' : photo.chapterId === 'galaxy' ? 'galaxy' : 'moon';
  ctx.globalAlpha = 0.55;
  drawIcon(ctx, kind, W / 2, H * 0.46, 420, false);
  ctx.globalAlpha = 1;
  return c;
}

function stamp(c: HTMLCanvasElement, text: string, bottom = false) {
  const ctx = c.getContext('2d')!;
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(233,183,107,0.85)';
  ctx.fillText(text, 36, bottom ? c.height - 40 : 60);
}

export function placeholderFor(photo: ResolvedPhoto): string {
  const hit = cache.get(photo.id);
  if (hit) return hit;
  const c = photo.game ? gamePlaceholder(photo) : photo.chapterId === 'moon' ? moonPlaceholder() : genericPlaceholder(photo);
  stamp(c, `PLACEHOLDER — ${photo.title ?? photo.id}`, !!photo.game);
  const url = c.toDataURL('image/jpeg', 0.9);
  cache.set(photo.id, url);
  return url;
}

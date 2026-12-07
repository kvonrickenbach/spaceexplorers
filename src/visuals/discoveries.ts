import { drawIcon, type IconKind } from './art';
import { clamp, easeOutBack } from './rng';
import { FONT, type View } from './scenes';

/** The five places to discover, in show order. */
export const DISCOVERIES: { kind: IconKind; name: string }[] = [
  { kind: 'moon', name: 'the Moon' },
  { kind: 'sun', name: 'the Sun' },
  { kind: 'comet', name: 'a comet' },
  { kind: 'nebula', name: 'a nebula' },
  { kind: 'galaxy', name: 'a galaxy' },
];

export interface MeterOpts {
  /** slot size in px */
  size: number;
  /** 0..1 per slot: how far each slot has popped in (default all 1) */
  appear?: (i: number) => number;
  /** which slots show their picture (default: the discovered ones) */
  lit?: (i: number) => boolean;
  /** 0..1 celebration on one slot (a newly found discovery) */
  celebrate?: { i: number; p: number };
  /** a gold ring pulses on this slot ("next stop") */
  next?: number;
}

/**
 * Five slots: a mystery "?" until found, then the place's picture on a lit gold tile.
 * Used on the launch pad (the mission), during each trip (progress) and on the finale.
 */
export function drawDiscoveryMeter(v: View, cx: number, cy: number, o: MeterOpts) {
  const { ctx, now, still } = v;
  const size = o.size;
  const gap = size * 1.28;
  const x0 = cx - (gap * (DISCOVERIES.length - 1)) / 2;
  DISCOVERIES.forEach((d, i) => {
    const ap = o.appear ? o.appear(i) : 1;
    if (ap <= 0.01) return;
    const x = x0 + i * gap;
    const lit = o.lit ? o.lit(i) : v.c.discovered.has(d.kind as never);
    const cel = o.celebrate && o.celebrate.i === i ? o.celebrate.p : -1;
    const sc = (still ? 1 : easeOutBack(clamp(ap))) * (cel >= 0 && cel < 1 && !still ? 1 + 0.35 * Math.sin(cel * Math.PI) : 1);
    ctx.save();
    ctx.translate(x, cy);
    ctx.scale(sc, sc);
    ctx.globalAlpha *= clamp(ap * 1.5);
    const r = size * 0.5;
    // tile
    ctx.fillStyle = lit ? 'rgba(233,183,107,0.95)' : 'rgba(18,26,46,0.85)';
    ctx.strokeStyle = lit ? '#FFE3A6' : 'rgba(255,211,122,0.75)';
    ctx.lineWidth = Math.max(2, size * 0.05);
    ctx.beginPath();
    ctx.roundRect(-r, -r, size, size, size * 0.2);
    ctx.fill();
    ctx.stroke();
    if (lit) {
      drawIcon(ctx, d.kind, 0, 0, size * 0.78, true);
    } else {
      ctx.font = `900 ${Math.round(size * 0.62)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,211,122,0.9)';
      ctx.fillText('?', 0, size * 0.04);
    }
    ctx.restore();
    // sparkles for a new discovery
    if (cel > 0 && cel < 1 && !still) {
      ctx.save();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + cel;
        const rr = size * (0.6 + cel * 0.9);
        ctx.globalAlpha = (1 - cel) * 0.9;
        ctx.fillStyle = k % 2 ? '#FFE3A6' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * rr, cy + Math.sin(a) * rr, size * 0.05 * (1 - cel * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (o.next === i) {
      ctx.save();
      ctx.strokeStyle = '#FFD37A';
      ctx.lineWidth = Math.max(2, size * 0.06);
      ctx.globalAlpha = still ? 1 : 0.55 + 0.45 * Math.sin(now / 220);
      ctx.beginPath();
      ctx.roundRect(x - r * 1.22, cy - r * 1.22, size * 1.22, size * 1.22, size * 0.26);
      ctx.stroke();
      ctx.restore();
    }
  });
  return { left: x0 - size * 0.5, right: x0 + gap * (DISCOVERIES.length - 1) + size * 0.5 };
}

export const discoveryIndex = (chapter: string) => DISCOVERIES.findIndex((d) => d.kind === chapter);

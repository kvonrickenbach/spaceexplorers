import { tag } from './tags';
import { robotSays } from './robot';
import { GAME_TRY_MS, GAME_WIGGLE_MS } from '../chapters/shapesGame';
import type { ResolvedPhoto } from '../content/content';
import { placeholderFor } from './placeholderPhotos';
import { clamp, easeInOut, lerp } from './rng';
import { background, FONT, title, type View } from './scenes';
import { fillShape, outlineShape, poseOnPhoto, type ShapePose } from './shapes';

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

/** Photo box (contain) for a given card visibility t (0 = full screen, 1 = room for cards). */
export function gamePhotoBox(w: number, h: number, aspect: number, t: number) {
  const top = h * 0.035;
  const maxH = lerp(h * 0.93, h * 0.66, t);
  const maxW = w * 0.94;
  let bw = maxW;
  let bh = bw / aspect;
  if (bh > maxH) {
    bh = maxH;
    bw = bh * aspect;
  }
  return { x: (w - bw) / 2, y: top + (maxH - bh) / 2, w: bw, h: bh };
}

/** Choice card rectangles (for drawing and tests). */
export function gameCards(w: number, h: number, t: number) {
  const cardH = h * 0.235;
  const cardW = Math.min(w * 0.2, cardH * 1.2);
  const gap = cardW * 0.22;
  const x0 = w / 2 - (cardW * 3 + gap * 2) / 2;
  const y = h * 0.725 + (1 - t) * h * 0.32;
  return [0, 1, 2].map((i) => ({ x: x0 + i * (cardW + gap), y, w: cardW, h: cardH, icon: cardH * 0.66 }));
}

export function drawShapesScene(v: View) {
  const { ctx, w, h, S, now, still } = v;
  const a = v.c.shapes;
  background(v);
  const item = a.item();
  if (!item?.game) return;
  const g = item.game;
  const im = img(item);
  const aspect = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 1.5;
  const p = a.progress();
  const rp = a.phase === 2 ? a.revealProgress() : p;
  const cardsT = a.phase === 0 ? 0 : a.phase === 1 ? easeInOut(p) : 1;
  const box = gamePhotoBox(w, h, aspect, cardsT);

  // photo (cross-fades in when a new one arrives)
  const photoAlpha = a.phase === 0 && a.index > 0 ? smooth(0, 1, p) : 1;
  ctx.save();
  ctx.globalAlpha *= photoAlpha;
  ctx.fillStyle = '#05070A';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  if (im.complete && im.naturalWidth) ctx.drawImage(im, box.x, box.y, box.w, box.h);
  ctx.restore();
  if (!item.src) {
    // same wording as the photo viewer: never mistaken for a real photo
    const px = Math.round(clamp(S * 0.022, 12, 22));
    ctx.save();
    ctx.font = `700 ${px}px ${FONT}`;
    const text = 'Placeholder — replace before presentation';
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(6,8,12,0.75)';
    ctx.beginPath();
    ctx.roundRect(box.x + box.w - tw - px * 2.2, box.y + box.h - px * 2.4, tw + px * 1.6, px * 1.8, px * 0.9);
    ctx.fill();
    ctx.fillStyle = '#E9B76B';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, box.x + box.w - tw - px * 1.4, box.y + box.h - px * 1.5);
    ctx.restore();
  }

  // the first cloud opens with the game's idea
  if (a.index === 0 && a.phase === 0) {
    const ia = clamp((now - v.c.beatEnteredAt) / 900);
    tag(v, 'Many nebulae are named after animals and plants! Guess what this one is called!', w / 2, box.y + S * 0.07, { side: 'center', maxW: Math.min(box.w * 0.95, w * 0.7), p: ia, icon: 'guess' });
  }

  // the robot's silly guess on the first cloud (the class shouts "NO!")
  if (a.index === 0 && a.phase === 1 && !a.guessed && a.wrong.size === 0 && !a.trying) {
    const size = S * 0.17;
    const cardsLeft = w / 2 - S * 0.52;
    robotSays(v, 'Is it a… CHICKEN?', {
      size,
      x: Math.min(Math.max(w * 0.03, S * 0.03) + size * 0.4, cardsLeft - size * 0.4),
      bubble: 'above',
      mood: 'silly',
      maxW: Math.max(S * 0.3, cardsLeft),
      textSize: 1.15,
      p: still ? 1 : clamp((now - v.c.beatEnteredAt) / 600) * clamp((now - a.phaseStart - 900) / 600) * (a.trying ? 0 : 1),
    });
  }

  // which photo of how many (small, for the presenter)
  const n = a.count;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i === a.index ? 'rgba(244,232,208,0.9)' : 'rgba(244,232,208,0.25)';
    ctx.beginPath();
    ctx.arc(w - S * 0.03 - (n - 1 - i) * S * 0.025, S * 0.03, S * 0.007, 0, Math.PI * 2);
    ctx.fill();
  }

  // choice cards
  const cards = gameCards(w, h, cardsT);
  const ans = a.answerSlot();
  if (cardsT > 0) {
    cards.forEach((c, i) => {
      const wrongAt = a.wrong.get(i);
      let alpha = 1;
      let rot = 0;
      // the wrong picture is away on the cloud until ~88 % of the try; then the card wiggles and dims
      const home = wrongAt === undefined ? 0 : wrongAt + GAME_TRY_MS * 0.88;
      const away = wrongAt !== undefined && now < home;
      if (wrongAt !== undefined && !away) {
        const e = (now - home) / GAME_WIGGLE_MS;
        if (e < 1) rot = Math.sin(e * Math.PI * 4) * 0.09 * (1 - e);
        alpha = lerp(1, 0.45, clamp(e));
      }
      if (a.phase === 2 && i !== ans) alpha = Math.min(alpha, lerp(1, 0.35, smooth(0, 0.4, rp)));
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(c.x + c.w / 2, c.y + c.h / 2);
      ctx.rotate(rot);
      ctx.translate(-c.w / 2, -c.h / 2);
      const right = a.phase === 2 && i === ans;
      ctx.fillStyle = 'rgba(18,28,50,0.94)';
      ctx.strokeStyle = right ? 'rgba(170,236,255,0.95)' : 'rgba(244,232,208,0.35)';
      ctx.lineWidth = right ? Math.max(3, S * 0.006) : Math.max(1.5, S * 0.0025);
      if (right) {
        ctx.shadowColor = 'rgba(120,220,255,0.8)';
        ctx.shadowBlur = S * 0.02;
      }
      ctx.beginPath();
      ctx.roundRect(0, 0, c.w, c.h, S * 0.022);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      // the answer's own picture has flown onto the photo; leave a faint ghost
      const ghost = right ? 1 - 0.75 * smooth(0, 0.25, rp) : away ? 0.25 : 1;
      ctx.globalAlpha *= ghost;
      fillShape(ctx, g.choices[i], { x: c.w / 2, y: c.h * 0.54, size: c.icon }, '#F4E8D0', '#1B2338');
      ctx.globalAlpha /= ghost;
      // number chip
      const r = S * 0.026;
      ctx.fillStyle = '#E9B76B';
      ctx.beginPath();
      ctx.arc(r * 1.3, r * 1.3, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1B2338';
      ctx.font = `800 ${Math.round(r * 1.3)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), r * 1.3, r * 1.36);
      ctx.restore();
    });
  }

  // a wrong guess: its picture flies to where the real shape is, glows warm, "Try again!", flies home
  const tp = a.tryProgress();
  if (a.phase === 1 && a.trying && tp >= 0) {
    const kind = g.choices[a.trying.slot];
    const c = cards[a.trying.slot];
    const from: ShapePose = { x: c.x + c.w / 2, y: c.y + c.h * 0.54, size: c.icon, rot: 0, flip: false };
    const target = poseOnPhoto(item, box);
    const to: ShapePose = { x: target.x, y: target.y, size: Math.max(target.size, box.h * 0.4), rot: 0, flip: false };
    const out = easeInOut(smooth(0, 0.25, tp));
    const back = easeInOut(smooth(0.72, 0.88, tp));
    const f = out * (1 - back);
    const pose: ShapePose = {
      x: lerp(from.x, to.x, f),
      y: lerp(from.y, to.y, f) - Math.sin(f * Math.PI) * S * 0.06,
      size: lerp(from.size, to.size, f),
      rot: 0,
      flip: false,
    };
    const onCloud = smooth(0.2, 0.32, tp) * (1 - smooth(0.66, 0.74, tp));
    const solid = 1 - onCloud;
    if (tp < 0.88 && solid > 0.01) {
      ctx.save();
      ctx.globalAlpha *= solid;
      fillShape(ctx, kind, pose, '#F4E8D0', '#1B2338');
      ctx.restore();
    }
    if (onCloud > 0.01) {
      ctx.save();
      ctx.globalAlpha *= onCloud;
      outlineShape(ctx, kind, { ...pose, x: pose.x + Math.sin(tp * 60) * S * 0.004 * onCloud }, Math.max(3, S * 0.005), true);
      ctx.restore();
    }
    const msgA = smooth(0.3, 0.4, tp) * (1 - smooth(0.7, 0.8, tp));
    if (msgA > 0.01) {
      const text = 'Try again!';
      const ty = box.y + Math.max(S * 0.06, box.h * 0.09);
      const px = Math.round(clamp(S * 0.062 * 0.85, 30, 92));
      ctx.save();
      ctx.globalAlpha *= msgA;
      ctx.font = `800 ${px}px ${FONT}`;
      const tw = ctx.measureText(text).width * 1.06;
      ctx.fillStyle = 'rgba(6,9,18,0.72)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - tw / 2 - px * 0.6, ty - px * 0.8, tw + px * 1.2, px * 1.6, px * 0.8);
      ctx.fill();
      ctx.restore();
      title(v, text, w / 2, ty, 'center', 0.85, msgA);
    }
  }

  // the answer flies from its card onto the cloud and becomes an outline
  if (a.phase === 2 && ans >= 0) {
    const c = cards[ans];
    const from: ShapePose = { x: c.x + c.w / 2, y: c.y + c.h * 0.54, size: c.icon, rot: 0, flip: false };
    const to = poseOnPhoto(item, box);
    const f = easeInOut(smooth(0, 0.6, rp));
    const pose: ShapePose = {
      x: lerp(from.x, to.x, f),
      y: lerp(from.y, to.y, f) - Math.sin(f * Math.PI) * S * 0.06,
      size: lerp(from.size, to.size, f),
      rot: lerp(0, to.rot ?? 0, f),
      flip: to.flip && f > 0.5,
    };
    const solid = 1 - smooth(0.45, 0.75, rp);
    if (solid > 0.01) {
      ctx.save();
      ctx.globalAlpha *= solid;
      fillShape(ctx, g.answer, pose, '#F4E8D0', '#1B2338');
      ctx.restore();
    }
    const line = smooth(0.35, 0.7, rp);
    if (line > 0.01) {
      ctx.save();
      ctx.globalAlpha *= line;
      outlineShape(ctx, g.answer, pose, Math.max(3, S * 0.005));
      ctx.restore();
    }
    // a copy flips and shrinks onto the second, smaller match (the tree's little upside-down Cone)
    const ep = a.echoProgress();
    if (g.echo && ep > 0) {
      const e = g.echo;
      const end: ShapePose = { x: box.x + e.x * box.w, y: box.y + e.y * box.h, size: e.h * box.h, rot: e.rot ?? 0, flip: !!e.flip };
      const f2 = easeInOut(smooth(0, 0.75, ep));
      const ePose: ShapePose = {
        x: lerp(to.x, end.x, f2),
        y: lerp(to.y, end.y, f2),
        size: lerp(to.size, end.size, f2),
        rot: lerp(to.rot ?? 0, end.rot ?? 0, f2),
        flip: end.flip && f2 > 0.5,
      };
      ctx.save();
      ctx.globalAlpha *= smooth(0, 0.1, ep);
      outlineShape(ctx, g.answer, ePose, Math.max(2.5, S * 0.004), f2 > 0.5);
      ctx.restore();
      // once it lands, a gentle ring points it out so the back row can find it
      const ring = smooth(0.75, 0.9, ep);
      if (ring > 0.01) {
        const pulse = 1 + 0.08 * Math.sin(v.now / 220);
        ctx.save();
        ctx.globalAlpha *= ring;
        ctx.strokeStyle = '#FFD37A';
        ctx.lineWidth = Math.max(2, S * 0.003);
        ctx.setLineDash([S * 0.008, S * 0.008]);
        ctx.beginPath();
        ctx.arc(end.x, end.y, end.size * 0.85 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    const nameA = smooth(0.62, 0.9, rp);
    if (nameA > 0.01) {
      const ty = box.y + Math.max(S * 0.06, box.h * 0.09);
      const px = Math.round(clamp(S * 0.062 * 0.85, 30, 92));
      ctx.save();
      ctx.globalAlpha *= nameA;
      ctx.font = `800 ${px}px ${FONT}`;
      const tw = ctx.measureText(item.title ?? '').width * 1.06;
      ctx.fillStyle = 'rgba(6,9,18,0.72)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - tw / 2 - px * 0.6, ty - px * 0.8, tw + px * 1.2, px * 1.6, px * 0.8);
      ctx.fill();
      ctx.restore();
      title(v, item.title ?? '', w / 2, ty, 'center', 0.85, nameA);
    }
  }
}

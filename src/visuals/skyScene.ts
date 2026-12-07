import { cameraFinalPhoto, cameraMode, photoById } from '../content/content';
import { makeCanvas } from './art';
import { loadImg, srcOf } from './expedition';
import { clamp, easeInOut, lerp, mulberry32 } from './rng';
import { background, FONT, smallLabel, type View } from './scenes';
import { GOLD, smooth, stepHeading, tag } from './tags';
import { robotSays } from './robot';

/**
 * E01 Space Camera game: "tap a dark spot of sky".
 * 0 the sky as our eyes see it — tap (or Space) to point the camera ·
 * 1 ONE picture: the presenter's real single exposure appears in the frame ·
 * 2 more pictures stacked (an illustration: the finished photo dimmed, with grain) ·
 * 3 pretend sleep: night passes (sped up), the robot snores, the pile of pictures grows; morning chime ·
 * 4 ALL the pictures together: the finished photo.
 * Honest labels: the middle frame is an illustration; if the real single/final
 * frames are missing the whole sequence is labelled as pretend.
 */
/** 3 = pretend-sleep: the telescope works all night while the class "sleeps"; a morning chime wakes them */
export const SKY_SLEEP = 3;
export const SKY_STAGES = 4;
export const SLEEP_MS = 5200;
export const SKY_MS = [0, 2000, 2400, SLEEP_MS, 2000];

let grain: HTMLCanvasElement | null = null;
function grainTile(): HTMLCanvasElement {
  if (grain) return grain;
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  const rnd = mulberry32(99);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.pow(rnd(), 3) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grain = c;
  return c;
}

interface Frame {
  src: string | null;
  bright: number;
  grain: number;
}

function frameFor(k: number): Frame {
  const mode = cameraMode();
  const single = srcOf(photoById('exposure-single'));
  const fin = srcOf(cameraFinalPhoto());
  if (mode === 'matched') {
    const src = k === 1 ? single : k === 2 ? srcOf(photoById('exposure-stack')) : fin;
    return { src, bright: 1, grain: 0 };
  }
  if (mode === 'partial') {
    if (k === 1) return { src: single, bright: 1, grain: 0 };
    if (k === 2) return { src: fin, bright: 0.62, grain: 0.28 };
    return { src: fin, bright: 1, grain: 0 };
  }
  // pretend: the finished photo, dimmed + grain
  return k === 1 ? { src: fin, bright: 0.3, grain: 0.55 } : k === 2 ? { src: fin, bright: 0.68, grain: 0.22 } : { src: fin, bright: 1, grain: 0 };
}

function drawFrame(v: View, fr: Frame, box: { x: number; y: number; w: number; h: number }, alpha: number) {
  const { ctx, S } = v;
  if (alpha <= 0.01 || !fr.src) return;
  const im = loadImg(fr.src);
  if (!im.complete || !im.naturalWidth) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  // cover the square box
  const ar = im.naturalWidth / im.naturalHeight;
  let dw = box.w;
  let dh = dw / ar;
  if (dh < box.h) {
    dh = box.h;
    dw = dh * ar;
  }
  const s = v.c.settings;
  const f: string[] = [];
  if (fr.bright !== 1) f.push(`brightness(${fr.bright})`);
  if (s.photoBrightness !== 1) f.push(`brightness(${s.photoBrightness})`);
  if (s.photoContrast !== 1) f.push(`contrast(${s.photoContrast})`);
  ctx.filter = f.length ? f.join(' ') : 'none';
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, box.x + (box.w - dw) / 2, box.y + (box.h - dh) / 2, dw, dh);
  ctx.filter = 'none';
  if (fr.grain > 0) {
    ctx.globalAlpha *= fr.grain;
    ctx.globalCompositeOperation = 'screen';
    const t = grainTile();
    const sc = Math.max(1, S / 540);
    for (let y = box.y; y < box.y + box.h; y += 256 * sc) for (let x = box.x; x < box.x + box.w; x += 256 * sc) ctx.drawImage(t, x, y, 256 * sc, 256 * sc);
  }
  ctx.restore();
}

/** a little pile of picture cards: n of them, the newest on top */
function drawCards(v: View, x: number, y: number, n: number, alpha: number) {
  const { ctx, S } = v;
  if (alpha <= 0.01) return;
  const cw = S * 0.13;
  const shown = Math.min(14, Math.ceil(n));
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (let i = 0; i < shown; i++) {
    const cx = x + Math.sin(i * 2.1) * S * 0.006;
    const cy = y - i * S * 0.011;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(i * 1.7) * 0.08);
    ctx.fillStyle = '#F4E8D0';
    ctx.fillRect(-cw / 2 - S * 0.006, -cw / 2 - S * 0.006, cw + S * 0.012, cw + S * 0.012);
    ctx.fillStyle = '#0A0D16';
    ctx.fillRect(-cw / 2, -cw / 2, cw, cw);
    // a faint smudge on each card
    ctx.fillStyle = 'rgba(236,140,170,0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, cw * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.font = `800 ${Math.round(clamp(S * 0.028, 15, 36))}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4E8D0';
  ctx.fillText(n <= 1 ? '1 picture' : 'lots of pictures', x, y + cw * 0.75 + S * 0.02);
  ctx.restore();
}

export function drawSkyGame(v: View) {
  const { ctx, w, h, S, now } = v;
  const a = v.c.camera;
  const st = a.stage;
  const prog = a.progress();
  const fresh = a.prevStage === st - 1;
  const p = fresh ? prog : 1;
  ctx.fillStyle = '#05070D';
  ctx.fillRect(0, 0, w, h);
  background(v, 0.85);

  const spot = { x: a.spot.x * w, y: a.spot.y * h };
  const side = Math.min(h * 0.66, w * 0.46);
  const big = { x: w * 0.6 - side / 2, y: h * 0.56 - side / 2, w: side, h: side };

  if (st === 0) {
    const sinceEnter = clamp((now - v.c.beatEnteredAt) / 800);
    stepHeading(v, 'Pick a DARK spot in the sky!', h * 0.1, sinceEnter, 1, 'tap');
    tag(v, 'With just our eyes, it looks empty… Tap a dark spot (or press Space).', w * 0.5, h * 0.88, { side: 'center', maxW: w * 0.7, p: smooth(0.2, 1, sinceEnter) });
    // a gentle pulsing finder ring hints where to tap
    const pulse = 0.5 + 0.5 * Math.sin(now / 420);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.35 * pulse;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = Math.max(2, S * 0.003);
    ctx.setLineDash([S * 0.012, S * 0.01]);
    ctx.strokeRect(spot.x - S * 0.05, spot.y - S * 0.05, S * 0.1, S * 0.1);
    ctx.restore();
    return;
  }

  if (st === SKY_SLEEP) {
    drawSleep(v, p);
    return;
  }
  // after the sleep step the picture steps continue as before (k = 1, 2, 3)
  const k = st > SKY_SLEEP ? st - 1 : st;

  // the frame flies from the tapped spot to the middle on step 1
  const fly = k === 1 && fresh ? easeInOut(smooth(0, 0.55, p)) : 1;
  const small = { x: spot.x - S * 0.05, y: spot.y - S * 0.05, w: S * 0.1, h: S * 0.1 };
  const box = { x: lerp(small.x, big.x, fly), y: lerp(small.y, big.y, fly), w: lerp(small.w, big.w, fly), h: lerp(small.h, big.h, fly) };
  ctx.fillStyle = '#020306';
  ctx.fillRect(box.x, box.y, box.w, box.h);

  // pictures: cross-fade from the previous step's frame to this one
  const kPrev = fresh ? k - 1 : k;
  const appear = k === 1 ? smooth(0.45, 1, p) : smooth(0.1, 0.9, p);
  if (kPrev >= 1 && appear < 1) drawFrame(v, frameFor(kPrev), box, 1);
  drawFrame(v, frameFor(k), box, k === 1 ? appear : fresh ? appear : 1);
  ctx.strokeStyle = 'rgba(244,232,208,0.6)';
  ctx.lineWidth = Math.max(2, S * 0.004);
  ctx.strokeRect(box.x - S * 0.006, box.y - S * 0.006, box.w + S * 0.012, box.h + S * 0.012);

  // picture pile on the left grows
  const nCards = k === 1 ? 1 : k === 2 ? lerp(1, 8, fresh ? smooth(0, 0.9, p) : 1) : k === 3 ? lerp(8, 14, fresh ? smooth(0, 0.9, p) : 1) : 0;
  drawCards(v, w * 0.17, h * 0.62, nCards, k === 1 ? smooth(0.5, 1, p) : 1);

  const headP = k === 1 ? smooth(0.4, 1, p) : p;
  const mode = cameraMode();
  if (k === 1) stepHeading(v, 'ONE picture: something is hiding there!', h * 0.1, headP, 0.85);
  else if (k === 2) stepHeading(v, 'Add more and more pictures…', h * 0.1, headP, 0.85);
  else stepHeading(v, 'Good morning! ALL the pictures together!', h * 0.1, headP, 0.85);

  // how long the pictures take (left column, under the picture pile)
  const timeP = k === 1 ? smooth(0.6, 1, p) : fresh ? smooth(0.3, 0.9, p) : 1;
  const timeText =
    k === 1
      ? 'ONE picture takes about 30 seconds: as long as singing “Twinkle, Twinkle, Little Star”!'
      : k === 2
        ? 'Picture after picture… ALL NIGHT long! Let’s pretend to sleep!'
        : 'ALL the pictures: 8 to 10 hours. That’s as long as you sleep at night!';
  tag(v, timeText, w * 0.17, h * 0.86, { side: 'center', maxW: Math.min(w * 0.3, box.x - S * 0.04), size: 0.9, p: timeP, icon: k === 2 ? 'sleep' : undefined });

  // honest labelling of what's on screen
  const lab =
    mode === 'pretend'
      ? 'Pretend pictures — illustration'
      : k === 2 && mode === 'partial'
        ? 'Many pictures together — illustration'
        : k === 1
          ? 'One real picture of the Orion Nebula'
          : k === 3
            ? 'The finished picture: the Orion Nebula'
            : photoById('exposure-stack')?.title ?? '';
  const full = mode !== 'pretend' && k !== 2 ? `${lab} · Photo by our presenter` : lab;
  if (headP > 0.5 && full) smallLabel(v, full, box.x + box.w / 2, box.y + box.h + S * 0.045, 'center');
}

/** Step 3: everybody pretends to sleep while the telescope works all night. */
function drawSleep(v: View, p: number) {
  const { ctx, w, h, S, still } = v;
  const q = still ? 1 : p;
  const dawn = smooth(0.72, 0.95, q);
  // night sky
  ctx.fillStyle = '#03050B';
  ctx.fillRect(0, 0, w, h);
  background(v, 0.55 * (1 - dawn * 0.6));
  if (dawn > 0) {
    const g = ctx.createLinearGradient(0, h * 0.3, 0, h);
    g.addColorStop(0, 'rgba(255,170,110,0)');
    g.addColorStop(0.7, `rgba(255,170,110,${0.35 * dawn})`);
    g.addColorStop(1, `rgba(255,214,150,${0.6 * dawn})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // the Moon crosses the sky during the night
  const t = clamp(q / 0.85);
  const mx = lerp(w * 0.12, w * 0.88, t);
  const my = h * 0.42 - Math.sin(t * Math.PI) * h * 0.25;
  ctx.save();
  ctx.globalAlpha = 1 - dawn * 0.7;
  const mg = ctx.createRadialGradient(mx, my, S * 0.02, mx, my, S * 0.1);
  mg.addColorStop(0, 'rgba(244,232,208,0.35)');
  mg.addColorStop(1, 'rgba(244,232,208,0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, S * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EDE6D6';
  ctx.beginPath();
  ctx.arc(mx, my, S * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // ground
  ctx.fillStyle = '#0B1018';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.86);
  ctx.quadraticCurveTo(w * 0.5, h * 0.8, w, h * 0.86);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  // the picture pile keeps growing all night
  drawCards(v, w * 0.17, h * 0.6, lerp(8, 14, smooth(0.05, 0.8, q)), 1);
  smallLabel(v, 'more and more pictures…', w * 0.17, h * 0.79, 'center');

  const awake = q > 0.86;
  stepHeading(v, awake ? 'Good morning! Wake up, Space Explorers!' : 'Shhh… everybody close your eyes!', h * 0.1, still ? 1 : awake ? smooth(0.86, 0.95, q) : smooth(0, 0.12, q), 0.85);
  if (!awake) tag(v, 'The telescope keeps taking pictures ALL NIGHT…', w * 0.5, h * 0.2, { side: 'center', maxW: w * 0.6, p: smooth(0.08, 0.25, q), icon: 'sleep' });
  robotSays(v, awake ? 'Our picture is ready!' : 'Zzz… zzz…', {
    x: w * 0.58,
    y: h * 0.72,
    size: S * 0.24,
    bubble: 'right',
    mood: awake ? 'happy' : 'sleep',
    wave: awake,
    textSize: 1.2,
    p: 1,
  });
}

import { softDot } from './expedition';
import { clamp, easeInOut, mulberry32 } from './rng';
import { background, FONT, type View } from './scenes';
import { GOLD, smooth, stepHeading, tag } from './tags';

/**
 * E00 "Why does my telescope move?" — before the camera game.
 * 0 the Earth spins, so the sky slowly turns (like a merry-go-round) ·
 * 1 no motor: the target slides out of view and the picture smears into streaks ·
 * 2 motor ON: the mount turns with the sky and the picture stays sharp ·
 * 3 why so long: space is dim, light arrives drop by drop; the camera saves it up,
 *   our eyes can't.
 * The sky's speed is hugely sped up (the presenter says so).
 */
export const MOUNT_STAGES = 3;
export const MOUNT_MS = [0, 1200, 1200, 1500];

const TAU = Math.PI * 2;
/** sky turn rate (rad/s) — a big speed-up of the real 15°/hour */
const OMEGA = 0.07;

interface SkyStar {
  /** angle and radius about the pole, as fractions of the screen */
  ang: number;
  rad: number;
  b: number;
  col: string;
}

let stars: { w: number; h: number; list: SkyStar[] } | null = null;
function skyStars(w: number, h: number, pole: { x: number; y: number }): SkyStar[] {
  if (stars && stars.w === w && stars.h === h) return stars.list;
  const rnd = mulberry32(4242);
  const list: SkyStar[] = [];
  const cols = ['255,250,235', '200,220,255', '255,225,190'];
  // scatter well beyond the screen so stars keep sliding in from the side
  for (let i = 0; i < 420; i++) {
    const x = -w * 0.6 + rnd() * w * 2.2;
    const y = -h * 0.1 + rnd() * h * 1.0;
    list.push({ ang: Math.atan2(y - pole.y, x - pole.x), rad: Math.hypot(x - pole.x, y - pole.y), b: Math.pow(rnd(), 2.2), col: cols[Math.floor(rnd() * 3)] });
  }
  stars = { w, h, list };
  return list;
}

function at(pole: { x: number; y: number }, ang: number, rad: number, th: number) {
  return { x: pole.x + Math.cos(ang + th) * rad, y: pole.y + Math.sin(ang + th) * rad };
}

/** the target: a small pink nebula with a few stars (pretend, not to scale) */
function drawTarget(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.drawImage(softDot('236,130,170', 0.05), x - r * 1.6, y - r * 1.2, r * 3.2, r * 2.4);
  ctx.drawImage(softDot('170,150,240', 0.05), x - r * 0.9, y - r * 1.1, r * 1.8, r * 1.8);
  ctx.drawImage(softDot('255,250,240', 0.4), x - r * 0.3, y - r * 0.3, r * 0.6, r * 0.6);
  ctx.restore();
}

function drawTelescope(v: View, pivot: { x: number; y: number }, ang: number, motor: number) {
  const { ctx, S, now } = v;
  const groundY = v.h * 0.93;
  // tripod
  ctx.strokeStyle = '#3B4256';
  ctx.lineWidth = Math.max(4, S * 0.012);
  ctx.lineCap = 'round';
  for (const dx of [-0.11, 0, 0.11]) {
    ctx.beginPath();
    ctx.moveTo(pivot.x, pivot.y + S * 0.04);
    ctx.lineTo(pivot.x + dx * S, groundY);
    ctx.stroke();
  }
  // mount head
  ctx.fillStyle = '#2E3446';
  ctx.beginPath();
  ctx.roundRect(pivot.x - S * 0.05, pivot.y - S * 0.01, S * 0.1, S * 0.07, S * 0.012);
  ctx.fill();
  // motor gear (spins when ON)
  const gr = S * 0.03;
  const gx = pivot.x + S * 0.075;
  const gy = pivot.y + S * 0.03;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(motor > 0 ? (now / 1000) * 2.2 : 0);
  ctx.fillStyle = motor > 0 ? GOLD : '#59607A';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const rr = i % 2 === 0 ? gr : gr * 0.72;
    const t = (i / 16) * TAU;
    ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2E3446';
  ctx.beginPath();
  ctx.arc(0, 0, gr * 0.3, 0, TAU);
  ctx.fill();
  ctx.restore();
  // tube
  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(ang);
  const L = S * 0.34;
  const tw = S * 0.07;
  ctx.fillStyle = '#E9E4D8';
  ctx.beginPath();
  ctx.roundRect(-L * 0.3, -tw / 2, L, tw, tw * 0.2);
  ctx.fill();
  ctx.fillStyle = '#2B3044';
  ctx.fillRect(L * 0.55, -tw * 0.56, L * 0.15, tw * 1.12);
  ctx.fillStyle = '#C9C2B2';
  ctx.fillRect(-L * 0.3, -tw * 0.5, L * 0.08, tw);
  // camera on the back
  ctx.fillStyle = '#1B1F2C';
  ctx.beginPath();
  ctx.roundRect(-L * 0.3 - tw * 0.7, -tw * 0.42, tw * 0.7, tw * 0.84, tw * 0.12);
  ctx.fill();
  ctx.restore();
}

export function drawMount(v: View) {
  const { ctx, w, h, S, now } = v;
  const a = v.c.mount;
  const st = a.stage;
  const prog = a.progress();
  const fresh = a.prevStage === st - 1;
  const p = fresh ? prog : 1;

  // the bucket step replaces the sky; cross-fade on the way in
  const bucketA = st === 3 ? easeInOut(p) : 0;
  const skyA = 1 - bucketA;

  if (skyA > 0.01) {
    ctx.save();
    ctx.globalAlpha *= skyA;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#060A1A');
    g.addColorStop(1, '#1A2140');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const pole = { x: w * 0.5, y: -h * 0.55 };
    // each step starts the experiment fresh, with the target in the middle of the telescope's view
    const anchor = st === 0 ? v.c.beatEnteredAt : a.stageStart;
    const period = st === 1 ? 6500 : 9000;
    const tl = Math.max(0, now - anchor) % period;
    const th = -OMEGA * (tl / 1000);
    const dip = Math.min(smooth(0, 450, tl), 1 - smooth(period - 450, period, tl));

    const T0 = { x: w * 0.42, y: h * 0.3 };
    const tAng = Math.atan2(T0.y - pole.y, T0.x - pole.x);
    const tRad = Math.hypot(T0.x - pole.x, T0.y - pole.y);
    const T = at(pole, tAng, tRad, th);

    const list = skyStars(w, h, pole);
    ctx.save();
    ctx.globalAlpha *= dip;
    for (const s of list) {
      const q = at(pole, s.ang, s.rad, th);
      if (q.x < -10 || q.x > w + 10 || q.y < -10 || q.y > h) continue;
      const r = S * (0.0022 + s.b * 0.006);
      ctx.globalAlpha = dip * (0.4 + s.b * 0.6);
      ctx.drawImage(softDot(s.col, 0.4), q.x - r * 2, q.y - r * 2, r * 4, r * 4);
    }
    ctx.globalAlpha = dip;
    drawTarget(ctx, T.x, T.y, S * 0.04);
    ctx.restore();

    // ground with a few trees: the ground doesn't move, the sky does
    ctx.fillStyle = '#0B1110';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 30; i++) ctx.lineTo((w * i) / 30, h * 0.9 - Math.sin(i * 0.7) * h * 0.012);
    ctx.lineTo(w, h);
    ctx.fill();
    for (const tx of [0.08, 0.14, 0.86, 0.93]) {
      ctx.beginPath();
      ctx.moveTo(w * tx - S * 0.035, h * 0.91);
      ctx.lineTo(w * tx, h * 0.91 - S * 0.14);
      ctx.lineTo(w * tx + S * 0.035, h * 0.91);
      ctx.fill();
    }

    // telescope: still in steps 0–1, follows the target in step 2
    const pivot = { x: w * 0.3, y: h * 0.72 };
    const aim = st >= 2 ? T : T0;
    const ang = Math.atan2(aim.y - pivot.y, aim.x - pivot.x);
    drawTelescope(v, pivot, ang, st >= 2 ? 1 : 0);

    // what the camera sees: a dashed circle on the sky + the picture box
    const fov = S * 0.11;
    if (st >= 1) {
      const inA = fresh && st === 1 ? smooth(0.2, 1, p) : 1;
      ctx.save();
      ctx.globalAlpha *= inA;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = Math.max(2, S * 0.003);
      ctx.setLineDash([S * 0.012, S * 0.01]);
      ctx.beginPath();
      ctx.arc(aim.x, aim.y, fov, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      const B = Math.min(w * 0.3, h * 0.46);
      const bx = w * 0.64;
      const by = h * 0.24;
      // faint lines from the circle to the box
      ctx.globalAlpha *= 0.35;
      ctx.beginPath();
      ctx.moveTo(aim.x + fov * 0.7, aim.y - fov * 0.7);
      ctx.lineTo(bx, by);
      ctx.moveTo(aim.x + fov * 0.7, aim.y + fov * 0.7);
      ctx.lineTo(bx, by + B);
      ctx.stroke();
      ctx.globalAlpha /= 0.35;
      ctx.fillStyle = '#04060C';
      ctx.fillRect(bx, by, B, B);
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, B, B);
      ctx.clip();
      const m = B / (2 * fov);
      const toBox = (q: { x: number; y: number }) => ({ x: bx + B / 2 + (q.x - aim.x) * m, y: by + B / 2 + (q.y - aim.y) * m });
      if (st === 1) {
        // no motor: everything smears into streaks
        const N = 28;
        ctx.lineCap = 'round';
        for (const s of [...list, { ang: tAng, rad: tRad, b: 1.4, col: '236,130,170' }]) {
          const q0 = toBox(at(pole, s.ang, s.rad, 0));
          const q1 = toBox(at(pole, s.ang, s.rad, th));
          if (Math.max(q0.x, q1.x) < bx - 20 || Math.min(q0.x, q1.x) > bx + B + 20 || Math.max(q0.y, q1.y) < by - 20 || Math.min(q0.y, q1.y) > by + B + 20) continue;
          ctx.strokeStyle = `rgba(${s.col},${0.35 + Math.min(1, s.b) * 0.5})`;
          ctx.lineWidth = Math.max(1.5, S * (0.003 + Math.min(1, s.b) * 0.008)) * (s.b > 1 ? 3 : 1);
          ctx.beginPath();
          for (let i = 0; i <= N; i++) {
            const q = toBox(at(pole, s.ang, s.rad, (th * i) / N));
            if (i === 0) ctx.moveTo(q.x, q.y);
            else ctx.lineTo(q.x, q.y);
          }
          ctx.stroke();
        }
      } else {
        // motor on: the view moves with the sky, so everything stays a sharp dot
        for (const s of list) {
          const q = toBox(at(pole, s.ang, s.rad, th));
          if (q.x < bx - 10 || q.x > bx + B + 10 || q.y < by - 10 || q.y > by + B + 10) continue;
          const r = S * (0.003 + s.b * 0.009);
          ctx.globalAlpha = 0.5 + s.b * 0.5;
          ctx.drawImage(softDot(s.col, 0.4), q.x - r * 2, q.y - r * 2, r * 4, r * 4);
        }
        ctx.globalAlpha = 1;
        drawTarget(ctx, bx + B / 2, by + B / 2, S * 0.04 * m);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(244,232,208,0.5)';
      ctx.lineWidth = Math.max(2, S * 0.003);
      ctx.strokeRect(bx, by, B, B);
      tag(v, st === 1 ? 'Blurry streaks!' : 'Sharp dots!', bx + B / 2, by + B + S * 0.05, { side: 'center', head: 'Camera picture:', p: inA });
      ctx.restore();
    }

    // headings and labels
    if (st === 0) {
      const sinceEnter = clamp((now - v.c.beatEnteredAt) / 800);
      const butP = clamp((now - v.c.beatEnteredAt - 1600) / 800);
      stepHeading(v, 'How did I take my pictures? With a TELESCOPE!', h * 0.08, sinceEnter, 0.72);
      stepHeading(v, 'But… the Earth is SPINNING!', h * 0.18, butP);
      tag(v, 'Like a merry-go-round, so the stars slowly slide across the sky. (Sped up — really it takes all night!)', w * 0.7, h * 0.66, {
        side: 'center',
        maxW: w * 0.44,
        p: butP,
      });
    } else if (st === 1) {
      stepHeading(v, 'No motor…', h * 0.1, p);
      const out = Math.hypot(T.x - T0.x, T.y - T0.y) > fov;
      if (out) tag(v, 'Uh-oh! It slid away!', T0.x, T0.y + fov + S * 0.05, { side: 'center' });
    } else {
      stepHeading(v, 'Motor ON!', h * 0.1, st === 2 ? p : 1);
      tag(v, 'The mount turns slowly to follow the stars', pivot.x + S * 0.11, pivot.y + S * 0.03, {
        side: 'right',
        head: 'MOTOR:',
        maxW: w * 0.3,
        p: st === 2 ? smooth(0.2, 1, p) : 1,
        to: [{ x: pivot.x + S * 0.075, y: pivot.y + S * 0.03, r: S * 0.03 }],
      });
    }
    ctx.restore();
  }

  if (bucketA > 0.01) drawBucket(v, bucketA);
}

/** Step 3: light arrives drop by drop; the camera bucket saves it up, the eye cup can't. */
function drawBucket(v: View, alpha: number) {
  const { ctx, w, h, S, now } = v;
  const a = v.c.mount;
  ctx.save();
  ctx.globalAlpha *= alpha;
  background(v);
  const t = Math.max(0, now - a.stageStart);
  const CYCLE = 13000;
  const tc = t % CYCLE;
  const fill = clamp(tc / 10500);

  stepHeading(v, 'Why such a LONG picture?', h * 0.1, alpha);
  // the faint thing in space, sending a few drops of light
  const src = { x: w * 0.5, y: h * 0.23 };
  drawTarget(ctx, src.x, src.y, S * 0.05, 0.75);
  tag(v, 'Space is very DIM. Its light comes drop… by… drop.', src.x + S * 0.1, src.y, { side: 'right', maxW: w * 0.36, size: 0.85 });

  // camera bucket
  const bk = { x: w * 0.33, y: h * 0.84, w: S * 0.36, h: S * 0.3 };
  // eye cup
  const cp = { x: w * 0.72, y: h * 0.84, w: S * 0.13, h: S * 0.11 };

  const vessel = (c: { x: number; y: number; w: number; h: number }, level: number, col: string) => {
    const top = c.y - c.h;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(c.x - c.w / 2, top);
      ctx.lineTo(c.x - c.w * 0.38, c.y);
      ctx.lineTo(c.x + c.w * 0.38, c.y);
      ctx.lineTo(c.x + c.w / 2, top);
    };
    ctx.save();
    path();
    ctx.closePath();
    ctx.fillStyle = 'rgba(20,26,44,0.9)';
    ctx.fill();
    ctx.clip();
    if (level > 0) {
      const ly = c.y - c.h * level;
      const g = ctx.createLinearGradient(0, ly, 0, c.y);
      g.addColorStop(0, `rgba(${col},0.95)`);
      g.addColorStop(1, `rgba(${col},0.6)`);
      ctx.fillStyle = g;
      ctx.fillRect(c.x - c.w, ly, c.w * 2, c.y - ly);
    }
    ctx.restore();
    path();
    ctx.strokeStyle = '#C9D2E8';
    ctx.lineWidth = Math.max(3, S * 0.006);
    ctx.stroke();
  };
  vessel(bk, fill * 0.92, '255,214,120');
  // the eye starts over again and again (every "blink"), so it never fills
  const BLINK = 900;
  const cupLevel = 0.18 * ((t % BLINK) / BLINK);
  vessel(cp, cupLevel, '255,214,120');
  // drops: seeded, alternating between the bucket and the cup
  const rnd = mulberry32(31);
  const DROP_EVERY = 380;
  const FALL = 1500;
  const nMax = Math.floor(t / DROP_EVERY) + 1;
  const first = Math.max(0, nMax - Math.ceil(FALL / DROP_EVERY) - 1);
  for (let i = 0; i < first; i++) rnd(), rnd();
  for (let i = first; i < nMax; i++) {
    const jx = rnd() - 0.5;
    const toCup = rnd() < 0.35;
    const t0 = i * DROP_EVERY;
    const u = (t - t0) / FALL;
    if (u < 0 || u > 1) continue;
    const dest = toCup ? cp : bk;
    const x0 = src.x + jx * S * 0.05;
    const x1 = dest.x + jx * dest.w * 0.6;
    const y1 = dest.y - dest.h * 0.6;
    const e = u * u;
    const x = x0 + (x1 - x0) * u;
    const y = src.y + (y1 - src.y) * e;
    const r = S * 0.02;
    ctx.drawImage(softDot('255,220,140', 0.5), x - r * 2, y - r * 2, r * 4, r * 4);
    ctx.fillStyle = '#FFF1C8';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, TAU);
    ctx.fill();
  }

  if (t % BLINK < 160) {
    ctx.save();
    ctx.font = `800 ${Math.round(S * 0.03)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(244,232,208,0.8)';
    ctx.fillText('blink!', cp.x, cp.y - cp.h - S * 0.03);
    ctx.restore();
  }
  tag(v, "saves up every drop. A LONG picture fills the bucket!", bk.x, bk.y - bk.h - S * 0.12, { side: 'center', head: 'CAMERA:', maxW: w * 0.38, size: 0.85 });
  tag(v, "can't save up light — it starts over all the time.", cp.x, cp.y - cp.h - S * 0.14, { side: 'center', head: 'YOUR EYES:', maxW: w * 0.3, size: 0.85 });
  if (fill >= 1) tag(v, 'Full of light — now we can see it!', bk.x, bk.y + S * 0.04, { side: 'center', size: 0.85 });
  ctx.restore();
}

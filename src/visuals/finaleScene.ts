import { drawIcon, type IconKind } from './art';
import { clamp, easeIn, easeOut, easeOutBack, lerp, mulberry32 } from './rng';
import { background, FONT, title, type View } from './scenes';
import { robotSays } from './robot';
import { drawPuffs, drawRocket, drawSchoolWorld, duskSky, schoolLayout } from './school';

/*
 * Grand finale: power the rocket home.
 *   stages 1–5   one fuel cell per place we visited; the class does that place's action
 *   stages 6–10  countdown 5, 4, 3, 2, 1 (shouted together)
 *   stage 11     blast off, fly home, land beside the school, "Welcome home!"
 */
export const FUEL_CELLS = 5;
export const COUNT_FROM = 5;
export const FINALE_STAGES = FUEL_CELLS + COUNT_FROM + 1;
export const FUEL_MS = 900;
export const COUNT_MS = 750;
export const HOME_MS = 8000;

export const finaleStepMs = (s: number) => (s <= FUEL_CELLS ? FUEL_MS : s < FINALE_STAGES ? COUNT_MS : HOME_MS);

const CELLS: { icon: IconKind; ch: string; action: string }[] = [
  { icon: 'moon', ch: 'moon', action: 'STOMP!' },
  { icon: 'sun', ch: 'sun', action: 'RUB HANDS!' },
  { icon: 'comet', ch: 'comet', action: 'WHOOSH!' },
  { icon: 'nebula', ch: 'nebula', action: 'TWINKLE!' },
  { icon: 'galaxy', ch: 'galaxy', action: 'STIR!' },
];
export const FUEL_ACTIONS = CELLS.map((c) => c.action);

const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export function bigText(v: View, text: string, x: number, y: number, px: number, alpha: number, color: string, scale = 1) {
  const { ctx } = v;
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = `900 ${Math.round(px)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = px * 0.12;
  ctx.strokeStyle = 'rgba(10,14,28,0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** Space-side layout (before the flight home). */
function padLayout(w: number, h: number) {
  const S = Math.min(w, h);
  return { S, rx: w * 0.27, ry: h * 0.5, rH: S * 0.6, gx0: w * 0.47, gx1: w * 0.93, gy: h * 0.72 };
}

function speedLines(v: View, p: number) {
  const { ctx, w, h, S } = v;
  const rnd = mulberry32(4242);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 55; i++) {
    const x = rnd() * w;
    const len = S * (0.05 + rnd() * 0.2) * p;
    const y = ((rnd() * h + v.now * (0.6 + rnd()) * S * 0.003) % (h + len)) - len;
    ctx.strokeStyle = `rgba(214,228,255,${(0.08 + 0.25 * rnd()) * p})`;
    ctx.lineWidth = Math.max(1, S * 0.002);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPowerUp(v: View, launchP: number) {
  const { ctx, w, h, now, still } = v;
  const a = v.c.finale;
  const L = padLayout(w, h);
  const S = L.S;
  background(v);
  const fuel = Math.min(a.stage, FUEL_CELLS);
  const counting = a.stage > FUEL_CELLS && a.stage < FINALE_STAGES;
  const q = a.progress();

  // rocket: idles, then rumbles harder through the countdown, then lifts away
  const rumble = still ? 0 : (counting ? 0.002 + 0.0012 * (a.stage - FUEL_CELLS) : fuel * 0.0003) * S;
  const shakeX = Math.sin(now / 23) * rumble;
  const lift = easeIn(clamp(launchP / 0.3));
  const flame = launchP > 0 ? 1 : 0.12 + fuel * 0.08 + (counting ? 0.1 : 0);
  if (launchP > 0) speedLines(v, clamp(launchP / 0.15));
  drawRocket(ctx, L.rx + shakeX, L.ry - lift * (L.ry + L.rH), L.rH, flame, now);

  // fuel gauge: five cells, one per place we visited
  const gaugeA = 1 - smooth(0, 0.12, launchP);
  if (gaugeA > 0.01) {
    ctx.save();
    ctx.globalAlpha *= gaugeA;
    const n = CELLS.length;
    const gap = (L.gx1 - L.gx0) / n;
    const cw = gap * 0.84;
    const ch = cw * 1.15;
    CELLS.forEach((c, i) => {
      const x = L.gx0 + gap * (i + 0.5);
      const y = L.gy;
      const filled = i < fuel;
      const fillQ = filled ? (i === fuel - 1 && a.stage === fuel && a.prevStage === i ? easeOut(q) : 1) : 0;
      ctx.fillStyle = 'rgba(14,20,36,0.92)';
      ctx.strokeStyle = filled ? 'rgba(233,183,107,0.95)' : 'rgba(244,232,208,0.35)';
      ctx.lineWidth = Math.max(2, S * 0.005);
      ctx.beginPath();
      ctx.roundRect(x - cw / 2, y - ch / 2, cw, ch, cw * 0.16);
      ctx.fill();
      if (fillQ > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x - cw / 2, y - ch / 2, cw, ch, cw * 0.16);
        ctx.clip();
        const g = ctx.createLinearGradient(0, y + ch / 2, 0, y - ch / 2);
        g.addColorStop(0, 'rgba(233,140,60,0.85)');
        g.addColorStop(1, 'rgba(255,216,107,0.65)');
        ctx.fillStyle = g;
        ctx.fillRect(x - cw / 2, y + ch / 2 - ch * fillQ, cw, ch * fillQ);
        ctx.restore();
      }
      ctx.stroke();
      drawIcon(ctx, c.icon, x, y, cw * 0.62, filled);
    });
    ctx.restore();
  }

  // the latest fuel cell's action word, or the countdown number
  if (a.stage >= 1 && a.stage <= FUEL_CELLS) {
    const pop = a.prevStage === a.stage - 1 ? easeOutBack(clamp(q / 0.5)) : 1;
    bigText(v, CELLS[a.stage - 1].action, (L.gx0 + L.gx1) / 2, h * 0.36, S * 0.13, 1, '#FFD86B', pop);
  } else if (counting) {
    const num = COUNT_FROM - (a.stage - FUEL_CELLS - 1);
    const pop = a.prevStage === a.stage - 1 ? easeOutBack(clamp(q / 0.45)) : 1;
    bigText(v, String(num), (L.gx0 + L.gx1) / 2, h * 0.4, S * 0.34, 1, '#F4E8D0', pop);
  } else if (a.stage === FINALE_STAGES) {
    bigText(v, 'BLAST OFF!', w * 0.5, h * 0.4, S * 0.16, 1 - smooth(0.12, 0.26, launchP), '#FFD86B', easeOutBack(clamp(launchP / 0.08)));
  }

  if (a.stage === 0) {
    const found = ['moon', 'sun', 'comet', 'nebula', 'galaxy'].filter((k) => v.c.discovered.has(k as never)).length;
    robotSays(v, found >= 5 ? 'We found all 5! Let’s power up the rocket and fly home!' : 'Let’s power up the rocket and fly home!', {
      x: (L.gx0 + L.gx1) / 2 - S * 0.22,
      y: h * 0.42,
      size: S * 0.2,
      bubble: 'right',
      wave: true,
      textSize: 1.15,
      maxW: (L.gx1 - L.gx0) * 0.75,
      p: still ? 1 : clamp((now - v.c.beatEnteredAt) / 700),
    });
  }
  const head = a.stage === 0 ? 'Power up the rocket to fly home!' : a.stage <= FUEL_CELLS ? 'Power up the rocket!' : counting ? 'Countdown!' : '';
  if (head) title(v, head, w * 0.5, h * 0.1, 'center', 0.9, 1);
}

/** The rocket comes down onto its pad beside the school. p: 0..1 over the descent. */
function drawLanding(v: View, p: number, alpha: number) {
  const { ctx, w, h, now, still } = v;
  const S = Math.min(w, h);
  const L = schoolLayout(w, h);
  ctx.save();
  ctx.globalAlpha *= alpha;
  background(v);
  duskSky(ctx, w, h, 1, true);
  drawSchoolWorld(ctx, w, h, 0, true);
  const down = easeOut(clamp(p / 0.82));
  const ry = lerp(-L.rocketH, L.rocketRestY, down);
  const sway = still ? 0 : Math.sin(now / 400) * S * 0.004 * (1 - down);
  const landed = p >= 0.82;
  const flame = landed ? Math.max(0, 1 - (p - 0.82) / 0.08) * 0.4 : lerp(0.9, 0.45, down);
  drawPuffs(ctx, L.padX, L.groundY - S * 0.035, S, smooth(0.7, 1, p));
  drawRocket(ctx, L.padX + sway, ry, L.rocketH, flame, now);
  ctx.restore();
}

export function drawFinaleHome(v: View) {
  const { w, h, S, still } = v;
  const a = v.c.finale;
  if (a.stage < FINALE_STAGES) {
    drawPowerUp(v, 0);
    return;
  }
  const p = a.prevStage === FINALE_STAGES - 1 ? a.progress() : 1;
  if (still) {
    // reduced motion: a calm dissolve from space to the rocket parked at school
    const k = smooth(0.05, 0.4, p);
    if (k < 1) drawPowerUp(v, 0);
    drawLanding(v, 1, k);
  } else {
    // 0–0.32 lift away through space; 0.3–0.4 dissolve to school; 0.38–0.88 descent and touchdown
    if (p < 0.4) drawPowerUp(v, p);
    const k = smooth(0.3, 0.4, p);
    if (k > 0) drawLanding(v, clamp((p - 0.38) / 0.5), k);
  }
  const welcome = smooth(0.86, 0.98, p);
  if (welcome > 0) {
    title(v, 'Welcome home,', w * 0.5, h * 0.12, 'center', 1, welcome);
    title(v, 'Space Explorers!', w * 0.5, h * 0.12 + S * 0.1, 'center', 1.1, welcome);
  }
}



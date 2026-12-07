import { drawCometBody, drawSun } from './expedition';
import { clamp } from './rng';
import { background, type View } from './scenes';
import { smooth, stepHeading, tag } from './tags';

/**
 * C01b "Where does a comet go?" — comets go around the Sun in long, stretched loops.
 * 0 the loop drawn, comet parked far away (frozen, no tail) ·
 * 1 the comet travels round and round: slow and frozen far out, fast with tails near
 *   the Sun (real orbit maths: Kepler's equation, so the speed-up is true to shape) ·
 * 2 how long one trip takes: Earth 1 year · Halley's Comet about 76 years ·
 *   Comet ZTF about 50,000 years.
 * Not to scale: the loop is squashed to fit the screen and hugely sped up.
 */
export const ORBIT_STAGES = 2;
export const ORBIT_MS = [0, 1200, 1400];

const TAU = Math.PI * 2;
const ECC = 0.86;
/** seconds for one trip on screen */
const TRIP_S = 9;

/** when the comet set off (scene clock), so the trip carries on across steps */
let run0 = -1;

function layout(w: number, h: number) {
  const S = Math.min(w, h);
  const a = Math.min(w * 0.4, h * 0.66);
  const b = a * 0.42; // fatter than a true e=0.86 loop so it reads as a loop
  const c = { x: w * 0.5, y: h * 0.58 };
  // the Sun sits at a focus, a·e to the right of the centre
  const sun = { x: c.x + a * 0.7, y: c.y }; // nearer the middle than true so the near end has room
  return { S, a, b, sun, c };
}

/** position after time t (s) from the far end; Kepler's equation solved by Newton steps */
function posAt(L: ReturnType<typeof layout>, t: number) {
  const M = Math.PI + (TAU * t) / TRIP_S; // start at the far end (aphelion)
  let E = M + ECC * Math.sin(M);
  for (let i = 0; i < 14; i++) E -= (E - ECC * Math.sin(E) - M) / (1 - ECC * Math.cos(E));
  const x = L.c.x + L.a * Math.cos(E);
  const y = L.c.y + L.b * Math.sin(E);
  // velocity direction (tangent) = d/dE
  const tx = -L.a * Math.sin(E);
  const ty = L.b * Math.cos(E);
  const tl = Math.hypot(tx, ty) || 1;
  return { x, y, tan: { x: tx / tl, y: ty / tl } };
}

export function drawOrbit(v: View) {
  const { ctx, w, h, S, now } = v;
  const A = v.c.orbit;
  const st = A.stage;
  const fresh = A.prevStage === st - 1;
  const p = fresh ? A.progress() : 1;
  background(v);
  const L = layout(w, h);

  // the loop
  ctx.save();
  ctx.setLineDash([S * 0.012, S * 0.016]);
  ctx.strokeStyle = 'rgba(196,217,239,0.35)';
  ctx.lineWidth = Math.max(2, S * 0.004);
  ctx.beginPath();
  ctx.ellipse(L.c.x, L.c.y, L.a, L.b, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  // Earth's own little path, for comparison
  const er = L.a * 0.3 * 0.55;
  ctx.strokeStyle = 'rgba(120,180,255,0.45)';
  ctx.beginPath();
  ctx.arc(L.sun.x, L.sun.y, er, 0, TAU);
  ctx.stroke();
  ctx.restore();
  const sunR = S * 0.05;
  drawSun(v, { x: L.sun.x, y: L.sun.y, r: sunR });
  // Earth going round its small path (one lap per 'year' on screen)
  const ea = (now / 1000) * 1.2;
  const ex = L.sun.x + Math.cos(ea) * er;
  const ey = L.sun.y + Math.sin(ea) * er;
  ctx.fillStyle = '#3B82E0';
  ctx.beginPath();
  ctx.arc(ex, ey, Math.max(3, S * 0.008), 0, TAU);
  ctx.fill();

  // the comet: parked at the far end on step 0, then round and round
  if (st === 1) run0 = A.stageStart;
  else if (st === 0 || run0 < 0 || run0 > A.stageStart) run0 = st === 0 ? -1 : A.stageStart;
  const tt = st === 0 ? 0 : Math.max(0, now - run0 - 300) / 1000;
  const q = posAt(L, tt);
  const dx = q.x - L.sun.x;
  const dy = q.y - L.sun.y;
  const d = Math.hypot(dx, dy) || 1;
  const away = { x: dx / d, y: dy / d };
  // tails only near the Sun: grow as it comes in, shrink as it goes out
  const near = clamp((L.a * 0.55 - d) / (L.a * 0.45));
  const heat = smooth(0, 1, near);
  const len = S * 0.32 * heat;
  const rN = S * 0.016;
  drawCometBody(v, q, away, q.tan, len, heat, rN, heat, 0.25 + 0.75 * heat);

  // words
  if (st === 0) {
    const sinceEnter = clamp((now - v.c.beatEnteredAt) / 800);
    stepHeading(v, 'Where does a comet go?', h * 0.1, sinceEnter);
    tag(v, 'Comets go around the Sun in a long, stretched loop.', w * 0.5, h * 0.22, { side: 'center', maxW: w * 0.6, p: smooth(0.2, 1, sinceEnter) });
    tag(v, 'Far from the Sun: frozen, no tail', q.x + S * 0.08, q.y - L.b * 0.6, { side: 'center', maxW: w * 0.3, p: smooth(0.4, 1, sinceEnter), to: [{ x: q.x, y: q.y, r: rN * 2 }] });
  } else if (st === 1) {
    stepHeading(v, 'Round and round the Sun!', h * 0.1, p);
    const far = posAt(L, 0);
    tag(v, 'Far away: slow and frozen', far.x + S * 0.08, far.y - L.b - S * 0.05, { side: 'center', maxW: w * 0.28, p: smooth(0.3, 1, p), size: 0.85 });
    tag(v, 'Close to the Sun: ZOOM! The tails grow', Math.min(L.sun.x, w - S * 0.3), L.c.y - L.b - S * 0.06, { side: 'center', maxW: w * 0.34, p: smooth(0.5, 1, p), size: 0.85 });
    tag(v, "Earth's path", L.sun.x + er * 0.7, L.sun.y - er - S * 0.04, { side: 'center', p: smooth(0.6, 1, p), size: 0.7 });
  } else {
    stepHeading(v, 'How long is one trip around?', h * 0.1, p);
    const rows: [string, string][] = [
      ['EARTH:', '1 year — one birthday!'],
      ["HALLEY'S COMET:", 'about 76 years — as old as a great-grandparent!'],
      ['COMET ZTF:', 'about 50,000 years!'],
    ];
    let y = h * 0.2;
    rows.forEach(([head, text], i) => {
      const r = tag(v, text, S * 0.04, y, { side: 'right', head, maxW: w * 0.42, p: smooth(i * 0.2, 0.4 + i * 0.25, p), size: 0.9 });
      y = r.y + r.h + S * 0.05;
    });
  }
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.font = `700 ${Math.round(clamp(S * 0.02, 12, 24))}px "Nunito", system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F4E8D0';
  ctx.fillText('Pretend picture: squashed to fit and sped up', S * 0.03, h - S * 0.03);
  ctx.restore();
}

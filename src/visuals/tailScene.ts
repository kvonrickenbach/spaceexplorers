import { TAIL_ROUNDS } from '../chapters/tailGame';
import { drawCometBody, drawSun, softDot } from './expedition';
import { clamp, easeInOut, easeOut } from './rng';
import { background, FONT, type View } from './scenes';
import { GOLD, smooth, stepHeading } from './tags';

const ARROW_COLS = ['#7FD3FF', '#FF9EC4', '#B6F08A'];

export function tailLayout(w: number, h: number, round: number) {
  const S = Math.min(w, h);
  const sun = { x: w * 0.52, y: h * 0.5, r: S * 0.11 };
  const r = TAIL_ROUNDS[round];
  const p = { x: sun.x + Math.cos(r.at) * r.dist * S * 1.15, y: sun.y + Math.sin(r.at) * r.dist * S };
  return { S, sun, p, arrowLen: S * 0.2 };
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, lw: number, col: string) {
  const ex = x + Math.cos(ang) * len;
  const ey = y + Math.sin(ang) * len;
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex - Math.cos(ang) * lw * 1.5, ey - Math.sin(ang) * lw * 1.5);
  ctx.stroke();
  const hl = lw * 3.2;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex + Math.cos(ang + 2.6) * hl, ey + Math.sin(ang + 2.6) * hl);
  ctx.lineTo(ex + Math.cos(ang - 2.6) * hl, ey + Math.sin(ang - 2.6) * hl);
  ctx.closePath();
  ctx.fill();
  return { ex, ey };
}

export function drawTailScene(v: View) {
  const { ctx, w, h, S } = v;
  const a = v.c.tails;
  background(v);
  const r = a.item();
  if (!r) return;
  const L = tailLayout(w, h, a.round);
  drawSun(v, L.sun);
  const prog = a.progress();
  const intro = a.phase === 0 ? easeOut(prog) : 1;
  const rev = a.phase === 1 ? prog : 0;
  const rN = S * 0.032;

  // where it came from: faded ghost comets beyond the arrows, along the way it travelled
  const mx = Math.cos(r.moving);
  const my = Math.sin(r.moving);
  const ghosts: { x: number; y: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const d = S * (0.37 + i * 0.04);
    const gx = L.p.x - mx * d;
    const gy = L.p.y - my * d;
    if (Math.hypot(gx - L.sun.x, gy - L.sun.y) < L.sun.r * 1.15) break;
    ghosts.push({ x: gx, y: gy });
  }
  ghosts.forEach((g, i) => {
    const gr = S * (0.016 - i * 0.003);
    ctx.globalAlpha = intro * (0.5 - i * 0.13);
    ctx.drawImage(softDot('214,234,250', 0.45), g.x - gr * 2, g.y - gr * 2, gr * 4, gr * 4);
  });
  ctx.globalAlpha = 1;
  const lastG = ghosts[ghosts.length - 1];
  if (lastG) {
    const nx = -my;
    const ny = mx;
    const side = ny > 0.2 ? 1 : ny < -0.2 ? -1 : 1;
    ctx.save();
    ctx.globalAlpha *= intro * 0.85;
    ctx.font = `700 ${Math.round(clamp(S * 0.024, 13, 30))}px ${FONT}`;
    ctx.fillStyle = 'rgba(214,228,245,0.9)';
    ctx.textAlign = Math.abs(nx) > 0.5 ? (nx * side > 0 ? 'left' : 'right') : 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('it came from here', lastG.x + nx * side * S * 0.04, lastG.y + ny * side * S * 0.04);
    ctx.restore();
  }

  // the tail grows on the reveal — always straight away from the Sun
  const ax = L.p.x - L.sun.x;
  const ay = L.p.y - L.sun.y;
  const al = Math.hypot(ax, ay) || 1;
  const away = { x: ax / al, y: ay / al };
  const tan = { x: mx, y: my };
  const len = S * 0.42 * easeInOut(smooth(0, 0.8, rev));
  drawCometBody(v, L.p, away, tan, len, 0.85, rN, 1, intro);

  // three numbered arrows
  const lw = Math.max(4, S * 0.009);
  r.choices.forEach((ang, i) => {
    const isAns = i === r.answer;
    let alpha = intro;
    let col = ARROW_COLS[i];
    let shake = 0;
    if (a.wrong.has(i)) {
      const t = a.trying?.idx === i ? a.tryProgress() : 1;
      shake = a.trying?.idx === i ? Math.sin(t * 40) * (1 - t) * S * 0.012 : 0;
      alpha *= 1 - 0.65 * smooth(0.4, 1, t);
      col = t < 0.5 ? '#FFB36B' : 'rgba(160,170,190,1)';
    }
    if (a.phase === 1) {
      if (isAns) col = GOLD;
      else alpha *= 1 - smooth(0, 0.4, rev) * 0.8;
    }
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    const ox = Math.cos(ang + Math.PI / 2) * shake;
    const oy = Math.sin(ang + Math.PI / 2) * shake;
    const sx = L.p.x + Math.cos(ang) * rN * 2.2 + ox;
    const sy = L.p.y + Math.sin(ang) * rN * 2.2 + oy;
    if (isAns && a.phase === 1) {
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = lw * 3;
    }
    const { ex, ey } = arrow(ctx, sx, sy, ang, L.arrowLen, lw, col);
    ctx.shadowBlur = 0;
    const br = S * 0.032;
    const bx = ex + Math.cos(ang) * br * 1.5;
    const by = ey + Math.sin(ang) * br * 1.5;
    ctx.fillStyle = 'rgba(6,9,18,0.85)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, S * 0.004);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.font = `900 ${Math.round(br * 1.3)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), bx, by + br * 0.05);
    if (a.trying?.idx === i && a.tryProgress() < 1) {
      ctx.globalAlpha = 1 - smooth(0.7, 1, a.tryProgress());
      ctx.font = `900 ${Math.round(S * 0.04)}px ${FONT}`;
      ctx.fillStyle = '#FFB36B';
      ctx.fillText('Try again!', bx, by + (Math.sin(ang) > 0 ? br * 2.2 : -br * 2.2));
    }
    ctx.restore();
  });

  // heading
  const last = a.round === TAIL_ROUNDS.length - 1;
  if (a.phase === 0) stepHeading(v, last ? 'Tricky one! It’s flying AWAY. Where’s the tail?' : 'Which way will the tail point?', h * 0.09, intro, last ? 0.72 : 0.85, 'guess');
  else stepHeading(v, last ? 'AWAY from the Sun — even out in front!' : 'AWAY from the Sun!', h * 0.09, smooth(0.3, 0.8, rev), 0.85);

  // round dots
  for (let i = 0; i < TAIL_ROUNDS.length; i++) {
    ctx.fillStyle = i < a.round || (i === a.round && a.phase === 1) ? GOLD : i === a.round ? 'rgba(244,232,208,0.8)' : 'rgba(244,232,208,0.25)';
    ctx.beginPath();
    ctx.arc(w - S * 0.05 - (TAIL_ROUNDS.length - 1 - i) * S * 0.035, S * 0.04, S * 0.009, 0, Math.PI * 2);
    ctx.fill();
  }
}

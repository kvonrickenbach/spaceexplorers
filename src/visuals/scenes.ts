import { drawCalloutsScene } from './calloutsScene';
import { tag } from './tags';
import { robotSays, type RobotMood } from './robot';
import { DISCOVERIES, discoveryIndex, drawDiscoveryMeter } from './discoveries';
import { countdownText, LIFTOFF_BANANA, LIFTOFF_MISSION, LIFTOFF_NAME, LIFTOFF_STAGES } from '../chapters/welcome';
import { drawTailScene } from './tailScene';
import { drawNebulaWhat } from './nebulaWhatScene';
import { drawTownScene } from './townScene';
import { drawSunScene } from './sun';
import { drawShapesScene } from './shapesScene';
import { drawYearScene } from './yearScene';
import { bigText, drawFinaleHome } from './finaleScene';
import { BEATS, type SceneKind } from '../app/beats';
import type { Controller } from '../app/controller';
import {
  CRATER_R,
  FLIGHT_MS,
  ROCK_D,
  TELESCOPE_TARGET,
  ZOOM_MS,
  type RockSize,
  ROCK_SIZES,
} from '../chapters/activities';
import {
  PAL,
  craterTransform,
  drawIcon,
  drawRock,
  drawTwinkles,
  globeBacking,
  moonGlobe,
  paintCrater,
  starfield,
  type IconKind,
} from './art';
import { clamp, easeIn, easeInOut, easeOut, easeOutBack, lerp, mulberry32 } from './rng';
import { drawMount } from './mountScene';
import { drawOrbit } from './orbitScene';
import { drawSkyGame } from './skyScene';
import { drawCertificate } from './certificateScene';
import { drawCollageBackdrop, drawComet, drawGalaxy, drawNebula } from './expedition';
import { drawPuffs, drawRocket, drawSchoolWorld, duskSky, schoolLayout } from './school';

export const FONT = '"Nunito", "Avenir Next Rounded", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';

export interface View {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** short edge */
  S: number;
  /** device pixel ratio applied to the canvas transform */
  dpr: number;
  c: Controller;
  /** scene clock (ms) */
  now: number;
  still: boolean;
}

/* ------------------------------------------------------------------ */
/* Layout (shared with hit-testing)                                     */
/* ------------------------------------------------------------------ */

export function moonLayout(w: number, h: number) {
  const S = Math.min(w, h);
  const aspect = w / h;
  // 16:9 → centre 65 % x; 4:3 → a touch further right to keep room for the rock.
  const cx = w * (aspect < 1.5 ? 0.665 : 0.65);
  const cy = h * 0.49;
  const R = S * (aspect < 1.5 ? 0.31 : 0.33);
  const ready = { x: w * (aspect < 1.5 ? 0.21 : 0.23), y: h * 0.42 };
  const selY = h * 0.84;
  const slot = S * (aspect < 1.5 ? 0.088 : 0.098);
  const selX0 = Math.max(w * 0.06, S * 0.08) + slot * 0.5;
  const selector = ROCK_SIZES.map((size, i) => ({
    size,
    x: selX0 + i * slot * 1.08,
    y: selY,
    d: slot * ({ 1: 0.3, 2: 0.4, 3: 0.52, 4: 0.64, 5: 0.78 } as const)[size],
    ring: slot * 0.5,
  }));
  return { cx, cy, R, ready, selector, S };
}

export function hitSelector(w: number, h: number, px: number, py: number): RockSize | null {
  const L = moonLayout(w, h);
  for (const s of L.selector) if (Math.hypot(px - s.x, py - s.y) <= s.ring * 1.1) return s.size;
  return null;
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                        */
/* ------------------------------------------------------------------ */

export function background(v: View, alpha = 1) {
  const { ctx, w, h } = v;
  const sf = starfield(Math.round(w * v.dpr), Math.round(h * v.dpr));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.scale(1 / v.dpr, 1 / v.dpr);
  ctx.drawImage(sf, 0, 0);
  drawTwinkles(ctx, v.now / 1000, v.still);
  ctx.restore();
}

export function title(v: View, text: string, x: number, y: number, align: CanvasTextAlign, sizeMul = 1, alpha = 1) {
  const { ctx, S } = v;
  if (alpha <= 0.01) return;
  const px = Math.round(clamp(S * 0.062 * sizeMul, 30, 92));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `800 ${px}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${Math.round(px * 0.04)}px`;
  ctx.shadowColor = 'rgba(5,10,25,0.8)';
  ctx.shadowBlur = px * 0.35;
  ctx.fillStyle = PAL.text;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Title is visible for ~3.5 s after arrival then fades. */
export function arrivalTitleAlpha(v: View, keep = false) {
  const e = v.now - v.c.beatEnteredAt;
  if (e < 0) return 0;
  if (keep) return clamp(e / 500);
  return clamp(e / 500) * (1 - clamp((e - 3500) / 900));
}

export function smallLabel(v: View, text: string, x: number, y: number, align: CanvasTextAlign = 'left') {
  const { ctx, S } = v;
  const px = Math.round(clamp(S * 0.022, 13, 28));
  ctx.save();
  ctx.font = `700 ${px}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width;
  const padX = px * 0.7;
  const bx = align === 'left' ? x : align === 'right' ? x - tw - padX * 2 : x - tw / 2 - padX;
  ctx.fillStyle = 'rgba(8,12,24,0.72)';
  ctx.beginPath();
  ctx.roundRect(bx, y - px * 0.9, tw + padX * 2, px * 1.8, px * 0.9);
  ctx.fill();
  ctx.fillStyle = PAL.amber;
  ctx.fillText(text, bx + padX + (align === 'center' ? tw / 2 : align === 'right' ? tw : 0), y);
  ctx.restore();
}

export function progressStrip(v: View, cx: number, cy: number) {
  const kinds: [IconKind, string][] = [
    ['moon', 'moon'],
    ['sun', 'sun'],
    ['comet', 'comet'],
    ['nebula', 'nebula'],
    ['galaxy', 'galaxy'],
  ];
  const size = v.S * 0.07;
  const gap = size * 1.5;
  const x0 = cx - (gap * (kinds.length - 1)) / 2;
  kinds.forEach(([k, ch], i) => drawIcon(v.ctx, k, x0 + i * gap, cy, size, v.c.discovered.has(ch as never)));
}

/* ------------------------------------------------------------------ */
/* Welcome                                                              */
/* ------------------------------------------------------------------ */

function twoLineTitle(v: View, alpha: number, y: number) {
  title(v, 'MKA Junior K Blue', v.w * 0.5, y, 'center', 0.7, alpha);
  title(v, 'Space Explorers', v.w * 0.5, y + v.S * 0.085, 'center', 1.15, alpha);
}

function drawWelcome(v: View) {
  const { ctx, w, h, S, now, still } = v;
  background(v);
  duskSky(ctx, w, h, 1);
  drawSchoolWorld(ctx, w, h, 0, false);
  const L = schoolLayout(w, h);
  const a = v.c.liftoff;
  const st = a.stage;
  const fresh = a.prevStage === st - 1;
  const prog = a.progress();
  const bob = still ? 0 : Math.sin(now / 900) * S * 0.0015;
  // countdown: the rocket warms up and rumbles a little more each number
  const heat = Math.max(0, st - LIFTOFF_MISSION);
  const shake = still || heat === 0 ? 0 : Math.sin(now / 21) * S * 0.0009 * heat;
  drawRocket(ctx, L.padX + shake, L.rocketRestY + bob, L.rocketH, heat * 0.1, now);
  if (heat > 0) drawPuffs(ctx, L.padX, L.groundY - S * 0.035, S, 0.15 + heat * 0.09);
  twoLineTitle(v, arrivalTitleAlpha(v, true) * (st >= LIFTOFF_NAME ? 0.0 : 1), h * 0.14);

  const midX = L.schoolX;
  const midY = h * 0.36;
  // robot helper beside the rocket from step 1 on
  if (st >= LIFTOFF_NAME) {
    const rp = st === LIFTOFF_NAME && fresh ? prog : 1;
    const picked = v.c.robotPickedAt > a.stageStart && st === LIFTOFF_NAME;
    const rx = L.padX - L.rocketH * 0.42;
    const size = S * 0.26;
    const ry = L.groundY - size * 0.48;
    let text = '';
    let mood: RobotMood = 'happy';
    if (st === LIFTOFF_NAME) text = picked ? 'Yay! My name is {name}! Thank you!' : 'Hi, Space Explorers! I’m your robot helper. What should my name be?';
    else if (st === LIFTOFF_MISSION) text = '5 things are hiding in space! Let’s find them ALL, then fly home!';
    else if (st === LIFTOFF_BANANA) {
      text = 'Three, two… BANANA?!';
      mood = 'silly';
    } else if (st === LIFTOFF_STAGES) text = 'Oops! You’re right — ONE!';
    else text = 'Count with me!';
    robotSays(v, text, { x: rx, y: ry, size, bubble: 'left', p: rp, mood, wave: st === LIFTOFF_NAME || st === LIFTOFF_STAGES, maxW: w * 0.42, textSize: 1.25 });
  }

  if (st === LIFTOFF_NAME) {
    // three name cards; keys 1–3 vote
    const names = v.c.settings.robotNames ?? ['BEEP', 'ZIGGY', 'COSMO'];
    const picked = v.c.robotPickedAt > a.stageStart;
    title(v, 'What’s my name?', midX, h * 0.13, 'center', 1, fresh ? clamp(prog * 2) : 1);
    const cw = S * 0.3;
    const chh = S * 0.15;
    const gap = cw * 1.12;
    names.forEach((nm, i) => {
      const x = midX + (i - 1) * gap;
      const ap = still || !fresh ? 1 : easeOutBack(clamp(prog * 1.6 - i * 0.2));
      if (ap <= 0) return;
      const chosen = picked && v.c.robotPick === i;
      const dim = picked && !chosen;
      ctx.save();
      ctx.translate(x, midY);
      const pop = chosen && !still ? 1 + 0.12 * Math.max(0, 1 - (now - v.c.robotPickedAt) / 400) : 1;
      ctx.scale(ap * pop, ap * pop);
      ctx.globalAlpha *= dim ? 0.4 : 1;
      ctx.fillStyle = chosen ? 'rgba(233,183,107,0.95)' : 'rgba(14,20,38,0.88)';
      ctx.strokeStyle = chosen ? '#FFE3A6' : 'rgba(255,211,122,0.8)';
      ctx.lineWidth = Math.max(3, S * 0.005);
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -chh / 2, cw, chh, chh * 0.25);
      ctx.fill();
      ctx.stroke();
      // number badge
      const br = chh * 0.2;
      ctx.fillStyle = '#FFD37A';
      ctx.beginPath();
      ctx.arc(-cw / 2 + br * 1.1, -chh / 2 + br * 1.1, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#14202E';
      ctx.font = `900 ${Math.round(br * 1.3)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), -cw / 2 + br * 1.1, -chh / 2 + br * 1.15);
      ctx.fillStyle = chosen ? '#14202E' : '#F4E8D0';
      let px = Math.round(chh * 0.36);
      ctx.font = `900 ${px}px ${FONT}`;
      while (ctx.measureText(nm).width > cw * 0.8 && px > 10) ctx.font = `900 ${(px -= 2)}px ${FONT}`;
      ctx.fillText(nm, br * 0.4, chh * 0.06);
      ctx.restore();
    });
  } else if (st === LIFTOFF_MISSION) {
    title(v, 'Our mission: find 5 hidden things!', midX, h * 0.13, 'center', 0.9, fresh ? clamp(prog * 2) : 1);
    drawDiscoveryMeter(v, midX, midY, {
      size: S * 0.14,
      lit: () => false,
      appear: (i) => (still || !fresh ? 1 : clamp((prog - 0.08 - i * 0.14) / 0.25)),
    });
  } else if (st > LIFTOFF_MISSION) {
    const txt = countdownText(st);
    if (txt) {
      const pop = fresh ? easeOutBack(clamp(prog / 0.5)) : 1;
      const banana = st === LIFTOFF_BANANA;
      bigText(v, txt, midX, midY + (banana ? 0 : S * 0.04), banana ? S * 0.16 : S * 0.36, 1, banana ? '#FFE066' : '#F4E8D0', pop);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Telescope Detective                                                  */
/* ------------------------------------------------------------------ */

function drawTinyMoon(v: View, x: number, y: number, d: number, glow: number, haloA = 1) {
  const { ctx } = v;
  const g = ctx.createRadialGradient(x, y, d * 0.3, x, y, d * (1.8 + glow * 1.2));
  g.addColorStop(0, `rgba(244,232,208,${(0.35 + glow * 0.35) * haloA})`);
  g.addColorStop(1, 'rgba(244,232,208,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, d * (1.8 + glow * 1.2), 0, Math.PI * 2);
  ctx.fill();
  const spr = moonGlobe(Math.max(24, d * v.dpr));
  ctx.drawImage(spr, x - d / 2, y - d / 2, d, d);
}

function reticle(v: View, x: number, y: number, R: number, color: string, alpha: number, latchPulse: number) {
  const { ctx, S } = v;
  const lw = Math.max(4, S * 0.011);
  ctx.save();
  ctx.globalAlpha *= alpha;
  // soft glow
  ctx.strokeStyle = color;
  ctx.globalAlpha *= 0.25;
  ctx.lineWidth = lw * 3.2;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha /= 0.25;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.stroke();
  // four thick ticks
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78);
    ctx.lineTo(x + Math.cos(a) * R * 0.94, y + Math.sin(a) * R * 0.94);
    ctx.stroke();
  }
  if (latchPulse > 0 && latchPulse < 1) {
    ctx.globalAlpha = alpha * (1 - latchPulse) * 0.8;
    ctx.lineWidth = lw * (1 - latchPulse * 0.6);
    ctx.beginPath();
    ctx.arc(x, y, R * (1 + latchPulse * 0.55), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSearch(v: View) {
  const { ctx, w, h, S, c } = v;
  const t = c.telescope;
  t.aspect = w / h;
  const R = S * 0.12;
  t.reticleR = R / h; // viewport-height units (the activity scales x by aspect)
  background(v);
  const tx = TELESCOPE_TARGET.x * w;
  const ty = TELESCOPE_TARGET.y * h;
  const rx = t.x * w;
  const ry = t.y * h;
  // Dim everything outside the reticle.
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,20,0.5)';
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.arc(rx, ry, R, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.restore();
  const latched = t.status === 'latched';
  const sinceLatch = v.now - t.latchedAt;
  const glow = latched ? clamp(sinceLatch / 400) : 0;
  drawTinyMoon(v, tx, ty, S * 0.042, glow);
  const pulse = latched ? clamp(sinceLatch / 900) : 0;
  reticle(v, rx, ry, R, latched ? PAL.amber : PAL.teal, 1, pulse);
}

/* ------------------------------------------------------------------ */
/* Telescope zoom                                                       */
/* ------------------------------------------------------------------ */

function drawZoom(v: View) {
  const { ctx, w, h, S, c } = v;
  const p = c.zoom.progress();
  const z = easeInOut(p.zoom);
  const tx = TELESCOPE_TARGET.x * w;
  const ty = TELESCOPE_TARGET.y * h;
  // Stars drift outward from the target as we "magnify".
  ctx.save();
  const k = 1 + z * 1.6;
  ctx.translate(tx, ty);
  ctx.scale(k, k);
  ctx.translate(-tx, -ty);
  background(v, 1 - z * 0.6);
  ctx.restore();
  ctx.fillStyle = `rgba(4,8,20,${0.5 * (1 - z)})`;
  ctx.fillRect(0, 0, w, h);
  const d0 = S * 0.042;
  const d1 = S * 0.86;
  const d = Math.exp(lerp(Math.log(d0), Math.log(d1), z));
  const x = lerp(tx, w / 2, z);
  const y = lerp(ty, h / 2, z);
  if (z > 0.05) globeBacking(ctx, x, y, d / 2);
  drawTinyMoon(v, x, y, d, 1 - z, (1 - z) * (1 - z));
  if (z < 0.4) reticle(v, tx, ty, S * 0.12 * (1 + z * 2), PAL.amber, 1 - z / 0.4, 0);
}

/* ------------------------------------------------------------------ */
/* Moon — Crater Makers                                                 */
/* ------------------------------------------------------------------ */

function drawMoonScene(v: View) {
  const { ctx, w, h, S, c, now, still } = v;
  const m = c.moon;
  const L = moonLayout(w, h);
  background(v);

  // Gentle shake only on large impacts, standard motion only.
  let sx = 0;
  let sy = 0;
  const last = m.craters[m.craters.length - 1];
  if (last && !still) {
    const e = now - last.born;
    if (e >= 0 && e < 220) {
      const amp = ({ 1: 0, 2: 0, 3: 0.0016, 4: 0.0028, 5: 0.0045 } as const)[last.size] * S * (1 - e / 220);
      sx = Math.sin(e * 0.09) * amp;
      sy = Math.cos(e * 0.11) * amp;
    }
  }
  const mx = L.cx + sx;
  const my = L.cy + sy;
  const R = L.R;
  globeBacking(ctx, mx, my, R);
  ctx.drawImage(moonGlobe(R * 2 * v.dpr), mx - R, my - R, R * 2, R * 2);

  // New craters, clipped to the disk.
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, R, 0, Math.PI * 2);
  ctx.clip();
  for (const cr of m.craters) {
    const e = clamp((now - cr.born) / 420);
    const { angle, squash } = craterTransform(cr.x, cr.y);
    paintCrater(ctx, mx + cr.x * R, my + cr.y * R, cr.r * R, cr.seed, { fresh: 1, emerge: easeOutBack(e) }, angle, squash);
  }
  ctx.restore();

  // Dust puffs (local, no flash), ~900 ms after contact.
  for (const cr of m.craters) {
    const e = (now - cr.born) / 900;
    if (e < 0 || e >= 1) continue;
    const px = mx + cr.x * R;
    const py = my + cr.y * R;
    const rr = cr.r * R;
    const rnd = mulberry32(cr.seed * 7);
    const ring = easeOut(e);
    ctx.strokeStyle = `rgba(236,228,210,${0.45 * (1 - e)})`;
    ctx.lineWidth = Math.max(2, rr * 0.18 * (1 - e));
    ctx.beginPath();
    ctx.ellipse(px, py, rr * (1 + ring * 1.3), rr * (1 + ring * 1.3) * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const sp = 0.6 + rnd() * 1.4;
      const dd = rr * (0.4 + easeOut(e) * 1.6 * sp);
      const lift = -rr * 0.35 * Math.sin(e * Math.PI) * rnd();
      const pr = rr * (0.12 + rnd() * 0.16) * (0.6 + e * 0.9);
      const a0 = (1 - e) * (1 - e) * (0.55 + rnd() * 0.3);
      ctx.fillStyle = rnd() > 0.5 ? `rgba(236,228,210,${a0})` : `rgba(196,190,178,${a0})`;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * dd, py + Math.sin(a) * dd * 0.9 + lift, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rock in flight.
  const th = m.throwing;
  if (th && !th.impacted) {
    const e = clamp((now - th.start) / FLIGHT_MS);
    const te = Math.pow(e, 1.25);
    const sxp = mx + th.site.x * R;
    const syp = my + th.site.y * R;
    const p0 = L.ready;
    const p1 = { x: (p0.x + sxp) / 2, y: Math.min(p0.y, syp) - S * 0.16 };
    const pos = (t: number) => ({
      x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * sxp,
      y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * syp,
    });
    const d = ROCK_D[th.size] * S * lerp(1, 0.55, te);
    // soft dusty trail
    for (let i = 6; i >= 1; i--) {
      const tt = Math.max(0, te - i * 0.035);
      const q = pos(tt);
      ctx.fillStyle = `rgba(236,228,210,${0.12 * (1 - i / 7)})`;
      ctx.beginPath();
      ctx.arc(q.x, q.y, d * 0.42 * (1 - i * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
    const q = pos(te);
    drawRock(ctx, q.x, q.y, d, 300 + th.size, te * 4.2);
  }

  // Ready rock: visible, stationary-ish, with a warm readiness glow.
  if (!th && (!m.complete || m.freeThrow)) {
    const pop = still ? 1 : easeOutBack(clamp((now - Math.max(m.readyAt, m.selectedAt)) / 320));
    const bob = still ? 0 : Math.sin(now / 650) * S * 0.004;
    const d = ROCK_D[m.selected] * S;
    const rx = L.ready.x;
    const ry = L.ready.y + bob;
    const g = ctx.createRadialGradient(rx, ry, d * 0.2, rx, ry, d * 1.05);
    g.addColorStop(0, 'rgba(233,183,107,0.42)');
    g.addColorStop(1, 'rgba(233,183,107,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, ry, d * 1.05, 0, Math.PI * 2);
    ctx.fill();
    drawRock(ctx, rx, ry, d * Math.max(0.05, pop), 300 + m.selected, -0.15);
  }

  // Size selector (lower left): five rocks, amber ring on the selected one.
  for (const s of L.selector) {
    const sel = s.size === m.selected;
    if (sel) {
      ctx.fillStyle = 'rgba(233,183,107,0.16)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.ring, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.amber;
      ctx.lineWidth = Math.max(3, S * 0.0075);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.ring, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawRock(ctx, s.x, s.y, s.d, 300 + s.size, -0.15, sel ? 1 : 0.62);
    // Mission checklist: a green tick badge once this size has made a crater.
    if (m.made.has(s.size)) {
      const cr = m.craters.find((k) => k.size === s.size);
      const pop = still || !cr ? 1 : easeOutBack(clamp((now - cr.born) / 380));
      const br = s.ring * 0.36 * pop;
      const bx = s.x + s.ring * 0.62;
      const by = s.y - s.ring * 0.62;
      if (br > 0.5) {
        ctx.fillStyle = '#3FBF6A';
        ctx.strokeStyle = 'rgba(8,12,24,0.9)';
        ctx.lineWidth = Math.max(2, br * 0.18);
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(2, br * 0.28);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - br * 0.45, by + br * 0.02);
        ctx.lineTo(bx - br * 0.1, by + br * 0.38);
        ctx.lineTo(bx + br * 0.5, by - br * 0.36);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }
  }

  const leftX = Math.max(w * 0.07, S * 0.09);
  title(v, 'THE MOON', leftX, h * 0.12, 'left', 1, m.complete ? 0 : arrivalTitleAlpha(v));

  // Mission (the robot asks), progress (above the rock picker), and the payoff.
  const sel0 = L.selector[0];
  const rSize = S * 0.15;
  const rx = leftX + rSize * 0.32;
  const ry = h * 0.33;
  const lastC = m.craters[m.craters.length - 1];
  const lastTiny = lastC && lastC.size === 1 ? lastC : undefined;
  const plink = lastTiny && !still && now - lastTiny.born < 3200 && now >= lastTiny.born;
  if (!m.complete) {
    if (plink) robotSays(v, 'Plink! That rock was SO tiny!', { x: rx, y: ry, size: rSize, mood: 'surprised', maxW: Math.min(w * 0.3, L.cx - L.R - rx), p: clamp((now - lastTiny!.born) / 500) });
    else robotSays(v, '{name} says: throw one rock of EVERY size at the Moon!', { x: rx, y: ry, size: rSize, maxW: Math.min(w * 0.3, L.cx - L.R - rx), p: still ? 1 : clamp((now - v.c.beatEnteredAt) / 700) });
    smallLabel(v, `${m.made.size} of 5 sizes`, sel0.x - sel0.ring, sel0.y - sel0.ring * 1.75, 'left');
  } else {
    const e = still ? 1 : clamp((now - m.doneAt) / 500);
    const pop = still ? 1 : easeOutBack(e);
    title(v, 'MISSION COMPLETE!', leftX, h * 0.12, 'left', 0.75 * Math.max(0.05, pop), e);
    robotSays(v, 'We did it! Bigger rock → BIGGER crater!', { x: rx, y: ry, size: rSize, wave: true, maxW: Math.min(w * 0.3, L.cx - L.R - rx), p: still ? 1 : clamp((now - m.doneAt - 250) / 600) });
    smallLabel(v, '5 of 5 sizes', sel0.x - sel0.ring, sel0.y - sel0.ring * 1.75, 'left');
  }

  // Crater counter (top right) so the class can count along; pops on each new crater.
  const n = m.craters.length;
  if (n > 0) {
    const pop = still ? 1 : 1 + 0.35 * Math.max(0, 1 - (now - m.craters[n - 1].born) / 380);
    const cxr = w - Math.max(w * 0.06, S * 0.08);
    title(v, String(n), cxr, h * 0.11, 'right', 1.25 * pop);
    smallLabel(v, n === 1 ? 'crater' : 'craters', cxr, h * 0.2, 'right');
  }
}

/* ------------------------------------------------------------------ */
/* Task C placeholders + finale                                         */
/* ------------------------------------------------------------------ */

function drawPhotoMatte(v: View) {
  v.ctx.fillStyle = '#06080C';
  v.ctx.fillRect(0, 0, v.w, v.h);
}

const SCENES: Record<SceneKind, (v: View) => void> = {
  welcome: drawWelcome,
  search: drawSearch,
  zoom: drawZoom,
  moon: drawMoonScene,
  photo: drawPhotoMatte,
  callouts: drawCalloutsScene,
  sun: drawSunScene,
  year: drawYearScene,
  comet: drawComet,
  tails: drawTailScene,
  nebula: drawNebula,
  nebulaWhat: drawNebulaWhat,
  shapes: drawShapesScene,
  galaxy: drawGalaxy,
  town: drawTownScene,
  camera: drawSkyGame,
  mount: drawMount,
  orbit: drawOrbit,
  finale: drawFinaleHome,
  collage: drawCollageBackdrop,
  certificate: drawCertificate,
};

/* ------------------------------------------------------------------ */
/* Travel transition                                                    */
/* ------------------------------------------------------------------ */

interface Streak {
  a: number;
  l0: number;
  col: string;
  wMul: number;
}
let streaks: Streak[] | null = null;
function getStreaks() {
  if (streaks) return streaks;
  const rnd = mulberry32(808);
  const cols = ['244,232,208', '196,217,239', '255,244,179'];
  streaks = Array.from({ length: 190 }, () => ({
    a: rnd() * Math.PI * 2,
    l0: rnd(),
    col: cols[Math.floor(rnd() * cols.length)],
    wMul: 0.6 + rnd() * 0.8,
  }));
  return streaks;
}

/**
 * 0–0.4 s response, 0.4–1.8 s forward movement, 1.8–2.5 s ease into destination.
 * Gentle: no white flash, moderate density.
 */
function drawTravel(v: View, p: number) {
  const { ctx, w, h, S } = v;
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(w, h) * 0.55;
  const minR = S * 0.03;
  const lmin = Math.log(minR);
  const lmax = Math.log(maxR);
  const span = lmax - lmin;
  // speed envelope
  const sp = p < 0.16 ? easeInOut(p / 0.16) : p < 0.72 ? 1 : 1 - easeInOut((p - 0.72) / 0.28);
  // integrated travel distance (approximate, monotonic)
  const dist = p < 0.16 ? (p / 0.16) * 0.08 : p < 0.72 ? 0.08 + (p - 0.16) * 1.6 : 0.976 + (p - 0.72) * 0.6 * (1 - (p - 0.72) / 0.56);
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of getStreaks()) {
    const lr = lmin + ((s.l0 + dist * 1.4) % 1) * span;
    const r1 = Math.exp(lr);
    const r0 = Math.exp(lr - (0.04 + sp * 0.32));
    const fadeIn = clamp((r1 - minR) / (S * 0.15));
    const a = 0.75 * fadeIn * (0.25 + 0.75 * sp);
    if (a < 0.02) continue;
    ctx.strokeStyle = `rgba(${s.col},${a})`;
    ctx.lineWidth = Math.max(1, (S / 700) * s.wMul * (0.6 + (r1 / maxR) * 2.2));
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(s.a) * r0, cy + Math.sin(s.a) * r0);
    ctx.lineTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1);
    ctx.stroke();
  }
  ctx.restore();
  // Our rocket rides along in the lower centre.
  const ra = clamp(p / 0.15) * (1 - clamp((p - 0.72) / 0.2));
  if (ra > 0) {
    ctx.save();
    ctx.globalAlpha *= ra;
    const bob = Math.sin(v.now / 300) * S * 0.006;
    drawRocket(ctx, cx, h * 0.64 + bob, S * 0.24, 0.6 + 0.4 * sp, v.now, -0.08);
    ctx.restore();
  }
}

/**
 * Lift-off from school (first leg): engine puffs, rocket climbs while the school
 * and ground slide away below and the dusk sky deepens into space.
 */
function drawLaunch(v: View, p: number, toScene: SceneKind) {
  const { ctx, w, h, S, now } = v;
  const L = schoolLayout(w, h);
  const pan = easeIn(clamp((p - 0.12) / 0.6));
  background(v);
  duskSky(ctx, w, h, 1 - pan);
  const dy = pan * h * 1.25;
  drawSchoolWorld(ctx, w, h, dy, false);
  drawPuffs(ctx, L.padX, L.groundY - S * 0.035 + dy, S, clamp(p / 0.6));
  const rise = easeInOut(clamp((p - 0.06) / 0.55));
  let ry = lerp(L.rocketRestY, h * 0.45, rise);
  ry -= easeIn(clamp((p - 0.62) / 0.3)) * h * 0.85;
  const rx = lerp(L.padX, w * 0.6, rise);
  const flame = clamp(p / 0.06);
  drawRocket(ctx, rx, ry, L.rocketH * lerp(1, 0.8, rise), flame, now, rise * 0.06);
  const inA = easeInOut(clamp((p - 0.74) / 0.26));
  if (inA > 0) {
    ctx.save();
    ctx.globalAlpha = inA;
    SCENES[toScene](v);
    ctx.restore();
  }
}

/** During each trip: the five discoveries, the one just found pops, the next stop pulses. */
function travelMeter(v: View, p: number, fromCh: string, toCh: string) {
  const { w, h, S } = v;
  const a = clamp((p - 0.06) / 0.14) * (1 - clamp((p - 0.82) / 0.12));
  if (a <= 0.01) return;
  const fromI = discoveryIndex(fromCh);
  const toI = discoveryIndex(toCh);
  const found = DISCOVERIES.filter((d) => v.c.discovered.has(d.kind as never)).length;
  const justFound = fromI >= 0 && v.c.discovered.has(DISCOVERIES[fromI].kind as never);
  v.ctx.save();
  v.ctx.globalAlpha *= a;
  drawDiscoveryMeter(v, w / 2, h * 0.13, {
    size: S * 0.1,
    celebrate: justFound ? { i: fromI, p: clamp((p - 0.18) / 0.45) } : undefined,
    next: toI >= 0 && !v.c.discovered.has(DISCOVERIES[toI].kind as never) ? toI : undefined,
  });
  const line =
    toCh === 'finale'
      ? found >= DISCOVERIES.length
        ? 'All 5 discoveries! Let’s fly home!'
        : `${found} of 5 found · Let’s fly home!`
      : toI >= 0
        ? `${found} of 5 found · Next stop: ${DISCOVERIES[toI].name}!`
        : toCh === 'camera'
          ? `${found} of 5 found · Next: how I take my space pictures!`
          : `${found} of 5 found!`;
  tag(v, line, w / 2, h * 0.25, { side: 'center', maxW: w * 0.7, size: 0.95 });
  v.ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Frame                                                                */
/* ------------------------------------------------------------------ */

export function drawFrame(v: View) {
  const { c, ctx } = v;
  const tr = c.transition;
  if (!tr) {
    SCENES[c.beat.scene](v);
    return;
  }
  const p = clamp((v.now - tr.start) / tr.duration);
  const fromScene = BEATS[tr.fromBeat].scene;
  const toScene = BEATS[tr.toBeat].scene;
  if (tr.kind === 'dissolve') {
    SCENES[fromScene](v);
    ctx.save();
    ctx.globalAlpha = easeInOut(p);
    SCENES[toScene](v);
    ctx.restore();
    return;
  }
  if (tr.kind === 'launch') {
    drawLaunch(v, p, toScene);
    return;
  }
  // travel
  background(v);
  const outA = 1 - clamp(p / 0.22);
  if (outA > 0) {
    ctx.save();
    ctx.globalAlpha = outA;
    SCENES[fromScene](v);
    ctx.restore();
  }
  drawTravel(v, p);
  travelMeter(v, p, BEATS[tr.fromBeat].chapter, BEATS[tr.toBeat].chapter);
  const inA = easeInOut(clamp((p - 0.7) / 0.3));
  if (inA > 0) {
    ctx.save();
    ctx.globalAlpha = inA;
    SCENES[toScene](v);
    ctx.restore();
  }
}

export { ZOOM_MS, CRATER_R };

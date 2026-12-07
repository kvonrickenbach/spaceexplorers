import type { SceneClock } from '../app/clock';
import { audio } from '../audio/audio';
import { mulberry32 } from '../visuals/rng';

/* ------------------------------------------------------------------ */
/* Telescope Detective                                                 */
/* ------------------------------------------------------------------ */

/** Fixed, seeded target location (fraction of the viewport), per the visual bible. */
export const TELESCOPE_TARGET = { x: 0.68, y: 0.37 };
export const RETICLE_START = { x: 0.42, y: 0.56 };
export const ASSIST_MS = 850;
export const HOVER_LATCH_MS = 300;

export type TelescopeStatus = 'searching' | 'assisting' | 'latched';

export class TelescopeActivity {
  status: TelescopeStatus = 'searching';
  /** Reticle centre, viewport fractions. */
  x = RETICLE_START.x;
  y = RETICLE_START.y;
  assistFrom = { x: 0, y: 0 };
  assistStart = 0;
  latchedAt = -1e9;
  hoverSince: number | null = null;
  pointerTarget: { x: number; y: number } | null = null;
  /** Reticle radius in viewport-short-edge fraction (set by the renderer for hit-testing). */
  reticleR = 0.12;
  aspect = 16 / 9;
  latchCount = 0;
  private clock: SceneClock;

  constructor(clock: SceneClock) {
    this.clock = clock;
  }

  reset() {
    this.status = 'searching';
    this.x = RETICLE_START.x;
    this.y = RETICLE_START.y;
    this.hoverSince = null;
    this.pointerTarget = null;
    this.latchedAt = -1e9;
  }

  /** Returns true if Space was consumed by the activity. */
  primary(): boolean {
    if (this.status === 'searching') {
      this.status = 'assisting';
      this.assistFrom = { x: this.x, y: this.y };
      this.assistStart = this.clock.now;
      this.pointerTarget = null;
      this.clock.after(ASSIST_MS, () => {
        if (this.status === 'assisting') this.latch();
      });
      return true;
    }
    if (this.status === 'assisting') return true; // locked until latch
    return false; // latched → Space advances to the zoom
  }

  isBusy() {
    return this.status === 'assisting';
  }

  pointerMove(x: number, y: number) {
    if (this.status !== 'searching') return;
    this.pointerTarget = { x, y };
  }

  private latch() {
    if (this.status === 'latched') return;
    this.status = 'latched';
    this.x = TELESCOPE_TARGET.x;
    this.y = TELESCOPE_TARGET.y;
    this.latchedAt = this.clock.now;
    this.latchCount++;
    audio.play('discovery-chime');
  }

  /** Called every frame with the frame delta. */
  update(dtMs: number) {
    if (this.status === 'assisting') {
      const t = Math.min(1, (this.clock.now - this.assistStart) / ASSIST_MS);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.x = this.assistFrom.x + (TELESCOPE_TARGET.x - this.assistFrom.x) * e;
      this.y = this.assistFrom.y + (TELESCOPE_TARGET.y - this.assistFrom.y) * e;
      return;
    }
    if (this.status !== 'searching') return;
    if (this.pointerTarget) {
      const k = 1 - Math.pow(0.0005, dtMs / 1000); // smooth follow
      this.x += (this.pointerTarget.x - this.x) * k;
      this.y += (this.pointerTarget.y - this.y) * k;
    }
    // Hover latch: reticle centre near target for ~300 ms (measured in short-edge units).
    const dx = (this.x - TELESCOPE_TARGET.x) * this.aspect;
    const dy = this.y - TELESCOPE_TARGET.y;
    const dist = Math.hypot(dx, dy);
    if (dist < this.reticleR * 0.55) {
      if (this.hoverSince === null) this.hoverSince = this.clock.now;
      else if (this.clock.now - this.hoverSince >= HOVER_LATCH_MS) this.latch();
    } else {
      this.hoverSince = null;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Telescope zoom                                                      */
/* ------------------------------------------------------------------ */

export const ZOOM_MS = 1800;
export const ZOOM_DISSOLVE_MS = 700;

export class ZoomActivity {
  start = -1e9;
  private clock: SceneClock;
  constructor(clock: SceneClock) {
    this.clock = clock;
  }
  play() {
    this.start = this.clock.now;
    audio.play('telescope-focus');
  }
  finish() {
    this.start = -1e9;
  }
  isBusy() {
    return this.clock.now - this.start < ZOOM_MS + ZOOM_DISSOLVE_MS;
  }
  /** 0..1 zoom progress, 0..1 photo dissolve progress. */
  progress() {
    const e = this.clock.now - this.start;
    return {
      zoom: Math.min(1, Math.max(0, e / ZOOM_MS)),
      photo: Math.min(1, Math.max(0, (e - ZOOM_MS) / ZOOM_DISSOLVE_MS)),
    };
  }
}

/* ------------------------------------------------------------------ */
/* Moon — Crater Makers                                                */
/* ------------------------------------------------------------------ */

export type RockSize = 1 | 2 | 3 | 4 | 5;
export const ROCK_SIZES: RockSize[] = [1, 2, 3, 4, 5];
export const ROCK_NAMES: Record<RockSize, string> = { 1: 'Tiny', 2: 'Small', 3: 'Medium', 4: 'Big', 5: 'Giant' };

/** Crater radius as a fraction of the Moon's radius (tiny → giant ≈ 1 : 5). */
export const CRATER_R: Record<RockSize, number> = { 1: 0.05, 2: 0.085, 3: 0.13, 4: 0.18, 5: 0.25 };
/** Ready-rock diameter as a fraction of the viewport short edge. */
export const ROCK_D: Record<RockSize, number> = { 1: 0.045, 2: 0.062, 3: 0.085, 4: 0.108, 5: 0.135 };
/** Launch / impact sound shaping per size (bigger = lower and louder). */
export const ROCK_RATE: Record<RockSize, number> = { 1: 1.3, 2: 1.15, 3: 1, 4: 0.88, 5: 0.75 };
export const ROCK_GAIN: Record<RockSize, number> = { 1: 0.6, 2: 0.72, 3: 0.85, 4: 0.93, 5: 1 };

export const FLIGHT_MS = 800;
export const READY_MS = 1500;

/**
 * Deterministic impact sites in Moon-disk units (radius = 1, +y down).
 * The first three never overlap even if all three throws are GIANT; the rest are
 * spread out by farthest-point sampling so ~24 throws land in fresh places.
 */
const FIXED_SITES: { x: number; y: number }[] = [
  { x: -0.28, y: 0.02 },
  { x: 0.3, y: -0.3 },
  { x: 0.16, y: 0.4 },
  { x: -0.42, y: -0.44 },
  { x: 0.55, y: 0.18 },
  { x: -0.06, y: -0.62 },
  { x: -0.5, y: 0.46 },
  { x: 0.02, y: -0.1 },
];

function spreadSites(fixed: { x: number; y: number }[], total: number) {
  const out = fixed.slice();
  const rnd = mulberry32(4242);
  while (out.length < total) {
    let best = { x: 0, y: 0 };
    let bestD = -1;
    for (let i = 0; i < 160; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.72;
      const c = { x: Math.cos(a) * r, y: Math.sin(a) * r };
      const d = Math.min(...out.map((o) => Math.hypot(o.x - c.x, o.y - c.y)));
      if (d > bestD) {
        bestD = d;
        best = c;
      }
    }
    out.push(best);
  }
  return out;
}

export const IMPACT_SITES = spreadSites(FIXED_SITES, 24);

export interface Crater {
  x: number;
  y: number;
  /** radius, fraction of moon radius */
  r: number;
  size: RockSize;
  seed: number;
  /** scene-clock time of impact (for the emerge animation) */
  born: number;
}

export interface Throw {
  size: RockSize;
  start: number;
  site: { x: number; y: number };
  seed: number;
  impacted: boolean;
}

export class MoonActivity {
  selected: RockSize = 1;
  /** Mission: one crater of every size. Sizes landed so far. */
  made = new Set<RockSize>();
  /** scene-clock time the fifth size landed (-1e9 = not yet) */
  doneAt = -1e9;
  /** after the mission, picking a rock (1–5) allows one more throw */
  freeThrow = false;
  selectedAt = -1e9;
  craters: Crater[] = [];
  throwing: Throw | null = null;
  readyAt = -1e9;
  impactCount = 0;
  launches = 0;
  private clock: SceneClock;

  constructor(clock: SceneClock) {
    this.clock = clock;
  }

  reset() {
    this.cancel();
    this.craters = [];
    this.impactCount = 0;
    this.made = new Set();
    this.doneAt = -1e9;
    this.freeThrow = false;
    this.selected = 1;
    this.selectedAt = -1e9;
    this.readyAt = this.clock.now;
  }

  /** Drop any in-flight throw (navigation away / blackout-safe). Committed craters stay. */
  cancel() {
    this.throwing = null;
  }

  get complete() {
    return this.made.size === ROCK_SIZES.length;
  }

  /** The next size still missing, counting up from the current one. */
  nextMissing(): RockSize | null {
    for (let i = 1; i <= ROCK_SIZES.length; i++) {
      const s = (((this.selected - 1 + i) % ROCK_SIZES.length) + 1) as RockSize;
      if (!this.made.has(s)) return s;
    }
    return null;
  }

  select(size: RockSize) {
    if (this.complete) this.freeThrow = true;
    if (this.selected === size) return;
    this.selected = size;
    this.selectedAt = this.clock.now;
  }

  isBusy() {
    return this.throwing !== null;
  }

  nextSite(n: number) {
    const base = IMPACT_SITES[n % IMPACT_SITES.length];
    if (n < IMPACT_SITES.length) return base;
    // After 24 impacts reuse the sequence with small deterministic offsets (overlap allowed).
    const rnd = mulberry32(1000 + n);
    return { x: base.x + (rnd() - 0.5) * 0.18, y: base.y + (rnd() - 0.5) * 0.18 };
  }

  /**
   * Space: throws the selected rock (locked during a throw). Once every size has
   * landed, Space moves on — unless a rock was picked again (1–5) for a bonus throw.
   */
  primary(): boolean {
    if (this.throwing) return true;
    if (this.complete) {
      if (!this.freeThrow) return false;
      this.freeThrow = false;
    }
    const n = this.impactCount + (this.throwing ? 1 : 0);
    const th: Throw = {
      size: this.selected,
      start: this.clock.now,
      site: this.nextSite(n),
      seed: 77 + n * 13,
      impacted: false,
    };
    this.throwing = th;
    this.launches++;
    audio.play('rock-launch', { rate: ROCK_RATE[th.size] });
    this.clock.after(FLIGHT_MS, () => {
      if (this.throwing !== th) return;
      th.impacted = true;
      this.craters.push({
        x: th.site.x,
        y: th.site.y,
        r: CRATER_R[th.size],
        size: th.size,
        seed: th.seed,
        born: this.clock.now,
      });
      this.impactCount++;
      audio.play('moon-impact', { gain: ROCK_GAIN[th.size], rate: ROCK_RATE[th.size] });
      if (th.size === 1) audio.play('squeak', { rate: 1.15 }); // the tiny pebble: a silly plink
      const wasDone = this.complete;
      this.made.add(th.size);
      if (!wasDone && this.complete) {
        this.doneAt = this.clock.now;
        audio.play('discovery-chime');
      }
    });
    this.clock.after(READY_MS, () => {
      if (this.throwing !== th) return;
      this.throwing = null;
      this.readyAt = this.clock.now;
      // Line up the next size still missing (the class can still pick any rock).
      const nx = this.nextMissing();
      if (nx && this.made.has(this.selected)) {
        this.selected = nx;
        this.selectedAt = this.clock.now;
      }
    });
    return true;
  }
}

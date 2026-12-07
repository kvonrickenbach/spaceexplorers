import type { SceneClock } from '../app/clock';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * A press-to-advance staged simulation (comet, space cloud, galaxy, finale recap).
 * Space moves one stage forward; the step animates for a fixed time and then holds.
 * Space is ignored while a step animates; at the last stage Space is not consumed
 * (the controller then advances to the photo). No automatic progression.
 */
export class StagedActivity {
  stage = 0;
  prevStage = 0;
  stageStart = -1e9;
  steps = 0;
  private clock: SceneClock;
  maxStage: number;
  private durFor: (toStage: number) => number;
  private onStep?: (toStage: number) => void;

  constructor(clock: SceneClock, maxStage: number, durFor: (toStage: number) => number, onStep?: (toStage: number) => void) {
    this.clock = clock;
    this.maxStage = maxStage;
    this.durFor = durFor;
    this.onStep = onStep;
  }

  reset() {
    this.stage = 0;
    this.prevStage = 0;
    this.stageStart = -1e9;
  }

  /** Complete any animating step immediately (navigation away). */
  settle() {
    this.stageStart = -1e9;
    this.prevStage = this.stage;
  }

  duration() {
    return this.durFor(this.stage);
  }

  /** 0..1 progress of the current step (1 when holding). */
  progress() {
    return clamp01((this.clock.now - this.stageStart) / this.duration());
  }

  isBusy() {
    return this.clock.now < this.stageStart + this.duration();
  }

  done() {
    return this.stage >= this.maxStage;
  }

  /** Returns true when the press was used (step started, or locked mid-step). */
  primary(): boolean {
    if (this.isBusy()) return true;
    if (this.done()) return false;
    this.prevStage = this.stage;
    this.stage++;
    this.steps++;
    this.stageStart = this.clock.now;
    this.onStep?.(this.stage);
    return true;
  }

  /** Smooth position between prevStage and stage (eased). */
  position(ease: (t: number) => number = (t) => t) {
    return this.prevStage + (this.stage - this.prevStage) * ease(this.progress());
  }
}

/**
 * E01 Space Camera game: tap a dark spot of sky (or Space for a default spot),
 * then each press adds pictures: one picture → many (illustration) → all of them.
 */
export class SkyActivity extends StagedActivity {
  spot = { x: 0.64, y: 0.34 };
  picked = false;

  reset() {
    super.reset();
    this.spot = { x: 0.64, y: 0.34 };
    this.picked = false;
  }

  /** Tap on the sky (fractions of the screen). Only the first step takes a spot. */
  pick(fx: number, fy: number): boolean {
    if (this.stage !== 0 || this.isBusy()) return false;
    this.spot = { x: Math.min(0.88, Math.max(0.12, fx)), y: Math.min(0.8, Math.max(0.2, fy)) };
    this.picked = true;
    return this.primary();
  }
}

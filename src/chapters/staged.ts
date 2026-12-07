import { audio } from '../audio/audio';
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
  readonly maxStage: number;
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

export const EXPOSURE_MS = 5000;
export const EXPOSURES = 3;

/**
 * Space Camera: Space starts a 5-second exposure (starts exactly on the press);
 * at the end a quiet click and the next frame. After the third exposure the
 * controller shows the finished photograph. Navigation cancels an exposure in
 * progress (it does not complete later).
 */
export class CameraActivity {
  /** completed exposures, 0..3 */
  stage = 0;
  exposing = false;
  exposeStart = -1e9;
  private clock: SceneClock;
  onFinished: () => void = () => {};

  constructor(clock: SceneClock) {
    this.clock = clock;
  }

  reset() {
    this.stage = 0;
    this.exposing = false;
    this.exposeStart = -1e9;
  }

  cancel() {
    this.exposing = false;
  }

  isBusy() {
    return this.exposing;
  }

  progress() {
    return this.exposing ? clamp01((this.clock.now - this.exposeStart) / EXPOSURE_MS) : 0;
  }

  primary(): boolean {
    if (this.exposing) return true;
    if (this.stage >= EXPOSURES) return false;
    this.exposing = true;
    this.exposeStart = this.clock.now;
    const gen = this.exposeStart;
    this.clock.after(EXPOSURE_MS, () => {
      if (!this.exposing || this.exposeStart !== gen) return;
      this.exposing = false;
      this.stage++;
      audio.play('camera-complete');
      if (this.stage >= EXPOSURES) this.onFinished();
    });
    return true;
  }
}

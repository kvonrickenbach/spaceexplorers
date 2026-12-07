import { audio } from '../audio/audio';
import type { SceneClock } from '../app/clock';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * Which way does the tail point? Each round puts the comet somewhere round the Sun
 * with three numbered arrows. 1/2/3 = a child's guess (wrong: that arrow shakes and
 * dims, "Try again!"), Space or the right number = the tail grows (always away from
 * the Sun). Angles are screen angles (0 = right, +π/2 = down).
 */
export interface TailRound {
  /** where the comet sits, as an angle round the Sun */
  at: number;
  /** distance from the Sun, as a fraction of the short screen edge */
  dist: number;
  /** direction the comet is travelling */
  moving: number;
  /** the three arrow directions, in card order 1, 2, 3 */
  choices: number[];
  answer: number;
}

const away = (at: number) => at;
const toward = (at: number) => at + Math.PI;

export const TAIL_ROUNDS: TailRound[] = [
  // left of the Sun, travelling down the screen ("behind it" = up)
  { at: Math.PI, dist: 0.5, moving: Math.PI / 2, choices: [toward(Math.PI), -Math.PI / 2, away(Math.PI)], answer: 2 },
  // upper right of the Sun, travelling round ("behind it" = down-right)
  { at: -Math.PI / 6, dist: 0.4, moving: (-2 * Math.PI) / 3, choices: [away(-Math.PI / 6), toward(-Math.PI / 6), Math.PI / 3], answer: 0 },
  // heading AWAY from the Sun: "behind it" points back the way it came, but the tail goes out in front
  { at: Math.PI * 0.9, dist: 0.5, moving: Math.PI * 0.9 - 0.4, choices: [Math.PI * 0.9 + Math.PI / 2, away(Math.PI * 0.9), Math.PI * 0.9 - 0.4 + Math.PI], answer: 1 },
];

export const TAIL_REVEAL_MS = 1700;
export const TAIL_TRY_MS = 1300;
export const TAIL_NEXT_MS = 700;

export class TailGameActivity {
  round = 0;
  /** 0 = asking, 1 = revealed */
  phase: 0 | 1 = 0;
  phaseStart = -1e9;
  wrong = new Set<number>();
  trying: { idx: number; at: number } | null = null;
  guessed = false;
  private clock: SceneClock;

  constructor(clock: SceneClock) {
    this.clock = clock;
  }

  get count() {
    return TAIL_ROUNDS.length;
  }

  item() {
    return TAIL_ROUNDS[this.round];
  }

  reset() {
    this.round = 0;
    this.phase = 0;
    this.phaseStart = -1e9;
    this.wrong.clear();
    this.trying = null;
    this.guessed = false;
  }

  settle() {
    this.phaseStart = -1e9;
    this.trying = null;
  }

  duration() {
    return this.phase === 1 ? TAIL_REVEAL_MS : TAIL_NEXT_MS;
  }

  progress() {
    return clamp01((this.clock.now - this.phaseStart) / this.duration());
  }

  tryProgress() {
    return this.trying ? clamp01((this.clock.now - this.trying.at) / TAIL_TRY_MS) : 1;
  }

  isBusy() {
    if (this.trying && this.clock.now < this.trying.at + TAIL_TRY_MS) return true;
    return this.clock.now < this.phaseStart + this.duration();
  }

  private reveal(guessed: boolean) {
    this.phase = 1;
    this.phaseStart = this.clock.now;
    this.guessed = guessed;
    this.trying = null;
    audio.play('comet-shimmer');
    this.clock.after(TAIL_REVEAL_MS * 0.7, () => audio.play('discovery-chime'));
  }

  primary(): boolean {
    if (this.isBusy()) return true;
    if (this.phase === 0) {
      this.reveal(false);
      return true;
    }
    if (this.round >= TAIL_ROUNDS.length - 1) return false;
    this.round++;
    this.phase = 0;
    this.phaseStart = this.clock.now;
    this.wrong.clear();
    this.guessed = false;
    return true;
  }

  guess(idx: number) {
    if (this.phase !== 0 || this.isBusy() || idx < 0 || idx > 2 || this.wrong.has(idx)) return;
    if (idx === this.item().answer) {
      this.reveal(true);
      return;
    }
    this.wrong.add(idx);
    this.trying = { idx, at: this.clock.now };
    audio.play('cloud-gather', { rate: 0.8 });
  }
}

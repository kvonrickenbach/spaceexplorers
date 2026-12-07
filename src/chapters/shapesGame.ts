import { audio } from '../audio/audio';
import type { SceneClock } from '../app/clock';
import { gameItems } from '../content/content';

export const GAME_CHOICES_MS = 500;
export const GAME_REVEAL_MS = 1800;
export const GAME_NEXT_MS = 600;
export const GAME_WIGGLE_MS = 450;

/**
 * "What is this cloud named after?" For each nebula photo:
 *   phase 0  the photo alone ("What do you see?")
 *   phase 1  three picture choices appear (keys 1/2/3 = a child's guess)
 *   phase 2  the answer flies from its card onto the photo and its name appears
 * Space always moves on (photo → choices → reveal → next photo); a wrong 1/2/3 only
 * wiggles that card. Nothing advances by itself. After the last reveal Space leaves.
 */
export class ShapeGameActivity {
  index = 0;
  phase: 0 | 1 | 2 = 0;
  phaseStart = -1e9;
  /** choice slots (0..2) already guessed wrong for this photo, with the time of the guess */
  wrong = new Map<number, number>();
  /** whether the reveal came from a correct guess (true) or from Space (false) */
  guessed = false;
  private clock: SceneClock;

  constructor(clock: SceneClock) {
    this.clock = clock;
  }

  get count() {
    return gameItems().length;
  }

  item() {
    return gameItems()[this.index];
  }

  answerSlot() {
    const g = this.item()?.game;
    return g ? g.choices.indexOf(g.answer) : -1;
  }

  reset() {
    this.index = 0;
    this.phase = 0;
    this.phaseStart = -1e9;
    this.wrong.clear();
    this.guessed = false;
  }

  settle() {
    this.phaseStart = -1e9;
  }

  duration() {
    return this.phase === 2 ? GAME_REVEAL_MS : this.phase === 1 ? GAME_CHOICES_MS : GAME_NEXT_MS;
  }

  progress() {
    const t = (this.clock.now - this.phaseStart) / this.duration();
    return t < 0 ? 0 : t > 1 ? 1 : t;
  }

  isBusy() {
    return this.clock.now < this.phaseStart + this.duration();
  }

  private go(phase: 0 | 1 | 2) {
    this.phase = phase;
    this.phaseStart = this.clock.now;
  }

  private reveal(guessed: boolean) {
    this.guessed = guessed;
    this.go(2);
    audio.play('discovery-chime');
  }

  /** Space. Returns false only after the last reveal (the controller then moves on). */
  primary(): boolean {
    if (this.isBusy()) return true;
    if (this.phase === 0) {
      this.go(1);
      return true;
    }
    if (this.phase === 1) {
      this.reveal(false);
      return true;
    }
    if (this.index < this.count - 1) {
      this.index++;
      this.wrong.clear();
      this.guessed = false;
      this.go(0);
      return true;
    }
    return false;
  }

  /** Keys 1/2/3 while the choices are showing. */
  guess(slot: number) {
    if (this.phase !== 1 || this.isBusy() || slot < 0 || slot > 2) return;
    if (slot === this.answerSlot()) this.reveal(true);
    else this.wrong.set(slot, this.clock.now);
  }
}

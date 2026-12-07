import { audio } from '../audio/audio';
import type { SceneClock } from '../app/clock';
import { gameItems } from '../content/content';

export const GAME_CHOICES_MS = 500;
export const GAME_REVEAL_MS = 1800;
export const GAME_NEXT_MS = 600;
export const GAME_WIGGLE_MS = 450;
/** a wrong guess: its picture flies onto the cloud, doesn't fit, "Try again!", flies home */
export const GAME_TRY_MS = 2400;
/** extra time when the answer also flies onto a second, smaller match (the tree's Cone) */
export const GAME_ECHO_MS = 1800;

/**
 * "What is this cloud named after?" For each nebula photo:
 *   phase 0  the photo alone ("What do you see?")
 *   phase 1  three picture choices appear (keys 1/2/3 = a child's guess)
 *   phase 2  the answer flies from its card onto the photo and its name appears
 * Space always moves on (photo → choices → reveal → next photo). A wrong 1/2/3 flies
 * that picture onto the cloud too, shows "Try again!", then sends it home and dims its
 * card; input waits until it is back. Nothing advances by itself. After the last reveal
 * Space leaves.
 */
export class ShapeGameActivity {
  index = 0;
  phase: 0 | 1 | 2 = 0;
  phaseStart = -1e9;
  /** choice slots (0..2) already guessed wrong for this photo, with the time of the guess */
  wrong = new Map<number, number>();
  /** whether the reveal came from a correct guess (true) or from Space (false) */
  guessed = false;
  /** the wrong guess currently being tried on the cloud */
  trying: { slot: number; at: number } | null = null;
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
    this.trying = null;
  }

  settle() {
    this.phaseStart = -1e9;
    this.trying = null;
  }

  /** 0..1 through the current wrong-guess try, or -1 when none is running */
  tryProgress() {
    if (!this.trying) return -1;
    const t = (this.clock.now - this.trying.at) / GAME_TRY_MS;
    return t < 0 ? 0 : t >= 1 ? -1 : t;
  }

  duration() {
    if (this.phase === 2) return GAME_REVEAL_MS + (this.item()?.game?.echo ? GAME_ECHO_MS : 0);
    return this.phase === 1 ? GAME_CHOICES_MS : GAME_NEXT_MS;
  }

  /** 0..1 through the main reveal (answer flies on, outline, name) */
  revealProgress() {
    const t = (this.clock.now - this.phaseStart) / GAME_REVEAL_MS;
    return t < 0 ? 0 : t > 1 ? 1 : t;
  }

  /** 0..1 through the echo (second, smaller match), or 0 before it starts */
  echoProgress() {
    const t = (this.clock.now - this.phaseStart - GAME_REVEAL_MS) / GAME_ECHO_MS;
    return t < 0 ? 0 : t > 1 ? 1 : t;
  }

  progress() {
    const t = (this.clock.now - this.phaseStart) / this.duration();
    return t < 0 ? 0 : t > 1 ? 1 : t;
  }

  isBusy() {
    if (this.trying && this.clock.now < this.trying.at + GAME_TRY_MS) return true;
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
      this.trying = null;
      this.go(0);
      return true;
    }
    return false;
  }

  /** Keys 1/2/3 while the choices are showing. */
  guess(slot: number) {
    if (this.phase !== 1 || this.isBusy() || slot < 0 || slot > 2) return;
    if (slot === this.answerSlot()) this.reveal(true);
    else if (!this.wrong.has(slot)) {
      this.wrong.set(slot, this.clock.now);
      this.trying = { slot, at: this.clock.now };
    }
  }
}

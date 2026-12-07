import { audio } from '../audio/audio';
import type { SceneClock } from '../app/clock';

export const YEAR_QUARTER_MS = 1500;
export const YEAR_LAP_MS = 1000;
export const YEAR_MAX_TRIPS = 9;

/**
 * One trip around the Sun is one year.
 *   Space ×4  Earth travels a quarter of its circle each press and a season pops up
 *             (spring, summer, fall, winter). After the fourth: a birthday cake, one candle.
 *   1–9       "How many trips have YOU taken?" Earth zooms round that many times and a
 *             candle lights for each trip. Another number replays with the new count.
 *   Space     after the seasons (with or without a number) moves on.
 * Nothing advances by itself; input waits while Earth is moving.
 */
export class YearActivity {
  /** seasons completed, 0..4 */
  quarter = 0;
  quarterStart = -1e9;
  /** trips chosen with a number key (0 = not asked yet) */
  trips = 0;
  tripsStart = -1e9;
  private clock: SceneClock;

  constructor(clock: SceneClock) {
    this.clock = clock;
  }

  reset() {
    this.quarter = 0;
    this.quarterStart = -1e9;
    this.trips = 0;
    this.tripsStart = -1e9;
  }

  settle() {
    this.quarterStart = -1e9;
    this.tripsStart = -1e9;
  }

  /** 0..1 through the current quarter step (1 when holding) */
  quarterProgress() {
    const t = (this.clock.now - this.quarterStart) / YEAR_QUARTER_MS;
    return t < 0 ? 0 : t > 1 ? 1 : t;
  }

  tripsDuration() {
    return this.trips * YEAR_LAP_MS;
  }

  /** laps completed so far (fractional) during the trips animation */
  lapsDone() {
    if (!this.trips) return 0;
    const t = (this.clock.now - this.tripsStart) / YEAR_LAP_MS;
    return t < 0 ? 0 : t > this.trips ? this.trips : t;
  }

  isBusy() {
    const now = this.clock.now;
    return now < this.quarterStart + YEAR_QUARTER_MS || (this.trips > 0 && now < this.tripsStart + this.tripsDuration());
  }

  /** Space. Returns false once the seasons are done (the controller moves on). */
  primary(): boolean {
    if (this.isBusy()) return true;
    if (this.quarter < 4) {
      this.quarter++;
      this.quarterStart = this.clock.now;
      audio.play('discovery-chime', { rate: 0.9 + this.quarter * 0.1 });
      return true;
    }
    return false;
  }

  /** Number keys after the seasons: a child's age in trips around the Sun. */
  choose(n: number) {
    if (this.quarter < 4 || this.isBusy() || n < 1 || n > YEAR_MAX_TRIPS) return;
    this.trips = n;
    this.tripsStart = this.clock.now;
    audio.play('galaxy-expand', { rate: 1.1 });
    for (let i = 1; i <= n; i++) this.clock.after(i * YEAR_LAP_MS, () => audio.play('finale-chime', { rate: 0.9 + i * 0.06 }));
  }
}

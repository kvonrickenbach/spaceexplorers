/**
 * Scene clock: time that only advances while the show is "live".
 * Blackout and hidden tabs freeze it, so every animation and scheduled
 * callback pauses and resumes exactly where it was (no ghost callbacks).
 */
type Task = { at: number; fn: () => void; gen: number };

export class SceneClock {
  now = 0;
  private paused = false;
  private tasks: Task[] = [];
  /** Bumped to invalidate every scheduled callback (navigation, reset). */
  generation = 0;

  setPaused(p: boolean) {
    this.paused = p;
  }
  isPaused() {
    return this.paused;
  }

  /** Advance by a wall-clock delta (ms). Large gaps are clamped so a stalled tab doesn't jump. */
  advance(dtMs: number) {
    if (this.paused) return;
    this.now += Math.min(dtMs, 100);
    this.flush();
  }

  flush() {
    if (!this.tasks.length) return;
    const due = this.tasks.filter((t) => t.at <= this.now);
    if (!due.length) return;
    this.tasks = this.tasks.filter((t) => t.at > this.now);
    due.sort((a, b) => a.at - b.at);
    for (const t of due) if (t.gen === this.generation) t.fn();
  }

  after(ms: number, fn: () => void) {
    this.tasks.push({ at: this.now + ms, fn, gen: this.generation });
  }

  /** Cancel all pending callbacks. */
  cancelAll() {
    this.generation++;
    this.tasks = [];
  }

  pendingCount() {
    return this.tasks.length;
  }
}

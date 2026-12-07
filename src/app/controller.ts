import { audio } from '../audio/audio';
import { TelescopeActivity, ZoomActivity, MoonActivity, type RockSize } from '../chapters/activities';
import { heroFor, photoById, type ChapterId } from '../content/content';
import { BEATS, CHAPTER_ORDER, firstBeatOf, heroPhotoBeatOf, type Beat } from './beats';
import { SceneClock } from './clock';
import { loadSettings, saveSettings, type Settings } from './settings';

export type Overlay = null | 'help' | 'notes' | 'menu';

export interface Transition {
  kind: 'travel' | 'launch' | 'dissolve';
  start: number;
  duration: number;
  fromBeat: number;
  toBeat: number;
}

export const TRAVEL_MS = 2500;
export const DISSOLVE_MS = 600;
export const LAUNCH_MS = 3400;

/**
 * Central presentation controller. Every key, button and pointer action is
 * dispatched here; scenes only read from it. Changing beat/chapter cancels all
 * scheduled callbacks and effects so nothing stale can fire later.
 */
export class Controller {
  clock = new SceneClock();
  telescope = new TelescopeActivity(this.clock);
  zoom = new ZoomActivity(this.clock);
  moon = new MoonActivity(this.clock);

  phase: 'setup' | 'show' = 'setup';
  beatIndex = 0;
  /** scene-clock time the current beat was entered (title fades etc.) */
  beatEnteredAt = 0;
  discovered = new Set<ChapterId>();
  blackout = false;
  overlay: Overlay = null;
  menuIndex = 0;
  transition: Transition | null = null;
  /** Beat to return to when P is pressed again on a photo reached via P. */
  photoReturnBeat: number | null = null;
  settings: Settings = loadSettings();
  systemReducedMotion = false;
  /** Bumped on every state change; React subscribes to it. */
  version = 0;
  private listeners = new Set<() => void>();
  /** Diagnostics for tests (never shown on the audience screen). */
  log: string[] = [];
  actionCount = 0;

  constructor() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.systemReducedMotion = mq.matches;
      mq.addEventListener?.('change', (e) => {
        this.systemReducedMotion = e.matches;
        this.emit();
      });
    }
    audio.musicGain = this.settings.musicGain;
    audio.effectsGain = this.settings.effectsGain;
    audio.usePlaceholders = this.settings.placeholderSounds;
  }

  /* ---------------- store plumbing ---------------- */
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getVersion = () => this.version;
  emit() {
    this.version++;
    for (const l of this.listeners) l();
  }

  get beat(): Beat {
    return BEATS[this.beatIndex];
  }
  get reducedMotion() {
    const p = this.settings.reducedMotion;
    return p === 'on' ? true : p === 'off' ? false : this.systemReducedMotion;
  }
  get chapterIndex() {
    return CHAPTER_ORDER.indexOf(this.beat.chapter);
  }

  updateSettings(patch: Partial<Settings>) {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    if (patch.musicGain !== undefined) audio.setMusicGain(patch.musicGain);
    if (patch.effectsGain !== undefined) audio.setEffectsGain(patch.effectsGain);
    if (patch.placeholderSounds !== undefined) audio.setUsePlaceholders(patch.placeholderSounds);
    this.emit();
  }

  /* ---------------- lifecycle ---------------- */

  /** Setup "Start the show" — the explicit gesture that unlocks audio. */
  async startShow() {
    this.phase = 'show';
    this.emit();
    await audio.unlock();
    audio.setSoundEnabled(this.settings.soundEnabled);
    audio.setMusicEnabled(this.settings.musicEnabled);
    this.enterBeat(this.beatIndex, 'cut');
    this.emit();
  }

  openSetup() {
    this.phase = 'setup';
    this.overlay = null;
    audio.setBeatMusic(false);
    audio.stopAllEffects();
    this.emit();
  }

  /** Called every animation frame by the stage. */
  tick(dtMs: number) {
    const hidden = typeof document !== 'undefined' && document.hidden;
    this.clock.setPaused(this.blackout || hidden || this.phase !== 'show');
    this.clock.advance(dtMs);
    if (this.clock.isPaused()) return;
    if (this.transition && this.clock.now - this.transition.start >= this.transition.duration) {
      this.finishTransition();
    }
    if (this.beat.scene === 'search' && !this.transition) this.telescope.update(Math.min(dtMs, 100));
  }

  /* ---------------- navigation ---------------- */

  private cancelInFlight() {
    this.clock.cancelAll();
    this.moon.cancel();
    if (this.telescope.status === 'assisting') this.telescope.reset();
    audio.stopAllEffects();
  }

  private enterBeat(index: number, via: 'travel' | 'launch' | 'dissolve' | 'cut' | 'back' | 'forward') {
    const from = this.beatIndex;
    this.cancelInFlight();
    this.beatIndex = index;
    this.beatEnteredAt = this.clock.now;
    const beat = this.beat;
    this.transition = null;
    if ((via === 'travel' || via === 'launch' || via === 'dissolve') && from !== index) {
      const kind = via !== 'dissolve' && !this.reducedMotion ? via : 'dissolve';
      this.transition = {
        kind,
        start: this.clock.now,
        duration: kind === 'travel' ? TRAVEL_MS : kind === 'launch' ? LAUNCH_MS : DISSOLVE_MS,
        fromBeat: from,
        toBeat: index,
      };
      if (kind === 'travel' || kind === 'launch') audio.play('rocket-whoosh');
    }
    // Music: travel always has music; holds follow the beat declaration.
    audio.setBeatMusic(beat.music || this.transition?.kind === 'travel' || this.transition?.kind === 'launch');
    if (beat.scene === 'zoom') {
      if (via === 'forward' && !this.reducedMotion) this.zoom.play();
      else this.zoom.finish();
    }
    if (beat.scene === 'moon' && via !== 'back') this.moon.readyAt = this.clock.now;
    if (beat.scene === 'photo' && beat.photoId) {
      const p = photoById(beat.photoId);
      if (p && p.role === 'hero') this.discovered.add(beat.chapter);
    }
    if (beat.scene !== 'photo') this.photoReturnBeat = null;
    if (this.transition) this.beatEnteredAt = this.clock.now + this.transition.duration;
    this.log.push(`enter ${beat.id} via ${via}`);
    this.emit();
  }

  private finishTransition() {
    if (!this.transition) return;
    this.transition = null;
    audio.setBeatMusic(this.beat.music);
    this.emit();
  }

  /** Right arrow: advance one beat, bypassing any activity; skips an active transition. */
  next() {
    if (this.transition) {
      this.transition.start = -1e9; // complete immediately
      this.finishTransition();
      return;
    }
    if (this.beatIndex >= BEATS.length - 1) return;
    const target = this.beatIndex + 1;
    const nb = BEATS[target];
    this.enterBeat(target, nb.launchIn ? 'launch' : nb.travelIn ? 'travel' : nb.scene === 'zoom' ? 'forward' : 'dissolve');
  }

  /** Left arrow: return one beat (no travel animation). */
  prev() {
    if (this.transition) {
      const back = this.transition.fromBeat;
      this.transition = null;
      this.enterBeat(back, 'back');
      return;
    }
    if (this.beatIndex <= 0) return;
    this.enterBeat(this.beatIndex - 1, 'back');
  }

  /** Space: the current beat's primary action, otherwise advance. */
  primary() {
    if (this.transition) return; // locked during travel; Right skips
    const scene = this.beat.scene;
    this.actionCount++;
    if (scene === 'search') {
      if (this.telescope.primary()) return this.emit();
    } else if (scene === 'zoom') {
      if (this.zoom.isBusy()) return;
    } else if (scene === 'moon') {
      this.moon.primary();
      return this.emit(); // Space never advances out of the Moon activity
    } else if (scene === 'finale') {
      return;
    }
    this.next();
  }

  /** R: reset/replay the current simulation from its initial state. */
  reset() {
    if (this.transition) return;
    const scene = this.beat.scene;
    this.clock.cancelAll();
    audio.stopAllEffects();
    if (scene === 'search') this.telescope.reset();
    else if (scene === 'moon') this.moon.reset();
    else if (scene === 'zoom') {
      if (this.reducedMotion) this.zoom.finish();
      else this.zoom.play();
    }
    this.log.push(`reset ${this.beat.id}`);
    this.emit();
  }

  /** P: jump to this chapter's primary photo; on that photo, P returns. */
  photo() {
    if (this.transition) {
      this.transition.start = -1e9;
      this.finishTransition();
    }
    const beat = this.beat;
    if (beat.scene === 'photo') {
      const ret = this.photoReturnBeat ?? (this.beatIndex > 0 && BEATS[this.beatIndex - 1].chapter === beat.chapter ? this.beatIndex - 1 : null);
      if (ret !== null) {
        this.photoReturnBeat = null;
        this.enterBeat(ret, 'back');
      }
      return;
    }
    const target = heroPhotoBeatOf(beat.chapter);
    if (target < 0) return;
    const ret = this.beatIndex;
    this.enterBeat(target, 'dissolve');
    this.photoReturnBeat = ret;
    this.emit();
  }

  select(n: RockSize) {
    if (this.beat.scene !== 'moon' || this.transition) return;
    this.moon.select(n);
    this.emit();
  }

  goToChapter(chapter: ChapterId) {
    const idx = firstBeatOf(chapter);
    if (idx < 0) return;
    this.overlay = null;
    // A fresh start for that chapter's activity.
    if (chapter === 'welcome') {
      this.telescope.reset();
    }
    if (chapter === 'moon') this.moon.reset();
    this.enterBeat(idx, 'dissolve');
  }

  resetAll() {
    this.discovered.clear();
    this.telescope.reset();
    this.moon.reset();
    this.zoom.finish();
    this.overlay = null;
    this.enterBeat(0, 'dissolve');
  }

  /* ---------------- toggles ---------------- */

  toggleBlackout() {
    this.blackout = !this.blackout;
    audio.setBlackout(this.blackout);
    this.log.push(`blackout ${this.blackout}`);
    this.emit();
  }

  toggleSound() {
    const on = !this.settings.soundEnabled;
    this.updateSettings({ soundEnabled: on });
    audio.setSoundEnabled(on);
    this.emit();
  }

  toggleMusic() {
    const on = !this.settings.musicEnabled;
    this.updateSettings({ musicEnabled: on });
    audio.setMusicEnabled(on);
    this.emit();
  }

  setOverlay(o: Overlay) {
    this.overlay = this.overlay === o ? null : o;
    if (this.overlay === 'menu') this.menuIndex = Math.max(0, CHAPTER_ORDER.indexOf(this.beat.chapter));
    this.emit();
  }

  toggleFullscreen() {
    const d = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    try {
      if (document.fullscreenElement || d.webkitFullscreenElement) {
        (document.exitFullscreen?.() ?? d.webkitExitFullscreen?.())?.catch?.(() => {});
      } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else el.webkitRequestFullscreen?.();
    } catch {
      /* fullscreen unavailable: ignore */
    }
  }

  /* ---------------- snapshot for tests ---------------- */
  snapshot() {
    const hero = heroFor(this.beat.chapter);
    return {
      phase: this.phase,
      beat: this.beat.id,
      beatIndex: this.beatIndex,
      scene: this.beat.scene,
      chapter: this.beat.chapter,
      transition: this.transition ? this.transition.kind : null,
      blackout: this.blackout,
      overlay: this.overlay,
      discovered: [...this.discovered],
      clock: Math.round(this.clock.now),
      pendingTasks: this.clock.pendingCount(),
      telescope: { status: this.telescope.status, x: this.telescope.x, y: this.telescope.y, latchCount: this.telescope.latchCount },
      zoomBusy: this.zoom.isBusy(),
      moon: {
        selected: this.moon.selected,
        craters: this.moon.craters.map((c) => ({ size: c.size, x: c.x, y: c.y, r: c.r })),
        throwing: !!this.moon.throwing,
        launches: this.moon.launches,
      },
      heroHasPhoto: !!hero?.src,
      reducedMotion: this.reducedMotion,
      settings: this.settings,
      actionCount: this.actionCount,
    };
  }
}

export const controller = new Controller();

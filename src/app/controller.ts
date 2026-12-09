import { audio } from '../audio/audio';
import { TelescopeActivity, ZoomActivity, MoonActivity, type RockSize } from '../chapters/activities';
import { SkyActivity, StagedActivity } from '../chapters/staged';
import { MOUNT_MS, MOUNT_STAGES } from '../visuals/mountScene';
import { CERT_MS, CERT_STAGES } from '../visuals/certificateScene';
import { SKY_MS, SKY_SLEEP, SKY_STAGES, SLEEP_MS } from '../visuals/skyScene';
import { ORBIT_MS, ORBIT_STAGES } from '../visuals/orbitScene';
import { TailGameActivity } from '../chapters/tailGame';
import { NEBULA_WHAT_MS, NEBULA_WHAT_STAGES } from '../visuals/nebulaWhatScene';
import { TOWN_MS, TOWN_STAGES } from '../visuals/townScene';
import { CALLOUTS, calloutStepMs, type CalloutSetId } from '../content/callouts';
import { ShapeGameActivity } from '../chapters/shapesGame';
import { YearActivity } from '../chapters/year';
import { FINALE_STAGES, FUEL_CELLS, finaleStepMs } from '../visuals/finaleScene';
import { heroFor, photoById, resolveBeatPhotoId, type ChapterId } from '../content/content';
import { COMET_MS, COMET_STAGES, GALAXY_SPIRAL, GALAXY_STAGES, galaxyStepMs, IGNITE_MS } from '../visuals/expedition';
import { SUN_COUNT_MS, SUN_EARTH_MS, SUN_EXPLAIN, SUN_EXPLAIN_MS, SUN_FILTER_MS, SUN_STAGES } from '../visuals/sun';
import { BEATS, CHAPTER_ORDER, firstBeatOf, heroPhotoBeatOf, type Beat } from './beats';
import { SceneClock } from './clock';
import { loadSettings, saveSettings, type Settings } from './settings';
import { LIFTOFF_BANANA, LIFTOFF_MISSION, LIFTOFF_NAME, LIFTOFF_STAGES, liftoffStepMs } from '../chapters/welcome';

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
  sun = new StagedActivity(
    this.clock,
    SUN_STAGES,
    (s) => (s === 1 ? SUN_FILTER_MS : s === SUN_STAGES ? SUN_EARTH_MS : s === SUN_EXPLAIN ? SUN_EXPLAIN_MS : SUN_COUNT_MS),
    (s) =>
      s === 1
        ? audio.play('telescope-focus')
        : s === SUN_STAGES
          ? audio.play('discovery-chime', { rate: 0.8 })
          : s === SUN_EXPLAIN
            ? audio.play('comet-shimmer')
          : audio.play('discovery-chime', { rate: 1 + (s - 2) * 0.12 }),
  );
  comet = new StagedActivity(this.clock, COMET_STAGES, (s) => COMET_MS[s] ?? 1200, (s) => audio.play(s === 2 ? 'discovery-chime' : 'comet-shimmer'));
  nebula = new StagedActivity(
    this.clock,
    3,
    (s) => (s === 3 ? IGNITE_MS : 1000),
    (s) => audio.play(s === 3 ? 'star-birth' : 'cloud-gather'),
  );
  galaxy = new StagedActivity(
    this.clock,
    GALAXY_STAGES,
    galaxyStepMs,
    (s) => (s > GALAXY_SPIRAL ? audio.play('discovery-chime') : s > 4 ? audio.play('comet-shimmer', { rate: 0.9 + (s - 4) * 0.12 }) : audio.play('galaxy-expand', { rate: 1 + s * 0.08 })),
  );
  /** E01: tap a dark spot, then one picture → many → all of them */
  camera = new SkyActivity(this.clock, SKY_STAGES, (s) => SKY_MS[s] ?? 2000, (s) => {
    if (s === SKY_SLEEP) {
      // pretend sleep: quiet, then a gentle morning chime as the sky turns to dawn
      this.clock.after(SLEEP_MS * 0.86, () => {
        if (this.camera.stage === SKY_SLEEP) audio.play('morning-chime');
      });
      return;
    }
    audio.play(s === SKY_STAGES ? 'discovery-chime' : 'camera-complete', { rate: 0.9 + s * 0.08 });
  });
  /** C03: comets go round the Sun in long loops */
  orbit = new StagedActivity(this.clock, ORBIT_STAGES, (s) => ORBIT_MS[s] ?? 1200, (s) => audio.play(s === 1 ? 'comet-shimmer' : 'discovery-chime'));
  /** E00: the Earth spins, so the telescope's motor has to follow the stars */
  certificate = new StagedActivity(this.clock, CERT_STAGES, (s) => CERT_MS[s] ?? 1200, () => {
    audio.play('moon-impact', { rate: 1.3 });
    this.clock.after(350, () => audio.play('discovery-chime'));
  });
  mount = new StagedActivity(this.clock, MOUNT_STAGES, (s) => MOUNT_MS[s] ?? 1200, (s) => audio.play('discovery-chime', { rate: 0.9 + s * 0.08 }));
  shapes = new ShapeGameActivity(this.clock);
  year = new YearActivity(this.clock);
  tails = new TailGameActivity(this.clock);
  town = new StagedActivity(this.clock, TOWN_STAGES, (s) => TOWN_MS[s] ?? 2000, (s) => audio.play('galaxy-expand', { rate: 0.85 + s * 0.1 }));
  nebulaWhat = new StagedActivity(this.clock, NEBULA_WHAT_STAGES, (s) => NEBULA_WHAT_MS[s] ?? 1500, (s) =>
    audio.play(s === 3 ? 'star-birth' : s === 4 ? 'comet-shimmer' : 'discovery-chime', { rate: 0.9 + s * 0.08 }),
  );
  /** Press-by-press labels on a real photo (M02 Moon, N05 Rosette, G06 Andromeda). */
  callouts = new StagedActivity(this.clock, 1, (s) => calloutStepMs(this.calloutSet, s), (s) =>
    audio.play(CALLOUTS[this.calloutSet].steps[s - 1]?.ms ? 'cloud-gather' : 'discovery-chime', { rate: 0.9 + s * 0.08 }),
  );
  calloutSet: CalloutSetId = 'moon';
  /** W01: shout 3, 2, 1 together before the launch */
  /** W01: robot says hi + name vote → the five-discoveries mission → 3, 2, "BANANA?!", 1 → (Space) blast off */
  liftoff = new StagedActivity(this.clock, LIFTOFF_STAGES, liftoffStepMs, (s) =>
    s === LIFTOFF_NAME || s === LIFTOFF_MISSION ? audio.play('discovery-chime', { rate: s === LIFTOFF_NAME ? 1.2 : 1 }) : s === LIFTOFF_BANANA ? audio.play('squeak') : audio.play('camera-complete', { rate: 0.9 + (s - LIFTOFF_MISSION) * 0.1 }),
  );
  finale = new StagedActivity(this.clock, FINALE_STAGES, finaleStepMs, (s) =>
    s <= FUEL_CELLS
      ? audio.play('finale-chime', { rate: 0.9 + s * 0.08 })
      : s < FINALE_STAGES
        ? audio.play('camera-complete')
        : audio.play('rocket-whoosh'),
  );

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
  /** which of the three robot names the class picked (0 = the first, also the default) */
  robotPick = 0;
  robotPickedAt = -1e9;
  get robotName() {
    const n = (this.settings.robotNames?.[this.robotPick] ?? '').trim();
    return n || this.settings.robotNames?.[0]?.trim() || 'BEEP';
  }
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

  /** Optional extra photo beats are skipped when their file is not supplied. */
  isAvailable(index: number) {
    const b = BEATS[index];
    if (!b) return false;
    if (!b.optional) return true;
    return !!(b.photoId && photoById(b.photoId)?.src);
  }

  private staged(scene: string): StagedActivity | null {
    return scene === 'welcome' ? this.liftoff : scene === 'sun' ? this.sun : scene === 'comet' ? this.comet : scene === 'nebula' ? this.nebula : scene === 'galaxy' ? this.galaxy : scene === 'finale' ? this.finale : scene === 'callouts' ? this.callouts : scene === 'nebulaWhat' ? this.nebulaWhat : scene === 'town' ? this.town : scene === 'camera' ? this.camera : scene === 'mount' ? this.mount : scene === 'orbit' ? this.orbit : scene === 'certificate' ? this.certificate : null;
  }

  private resetActivity(scene: string) {
    this.staged(scene)?.reset();
    if (scene === 'shapes') this.shapes.reset();
    if (scene === 'year') this.year.reset();
    if (scene === 'tails') this.tails.reset();
    if (scene === 'moon') this.moon.reset();
    if (scene === 'search') this.telescope.reset();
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
    this.shapes.settle();
    this.year.settle();
    this.tails.settle();
    for (const a of [this.liftoff, this.sun, this.comet, this.nebula, this.galaxy, this.finale, this.callouts, this.nebulaWhat, this.town, this.camera, this.mount, this.orbit, this.certificate]) a.settle();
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
    if (beat.scene === 'callouts' && beat.callouts && (beat.callouts !== this.calloutSet || via !== 'back')) {
      this.calloutSet = beat.callouts;
      this.callouts.maxStage = CALLOUTS[beat.callouts].steps.length;
      this.callouts.reset();
    }
    // Arriving at an activity from another chapter starts it fresh (Left from its photo keeps it).
    if (via !== 'back' && from !== index && (BEATS[from].chapter !== beat.chapter || beat.scene === 'shapes' || beat.scene === 'year' || beat.scene === 'tails' || beat.scene === 'nebulaWhat' || beat.scene === 'town' || beat.scene === 'mount' || beat.scene === 'camera' || beat.scene === 'orbit' || beat.scene === 'nebula') && beat.scene !== 'moon' && beat.scene !== 'search') {
      this.resetActivity(beat.scene);
    }
    if ((beat.scene === 'photo' || beat.scene === 'callouts') && beat.photoId) {
      const p = photoById(resolveBeatPhotoId(beat.photoId) ?? beat.photoId);
      if (p && p.role === 'hero' && p.chapterId === beat.chapter) this.discovered.add(beat.chapter);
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
    let target = this.beatIndex + 1;
    while (target < BEATS.length && !this.isAvailable(target)) target++;
    if (target >= BEATS.length) return;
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
    let target = this.beatIndex - 1;
    while (target > 0 && !this.isAvailable(target)) target--;
    if (target < 0) return;
    this.enterBeat(target, 'back');
  }

  /** E01: a tap on the sky points the camera there (first step only). */
  /** Returns true when the tap was used by the camera game. */
  pickSky(fx: number, fy: number): boolean {
    if (this.transition || this.beat.scene !== 'camera') return false;
    this.actionCount++;
    if (this.camera.pick(fx, fy)) {
      this.emit();
      return true;
    }
    return false;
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
      if (this.moon.primary()) return this.emit(); // throws until every size has landed
    } else if (scene === 'shapes') {
      if (this.shapes.primary()) return this.emit();
    } else if (scene === 'year') {
      if (this.year.primary()) return this.emit();
    } else if (scene === 'tails') {
      if (this.tails.primary()) return this.emit();
    } else {
      const a = this.staged(scene);
      if (a && a.primary()) return this.emit();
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
    else if (scene === 'shapes') this.shapes.reset();
    else if (scene === 'year') this.year.reset();
    else if (scene === 'tails') this.tails.reset();
    else if (this.staged(scene)) this.staged(scene)!.reset();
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

  select(n: number) {
    if (this.transition) return;
    if (this.beat.scene === 'year') {
      this.year.choose(n);
      return this.emit();
    }
    if (n > 5) return;
    if (this.beat.scene === 'welcome' && this.liftoff.stage === LIFTOFF_NAME && n <= 3) {
      this.robotPick = n - 1;
      this.robotPickedAt = this.clock.now;
      audio.play('discovery-chime', { rate: 1 + n * 0.08 });
      return this.emit();
    }
    if (this.beat.scene === 'shapes') {
      this.shapes.guess(n - 1);
      return this.emit();
    }
    if (this.beat.scene === 'tails') {
      this.tails.guess(n - 1);
      return this.emit();
    }
    if (this.beat.scene !== 'moon') return;
    this.moon.select(n as RockSize);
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
    this.resetActivity(BEATS[idx].scene);
    this.enterBeat(idx, 'dissolve');
  }

  resetAll() {
    this.discovered.clear();
    this.telescope.reset();
    this.moon.reset();
    for (const a of [this.liftoff, this.sun, this.comet, this.nebula, this.galaxy, this.finale, this.callouts, this.nebulaWhat, this.town, this.camera, this.mount, this.orbit, this.certificate]) a.reset();
    this.shapes.reset();
    this.year.reset();
    this.tails.reset();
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
        made: [...this.moon.made].sort(),
        complete: this.moon.complete,
      },
      liftoff: { stage: this.liftoff.stage, busy: this.liftoff.isBusy() },
      robot: { name: this.robotName, pick: this.robotPick },
      sun: { stage: this.sun.stage, busy: this.sun.isBusy() },
      comet: { stage: this.comet.stage, busy: this.comet.isBusy() },
      nebula: { stage: this.nebula.stage, busy: this.nebula.isBusy() },
      galaxy: { stage: this.galaxy.stage, busy: this.galaxy.isBusy() },
      camera: { stage: this.camera.stage, busy: this.camera.isBusy(), spot: this.camera.spot, picked: this.camera.picked },
      mount: { stage: this.mount.stage, busy: this.mount.isBusy() },
      orbit: { stage: this.orbit.stage, busy: this.orbit.isBusy() },
      certificate: { stage: this.certificate.stage, busy: this.certificate.isBusy() },
      finale: { stage: this.finale.stage, busy: this.finale.isBusy() },
      town: { stage: this.town.stage, busy: this.town.isBusy() },
      nebulaWhat: { stage: this.nebulaWhat.stage, busy: this.nebulaWhat.isBusy() },
      callouts: { set: this.beat.scene === 'callouts' ? this.calloutSet : null, stage: this.callouts.stage, max: this.callouts.maxStage, busy: this.callouts.isBusy() },
      tails: { round: this.tails.round, phase: this.tails.phase, busy: this.tails.isBusy(), count: this.tails.count, wrong: [...this.tails.wrong], guessed: this.tails.guessed },
      year: { quarter: this.year.quarter, trips: this.year.trips, laps: Math.floor(this.year.lapsDone() + 1e-6), busy: this.year.isBusy() },
      shapes: { index: this.shapes.index, phase: this.shapes.phase, busy: this.shapes.isBusy(), count: this.shapes.count, wrong: [...this.shapes.wrong.keys()], guessed: this.shapes.guessed },
      photoShown: this.beat.scene === 'photo' ? resolveBeatPhotoId(this.beat.photoId) ?? null : null,
      heroHasPhoto: !!hero?.src,
      reducedMotion: this.reducedMotion,
      settings: this.settings,
      actionCount: this.actionCount,
    };
  }
}

export const controller = new Controller();

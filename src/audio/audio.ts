import { effectEntries, musicEntry } from '../content/content';
import { PlaceholderMusic, playPlaceholderEffect } from './synth';

/**
 * Local sound manager.
 *
 *   effects ─┐
 *            ├─ blackoutGain ─ masterGain ─ destination
 *   music ───┘ (musicBeatGain × musicUserGain)
 *
 * - Nothing is created until the presenter's explicit Start gesture (unlock()).
 * - Missing or undecodable files never throw: we fall back to the placeholder synth
 *   (if enabled) or silence.
 * - S = master mute (immediate), A = music only, blackout = silence both buses.
 */

export type EffectId =
  | 'rocket-whoosh'
  | 'discovery-chime'
  | 'rock-launch'
  | 'moon-impact'
  | 'telescope-focus'
  | 'star-birth'
  | 'comet-shimmer'
  | 'cloud-gather'
  | 'galaxy-expand'
  | 'camera-complete'
  | 'finale-chime'
  | 'squeak'
  | 'morning-chime';

interface ActiveSfx {
  stop: () => void;
}

function dataUrlToArrayBuffer(url: string): ArrayBuffer | null {
  const comma = url.indexOf(',');
  if (!url.startsWith('data:') || comma < 0) return null;
  const meta = url.slice(5, comma);
  const body = url.slice(comma + 1);
  if (meta.endsWith(';base64')) {
    const bin = atob(body);
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return buf.buffer;
  }
  const text = decodeURIComponent(body);
  return new TextEncoder().encode(text).buffer as ArrayBuffer;
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private blackoutGain!: GainNode;
  private musicUser!: GainNode;
  private musicBeat!: GainNode;
  private sfxBus!: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private musicSource: AudioBufferSourceNode | null = null;
  private placeholderMusic: PlaceholderMusic | null = null;
  private active = new Set<ActiveSfx>();

  soundEnabled = true;
  musicEnabled = true;
  musicGain = 0.15;
  effectsGain = 0.35;
  usePlaceholders = true;
  private beatWantsMusic = false;
  private blackout = false;
  /** Count of effects actually started (for tests / setup diagnostics). */
  effectsPlayed = 0;
  lastEffect: string | null = null;
  decodeErrors: string[] = [];

  get unlocked() {
    return !!this.ctx;
  }

  /** Must be called from a user gesture (setup Start button). */
  async unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {});
      return;
    }
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return; // no audio support: silent show
    let ctx: AudioContext;
    try {
      ctx = new AC();
    } catch {
      return;
    }
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.blackoutGain = ctx.createGain();
    this.musicUser = ctx.createGain();
    this.musicBeat = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.musicBeat.connect(this.musicUser).connect(this.blackoutGain);
    this.sfxBus.connect(this.blackoutGain);
    this.blackoutGain.connect(this.master).connect(ctx.destination);
    this.musicBeat.gain.value = 0;
    this.applyGains(true);
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
    await this.decodeAll();
    this.startMusicSource();
    this.updateMusicTarget(true);
  }

  private async decodeAll() {
    const ctx = this.ctx;
    if (!ctx) return;
    const entries = [musicEntry, ...effectEntries].filter((e) => e.url);
    await Promise.all(
      entries.map(async (e) => {
        try {
          const ab = dataUrlToArrayBuffer(e.url!);
          if (!ab) throw new Error('not inlined');
          const buf = await ctx.decodeAudioData(ab);
          this.buffers.set(e.id, buf);
        } catch {
          this.decodeErrors.push(e.id);
        }
      }),
    );
  }

  private startMusicSource() {
    const ctx = this.ctx;
    if (!ctx) return;
    const buf = this.buffers.get(musicEntry.id);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = musicEntry.gain;
      src.connect(g).connect(this.musicBeat);
      src.start();
      this.musicSource = src;
    } else if (this.usePlaceholders) {
      this.placeholderMusic = new PlaceholderMusic(ctx, this.musicBeat);
      this.placeholderMusic.start();
    }
  }

  hasMusic() {
    return !!this.musicSource || !!this.placeholderMusic;
  }

  setUsePlaceholders(on: boolean) {
    this.usePlaceholders = on;
    if (!this.ctx) return;
    if (!on && this.placeholderMusic) {
      this.placeholderMusic.stop();
      this.placeholderMusic = null;
    } else if (on && !this.musicSource && !this.placeholderMusic) {
      this.startMusicSource();
    }
  }

  private applyGains(immediate = false) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const set = (p: AudioParam, v: number, tau: number) => {
      p.cancelScheduledValues(t);
      if (immediate) p.setValueAtTime(v, t);
      else p.setTargetAtTime(v, t, tau);
    };
    // Master mute must be immediate (very short ramp avoids a click).
    set(this.master.gain, this.soundEnabled ? 1 : 0, 0.008);
    set(this.blackoutGain.gain, this.blackout ? 0 : 1, 0.03);
    set(this.musicUser.gain, this.musicEnabled ? this.musicGain : 0, 0.15);
    set(this.sfxBus.gain, this.effectsGain, 0.05);
  }

  /** Beat-level music intent (quiet holds for photos/speech). ~0.7 s fade. */
  setBeatMusic(wants: boolean) {
    this.beatWantsMusic = wants;
    this.updateMusicTarget(false);
  }

  private updateMusicTarget(immediate: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const p = this.musicBeat.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    const target = this.beatWantsMusic ? 1 : 0;
    if (immediate) p.setValueAtTime(target, t);
    else p.linearRampToValueAtTime(target, t + 0.7);
  }

  setSoundEnabled(on: boolean) {
    this.soundEnabled = on;
    if (!on) this.stopAllEffects();
    this.applyGains();
  }
  setMusicEnabled(on: boolean) {
    this.musicEnabled = on;
    this.applyGains();
  }
  setMusicGain(v: number) {
    this.musicGain = v;
    this.applyGains();
  }
  setEffectsGain(v: number) {
    this.effectsGain = v;
    this.applyGains();
  }
  setBlackout(on: boolean) {
    this.blackout = on;
    if (on) this.stopAllEffects();
    this.applyGains();
  }

  /** Cancel every playing effect (navigation, reset, skip, blackout, mute). */
  stopAllEffects() {
    for (const a of this.active) a.stop();
    this.active.clear();
  }

  play(id: EffectId, opts: { gain?: number; rate?: number } = {}) {
    const ctx = this.ctx;
    if (!ctx || !this.soundEnabled || this.blackout) return;
    const entry = effectEntries.find((e) => e.id === id);
    const gainMul = (entry?.gain ?? 1) * (opts.gain ?? 1);
    const buf = this.buffers.get(id);
    try {
      if (buf) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        if (opts.rate) src.playbackRate.value = opts.rate;
        const g = ctx.createGain();
        g.gain.value = gainMul;
        src.connect(g).connect(this.sfxBus);
        const handle: ActiveSfx = {
          stop: () => {
            try {
              g.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
              src.stop(ctx.currentTime + 0.05);
            } catch {
              /* already stopped */
            }
          },
        };
        src.onended = () => this.active.delete(handle);
        this.active.add(handle);
        src.start();
      } else if (this.usePlaceholders) {
        const handle = playPlaceholderEffect(ctx, this.sfxBus, id, gainMul, opts.rate ?? 1);
        if (handle) {
          this.active.add(handle);
          setTimeout(() => this.active.delete(handle), 3000);
        }
      } else {
        return;
      }
      this.effectsPlayed++;
      this.lastEffect = id;
    } catch {
      /* audio must never block the show */
    }
  }

  activeEffectCount() {
    return this.active.size;
  }

  debug() {
    return {
      unlocked: this.unlocked,
      state: this.ctx?.state ?? 'none',
      soundEnabled: this.soundEnabled,
      musicEnabled: this.musicEnabled,
      beatWantsMusic: this.beatWantsMusic,
      musicBeatGain: this.ctx ? this.musicBeat.gain.value : 0,
      masterGain: this.ctx ? this.master.gain.value : 0,
      blackoutGain: this.ctx ? this.blackoutGain.gain.value : 0,
      effectsPlayed: this.effectsPlayed,
      lastEffect: this.lastEffect,
      activeEffects: this.active.size,
      hasMusic: this.hasMusic(),
      decodeErrors: this.decodeErrors,
    };
  }
}

export const audio = new AudioEngine();

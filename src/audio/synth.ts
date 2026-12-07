/**
 * PLACEHOLDER sounds synthesized locally with Web Audio. They exist only so the
 * presenter can rehearse cue timing before the approved ElevenLabs/Suno exports
 * arrive. Drop a real file into src/assets/audio/ and it replaces the placeholder.
 */

let noiseBuf: AudioBuffer | null = null;
function noise(ctx: BaseAudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = ctx.sampleRate * 2;
  const b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    // gently pinked noise (softer than white)
    const w = Math.random() * 2 - 1;
    last = 0.97 * last + 0.03 * w;
    d[i] = w * 0.35 + last * 3;
  }
  noiseBuf = b;
  return b;
}

type Handle = { stop: () => void };

function env(g: GainNode, t: number, a: number, peak: number, d: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

function bell(ctx: AudioContext, out: AudioNode, freq: number, t: number, peak: number, decay: number, nodes: AudioScheduledSourceNode[]) {
  const partials: [number, number][] = [
    [1, 1],
    [2.0, 0.25],
    [3.01, 0.08],
  ];
  for (const [mul, amp] of partials) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * mul;
    const g = ctx.createGain();
    env(g, t, 0.006, peak * amp, decay / mul);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + decay + 0.1);
    nodes.push(o);
  }
}

function noiseSweep(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  dur: number,
  f0: number,
  f1: number,
  f2: number,
  peak: number,
  q: number,
  nodes: AudioScheduledSourceNode[],
) {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = q;
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.45);
  bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(out);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
  nodes.push(src);
}

export function playPlaceholderEffect(
  ctx: AudioContext,
  out: AudioNode,
  id: string,
  gain: number,
  rate: number,
): Handle | null {
  const t = ctx.currentTime + 0.005;
  const nodes: AudioScheduledSourceNode[] = [];
  const bus = ctx.createGain();
  bus.gain.value = gain;
  bus.connect(out);
  switch (id) {
    case 'rocket-whoosh':
      noiseSweep(ctx, bus, t, 1.5, 260, 900, 320, 0.9, 1.2, nodes);
      break;
    case 'rock-launch':
      noiseSweep(ctx, bus, t, 0.55, 700 * rate, 2200 * rate, 900 * rate, 0.7, 1.6, nodes);
      break;
    case 'moon-impact': {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(150 * rate, t);
      o.frequency.exponentialRampToValueAtTime(55 * rate, t + 0.25);
      const g = ctx.createGain();
      env(g, t, 0.008, 0.9, 0.32);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + 0.45);
      nodes.push(o);
      const src = ctx.createBufferSource();
      src.buffer = noise(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(300, t + 0.4);
      const g2 = ctx.createGain();
      env(g2, t + 0.01, 0.02, 0.45, 0.42);
      src.connect(lp).connect(g2).connect(bus);
      src.start(t, Math.random());
      src.stop(t + 0.55);
      nodes.push(src);
      break;
    }
    case 'discovery-chime':
      bell(ctx, bus, 1046.5, t, 0.35, 0.9, nodes);
      bell(ctx, bus, 1568, t + 0.16, 0.3, 1.0, nodes);
      break;
    case 'telescope-focus':
      noiseSweep(ctx, bus, t, 0.05, 3000, 3200, 2800, 0.5, 4, nodes);
      noiseSweep(ctx, bus, t + 0.12, 0.05, 2600, 2800, 2400, 0.45, 4, nodes);
      break;
    case 'star-birth':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(ctx, bus, f, t + i * 0.09, 0.22, 1.4, nodes));
      break;
    case 'finale-chime':
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(ctx, bus, f, t + i * 0.12, 0.2, 1.2, nodes));
      break;
    case 'squeak': {
      // a silly rubber-toy squeak (two quick upward chirps)
      for (const [dt, f0] of [[0, 900], [0.13, 1200]] as const) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.setValueAtTime(f0 * rate, t + dt);
        o.frequency.exponentialRampToValueAtTime(f0 * 2.1 * rate, t + dt + 0.09);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3200;
        const g = ctx.createGain();
        env(g, t + dt, 0.005, 0.22, 0.1);
        o.connect(lp).connect(g).connect(bus);
        o.start(t + dt);
        o.stop(t + dt + 0.16);
        nodes.push(o);
      }
      break;
    }
    case 'morning-chime':
      // gentle wake-up: a slow rising four-note music-box arpeggio
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(ctx, bus, f, t + i * 0.22, 0.16, 1.6, nodes));
      break;
    case 'camera-complete':
      noiseSweep(ctx, bus, t, 0.06, 2000, 2400, 1800, 0.6, 3, nodes);
      bell(ctx, bus, 1318.5, t + 0.08, 0.15, 0.4, nodes);
      break;
    default:
      // comet-shimmer, cloud-gather, galaxy-expand: airy sparkle
      noiseSweep(ctx, bus, t, 0.8, 4000, 6000, 3000, 0.25, 3, nodes);
      bell(ctx, bus, 1760, t + 0.05, 0.08, 0.7, nodes);
      break;
  }
  return {
    stop: () => {
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, 0.01);
      for (const n of nodes) {
        try {
          n.stop(now + 0.05);
        } catch {
          /* ignore */
        }
      }
    },
  };
}

/**
 * Placeholder music: a light, bouncy "space adventure" loop for 4–5 year olds.
 * Major key, 104 BPM, ukulele-ish off-beat chords, a round plucked bass, a
 * glockenspiel tune on a pentatonic scale, and soft kick/shaker/clap. Friendly,
 * never loud or driving. Not a final soundtrack.
 */
const BPM = 104;
const EIGHTH = 60 / BPM / 2;
// C – Am – F – G, one bar each (root, third, fifth in a mid octave)
const PROG: { bass: number; chord: number[] }[] = [
  { bass: 65.41, chord: [261.63, 329.63, 392.0] },
  { bass: 55.0, chord: [220.0, 261.63, 329.63] },
  { bass: 43.65, chord: [220.0, 261.63, 349.23] },
  { bass: 49.0, chord: [246.94, 293.66, 392.0] },
];
// Glockenspiel tune: 4 two-bar phrases (16 eighths each); 0 = rest. Notes from C-major pentatonic.
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5, D6: 1174.66, E6: 1318.51 };
const TUNE: number[][] = [
  [N.E5, 0, N.G5, 0, N.A5, N.G5, N.E5, 0, N.D5, 0, N.E5, 0, N.G5, 0, 0, 0],
  [N.C6, 0, N.A5, 0, N.G5, N.A5, N.C6, 0, N.D6, 0, N.C6, 0, N.A5, 0, 0, 0],
  [N.G5, N.A5, N.C6, 0, N.A5, 0, N.G5, 0, N.E5, N.G5, N.A5, 0, N.G5, 0, N.E5, 0],
  [N.D5, 0, N.E5, 0, N.G5, 0, N.E5, N.D5, N.C5, 0, 0, 0, N.C6, 0, 0, 0],
];

export class PlaceholderMusic {
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private out: GainNode;
  private lp: BiquadFilterNode;
  private nodes = new Set<AudioScheduledSourceNode>();
  private ctx: AudioContext;

  constructor(ctx: AudioContext, dest: AudioNode) {
    this.ctx = ctx;
    this.lp = ctx.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 5200;
    this.out = ctx.createGain();
    this.out.gain.value = 0.5;
    this.lp.connect(this.out).connect(dest);
  }

  start() {
    this.nextTime = this.ctx.currentTime + 0.1;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 100);
  }

  private osc(type: OscillatorType, f: number, t: number, peak: number, attack: number, decay: number, dest: AudioNode = this.lp) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = this.ctx.createGain();
    env(g, t, attack, peak, decay);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + attack + decay + 0.05);
    this.track(o);
    return o;
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, q: number, peak: number, decay: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx);
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    env(g, t, 0.003, peak, decay);
    src.connect(f).connect(g).connect(this.lp);
    src.start(t, Math.random() * 1.5);
    src.stop(t + decay + 0.05);
    this.track(src);
  }

  private tick() {
    const ctx = this.ctx;
    while (this.nextTime < ctx.currentTime + 0.35) {
      const t = this.nextTime;
      const s = this.step;
      const inBar = s % 8; // eighth within the bar (4/4)
      const bar = Math.floor(s / 8);
      const ch = PROG[bar % PROG.length];
      const intro = bar < 2; // first two bars: chords + shaker only, then everyone joins
      // bass: bouncy root / octave / fifth
      if (!intro) {
        if (inBar === 0) this.osc('triangle', ch.bass * 2, t, 0.16, 0.005, EIGHTH * 1.6);
        if (inBar === 3) this.osc('triangle', ch.bass * 3, t, 0.1, 0.005, EIGHTH * 0.9);
        if (inBar === 4) this.osc('triangle', ch.bass * 2, t, 0.13, 0.005, EIGHTH * 1.4);
        if (inBar === 6) this.osc('triangle', ch.bass * 4, t, 0.08, 0.005, EIGHTH * 0.8);
      }
      // ukulele-ish off-beat chord strums (tiny stagger between strings)
      if (inBar % 2 === 1) {
        ch.chord.forEach((f, k) => {
          this.osc('triangle', f, t + k * 0.012, 0.035, 0.004, EIGHTH * 1.1);
          this.osc('sine', f * 2, t + k * 0.012, 0.012, 0.004, EIGHTH * 0.7);
        });
      }
      // glockenspiel tune
      if (!intro) {
        const phrase = TUNE[Math.floor((bar - 2) / 2) % TUNE.length];
        const f = phrase[((bar - 2) % 2) * 8 + inBar];
        if (f) {
          const nodes: AudioScheduledSourceNode[] = [];
          bell(ctx, this.lp, f, t, 0.05, 0.9, nodes);
          nodes.forEach((n) => this.track(n));
        }
      }
      // soft drums: kick on 1 and 3, light clap on 2 and 4, shaker on eighths
      if (!intro && (inBar === 0 || inBar === 4)) {
        const o = this.osc('sine', 110, t, 0.22, 0.004, 0.18);
        o.frequency.setValueAtTime(120, t);
        o.frequency.exponentialRampToValueAtTime(48, t + 0.15);
      }
      if (!intro && (inBar === 2 || inBar === 6)) this.noiseHit(t, 'bandpass', 1500, 1.2, 0.07, 0.09);
      this.noiseHit(t, 'highpass', 7000, 0.7, inBar % 2 === 0 ? 0.035 : 0.02, 0.05);
      this.step++;
      this.nextTime += EIGHTH;
    }
  }

  private track(n: AudioScheduledSourceNode) {
    this.nodes.add(n);
    n.onended = () => this.nodes.delete(n);
  }

  stop() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    for (const n of this.nodes) {
      try {
        n.stop();
      } catch {
        /* ignore */
      }
    }
    this.nodes.clear();
    this.out.disconnect();
  }
}

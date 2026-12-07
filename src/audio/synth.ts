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
 * Placeholder ambient loop: slow, quiet felt-piano-ish pad chords plus a sparse
 * four-note motif. Not a final soundtrack.
 */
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
    this.lp.frequency.value = 1500;
    this.out = ctx.createGain();
    this.out.gain.value = 0.55;
    this.lp.connect(this.out).connect(dest);
  }

  private chords = [
    [130.81, 196.0, 246.94, 329.63], // Cmaj7
    [110.0, 164.81, 246.94, 261.63], // Am9-ish
    [87.31, 174.61, 220.0, 329.63], // Fmaj7
    [98.0, 146.83, 246.94, 293.66], // G6
  ];
  private motif = [659.25, 783.99, 880.0, 783.99];

  start() {
    this.nextTime = this.ctx.currentTime + 0.1;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 500);
  }

  private tick() {
    const ctx = this.ctx;
    while (this.nextTime < ctx.currentTime + 1.5) {
      const chord = this.chords[this.step % this.chords.length];
      const t = this.nextTime;
      for (const f of chord) {
        for (const [type, det, amp] of [
          ['sine', 0, 0.06],
          ['triangle', 3, 0.025],
        ] as const) {
          const o = ctx.createOscillator();
          o.type = type;
          o.frequency.value = f;
          o.detune.value = det;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(amp, t + 2.8);
          g.gain.setValueAtTime(amp, t + 5.5);
          g.gain.linearRampToValueAtTime(0.0001, t + 9.5);
          o.connect(g).connect(this.lp);
          o.start(t);
          o.stop(t + 9.6);
          this.track(o);
        }
      }
      if (this.step % 2 === 0) {
        this.motif.forEach((f, i) => {
          const o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.value = f / (this.step % 4 === 0 ? 1 : 2);
          const g = ctx.createGain();
          const nt = t + 1.2 + i * 0.7;
          g.gain.setValueAtTime(0.0001, nt);
          g.gain.linearRampToValueAtTime(0.045, nt + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, nt + 2.2);
          o.connect(g).connect(this.lp);
          o.start(nt);
          o.stop(nt + 2.3);
          this.track(o);
        });
      }
      this.step++;
      this.nextTime += 7;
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

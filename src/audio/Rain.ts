/** Different lengths, so that the two loops together take minutes to repeat. */
const NOISE_SECONDS = 7;
const DROPS_SECONDS = 11;
const DROPS_PER_SECOND = 14;
const FADE_SECONDS = 0.4;

export type Stereo = [left: Float32Array<ArrayBuffer>, right: Float32Array<ArrayBuffer>];

/** Single drops on the window pane: short, damped pings. Loops without a seam. */
export function renderDrops(sampleRate: number, random: () => number = Math.random): Stereo {
  const length = Math.round(sampleRate * DROPS_SECONDS);
  const [left, right]: Stereo = [new Float32Array(length), new Float32Array(length)];
  for (let n = 0; n < DROPS_SECONDS * DROPS_PER_SECOND; n++) {
    const start = Math.floor(random() * length);
    const pan = random();
    // Squared, so most drops are faint and only a few stand out.
    const peak = 0.05 + 0.4 * random() ** 2;
    const decay = sampleRate * (0.003 + 0.006 * random());
    const turn = (2 * Math.PI * (700 + 1800 * random())) / sampleRate;
    for (let i = 0; i < decay * 7; i++) {
      const value = peak * Math.sin(turn * i) * Math.exp(-i / decay);
      const at = (start + i) % length;
      left[at]! += value * (1 - pan);
      right[at]! += value * pan;
    }
  }
  return [left, right];
}

function renderNoise(sampleRate: number): Stereo {
  const channel = () => Float32Array.from({ length: sampleRate * NOISE_SECONDS }, () => Math.random() * 2 - 1);
  return [channel(), channel()];
}

/** Steady rain heard from indoors. Runs until the volume is set to 0. */
export class Rain {
  private readonly ctx: AudioContext;
  private readonly output: AudioNode;
  private buffers: { noise: AudioBuffer; drops: AudioBuffer } | null = null;
  private running: { out: GainNode; sources: AudioScheduledSourceNode[] } | null = null;

  constructor(ctx: AudioContext, output: AudioNode) {
    this.ctx = ctx;
    this.output = output;
  }

  setGain(gain: number): void {
    if (gain > 0) this.running ??= this.start();
    if (!this.running) return;
    const { out, sources } = this.running;
    const now = this.ctx.currentTime;
    out.gain.setTargetAtTime(gain, now, FADE_SECONDS / 4);
    if (gain > 0) return;
    this.running = null;
    sources[0]!.onended = () => out.disconnect();
    for (const source of sources) source.stop(now + FADE_SECONDS * 2);
  }

  private start(): { out: GainNode; sources: AudioScheduledSourceNode[] } {
    const { ctx } = this;
    this.buffers ??= {
      noise: this.toBuffer(renderNoise(ctx.sampleRate)),
      drops: this.toBuffer(renderDrops(ctx.sampleRate)),
    };
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.output);

    // Gusts: the steady part slowly swells and fades. The drops don't.
    const gusts = ctx.createGain();
    gusts.connect(out);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const depth = this.gain(0.2);
    lfo.connect(depth).connect(gusts.gain);

    const noise = this.loop(this.buffers.noise);
    noise.connect(this.filter('lowpass', 650)).connect(this.gain(0.55)).connect(gusts);
    noise.connect(this.filter('bandpass', 3800)).connect(this.gain(0.16)).connect(gusts);
    const drops = this.loop(this.buffers.drops);
    drops.connect(this.gain(0.5)).connect(out);

    const sources = [noise, drops, lfo];
    for (const source of sources) source.start();
    return { out, sources };
  }

  private toBuffer(channels: Stereo): AudioBuffer {
    const buffer = this.ctx.createBuffer(2, channels[0].length, this.ctx.sampleRate);
    channels.forEach((data, i) => buffer.copyToChannel(data, i));
    return buffer;
  }

  private loop(buffer: AudioBuffer): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  private gain(value: number): GainNode {
    const gain = this.ctx.createGain();
    gain.gain.value = value;
    return gain;
  }

  private filter(type: BiquadFilterType, frequency: number): BiquadFilterNode {
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.4;
    return filter;
  }
}

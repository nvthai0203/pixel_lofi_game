import type { Stereo } from './Rain';
import { SOUNDS, type Sound, type Soundscape } from './soundscape';

/** Plenty for these soft sounds, and quick to render. */
export const SAMPLE_RATE = 22_050;
const FADE_SECONDS = 0.5;
/** Sounds of something that moves. They end by themselves when updates stop, as in a hidden tab. */
const PASSING: readonly Sound[] = ['engine', 'purr'];

type Random = () => number;
type Renderer = (rate: number, random: Random) => Stereo;

const silence = (rate: number, seconds: number): Stereo => [
  new Float32Array(Math.round(rate * seconds)),
  new Float32Array(Math.round(rate * seconds)),
];

/** Adds `length` samples from `start` on. What goes past the end comes back at the start, so that loops have no seam. */
function add([left, right]: Stereo, start: number, length: number, pan: number, sample: (i: number) => number): void {
  for (let i = 0; i < length; i++) {
    const at = (start + i) % left.length;
    const value = sample(i);
    left[at]! += value * (1 - pan);
    right[at]! += value * pan;
  }
}

/** Noise with everything above `cutoff` (in Hz) taken out. Loops without a seam. */
function softNoise(rate: number, seconds: number, cutoff: number, random: Random): Float32Array<ArrayBuffer> {
  const data = Float32Array.from({ length: Math.round(rate * seconds) }, () => random() * 2 - 1);
  const k = 1 - Math.exp((-2 * Math.PI * cutoff) / rate);
  for (let pass = 0; pass < 2; pass++) {
    // Starts with what the filter holds at the end of the loop.
    let value = 0;
    for (let i = data.length - Math.min(data.length, rate); i < data.length; i++) value += k * (data[i]! - value);
    for (let i = 0; i < data.length; i++) data[i] = value += k * (data[i]! - value);
  }
  return data;
}

/** Scales to the given average loudness. */
function level(data: Float32Array<ArrayBuffer>, rms: number): Float32Array<ArrayBuffer> {
  const now = Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length);
  return data.map((v) => (v * rms) / now);
}

/** Steady noise that slowly swells `waves` times per loop. */
const swelling =
  (seconds: number, cutoff: number, rms: number, waves: number, depth: number): Renderer =>
  (rate, random) =>
    [0, 1].map((side) => {
      const noise = level(softNoise(rate, seconds, cutoff, random), rms);
      const turn = (2 * Math.PI * waves) / noise.length;
      return noise.map((v, i) => v * (1 - depth / 2 + (depth / 2) * Math.sin(turn * i + side)));
    }) as Stereo;

const birds: Renderer = (rate, random) => {
  const out = silence(rate, 23);
  for (let bird = 0; bird < 8; bird++) {
    const pan = 0.15 + 0.7 * random();
    const pitch = 2400 + 1700 * random();
    const notes = 2 + Math.floor(random() * 4);
    const peak = 0.02 + 0.05 * random();
    const bend = (random() - 0.4) * 1500;
    let start = Math.floor(((bird + random() * 0.7) / 8) * out[0].length);
    for (let n = 0; n < notes; n++) {
      const length = Math.round(rate * (0.06 + 0.07 * random()));
      let phase = 0;
      add(out, start, length, pan, (i) => {
        const t = i / length;
        phase += (2 * Math.PI * (pitch + bend * t + 250 * Math.sin(t * 9))) / rate;
        return peak * Math.sin(phase) * Math.sin(Math.PI * t);
      });
      start += length + Math.round(rate * (0.04 + 0.08 * random()));
    }
  }
  return out;
};

const crickets: Renderer = (rate, random) => {
  const seconds = 13;
  const out = silence(rate, seconds);
  for (const { pitch, pan, chirps, peak } of [
    { pitch: 4300, pan: 0.25, chirps: 19, peak: 0.03 },
    { pitch: 4750, pan: 0.8, chirps: 15, peak: 0.02 },
    { pitch: 3900, pan: 0.5, chirps: 8, peak: 0.014 },
  ]) {
    for (let chirp = 0; chirp < chirps; chirp++) {
      const start = Math.floor(((chirp + 0.12 * random()) / chirps) * out[0].length);
      const length = Math.round(rate * 0.028);
      for (let pulse = 0; pulse < 4; pulse++) {
        add(out, start + Math.round(pulse * rate * 0.042), length, pan, (i) => {
          return peak * Math.sin((2 * Math.PI * pitch * i) / rate) * Math.sin((Math.PI * i) / length);
        });
      }
    }
  }
  return out;
};

/** A few people talking, too far away to understand. */
const murmur: Renderer = (rate, random) => {
  const seconds = 17;
  const out = silence(rate, seconds);
  for (const { voice, pan } of [
    { voice: 105, pan: 0.2 },
    { voice: 128, pan: 0.45 },
    { voice: 190, pan: 0.65 },
    { voice: 215, pan: 0.85 },
  ]) {
    for (let at = random() * 2; at < seconds - 1; ) {
      const syllables = 4 + Math.floor(random() * 9);
      for (let s = 0; s < syllables; s++) {
        const length = Math.round(rate * (0.13 + 0.11 * random()));
        // The voice sinks towards the end of a sentence, and the vowel changes with every syllable.
        const pitch = voice * (1.12 - (0.22 * s) / syllables + 0.1 * random());
        const vowel = 2 + Math.floor(random() * 4);
        const peak = 0.008 + 0.01 * random();
        const turn = (2 * Math.PI * pitch) / rate;
        add(out, Math.floor(at * rate), length, pan, (i) => {
          const tone = Math.sin(turn * i) + 0.7 * Math.sin(turn * vowel * i) + 0.35 * Math.sin(turn * (vowel + 1) * i);
          return peak * tone * Math.sin((Math.PI * i) / length) ** 1.5;
        });
        at += (length / rate) * 0.85;
      }
      at += 0.8 + 2.4 * random();
    }
  }
  const [left, right] = [0, 1].map(() => level(softNoise(rate, seconds, 380, random), 0.006));
  return [out[0].map((v, i) => v + left![i]!), out[1].map((v, i) => v + right![i]!)];
};

const cups: Renderer = (rate, random) => {
  const out = silence(rate, 19);
  for (let n = 0; n < 8; n++) {
    const start = Math.floor(((n + random() * 0.8) / 8) * out[0].length);
    const pan = 0.1 + 0.5 * random();
    const pitch = 1900 + 1300 * random();
    // A spoon touches the cup once or a few times.
    for (let hit = 0; hit < 1 + Math.floor(random() * 3); hit++) {
      const peak = 0.012 + 0.022 * random();
      const decay = rate * (0.03 + 0.05 * random());
      add(out, start + Math.round(hit * rate * (0.12 + 0.07 * random())), Math.round(decay * 7), pan, (i) => {
        const t = (2 * Math.PI * i) / rate;
        const ring = Math.sin(t * pitch) + 0.6 * Math.sin(t * pitch * 2.32) + 0.3 * Math.sin(t * pitch * 3.1);
        return peak * ring * Math.exp(-i / decay) * Math.min(1, i / 12);
      });
    }
  }
  return out;
};

const typing: Renderer = (rate, random) => {
  const seconds = 21;
  const out = silence(rate, seconds);
  for (const pan of [0.2, 0.75]) {
    for (let at = random() * 2; at < seconds - 0.5; at += 0.6 + 2.2 * random()) {
      for (let key = 4 + Math.floor(random() * 16); key > 0; key--) {
        const peak = 0.03 + 0.04 * random();
        const decay = rate * 0.0035;
        const knock = (2 * Math.PI * (260 + 130 * random())) / rate;
        let soft = 0;
        add(out, Math.floor(at * rate), Math.round(decay * 8), pan, (i) => {
          soft += 0.45 * (random() * 2 - 1 - soft);
          return peak * (soft + 0.7 * Math.sin(knock * i)) * Math.exp(-i / decay);
        });
        at += 0.08 + 0.11 * random();
      }
    }
  }
  return out;
};

/** A big old clock: tick, tock. */
const clock: Renderer = (rate) => {
  const seconds = 2;
  const out = silence(rate, seconds);
  for (let second = 0; second < seconds; second++) {
    const pitch = second % 2 ? 1150 : 1500;
    const decay = rate * 0.006;
    add(out, second * rate, Math.round(decay * 8), 0.65, (i) => {
      const t = (2 * Math.PI * i) / rate;
      const ring = Math.sin(t * pitch) + 0.6 * Math.sin(t * pitch * 1.73) + 0.5 * Math.sin(t * 240);
      return 0.06 * ring * Math.exp(-i / decay) * Math.min(1, i / 8);
    });
  }
  return out;
};

/** Broth that simmers: bubbles over a low rumble. */
const boil: Renderer = (rate, random) => {
  const out = swelling(7, 420, 0.008, 3, 0.4)(rate, random);
  for (let n = 0; n < 90; n++) {
    const length = Math.round(rate * (0.025 + 0.04 * random()));
    const pitch = 260 + 320 * random();
    const peak = 0.008 + 0.02 * random();
    let phase = 0;
    add(out, Math.floor(random() * out[0].length), length, 0.5 + 0.3 * random(), (i) => {
      // The pitch rises as the bubble comes up.
      phase += (2 * Math.PI * pitch * (1 + (0.8 * i) / length)) / rate;
      return peak * Math.sin(phase) * Math.sin((Math.PI * i) / length);
    });
  }
  return out;
};

const fire: Renderer = (rate, random) => {
  const out = swelling(11, 240, 0.014, 5, 0.5)(rate, random);
  for (let n = 0; n < 60; n++) {
    const peak = 0.02 + 0.16 * random() ** 4;
    const decay = rate * (0.0015 + 0.004 * random());
    add(out, Math.floor(random() * out[0].length), Math.round(decay * 7), 0.3 + 0.4 * random(), (i) => {
      return peak * (random() * 2 - 1) * Math.exp(-i / decay);
    });
  }
  return out;
};

const engine: Renderer = (rate, random) => {
  const out = swelling(3, 500, 0.008, 1, 0)(rate, random);
  const { length } = out[0];
  // Whole turns per loop, so that the end fits the start.
  const turn = (2 * Math.PI * 3 * 52) / length;
  for (const data of out) {
    for (let i = 0; i < length; i++) {
      const wobble = 1 + 0.25 * Math.sin(turn * 0.25 * i);
      for (const [harmonic, peak] of [[1, 0.03], [2, 0.022], [3, 0.012], [5, 0.005]] as const) {
        data[i]! += peak * wobble * Math.sin(turn * harmonic * i);
      }
    }
  }
  return out;
};

/** In and out, twice per loop. */
const purr: Renderer = (rate, random) => {
  const noise = level(softNoise(rate, 2, 320, random), 0.045);
  const data = noise.map((v, i) => {
    const t = i / rate;
    const breath = 0.55 + 0.45 * Math.cos(2 * Math.PI * t);
    return v * breath * (0.5 + 0.5 * Math.sin(2 * Math.PI * 25 * t)) ** 2;
  });
  return [data, data.slice()];
};

/** Wheels over the joints of the rails, two and two, above a low rumble. */
const train: Renderer = (rate, random) => {
  const seconds = 6;
  const out = swelling(seconds, 150, 0.016, 2, 0.3)(rate, random);
  const period = 1.5;
  for (let bar = 0; bar < seconds / period; bar++) {
    for (const [at, peak] of [[0, 0.055], [0.15, 0.04], [0.56, 0.036], [0.71, 0.026]] as const) {
      const pitch = (2 * Math.PI * (82 + 10 * random())) / rate;
      const decay = rate * 0.032;
      let soft = 0;
      add(out, Math.round((0.1 + bar * period + at) * rate), Math.round(decay * 7), 0.5, (i) => {
        soft += 0.22 * (random() * 2 - 1 - soft);
        return 2 * peak * (Math.sin(pitch * i) + 0.9 * soft) * Math.exp(-i / decay) * Math.min(1, i / 40);
      });
    }
  }
  return out;
};

export const RENDERERS: Record<Sound, Renderer> = {
  birds,
  crickets,
  city: swelling(15, 130, 0.02, 2, 0.5),
  river: swelling(12, 620, 0.018, 3, 0.8),
  engine,
  murmur,
  cups,
  typing,
  air: swelling(9, 300, 0.007, 1, 0.2),
  clock,
  boil,
  fire,
  purr,
  train,
};

/** Mixed by measuring: all well below the music, and the rare ones not lost in it. */
const LOUDNESS: Record<Sound, number> = {
  birds: 4.5,
  crickets: 5,
  city: 1.5,
  river: 1.5,
  engine: 0.9,
  murmur: 3.2,
  cups: 3,
  typing: 3,
  air: 1.8,
  clock: 1.6,
  boil: 2.2,
  fire: 2.2,
  purr: 1.2,
  train: 1.5,
};

interface Loop {
  gain: GainNode;
  source: AudioBufferSourceNode;
  level: number;
}

/** The sounds of the place where the player is: loops that fade in and out. */
export class Ambience {
  private readonly ctx: AudioContext;
  private readonly out: GainNode;
  private readonly buffers = new Map<Sound, AudioBuffer>();
  private readonly loops = new Map<Sound, Loop>();
  private on = false;
  private sounds: Soundscape = {};

  constructor(ctx: AudioContext, output: AudioNode) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(output);
  }

  setGain(gain: number): void {
    this.on = gain > 0;
    this.out.gain.setTargetAtTime(gain, this.ctx.currentTime, FADE_SECONDS / 3);
    this.play(this.sounds);
  }

  /** Call it over and over while something passes by. */
  play(sounds: Soundscape): void {
    this.sounds = sounds;
    for (const sound of SOUNDS) this.setLevel(sound, this.on ? (sounds[sound] ?? 0) : 0);
  }

  private setLevel(sound: Sound, level: number): void {
    const now = this.ctx.currentTime;
    let loop = this.loops.get(sound);
    if (level <= 0) {
      if (!loop) return;
      this.loops.delete(sound);
      const { gain, source } = loop;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, FADE_SECONDS / 3);
      source.onended = () => gain.disconnect();
      source.stop(now + FADE_SECONDS * 2);
      return;
    }
    const passing = PASSING.includes(sound);
    if (loop && !passing && Math.abs(loop.level - level) < 0.01) return;
    if (!loop) {
      loop = this.start(sound);
      this.loops.set(sound, loop);
    }
    loop.level = level;
    const { gain } = loop.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(level * LOUDNESS[sound], now, passing ? 0.1 : FADE_SECONDS / 3);
    if (passing) gain.setTargetAtTime(0, now + 1, 0.3);
  }

  private start(sound: Sound): Loop {
    const { ctx } = this;
    let buffer = this.buffers.get(sound);
    if (!buffer) {
      const channels = RENDERERS[sound](SAMPLE_RATE, Math.random);
      buffer = ctx.createBuffer(2, channels[0].length, SAMPLE_RATE);
      for (const [i, data] of channels.entries()) buffer.copyToChannel(data, i);
      this.buffers.set(sound, buffer);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(this.out);
    // Not always the same bird first.
    source.start(0, Math.random() * buffer.duration);
    return { gain, source, level: 0 };
  }
}

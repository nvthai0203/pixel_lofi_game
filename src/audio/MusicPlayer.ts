import { Ambience } from './Ambience';
import { eventsAt, PHRASE_STEPS, pianoPhrase, STEPS_PER_BAR, stepSeconds, swingDelay, type SoundEvent } from './pattern';
import { Rain } from './Rain';
import type { Soundscape } from './soundscape';
import { TRACKS, type Track } from './tracks';

// Browsers slow timers down to about one per second in hidden tabs, so schedule
// well past that: the music has to keep going while the player works elsewhere.
const LOOKAHEAD_SECONDS = 2.5;
const TICK_MS = 250;
const FADE_SECONDS = 0.25;

export interface MusicState {
  playing: boolean;
  track: Track;
  /** 0..1 */
  volume: number;
  /** Volume of the rain, 0..1. It is independent of the music; 0 is off. */
  rain: number;
  /** Volume of the sounds of the place, 0..1. They are only heard together with music or rain. */
  ambience: number;
}

/** What is remembered between visits. */
export interface MusicSettings {
  volume: number;
  rain: number;
  ambience: number;
  /** By title, which survives adding or reordering tracks. */
  track: string;
}

export interface Chime {
  /** Rings now, unless it has already started on time. */
  ring(): void;
  cancel(): void;
}

/** Everything that belongs to one run of one track, so it can be faded out as a whole. */
interface Deck {
  out: GainNode;
  /** Slow pitch drift, like a worn tape. Connected to each note's detune. */
  wow: GainNode;
  sources: AudioScheduledSourceNode[];
}

const clamp = (volume: number) => Math.min(1, Math.max(0, volume));
const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** What people play in the café and at the market. The guitar sounds an octave lower. */
const INSTRUMENTS = {
  piano: { wave: 'triangle', lower: 0, cutoff: 2400, peak: 0.16, release: 1.3 },
  guitar: { wave: 'sawtooth', lower: 12, cutoff: 1300, peak: 0.1, release: 0.9 },
} as const;

/** Lofi music synthesised live with Web Audio: no audio files, no licences to track. */
export class MusicPlayer {
  private ctx: AudioContext | null = null;
  /** Only the music. The bell and the rain have volumes of their own. */
  private master: GainNode | null = null;
  private bell: GainNode | null = null;
  private rain: Rain | null = null;
  private ambience: Ambience | null = null;
  private noise: AudioBuffer | null = null;
  private crackle: AudioBuffer | null = null;
  private deck: Deck | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private trackIndex = 0;
  private step = 0;
  private nextStepAt = 0;
  private volume = 0.7;
  private rainVolume = 0;
  private ambienceVolume = 0.5;
  private sounds: Soundscape = {};
  private readonly listeners = new Set<(state: MusicState) => void>();

  get state(): MusicState {
    return {
      playing: this.deck !== null,
      track: TRACKS[this.trackIndex]!,
      volume: this.volume,
      rain: this.rainVolume,
      ambience: this.ambienceVolume,
    };
  }

  get settings(): MusicSettings {
    return { volume: this.volume, rain: this.rainVolume, ambience: this.ambienceVolume, track: this.state.track.title };
  }

  /**
   * Takes over saved settings without making a sound: the music waits for play(), and the
   * rain starts on the first unlock(). Call it before anything else is used.
   */
  restore({ volume = this.volume, rain = this.rainVolume, ambience = this.ambienceVolume, track }: Partial<MusicSettings>): void {
    this.volume = clamp(volume);
    this.rainVolume = clamp(rain);
    this.ambienceVolume = clamp(ambience);
    this.trackIndex = Math.max(0, TRACKS.findIndex((t) => t.title === track));
    this.notify();
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (state: MusicState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  /** False until a tap or key press has let the page make sound. */
  get unlocked(): boolean {
    return this.ctx?.state === 'running';
  }

  /**
   * Gets permission to make sound later. Call it from a tap when play() will only follow
   * after a delay: Safari refuses audio that does not start in the tap itself.
   */
  unlock(): void {
    void this.ensureContext().resume();
  }

  /** Must first be called from a click, tap or key press: browsers block audio before that. */
  play(): void {
    if (this.deck) return;
    const ctx = this.ensureContext();
    void ctx.resume();
    this.deck = this.createDeck(ctx);
    // Pick up at the start of the bar that was interrupted.
    this.step -= this.step % STEPS_PER_BAR;
    this.nextStepAt = ctx.currentTime + 0.1;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), TICK_MS);
    this.applyVolumes();
    this.notify();
  }

  pause(): void {
    if (!this.deck) return;
    this.stopDeck();
    this.applyVolumes();
    this.notify();
  }

  toggle(): void {
    if (this.deck) this.pause();
    else this.play();
  }

  /** Moves by `offset` tracks, wrapping around, and starts playing. */
  skip(offset: number): void {
    this.stopDeck();
    this.trackIndex = (this.trackIndex + offset + TRACKS.length) % TRACKS.length;
    this.step = 0;
    this.play();
  }

  setVolume(volume: number): void {
    this.volume = clamp(volume);
    this.applyVolumes();
    this.notify();
  }

  /** Starts, changes or (at 0) stops the rain. Like play(), first call it from user input. */
  setRain(volume: number): void {
    this.rainVolume = clamp(volume);
    if (this.rainVolume > 0) this.unlock();
    this.applyVolumes();
    this.notify();
  }

  setAmbience(volume: number): void {
    this.ambienceVolume = clamp(volume);
    this.applyVolumes();
    this.notify();
  }

  /** What is heard where the player is. Call it again at least once a second while something passes by. */
  surround(sounds: Soundscape): void {
    this.sounds = sounds;
    this.ambience?.play(sounds);
  }

  /**
   * Books a bell on the audio clock, so it is on time even in a hidden tab, where
   * timers may run only once a minute. Like play(), first call it from user input.
   */
  scheduleChime(inSeconds: number): Chime {
    const ctx = this.ensureContext();
    void ctx.resume();
    const at = ctx.currentTime + Math.max(0, inSeconds);
    const out = ctx.createGain();
    out.connect(this.bell!);
    [76, 81, 88].forEach((midi, i) => {
      const osc = ctx.createOscillator();
      osc.frequency.value = midiToHz(midi);
      this.voice(ctx, out, osc, { at: at + i * 0.22, peak: 0.28, attack: 0.005, release: 2 });
    });
    const cancel = () => out.disconnect();
    return {
      cancel,
      ring: () => {
        if (ctx.currentTime >= at) return;
        cancel();
        // No tap since the page was opened: a bell now would only sound at some later tap.
        if (ctx.state === 'suspended') return;
        this.scheduleChime(0);
      },
    };
  }

  /**
   * A few notes on an instrument, along with the track if it is playing. Returns after how many
   * seconds the next phrase can follow, and a way to stop in the middle.
   */
  playPhrase(choice: number, instrument: keyof typeof INSTRUMENTS): { seconds: number; stop: () => void } {
    const ctx = this.ensureContext();
    if (ctx.state !== 'running') {
      // Notes booked now would all sound at once later.
      void ctx.resume();
      return { seconds: 0.3, stop: () => {} };
    }
    const { track } = this.state;
    const length = stepSeconds(track);
    const soon = ctx.currentTime + 0.05;
    // The next eighth of the track, or right away.
    const first = this.deck ? 2 * Math.ceil((this.step - (this.nextStepAt - soon) / length) / 2) : 0;
    const start = this.deck ? this.nextStepAt + (first - this.step) * length : soon;
    const out = ctx.createGain();
    out.connect(this.bell!);
    const { wave, lower, cutoff, peak, release } = INSTRUMENTS[instrument];
    for (const { step, midi } of pianoPhrase(track, Math.max(0, first), choice)) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = midiToHz(midi - lower);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const at = start + (step - Math.max(0, first)) * length;
      this.voice(ctx, out, osc, { at, peak, attack: 0.006, release, filter });
    }
    return {
      seconds: start + PHRASE_STEPS * length - ctx.currentTime,
      stop: () => out.gain.setTargetAtTime(0, ctx.currentTime, 0.08),
    };
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.state);
  }

  private applyVolumes(): void {
    const { ctx, master, bell, rain, ambience } = this;
    if (!ctx || !master || !bell || !rain || !ambience) return;
    const { music, chime, rainfall, around } = this.gains();
    master.gain.setTargetAtTime(music, ctx.currentTime, 0.02);
    bell.gain.setTargetAtTime(chime, ctx.currentTime, 0.02);
    rain.setGain(rainfall);
    ambience.setGain(around);
  }

  /**
   * Hearing is roughly logarithmic, so a squared curve makes the sliders feel even.
   * The bell follows the louder one: someone who listens to the rain alone needs it too.
   * The sounds of the place wait until the player has asked for any sound at all.
   */
  private gains(): { music: number; chime: number; rainfall: number; around: number } {
    const [music, rainfall] = [this.volume ** 2, this.rainVolume ** 2];
    const around = this.deck || rainfall > 0 ? this.ambienceVolume ** 2 : 0;
    return { music, chime: Math.max(music, rainfall, around), rainfall, around };
  }

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.gains().music;
    this.bell = ctx.createGain();
    this.bell.gain.value = this.gains().chime;
    const limiter = ctx.createDynamicsCompressor();
    this.master.connect(limiter);
    this.bell.connect(limiter).connect(ctx.destination);
    // Past the limiter, or every drum hit would push the rain down.
    this.rain = new Rain(ctx, ctx.destination);
    this.rain.setGain(this.gains().rainfall);
    this.ambience = new Ambience(ctx, ctx.destination);
    this.ambience.play(this.sounds);
    this.ambience.setGain(this.gains().around);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const noise = this.noise.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;

    // Vinyl: quiet hiss plus a few random clicks per second.
    this.crackle = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const crackle = this.crackle.getChannelData(0);
    let click = 0;
    for (let i = 0; i < crackle.length; i++) {
      if (Math.random() < 9 / ctx.sampleRate) click = (Math.random() * 2 - 1) * 0.6;
      crackle[i] = click + (Math.random() * 2 - 1) * 0.02;
      click *= 0.86;
    }
    return ctx;
  }

  private createDeck(ctx: AudioContext): Deck {
    const out = ctx.createGain();
    out.connect(this.master!);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.55;
    const wow = ctx.createGain();
    wow.gain.value = 7; // cents
    lfo.connect(wow);
    lfo.start();

    const crackle = ctx.createBufferSource();
    crackle.buffer = this.crackle;
    crackle.loop = true;
    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.12;
    crackle.connect(crackleGain).connect(out);
    crackle.start();

    return { out, wow, sources: [lfo, crackle] };
  }

  /** Fades the current run out. Notes already scheduled go silent with it. */
  private stopDeck(): void {
    clearInterval(this.timer);
    const { deck, ctx } = this;
    if (!deck || !ctx) return;
    this.deck = null;
    const end = ctx.currentTime + FADE_SECONDS;
    deck.out.gain.setValueAtTime(1, ctx.currentTime);
    deck.out.gain.linearRampToValueAtTime(0, end);
    deck.sources[0]!.onended = () => deck.out.disconnect();
    for (const source of deck.sources) source.stop(end);
  }

  private schedule(): void {
    const { ctx, deck } = this;
    if (!ctx || !deck) return;
    const { track } = this.state;
    const length = stepSeconds(track);
    while (this.nextStepAt < ctx.currentTime + LOOKAHEAD_SECONDS) {
      // After a long stall, skip what was missed instead of playing it all at once.
      if (this.nextStepAt >= ctx.currentTime) {
        const at = this.nextStepAt + swingDelay(track, this.step);
        for (const event of eventsAt(track, this.step)) this.playEvent(ctx, deck, event, at, length);
      }
      this.step++;
      this.nextStepAt += length;
    }
  }

  private playEvent(ctx: AudioContext, deck: Deck, e: SoundEvent, at: number, step: number): void {
    switch (e.kind) {
      case 'kick': {
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(115, at);
        osc.frequency.exponentialRampToValueAtTime(42, at + 0.12);
        this.voice(ctx, deck.out, osc, { at, peak: 0.5 * e.velocity, attack: 0.002, release: 0.28 });
        return;
      }
      case 'snare':
        this.noiseHit(ctx, deck, at, 'bandpass', 1700, 0.2 * e.velocity, 0.16);
        return;
      case 'hat':
        this.noiseHit(ctx, deck, at, 'highpass', 7000, 0.05 * e.velocity, 0.05);
        return;
      case 'bass':
        this.tone(ctx, deck, e, at, step, { type: 'sine', peak: 0.3, attack: 0.02, cutoff: 500 });
        return;
      case 'keys':
        this.tone(ctx, deck, e, at, step, { type: 'triangle', peak: 0.085, attack: 0.015, cutoff: 1100 });
        return;
      case 'lead':
        this.tone(ctx, deck, e, at, step, { type: 'triangle', peak: 0.075, attack: 0.01, cutoff: 2000 });
        return;
    }
  }

  private tone(
    ctx: AudioContext,
    deck: Deck,
    e: { midi: number; velocity: number; steps: number },
    at: number,
    step: number,
    sound: { type: OscillatorType; peak: number; attack: number; cutoff: number },
  ): void {
    const osc = ctx.createOscillator();
    osc.type = sound.type;
    osc.frequency.value = midiToHz(e.midi);
    deck.wow.connect(osc.detune);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = sound.cutoff;
    osc.addEventListener('ended', () => deck.wow.disconnect(osc.detune));
    this.voice(ctx, deck.out, osc, {
      at,
      peak: sound.peak * e.velocity,
      attack: sound.attack,
      release: e.steps * step,
      filter,
    });
  }

  private noiseHit(
    ctx: AudioContext,
    deck: Deck,
    at: number,
    type: BiquadFilterType,
    frequency: number,
    peak: number,
    release: number,
  ): void {
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    this.voice(ctx, deck.out, source, { at, peak, attack: 0.001, release, filter });
  }

  /** Plays a source through an optional filter and a pluck-shaped volume curve. */
  private voice(
    ctx: AudioContext,
    out: AudioNode,
    source: AudioScheduledSourceNode,
    v: { at: number; peak: number; attack: number; release: number; filter?: BiquadFilterNode },
  ): void {
    const env = ctx.createGain();
    const end = v.at + v.attack + v.release;
    env.gain.setValueAtTime(0.0001, v.at);
    env.gain.exponentialRampToValueAtTime(v.peak, v.at + v.attack);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    (v.filter ? source.connect(v.filter) : source).connect(env).connect(out);
    source.addEventListener('ended', () => env.disconnect());
    source.start(v.at);
    source.stop(end + 0.02);
  }
}

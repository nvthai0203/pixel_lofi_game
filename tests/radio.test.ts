import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { syllables } from '../src/audio/babble';
import type { MusicState } from '../src/audio/MusicPlayer';
import { LOOP_BARS, radioSteps, STEPS_PER_BAR, stepSeconds } from '../src/audio/pattern';
import { TRACKS as FIRST_TRACKS, type Track } from '../src/audio/tracks';
import { FocusTimer } from '../src/focus/FocusTimer';
import { Radio } from '../src/radio/Radio';
import { GREETINGS, hostAt, HOSTS, INTROS, WORKING, type RadioMoment } from '../src/radio/script';
import { TAPES } from '../src/tapes/tapeKinds';

const TRACKS: readonly Track[] = [...FIRST_TRACKS, ...TAPES.map(({ track }) => track)];
const ALL_LINES = [
  ...Object.values(HOSTS).flatMap(({ openings, quiet, breaks, powerCut, powerBack, talks }) => [
    ...openings,
    quiet,
    ...breaks,
    powerCut,
    powerBack,
    ...talks.flatMap(({ lines }) => lines),
  ]),
  ...GREETINGS.flatMap(({ lines }) => lines),
  ...WORKING,
];

describe('script', () => {
  it('says nothing twice, and nothing too long for the box', () => {
    expect(new Set(ALL_LINES).size).toBe(ALL_LINES.length);
    for (const line of ALL_LINES) expect(line.length, line).toBeLessThanOrEqual(110);
  });

  it('introduces every track', () => {
    expect(Object.keys(INTROS).sort()).toEqual(TRACKS.map(({ title }) => title).sort());
  });

  it('has one host for the day and one for the night', () => {
    expect([4, 5, 17, 18, 23, 0].map(hostAt)).toEqual(['may', 'nang', 'nang', 'may', 'may', 'may']);
  });
});

describe('syllables', () => {
  it('makes one sound for each word', () => {
    for (const line of ALL_LINES) {
      const words = line.split(' ').filter((word) => /[\p{L}\p{N}]/u.test(word));
      expect(syllables(line), line).toHaveLength(words.length);
    }
  });

  it('follows the tones', () => {
    const [level, rising, falling, heavy] = syllables('ma má mà mạ');
    expect(rising!.to).toBeGreaterThan(rising!.from);
    expect(falling!.to).toBeLessThan(falling!.from);
    expect(heavy!.length).toBeLessThan(level!.length);
  });

  it('hears the vowel with its hat, wherever the tone mark is', () => {
    const [plain, hat, toned, heavy] = syllables('o ô ố ộ').map(({ formants }) => formants);
    expect(hat).not.toEqual(plain);
    expect([toned, heavy]).toEqual([hat, hat]);
    expect(syllables('tiếng')[0]!.formants).toEqual(syllables('ê')[0]!.formants);
  });

  it('takes a breath after a sentence, and is silent without words', () => {
    const [, next] = syllables('Rồi. Xong');
    const [, soon] = syllables('Rồi xong');
    expect(next!.at).toBeGreaterThan(soon!.at);
    expect(syllables(' … ')).toEqual([]);
  });
});

describe('radioSteps', () => {
  it.each(TRACKS.map((track) => [track.title, track] as const))('ends %s after a whole melody', (_, track) => {
    const steps = radioSteps(track);
    expect(steps % (LOOP_BARS * STEPS_PER_BAR)).toBe(0);
    expect(steps * stepSeconds(track)).toBeGreaterThan(120);
    expect(steps * stepSeconds(track)).toBeLessThan(180);
  });
});

/** Plays silently. */
class FakePlayer {
  state: MusicState = { playing: false, track: TRACKS[0]!, volume: 1, rain: 0, ambience: 0, radio: false };
  tracks = TRACKS;
  onTrackEnd = () => {};
  ducked = false;
  private readonly listeners = new Set<(state: MusicState) => void>();
  set(change: Partial<MusicState>) {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) listener(this.state);
  }
  subscribe(listener: (state: MusicState) => void) {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }
  playTrack(track: Track) {
    this.set({ track, playing: true });
  }
  speak = vi.fn(() => ({ seconds: 2, stop: () => {} }));
  duck(on: boolean) {
    this.ducked = on;
  }
}

describe('Radio', () => {
  let moment: RadioMoment;
  let player: FakePlayer;
  let radio: Radio;
  let seed: number;
  /** Everything the host says until they are silent. */
  const listen = () => {
    const heard: string[] = [];
    const stop = radio.subscribe((line) => line && heard.push(line.text));
    vi.advanceTimersByTime(60_000);
    stop();
    return heard;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    seed = 1;
    moment = {
      now: new Date(2027, 5, 1, 22),
      look: { hour: 22, raining: false, snowing: false, market: false, blackout: false, holiday: null },
      sessions: 0,
      treat: null,
      adopted: false,
      focusing: false,
      met: [],
    };
    player = new FakePlayer();
    radio = new Radio(player, () => moment, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is silent until it is switched on, then says hello once', () => {
    player.set({ playing: true });
    expect(listen()).toEqual([]);
    player.set({ radio: true });
    expect(player.ducked).toBe(true);
    const [hello, first] = listen();
    expect(HOSTS.may.openings).toContain(hello);
    expect(first).toContain(`“${TRACKS[0]!.title}”`);
    expect(player.ducked).toBe(false);
    player.set({ playing: false });
    player.set({ playing: true });
    expect(listen()).toEqual([]);
  });

  it('goes through all tracks without repeating one right away', () => {
    player.set({ playing: true, radio: true });
    const played = [player.state.track];
    for (let i = 0; i < 30; i++) {
      player.onTrackEnd();
      expect(player.state.track).not.toBe(played.at(-1));
      played.push(player.state.track);
      expect(listen().at(-1)).toContain(`“${player.state.track.title}”`);
    }
    expect(new Set(played.slice(0, TRACKS.length)).size).toBe(TRACKS.length);
  });

  it('talks between every other track, but says only one line while the player works', () => {
    player.set({ playing: true, radio: true });
    listen();
    const counts = [1, 2, 3, 4].map(() => {
      player.onTrackEnd();
      return listen().length;
    });
    expect(counts[0]).toBeGreaterThan(1);
    expect(counts[1]).toBe(1);
    expect(counts[2]).toBeGreaterThan(1);
    moment.focusing = true;
    for (let i = 0; i < 6; i++) {
      player.onTrackEnd();
      expect(listen()).toHaveLength(1);
    }
  });

  it('only talks about what is true, and passes on greetings of people the player knows', () => {
    player.set({ playing: true, radio: true });
    const all = () => {
      const heard = new Set<string>();
      for (let i = 0; i < 160; i++) {
        player.onTrackEnd();
        for (const line of listen()) heard.add(line);
      }
      return heard;
    };
    const before = all();
    for (const { lines } of GREETINGS) expect(before).not.toContain(lines[0]);
    for (const { lines, when } of HOSTS.may.talks) expect(before.has(lines[0]!), lines[0]).toBe(!when || when(moment));
    moment.met = ['tu'];
    const after = all();
    for (const { lines, when } of GREETINGS) expect(after.has(lines[0]!), lines[0]).toBe(when!(moment));
  });

  it.each([
    ['paused', { playing: false }],
    ['switched off', { radio: false }],
    ['moved on to another track', { track: TRACKS[3]! }],
  ])('stops in the middle when the music is %s', (_, change) => {
    player.set({ playing: true, radio: true });
    player.set(change);
    expect(listen()).toEqual([]);
    expect(player.ducked).toBe(false);
  });

  it('can be told to be quiet', () => {
    player.set({ playing: true, radio: true });
    radio.hush();
    expect(listen()).toEqual([]);
  });

  it('says so when the power goes and comes back, but not to someone at work', () => {
    radio.tellPower(true);
    expect(listen()).toEqual([]);
    player.set({ playing: true, radio: true });
    listen();
    radio.tellPower(true);
    expect(listen()).toEqual([HOSTS.may.powerCut]);
    radio.tellPower(false);
    expect(listen()).toEqual([HOSTS.may.powerBack]);
  });

  it('promises once to be quiet, and comes back for the break', () => {
    const focus = new FocusTimer();
    let last = focus.state;
    focus.subscribe((state) => {
      radio.follow(last, state);
      last = state;
    });
    player.set({ playing: true, radio: true });
    listen();
    focus.toggle();
    expect(listen()).toEqual([HOSTS.may.quiet]);
    focus.toggle();
    focus.toggle();
    expect(listen()).toEqual([]);
    vi.advanceTimersByTime(25 * 60_000);
    focus.tick();
    const heard = listen();
    expect(heard).toHaveLength(1);
    expect(HOSTS.may.breaks).toContain(heard[0]);
  });
});

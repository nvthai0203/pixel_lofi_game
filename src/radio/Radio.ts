import type { MusicPlayer } from '../audio/MusicPlayer';
import type { Track } from '../audio/tracks';
import type { FocusState } from '../focus/FocusTimer';
import { GREETINGS, hostAt, HOSTS, INTROS, WORKING, type HostId, type RadioMoment, type Segment } from './script';

export interface RadioLine {
  host: HostId;
  text: string;
}

/** A line stays this long at least, to be read, and a moment longer than it is heard. */
const READ_MS_PER_LETTER = 55;
const PAUSE_MS = 900;
/** The bell at the end of a session comes first. */
const AFTER_BELL_MS = 2500;
/** In the dark everybody needs a moment. */
const AFTER_DARK_MS = 2800;
/** How often the host picks something that fits the moment, if there is anything. */
const TIMELY = 0.6;

type Player = Pick<MusicPlayer, 'state' | 'tracks' | 'subscribe' | 'playTrack' | 'speak' | 'duck' | 'onTrackEnd'>;

/** A station that changes the tracks by itself, with a host who says a few words in between. */
export class Radio {
  private line: RadioLine | null = null;
  private waiting: RadioLine[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stopVoice = () => {};

  private onAir = false;
  private hasOpened = false;
  private hasPromisedQuiet = false;
  private songs = 0;
  private track: Track;
  /** Tracks that were not played in this round yet. */
  private bag: Track[] = [];
  /** What was said already. Starts again when there is nothing new. */
  private readonly said = new Set<unknown>();
  private readonly listeners = new Set<(line: RadioLine | null) => void>();

  private readonly player: Player;
  private readonly moment: () => RadioMoment;
  private readonly random: () => number;

  constructor(player: Player, moment: () => RadioMoment, random = Math.random) {
    this.player = player;
    this.moment = moment;
    this.random = random;
    this.track = player.state.track;
    player.onTrackEnd = () => this.playNext();
    player.subscribe(({ radio, playing, track }) => {
      const wasOnAir = this.onAir;
      this.onAir = radio && playing;
      // Whoever changes the track or switches the radio off does not want to hear the rest.
      if (!this.onAir || track !== this.track) this.hush();
      this.track = track;
      if (this.onAir && !wasOnAir) this.open();
    });
  }

  /** Calls the listener with every line, and with null when the host is silent. */
  subscribe(listener: (line: RadioLine | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.line);
    return () => this.listeners.delete(listener);
  }

  /** Call it with every change of the timer. */
  follow(before: FocusState, { phase, running }: FocusState): void {
    if (!this.onAir) return;
    const host = HOSTS[this.host];
    if (before.phase === 'focus' && phase === 'break' && running) {
      this.say([this.pick(host.breaks)], AFTER_BELL_MS);
    } else if (phase === 'focus' && running && !(before.phase === 'focus' && before.running) && !this.hasPromisedQuiet) {
      this.hasPromisedQuiet = true;
      this.say([host.quiet]);
    }
  }

  /** Call it when the power goes or comes back. A focus session is not interrupted for it. */
  tellPower(isOut: boolean): void {
    if (!this.onAir || this.moment().focusing) return;
    const host = HOSTS[this.host];
    this.say([isOut ? host.powerCut : host.powerBack], isOut ? AFTER_DARK_MS : 0);
  }

  /** Ends what is being said. */
  hush(): void {
    clearTimeout(this.timer);
    this.stopVoice();
    this.stopVoice = () => {};
    this.waiting = [];
    this.player.duck(false);
    this.show(null);
  }

  private get host(): HostId {
    return hostAt(this.moment().look.hour);
  }

  private open(): void {
    if (this.hasOpened) return;
    this.hasOpened = true;
    this.say([this.pick(HOSTS[this.host].openings), `Mở đầu là “${this.track.title}”. ${this.introNote()}`]);
  }

  private playNext(): void {
    const last = this.track;
    if (this.bag.length === 0) this.bag = this.player.tracks.filter((track) => track !== last);
    const next = this.bag.splice(Math.floor(this.random() * this.bag.length), 1)[0]!;
    // A new round could begin with the track that has just been played.
    this.player.playTrack(next);
    this.songs++;
    const moment = this.moment();
    if (moment.focusing) {
      this.say([`“${next.title}”. ${this.pick(WORKING)}`]);
      return;
    }
    // Something to tell after every other track, which leaves room for the music.
    const talk = this.songs % 2 === 1 ? this.pickSegment(moment).lines : [];
    this.say([...talk, `Tiếp theo là “${next.title}”. ${this.introNote()}`]);
  }

  private introNote(): string {
    return this.pick(INTROS[this.track.title] ?? WORKING);
  }

  private pickSegment(moment: RadioMoment): Segment {
    const fitting = [...HOSTS[this.host].talks, ...GREETINGS].filter(({ when }) => !when || when(moment));
    const timely = fitting.filter((segment) => segment.when && !this.said.has(segment));
    return this.pick(timely.length > 0 && this.random() < TIMELY ? timely : fitting);
  }

  private pick<T>(pool: readonly T[]): T {
    let fresh = pool.filter((item) => !this.said.has(item));
    if (fresh.length === 0) {
      for (const item of pool) this.said.delete(item);
      fresh = [...pool];
    }
    const item = fresh[Math.floor(this.random() * fresh.length)]!;
    this.said.add(item);
    return item;
  }

  private say(lines: readonly string[], delay = 0): void {
    this.hush();
    const { host } = this;
    this.waiting = lines.map((text) => ({ host, text }));
    if (delay > 0) this.timer = setTimeout(() => this.sayNext(), delay);
    else this.sayNext();
  }

  private sayNext(): void {
    const line = this.waiting.shift();
    if (!line) {
      this.hush();
      return;
    }
    this.player.duck(true);
    const { seconds, stop } = this.player.speak(line.text, HOSTS[line.host].pitch);
    this.stopVoice = stop;
    this.show(line);
    this.timer = setTimeout(() => this.sayNext(), Math.max(seconds * 1000, line.text.length * READ_MS_PER_LETTER) + PAUSE_MS);
  }

  private show(line: RadioLine | null): void {
    if (line === this.line) return;
    this.line = line;
    for (const listener of this.listeners) listener(line);
  }
}

import { beforeEach, describe, expect, it } from 'vitest';
import { MusicPlayer } from '../src/audio/MusicPlayer';
import { bindMusicStorage, MUSIC_KEY } from '../src/audio/musicStorage';
import { TRACKS } from '../src/audio/tracks';

let items: Map<string, string>;
const storage = {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => void items.set(key, value),
};
const DEFAULTS = new MusicPlayer().settings;

/** A freshly opened page. There is no AudioContext here, so this also shows that it stays silent. */
const openPage = (getStorage = () => storage) => {
  const music = new MusicPlayer();
  bindMusicStorage(music, getStorage);
  return music;
};

beforeEach(() => {
  items = new Map();
});

describe('bindMusicStorage', () => {
  it('starts with the defaults and saves nothing by itself', () => {
    expect(openPage().settings).toEqual(DEFAULTS);
    expect(items.size).toBe(0);
  });

  it('remembers the volumes and the track, without playing', () => {
    const settings = { volume: 0.25, rain: 0.6, ambience: 0.2, track: TRACKS[4]!.title, radio: true };
    openPage().restore(settings);
    const { state } = openPage();
    expect(state).toEqual({ playing: false, volume: 0.25, rain: 0.6, ambience: 0.2, track: TRACKS[4], radio: true });
  });

  it('remembers silence', () => {
    openPage().setVolume(0);
    expect(openPage().settings.volume).toBe(0);
  });

  it.each(['abc', 'null', '[]', '7', '{"volume":"loud","rain":null,"ambience":"on","track":3,"radio":"on"}', '{"track":"Gone"}'])(
    'uses the defaults for what is damaged: %s',
    (value) => {
      items.set(MUSIC_KEY, value);
      expect(openPage().settings).toEqual(DEFAULTS);
    },
  );

  it('keeps the usable part and never gets louder than the sliders allow', () => {
    items.set(MUSIC_KEY, '{"volume":50,"rain":-1,"track":"Gone"}');
    expect(openPage().settings).toEqual({ ...DEFAULTS, volume: 1, rain: 0 });
  });

  it('works when the browser blocks storage', () => {
    const music = openPage(() => {
      throw new Error('SecurityError');
    });
    music.setVolume(0.4);
    expect(music.settings.volume).toBe(0.4);
  });
});

import { isOvercast, type Look } from '../scenery/look';

export const SOUNDS = ['birds', 'crickets', 'city', 'river', 'engine', 'murmur', 'cups', 'typing', 'air', 'clock', 'boil', 'fire', 'purr', 'train'] as const;
export type Sound = (typeof SOUNDS)[number];
/** How loud each sound is, 0..1. What is left out is silent. */
export type Soundscape = Partial<Record<Sound, number>>;

/** Birds by day and crickets by night, unless rain or snow keeps them quiet. In winter a few birds are left. */
function nature(look: Look, level: number): Soundscape {
  if (isOvercast(look)) return {};
  if (look.season === 'winter') return { birds: 0.4 * level * look.light };
  return { birds: level * look.light, crickets: level * (1 - look.light) };
}

export const roomSounds = (look: Look, fireplace: boolean): Soundscape => ({
  ...nature(look, 0.45),
  fire: fireplace ? 1 : 0,
});

/** High above the traffic. */
export const roofSounds = (look: Look): Soundscape => ({ ...nature(look, 0.7), city: 0.6 });

export const cafeSounds = (): Soundscape => ({ murmur: 1, cups: 1 });

/** Machines stand still and the streets get quiet, so that the rain is heard better. */
export function withoutPower(sounds: Soundscape): Soundscape {
  const { city = 0, murmur = 0, typing = 0 } = sounds;
  return { ...sounds, air: 0, city: 0.35 * city, murmur: 0.6 * murmur, typing: 0.3 * typing };
}

/** With the charcoal grill `fromGrill` pixels away. */
export const marketSounds = (look: Look, fromGrill: number): Soundscape => ({
  ...nature(look, 0.3),
  murmur: 1,
  cups: 0.5,
  city: 0.5,
  fire: nearness(fromGrill, 150),
});

export const bookshopSounds = (): Soundscape => ({ clock: 1, air: 0.5 });

export const phoSounds = (): Soundscape => ({ boil: 1, murmur: 0.8, cups: 0.6 });

export const officeSounds = (): Soundscape => ({ typing: 1, air: 1 });

/** Wheels on the rails, as loud as the train is fast (0..1). It is quiet enough at a station to hear what is outside. */
export function trainSounds(look: Look, speed: number, station: 'city' | 'sea' | null): Soundscape {
  const still = 1 - Math.min(1, speed);
  const outside = station === 'sea' ? { river: 0.9 * still, ...nature(look, 0.5 * still) } : { city: station ? 0.7 * still : 0 };
  return { ...outside, train: 1 - still, air: 0.5, murmur: 0.25 };
}

/** 1 at the spot itself, 0 from `reach` pixels away. */
export const nearness = (distance: number, reach: number): number => Math.max(0, 1 - Math.abs(distance) / reach);

interface Spot {
  /** Middle of what is heard the most. */
  x: number;
  reach: number;
}

/** What is heard around `x`. `engines` are the places of everything that drives past. */
export function streetSounds(
  look: Look,
  x: number,
  { park, river, cafe }: { park: Spot; river: Spot; cafe: Spot },
  engines: readonly number[],
): Soundscape {
  return {
    ...nature(look, 0.4 + 0.6 * nearness(x - park.x, park.reach)),
    city: 1,
    river: nearness(x - river.x, river.reach),
    murmur: 0.5 * nearness(x - cafe.x, cafe.reach),
    engine: Math.max(0, ...engines.map((at) => nearness(x - at, 230))),
  };
}

import { describe, expect, it } from 'vitest';
import { tilePainter } from '../src/art/train';
import { FocusTimer, type FocusState } from '../src/focus/FocusTimer';
import { lookAt } from '../src/scenery/look';
import { LAYERS, PARALLAX, routeLength, TILE_WIDTH, tileAt, TrainTrip, type TripEvent } from '../src/world/trainTrip';

const MINUTE = 60_000;

/** A train and a timer on the same clock. */
function journey() {
  let now = 1_000_000;
  const timer = new FocusTimer(() => now);
  const trip = new TrainTrip();
  const events: TripEvent[] = [];
  const step = (ms: number) => {
    now += ms;
    timer.tick();
    const event = trip.update(timer.state, ms);
    if (event) events.push(event);
  };
  const run = (ms: number, frame = 100) => {
    for (let t = 0; t < ms; t += frame) step(frame);
  };
  trip.update(timer.state, 0);
  return { timer, trip, events, run, step };
}

describe('the journey', () => {
  it('stands still in the city until a session starts', () => {
    const { trip, run, events } = journey();
    run(5000);
    expect(trip).toMatchObject({ position: 0, speed: 0, station: 'city', landscape: 'city' });
    expect(events).toEqual([]);
  });

  it('reaches the sea when the session ends, and the city again after the next one', () => {
    const { timer, trip, run, events } = journey();
    timer.choosePreset(0);
    timer.toggle();
    const seen = [];
    for (let i = 0; i < 15; i++) {
      seen.push(trip.landscape);
      run(MINUTE);
    }
    expect(new Set(seen)).toEqual(new Set(['city', 'fields', 'sea']));
    run(20_000);
    expect(trip).toMatchObject({ position: trip.length, speed: 0, station: 'sea' });
    run(3 * MINUTE);
    timer.toggle();
    run(MINUTE);
    expect(trip.landscape).toBe('sea');
    expect(trip.position).toBeLessThan(trip.length);
    run(14 * MINUTE + 20_000);
    expect(trip).toMatchObject({ position: 0, station: 'city' });
    expect(events).toEqual(['departed', 'arrived', 'departed', 'arrived']);
  });

  it('starts and stops softly', () => {
    const { timer, trip, run, step } = journey();
    timer.toggle();
    step(16);
    expect(trip.speed).toBeLessThan(0.05);
    run(10_000);
    expect(trip.speed).toBeGreaterThan(0.9);
    timer.toggle();
    step(16);
    expect(trip.speed).toBeGreaterThan(0.8);
    run(20_000);
    expect(trip.speed).toBe(0);
    const { position } = trip;
    run(MINUTE);
    expect(trip).toMatchObject({ position, station: null });
  });

  it('goes back to where it came from when the session is dropped', () => {
    const { timer, trip, run, events } = journey();
    timer.toggle();
    run(5 * MINUTE);
    timer.reset();
    run(100);
    expect(trip).toMatchObject({ position: 0, speed: 0, station: 'city' });
    expect(events).toEqual(['departed', 'cancelled']);
  });

  it('catches up after the game was asleep', () => {
    const { timer, trip, run, step, events } = journey();
    timer.choosePreset(1);
    timer.toggle();
    run(1000);
    step(12 * MINUTE);
    expect(trip.position / trip.length).toBeCloseTo(12 / 25, 1);
    step(60 * MINUTE);
    expect(trip).toMatchObject({ position: trip.length, station: 'sea' });
    expect(events).toEqual(['departed', 'arrived']);
  });

  it('makes the whole way in what is left of a session that was already running', () => {
    const { timer, trip, run } = journey();
    timer.toggle();
    run(10 * MINUTE);
    timer.toggle();
    run(20_000);
    trip.board();
    run(100);
    expect(trip.position).toBe(0);
    timer.toggle();
    run(15 * MINUTE + 20_000);
    expect(trip.station).toBe('sea');
  });

  it('never rushes, even when only seconds are left', () => {
    const trip = new TrainTrip();
    const state = { ...new FocusTimer().state, phase: 'focus', running: true, remainingMs: 4000 } satisfies FocusState;
    trip.update(state, 0);
    const before = trip.position;
    trip.update({ ...state, remainingMs: 3000 }, 100_000);
    expect(trip.position - before).toBeLessThan(100);
  });
});

describe('the landscape', () => {
  const lengths = [5, 15, 25, 50, 120].map((minutes) => routeLength(minutes * MINUTE));

  it.each(lengths)('goes from the city over the fields to the sea on a line of %i', (length) => {
    for (const layer of LAYERS) {
      const last = (length * PARALLAX[layer]) / TILE_WIDTH;
      expect(Number.isInteger(last)).toBe(true);
      const kinds: string[] = [];
      for (let i = -1; i <= last + 2; i++) {
        const { kind } = tileAt(layer, i, length);
        if (kind !== kinds.at(-1)) kinds.push(kind);
      }
      expect(kinds.filter((kind) => kind !== 'coast')).toEqual(
        layer === 'near'
          ? ['cityStation', 'city', 'fields', 'sea', 'seaStation', 'sea']
          : ['city', 'fields', 'sea'],
      );
    }
  });

  it('looks the same from a station, however long the line is', () => {
    const seen = lengths.map((length) =>
      LAYERS.map((layer) => {
        const last = (length * PARALLAX[layer]) / TILE_WIDTH;
        return [0, 1, last, last + 1].map((i) => tileAt(layer, i, length));
      }),
    );
    for (const view of seen) expect(view).toEqual(seen[0]);
  });

  it('has a picture for everything on the way', () => {
    const looks = [0, 12, 17.5].flatMap((hour) =>
      (['spring', 'summer', 'autumn', 'winter'] as const).map((season) =>
        lookAt(hour, { season, holiday: null, raining: false, snowing: season === 'winter' }),
      ),
    );
    const tiles = new Map<string, readonly [(typeof LAYERS)[number], ReturnType<typeof tileAt>]>();
    for (const layer of LAYERS) {
      for (let i = -1; i <= (lengths[2]! * PARALLAX[layer]) / TILE_WIDTH + 2; i++) {
        const tile = tileAt(layer, i, lengths[2]!);
        tiles.set(`${layer} ${tile.kind} ${tile.variant}`, [layer, tile]);
      }
    }
    for (const [layer, { kind, variant }] of tiles.values()) {
      for (const look of looks) {
        const wrong: unknown[] = [];
        const check = (color: string, ...area: number[]) => {
          if (!/^#[0-9a-f]{6}$/.test(color) || !area.every(Number.isInteger)) wrong.push([color, ...area]);
        };
        tilePainter(layer, kind, variant, look)(check, TILE_WIDTH, 39);
        expect(wrong, `${layer} ${kind}`).toEqual([]);
      }
    }
  });
});

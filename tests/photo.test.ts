import { describe, expect, it } from 'vitest';
import { PHOTO_FORMATS, photoArea, photoName } from '../src/photo/format';

const { desktop, phone } = PHOTO_FORMATS;

describe('photoArea', () => {
  it('keeps the whole picture for a computer, in 4K', () => {
    const area = photoArea(desktop, 30);
    expect(area).toEqual({ x: 0, y: 0, w: 320, h: 180 });
    expect([area.w * desktop.zoom, area.h * desktop.zoom]).toEqual([3840, 2160]);
  });

  it.each([
    [160, 119],
    [10, 0],
    [315, 237],
    [-40, 0],
    [400, 237],
  ])('keeps the part around a player at %i for a phone', (focusX, x) => {
    expect(photoArea(phone, focusX)).toEqual({ x, y: 0, w: 83, h: 180 });
  });
});

describe('photoName', () => {
  it('has the local date and time', () => {
    expect(photoName(new Date(2027, 0, 31, 9, 5))).toBe('pixel-lofi-2027-01-31-0905.png');
  });
});

import type { Track } from '../audio/tracks';
import type { PlaceKey } from '../scenes/WalkScene';
import type { Point } from '../world/geometry';

/** Somebody left it lying about. It holds a track that is not on the player yet. */
export interface Tape {
  id: string;
  place: PlaceKey;
  /** What people say about where it is. */
  where: string;
  /** The middle of its lower edge, on the floor. */
  at: Point;
  colors: { label: string; shell: string };
  track: Track;
}

/** In the order they turn up. The market comes last, because it is often closed. */
export const TAPES = [
  {
    id: 'cafe',
    place: 'cafe',
    where: 'phòng trong của quán cà phê',
    at: { x: 508, y: 168 },
    colors: { label: '#f0a050', shell: '#6e4a5a' },
    track: {
      title: 'Bàn cạnh cửa sổ',
      groove: 'bossa',
      bpm: 78,
      chords: [
        { bass: 38, notes: [54, 57, 61, 64] }, // Dmaj9
        { bass: 35, notes: [57, 61, 62, 66] }, // Bm9
        { bass: 40, notes: [55, 59, 62, 66] }, // Em9
        { bass: 45, notes: [55, 59, 61, 66] }, // A13
      ],
      scale: [66, 69, 71, 74, 76, 78],
      seed: 113,
    },
  },
  {
    id: 'books',
    place: 'books',
    where: 'hiệu sách',
    at: { x: 158, y: 158 },
    colors: { label: '#8fc9a0', shell: '#4a5a6e' },
    track: {
      title: 'Trang sách cũ',
      groove: 'soft',
      lead: 'bell',
      bpm: 68,
      chords: [
        { bass: 40, notes: [56, 59, 63, 66] }, // Emaj9
        { bass: 37, notes: [56, 59, 63, 64] }, // C#m9
        { bass: 42, notes: [57, 61, 64, 68] }, // F#m9
        { bass: 47, notes: [57, 59, 64, 68] }, // B13sus4
      ],
      scale: [71, 73, 76, 78, 80, 83],
      seed: 131,
    },
  },
  {
    id: 'river',
    place: 'street',
    where: 'bờ sông, cuối con phố',
    at: { x: 1052, y: 126 },
    colors: { label: '#7fc4e8', shell: '#3f5a8a' },
    track: {
      title: 'Gió bờ sông',
      groove: 'bossa',
      lead: 'flute',
      bpm: 72,
      chords: [
        { bass: 39, notes: [55, 58, 62, 65] }, // Ebmaj9
        { bass: 36, notes: [58, 62, 63, 67] }, // Cm9
        { bass: 41, notes: [56, 60, 63, 67] }, // Fm9
        { bass: 46, notes: [56, 60, 62, 67] }, // Bb13
      ],
      scale: [70, 72, 75, 77, 79, 82],
      seed: 149,
    },
  },
  {
    id: 'roof',
    place: 'roof',
    where: 'sân thượng nhà bạn',
    at: { x: 122, y: 166 },
    colors: { label: '#ffe27a', shell: '#4a4484' },
    track: {
      title: 'Mái nhà đầy sao',
      groove: 'pad',
      lead: 'bell',
      bpm: 62,
      chords: [
        { bass: 37, notes: [53, 56, 60, 63] }, // Dbmaj9
        { bass: 46, notes: [56, 60, 61, 65] }, // Bbm9
        { bass: 42, notes: [58, 61, 65, 68] }, // Gbmaj9
        { bass: 44, notes: [54, 58, 61, 63] }, // Ab9sus4
      ],
      scale: [73, 75, 77, 80, 82, 85],
      seed: 167,
    },
  },
  {
    id: 'pho',
    place: 'pho',
    where: 'tiệm phở',
    at: { x: 140, y: 150 },
    colors: { label: '#ee8a72', shell: '#7a3f3f' },
    track: {
      title: 'Nồi nước lèo',
      groove: 'steady',
      bpm: 86,
      chords: [
        { bass: 43, notes: [58, 62, 65, 69] }, // Gm9
        { bass: 36, notes: [58, 62, 64, 69] }, // C13
        { bass: 41, notes: [57, 60, 64, 67] }, // Fmaj9
        { bass: 38, notes: [53, 57, 60, 64] }, // Dm9
      ],
      scale: [69, 72, 74, 77, 79, 81],
      seed: 181,
    },
  },
  {
    id: 'office',
    place: 'office',
    where: 'công ty',
    at: { x: 600, y: 160 },
    colors: { label: '#c9c2f0', shell: '#4c4c6a' },
    track: {
      title: 'Đèn văn phòng',
      groove: 'halftime',
      bpm: 82,
      chords: [
        { bass: 36, notes: [58, 62, 63, 67] }, // Cm9
        { bass: 44, notes: [60, 63, 67, 70] }, // Abmaj9
        { bass: 39, notes: [55, 58, 62, 65] }, // Ebmaj9
        { bass: 46, notes: [56, 60, 62, 65] }, // Bb9
      ],
      scale: [67, 70, 72, 75, 77, 79],
      seed: 199,
    },
  },
  {
    id: 'train',
    place: 'train',
    where: 'tàu đêm',
    at: { x: 30, y: 164 },
    colors: { label: '#f7d38a', shell: '#2f6a6a' },
    track: {
      title: 'Ga Cát Vàng',
      groove: 'halftime',
      lead: 'flute',
      bpm: 76,
      chords: [
        { bass: 45, notes: [56, 59, 61, 64] }, // Amaj9
        { bass: 42, notes: [57, 61, 64, 68] }, // F#m9
        { bass: 38, notes: [54, 57, 61, 64] }, // Dmaj9
        { bass: 40, notes: [57, 59, 62, 66] }, // E9sus4
      ],
      scale: [69, 71, 73, 76, 78, 81],
      seed: 223,
    },
  },
  {
    id: 'market',
    place: 'market',
    where: 'chợ đêm, mở tối thứ bảy và chủ nhật',
    at: { x: 560, y: 168 },
    colors: { label: '#ffcf6a', shell: '#a83440' },
    track: {
      title: 'Đèn lồng đỏ',
      groove: 'steady',
      lead: 'bell',
      bpm: 92,
      chords: [
        { bass: 43, notes: [57, 59, 62, 64] }, // G6/9
        { bass: 40, notes: [55, 59, 62, 66] }, // Em9
        { bass: 45, notes: [55, 59, 60, 64] }, // Am9
        { bass: 38, notes: [55, 57, 60, 64] }, // D9sus4
      ],
      scale: [67, 69, 71, 74, 76, 79],
      seed: 241,
    },
  },
] as const satisfies readonly Tape[];
export type TapeId = (typeof TAPES)[number]['id'];
export type TapeKind = Tape & { id: TapeId };

/** One sung-like "word" of a voice without real speech. Times in seconds. */
export interface Syllable {
  at: number;
  length: number;
  /** Pitch at the beginning and the end, as a factor. */
  from: number;
  to: number;
  /** The two resonances that make a vowel, in Hz. */
  formants: readonly [number, number];
}

const SYLLABLE = 0.17;
const GAP = 0.03;
const COMMA = 0.16;
const STOP = 0.34;

interface Tone {
  from: number;
  to: number;
  length?: number;
}
/** The melody of the Vietnamese tones, by their combining mark. */
const TONES: Record<string, Tone> = {
  '\u0301': { from: 1.06, to: 1.34 }, // sắc
  '\u0300': { from: 0.96, to: 0.82 }, // huyền
  '\u0309': { from: 0.84, to: 0.98 }, // hỏi
  '\u0303': { from: 0.98, to: 1.3 }, // ngã
  '\u0323': { from: 0.92, to: 0.74, length: 0.7 }, // nặng
};
const LEVEL: Tone = { from: 1.06, to: 1.04 };

const VOWELS: Record<string, readonly [number, number]> = {
  a: [850, 1400],
  'a\u0306': [800, 1550],
  'a\u0302': [600, 1250],
  e: [650, 1900],
  'e\u0302': [450, 2200],
  i: [320, 2500],
  y: [320, 2500],
  o: [620, 950],
  'o\u0302': [460, 850],
  'o\u031b': [550, 1350],
  u: [340, 800],
  'u\u031b': [360, 1450],
};
const NEUTRAL = VOWELS['o\u031b']!;

/** Vietnamese words have one syllable each, so a text turns into speech-like sounds word by word. */
export function syllables(text: string): Syllable[] {
  let at = 0;
  return text.split(/\s+/).flatMap((word) => {
    const letters = word.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
    if (!letters) return [];
    const { from, to, length = 1 } = TONES[letters.match(/[\u0300\u0301\u0303\u0309\u0323]/)?.[0] ?? ''] ?? LEVEL;
    // The tone mark may stand between a vowel and its hat.
    const vowels = letters.replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').match(/[aeiouy][\u0302\u0306\u031b]?/g) ?? [];
    const core = vowels.find((vowel) => vowel.length > 1) ?? vowels[0];
    const syllable = { at, length: SYLLABLE * length, from, to, formants: VOWELS[core ?? ''] ?? NEUTRAL };
    at += SYLLABLE + GAP + (/[.!?…]/.test(word) ? STOP : /[,:;]/.test(word) ? COMMA : 0);
    return [syllable];
  });
}

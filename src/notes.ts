// The notes the flute can play, their frequencies, and the Boehm-system fingering for each: which keys to hold.

export type FluteKey = 'vent' | 'L1' | 'L2' | 'L3' | 'R4' | 'R5' | 'R6' | 'Csharp' | 'C' | 'B';

export interface Note {
  name: string; // 'C4', 'F#4', ...
  freq: number;
  keys: FluteKey[]; // the flute keys to hold for this note
}

// Semitones from A4, per pitch letter.
const SEMITONES: Record<string, number> = {
  C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2,
};

export const frequency = (name: string): number => {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  if (m === null) throw new Error(`Bad note name: ${name}`);
  const semi = SEMITONES[m[1] as string] as number;
  const octave = Number(m[2]);
  return 440 * 2 ** ((semi + 12 * (octave - 4)) / 12);
};

// Boehm fingering, simplified and made consistent: the six main tone holes (1-3 left hand, 4-6 right hand)
// close from the top down, the left thumb's octave vent lifts the note an octave, and the side keys
// (C sharp, C, B) add the chromatic notes and the ends of the scale.
const ALL = ['L1', 'L2', 'L3', 'R4', 'R5', 'R6'] as const;
const FINGERINGS: Record<string, FluteKey[]> = {
  C4: [...ALL, 'C'],
  'C#4': [...ALL, 'Csharp'],
  D4: [...ALL],
  'D#4': [...ALL.slice(0, 5), 'Csharp'],
  E4: [...ALL.slice(0, 5)],
  F4: [...ALL.slice(0, 4)],
  'F#4': [...ALL.slice(0, 3)],
  G4: [...ALL.slice(0, 2)],
  'G#4': [...ALL.slice(0, 2), 'Csharp'],
  A4: ['L1'],
  'A#4': ['L1', 'Csharp'],
  B4: ['B'],
  C5: ['vent', ...ALL],
  D5: ['vent', ...ALL.slice(0, 5)],
  E5: ['vent', ...ALL.slice(0, 4)],
  F5: ['vent', ...ALL.slice(0, 3)],
  G5: ['vent', ...ALL.slice(0, 2)],
  A5: ['vent', 'L1'],
  B5: ['vent', 'B'],
};

export const NOTES: Note[] = Object.entries(FINGERINGS).map(([name, keys]) => ({
  name,
  keys,
  freq: frequency(name),
}));

export const NOTE_BY_NAME: ReadonlyMap<string, Note> = new Map(NOTES.map((n) => [n.name, n]));

// The keyboard: Z-M is the first octave, Q-U the second, the number row plays the sharps.
export const KEY_MAP: Readonly<Record<string, string>> = {
  z: 'C4', x: 'D4', c: 'E4', v: 'F4', b: 'G4', n: 'A4', m: 'B4',
  q: 'C5', w: 'D5', e: 'E5', r: 'F5', t: 'G5', y: 'A5', u: 'B5',
  '2': 'C#4', '3': 'D#4', '5': 'F#4', '6': 'G#4', '7': 'A#4',
};

export const KEY_LABEL: Record<FluteKey, string> = {
  vent: 'thumb', L1: '1', L2: '2', L3: '3', R4: '4', R5: '5', R6: '6',
  Csharp: 'C♯ key', C: 'C key', B: 'B key',
};

export const pretty = (name: string): string => name.replace('#', '♯');
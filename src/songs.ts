// Three basic tunes to play along with. Beats are in quarter notes.

export interface SongNote {
  note: string;
  beats: number;
}

export interface Song {
  id: string;
  title: string;
  composer: string;
  notes: SongNote[];
}

const n = (note: string, beats: number): SongNote => ({ note, beats });

export const SONGS: Song[] = [
  {
    id: 'ode',
    title: 'Ode to Joy',
    composer: 'Beethoven',
    notes: [
      n('E4', 1), n('E4', 1), n('F4', 1), n('G4', 1),
      n('G4', 1), n('F4', 1), n('E4', 1), n('D4', 1),
      n('C4', 1), n('C4', 1), n('D4', 1), n('E4', 1),
      n('E4', 1.5), n('D4', 0.5), n('D4', 2),
      n('E4', 1), n('E4', 1), n('F4', 1), n('G4', 1),
      n('G4', 1), n('F4', 1), n('E4', 1), n('D4', 1),
      n('C4', 1), n('C4', 1), n('D4', 1), n('E4', 1),
      n('D4', 1.5), n('C4', 0.5), n('C4', 2),
    ],
  },
  {
    id: 'mary',
    title: 'Mary Had a Little Lamb',
    composer: 'Traditional',
    notes: [
      n('E4', 1), n('D4', 1), n('C4', 1), n('D4', 1),
      n('E4', 1), n('E4', 1), n('E4', 2),
      n('D4', 1), n('D4', 1), n('D4', 2),
      n('E4', 1), n('G4', 1), n('G4', 2),
      n('E4', 1), n('D4', 1), n('C4', 1), n('D4', 1),
      n('E4', 1), n('E4', 1), n('E4', 1), n('E4', 1),
      n('D4', 1), n('D4', 1), n('E4', 1), n('D4', 1),
      n('C4', 4),
    ],
  },
  {
    id: 'twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    composer: 'Traditional',
    notes: [
      n('C4', 1), n('C4', 1), n('G4', 1), n('G4', 1),
      n('A4', 1), n('A4', 1), n('G4', 2),
      n('F4', 1), n('F4', 1), n('E4', 1), n('E4', 1),
      n('D4', 1), n('D4', 1), n('C4', 2),
      n('G4', 1), n('G4', 1), n('F4', 1), n('F4', 1),
      n('E4', 1), n('E4', 1), n('D4', 2),
      n('G4', 1), n('G4', 1), n('F4', 1), n('F4', 1),
      n('E4', 1), n('E4', 1), n('D4', 2),
      n('A4', 1), n('A4', 1), n('G4', 1), n('G4', 1),
      n('F4', 1), n('F4', 1), n('E4', 1), n('E4', 1),
      n('D4', 1), n('D4', 1), n('C4', 2),
    ],
  },
];
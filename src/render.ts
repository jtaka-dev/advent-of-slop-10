// Drawing: the flute with its keys, and the sheet music for a song.

import type { FluteKey } from './notes';
import type { Song, SongNote } from './songs';

const NS = 'http://www.w3.org/2000/svg';

const svgEl = (tag: string, attrs: Record<string, string | number> = {}): SVGElement => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};

const text = (content: string, attrs: Record<string, string | number> = {}): SVGElement => {
  const el = svgEl('text', attrs);
  el.textContent = content;
  return el;
};

// ---------------------------------------------------------------------------
// The flute, seen from the player's side: headjoint at the left, foot at the right.

export interface FluteHandle {
  el: SVGSVGElement;
  setPressed(keys: ReadonlySet<FluteKey>): void;
}

const MAIN_KEYS: { id: FluteKey; x: number; num: string }[] = [
  { id: 'L1', x: 350, num: '1' },
  { id: 'L2', x: 395, num: '2' },
  { id: 'L3', x: 440, num: '3' },
  { id: 'R4', x: 500, num: '4' },
  { id: 'R5', x: 545, num: '5' },
  { id: 'R6', x: 590, num: '6' },
];

const SIDE_KEYS: { id: FluteKey; x: number; y: number; label: string; rodTo: number }[] = [
  { id: 'vent', x: 197, y: 62, label: 'thumb', rodTo: 96 },
  { id: 'C', x: 251, y: 62, label: 'C', rodTo: 96 },
  { id: 'Csharp', x: 293, y: 62, label: 'C♯', rodTo: 96 },
  { id: 'B', x: 660, y: 152, label: 'B', rodTo: 138 },
];

export const buildFlute = (): FluteHandle => {
  const svg = svgEl('svg', {
    viewBox: '0 0 920 220',
    role: 'img',
    'aria-label': 'A concert flute; the keys to hold light up',
  }) as unknown as SVGSVGElement;

  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', { id: 'silver', x1: 0, y1: 0, x2: 0, y2: 1 });
  grad.append(
    svgEl('stop', { offset: '0%', 'stop-color': '#e9eef2' }),
    svgEl('stop', { offset: '45%', 'stop-color': '#b6c1cb' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#78848f' }),
  );
  defs.append(grad);
  svg.append(defs);

  // Tube, headjoint tint, lip plate, foot cap.
  svg.append(svgEl('rect', { x: 70, y: 96, width: 780, height: 42, rx: 21, class: 'tube' }));
  svg.append(svgEl('rect', { x: 70, y: 96, width: 150, height: 42, rx: 21, class: 'tube-head' }));
  svg.append(svgEl('ellipse', { cx: 118, cy: 117, rx: 30, ry: 14, class: 'lip' }));
  svg.append(svgEl('ellipse', { cx: 118, cy: 117, rx: 13, ry: 5.5, class: 'lip-hole' }));
  svg.append(svgEl('rect', { x: 850, y: 102, width: 16, height: 30, rx: 7, class: 'cap' }));

  // Side keys: a pad with a rod down to the tube.
  for (const k of SIDE_KEYS) {
    const g = svgEl('g', { 'data-key': k.id, class: 'key' });
    const rodTop = k.y < 96 ? k.y + 16 : 138;
    const rodBottom = k.y < 96 ? 96 : k.y;
    g.append(svgEl('line', { x1: k.x, y1: rodTop, x2: k.x, y2: rodBottom, class: 'rod' }));
    g.append(svgEl('rect', { x: k.x - 16, y: k.y, width: 32, height: 16, rx: 8, class: 'key-pad' }));
    g.append(text(k.label, { x: k.x, y: k.y < 96 ? k.y - 8 : k.y + 32, class: 'keylab' }));
    svg.append(g);
  }

  // The six main keys on the tube.
  for (const k of MAIN_KEYS) {
    const g = svgEl('g', { 'data-key': k.id, class: 'key' });
    g.append(svgEl('circle', { cx: k.x, cy: 117, r: 18, class: 'key-ring' }));
    g.append(svgEl('circle', { cx: k.x, cy: 117, r: 12, class: 'key-pad' }));
    g.append(text(k.num, { x: k.x, y: 170, class: 'keylab' }));
    svg.append(g);
  }
  svg.append(text('left hand', { x: 395, y: 196, class: 'handlab' }));
  svg.append(text('right hand', { x: 545, y: 196, class: 'handlab' }));

  return {
    el: svg,
    setPressed(keys: ReadonlySet<FluteKey>): void {
      for (const g of svg.querySelectorAll<SVGElement>('[data-key]')) {
        const id = g.getAttribute('data-key') as FluteKey;
        g.classList.toggle('on', keys.has(id));
      }
    },
  };
};

// ---------------------------------------------------------------------------
// The sheet music: one staff per system of up to 16 beats, notes placed by pitch.

export interface ScoreHandle {
  el: SVGSVGElement;
  setCurrent(i: number | null): void;
  markDone(i: number): void;
  flashWrong(i: number): void;
}

const LETTER_STEP: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const BEAT_PX = 28;
const SYSTEM_BEATS = 16;
const SYSTEM_GAP = 130;

// Diatonic step of a note name; E4 (the bottom line) is step 30.
const stepOf = (name: string): number => {
  const letter = name.charAt(0);
  const octave = Number(name.charAt(name.length - 1));
  return octave * 7 + (LETTER_STEP[letter] as number);
};

const E4_STEP = 30;
const E4_Y = 89;

export const buildScore = (song: Song): ScoreHandle => {
  const groups: SongNote[][] = [];
  let current: SongNote[] = [];
  let beats = 0;
  for (const note of song.notes) {
    if (beats > 0 && beats + note.beats > SYSTEM_BEATS) {
      groups.push(current);
      current = [];
      beats = 0;
    }
    current.push(note);
    beats += note.beats;
  }
  if (current.length > 0) groups.push(current);

  const width = Math.max(...groups.map((g) => 84 + g.reduce((s, n) => s + n.beats, 0) * BEAT_PX + 40));
  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${(groups.length - 1) * SYSTEM_GAP + 125}`,
    role: 'img',
    'aria-label': `Sheet music for ${song.title}`,
  }) as unknown as SVGSVGElement;

  const noteEls: SVGGElement[] = [];
  let index = 0;

  groups.forEach((group, gi) => {
    const off = gi * SYSTEM_GAP;
    const isLast = gi === groups.length - 1;
    for (let i = 0; i < 5; i++) {
      svg.append(svgEl('line', { x1: 8, y1: 25 + off + i * 16, x2: width - 8, y2: 25 + off + i * 16, class: 'staff' }));
    }
    svg.append(text('\u{1D11E}', { x: 16, y: 104 + off, class: 'clef' }));

    let x = 84;
    let systemBeats = 0;
    const endX = 84 + group.reduce((s, n) => s + n.beats, 0) * BEAT_PX;

    for (const note of group) {
      const cx = x + (note.beats * BEAT_PX) / 2;
      const step = stepOf(note.note);
      const y = E4_Y - 8 * (step - E4_STEP) + off;
      const g = svgEl('g', { class: 'note' }) as unknown as SVGGElement;

      if (note.note.includes('#')) {
        g.append(text('♯', { x: cx - 23, y: y + 5, class: 'acc' }));
      }
      if (y - off >= 104.5) {
        g.append(svgEl('line', { x1: cx - 11, y1: y, x2: cx + 11, y2: y, class: 'ledger' }));
      }
      const stemUp = step < 34;
      const stemX = stemUp ? cx + 7 : cx - 7;
      const stemY = stemUp ? y - 2 : y + 2;
      g.append(svgEl('line', { x1: stemX, y1: stemY, x2: stemX, y2: stemY + (stemUp ? -48 : 48), class: 'stem' }));
      g.append(svgEl('ellipse', {
        cx, cy: y, rx: 7.5, ry: 5.5, class: 'head', transform: `rotate(-18 ${cx} ${y})`,
      }));
      g.setAttribute('data-i', String(index));
      noteEls.push(g);
      svg.append(g);

      x += note.beats * BEAT_PX;
      systemBeats += note.beats;
      if (systemBeats >= 3.999) {
        if (!(isLast && x >= endX - 1)) {
          svg.append(svgEl('line', { x1: x, y1: 25 + off, x2: x, y2: 89 + off, class: 'bar' }));
        }
        systemBeats = 0;
      }
      index += 1;
    }

    if (isLast) {
      svg.append(svgEl('line', { x1: endX, y1: 25 + off, x2: endX, y2: 89 + off, class: 'bar' }));
      svg.append(svgEl('line', { x1: endX + 6, y1: 25 + off, x2: endX + 6, y2: 89 + off, class: 'bar bar-end' }));
    }
  });

  let wrongTimer: number | null = null;

  return {
    el: svg,
    setCurrent(i: number | null): void {
      noteEls.forEach((el, j) => el.classList.toggle('current', j === i));
    },
    markDone(i: number): void {
      noteEls[i]?.classList.add('done');
    },
    flashWrong(i: number): void {
      const el = noteEls[i];
      if (el === undefined) return;
      el.classList.add('wrong');
      if (wrongTimer !== null) window.clearTimeout(wrongTimer);
      wrongTimer = window.setTimeout(() => el.classList.remove('wrong'), 500);
    },
  };
};
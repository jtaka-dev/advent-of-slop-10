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
  { id: 'L1', x: 330, num: '1' },
  { id: 'L2', x: 378, num: '2' },
  { id: 'L3', x: 426, num: '3' },
  { id: 'R4', x: 486, num: '4' },
  { id: 'R5', x: 534, num: '5' },
  { id: 'R6', x: 582, num: '6' },
];

// Side keys: cups above the tube, except the B key under it. At rest they hover off the tube.
const SIDE_KEYS: { id: FluteKey; x: number; label: string; below: boolean }[] = [
  { id: 'vent', x: 197, label: 'thumb', below: false },
  { id: 'C', x: 251, label: 'C', below: false },
  { id: 'Csharp', x: 293, label: 'C♯', below: false },
  { id: 'B', x: 660, label: 'B', below: true },
];

const TUBE_Y = 116; // tube centreline: tone holes and main keys sit on it.

export const buildFlute = (): FluteHandle => {
  const svg = svgEl('svg', {
    viewBox: '0 0 920 232',
    role: 'img',
    'aria-label': 'A concert flute seen from the key side: open keys show their tone hole, held keys close it and glow',
  }) as unknown as SVGSVGElement;

  const defs = svgEl('defs');
  const lin = (id: string, stops: [string, string][]): SVGElement => {
    const g = svgEl('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
    for (const [offset, color] of stops) g.append(svgEl('stop', { offset, 'stop-color': color }));
    return g;
  };
  defs.append(
    lin('silver', [
      ['0%', '#f7fafc'], ['16%', '#e2e9ed'], ['42%', '#c2ccd4'],
      ['68%', '#97a3ad'], ['88%', '#79858f'], ['100%', '#66717b'],
    ]),
    lin('tenon', [
      ['0%', '#cfd8de'], ['45%', '#9aa6b0'], ['100%', '#6d7883'],
    ]),
    lin('cup', [
      ['0%', '#eef2f5'], ['40%', '#cfd8de'], ['75%', '#a7b2bc'], ['100%', '#8b96a0'],
    ]),
  );
  const holeGrad = svgEl('radialGradient', { id: 'hole', cx: '50%', cy: '45%', r: '65%' });
  holeGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': '#0a0e12' }),
    svgEl('stop', { offset: '70%', 'stop-color': '#161d24' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#2a343d' }),
  );
  const padGrad = svgEl('radialGradient', { id: 'pad', cx: '38%', cy: '32%', r: '80%' });
  padGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': '#e6ebef' }),
    svgEl('stop', { offset: '60%', 'stop-color': '#bfc9d1' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#98a3ad' }),
  );
  defs.append(holeGrad, padGrad);
  svg.append(defs);

  // The shadow the instrument casts.
  svg.append(svgEl('ellipse', { cx: 470, cy: 214, rx: 392, ry: 9, class: 'ground' }));
  svg.append(svgEl('ellipse', { cx: 470, cy: 213, rx: 356, ry: 5.5, class: 'ground core' }));

  // Tube: crown, head joint, tenon rings, body, foot.
  svg.append(svgEl('rect', { x: 60, y: 92, width: 800, height: 48, rx: 24, class: 'tube' }));
  svg.append(svgEl('rect', { x: 84, y: 99, width: 752, height: 7, rx: 3.5, class: 'shine' }));
  svg.append(svgEl('rect', { x: 84, y: 126, width: 752, height: 8, rx: 4, class: 'shade' }));
  svg.append(svgEl('rect', { x: 40, y: 98, width: 26, height: 36, rx: 9, class: 'tenon' }));
  svg.append(svgEl('rect', { x: 62, y: 94, width: 8, height: 44, rx: 3, class: 'tenon' }));
  svg.append(svgEl('rect', { x: 224, y: 88, width: 14, height: 56, rx: 5, class: 'tenon' }));
  svg.append(svgEl('rect', { x: 748, y: 88, width: 14, height: 56, rx: 5, class: 'tenon' }));
  svg.append(svgEl('rect', { x: 852, y: 96, width: 12, height: 40, rx: 6, class: 'tenon' }));

  // Lip plate and embouchure hole.
  svg.append(svgEl('ellipse', { cx: 128, cy: 116, rx: 36, ry: 17, class: 'lip' }));
  svg.append(svgEl('ellipse', { cx: 136, cy: 116, rx: 16, ry: 7.5, class: 'lip-hole' }));

  // Main keys: a tone hole in the tube, and a cup that seats onto it when held.
  for (const k of MAIN_KEYS) {
    const g = svgEl('g', { 'data-key': k.id, class: 'key' });
    g.append(svgEl('circle', { cx: k.x, cy: TUBE_Y, r: 12.5, class: 'hole' }));
    g.append(svgEl('ellipse', { cx: k.x + 2, cy: TUBE_Y + 9, rx: 14, ry: 4.5, class: 'cupshadow' }));
    const holder = svgEl('g', { transform: `translate(${k.x} ${TUBE_Y})` });
    const cup = svgEl('g', { class: 'cup cup-hole' });
    cup.append(svgEl('circle', { r: 15, class: 'cupbody' }));
    cup.append(svgEl('circle', { r: 10, class: 'cuppad' }));
    cup.append(svgEl('ellipse', { cx: -4.5, cy: -5.5, rx: 6, ry: 3.5, class: 'cupshine' }));
    holder.append(cup);
    g.append(holder);
    g.append(text(k.num, { x: k.x, y: 172, class: 'keylab' }));
    svg.append(g);
  }

  // Side keys: an elongated cup on a short arm reaching to the tube.
  for (const k of SIDE_KEYS) {
    const g = svgEl('g', { 'data-key': k.id, class: 'key' });
    g.append(svgEl('ellipse', { cx: k.x + 1, cy: k.below ? 139 : 93, rx: 8, ry: 2.5, class: 'cupshadow' }));
    const holder = svgEl('g', { transform: `translate(${k.x} ${k.below ? 152 : 62})` });
    const cup = svgEl('g', { class: `cup ${k.below ? 'cup-down' : 'cup-up'}` });
    cup.append(svgEl('rect', { x: -3, y: k.below ? -24 : 8, width: 6, height: 24, rx: 2.5, class: 'arm' }));
    cup.append(svgEl('rect', { x: -17, y: -8, width: 34, height: 16, rx: 8, class: 'cupbody' }));
    cup.append(svgEl('rect', { x: -12, y: -4.5, width: 24, height: 9, rx: 4.5, class: 'cuppad' }));
    cup.append(svgEl('ellipse', { cx: -6, cy: -3, rx: 7, ry: 2.5, class: 'cupshine' }));
    holder.append(cup);
    g.append(holder);
    g.append(text(k.label, { x: k.x, y: k.below ? 186 : 40, class: 'keylab' }));
    svg.append(g);
  }

  svg.append(text('left hand', { x: 378, y: 200, class: 'handlab' }));
  svg.append(text('right hand', { x: 534, y: 200, class: 'handlab' }));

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
// The page: song choice, sheet music, the flute diagram, and the keyboard.

import './style.css';
import { KEY_MAP, KEY_LABEL, NOTE_BY_NAME, pretty, type FluteKey, type Note } from './notes';
import { SONGS, type Song } from './songs';
import { play, type Voice } from './audio';
import { buildFlute, buildScore, type ScoreHandle } from './render';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <div class="page">
    <h1>Concert flute</h1>
    <p class="tag">Play the flute with your keyboard, or pick a song and play along. The diagram shows which
      flute keys to hold for each note.</p>
    <nav class="songs" id="songs" aria-label="Songs"></nav>
    <section class="stage" id="stage" hidden>
      <div class="songbar">
        <div><strong id="song-title"></strong> <span id="song-composer" class="muted"></span></div>
        <div class="songbtns">
          <button type="button" id="listen">Listen</button>
          <button type="button" id="again" hidden>Play again</button>
        </div>
      </div>
      <p class="status" id="status" role="status"></p>
      <p class="now" id="now"></p>
      <div id="score"></div>
    </section>
    <section id="flutebox" aria-label="Flute keys"></section>
    <section class="keys" id="keys" aria-label="Keyboard"></section>
    <p class="hint"><kbd>Z</kbd> to <kbd>M</kbd> is the first octave, <kbd>Q</kbd> to <kbd>U</kbd> the second.
      The number row plays the sharps. Hold several notes at once for chords, or just noodle.</p>
  </div>`;

const byId = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`Missing #${id}`);
  return el as T;
};

const songsNav = byId('songs');
const stage = byId('stage');
const scoreBox = byId('score');
const statusEl = byId('status');
const nowEl = byId('now');
const againBtn = byId<HTMLButtonElement>('again');
const listenBtn = byId<HTMLButtonElement>('listen');

type Mode = { kind: 'free' } | { kind: 'song'; song: Song; idx: number };
let mode: Mode = { kind: 'free' };
let score: ScoreHandle | null = null;
let listening = false;
let listenTimers: number[] = [];
const active = new Map<string, Voice>();

const flute = buildFlute();
byId('flutebox').append(flute.el);

// ---------------------------------------------------------------------------
// Song buttons.

const navButtons: HTMLButtonElement[] = [];

const freeBtn = document.createElement('button');
freeBtn.type = 'button';
freeBtn.textContent = 'Free play';
freeBtn.addEventListener('click', () => selectSong(null));
songsNav.append(freeBtn);
navButtons.push(freeBtn);

for (const song of SONGS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = song.title;
  b.addEventListener('click', () => selectSong(song));
  songsNav.append(b);
  navButtons.push(b);
}

const setNav = (activeId: string | null): void => {
  navButtons.forEach((b, i) => {
    const id = i === 0 ? 'free' : SONGS[i - 1]?.id;
    b.setAttribute('aria-pressed', String(id === activeId));
  });
};

// ---------------------------------------------------------------------------
// Keyboard pads.

const ROWS: string[][] = [
  ['2', '3', '5', '6', '7'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const pads = new Map<string, HTMLElement>();
const keysBox = byId('keys');
for (const row of ROWS) {
  const div = document.createElement('div');
  div.className = 'row';
  for (const key of row) {
    const name = KEY_MAP[key] as string;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pad';
    b.innerHTML = `<span class="k">${key.toUpperCase()}</span><span class="n">${pretty(name)}</span>`;
    b.setAttribute('aria-label', `Play ${pretty(name)}`);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press(name);
    });
    b.addEventListener('pointerup', () => release(name));
    b.addEventListener('pointercancel', () => release(name));
    // Keyboard activation of a pad (Enter or Space) plays a short note.
    b.addEventListener('click', (e) => {
      if (e.detail !== 0) return;
      press(name);
      window.setTimeout(() => release(name), 250);
    });
    pads.set(name, b);
    div.append(b);
  }
  keysBox.append(div);
}

// ---------------------------------------------------------------------------
// Playing.

const setStatus = (s: string): void => {
  statusEl.textContent = s;
};

const updateFlute = (): void => {
  const keys = new Set<FluteKey>();
  for (const name of active.keys()) {
    const note = NOTE_BY_NAME.get(name);
    if (note !== undefined) for (const k of note.keys) keys.add(k);
  }
  flute.setPressed(keys);
};

const updateNow = (): void => {
  if (mode.kind === 'free') {
    const names = [...active.keys()];
    nowEl.textContent = names.length > 0
      ? `Playing ${names.map(pretty).join(' + ')}.`
      : 'Free play: press a key, or pick a song above.';
    return;
  }
  const expected = mode.song.notes[mode.idx];
  if (expected === undefined) {
    nowEl.textContent = '';
    return;
  }
  const fingering = NOTE_BY_NAME.get(expected.note)?.keys ?? [];
  nowEl.textContent = `Next: ${pretty(expected.note)} — hold ${fingering.map((k) => KEY_LABEL[k]).join(' + ')}.`;
};

const press = (name: string): void => {
  const note = NOTE_BY_NAME.get(name);
  if (note === undefined || listening) return;
  active.get(name)?.stop();
  active.set(name, play(note));
  pads.get(name)?.classList.add('on');
  updateFlute();
  if (mode.kind === 'song') songHit(name);
  updateNow();
};

const release = (name: string): void => {
  active.get(name)?.stop();
  active.delete(name);
  pads.get(name)?.classList.remove('on');
  updateFlute();
  updateNow();
};

const songHit = (name: string): void => {
  if (mode.kind !== 'song' || score === null) return;
  const expected = mode.song.notes[mode.idx];
  if (expected === undefined) return;
  if (name === expected.note) {
    score.markDone(mode.idx);
    mode.idx += 1;
    if (mode.idx >= mode.song.notes.length) finishSong();
    else score.setCurrent(mode.idx);
    updateNow();
  } else {
    score.flashWrong(mode.idx);
    setStatus(`That was ${pretty(name)} — the sheet wants ${pretty(expected.note)}.`);
  }
};

// ---------------------------------------------------------------------------
// Songs: choosing, listening, finishing.

const cancelListen = (): void => {
  for (const t of listenTimers) window.clearTimeout(t);
  listenTimers = [];
  listening = false;
  document.body.classList.remove('listening');
  listenBtn.textContent = 'Listen';
};

const resetSong = (song: Song, message: string): void => {
  score = buildScore(song);
  scoreBox.replaceChildren(score.el);
  againBtn.hidden = true;
  mode = { kind: 'song', song, idx: 0 };
  score.setCurrent(0);
  setStatus(message);
  updateNow();
};

const finishSong = (): void => {
  cancelListen();
  score?.setCurrent(null);
  againBtn.hidden = false;
  setStatus('You played it! Press Play again, or pick another song.');
  updateNow();
};

const selectSong = (song: Song | null): void => {
  cancelListen();
  if (song === null) {
    mode = { kind: 'free' };
    score = null;
    scoreBox.replaceChildren();
    stage.hidden = true;
    setNav('free');
    updateNow();
    return;
  }
  stage.hidden = false;
  byId('song-title').textContent = song.title;
  byId('song-composer').textContent = song.composer;
  setNav(song.id);
  resetSong(song, `Play along: press the keys for the highlighted note, one at a time.`);
};

const listen = (): void => {
  if (mode.kind !== 'song' || listening) return;
  cancelListen();
  resetSong(mode.song, 'Listening…');
  listening = true;
  document.body.classList.add('listening');
  listenBtn.textContent = 'Stop';
  const beat = 60 / 104;
  let t = 300;
  const song = mode.song;
  song.notes.forEach((note, i) => {
    listenTimers.push(window.setTimeout(() => {
      score?.setCurrent(i);
      score?.markDone(i);
      const v = play(NOTE_BY_NAME.get(note.note) as Note);
      listenTimers.push(window.setTimeout(() => v.stop(), note.beats * beat * 920));
    }, t));
    t += note.beats * beat * 1000;
  });
  listenTimers.push(window.setTimeout(() => {
    cancelListen();
    resetSong(song, 'Your turn — play along!');
  }, t + 400));
};

listenBtn.addEventListener('click', () => {
  if (listening) {
    cancelListen();
    if (mode.kind === 'song') resetSong(mode.song, 'Your turn — play along!');
  } else {
    listen();
  }
});

againBtn.addEventListener('click', () => {
  if (mode.kind === 'song') resetSong(mode.song, 'Play along: press the keys for the highlighted note.');
});

// ---------------------------------------------------------------------------
// Keyboard input.

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const name = KEY_MAP[e.key.toLowerCase()];
  if (name === undefined) return;
  e.preventDefault();
  press(name);
});

document.addEventListener('keyup', (e) => {
  const name = KEY_MAP[e.key.toLowerCase()];
  if (name !== undefined) release(name);
});

window.addEventListener('blur', () => {
  for (const name of [...active.keys()]) release(name);
});

selectSong(null);
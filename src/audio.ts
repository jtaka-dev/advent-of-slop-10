// A breathy flute voice built from the Web Audio API: a sine fundamental with a little octave harmonic,
// filtered noise for breath, and a vibrato that fades in. Held notes are stopped with a short release.

import type { Note } from './notes';

export interface Voice {
  stop: () => void;
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

// Building the graph can fail in environments without a working audio stack; the game then plays silently
// rather than breaking.
let broken = false;

const ensure = (): { ctx: AudioContext; master: GainNode } | null => {
  if (ctx === null && !broken) {
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.8;
      // A faint feedback delay gives the room a little air.
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.17;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.2;
      const wet = ctx.createGain();
      wet.gain.value = 0.12;
      master.connect(ctx.destination);
      master.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      broken = true;
    }
  }
  if (ctx === null) return null;
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, master: master as GainNode };
};

const SILENT: Voice = { stop: () => {} };

export const play = (note: Note): Voice => {
  const sound = ensure();
  if (sound === null) return SILENT;
  const { ctx: ac, master: out0 } = sound;
  const t = ac.currentTime;

  const out = ac.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.5, t + 0.05);
  out.connect(out0);

  const fundamental = ac.createOscillator();
  fundamental.type = 'sine';
  fundamental.frequency.value = note.freq;
  const fundamentalGain = ac.createGain();
  fundamentalGain.gain.value = 1;

  const harmonic = ac.createOscillator();
  harmonic.type = 'sine';
  harmonic.frequency.value = note.freq * 2;
  const harmonicGain = ac.createGain();
  harmonicGain.gain.value = 0.1;

  const breath = ac.createBufferSource();
  breath.buffer = noise;
  breath.loop = true;
  const breathFilter = ac.createBiquadFilter();
  breathFilter.type = 'bandpass';
  breathFilter.frequency.value = Math.min(note.freq * 3, 6000);
  breathFilter.Q.value = 0.8;
  const breathGain = ac.createGain();
  breathGain.gain.value = 0.05;

  // Vibrato, swelling in after the note has spoken.
  const lfo = ac.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 5;
  const lfoDepth = ac.createGain();
  lfoDepth.gain.setValueAtTime(0, t);
  lfoDepth.gain.linearRampToValueAtTime(note.freq * 0.008, t + 0.6);
  lfo.connect(lfoDepth);
  lfoDepth.connect(fundamental.frequency);

  fundamental.connect(fundamentalGain);
  fundamentalGain.connect(out);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(out);
  breath.connect(breathFilter);
  breathFilter.connect(breathGain);
  breathGain.connect(out);

  fundamental.start(t);
  harmonic.start(t);
  breath.start(t);
  lfo.start(t);

  let stopped = false;
  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      const now = ac.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(out.gain.value, now);
      out.gain.linearRampToValueAtTime(0, now + 0.12);
      const end = now + 0.16;
      fundamental.stop(end);
      harmonic.stop(end);
      breath.stop(end);
      lfo.stop(end);
    },
  };
};
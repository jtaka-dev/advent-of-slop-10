# Concert flute

Play the concert flute with your keyboard. `Z`–`M` covers the first octave, `Q`–`U` the second, and the number row
plays the sharps. Every note shows its fingering on a diagram of the flute: the keys to hold light up.

Three songs come with the page — Ode to Joy, Mary Had a Little Lamb, and Twinkle, Twinkle, Little Star. Pick one and
play along: the sheet music highlights the note to play next and moves on when you play it. A Listen button plays the
tune first if you want to hear it. Or stay in free play and noodle.

The sound is synthesised in the browser with the Web Audio API — a sine tone with a little octave harmonic, filtered
noise for breath, and a vibrato that swells in. There are no audio files.

## Sources

None: all sound is generated in the browser, and the flute and sheet music are drawn as SVG.

## How it was made

Built with omp, an agent running Claude on a local llama.cpp server (`qwen4-35b-a3b`). Token usage is not tracked by
the agent; this page took a handful of edits — a few TypeScript modules for the notes and fingerings, the songs, the
synth, and the drawing, plus the page around them.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```
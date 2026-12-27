/* The accompaniment. */
import { click, pluck } from './audio.js';

const ROOTS = { C: 48, D: 50, E: 52, F: 53, G: 43, A: 45, B: 47 };

/* "Dm" or "G7" as notes: root, fifth, octave, third, and a fifth or seventh on top. */
function chordNotes(name) {
  const [, letter, sign, minor, seventh] = name.match(/^([A-G])([b#]?)(m?)(7?)/);
  const root = ROOTS[letter] + { '': 0, b: -1, '#': 1 }[sign];
  return [root, root + 7, root + 12, root + (minor ? 15 : 16), root + (seventh ? 22 : 19)];
}

/* Each sound is [beat, play(when)]. Chords share their bar when joined with "+". */
export function chords({ chords, beats, pickup, shift }, pulse) {
  return chords.flatMap((bar, i) => {
    const names = bar.split('+'),
      span = beats / names.length,
      step = span / Math.max(1, Math.round(span / pulse));
    return names.flatMap((name, half) => {
      const start = pickup + i * beats + half * span,
        notes = chordNotes(name).map((note) => note + shift),
        sounds = [];
      for (let k = 0; k * step < span - 0.01; k++) {
        const note = notes[k ? [2, 3, 4, 3][(k - 1) % 4] : 0];
        sounds.push([start + k * step, (at) => pluck(note, { at, volume: k ? 0.05 : 0.085 })]);
      }
      return [...sounds, [start, (at) => pluck(notes[3], { at: at + 0.03, volume: 0.045 })]];
    });
  });
}
export function clicks(from, to, pulse, strong) {
  const sounds = [];
  for (let beat = from; beat < to - 0.01; beat += pulse) sounds.push([beat, (at) => click(at, strong)]);
  return sounds;
}

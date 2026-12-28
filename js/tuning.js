/* What the player's own ocarina sounds like. Every ocarina is a little different, and breath bends an
   ocarina a long way: low notes go sharp when blown too hard, and high ones flat when blown too gently.
   So this learns the pitch each note really comes out at, and allows more until it knows. */
import { HIGHEST, LOWEST } from './fingering.js';
import { middle } from './pitch.js';
import { save, saved } from './store.js';

let guess = 0; // the key, until something has been learned

/* Semitones from a C ocarina of the usual size. */
const key = () => saved.key ?? guess;
/* The key that explains a pitch this far from the note. Near a C ocarina of any size, it's that, and the
   breath makes up the rest. */
export function keyFrom(shift) {
  const octaves = 12 * Math.round(shift / 12);
  return Math.abs(shift - octaves) < 1.4 ? octaves : shift;
}
export const guessKey = (semitones) => (guess = semitones);

const learned = () => Object.keys(saved.sounds).map(Number);
const off = (note) => saved.sounds[note] - note - key();
/* How many notes have been learned. */
export const known = () => learned().length;
/* Is that enough that there's no need to tune? */
export const tuned = () => known() > 3;
/* Semitones from a perfectly tuned C ocarina to this one. */
export const tuning = () => key() + (tuned() ? middle(learned().map(off)) : 0);

/* The learned notes on either side of one, or the note itself twice. */
const beside = (note) => [
  learned().findLast((other) => other <= note),
  learned().find((other) => other >= note),
];
/* The pitch to expect for a note. Learned notes say something about the ones near them, too. */
export function expected(note) {
  const [below, above] = beside(note);
  if (below === undefined && above === undefined) return note + key();
  if (below === undefined || above === undefined) {
    const nearby = below ?? above;
    return note + key() + off(nearby) * (tuned() ? 1 : Math.exp(-Math.abs(note - nearby) / 4));
  }
  const between = below === above ? 0 : (note - below) / (above - below);
  return note + key() + off(below) + (off(above) - off(below)) * between;
}

/* The note a pitch is nearest to, when there's nothing else to go by. */
export function nearest(pitch) {
  let best = LOWEST - 5;
  for (let note = best; note <= HIGHEST + 5; note++)
    if (Math.abs(pitch - expected(note)) < Math.abs(pitch - expected(best))) best = note;
  return best;
}

/* Could this pitch be this note? `before` is the note played before it, and the pitch that had. */
export function fits(pitch, note, before) {
  const away = pitch - expected(note);
  if (before?.note === note && note in saved.sounds && Math.abs(pitch - before.pitch) > 0.6) return false;
  if (before && before.note !== note) {
    /* it has to move the right way, and end up nearer to this note than to the last */
    const moved = pitch - before.pitch,
      step = note - before.note;
    if (moved * step <= 0 || Math.abs(moved) < Math.min(0.45, Math.abs(away))) return false;
  }
  /* once the notes around it are known, there's little doubt */
  if (!beside(note).includes(undefined))
    return Math.abs(away) < 0.35 || (Math.abs(away) < 0.8 && nearest(pitch) === note);
  /* until then, the right step counts, even if the breath has drifted */
  if (
    before &&
    before.note !== note &&
    Math.abs(pitch - before.pitch - note + before.note) < 0.4 &&
    Math.abs(away) < 1.4
  )
    return true;
  return away > (note >= 84 ? -1.3 : -0.8) && away < (note < 76 ? 1.2 : 0.8);
}

const agrees = (note, pitch) => (other) =>
  other === note || (pitch - saved.sounds[other]) / (note - other) > 0.35;
/* Remember how a note came out, blending it with the times before. `sure` replaces them, and forgets any
   other note that can't also be right. */
export function learn(note, pitch, sure = false) {
  const others = learned();
  if (sure) for (const other of others) if (!agrees(note, pitch)(other)) delete saved.sounds[other];
  if (!learned().every(agrees(note, pitch))) return;
  saved.key ??= guess;
  const old = saved.sounds[note];
  saved.sounds[note] = sure || old === undefined ? pitch : old + 0.3 * (pitch - old);
  save();
}
export function forget() {
  saved.sounds = {};
  saved.key = null;
  guess = 0;
  save();
}
/* Start again from these notes. `usual` is how far they are from a C ocarina, in semitones. */
export function retune(notes, pitches, usual) {
  forget();
  guessKey(keyFrom(usual));
  notes.forEach((note, i) => learn(note, pitches[i], true));
}

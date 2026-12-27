/* How the player's own ocarina sounds. Every ocarina strays from note to note, and so does every player's
   breath, so each note can be tuned on its own. The ones between are worked out from their neighbours. */
import { HIGHEST, LOWEST } from './fingering.js';
import { save, saved } from './store.js';

const FIRST = LOWEST - 7,
  LAST = HIGHEST + 7;
let pitches; // the pitch each note should sound at, from FIRST to LAST

/* The nearest tuned notes at or below and at or above a note. */
function neighbours(note, except) {
  const tuned = Object.keys(saved.pitches)
    .map(Number)
    .filter((other) => other !== except);
  return [tuned.findLast((other) => other <= note), tuned.find((other) => other >= note)];
}
function estimate(note, except) {
  const [below, above] = neighbours(note, except),
    off = (tuned) => saved.pitches[tuned] - tuned;
  if (below === undefined && above === undefined) return note + (saved.tuning ?? 0);
  if (below === undefined || above === undefined || below === above) return note + off(below ?? above);
  return note + off(below) + ((off(above) - off(below)) * (note - below)) / (above - below);
}
function update() {
  pitches = Array.from({ length: LAST - FIRST + 1 }, (_, i) => estimate(FIRST + i));
}
update();

/* A pitch as a note, with a fraction: 79.5 is halfway between this ocarina's G and G sharp. */
export function noteOf(pitch) {
  const i = pitches.findLastIndex((p) => p <= pitch);
  if (i < 0) return FIRST - (pitches[0] - pitch);
  if (i === pitches.length - 1) return LAST + pitch - pitches[i];
  return FIRST + i + (pitch - pitches[i]) / (pitches[i + 1] - pitches[i]);
}

/* How far a pitch is from where this note should be, going by the other notes, in semitones. */
export const distance = (note, pitch) => pitch - estimate(note, note);

/* Could this pitch be this note? It should be near where the others put it, and between them. */
export function plausible(note, pitch) {
  const [below, above] = [neighbours(note - 1, note)[0], neighbours(note + 1, note)[1]];
  if (below === undefined && above === undefined) return true;
  if (below !== undefined && pitch < saved.pitches[below] + 0.4 * (note - below)) return false;
  if (above !== undefined && pitch > saved.pitches[above] - 0.4 * (above - note)) return false;
  return Math.abs(distance(note, pitch)) < 0.8;
}

export function tune(note, pitch) {
  saved.pitches[note] = Math.round(pitch * 100) / 100;
  const offsets = Object.entries(saved.pitches)
    .map(([n, p]) => p - n)
    .sort((a, b) => a - b);
  saved.tuning = Math.round(offsets[offsets.length >> 1] * 100) / 100;
  update();
  save();
}
export function forget() {
  saved.pitches = {};
  saved.tuning = null;
  update();
  save();
}

/* Cents a tuned note is above or below the ocarina's overall tuning. */
export const cents = (note) => Math.round((saved.pitches[note] - note - saved.tuning) * 100);

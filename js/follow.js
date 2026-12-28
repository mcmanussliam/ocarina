/* Following a player through a tune. */
import { middle } from './pitch.js';
import { fits } from './tuning.js';

/* Where the tone they've just played belongs, as the range of notes that it completes, or null.
   played   the pitches of the last few tones, newest last
   at       the note they're going for
   before   the last right note, and the pitch that had
   flowing  true if they got this note wrong and went straight on
   skipped  a note they went past, and may go back for
   starts   places they may have gone back to, if they stopped first
   end      where to stop looking */
export function place(notes, { played, at, before, flowing, skipped, starts, end }) {
  const pitch = played.at(-1),
    next = at + 1 < end ? notes[at + 1].note : null;
  if (fits(pitch, notes[at].note, before)) return [at, at + 1];
  /* Two notes the same may run together, too. */
  if (next && next !== before?.note && (flowing || before?.note === notes[at].note))
    if (fits(pitch, next, before)) return [at + 1, at + 2];
  if (skipped === at - 2 && fits(pitch, notes[skipped].note, before)) return [skipped, skipped + 1];
  /* Do the last few tones fit somewhere else? Not if they're much the same note, as that could be anywhere. */
  const varied = (from, count) =>
    notes.slice(from + 1, from + count).filter(({ note }, i) => note !== notes[from + i].note).length > 1;
  const run = (from, count) =>
    played.length >= count &&
    from + count <= end &&
    varied(from, count) &&
    played.slice(-count).every((pitch, i, last) => {
      const previous = i ? { note: notes[from + i - 1].note, pitch: last[i - 1] } : undefined;
      return fits(pitch, notes[from + i].note, previous);
    });
  for (let from = at + 1; from < at + 7; from++)
    if (run(from, from === at + 1 ? 3 : 4)) return [from, from + (from === at + 1 ? 3 : 4)];
  for (const from of starts) if (from + 4 < at && run(from, 4)) return [from, from + 4];
  return null;
}

/* Are they playing the right notes, but on an ocarina in another key? Gives back how far away it is, in
   semitones, and where the last five tones began, or null. */
export function findKey(notes, played, at) {
  if (played.length < 5) return null;
  for (let from = Math.max(0, at - 5); from <= at && from + 5 <= notes.length; from++) {
    const wanted = notes.slice(from, from + 5).map(({ note }) => note),
      shifts = played.map((pitch, i) => pitch - wanted[i]);
    if (new Set(wanted).size > 2 && Math.max(...shifts) - Math.min(...shifts) < 1.2)
      return { from, shift: middle(shifts) };
  }
  return null;
}

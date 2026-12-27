/* Reading tunes, and fitting them to the ocarina. A note is { note, time, length }, in beats. */
import { LOWEST, HIGHEST, isNatural } from './fingering.js';

export const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/* The songbook's notation. C to B is the middle octave and c to b the one above; a comma drops an octave.
   ^ is sharp, _ is flat and z is a rest. A number after a letter is its length: 2, 3/2 or /2. "-" ties to
   the next note, "|" is a barline and each line is a phrase. */
function parse(tune, unit) {
  const notes = [],
    phrases = [];
  let time = 0,
    tied = false;
  for (const line of tune.split('\n')) {
    const start = notes.length;
    for (const [, sign, letter, commas, top, over, under, tie] of line.matchAll(
      /([\^_]?)([A-Ga-gz])(,*)(\d+)?(\/(\d+)?)?(-)?/g,
    )) {
      const length = (Number(top ?? 1) / (over ? Number(under ?? 2) : 1)) * unit;
      if (letter !== 'z') {
        const octave = letter === letter.toLowerCase() ? 84 : 72;
        const note =
          octave + PITCH[letter.toUpperCase()] + { '': 0, '^': 1, _: -1 }[sign] - 12 * commas.length;
        if (tied) notes.at(-1).length += length;
        else notes.push({ note, time, length });
      }
      tied = Boolean(tie);
      time += length;
    }
    phrases.push([start, notes.length]);
  }
  return { notes, phrases };
}

/* A tune the player added is a list of { note, length }, where a null note is a rest. Phrases end at
   rests and long notes. */
function lay(tune) {
  const notes = [],
    phrases = [];
  let time = 0,
    start = 0;
  for (const { note, length } of tune) {
    if (note) notes.push({ note, time, length });
    time += length;
  }
  for (let end = 1; end <= notes.length; end++) {
    const { time, length } = notes[end - 1],
      next = notes[end],
      count = end - start;
    const breath = length >= 2 || (next && next.time - time - length > 0.4);
    if (!next && count < 3 && phrases.length) phrases.at(-1)[1] = end;
    else if (!next || count >= 12 || (count >= 4 && breath)) {
      phrases.push([start, end]);
      start = end;
    }
  }
  return { notes, phrases };
}

/* Semitones to move a tune so it fits: the fewest sharps and flats, then the smallest move. */
function fit(notes) {
  const low = Math.min(...notes),
    high = Math.max(...notes);
  if (low >= LOWEST && high <= HIGHEST) return 0;
  let best = null,
    least = Infinity;
  for (let shift = LOWEST - low; shift <= HIGHEST - high; shift++) {
    const cost = notes.reduce(
      (sum, note) => sum + !isNatural(note + shift) + 0.6 * (note + shift < 72),
      Math.abs(shift) * 0.12,
    );
    if (cost < least) [best, least] = [shift, cost];
  }
  return best;
}

/* A song ready to play on a 12-hole ocarina, or null if it spans too many notes. */
export function arrange(song) {
  const { notes, phrases } = song.notes ? lay(song.notes) : parse(song.tune, song.unit ?? 1);
  const shift = fit(notes.map(({ note }) => note));
  if (shift === null) return null;
  return {
    notes: notes.map((n) => ({ ...n, note: n.note + shift })),
    phrases,
    shift,
    beats: song.beats ?? 4,
    pickup: song.pickup ?? 0,
    chords: song.chords?.split(' ') ?? [],
  };
}

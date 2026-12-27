/* Turning other things into tunes: typed letters, MIDI files and live playing.
   A tune is a list of { note, length }, in beats, where a null note is a rest. */
import { PITCH } from './notation.js';

/* Letter notes such as "G A Bb - C5 F#". A dash holds the note before, a slash or dot is a rest, and a
   comma or apostrophe moves down or up an octave. */
export function readLetters(text) {
  const tune = [],
    numbered = [];
  for (const [, letter, sign, octave, marks, hold, rest] of text.matchAll(
    /([A-Ga-g])([#♯b♭]?)(\d)?(['’,]*)|([-~_]+)|([/.]+)/g,
  )) {
    if (hold && tune.length) tune.at(-1).length += hold.length;
    if (rest) tune.push({ note: null, length: rest.length });
    if (!letter) continue;
    const pitch = PITCH[letter.toUpperCase()] + (sign === '#' || sign === '♯' ? 1 : sign ? -1 : 0);
    const moved = 12 * (marks.replaceAll(',', '').length * 2 - marks.length);
    const item = { note: 72 + pitch + moved, length: 1 };
    if (octave) {
      item.note = 12 + 12 * octave + pitch + moved;
      numbered.push(item);
    }
    tune.push(item);
  }
  /* most tabs are written an octave lower than an ocarina sounds */
  const average = numbered.reduce((sum, item) => sum + item.note, 0) / numbered.length;
  if (average <= 73) for (const item of numbered) item.note += 12;
  return tune;
}

/* The highest melody in a MIDI file, one note at a time. */
export function readMidi(buffer) {
  const data = new DataView(buffer);
  let at = 0;
  const byte = () => data.getUint8(at++);
  const number = (bytes) => {
    let n = 0;
    while (bytes--) n = n * 256 + byte();
    return n;
  };
  const variable = () => {
    let n = 0,
      b;
    do {
      b = byte();
      n = (n << 7) | (b & 127);
    } while (b & 128);
    return n;
  };
  if (number(4) !== 0x4d546864) throw new Error('That file isn’t a MIDI file.');
  at = 10;
  const count = number(2),
    division = number(2),
    tracks = [];
  let bpm = 90;
  for (let i = 0; i < count && at < buffer.byteLength; i++) {
    at += 4;
    const end = number(4) + at,
      notes = [],
      held = {};
    let time = 0,
      status = 0;
    while (at < end) {
      time += variable();
      if (data.getUint8(at) & 128) status = byte();
      const kind = status >> 4,
        channel = status & 15;
      if (status === 0xff) {
        const type = byte(),
          next = variable() + at;
        if (type === 0x51) bpm = Math.round(6e7 / number(3));
        at = next;
      } else if (kind === 15) at += variable();
      else {
        const key = byte(),
          value = kind === 12 || kind === 13 ? 0 : byte(),
          id = channel * 128 + key;
        if (kind === 9 && value && channel !== 9) held[id] = time;
        else if ((kind === 8 || kind === 9) && id in held) {
          notes.push({ note: key, time: held[id] / division, length: (time - held[id]) / division });
          delete held[id];
        }
      }
    }
    at = end;
    if (notes.length) tracks.push(notes);
  }
  if (!tracks.length) throw new Error('There are no notes in that MIDI file.');
  const height = (notes) => notes.reduce((sum, n) => sum + n.note, 0) / notes.length;
  const melody =
    tracks.filter((notes) => notes.length > 5).sort((a, b) => height(b) - height(a))[0] ?? tracks[0];
  return { tune: topLine(melody), bpm };
}

/* Keep the highest note at each moment, snap to quarter beats and turn gaps into rests. */
function topLine(notes) {
  const top = [],
    snap = (length) => Math.max(0.25, Math.round(length * 4) / 4);
  notes.sort((a, b) => a.time - b.time || b.note - a.note);
  for (const n of notes) if (!top.length || n.time - top.at(-1).time >= 0.05) top.push(n);
  return top.flatMap(({ note, time, length }, i) => {
    const space = i + 1 < top.length ? top[i + 1].time - time : length;
    const held = snap(length > space * 0.6 ? space : length),
      rest = Math.round((space - held) * 4) / 4;
    return rest > 0
      ? [
          { note, length: held },
          { note: null, length: rest },
        ]
      : [{ note, length: held }];
  });
}

/* Notes as they were played, { note, start, end } in seconds. Finds the beat that explains the gaps best. */
export function readPlaying(played) {
  const LENGTHS = [0.5, 1, 1.5, 2, 3, 4];
  const miss = (gap, length) => Math.abs(Math.log2(gap / length));
  const gaps = played.slice(1).map((n, i) => n.start - played[i].start);
  let beat = 0.67,
    least = Infinity;
  for (let b = 0.3; gaps.length && b <= 1.1; b += 0.01) {
    const misses = gaps.map((gap) =>
      Math.min(...LENGTHS.map((l) => miss(gap / b, l) + (l % 1 || l === 3 ? 0.04 : 0))),
    );
    const cost = misses.reduce((sum, m) => sum + m, 0) / gaps.length + miss(b, 0.6) * 0.05;
    if (cost < least) [beat, least] = [b, cost];
  }
  const snap = (seconds) =>
    LENGTHS.reduce((best, l) =>
      miss(Math.max(0.12, seconds) / beat, l) < miss(Math.max(0.12, seconds) / beat, best) ? l : best,
    );
  const tune = played.flatMap(({ note, start, end = start + beat }, i) => {
    const space = i + 1 < played.length ? gaps[i] : end - start;
    const length = snap(space),
      held = snap(end - start);
    /* a long silence after a short note is a rest */
    return space > beat * 1.8 && end - start < space / 2 && held < length
      ? [
          { note, length: held },
          { note: null, length: length - held },
        ]
      : [{ note, length }];
  });
  return { tune, bpm: Math.round(60 / beat) };
}

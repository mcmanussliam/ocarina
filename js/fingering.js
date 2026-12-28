/* Notes and fingerings for a 12-hole ocarina in C. Notes are MIDI numbers, from low A (69) to high F (89). */

export const LOWEST = 69,
  HIGHEST = 89;
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];

export const noteName = (note) => NAMES[note % 12];
export const isNatural = (note) => noteName(note).length === 1;
/* "low C" and "high C" are different notes, so say which. */
export const fullName = (note) =>
  (note < 72 ? 'lowest ' : note < 74 ? 'low ' : note >= 84 ? 'high ' : '') + noteName(note);
export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/* Holes are named by hand and finger: 1 index, 2 middle, 3 ring, 4 little, T thumb.
   Ls and Rs are the two tiny holes, which share a finger with the hole beside them. */
const MAIN = ['L4', 'L3', 'L2', 'L1', 'R1', 'R2', 'R3', 'R4', 'LT', 'RT'];
const FINGERS = { 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' };
const lifting = (...open) => MAIN.filter((hole) => !open.includes(hole));

const COVERED = {
  69: [...MAIN, 'Ls', 'Rs'],
  70: [...MAIN, 'Ls'],
  71: [...MAIN, 'Rs'],
  72: MAIN,
  73: [...lifting('R4'), 'Rs'],
  74: lifting('R4'),
  75: [...lifting('R3', 'R4'), 'Rs'],
  76: lifting('R3', 'R4'),
  77: lifting('R2', 'R3', 'R4'),
  78: lifting('R1', 'R2', 'R4'),
  79: lifting('R1', 'R2', 'R3', 'R4'),
  80: lifting('L3', 'R1', 'R2', 'R4'),
  81: ['L4', 'L2', 'L1', 'LT', 'RT'],
  82: ['L4', 'L1', 'LT', 'RT', 'R3'],
  83: ['L4', 'L1', 'LT', 'RT'],
  84: ['L4', 'LT', 'RT'],
  85: ['L4', 'RT', 'R3'],
  86: ['L4', 'RT'],
  87: ['L4', 'R3'],
  88: ['L4'],
  89: [],
};
export const NOTES = Object.keys(COVERED).map(Number);
export const fingering = (note) => COVERED[note];

/* The note a set of covered holes makes, if any. */
export const noteFor = (covered) =>
  NOTES.find(
    (note) => COVERED[note].length === covered.size && COVERED[note].every((hole) => covered.has(hole)),
  );

const list = (words) => words.join(', ').replace(/, ([^,]*)$/, ' and $1');

/* Fingers in plain words, such as "left index and middle, both thumbs". */
export function fingers(holes) {
  const words = [];
  for (const [side, name] of [
    ['L', 'left'],
    ['R', 'right'],
  ]) {
    const hand = [1, 2, 3, 4].filter((n) => holes.includes(side + n));
    if (hand.length === 4) words.push(`all four ${name} fingers`);
    else if (hand.length) words.push(`${name} ${list(hand.map((n) => FINGERS[n]))}`);
  }
  for (const [kind, name] of [
    ['T', 'thumb'],
    ['s', 'tiny hole'],
  ]) {
    const [left, right] = [holes.includes('L' + kind), holes.includes('R' + kind)];
    if (left && right) words.push(`both ${name}s`);
    else if (left || right) words.push(`${left ? 'left' : 'right'} ${name}`);
  }
  return words.join(', ');
}

/* The whole fingering in words. */
export function describe(holes) {
  const tiny = holes.filter((hole) => hole.endsWith('s')),
    main = holes.filter((hole) => !hole.endsWith('s'));
  if (!holes.length) return 'All fingers up';
  const text = main.length === MAIN.length ? 'All fingers down' : `Fingers down: ${fingers(main)}`;
  return tiny.length ? `${text}, and slide onto the ${fingers(tiny)}`.replace('the both', 'both') : text;
}
export const shape = (note) => describe(fingering(note));

/* What moves between two notes. */
export function change(from, to) {
  const lift = fingering(from).filter((hole) => !fingering(to).includes(hole));
  const add = fingering(to).filter((hole) => !fingering(from).includes(hole));
  const text = [
    [lift, false, 'lift '],
    [add, false, 'add '],
    [lift, true, 'slide off the '],
    [add, true, 'slide onto the '],
  ]
    .map(([holes, tiny, verb]) => [verb, fingers(holes.filter((hole) => hole.endsWith('s') === tiny))])
    .filter(([, words]) => words)
    .map(([verb, words]) => (verb + words).replace('the both', 'both'))
    .join('; ');
  return { lift, add, moving: [...lift, ...add], text: capital(text) };
}

/* What to say about a wrong note. */
export const correct = (heard, wanted) =>
  `That’s ${fullName(heard)}. ${fingering(heard) ? change(heard, wanted).text : shape(wanted)}`;

/* A small flat drawing of a fingering, for charts: x, y and radius of each hole. */
const DRAWING = {
  L4: [60, 114, 15],
  L3: [98, 88, 16],
  L2: [141, 71, 17],
  L1: [187, 66, 18],
  R1: [218, 128, 18],
  R2: [260, 116, 17],
  R3: [301, 109, 16],
  R4: [340, 108, 15],
  Ls: [128, 112, 8],
  Rs: [246, 79, 8],
  LT: [74, 222, 17],
  RT: [272, 222, 17],
};
const OUTLINE =
  'M16 104C24 60 84 24 170 22C260 22 350 62 388 106C384 130 330 170 214 184L206 250H134L126 180C60 168 18 142 16 104Z';
export const drawing = (note) =>
  `<svg class="drawing" viewBox="4 0 396 258" aria-hidden="true"><path d="${OUTLINE}"/>${Object.entries(
    DRAWING,
  )
    .map(([hole, [x, y, r]]) => {
      const thumb = hole[1] === 'T' ? `<circle cx="${x}" cy="${y}" r="${r + 13}"/>` : '';
      const state = fingering(note).includes(hole) ? 'covered' : 'open';
      return `${thumb}<circle class="${state}" cx="${x}" cy="${y}" r="${r}"/>`;
    })
    .join('')}</svg>`;

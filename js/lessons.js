/* The lessons. Each step is one of these:
   say   read something
   find  tap the holes
   hold  hold a note for some seconds
   play  play the notes in turn
   make  set the fingering yourself (the fingering drill) */
import { NOTES, fullName, isNatural } from './fingering.js';

export const lessons = {
  hold: {
    title: 'Hold it',
    about: 'Which finger goes where',
    steps: [
      {
        type: 'say',
        note: 72,
        title: 'This is your view',
        text: 'The mouthpiece points at you and your left hand is on the left. White holes have a finger on them. Black holes are open. Drag the space around it to look from any side.',
      },
      {
        type: 'find',
        holes: ['L1', 'L2', 'L3', 'L4'],
        title: 'Left hand on top',
        text: 'Put your four left fingers on these holes. Tap each one here as you place it.',
      },
      {
        type: 'find',
        holes: ['R1', 'R2', 'R3', 'R4'],
        title: 'Right hand on top',
        text: 'Now your four right fingers, along the tail. Ignore the two tiny holes for now.',
      },
      {
        type: 'find',
        holes: ['LT', 'RT'],
        title: 'Thumbs underneath',
        text: 'These two are on the underside, so here it is turned over. Tap both.',
      },
      {
        type: 'say',
        note: 72,
        title: 'Soft pads, loose grip',
        text: 'Cover holes with the flat pad of each finger, not the tip. A tiny gap spoils the note, so press just enough to seal it.',
      },
    ],
  },
  breath: {
    title: 'First breath',
    about: 'One steady note',
    steps: [
      {
        type: 'say',
        note: 79,
        title: 'This is G',
        text: 'Left hand down, thumbs down, right fingers up. Rest the mouthpiece on your lower lip, shape your lips as if to say “boo”, and breathe out gently.',
      },
      {
        type: 'hold',
        note: 79,
        seconds: 3,
        title: 'Hold G for three seconds',
        text: 'Keep the air level. More air makes the note go up, less makes it sag.',
      },
      {
        type: 'play',
        notes: [79, 79, 79, 79],
        title: 'Start each note with “too”',
        text: 'Let your tongue tap the start of every note. Don’t puff: keep the air going and let the tongue cut it.',
      },
      {
        type: 'hold',
        note: 81,
        seconds: 3,
        title: 'Now hold A',
        text: 'It needs a touch more air than G. On the ocarina, higher always means a little more breath.',
      },
    ],
  },
  three: {
    title: 'B, A, G',
    about: 'Three notes, and then a song',
    steps: [
      {
        type: 'play',
        notes: [79, 81, 79, 81],
        title: 'G to A',
        text: 'Watch the hole that changes. Move only that finger and keep the rest still.',
      },
      {
        type: 'play',
        notes: [81, 83, 81, 83],
        title: 'A to B',
        text: 'Move the finger and tongue the new note at the same moment.',
      },
      {
        type: 'play',
        notes: [83, 81, 79, 83, 81, 79],
        title: 'B, A, G',
        text: 'These three notes are enough for your first four songs.',
      },
    ],
  },
  highc: {
    title: 'High C',
    about: 'One more finger up',
    steps: [
      {
        type: 'play',
        notes: [83, 84, 83, 84],
        title: 'B to high C',
        text: 'Only your thumbs and left little finger stay down. Rest your right little finger on the tail, beside its hole, to steady things.',
      },
      {
        type: 'play',
        notes: [79, 81, 83, 84, 83, 81, 79],
        title: 'Up and back down',
        text: 'Give each step up a little more air, and each step down a little less.',
      },
    ],
  },
  low: {
    title: 'The low notes',
    about: 'F, E, D and low C',
    steps: [
      {
        type: 'play',
        notes: [79, 77, 79, 77],
        title: 'G to F',
        text: 'From here down, ease off the air. Low notes go sharp or split if you push them.',
      },
      {
        type: 'play',
        notes: [77, 76, 74],
        title: 'F, E, D',
        text: 'If a note sounds airy or high, one hole is leaking. Check your ring fingers first.',
      },
      {
        type: 'hold',
        note: 72,
        seconds: 3,
        title: 'Low C',
        text: 'Every main hole covered, and barely any breath. Think of steaming up a cold window.',
      },
      {
        type: 'play',
        notes: [72, 74, 76, 77, 79],
        title: 'Climb back up',
        text: 'Five notes, five small steps in breath.',
      },
    ],
  },
  highd: {
    title: 'High D',
    about: 'A thumb lets go',
    steps: [
      {
        type: 'say',
        note: 86,
        title: 'Balance first',
        text: 'Your left thumb is about to lift. Keep your right little finger resting on the tail and the right thumb straight, so nothing wobbles.',
      },
      {
        type: 'play',
        notes: [84, 86, 84, 86],
        title: 'High C to high D',
        text: 'Lift the thumb just clear of the hole. It needs noticeably more air.',
      },
      {
        type: 'play',
        notes: [79, 83, 86, 83, 79],
        title: 'Leap up to it',
        text: 'Change your breath with your fingers, not after them.',
      },
    ],
  },
  flat: {
    title: 'Sharps and flats',
    about: 'B♭, F♯ and G♯',
    steps: [
      {
        type: 'say',
        note: 82,
        title: 'Notes in between',
        text: 'These fingerings skip a hole: something stays covered beyond an open one. They feel odd for a day or two.',
      },
      {
        type: 'play',
        notes: [81, 82, 81, 82],
        title: 'A to B♭',
        text: 'Two or more fingers move at once. Go slowly until they land together.',
      },
      {
        type: 'play',
        notes: [79, 78, 79, 78],
        title: 'G to F♯',
        text: 'If it sounds out of tune, nudge it with your breath. Sharps vary a little between makers.',
      },
      {
        type: 'play',
        notes: [81, 80, 81, 80],
        title: 'A to G♯',
        text: 'This one gives minor tunes their pull.',
      },
    ],
  },
  top: {
    title: 'The top notes',
    about: 'High E and beyond',
    steps: [
      {
        type: 'say',
        note: 88,
        title: 'Let go without dropping it',
        text: 'Press your left index finger upright against the end of the body, keep the right little finger on the tail, then roll the right thumb off its hole.',
      },
      {
        type: 'play',
        notes: [84, 86, 88, 86, 84],
        title: 'C, D, E and back',
        text: 'Blow harder than feels polite. Tilting your head down a little helps the top notes speak.',
      },
      {
        type: 'play',
        notes: [86, 88, 89, 88],
        title: 'High F',
        text: 'The left little finger lifts last and everything is open. This is the top of your ocarina.',
      },
    ],
  },
  sub: {
    title: 'The tiny holes',
    about: 'Low B and A',
    steps: [
      {
        type: 'say',
        note: 71,
        title: 'One finger, two holes',
        text: 'Slide your right middle finger forward so its pad covers its own hole and the tiny one beside it. On some ocarinas the right tiny hole sits by the index finger instead.',
      },
      {
        type: 'play',
        notes: [72, 71, 72, 71],
        title: 'Low C to low B',
        text: 'Slide, don’t lift. The main hole stays sealed the whole time.',
      },
      {
        type: 'play',
        notes: [72, 71, 69, 71, 72],
        title: 'Down to low A',
        text: 'Now the left middle finger slides too. This is the lowest note you have, and it wants the least air of all.',
      },
    ],
  },
};

/* Eight random notes to finger as fast as you can. */
export function drill() {
  const pool = NOTES.filter((note) => isNatural(note) && note >= 72);
  let from = 79;
  const steps = Array.from({ length: 8 }, () => {
    const others = pool.filter((note) => note !== from);
    const note = others[Math.floor(Math.random() * others.length)];
    const step = {
      type: 'make',
      from,
      note,
      title: `Make ${fullName(note)}`,
      text: 'Tap holes to cover or open them.',
    };
    from = note;
    return step;
  });
  return { title: 'Fingering drill', steps };
}

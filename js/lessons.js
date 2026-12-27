/* Short technique lessons. Step kinds: say, find (tap holes), long (hold a note), seq (play notes), shape (set a fingering). */
(function () {
  const OC = window.OC;
  const L = (OC.LESSONS = {
    hold: {
      t: 'Hold it',
      sub: 'Which finger goes where',
      needs: [],
      steps: () => [
        {
          k: 'say',
          m: 72,
          h: 'This is your view',
          p: 'The mouthpiece points at you and your left hand is on the left. White holes have a finger on them. Black holes are open. Drag the space around it to look from any side.',
        },
        {
          k: 'find',
          holes: ['L1', 'L2', 'L3', 'L4'],
          h: 'Left hand on top',
          p: 'Put your four left fingers on these holes. Tap each one here as you place it.',
        },
        {
          k: 'find',
          holes: ['R1', 'R2', 'R3', 'R4'],
          h: 'Right hand on top',
          p: 'Now your four right fingers, along the tail. Ignore the two tiny holes for now.',
        },
        {
          k: 'find',
          holes: ['LT', 'RT'],
          h: 'Thumbs underneath',
          p: 'These two are on the underside, so here it is turned over. Tap both.',
        },
        {
          k: 'say',
          m: 72,
          h: 'Soft pads, loose grip',
          p: 'Cover holes with the flat pad of each finger, not the tip. A tiny gap spoils the note, so press just enough to seal it.',
        },
      ],
    },
    breath: {
      t: 'First breath',
      sub: 'One steady note',
      needs: [79],
      steps: () => [
        {
          k: 'say',
          m: 79,
          h: 'This is G',
          p: 'Left hand down, thumbs down, right fingers up. Rest the mouthpiece on your lower lip, shape your lips as if to say “boo”, and breathe out gently.',
        },
        {
          k: 'long',
          m: 79,
          s: 3,
          h: 'Hold G for three seconds',
          p: 'Keep the air level. More air makes the note go up, less makes it sag.',
        },
        {
          k: 'seq',
          n: [79, 79, 79, 79],
          h: 'Start each note with “too”',
          p: 'Let your tongue tap the start of every note. Don’t puff: keep the air going and let the tongue cut it.',
        },
        {
          k: 'long',
          m: 81,
          s: 3,
          h: 'Now hold A',
          p: 'It needs a touch more air than G. On the ocarina, higher always means a little more breath.',
        },
      ],
    },
    three: {
      t: 'B, A, G',
      sub: 'Three notes, and then a song',
      needs: [79, 81, 83],
      steps: () => [
        {
          k: 'seq',
          n: [79, 81, 79, 81],
          h: 'G to A',
          p: 'Watch the hole that changes. Move only that finger and keep the rest still.',
        },
        {
          k: 'seq',
          n: [81, 83, 81, 83],
          h: 'A to B',
          p: 'Move the finger and tongue the new note at the same moment.',
        },
        {
          k: 'seq',
          n: [83, 81, 79, 83, 81, 79],
          h: 'B, A, G',
          p: 'These three notes are enough for your first four songs.',
        },
      ],
    },
    highc: {
      t: 'High C',
      sub: 'One more finger up',
      needs: [84],
      steps: () => [
        {
          k: 'seq',
          n: [83, 84, 83, 84],
          h: 'B to high C',
          p: 'Only your thumbs and left little finger stay down. Rest your right little finger on the tail, beside its hole, to steady things.',
        },
        {
          k: 'seq',
          n: [79, 81, 83, 84, 83, 81, 79],
          h: 'Up and back down',
          p: 'Give each step up a little more air, and each step down a little less.',
        },
      ],
    },
    low: {
      t: 'The low notes',
      sub: 'F, E, D and low C',
      needs: [72, 77],
      steps: () => [
        {
          k: 'seq',
          n: [79, 77, 79, 77],
          h: 'G to F',
          p: 'From here down, ease off the air. Low notes go sharp or split if you push them.',
        },
        {
          k: 'seq',
          n: [77, 76, 74],
          h: 'F, E, D',
          p: 'If a note sounds airy or high, one hole is leaking. Check your ring fingers first.',
        },
        {
          k: 'long',
          m: 72,
          s: 3,
          h: 'Low C',
          p: 'Every main hole covered, and barely any breath. Think of steaming up a cold window.',
        },
        {
          k: 'seq',
          n: [72, 74, 76, 77, 79],
          h: 'Climb back up',
          p: 'Five notes, five small steps in breath.',
        },
      ],
    },
    highd: {
      t: 'High D',
      sub: 'A thumb lets go',
      needs: [86],
      steps: () => [
        {
          k: 'say',
          m: 86,
          h: 'Balance first',
          p: 'Your left thumb is about to lift. Keep your right little finger resting on the tail and the right thumb straight, so nothing wobbles.',
        },
        {
          k: 'seq',
          n: [84, 86, 84, 86],
          h: 'High C to high D',
          p: 'Lift the thumb just clear of the hole. It needs noticeably more air.',
        },
        {
          k: 'seq',
          n: [79, 83, 86, 83, 79],
          h: 'Leap up to it',
          p: 'Change your breath with your fingers, not after them.',
        },
      ],
    },
    flat: {
      t: 'Sharps and flats',
      sub: 'B♭, F♯ and G♯',
      needs: [78, 80, 82],
      steps: () => [
        {
          k: 'say',
          m: 82,
          h: 'Notes in between',
          p: 'These fingerings skip a hole: something stays covered beyond an open one. They feel odd for a day or two.',
        },
        {
          k: 'seq',
          n: [81, 82, 81, 82],
          h: 'A to B♭',
          p: 'Two or more fingers move at once. Go slowly until they land together.',
        },
        {
          k: 'seq',
          n: [79, 78, 79, 78],
          h: 'G to F♯',
          p: 'If it sounds out of tune, nudge it with your breath. Sharps vary a little between makers.',
        },
        { k: 'seq', n: [81, 80, 81, 80], h: 'A to G♯', p: 'This one gives minor tunes their pull.' },
      ],
    },
    top: {
      t: 'The top notes',
      sub: 'High E and beyond',
      needs: [88],
      steps: () => [
        {
          k: 'say',
          m: 88,
          h: 'Let go without dropping it',
          p: 'Press your left index finger upright against the end of the body, keep the right little finger on the tail, then roll the right thumb off its hole.',
        },
        {
          k: 'seq',
          n: [84, 86, 88, 86, 84],
          h: 'C, D, E and back',
          p: 'Blow harder than feels polite. Tilting your head down a little helps the top notes speak.',
        },
        {
          k: 'seq',
          n: [86, 88, 89, 88],
          h: 'High F',
          p: 'The left little finger lifts last and everything is open. This is the top of your ocarina.',
        },
      ],
    },
    sub: {
      t: 'The tiny holes',
      sub: 'Low B and A',
      needs: [69, 71],
      steps: () => [
        {
          k: 'say',
          m: 71,
          h: 'One finger, two holes',
          p: 'Slide your right middle finger forward so its pad covers its own hole and the tiny one beside it. On some ocarinas the right tiny hole sits by the index finger instead.',
        },
        {
          k: 'seq',
          n: [72, 71, 72, 71],
          h: 'Low C to low B',
          p: 'Slide, don’t lift. The main hole stays sealed the whole time.',
        },
        {
          k: 'seq',
          n: [72, 71, 69, 71, 72],
          h: 'Down to low A',
          p: 'Now the left middle finger slides too. This is the lowest note you have, and it wants the least air of all.',
        },
      ],
    },
  });
  OC.lessonFits = (id, inst) => {
    const I = OC.INST[inst];
    return L[id].needs.every((m) => I.map[m]);
  };
  OC.drill = (inst) => {
    const I = OC.INST[inst],
      pool = Object.keys(I.map)
        .map(Number)
        .filter((m) => OC.isNat(m) && m >= 72),
      out = [];
    while (out.length < 8) {
      const m = pool[Math.floor(Math.random() * pool.length)];
      if (m !== (out.length ? out[out.length - 1] : 79)) out.push(m);
    }
    return {
      t: 'Fingering drill',
      drill: true,
      steps: () =>
        out.map((m, i) => ({
          k: 'shape',
          m,
          from: i ? out[i - 1] : 79,
          h: 'Make ' + OC.fullName(m),
          p: 'Tap holes to cover or open them.',
        })),
    };
  };
})();

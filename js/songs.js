/* The songbook. Six short pieces were written for this site; the rest are traditional or long out of
   copyright. bpm is beats a minute, beats is beats in a bar, unit is the length of a plain letter in beats
   and pickup is the beats before the first barline. chords has one chord for each bar and can be left out.
   Tunes are in the notation that notation.js reads.
   To add a song, add it here. It shows up under "More songs", or put it in COURSE below. */
import { isNatural } from './fingering.js';
import { lessons } from './lessons.js';
import { arrange } from './notation.js';
import { saved } from './store.js';

const SONGS = [
  {
    id: 'ember',
    title: 'First Tune',
    by: 'Three notes',
    bpm: 84,
    chords: 'G D G G',
    tune: `G B A2 | G B A2 |
B A B A | G4`,
  },
  {
    id: 'lantern',
    title: 'High C Tune',
    by: 'Adds high C',
    bpm: 84,
    chords: 'C G F G C G F C',
    tune: `c3 B | G4 | A c B A | G4 |
c3 B | G2 A2 | B A G B | c4`,
  },
  {
    id: 'tide',
    title: 'Low Waltz',
    by: 'Down to the low notes',
    bpm: 96,
    beats: 3,
    chords: 'C C G G C F G C',
    tune: `E D C | G3 | F E D | G3 |
E D C | A2 G | F D E | C3`,
  },
  {
    id: 'kite',
    title: 'Stepping Up',
    by: 'Leaps that need more air',
    bpm: 96,
    chords: 'F F C C F Dm C F',
    tune: `F G A c | d3 c | A c G F | G4 |
F G A c | d2 A2 | G A G2 | F4`,
  },
  {
    id: 'heron',
    title: 'Slow Waltz',
    by: 'Long, smooth phrases',
    bpm: 80,
    beats: 3,
    chords: 'C F Am G C Am G C',
    tune: `E G c | d2 c | A G E | G3 |
E G c | A2 G | E D E | C3`,
  },
  {
    id: 'frost',
    title: 'Minor Tune',
    by: 'Your first sharp: G♯',
    bpm: 76,
    chords: 'Am E Dm E Am E F Am',
    tune: `A c B ^G | A2 E2 | F A ^G B | E4 |
A c B ^G | c2 B2 | A F E ^G | A4`,
  },
  {
    id: 'cross',
    title: 'Hot Cross Buns',
    by: 'Traditional, England',
    bpm: 88,
    chords: 'G G G+D G',
    tune: `B A G2 | B A G2 |
G/2G/2G/2G/2 A/2A/2A/2A/2 | B A G2`,
  },
  {
    id: 'clair',
    title: 'Au clair de la lune',
    by: 'Traditional, France',
    bpm: 92,
    chords: 'G G+D G+D G G G+D G+D G',
    tune: `G G G A | B2 A2 | G B A A | G4 |
G G G A | B2 A2 | G B A A | G4`,
  },
  {
    id: 'mary',
    title: 'Mary Had a Little Lamb',
    by: 'Traditional, 1830s',
    bpm: 100,
    chords: 'C C G C C C G C',
    tune: `E D C D | E E E2 | D D D2 | E G G2 |
E D C D | E E E E | D D E D | C4`,
  },
  {
    id: 'twinkle',
    title: 'Twinkle, Twinkle',
    by: 'Traditional, France, 1761',
    bpm: 92,
    chords: 'C F+C F+C G+C C+F C+G C+F C+G C F+C F+C G+C',
    tune: `C C G G | A A G2 | F F E E | D D C2 |
G G F F | E E D2 | G G F F | E E D2 |
C C G G | A A G2 | F F E E | D D C2`,
  },
  {
    id: 'ode',
    title: 'Ode to Joy',
    by: 'Beethoven, 1824',
    bpm: 104,
    chords: 'G D G D G D G D+G D+G D+G D G+D G D G D+G',
    tune: `B B c d | d c B A | G G A B | B3/2 A/2 A2 |
B B c d | d c B A | G G A B | A3/2 G/2 G2 |
A A B G | A B/2c/2 B G | A B/2c/2 B A | G A D2 |
B B c d | d c B A | G G A B | A3/2 G/2 G2`,
  },
  {
    id: 'jingle',
    title: 'Jingle Bells',
    by: 'Pierpont, 1857',
    bpm: 132,
    chords: 'C C C C F C D G C C C C F C G C',
    tune: `E E E2 | E E E2 | E G C3/2 D/2 | E4 |
F F F3/2 F/2 | F E E E/2E/2 | E D D E | D2 G2 |
E E E2 | E E E2 | E G C3/2 D/2 | E4 |
F F F3/2 F/2 | F E E E/2E/2 | G G F D | C4`,
  },
  {
    id: 'saints',
    title: 'When the Saints',
    by: 'Traditional, New Orleans',
    bpm: 126,
    pickup: 3,
    chords: 'C C C C C C G G C C7 F F C C+G C',
    tune: `C E F | G4- | G C E F | G4- |
G C E F | G2 E2 | C2 E2 | D4 |
z E E D | C3 C | E2 G2 | G F3- |
F2 E F | G2 E2 | C2 D2 | C4`,
  },
  {
    id: 'auld',
    title: 'Auld Lang Syne',
    by: 'Traditional, Scotland',
    bpm: 92,
    pickup: 1,
    chords: 'F C F Bb F C Bb F F C F Bb F C Bb F',
    tune: `C | F3/2 F/2 F A | G3/2 F/2 G A | F3/2 F/2 A c | d3 d |
c3/2 A/2 A F | G3/2 F/2 G A | F3/2 D/2 D C | F3 d |
c3/2 A/2 A F | G3/2 F/2 G d | c3/2 A/2 A c | d3 d |
c3/2 A/2 A F | G3/2 F/2 G A | F3/2 D/2 D C | F3`,
  },
  {
    id: 'largo',
    title: 'New World Largo',
    by: 'Dvořák, 1893',
    bpm: 66,
    chords: 'C C G G C C G C F C F F F C F F C C G C',
    tune: `E3/2 G/2 G2 | E3/2 D/2 C2 | D3/2 E/2 G3/2 E/2 | D4 |
E3/2 G/2 G2 | E3/2 D/2 C2 | D3/2 E/2 D3/2 C/2 | C4 |
A3/2 c/2 c2 | B G A2 | A3/2 c/2 B G | A4 |
A3/2 c/2 c2 | B G A2 | A3/2 c/2 B G | A4 |
E3/2 G/2 G2 | E3/2 D/2 C2 | D3/2 E/2 D3/2 C/2 | C4`,
  },
  {
    id: 'frere',
    title: 'Frère Jacques',
    by: 'Traditional, France',
    bpm: 104,
    chords: 'F F F F F F F F',
    tune: `F G A F | F G A F | A _B c2 | A _B c2 |
c/2d/2c/2_B/2 A F | c/2d/2c/2_B/2 A F | F C F2 | F C F2`,
  },
  {
    id: 'grace',
    title: 'Amazing Grace',
    by: 'New Britain, 1829',
    bpm: 76,
    beats: 3,
    pickup: 1,
    chords: 'G G C G G G D D G G C G G G G G',
    tune: `D | G2 B/2G/2 | B2 A | G2 E | D2
D | G2 B/2G/2 | B2 A | d3- | d2
B | d3/2 B/2 d/2B/2 | G2 D | E3/2 G/2 G/2E/2 | D2
D | G2 B/2G/2 | B2 A | G3- | G2`,
  },
  {
    id: 'skye',
    title: 'Skye Boat Song',
    by: 'Traditional air, Scotland',
    bpm: 100,
    unit: 0.5,
    beats: 3,
    pulse: 1.5,
    chords: 'G Em Am D G C G D Em Em Am Am C C Em D G Em Am D G C G G',
    tune: `D3E D2 | G4 G2 | A3B A2 | d6 |
B3A B2 | E4 E2 | D6- | D6 |
B3G B2 | B6 | A3E A2 | A6 |
G3E G2 | G4 G2 | E6- | E6 |
D3E D2 | G4 G2 | A3B A2 | d6 |
B3A B2 | E4 E2 | G6- | G6`,
  },
  {
    id: 'scarb',
    title: 'Scarborough Fair',
    by: 'Traditional, England',
    bpm: 108,
    beats: 3,
    chords: 'Dm Dm C Dm F Dm G Am Dm Dm F Dm C Dm C C Dm',
    tune: `D2 D | A2 A | E3/2 F/2 E | D3 |
z A c | d2 c | A B G | A3 |
z z d | d2 d | c2 A | A G F | E C2 |
D2 A | G2 F | E D C | D3`,
  },
  {
    id: 'sailor',
    title: 'Drunken Sailor',
    by: 'Sea shanty, 1830s',
    bpm: 176,
    unit: 0.5,
    chords: 'Dm Dm C C Dm Dm Am Dm Dm Dm C C Dm Dm Am Dm',
    tune: `A2AA A2AA | A2D2 F2A2 | G2GG G2GG | G2C2 E2G2 |
A2AA A2AA | A2B2 c2d2 | c2A2 G2E2 | D4 D4 |
A4 A3A | A2D2 F2A2 | G4 G3G | G2C2 E2G2 |
A4 A3A | A2B2 c2d2 | c2A2 G2E2 | D4 D4`,
  },
  {
    id: 'sakura',
    title: 'Sakura Sakura',
    by: 'Traditional, Japan',
    bpm: 72,
    chords: 'Am Am Am F Am Em Am F Am Em Am Am F E',
    tune: `A A B2 | A A B2 |
A B c B | A B/2A/2 F2 | E C E F | E E/2C/2 B,2 |
A B c B | A B/2A/2 F2 | E C E F | E E/2C/2 B,2 |
A A B2 | A A B2 | E F B/2A/2 F | E4`,
  },
  {
    id: 'green',
    title: 'Greensleeves',
    by: 'Traditional, England, 1580',
    bpm: 132,
    unit: 0.5,
    beats: 3,
    pulse: 1.5,
    pickup: 0.5,
    chords: 'Dm C Dm A Dm C Dm+A Dm F C Dm A F C Dm+A Dm',
    tune: `D | F2G A3/2_B/2A | G2E C3/2D/2E | F2D D3/2^C/2D | E2^C A,2
D | F2G A3/2_B/2A | G2E C3/2D/2E | F3/2E/2D ^C3/2B,/2^C | D3 D3 |
c3 c3/2B/2A | G2E C3/2D/2E | F2D D3/2^C/2D | E2^C A,3 |
c3 c3/2B/2A | G2E C3/2D/2E | F3/2E/2D ^C3/2B,/2^C | D3 D3`,
  },
  {
    id: 'silent',
    title: 'Silent Night',
    by: 'Gruber, 1818',
    bpm: 84,
    unit: 0.5,
    beats: 3,
    pulse: 1.5,
    chords: 'C C G C F C F C G C C+G C',
    tune: `G3/2A/2G E3 | G3/2A/2G E3 | d2d B3 | c2c G3 |
A2A c3/2B/2A | G3/2A/2G E3 | A2A c3/2B/2A | G3/2A/2G E3 |
d2d f3/2d/2B | c3 e3 | c3/2G/2E G3/2F/2D | C6`,
  },
  {
    id: 'danny',
    title: 'Londonderry Air',
    by: 'Traditional, Ireland (Danny Boy)',
    bpm: 72,
    unit: 0.5,
    pickup: 1.5,
    chords: 'C F C G C F C+G C F C Am G C+F C C+G C',
    tune: `B,CD | E3 D EAGE | DCA,2 z
CEF | G3 A GECE | D4 z
B,CD | E3 D EAGE | DCA,2 z
B,CD | E3 F EDCD | C4 z
GAB | c3 B BAGA | GEC2 z
GAB | c3 B BAGE | D4 z
GGG | e3 d dcAc | GEC2 z
B,CD | EAGE DCA,B, | C4`,
  },
  {
    id: 'morning',
    title: 'Morning Mood',
    by: 'Grieg, 1875',
    bpm: 84,
    unit: 0.5,
    beats: 3,
    pulse: 1.5,
    chords: 'G G G G G G Em G',
    tune: `dBA GAB | dBA GA/2B/2A/2B/2 | dBd eBe | dBA G3 |
dBA GAB | dBA GA/2B/2A/2B/2 | dBd eBe | dBA G3`,
  },
  {
    id: 'minuet',
    title: 'Minuet in G (in C)',
    by: 'Petzold, 1725',
    bpm: 112,
    unit: 0.5,
    beats: 3,
    chords: 'C C F C F C G G C C F C F C G C',
    tune: `G2 CDEF | G2 C2 C2 | A2 FGAB | c2 C2 C2 |
F2 GFED | E2 FEDC | B,2 CDEC | D6 |
G2 CDEF | G2 C2 C2 | A2 FGAB | c2 C2 C2 |
F2 GFED | E2 FEDC | D2 EDCB, | C6`,
  },
  {
    id: 'cancan',
    title: 'Can-Can',
    by: 'Offenbach, 1858',
    bpm: 200,
    unit: 0.5,
    chords: 'C G C C G G C G C G C C G G C+G C',
    tune: `C8 | D2F2E2D2 | G4 G4 | G2A2E2F2 | D4 D4 |
D2F2E2D2 | C2c2B2A2 | G2F2E2D2 |
C8 | D2F2E2D2 | G4 G4 | G2A2E2F2 | D4 D4 |
D2F2E2D2 | C2G2D2E2 | C4 C4`,
  },
  {
    id: 'korob',
    title: 'Korobeiniki',
    by: 'Russian folk song, 1861',
    bpm: 132,
    chords: 'A Dm A Dm Gm Dm A Dm',
    tune: `A E/2F/2 G F/2E/2 | D D/2F/2 A G/2F/2 | E3/2 F/2 G A | F D D2 |
G3/2 _B/2 d c/2_B/2 | A3/2 F/2 A G/2F/2 | E E/2F/2 G A | F D D2`,
  },
  {
    id: 'swan',
    title: 'Swan Lake theme',
    by: 'Tchaikovsky, 1876',
    bpm: 80,
    unit: 0.5,
    chords: 'Am Am Am+F Am Am Am Am+F Am',
    tune: `e4 ABcd | e3c e3c | e3A cAFc | A4 zdcB |
e4 ABcd | e3c e3c | e3A cAFc | A8`,
  },
  {
    id: 'elise',
    title: 'Für Elise',
    by: 'Beethoven, 1810',
    bpm: 132,
    unit: 0.5,
    beats: 3,
    pulse: 1.5,
    pickup: 1,
    tune: `e^d | e^deBdc | A2zCEA | B2zE^GB | c2zE
e^d | e^deBdc | A2zCEA | B2zEcB | A2z
Bcd | e3Gfe | d3Fed | c3Edc | B2zE
e^d | e^deBdc | A2zCEA | B2zE^GB | c2zE
e^d | e^deBdc | A2zCEA | B2zEcB | A6`,
  },
  {
    id: 'hall',
    title: 'In the Hall of the Mountain King',
    by: 'Grieg, 1875',
    bpm: 120,
    unit: 0.5,
    chords: 'Dm E+Eb Dm F Dm E+Eb Dm Dm',
    tune: `DEFG AFA2 | ^GE^G2 G_EG2 |
DEFG AFAd | cAFA c4 |
DEFG AFA2 | ^GE^G2 G_EG2 |
DEFG AFAd | AFAd D4`,
  },
  {
    id: 'jesu',
    title: 'Jesu, Joy (opening)',
    by: 'J. S. Bach, 1723',
    bpm: 200,
    beats: 3,
    tune: `z F G | A c _B | _B d c | c f e | f c A | F G A |
_B c d | c _B A | G A F | E F G | C E G | _B A G |
A F G | A c _B | _B d c | c f e | f c A | F G A |
D c _B | A G F | C F E | F3`,
  },
  {
    id: 'swallow',
    title: 'The Swallowtail Jig',
    by: 'Traditional, Ireland',
    bpm: 270,
    beats: 6,
    pulse: 3,
    chords: 'Dm Dm C C Dm Dm C Dm Dm Dm Dm C Dm Dm C Dm',
    tune: `FDD ADD | FDD AGF | ECC GCC | cBc AGF |
FDD ADD | FDD A2B | cBA GFE | FDD D3 |
ABc d2e | d2e dcA | ABc d2e | dcA c2A |
ABc d2e | d2e dcA | cBA GFE | FDD D3`,
  },
  {
    id: 'rag',
    title: 'The Entertainer',
    by: 'Scott Joplin, 1902',
    bpm: 144,
    unit: 0.5,
    pickup: 1,
    chords: 'C C C+G C C C D G C C C+G C',
    tune: `D^D | Ec2Ec2Ec- | c4 zcd^d | ecde2Bd2 | c6 D^D |
Ec2Ec2Ec- | c4 z2AG | ^FAce2dcA | d6 D^D |
Ec2Ec2Ec- | c4 zcd^d | ecde2Bd2 | c8`,
  },
  {
    id: 'bourree',
    title: 'Bourrée in E minor (in D minor)',
    by: 'J. S. Bach, c. 1710',
    bpm: 144,
    unit: 0.5,
    pickup: 1,
    chords: 'Dm+A A+Dm Dm+A Dm Dm+A A+Dm F+C F',
    tune: `de | f2ed ^c2de | A2B^c d2c_B |
A2GF E2FG | AGFE D2de |
f2ed ^c2de | A2B^c d2c_B |
A2GF E3F | F6`,
  },
  /* The twelve playable ocarina songs from The Legend of Zelda: Ocarina of Time (Koji Kondo, 1998).
     The game's five buttons — A, C-down, C-right, C-left and C-up — are D, F, A, B and high D. */
  {
    id: 'lullaby',
    title: 'Zelda’s Lullaby',
    by: 'Koji Kondo, 1998',
    bpm: 88,
    tune: `B d A | B d A2`,
  },
  {
    id: 'epona',
    title: 'Epona’s Song',
    by: 'Koji Kondo, 1998',
    bpm: 112,
    tune: `d B A | d B A2`,
  },
  {
    id: 'saria',
    title: 'Saria’s Song',
    by: 'Koji Kondo, 1998',
    bpm: 116,
    tune: `F A B | F A B2`,
  },
  {
    id: 'sunsong',
    title: 'Sun’s Song',
    by: 'Koji Kondo, 1998',
    bpm: 92,
    tune: `A F d | A F d2`,
  },
  {
    id: 'time',
    title: 'Song of Time',
    by: 'Koji Kondo, 1998',
    bpm: 96,
    tune: `A D F | A D F2`,
  },
  {
    id: 'storms',
    title: 'Song of Storms',
    by: 'Koji Kondo, 1998',
    bpm: 116,
    tune: `D F d | D F d2`,
  },
  {
    id: 'forest',
    title: 'Minuet of Forest',
    by: 'Koji Kondo, 1998',
    bpm: 108,
    tune: `D d B | A B A2`,
  },
  {
    id: 'bolero',
    title: 'Bolero of Fire',
    by: 'Koji Kondo, 1998',
    bpm: 104,
    tune: `F D F D | A F A F2`,
  },
  {
    id: 'serenade',
    title: 'Serenade of Water',
    by: 'Koji Kondo, 1998',
    bpm: 88,
    tune: `D F A A B2`,
  },
  {
    id: 'nocturne',
    title: 'Nocturne of Shadow',
    by: 'Koji Kondo, 1998',
    bpm: 104,
    tune: `B A A D | B A F2`,
  },
  {
    id: 'requiem',
    title: 'Requiem of Spirit',
    by: 'Koji Kondo, 1998',
    bpm: 96,
    tune: `D F D | A F D2`,
  },
  {
    id: 'prelude',
    title: 'Prelude of Light',
    by: 'Koji Kondo, 1998',
    bpm: 108,
    tune: `d A d A | B d2`,
  },
  {
    id: 'pirate',
    title: 'He’s a Pirate',
    by: 'Klaus Badelt, 2003',
    bpm: 132,
    unit: 0.5,
    chords: 'Dm Bb C Dm',
    tune: `A, C D D D E F F | F G E E D C C D |
A, C D D D E F F | F G E E D C D2`,
  },
];

/* The course, in order. Each step is an address on this site. */
const COURSE = [
  {
    name: 'Start here',
    steps: [
      'lesson/hold',
      'lesson/breath',
      'lesson/three',
      'song/ember',
      'song/cross',
      'song/clair',
      'lesson/highc',
      'song/lantern',
    ],
  },
  {
    name: 'Low notes',
    steps: [
      'lesson/low',
      'song/tide',
      'song/mary',
      'song/twinkle',
      'song/jingle',
      'lesson/highd',
      'song/ode',
      'song/kite',
      'song/heron',
      'song/saints',
    ],
  },
  {
    name: 'Folk songs',
    steps: [
      'song/auld',
      'song/largo',
      'song/grace',
      'song/skye',
      'song/scarb',
      'lesson/flat',
      'song/frere',
      'song/frost',
      'song/sailor',
    ],
  },
  {
    name: 'Full range',
    steps: [
      'lesson/top',
      'song/morning',
      'lesson/sub',
      'song/sakura',
      'song/green',
      'song/silent',
      'song/danny',
      'song/korob',
      'song/swan',
    ],
  },
  {
    name: 'Classical and fast',
    steps: [
      'song/minuet',
      'song/cancan',
      'song/hall',
      'song/elise',
      'song/swallow',
      'song/jesu',
      'song/rag',
      'song/bourree',
    ],
  },
  {
    name: 'Ocarina of Time',
    steps: [
      'song/lullaby',
      'song/epona',
      'song/saria',
      'song/sunsong',
      'song/time',
      'song/storms',
      'song/forest',
      'song/bolero',
      'song/serenade',
      'song/nocturne',
      'song/requiem',
      'song/prelude',
    ],
  },
  {
    name: 'Pop culture',
    steps: ['song/pirate'],
  },
];

/* A song that spans too many notes for the ocarina can't be played, so leave it out. */
const songbook = SONGS.filter((song) => arrange(song) ?? console.warn(`${song.title} spans too many notes.`));

/* More notes, more sharps and faster playing all make a song harder. */
function difficulty(song) {
  const { notes } = arrange(song),
    different = [...new Set(notes.map(({ note }) => note))];
  const { time, length } = notes.at(-1),
    perSecond = ((notes.length / (time + length)) * song.bpm) / 60;
  return different.length + 2 * different.filter((note) => !isNatural(note)).length + 2 * perSecond;
}
const inCourse = new Set(COURSE.flatMap((part) => part.steps));
const more = songbook
  .filter((song) => !inCourse.has(`song/${song.id}`))
  .sort((a, b) => difficulty(a) - difficulty(b))
  .map((song) => `song/${song.id}`);
export const PARTS = more.length ? [...COURSE, { name: 'More songs', steps: more }] : COURSE;

export const allSongs = () => [...saved.tunes, ...songbook];
export const findSong = (id) => allSongs().find((song) => song.id === id);

const LEVELS = ['Learned', 'In time', 'From memory'];
/* The furthest a song has got. Its progress is a list of true or false for each level. */
export const level = (id) => LEVELS[(saved.progress[id] ?? []).lastIndexOf(true)] ?? '';

/* What a step of the course is, and how it's going. */
export function step(path) {
  const [kind, id] = path.split('/');
  if (kind === 'lesson')
    return { title: lessons[id].title, about: lessons[id].about, state: saved.lessons[id] ? 'Done' : '' };
  const song = findSong(id);
  return { title: song.title, about: song.by, state: level(id) };
}
/* The next step not done yet: after this one if possible, or else the first. */
export function nextStep(after) {
  const steps = PARTS.flatMap((part) => part.steps).filter((path) => path === after || !step(path).state);
  return steps[steps.indexOf(after) + 1] ?? steps.find((path) => path !== after);
}

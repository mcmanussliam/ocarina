/* The songbook. u = beats per unit length, beats = beats per bar, ch = one chord per bar.
   The six "calls" are original to this app; everything else is traditional or long out of copyright. */
(function () {
  const OC = (window.OC = window.OC || {});
  OC.SONGS = [
    /* ---- original calls ---- */
    {
      id: 'ember',
      t: 'First Tune',
      by: 'Three notes',
      kind: 'call',
      bpm: 84,
      u: 1,
      ch: 'G D G G',
      abc: `G B A2 | G B A2 |
B A B A | G4`,
    },
    {
      id: 'lantern',
      t: 'High C Tune',
      by: 'Adds high C',
      kind: 'call',
      bpm: 84,
      u: 1,
      ch: 'C G F G C G F C',
      abc: `c3 B | G4 | A c B A | G4 |
c3 B | G2 A2 | B A G B | c4`,
    },
    {
      id: 'tide',
      t: 'Low Waltz',
      by: 'Down to the low notes',
      kind: 'call',
      bpm: 96,
      u: 1,
      beats: 3,
      ch: 'C C G G C F G C',
      abc: `E D C | G3 | F E D | G3 |
E D C | A2 G | F D E | C3`,
    },
    {
      id: 'kite',
      t: 'Stepping Up',
      by: 'Leaps that need more air',
      kind: 'call',
      bpm: 96,
      u: 1,
      ch: 'F F C C F Dm C F',
      abc: `F G A c | d3 c | A c G F | G4 |
F G A c | d2 A2 | G A G2 | F4`,
    },
    {
      id: 'heron',
      t: 'Slow Waltz',
      by: 'Long, smooth phrases',
      kind: 'call',
      bpm: 80,
      u: 1,
      beats: 3,
      ch: 'C F Am G C Am G C',
      abc: `E G c | d2 c | A G E | G3 |
E G c | A2 G | E D E | C3`,
    },
    {
      id: 'frost',
      t: 'Minor Tune',
      by: 'Your first sharp: G♯',
      kind: 'call',
      bpm: 76,
      u: 1,
      ch: 'Am E Dm E Am E F Am',
      abc: `A c B ^G | A2 E2 | F A ^G B | E4 |
A c B ^G | c2 B2 | A F E ^G | A4`,
    },

    /* ---- first songs ---- */
    {
      id: 'cross',
      t: 'Hot Cross Buns',
      by: 'Traditional, England',
      bpm: 88,
      u: 1,
      ch: 'G G G+D G',
      abc: `B A G2 | B A G2 |
G/2G/2G/2G/2 A/2A/2A/2A/2 | B A G2`,
    },
    {
      id: 'clair',
      t: 'Au clair de la lune',
      by: 'Traditional, France',
      bpm: 92,
      u: 1,
      ch: 'G G+D G+D G G G+D G+D G',
      abc: `G G G A | B2 A2 | G B A A | G4 |
G G G A | B2 A2 | G B A A | G4`,
    },
    {
      id: 'mary',
      t: 'Mary Had a Little Lamb',
      by: 'Traditional, 1830s',
      bpm: 100,
      u: 1,
      ch: 'C C G C C C G C',
      abc: `E D C D | E E E2 | D D D2 | E G G2 |
E D C D | E E E E | D D E D | C4`,
    },
    {
      id: 'twinkle',
      t: 'Twinkle, Twinkle',
      by: 'Traditional, France, 1761',
      bpm: 92,
      u: 1,
      ch: 'C F+C F+C G+C C+F C+G C+F C+G C F+C F+C G+C',
      abc: `C C G G | A A G2 | F F E E | D D C2 |
G G F F | E E D2 | G G F F | E E D2 |
C C G G | A A G2 | F F E E | D D C2`,
    },
    {
      id: 'ode',
      t: 'Ode to Joy',
      by: 'Beethoven, 1824',
      bpm: 104,
      u: 1,
      ch: 'G D G D G D G D+G D+G D+G D G+D G D G D+G',
      abc: `B B c d | d c B A | G G A B | B3/2 A/2 A2 |
B B c d | d c B A | G G A B | A3/2 G/2 G2 |
A A B G | A B/2c/2 B G | A B/2c/2 B A | G A D2 |
B B c d | d c B A | G G A B | A3/2 G/2 G2`,
    },
    {
      id: 'jingle',
      t: 'Jingle Bells',
      by: 'Pierpont, 1857',
      bpm: 132,
      u: 1,
      ch: 'C C C C F C D G C C C C F C G C',
      abc: `E E E2 | E E E2 | E G C3/2 D/2 | E4 |
F F F3/2 F/2 | F E E E/2E/2 | E D D E | D2 G2 |
E E E2 | E E E2 | E G C3/2 D/2 | E4 |
F F F3/2 F/2 | F E E E/2E/2 | G G F D | C4`,
    },
    {
      id: 'saints',
      t: 'When the Saints',
      by: 'Traditional, New Orleans',
      bpm: 126,
      u: 1,
      pickup: 3,
      ch: 'C C C C C C G G C C7 F F C C+G C',
      abc: `C E F | G4- | G C E F | G4- |
G C E F | G2 E2 | C2 E2 | D4 |
z E E D | C3 C | E2 G2 | G F3- |
F2 E F | G2 E2 | C2 D2 | C4`,
    },
    {
      id: 'auld',
      t: 'Auld Lang Syne',
      by: 'Traditional, Scotland',
      bpm: 92,
      u: 1,
      pickup: 1,
      ch: 'F C F Bb F C Bb F F C F Bb F C Bb F',
      abc: `C | F3/2 F/2 F A | G3/2 F/2 G A | F3/2 F/2 A c | d3 d |
c3/2 A/2 A F | G3/2 F/2 G A | F3/2 D/2 D C | F3 d |
c3/2 A/2 A F | G3/2 F/2 G d | c3/2 A/2 A c | d3 d |
c3/2 A/2 A F | G3/2 F/2 G A | F3/2 D/2 D C | F3`,
    },
    {
      id: 'largo',
      t: 'New World Largo',
      by: 'Dvořák, 1893',
      bpm: 66,
      u: 1,
      ch: 'C C G G C C G C F C F F F C F F C C G C',
      abc: `E3/2 G/2 G2 | E3/2 D/2 C2 | D3/2 E/2 G3/2 E/2 | D4 |
E3/2 G/2 G2 | E3/2 D/2 C2 | D3/2 E/2 D3/2 C/2 | C4 |
A3/2 c/2 c2 | B G A2 | A3/2 c/2 B G | A4 |
A3/2 c/2 c2 | B G A2 | A3/2 c/2 B G | A4 |
E3/2 G/2 G2 | E3/2 D/2 C2 | D3/2 E/2 D3/2 C/2 | C4`,
    },
    {
      id: 'frere',
      t: 'Frère Jacques',
      by: 'Traditional, France',
      bpm: 104,
      u: 1,
      ch: 'F F F F F F F F',
      abc: `F G A F | F G A F | A _B c2 | A _B c2 |
c/2d/2c/2_B/2 A F | c/2d/2c/2_B/2 A F | F C F2 | F C F2`,
    },

    /* ---- folk ---- */
    {
      id: 'grace',
      t: 'Amazing Grace',
      by: 'New Britain, 1829',
      bpm: 76,
      u: 1,
      beats: 3,
      pickup: 1,
      ch: 'G G C G G G D D G G C G G G G G',
      abc: `D | G2 B/2G/2 | B2 A | G2 E | D2
D | G2 B/2G/2 | B2 A | d3- | d2
B | d3/2 B/2 d/2B/2 | G2 D | E3/2 G/2 G/2E/2 | D2
D | G2 B/2G/2 | B2 A | G3- | G2`,
    },
    {
      id: 'skye',
      t: 'Skye Boat Song',
      by: 'Traditional air, Scotland',
      bpm: 100,
      u: 0.5,
      beats: 3,
      ch: 'G Em Am D G C G D Em Em Am Am C C Em D G Em Am D G C G G',
      abc: `D3E D2 | G4 G2 | A3B A2 | d6 |
B3A B2 | E4 E2 | D6- | D6 |
B3G B2 | B6 | A3E A2 | A6 |
G3E G2 | G4 G2 | E6- | E6 |
D3E D2 | G4 G2 | A3B A2 | d6 |
B3A B2 | E4 E2 | G6- | G6`,
    },
    {
      id: 'scarb',
      t: 'Scarborough Fair',
      by: 'Traditional, England',
      bpm: 108,
      u: 1,
      beats: 3,
      ch: 'Dm Dm C Dm F Dm G Am Dm Dm F Dm C Dm C C Dm',
      abc: `D2 D | A2 A | E3/2 F/2 E | D3 |
z A c | d2 c | A B G | A3 |
z z d | d2 d | c2 A | A G F | E C2 |
D2 A | G2 F | E D C | D3`,
    },
    {
      id: 'sailor',
      t: 'Drunken Sailor',
      by: 'Sea shanty, 1830s',
      bpm: 176,
      u: 0.5,
      ch: 'Dm Dm C C Dm Dm Am Dm Dm Dm C C Dm Dm Am Dm',
      abc: `A2AA A2AA | A2D2 F2A2 | G2GG G2GG | G2C2 E2G2 |
A2AA A2AA | A2B2 c2d2 | c2A2 G2E2 | D4 D4 |
A4 A3A | A2D2 F2A2 | G4 G3G | G2C2 E2G2 |
A4 A3A | A2B2 c2d2 | c2A2 G2E2 | D4 D4`,
    },
    {
      id: 'sakura',
      t: 'Sakura Sakura',
      by: 'Traditional, Japan',
      bpm: 72,
      u: 1,
      ch: 'Am Am Am F Am Em Am F Am Em Am Am F E',
      abc: `A A B2 | A A B2 |
A B c B | A B/2A/2 F2 | E C E F | E E/2C/2 B,2 |
A B c B | A B/2A/2 F2 | E C E F | E E/2C/2 B,2 |
A A B2 | A A B2 | E F B/2A/2 F | E4`,
    },
    {
      id: 'green',
      t: 'Greensleeves',
      by: 'Traditional, England, 1580',
      bpm: 132,
      u: 0.5,
      beats: 3,
      pickup: 0.5,
      ch: 'Dm C Dm A Dm C Dm+A Dm F C Dm A F C Dm+A Dm',
      abc: `D | F2G A3/2_B/2A | G2E C3/2D/2E | F2D D3/2^C/2D | E2^C A,2
D | F2G A3/2_B/2A | G2E C3/2D/2E | F3/2E/2D ^C3/2B,/2^C | D3 D3 |
c3 c3/2B/2A | G2E C3/2D/2E | F2D D3/2^C/2D | E2^C A,3 |
c3 c3/2B/2A | G2E C3/2D/2E | F3/2E/2D ^C3/2B,/2^C | D3 D3`,
    },
    {
      id: 'silent',
      t: 'Silent Night',
      by: 'Gruber, 1818',
      bpm: 84,
      u: 0.5,
      beats: 3,
      ch: 'C C G C F C F C G C C+G C',
      abc: `G3/2A/2G E3 | G3/2A/2G E3 | d2d B3 | c2c G3 |
A2A c3/2B/2A | G3/2A/2G E3 | A2A c3/2B/2A | G3/2A/2G E3 |
d2d f3/2d/2B | c3 e3 | c3/2G/2E G3/2F/2D | C6`,
    },
    {
      id: 'danny',
      t: 'Londonderry Air',
      by: 'Traditional, Ireland (Danny Boy)',
      bpm: 72,
      u: 0.5,
      pickup: 1.5,
      ch: 'C F C G C F C+G C F C Am G C+F C C+G C',
      abc: `B,CD | E3 D EAGE | DCA,2 z
CEF | G3 A GECE | D4 z
B,CD | E3 D EAGE | DCA,2 z
B,CD | E3 F EDCD | C4 z
GAB | c3 B BAGA | GEC2 z
GAB | c3 B BAGE | D4 z
GGG | e3 d dcAc | GEC2 z
B,CD | EAGE DCA,B, | C4`,
    },

    /* ---- classical and fast ---- */
    {
      id: 'morning',
      t: 'Morning Mood',
      by: 'Grieg, 1875',
      bpm: 84,
      u: 0.5,
      beats: 3,
      ch: 'G G G G G G Em G',
      abc: `dBA GAB | dBA GA/2B/2A/2B/2 | dBd eBe | dBA G3 |
dBA GAB | dBA GA/2B/2A/2B/2 | dBd eBe | dBA G3`,
    },
    {
      id: 'minuet',
      t: 'Minuet in G (in C)',
      by: 'Petzold, 1725',
      bpm: 112,
      u: 0.5,
      beats: 3,
      ch: 'C C F C F C G G C C F C F C G C',
      abc: `G2 CDEF | G2 C2 C2 | A2 FGAB | c2 C2 C2 |
F2 GFED | E2 FEDC | B,2 CDEC | D6 |
G2 CDEF | G2 C2 C2 | A2 FGAB | c2 C2 C2 |
F2 GFED | E2 FEDC | D2 EDCB, | C6`,
    },
    {
      id: 'cancan',
      t: 'Can-Can',
      by: 'Offenbach, 1858',
      bpm: 200,
      u: 0.5,
      ch: 'C G C C G G C G C G C C G G C+G C',
      abc: `C8 | D2F2E2D2 | G4 G4 | G2A2E2F2 | D4 D4 |
D2F2E2D2 | C2c2B2A2 | G2F2E2D2 |
C8 | D2F2E2D2 | G4 G4 | G2A2E2F2 | D4 D4 |
D2F2E2D2 | C2G2D2E2 | C4 C4`,
    },
    {
      id: 'korob',
      t: 'Korobeiniki',
      by: 'Russian folk song, 1861',
      bpm: 132,
      u: 1,
      ch: 'A Dm A Dm Gm Dm A Dm',
      abc: `A E/2F/2 G F/2E/2 | D D/2F/2 A G/2F/2 | E3/2 F/2 G A | F D D2 |
G3/2 _B/2 d c/2_B/2 | A3/2 F/2 A G/2F/2 | E E/2F/2 G A | F D D2`,
    },
    {
      id: 'swan',
      t: 'Swan Lake theme',
      by: 'Tchaikovsky, 1876',
      bpm: 80,
      u: 0.5,
      ch: 'Am Am Am+F Am Am Am Am+F Am',
      abc: `e4 ABcd | e3c e3c | e3A cAFc | A4 zdcB |
e4 ABcd | e3c e3c | e3A cAFc | A8`,
    },
    {
      id: 'elise',
      t: 'Für Elise',
      by: 'Beethoven, 1810',
      bpm: 132,
      u: 0.5,
      beats: 3,
      pickup: 1,
      abc: `e^d | e^deBdc | A2zCEA | B2zE^GB | c2zE
e^d | e^deBdc | A2zCEA | B2zEcB | A2z
Bcd | e3Gfe | d3Fed | c3Edc | B2zE
e^d | e^deBdc | A2zCEA | B2zE^GB | c2zE
e^d | e^deBdc | A2zCEA | B2zEcB | A6`,
    },
    {
      id: 'hall',
      t: 'In the Hall of the Mountain King',
      by: 'Grieg, 1875',
      bpm: 120,
      u: 0.5,
      ch: 'Dm E+Eb Dm F Dm E+Eb Dm Dm',
      abc: `DEFG AFA2 | ^GE^G2 G_EG2 |
DEFG AFAd | cAFA c4 |
DEFG AFA2 | ^GE^G2 G_EG2 |
DEFG AFAd | AFAd D4`,
    },
    {
      id: 'jesu',
      t: 'Jesu, Joy (opening)',
      by: 'J. S. Bach, 1723',
      bpm: 200,
      u: 1,
      beats: 3,
      abc: `z F G | A c _B | _B d c | c f e | f c A | F G A |
_B c d | c _B A | G A F | E F G | C E G | _B A G |
A F G | A c _B | _B d c | c f e | f c A | F G A |
D c _B | A G F | C F E | F3`,
    },
    {
      id: 'swallow',
      t: 'The Swallowtail Jig',
      by: 'Traditional, Ireland',
      bpm: 270,
      u: 1,
      beats: 6,
      ch: 'Dm Dm C C Dm Dm C Dm Dm Dm Dm C Dm Dm C Dm',
      abc: `FDD ADD | FDD AGF | ECC GCC | cBc AGF |
FDD ADD | FDD A2B | cBA GFE | FDD D3 |
ABc d2e | d2e dcA | ABc d2e | dcA c2A |
ABc d2e | d2e dcA | cBA GFE | FDD D3`,
    },
    {
      id: 'rag',
      t: 'The Entertainer',
      by: 'Scott Joplin, 1902',
      bpm: 144,
      u: 0.5,
      pickup: 1,
      ch: 'C C C+G C C C D G C C C+G C',
      abc: `D^D | Ec2Ec2Ec- | c4 zcd^d | ecde2Bd2 | c6 D^D |
Ec2Ec2Ec- | c4 z2AG | ^FAce2dcA | d6 D^D |
Ec2Ec2Ec- | c4 zcd^d | ecde2Bd2 | c8`,
    },
    {
      id: 'bourree',
      t: 'Bourrée in E minor (in D minor)',
      by: 'J. S. Bach, c. 1710',
      bpm: 144,
      u: 0.5,
      pickup: 1,
      ch: 'Dm+A A+Dm Dm+A Dm Dm+A A+Dm F+C F',
      abc: `de | f2ed ^c2de | A2B^c d2c_B |
A2GF E2FG | AGFE D2de |
f2ed ^c2de | A2B^c d2c_B |
A2GF E3F | F6`,
    },
  ];
  OC.song = (id) => OC.SONGS.find((s) => s.id === id);

  /* The course, easiest first. Items are lessons (L:) or songs. */
  OC.PATH = [
    {
      id: 'start',
      name: 'Start here',
      items: ['L:hold', 'L:breath', 'L:three', 'ember', 'cross', 'clair', 'L:highc', 'lantern'],
    },
    {
      id: 'low',
      name: 'Low notes',
      items: ['L:low', 'tide', 'mary', 'twinkle', 'jingle', 'L:highd', 'ode', 'kite', 'heron', 'saints'],
    },
    {
      id: 'folk',
      name: 'Folk songs',
      items: ['auld', 'largo', 'grace', 'skye', 'scarb', 'L:flat', 'frere', 'frost', 'sailor'],
    },
    {
      id: 'range',
      name: 'Full range',
      items: ['L:top', 'morning', 'L:sub', 'sakura', 'green', 'silent', 'danny', 'korob', 'swan'],
    },
    {
      id: 'fast',
      name: 'Classical and fast',
      items: ['minuet', 'cancan', 'hall', 'elise', 'swallow', 'jesu', 'rag', 'bourree'],
    },
  ];
})();

/* What the site remembers, in this browser. */
const KEY = 'ocarina';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

export const saved = {
  lessons: {}, // lesson id: true when finished
  progress: {}, // song id: [learned, in time, from memory]
  speeds: {}, // song id: 1 is full speed
  moves: {}, // "79>81": [times tried, times missed]
  tunes: [], // the player's own songs
  draft: null, // a tune that isn't finished
  tuning: null, // semitones from a C ocarina to the player's own
  pitches: {}, // note: the pitch it sounds on the player's own
  ...read(),
};

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* private browsing: it lasts until the page closes */
  }
}

/* Remember how moving between two notes went. Older tries count for less. */
export function recordMove(from, to, clean) {
  if (from === to) return;
  let [tried, missed] = saved.moves[`${from}>${to}`] ?? [0, 0];
  if (tried > 40) [tried, missed] = [tried / 2, missed / 2];
  saved.moves[`${from}>${to}`] = [tried + 1, missed + (clean ? 0 : 1)];
}
/* The moves that go wrong most often, worst first. */
export const hardMoves = () =>
  Object.entries(saved.moves)
    .map(([move, [tried, missed]]) => ({
      move: move.split('>').map(Number),
      rate: (missed + 0.4) / (tried + 2),
    }))
    .filter(({ rate }) => rate > 0.16)
    .sort((a, b) => b.rate - a.rate)
    .map(({ move }) => move);

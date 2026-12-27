/* Tuning to the player's own ocarina, one note at a time, so the site knows exactly how each one sounds. */
import { audio, chime } from './audio.js';
import { Input, ear } from './ear.js';
import { NOTES, capital, fingering, fullName, isNatural, noteName, shape } from './fingering.js';
import { cover, covered, react, show } from './ocarina.js';
import { saved } from './store.js';
import { cents, forget, noteOf, plausible, tune } from './tuning.js';
import { $, $$, element } from './ui.js';

/* G finds the key. Then out from there, so each new note has a tuned one beside it, and sharps last. */
const NATURAL = NOTES.filter(isNatural);
const ORDER = [
  ...NATURAL.filter((note) => note >= 79),
  ...NATURAL.filter((note) => note < 79).reverse(),
  ...NOTES.filter((note) => !isNatural(note)),
];
const middle = (numbers) => numbers.toSorted((a, b) => a - b)[numbers.length >> 1];
const signed = (number) => (number > 0 ? `+${number}` : number < 0 ? `−${-number}` : '0');

export function tuner() {
  let current; // the note to play, or undefined once they're all done
  let heard = []; // its pitch so far, about 90 readings a second
  let last = null; // the note just tuned, which has to stop before the next can start

  const el = element(`<div class="page tuner"><div class="slot"></div>
    <h1></h1><p class="fingers"></p><div class="meter"><i></i></div><p class="say" role="status"></p>
    <div class="row"><button class="link go" data-listen></button><button class="link" data-do="skip">Skip</button><button class="link" data-do="forget">Start again</button><a class="link" href="#/play">Done</a></div>
    <h2>Your notes</h2><p class="summary"></p>
    <div class="notes">${NOTES.map((note) => `<button data-note="${note}"><b>${noteName(note)}</b><span></span></button>`).join('')}</div></div>`);
  const say = (text) => ($('.say', el).textContent = text);

  function update() {
    const tuned = Object.keys(saved.pitches).length;
    $('h1', el).textContent = current ? `Play ${fullName(current)} and hold it` : 'Every note is tuned';
    $('.fingers', el).textContent = current
      ? `${shape(current)}. Blow the way you normally do.`
      : 'Tap a note to tune it again.';
    $('[data-do=skip]', el).hidden = !current;
    $('[data-do=forget]', el).hidden = saved.tuning === null;
    const key = Math.round(saved.tuning),
      off = Math.round((saved.tuning - key) * 100);
    $('.summary', el).textContent = tuned
      ? `In ${noteName(72 + key)}, ${off ? `${Math.abs(off)} cents ${off > 0 ? 'sharp' : 'flat'}` : 'in tune'} overall. ${tuned} of ${NOTES.length} notes tuned. Each number is how many cents that note strays from the rest.`
      : 'Nothing tuned yet. Even the first few notes help, and the rest are worked out from them.';
    $$('.notes button', el).forEach((button) => {
      const note = Number(button.dataset.note),
        done = note in saved.pitches;
      button.classList.toggle('current', note === current);
      button.lastElementChild.textContent = done ? signed(cents(note)) : '–';
      button.ariaLabel = `${capital(fullName(note))}, ${done ? `${cents(note)} cents` : 'not tuned'}`;
    });
    $('.meter i', el).style.width = `${Math.min(100, heard.length / 0.9)}%`;
  }
  function choose(note) {
    const before = covered;
    current = note;
    heard = [];
    if (note)
      cover(
        fingering(note),
        fingering(note).filter((hole) => !before.has(hole)),
      );
    say(ear.on || !note ? '' : 'Press Listen to begin.');
    update();
  }
  const next = () => choose(ORDER.find((note) => !(note in saved.pitches)));

  function hear(_, pitch) {
    if (!current) return;
    if (last !== null) {
      if (pitch !== null && Math.abs(pitch - saved.pitches[last]) < 0.5) return;
      last = null;
    }
    if (pitch === null) heard.splice(-2);
    else {
      if (heard.length && Math.abs(pitch - heard.at(-1)) > 0.35) heard = [];
      heard.push(pitch);
    }
    $('.meter i', el).style.width = `${Math.min(100, heard.length / 0.9)}%`;
    /* skip the start of the note, while the breath settles */
    const steady = heard.slice(30);
    if (steady.length === 10 && !plausible(current, middle(steady))) {
      const sounds = Math.round(noteOf(middle(steady)));
      heard = [];
      return say(
        sounds === current
          ? 'That’s too close to the note beside it. Check your fingers.'
          : `That sounds like ${fullName(sounds)}, not ${fullName(current)}. Check your fingers.`,
      );
    }
    if (steady.length < 60) return;
    if (Math.max(...steady) - Math.min(...steady) > 0.6) {
      heard = [];
      return say('Hold it a little steadier.');
    }
    tune(current, middle(steady));
    last = current;
    react('good');
    next();
    chime(current ? [84] : [79, 84, 88, 91]);
    if (current) say(`Got ${fullName(last)}.`);
    else react('pop');
  }
  const input = new Input({ start() {}, hear });

  el.addEventListener('click', ({ target }) => {
    const button = target.closest('button');
    if (!button) return;
    audio();
    if (button.dataset.note) {
      last = null;
      choose(Number(button.dataset.note));
      scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (button.dataset.do === 'skip') {
      const rest = ORDER.filter((note) => note === current || !(note in saved.pitches));
      choose(rest[rest.indexOf(current) + 1] ?? rest.find((note) => note !== current));
    }
    if (button.dataset.do === 'forget') {
      forget();
      last = null;
      next();
    }
  });
  return {
    el,
    title: 'Tune to your ocarina',
    open() {
      show({ tilt: 58, turn: 0, width: 0.86, y: 0.5 }, {});
      cover([]);
      next();
    },
    microphone: () => choose(current),
    close: () => input.close(),
  };
}

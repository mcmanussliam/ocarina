/* Tuning to the player's own ocarina, from five notes across its range. Songs teach the site the rest. */
import { now } from './audio.js';
import { Input, ear } from './ear.js';
import { fingering, fullName, noteName, shape } from './fingering.js';
import { cover, covered, react, show } from './ocarina.js';
import { middle } from './pitch.js';
import { retune } from './tuning.js';
import { $, $$, element } from './ui.js';

const NOTES = [72, 76, 79, 84, 86];
const HOLD = 0.7; // seconds

export function tuner() {
  let pitches = [], // how each note came out
    at = 0; // the one to play now
  let used = null, // the last tone taken, which has to end before the next counts
    again = false; // checking a note that didn't fit with the rest

  const el = element(`<div class="page full"><div class="slot"></div><div><div class="text">
    <div class="letters">${NOTES.map((note) => `<i>${noteName(note)}</i>`).join('')}</div>
    <h1></h1><p class="fingers"></p><div class="meter"><i></i></div><p class="say" role="status"></p></div>
    <div class="row"><button class="link go" data-listen></button><a class="link" href="#/play">Not now</a></div></div></div>`);
  const say = (text) => ($('.say', el).textContent = text);
  const meter = (part) => ($('.meter i', el).style.width = `${100 * Math.min(1, part)}%`);

  function prompt() {
    const note = NOTES[at],
      before = covered,
      holes = fingering(note);
    cover(
      holes,
      holes.filter((hole) => !before.has(hole)),
    );
    $('h1', el).textContent = `Hold ${fullName(note)}`;
    $('.fingers', el).textContent = shape(note);
    $$('.letters i', el).forEach(
      (letter, i) => (letter.className = i === at ? 'current' : pitches[i] ? 'played' : ''),
    );
    meter(0);
  }
  function hear(_, tone) {
    if (at === null || !ear.on) return;
    if (!tone) {
      meter(0);
      if (now() - ear.heard > 5) say('I can’t hear you. Try closer to the microphone.');
      return;
    }
    if (tone === used) return;
    const held = input.time - tone.began;
    meter(held / HOLD);
    if (held < HOLD) return;
    used = tone;
    pitches[at] = middle(tone.pitches.slice(tone.pitches.length >> 2));
    react('good');
    next();
  }
  /* Breath bends a note by up to a semitone or so. If one is further out than that from the rest, it was
     probably the wrong fingering, so ask for it once more. */
  function next() {
    say('');
    at = NOTES.findIndex((_, i) => !pitches[i]);
    if (at >= 0) return prompt();
    const usual = middle(pitches.map((pitch, i) => pitch - NOTES[i]));
    const odd = pitches.findIndex((pitch, i) => Math.abs(pitch - NOTES[i] - usual) > 1.4);
    if (odd >= 0 && !again) {
      again = true;
      at = odd;
      prompt();
      return say(`That sounded more like ${fullName(Math.round(pitches[odd] - usual))}. Once more?`);
    }
    retune(NOTES, pitches, usual);
    finish();
  }
  function finish() {
    at = null;
    cover([]);
    react('pop');
    $('h1', el).textContent = 'Tuned';
    $('.fingers', el).textContent = 'I’ll keep learning how your ocarina sounds as you play songs.';
    $$('.letters i', el).forEach((letter) => (letter.className = 'played'));
    $('.meter', el).hidden = true;
    const done = $('a.link', el);
    done.textContent = 'Done';
    done.hash = '#/';
  }
  const input = new Input({ start() {}, hear });

  return {
    el,
    title: 'Tune to your ocarina',
    open() {
      show({ tilt: 64, turn: 0, width: 0.86, y: 0.53 }, {});
      cover([]);
      prompt();
      say(ear.on ? '' : 'Press Listen, then blow the way you normally do.');
    },
    microphone: () => at !== null && say(ear.on ? 'Listening' : 'Press Listen to carry on.'),
    close: () => input.close(),
  };
}

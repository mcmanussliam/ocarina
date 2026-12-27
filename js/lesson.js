/* A lesson, one step at a time. */
import { audio, blow, chime, now, pluck } from './audio.js';
import { Input, ear } from './ear.js';
import { capital, change, fingering, fingers, fullName, noteFor, noteName, shape } from './fingering.js';
import { Hands } from './hands.js';
import { cover, covered, react, show, want } from './ocarina.js';
import { recordMove, save, saved } from './store.js';
import { $, $$, element, toast } from './ui.js';

const FINGER = { T: 'thumb', 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' };

/* Without an id it's the drill: timed, and nothing to save. */
export function lesson({ title, steps }, id) {
  let index = 0,
    step,
    done,
    frame;
  let at = 0,
    missed = false; // in a "play" step
  let held = 0; // seconds, in a "hold" step
  let shown = 0;
  const began = Date.now();

  const el = element(`<div class="page full"><div class="slot"></div><div><div class="text"></div>
    <div class="row"><button class="link go" data-do="next"></button><button class="link" data-do="back">Back</button><button class="link" data-do="hear">Hear it</button><button class="link" data-listen></button></div></div></div>`);
  const hands = new Hands(() => note(step.notes[at], 'screen'));
  const input = new Input({
    start: note,
    hear: heardPitch,
    expect: () => (step.type === 'play' ? step.notes[Math.min(at, step.notes.length - 1)] : step.note),
  });

  function say(text, wrong = false) {
    $('.say', el).textContent = text;
    $('.say', el).classList.toggle('wrong', wrong);
  }
  function update() {
    const last = index === steps.length - 1;
    $('[data-do=next]', el).textContent =
      done || step.type === 'say' ? (last ? 'Finish' : 'Next') : step.type === 'make' ? 'Show me' : 'Skip';
    $('[data-do=back]', el).hidden = !index || !id;
    $('[data-do=hear]', el).hidden = step.type !== 'play' && step.type !== 'hold';
    $$('.letters i', el).forEach(
      (letter, i) => (letter.className = done || i < at ? 'played' : i === at ? 'current' : ''),
    );
  }

  function open() {
    cancelAnimationFrame(frame);
    step = steps[index];
    done = missed = false;
    at = held = 0;
    const { type } = step,
      letters =
        type === 'play'
          ? `<div class="letters">${step.notes.map((n) => `<i>${noteName(n)}</i>`).join('')}</div>`
          : '';
    $('.text', el).innerHTML =
      `${letters}<small>${title}, step ${index + 1} of ${steps.length}</small><h1>${step.title}</h1><p>${step.text}</p>
      ${type === 'hold' ? '<div class="meter"><i></i></div>' : ''}<p class="say" role="status"></p>`;
    const below = type === 'find' && step.holes.includes('LT');
    const pose = below
      ? { tilt: 58, turn: 0.12, flip: Math.PI }
      : type === 'say'
        ? { tilt: 40, turn: index % 2 ? 0.55 : -0.5 }
        : { tilt: 64, turn: 0.1 * Math.sin(index * 2) };
    const holding = { press: () => input.press(step.note), release: () => input.release() };
    show(
      { width: 0.86, y: 0.53, ...pose },
      { hole: touchHole, body: touchBody, ...(type === 'hold' && holding) },
    );
    if (type === 'say') cover(fingering(step.note));
    if (type === 'hold') {
      cover(fingering(step.note));
      if (!ear.on) say('Press and hold the ocarina');
      let last = performance.now();
      const tick = (time) => {
        hold((time - last) / 1000);
        last = time;
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    if (type === 'find') {
      cover([]);
      want(step.holes, Object.fromEntries(step.holes.map((hole) => [hole, FINGER[hole[1]]])));
    }
    if (type === 'make') {
      cover(fingering(step.from));
      say(`You’re on ${fullName(step.from)}`);
    }
    if (type === 'play') prompt();
    update();
  }
  function next() {
    if (++index < steps.length) return open();
    if (id) {
      saved.lessons[id] = true;
      save();
      chime();
      react('spin');
      setTimeout(() => react('pop'), 400);
    } else
      toast(
        `${steps.length} fingerings in ${Math.round((Date.now() - began) / 1000)} seconds${shown ? `, ${shown} shown` : ''}`,
      );
    location.hash = '#/';
  }
  function good(text) {
    done = true;
    want([]);
    say(text);
    chime([79, 84]);
    react('good');
    update();
    const now = index;
    if (step.type === 'make') setTimeout(() => el.isConnected && index === now && next(), 750);
  }
  const wrong = (heard, wanted) => say(`That’s ${fullName(heard)}. ${change(heard, wanted).text}`, true);

  /* play: say what to do for the current note */
  function prompt() {
    const wanted = step.notes[at],
      from = step.notes[at - 1],
      moves = from && change(from, wanted);
    if (ear.on) {
      hands.left = [];
      want([]);
      cover(fingering(wanted), moves?.moving);
    } else hands.aim(from ?? wanted, wanted);
    say(
      !moves
        ? ear.on
          ? shape(wanted)
          : 'Touch the ocarina to blow'
        : from === wanted
          ? 'Same again: “too”'
          : moves.text,
    );
    update();
  }
  function note(heard, source) {
    if (done) return;
    if (step.type === 'hold') {
      if (heard === step.note) react('sound');
      else wrong(heard, step.note);
    }
    if (step.type === 'make' && heard === step.note) {
      cover(fingering(heard));
      good('That’s it');
    }
    if (step.type !== 'play') return;
    const wanted = step.notes[at],
      from = step.notes[at - 1];
    if (heard === wanted) {
      if (source === 'screen') blow(heard, { length: 0.45, volume: 0.26 });
      react('sound');
      if (from) recordMove(from, heard, !missed);
      missed = false;
      at++;
      if (at === step.notes.length) good('That’s it');
      else prompt();
    } else if (heard !== from) {
      missed = true;
      react('bad');
      wrong(heard, wanted);
    }
  }
  /* hold: fill the meter while the note lasts */
  function hold(passed) {
    if (done) return;
    const on = input.playing === step.note;
    held = Math.max(0, held + Math.min(0.25, passed) * (on ? 1 : -0.7));
    $('.meter i', el).style.width = `${Math.min(100, (100 * held) / step.seconds)}%`;
    if (on && !ear.on) react('breath', 0.1);
    if (held < step.seconds) return;
    react('breath', 0);
    good('Steady. Lovely.');
  }
  function heardPitch(pitch) {
    if (step.type !== 'hold' || pitch === null || done) return;
    const off = pitch - step.note;
    if (Math.abs(off) > 0.3 && Math.abs(off) < 1)
      say(off < 0 ? 'Sagging: a little more air' : 'Pushing: a little less air', true);
    else if (Math.abs(off) <= 0.3) say('Keep going');
  }

  function touchBody() {
    audio();
    if (done) return react('good');
    if (step.type === 'say') {
      blow(step.note, { length: 0.4, volume: 0.22 });
      react('sound');
    }
    if (step.type !== 'play') return;
    if (hands.left.length) hands.finish();
    else note(step.notes[at], 'screen');
  }
  function touchHole(hole, swept) {
    audio();
    if (done || step.type === 'say') return touchBody();
    if (step.type === 'find') {
      if (!step.holes.includes(hole)) return swept || react('bad');
      if (covered.has(hole)) return;
      cover([...covered, hole]);
      pluck(72 + 2 * covered.size, { at: now() });
      want(step.holes.filter((other) => !covered.has(other)));
      if (covered.size === step.holes.length) good('All covered');
    }
    if (step.type === 'make') {
      cover(covered.has(hole) ? [...covered].filter((other) => other !== hole) : [...covered, hole]);
      const made = noteFor(covered);
      if (!made) return say('');
      blow(made, { length: 0.4, volume: 0.22 });
      react('sound');
      if (made === step.note) good('That’s it');
      else say(`That makes ${fullName(made)}`);
    }
    if (step.type === 'play') {
      if (ear.on || !hands.left.length) return touchBody();
      if (hands.tap(hole) || swept) return;
      react('bad');
      say(`${capital(fingers([hole]))} stays where it is`, true);
    }
  }

  const ACTIONS = {
    back() {
      index--;
      open();
    },
    next() {
      if (step.type !== 'make' || done) return next();
      shown++;
      done = true;
      cover(fingering(step.note));
      say(shape(step.note));
      blow(step.note, { length: 0.7 });
      update();
    },
    hear() {
      const notes = step.notes ?? [step.note],
        length = step.notes ? 0.5 : 2;
      input.mute(true);
      notes.forEach((note, i) => blow(note, { at: now() + 0.05 + i * 0.55, length }));
      setTimeout(() => input.mute(false), notes.length * 550 + length * 500);
    },
  };
  el.addEventListener('click', ({ target }) => {
    const action = target.closest('[data-do]')?.dataset.do;
    if (!action) return;
    audio();
    ACTIONS[action]();
  });
  return {
    el,
    title,
    open,
    microphone: open,
    close() {
      cancelAnimationFrame(frame);
      input.close();
      react('breath', 0);
    },
  };
}

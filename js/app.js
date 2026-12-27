/* The front page, the Play page, and which page the address asks for. */
import { audio, blow, chime, pluck } from './audio.js';
import { Input, ear, toggleMicrophone } from './ear.js';
import {
  NOTES,
  capital,
  drawing,
  fingering,
  fullName,
  isNatural,
  noteFor,
  noteName,
  shape,
} from './fingering.js';
import { drill, lessons } from './lessons.js';
import { lesson } from './lesson.js';
import { maker } from './maker.js';
import { arrange } from './notation.js';
import { cover, covered, react, setSlot, show } from './ocarina.js';
import { player, warmUp } from './player.js';
import { PARTS, allSongs, findSong, nextStep, step } from './songs.js';
import { hardMoves, save, saved } from './store.js';
import { $, $$, dialog, element, escape, toast } from './ui.js';

/* ---- the ocarina as an instrument ---- */

/* Tap a hole to move one finger, hold the body to blow, or slide across it for a run. */
function instrument(input, changed = () => {}) {
  const scale = NOTES.filter(isNatural);
  const play = (note) => {
    if (note === input.pressed) return;
    input.press(note);
    cover(fingering(note));
    changed(note);
  };
  return {
    hole(hole) {
      audio();
      cover(covered.has(hole) ? [...covered].filter((other) => other !== hole) : [...covered, hole]);
      const note = noteFor(covered);
      if (note) blow(note, { length: 0.55, volume: 0.26 });
      else pluck(60, { volume: 0.04 });
      changed(note);
    },
    press(along, sliding) {
      audio();
      const note = sliding ? scale[Math.round(along * (scale.length - 1))] : noteFor(covered);
      if (note) play(note);
      else react('bad');
    },
    release: () => input.release(),
  };
}

/* ---- the front page ---- */

/* Sections that are open. The one with the next step starts open. */
const unfolded = new Set(['Your tunes']);
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function sections() {
  const practice = [
    { path: 'warm-up', title: 'Warm-up', about: 'The moves you find hardest' },
    { path: 'drill', title: 'Fingering drill', about: 'Eight notes, as fast as you can' },
  ];
  return [
    {
      name: 'Your tunes',
      items: saved.tunes.map(({ id }) => ({ path: `song/${id}`, ...step(`song/${id}`), about: '' })),
    },
    ...PARTS.map(({ name, steps }) => ({
      name,
      items: steps.map((path) => ({ path, ...step(path) })),
      counted: true,
    })),
    { name: 'Practice', items: practice },
  ].filter(({ items }) => items.length);
}
const list = (items) =>
  `<ul class="list">${items.map(({ path, title, about, state = '' }) => `<li><a href="#/${path}">${escape(title)}</a><span>${escape(about)}</span><span>${state}</span></li>`).join('')}</ul>`;

function home() {
  const next = nextStep(),
    parts = sections(),
    everything = parts.flatMap(({ items }) => items);
  const current = parts.find(({ items }) => items.some(({ path }) => path === next));
  if (current) unfolded.add(current.name);
  const begun = everything.some(({ state }) => state);
  const el = element(`<div class="page"><div class="slot"></div>
    <h1>Ocarina</h1><p>Learn the 12-hole, one tune at a time.</p>
    <div class="row">${next ? `<a class="link go" href="#/${next}">${begun ? `Carry on with ${escape(step(next).title)}` : 'Start with how to hold it'}</a>` : ''}
    <a class="link" href="#/add">${saved.draft && !saved.draft.id ? 'Carry on with your tune' : 'Add a tune'}</a></div>
    <input type="search" placeholder="Find a song" aria-label="Find a song" autocomplete="off" />
    <div class="songs"></div>
    <footer class="row"><a class="link" href="https://mcmanussliam.com/">Liam McManus</a><a class="link" href="https://github.com/mcmanussliam/ocarina">Source</a></footer></div>`);
  const songs = $('.songs', el);

  function draw(search = '') {
    const words = plain(search).split(/\s+/),
      found = everything.filter(({ title, about }) =>
        words.every((word) => plain(`${title} ${about}`).includes(word)),
      );
    if (search.trim())
      songs.innerHTML = found.length ? list(found) : '<p>No songs match. You can add it as a tune.</p>';
    else
      songs.innerHTML = parts
        .map(({ name, items, counted }) => {
          const done = items.filter(({ state }) => state).length;
          return `<details ${unfolded.has(name) ? 'open' : ''}><summary><h2>${name}</h2><span>${counted ? `${done} of ${items.length}` : items.length}</span></summary>${list(items)}</details>`;
        })
        .join('');
  }
  $('input', el).oninput = ({ target }) => draw(target.value);
  songs.addEventListener('click', ({ target }) => {
    const name = target.closest('summary')?.firstElementChild.textContent;
    if (name && !unfolded.delete(name)) unfolded.add(name);
  });
  draw();

  const input = new Input({
    start(note) {
      if (fingering(note)) cover(fingering(note));
      react('sound');
    },
  });
  return {
    el,
    open() {
      show({ tilt: 38, turn: -0.5, width: 0.95, y: 0.48 }, instrument(input));
      cover(fingering(79));
    },
    close: () => input.close(),
  };
}

/* ---- playing freely ---- */

/* The song whose opening matches the last few notes, in any key. */
function recognise(played) {
  const jumps = (notes) =>
    notes
      .slice(1)
      .map((note, i) => note - notes[i])
      .join();
  return allSongs().find((song) => {
    const opening = arrange(song)
      .notes.slice(0, 8)
      .map((n) => n.note);
    return opening.length >= 6 && jumps(played.slice(-opening.length)) === jumps(opening);
  });
}
const HINTS = [
  'Hold the ocarina to blow.',
  'Slide across it for a run.',
  'Tap a hole to move one finger.',
  'Play a tune you know and I’ll name it.',
];

function free() {
  const chart = NOTES.map(
    (note) =>
      `<button data-note="${note}" aria-label="${fullName(note)}: ${shape(note)}">${drawing(note)}${capital(fullName(note))}</button>`,
  ).join('');
  const el = element(`<div class="page free"><div class="slot"></div>
    <p class="hint" role="status"></p><div class="row"><button class="link" data-listen></button><button class="link" data-match>Match my ocarina</button></div>
    <h2>Fingerings</h2><p>White holes are covered. Sharps can vary by maker, so check the chart that came with yours.</p><div class="chart">${chart}</div></div>`);
  const letter = element('<div class="letter"></div>'),
    slot = $('.slot', el);
  let played = [],
    hints = 0,
    quiet;

  function hint(text) {
    $('.hint', el).textContent = text;
    clearTimeout(quiet);
    quiet = setTimeout(() => hint(HINTS[++hints % HINTS.length]), 5000);
  }
  function mark(note) {
    letter.textContent = note ? noteName(note) : '';
    $$('.chart button', el).forEach((b) => b.classList.toggle('current', Number(b.dataset.note) === note));
    hint(note ? `${capital(fullName(note))}.` : 'Not a note yet.');
  }
  const input = new Input({
    start(note) {
      if (!fingering(note)) return;
      cover(fingering(note));
      mark(note);
      react('sound');
      played = [...played.slice(-7), note];
      const song = recognise(played);
      if (!song) return;
      played = [];
      react('spin');
      react('pop');
      chime();
      toast(`That’s ${song.title}.`);
    },
    hear(pitch) {
      if (pitch === null || input.heard === null) return;
      const off = pitch - input.heard;
      hint(
        Math.abs(off) < 0.15
          ? `${capital(fullName(input.heard))}, in tune.`
          : off < 0
            ? 'A little more air.'
            : 'A little less air.',
      );
    },
  });
  el.addEventListener('click', ({ target }) => {
    if (target.closest('[data-match]')) return match();
    const note = Number(target.closest('[data-note]')?.dataset.note);
    if (!note) return;
    blow(note, { length: 0.7, volume: 0.28 });
    cover(fingering(note));
    mark(note);
    react('sound');
  });
  const microphone = () => {
    $('[data-match]', el).hidden = !ear.on;
    hint(ear.on ? 'Listening. Play any note.' : HINTS[0]);
  };
  return {
    el,
    title: 'Play',
    microphone,
    open() {
      $('#under').append(letter);
      new ResizeObserver(() => {
        const top = $('#under').getBoundingClientRect().top,
          r = slot.getBoundingClientRect();
        letter.style.transform = `translate(${r.left + r.width / 2}px, ${r.top - top + r.height * 0.2}px) translate(-50%, -50%)`;
        letter.style.fontSize = `${Math.min(r.height * 0.42, r.width * 0.5)}px`;
      }).observe(slot);
      show({ tilt: 56, turn: 0, width: 0.8, y: 0.69 }, instrument(input, mark));
      cover(fingering(79));
      mark(79);
      microphone();
    },
    close() {
      clearTimeout(quiet);
      input.close();
    },
  };
}

/* Find the key and tuning of the player's own ocarina from a long G. */
function match() {
  const box = dialog(
    `<h2>Play G and hold it</h2><p>${shape(79)}. This finds your ocarina’s key and tuning, so the site sounds in tune with you.</p>${drawing(79)}<div class="meter"><i></i></div>`,
  );
  const heard = [];
  const input = new Input({
    start() {},
    hear(_, pitch) {
      if (pitch === null) return heard.splice(-2);
      if (heard.length && Math.abs(heard.at(-1) - pitch) > 0.6) heard.length = 0;
      heard.push(pitch);
      $('.meter i', box).style.width = `${heard.length}%`;
      if (heard.length < 100) return;
      const middle = heard.slice(25).sort((a, b) => a - b)[37] - 79,
        key = Math.round(middle),
        cents = Math.round((middle - key) * 100);
      box.close();
      saved.tuning = Math.round(middle * 100) / 100;
      save();
      chime();
      react('spin');
      react('pop');
      toast(
        `In ${noteName(72 + key)}, ${Math.abs(cents) > 4 ? `${Math.abs(cents)} cents ${cents > 0 ? 'sharp' : 'flat'}` : 'in tune'}`,
      );
    },
  });
  box.addEventListener('close', () => input.close());
}

/* ---- pages ---- */

function pageFor(address) {
  const [kind, id] = address.replace('#/', '').split('/'),
    song = id && findSong(id);
  if (kind === 'play') return free();
  if (kind === 'song' && song) return player(song);
  if (kind === 'lesson' && lessons[id]) return lesson(lessons[id], id);
  if (kind === 'warm-up') return player(warmUp(hardMoves()));
  if (kind === 'drill') return lesson(drill());
  if (kind === 'add') return maker();
  if (kind === 'edit' && song?.mine) return maker(song);
  return home();
}

let page,
  wakeLock,
  scrolled = 0;

function go() {
  if (page && !page.title) scrolled = scrollY;
  page?.close();
  $('dialog')?.close();
  $('#under').replaceChildren();
  page = pageFor(location.hash);
  document.title = page.title ? `${page.title} | Ocarina` : 'Ocarina';
  document.body.classList.toggle('fixed', page.el.classList.contains('full'));
  $('main').replaceChildren(page.el);
  $$('nav a').forEach((a) =>
    a.setAttribute('aria-current', a.hash === (location.hash || '#/') ? 'page' : 'false'),
  );
  scrollTo(0, page.title ? 0 : scrolled);
  setSlot($('.slot', page.el));
  page.open();
  microphoneChanged();
}

/* Keep the screen on while it's listening or a song is open: hands are busy. */
async function stayAwake() {
  const needed = ear.on || page.el.classList.contains('song');
  if (needed) wakeLock ??= await navigator.wakeLock?.request('screen').catch(() => null);
  else {
    wakeLock?.release();
    wakeLock = null;
  }
}
function microphoneChanged() {
  $$('[data-listen]').forEach((button) => (button.textContent = ear.on ? 'Stop listening' : 'Listen'));
  stayAwake();
}
ear.changed = () => {
  microphoneChanged();
  page.microphone?.();
};

document.addEventListener('click', ({ target }) => target.closest('[data-listen]') && toggleMicrophone());
document.addEventListener('visibilitychange', () => {
  wakeLock = null;
  if (!document.hidden) stayAwake();
});
addEventListener('hashchange', go);
go();

/* Keep a copy of the site, so it opens at once and works offline. */
if (location.protocol === 'https:' || location.hostname === 'localhost')
  navigator.serviceWorker?.register('sw.js').catch(() => {});

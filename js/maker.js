/* The tune editor: tap notes in, play them, paste them or import them. */
import { audio, blow, now } from './audio.js';
import { Input, ear } from './ear.js';
import { NOTES, fingering, fullName, isNatural, noteName } from './fingering.js';
import { readLetters, readMidi, readPlaying } from './import.js';
import { arrange } from './notation.js';
import { cover, react, show } from './ocarina.js';
import { save, saved } from './store.js';
import { $, $$, dialog, element, escape, toast } from './ui.js';

const LENGTHS = [
  [0.5, '½'],
  [1, '1'],
  [1.5, '1½'],
  [2, '2'],
  [3, '3'],
  [4, '4'],
];
const TOO_WIDE =
  'That tune spans more notes than a 12-hole ocarina has. Trim it to one voice or one section.';

export function maker(song) {
  /* leaving without saving keeps the work for next time */
  const start = saved.draft && saved.draft.id === song?.id ? saved.draft : song;
  let notes = start?.notes ?? [],
    bpm = start?.bpm ?? 90,
    name = start?.title ?? '';
  let selected = -1,
    length = 1,
    recording = null,
    playing = null,
    sliding = null;
  const history = [];

  const link = (action, text) => `<button class="link" data-do="${action}">${text}</button>`;
  const title = song ? 'Edit tune' : 'Add a tune';
  const el = element(`<div class="page maker"><h1>${title}</h1>
    <div class="score"></div><p class="say" role="status"></p><div class="slot"></div>
    <div class="keys" role="group" aria-label="Notes">${NOTES.map((n) => `<button class="${isNatural(n) ? '' : 'pick'}" data-note="${n}" aria-label="Add ${fullName(n)}">${noteName(n)}</button>`).join('')}</div>
    <div class="row" role="group" aria-label="Note length in beats">${LENGTHS.map(([beats, text]) => `<button class="pick" data-length="${beats}">${text}</button>`).join('')}<button class="pick" data-do="rest">Rest</button></div>
    <div class="row">${link('hear', '')}${link('undo', 'Undo')}${link('remove', 'Delete')}${link('up', 'Up')}${link('down', 'Down')}</div>
    <div class="row"><button class="link go" data-do="save">Save</button>${link('record', '')}<button class="link" data-listen></button>${link('paste', 'Paste or import')}${link('clear', 'Clear')}</div></div>`);
  const score = $('.score', el);
  const say = (text) => ($('.say', el).textContent = text);

  const input = new Input({
    start(note, source, time) {
      if (!fingering(note)) return;
      cover(fingering(note));
      react('sound');
      if (!recording) return;
      recording.push({ note, start: time });
      say(`${recording.length} notes heard`);
    },
    stop(note, source, time) {
      if (recording?.length) recording.at(-1).end = time;
    },
  });

  /* Change the notes in a way that can be undone. */
  function edit(change) {
    history.push(notes);
    notes = change(notes.map((n) => ({ ...n })));
    draw();
  }
  function draw() {
    const pitches = notes.filter((n) => n.note).map((n) => n.note);
    const low = Math.min(...pitches, 76) - 1,
      high = Math.max(...pitches, 84) + 1;
    score.innerHTML = notes
      .map(({ note, length }, i) => {
        const height = note ? (note - low) / (high - low) : 0.5;
        return `<button data-index="${i}" class="${i === selected ? 'current' : note ? '' : 'pick'}" style="width: ${Math.max(36, length * 44)}px; bottom: ${height * 65}%" aria-label="${note ? fullName(note) : 'Rest'}, ${length} beats">${note ? noteName(note) : '–'}${length > 1 ? '<i></i>' : ''}</button>`;
      })
      .join('');
    if (selected < 0) score.scrollLeft = score.scrollWidth;
    else score.children[selected].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (notes[selected]?.note) cover(fingering(notes[selected].note) ?? []);
    const beats = notes[selected]?.length ?? length;
    $$('[data-length]', el).forEach((b) =>
      b.setAttribute('aria-pressed', Number(b.dataset.length) === beats),
    );
    $('[data-do=hear]', el).textContent = playing ? 'Stop' : 'Hear it';
    $('[data-do=record]', el).textContent = recording ? 'Stop recording' : 'Record';
    if (recording)
      say(
        ear.on
          ? 'Listening. Play your tune, then stop recording.'
          : 'Slide across the ocarina in time, then stop recording.',
      );
    else if (selected >= 0) say('Change this note’s length, or move or delete it');
    else
      say(
        notes.length
          ? `${pitches.length} notes. Tap any note to change it.`
          : 'Tap letters to add notes, or press Record and play.',
      );
  }
  const add = (note, length) =>
    edit((notes) => {
      if (selected < 0) return [...notes, { note, length }];
      return notes.toSpliced(++selected, 0, { note, length });
    });

  function hear() {
    const beat = 60 / bpm,
      starts = [];
    let time = now() + 0.1;
    selected = -1;
    playing = { sounds: [] };
    input.mute(true);
    for (const { note, length } of notes) {
      starts.push(time);
      if (note) playing.sounds.push(blow(note, { at: time, length: length * beat * 0.94 }));
      time += length * beat;
    }
    draw();
    playing.timer = setInterval(() => {
      if (now() > time) return stop();
      const current = starts.findLastIndex((start) => start <= now());
      [...score.children].forEach((item, i) => item.classList.toggle('current', i === current));
      score.children[current]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }, 60);
  }
  function stop() {
    if (!playing) return;
    clearInterval(playing.timer);
    playing.sounds.forEach((sound) => sound.stop());
    playing = null;
    input.mute(false);
    draw();
  }
  function record() {
    if (!recording) {
      recording = [];
      selected = -1;
      return draw();
    }
    const played = recording;
    recording = null;
    if (!played.length) return draw();
    const result = readPlaying(played);
    if (!notes.length) ({ bpm } = result);
    edit((notes) => [...notes, ...result.tune]);
  }

  /* Swap in a whole tune. */
  function take(tune, speed, title) {
    if (!tune.some((n) => n.note)) return toast('No notes found in that.');
    if (speed) bpm = Math.max(40, Math.min(200, speed));
    name ||= title ?? '';
    selected = -1;
    edit(() => tune);
    score.scrollLeft = 0;
    if (!arrange({ notes })) toast(TOO_WIDE);
  }
  function paste() {
    const box =
      dialog(`<h2>Paste or import</h2><p>Paste letter notes from a tab you have, such as G A B C5 or F# Bb. A dash after a note holds it longer.</p>
      <textarea placeholder="G A B - A G" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Letter notes"></textarea><button class="link go">Use these notes</button>
      <label class="link">Choose a MIDI file<input type="file" accept=".mid,.midi,audio/midi"></label>`);
    $('.go', box).onclick = () => {
      const tune = readLetters($('textarea', box).value);
      if (!tune.length) return toast('Type some letters from A to G first.');
      box.close();
      take(tune);
    };
    $('input', box).onchange = async ({ target: { files } }) => {
      try {
        const { tune, bpm } = readMidi(await files[0].arrayBuffer());
        box.close();
        take(tune, bpm, files[0].name.replace(/\.\w+$/, ''));
      } catch (error) {
        toast(
          error instanceof RangeError ? 'That file couldn’t be read. Try another MIDI file.' : error.message,
        );
      }
    };
  }
  function store() {
    if (notes.filter((n) => n.note).length < 3) return toast('Add at least three notes first.');
    if (!arrange({ notes })) return toast(TOO_WIDE);
    const box =
      dialog(`<h2>Name your tune</h2><input type="text" maxlength="60" value="${escape(name)}" placeholder="Tune name" aria-label="Tune name">
      <label><b>${bpm}</b> beats a minute<input type="range" min="40" max="200" step="2" value="${bpm}"></label><button class="link go">Save</button>`);
    const [text, speed] = $$('input', box);
    speed.oninput = () => ($('b', box).textContent = speed.value);
    text.onkeydown = ({ key }) => key === 'Enter' && $('.go', box).click();
    $('.go', box).onclick = () => {
      const tune = {
        id: song?.id ?? `my-${Date.now()}`,
        mine: true,
        title: text.value.trim() || 'My tune',
        by: 'Added by you',
        notes,
        bpm: Number(speed.value),
      };
      saved.tunes = [tune, ...saved.tunes.filter((other) => other.id !== tune.id)];
      saved.draft = null;
      history.length = 0;
      save();
      location.hash = `#/song/${tune.id}`;
    };
  }

  const shift = (by) => () => {
    if (selected < 0) selected = notes.length - 1;
    if (!notes[selected]?.note) return;
    edit((notes) => {
      notes[selected].note += by;
      return notes;
    });
    blow(notes[selected].note, { length: 0.3, volume: 0.22 });
  };
  const ACTIONS = {
    record,
    paste,
    save: store,
    up: shift(1),
    down: shift(-1),
    hear: () => (playing ? stop() : notes.length && hear()),
    rest: () => add(null, length),
    undo() {
      if (!history.length) return;
      notes = history.pop();
      selected = -1;
      draw();
    },
    remove() {
      if (!notes.length) return;
      const index = selected < 0 ? notes.length - 1 : selected;
      selected = -1;
      edit((notes) => notes.toSpliced(index, 1));
    },
    clear() {
      selected = -1;
      if (notes.length) edit(() => []);
    },
  };
  el.addEventListener('click', ({ target }) => {
    const { do: action, note, length: beats, index } = target.closest('button')?.dataset ?? {};
    audio();
    if (action !== 'hear') stop();
    if (action) ACTIONS[action]();
    else if (note) {
      blow(Number(note), { length: 0.35, volume: 0.24 });
      cover(fingering(Number(note)));
      add(Number(note), length);
    } else if (beats) {
      length = Number(beats);
      if (selected < 0) draw();
      else
        edit((notes) => {
          notes[selected].length = length;
          return notes;
        });
    } else if (target.closest('.score')) {
      selected = index === undefined || Number(index) === selected ? -1 : Number(index);
      if (notes[selected]?.note) blow(notes[selected].note, { length: 0.35, volume: 0.22 });
      draw();
    }
  });

  return {
    el,
    title,
    open() {
      const scale = NOTES.filter(isNatural);
      show(
        { tilt: 58, turn: 0, width: 0.9, y: 0.48 },
        {
          press(along) {
            audio();
            const note = scale[Math.round(along * (scale.length - 1))];
            if (note !== sliding) input.press(note);
            sliding = note;
          },
          release() {
            sliding = null;
            input.release();
          },
        },
      );
      cover(fingering(79));
      draw();
    },
    microphone: draw,
    close() {
      stop();
      input.close();
      if (!history.length) return;
      saved.draft = notes.length ? { id: song?.id, notes, bpm, title: name } : null;
      save();
    },
  };
}

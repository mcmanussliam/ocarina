/* A song. "Learn" waits for each note, "In time" keeps the beat and "From memory" hides the answers. */
import { audio, blow, chime, now, pluck } from './audio.js';
import { chords, clicks } from './backing.js';
import { Input, ear } from './ear.js';
import { capital, change, fingering, fingers, fullName, noteFor, noteName, shape } from './fingering.js';
import { Hands } from './hands.js';
import { arrange } from './notation.js';
import { cover, covered, react, setSlot, show, want } from './ocarina.js';
import { createRibbon } from './ribbon.js';
import { nextStep, step } from './songs.js';
import { recordMove, save, saved } from './store.js';
import { $, $$, dialog, element, escape, toast } from './ui.js';

const LEARN = 0,
  IN_TIME = 1,
  MEMORY = 2;

export function player(song) {
  const tune = arrange(song),
    { notes, phrases } = tune,
    end = notes.length;
  let mode = LEARN;
  let at = 0; // the current note
  let range = [0, end],
    looping = false,
    rounds = 0;
  let results = [],
    slips = notes.map(() => 0); // how each note went, and how many tries it took
  let peeked = false,
    peeks = 0;
  let run = null; // set while something is keeping time
  let recent = [],
    wrongSince = 0,
    stuck = 0,
    drifting = 0; // what the microphone has heard
  let speed = saved.speeds[song.id] ?? 1;

  const link = (action, text, kind = 'link') =>
    `<button class="${kind}" data-do="${action}">${text}</button>`;
  const el = element(`<div class="page full song">
    <header><h1>${escape(song.title)}</h1><small>${escape(song.by ?? '')}</small>${link('phrase', '', 'pick')}</header>
    <div class="lane"></div>
    <div class="words" aria-live="polite"><p class="lead"></p><p class="more"></p>${link('start', 'Start', 'link go')}${link('peek', 'Show this note')}</div>
    <div class="slot"></div>
    <div class="tools">
      <div class="row" role="group" aria-label="How to practise">${['Learn', 'In time', 'From memory'].map((name, i) => `<button class="pick" data-mode="${i}">${name}</button>`).join('')}</div>
      <div class="row">${link('hear', '')}${link('loop', '')}<button class="link" data-listen></button>${link('options', 'Options')}</div>
    </div></div>`);
  const button = (action) => $(`[data-do=${action}]`, el);
  let ribbon;
  const hands = new Hands(played);
  const input = new Input({
    start: heardNote,
    hear: heardPitch,
    expect: () => notes[Math.min(at, end - 1)].note,
  });

  const phraseAt = (i) => phrases.findIndex(([a, b]) => i >= a && i < b);
  const before = () => (at > range[0] ? notes[at - 1].note : null);
  const hidden = () => mode === MEMORY && !peeked;

  function say(lead, more = '', wrong = false) {
    if (lead !== null) $('.lead', el).textContent = lead;
    $('.more', el).textContent = more;
    $('.more', el).classList.toggle('wrong', wrong);
  }
  const pose = () =>
    show(
      { tilt: 62 + 4 * Math.sin(at * 1.3), turn: 0.13 * Math.sin(at * 1.7), width: 0.96, y: 0.48 },
      { hole: touchHole, body: touchBody },
    );
  const follow = () =>
    ribbon.move(notes[Math.min(at, end - 1)].time, notes[Math.min(at, end - 1)].note, true);

  /* Bring the screen up to date with everything above. */
  function update() {
    const phrase = phraseAt(Math.min(at, end - 1)),
      whole = phrases.length < 2 || mode === MEMORY;
    button('phrase').hidden = button('loop').hidden = whole;
    button('phrase').textContent =
      `${looping ? 'Looping phrase' : 'Phrase'} ${phrase + 1} of ${phrases.length}`;
    button('loop').textContent = looping ? 'Stop looping' : 'Loop';
    button('hear').textContent = run?.demo ? 'Stop' : 'Hear it';
    button('start').textContent = run ? 'Stop' : 'Start';
    button('start').hidden = mode !== IN_TIME || Boolean(run?.demo);
    button('peek').hidden = !hidden() || Boolean(run) || at >= end;
    $$('[data-mode]', el).forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.mode) === mode));
    ribbon.paint(at, results, mode === MEMORY && !run, peeked);
  }
  /* Say what to do for the current note. */
  function prompt() {
    update();
    follow();
    if (at >= end) return;
    const { note } = notes[at],
      from = before(),
      next = notes[at + 1]?.note;
    const moves = from === null ? null : change(from, note);
    want([]);
    hands.left = [];
    if (hidden()) {
      if (at) say('');
      else
        say(
          'From memory',
          ear.on ? 'Play the whole tune' : 'Set the fingers yourself. Touch the ocarina to repeat a note.',
        );
    } else if (mode === MEMORY) {
      cover(fingering(note));
      say(shape(note));
    } else if (mode === IN_TIME) {
      cover(fingering(note), moves?.moving);
      say('Play it in time', ear.on ? 'Play along on your ocarina' : 'Touch the ocarina on every note');
    } else if (ear.on) {
      cover(fingering(note), moves?.moving);
      say(
        !moves ? shape(note) : from === note ? 'Same again: “too”' : moves.text,
        next && next !== note && at + 1 < range[1]
          ? `Then ${noteName(next)}: ${change(note, next).text.toLowerCase()}`
          : '',
      );
    } else {
      hands.aim(from ?? note, note);
      if (!moves) say('Touch the ocarina to blow', shape(note));
      else if (from === note) say('Same again', 'Touch the ocarina');
      else say(moves.text);
    }
  }
  function restart() {
    stop();
    [at] = range;
    results = [];
    slips.fill(0);
    rounds = peeks = 0;
    peeked = false;
    if (mode === MEMORY) cover([]);
    pose();
    prompt();
  }

  /* ---- Learn and From memory: wait for the right note ---- */

  function advance() {
    if (before() !== null) recordMove(before(), notes[at].note, !slips[at]);
    results[at++] = true;
    peeked = false;
    stuck = wrongSince = 0;
    if (at < range[1]) {
      react('lean', Math.sign(notes[at].note - notes[at - 1].note) / 2);
      pose();
      return prompt();
    }
    if (!looping) return finish(learned());
    rounds++;
    chime([79, 84]);
    update();
    setTimeout(() => {
      if (!looping || at < range[1]) return;
      [at] = range;
      results = [];
      prompt();
      say(null, rounds === 1 ? 'Once through. Again.' : `${rounds} times through`);
    }, 500);
  }
  function slip() {
    react('bad');
    slips[at]++;
  }
  function wrongNote(note) {
    slip();
    const to = change(note, notes[at].note).text;
    if (hidden()) say(null, 'Not that one', true);
    else
      say(
        null,
        note === before() ? `Still on ${noteName(note)}. ${to}` : `That’s ${fullName(note)}. ${to}`,
        true,
      );
  }

  function heardNote(note) {
    if (run || mode === IN_TIME || at >= range[1]) return;
    recent = [...recent.slice(-3), note];
    if (note === notes[at].note) {
      react('sound');
      return advance();
    }
    /* If the last few notes fit a little further on, or back at the start of the phrase or tune, the
       player has moved there. Notes they skipped count as slips. */
    const fits = (from, count) =>
      recent.length >= count &&
      from + count <= range[1] &&
      recent.slice(-count).every((n, i) => notes[from + i].note === n);
    const ahead = [2, 3, 3, 3, 3, 3].map((count, i) => [at + 1 + i, count]);
    const back = [phrases[phraseAt(at)][0], range[0]]
      .filter((from) => from + 4 < at)
      .map((from) => [from, 4]);
    const found = [...ahead, ...back].find((place) => fits(...place));
    if (!found) {
      wrongSince = now();
      return;
    }
    const [from, count] = found;
    for (let i = at; i < from; i++) {
      results[i] = false;
      slips[i]++;
    }
    if (from < at) results.length = from;
    for (let i = from; i < from + count; i++) results[i] = true;
    at = from + count - 1;
    recent = [];
    advance();
  }
  function heardPitch(pitch) {
    const target = notes[Math.min(at, end - 1)].note,
      { heard } = input;
    ribbon?.hear(pitch === null ? null : pitch - target);
    if (pitch === null) drifting = 0;
    if (pitch === null || run || mode === IN_TIME || at >= range[1]) return;
    /* a wrong note has to last a moment before it's worth mentioning */
    if (wrongSince && now() - wrongSince > 0.28 && heard !== null && heard !== target) {
      wrongSince = 0;
      if (heard !== before()) wrongNote(heard);
    }
    const off = Math.abs(pitch - target);
    drifting = off > 0.42 && off < 0.75 ? drifting + 1 : 0;
    if (drifting === 16)
      say(null, pitch < target ? 'Nearly: a little more air' : 'Nearly: a little less air', true);
    if (heard === target && before() === target && ++stuck === 55) say(null, 'Tongue it again: “too”');
  }

  /* ---- playing by touch ---- */

  function played() {
    if (!ear.on) blow(notes[at].note, { length: Math.min(1.1, 0.25 + notes[at].length * 0.3), volume: 0.26 });
    react('sound');
    advance();
  }
  function touchHole(hole, swept) {
    audio();
    if (at >= range[1] || (swept && (run || mode === IN_TIME))) return;
    if (run || mode === IN_TIME || (!hidden() && (ear.on || !hands.left.length))) return touchBody();
    if (hidden()) {
      cover(covered.has(hole) ? [...covered].filter((other) => other !== hole) : [...covered, hole]);
      if (noteFor(covered) === notes[at].note && notes[at].note !== before()) played();
      else pluck(64, { volume: 0.04 });
    } else if (!hands.tap(hole) && !swept) {
      slip();
      say(null, `${capital(fingers([hole]))} stays where it is`, true);
    }
  }
  function touchBody() {
    audio();
    if (at >= range[1]) return;
    if (run) return run.demo ? undefined : tapBeat();
    if (mode === IN_TIME) return start(false);
    if (hidden()) {
      const note = noteFor(covered);
      if (note === notes[at].note) return played();
      if (!note) return;
      blow(note, { length: 0.3, volume: 0.2 });
      return wrongNote(note);
    }
    if (hands.left.length) hands.finish();
    else played();
  }

  /* ---- keeping time: hearing the tune, and playing along ---- */

  function start(demo) {
    stop();
    audio();
    const [from, to] = looping
      ? range
      : demo && mode === LEARN
        ? phrases[phraseAt(Math.min(at, end - 1))]
        : [0, end];
    const { beats, pickup } = tune,
      pulse = song.pulse ?? 1,
      perSecond = (song.bpm / 60) * speed;
    const first = notes[from].time,
      last = notes[to - 1].time + notes[to - 1].length;
    /* count in whole bars from a barline, even when the tune starts before one */
    let countFrom = (from ? first : pickup) - beats;
    while ((first - countFrom) / perSecond < 1.5) countFrom -= beats;
    if (demo) countFrom = first - 0.25;

    const inside = ([beat]) => beat > first - 0.01 && beat < last - 0.01;
    const sounds = [];
    if (demo || !ear.on) sounds.push(...chords(tune, pulse).filter(inside));
    else sounds.push(...clicks(from ? first : pickup, last, pulse, false).filter(inside));
    if (demo)
      for (const { note, time, length } of notes.slice(from, to))
        sounds.push([time, (at) => blow(note, { at, length: (length / perSecond) * 0.93 })]);
    else sounds.push(...clicks(countFrom, first, pulse, true));
    sounds.sort((a, b) => a[0] - b[0]);

    run = {
      demo,
      from,
      to,
      first,
      last,
      pulse,
      perSecond,
      sounds,
      countFrom,
      began: now() + 0.12,
      playing: [],
      held: notes.map(() => 0),
      joined: false,
      back: at,
      frame: 0,
      clock: now(),
    };
    input.mute(demo);
    at = from;
    results = [];
    want([]);
    say('', demo || ear.on ? '' : 'Touch the ocarina on every note');
    showNote();
    update();
    run.frame = requestAnimationFrame(tick);
  }
  function stop() {
    if (!run) return;
    cancelAnimationFrame(run.frame);
    for (const sound of run.playing) sound.stop();
    run = null;
    ribbon.count(null);
    input.mute(false);
  }
  const position = () => run.countFrom + (now() - run.began) * run.perSecond;

  function showNote() {
    const { note } = notes[at],
      from = at > run.from ? notes[at - 1].note : null,
      next = at + 1 < run.to ? notes[at + 1].note : note;
    cover(fingering(note), from ? change(from, note).moving : []);
    if (from) react('lean', Math.sign(note - from) * 0.45);
    if (run.demo) {
      react('sound');
      say(shape(note));
    } else say(change(note, next).text, $('.more', el).textContent);
  }
  function tick() {
    const { demo, to, first, last, pulse, perSecond, sounds, playing } = run;
    const beat = position(),
      passed = Math.min(0.1, now() - run.clock);
    run.clock = now();
    while (sounds.length && (sounds[0][0] - beat) / perSecond < 0.28) {
      const [time, play] = sounds.shift();
      playing.push(play(run.began + (time - run.countFrom) / perSecond));
    }
    playing.splice(0, playing.length - 60);

    const bar = Math.round(tune.beats / pulse),
      left = Math.ceil((first - beat) / pulse - 0.02);
    ribbon.count(!demo && beat < first ? left % bar || bar : null);
    ribbon.move(beat, notes[at].note, false);

    /* show each fingering a moment early, so fingers can be ready */
    let current = at;
    while (
      current < to - 1 &&
      notes[current + 1].time - Math.min(0.14 * perSecond, notes[current].length * 0.4) <= beat
    )
      current++;
    if (current !== at) {
      if (demo) for (let i = at; i < current; i++) results[i] = true;
      at = current;
      showNote();
      update();
    }
    if (!demo) judge(beat, passed);
    if (beat > last + (demo ? 0.1 : 0.25 * perSecond)) {
      if (demo) return cancel();
      const result = timed();
      stop();
      return finish(result);
    }
    run.frame = requestAnimationFrame(tick);
  }
  /* A note counts once it has been held for part of its length. */
  function judge(beat, passed) {
    const { from, to, perSecond, held } = run,
      heardAt = beat - 0.1 * perSecond;
    if (input.heard !== null && beat > run.first - 0.5) run.joined = true;
    for (let i = Math.max(from, at - 3); i < Math.min(to, at + 2); i++) {
      const { note, time, length } = notes[i];
      if (input.heard === note && heardAt >= time - 0.12 * perSecond && heardAt < time + length)
        held[i] += passed;
      if (results[i] !== undefined) continue;
      const late = ear.on ? time + length : time + 0.27 * perSecond;
      if (held[i] >= Math.min(0.28, (length / perSecond) * 0.38)) {
        results[i] = true;
        react('sound');
        update();
      } else if (heardAt > late && run.joined) {
        results[i] = false;
        update();
      }
    }
  }
  /* By touch, any tap near the start of a note plays it. */
  function tapBeat() {
    const beat = position(),
      { from, to, perSecond, playing } = run;
    if (beat < run.first - 0.35 * perSecond) return;
    run.joined = true;
    let best = -1,
      least = 0.24 * perSecond;
    for (let i = Math.max(from, at - 3); i < Math.min(to, at + 4); i++) {
      const away = Math.abs(beat - notes[i].time);
      if (results[i] === undefined && away < least) [best, least] = [i, away];
    }
    if (best < 0) return react('bad');
    results[best] = true;
    react('sound');
    playing.push(blow(notes[best].note, { length: (notes[best].length / perSecond) * 0.85, volume: 0.26 }));
    update();
  }
  /* Stop, and go back to where the player was. */
  function cancel() {
    const back = run.demo ? run.back : range[0];
    stop();
    at = back;
    results = notes.slice(0, at).map(() => true);
    prompt();
  }

  /* ---- the end of a run ---- */

  /* How it went: a line to show, and the level reached if any. */
  function learned() {
    const total = slips.filter(Boolean).length;
    if (mode === LEARN)
      return {
        reached: LEARN,
        line: total
          ? `Every note found, with ${total} ${total === 1 ? 'slip' : 'slips'} on the way.`
          : 'Every note found, first time.',
      };
    if (peeks > Math.max(1, end / 12))
      return { line: `You peeked ${peeks} times. Run it once more in Learn, then try again.` };
    return {
      reached: MEMORY,
      line: peeks
        ? `From memory, with ${peeks === 1 ? 'one peek' : `${peeks} peeks`}.`
        : 'All of it, from memory.',
    };
  }
  function timed() {
    const { from, to, joined } = run;
    if (!joined) return { unheard: true, line: 'I couldn’t hear you, so you decide. How was that?' };
    let good = 0;
    for (let i = from; i < to; i++) {
      if (results[i]) good++;
      else slips[i]++;
      if (i > from) recordMove(notes[i - 1].note, notes[i].note, Boolean(results[i]));
    }
    const percent = Math.round((100 * good) / (to - from));
    if (percent < 80) return { line: `${percent}% of the notes landed in time.` };
    if (to - from < end) return { line: `${percent}% on that phrase. Now try the whole tune.` };
    if (speed < 0.95)
      return { line: `${percent}% at ${Math.round(speed * 100)}% speed. Try it a notch faster.` };
    return { reached: IN_TIME, line: `${percent}% of the notes, in time.` };
  }
  function reach(level) {
    if (song.practice || level === undefined) return;
    const progress = (saved.progress[song.id] ??= [false, false, false]);
    progress[level] = true;
    if (level === MEMORY) progress[LEARN] = true;
  }

  function finish({ reached, unheard, line }) {
    reach(reached);
    save();
    if (looping && mode === IN_TIME) {
      restart();
      return say(null, unheard ? '' : line);
    }
    const again =
      (nextMode = mode) =>
      () => {
        over.replaceWith(el);
        mode = nextMode;
        open();
      };
    const leave =
      (path = '') =>
      () =>
        (location.hash = `#/${path}`);
    const trouble = phrases.map(([a, b]) => slips.slice(a, b).filter(Boolean).length),
      worst = trouble.indexOf(Math.max(...trouble));
    const next = song.practice ? null : nextStep(`song/${song.id}`);
    const choices = [];
    if (unheard)
      choices.push(
        [
          'In time, start to finish',
          () => {
            if (speed >= 0.95) reach(IN_TIME);
            save();
            leave()();
            toast(speed >= 0.95 ? 'Saved: in time' : 'Good. Now try it at full speed.');
          },
        ],
        ['Not yet: go again', again()],
      );
    else {
      if (trouble[worst] > 1 && phrases.length > 1)
        choices.push([
          `Loop the hard bit: phrase ${worst + 1}`,
          () => {
            range = phrases[worst];
            looping = true;
            again(LEARN)();
          },
        ]);
      else if (reached === LEARN) choices.push(['Play it in time', again(IN_TIME)]);
      else if (reached === IN_TIME) choices.push(['Play it from memory', again(MEMORY)]);
      else if (reached === MEMORY && next) choices.push([`Next: ${step(next).title}`, leave(next)]);
      choices.push(['Play it again', again()], ['Done', leave()]);
    }
    const over = element(
      `<div class="page full end"><div class="slot"></div><div><h1>${escape(song.title)}</h1><p role="status">${line}</p><div class="row"></div></div></div>`,
    );
    choices.forEach(([text, act], i) => {
      const choice = element(`<button class="link${i ? '' : ' go'}">${escape(text)}</button>`);
      choice.onclick = act;
      $('.row', over).append(choice);
    });
    el.replaceWith(over);
    $('#under').replaceChildren();
    setSlot($('.slot', over));
    const celebrate = () => {
      react('pop');
      chime([60, 64, 67, 72]);
    };
    show({ tilt: 36, turn: -0.55, width: 0.84, y: 0.54 }, { hole: celebrate, body: celebrate });
    cover(fingering(79));
    react('spin');
    setTimeout(() => react('pop'), 420);
    chime(reached === undefined ? [79, 84] : [79, 84, 88, 91]);
  }

  function options() {
    const { shift } = tune,
      moved = Math.abs(shift);
    const box = dialog(`<h2>Options</h2>
      <label>Speed <b>${Math.round(speed * 100)}%</b><input type="range" min="40" max="120" step="5" value="${speed * 100}"></label>
      ${shift ? `<p>Moved ${moved} semitone${moved > 1 ? 's' : ''} ${shift > 0 ? 'up' : 'down'} to fit your ocarina.</p>` : ''}
      ${song.mine ? `<a class="link" href="#/edit/${song.id}">Edit this tune</a><button class="link" data-delete>Delete it</button>` : ''}`);
    $('input', box).oninput = ({ target }) => {
      speed = target.value / 100;
      $('b', box).textContent = `${target.value}%`;
      saved.speeds[song.id] = speed;
      save();
    };
    if (song.mine)
      $('[data-delete]', box).onclick = () => {
        saved.tunes = saved.tunes.filter((other) => other.id !== song.id);
        save();
        location.hash = '#/';
      };
  }

  const ACTIONS = {
    options,
    hear: () => (run ? cancel() : start(true)),
    start: () => (run ? cancel() : start(false)),
    peek() {
      peeks++;
      peeked = true;
      prompt();
    },
    phrase() {
      range = phrases[(phraseAt(Math.min(at, end - 1)) + 1) % phrases.length];
      const [first] = range;
      if (!looping) range = [0, end];
      restart();
      if (looping) return;
      at = first;
      prompt();
    },
    loop() {
      looping = !looping;
      range = looping ? phrases[phraseAt(Math.min(at, end - 1))] : [0, end];
      restart();
    },
  };
  el.addEventListener('click', ({ target }) => {
    const { do: action, mode: chosen } = target.closest('button')?.dataset ?? {};
    if (!action && !chosen) return;
    audio();
    if (chosen) {
      mode = Number(chosen);
      if (mode === MEMORY) [range, looping] = [[0, end], false];
      return restart();
    }
    if (action === 'options' && run) cancel();
    ACTIONS[action]();
  });

  function open() {
    setSlot($('.slot', el));
    ribbon = createRibbon(notes, $('.lane', el));
    restart();
  }
  return {
    el,
    title: song.title,
    open,
    microphone() {
      if (run) cancel();
      else if (el.isConnected) prompt();
    },
    close() {
      stop();
      input.close();
    },
  };
}

/* A minute of the moves that trip the player up. */
export function warmUp(hardMoves) {
  const easy = [
    [79, 81],
    [81, 83],
    [79, 77],
    [83, 84],
    [76, 74],
  ];
  const moves = [
    ...hardMoves,
    ...easy.filter((move) => !hardMoves.some((hard) => String(hard) === String(move))),
  ].slice(0, 4);
  return {
    id: 'warm-up',
    title: 'Warm-up',
    by: hardMoves.length ? 'Built from the moves you miss most' : 'Easy neighbours to start with',
    practice: true,
    bpm: 88,
    notes: moves.flatMap(([a, b]) =>
      [a, b, a, b, a, a, b].map((note, i) => ({ note, length: i === 6 ? 2 : 1 })),
    ),
  };
}

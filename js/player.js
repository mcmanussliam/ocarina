/* A song. "Learn" waits for each note, "In time" keeps the beat and "From memory" hides the answers. */
import { audio, blow, chime, now, pluck } from './audio.js';
import { chords, clicks } from './backing.js';
import { Input, ear } from './ear.js';
import {
  capital,
  change,
  correct,
  fingering,
  fingers,
  fullName,
  noteFor,
  noteName,
  shape,
} from './fingering.js';
import { findKey, place } from './follow.js';
import { Hands } from './hands.js';
import { arrange } from './notation.js';
import { cover, covered, react, setSlot, show, want } from './ocarina.js';
import { createRibbon } from './ribbon.js';
import { nextStep, step } from './songs.js';
import { middle } from './pitch.js';
import { recordMove, save, saved } from './store.js';
import { swipe } from './swipe.js';
import { expected, forget, guessKey, keyFrom, known, nearest, tuned, tuning } from './tuning.js';
import { $, $$, dialog, element, escape, toast } from './ui.js';

const LEARN = 0,
  IN_TIME = 1,
  MEMORY = 2;

export function player(song) {
  const tune = arrange(song),
    { notes, phrases } = tune,
    end = notes.length;
  let mode = LEARN;
  let at = 0, // the current note
    entry = 0; // the note the player started from
  let range = [0, end],
    looping = false,
    rounds = 0;
  let results = [],
    slips = notes.map(() => 0); // how each note went, and how many tries it took
  let peeked = false,
    peeks = 0,
    swiping = false;
  let run = null; // set while something is keeping time
  let played = [], // the pitches of the last few tones heard
    lastWrong = null, // the last tone, if it was wrong
    doubted = null, // the pitch of the last wrong tone at this note
    times = 0, // how many times it's been played
    skipped = null, // a note they went past
    lastEnded = 0,
    sinceRest = 0, // how many tones there have been since they last stopped
    asked = 0; // when it last said that it can't hear
  let wrong = [], // what was heard instead of each note
    pitches = {}; // how each note came out
  let speed = saved.speeds[song.id] ?? 1;

  const link = (action, text, kind = 'link') =>
    `<button class="${kind}" data-do="${action}">${text}</button>`;
  const el = element(`<div class="page full song">
    <header><h1>${escape(song.title)}</h1><small>${escape(song.by ?? '')}</small>${link('options', '', 'pick')}</header>
    <div class="lane"></div>
    <input class="map" type="range" min="0" max="${end - 1}" aria-label="Place in the tune">
    <div class="words" aria-live="polite"><p class="lead"></p><p class="more"></p>${link('start', 'Start', 'link go')}${link('peek', 'Show this note')}</div>
    <div class="slot"></div>
    <div class="tools">
      <div class="row" role="group" aria-label="How to practise">${['Learn', 'In time', 'From memory'].map((name, i) => `<button class="pick" data-mode="${i}">${name}</button>`).join('')}</div>
      <div class="row">${link('hear', '')}${link('loop', '')}<button class="link" data-listen></button></div>
    </div></div>`);
  const button = (action) => $(`[data-do=${action}]`, el),
    map = $('.map', el);
  let ribbon;
  const hands = new Hands(touched);
  const input = new Input({
    start() {},
    stop: toneEnded,
    judge: heardTone,
    hear: heardPitch,
    expect: () => notes[Math.min(at, end - 1)].note,
  });

  const phraseAt = (i) => phrases.findIndex(([a, b]) => i >= a && i < b);
  const before = () => (at > entry ? notes[at - 1].note : null);
  const hidden = () => mode === MEMORY && !peeked;
  const waiting = () => !swiping && at < range[1];

  function say(lead, more = '', wrong = false) {
    if (lead !== null) $('.lead', el).textContent = lead;
    $('.more', el).textContent = more;
    $('.more', el).classList.toggle('wrong', wrong);
  }
  const pose = () =>
    show(
      { tilt: 62 + 4 * Math.sin(at * 1.3), turn: 0.13 * Math.sin(at * 1.7), width: 0.96, y: 0.48 },
      { hole: touchHole, body: touchBody, drag },
    );
  const follow = () =>
    ribbon.move(notes[Math.min(at, end - 1)].time, notes[Math.min(at, end - 1)].note, true);

  /* Bring the screen up to date with everything above. */
  function update() {
    button('options').textContent = `${Math.round(speed * 100)}% speed`;
    button('loop').hidden = phrases.length < 2 || mode === MEMORY;
    button('loop').textContent = looping ? 'Stop looping' : 'Loop phrase';
    button('hear').textContent = run?.demo ? 'Stop' : 'Hear it';
    button('start').textContent = run ? 'Stop' : 'Start';
    button('start').hidden = mode !== IN_TIME || Boolean(run?.demo);
    button('peek').hidden = !hidden() || Boolean(run) || at >= end;
    $$('[data-mode]', el).forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.mode) === mode));
    ribbon.paint(at, results, mode === MEMORY && !run, peeked, range);
    drawMap();
  }
  /* The whole tune as a line, with a gap between phrases. Notes turn white once they're played, unless
     they took more than one try. */
  function drawMap() {
    const here = Math.min(at, end - 1),
      stops = [];
    notes.forEach((_, i) => {
      const clean = results[i] && !slips[i],
        looped = !looping || (i >= range[0] && i < range[1]);
      const colour = clean ? 'var(--ink)' : looped ? 'var(--line)' : 'var(--fill)';
      const [start, stop] = [i, i + 1].map((n) => `${(100 * n) / end}%`);
      const gap = phrases.some(([, last]) => last === i + 1 && last < end) ? ' - 4px' : '';
      stops.push(`${colour} ${start} calc(${stop}${gap})`);
      if (gap) stops.push(`#0000 calc(${stop} - 4px) ${stop}`);
    });
    map.value = here;
    map.ariaValueText = `Phrase ${phraseAt(here) + 1} of ${phrases.length}, ${fullName(notes[here].note)}`;
    map.style.backgroundImage = `linear-gradient(90deg, ${stops.join()})`;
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
      if (at > entry) say('');
      else
        say(
          'From memory',
          ear.on ? 'Play on from here' : 'Set the fingers yourself. Touch the ocarina to repeat a note.',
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
  /* Begin again, from where the player last started. */
  function forgetTones() {
    played = [];
    lastWrong = doubted = skipped = null;
    input.clear();
  }
  function restart() {
    dragging.stop();
    swiping = false;
    stop();
    at = entry;
    results = [];
    slips.fill(0);
    wrong = [];
    pitches = {};
    forgetTones();
    rounds = peeks = 0;
    peeked = false;
    if (mode === MEMORY) cover([]);
    pose();
    prompt();
  }

  /* ---- Learn and From memory: wait for the right note ---- */

  function advance() {
    if (before() !== null) recordMove(before(), notes[at].note, !slips[at]);
    results[at] = !slips[at];
    at++;
    peeked = false;
    doubted = null;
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
      at = entry = range[0];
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
        note === before() ? `Still on ${noteName(note)}. ${to}` : correct(note, notes[at].note),
        true,
      );
  }

  /* ---- listening ---- */

  /* A new tone, or one that has bent. In time, judge() decides if it's right. */
  function heardTone(tone, bent) {
    if (run || mode === IN_TIME || !waiting()) return nearest(tone.pitch);
    played = [...played.slice(bent ? -5 : -4, bent ? -1 : undefined), tone.pitch];
    if (!bent) sinceRest = tone.began - lastEnded > 0.4 ? 1 : sinceRest + 1;
    let found = place(notes, {
      played,
      at,
      before: input.before,
      flowing: lastWrong && lastWrong.ended - lastWrong.began < 1 && tone.began - lastWrong.ended < 0.3,
      skipped,
      starts: sinceRest === 4 ? [phrases[phraseAt(at)][0], range[0]] : [],
      end: range[1],
    });
    const other = !found && known() < 4 ? findKey(notes, played, at) : null;
    if (other) {
      rekey(other.shift);
      found = [other.from, other.from + 5];
    }
    if (!found) return nearest(tone.pitch);
    accept(tone, ...found);
    return input.before.note;
  }
  /* It's an ocarina in another key, so those weren't mistakes. */
  function rekey(shift) {
    forget();
    guessKey(keyFrom(shift));
    slips.fill(0);
    wrong = [];
  }
  /* These notes were right. Any that were passed over count as slips. */
  function accept(tone, from, to) {
    const certain = from === at && !lastWrong;
    /* two notes the same may have run together, and that's no mistake */
    const ranOn = from === at + 1 && !lastWrong && input.before?.note === notes[at].note;
    if (ranOn) results[at] = true;
    skipped = from === at + 1 && !ranOn ? at : null;
    for (let i = ranOn ? from : at; i < from; i++) {
      results[i] = false;
      if (!slips[i]++) wrong[i] = lastWrong ? nearest(lastWrong.pitch) : null;
    }
    /* a quick mistake, put right at once */
    const was = lastWrong && nearest(lastWrong.pitch);
    if (
      from === at &&
      was &&
      was !== notes[at].note &&
      Math.abs(lastWrong.pitch - tone.pitch) > 0.8 &&
      !slips[at]++
    )
      wrong[at] = was;
    if (from < at) {
      results.length = from;
      entry = Math.min(entry, from);
    }
    for (let i = from; i < to - 1; i++) results[i] = true;
    at = to - 1;
    lastWrong = doubted = null;
    input.accept(tone, notes[at].note, certain);
    react('sound');
    advance();
  }
  /* A tone that doesn't fit, and has lasted long enough to be meant. */
  function wrongTone(tone) {
    const { note } = notes[at],
      away = tone.pitch - expected(note),
      octave = Math.abs(away) > 6 && keyFrom(away) % 12 === 0,
      heard = nearest(tone.pitch);
    tone.told = true;
    if (input.before && Math.abs(tone.pitch - input.before.pitch) < 0.4) {
      if (input.before.note !== note) say(null, `Still on ${noteName(input.before.note)}`, true);
      return;
    }
    /* Twice the same means they're sure. Believe them, if it could be how their ocarina sounds. If it's also
       how another note sounds, that takes three. */
    times = doubted !== null && Math.abs(tone.pitch - doubted) < 0.4 ? times + 1 : 1;
    const sure = times > 1;
    if (sure && (saved.key === null || octave)) {
      rekey(tone.pitch - note);
      return accept(tone, at, at + 1);
    }
    if (sure && Math.abs(away) < 1.5 && (times > 2 || !(heard in saved.sounds)))
      return accept(tone, at, at + 1);
    doubted = tone.pitch;
    wrong[at] = heard;
    slip();
    if (hidden()) return say(null, 'Not that one', true);
    const breath = away < 0 ? 'blow harder' : 'blow more gently';
    if (heard === note) say(null, `Nearly ${fullName(note)}: ${breath}`, true);
    else if (saved.key === null)
      say(null, `That sounds like ${fullName(heard)}. If your fingers are right, play it again.`, true);
    else say(null, `${correct(heard, note)}${Math.abs(away) < 1.5 ? `, or ${breath}` : ''}`, true);
  }
  function heardPitch(_, tone) {
    const { note } = notes[Math.min(at, end - 1)];
    ribbon?.hear(tone && tone.pitch - expected(note));
    if (run || mode === IN_TIME || !waiting()) return;
    if (!tone) {
      if (ear.on && now() - Math.max(ear.heard, asked) > 8) {
        asked = now();
        say(null, 'I can’t hear you. Try a little closer to the microphone.', true);
      }
      return;
    }
    const lasted = input.time - tone.began;
    if (tone.note === undefined && !tone.told && lasted > 0.3) wrongTone(tone);
    if (tone === input.before?.tone && tone.note === note && lasted > 0.8 + 60 / song.bpm && !tone.told) {
      tone.told = true;
      say(null, 'Tongue it again: “too”');
    }
  }
  function toneEnded(note, source, time, tone) {
    lastEnded = time;
    if (tone.note !== undefined) (pitches[tone.note] ??= []).push(middle(tone.pitches));
    else if (time - tone.began > 0.08 && Math.abs(tone.pitch - (input.before?.pitch ?? 0)) > 0.4)
      lastWrong = tone;
  }

  /* ---- playing by touch ---- */

  function touched() {
    if (!ear.on) blow(notes[at].note, { length: Math.min(1.1, 0.25 + notes[at].length * 0.3), volume: 0.26 });
    react('sound');
    advance();
  }
  function touchHole(hole, swept) {
    audio();
    if (!waiting() || (swept && (run || mode === IN_TIME))) return;
    if (run || mode === IN_TIME || (!hidden() && (ear.on || !hands.left.length))) return touchBody();
    if (hidden()) {
      cover(covered.has(hole) ? [...covered].filter((other) => other !== hole) : [...covered, hole]);
      if (noteFor(covered) === notes[at].note && notes[at].note !== before()) touched();
      else pluck(64, { volume: 0.04 });
    } else if (!hands.tap(hole) && !swept) {
      slip();
      say(null, `${capital(fingers([hole]))} stays where it is`, true);
    }
  }
  function touchBody() {
    audio();
    if (!waiting()) return;
    if (run) return run.demo ? undefined : tapBeat();
    if (mode === IN_TIME) return start(false);
    if (hidden()) {
      const note = noteFor(covered);
      if (note === notes[at].note) return touched();
      if (!note) return;
      blow(note, { length: 0.3, volume: 0.2 });
      return wrongNote(note);
    }
    if (hands.left.length) hands.finish();
    else touched();
  }

  /* ---- keeping time: hearing the tune, and playing along ---- */

  function start(demo) {
    stop();
    audio();
    const { beats, pickup } = tune,
      pulse = song.pulse ?? 1,
      perSecond = (song.bpm / 60) * speed;
    let [from, to] = range;
    if (demo && mode === LEARN) [from, to] = phrases[phraseAt(Math.min(at, end - 1))];
    else if (!looping) {
      /* from where the player swiped to, or the nearest note before it that's on the beat */
      from = entry;
      const offBeat = () => Math.abs(((notes[from].time - pickup) / pulse) % 1) > 0.01;
      while (from && offBeat()) from--;
    }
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
      right: [], // the right notes heard, and their pitch
      joined: false,
      before: { at, results },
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
    const { tone } = input.tones;
    if (tone && beat > run.first - 0.5) run.joined = true;
    for (let i = Math.max(from, at - 3); i < Math.min(to, at + 2); i++) {
      const { note, time, length } = notes[i];
      if (tone && heardAt >= time - 0.12 * perSecond && heardAt < time + length) {
        if (input.sounds(note, run.right[i - 1])) {
          held[i] += passed;
          run.right[i] = { note, pitch: tone.pitch, tone };
        } else if (heardAt > time + length / 3)
          wrong[i] = input.heard === notes[i - 1]?.note ? null : input.heard;
      }
      if (results[i] !== undefined) continue;
      const late = ear.on ? time + length : time + 0.27 * perSecond;
      if (held[i] >= Math.min(0.28, (length / perSecond) * 0.38)) {
        results[i] = true;
        if (run.right[i]?.tone === tone && tone) input.accept(tone, note);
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
    const { demo, before } = run;
    stop();
    ({ at, results } = demo ? before : { at: entry, results: [] });
    prompt();
  }

  /* ---- swiping through the tune, to practise any part of it ---- */

  let grabbed = 0; // the beat it was at
  function grab() {
    swiping = true;
    if (run) {
      ({ results } = run.before);
      stop();
    }
    hands.left = [];
    want([]);
    grabbed = notes[Math.min(at, end - 1)].time;
  }
  /* Show a note on the way past. */
  function pass(note) {
    if (note === at) return;
    at = note;
    if (mode !== MEMORY) cover(fingering(notes[at].note));
    say(mode === MEMORY ? '' : shape(notes[at].note));
    update();
  }
  const dragging = swipe(el, 'header, .lane, .words', {
    grab,
    move(pixels) {
      const beat = Math.max(notes[0].time, Math.min(notes[end - 1].time, ribbon.drag(grabbed, pixels)));
      const away = notes.map(({ time }) => Math.abs(time - beat));
      pass(away.indexOf(Math.min(...away)));
      ribbon.move(beat, notes[at].note, false);
    },
    drop: () => goTo(at),
    tap(x) {
      const note = ribbon.noteAt(x);
      if (note !== null && note !== at && !run) goTo(note);
    },
  });
  /* Dragging along the map jumps anywhere. Not every browser lets you grab a slider away from its handle,
     so this does it. */
  map.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    map.focus({ focusVisible: false });
    map.setPointerCapture(e.pointerId);
    dragging.stop();
    grab();
    slide(e);
  });
  map.addEventListener('pointermove', (e) => map.hasPointerCapture(e.pointerId) && slide(e));
  map.addEventListener('lostpointercapture', () => swiping && goTo(at));
  map.addEventListener('input', () => {
    const note = Number(map.value);
    grab();
    goTo(note);
  });
  function slide({ clientX }) {
    const { left, width } = map.getBoundingClientRect();
    pass(Math.max(0, Math.min(end - 1, Math.floor(((clientX - left) / width) * end))));
    follow();
  }
  /* So does dragging from anywhere on the ocarina but a hole. While playing in time, taps can be hurried,
     so it takes a longer drag. */
  function drag(e, onBody) {
    return dragging.start(e, onBody ? touchBody : () => {}, run ? 40 : 8);
  }
  /* Carry on from a note. A loop moves to the phrase it's in. */
  function goTo(note) {
    swiping = peeked = false;
    forgetTones();
    at = entry = note;
    if (looping) range = phrases[phraseAt(at)];
    if (mode === MEMORY) {
      results = results.slice(0, at);
      cover([]);
    }
    pose();
    prompt();
  }

  /* ---- the end of a run ---- */

  /* How it went: a line to show, and the level reached if any. */
  function learned() {
    const total = slips.filter(Boolean).length,
      part = notes.some((_, i) => results[i] === undefined);
    if (part)
      return {
        part,
        line: total
          ? `That part’s done, with ${total} ${total === 1 ? 'slip' : 'slips'}.`
          : 'That part’s done, with no slips.',
      };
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
    const { from, to, joined } = run,
      part = to - from < end;
    if (!joined && part) return { part, line: 'I couldn’t hear you that time.' };
    if (!joined) return { unheard: true, line: 'I couldn’t hear you, so you decide. How was that?' };
    let good = 0;
    for (let i = from; i < to; i++) {
      if (results[i]) good++;
      else slips[i]++;
      if (i > from) recordMove(notes[i - 1].note, notes[i].note, Boolean(results[i]));
    }
    const percent = Math.round((100 * good) / (to - from));
    if (percent < 80) return { part, line: `${percent}% of the notes landed in time.` };
    if (part) return { part, line: `${percent}% of that part, in time.` };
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

  /* The notes that went wrong, worst first, and any that keep coming out flat or sharp. */
  function report() {
    const lines = [],
      missed = notes.map((_, i) => i).filter((i) => slips[i] && wrong[i] !== undefined),
      times = Map.groupBy(missed, (i) => `${notes[i].note} ${wrong[i]}`);
    for (const group of [...times.values()].sort((a, b) => b.length - a.length)) {
      const [{ note }, heard] = [notes[group[0]], wrong[group[0]]],
        often = group.length > 1 ? `, ${group.length} times` : '';
      if (lines.length === 3) break;
      if (heard === null)
        lines.push(`${capital(fullName(note))}: ${mode === IN_TIME ? 'late or missed' : 'missed'}${often}.`);
      else if (heard !== note) lines.push(`${capital(fullName(note))}: I heard ${fullName(heard)}${often}.`);
    }
    /* a few cents is the ocarina; this much is the breath */
    const bent = (way) =>
      Object.keys(pitches)
        .map(Number)
        .filter((note) => way * (middle(pitches[note]) - note - tuning()) > 0.35)
        .map(fullName)
        .join(', ');
    if (tuned()) {
      if (bent(-1)) lines.push(`Flat: ${bent(-1)}. Blow a little harder.`);
      if (bent(1)) lines.push(`Sharp: ${bent(1)}. Blow more gently.`);
    }
    return lines;
  }
  function finish({ reached, unheard, part, line }) {
    reach(reached);
    save();
    if (looping && mode === IN_TIME) {
      [entry] = range;
      restart();
      return say(null, unheard ? '' : line);
    }
    const again =
      (nextMode = mode, from = part ? entry : 0) =>
      () => {
        over.replaceWith(el);
        mode = nextMode;
        entry = from;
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
            again(LEARN, range[0])();
          },
        ]);
      else if (reached === LEARN) choices.push(['Play it in time', again(IN_TIME)]);
      else if (reached === IN_TIME) choices.push(['Play it from memory', again(MEMORY)]);
      else if (reached === MEMORY && next) choices.push([`Next: ${step(next).title}`, leave(next)]);
      if (part) choices.push(['Play the whole tune', again(mode, 0)]);
      choices.push([part ? 'Play that part again' : 'Play it again', again()], ['Done', leave()]);
    }
    const over = element(
      `<div class="page full end"><div class="slot"></div><div><h1>${escape(song.title)}</h1><p role="status">${[line, ...report()].join('<br>')}</p><div class="row"></div></div></div>`,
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
      update();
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
    loop() {
      looping = !looping;
      range = phrases[phraseAt(Math.min(at, end - 1))];
      [entry] = range;
      if (!looping) range = [0, end];
      restart();
    },
  };
  el.addEventListener('click', ({ target }) => {
    const { do: action, mode: chosen } = target.closest('button')?.dataset ?? {};
    if (!action && !chosen) return;
    audio();
    if (chosen) {
      mode = Number(chosen);
      if (mode === MEMORY) [range, looping, entry] = [[0, end], false, 0];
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
      dragging.stop();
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

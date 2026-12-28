/* The tune as a line of letters, with the current note in the middle and the largest. Higher notes sit
   higher, and a line after a letter means hold it. Drawn behind the ocarina. */
import { noteName } from './fingering.js';
import { $, $$ } from './ui.js';

const clamp = (x, limit) => Math.max(-limit, Math.min(limit, x));

export function createRibbon(notes, lane) {
  const under = $('#under');
  const letters = notes.map(({ note }) => `<div class="note"><b>${noteName(note)}</b><i></i></div>`).join('');
  under.innerHTML = `<div class="ribbon">${letters}</div><div class="dot" hidden></div><div class="count"></div>`;
  const ribbon = $('.ribbon', under),
    items = $$('.note', under),
    dot = $('.dot', under),
    count = $('.count', under);
  let height = notes[0].note,
    placed = [],
    last = [0, height, false];

  /* Where each note is along the line, in pixels. Longer notes get more room, but not in proportion, so
     that several always fit on a phone. */
  const places = [0];
  notes.forEach(({ time }, i) => {
    if (i) places.push(places[i - 1] + 34 + 24 * Math.min(4, time - notes[i - 1].time));
  });
  const times = notes.map(({ time }) => time);
  /* Reads one list against the other: from a beat to its place, or back again. */
  function convert(x, from, to) {
    const i = Math.max(
      0,
      Math.min(
        from.length - 2,
        from.findLastIndex((value) => value <= x),
      ),
    );
    return to[i] + ((x - from[i]) / (from[i + 1] - from[i])) * (to[i + 1] - to[i]);
  }

  const space = () => {
    const top = under.getBoundingClientRect(),
      r = lane.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top - top.top + r.height / 2,
      scale: Math.max(0.6, Math.min(1.2, r.height / 165)),
      far: r.width / 2 + 24,
    };
  };

  function move(beat, note, smooth) {
    last = [beat, note, false];
    const { x, y, scale, far } = space(),
      here = convert(beat, times, places);
    height = smooth ? note : height + (note - height) * 0.12;
    ribbon.classList.toggle('smooth', smooth);
    placed = notes.map((n, i) => {
      const away = places[i] - here,
        near = Math.exp(-((away / 30) ** 2));
      const across = (away + Math.sign(away) * 44 * (1 - Math.exp(-Math.abs(away) / 26))) * scale,
        edge = Math.max(0, 1 - Math.abs(across) / far);
      return {
        x: x + across,
        y: y + clamp((height - n.note) * 7, 80) * (1 - near) * scale,
        size: (0.32 + 0.46 * near) * scale,
        opacity: near + (1 - near) * Math.min(1, edge * 3) * (away > 0 ? 0.8 : 0.45),
        hidden: !edge,
      };
    });
    placed.forEach((p, i) => {
      items[i].hidden = p.hidden;
      if (p.hidden) return;
      items[i].style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.size})`;
      items[i].style.opacity = p.opacity;
      const next = placed[i + 1] ?? { x: p.x + 130 * scale, size: 0.32 * scale };
      const hold = notes[i].length >= 1.5 ? (next.x - p.x - 70 * p.size - 66 * next.size) / p.size / 100 : 0;
      items[i].lastElementChild.style.transform = `scaleX(${Math.max(0, hold)})`;
    });
  }
  new ResizeObserver(() => move(...last)).observe(lane);

  return {
    move,
    /* the beat this many pixels to the left of another */
    drag: (beat, pixels) => convert(convert(beat, times, places) - pixels / space().scale, places, times),
    /* the note drawn at this point across the screen, if there is one */
    noteAt(x) {
      const away = placed.map((p, i) => (items[i].hidden ? Infinity : Math.abs(p.x - x)));
      const nearest = away.indexOf(Math.min(...away));
      return away[nearest] < 30 ? nearest : null;
    },
    /* results: true for played, false for missed. A veiled tune shows dots until each note is played.
       Notes outside the range being looped are faint. */
    paint(at, results, veiled, peek, [from, to]) {
      ribbon.classList.toggle('veiled', veiled);
      items.forEach((item, i) => {
        item.classList.toggle('current', i === at);
        item.classList.toggle('shown', results[i] !== undefined || (peek && i === at));
        item.classList.toggle('missed', results[i] === false);
        item.classList.toggle('outside', i < from || i >= to);
      });
    },
    /* a dot beside the note, higher or lower as the pitch heard is sharp or flat */
    hear(offset) {
      dot.hidden = offset === null;
      const { x, y, scale } = space();
      dot.style.transform = `translate(${x - 74 * scale}px, ${y - clamp(offset, 2) * 42}px)`;
    },
    /* the count before a tune starts, or null once it has */
    count(number) {
      count.textContent = number ?? '';
      ribbon.classList.toggle('waiting', number !== null);
      const { x, y, scale } = space();
      count.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
    },
  };
}

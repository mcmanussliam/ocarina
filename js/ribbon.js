/* The tune as letters drifting past. The current note is huge and the rest shrink into the distance;
   higher notes sit higher, and a line after a letter means hold it. Drawn behind the ocarina. */
import { noteName } from './fingering.js';
import { $, $$ } from './ui.js';

const clamp = (x, limit) => Math.max(-limit, Math.min(limit, x));

export function createRibbon(notes, lane) {
  const under = $('#under');
  /* pixels for each beat: enough to tell the shortest notes apart */
  const pace = Math.max(66, Math.min(150, 58 / Math.min(...notes.map((n) => n.length))));
  const letters = notes.map(({ note }) => `<div class="note"><b>${noteName(note)}</b><i></i></div>`).join('');
  under.innerHTML = `<div class="ribbon">${letters}</div><div class="dot" hidden></div><div class="count"></div>`;
  const ribbon = $('.ribbon', under),
    items = $$('.note', under),
    dot = $('.dot', under),
    count = $('.count', under);
  let height = notes[0].note,
    last = [0, height, false];

  const space = () => {
    const top = under.getBoundingClientRect(),
      r = lane.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top - top.top + r.height / 2,
      scale: Math.max(0.55, Math.min(1.25, r.height / 175)),
      far: Math.max(520, r.width * 0.62),
    };
  };

  function move(beat, note, smooth) {
    last = [beat, note, false];
    const { x, y, scale, far } = space();
    height = smooth ? note : height + (note - height) * 0.12;
    ribbon.classList.toggle('smooth', smooth);
    const placed = notes.map((n) => {
      const away = (n.time - beat) * pace,
        distance = Math.abs(away),
        near = Math.exp(-((distance / 40) ** 2));
      return {
        distance,
        x: x + (away * 0.8 + Math.sign(away) * 66 * (1 - Math.exp(-distance / 34))) * scale,
        y: y + clamp((height - n.note) * 8, 92) * (1 - near) * scale,
        size: (0.3 + 0.7 * near - Math.min(0.1, distance / 5000)) * scale,
        opacity:
          distance < 24
            ? 1
            : away > 0
              ? Math.max(0.05, 0.6 * (1 - distance / far))
              : Math.max(0, 0.26 - (distance / far) * 0.3),
      };
    });
    placed.forEach((p, i) => {
      items[i].hidden = p.distance > far;
      if (items[i].hidden) return;
      items[i].style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.size})`;
      items[i].style.opacity = p.opacity;
      const next = placed[i + 1] ?? {
        x: p.x + (notes[i].length * pace * 0.8 + 66) * scale,
        size: 0.3 * scale,
      };
      const hold =
        notes[i].length * pace * 0.8 > 64 ? (next.x - p.x - 78 * p.size - 74 * next.size) / p.size / 100 : 0;
      items[i].lastElementChild.style.transform = `scaleX(${Math.max(0, hold)})`;
    });
  }
  new ResizeObserver(() => move(...last)).observe(lane);

  return {
    move,
    /* results: true for played, false for missed. A veiled tune shows dots until each note is played. */
    paint(at, results, veiled, peek) {
      ribbon.classList.toggle('veiled', veiled);
      items.forEach((item, i) => {
        item.classList.toggle('current', i === at);
        item.classList.toggle('shown', results[i] !== undefined || (peek && i === at));
        item.classList.toggle('missed', results[i] === false);
      });
    },
    /* a dot beside the note, higher or lower as the pitch heard is sharp or flat */
    hear(offset) {
      dot.hidden = offset === null;
      const { x, y, scale } = space();
      dot.style.transform = `translate(${x - 100 * scale}px, ${y - clamp(offset, 2) * 42}px)`;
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

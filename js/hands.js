/* Moving fingers by hand: tap or sweep the holes that change between two notes. */
import { now, pluck } from './audio.js';
import { change, fingering } from './fingering.js';
import { cover, covered, want } from './ocarina.js';

export class Hands {
  left = [];
  constructor(done) {
    this.done = done;
  }
  /* Start from one note's fingering and ask for another's. */
  aim(from, to) {
    const { lift, moving } = change(from, to);
    this.goal = fingering(to);
    this.left = moving;
    this.word = (hole) => (lift.includes(hole) ? 'lift' : 'add');
    cover(fingering(from));
    this.mark();
  }
  mark() {
    want(
      this.left,
      this.left.length < 4 ? Object.fromEntries(this.left.map((hole) => [hole, this.word(hole)])) : {},
    );
  }
  /* Was that one of the holes to change? */
  tap(hole) {
    if (!this.left.includes(hole)) return false;
    this.left = this.left.filter((other) => other !== hole);
    cover(covered.has(hole) ? [...covered].filter((other) => other !== hole) : [...covered, hole]);
    this.mark();
    if (this.left.length) pluck(67 + this.left.length * 2, { at: now(), volume: 0.05 });
    else this.done();
    return true;
  }
  /* Move the rest at once. */
  finish() {
    this.left = [];
    cover(this.goal);
    this.mark();
    this.done();
  }
}

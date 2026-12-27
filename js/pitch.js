/* From sound to notes. */

/* The pitch of about 40 ms of sound, by McLeod's normalised square difference. `note` is a MIDI number
   with a fraction, or null if there is no clear pitch. `loudness` is the root mean square of just the last
   10 ms, so the short gaps between tongued notes stand out. */
export function detect(sound, sampleRate) {
  const size = sound.length,
    half = size / 2,
    silent = { note: null };
  let energy = 0,
    first = 0,
    latest = 0;
  for (let i = 0; i < size; i++) {
    energy += sound[i] ** 2;
    if (i < half) first += sound[i] ** 2;
    if (i >= size * 0.75) latest += sound[i] ** 2;
  }
  const loudness = Math.sqrt(latest / (size / 4));
  silent.loudness = loudness;
  if (energy / size < 0.006 ** 2) return silent;

  /* how alike the sound is to itself, a little later: near 1 after each whole cycle */
  const longest = Math.min(half - 2, Math.ceil(sampleRate / 200)),
    shortest = Math.max(4, Math.floor(sampleRate / 3200));
  const alike = new Float32Array(longest + 2);
  let later = first;
  for (let lag = 0; lag < alike.length; lag++) {
    let sum = 0;
    for (let i = 0; i < half; i++) sum += sound[i] * sound[i + lag];
    alike[lag] = (2 * sum) / (first + later || 1);
    later += sound[lag + half] ** 2 - sound[lag] ** 2;
  }

  /* one cycle is the first peak that is nearly as high as the highest */
  const peaks = [];
  let lag = 1;
  while (lag < longest && alike[lag] > 0) lag++;
  for (; lag < longest; lag++)
    if (lag >= shortest && alike[lag] > 0 && alike[lag] >= alike[lag - 1] && alike[lag] > alike[lag + 1])
      peaks.push(lag);
  const highest = Math.max(...peaks.map((p) => alike[p])),
    peak = peaks.find((p) => alike[p] >= highest * 0.9);
  if (!peak || alike[peak] < 0.86) return silent;
  const between = (p) => {
    const [a, b, c] = [alike[p - 1], alike[p], alike[p + 1]];
    return p + (a - c) / (2 * (a - 2 * b + c) || 1);
  };
  /* measuring over several cycles divides the error between them */
  let cycle = between(peak);
  for (let n = 2; n <= 6 && (n + 0.5) * cycle < longest; n++) {
    let p = Math.round(cycle * n);
    if (alike[p + 1] > alike[p]) p++;
    else if (alike[p - 1] > alike[p]) p--;
    if (alike[p] < alike[peak] * 0.75) break;
    cycle = between(p) / n;
  }

  /* An ocarina is nearly a pure tone. If little of the energy is at this pitch, it's two notes blurring
     in the room, a voice or noise. */
  let real = 0,
    imaginary = 0,
    total = 0;
  for (let i = 0; i < size; i++) {
    const x = sound[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1))),
      angle = (2 * Math.PI * i) / cycle;
    real += x * Math.cos(angle);
    imaginary += x * Math.sin(angle);
    total += x * x;
  }
  if (real ** 2 + imaginary ** 2 < (0.55 * total * size) / 3) return silent;
  return { note: 69 + 12 * Math.log2(sampleRate / cycle / 440), loudness };
}

/* Turns a stream of pitches into notes that start and stop. The same note twice needs a fresh tongue:
   a quick dip in loudness, or a break in the tone. */
export class NoteTracker {
  constructor(start, stop) {
    Object.assign(this, { start, stop });
    this.reset();
  }
  reset() {
    this.note = null;
    this.candidate = null;
    this.seen = 0;
    this.peak = 0;
    this.quietSince = null;
    this.dipSince = null;
    this.time = 0;
    this.pitch = 0;
  }
  end(time) {
    if (this.note !== null) this.stop(this.note, time);
    this.note = null;
  }
  /* `wanted` is the note the player is going for, if known. It gets the benefit of the doubt. */
  push({ note, loudness }, time, wanted) {
    if (note === null) {
      /* loud but unclear is a blur between notes, not silence */
      const blur = loudness > Math.max(0.008, this.peak * 0.45) && time - this.time < 0.22;
      if (!blur) this.quietSince ??= time;
      if (blur || time - this.quietSince >= 0.018) this.candidate = null;
      if (!blur && time - this.quietSince >= 0.028) {
        this.end(time);
        this.peak = 0;
      }
      return;
    }
    const gap = Math.max(0.001, Math.min(0.1, time - this.time));
    this.time = time;
    this.quietSince = null;
    this.peak = Math.max(this.peak * Math.exp(-gap / 0.35), loudness);
    /* a tongued repeat is a quick, deep notch in loudness; slow swells and room echo are not */
    if (this.dipSince === null && loudness < this.peak * 0.4) {
      this.dipSince = time;
      this.floor = loudness;
    } else if (this.dipSince !== null) {
      this.floor = Math.min(this.floor, loudness);
      if (time - this.dipSince > 0.22) {
        this.dipSince = null;
        this.peak = loudness;
      } else if (loudness > this.floor * 1.9 && loudness > this.peak * 0.5) {
        this.dipSince = null;
        this.candidate = null;
        this.end(time);
      }
    }
    /* stay on a note until the pitch has clearly left it, so it can't flicker between two */
    const near = (other, reach) => other !== null && Math.abs(note - other) < reach;
    const nearest = near(this.note, 0.62) ? this.note : near(wanted ?? null, 0.6) ? wanted : Math.round(note);
    const sliding = Math.abs(note - this.pitch) > 0.3;
    this.pitch = note;
    if (nearest !== this.note && nearest !== wanted && !near(nearest, 0.46)) return;
    /* a note counts once it has settled: a pitch on the move is a scoop, or fingers changing */
    if (nearest !== this.candidate || (sliding && nearest !== this.note)) {
      this.candidate = nearest;
      this.seen = 0;
      this.since = time;
    }
    const settled = this.note === null || nearest === wanted ? 0.034 : 0.045;
    if (++this.seen >= 3 && time - this.since >= settled && nearest !== this.note) {
      this.end(this.since);
      this.note = nearest;
      this.peak = loudness;
      this.start(nearest, this.since);
    }
  }
}

/* From sound to notes. */

/* An ocarina is nearly a pure tone, so look for one frequency that stands out from the rest. Gives back
   its pitch as a MIDI number with a fraction, or null, and how loud that tone was in the last 10 ms, so
   that the short gaps between tongued notes stand out. */
export function detect(sound, sampleRate) {
  const size = sound.length,
    power = spectrum(sound),
    hertz = sampleRate / size;
  const first = Math.ceil(210 / hertz),
    last = Math.min(size / 2 - 2, Math.floor(3400 / hertz));
  let peak = first,
    total = 0;
  for (let i = first; i <= last; i++) {
    total += power[i];
    if (power[i] > power[peak]) peak = i;
  }
  const around = power.slice(peak - 2, peak + 3).reduce((sum, x) => sum + x, 0),
    usual = power.slice(first, last + 1).sort()[(last - first) >> 1];
  if (!(around > 0.35 * total) || power[peak] < 60 * usual) return { pitch: null, loudness: 0 };

  const [a, b, c] = [-1, 0, 1].map((i) => Math.log(power[peak + i] + 1e-30));
  const frequency = (peak + (a - c) / (2 * (a - 2 * b + c) || 1)) * hertz;
  const loudness = strength(sound.subarray(size * 0.75), frequency / sampleRate);
  return { pitch: 69 + 12 * Math.log2(frequency / 440), loudness };
}

/* How strong one frequency is, as an amplitude. */
function strength(sound, cycles) {
  let real = 0,
    imaginary = 0;
  sound.forEach((x, i) => {
    const angle = 2 * Math.PI * cycles * i,
      shaped = x * (1 - Math.cos((2 * Math.PI * (i + 0.5)) / sound.length));
    real += shaped * Math.cos(angle);
    imaginary += shaped * Math.sin(angle);
  });
  return (2 * Math.hypot(real, imaginary)) / sound.length;
}

/* The power at each frequency: a fast Fourier transform, for a power of two samples. */
function spectrum(sound) {
  const size = sound.length,
    real = new Float32Array(size),
    imaginary = new Float32Array(size);
  for (let i = 0, j = 0; i < size; i++) {
    real[j] = sound[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
    let bit = size >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j |= bit;
  }
  for (let span = 1; span < size; span *= 2)
    for (let k = 0; k < span; k++) {
      const cos = Math.cos((Math.PI * k) / span),
        sin = -Math.sin((Math.PI * k) / span);
      for (let i = k; i < size; i += 2 * span) {
        const j = i + span,
          x = real[j] * cos - imaginary[j] * sin,
          y = real[j] * sin + imaginary[j] * cos;
        real[j] = real[i] - x;
        imaginary[j] = imaginary[i] - y;
        real[i] += x;
        imaginary[i] += y;
      }
    }
  return real.subarray(0, size / 2).map((x, i) => x * x + imaginary[i] ** 2);
}

export const middle = (numbers) => numbers.toSorted((a, b) => a - b)[numbers.length >> 1];

/* Splits a stream of pitches into tones: steady stretches between one tongue or finger change and the
   next. It knows nothing of notes, and a tone may bend as the breath changes. */
export class ToneSplitter {
  constructor(start, stop) {
    Object.assign(this, { start, stop });
    this.reset();
  }
  reset() {
    this.tone = null; // { pitch, pitches, began, ended }
    this.recent = [];
    this.time = 0;
    this.loudest = 0; // over the last minute or so
    this.peak = 0; // over the last moment
    this.floor = Infinity; // the quietest since then
    this.quietSince = null;
  }
  end(time) {
    if (!this.tone) return;
    this.tone.ended = time;
    const { tone } = this;
    this.tone = null;
    this.stop(tone);
  }
  begin(pitch, time) {
    this.end(time);
    this.tone = { pitch, pitches: [], began: time };
    this.floor = Infinity;
    this.start(this.tone);
  }
  push({ pitch, loudness }, time) {
    const passed = Math.max(0.001, Math.min(0.1, time - this.time));
    this.time = time;
    this.loudest = Math.max(this.loudest * Math.exp(-passed / 40), loudness);
    this.peak = Math.max(this.peak * Math.exp(-passed / 0.5), loudness);
    if (pitch === null || loudness < Math.max(0.0005, this.loudest * 0.03, this.peak * 0.22)) {
      this.floor = Math.min(this.floor, loudness);
      this.recent = [];
      this.quietSince ??= time;
      if (time - this.quietSince > 0.02) this.end(this.quietSince);
      return;
    }
    this.quietSince = null;
    /* a tongue is a quick, deep notch in the loudness */
    if (loudness < this.peak * 0.6) {
      this.floor = Math.min(this.floor, loudness);
      this.dipSince ??= time;
      if (time - this.dipSince > 0.2) this.peak = loudness;
    } else if (this.dipSince !== undefined) {
      if (this.tone && loudness > this.floor * 1.6) {
        this.end(this.dipSince);
        this.recent = [];
      }
      this.dipSince = undefined;
      this.floor = Infinity;
    }

    this.recent = [...this.recent.slice(-3), pitch];
    const steady = this.recent.length === 4 && Math.max(...this.recent) - Math.min(...this.recent) < 0.35;
    if (steady && (!this.tone || Math.abs(middle(this.recent) - this.tone.pitch) > 0.55))
      this.begin(middle(this.recent), time - 0.035);
    if (!this.tone) return;
    if (steady) this.tone.pitch += 0.1 * (pitch - this.tone.pitch);
    this.tone.pitches.push(pitch);
  }
}

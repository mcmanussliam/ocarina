/* Sound out: a soft ocarina voice, a plucked backing and a click. Every sound can be stopped early. */
import { tuning } from './tuning.js';

/* Turned off while the microphone is listening. */
export const speaker = { chimes: true };

let context, out, room, hiss;

const frequency = (note) => 440 * 2 ** ((note - 69) / 12);

/* Browsers only allow sound after a tap, so this runs on the first one. */
export function audio() {
  if (!context) {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    context = new AudioContext();
    out = new DynamicsCompressorNode(context, { threshold: -14, ratio: 4 });
    out.connect(new GainNode(context, { gain: 0.9 })).connect(context.destination);
    const { sampleRate } = context;
    hiss = context.createBuffer(1, sampleRate, sampleRate);
    hiss.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));
    /* a gentle echo, made from fading noise */
    const echo = context.createBuffer(2, sampleRate * 1.9, sampleRate);
    for (const channel of [0, 1]) {
      let level = 0;
      echo.getChannelData(channel).forEach((_, i, data) => {
        level += ((Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2 - level) * 0.35;
        data[i] = level;
      });
    }
    room = new GainNode(context, { gain: 0.55 });
    room.connect(new ConvolverNode(context, { buffer: echo })).connect(out);
  }
  if (context.state !== 'running') context.resume();
  return context;
}
export const now = () => context?.currentTime ?? 0;

/* Is the site making a sound, or has it only just stopped? */
let playing = 0,
  stopped = -1;
export const sounding = () => playing > 0 || now() - stopped < 0.3;

/* Joins sources to one fading volume, and gives back how to end them. */
function voice(sources, volume, start) {
  volume.connect(out);
  volume.connect(room);
  sources.forEach((source) => source.start(start));
  playing++;
  sources[0].onended = () => {
    volume.disconnect();
    playing--;
    stopped = now();
  };
  const end = (time, fade = 0.025) => {
    volume.gain.cancelScheduledValues(time);
    volume.gain.setTargetAtTime(0, time, fade);
    sources.forEach((source) => source.stop(time + fade * 10));
  };
  return { end: (time = now()) => end(Math.max(time, now(), start + 0.04)), stop: () => end(now(), 0.015) };
}

/* An ocarina note: nearly a pure tone, with a little breath and a late vibrato. Without a length it
   lasts until it is ended. */
export function blow(note, { at = 0, length, volume = 0.3 } = {}) {
  audio();
  const start = Math.max(at, now()),
    hz = frequency(note + tuning());
  const loudness = new GainNode(context, { gain: 0 });
  loudness.gain.setValueAtTime(0, start);
  loudness.gain.linearRampToValueAtTime(volume, start + 0.035);
  loudness.gain.linearRampToValueAtTime(volume * 0.86, start + 0.16);

  const depth = new GainNode(context, { gain: 0 }),
    vibrato = new OscillatorNode(context, { frequency: 5.1 });
  depth.gain.setValueAtTime(0, start + 0.28);
  depth.gain.linearRampToValueAtTime(9.5, start + 0.7);
  vibrato.connect(depth);
  const tones = [
    [1, 1],
    [2, 0.07],
    [3, 0.045],
  ].map(([multiple, gain]) => {
    const tone = new OscillatorNode(context, { frequency: hz * multiple });
    tone.detune.setValueAtTime(-26, start);
    tone.detune.linearRampToValueAtTime(0, start + 0.05);
    depth.connect(tone.detune);
    tone.connect(new GainNode(context, { gain })).connect(loudness);
    return tone;
  });

  const breath = new AudioBufferSourceNode(context, { buffer: hiss, loop: true });
  const air = new GainNode(context);
  air.gain.setValueAtTime(0.22, start);
  air.gain.exponentialRampToValueAtTime(0.035, start + 0.09);
  breath
    .connect(new BiquadFilterNode(context, { type: 'bandpass', frequency: hz * 1.6, Q: 0.8 }))
    .connect(air)
    .connect(loudness);

  const sound = voice([...tones, vibrato, breath], loudness, start);
  if (length) sound.end(start + length);
  return sound;
}

/* A plucked string, for backing and small rewards. It follows the player's key, in the nearest octave. */
export function pluck(note, { at = 0, volume = 0.1 } = {}) {
  audio();
  const start = Math.max(at, now()),
    shift = tuning();
  const hz = frequency(note + shift - 12 * Math.round(shift / 12));
  const loudness = new GainNode(context, { gain: 0 });
  loudness.gain.setValueAtTime(0, start);
  loudness.gain.linearRampToValueAtTime(volume, start + 0.006);
  loudness.gain.exponentialRampToValueAtTime(0.0004, start + 1.5);
  const mellow = new BiquadFilterNode(context, { type: 'lowpass' });
  mellow.frequency.setValueAtTime(hz * 7, start);
  mellow.frequency.exponentialRampToValueAtTime(hz * 1.5, start + 0.5);
  mellow.connect(loudness);
  const string = new OscillatorNode(context, { type: 'triangle', frequency: hz });
  const edge = new OscillatorNode(context, { type: 'sawtooth', frequency: hz * 1.002 });
  string.connect(mellow);
  edge.connect(new GainNode(context, { gain: 0.16 })).connect(mellow);
  const sound = voice([string, edge], loudness, start);
  string.stop(start + 1.6);
  edge.stop(start + 1.6);
  return sound;
}

/* Higher than any ocarina, so the microphone can tell them apart. */
export function click(at, strong) {
  audio();
  const loudness = new GainNode(context, { gain: 0 });
  loudness.gain.setValueAtTime(strong ? 0.16 : 0.1, at);
  loudness.gain.exponentialRampToValueAtTime(0.0005, at + 0.045);
  const tick = new OscillatorNode(context, { frequency: strong ? 5600 : 4600 });
  tick.connect(loudness).connect(out);
  tick.start(at);
  tick.stop(at + 0.06);
  return { stop: () => loudness.disconnect() };
}

export const chime = (notes = [84, 88, 91]) => {
  if (!speaker.chimes) return;
  audio();
  notes.forEach((note, i) => pluck(note, { at: now() + i * 0.09, volume: 0.12 }));
};

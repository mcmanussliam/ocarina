/* Listening: the microphone, and an Input that hears it and the on-screen ocarina alike. */
import { audio, blow, now, sounding, speaker } from './audio.js';
import { LOWEST, HIGHEST } from './fingering.js';
import { react } from './ocarina.js';
import { ToneSplitter, detect, middle } from './pitch.js';
import { saved } from './store.js';
import { expected, fits, guessKey, keyFrom, learn, nearest } from './tuning.js';
import { dialog } from './ui.js';

/* heard is when it last heard a clear tone. */
export const ear = { on: false, heard: 0, changed() {} };
const listeners = new Set();
let stream, context;

const session = (type) => {
  if (navigator.audioSession) navigator.audioSession.type = type;
};

async function start() {
  audio();
  session('play-and-record');
  /* the clean-up meant for speech treats a held note as noise, and removes it */
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  /* Turning the microphone on can change the speed the hardware runs at, which would put every pitch out.
     A context made now has the right one. */
  context = new AudioContext();
  context.resume();
  await context.audioWorklet.addModule('js/capture.js');
  const capture = new AudioWorkletNode(context, 'capture');
  let ahead = Infinity;
  capture.port.onmessage = ({ data: { samples, time } }) => {
    if (!stream) return;
    /* from the microphone's clock to the site's */
    ahead = Math.min(ahead, now() - time);
    const heard = sounding() ? { pitch: null, loudness: 0 } : detect(samples, context.sampleRate);
    if (heard.pitch !== null) ear.heard = now();
    for (const listen of listeners) listen(heard, time + ahead);
  };
  context.createMediaStreamSource(stream).connect(capture).connect(context.destination);
}
function stop() {
  stream?.getTracks().forEach((track) => track.stop());
  context?.close();
  stream = context = null;
  session('playback');
  for (const listen of listeners) listen({ pitch: null, loudness: 0 }, now() + 1);
}

export async function toggleMicrophone() {
  if (ear.on) {
    stop();
    ear.on = false;
  } else
    try {
      await start();
      ear.on = true;
      ear.heard = now();
    } catch (error) {
      stop();
      const missing = !navigator.mediaDevices || error.name === 'NotFoundError';
      dialog(
        `<h2>The microphone isn’t available</h2><p>${missing ? 'I couldn’t find a microphone on this device. Plug one in, or use your phone.' : 'This browser is blocking it. Open the site settings from the address bar, allow the microphone, then try again.'}</p>`,
      );
    }
  /* chimes would be heard as notes */
  speaker.chimes = !ear.on;
  ear.changed();
}

/* Notes from the microphone or from press() and release(). Options, all but the first optional:
   start(note, source, time)   a note began; source is 'ear' or 'screen'
   stop(note, source, time)    and ended
   hear(off, tone)             semitones from where the note should be, and the tone heard, or nulls
   expect()                    the note the player is going for
   judge(tone, bent)           decides which note a tone is, instead of this. It's asked again if the tone
                               bends. It calls accept() if the note was right. */
export class Input {
  constructor(options) {
    this.options = options;
    this.note = null; // the note heard now
    this.before = undefined; // the last right one, { note, pitch, tone }
    this.pressed = null;
    this.muted = false;
    this.tones = new ToneSplitter(
      (tone) => this.name(tone),
      (tone) => this.finish(tone),
    );
    this.listen = (heard, time) => {
      if (this.muted) return;
      this.time = time;
      this.tones.push(heard, time);
      const { tone } = this.tones;
      if (tone) {
        if (this.before?.tone !== tone && Math.abs(tone.pitch - tone.named) > 0.2) this.name(tone, true);
      }
      react('breath', tone ? heard.loudness : 0);
      options.hear?.(tone && this.note !== null ? tone.pitch - expected(this.note) : null, tone);
    };
    listeners.add(this.listen);
  }
  /* Decide which note a tone is. */
  name(tone, again = false) {
    const { expect, judge, start } = this.options,
      wanted = expect?.();
    tone.named = tone.pitch;
    if (saved.key === null && !this.lost) {
      /* the size of the ocarina isn't known yet, so work out the octave from the first note */
      const shift = tone.pitch - (wanted ?? Math.max(LOWEST, Math.min(HIGHEST, tone.pitch)));
      if (wanted === undefined ? Math.abs(shift) > 1.4 : keyFrom(shift) % 12 === 0)
        guessKey(12 * Math.round(shift / 12));
      else this.lost = wanted !== undefined;
    }
    if (judge) return (this.note = judge(tone, again));
    const right = wanted !== undefined && fits(tone.pitch, wanted, this.before),
      note = right ? wanted : nearest(tone.pitch);
    if (again && note === this.note) return;
    this.note = note;
    if (right || wanted === undefined) this.accept(tone, note, right);
    start(note, 'ear', tone.began);
  }
  /* This tone was this note. If it was asked for, that says how the note sounds on this ocarina. */
  accept(tone, note, sure = true) {
    Object.assign(tone, { note, sure });
    this.before = { note, pitch: tone.pitch, tone };
  }
  finish(tone) {
    const { note } = this;
    this.note = null;
    /* its middle is a better guide than how it ended */
    if (this.before?.tone === tone && tone.pitches.length > 8) this.before.pitch = middle(tone.pitches);
    if (tone.sure && tone.ended - tone.began > 0.15) learn(tone.note, middle(tone.pitches.slice(5)));
    this.options.stop?.(note, 'ear', tone.ended, tone);
  }
  /* Is this note sounding now? `before` is as for fits(). */
  sounds(note, before) {
    const { tone } = this.tones;
    return tone !== null && fits(tone.pitch, note, before);
  }
  get heard() {
    return this.note;
  }
  get playing() {
    return this.pressed ?? this.note;
  }
  /* Forget what was being played, to start somewhere new. */
  clear() {
    this.before = undefined;
  }
  mute(muted) {
    this.muted = muted;
    this.note = null;
    this.tones.reset();
    this.clear();
  }
  press(note) {
    this.release();
    this.pressed = note;
    this.sound = blow(note);
    this.options.start(note, 'screen', now());
  }
  release() {
    if (this.pressed === null) return;
    const note = this.pressed;
    this.pressed = null;
    this.sound.end();
    this.options.stop?.(note, 'screen', now());
  }
  close() {
    listeners.delete(this.listen);
    this.release();
  }
}

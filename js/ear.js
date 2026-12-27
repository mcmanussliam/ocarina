/* Listening: the microphone, and an Input that hears it and the on-screen ocarina alike. */
import { audio, blow, now } from './audio.js';
import { LOWEST, HIGHEST } from './fingering.js';
import { react } from './ocarina.js';
import { NoteTracker, detect } from './pitch.js';
import { saved } from './store.js';
import { noteOf } from './tuning.js';
import { dialog } from './ui.js';

export const ear = { on: false, changed() {} };
const listeners = new Set();
let stream, source, capture;
let deafUntil = 0;

const session = (type) => {
  if (navigator.audioSession) navigator.audioSession.type = type;
};

async function start() {
  session('play-and-record');
  /* the clean-up meant for speech gets in the way of music */
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const context = audio();
  await context.audioWorklet.addModule('js/capture.js');
  source = context.createMediaStreamSource(stream);
  capture = new AudioWorkletNode(context, 'capture');
  capture.port.onmessage = ({ data: { samples, time } }) => {
    const heard = time < deafUntil ? { note: null, loudness: 0 } : detect(samples, context.sampleRate);
    for (const listen of listeners) listen(heard, time);
  };
  /* An ocarina sounds between these, so shut out breath on the microphone, hum and hiss. */
  const filter = (type, frequency) => new BiquadFilterNode(context, { type, frequency, Q: -3 });
  source
    .connect(filter('highpass', 300))
    .connect(filter('highpass', 300))
    .connect(filter('lowpass', 3500))
    .connect(capture)
    .connect(context.destination);
}
function stop() {
  stream?.getTracks().forEach((track) => track.stop());
  source?.disconnect();
  capture?.disconnect();
  if (capture) capture.port.onmessage = null;
  stream = source = capture = null;
  session('playback');
  for (const listen of listeners) listen({ note: null, loudness: 0 }, now());
}

export async function toggleMicrophone() {
  if (ear.on) {
    stop();
    ear.on = false;
  } else
    try {
      await start();
      ear.on = true;
    } catch (error) {
      stop();
      const missing = !navigator.mediaDevices || error.name === 'NotFoundError';
      dialog(
        `<h2>The microphone isn’t available</h2><p>${missing ? 'I couldn’t find a microphone on this device. Plug one in, or use your phone.' : 'This browser is blocking it. Open the site settings from the address bar, allow the microphone, then try again.'}</p>`,
      );
    }
  ear.changed();
}

/* Notes from the microphone or from press() and release(). Options, all but the first optional:
   start(note, source, time)   a note began; source is 'ear' or 'screen'
   stop(note, source, time)    and ended
   hear(note, pitch)           the exact note fingered and the pitch it sounded, or nulls
   expect()                    the note the player is going for */
export class Input {
  constructor(options) {
    this.options = options;
    this.tracker = new NoteTracker(
      (note, time) => options.start(note, 'ear', time),
      (note, time) => options.stop?.(note, 'ear', time),
    );
    this.pressed = null;
    this.muted = false;
    this.listen = (heard, time) => {
      const { loudness } = heard;
      let note = this.muted || heard.note === null ? null : this.place(heard.note);
      if (note < LOWEST - 7 || note > HIGHEST + 7) note = null;
      if (this.muted) this.tracker.reset();
      else this.tracker.push({ note, loudness }, time, options.expect?.());
      if (note !== null && Math.round(note) === this.tracker.note) this.last = heard.note;
      react('breath', note === null ? 0 : loudness);
      options.hear?.(note, heard.note);
    };
    listeners.add(this.listen);
  }
  get heard() {
    return this.tracker.note;
  }
  get playing() {
    return this.pressed ?? this.heard;
  }
  /* From the pitch heard to the note fingered. Until the ocarina is tuned, work out which octave it
     plays in, and only think again when a new note starts. */
  place(pitch) {
    if (saved.tuning !== null) return noteOf(pitch);
    const sameNote = this.heard !== null && Math.abs(pitch - this.last) < 0.7;
    if (!sameNote) {
      const wanted = this.options.expect?.(),
        note = pitch - 12 * (this.octave ?? 0);
      const wholeOctaveOut =
        Math.abs(note - wanted) > 6 && Math.abs(((((note - wanted) % 12) + 18) % 12) - 6) < 0.5;
      if (wanted && (this.octave === undefined || wholeOctaveOut))
        this.octave = Math.round((pitch - wanted) / 12);
      else if (this.octave === undefined || note > HIGHEST + 0.6 || note < LOWEST - 0.6)
        this.octave =
          pitch > HIGHEST + 0.6
            ? Math.ceil((pitch - HIGHEST - 0.6) / 12)
            : Math.min(0, Math.floor((pitch - LOWEST + 0.6) / 12));
    }
    return pitch - 12 * this.octave;
  }
  mute(muted) {
    this.muted = muted;
    this.tracker.reset();
  }
  press(note) {
    this.release();
    this.pressed = note;
    this.sound = blow(note);
    deafUntil = now() + 0.25;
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

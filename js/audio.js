/* Sound out: a soft ocarina voice, a plucked backing and a click. Sound in: pitch tracking. */
(function () {
  const OC = window.OC;
  let ctx, out, wet, noise;
  OC.tune = 0; /* semitones from alto C to the player's own ocarina, set by calibration */
  const session = (t) => {
    try {
      if (navigator.audioSession) navigator.audioSession.type = t;
    } catch (e) {}
  };
  OC.audio = () => {
    if (!ctx) {
      session('playback');
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createDynamicsCompressor();
      out.threshold.value = -14;
      out.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = 0.9;
      out.connect(master).connect(ctx.destination);
      const len = ctx.sampleRate * 1.9,
        ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const x = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
          lp += (x - lp) * 0.35;
          d[i] = lp;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = ir;
      wet = ctx.createGain();
      wet.gain.value = 0.55;
      wet.connect(conv).connect(out);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const n = noise.getChannelData(0);
      for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  };
  OC.now = () => (ctx ? ctx.currentTime : 0);

  /* One ocarina note: nearly a pure tone, a little second and third partial, breath noise, late vibrato. */
  OC.blow = (midi, when, dur, vol = 0.3) => {
    const c = OC.audio(),
      t = Math.max(when || 0, c.currentTime),
      f = OC.hz(midi + OC.tune);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.035);
    g.gain.linearRampToValueAtTime(vol * 0.86, t + 0.16);
    g.connect(out);
    g.connect(wet);
    const parts = [];
    [
      [1, 1],
      [2, 0.07],
      [3, 0.045],
    ].forEach(([k, a]) => {
      const o = c.createOscillator(),
        og = c.createGain();
      o.frequency.setValueAtTime(f * k * 0.985, t);
      o.frequency.exponentialRampToValueAtTime(f * k, t + 0.05);
      og.gain.value = a;
      o.connect(og).connect(g);
      o.start(t);
      parts.push(o);
      const l = c.createOscillator(),
        lg = c.createGain();
      l.frequency.value = 5.1;
      lg.gain.setValueAtTime(0, t + 0.28);
      lg.gain.linearRampToValueAtTime(f * k * 0.0055, t + 0.7);
      l.connect(lg).connect(o.frequency);
      l.start(t);
      parts.push(l);
    });
    const ns = c.createBufferSource();
    ns.buffer = noise;
    ns.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 1.6;
    bp.Q.value = 0.8;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.22, t);
    ng.gain.exponentialRampToValueAtTime(0.035, t + 0.09);
    ns.connect(bp).connect(ng).connect(g);
    ns.start(t);
    parts.push(ns);
    let done = false;
    const off = (at) => {
      if (done) return;
      done = true;
      const e = Math.max(at || 0, c.currentTime, t + 0.04);
      g.gain.cancelScheduledValues(e);
      g.gain.setTargetAtTime(0, e, 0.025);
      parts.forEach((p) => p.stop(e + 0.25));
      setTimeout(() => g.disconnect(), (e - c.currentTime + 0.5) * 1000);
    };
    const h = {
      off,
      kill() {
        try {
          g.gain.cancelScheduledValues(0);
          g.gain.setTargetAtTime(0, c.currentTime, 0.015);
          parts.forEach((p) => p.stop(c.currentTime + 0.1));
        } catch (e) {}
      },
    };
    if (dur) off(t + dur);
    return h;
  };
  OC.pluck = (midi, t, vol = 0.1) => {
    const c = OC.audio(),
      f = OC.hz(midi + (((OC.tune % 12) + 18) % 12) - 6),
      g = c.createGain(),
      lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(f * 7, t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.5);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 1.5);
    const a = c.createOscillator(),
      b = c.createOscillator(),
      bg = c.createGain();
    a.type = 'triangle';
    b.type = 'sawtooth';
    bg.gain.value = 0.16;
    a.frequency.value = f;
    b.frequency.value = f * 1.002;
    a.connect(lp);
    b.connect(bg).connect(lp);
    lp.connect(g);
    g.connect(out);
    g.connect(wet);
    a.start(t);
    b.start(t);
    a.stop(t + 1.6);
    b.stop(t + 1.6);
    return {
      kill() {
        try {
          g.gain.cancelScheduledValues(0);
          g.gain.setTargetAtTime(0, c.currentTime, 0.02);
        } catch (e) {}
      },
    };
  };
  OC.click = (t, hi) => {
    const c = OC.audio(),
      o = c.createOscillator(),
      g = c.createGain();
    o.type = 'sine';
    o.frequency.value = hi ? 2100 : 1500;
    g.gain.setValueAtTime(hi ? 0.16 : 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.06);
    return {
      kill() {
        try {
          g.gain.setValueAtTime(0, c.currentTime);
          g.disconnect();
        } catch (e) {}
      },
    };
  };
  OC.chime = (seq = [84, 88, 91]) => {
    const c = OC.audio();
    seq.forEach((m, i) => OC.pluck(m, c.currentTime + i * 0.09, 0.12));
  };
  OC.chordy = () => {
    const c = OC.audio(),
      r = [60, 62, 65, 67][Math.floor(Math.random() * 4)];
    [0, 4, 7, 12].forEach((x, i) => OC.pluck(r + x, c.currentTime + i * 0.05, 0.09));
  };
  const ROOT = { C: 48, D: 50, E: 52, F: 53, G: 43, A: 45, B: 47 };
  OC.chordNotes = (name) => {
    const m = /^([A-G])([b#]?)(m?)(7?)/.exec(name);
    if (!m) return [];
    const r = ROOT[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0);
    const a = [r, r + 7, r + 12, r + 12 + (m[3] ? 3 : 4), r + 19];
    if (m[4]) a[4] = r + 22;
    return a;
  };

  /* ---- pitch detection: McLeod's normalised square difference, on ~40 ms of sound ---- */
  OC.detect = (buf, sr) => {
    const N = buf.length,
      W = N >> 1;
    let e = 0;
    for (let i = 0; i < N; i++) e += buf[i] * buf[i];
    const rms = Math.sqrt(e / N);
    if (rms < 0.0025) return { rms, hz: 0, clarity: 0 };
    const lo = Math.max(4, Math.floor(sr / 3200)),
      hi = Math.min(W - 2, Math.ceil(sr / 200));
    const n = new Float32Array(hi + 2);
    let m0 = 0;
    for (let i = 0; i < W; i++) m0 += buf[i] * buf[i];
    let mt = m0;
    for (let t = 0; t <= hi + 1; t++) {
      let ac = 0;
      for (let i = 0; i < W; i++) ac += buf[i] * buf[i + t];
      n[t] = (2 * ac) / (m0 + mt || 1);
      mt += buf[t + W] * buf[t + W] - buf[t] * buf[t];
    }
    /* The highest peak after the first zero crossing; then the first peak nearly as high. */
    const peaks = [];
    let t = 1;
    while (t < hi && n[t] > 0) t++;
    let best = 0;
    for (; t < hi; t++)
      if (t >= lo && n[t] > 0 && n[t] >= n[t - 1] && n[t] > n[t + 1]) {
        peaks.push(t);
        if (n[t] > best) best = n[t];
      }
    if (!peaks.length) return { rms, hz: 0, clarity: 0 };
    const p = peaks.find((q) => n[q] >= best * 0.9),
      a = n[p - 1],
      b = n[p],
      c = n[p + 1];
    const peakAt = (q) => {
      const x = n[q - 1],
        y = n[q],
        z = n[q + 1];
      return q + (x - z) / (2 * (x - 2 * y + z) || 1);
    };
    let per = p + (a - c) / (2 * (a - 2 * b + c) || 1);
    /* Measure across several cycles: the same small error, divided by more of them. */
    for (let k = 2; (k + 0.5) * per < hi && k <= 6; k++) {
      let q = Math.round(per * k);
      if (n[q + 1] > n[q]) q++;
      else if (n[q - 1] > n[q]) q--;
      if (n[q] < b * 0.75) break;
      per = peakAt(q) / k;
    }
    /* An ocarina is nearly a pure tone. If little energy sits at the pitch we found, it's two notes
       blurring in the room, a voice, or noise: call it unclear. */
    const w = (2 * Math.PI) / per;
    let re = 0,
      im = 0,
      en = 0;
    for (let i = 0; i < N; i++) {
      const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)),
        v = buf[i] * h;
      re += v * Math.cos(w * i);
      im += v * Math.sin(w * i);
      en += v * v;
    }
    const pure = (re * re + im * im) / (en * N * 0.375 * 0.5 * (4 / 3) * 1.3333 || 1);
    return { rms, hz: sr / per, clarity: b, pure };
  };

  OC.clear = (d) => !!d.hz && d.clarity > 0.86 && d.rms > 0.006 && d.pure > 0.55;

  /* Turns raw pitch into notes. A repeated note needs a fresh tongue: a dip in loudness or a break in tone. */
  OC.Tracker = class {
    constructor(on) {
      this.on = on;
      this.reset();
    }
    reset() {
      this.cand = null;
      this.cn = 0;
      this.note = null;
      this.peak = 0;
      this.dip = true;
      this.quiet = 0;
      this.trail = [];
    }
    /* m = pitch in the player's fingering, as a float midi number, or null */
    push(m, rms, t) {
      if (m == null) {
        /* Loud but unclear is a blur between notes, not silence: hold on for a moment. */
        if (rms > Math.max(0.008, this.peak * 0.45) && t - (this.lastClear || 0) < 0.22) {
          this.cand = null;
          this.cn = 0;
          return;
        }
        if (!this.quiet) this.quiet = t;
        if (t - this.quiet >= 0.018) {
          this.dip = true;
          this.cand = null;
          this.cn = 0;
          if (this.note != null && t - this.quiet >= 0.028) {
            this.on({ type: 'off', m: this.note, t });
            this.note = null;
            this.peak = 0;
          }
        }
        return;
      }
      /* A tongued repeat is a quick, deep notch in loudness. Slow swells and room echo are not. */
      const dt = Math.min(0.1, Math.max(0.001, t - (this.lt || t)));
      this.lt = t;
      this.quiet = 0;
      this.lastClear = t;
      this.peak = Math.max(this.peak * Math.exp(-dt / 0.35), rms);
      if (!this.low && rms < this.peak * 0.4) {
        this.low = t;
        this.floor = rms;
      } else if (this.low) {
        this.floor = Math.min(this.floor, rms);
        if (t - this.low > 0.22) {
          this.low = 0;
          this.peak = rms;
        } else if (rms > this.floor * 1.9 && rms > this.peak * 0.5) {
          this.low = 0;
          this.dip = true;
          if (this.note != null) {
            this.on({ type: 'off', m: this.note, t });
            this.note = null;
          }
          this.cand = null;
          this.cn = 0;
        }
      }
      const r = Math.round(m);
      if (Math.abs(m - r) > 0.46) return;
      if (r === this.cand) this.cn++;
      else {
        this.cand = r;
        this.cn = 1;
        this.t0 = t;
      }
      if (this.cn >= 3 && t - this.t0 >= 0.034 && r !== this.note) {
        if (this.note != null) this.on({ type: 'off', m: this.note, t: this.t0 });
        this.note = r;
        this.dip = false;
        this.peak = rms;
        this.on({ type: 'on', m: r, t: this.t0 });
      }
    }
  };

  /* ---- the microphone ---- */
  const ear = (OC.ear = { on: false, state: 'off', live: null, subs: new Set(), mute: 0 });
  let stream,
    an,
    src,
    sp,
    raf,
    buf,
    last = 0;
  ear.start = async () => {
    if (ear.on) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      ear.state = 'none';
      return false;
    }
    try {
      session('play-and-record');
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const c = OC.audio();
      await c.resume();
      src = c.createMediaStreamSource(stream);
      an = c.createAnalyser();
      an.fftSize = 2048;
      an.smoothingTimeConstant = 0;
      ring = new Float32Array(2048);
      ear.on = true;
      ear.state = 'on';
      /* Read the stream itself, so listening doesn't slow down when the screen does (Low Power Mode). */
      if (c.audioWorklet && window.AudioWorkletNode)
        try {
          if (!c._cap) {
            await Promise.race([
              c.audioWorklet.addModule('js/capture.js'),
              new Promise((r, x) => setTimeout(x, 1500)),
            ]);
            c._cap = true;
          }
          if (!stream) return false;
          const w = new AudioWorkletNode(c, 'capture', { numberOfInputs: 1, numberOfOutputs: 1 });
          let off = Infinity;
          w.port.onmessage = (e) => {
            const at = e.data.f / c.sampleRate;
            off = Math.min(off + 1e-6, performance.now() / 1000 - at);
            feed(e.data.x, c.sampleRate, off + at);
          };
          sp = w;
          src.connect(w);
          w.connect(c.destination);
          return true;
        } catch (x) {
          /* fall through to the older way */
        }
      if (c.createScriptProcessor) {
        sp = c.createScriptProcessor(1024, 1, 1);
        sp.onaudioprocess = (e) => feed(e.inputBuffer.getChannelData(0), c.sampleRate);
        src.connect(sp);
        sp.connect(c.destination);
      } else {
        src.connect(an);
        buf = new Float32Array(2048);
        loop();
      }
      return true;
    } catch (e) {
      session('playback');
      ear.state = e && e.name === 'NotFoundError' ? 'none' : 'denied';
      return false;
    }
  };
  ear.stop = () => {
    cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (sp) {
      sp.onaudioprocess = null;
      if (sp.port) sp.port.onmessage = null;
      sp.disconnect();
      sp = null;
    }
    if (src) src.disconnect();
    stream = src = an = null;
    ear.on = false;
    ear.state = 'off';
    ear.live = null;
    session('playback');
    emit(null);
  };
  function emit(f) {
    ear.live = f;
    for (const s of ear.subs) s(f);
  }
  function frame(b, sr, t) {
    if (t < ear.mute) {
      emit({ m: null, rms: 0, t });
      return;
    }
    const d = OC.detect(b, sr),
      ok = OC.clear(d);
    emit({ m: ok ? OC.midi(d.hz) : null, rms: d.rms, clarity: d.clarity, t });
  }
  function loop() {
    raf = requestAnimationFrame(loop);
    const t = performance.now() / 1000;
    if (t - last < 0.014 || !an) return;
    last = t;
    an.getFloatTimeDomainData(buf);
    frame(buf, ctx.sampleRate, t);
  }
  let ring;
  /* Add new samples and look every ~11 ms, however big the block was. */
  function feed(x, sr, end) {
    if (!ear.on) return;
    const now = end || performance.now() / 1000,
      H = 512;
    for (let p = 0; p < x.length; p += H) {
      const part = x.subarray(p, p + H);
      ring.copyWithin(0, part.length);
      ring.set(part, 2048 - part.length);
      frame(ring, sr, now - (x.length - p - part.length) / sr);
    }
  }
  ear._feed = (x, sr) => {
    ear.on = true;
    ring = ring || new Float32Array(2048);
    feed(x, sr);
  };
  window.__pcm = (b64, sr) => {
    /* 16-bit mono samples from the iPhone app */
    if (!ear.on) return;
    const s = atob(b64),
      n = s.length >> 1,
      x = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let v = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8);
      if (v > 32767) v -= 65536;
      x[i] = v / 32768;
    }
    feed(x, sr);
  };
  /* Test hook: feed any buffer through the same path as the microphone. */
  ear._frame = frame;

  OC.haptic = () => {
    if (navigator.vibrate && !ear.on && matchMedia('(pointer: coarse)').matches) navigator.vibrate(8);
  };
})();

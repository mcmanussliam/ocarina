/* Notes, fingerings and tune notation.
   Pitches are MIDI numbers as sounded by an alto C ocarina: low C = 72 (C5), top F = 89 (F6). */
(function () {
  const OC = (window.OC = window.OC || {});
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  const mod = (n, m) => ((n % m) + m) % m;
  OC.mod = mod;
  OC.name = (m) => NAMES[mod(m, 12)];
  OC.isNat = (m) => [0, 2, 4, 5, 7, 9, 11].includes(mod(m, 12));
  /* Spoken place in the range, so "high C" and "low C" never get mixed up. */
  OC.fullName = (m) => {
    const n = OC.name(m);
    if (m < 72) return 'lowest ' + n;
    if (m < 74) return 'low ' + n;
    if (m >= 84) return 'high ' + n;
    return n;
  };
  OC.hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  OC.midi = (hz) => 69 + 12 * Math.log2(hz / 440);

  /* Fingers: L/R hand, T thumb, 1 index, 2 middle, 3 ring, 4 little. Ls/Rs are the two tiny sub-holes. */
  OC.FINGER = {
    LT: 'left thumb',
    L1: 'left index',
    L2: 'left middle',
    L3: 'left ring',
    L4: 'left little',
    RT: 'right thumb',
    R1: 'right index',
    R2: 'right middle',
    R3: 'right ring',
    R4: 'right little',
    Ls: 'left sub-hole',
    Rs: 'right sub-hole',
  };
  const ALL12 = ['L4', 'L3', 'L2', 'L1', 'R1', 'R2', 'R3', 'R4', 'LT', 'RT'];
  const open = (...o) => ALL12.filter((h) => !o.includes(h));
  const F12 = {
    69: [...ALL12, 'Ls', 'Rs'],
    70: [...ALL12, 'Ls'],
    71: [...ALL12, 'Rs'],
    72: ALL12,
    73: [...open('R4'), 'Rs'],
    74: open('R4'),
    75: [...open('R3', 'R4'), 'Rs'],
    76: open('R3', 'R4'),
    77: open('R2', 'R3', 'R4'),
    78: open('R1', 'R2', 'R4'),
    79: open('R1', 'R2', 'R3', 'R4'),
    80: open('L3', 'R1', 'R2', 'R4'),
    81: ['L4', 'L2', 'L1', 'LT', 'RT'],
    82: ['L4', 'L1', 'LT', 'RT', 'R3'],
    83: ['L4', 'L1', 'LT', 'RT'],
    84: ['L4', 'LT', 'RT'],
    85: ['L4', 'RT', 'R3'],
    86: ['L4', 'RT'],
    87: ['L4', 'R3'],
    88: ['L4'],
    89: [],
  };
  OC.INST = {
    12: { id: '12', name: '12-hole', lo: 69, hi: 89, map: F12, holes: [...ALL12, 'Ls', 'Rs'] },
  };

  /* Hole state for a note: {L1: 1, ...}; missing holes are open. */
  OC.holes = (inst, midi) => {
    const a = OC.INST[inst].map[midi];
    if (!a) return null;
    const o = {};
    for (const h of a) o[h] = 1;
    return o;
  };
  OC.noteFromHoles = (inst, set) => {
    const I = OC.INST[inst];
    for (let m = I.lo; m <= I.hi; m++) {
      const h = OC.holes(inst, m);
      if (I.holes.every((k) => (h[k] || 0) === (set[k] || 0))) return m;
    }
    return null;
  };
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  OC.list = list;
  /* Names fingers in plain words; whole hands and pairs are shortened. */
  function fingers(ids) {
    const out = [];
    const L = ids.filter((h) => /^L[1-4]$/.test(h)),
      R = ids.filter((h) => /^R[1-4]$/.test(h));
    const T = ids.filter((h) => h[1] === 'T');
    const word = { 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' };
    const hand = (a, side) => {
      if (!a.length) return;
      if (a.length === 4) out.push('all four ' + side + ' fingers');
      else
        out.push(
          side +
            ' ' +
            list(a.map((h) => word[h[1]]).sort((x, y) => 'imrl'.indexOf(x[0]) - 'imrl'.indexOf(y[0]))),
        );
    };
    hand(L, 'left');
    hand(R, 'right');
    if (T.length === 2) out.push('both thumbs');
    else if (T.length) out.push(OC.FINGER[T[0]]);
    return out.join(', ');
  }
  OC.fingers = fingers;
  /* What has to move to get from one fingering to another. */
  OC.diff = (inst, from, to) => {
    const a = OC.holes(inst, from) || {},
      b = OC.holes(inst, to) || {};
    const lift = [],
      press = [],
      half = [];
    for (const h of OC.INST[inst].holes) {
      const x = a[h] || 0,
        y = b[h] || 0;
      if (x === y) continue;
      if (y === 0.5) half.push(h);
      else if (y > x) press.push(h);
      else lift.push(h);
    }
    return { lift, press, half, text: moves(lift, press, half) };
  };
  const subs = (a) => a.filter((h) => h[1] === 's'),
    mains = (a) => a.filter((h) => h[1] !== 's');
  const subName = (a) =>
    a.length === 2 ? 'both tiny holes' : 'the ' + (a[0] === 'Ls' ? 'left' : 'right') + ' tiny hole';
  function moves(lift, press, half) {
    const b = [];
    if (mains(lift).length) b.push('lift ' + fingers(mains(lift)));
    if (mains(press).length) b.push('add ' + fingers(mains(press)));
    if (half.length) b.push('half-cover with ' + fingers(half));
    if (subs(lift).length) b.push('slide off ' + subName(subs(lift)));
    if (subs(press).length) b.push('slide onto ' + subName(subs(press)));
    const t = b.join('; ');
    return t ? t[0].toUpperCase() + t.slice(1) : '';
  }
  OC.shape = (inst, m) => {
    const h = OC.holes(inst, m),
      all = OC.INST[inst].holes.filter((x) => x[1] !== 's');
    if (!h) return '';
    const on = Object.keys(h),
      full = mains(on).filter((k) => h[k] === 1),
      half = on.filter((k) => h[k] === 0.5),
      sb = subs(on);
    if (!on.length) return 'All fingers up';
    const tail =
      (half.length ? '; half-cover with ' + fingers(half) : '') +
      (sb.length ? ', and slide onto ' + subName(sb) : '');
    if (full.length === all.length) return 'All fingers down' + tail;
    return 'Fingers down: ' + fingers(full) + tail;
  };

  /* Tune notation: C–B = 72–83, c–f = 84–89, a comma drops an octave, ^ sharp, _ flat, z rest,
     then a length ("2", "3/2", "/2"). "-" ties to the next note, "|" is a barline, a new line starts a phrase. */
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  OC.parse = (src, unit) => {
    const notes = [],
      phrases = [],
      bars = [];
    let t = 0,
      tie = false;
    for (const line of src.trim().split('\n')) {
      const start = notes.length;
      const re = /([\^_]?)([A-Ga-gz])([,']*)(\d+)?(\/(\d+)?)?(-)?|\|/g;
      let m;
      while ((m = re.exec(line))) {
        if (m[0] === '|') {
          bars.push(t);
          continue;
        }
        const d = ((m[4] ? +m[4] : 1) / (m[5] ? +(m[6] || 2) : 1)) * unit;
        if (m[2] === 'z') {
          t += d;
          tie = false;
          continue;
        }
        let p = 72 + PC[m[2].toUpperCase()] + (m[2] === m[2].toLowerCase() ? 12 : 0);
        p += m[1] === '^' ? 1 : m[1] === '_' ? -1 : 0;
        for (const c of m[3]) p += c === ',' ? -12 : 12;
        const last = notes[notes.length - 1];
        if (tie && last && last.m === p) last.d += d;
        else notes.push({ m: p, t, d });
        tie = !!m[7];
        t += d;
      }
      if (notes.length > start) phrases.push([start, notes.length]);
    }
    return { notes, phrases, bars, len: t };
  };

  /* Best key for an instrument: fits the range, then fewest sharps and flats, then smallest move. */
  OC.fit = (notes, inst) => {
    const I = OC.INST[inst];
    const ms = notes.map((n) => n.m),
      lo = Math.min(...ms),
      hi = Math.max(...ms);
    if (hi - lo > I.hi - I.lo) return null;
    let best = null;
    for (let s = I.lo - lo; s <= I.hi - hi; s++) {
      let c = Math.abs(s) * 0.12;
      for (const m of ms) {
        if (!OC.isNat(m + s)) c += 1;
        if (m + s < 72) c += 0.6;
        if (m + s > 88) c += 0.3;
      }
      c = c / ms.length + (s === 0 ? -0.05 : 0);
      if (!best || c < best.c) best = { s, c };
    }
    return best.s;
  };

  /* Prepare a song for an instrument: notes, phrases, chords, beats. */
  OC.arrange = (song, inst) => {
    let p;
    if (song.notes) {
      let t = 0;
      const notes = [];
      for (const n of song.notes) {
        if (n.m != null) notes.push({ m: n.m, t, d: n.d });
        t += n.d;
      }
      p = { notes, phrases: autoPhrases(notes, song.beats || 4), bars: [], len: t };
    } else p = OC.parse(song.abc, song.u || 1);
    if (!p.notes.length) return null;
    const I = OC.INST[inst];
    const inRange = p.notes.every((n) => n.m >= I.lo && n.m <= I.hi);
    const s = inRange ? 0 : OC.fit(p.notes, inst);
    if (s === null) return null;
    p.shift = s;
    p.notes = p.notes.map((n) => ({ ...n, m: n.m + s }));
    p.beats = song.beats || 4;
    p.pickup = song.pickup || 0;
    p.chords = song.ch ? song.ch.trim().split(/\s+/) : null;
    p.set = [...new Set(p.notes.map((n) => n.m))].sort((a, b) => a - b);
    return p;
  };
  function autoPhrases(notes, beats) {
    const out = [];
    let s = 0;
    for (let i = 1; i <= notes.length; i++) {
      const end = i === notes.length;
      const len = i - s,
        prev = notes[i - 1];
      const gap = !end && notes[i].t - (prev.t + prev.d) > 0.4;
      if (end || (len >= 4 && (gap || prev.d >= 2)) || len >= 12) {
        if (end && len < 3 && out.length) out[out.length - 1][1] = i;
        else out.push([s, i]);
        s = i;
      }
    }
    return out;
  }

  /* Free text to notes: "G A B C' D'", "G5 A5", "Bb", "F#", with - or _ to hold and / to rest. */
  OC.readText = (txt) => {
    const out = [];
    const re = /([A-Ga-g])([#♯b♭]?)(\d)?(['’,]*)|([-~_]+)|([\/.]+)|\s+/g;
    let m,
      octs = [];
    const raw = [];
    while ((m = re.exec(txt))) {
      if (m[1]) {
        if (m[1] === 'b' && !m[3] && raw.length && 0) continue;
        const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0;
        const n = {
          pc: PC[m[1].toUpperCase()] + acc,
          oct: m[3] ? +m[3] : null,
          up: (m[4] || '').replace(/,/g, '').length,
          dn: (m[4] || '').replace(/[^,]/g, '').length,
          d: 1,
        };
        if (n.oct !== null) octs.push(n.oct);
        raw.push(n);
      } else if (m[5] && raw.length) raw[raw.length - 1].d += m[5].length;
      else if (m[6]) raw.push({ rest: true, d: m[6].length });
    }
    /* Most tabs write an octave below the sound (C4 = low C); some write the real pitch (C5). */
    let base = 60;
    if (octs.length) {
      const ms = raw.filter((n) => n.oct != null).map((n) => 12 + n.oct * 12 + n.pc);
      const mean = ms.reduce((a, b) => a + b, 0) / ms.length;
      base = mean > 73 ? 72 : 60;
      for (const n of raw)
        out.push(
          n.rest
            ? { m: null, d: n.d }
            : {
                m:
                  (n.oct != null ? 12 + n.oct * 12 + n.pc : base + n.pc) +
                  (base === 60 ? 12 : 0) +
                  12 * n.up -
                  12 * n.dn,
                d: n.d,
              },
        );
    } else
      for (const n of raw)
        out.push(n.rest ? { m: null, d: n.d } : { m: 72 + n.pc + 12 * n.up - 12 * n.dn, d: n.d });
    return out;
  };

  /* MIDI file: the busiest-sounding top line of the first track that has notes. */
  OC.readMidi = (buf) => {
    const v = new DataView(buf);
    let p = 0;
    const str = (n) => {
      let s = '';
      for (let i = 0; i < n; i++) s += String.fromCharCode(v.getUint8(p++));
      return s;
    };
    const u32 = () => {
      const x = v.getUint32(p);
      p += 4;
      return x;
    };
    const u16 = () => {
      const x = v.getUint16(p);
      p += 2;
      return x;
    };
    const vl = () => {
      let x = 0,
        b;
      do {
        b = v.getUint8(p++);
        x = (x << 7) | (b & 127);
      } while (b & 128);
      return x;
    };
    if (str(4) !== 'MThd') throw new Error('That file isn’t a MIDI file.');
    p += 4;
    u16();
    const nt = u16(),
      div = u16();
    let bpm = 0;
    const tracks = [];
    for (let k = 0; k < nt && p < buf.byteLength; k++) {
      if (str(4) !== 'MTrk') break;
      const end = u32() + p;
      let t = 0,
        st = 0;
      const on = {},
        ns = [];
      while (p < end) {
        t += vl();
        let b = v.getUint8(p);
        if (b & 128) {
          p++;
          if (b < 0xf0) st = b;
        } else b = st;
        if (b === 0xff) {
          const ty = v.getUint8(p++),
            l = vl();
          if (ty === 0x51 && !bpm)
            bpm = Math.round(6e7 / ((v.getUint8(p) << 16) | (v.getUint8(p + 1) << 8) | v.getUint8(p + 2)));
          p += l;
        } else if (b === 0xf0 || b === 0xf7) p += vl();
        else {
          const hi = b >> 4,
            ch = b & 15,
            a = v.getUint8(p++);
          if (hi === 12 || hi === 13) continue;
          const c = v.getUint8(p++),
            key = ch + ':' + a;
          if (hi === 9 && c > 0 && ch !== 9) on[key] = t;
          else if ((hi === 8 || (hi === 9 && !c)) && on[key] != null) {
            ns.push({ m: a, t: on[key] / div, d: (t - on[key]) / div });
            delete on[key];
          }
        }
      }
      p = end;
      if (ns.length) tracks.push(ns);
    }
    if (!tracks.length) throw new Error('There are no notes in that MIDI file.');
    const avg = (a) => a.reduce((s, n) => s + n.m, 0) / a.length;
    const solo = tracks.filter((t) => t.length > 5).sort((a, b) => avg(b) - avg(a))[0] || tracks[0];
    return { notes: OC.monophonic(solo), bpm: bpm || 90 };
  };
  OC.readMusicXML = (txt) => {
    const x = new DOMParser().parseFromString(txt, 'text/xml');
    const part = x.querySelector('part');
    if (!part) throw new Error('That file has no music part to read.');
    let div = 1,
      t = 0,
      last = 0;
    const ns = [];
    const val = (e, s) => {
      const q = e.querySelector(s);
      return q ? +q.textContent : 0;
    };
    for (const me of part.querySelectorAll('measure'))
      for (const e of me.children) {
        if (e.tagName === 'attributes' && e.querySelector('divisions')) div = val(e, 'divisions') || 1;
        if (e.tagName === 'backup') t -= val(e, 'duration') / div;
        if (e.tagName === 'forward') t += val(e, 'duration') / div;
        if (e.tagName !== 'note' || e.querySelector('grace')) continue;
        const d = val(e, 'duration') / div,
          ch = e.querySelector('chord'),
          at = ch ? last : t;
        const pt = e.querySelector('pitch');
        if (pt && (val(e, 'voice') || 1) === 1) {
          const m = 12 + 12 * val(pt, 'octave') + PC[pt.querySelector('step').textContent] + val(pt, 'alter');
          const stop = e.querySelector('tie[type=stop]'),
            pr = ns[ns.length - 1];
          if (stop && pr && pr.m === m) pr.d += d;
          else ns.push({ m, t: at, d });
        }
        if (!ch) {
          last = t;
          t += d;
        }
      }
    if (!ns.length) throw new Error('There are no notes in that file.');
    const s = x.querySelector('sound[tempo]');
    return {
      notes: OC.monophonic(ns),
      bpm: s ? Math.round(+s.getAttribute('tempo')) : 90,
      title: (x.querySelector('work-title, movement-title') || {}).textContent,
    };
  };
  /* Keep the top note at each moment and turn gaps into rests. */
  OC.monophonic = (ns) => {
    ns = ns.slice().sort((a, b) => a.t - b.t || b.m - a.m);
    const top = [];
    for (const n of ns) {
      const p = top[top.length - 1];
      if (p && Math.abs(p.t - n.t) < 0.05) continue;
      if (p && p.t + p.d > n.t) p.d = n.t - p.t;
      top.push({ ...n });
    }
    const out = [],
      q = (x) => Math.max(0.25, Math.round(x * 4) / 4);
    top.forEach((n, i) => {
      const next = top[i + 1],
        span = next ? next.t - n.t : n.d;
      let d = n.d / span > 0.6 ? span : n.d;
      out.push({ m: n.m, d: q(d) });
      const r = Math.round((span - q(d)) * 4) / 4;
      if (next && r >= 0.25) out.push({ m: null, d: r });
    });
    return out;
  };
})();

/* The song player. Learn waits for you; In time keeps the beat; By heart hides the answers. */
(function () {
  const OC = window.OC,
    { $, $$, esc, i: ic } = OC,
    S = () => OC.store.s;
  /* The tune as letters drifting past. The note you're on is huge; the rest shrink into the distance.
     Higher notes sit higher, and a line after a letter means hold it. */
  OC.air = (box, arr, lane) => {
    const min = Math.min(...arr.notes.map((n) => n.d)),
      px = Math.max(66, Math.min(150, 58 / min));
    box.innerHTML =
      '<div class="air">' +
      arr.notes
        .map((n, k) => {
          n.x = n.t * px;
          const w = n.d * px * 0.8 - 50;
          return `<div class="n" data-i="${k}"><b>${OC.name(n.m)}</b>${w > 14 ? '<i></i>' : ''}</div>`;
        })
        .join('') +
      '<div class="dot"></div></div><div class="count" hidden></div>';
    const air = $('.air', box),
      els = $$('.n', box),
      dot = $('.dot', box);
    let pitch = arr.notes[0].m,
      shownK = new Set();
    const at = () => {
      const c = OC.middle(lane);
      return {
        W: c.W,
        cx: c.x,
        cy: c.y,
        k: Math.max(0.55, Math.min(1.25, c.h / 175)),
        far: Math.max(520, c.w * 0.62),
      };
    };
    return {
      air,
      pills: els,
      px,
      move(x, smooth, m) {
        const g = at();
        air.classList.toggle('ease', !!smooth);
        pitch = smooth ? m : pitch + (m - pitch) * 0.12;
        const seen = new Set(),
          pos = {};
        arr.notes.forEach((n, k) => {
          const dx = n.x - x,
            a = Math.abs(dx);
          if (a > g.far) return;
          seen.add(k);
          const near = Math.exp(-((a / 40) ** 2)),
            s = (0.3 + 0.7 * near - Math.min(0.1, a / 5000)) * g.k,
            X = g.cx + (dx * 0.8 + Math.sign(dx) * 66 * (1 - Math.exp(-a / 34))) * g.k,
            Y = g.cy + Math.max(-92, Math.min(92, (pitch - n.m) * 8)) * (1 - near) * g.k;
          const o =
            a < 24
              ? 1
              : dx > 0
                ? Math.max(0.05, 0.6 * (1 - a / g.far))
                : Math.max(0, 0.26 - (a / g.far) * 0.3);
          pos[k] = [X, s];
          const e = els[k];
          e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${s.toFixed(3)})`;
          e.style.opacity = o.toFixed(2);
          if (!shownK.has(k)) e.style.display = '';
        });
        for (const k of seen) {
          const b = els[k].lastElementChild;
          if (b.tagName !== 'I') continue;
          const s = pos[k][1],
            nx = pos[k + 1] || [pos[k][0] + (arr.notes[k].d * px * 0.8 + 66) * g.k, 0.3 * g.k];
          b.style.transform = `scaleX(${Math.max(0, (nx[0] - pos[k][0] - 78 * s - 74 * nx[1]) / s / 100).toFixed(3)})`;
        }
        els.forEach((e, k) => {
          if (!seen.has(k) && (shownK.has(k) || !e.dataset.z)) {
            e.style.display = 'none';
            e.dataset.z = 1;
          }
        });
        shownK = seen;
      },
      hear(c) {
        const g = at();
        dot.classList.toggle('live', c != null);
        if (c != null)
          dot.style.transform = `translate(${g.cx - 100 * g.k}px,${g.cy - Math.max(-2, Math.min(2, c)) * 42}px)`;
      },
      count(c) {
        const g = at();
        c.style.transform = `translate(${g.cx}px,${g.cy}px) translate(-50%,-50%) scale(${g.k})`;
      },
    };
  };

  OC.openPlayer = (song, opt = {}) => {
    const inst = S().inst,
      arr = OC.arrange(song, inst);
    if (!arr) {
      OC.toast('This one needs more notes than a 12-hole ocarina has.');
      return;
    }
    const N = arr.notes,
      beatsBar = arr.beats;
    let mode = opt.mode || 'step',
      range = opt.phrase != null ? arr.phrases[opt.phrase] : [0, N.length],
      loop = opt.phrase != null;
    let at = range[0],
      R,
      input,
      run = null,
      hints = 0,
      errs = new Array(N.length).fill(0),
      slips = 0,
      said = [],
      warned = 0,
      wrongAt = 0,
      shown = mode !== 'heart',
      over = null,
      reps = 0;
    const speeds = S().speed;
    let speed = speeds[song.id] || 1;
    const tool = (a, icon, label, key, x = '') =>
      `<button class="tool" data-a="${a}" aria-label="${label}"${x}>${ic(icon)}<span class="l">${label}</span><kbd>${key}</kbd></button>`;
    const v = OC.el(`<section class="view song" tabindex="-1" aria-label="${esc(song.t)}">
      <div class="sub"><a class="back" href="#/songs" data-a="close" aria-label="Back">${ic('back')}<span>Back</span></a><div class="ttl"><h1>${esc(song.t)}</h1><span>${esc(song.by || '')}</span></div>
        <div class="spd" role="group" aria-label="Speed"><kbd>-</kbd><button class="ib" data-a="slow" aria-label="Slower">${ic('minus')}</button><output></output><button class="ib" data-a="quick" aria-label="Faster">${ic('plus')}</button><kbd>=</kbd></div><button class="ib" data-a="more" aria-label="Practice options">${ic('more')}</button></div>
      <div class="track" role="group" aria-label="Phrases">${arr.phrases.length > 1 ? arr.phrases.map(([a, b], k) => `<button data-ph="${k}" style="--n:${b - a}" aria-label="Phrase ${k + 1} of ${arr.phrases.length}"></button>`).join('') : ''}</div>
      <div class="lane"></div><div class="words" aria-live="polite"><div class="how"></div><div class="nx"></div><div class="do"><button class="btn" data-a="main"><span></span><kbd>Enter</kbd></button><button class="btn alt" data-a="peek">Show this note<kbd>T</kbd></button></div></div><div class="slot"></div>
      <div class="tools">${tool('hear', 'hear', 'Hear it', 'P')}<div class="modes" role="group" aria-label="How to practise">${[
        ['step', 'Learn', 1],
        ['flow', 'In time', 2],
        ['heart', 'Memory', 3],
      ]
        .map(
          ([m, t, k]) =>
            `<button class="tool" data-m="${m}"><span class="l">${t}</span><kbd>${k}</kbd></button>`,
        )
        .join(
          '',
        )}</div>${tool('loop', 'loop', 'Loop', 'R', ' aria-pressed="false"')}${tool('ear', 'ear', 'Listen', 'M', ' aria-pressed="false"')}</div></section>`);
    $('#main').append(v);
    const under = OC.under(),
      q = (s) => $(s, v) || $(s, under),
      hands = new OC.Hands(inst, () => played()),
      slot = q('.slot');
    OC.setSlot(slot);
    v.focus({ preventScroll: true });
    const stand = (k = 0) => ({
        e: 62 + 4 * Math.sin(k * 1.3),
        y: 0.13 * Math.sin(k * 1.7),
        w: 0.96,
        cx: 0.5 + 0.008 * Math.sin(k * 2.1),
        cy: 0.48,
        mat: 0,
        bob: 0.7,
      }),
      onOca = { hole: (id, sweep) => finger(id, sweep), body: () => touch() };
    OC.useOcarina(inst);
    OC.pose(stand(), onOca);
    const layout = () => {
      R = OC.air(under, arr, q('.lane'));
      R.pills.forEach((p, k) => k < at && p.classList.add('ok'));
      paint();
      slide(posX(at), false);
    };
    const posX = (k) => N[Math.min(k, N.length - 1)].x || 0;
    const slide = (x, smooth) => R.move(x, smooth || !run, N[Math.min(at, N.length - 1)].m);

    function marks() {
      $$('.track button', v).forEach((b, k) => {
        const [a, z] = arr.phrases[k],
          cur = at >= a && at < z;
        b.style.setProperty('--p', Math.max(0, Math.min(1, (at - a) / (z - a))));
        if (cur) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
        b.classList.toggle('lp', loop && range[0] === a && range[1] === z);
      });
      q('output').textContent = Math.round(speed * 100) + '%';
    }
    const say = (t, sub, bad) => {
      if (t != null) q('.how').textContent = t;
      q('.nx').textContent = sub || '';
      q('.nx').classList.toggle('bad', !!bad);
    };
    function paint() {
      if (!R) return;
      const hide = mode === 'heart' && !shown;
      R.pills.forEach((p, k) => {
        p.classList.toggle('cur', k === at);
        p.classList.toggle('peek', k === at && shown);
        if (k >= at && !run) p.classList.remove('ok', 'no');
      });
      R.air.classList.toggle('veil', mode === 'heart' || !S().names);
      q('[data-a=peek]').hidden = !hide;
      const n = N[at];
      if (!n) return;
      const prev = at > range[0] ? N[at - 1].m : null,
        nx = at + 1 < range[1] ? N[at + 1] : null,
        same = prev === n.m,
        df = prev != null ? OC.diff(inst, prev, n.m) : null;
      OC.caps([]);
      if (hide) {
        OC.want([]);
        OC.tags([]);
        OC.caps(OC.ear.on ? [] : OC.INST[12].holes);
        say(
          at ? '' : 'From memory',
          at
            ? ''
            : OC.ear.on
              ? 'Play the whole tune'
              : OC.keysOn()
                ? 'Set the fingers yourself. Space repeats a note.'
                : 'Set the fingers yourself. Touch the ocarina to repeat a note.',
        );
      } else if (mode === 'heart') {
        OC.setHoles(OC.holes(inst, n.m));
        say(OC.shape(inst, n.m));
      } else if (OC.ear.on || mode === 'flow') {
        OC.want([]);
        OC.tags([]);
        OC.setHoles(OC.holes(inst, n.m), df);
        say(
          mode === 'flow'
            ? 'Play it in time'
            : prev == null
              ? OC.shape(inst, n.m)
              : same
                ? 'Same again: “too”'
                : df.text,
          mode === 'flow'
            ? OC.ear.on
              ? 'Play along on your ocarina'
              : OC.keysOn()
                ? 'Press Space on every note'
                : 'Touch the ocarina on every note'
            : nx && nx.m !== n.m
              ? `Then ${OC.name(nx.m)}: ${low(OC.diff(inst, n.m, nx.m).text)}`
              : '',
        );
      } else {
        hands.aim(same ? null : prev, n.m);
        say(
          prev == null
            ? OC.keysOn()
              ? 'Press Space to blow'
              : 'Touch the ocarina to blow'
            : same
              ? 'Same again'
              : df.text,
          prev == null
            ? OC.shape(inst, n.m)
            : same
              ? OC.keysOn()
                ? 'Press Space'
                : 'Touch the ocarina'
              : '',
        );
      }
      marks();
    }
    const low = (t) => (t ? t[0].toLowerCase() + t.slice(1) : t);
    function dock() {
      const f = run && run.kind,
        mb = q('[data-a=main]');
      mb.hidden = mode !== 'flow' || f === 'demo';
      $('span', mb).textContent = f === 'flow' ? 'Stop' : 'Start';
      const lp = q('[data-a=loop]');
      lp.style.visibility = arr.phrases.length < 2 || mode === 'heart' ? 'hidden' : '';
      lp.setAttribute('aria-pressed', loop);
      lp.setAttribute('aria-label', loop ? 'Stop looping' : 'Loop this phrase');
      const hb = q('[data-a=hear]');
      hb.innerHTML = `${ic(f === 'demo' ? 'stop' : 'hear')}<span class="l">${f === 'demo' ? 'Stop' : 'Hear it'}</span><kbd>P</kbd>`;
      hb.setAttribute('aria-label', f === 'demo' ? 'Stop' : 'Hear it');
      OC.micMark();
      $$('[data-m]', v).forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === mode));
      marks();
    }
    function setMode(m) {
      stop();
      mode = m;
      shown = m !== 'heart';
      if (m === 'heart') {
        range = [0, N.length];
        loop = false;
      }
      reset();
    }
    function reset() {
      at = range[0];
      hints = 0;
      slips = 0;
      reps = 0;
      errs.fill(0);
      R && R.pills.forEach((p) => p.classList.remove('ok', 'no'));
      if (mode === 'heart') {
        shown = false;
        OC.setHoles({});
      }
      paint();
      slide(posX(at), true);
      OC.pose(stand(at));
      dock();
    }

    /* ---- Learn and By heart: wait for the right note ---- */
    function hit(k, ok) {
      const p = R.pills[k];
      p.classList.add(ok ? 'ok' : 'no');
    }
    function advance() {
      const prev = at > range[0] ? N[at - 1].m : null;
      if (prev != null) OC.store.move(prev, N[at].m, !errs[at]);
      hit(at, true);
      at++;
      warned = 0;
      wrongAt = 0;
      if (mode === 'heart') shown = false;
      if (at >= range[1]) {
        if (loop) {
          reps++;
          OC.chime([79, 84]);
          setTimeout(() => {
            if (loop && at >= range[1]) {
              const r = reps;
              at = range[0];
              R.pills.forEach((p, k) => k >= at && p.classList.remove('ok', 'no'));
              paint();
              slide(posX(at), true);
              q('.nx').textContent = r === 1 ? 'Once through. Again.' : `${r} times through`;
            }
          }, 500);
          return;
        }
        return finish();
      }
      OC.react('lean', N[at].m > N[at - 1].m ? 0.5 : N[at].m < N[at - 1].m ? -0.5 : 0);
      OC.pose(stand(at));
      paint();
      slide(posX(at), true);
    }
    function onNote(m, src) {
      if (over) return;
      if (run) return;
      if (mode === 'flow') return;
      if (at >= range[1]) return;
      if (m === N[at].m) {
        OC.haptics();
        OC.react('sound');
        if (src === 'ear') {
          said.push(m);
          if (said.length > 4) said.shift();
        }
        return advance();
      }
      if (src === 'ear') {
        /* Follow the player: if the last few notes fit a little further on, or the start of the phrase
           or tune, move there. Notes skipped on the way count as slips. */
        said.push(m);
        if (said.length > 4) said.shift();
        const L = said.length,
          fits = (k, n) => L >= n && k + n <= range[1] && said.slice(-n).every((x, q) => N[k + q].m === x);
        const jump = (k, n) => {
          for (let q = at; q < k; q++) {
            slips++;
            errs[q]++;
            hit(q, false);
          }
          for (let q = k; q < k + n; q++) hit(q, true);
          if (k < at) R.pills.forEach((x, q) => q >= k + n && x.classList.remove('ok', 'no'));
          at = k + n - 1;
          said = [];
          advance();
        };
        for (let k = at + 1; k <= at + 6; k++) {
          const n = k === at + 1 ? 2 : 3;
          if (fits(k, n)) return jump(k, n);
        }
        for (const k of [phraseAt(at)[0], range[0]]) if (k + 4 < at && fits(k, 4)) return jump(k, 4);
        wrongAt = performance.now();
        return;
      }
      wrong(m);
    }
    function wrong(m) {
      OC.react('bad');
      if (!errs[at]) slips++;
      errs[at]++;
      const n = N[at];
      if (mode === 'heart' && !shown) return say(null, 'Not that one', 1);
      const prev = at > range[0] ? N[at - 1].m : null;
      say(
        null,
        m === prev
          ? `Still on ${OC.name(m)}. ${OC.diff(inst, m, n.m).text}`
          : `That’s ${OC.fullName(m)}. ${OC.diff(inst, m, n.m).text}`,
        1,
      );
    }
    /* ---- playing by touch ---- */
    function played() {
      OC.audio();
      if (!OC.ear.on) OC.blow(N[at].m, 0, Math.min(1.1, 0.25 + N[at].d * 0.3), 0.26);
      OC.react('sound');
      OC.haptics();
      advance();
    }
    function finger(id, sweep, key) {
      if (over) return;
      if (run) return run.kind === 'flow' && !sweep ? touch() : null;
      if (at >= range[1]) return;
      if (mode === 'flow') return go('flow');
      if (mode === 'heart' && !shown) {
        const h = { ...OC.holds },
          nx = h[id] ? 0 : 1;
        if (nx) h[id] = nx;
        else delete h[id];
        OC.setHoles(h);
        if (OC.noteFromHoles(inst, h) === N[at].m && N[at].m !== (at ? N[at - 1].m : null)) played();
        else OC.pluck(64, OC.now(), 0.04);
        return;
      }
      if (OC.ear.on || (!hands.left.length && !key)) return touch();
      if (!hands.left.length) {
        OC.react('bad');
        return say(null, 'Fingers stay as they are. Press Space to blow.', 1);
      }
      if (!hands.tap(id) && !sweep) {
        OC.react('bad');
        if (!errs[at]) slips++;
        errs[at]++;
        say(null, `${OC.fingers([id]).replace(/^./, (c) => c.toUpperCase())} stays where it is`, 1);
      }
    }
    function touch() {
      if (over || at >= range[1]) return;
      OC.audio();
      if (run) return run.kind === 'flow' ? beat() : null;
      if (mode === 'flow') return go('flow');
      if (mode === 'heart' && !shown) {
        const m = OC.noteFromHoles(inst, OC.holds);
        if (m === N[at].m) return played();
        if (m != null) {
          OC.blow(m, 0, 0.3, 0.2);
          wrong(m);
        }
        return;
      }
      if (hands.left.length) {
        errs[at] = errs[at] || 0;
        return hands.finish();
      }
      played();
    }
    /* In time, by touch: any touch near a note's start counts as playing it. */
    function beat() {
      const r = run,
        pos = r.start + (OC.now() - r.t0) * r.bps;
      if (pos < r.start - 0.35 * r.bps) return;
      r.played = true;
      let b = -1,
        bd = 0.24 * r.bps;
      for (let j = Math.max(r.a, r.k - 3); j < Math.min(r.b, r.k + 4); j++) {
        const c = R.pills[j].classList,
          d = Math.abs(pos - N[j].t);
        if (!c.contains('ok') && !c.contains('no') && d < bd) {
          bd = d;
          b = j;
        }
      }
      if (b < 0) return OC.react('bad');
      hit(b, true);
      OC.react('sound');
      const h = OC.blow(N[b].m, 0, (N[b].d / r.bps) * 0.85, 0.26);
      r.live.push(h);
    }
    let sagging = 0;
    function live(m, f) {
      const n = N[Math.min(at, N.length - 1)];
      if (m == null) {
        R && R.hear(null);
        sagging = 0;
        return;
      }
      R.hear(m - n.m);
      if (run || mode === 'flow' || at >= range[1]) return;
      const en = input.earNote;
      if (en != null && en !== n.m && wrongAt && performance.now() - wrongAt > 280) {
        const prev = at > range[0] ? N[at - 1].m : null;
        wrongAt = 0;
        if (en !== prev) wrong(en);
      }
      const c = m - n.m;
      if (Math.abs(c) > 0.42 && Math.abs(c) < 0.75) {
        if (++sagging === 16) say(null, c < 0 ? 'Nearly: a little more air' : 'Nearly: a little less air', 1);
      } else sagging = 0;
      if (en === n.m && at > range[0] && N[at - 1].m === n.m) {
        if (++warned === 55) q('.nx').textContent = 'Tongue it again: “too”';
      }
    }

    /* ---- anything that keeps time: the demo and In time ---- */
    function go(kind) {
      stop();
      OC.audio();
      const demo = kind === 'demo';
      const [a, b] = demo
        ? mode === 'step'
          ? loop
            ? range
            : phraseAt(at)
          : [0, N.length]
        : loop
          ? range
          : [0, N.length];
      const bps = (song.bpm / 60) * speed,
        start = N[a].t,
        end = N[b - 1].t + N[b - 1].d,
        unit =
          song.beats === 6
            ? 3
            : beatsBar === 3 &&
                song.u === 0.5 &&
                ['green', 'skye', 'silent', 'morning', 'elise'].includes(song.id)
              ? 1.5
              : 1;
      /* Count in whole bars, lined up with the first barline even when the tune starts early. */
      const line = a === 0 ? arr.pickup : start;
      let from = line - beatsBar;
      while ((start - from) / bps < 1.5) from -= beatsBar;
      const lead = demo ? 0.25 : start - from,
        t0 = OC.now() + 0.12 + lead / bps,
        ev = [],
        T = (x) => t0 + (x - start) / bps;
      const back = S().backing && !(OC.ear.on && !demo);
      if (back && arr.chords)
        arr.chords.forEach((c, k) => {
          const bar = arr.pickup + k * beatsBar,
            cs = c.split('+'),
            span = beatsBar / cs.length;
          cs.forEach((cc, h) => {
            const ns = OC.chordNotes(cc).map((x) => x + arr.shift),
              st = span / Math.max(1, Math.round(span / unit));
            for (let u = 0, j = 0; u < span - 0.01; u += st, j++) {
              const x = bar + h * span + u;
              if (x >= start - 0.01 && x < end - 0.01) {
                ev.push([T(x), (w) => OC.pluck(ns[j ? [2, 3, 4, 3][(j - 1) % 4] : 0], w, j ? 0.05 : 0.085)]);
                if (!j) ev.push([T(x) + 0.03, (w) => OC.pluck(ns[3], w, 0.045)]);
              }
            }
          });
        });
      else if (!demo && !back)
        for (let x = line; x < end; x += unit) if (x >= start) ev.push([T(x), (w) => OC.click(w, false)]);
      if (!demo)
        for (let x = from, j = 0; x < start - 0.01; x += unit, j++) ev.push([T(x), (w) => OC.click(w, true)]);
      if (demo)
        for (let k = a; k < b; k++)
          ev.push([T(N[k].t), (w) => OC.blow(N[k].m, w, (N[k].d / bps) * 0.93 - 0.01, 0.3)]);
      ev.sort((x, y) => x[0] - y[0]);
      run = {
        kind,
        a,
        b,
        bps,
        t0,
        start,
        end,
        ev,
        p: 0,
        live: [],
        k: a,
        got: new Array(N.length).fill(0),
        lead,
        unit,
        played: false,
        last: performance.now(),
        keep: at,
      };
      if (demo) input.mute(true);
      at = a;
      R.pills.forEach((p) => p.classList.remove('ok', 'no', 'cur', 'peek'));
      q('[data-a=peek]').hidden = true;
      OC.want([]);
      OC.tags([]);
      OC.caps([]);
      R.air.classList.toggle('veil', !S().names);
      say(
        demo ? '' : null,
        demo
          ? ''
          : OC.ear.on
            ? ''
            : OC.keysOn()
              ? 'Press Space on every note'
              : 'Touch the ocarina on every note',
      );
      if (!demo) q('.how').textContent = '';
      dock();
      OC.awake(true);
      tick();
    }
    const phraseAt = (k) => arr.phrases.find(([a, b]) => k >= a && k < b) || arr.phrases[0];
    function tick() {
      if (!run) return;
      const r = run,
        now = OC.now(),
        pos = r.start + (now - r.t0) * r.bps,
        wall = performance.now(),
        dt = Math.min(0.1, (wall - r.last) / 1000);
      r.last = wall;
      while (r.p < r.ev.length && r.ev[r.p][0] < now + 0.28) {
        const h = r.ev[r.p][1](r.ev[r.p][0]);
        if (h) r.live.push(h);
        if (r.live.length > 60) r.live.splice(0, 30);
        r.p++;
      }
      const c = q('.count');
      if (r.kind === 'flow' && pos < r.start) {
        c.hidden = false;
        R.count(c);
        c.textContent = Math.max(
          1,
          Math.ceil((r.start - pos) / r.unit - 0.02) % Math.max(2, Math.round(beatsBar / r.unit)) ||
            Math.round(beatsBar / r.unit),
        );
        R.air.style.opacity = 0.1;
      } else if (!c.hidden) {
        c.hidden = true;
        R.air.style.opacity = '';
      }
      slide(pos * R.px, false);
      /* show each fingering a moment early, so fingers can be ready */
      let k = r.k;
      while (k < r.b - 1 && N[k + 1].t - Math.min(0.14 * r.bps, N[k].d * 0.4) <= pos) k++;
      if (k !== r.k || !r.drawn) {
        r.drawn = 1;
        if (r.kind === 'demo') for (let j = r.k; j < k; j++) hit(j, true);
        R.pills[r.k].classList.remove('cur');
        R.pills[k].classList.add('cur');
        r.k = k;
        at = k;
        const n = N[k],
          pv = k > r.a ? N[k - 1].m : null,
          nx = k + 1 < r.b ? N[k + 1] : null,
          df = pv != null ? OC.diff(inst, pv, n.m) : null;
        OC.setHoles(OC.holes(inst, n.m), df);
        if (k > r.a) OC.react('lean', n.m > pv ? 0.45 : n.m < pv ? -0.45 : 0);
        if (r.kind === 'demo') {
          OC.react('sound');
          say(OC.shape(inst, n.m));
        } else say(nx && nx.m !== n.m ? OC.diff(inst, n.m, nx.m).text : '');
        marks();
      }
      if (r.kind === 'flow') {
        const lag = input.pad != null ? 0.03 : 0.1,
          pj = pos - lag * r.bps,
          m = input.playing;
        if (m != null && pos > r.start - 0.5) r.played = true;
        for (let j = Math.max(r.a, r.k - 3); j < Math.min(r.b, r.k + 2); j++) {
          const n = N[j];
          if (m === n.m && pj >= n.t - 0.12 * r.bps && pj < n.t + n.d) r.got[j] += dt;
          if (!R.pills[j].classList.contains('ok') && !R.pills[j].classList.contains('no')) {
            const need = Math.min(0.28, (n.d / r.bps) * 0.38);
            if (r.got[j] >= need) {
              hit(j, true);
              OC.react('sound');
            } else if (pj > (OC.ear.on || input.pad != null ? n.t + n.d : n.t + 0.27 * r.bps) && r.played) {
              hit(j, false);
            }
          }
        }
      }
      if (pos > r.end + (r.kind === 'flow' ? 0.25 * r.bps : 0.1)) {
        if (r.kind === 'demo') {
          const keep = r.keep;
          stop();
          at = keep;
          paint();
          slide(posX(at), true);
          dock();
        } else {
          const g = judge(r);
          stop();
          finish(g);
        }
        return;
      }
      r.raf = requestAnimationFrame(tick);
    }
    function judge(r) {
      if (!r.played) return { self: true };
      let ok = 0;
      for (let k = r.a; k < r.b; k++) {
        const good = R.pills[k].classList.contains('ok');
        if (good) ok++;
        else errs[k]++;
        if (k > r.a) OC.store.move(N[k - 1].m, N[k].m, good);
      }
      return { pct: Math.round((100 * ok) / (r.b - r.a)), part: r.b - r.a < N.length };
    }
    function stop() {
      if (!run) return;
      cancelAnimationFrame(run.raf);
      run.live.forEach((h) => h.kill());
      run = null;
      q('.count').hidden = true;
      R.air.style.opacity = '';
      input.mute(false);
      OC.awake(OC.ear.on);
    }

    /* ---- the end of a run ---- */
    function finish(g) {
      const had = S().fe[song.id] || 0;
      let won = 0,
        line = '',
        self = g && g.self;
      const wrongPh = arr.phrases
          .map(([a, b], k) => ({ k, e: errs.slice(a, b).reduce((x, y) => x + (y ? 1 : 0), 0) }))
          .sort((x, y) => y.e - x.e)[0],
        pctS = Math.round(speed * 100);
      if (mode === 'step') {
        won = 1;
        line = slips
          ? `Every note found, with ${slips} ${slips === 1 ? 'slip' : 'slips'} on the way.`
          : 'Every note found, first time.';
      } else if (mode === 'heart') {
        if (hints <= Math.max(1, N.length / 12)) {
          won = 4;
          line = hints ? 'From memory, with one peek.' : 'All of it, from memory.';
        } else line = `You peeked ${hints} times. Run it once more in Learn, then try again.`;
        if (won) won |= 1;
      } else if (!self) {
        if (g.pct >= 80 && speed >= 0.95 && !g.part) {
          won = 2;
          line = `${g.pct}% of the notes, in time.`;
        } else
          line =
            g.pct >= 80
              ? g.part
                ? `${g.pct}% on that phrase. Now try the whole tune.`
                : `${g.pct}% at ${pctS}% speed. Try it a notch faster.`
              : `${g.pct}% of the notes landed in time.`;
      }
      if (song.temp) won = 0;
      const isNew = won & ~had;
      if (won) {
        S().fe[song.id] = had | won;
      }
      OC.store.save();
      if (loop && mode === 'flow') {
        reset();
        q('.nx').textContent = self ? '' : line;
        return;
      }
      const nextId = !song.temp && OC.nextStop ? OC.nextStop(song.id) : null,
        nxs = nextId && !nextId.startsWith('L:') ? OC.song(nextId) : null,
        after = mode === 'step' ? 'flow' : mode === 'flow' ? 'heart' : null;
      over = OC.el(
        `<section class="view split fin" tabindex="-1" aria-label="${esc(song.t)}, finished"><a class="back" href="#/songs" data-x aria-label="Back">${ic('back')}<span>Back</span></a><div class="col"><div class="slot"></div></div><div class="side"><h1>${esc(song.t)}</h1><p class="ln" role="status"></p>${
          song.temp
            ? '<div class="trio"></div>'
            : `<ul class="trio">${[
                [1, 'Learned'],
                [2, 'In time'],
                [4, 'From memory'],
              ]
                .map(([b, t]) => {
                  const y = (S().fe[song.id] || 0) & b;
                  return `<li class="${y ? 'f' : ''}"><span class="tick${y ? ' y' : ''}">${y ? ic('check') : ''}</span>${t}${y ? '' : '<span class="sr">, not yet</span>'}</li>`;
                })
                .join('')}</ul>`
        }<div class="acts"></div></div></section>`,
      );
      v.hidden = true;
      $('.ln', over).textContent = self ? 'I couldn’t hear you, so you decide. How was that?' : line;
      $('[data-x]', over).onclick = (e) => {
        e.preventDefault();
        shut();
        close();
      };
      const acts = $('.acts', over),
        add = (t, f, quiet) => {
          const b = OC.el(`<button class="btn${quiet ? ' alt' : ''}"></button>`);
          b.textContent = t;
          b.onclick = f;
          acts.append(b);
        };
      const shut = () => {
        over.remove();
        over = null;
        v.hidden = false;
        OC.view = page;
        OC.setSlot(slot);
        R = OC.air(under, arr, q('.lane'));
        OC.pose(stand(), onOca);
        v.focus({ preventScroll: true });
      };
      if (self) {
        add('In time, start to finish', () => {
          if (speed >= 0.95) S().fe[song.id] = (S().fe[song.id] || 0) | 2;
          OC.store.save();
          shut();
          close();
          OC.toast(speed >= 0.95 ? 'Saved: in time' : 'Good. Now try it at full speed.');
        });
        add(
          'Not yet: go again',
          () => {
            shut();
            reset();
          },
          1,
        );
      } else {
        if (wrongPh && wrongPh.e >= 2 && arr.phrases.length > 1)
          add(`Loop the hard bit: phrase ${wrongPh.k + 1}`, () => {
            shut();
            setMode('step');
            range = arr.phrases[wrongPh.k];
            loop = true;
            reset();
          });
        if (after && won)
          add(
            after === 'flow' ? 'Play it in time' : 'Play it from memory',
            () => {
              shut();
              setMode(after);
            },
            acts.children.length,
          );
        else if (nextId && won)
          add(
            'Next: ' + (nxs ? nxs.t : OC.LESSONS[nextId.slice(2)].t),
            () => {
              shut();
              close();
              OC.openStop(nextId);
            },
            acts.children.length,
          );
        add(
          'Play it again',
          () => {
            shut();
            reset();
          },
          acts.children.length,
        );
        add(
          'Done',
          () => {
            shut();
            close();
          },
          1,
        );
        while (acts.children.length > 3) acts.children[1].remove();
      }
      $('#main').append(over);
      OC.under();
      OC.setSlot($('.slot', over));
      OC.pose(
        { e: 36, y: -0.55, w: 0.84, cy: 0.54 },
        {
          body: () => {
            OC.react('pop');
            OC.react('sound');
            OC.chordy();
          },
          hole: () => {
            OC.react('pop');
            OC.chordy();
          },
        },
      );
      OC.setHoles(OC.holes(inst, 79));
      OC.react('spin');
      setTimeout(() => OC.react('pop'), 420);
      OC.chime(isNew || song.temp ? [79, 84, 88, 91] : [79, 84]);
      const bs = $$('.btn', acts),
        move = (d) => bs[(bs.indexOf(document.activeElement) + d + bs.length) % bs.length].focus();
      OC.view = {
        title: 'Finished',
        fingers: false,
        close: () => {
          shut();
          close();
        },
        help: [
          [['↑', '↓'], 'Move between the choices'],
          [['Enter'], 'Choose'],
          [['Space'], 'Play a chord'],
          [['Backspace'], 'Play it again'],
        ],
        key(e) {
          if (/^Arrow(Down|Right)$/.test(e.key)) return (move(1), 1);
          if (/^Arrow(Up|Left)$/.test(e.key)) return (move(-1), 1);
          if (e.key === 'Enter') return (bs[0].click(), 1);
          if (e.code === 'Space') return (OC.react('pop'), OC.chordy(), 1);
          if (e.key === 'Backspace') return (shut(), reset(), 1);
        },
      };
      (matchMedia('(pointer: coarse)').matches ? over : bs[0]).focus({ preventScroll: true });
    }

    function options() {
      OC.sheet(
        `<h2>Practice options</h2>
        <div class="set"><div>Speed <b class="spv">${Math.round(speed * 100)}%</b><input type="range" min="40" max="120" step="5" value="${speed * 100}" aria-label="Speed"></div></div>
        ${[
          ['names', 'Note names', 'Show the letters'],
          [
            'backing',
            'Backing',
            'Plucked chords for In time. Off while listening, so your ocarina is all it hears.',
          ],
        ]
          .map(
            ([k, t, d]) =>
              `<div class="set"><div>${t}<small>${d}</small></div><button class="sw" role="switch" aria-checked="${!!S()[k]}" data-k="${k}" aria-label="${t}"></button></div>`,
          )
          .join('')}
        ${arr.shift ? `<p style="margin:14px 0 0">Moved ${Math.abs(arr.shift)} semitone${Math.abs(arr.shift) > 1 ? 's' : ''} ${arr.shift > 0 ? 'up' : 'down'} to fit your ocarina.</p>` : ''}
        ${song.mine ? '<button class="btn alt wide" style="margin-top:14px" data-edit>Edit this tune</button>' : ''}<button class="btn wide" style="margin-top:12px" data-close>Done</button>`,
        (s, shut) => {
          $('input', s).oninput = (e) => {
            speed = e.target.value / 100;
            $('.spv', s).textContent = e.target.value + '%';
            speeds[song.id] = speed;
            OC.store.save();
            marks();
          };
          $$('.sw', s).forEach(
            (b) =>
              (b.onclick = () => {
                const on = !S()[b.dataset.k];
                OC.store.save({ [b.dataset.k]: on });
                b.setAttribute('aria-checked', on);
                if (!run) paint();
              }),
          );
          const ed = $('[data-edit]', s);
          if (ed)
            ed.onclick = () => {
              shut();
              close();
              OC.openMaker(song);
            };
        },
      );
    }
    const vis = () => document.hidden && run && (stop(), reset());
    function close() {
      if (!OC.player) return;
      stop();
      if (over) over.remove();
      OC.under();
      input.dispose();
      OC.awake(OC.ear.on);
      document.removeEventListener('visibilitychange', vis);
      v.remove();
      OC.player = null;
      if (OC.leave) OC.leave();
    }
    document.addEventListener('visibilitychange', vis);
    /* Go to a note or phrase without playing up to it. */
    function seek(k) {
      if (over || mode === 'heart') return;
      stop();
      k = Math.max(range[0], Math.min(range[1] - 1, k));
      at = k;
      R.pills.forEach((x, j) => j >= k && x.classList.remove('ok', 'no'));
      paint();
      slide(posX(at), true);
      OC.pose(stand(at));
      dock();
    }
    function phrase(k) {
      stop();
      if (mode === 'heart') return;
      const p = arr.phrases[Math.max(0, Math.min(arr.phrases.length - 1, k))];
      range = loop ? p : [0, N.length];
      at = p[0];
      if (loop) return reset();
      paint();
      slide(posX(at), true);
      OC.pose(stand(at));
      dock();
    }
    const phNow = () => arr.phrases.indexOf(phraseAt(Math.min(at, N.length - 1)));
    function pace(d) {
      speed = Math.max(0.4, Math.min(1.2, Math.round((speed + d) * 20) / 20));
      speeds[song.id] = speed;
      OC.store.save();
      marks();
      if (run && run.kind === 'flow') {
        stop();
        reset();
      } else if (run) {
        const k = run.keep;
        stop();
        at = k;
        go('demo');
        run.keep = k;
      }
    }
    const press = (a) => q(`[data-a=${a}]`).click();
    const page = {
      title: 'Song',
      close,
      hush() {
        if (run) {
          stop();
          reset();
        }
      },
      mic() {
        paint();
        dock();
      },
      fresh() {
        if (!run && !over) {
          paint();
          dock();
        }
      },
      place() {
        if (R && !over) {
          if (!run) slide(posX(at), false);
        }
      },
      help: [
        ...OC.FINGERS,
        [['Space'], 'Blow, or play the next note'],
        [['Enter'], 'Start or stop, in time'],
        [['1', '2', '3'], 'Learn, in time, memory'],
        [['P'], 'Hear it'],
        [['R'], 'Loop this phrase'],
        [['←', '→'], 'Back or on a note'],
        [['↑', '↓'], 'Back or on a phrase'],
        [['-', '='], 'Slower or faster'],
        [['T'], 'Show this note, from memory'],
        [['Backspace'], 'Start again'],
        [['O'], 'Practice options'],
      ],
      key(e) {
        const x = OC.holeKey(e);
        if (x) return (finger(x, false, true), 1);
        if (e.code === 'Space') {
          if (!e.repeat) touch();
          return 1;
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
          return (seek(at + (e.key === 'ArrowRight' ? 1 : -1)), 1);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          const p = phNow();
          phrase(e.key === 'ArrowDown' ? p + 1 : at > arr.phrases[p][0] && !loop ? p : p - 1);
          return 1;
        }
        if (e.shiftKey || (e.repeat && !/Minus|Equal/.test(e.code))) return;
        const m = { Digit1: 'step', Digit2: 'flow', Digit3: 'heart' }[e.code];
        if (m) return (setMode(m), 1);
        if (e.key === 'Enter') {
          if (mode === 'flow') press('main');
          else touch();
          return 1;
        }
        if (e.key === 'Backspace') {
          stop();
          reset();
          return 1;
        }
        if (e.code === 'Minus' || e.code === 'Equal') return (pace(e.code === 'Minus' ? -0.05 : 0.05), 1);
        const a = { KeyP: 'hear', KeyR: 'loop', KeyO: 'more', KeyT: 'peek' }[e.code];
        if (a) {
          if (a === 'peek' && q('[data-a=peek]').hidden) return 1;
          if (a === 'loop' && q('[data-a=loop]').style.visibility) return 1;
          return (press(a), 1);
        }
      },
    };
    input = new OC.Input({ near: () => N[Math.min(at, N.length - 1)].m, on: onNote, live });
    v.addEventListener('click', (e) => {
      const b = e.target.closest('button,a');
      if (!b || over) return;
      if (b.tagName === 'A') e.preventDefault();
      OC.audio();
      const a = b.dataset.a;
      if (b.dataset.ph) return phrase(+b.dataset.ph);
      if (b.dataset.m) return setMode(b.dataset.m);
      if (a === 'close') close();
      if (a === 'more') {
        stop();
        dock();
        options();
      }
      if (a === 'hear') {
        if (run) {
          const k = run.keep;
          const d = run.kind === 'demo';
          stop();
          at = d ? k : range[0];
          paint();
          slide(posX(at), true);
          dock();
        } else go('demo');
      }
      if (a === 'ear') OC.mic();
      if (a === 'slow') pace(-0.05);
      if (a === 'quick') pace(0.05);
      if (a === 'peek') {
        hints++;
        shown = true;
        paint();
      }
      if (a === 'main') {
        if (run) {
          stop();
          reset();
        } else go('flow');
      }
      if (a === 'loop') {
        stop();
        loop = !loop;
        const p = phraseAt(Math.min(at, N.length - 1));
        range = loop ? p : [0, N.length];
        if (loop) {
          at = p[0];
          OC.toast('Looping this phrase', 1400);
        }
        paint();
        slide(posX(at), true);
        dock();
      }
    });
    OC.view = page;
    layout();
    dock();
    if (mode === 'heart') OC.setHoles({});
    OC.awake(true);
    OC.player = {
      v,
      close,
      N,
      onNote,
      clock: () => run && { t0: run.t0, bps: run.bps },
      state: () => ({ at, mode, run: !!run, over: !!over, slips }),
      setMode,
      go,
      input,
      finger,
      touch,
      hands,
      seek,
      phrase,
    };
    return OC.player;
  };
  /* A minute of the moves that trip you up, written fresh each time. */
  OC.warmup = (inst) => {
    let w = OC.store.weak(inst, 4).map((x) => [x.a, x.b]);
    const from = w.length;
    const I = OC.INST[inst];
    for (const p of [
      [79, 81],
      [81, 83],
      [79, 77],
      [83, 84],
      [76, 74],
    ])
      if (w.length < 4 && I.map[p[0]] && !w.some((x) => x.join() === p.join())) w.push(p);
    const notes = [];
    w.forEach(([a, b]) => {
      [a, b, a, b].forEach((m) => notes.push({ m, d: 1 }));
      [a, a, b].forEach((m, k) => notes.push({ m, d: k === 2 ? 2 : 1 }));
    });
    return {
      song: {
        id: 'warmup',
        temp: true,
        t: 'Warm-up',
        by: from ? 'Built from the moves you miss most' : 'Easy neighbours to start with',
        notes,
        bpm: 88,
        beats: 4,
      },
      pairs: w,
      from,
    };
  };
})();

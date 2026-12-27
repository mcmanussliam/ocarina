/* Technique lessons. The ocarina is the page: tap its holes, hold it to blow, turn it over. */
(function () {
  const OC = window.OC,
    { $, $$, esc, i: ic } = OC;
  OC.openLesson = (id, given) => {
    const inst = OC.store.s.inst,
      L = given || OC.LESSONS[id],
      steps = L.steps(inst);
    let k = 0,
      input,
      st = {},
      raf,
      dead = false,
      helped = 0;
    const t0 = performance.now();
    const v = OC.el(
      `<section class="view split les" tabindex="-1" aria-label="${esc(L.t)}"><a class="back" href="#/" data-a="close" aria-label="Back">${ic('back')}<span>Back</span></a><div class="col"><div class="slot"></div></div><div class="side"><div class="steps" aria-hidden="true">${steps.map(() => '<i></i>').join('')}</div><div class="txt"></div><div class="acts"><button class="ib" data-a="back" aria-label="Previous step">${ic('back')}</button><button class="btn" data-a="next"><span></span><kbd>Enter</kbd></button><button class="btn alt" data-a="hear" aria-label="Hear it">${ic('hear')}<kbd>P</kbd></button><button class="ib" data-a="ear" aria-label="Listen to my ocarina">${ic('ear')}</button></div></div></section>`,
    );
    $('#main').append(v);
    OC.under();
    OC.useOcarina(inst);
    OC.setSlot($('.slot', v));
    v.focus({ preventScroll: true });
    const q = (s) => $(s, v),
      S = () => steps[k],
      kb = () => OC.keysOn();
    const say = (t, bad) => {
      const e = q('.say');
      if (e) {
        e.textContent = t || '';
        e.classList.toggle('bad', !!bad);
      }
    };
    const hands = new OC.Hands(inst, () => note(S().n[st.n], 'touch'));
    const pose = () => {
      const s = S(),
        th = s.k === 'find' && s.holes[0] === 'LT',
        look =
          s.k === 'say'
            ? { e: 40, y: k % 2 ? 0.55 : -0.5, cy: 0.54 }
            : th
              ? { e: 58, y: 0.12, f: Math.PI }
              : { e: 64, y: 0.1 * Math.sin(k * 2) };
      return { w: 0.86, cy: 0.53, mat: s.k === 'say' ? 1 : 0, ...look };
    };
    function show() {
      cancelAnimationFrame(raf);
      const s = S();
      st = { n: 0, held: 0, set: {}, ok: false };
      q('.txt').innerHTML =
        `${s.k === 'seq' ? `<div class="letters">${s.n.map((m) => `<i>${OC.name(m)}</i>`).join('')}</div>` : ''}<small>${esc(L.t)}, step ${k + 1} of ${steps.length}</small><h1>${esc(s.h)}</h1><p>${esc(s.p || '')}${s.k === 'find' && kb() ? ' Or press its letter.' : ''}</p>${s.k === 'long' ? '<div class="meter"><i></i></div>' : ''}<div class="say" role="status"></div>`;
      $$('.steps i', v).forEach((x, j) => (x.className = j <= k ? 'y' : ''));
      OC.pose(pose(), {
        hole: (x, sweep) => tapHole(x, sweep),
        body: () => touch(),
        ...(s.k === 'long' ? { press: () => input.padOn(s.m), release: () => input.padOff() } : {}),
      });
      if (s.k === 'say' || s.k === 'long') OC.setHoles(OC.holes(inst, s.m));
      if (s.k === 'long' && !OC.ear.on) say(kb() ? 'Hold Space to blow' : 'Press and hold the ocarina');
      if (s.k === 'find') {
        OC.setHoles({});
        OC.want(s.holes);
        OC.caps(s.holes);
        OC.tags(
          s.holes.map((h) => ({
            id: h,
            text: { T: 'thumb', 1: 'index', 2: 'middle', 3: 'ring', 4: 'little' }[h[1]],
          })),
        );
      }
      if (s.k === 'shape') {
        st.set = { ...OC.holes(inst, s.from) };
        OC.setHoles(st.set);
        OC.caps(OC.INST[12].holes);
        say(`You’re on ${OC.fullName(s.from)}`);
      }
      if (s.k === 'seq') seq();
      dock();
      if (s.k === 'long') hold();
    }
    function seq() {
      const s = S(),
        m = s.n[st.n],
        pv = st.n ? s.n[st.n - 1] : null,
        same = pv === m;
      $$('.letters i', v).forEach((e, j) => {
        e.className = j < st.n ? 'ok' : j === st.n ? 'cur' : '';
      });
      if (m == null) return;
      const d = pv != null ? OC.diff(inst, pv, m) : null;
      if (OC.ear.on) {
        OC.want([]);
        OC.tags([]);
        OC.caps([]);
        OC.setHoles(OC.holes(inst, m), d);
      } else hands.aim(same ? null : pv, m);
      say(
        pv == null
          ? OC.ear.on
            ? OC.shape(inst, m)
            : kb()
              ? 'Press Space to blow'
              : 'Touch the ocarina to blow'
          : same
            ? 'Same again: “too”'
            : d.text,
      );
    }
    function dock() {
      const s = S(),
        last = k === steps.length - 1,
        n = q('[data-a=next]');
      $('span', n).textContent =
        st.ok || s.k === 'say' ? (last ? 'Finish' : 'Next') : s.k === 'shape' ? 'Show me' : 'Skip';
      n.className = st.ok || s.k === 'say' ? 'btn' : 'btn alt';
      q('[data-a=back]').hidden = !k || !!L.drill;
      q('[data-a=hear]').hidden = !(s.k === 'seq' || s.k === 'long');
      OC.micMark();
    }
    function good(t) {
      if (st.ok) return;
      st.ok = true;
      OC.want([]);
      OC.tags([]);
      OC.caps([]);
      say(t || 'That’s it');
      OC.chime([79, 84]);
      OC.haptics();
      OC.react('good');
      dock();
      if (S().k === 'shape') {
        const at = k;
        setTimeout(() => !dead && k === at && next(), 750);
      }
    }
    function next() {
      k++;
      if (k < steps.length) return show();
      dead = true;
      if (!L.drill) {
        OC.store.s.done[id] = 1;
        OC.store.save();
      }
      const nx = !L.drill && OC.nextStop('L:' + id);
      close();
      if (L.drill) {
        const s = Math.round((performance.now() - t0) / 1000);
        OC.toast(`${steps.length} fingerings in ${s} seconds${helped ? `, ${helped} shown` : ''}`, 4000);
      } else {
        OC.chime();
        OC.react('spin');
        setTimeout(() => OC.react('pop'), 400);
        if (nx && OC.focusStop) OC.focusStop(nx);
      }
    }
    function hold() {
      let l = performance.now();
      const f = (n) => {
        if (dead || S().k !== 'long') return;
        const dt = Math.min(0.25, (n - l) / 1000),
          s = S();
        l = n;
        const on = input.playing === s.m;
        if (!st.ok) {
          st.held = on ? st.held + dt : Math.max(0, st.held - dt * 0.7);
          const b = q('.meter i');
          if (b) b.style.width = Math.min(100, (100 * st.held) / s.s) + '%';
          if (on && !OC.ear.on) OC.react('breath', 0.1);
          if (st.held >= s.s) {
            OC.react('breath', 0);
            good('Steady. Lovely.');
          } else if (on && !st.wob) say('Keep going');
        }
        raf = requestAnimationFrame(f);
      };
      raf = requestAnimationFrame(f);
    }
    function note(m, src) {
      const s = S();
      if (!s || st.ok) return;
      if (s.k === 'seq') {
        if (m === s.n[st.n]) {
          const pv = st.n ? s.n[st.n - 1] : null;
          if (src === 'touch') OC.blow(m, 0, 0.45, 0.26);
          OC.react('sound');
          if (pv != null) {
            OC.store.move(pv, m, !st.bad);
            OC.react('lean', m > pv ? 0.5 : m < pv ? -0.5 : 0);
          }
          st.bad = 0;
          st.n++;
          if (st.n === s.n.length) {
            $$('.letters i', v).forEach((e) => (e.className = 'ok'));
            good('That’s it');
          } else seq();
        } else if (st.n === 0 || m !== s.n[st.n - 1]) {
          st.bad = 1;
          OC.react('bad');
          say(`That’s ${OC.fullName(m)}. ${OC.diff(inst, m, s.n[st.n]).text}`, 1);
        }
      }
      if (s.k === 'long') {
        if (m === s.m) OC.react('sound');
        else say(`That’s ${OC.fullName(m)}. ${OC.diff(inst, m, s.m).text}`, 1);
      }
      if (s.k === 'shape' && m === s.m) {
        OC.setHoles(OC.holes(inst, m));
        good();
      }
    }
    function touch() {
      OC.audio();
      const s = S();
      if (st.ok) return OC.react('good');
      if (s.k === 'seq') return hands.left.length ? hands.finish() : note(s.n[st.n], 'touch');
      if (s.k === 'say') {
        OC.blow(s.m, 0, 0.4, 0.22);
        OC.react('sound');
      }
    }
    function tapHole(x, sweep) {
      OC.audio();
      const s = S();
      if (s.k === 'find') {
        if (s.holes.includes(x) && !st.set[x]) {
          st.set[x] = 1;
          OC.setHoles(st.set);
          OC.pluck(72 + 2 * Object.keys(st.set).length, OC.now(), 0.1);
          const left = s.holes.filter((h) => !st.set[h]);
          OC.want(left);
          if (!left.length) good('All covered');
        } else if (!s.holes.includes(x) && !sweep) OC.react('bad');
        return;
      }
      if (s.k === 'shape' && !st.ok) {
        if (st.set[x]) delete st.set[x];
        else st.set[x] = 1;
        OC.setHoles(st.set);
        const m = OC.noteFromHoles(inst, st.set);
        if (m != null) {
          OC.blow(m, 0, 0.4, 0.22);
          OC.react('sound');
          if (m === s.m) good();
          else say(`That makes ${OC.fullName(m)}`);
        } else say('');
        return;
      }
      if (s.k === 'seq' && !st.ok) {
        if (OC.ear.on || !hands.left.length) return touch();
        if (!hands.tap(x) && !sweep) {
          OC.react('bad');
          say(`${OC.fingers([x]).replace(/^./, (c) => c.toUpperCase())} stays where it is`, 1);
        }
        return;
      }
      touch();
    }
    input = new OC.Input({
      near: () => {
        const s = S();
        return s ? (s.k === 'seq' ? s.n[Math.min(st.n, s.n.length - 1)] : s.m) : null;
      },
      on: note,
      live: (m) => {
        const s = S();
        if (!s || s.k !== 'long' || m == null || st.ok) return;
        const c = m - s.m;
        st.wob = Math.abs(c) > 0.3 && Math.abs(c) < 1;
        if (st.wob) say(c < 0 ? 'Sagging: a little more air' : 'Pushing: a little less air', 1);
      },
    });
    function close() {
      if (!OC.lessonView) return;
      dead = true;
      cancelAnimationFrame(raf);
      input.dispose();
      OC.react('breath', 0);
      v.remove();
      OC.lessonView = null;
      if (OC.leave) OC.leave();
    }
    let held = false;
    const letgo = () => {
      if (held) {
        held = false;
        input.padOff();
      }
    };
    const act = (a) => {
      const s = S();
      if (a === 'close') close();
      if (a === 'back' && k && !L.drill) {
        k--;
        show();
      }
      if (a === 'ear') OC.mic();
      if (a === 'next') {
        if (s.k === 'shape' && !st.ok) {
          helped++;
          st.ok = true;
          OC.setHoles(OC.holes(inst, s.m));
          say(OC.shape(inst, s.m));
          OC.blow(s.m, 0, 0.7);
          dock();
        } else next();
      }
      if (a === 'hear' && (s.k === 'long' || s.k === 'seq')) {
        const ns = s.k === 'long' ? [s.m] : s.n;
        input.mute(true);
        ns.forEach((m, j) => {
          OC.blow(m, OC.now() + 0.05 + j * 0.55, s.k === 'long' ? 2 : 0.5);
        });
        setTimeout(() => !dead && input.mute(false), ns.length * 550 + 300);
      }
    };
    v.addEventListener('click', (e) => {
      const b = e.target.closest('button,a');
      if (!b) return;
      if (b.tagName === 'A') e.preventDefault();
      OC.audio();
      act(b.dataset.a);
    });
    OC.view = {
      title: L.drill ? 'Drill' : 'Lesson',
      close,
      letgo,
      mic: () => show(),
      help: [
        ...OC.FINGERS,
        [['Space'], 'Blow. Hold it for long notes'],
        [['Enter'], 'Next step'],
        [['Backspace'], 'Previous step'],
        [['P'], 'Hear it'],
      ],
      key(e) {
        const x = OC.holeKey(e),
          s = S();
        if (x) return (tapHole(x), 1);
        if (e.code === 'Space') {
          if (e.repeat) return 1;
          OC.audio();
          if (s.k === 'long') {
            held = true;
            input.padOn(s.m);
          } else touch();
          return 1;
        }
        if (e.repeat || e.shiftKey) return;
        const a = { Enter: 'next', ArrowRight: 'next', Backspace: 'back', ArrowLeft: 'back', p: 'hear' }[
          e.key
        ];
        if (a) return (OC.audio(), act(a), 1);
      },
      keyup(e) {
        if (e.code === 'Space') letgo();
      },
    };
    OC.lessonView = {
      v,
      close,
      input,
      get k() {
        return k;
      },
      S,
      next,
      tapHole,
      touch,
      note,
    };
    show();
  };
})();

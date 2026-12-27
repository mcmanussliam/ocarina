/* The pages, the header, and which page the address bar is on. */
(function () {
  const OC = window.OC,
    { $, $$, esc, i: ic } = OC,
    S = () => OC.store.s,
    I12 = '12',
    main = $('#main');
  let tab = null,
    tabName = 'learn',
    seat = null,
    quiet = false,
    here = null;
  const isL = (x) => x.startsWith('L:'),
    info = (id) => (isL(id) ? OC.LESSONS[id.slice(2)] : OC.song(id)),
    phone = () => matchMedia('(max-width:899px)').matches;
  const done = (x) => (isL(x) ? !!S().done[x.slice(2)] : !!((S().fe[x] || 0) & 1)),
    stops = () => OC.PATH.flatMap((r) => r.items);
  const HARD = {};
  OC.PATH.forEach((r, k) => r.items.forEach((x) => (HARD[x] = k < 2 ? 'Easy' : k === 2 ? 'Medium' : 'Hard')));
  OC.nextStop = (from) => {
    const s = stops(),
      k = s.indexOf(from);
    return s.slice(k + 1).find((x) => !done(x)) || s.find((x) => !done(x) && x !== from) || null;
  };
  OC.openStop = (id) => (isL(id) ? OC.openLesson(id.slice(2)) : OC.openPlayer(OC.song(id)));
  OC.focusStop = (id) => {
    seat = id;
    if (tabName === 'learn' && tab && !busy()) go('learn');
  };
  const songById = (id) => S().tunes.find((t) => t.id === id) || OC.song(id);

  /* the ocarina as an instrument: toggle holes, hold to blow, slide across for a run */
  function playable(input, show) {
    let set = { ...OC.holes(I12, 79) },
      cur = null;
    const nat = Object.keys(OC.INST[12].map)
      .map(Number)
      .filter(OC.isNat)
      .sort((a, b) => a - b);
    const put = (m) => {
      set = { ...OC.holes(I12, m) };
      OC.setHoles(set);
    };
    const o = {
      hole(x) {
        OC.audio();
        if (set[x]) delete set[x];
        else set[x] = 1;
        OC.setHoles(set);
        const m = OC.noteFromHoles(I12, set);
        if (cur != null) {
          if (m != null && m !== cur) {
            cur = m;
            const keep = { ...set };
            input.padOn(m);
            set = keep;
          }
          show(m);
          return;
        }
        if (m != null) {
          OC.blow(m, 0, 0.55, 0.26);
          OC.react('sound');
        } else OC.pluck(60, OC.now(), 0.04);
        show(m);
      },
      press(u, glide) {
        OC.audio();
        const m = glide ? nat[Math.round(u * (nat.length - 1))] : OC.noteFromHoles(I12, set);
        if (m == null) {
          show(null);
          return OC.react('bad');
        }
        if (m === cur) return;
        cur = m;
        input.padOn(m);
      },
      note(m) {
        OC.audio();
        if (m === cur) return;
        cur = m;
        input.padOn(m);
      },
      release() {
        cur = null;
        input.padOff();
        OC.react('breath', 0);
      },
      body() {},
      step(d) {
        const m = OC.noteFromHoles(I12, set),
          n =
            m == null
              ? d > 0
                ? nat[0]
                : nat[nat.length - 1]
              : d > 0
                ? nat.find((x) => x > m)
                : [...nat].reverse().find((x) => x < m);
        if (n == null) return;
        if (cur != null) return o.note(n);
        put(n);
        show(n);
        OC.blow(n, 0, 0.45, 0.24);
        OC.react('sound');
      },
      get on() {
        return cur != null;
      },
    };
    put(79);
    return { o, put };
  }
  /* The opening of a tune, with the fingers moving. Returns a stop. */
  let stopHear = null;
  const hush = () => {
    if (stopHear) stopHear();
  };
  OC.hearStart = (song, btn) => {
    if (stopHear) return hush();
    const a = OC.arrange(song, I12);
    if (!a) return;
    OC.audio();
    const b = 60 / song.bpm,
      t0 = OC.now() + 0.12,
      hs = [],
      ts = [];
    let end = 0;
    const [x, y] = a.phrases[0],
      stop = Math.max(y, a.notes.length > y && a.notes[y - 1].t * b < 3 ? (a.phrases[1] || [0, y])[1] : y);
    for (let k = x; k < stop; k++) {
      const n = a.notes[k],
        t = (n.t - a.notes[x].t) * b;
      if (t > 9) break;
      hs.push(OC.blow(n.m, t0 + t, n.d * b * 0.93, 0.28));
      ts.push(
        setTimeout(
          () => {
            OC.setHoles(OC.holes(I12, n.m));
            OC.react('sound');
          },
          t * 1000 + 100,
        ),
      );
      end = t + n.d * b;
    }
    const lab = btn && btn.innerHTML;
    if (btn) btn.innerHTML = `${ic('stop')}Stop`;
    ts.push(setTimeout(() => hush(), end * 1000 + 250));
    stopHear = () => {
      ts.forEach(clearTimeout);
      hs.forEach((h) => h && h.kill && h.kill());
      if (btn) btn.innerHTML = lab;
      stopHear = null;
    };
  };
  /* Arrow keys move through a list; only the current row is a tab stop. */
  const rove = (rows, k, focus) => {
    rows.forEach((r, i) => {
      r.tabIndex = i === k ? 0 : -1;
      r.classList.toggle('now', i === k);
      if (i === k) r.setAttribute('aria-current', 'true');
      else r.removeAttribute('aria-current');
    });
    if (focus && rows[k]) {
      rows[k].focus({ preventScroll: true });
      rows[k].scrollIntoView({ block: 'nearest' });
    }
  };

  /* ---- learn ---- */
  const LOOKS = [
    { e: 36, y: -0.55 },
    { e: 30, y: 0.62 },
    { e: 48, y: -0.18 },
    { e: 24, y: -0.95 },
    { e: 40, y: 0.32 },
    { e: 28, y: 0.98 },
    { e: 54, y: 0.12 },
  ];
  function learn() {
    const all = stops(),
      n = all.filter(done).length,
      fresh = !n && !seat;
    let k = Math.max(0, all.indexOf(seat && all.includes(seat) ? seat : OC.nextStop(null) || all[0])),
      i = 0;
    const v =
      OC.el(`<div class="view split learn"><div class="col"><div class="slot"></div><div class="cap" aria-live="polite"><h1></h1><p></p><div class="acts"><button class="btn" data-a="go"><span></span><kbd>Enter</kbd></button><button class="btn alt" data-a="hear">${ic('hear')}Hear it<kbd>P</kbd></button></div></div></div>
      <aside class="side"><div class="lh"><h2>Course</h2><span>${n} of ${all.length} done</span></div><div class="prog"><i style="width:${(100 * n) / all.length}%"></i></div>${OC.PATH.map(
        (r) =>
          `<h3 class="sec">${r.name}</h3><ul class="rows">${r.items
            .map((id) => {
              const it = info(id),
                L = isL(id),
                lv = OC.level(id);
              return `<li><button class="row" data-k="${i++}"><span class="tick${done(id) ? ' y' : ''}">${done(id) ? ic('check') : ''}</span><span><b>${esc(it.t)}</b><small>${esc(L ? it.sub : it.by)}</small></span><span class="kind">${L ? 'Lesson' : lv > 1 ? OC.LEVEL[lv] : ''}</span></button></li>`;
            })
            .join('')}</ul>`,
      ).join('')}
      <div class="foot"><p>Your progress is saved in this browser. To carry it to another device, open Settings. On a phone, use Share, then Add to Home Screen, to keep this like an app.</p><p><a href="https://mcmanussliam.com/">Liam McManus</a><a href="https://github.com/mcmanussliam/ocarina">Source</a></p></div></aside></div>`);
    const rows = $$('.row', v),
      input = new OC.Input({
        on: (m) => {
          P.put(m);
          OC.react('sound');
        },
      }),
      P = playable(input, () => {});
    const pose = () => ({ ...LOOKS[k % LOOKS.length], w: phone() ? 0.86 : 0.72, cy: phone() ? 0.47 : 0.46 });
    const pick = (j, o = {}) => {
      const d = Math.sign(j - k);
      k = j;
      hush();
      const id = all[k],
        it = info(id),
        L = isL(id),
        first = fresh && !o.by;
      if (o.by) seat = id;
      $('h1', v).textContent = first ? 'Learn the ocarina, one tune at a time' : it.t;
      $('.cap p', v).textContent = first
        ? 'Nine short lessons and 35 songs for the 12-hole, from three notes up to classical pieces. Play along and it listens.'
        : L
          ? it.sub
          : it.by;
      $('[data-a=go] span', v).textContent = done(id)
        ? L
          ? 'Do it again'
          : 'Play it again'
        : L
          ? first
            ? 'Start with how to hold it'
            : 'Start lesson'
          : 'Learn it';
      $('[data-a=hear]', v).hidden = L;
      rove(rows, k, o.focus);
      OC.pose(pose(), o.first ? P.o : undefined);
      P.put(79);
      if (o.by) {
        OC.react('lean', d * -1.1);
        if (phone() && scrollY > 80) scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    const open = () => OC.openStop(all[k]),
      hear = () => {
        const id = all[k];
        if (!isL(id)) OC.hearStart(OC.song(id), $('[data-a=hear]', v));
      };
    v.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      OC.audio();
      if (b.dataset.k) {
        if (+b.dataset.k === k && seat) return open();
        pick(+b.dataset.k, { by: 1 });
      }
      if (b.dataset.a === 'go') open();
      if (b.dataset.a === 'hear') hear();
    };
    return {
      v,
      slot: $('.slot', v),
      after() {
        OC.under();
        pick(k, { first: 1 });
        if (!phone()) {
          const r = rows[k].getBoundingClientRect();
          if (r.bottom > innerHeight) rows[k].scrollIntoView({ block: 'center' });
        }
      },
      title: 'Learn',
      off() {
        hush();
        input.dispose();
      },
      fingers: false,
      hush,
      help: [
        [['↑', '↓'], 'Move through the course'],
        [['Enter'], 'Start it'],
        [['P'], 'Hear how it goes'],
      ],
      key(e) {
        if (e.key === 'Enter') return (open(), 1);
        if (e.code === 'KeyP' && !e.shiftKey) return (hear(), 1);
        const j = {
          ArrowDown: k + 1,
          ArrowRight: k + 1,
          ArrowUp: k - 1,
          ArrowLeft: k - 1,
          Home: 0,
          End: all.length - 1,
        }[e.key];
        if (j == null) return;
        pick(Math.max(0, Math.min(all.length - 1, j)), { by: 1, focus: 1 });
        return 1;
      },
    };
  }

  /* ---- songs ---- */
  let filter = 'All',
    query = '';
  function songs() {
    const all = OC.PATH.flatMap((r) => r.items.filter((x) => !isL(x)).map((id) => OC.song(id))),
      w = OC.warmup(I12),
      F = ['All', 'Easy', 'Medium', 'Hard', 'Yours'];
    let list = [],
      rows = [],
      k = 0;
    const v =
      OC.el(`<div class="view split songs"><div class="main"><div class="top"><h1>Songs</h1><button class="btn sm" data-a="add">${ic('plus')}Add a tune</button></div>
      <div class="find"><label class="search">${ic('find')}<input type="search" placeholder="Find a song" aria-label="Find a song" value="${esc(query)}" autocomplete="off" spellcheck="false"><kbd>/</kbd></label><div class="tabs" role="group" aria-label="Show">${F.map((f) => `<button data-f="${f}">${f}</button>`).join('')}</div></div><ul class="rows"></ul></div>
      <aside class="side"><div class="in"><div class="slot"></div><div class="cap"><h2></h2><p></p><div class="acts"><button class="btn" data-a="open"><span>Play it</span><kbd>Enter</kbd></button><button class="btn alt" data-a="hear">${ic('hear')}Hear it<kbd>P</kbd></button></div></div></div></aside></div>`);
    const arr = {},
      A = (s) => arr[s.id] || (arr[s.id] = OC.arrange(s, I12)),
      warm = {
        ...w.song,
        by: w.from ? 'Built from the moves you miss most' : 'Easy neighbours to start with',
      };
    function draw() {
      const t = query.trim().toLowerCase();
      list = (
        filter === 'Yours'
          ? S().tunes
          : filter === 'All'
            ? [...(t ? [] : [warm]), ...S().tunes, ...all]
            : all.filter((s) => HARD[s.id] === filter)
      ).filter((s) => !t || (s.t + ' ' + s.by).toLowerCase().includes(t));
      k = 0;
      $$('.tabs button', v).forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === filter));
      $('.rows', v).innerHTML =
        list
          .map((s, i) => {
            const a = A(s),
              lv = OC.level(s.id);
            return `<li><button class="row" data-k="${i}"><span class="th">${s.temp ? ic('wind') : a ? OC.shapeOf(a.notes) : ''}</span><span class="nm"><b>${esc(s.t)}</b><small>${esc(s.by)}</small></span><span>${esc(s.by)}</span><span>${s.temp ? '' : HARD[s.id] || 'Yours'}</span><span class="nn">${a ? a.set.length + ' notes' : ''}</span><span class="pg">${OC.LEVEL[lv]}</span></button>${s.mine ? `<button class="ib" data-e="${s.id}" aria-label="Edit or delete ${esc(s.t)}">${ic('pen')}</button>` : ''}</li>`;
          })
          .join('') ||
        `<li class="none">${filter === 'Yours' && !t ? 'Nothing here yet. Add any tune by typing its letters, playing it, or importing a MIDI file.' : `No songs match “${esc(query)}”.`}</li>`;
      rows = $$('.rows .row', v);
      if (list.length) show(0);
    }
    const input = new OC.Input({
        on: (m) => {
          P.put(m);
          OC.react('sound');
        },
      }),
      P = playable(input, () => {});
    let was = null;
    const show = (j, focus, nudge) => {
      if (!list[j]) return;
      k = j;
      rove(rows, k, focus);
      const s = list[k];
      if (was === s.id) return;
      was = s.id;
      hush();
      const a = A(s);
      $('.side h2', v).textContent = s.t;
      $('.side p', v).textContent = a
        ? `${a.notes.length} notes, from ${OC.fullName(a.set[0])} to ${OC.fullName(a.set[a.set.length - 1])}`
        : '';
      if (a) P.put(a.notes[0].m);
      if (nudge) OC.react('lean', 0.8);
    };
    const open = () => list[k] && OC.openPlayer(list[k]),
      hear = () => list[k] && !phone() && OC.hearStart(list[k], $('[data-a=hear]', v));
    v.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      OC.audio();
      if (b.dataset.f) {
        filter = b.dataset.f;
        return draw();
      }
      if (b.dataset.e) return mineMenu(b.dataset.e);
      if (b.dataset.k) {
        k = +b.dataset.k;
        return open();
      }
      const a = b.dataset.a;
      if (a === 'add') OC.openMaker();
      if (a === 'open') open();
      if (a === 'hear') hear();
    };
    $('.rows', v).addEventListener('pointerover', (e) => {
      const b = e.target.closest('.row');
      if (b && e.pointerType === 'mouse' && +b.dataset.k !== k) show(+b.dataset.k, false, 1);
    });
    $('.rows', v).addEventListener('focusin', (e) => {
      const b = e.target.closest('.row');
      if (b && +b.dataset.k !== k) show(+b.dataset.k);
    });
    const inp = $('input', v);
    inp.oninput = () => {
      query = inp.value;
      was = null;
      draw();
    };
    draw();
    return {
      v,
      slot: $('.slot', v),
      after() {
        OC.under();
        OC.pose({ e: 34, y: 0.45, w: 0.9, cy: 0.52 }, P.o);
        const s = list[k];
        if (s && A(s)) P.put(A(s).notes[0].m);
      },
      title: 'Songs',
      off() {
        hush();
        input.dispose();
      },
      fingers: false,
      hush,
      help: [
        [['↑', '↓'], 'Move through the songs'],
        [['Enter'], 'Open the song'],
        [['P'], 'Hear the opening'],
        [['/'], 'Search'],
        [['←', '→'], 'Change the filter'],
        [['T'], 'Add a tune'],
        [['E'], 'Edit your tune'],
      ],
      typed(e) {
        if (e.key === 'ArrowDown' && rows.length) return (show(0, 1), 1);
        if (e.key === 'Enter' && list.length) return (open(), 1);
      },
      key(e) {
        if (e.key === '/') return (inp.focus(), inp.select(), 1);
        if (e.key === 'Enter') return (open(), 1);
        if (e.shiftKey) return;
        if (e.code === 'KeyP') return (hear(), 1);
        if (e.code === 'KeyT') return (OC.openMaker(), 1);
        if (e.code === 'KeyE' && list[k] && list[k].mine) return (mineMenu(list[k].id), 1);
        const f = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (f) {
          filter = F[(F.indexOf(filter) + f + 5) % 5];
          was = null;
          return (draw(), 1);
        }
        const j = { ArrowDown: k + 1, ArrowUp: k - 1, Home: 0, End: list.length - 1 }[e.key];
        if (j != null && list.length) return (show(Math.max(0, Math.min(list.length - 1, j)), 1, 1), 1);
      },
    };
  }
  function mineMenu(id) {
    const t = S().tunes.find((x) => x.id === id);
    if (!t) return;
    OC.sheet(
      `<h2>${esc(t.t)}</h2><p>${t.notes.filter((n) => n.m != null).length} notes, added by you.</p><button class="btn wide" data-e>Edit the notes</button><button class="btn alt wide" data-d>Delete this tune</button>`,
      (s, shut) => {
        $('[data-e]', s).onclick = () => {
          shut();
          OC.openMaker(t);
        };
        $('[data-d]', s).onclick = () => {
          shut();
          OC.store.dropTune(id);
          go('songs');
          OC.toast('Tune deleted');
        };
      },
    );
  }

  /* ---- play freely ---- */
  OC.recognise = (seq, inst) => {
    const iv = seq.slice(1).map((m, i) => m - seq[i]);
    let best = null;
    for (const s of [...S().tunes, ...OC.SONGS]) {
      const a = OC.arrange(s, inst);
      if (!a) continue;
      const n = Math.max(6, Math.min(s.kind === 'call' ? 7 : 8, a.notes.length));
      if (a.notes.length < n || iv.length < n - 1) continue;
      const want = a.notes.slice(0, n),
        t = iv.slice(-(n - 1));
      if (want.slice(1).every((x, i) => x.m - want[i].m === t[i]) && (!best || n > best.n)) best = { s, n };
    }
    return best && best.s;
  };
  const place = (m) =>
    m >= 74 && m < 84 ? 'Middle ' + OC.name(m) : OC.fullName(m).replace(/^./, (c) => c.toUpperCase());
  function free() {
    const I = OC.INST[12];
    let ch = '';
    for (let m = I.lo; m <= I.hi; m++)
      ch += `<button data-n="${m}" aria-label="${OC.fullName(m)}: ${OC.shape(I12, m)}">${OC.mini(I12, m)}<span>${place(m)}</span></button>`;
    const v =
      OC.el(`<div class="view split free"><div class="col"><div class="slot"></div><div class="cap"><div class="hint" role="status"></div><div class="legend kbd"><span><b>Fingers</b>${['L4', 'L3', 'L2', 'L1', 'R1', 'R2', 'R3', 'R4'].map((x) => `<kbd>${OC.keyOf[x]}</kbd>`).join('')}</span><span><b>Thumbs</b><kbd>${OC.keyOf.LT}</kbd><kbd>${OC.keyOf.RT}</kbd></span><span><b>Blow</b><kbd>Space</kbd></span><span><b>Whole notes</b><kbd>1</kbd> to <kbd>-</kbd></span></div><div class="acts"><button class="btn alt" data-a="drill">Fingering drill<kbd>T</kbd></button></div></div></div>
      <aside class="side"><div class="lh"><h2>Fingerings</h2></div><p style="color:var(--soft);margin-top:4px">White holes are covered. Pick one to hear it. Sharps can vary by maker, so check the chart that came with yours.</p><div class="chart">${ch}</div></aside></div>`);
    const q = (s) => $(s, v),
      slot = q('.slot');
    let seq = [],
      lastT = 0,
      big,
      held = null,
      now = 79;
    const HINTS = () =>
      OC.keysOn()
        ? [
            'Hold Space to blow, and move your fingers',
            'Slide across the ocarina for a run',
            'Play a tune you know and I’ll name it',
          ]
        : [
            'Hold the ocarina to blow',
            'Slide across it for a run',
            'Tap a hole to move one finger',
            'Play a tune you know and I’ll name it',
          ];
    let h = 0,
      iv;
    const mark = (m) => $$('.chart button', v).forEach((b) => b.classList.toggle('now', +b.dataset.n === m));
    const text = (m) => {
      now = m;
      mark(m);
      if (!big) return;
      big.firstChild.textContent = m == null ? '' : OC.name(m);
      big.classList.remove('pop');
      void big.offsetWidth;
      big.classList.add('pop');
      hint(m == null ? 'Not a note yet' : place(m));
      lastT = performance.now() / 1000;
    };
    const hint = (t) => {
      q('.hint').textContent = t;
    };
    const input = new OC.Input({
        on(m, src, t) {
          if (!I.map[m]) return;
          P.put(m);
          text(m);
          OC.react('sound');
          if (t - (seq.t || 0) > 4) seq = [];
          seq.t = t;
          seq.push(m);
          if (seq.length > 24) seq.shift();
          const s = OC.recognise([...seq], I12);
          if (s) {
            seq = [];
            OC.react('spin');
            OC.react('pop');
            OC.chime();
            hint('That’s ' + s.t);
            OC.toast('That’s ' + s.t);
            OC.freeHit = s.id;
          }
        },
        live(m) {
          const n = input.earNote;
          if (m == null || n == null) return;
          const d = m - n;
          lastT = performance.now() / 1000;
          hint(
            Math.abs(d) < 0.15 ? place(n) + ', in tune' : d < 0 ? 'A little more air' : 'A little less air',
          );
        },
      }),
      P = playable(input, text);
    const drill = () => OC.openLesson(null, OC.drill(I12)),
      pick = (m) => {
        OC.audio();
        OC.blow(m, 0, 0.7, 0.28);
        P.put(m);
        text(m);
        OC.react('sound');
      };
    v.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.n) pick(+b.dataset.n);
      if (b.dataset.a === 'drill') drill();
    };
    const letgo = () => {
      if (held) {
        held = null;
        P.o.release();
      }
    };
    return {
      v,
      slot,
      title: 'Play',
      letgo,
      place() {
        if (!big) return;
        const c = OC.middle(slot);
        big.style.transform = `translate(${c.x}px,${c.y - c.h * (phone() ? 0.29 : 0.3)}px)`;
        big.style.fontSize = Math.min(c.h * 0.42, c.w * 0.5, 330) + 'px';
      },
      after() {
        big = OC.under('<div class="giant"><span>G</span></div>').firstChild;
        OC.pose(
          {
            e: 56,
            y: 0,
            ...(slot.clientHeight < 300
              ? { w: 0.62, cy: 0.69 }
              : phone()
                ? { w: 0.86, cy: 0.7 }
                : { w: 0.74, cy: 0.68 }),
            mat: 0,
          },
          P.o,
        );
        P.put(79);
        OC.caps(I.holes);
        mark(79);
        this.place();
        hint(HINTS()[0]);
        iv = setInterval(() => {
          if (performance.now() / 1000 - lastT > 4) {
            const H = HINTS();
            hint(H[++h % H.length]);
          }
        }, 4200);
        OC.freeInput = input;
      },
      off() {
        clearInterval(iv);
        letgo();
        input.dispose();
      },
      mic() {
        hint(OC.ear.on ? 'Listening. Play any note.' : HINTS()[0]);
      },
      help: [
        ...OC.FINGERS,
        [['Space'], 'Hold to blow'],
        [['1', '…', '-'], 'Whole notes, C up to high F'],
        [['Z', 'X'], 'Low A and low B'],
        [['Shift', '1'], 'The sharp of a note'],
        [['←', '→'], 'Down or up a note'],
        [['T'], 'Fingering drill'],
      ],
      key(e) {
        if (e.code === 'Space') {
          if (!e.repeat && !held) {
            held = 'Space';
            P.o.press(0, false);
          }
          return 1;
        }
        const x = OC.holeKey(e);
        if (x) return (P.o.hole(x), 1);
        if (HELD[e.code] && e.repeat) return 1;
        const m = OC.noteKey(e);
        if (m != null) {
          if (!e.repeat) {
            held = e.code;
            P.o.note(m);
          }
          return 1;
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
          return (P.o.step(e.key === 'ArrowRight' ? 1 : -1), 1);
        if (e.code === 'KeyT' && !e.shiftKey) return (drill(), 1);
      },
      keyup(e) {
        if (held === e.code) letgo();
      },
    };
  }
  const HELD = {
    KeyA: 1,
    KeyS: 1,
    KeyD: 1,
    KeyF: 1,
    KeyG: 1,
    KeyH: 1,
    KeyJ: 1,
    KeyK: 1,
    KeyL: 1,
    Semicolon: 1,
    KeyV: 1,
    KeyN: 1,
  };

  /* ---- settings ---- */
  const calText = () => {
    const c = S().cal;
    if (c == null) return 'Not matched yet, so any octave counts';
    const r = Math.round(c),
      k = OC.name(72 + r),
      ct = Math.round((c - r) * 100);
    return `In ${k}${Math.abs(ct) > 4 ? `, ${Math.abs(ct)} cents ${ct > 0 ? 'sharp' : 'flat'}` : ', in tune'}`;
  };
  OC.settings = () => {
    const sw = (k, t, d, on) =>
      `<div class="set"><div>${t}<small>${d}</small></div><button class="sw" role="switch" aria-checked="${on}" data-k="${k}" aria-label="${t}"></button></div>`;
    if (OC.view && OC.view.hush) OC.view.hush();
    const shut0 = OC.sheet(
      `<h2>Settings</h2><div class="set" style="border:0"><div>Your ocarina’s pitch<small>${calText()}</small></div><button class="btn alt sm" data-cal>Match it</button></div>
      ${sw('names', 'Note names', 'Show the letters in songs', !!S().names)}${sw('backing', 'Backing', 'Plucked chords in time. Off while the microphone is on.', !!S().backing)}<div class="kbd">${sw('keysOff', 'Keyboard shortcuts', 'Single keys for fingers and pages', !S().keysOff)}</div>
      <div class="set"><div>Your progress<small>Carry it to another phone or computer</small></div><button class="btn alt sm" data-move>Copy or add</button></div>`,
      (s, shut) => {
        s.onclick = (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          const k = b.dataset.k;
          if (k) {
            const on = b.getAttribute('aria-checked') !== 'true';
            b.setAttribute('aria-checked', on);
            OC.store.save({ [k]: k === 'keysOff' ? !on : on });
            OC.keysMark();
          }
          if (b.dataset.cal !== undefined) {
            shut();
            calibrate();
          }
          if (b.dataset.move !== undefined) {
            shut();
            move();
          }
        };
      },
    );
    shut0.after = () => {
      if (OC.view && OC.view.fresh) OC.view.fresh();
    };
  };
  function move() {
    OC.sheet(
      `<h2>Move your progress</h2><p>Copy this text, send it to yourself, and add it on the other device. It includes your own tunes. Adding never removes anything.</p><button class="btn wide" data-copy>Copy my progress</button><textarea aria-label="Progress text from another device" placeholder="Paste progress text from another device" style="margin:20px 0 10px" autocapitalize="off" spellcheck="false"></textarea><button class="btn alt wide" data-add>Add it here</button>`,
      (s, shut) => {
        const ta = $('textarea', s);
        $('[data-copy]', s).onclick = async () => {
          const c = OC.store.code();
          try {
            await navigator.clipboard.writeText(c);
            OC.toast('Progress copied');
          } catch (e) {
            ta.value = c;
            ta.focus();
            ta.select();
            OC.toast('Copy the selected text');
          }
        };
        $('[data-add]', s).onclick = () => {
          if (OC.store.addCode(ta.value)) {
            shut();
            OC.toast('Progress added');
            if (!busy()) go(tabName);
          } else OC.toast('That doesn’t look like progress text from this site.', 3400);
        };
      },
    );
  }
  async function calibrate() {
    if (!OC.ear.on) {
      await OC.mic();
      if (!OC.ear.on) return;
    }
    const inst = S().inst,
      hist = [];
    const close = OC.sheet(
      `<h2>Play G and hold it</h2><p>${OC.shape(inst, 79)}. This finds your ocarina’s key and tuning, so the app sounds in tune with you.</p><div style="height:120px;display:grid;place-items:center"><div style="width:190px">${OC.mini(inst, 79)}</div></div><div class="meter" style="margin:14px auto 18px"><i></i></div><button class="btn alt wide" data-close>Cancel</button>`,
    );
    const sub = (f) => {
      if (!f) return;
      if (f.m == null) {
        hist.length = Math.max(0, hist.length - 2);
      } else {
        if (hist.length && Math.abs(hist[hist.length - 1] - f.m) > 0.6) hist.length = 0;
        hist.push(f.m);
      }
      const b = $('.shade .meter i');
      if (b) b.style.width = Math.min(100, hist.length / 1.1) + '%';
      if (hist.length >= 110) {
        const a = hist.slice(25).sort((x, y) => x - y),
          md = a[a.length >> 1];
        OC.ear.subs.delete(sub);
        OC.store.save({ cal: Math.round((md - 79) * 100) / 100 });
        OC.tune = S().cal;
        close();
        OC.chime();
        OC.react('spin');
        OC.react('pop');
        OC.toast(calText(), 3600);
      }
    };
    OC.ear.subs.add(sub);
    const old = close.after;
    close.after = () => {
      OC.ear.subs.delete(sub);
      old && old();
    };
  }
  OC.calibrate = calibrate;

  /* ---- the frame: header, addresses, and what is open ---- */
  const TABS = { learn: ['#/', learn], songs: ['#/songs', songs], ocarina: ['#/play', free] },
    busy = () => OC.player || OC.lessonView || OC.maker;
  const nav = (h) => {
    here = h;
    try {
      if (location.hash !== h && !(h === '#/' && !location.hash)) history.pushState(null, '', h);
    } catch (e) {}
  };
  const page = (p, t) => {
    document.body.dataset.page = p;
    document.title = t ? t + ' | Ocarina' : 'Ocarina';
    $$('.bar nav a').forEach((a) => {
      if (a.dataset.t === tabName) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };
  const drop = () => {
    if (!tab) return;
    if (tab.off) tab.off();
    tab.v.remove();
    tab = null;
  };
  function go(name, how = {}) {
    tabName = TABS[name] ? name : 'learn';
    const same = tab && tab.name === tabName,
      y = same ? scrollY : 0;
    drop();
    OC.useOcarina(I12);
    page(tabName, { songs: 'Songs', ocarina: 'Play' }[tabName]);
    const r = TABS[tabName][1]();
    r.name = tabName;
    tab = r;
    main.append(r.v);
    if (!how.addr) nav(TABS[tabName][0]);
    scrollTo(0, y);
    OC.view = r;
    OC.setSlot(r.slot);
    r.after();
    OC.micMark();
    if (how.focus) main.focus({ preventScroll: true });
  }
  OC.go = go;
  OC.leave = () => {
    if (!busy() && !quiet) go(tabName, { focus: 1 });
  };
  /* a song, lesson or the editor takes over from the page beneath it */
  const over = (k, addr, title) => {
    const f = OC[k];
    OC[k] = (...a) => {
      if (k === 'openPlayer' && (!a[0] || !OC.arrange(a[0], I12))) return f(...a);
      hush();
      drop();
      scrollTo(0, 0);
      page({ openPlayer: 'song', openLesson: 'lesson', openMaker: 'add' }[k], title(...a));
      const r = f(...a);
      nav(addr(...a));
      OC.micMark();
      return r;
    };
  };
  over(
    'openPlayer',
    (s) => (s.temp ? '#/warm-up' : '#/song/' + s.id),
    (s) => s.t,
  );
  over(
    'openLesson',
    (id) => (id ? '#/lesson/' + id : '#/drill'),
    (id, L) => (L || OC.LESSONS[id]).t,
  );
  over(
    'openMaker',
    (t) => (t ? '#/edit/' + t.id : '#/add'),
    (t) => (t ? 'Edit tune' : 'Add a tune'),
  );
  function route(first) {
    const h = location.hash || '#/';
    if (!first && h === here) return;
    here = h;
    $$('.shade [data-close]').forEach((x) => x.click());
    quiet = true;
    [OC.player, OC.lessonView, OC.maker].forEach((x) => x && x.close());
    quiet = false;
    const [p, id] = h.slice(2).split('/'),
      s = id && songById(decodeURIComponent(id));
    if (p === 'song' && s) {
      if (tabName === 'ocarina' || first) tabName = 'songs';
      return OC.openPlayer(s);
    }
    if (p === 'warm-up') {
      tabName = 'songs';
      return OC.openPlayer(OC.warmup(I12).song);
    }
    if (p === 'lesson' && OC.LESSONS[id]) {
      tabName = 'learn';
      return OC.openLesson(id);
    }
    if (p === 'drill') {
      tabName = 'ocarina';
      return OC.openLesson(null, OC.drill(I12));
    }
    if (p === 'add') {
      tabName = 'songs';
      return OC.openMaker();
    }
    if (p === 'edit' && s && s.mine) {
      tabName = 'songs';
      return OC.openMaker(s);
    }
    go(p === 'songs' ? 'songs' : p === 'play' ? 'ocarina' : 'learn', { addr: 1, focus: !first });
  }
  addEventListener('popstate', () => route());
  addEventListener('hashchange', () => route());
  $('.util').innerHTML =
    `<button class="ub" data-a="ear" aria-label="Listen to my ocarina" aria-pressed="false">${ic('ear')}<span class="tx1 l">Listen</span></button><button class="ub" data-a="set" aria-label="Settings">${ic('more')}<span class="tx1">Settings</span></button><button class="ub kbd" data-a="help" aria-label="Keyboard shortcuts">${ic('kbd')}<kbd>?</kbd></button>`;
  $('.util').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ({ ear: OC.mic, set: OC.settings, help: OC.help })[b.dataset.a]();
    if (e.detail > 0) b.blur();
  };
  OC.tune = S().cal || 0;
  route(true);
  OC.store.subs.add(() => {
    OC.tune = S().cal || 0;
    if (!busy() && !$('.shade')) go(tabName);
  });
  /* On its own address the site keeps a copy of itself, so it opens without a connection. */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();

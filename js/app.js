/* The three pages, and which one the address bar is on. */
(function () {
  const OC = window.OC,
    { $, $$, esc } = OC,
    S = () => OC.store.s,
    I12 = '12',
    main = $('#main');
  let tab = null,
    tabName = 'learn',
    quiet = false,
    here = null;

  const lesson = (id) => (id.startsWith('L:') ? OC.LESSONS[id.slice(2)] : null);
  const title = (id) => (lesson(id) || OC.song(id)).t;
  const address = (id) => (lesson(id) ? '#/lesson/' + id.slice(2) : '#/song/' + id);
  const done = (id) => (lesson(id) ? !!S().done[id.slice(2)] : !!((S().fe[id] || 0) & 1));
  const stops = () => OC.PATH.flatMap((r) => r.items);
  const songById = (id) => S().tunes.find((t) => t.id === id) || OC.song(id);
  OC.nextStop = (from) => {
    const s = stops(),
      k = s.indexOf(from);
    return s.slice(k + 1).find((x) => !done(x)) || s.find((x) => !done(x) && x !== from) || null;
  };
  OC.openStop = (id) => (lesson(id) ? OC.openLesson(id.slice(2)) : OC.openPlayer(OC.song(id)));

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
      release() {
        cur = null;
        input.padOff();
        OC.react('breath', 0);
      },
      body() {},
    };
    put(79);
    return { o, put };
  }

  /* ---- the front page: the ocarina, then every lesson and song in order ---- */
  function learn() {
    const next = OC.nextStop(null),
      any = stops().some(done);
    const item = (href, name, about, state) =>
      `<li><a href="${href}">${esc(name)}</a><span>${esc(about)}</span>${state ? `<span class="done">${state}</span>` : ''}</li>`;
    const course = (id) => {
      const L = lesson(id);
      return item(
        address(id),
        title(id),
        L ? L.sub : OC.song(id).by,
        L ? (done(id) ? 'Done' : '') : OC.LEVEL[OC.level(id)],
      );
    };
    const mine = (t) => item('#/song/' + t.id, t.t, '', OC.LEVEL[OC.level(t.id)]);
    const v = OC.el(`<div class="view page home"><div class="slot"></div>
      <h1>Ocarina</h1><p>Learn the 12-hole, one tune at a time.</p>
      ${next ? `<p><a class="go" href="${address(next)}">${any ? 'Carry on with ' + esc(title(next)) : 'Start with how to hold it'}</a></p>` : ''}
      ${OC.PATH.map((r) => `<section><h2>${r.name}</h2><ul class="list">${r.items.map(course).join('')}</ul></section>`).join('')}
      <section><h2>Practice</h2><ul class="list">${item('#/warm-up', 'Warm-up', 'The moves you find hardest')}${item('#/drill', 'Fingering drill', 'Eight notes, as fast as you can')}</ul></section>
      <section><h2>Your tunes</h2><ul class="list">${S().tunes.map(mine).join('')}${item('#/add', S().draft && !S().draft.id ? 'Carry on with your tune' : 'Add a tune', 'Tap it, play it, paste it or import it')}</ul></section>
      <footer><a href="https://mcmanussliam.com/">Liam McManus</a><a href="https://github.com/mcmanussliam/ocarina">Source</a></footer></div>`);
    const input = new OC.Input({
        on: (m) => {
          P.put(m);
          OC.react('sound');
        },
      }),
      P = playable(input, () => {});
    return {
      v,
      after() {
        OC.under();
        OC.pose({ e: 38, y: -0.5, w: 0.95, cy: 0.48 }, P.o);
        P.put(79);
      },
      off: () => input.dispose(),
    };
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
    let chart = '';
    for (let m = I.lo; m <= I.hi; m++)
      chart += `<button data-n="${m}" aria-label="${OC.fullName(m)}: ${OC.shape(I12, m)}">${OC.mini(I12, m)}${place(m)}</button>`;
    const v = OC.el(`<div class="view page free"><div class="slot"></div>
      <p class="hint" role="status"></p><div class="acts"><button class="a" data-a="ear">Listen</button><button class="a" data-a="match" hidden>Match my ocarina</button></div>
      <h2>Fingerings</h2><p>White holes are covered. Sharps can vary by maker, so check the chart that came with yours.</p><div class="chart">${chart}</div></div>`);
    const q = (s) => $(s, v),
      slot = q('.slot');
    let seq = [],
      lastT = 0,
      big,
      h = 0,
      iv;
    const HINTS = [
      'Hold the ocarina to blow.',
      'Slide across it for a run.',
      'Tap a hole to move one finger.',
      'Play a tune you know and I’ll name it.',
    ];
    const hint = (t) => (q('.hint').textContent = t);
    const mark = (m) => $$('.chart button', v).forEach((b) => b.classList.toggle('now', +b.dataset.n === m));
    const text = (m) => {
      mark(m);
      if (!big) return;
      big.firstChild.textContent = m == null ? '' : OC.name(m);
      hint(m == null ? 'Not a note yet.' : place(m) + '.');
      lastT = performance.now() / 1000;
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
            hint(`That’s ${s.t}.`);
            OC.freeHit = s.id;
          }
        },
        live(m) {
          const n = input.earNote;
          if (m == null || n == null) return;
          const d = m - n;
          lastT = performance.now() / 1000;
          hint(
            Math.abs(d) < 0.15
              ? place(n) + ', in tune.'
              : d < 0
                ? 'A little more air.'
                : 'A little less air.',
          );
        },
      }),
      P = playable(input, text);
    v.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.a === 'match') return calibrate();
      if (b.dataset.a) return OC.mic();
      const m = +b.dataset.n;
      OC.audio();
      OC.blow(m, 0, 0.7, 0.28);
      P.put(m);
      text(m);
      OC.react('sound');
    };
    return {
      v,
      place() {
        if (!big) return;
        const c = OC.middle(slot);
        big.style.transform = `translate(${c.x}px,${c.y - c.h * 0.3}px)`;
        big.style.fontSize = Math.min(c.h * 0.42, c.w * 0.5) + 'px';
      },
      after() {
        big = OC.under('<div class="giant"><span>G</span></div>').firstChild;
        OC.pose({ e: 56, y: 0, w: slot.clientHeight < 300 ? 0.62 : 0.8, cy: 0.69 }, P.o);
        P.put(79);
        mark(79);
        this.place();
        this.mic();
        iv = setInterval(() => {
          if (performance.now() / 1000 - lastT < 5) return;
          hint(HINTS[++h % HINTS.length]);
        }, 5000);
        OC.freeInput = input;
      },
      off() {
        clearInterval(iv);
        input.dispose();
      },
      mic() {
        q('[data-a=match]').hidden = !OC.ear.on;
        hint(OC.ear.on ? 'Listening. Play any note.' : HINTS[0]);
      },
    };
  }

  /* Find the key and tuning of the player's own ocarina. */
  const calText = () => {
    const r = Math.round(S().cal),
      cents = Math.round((S().cal - r) * 100);
    return `In ${OC.name(72 + r)}, ${Math.abs(cents) > 4 ? `${Math.abs(cents)} cents ${cents > 0 ? 'sharp' : 'flat'}` : 'in tune'}`;
  };
  async function calibrate() {
    if (!OC.ear.on) {
      await OC.mic();
      if (!OC.ear.on) return;
    }
    const inst = S().inst,
      hist = [];
    const close = OC.sheet(
      `<h2>Play G and hold it</h2><p>${OC.shape(inst, 79)}. This finds your ocarina’s key and tuning, so the app sounds in tune with you.</p>${OC.mini(inst, 79)}<div class="meter"><i></i></div>`,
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

  /* ---- addresses, and what is open ---- */
  const TABS = { learn: ['#/', learn, ''], ocarina: ['#/play', free, 'Play'] },
    busy = () => OC.player || OC.lessonView || OC.maker;
  const nav = (h) => {
    here = h;
    try {
      if (location.hash !== h && !(h === '#/' && !location.hash)) history.pushState(null, '', h);
    } catch (e) {}
  };
  /* "one" pages fill the screen once; the others scroll */
  const page = (kind, t) => {
    document.body.dataset.page = kind;
    document.title = t ? t + ' | Ocarina' : 'Ocarina';
    $$('nav a').forEach((a) => {
      if (kind !== 'one' && a.dataset.t === tabName) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };
  const drop = () => {
    if (!tab) return;
    tab.off();
    tab.v.remove();
    tab = null;
  };
  let left = 0;
  function go(name, how = {}) {
    tabName = TABS[name] ? name : 'learn';
    const [h, make, t] = TABS[tabName],
      y = tab && tab.name === tabName ? scrollY : tabName === 'learn' && how.back ? left : 0;
    drop();
    OC.useOcarina(I12);
    page('flow', t);
    tab = make();
    tab.name = tabName;
    main.append(tab.v);
    if (!how.addr) nav(h);
    OC.view = tab;
    OC.setSlot($('.slot', tab.v));
    scrollTo(0, 0);
    tab.after();
    scrollTo(0, y);
    OC.micMark();
    if (how.focus) main.focus({ preventScroll: true });
  }
  OC.go = go;
  OC.leave = () => {
    if (!busy() && !quiet) go(tabName, { focus: 1, back: 1 });
  };
  /* a song, a lesson or the tune editor takes over from the page beneath it */
  const over = (k, addr, name) => {
    const f = OC[k];
    OC[k] = (...a) => {
      if (k === 'openPlayer' && (!a[0] || !OC.arrange(a[0], I12))) return f(...a);
      if (tab && tabName === 'learn') left = scrollY;
      drop();
      scrollTo(0, 0);
      page(k === 'openMaker' ? 'flow' : 'one', name(...a));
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
    if (p === 'play') return go('ocarina', { addr: 1, focus: !first });
    if (p !== '') tabName = 'learn';
    if (p === 'song' && s) return OC.openPlayer(s);
    if (p === 'lesson' && OC.LESSONS[id]) return OC.openLesson(id);
    if (p === 'warm-up') return OC.openPlayer(OC.warmup(I12).song);
    if (p === 'drill') return OC.openLesson(null, OC.drill(I12));
    if (p === 'add') return OC.openMaker();
    if (p === 'edit' && s && s.mine) return OC.openMaker(s);
    go('learn', { addr: 1, focus: !first, back: 1 });
  }
  addEventListener('popstate', () => route());
  addEventListener('hashchange', () => route());
  OC.tune = S().cal || 0;
  route(true);
  /* The site keeps a copy of itself, so it opens without a connection. */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();

/* Talking to the ocarina on stage, plus small drawings for lists and charts. */
(function () {
  const OC = window.OC;
  const P12 = {
    L4: [60, 114, 15],
    L3: [98, 88, 16],
    L2: [141, 71, 17],
    L1: [187, 66, 18],
    R1: [218, 128, 18],
    R2: [260, 116, 17],
    R3: [301, 109, 16],
    R4: [340, 108, 15],
    Ls: [128, 112, 8],
    Rs: [246, 79, 8],
    LT: [74, 222, 17],
    RT: [272, 222, 17],
  };
  const LINE =
    'M16 104C24 60 84 24 170 22C260 22 350 62 388 106C384 130 330 170 214 184L206 250H134L126 180C60 168 18 142 16 104Z';
  OC.keyMap = () =>
    `<svg class="mini" viewBox="4 0 396 258" role="img" aria-label="Which key is which finger"><path d="${LINE}" class="mb"/>${Object.entries(
      P12,
    )
      .map(
        ([k, [x, y, r]]) =>
          (k[1] === 'T' ? `<circle cx="${x}" cy="${y}" r="${r + 13}" class="mb"/>` : '') +
          `<circle cx="${x}" cy="${y}" r="${Math.max(r, 13)}" class="o"/><text x="${x}" y="${y + 7}">${OC.keyOf[k]}</text>`,
      )
      .join('')}</svg>`;
  OC.drawing = (inst, hs) => {
    return (
      `<svg class="mini" viewBox="4 0 396 258" aria-hidden="true"><path d="${LINE}" class="mb"/>` +
      Object.entries(P12)
        .map(([k, [x, y, r]]) => {
          const v = hs[k] || 0;
          return (
            (k[1] === 'T' ? `<circle cx="${x}" cy="${y}" r="${r + 13}" class="mb"/>` : '') +
            `<circle cx="${x}" cy="${y}" r="${r}" class="${v === 1 ? 'c' : 'o'}"/>` +
            (v === 0.5
              ? `<path transform="translate(${x} ${y})" d="M0 ${-r}A${r} ${r} 0 0 0 0 ${r}Z" class="c"/>`
              : '')
          );
        })
        .join('') +
      '</svg>'
    );
  };
  OC.mini = (inst, midi) => OC.drawing(inst, OC.holes(inst, midi) || {});
  /* A tune's outline, for list thumbnails. */
  OC.shapeOf = (notes) => {
    const ns = notes.slice(0, 9),
      t0 = ns[0].t,
      len = ns[ns.length - 1].t + ns[ns.length - 1].d - t0,
      ms = ns.map((n) => n.m),
      lo = Math.min(...ms),
      hi = Math.max(...ms, lo + 4);
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${ns
      .map((n) => {
        const x = 6 + ((n.t - t0) / len) * 28,
          w = Math.max(2.4, (n.d / len) * 28 - 1.4);
        return `<rect x="${x.toFixed(1)}" y="${(28.5 - ((n.m - lo) / (hi - lo)) * 17).toFixed(1)}" width="${w.toFixed(1)}" height="3" rx="1.5"/>`;
      })
      .join('')}</svg>`;
  };

  /* Calls made before the model has loaded are kept and replayed. */
  const q = {};
  let flat = null;
  const call = (k, ...a) => {
    q[k] = a;
    if (OC.model) OC.model[k](...a);
    else if (flat) draw();
  };
  OC.holds = {};
  OC.useOcarina = (i) => call('use', i);
  /* Poses are given relative to the .slot in the current page: w 1 fills it, cx and cy .5 is its middle. */
  let raw = null;
  const fit = (p) => {
    const el = OC.slot,
      s = document.getElementById('stage').getBoundingClientRect();
    if (!el || !el.isConnected || !s.width) return null;
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    const { w = 0.9, cx = 0.5, cy = 0.5, ...rest } = p;
    return {
      ...rest,
      w: (w * Math.min(r.width, r.height * 1.5)) / s.width,
      cx: (r.left - s.left + cx * r.width) / s.width,
      cy: (r.top - s.top + cy * r.height) / s.height,
    };
  };
  OC.pose = (p, o) => {
    raw = p;
    const f = fit(p) || (q.pose && q.pose[0]) || {};
    if (o || !OC.model) call('pose', f, o || (q.pose && q.pose[1]) || {});
    else {
      q.pose = [f, (q.pose || [])[1] || {}];
      OC.model.pose(f);
    }
  };
  /* Lay the ocarina out again after the page changes size, without animating from the old place. */
  OC.reflow = () => {
    if (raw) OC.pose(raw);
    if (OC.view && OC.view.place) OC.view.place();
  };
  const ro = new ResizeObserver(() => OC.reflow());
  OC.setSlot = (el) => {
    if (OC.slot) ro.unobserve(OC.slot);
    OC.slot = el;
    if (el) ro.observe(el);
  };
  addEventListener('resize', () => requestAnimationFrame(OC.reflow));
  if (document.fonts) document.fonts.ready.then(() => OC.reflow());
  OC.middle = (el) => {
    const s = document.getElementById('under').getBoundingClientRect(),
      r = el.getBoundingClientRect();
    return {
      x: r.left - s.left + r.width / 2,
      y: r.top - s.top + r.height / 2,
      w: r.width,
      h: r.height,
      W: s.width,
    };
  };
  OC.under = (html) => {
    const u = document.getElementById('under');
    u.innerHTML = html || '';
    return u;
  };
  OC.setHoles = (h, moved) => {
    OC.holds = { ...(h || {}) };
    call('set', OC.holds, moved);
  };
  OC.want = (ids) => call('want', ids || []);
  OC.tags = (t) => call('tags', t || []);
  /* the keyboard letter for a hole, drawn on the hole itself */
  OC.caps = (ids) => call('caps', OC.keysOn && OC.keysOn() ? ids || [] : []);
  OC.react = (k, ...a) => {
    if (OC.model) OC.model[k](...a);
  };
  function draw() {
    const i = (q.use || ['12'])[0];
    flat.innerHTML = OC.drawing(i, OC.holds);
  }
  OC.modelReady = () => {
    if (!OC.model) {
      if (flat) return;
      flat = document.createElement('button');
      flat.className = 'flat';
      flat.setAttribute('aria-label', 'Ocarina');
      flat.onclick = () => {
        const o = (q.pose || [])[1] || {};
        if (o.body) o.body();
        else if (o.press) {
          o.press(0.5, false);
          setTimeout(() => o.release && o.release(), 400);
        }
      };
      document.getElementById('stage').append(flat);
      draw();
      return;
    }
    for (const k of ['use', 'pose', 'set', 'want', 'tags', 'caps']) if (q[k]) OC.model[k](...q[k]);
  };
  setTimeout(() => {
    if (!OC.model) OC.modelReady();
  }, 6000);

  /* Doing the fingering by hand: tap or sweep the holes that need to change. */
  OC.Hands = class {
    constructor(inst, done) {
      this.inst = inst;
      this.done = done;
      this.left = [];
    }
    aim(from, to) {
      this.to = to;
      const d = from == null ? { lift: [], press: [], half: [] } : OC.diff(this.inst, from, to);
      this.left = [...d.lift, ...d.press, ...d.half];
      this.goal = OC.holes(this.inst, to);
      OC.setHoles(from == null ? this.goal : OC.holes(this.inst, from));
      this.show(d);
    }
    show(d) {
      OC.want(this.left);
      OC.caps(this.left);
      if (d)
        this.words = Object.fromEntries([
          ...d.lift.map((x) => [x, 'lift']),
          ...d.press.map((x) => [x, 'add']),
          ...d.half.map((x) => [x, 'half']),
        ]);
      OC.tags(
        this.left.length && this.left.length < 4 ? this.left.map((id) => ({ id, text: this.words[id] })) : [],
      );
    }
    /* true = right hole, false = wrong one */
    tap(id) {
      if (!this.left.includes(id)) return false;
      this.left = this.left.filter((x) => x !== id);
      const h = { ...OC.holds };
      if (this.goal[id]) h[id] = this.goal[id];
      else delete h[id];
      OC.setHoles(h);
      this.show();
      if (!this.left.length) this.done();
      else OC.pluck(67 + this.left.length * 2, OC.now(), 0.05);
      return true;
    }
    finish() {
      this.left = [];
      OC.setHoles(this.goal);
      this.show();
      this.done();
    }
  };
})();

/* What the site remembers, in this browser. Copies merge, so adding one from another device can’t wipe this one. */
(function () {
  const OC = window.OC,
    KEY = 'ocarina';
  const fresh = () => ({
    v: 1,
    inst: '12',
    cal: null,
    done: {},
    fe: {},
    trans: {},
    tunes: [],
    gone: {},
    backing: true,
    names: true,
    speed: {},
    at: 0,
  });
  let s = fresh();
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x && x.v === 1) s = { ...s, ...x };
  } catch (e) {}
  const store = (OC.store = { s, subs: new Set() });
  const local = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(store.s));
    } catch (e) {}
  };
  store.save = (set) => {
    if (set) {
      Object.assign(store.s, set);
    }
    store.s.at = Date.now();
    local();
  };
  const plain = () => {
    const { tunes, ...rest } = store.s;
    return JSON.parse(JSON.stringify(rest));
  };
  function merge(r) {
    if (!r) return;
    const a = store.s,
      newer = (r.at || 0) > (a.at || 0);
    if (newer) for (const k of ['cal', 'backing', 'names']) if (r[k] !== undefined) a[k] = r[k];
    a.done = { ...r.done, ...a.done };
    a.gone = { ...r.gone, ...a.gone };
    for (const k in r.fe || {}) a.fe[k] = (a.fe[k] || 0) | r.fe[k];
    for (const k in r.trans || {}) if (!a.trans[k] || a.trans[k][0] < r.trans[k][0]) a.trans[k] = r.trans[k];
  }
  /* Progress as a line of text, to carry to another device. Adding one never removes anything. */
  store.code = () => {
    let b = '';
    for (const c of new TextEncoder().encode(JSON.stringify({ ...plain(), tunes: store.s.tunes })))
      b += String.fromCharCode(c);
    return 'OCA1.' + btoa(b);
  };
  store.addCode = (txt) => {
    const m = /OCA1\.([A-Za-z0-9+/=]+)/.exec(String(txt).replace(/\s+/g, ''));
    if (!m) return false;
    try {
      const r = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))));
      if (!r || r.v !== 1) return false;
      const mine = store.s.at;
      merge(r);
      store.s.at = mine;
      for (const t of Array.isArray(r.tunes) ? r.tunes : [])
        if (t && t.id && Array.isArray(t.notes) && !store.s.tunes.some((x) => x.id === t.id)) {
          delete store.s.gone[t.id];
          store.s.tunes.push(t);
        }
      store.save();
      store.subs.forEach((f) => f());
      return true;
    } catch (e) {
      return false;
    }
  };
  store.putTune = (t) => {
    t.up = Date.now();
    const i = store.s.tunes.findIndex((x) => x.id === t.id);
    if (i < 0) store.s.tunes.unshift(t);
    else store.s.tunes[i] = t;
    store.save();
  };
  store.dropTune = (id) => {
    store.s.tunes = store.s.tunes.filter((t) => t.id !== id);
    store.s.gone[id] = 1;
    store.save();
  };
  /* Which note-to-note moves go well and which don't. */
  store.move = (a, b, ok) => {
    if (a === b) return;
    const k = a + '>' + b,
      x = store.s.trans[k] || [0, 0];
    if (x[0] > 40) {
      x[0] /= 2;
      x[1] /= 2;
    }
    x[0]++;
    if (!ok) x[1]++;
    store.s.trans[k] = x;
  };
  store.weak = (inst, n = 4) => {
    const I = OC.INST[inst];
    return Object.entries(store.s.trans)
      .map(([k, [t, e]]) => {
        const [a, b] = k.split('>').map(Number);
        return { a, b, r: (e + 0.4) / (t + 2) };
      })
      .filter((x) => x.r > 0.16 && I.map[x.a] && I.map[x.b])
      .sort((x, y) => y.r - x.r)
      .slice(0, n);
  };
})();

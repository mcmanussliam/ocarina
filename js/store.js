/* What the site remembers, in this browser. */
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
    speed: {},
  });
  let s = fresh();
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x && x.v === 1) s = { ...s, ...x };
  } catch (e) {}
  const store = (OC.store = { s });
  const local = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(store.s));
    } catch (e) {}
  };
  store.save = (set) => {
    if (set) Object.assign(store.s, set);
    local();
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

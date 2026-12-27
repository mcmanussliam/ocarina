/* The keyboard. Your fingers rest on the home row the way they rest on the ocarina, thumbs on V and N, and Space blows.
   Each page says what else it understands through OC.view: key(e), keyup(e) and a list for the help panel. */
(function () {
  const OC = window.OC,
    { $, $$, esc } = OC,
    S = () => OC.store.s;
  const HOLE = {
    KeyA: 'L4',
    KeyS: 'L3',
    KeyD: 'L2',
    KeyF: 'L1',
    KeyJ: 'R1',
    KeyK: 'R2',
    KeyL: 'R3',
    Semicolon: 'R4',
    KeyV: 'LT',
    KeyN: 'RT',
    KeyG: 'Ls',
    KeyH: 'Rs',
  };
  OC.keyOf = {
    L4: 'A',
    L3: 'S',
    L2: 'D',
    L1: 'F',
    R1: 'J',
    R2: 'K',
    R3: 'L',
    R4: ';',
    LT: 'V',
    RT: 'N',
    Ls: 'G',
    Rs: 'H',
  };
  OC.holeKey = (e) => (e.shiftKey || e.repeat ? null : HOLE[e.code] || null);
  /* Keys go by position, so other layouts keep the same hand shape; show what is printed on them. */
  try {
    if (navigator.keyboard && navigator.keyboard.getLayoutMap)
      navigator.keyboard
        .getLayoutMap()
        .then((m) => {
          for (const c in HOLE) {
            const k = m.get(c);
            if (k && k.length === 1) OC.keyOf[HOLE[c]] = k.toUpperCase();
          }
        })
        .catch(() => {});
  } catch (e) {}
  /* Notes on the number row: 1 to 7 is C to B, then on up to high F. Shift plays the sharp. */
  const NOTE = {
    KeyZ: 69,
    KeyX: 71,
    Digit1: 72,
    Digit2: 74,
    Digit3: 76,
    Digit4: 77,
    Digit5: 79,
    Digit6: 81,
    Digit7: 83,
    Digit8: 84,
    Digit9: 86,
    Digit0: 88,
    Minus: 89,
  };
  OC.noteKey = (e) => {
    const m = NOTE[e.code];
    return m == null ? null : e.shiftKey ? (OC.INST[12].map[m + 1] ? m + 1 : null) : m;
  };

  let seen = matchMedia('(hover: hover) and (pointer: fine)').matches;
  OC.keysOn = () => seen && !S().keysOff;
  OC.keysMark = () => document.documentElement.classList.toggle('nokeys', !OC.keysOn());
  OC.keysMark();

  const typing = (t) =>
    t.matches && t.matches('textarea,select,input:not([type=range]):not([type=checkbox])');
  /* Tabbed on to a button? Then Enter and Space press that button, as everywhere else. */
  const onControl = (t) => t.matches && t.matches('button,a[href],input') && t.matches(':focus-visible');
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.defaultPrevented) return;
    if ($('.shade')) return;
    const w = OC.view,
      plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    if (!seen && e.key !== 'Tab' && !typing(e.target)) {
      seen = true;
      OC.keysMark();
    }
    if (typing(e.target)) {
      if (e.key === 'Escape') {
        e.target.blur();
        e.preventDefault();
      } else if (w && w.typed && w.typed(e)) e.preventDefault();
      return;
    }
    if (!plain) {
      if (w && w.combo && !S().keysOff && w.combo(e)) e.preventDefault();
      return;
    }
    if (e.key === 'Escape') {
      if (w && w.close) {
        e.preventDefault();
        w.close();
      }
      return;
    }
    if (S().keysOff) return;
    if ((e.key === 'Enter' || e.code === 'Space') && onControl(e.target)) return;
    if (e.target.matches && e.target.matches('input[type=range]') && /^(Arrow|Home|End|Page)/.test(e.key))
      return;
    if (e.key === '?') {
      e.preventDefault();
      return OC.help();
    }
    if (e.shiftKey && !e.repeat) {
      const t = { KeyL: '#/', KeyS: '#/songs', KeyP: '#/play' }[e.code];
      if (t) {
        e.preventDefault();
        location.hash = t;
        return;
      }
    }
    if (w && w.key && w.key(e)) {
      e.preventDefault();
      return;
    }
    if (e.repeat || e.shiftKey) return;
    if (e.code === 'KeyM') {
      e.preventDefault();
      OC.mic();
    } else if (e.code === 'Comma') {
      e.preventDefault();
      OC.settings();
    }
  });
  document.addEventListener('keyup', (e) => {
    const w = OC.view;
    if (w && w.keyup) w.keyup(e);
  });
  addEventListener('blur', () => {
    const w = OC.view;
    if (w && w.letgo) w.letgo();
  });
  /* After a mouse click, hand the keyboard back to the page, so Space blows instead of pressing the button again. */
  document.addEventListener('click', (e) => {
    if (e.detail > 0 && e.pointerType !== '') {
      const b = e.target.closest && e.target.closest('#main button');
      if (b && b === document.activeElement && !b.classList.contains('row')) b.blur();
    }
  });

  const K = (list) => list.map((k) => `<kbd>${esc(k)}</kbd>`).join('');
  const group = (t, rows) =>
    `<div><h3>${t}</h3><dl>${rows.map(([k, d]) => `<div><dt>${K(k)}</dt><dd>${d}</dd></div>`).join('')}</dl></div>`;
  OC.FINGERS = [
    [['A', 'S', 'D', 'F'].map((_, i) => OC.keyOf[['L4', 'L3', 'L2', 'L1'][i]]), 'Left hand, little to index'],
    [['R1', 'R2', 'R3', 'R4'].map((x) => OC.keyOf[x]), 'Right hand, index to little'],
    [['V', 'N'], 'Thumbs'],
    [['G', 'H'], 'The two tiny holes'],
  ];
  OC.help = () => {
    const w = OC.view || {},
      fing = w.fingers !== false;
    OC.sheet(
      `<h2>Keyboard shortcuts</h2><p>${fing ? 'Rest your fingers on the home row as you would on the ocarina. Each key is one finger.' : 'You can reach everything on this site without a mouse.'}</p><div class="keysgrid">${group(w.title || 'This page', w.help || [])}<div>${fing ? `<div class="kmap">${OC.keyMap()}</div>` : ''}${group(
        'Everywhere',
        [
          [['Shift', 'L'], 'Learn'],
          [['Shift', 'S'], 'Songs'],
          [['Shift', 'P'], 'Play'],
          [['M'], 'Microphone on or off'],
          [[','], 'Settings'],
          [['?'], 'This list'],
          [['Esc'], 'Go back, or close'],
        ],
      )}</div></div>`,
      (s) => s.focus({ preventScroll: true }),
      1,
    );
  };
})();

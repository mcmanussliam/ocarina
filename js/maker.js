/* Add a tune of your own: tap it, play it, paste it or import it. */
(function () {
  const OC = window.OC,
    { $, $$, esc } = OC;
  OC.openMaker = (old) => {
    const inst = OC.store.s.inst,
      I = OC.INST[inst],
      kept = OC.store.s.draft,
      /* leaving without saving keeps the work, ready for next time */
      from = kept && kept.id === (old ? old.id : null) ? kept : old,
      notes = from ? from.notes.map((n) => ({ ...n })) : [];
    let len = 1,
      sel = -1,
      rec = null,
      demo = [],
      input,
      bpm = (from && from.bpm) || 90,
      name = from ? from.t : '',
      undo = [],
      saved = false,
      tm;
    const LENS = [
      [0.5, '½'],
      [1, '1'],
      [1.5, '1½'],
      [2, '2'],
      [3, '3'],
      [4, '4'],
    ];
    const all = [];
    for (let m = I.lo; m <= I.hi; m++) all.push(m);
    const nat = all.filter(OC.isNat);
    const act2 = (a, t, x = '') => `<button class="a${x}" data-a="${a}">${t}</button>`;
    const v =
      OC.el(`<section class="view page maker" tabindex="-1" aria-label="${old ? 'Edit tune' : 'Add a tune'}"><h1>${old ? 'Edit tune' : 'Add a tune'}</h1>
      <div class="ed" tabindex="-1"><svg></svg></div><div class="say" role="status"></div><div class="slot"></div>
      <div class="notes" role="group" aria-label="Notes">${all.map((m) => `<button${OC.isNat(m) ? '' : ' class="b"'} data-m="${m}" aria-label="Add ${OC.fullName(m)}">${OC.name(m)}</button>`).join('')}</div>
      <div class="lens" role="group" aria-label="Note length in beats">${LENS.map(([l, t]) => `<button class="pick" data-l="${l}">${t}</button>`).join('')}<button class="pick" data-a="rest">Rest</button></div>
      <div class="acts">${act2('hear', 'Hear it')}${act2('undo', 'Undo')}${act2('del', 'Delete')}${act2('up', 'Up')}${act2('down', 'Down')}</div>
      <div class="acts">${act2('save', 'Save', ' go')}${act2('rec', 'Record')}${act2('paste', 'Paste or import')}${act2('clear', 'Clear')}</div></section>`);
    $('#main').append(v);
    OC.under();
    OC.useOcarina(inst);
    OC.setSlot($('.slot', v));
    v.focus({ preventScroll: true });
    const q = (s) => $(s, v),
      say = (t) => (q('.say').textContent = t);
    let cur = null;
    const slide = (m) => {
      if (m === cur) return;
      cur = m;
      input.padOn(m);
    };
    OC.pose(
      { e: 58, y: 0, w: 0.9, cy: 0.48 },
      {
        press: (u) => {
          OC.audio();
          slide(nat[Math.round(u * (nat.length - 1))]);
        },
        release: () => {
          cur = null;
          input.padOff();
        },
        body: () => {},
        hole: () => {},
      },
    );
    q('.notes').scrollLeft = 230;
    const snap = () => {
      undo.push(JSON.stringify(notes));
      if (undo.length > 60) undo.shift();
    };
    function draw(end) {
      const ed = q('.ed'),
        H = ed.clientHeight || 150,
        px = 44;
      let out = '',
        x = 24;
      const ms = notes.filter((n) => n.m != null).map((n) => n.m),
        lo = Math.min(...ms, 76) - 1,
        hi = Math.max(...ms, 84) + 1,
        y = (m) => H - 30 - ((m - lo) / (hi - lo)) * (H - 64);
      notes.forEach((n, k) => {
        const w = Math.max(36, n.d * px),
          yy = n.m == null ? H / 2 : y(n.m);
        out += `<g class="nt${k === sel ? ' cur' : ''}" data-i="${k}"><rect class="hit" x="${x}" y="${yy - 24}" width="${Math.max(36, w - 4)}" height="42"/><text x="${x + 18}" y="${yy + 6}"${n.m == null ? ' opacity=".35"' : ''}>${n.m == null ? '–' : OC.name(n.m)}</text>${w > 50 ? `<rect class="u" x="${x + 36}" y="${yy - 3}" width="${w - 46}" height="3" rx="0"/>` : ''}</g>`;
        x += w;
      });
      const W = Math.max(x + 60, ed.clientWidth);
      $('svg', ed).outerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out}</svg>`;
      if (end) ed.scrollLeft = W;
      else if (sel >= 0) {
        const g = $('.nt.cur', ed);
        if (g) {
          const b = +$('.hit', g).getAttribute('x');
          if (b < ed.scrollLeft + 20 || b > ed.scrollLeft + ed.clientWidth - 70)
            ed.scrollLeft = b - ed.clientWidth / 2;
        }
      }
      const n = notes[sel];
      if (n && n.m != null && I.map[n.m]) OC.setHoles(OC.holes(inst, n.m));
      $$('.lens [data-l]', v).forEach((b) =>
        b.setAttribute('aria-pressed', +b.dataset.l === (sel >= 0 && notes[sel] ? notes[sel].d : len)),
      );
      if (rec) return;
      say(
        !notes.length
          ? OC.keysOn()
            ? 'Type A to G to add notes. Arrows move and change them, Space plays it back.'
            : 'Tap letters to add notes, or press Record and slide across the ocarina.'
          : sel >= 0
            ? 'Change this note’s length, or move or delete it'
            : `${ms.length} notes. Tap any note to change it.`,
      );
    }
    const add = (m, d) => {
      snap();
      if (sel >= 0) {
        notes.splice(sel + 1, 0, { m, d });
        sel++;
      } else notes.push({ m, d });
      draw(sel < 0);
    };
    function onNote(m, src, t) {
      OC.setHoles(OC.holes(inst, m) || {});
      OC.react('sound');
      if (rec) {
        rec.ev.push({ m, t });
        say(`${rec.ev.length} notes heard`);
        return;
      }
      if (src === 'chip') {
        if (sel >= 0) {
          snap();
          if (notes[sel].m === m) {
            sel = -1;
            add(m, len);
          } else {
            notes[sel].m = m;
            draw();
          }
        } else add(m, len);
      }
    }
    input = new OC.Input({
      on: onNote,
      off: (m, s, t) => {
        if (rec && rec.ev.length) rec.ev[rec.ev.length - 1].e = t;
      },
    });
    function startRec() {
      stopDemo();
      sel = -1;
      rec = { ev: [] };
      q('[data-a=rec]').textContent = 'Stop recording';
      say(
        OC.ear.on
          ? 'Listening. Play your tune, then tap Stop.'
          : 'Slide across the ocarina in time, then tap Stop.',
      );
    }
    function endRec() {
      const e = rec.ev;
      rec = null;
      q('[data-a=rec]').textContent = 'Record';
      if (!e.length) return draw();
      snap();
      const got = OC.quantize(e);
      if (!notes.length) bpm = got.bpm;
      notes.push(...got.notes);
      draw(true);
      say(`${got.notes.filter((n) => n.m != null).length} notes added. Tap any that need fixing.`);
    }
    function stopDemo() {
      demo.forEach((h) => h.kill());
      demo = [];
      clearInterval(tm);
      q('[data-a=hear]').textContent = 'Hear it';
      input && input.mute(false);
    }
    function hear() {
      if (demo.length) {
        stopDemo();
        return draw();
      }
      let t = OC.now() + 0.1;
      const b = 60 / bpm,
        at = [];
      input.mute(true);
      notes.forEach((n, k) => {
        if (n.m != null) demo.push(OC.blow(n.m, t, n.d * b * 0.94));
        at.push([t, k]);
        t += n.d * b;
      });
      q('[data-a=hear]').textContent = 'Stop';
      tm = setInterval(() => {
        const n = OC.now(),
          c = at.filter((a) => a[0] <= n).pop();
        $$('.ed .nt', v).forEach((g) => g.classList.toggle('cur', c && +g.dataset.i === c[1]));
        if (n > t) {
          stopDemo();
          draw();
        }
      }, 60);
    }
    function take(ns, b, title) {
      if (!ns.some((n) => n.m != null)) return OC.toast('No notes found in that.');
      snap();
      notes.splice(0, notes.length, ...ns);
      if (b) bpm = Math.max(40, Math.min(240, b));
      if (title && !name) name = String(title).slice(0, 60);
      sel = -1;
      draw();
      q('.ed').scrollLeft = 0;
      if (!OC.arrange({ notes, beats: 4 }, inst))
        OC.toast(
          'That tune spans more notes than a 12-hole ocarina has. Trim it to one voice or one section.',
          4200,
        );
      else say(`${ns.filter((n) => n.m != null).length} notes in. Tap any to fix lengths.`);
    }
    function paste() {
      OC.sheet(
        `<h2>Paste or import</h2><p>Paste letter notes from a tab you have, such as G A B C5 or F# Bb. A dash after a note holds it longer.</p><textarea id="mk-txt" placeholder="G A B - A G" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Letter notes"></textarea><button class="a go" data-use>Use these notes</button><label class="a file">Choose a MIDI or MusicXML file<input type="file" id="mk-file" accept=".mid,.midi,.xml,.musicxml,audio/midi"></label>`,
        (s, shut) => {
          $('[data-use]', s).onclick = () => {
            const r = OC.readText($('textarea', s).value);
            if (!r.length) return OC.toast('Type some letters from A to G first.');
            shut();
            take(r);
          };
          $('input', s).onchange = async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            try {
              const r = /xml$/i.test(f.name)
                ? OC.readMusicXML(await f.text())
                : OC.readMidi(await f.arrayBuffer());
              shut();
              take(r.notes, r.bpm, r.title || f.name.replace(/\.\w+$/, ''));
            } catch (x) {
              OC.toast(
                /^(That|There)/.test(x.message)
                  ? x.message
                  : 'That file couldn’t be read. Try a .mid or .musicxml file.',
                3600,
              );
            }
          };
        },
      );
    }
    function save() {
      if (notes.filter((n) => n.m != null).length < 3) return OC.toast('Add at least three notes first.');
      if (!OC.arrange({ notes, beats: 4 }, inst))
        return OC.toast('That tune spans more notes than a 12-hole ocarina has.');
      stopDemo();
      OC.sheet(
        `<h2>Name your tune</h2><input type="text" id="mk-name" maxlength="60" value="${esc(name)}" placeholder="Tune name" aria-label="Tune name"><p>Speed: <span class="bv">${bpm}</span> beats a minute</p><input type="range" min="40" max="200" step="2" value="${bpm}" aria-label="Beats a minute"><button class="a go" data-ok>Save</button>`,
        (s, shut) => {
          $('input[type=range]', s).oninput = (e) => {
            bpm = +e.target.value;
            $('.bv', s).textContent = bpm;
          };
          $('#mk-name', s).oninput = (e) => (name = e.target.value);
          $('#mk-name', s).onkeydown = (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              $('[data-ok]', s).click();
            }
          };
          $('[data-ok]', s).onclick = () => {
            const t = {
              id: old ? old.id : 'my' + Date.now().toString(36),
              mine: true,
              t: name.trim() || 'My tune',
              by: 'Added by you',
              notes: notes.map((n) => ({ m: n.m, d: n.d })),
              bpm,
              beats: 4,
            };
            saved = true;
            OC.store.s.draft = null;
            OC.store.putTune(t);
            shut();
            close();
            OC.openPlayer(t);
          };
        },
      );
    }
    function close() {
      if (!OC.maker) return;
      stopDemo();
      if (!saved && undo.length)
        OC.store.save({ draft: notes.length ? { id: old ? old.id : null, notes, bpm, t: name } : null });
      input.dispose();
      v.remove();
      OC.maker = null;
      if (OC.leave) OC.leave();
    }
    v.addEventListener('click', (e) => {
      const g = e.target.closest('.ed .nt'),
        b = e.target.closest('button');
      OC.audio();
      if (g) {
        const k = +g.dataset.i;
        sel = sel === k ? -1 : k;
        if (sel >= 0 && notes[k].m != null) OC.blow(notes[k].m, 0, 0.35, 0.22);
        return draw();
      }
      if (e.target.closest('.ed') && sel >= 0) {
        sel = -1;
        return draw();
      }
      if (!b) return;
      if (b.dataset.m) {
        const m = +b.dataset.m;
        if (!rec) OC.blow(m, 0, 0.35, 0.24);
        onNote(m, 'chip', performance.now() / 1000);
        return;
      }
      if (b.dataset.l) {
        len = +b.dataset.l;
        if (sel >= 0) {
          snap();
          notes[sel].d = len;
        }
        draw();
      } else act(b.dataset.a);
    });
    function act(a) {
      if (a === 'rest') add(null, len);
      if (a === 'hear' && notes.length) hear();
      if (a === 'undo' && undo.length) {
        const p = JSON.parse(undo.pop());
        notes.splice(0, notes.length, ...p);
        sel = -1;
        draw();
      }
      if (a === 'del' && notes.length) {
        snap();
        notes.splice(sel >= 0 ? sel : notes.length - 1, 1);
        sel = -1;
        draw();
      }
      if ((a === 'up' || a === 'down') && notes.length) {
        if (sel < 0) sel = notes.length - 1;
        const n = notes[sel];
        if (n.m != null) {
          snap();
          n.m += a === 'up' ? 1 : -1;
          OC.blow(n.m, 0, 0.3, 0.22);
        }
        draw();
      }
      if (a === 'rec') {
        if (rec) endRec();
        else if (OC.ear.on || OC.askedRec) startRec();
        else {
          OC.askedRec = 1;
          OC.sheet(
            `<h2>Record your tune</h2><p>Play it on your ocarina with the microphone, or slide your finger across the one on screen. Either way the timing is kept.</p><button class="a go" data-mic>Use the microphone</button><button class="a" data-key>Play on screen</button>`,
            (s, shut) => {
              $('[data-mic]', s).onclick = async () => {
                shut();
                await OC.mic();
                if (OC.ear.on) startRec();
              };
              $('[data-key]', s).onclick = () => {
                shut();
                startRec();
              };
            },
          );
        }
      }
      if (a === 'clear' && notes.length) {
        snap();
        notes.length = 0;
        sel = -1;
        draw();
      }
      if (a === 'paste') paste();
      if (a === 'save') save();
    }
    /* typing: the letter nearest the last note, so a tune stays where you're playing it */
    const PC = { A: 9, B: 11, C: 0, D: 2, E: 4, F: 5, G: 7 };
    OC.view = {
      title: 'Tune editor',
      fingers: false,
      close,
      place: () => !rec && !demo.length && draw(),
      hush: () => stopDemo(),
      help: [
        [['A', '…', 'G'], 'Add a note'],
        [['Shift', 'A'], 'Add its sharp'],
        [['←', '→'], 'Choose a note'],
        [['↑', '↓'], 'Move it up or down'],
        [['1', '…', '6'], 'Length, ½ to 4 beats'],
        [['.'], 'Rest'],
        [['Backspace'], 'Delete'],
        [['Space'], 'Hear it'],
        [['R'], 'Record'],
        [['V'], 'Paste or import'],
        [['Ctrl', 'Z'], 'Undo'],
        [['Enter'], 'Save'],
      ],
      combo(e) {
        if (/^z$/i.test(e.key)) return (act('undo'), 1);
        if (/^s$/i.test(e.key)) return (save(), 1);
      },
      key(e) {
        const L = /^Key([A-G])$/.exec(e.code);
        if (L && !e.repeat) {
          const pc = (PC[L[1]] + (e.shiftKey ? 1 : 0)) % 12,
            ls = notes.filter((n) => n.m != null),
            ref = sel >= 0 && notes[sel].m != null ? notes[sel].m : ls.length ? ls[ls.length - 1].m : 79,
            m = all.filter((x) => x % 12 === pc).sort((x, y) => Math.abs(x - ref) - Math.abs(y - ref))[0];
          if (!rec) OC.blow(m, 0, 0.35, 0.24);
          if (rec) onNote(m, 'key', performance.now() / 1000);
          else add(m, len);
          return 1;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          if (!notes.length) return 1;
          const d = e.key === 'ArrowRight' ? 1 : -1;
          sel = sel < 0 ? (d < 0 ? notes.length - 1 : 0) : sel + d;
          if (sel >= notes.length || sel < 0) sel = -1;
          if (sel >= 0 && notes[sel].m != null) OC.blow(notes[sel].m, 0, 0.3, 0.2);
          draw();
          return 1;
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
          return (act(e.key === 'ArrowUp' ? 'up' : 'down'), 1);
        if (e.key === 'Backspace' || e.key === 'Delete') return (act('del'), 1);
        if (e.repeat) return e.code === 'Space' ? 1 : 0;
        const n = /^Digit([1-6])$/.exec(e.code);
        if (n && !e.shiftKey) {
          len = LENS[n[1] - 1][0];
          if (sel >= 0) {
            snap();
            notes[sel].d = len;
          }
          draw();
          return 1;
        }
        if (e.key === '.') return (act('rest'), 1);
        if (e.code === 'Space') return (act('hear'), 1);
        if (e.shiftKey) return;
        if (e.code === 'KeyR') return (act('rec'), 1);
        if (e.code === 'KeyV') return (act('paste'), 1);
        if (e.key === 'Enter') return (save(), 1);
      },
    };
    draw();
    OC.maker = { v, notes, take, onNote, startRec, endRec, save, close };
  };
  /* Real-time notes to beats: find the beat length that explains the gaps best, then snap. */
  OC.quantize = (ev) => {
    const gaps = ev
      .slice(1)
      .map((e, i) => e.t - ev[i].t)
      .filter((g) => g > 0.08);
    if (!gaps.length) return { bpm: 90, notes: ev.map((e) => ({ m: e.m, d: 1 })) };
    const L = [0.5, 1, 1.5, 2, 3, 4];
    let best = null;
    for (let b = 0.3; b <= 1.1; b += 0.01) {
      let c = 0;
      for (const g of gaps) {
        const r = g / b;
        c += Math.min(
          ...L.map(
            (l) => Math.abs(Math.log2(r / l)) + (l === 1.5 || l === 3 ? 0.05 : 0) + (l === 0.5 ? 0.035 : 0),
          ),
        );
      }
      c = c / gaps.length + Math.abs(Math.log2(b / 0.6)) * 0.05;
      if (!best || c < best.c) best = { b, c };
    }
    const snap = (g) =>
        L.reduce(
          (a, l) => (Math.abs(Math.log2(g / best.b / l)) < Math.abs(Math.log2(g / best.b / a)) ? l : a),
          1,
        ),
      out = [];
    ev.forEach((e, i) => {
      const nx = ev[i + 1],
        g = nx ? nx.t - e.t : (e.e || e.t + best.b) - e.t;
      let d = snap(Math.max(0.12, g));
      if (nx && e.e && g > best.b * 1.8 && e.e - e.t < g * 0.5) {
        const s = snap(Math.max(0.12, e.e - e.t));
        if (s < d) {
          out.push({ m: e.m, d: s }, { m: null, d: d - s });
          return;
        }
      }
      out.push({ m: e.m, d });
    });
    return { bpm: Math.round(60 / best.b), notes: out };
  };
})();

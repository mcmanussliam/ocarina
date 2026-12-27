/* Shared pieces: icons, sheets, and one Input that treats the microphone and the on-screen pads alike. */
(function () {
  const OC = window.OC;
  const $ = (OC.$ = (s, r = document) => r.querySelector(s));
  OC.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  OC.esc = (s) =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  OC.el = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const P = {
    climb: '<path d="M3 20 9.5 8l4 7 2.5-4 5 9Z"/><path d="M9.5 8V3.5l4 1.6-4 1.6"/>',
    songs: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    oca: '<path d="M2.5 11.5c0-4 5-6 10-5.5 4.500.4 7.500 2.700 9 4.700.5 1-.2 2-1.500 2.500-3 1.200-6 2.300-9.500 2.300-4.500 0-8-1.300-8-4Z"/><path d="M8.500 15.300 9 19.500h2.500l.5-4"/><path d="M7 10.500h.01M10.500 9h.01M14 11.500h.01M17 10.800h.01"/>',
    find: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>',
    minus: '<path d="M6 12h12"/>',
    kbd: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M8 14h8"/>',
    pen: '<path d="M4 20l1-4L16.500 4.500l3 3L8 19Z"/>',
    list: '<path d="M8.500 6H20M8.500 12H20M8.500 18H20M4 6h.01M4 12h.01M4 18h.01"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    more: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    play: '<path d="M8 5.500v13l10.500-6.500Z" fill="currentColor"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
    ear: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
    hear: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>',
    loop: '<path d="M17 3l3 3-3 3"/><path d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H20M7 21l-3-3 3-3"/><path d="M20 13v1.500a3.500 3.500 0 0 1-3.500 3.500H4"/>',
    down2: '<path d="M12 5v13M6.500 12.500 12 18l5.500-5.500"/>',
    check: '<path d="M5 12.500 10 17.500 19.500 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
    hand: '<path d="M8 13V5.500a1.500 1.500 0 0 1 3 0V11m0-6.500a1.500 1.500 0 0 1 3 0V11m0-5a1.500 1.500 0 0 1 3 0v8.500c0 4-2.500 6.500-6 6.500-3 0-4.500-1.500-6-4l-2-3.500c-.8-1.500 1-2.500 2-1.500L8 14"/>',
    trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>',
    undo: '<path d="M8 5 4 9l4 4"/><path d="M4 9h10a5.500 5.500 0 0 1 0 11h-3"/>',
    up: '<path d="M6 14l6-6 6 6"/>',
    down: '<path d="M6 10l6 6 6-6"/>',
    rec: '<circle cx="12" cy="12" r="6" fill="currentColor"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h6"/>',
    grid: '<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="2"/>',
  };
  OC.i = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
  /* How far a song has got: 0 to 3. */
  OC.level = (id) => {
    const b = OC.store.s.fe[id] || 0;
    return b & 4 ? 3 : b & 2 ? 2 : b & 1 ? 1 : 0;
  };
  OC.LEVEL = ['', 'Learned', 'In time', 'From memory'];
  OC.haptics = () => OC.haptic && OC.haptic();

  OC.toast = (t, ms = 2600) => {
    OC.$$('.toast').forEach((x) => x.remove());
    const e = OC.el('<div class="toast" role="status"></div>');
    e.textContent = t;
    $('#app').append(e);
    setTimeout(() => e.remove(), ms);
  };
  /* A dialog: the page behind goes inert, Escape closes it, and focus goes back where it was. */
  OC.sheet = (html, bind, big) => {
    const e = OC.el(
        `<div class="shade"><div class="sheet${big ? ' big' : ''}" role="dialog" aria-modal="true" tabindex="-1">${html}<button class="ib x" data-close aria-label="Close">${OC.i('close')}</button></div></div>`,
      ),
      old = document.activeElement,
      back = OC.$$('#main,.bar'),
      sh = $('.sheet', e),
      h = $('h2', sh);
    if (h) {
      h.id = 'dlg';
      sh.setAttribute('aria-labelledby', 'dlg');
    }
    const close = () => {
      if (!e.isConnected) return;
      e.remove();
      if (!$('.shade')) back.forEach((x) => (x.inert = false));
      document.removeEventListener('keydown', k, true);
      if (old && old.isConnected && old !== document.body) old.focus({ preventScroll: true });
      if (close.after) close.after();
    };
    const k = (ev) => {
      if (e !== OC.$$('.shade').pop()) return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        return close();
      }
      if (ev.key === 'Tab') {
        const f = OC.$$('button,input,textarea,a[href]', sh).filter((x) => x.offsetParent && !x.disabled),
          a = f[0],
          z = f[f.length - 1];
        if (ev.shiftKey && (document.activeElement === a || document.activeElement === sh)) {
          ev.preventDefault();
          z.focus();
        } else if (!ev.shiftKey && document.activeElement === z) {
          ev.preventDefault();
          a.focus();
        }
      }
    };
    e.addEventListener('click', (ev) => {
      if (ev.target === e || ev.target.closest('[data-close]')) close();
    });
    document.addEventListener('keydown', k, true);
    $('#app').append(e);
    back.forEach((x) => (x.inert = true));
    if (bind) bind(sh, close);
    const f = $('input:not([type=file]):not([type=range]),textarea,.btn', sh);
    (f && !matchMedia('(pointer: coarse)').matches ? f : sh).focus({ preventScroll: true });
    return close;
  };
  OC.earToggle = async () => {
    if (OC.ear.on) {
      OC.ear.stop();
      return false;
    }
    const ok = await OC.ear.start();
    if (!ok)
      OC.sheet(
        `<h2>The microphone isn’t available</h2><p>${OC.ear.state === 'none' ? 'I couldn’t find a microphone on this device. Plug one in, or use your phone.' : 'This browser is blocking it. Open the site settings from the address bar, allow the microphone, then try again.'}</p><button class="btn wide" data-close>Play without it</button>`,
      );
    else if (OC.store.s.cal == null && !OC.earTold) {
      OC.earTold = 1;
      OC.toast('Listening. To match the app to your ocarina, open Settings.', 3800);
    }
    return ok;
  };
  /* Every microphone button goes through here, so the header and the page stay in step. */
  OC.mic = async () => {
    const w = OC.view;
    if (w && w.hush) w.hush();
    await OC.earToggle();
    OC.awake(OC.ear.on);
    OC.micMark();
    if (OC.view && OC.view.mic) OC.view.mic();
  };
  OC.micMark = () =>
    OC.$$('[data-a=ear]').forEach((b) => {
      b.classList.toggle('hot', OC.ear.on);
      b.setAttribute('aria-pressed', OC.ear.on);
      const l = $('.l', b);
      if (l) l.textContent = OC.ear.on ? 'Listening' : 'Listen';
    });

  /* near(): the note we expect, used to ignore octave differences until the ocarina is matched. */
  OC.Input = class {
    constructor(o) {
      this.o = o;
      this.pads = new Map();
      this.pad = null;
      this.earNote = null;
      this.tr = new OC.Tracker((e) => {
        if (e.type === 'on') {
          this.earNote = e.m;
          o.on(e.m, 'ear', e.t);
        } else {
          this.earNote = null;
          if (o.off) o.off(e.m, 'ear', e.t);
        }
      });
      this.sub = (f) => {
        if (this.muted || !f) {
          if (this.earNote != null) (this.tr.reset(), (this.earNote = null));
          if (o.live) o.live(null);
          return;
        }
        const I = OC.INST[OC.store.s.inst || '12'],
          x = this.fold(f.m, I);
        const m = x != null && x > I.lo - 7 && x < I.hi + 7 ? x : null;
        if (OC.model) OC.model.breath(m == null ? 0 : f.rms);
        this.tr.push(m, f.rms, f.t);
        if (this.earNote != null && m != null && Math.round(m) === this.earNote) this.raw = f.m;
        if (o.live) o.live(m, f);
      };
      OC.ear.subs.add(this.sub);
    }
    /* Heard pitch to fingering. Until the ocarina is matched, lock on to whichever octave it plays in,
       and only reconsider when a new note starts: never in the middle of one that is still sounding. */
    fold(h, I) {
      if (h == null) return null;
      const cal = OC.store.s.cal;
      if (cal != null) return h - cal;
      if (!(this.earNote != null && Math.abs(h - this.raw) < 0.7)) {
        const t = this.o.near ? this.o.near() : null,
          x = this.oct == null ? null : h - 12 * this.oct;
        if (t != null) {
          const off = x == null ? 0 : x - t;
          if (x == null || (Math.abs(off) > 6 && Math.abs(OC.mod(off + 6, 12) - 6) < 0.5))
            this.oct = Math.round((h - t) / 12);
        } else if (x == null || x > I.hi + 0.6 || x < I.lo - 0.6) {
          let k = 0;
          while (h - 12 * k > I.hi + 0.6) k++;
          while (h - 12 * k < I.lo - 0.6) k--;
          this.oct = k;
        }
      }
      return h - 12 * this.oct;
    }
    mute(v) {
      this.muted = v;
      this.tr.reset();
      this.earNote = null;
    }
    get playing() {
      return this.pad != null ? this.pad : this.earNote;
    }
    padOn(m, silent) {
      this.padOff();
      this.pad = m;
      if (!silent) {
        this.voice = OC.blow(m, 0, 0);
        OC.ear.mute = performance.now() / 1000 + 0.25;
      }
      this.o.on(m, 'pad', performance.now() / 1000);
    }
    padOff() {
      if (this.pad == null) return;
      const m = this.pad;
      this.pad = null;
      if (this.voice) this.voice.off();
      this.voice = null;
      if (this.o.off) this.o.off(m, 'pad', performance.now() / 1000);
    }
    dispose() {
      OC.ear.subs.delete(this.sub);
      this.padOff();
    }
  };
  let lock;
  OC.awake = async (on) => {
    try {
      if (on) lock = await navigator.wakeLock.request('screen');
      else if (lock) {
        lock.release();
        lock = null;
      }
    } catch (e) {}
  };
})();

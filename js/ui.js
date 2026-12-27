/* Shared pieces: dialogs, messages, and one Input that treats the microphone and the on-screen pads alike. */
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
  OC.sheet = (html, bind) => {
    const e = OC.el(
        `<div class="shade"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}<button class="a" data-close>Close</button></div></div>`,
      ),
      old = document.activeElement,
      back = OC.$$('#main,nav'),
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
    const f = $('input:not([type=file]):not([type=range]),textarea,.a', sh);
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
        `<h2>The microphone isn’t available</h2><p>${OC.ear.state === 'none' ? 'I couldn’t find a microphone on this device. Plug one in, or use your phone.' : 'This browser is blocking it. Open the site settings from the address bar, allow the microphone, then try again.'}</p>`,
      );
    else if (OC.store.s.cal == null && !OC.earTold && !$('.free')) {
      OC.earTold = 1;
      OC.toast('Listening. If it mishears you, tap Match my ocarina on the Play page.', 3800);
    }
    return ok;
  };
  /* Every microphone button goes through here, so the page stays in step. */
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
      b.setAttribute('aria-pressed', OC.ear.on);
      b.textContent = OC.ear.on ? 'Stop listening' : 'Listen';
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

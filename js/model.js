/* The stage: one 3D ocarina that lives behind the whole app. Views ask it to move, turn and react.
   Touch the ocarina to play it; drag the space around it to look at it from anywhere. */
import * as THREE from './lib/three.module.min.js';
const OC = window.OC,
  V3 = THREE.Vector3,
  TAU = Math.PI * 2,
  RAD = Math.PI / 180;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = (x = 0, k = 34, c = 9.5) => ({ x, v: 0, t: x, k, c });
const step = (o, dt) => {
  o.v += ((o.t - o.x) * o.k - o.v * o.c) * dt;
  o.x += o.v * dt;
};
const box = document.getElementById('stage'),
  tagBox = document.getElementById('tags');

let gl;
try {
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch (e) {
  gl = null;
}
if (gl) {
  gl.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  gl.toneMapping = THREE.NoToneMapping;
  const cv = gl.domElement;
  cv.setAttribute('role', 'img');
  box.append(cv);
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(22, 1, 0.5, 80),
    turn = new THREE.Group(),
    air = new THREE.Group(),
    body = new THREE.Group();
  scene.add(turn);
  turn.add(air);
  air.add(body);
  body.rotation.x = -Math.PI / 2; /* holes face up */
  /* soft daylight studio */
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.3, 0.3, 0.31);
  const panel = (w, h, x, y, z, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(7, 5, -3, 7, -2, 3.4);
  panel(3, 5, -7, 2.5, 3, 1.3);
  panel(3, 5, 7, 2, -2, 1.0);
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(room, 0.08).texture;
  scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(-3, 7, 2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(5, 3, 4);
  scene.add(fill);
  /* deep blue ceramic glaze: cloudy where it pooled, paler where it thinned around the holes, under a clear glossy coat */
  const lift = { value: 1.45 };
  const glaze = (holes) => {
    const m = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.55,
        specularIntensity: 0.3,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
        vertexColors: !!holes,
      }),
      h = Array.from(
        { length: 12 },
        (_, i) => new THREE.Vector4(...((holes && holes[i]) || [99, 99, 99, 0.1])),
      );
    m.onBeforeCompile = (s) => {
      s.uniforms.uH = { value: h };
      s.uniforms.uL = lift;
      s.vertexShader =
        'varying vec3 vP;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
      s.fragmentShader =
        `varying vec3 vP; uniform vec4 uH[12]; uniform float uL;
        float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
        ` +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
        { vec3 q = vP + 7.; float a = n3(q * 1.7) * .55 + n3(q * 4.1) * .3 + n3(q * 10.) * .15, sp = smoothstep(.66, .86, n3(q * 21.)) * .22, rim = 0.;
          for (int i = 0; i < 12; i++) { float d = distance(vP, uH[i].xyz) / uH[i].w; rim = max(rim, smoothstep(1.62, 1.04, d)); }
          vec3 c = mix(vec3(.006, .028, .135), vec3(.018, .125, .42), smoothstep(.28, .72, a) * .85 + sp); c = mix(c, vec3(.07, .33, .68), rim * (.45 + .4 * a)); diffuseColor.rgb *= c * uL; }`,
          )
          .replace(
            '#include <opaque_fragment>',
            (holes ? 'outgoingLight *= vColor;\n' : '') + '#include <opaque_fragment>',
          );
    };
    m.customProgramCacheKey = () => 'glaze' + !!holes;
    return m;
  };
  const plain = glaze(null),
    dark = new THREE.MeshBasicMaterial({ color: 0x03060d });
  const white = new THREE.MeshStandardMaterial({
    color: 0xf4f4f2,
    roughness: 0.55,
    emissive: 0xffffff,
    emissiveIntensity: 0.12,
  });
  /* the mat it floats above, and its shadow */
  const tex = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const matTex = (bg, dot) =>
    tex(1024, 1024, (g, w) => {
      const c = w / 2;
      g.fillStyle = bg;
      g.beginPath();
      g.arc(c, c, c - 4, 0, 7);
      g.fill();
      g.fillStyle = dot;
      for (let x = -8; x < 9; x++)
        for (let y = -8; y < 9; y++)
          if (Math.hypot(x, y) < 7.6) {
            g.beginPath();
            g.arc(c + x * 58, c + y * 58, 2.6, 0, 7);
            g.fill();
          }
    });
  const disc = matTex('#1b1d1b', '#3d423d');
  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.MeshBasicMaterial({ map: disc, transparent: true, depthWrite: false }),
  );
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = -1.05;
  mat.renderOrder = -2;
  turn.add(mat);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.5),
    new THREE.MeshBasicMaterial({
      map: tex(256, 256, (g, w) => {
        const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        r.addColorStop(0, 'rgba(0,0,0,.62)');
        r.addColorStop(0.35, 'rgba(0,0,0,.40)');
        r.addColorStop(0.7, 'rgba(0,0,0,.09)');
        r.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, w, w);
      }),
      transparent: true,
      depthWrite: false,
    }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = -1.04;
  blob.renderOrder = -1;
  turn.add(blob);

  const dome = (half) => {
    const d = new THREE.SphereGeometry(
      1,
      40,
      14,
      half ? -Math.PI / 2 : 0,
      half ? Math.PI : TAU,
      0,
      Math.PI / 2,
    );
    d.rotateX(Math.PI / 2);
    return new THREE.Mesh(d, white);
  };
  const cache = {};
  function build(t) {
    if (cache[t]) return cache[t];
    const src = OC.MESH[t],
      s = atob(src.b),
      u8 = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    const dv = new DataView(u8.buffer),
      nv = dv.getUint32(0, true),
      nf = dv.getUint32(4, true);
    let p = 8;
    const q = new Int16Array(u8.buffer.slice(p, p + nv * 6));
    p += nv * 6;
    const n = new Int8Array(u8.buffer.slice(p, p + nv * 4));
    p += nv * 4;
    const ix = new Uint16Array(u8.buffer.slice(p, p + nf * 6));
    const pos = new Float32Array(nv * 3),
      nor = new Float32Array(nv * 3),
      col = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++)
      for (let k = 0; k < 3; k++) {
        pos[i * 3 + k] = (q[i * 3 + k] / 32767) * 2.2;
        nor[i * 3 + k] = n[i * 4 + k] / 127;
        col[i * 3 + k] = Math.pow(n[i * 4 + 3] / 127, 2.2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.computeVertexNormals(); /* smoother than the packed ones, which show in the gloss */
    const grp = new THREE.Group(),
      mesh = new THREE.Mesh(g, glaze(Object.values(src.h).map((h) => h.slice(0, 4))));
    grp.add(mesh);
    const holes = {};
    const make = (id, at, N, r, parent) => {
      const h = new THREE.Group();
      h.position.copy(at);
      h.quaternion.setFromUnitVectors(new V3(0, 0, 1), N);
      const pad = new THREE.Group(),
        full = dome(false),
        hf = dome(true);
      pad.add(full, hf);
      hf.visible = false;
      h.add(pad);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.88, 1, 56),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false }),
      );
      ring.position.z = 0.02;
      h.add(ring);
      parent.add(h);
      return { pad, full, hf, ring, r };
    };
    for (const id in src.h) {
      const [x, y, z, r, nx, ny, nz] = src.h[id],
        P = new V3(x, y, z),
        N = new V3(nx, ny, nz),
        th = id[1] === 'T',
        o = {
          id,
          s: S(0, 420, 24),
          want: false,
          a: 9,
          parts: [make(id, P, N, r, grp)],
          p: P,
          n: N,
          up: P,
          un: N,
        };
      if (th) {
        /* thumbs are underneath, so each also has a small puck floating beside the mouthpiece */
        const L = id === 'LT',
          c = new THREE.Group(),
          cx = L ? -1.42 : 0.86;
        c.position.set(cx, -1.02, 0.05);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.16, 56), plain);
        cyl.rotation.x = Math.PI / 2;
        const top = new THREE.Mesh(new THREE.CircleGeometry(0.185, 48), dark);
        top.position.z = 0.082;
        c.add(cyl, top);
        grp.add(c);
        o.parts.push(make(id, new V3(0, 0, 0.075), new V3(0, 0, 1), 0.172, c));
        o.puck = c;
        o.p = new V3(cx, -1.02, 0.13);
        o.n = new V3(0, 0, 1);
        o.py = -1.02;
      }
      holes[id] = o;
    }
    return (cache[t] = { grp, mesh, holes });
  }
  /* sound rings on the floor, and discs that pop out when something goes well */
  const waves = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.988, 1, 128),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = -1.03;
    m.a = 9;
    turn.add(m);
    return m;
  });
  const discG = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 28),
    discs = Array.from({ length: 22 }, (_, i) => {
      const m = new THREE.Mesh(discG, i % 3 ? white : plain);
      m.visible = false;
      m.v = new V3();
      m.w = new V3();
      turn.add(m);
      return m;
    });

  const M = { inst: null, cur: null, holes: {} };
  let raf = 0,
    last = 0,
    W = 1,
    H = 1,
    awakeT = 0,
    opt = {},
    T = 0;
  /* the pose: camera height, turn, flip, width on screen, place on screen, float */
  const P = { e: S(38), y: S(-0.5), f: S(0), w: S(0.86), cx: S(0.5), cy: S(0.4), mat: S(1), bob: S(1) },
    kick = { x: S(0, 210, 13), y: S(0, 170, 11), r: S(0, 120, 9), s: S(1, 240, 15) };
  const orbit = { y: 0, e: 0, v: 0, held: false };
  let base = {};
  /* on a slow phone: fewer pixels first, then half the frames while it's listening */
  let slow = 16,
    lag = 0,
    q = 2,
    skip = false;
  function wake() {
    awakeT = 0;
    if (!raf && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function size() {
    const r = box.getBoundingClientRect();
    if (!r.width) return;
    W = r.width;
    H = r.height;
    gl.setSize(W, H, false);
    wake();
  }
  new ResizeObserver(size).observe(box);
  function place() {
    const tn = Math.tan((cam.fov * RAD) / 2),
      asp = W / H;
    cam.aspect = asp;
    const hw = 1.98,
      dist = hw / (Math.min(P.w.x, (1.05 * (P.w.max || 9)) / asp) * tn * asp),
      e = Math.max(4, Math.min(89, P.e.x + orbit.e)) * RAD;
    cam.position.set(0, Math.sin(e) * dist, Math.cos(e) * dist);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 0, 0);
    cam.setViewOffset(W, H, (0.5 - P.cx.x) * W, (0.5 - P.cy.x) * H, W, H);
    cam.updateProjectionMatrix();
    turn.rotation.y = P.y.x + orbit.y;
    const b = still ? 0 : P.bob.x;
    air.position.set(
      kick.x.x,
      0.09 * b * Math.sin(T * 1.15) +
        kick.y.x +
        Math.sin(Math.min(1, Math.abs(Math.sin(P.f.x / 2))) * Math.PI) * 0.5,
      0,
    );
    air.rotation.set(
      0.035 * b * Math.sin(T * 0.83),
      0,
      P.f.x + 0.035 * b * Math.sin(T * 0.71 + 1) + kick.r.x,
      'XYZ',
    );
    air.scale.setScalar(kick.s.x);
    mat.scale.setScalar(0.9 + 0.1 * P.mat.x);
    mat.material.opacity = Math.max(0, Math.min(1, P.mat.x));
    mat.visible = P.mat.x > 0.02;
    const hgt = Math.max(0, air.position.y);
    blob.material.opacity = Math.max(0, (0.72 - hgt * 0.5) * (0.35 + 0.65 * Math.min(1, P.mat.x + 0.3)));
    blob.scale.setScalar(1 + hgt * 0.22);
  }
  function tick(now) {
    raf = 0;
    const gap = now - last;
    if (gap < 200) {
      slow = slow * 0.94 + gap * 0.06;
      if (slow > 30 && ++lag > 45 && q > 0) {
        lag = 0;
        slow = 16;
        q--;
        gl.setPixelRatio(q ? Math.min(1.5, devicePixelRatio || 1) : 1);
        size();
      }
    }
    if (q === 0 && OC.ear.on && (skip = !skip)) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(q ? 0.034 : 0.05, (now - last) / 1000);
    last = now;
    T += dt;
    awakeT += dt;
    for (const k in P) step(P[k], dt);
    for (const k in kick) step(kick[k], dt);
    if (!orbit.held) {
      orbit.y += orbit.v * dt;
      orbit.v *= Math.exp(-dt * 1.5);
      if (Math.abs(orbit.v) < 1.1) {
        const near = Math.round(orbit.y / TAU) * TAU;
        orbit.v += (near - orbit.y) * 9 * dt - orbit.v * 1.6 * dt;
      }
      orbit.e += -orbit.e * Math.min(1, dt * 2.6);
    }
    if (M.cur)
      for (const id in M.cur.holes) {
        const h = M.cur.holes[id];
        step(h.s, dt);
        const k = Math.max(0.001, h.s.x);
        if (h.want) h.a = (h.a + dt * 0.85) % 1;
        else if (h.a < 1) h.a += dt * 1.9;
        const e = 1 - Math.pow(1 - Math.min(1, h.a), 3);
        for (const q of h.parts) {
          q.pad.scale.set(q.r * 1.05 * Math.min(1.12, k), q.r * 1.05 * Math.min(1.12, k), q.r * 0.36 * k);
          q.pad.visible = k > 0.02;
          q.ring.scale.setScalar(q.r * (1.08 + e * 0.95));
          q.ring.material.opacity = h.a < 1 ? 1 - e : 0;
        }
        if (h.puck) {
          h.puck.visible = P.f.x < 1.6;
          h.puck.position.y = h.py + (still ? 0 : 0.035 * Math.sin(T * 1.4 + (id === 'LT' ? 0 : 1.9)));
          h.puck.position.z = 0.05 + (still ? 0 : 0.05 * Math.sin(T * 1.05 + (id === 'LT' ? 1 : 3)));
        }
      }
    for (const w of waves)
      if (w.a < 1) {
        w.a += dt * 0.85;
        const e = 1 - Math.pow(1 - Math.min(1, w.a), 2);
        w.scale.setScalar(1.2 + e * 1.5);
        w.material.opacity = Math.pow(1 - w.a, 1.6) * 0.45;
      } else w.material.opacity = 0;
    for (const d of discs)
      if (d.visible) {
        d.v.y -= 7.5 * dt;
        d.position.addScaledVector(d.v, dt);
        d.rotation.x += d.w.x * dt;
        d.rotation.z += d.w.z * dt;
        if (d.position.y < -1 && d.v.y < 0) {
          d.position.y = -1;
          d.v.y *= -0.42;
          d.v.x *= 0.7;
          d.v.z *= 0.7;
          d.w.multiplyScalar(0.6);
        }
        d.life -= dt;
        const q = Math.min(1, d.life * 2.5);
        d.scale.setScalar(Math.max(0.001, q));
        if (d.life <= 0) d.visible = false;
      }
    if (scrollY > H + 40 && cv.getBoundingClientRect().bottom < 0)
      return; /* scrolled out of sight on a phone */
    place();
    gl.render(scene, cam);
    tags();
    caps();
    if (M.onframe) M.onframe(dt);
    /* it floats while you're using it, then rests to save the battery */
    if (still ? awakeT < 2.5 : awakeT < 40) raf = requestAnimationFrame(tick);
  }
  const M4 = new V3(),
    N4 = new V3();
  const proj = (h) => {
    const over = h.puck && P.f.x > 1.6;
    if (h.puck && !over) h.p.copy(h.puck.position).z += 0.08;
    M4.copy(over ? h.up : h.p).applyMatrix4(M.cur.grp.matrixWorld);
    N4.copy(over ? h.un : h.n).transformDirection(M.cur.grp.matrixWorld);
    const f = N4.dot(cam.position.clone().sub(M4).normalize());
    M4.project(cam);
    return { x: (M4.x * 0.5 + 0.5) * W, y: (-M4.y * 0.5 + 0.5) * H, f };
  };
  let T_ = [];
  function tags() {
    const put = [],
      at = T_.map((t) => proj(M.cur.holes[t.id])),
      mid = at.reduce((a, p) => a + p.x, 0) / (at.length || 1),
      px = (P.w.x * W) / 3.96,
      tight = T_.length > 2 && px < 120;
    for (let i = 0; i < T_.length; i++) {
      const t = T_[i],
        p = at[i],
        d = t.below ? 1 : -1,
        hw = t.w / 2 + 3;
      let x = Math.max(hw + 6, Math.min(W - hw - 6, p.x + (tight ? (p.x - mid) * 0.75 : 0))),
        y = p.y + Math.max(34, px * 0.16 + 20) * d;
      for (let n = 0; n < 5; n++)
        if (put.some((o) => Math.abs(o.x - x) < o.hw + hw && Math.abs(o.y - y) < 27)) y += 27 * d;
        else break;
      put.push({ x, y, hw });
      t.y = t.y === undefined ? y : t.y + (y - t.y) * 0.25;
      t.el.style.transform = `translate(${x.toFixed(1)}px,${t.y.toFixed(1)}px) translate(-50%,-50%)`;
      t.el.style.opacity = p.f > 0.15 ? 1 : 0;
    }
  }
  /* keyboard letters on the holes */
  let C_ = [];
  const caps = () => {
    for (const c of C_) {
      const p = proj(M.cur.holes[c.id]),
        sm = c.id[1] === 's';
      c.el.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - (sm ? 15 : 0)).toFixed(1)}px) translate(-50%,-50%)`;
      c.el.style.opacity = p.f > 0.15 ? 1 : 0;
      c.el.classList.toggle('on', !!M.holes[c.id]);
    }
  };
  M.caps = (ids) => {
    C_.forEach((c) => c.el.remove());
    C_ = (ids || [])
      .filter((id) => M.cur && M.cur.holes[id])
      .map((id) => {
        const el = document.createElement('span');
        el.className = 'cap2' + (id[1] === 's' ? ' sm' : '');
        el.setAttribute('aria-hidden', 'true');
        el.textContent = OC.keyOf[id];
        tagBox.append(el);
        return { id, el };
      });
    wake();
  };
  /* small words that stay beside a hole */
  M.tags = (list) => {
    T_.forEach((t) => t.el.remove());
    T_ = (list || [])
      .filter((t) => M.cur && M.cur.holes[t.id])
      .map((t) => {
        const el = document.createElement('span');
        el.className = 'tag' + (t.plain ? ' plain' : '');
        el.textContent = t.text;
        tagBox.append(el);
        return { ...t, el, w: el.offsetWidth };
      });
    wake();
  };

  M.use = (inst) => {
    if (M.inst === inst) return;
    if (M.cur) body.remove(M.cur.grp);
    M.inst = inst;
    M.cur = build(inst);
    body.add(M.cur.grp);
    for (const id in M.cur.holes) {
      const h = M.cur.holes[id];
      h.s.x = h.s.t = 0;
      h.want = false;
    }
    M.holes = {};
    wake();
  };
  M.pose = (p, o) => {
    base = { e: 38, y: -0.5, f: 0, w: 0.86, cx: 0.5, cy: 0.4, mat: 1, bob: 1, ...p };
    for (const k in base) if (P[k]) P[k].t = base[k];
    if (o) {
      opt = o;
      M.tags([]);
      M.want([]);
      M.caps([]);
    }
    wake();
  };
  M.set = (holes, moved) => {
    M.holes = { ...(holes || {}) };
    if (!M.cur) return;
    const mv = moved ? [...moved.lift, ...moved.press, ...moved.half] : [];
    for (const id in M.cur.holes) {
      const h = M.cur.holes[id],
        v = M.holes[id] || 0;
      h.s.t = v ? 1 : 0;
      if (v)
        h.parts.forEach((q) => {
          q.full.visible = v === 1;
          q.hf.visible = v !== 1;
        });
      if (mv.includes(id)) h.a = 0;
      if (still) {
        h.s.x = h.s.t;
        h.s.v = 0;
      }
    }
    cv.setAttribute(
      'aria-label',
      'Ocarina, ' +
        (Object.keys(M.holes).length
          ? 'fingers down: ' + OC.fingers(Object.keys(M.holes).filter((k) => k[1] !== 's'))
          : 'all fingers up'),
    );
    wake();
  };
  M.want = (ids) => {
    if (M.cur)
      for (const id in M.cur.holes) {
        const h = M.cur.holes[id],
          w = ids.includes(id);
        if (w && !h.want) h.a = 0;
        h.want = w;
      }
    wake();
  };
  M.sound = () => {
    if (still) return;
    const w = waves.reduce((a, b) => (a.a > b.a ? a : b));
    w.a = 0;
    kick.s.v += 0.5;
    kick.y.v += 0.55;
    wake();
  };
  M.good = () => {
    if (still) return;
    kick.y.v += 2.2;
    wake();
  };
  M.bad = () => {
    if (still) return;
    kick.x.v += 3.4;
    kick.r.v += 1.6;
    wake();
  };
  M.lean = (d) => {
    if (still) return;
    kick.r.v += d;
    wake();
  };
  M.spin = (n = 1) => {
    if (still) return;
    orbit.v = 0;
    orbit.y -= TAU * n;
    kick.y.v += 2.4;
    wake();
  };
  M.breath = (r) => {
    if (still) return;
    kick.s.t = 1 + Math.min(0.06, r * 0.4);
    if (r > 0.01) awakeT = 0;
  };
  M.pop = () => {
    if (still || !M.cur) return;
    const hs = Object.values(M.cur.holes).filter((h) => !h.puck);
    discs.forEach((d, i) => {
      const h = hs[i % hs.length];
      d.position.copy(h.up).applyAxisAngle(new V3(1, 0, 0), -Math.PI / 2);
      d.v.set(
        (Math.random() - 0.5) * 3.2 + d.position.x * 0.5,
        4 + Math.random() * 2.6,
        (Math.random() - 0.5) * 3,
      );
      d.w.set((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 16);
      d.life = 1.7 + Math.random() * 0.7;
      d.visible = true;
    });
    kick.y.v += 2;
    wake();
  };

  /* ---- touch ---- */
  const ray = new THREE.Raycaster(),
    flat = new THREE.Plane(new V3(0, 1, 0), 0),
    touches = new Map();
  const local = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const aim = (p) => ray.setFromCamera({ x: (p.x / W) * 2 - 1, y: -(p.y / H) * 2 + 1 }, cam);
  const holeAt = (p, max = 27) => {
    let b = null,
      bd = max;
    for (const id in M.cur.holes) {
      const h = M.cur.holes[id];
      const q = proj(h);
      if (q.f < 0.1) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y) + (id[1] === 's' ? 9 : 0);
      if (d < bd) {
        bd = d;
        b = id;
      }
    }
    return b;
  };
  const onBody = (p) => {
    aim(p);
    return ray.intersectObject(M.cur.mesh, false).length > 0;
  };
  const along = (p) => {
    aim(p);
    const v = new V3();
    if (!ray.ray.intersectPlane(flat, v)) return 0.5;
    body.worldToLocal(v);
    return Math.max(0, Math.min(1, (v.x + 1.6) / 3.2));
  };
  cv.addEventListener('pointerdown', (e) => {
    if (!M.cur) return;
    const p = local(e),
      hole = holeAt(p),
      on = hole || onBody(p);
    const t = {
      id: e.pointerId,
      p,
      x0: p.x,
      y0: p.y,
      at: performance.now(),
      hole,
      kind: on ? 'touch' : 'orbit',
      moved: false,
      seen: new Set(),
    };
    touches.set(e.pointerId, t);
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (x) {}
    if (t.kind === 'orbit') {
      orbit.held = true;
      orbit.v = 0;
    } else {
      kick.s.v -= 0.5;
      if (opt.press) {
        t.timer = setTimeout(
          () => {
            if (!t.moved && touches.has(t.id)) {
              t.press = true;
              opt.press(along(t.p), false);
            }
          },
          hole ? 190 : 0,
        );
      }
    }
    wake();
  });
  cv.addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t) {
      if (e.pointerType === 'mouse' && M.cur) {
        const p = local(e);
        cv.style.cursor = holeAt(p) || onBody(p) ? 'pointer' : 'grab';
      }
      return;
    }
    const p = local(e),
      dx = p.x - t.p.x,
      dy = p.y - t.p.y;
    if (!t.moved && Math.hypot(p.x - t.x0, p.y - t.y0) < 8) return;
    const now = performance.now();
    if (t.kind === 'orbit') {
      orbit.y += dx * 0.0115;
      orbit.e = Math.max(-34, Math.min(50, orbit.e + dy * 0.3));
      t.vx = 0.6 * (t.vx || 0) + (0.4 * dx * 0.0115) / Math.max(0.004, (now - (t.mt || t.at)) / 1000);
      if (opt.spun) opt.spun();
    } else if (opt.press) {
      t.press = true;
      opt.press(along(p), true);
    } else if (opt.hole) {
      const h = holeAt(p, 22);
      if (!t.moved && t.hole) {
        t.seen.add(t.hole);
        opt.hole(t.hole);
      }
      if (h && !t.seen.has(h)) {
        t.seen.add(h);
        opt.hole(h, true);
      }
    }
    t.moved = true;
    t.mt = now;
    t.p = p;
    wake();
  });
  const up = (e, cancel) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    touches.delete(e.pointerId);
    clearTimeout(t.timer);
    if (t.kind === 'orbit') {
      orbit.held = [...touches.values()].some((q) => q.kind === 'orbit');
      orbit.v = t.moved && performance.now() - t.mt < 90 ? Math.max(-18, Math.min(18, t.vx || 0)) : 0;
      if (!t.moved && opt.miss) opt.miss();
    } else {
      if (t.press && opt.release) opt.release();
      if (!t.moved && !t.press && !cancel) {
        if (t.hole && opt.hole) opt.hole(t.hole);
        else if (opt.body) opt.body();
      }
    }
    wake();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', (e) => up(e, true));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) wake();
  });
  document.addEventListener('pointerdown', wake, true);
  M.at = (id) => {
    scene.updateMatrixWorld(true);
    const p = proj(M.cur.holes[id]),
      r = cv.getBoundingClientRect();
    return { x: r.left + p.x, y: r.top + p.y, f: p.f };
  };
  M.settled = () =>
    Math.abs(P.e.x - P.e.t) < 0.6 &&
    Math.abs(P.cx.x - P.cx.t) < 0.004 &&
    Math.abs(P.cy.x - P.cy.t) < 0.004 &&
    Math.abs(P.w.x - P.w.t) < 0.006 &&
    Math.abs(P.y.x - P.y.t) < 0.02 &&
    Math.abs(orbit.y - Math.round(orbit.y / TAU) * TAU) < 0.03 &&
    Math.abs(P.f.x - P.f.t) < 0.03;
  M.orbit = orbit;
  M.wake = wake;
  size();
  OC.model = M;
}
OC.modelReady && OC.modelReady();

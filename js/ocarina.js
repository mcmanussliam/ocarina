/* The 3D ocarina. One canvas sits behind the whole page, and the ocarina floats wherever the current
   page's .slot is. Tap its holes, press its body to blow, or drag the space around it to turn it. */
import { createRenderer, GLAZE, WHITE, FLAT } from './gl.js';
import { describe } from './fingering.js';

/* id: position, radius and the direction the hole faces */
const HOLES = {
  L4: [-1.4, 0.1, 0.3633, 0.135, -0.321, -0.0911, 0.9427],
  L3: [-1.02, 0.36, 0.4435, 0.15, -0.1524, 0.1463, 0.9774],
  L2: [-0.59, 0.53, 0.4467, 0.158, -0.0416, 0.2916, 0.9556],
  L1: [-0.13, 0.58, 0.4285, 0.168, 0.0432, 0.3536, 0.9344],
  R1: [0.18, -0.04, 0.4821, 0.168, 0.0685, -0.1175, 0.9907],
  R2: [0.6, 0.08, 0.449, 0.158, 0.1282, -0.0245, 0.9914],
  R3: [1.01, 0.15, 0.3829, 0.145, 0.1904, 0.0358, 0.9811],
  R4: [1.4, 0.16, 0.2901, 0.13, 0.2784, 0.0489, 0.9592],
  Ls: [-0.72, 0.12, 0.492, 0.066, -0.0821, -0.028, 0.9962],
  Rs: [0.46, 0.45, 0.4198, 0.066, 0.1206, 0.2759, 0.9536],
  LT: [-0.88, 0.02, -0.4683, 0.16, -0.1263, -0.1117, -0.9857],
  RT: [0.42, 0.02, -0.467, 0.16, 0.1029, -0.0713, -0.9921],
};
/* Thumb holes are underneath, so each also gets a puck beside the mouthpiece. */
const PUCKS = { LT: -1.42, RT: 0.86 };
const TURN = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.getElementById('stage');
const labels = document.getElementById('labels');
const canvas = stage.appendChild(document.createElement('canvas'));
canvas.setAttribute('role', 'img');

/* ---- shapes ---- */

/* Spins an outline around the z axis. Outline points are radius, height, and the way they face. */
function lathe(outline, sides = 48) {
  const vertices = [],
    strip = [];
  for (const [r, z, outward, up] of outline)
    for (let i = 0; i <= sides; i++) {
      const x = Math.cos((TURN * i) / sides),
        y = Math.sin((TURN * i) / sides);
      vertices.push(r * x, r * y, z, outward * x, outward * y, up, 1);
    }
  for (let row = 0; row < outline.length - 1; row++) {
    for (let i = 0; i <= sides; i++) strip.push(row * (sides + 1) + i, (row + 1) * (sides + 1) + i);
    strip.push(0xffff);
  }
  return { vertices: new Float32Array(vertices), strip: new Uint16Array(strip) };
}
const quarter = Array.from({ length: 13 }, (_, i) => (i / 12) * (Math.PI / 2));
const PAD = lathe(quarter.map((a) => [Math.sin(a), Math.cos(a), Math.sin(a), Math.cos(a)]));
const RING = lathe([
  [0.88, 0, 0, 1],
  [1, 0, 0, 1],
]);
const DOT = lathe([
  [0, 0, 0, 1],
  [1, 0, 0, 1],
]);
const PUCK = lathe([
  [0, 0.08, 0, 1],
  [0.27, 0.08, 0, 1],
  [0.27, 0.08, 1, 0.1],
  [0.29, -0.08, 1, 0.1],
]);
const COIN = lathe(
  [
    [0, 0.025, 0, 1],
    [0.12, 0.025, 0, 1],
    [0.12, 0.025, 1, 0],
    [0.12, -0.025, 1, 0],
    [0.12, -0.025, 0, -1],
    [0, -0.025, 0, -1],
  ],
  28,
);

let body, renderer;
import('./shape.js').then(({ default: columns }) => {
  const steps = columns.pop(),
    count = columns[0].length;
  const scale = [1 / 465, 1 / 465, 1 / 465, 1 / 255, 1 / 255, 1 / 255, 1 / 63];
  const vertices = new Float32Array(count * 7);
  columns.forEach((column, k) => {
    let sum = 0;
    column.forEach((step, i) => {
      sum += step;
      vertices[i * 7 + k] = k === 6 ? (sum * scale[k]) ** 2.2 : sum * scale[k];
    });
  });
  let next = 0;
  renderer = createRenderer(
    canvas,
    holes.map((h) => [...h.at, h.r]),
  );
  body = {
    vertices,
    strip: Uint16Array.from(steps, (s) => (s === 0 ? next++ : s === 1 ? 0xffff : next - s + 1)),
  };
  wake();
});

/* ---- movement ---- */

const spring = (x, pull = 34, drag = 9.5) => ({ x, to: x, speed: 0, pull, drag });
function move(s, dt) {
  s.speed += ((s.to - s.x) * s.pull - s.speed * s.drag) * dt;
  s.x += s.speed * dt;
}
/* where the ocarina is: camera height, turn and flip, then its width and centre as parts of the stage */
const place = {
  tilt: spring(38),
  turn: spring(-0.5),
  flip: spring(0),
  width: spring(0.5),
  x: spring(0.5),
  y: spring(0.4),
};
/* small knocks from playing */
const knock = {
  x: spring(0, 210, 13),
  y: spring(0, 170, 11),
  roll: spring(0, 120, 9),
  size: spring(1, 240, 15),
};
/* turning by hand */
const orbit = { turn: 0, tilt: 0, speed: 0, held: false };

const facing = (matrix, [x, y, z]) => matrix.rotateAxisAngle(-y, x, 1e-6, (Math.acos(z) * 180) / Math.PI);
const holes = Object.entries(HOLES).map(([id, [x, y, z, r, ...normal]]) => ({
  id,
  r,
  at: [x, y, z],
  normal,
  matrix: facing(new DOMMatrix().translate(x, y, z), normal),
  cover: spring(0, 420, 24),
  wanted: false,
  ripple: 1,
}));
const byId = Object.fromEntries(holes.map((h) => [h.id, h]));
const coins = Array.from({ length: 22 }, (_, i) => ({ i, life: 0 }));

let slot,
  pose = {},
  touch = {},
  words = [];
let width = 1,
  height = 1,
  camera,
  world;
let request = 0,
  last = 0,
  clock = 0,
  idle = 0,
  started = false;
let sharpness = Math.min(2, devicePixelRatio),
  pace = 16;

export let covered = new Set();

function wake() {
  idle = 0;
  if (!request && !document.hidden) {
    last = performance.now();
    request = requestAnimationFrame(frame);
  }
}
function resize() {
  ({ width, height } = stage.getBoundingClientRect());
  canvas.width = width * sharpness;
  canvas.height = height * sharpness;
  wake();
}

/* Follow the page's slot, so the ocarina stays put when the layout changes. */
function aim() {
  if (!slot?.isConnected) return;
  const s = stage.getBoundingClientRect(),
    r = slot.getBoundingClientRect();
  const { tilt = 38, turn = -0.5, flip = 0, width: w = 0.9, y = 0.5 } = pose;
  place.tilt.to = tilt;
  place.turn.to = turn;
  place.flip.to = flip;
  place.width.to = (w * Math.min(r.width, r.height * 1.5)) / s.width;
  place.x.to = (r.left - s.left + r.width / 2) / s.width;
  place.y.to = (r.top - s.top + y * r.height) / s.height;
  if (!started || calm) for (const s of Object.values(place)) s.x = s.to;
  started = true;
}

function animate(dt) {
  aim();
  for (const s of [...Object.values(place), ...Object.values(knock)]) move(s, dt);
  if (!orbit.held) {
    /* spin freely, then settle back to face the player */
    orbit.turn += orbit.speed * dt;
    orbit.speed *= Math.exp(-dt * 1.5);
    if (Math.abs(orbit.speed) < 1.1) {
      const home = Math.round(orbit.turn / TURN) * TURN;
      orbit.speed += (home - orbit.turn) * 9 * dt - orbit.speed * 1.6 * dt;
    }
    orbit.tilt -= orbit.tilt * Math.min(1, dt * 2.6);
  }
  for (const h of holes) {
    move(h.cover, dt);
    if (h.wanted) h.ripple = (h.ripple + dt * 0.85) % 1;
    else h.ripple = Math.min(1, h.ripple + dt * 1.9);
  }
  for (const c of coins) {
    if (c.life <= 0) continue;
    c.life -= dt;
    c.speed[1] -= 7.5 * dt;
    c.at = c.at.map((x, k) => x + c.speed[k] * dt);
    if (c.at[1] < -1 && c.speed[1] < 0) {
      c.at[1] = -1;
      c.speed = [c.speed[0] * 0.7, c.speed[1] * -0.42, c.speed[2] * 0.7];
    }
  }
}

/* The camera looks at the middle of the ocarina from in front and above. */
function look() {
  const lens = Math.tan((11 * Math.PI) / 180),
    aspect = width / height;
  const tilt = Math.max(4, Math.min(89, place.tilt.x + orbit.tilt));
  const distance = 1.98 / (place.width.x * lens * aspect),
    near = 0.5,
    far = 80;
  camera = new DOMMatrix()
    .translate(place.x.x * 2 - 1, 1 - place.y.x * 2)
    .multiply(
      new DOMMatrix([
        1 / (lens * aspect),
        0,
        0,
        0,
        0,
        1 / lens,
        0,
        0,
        0,
        0,
        (far + near) / (near - far),
        -1,
        0,
        0,
        (2 * far * near) / (near - far),
        0,
      ]),
    )
    .translate(0, 0, -distance)
    .rotateAxisAngle(1, 0, 0, tilt);
  const angle = (tilt * Math.PI) / 180,
    sway = calm ? 0 : 1,
    degrees = 180 / Math.PI;
  const lift = Math.sin(Math.min(1, Math.abs(Math.sin(place.flip.x / 2))) * Math.PI) * 0.5;
  const room = new DOMMatrix().rotateAxisAngle(0, 1, 0, (place.turn.x + orbit.turn) * degrees);
  world = room
    .translate(knock.x.x, knock.y.x + lift + 0.09 * sway * Math.sin(clock * 1.15))
    .rotateAxisAngle(1, 0, 0, 2 * sway * Math.sin(clock * 0.83))
    .rotateAxisAngle(0, 0, 1, (place.flip.x + knock.roll.x) * degrees + 2 * sway * Math.sin(clock * 0.71 + 1))
    .scale3d(knock.size.x)
    .rotateAxisAngle(1, 0, 0, -90);
  return { room, eye: [0, Math.sin(angle) * distance, Math.cos(angle) * distance] };
}
const upright = () => place.flip.x < 1.6;
const puckAt = (id) => {
  const sway = calm ? 0 : 1,
    late = id === 'LT' ? 0 : 1.9;
  return [
    PUCKS[id],
    -1.02 + 0.035 * sway * Math.sin(clock * 1.4 + late),
    0.05 + 0.05 * sway * Math.sin(clock * 1.05 + 1 + late),
  ];
};

function draw() {
  const { room, eye } = look(),
    items = [],
    ripples = [];
  const hole = (matrix, r, { cover, ripple }) => {
    const k = cover.x;
    if (k > 0.02) {
      const wide = r * 1.05 * Math.min(1.12, k);
      items.push({ mesh: PAD, material: WHITE, matrix: matrix.scale(wide, wide, r * 0.36 * k) });
    }
    if (ripple < 1) {
      const e = 1 - (1 - ripple) ** 3;
      ripples.push({
        mesh: RING,
        material: FLAT,
        over: true,
        tint: [1, 1, 1, 1 - e],
        matrix: matrix.translate(0, 0, 0.02).scale3d(r * (1.08 + e * 0.95)),
      });
    }
  };
  items.push({ mesh: body, material: GLAZE, tint: [1, 1, 1, 1], matrix: world });
  for (const h of holes) {
    hole(world.multiply(h.matrix), h.r, h);
    if (h.id in PUCKS && upright()) {
      const puck = world.translate(...puckAt(h.id));
      items.push({ mesh: PUCK, material: GLAZE, matrix: puck });
      items.push({
        mesh: DOT,
        material: FLAT,
        tint: [0.012, 0.024, 0.05, 1],
        matrix: puck.translate(0, 0, 0.082).scale3d(0.185),
      });
      hole(puck.translate(0, 0, 0.075), 0.172, h);
    }
  }
  for (const c of coins)
    if (c.life > 0)
      items.push({
        mesh: COIN,
        material: c.i % 3 ? WHITE : GLAZE,
        matrix: room
          .translate(...c.at)
          .rotate(c.spin[0] * c.life, 0, c.spin[1] * c.life)
          .scale3d(Math.min(1, c.life * 2.5)),
      });
  renderer.draw(camera, eye, [...items, ...ripples]);
}

function frame(now) {
  request = 0;
  const gap = now - last;
  last = now;
  /* on a slow phone, draw fewer pixels */
  pace = pace * 0.97 + Math.min(gap, 60) * 0.03;
  if (pace > 32 && sharpness > 1) {
    sharpness = 1;
    resize();
  }
  const dt = Math.min(0.034, gap / 1000);
  clock += dt;
  idle += dt;
  animate(dt);
  if (body && renderer) draw();
  else look();
  label();
  /* it floats while you're using it, then rests to save the battery */
  if (idle < (calm ? 2 : 40)) request = requestAnimationFrame(frame);
}

/* Where a hole is on the stage, and how directly it faces the player (1 is straight on). */
function locate(id) {
  const h = byId[id],
    puck = id in PUCKS && upright();
  const [x, y, z] = puck ? puckAt(id) : h.at,
    [nx, ny, nz] = puck ? [0, 0, 1] : h.normal;
  const p = camera.multiply(world).transformPoint({ x, y, z: puck ? z + 0.08 : z });
  /* the hole faces the player when a point just above it is nearer the camera */
  const q = camera
    .multiply(world)
    .transformPoint({ x: x + nx * 0.1, y: y + ny * 0.1, z: z + nz * 0.1 + (puck ? 0.08 : 0) });
  return { x: (p.x / p.w + 1) * 0.5 * width, y: (1 - p.y / p.w) * 0.5 * height, facing: (p.w - q.w) * 10 };
}

/* Words beside holes. They keep clear of each other and the edges. */
function label() {
  const at = words.map((w) => locate(w.id)),
    taken = [];
  const unit = (place.width.x * width) / 3.96,
    middle = at.reduce((sum, p) => sum + p.x, 0) / at.length;
  const spread = words.length > 2 && unit < 120 ? 1.75 : 1;
  words.forEach((w, i) => {
    const half = w.width / 2 + 3;
    const x = Math.max(half + 6, Math.min(width - half - 6, middle + (at[i].x - middle) * spread));
    let y = at[i].y - Math.max(34, unit * 0.16 + 20);
    while (taken.some((t) => Math.abs(t.x - x) < t.half + half && Math.abs(t.y - y) < 27)) y -= 27;
    taken.push({ x, y, half });
    w.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    w.el.style.opacity = at[i].facing > 0.15 ? 1 : 0;
  });
}

/* ---- what pages ask it to do ---- */

/* Pose it inside a slot. Handlers: hole(id, swept), body(), press(0 to 1, sliding) and release().
   With drag(event, onBody), drags that don't start on a hole go there, and don't turn it. */
export function show(next, handlers) {
  pose = next;
  if (handlers) {
    touch = handlers;
    want([]);
  }
  wake();
}
export function setSlot(el) {
  slot = el;
  wake();
}
/* Put fingers on these holes. Any in `moving` ripple. */
export function cover(ids, moving = []) {
  covered = new Set(ids);
  for (const h of holes) {
    h.cover.to = covered.has(h.id) ? 1 : 0;
    if (calm) h.cover.x = h.cover.to;
    if (moving.includes(h.id)) h.ripple = 0;
  }
  canvas.setAttribute('aria-label', 'Ocarina. ' + describe([...covered]));
  wake();
}
/* Mark the holes to change next, with an optional word beside each: { L1: 'lift' }. */
export function want(ids, text = {}) {
  for (const h of holes) h.wanted = ids.includes(h.id);
  labels.replaceChildren();
  words = Object.entries(text).map(([id, word]) => {
    const el = document.createElement('span');
    el.textContent = word;
    labels.append(el);
    return { id, el, width: el.offsetWidth };
  });
  wake();
}

const REACTIONS = {
  sound() {
    knock.size.speed += 0.5;
    knock.y.speed += 0.55;
  },
  good() {
    knock.y.speed += 2.2;
  },
  bad() {
    knock.x.speed += 3.4;
    knock.roll.speed += 1.6;
  },
  lean(amount) {
    knock.roll.speed += amount;
  },
  breath(loudness) {
    knock.size.to = 1 + Math.min(0.06, loudness * 0.4);
  },
  spin() {
    orbit.speed = 0;
    orbit.turn -= TURN;
    knock.y.speed += 2.4;
  },
  pop() {
    const from = holes.filter((h) => !(h.id in PUCKS)),
      any = (size) => (Math.random() - 0.5) * size;
    for (const c of coins) {
      const [x, y, z] = from[c.i % from.length].at;
      Object.assign(c, {
        at: [x, z, -y],
        speed: [any(3.2) + x * 0.5, 4 + Math.random() * 2.6, any(3)],
        spin: [any(900), any(900)],
        life: 1.7 + Math.random() * 0.7,
      });
    }
    knock.y.speed += 2;
  },
};
export function react(name, amount) {
  if (calm) return;
  REACTIONS[name](amount);
  wake();
}

/* ---- touch ---- */

const pointers = new Map();
const point = (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
function holeAt({ x, y }, reach = 27) {
  let best = null;
  for (const { id } of holes) {
    const p = locate(id);
    const far = Math.hypot(p.x - x, p.y - y) + (id[1] === 's' ? 9 : 0);
    if (p.facing > 0.1 && far < reach) [best, reach] = [id, far];
  }
  return best;
}
function onBody({ x, y }) {
  if (!body || !renderer) return false;
  draw();
  return renderer.filled(x * sharpness, y * sharpness);
}
/* How far along the ocarina a point is, 0 to 1 from left to right. */
function along({ x, y }) {
  const [a, b] = [-1.6, 1.6]
    .map((x) => camera.multiply(world).transformPoint({ x }))
    .map((p) => ({ x: (p.x / p.w + 1) * 0.5 * width, y: (1 - p.y / p.w) * 0.5 * height }));
  const dx = b.x - a.x,
    dy = b.y - a.y;
  return Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
}

canvas.addEventListener('pointerdown', (e) => {
  const at = point(e),
    hole = holeAt(at),
    onOcarina = hole || onBody(at);
  if (touch.drag && !hole && (touch.drag(e, onOcarina) || !onOcarina)) return;
  const p = { at, start: at, hole, turning: !onOcarina, swept: new Set() };
  pointers.set(e.pointerId, p);
  canvas.setPointerCapture(e.pointerId);
  if (p.turning) {
    orbit.held = true;
    orbit.speed = 0;
  } else {
    if (!calm) knock.size.speed -= 0.5;
    if (touch.press)
      p.timer = setTimeout(
        () => {
          p.pressing = true;
          touch.press(along(p.at), false);
        },
        hole ? 190 : 0,
      );
  }
});
canvas.addEventListener('pointermove', (e) => {
  const at = point(e),
    p = pointers.get(e.pointerId);
  if (!p) {
    if (e.pointerType === 'mouse') canvas.style.cursor = holeAt(at) || onBody(at) ? 'pointer' : 'grab';
    return;
  }
  if (!p.moved && Math.hypot(at.x - p.start.x, at.y - p.start.y) < 8) return;
  if (p.turning) {
    const turn = (at.x - p.at.x) * 0.0115,
      now = performance.now();
    orbit.turn += turn;
    orbit.tilt = Math.max(-34, Math.min(50, orbit.tilt + (at.y - p.at.y) * 0.3));
    p.speed = 0.6 * (p.speed ?? 0) + (0.4 * turn * 1000) / Math.max(4, now - (p.time ?? now));
    p.time = now;
  } else if (touch.press) {
    clearTimeout(p.timer);
    p.pressing = true;
    touch.press(along(at), true);
  } else if (touch.hole) {
    for (const id of [p.hole, holeAt(at, 22)])
      if (id && !p.swept.has(id)) {
        touch.hole(id, p.swept.size > 0);
        p.swept.add(id);
      }
  }
  p.moved = true;
  p.at = at;
  wake();
});
function release(e) {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  pointers.delete(e.pointerId);
  clearTimeout(p.timer);
  if (p.turning) {
    orbit.held = [...pointers.values()].some((q) => q.turning);
    if (p.moved && performance.now() - p.time < 90) orbit.speed = Math.max(-18, Math.min(18, p.speed));
  } else if (p.pressing) touch.release();
  else if (!p.moved && e.type === 'pointerup') {
    if (p.hole) touch.hole?.(p.hole, false);
    else touch.body?.();
  }
  wake();
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerdown', wake, true);
document.addEventListener('visibilitychange', wake);
new ResizeObserver(resize).observe(stage);
resize();
look();

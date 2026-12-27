/* A small WebGL renderer: one shader, three materials, no libraries. */

export const GLAZE = 0,
  WHITE = 1,
  FLAT = 2;

const VERTEX = `#version 300 es
uniform mat4 camera, model;
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 direction;
layout(location = 2) in float light;
out vec3 local, world, normal;
out float shade;
void main() {
  local = position;
  shade = light;
  vec4 p = model * vec4(position, 1.);
  world = p.xyz;
  mat3 m = mat3(model);
  normal = mat3(cross(m[1], m[2]), cross(m[2], m[0]), cross(m[0], m[1])) * direction;
  gl_Position = camera * p;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 eye;
uniform vec4 holes[12], tint;
uniform int material;
in vec3 local, world, normal;
in float shade;
out vec4 color;

/* A grey room with three bright panels, and two lamps. */
const vec3 PANEL[3] = vec3[](vec3(-3, 7, -2), vec3(-7, 2.5, 3), vec3(7, 2, -2));
const vec2 SIZE[3] = vec2[](vec2(3.5, 2.5), vec2(1.5, 2.5), vec2(1.5, 2.5));
const vec3 POWER = vec3(3.1, 1., .7);
const float ROOM = .3, AMBIENT = .62, PI = 3.14159265;

/* Room light seen by a rough surface: a soft lobe around each panel. */
float soft(vec3 d, vec3 power, vec3 focus) {
  vec3 near = vec3(dot(d, normalize(PANEL[0])), dot(d, normalize(PANEL[1])), dot(d, normalize(PANEL[2])));
  return ROOM + dot(power, exp(focus * (near - 1.)));
}
/* Room light in a glossy surface: the panels themselves, slightly blurred. */
float mirror(vec3 d, float rough) {
  float sum = ROOM;
  for (int i = 0; i < 3; i++) {
    float far = length(PANEL[i]), blur = (.07 + .67 * rough) * far;
    vec3 z = PANEL[i] / far, x = normalize(cross(vec3(0, 1, 0), z));
    float facing = dot(d, z);
    vec2 at = abs(vec2(dot(d, x), dot(d, cross(z, x)))) / max(facing, .05) * far;
    vec2 inside = 1. - smoothstep(SIZE[i] - blur, SIZE[i] + blur, at);
    sum += step(0., facing) * inside.x * inside.y * POWER[i];
  }
  return sum;
}
/* Highlight from one lamp (GGX). */
float highlight(vec3 n, vec3 v, vec3 l, float rough, float f0, float f90) {
  vec3 h = normalize(l + v);
  float a2 = pow(rough, 4.), nl = max(dot(n, l), 0.), nv = max(dot(n, v), 0.), nh = max(dot(n, h), 0.);
  float d = nh * nh * (a2 - 1.) + 1.;
  float mask = nl * sqrt(a2 + (1. - a2) * nv * nv) + nv * sqrt(a2 + (1. - a2) * nl * nl);
  return nl * mix(f0, f90, pow(1. - max(dot(v, h), 0.), 5.)) * a2 / (PI * d * d) * .5 / max(mask, 1e-6);
}
/* How much room light a surface reflects at this angle. */
float gloss(float nv, float rough, float f0, float f90) {
  vec4 r = rough * vec4(-1, -.0275, -.572, .022) + vec4(1, .0425, 1.04, -.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  return f0 * (r.z - 1.04 * a) + f90 * (r.w + 1.04 * a);
}

float hash(vec3 p) {
  p = fract(p * .3183099 + .1) * 17.;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec2 o = vec2(0, 1);
  return mix(
    mix(mix(hash(i), hash(i + o.yxx), f.x), mix(hash(i + o.xyx), hash(i + o.yyx), f.x), f.y),
    mix(mix(hash(i + o.xxy), hash(i + o.yxy), f.x), mix(hash(i + o.xyy), hash(i + o.yyy), f.x), f.y), f.z);
}
/* Deep blue glaze: cloudy where it pooled, paler where it thinned around the holes. */
vec3 glaze() {
  vec3 p = local + 7.;
  float cloud = noise(p * 1.7) * .55 + noise(p * 4.1) * .3 + noise(p * 10.) * .15;
  float speckle = smoothstep(.66, .86, noise(p * 21.)) * .22, rim = 0.;
  if (tint.a > 0.)
    for (int i = 0; i < 12; i++) rim = max(rim, 1. - smoothstep(1.04, 1.62, distance(local, holes[i].xyz) / holes[i].w));
  vec3 c = mix(vec3(.006, .028, .135), vec3(.018, .125, .42), smoothstep(.28, .72, cloud) * .85 + speckle);
  return 1.45 * mix(c, vec3(.07, .33, .68), rim * (.45 + .4 * cloud));
}

void main() {
  if (material == ${FLAT}) {
    color = tint;
    return;
  }
  bool glazed = material == ${GLAZE};
  vec3 n = normalize(normal), v = normalize(eye - world), r = reflect(-v, n);
  vec3 bend = max(abs(dFdx(n)), abs(dFdy(n)));
  float curve = max(max(bend.x, bend.y), bend.z), nv = max(dot(n, v), 0.);
  float rough = min(.55 + curve, 1.), coat = min(.1 + curve, 1.);
  float f90 = glazed ? .3 : 1., f0 = .04 * f90, shine = gloss(nv, rough, f0, f90);
  vec3 paint = glazed ? glaze() : vec3(.905, .905, .888);

  float lit = AMBIENT * (1. - shine) * soft(n, vec3(.749, .125, .076), vec3(3.04, 4.39, 3.78));
  float spec = AMBIENT * shine * soft(normalize(mix(r, n, rough * rough)), vec3(1.549, .259, .171), vec3(6.19, 7.52, 7.19));
  float top = AMBIENT * gloss(nv, coat, .04, 1.) * mirror(normalize(mix(r, n, coat * coat)), coat);
  vec3 lamps[2] = vec3[](normalize(vec3(-3, 7, 2)), normalize(vec3(5, 3, 4)));
  for (int i = 0; i < 2; i++) {
    float power = i == 0 ? 2. : .5;
    lit += power * max(dot(n, lamps[i]), 0.) / PI;
    spec += power * highlight(n, v, lamps[i], rough, f0, f90);
    top += power * highlight(n, v, lamps[i], coat, .04, 1.);
  }
  vec3 c = paint * lit + spec;
  if (glazed) c = (c * (1. - .9 * mix(.04, 1., pow(1. - nv, 5.))) + .9 * top) * shade;
  else c += .12;
  color = vec4(mix(1.055 * pow(c, vec3(1. / 2.4)) - .055, 12.92 * c, step(c, vec3(.0031308))), 1);
}`;

/* A mesh is { vertices, strip }: seven numbers a point (position, normal, shade) and a triangle strip.
   draw() takes the camera matrix, where the eye is, and a list of { mesh, matrix, material, tint, over }.
   `over` draws on top of everything. */
export function createRenderer(canvas, holes) {
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) return null;
  let uniform, uploaded;

  function setup() {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    const names = ['camera', 'model', 'eye', 'tint', 'material', 'holes'];
    uniform = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
    uploaded = new Map();
    gl.uniform4fv(uniform.holes, holes.flat());
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  function upload({ vertices, strip }) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, strip, gl.STATIC_DRAW);
    [
      [3, 0],
      [3, 12],
      [1, 24],
    ].forEach(([size, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, offset);
    });
    return vao;
  }

  setup();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', setup);

  return {
    draw(camera, eye, items) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uniform.camera, false, camera.toFloat32Array());
      gl.uniform3fv(uniform.eye, eye);
      for (const { mesh, matrix, material, tint = [1, 1, 1, 0], over } of items) {
        if (!uploaded.has(mesh)) uploaded.set(mesh, upload(mesh));
        gl.bindVertexArray(uploaded.get(mesh));
        gl.uniformMatrix4fv(uniform.model, false, matrix.toFloat32Array());
        gl.uniform1i(uniform.material, material);
        gl.uniform4fv(uniform.tint, tint);
        gl[over ? 'disable' : 'enable'](gl.DEPTH_TEST);
        gl.drawElements(gl.TRIANGLE_STRIP, mesh.strip.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    /* Is anything drawn at this point? Only right after draw(). */
    filled(x, y) {
      const pixel = new Uint8Array(4);
      gl.readPixels(x, canvas.height - y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return pixel[3] > 0;
    },
  };
}

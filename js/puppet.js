// One picture of Marmalade that is alive. A net of small triangles lies over the picture, and the list RIGS says where his head,
// eyes, ears, tail and paws are. The net bends a little in every frame: he breathes, turns his head, blinks and swings his tail.
// Places in a picture are measured in widths of the picture: x from the left, y from the floor.
import { picture } from './assets.js';
import { LIDS } from './lids.js';

const TAU = Math.PI * 2, NX = 44, NY = 54;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Seen from the front, everything has its place around the eyes. x, y = the middle between the eyes, d = from eye to eye.
// k = how large this picture must be shown so that he is always the same cat, a = the middle of his body
const front = (x, y, d, more = {}) => ({
  a: x, k: 0.257 / d, head: [x, y, 1.28 * d, 1.02 * d], neck: [x, y - 0.76 * d], face: [x, y - 0.1 * d, 1.1 * d, 0.85 * d],
  eyes: [[x - d / 2, y, 0.3 * d, (more.wide ? 0.27 : 0.17) * d], [x + d / 2, y, 0.3 * d, (more.wide ? 0.27 : 0.17) * d]],
  ears: [[x - 0.88 * d, y + 0.62 * d, x - 1.06 * d, y + 1.2 * d], [x + 0.88 * d, y + 0.62 * d, x + 1.06 * d, y + 1.2 * d]], ...more,
});
const FIT = { tail: [[0.86, 0.12], [0.93, 0.1], [0.99, 0.09]] };
export const RIGS = {
  sit: front(0.4015, 0.854, 0.257, { tail: [[0.79, 0.12], [0.9, 0.1], [0.98, 0.21]] }),
  fit: front(0.4375, 0.933, 0.275, FIT),
  'fit-flowers': front(0.4375, 0.933, 0.275, { ...FIT, ears: null }), 'fit-lucky': front(0.4375, 0.933, 0.275, { ...FIT, ears: null }), 'fit-sailor': front(0.4375, 0.933, 0.275, { ...FIT, ears: null }),
  'fit-shades': front(0.4375, 0.933, 0.275, { ...FIT, eyes: null }),
  'fit-king': front(0.494, 0.773, 0.224), 'fit-straw': front(0.4655, 0.887, 0.259, { ...FIT, ears: null }), 'fit-wizard': front(0.44, 0.92, 0.257, { ...FIT, ears: null }),
  // sitting or standing, seen from the front. eyes: null = they are closed in the picture
  wash: front(0.435, 0.915, 0.27, { eyes: null, tail: [[0.86, 0.12], [0.93, 0.1], [0.99, 0.08]] }),
  yawn: front(0.435, 0.945, 0.27, { eyes: null, tail: [[0.85, 0.13], [0.92, 0.11], [0.99, 0.11]] }),
  eat: front(0.435, 0.965, 0.27, { eyes: null, tail: [[0.84, 0.14], [0.92, 0.12], [0.99, 0.13]] }),
  scratch: front(0.418, 0.797, 0.2295, { eyes: null, arms: [[0.16, 0.5, 0.11, 0.84, 0.08]], tail: [[0.79, 0.2], [0.9, 0.3], [0.96, 0.47]] }),
  lookup: front(0.435, 0.957, 0.262, { wide: true, tail: [[0.85, 0.13], [0.92, 0.11], [0.99, 0.11]] }),
  shock: front(0.4275, 0.948, 0.265, { wide: true, tail: [[0.86, 0.14], [0.93, 0.12], [0.99, 0.11]] }),
  peek: front(0.4915, 0.874, 0.293, { wide: true }), box: front(0.5, 0.793, 0.231),
  happy: front(0.4725, 0.86, 0.255, { eyes: null, arms: [[0.2, 0.5, 0.09, 0.88, 0.13], [0.77, 0.5, 0.87, 0.88, 0.13]], tail: [[0.82, 0.12], [0.9, 0.1], [0.99, 0.08]] }),
  wave: front(0.475, 0.79, 0.24, { arms: [[0.21, 0.46, 0.08, 0.72, 0.13], [0.74, 0.46, 0.84, 0.68, 0.13]], tail: [[0.8, 0.28], [0.88, 0.38], [0.96, 0.48]] }),
  dance1: front(0.4525, 0.865, 0.225, { eyes: null, arms: [[0.2, 0.58, 0.08, 0.97, 0.13]], tail: [[0.72, 0.27], [0.85, 0.33], [0.97, 0.52]] }),
  point: front(0.529, 0.77, 0.212, { wide: true, arms: [[0.32, 0.5, 0.03, 0.68, 0.12]], tail: [[0.87, 0.12], [0.93, 0.1], [0.99, 0.09]] }),
  toast: front(0.491, 0.745, 0.2195, { arms: [[0.27, 0.48, 0.08, 0.68, 0.07]], hold: [0, 0.44, 0.165, 0.88], tail: [[0.81, 0.1], [0.92, 0.12], [0.97, 0.24]] }),
  hang: front(0.4625, 1.385, 0.315, { wide: true, ears: null, tail: [[0.76, 0.26], [0.85, 0.14], [0.95, 0.05]], thick: 0.11 }),
  // from behind
  turn: { a: 0.42, k: 1.02, head: [0.42, 1, 0.36, 0.23], neck: [0.42, 0.79], ears: [[0.2, 1.14, 0.13, 1.29], [0.65, 1.14, 0.71, 1.29]], tail: [[0.42, 0.08], [0.7, 0.07], [0.97, 0.15]] },
  // on his back, the head on the left, all four paws in the air
  back: { a: 0.55, k: 1.35, side: 1, flat: true, head: [0.16, 0.27, 0.19, 0.2], neck: [0.33, 0.25], face: [0.23, 0.31, 0.1, 0.13], ears: [[0.12, 0.385, 0.035, 0.42], [0.1, 0.17, 0.015, 0.125]], arms: [[0.46, 0.41, 0.32, 0.56, 0.075], [0.85, 0.3, 0.8, 0.49, 0.075]], tail: [[0.79, 0.1], [0.88, 0.06], [0.97, 0.11]], belly: [0.6, 0.25, 0.22] },
  // from the side, looking to the left. legs: [x of the paw, y of the paw, where the leg begins, how wide, when it moves]
  walk: { a: 0.5, k: 1.13, side: 1, head: [0.27, 0.87, 0.27, 0.25], neck: [0.33, 0.66], face: [0.13, 0.83, 0.2, 0.2], eyes: [[0.062, 0.905, 0.025, 0.04], [0.21, 0.875, 0.055, 0.04]], ears: [[0.19, 1.08, 0.16, 1.19], [0.45, 1, 0.51, 1.13]], tail: [[0.78, 0.6], [0.88, 0.8], [0.93, 1.18]],
    legs: [[0.1, 0.06, 0.36, 0.1, 0], [0.29, 0.1, 0.28, 0.07, 0.5], [0.61, 0.07, 0.27, 0.08, 0], [0.86, 0.06, 0.36, 0.09, 0.5]], slant: [0.55, -0.1, 0.35, -0.1] },
  run: { a: 0.5, k: 1.34, side: 1, head: [0.31, 0.62, 0.23, 0.2], neck: [0.4, 0.46], face: [0.2, 0.6, 0.17, 0.15], eyes: [[0.14, 0.635, 0.025, 0.03], [0.26, 0.615, 0.045, 0.027]], ears: [[0.25, 0.76, 0.24, 0.86], [0.46, 0.7, 0.5, 0.8]], tail: [[0.78, 0.4], [0.88, 0.47], [0.95, 0.66]] },
  pounce: { a: 0.5, k: 1.4, side: 1, head: [0.32, 0.65, 0.19, 0.18], neck: [0.4, 0.52], face: [0.2, 0.62, 0.15, 0.14], eyes: [[0.165, 0.64, 0.022, 0.035], [0.27, 0.645, 0.04, 0.04]], ears: [[0.2, 0.77, 0.17, 0.85], [0.38, 0.76, 0.4, 0.86]], tail: [[0.83, 0.4], [0.94, 0.5], [0.9, 0.78]] },
  crouch: { a: 0.45, k: 1.15, side: 1, head: [0.28, 0.83, 0.27, 0.24], neck: [0.32, 0.62], face: [0.14, 0.79, 0.2, 0.19], eyes: [[0.07, 0.845, 0.028, 0.048], [0.205, 0.82, 0.058, 0.05]], ears: [[0.2, 1.02, 0.15, 1.13], [0.45, 0.98, 0.46, 1.08]], tail: [[0.84, 0.36], [0.94, 0.5], [0.86, 0.75], [0.91, 0.95]] },
  stretch: { a: 0.5, k: 1.2, side: 1, head: [0.3, 0.8, 0.26, 0.24], neck: [0.36, 0.64], face: [0.16, 0.78, 0.2, 0.18], ears: [[0.21, 1, 0.18, 1.08], [0.46, 0.95, 0.52, 1.05]], tail: [[0.77, 0.65], [0.87, 0.85], [0.94, 1.22]] },
  thief: { a: 0.42, k: 1.16, side: 1, head: [0.27, 0.87, 0.28, 0.24], neck: [0.32, 0.66], face: [0.15, 0.84, 0.2, 0.18], eyes: [[0.09, 0.855, 0.03, 0.04], [0.265, 0.84, 0.055, 0.035]], ears: [[0.15, 1.02, 0.11, 1.14], [0.43, 0.98, 0.49, 1.1]], tail: [[0.79, 0.22], [0.88, 0.17], [0.97, 0.25]] },
  push: { a: 0.62, k: 1.5, side: 1, head: [0.65, 0.67, 0.19, 0.16], neck: [0.66, 0.52], face: [0.6, 0.65, 0.12, 0.11], eyes: [[0.53, 0.665, 0.025, 0.027], [0.65, 0.655, 0.037, 0.027]], ears: [[0.56, 0.77, 0.54, 0.84], [0.73, 0.76, 0.76, 0.84]], tail: [[0.84, 0.23], [0.92, 0.25], [0.96, 0.37]] },
  loaf: { a: 0.5, k: 1.35, side: 1, head: [0.25, 0.43, 0.23, 0.19], neck: [0.3, 0.27], face: [0.14, 0.4, 0.17, 0.15], eyes: [[0.095, 0.437, 0.035, 0.02], [0.235, 0.425, 0.05, 0.02]], ears: [[0.15, 0.57, 0.12, 0.64], [0.39, 0.52, 0.4, 0.62]], tail: [[0.84, 0.2], [0.94, 0.2], [0.93, 0.1]] },
  lounge: { a: 0.53, k: 1.32, side: 1, head: [0.24, 0.34, 0.22, 0.19], neck: [0.36, 0.22], face: [0.25, 0.3, 0.17, 0.14], eyes: [[0.185, 0.305, 0.05, 0.032], [0.34, 0.365, 0.045, 0.034]], ears: [[0.07, 0.42, 0.02, 0.49], [0.36, 0.5, 0.37, 0.6]], tail: [[0.85, 0.2], [0.96, 0.15], [0.9, 0.07]] },
  // asleep: he only breathes, and an ear moves
  sleep: { a: 0.5, k: 1.05, ears: [[0.23, 0.55, 0.17, 0.63], [0.54, 0.73, 0.54, 0.85]] }, sleep_b: { a: 0.5, k: 1.22, ears: [[0.77, 0.45, 0.79, 0.54], [0.91, 0.32, 0.99, 0.32]] }, sleep_c: { a: 0.5, k: 1.18, ears: [[0.73, 0.45, 0.76, 0.56], [0.9, 0.27, 0.99, 0.2]] },
};
export const rigOf = (name) => RIGS[name] || (name.startsWith('fit-') ? RIGS.fit : RIGS.sit);

// what every point of the net belongs to, and how much
function makeNet(rig, high) {
  const n = (NX + 1) * (NY + 1), f = () => new Float32Array(n);
  const net = { n, x: f(), y: f(), head: f(), face: f(), eye: f(), eyeY: f(), ear0: f(), ear1: f(), tail: f(), arm0: f(), arm1: f(), legs: (rig.legs || []).map(f), belly: f() };
  const along = (px, py, [ax, ay, bx, by], wide) => {                              // 0 at the root, 1 at the tip of an ear or an arm
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), t = ((px - ax) * dx + (py - ay) * dy) / (l * l), off = Math.abs((px - ax) * dy - (py - ay) * dx) / l;
    return smooth(0, 0.9, t) * (1 - smooth(wide * 0.75, wide * 1.35, off));
  };
  for (let j = 0, i = 0; j <= NY; j++) for (let q = 0; q <= NX; q++, i++) {
    const x = q / NX, y = (1 - j / NY) * high;
    net.x[i] = x; net.y[i] = y;
    if (rig.head) {
      const [hx, hy, rx, ry] = rig.head, dx = Math.abs(x - hx) / rx, dy = (y - hy) / ry;
      const d = dy > 0 && !rig.flat ? dx : Math.hypot(dx, dy);            // a hat belongs to the head, too
      net.head[i] = 1 - smooth(0.92, 1.28, d);
    }
    if (rig.face) { const [fx, fy, rx, ry] = rig.face, d = ((x - fx) / rx) ** 2 + ((y - fy) / ry) ** 2; net.face[i] = d < 1 ? (1 - d) * (1 - d) : 0; }
    for (const [ex, ey, rx, ry] of rig.eyes || []) {
      const d = ((x - ex) / (rx * 1.35)) ** 2 + ((y - ey) / (ry * 2.6)) ** 2, w = d < 1 ? (1 - d * d) : 0;
      if (w > net.eye[i]) { net.eye[i] = w; net.eyeY[i] = ey; }
    }
    (rig.ears || []).forEach((e, k) => { net['ear' + k][i] = along(x, y, e, 0.12); });
    (rig.arms || []).forEach((e, k) => { net['arm' + k][i] = along(x, y, e, e[4] || 0.13); });
    if (rig.hold) { const [x0, y0, x1, y1] = rig.hold, off = Math.max(x0 - x, x - x1, y0 - y, y - y1); net.arm0[i] = Math.max(net.arm0[i], 1 - smooth(0, 0.035, off)); }      // what he holds does not bend
    if (rig.tail) {                                                                   // the nearest place on the line from root to tip
      let best = 9, t = 0, sum = 0; const p = rig.tail, all = p.slice(1).reduce((s, b, k) => s + Math.hypot(b[0] - p[k][0], b[1] - p[k][1]), 0);
      for (let k = 1; k < p.length; k++) {
        const [ax, ay] = p[k - 1], [bx, by] = p[k], l = Math.hypot(bx - ax, by - ay), u = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l)));
        const d = Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u);
        if (d < best) { best = d; t = (sum + l * u) / all; }
        sum += l;
      }
      net.tail[i] = t * (1 - smooth(rig.thick || 0.075, (rig.thick || 0.075) * 1.7, best));
    }
    (rig.legs || []).forEach(([lx, ly, hip, wide], k) => { net.legs[k][i] = (1 - smooth(ly, hip, y)) * (1 - smooth(wide * 0.8, wide * 1.4, Math.abs(x - lx - (y - ly) * (rig.slant?.[k] || 0)))); });
    if (rig.belly) { const [bx, by, r] = rig.belly, d = Math.hypot(x - bx, y - by) / r; net.belly[i] = d < 1 ? (1 - d * d) : 0; } else net.belly[i] = smooth(0, 0.25, y) * (1 - smooth(high * 0.45, high * 0.75, y));
  }
  return net;
}

// a value that follows its goal like something on a soft spring
class Spring {
  constructor(now = 0, stiff = 90, soft = 13) { Object.assign(this, { now, goal: now, speed: 0, stiff, soft }); }
  step(dt) { for (let left = dt; left > 0; left -= 8) { const h = Math.min(8, left) / 1000; this.speed += ((this.goal - this.now) * this.stiff - this.speed * this.soft) * h; this.now += this.speed * h; } return this.now; }
}

const VERTEX = 'attribute vec2 p;attribute vec2 t;uniform mat3 m;varying vec2 v;void main(){v=t;gl_Position=vec4((m*vec3(p,1.)).xy,0.,1.);}';
const FRAGMENT = 'precision mediump float;varying vec2 v;uniform sampler2D s;uniform float a;void main(){gl_FragColor=texture2D(s,v)*a;}';

export class Puppet {
  // The canvas is a square of two cats: the floor is an eighth above its bottom edge, his middle is its middle.
  constructor(canvas) {
    this.cv = canvas;
    this.v = {
      turn: new Spring(0, 70, 13), nod: new Spring(0, 70, 13), tilt: new Spring(0, 80, 12), lean: new Spring(0, 80, 11), sx: new Spring(1, 260, 15), sy: new Spring(1, 260, 15),
      tail: new Spring(0, 46, 6), ear0: new Spring(0, 320, 17), ear1: new Spring(0, 320, 17), arm0: new Spring(0, 110, 13), arm1: new Spring(0, 110, 13), shut: new Spring(0, 260, 30), flip: new Spring(1, 340, 34),
    };
    this.time = Math.random() * 5000; this.blink = 0; this.blinkIn = 1500; this.step = 0; this.stride = 0; this.spin = 0; this.pivot = 0.5; this.lift = 0; this.alpha = 1; this.name = ''; this.size = 155; this.px = 0;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; });
    canvas.addEventListener('webglcontextrestored', () => { this.setup(); this.skin(); });
    this.setup();
  }

  setup() {
    const gl = this.gl = this.cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) { this.flat = this.cv.getContext('2d'); return; }                         // no 3D on this phone: the picture still moves, only stiffly
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(p); gl.useProgram(p);
    this.at = { p: gl.getAttribLocation(p, 'p'), t: gl.getAttribLocation(p, 't'), m: gl.getUniformLocation(p, 'm'), a: gl.getUniformLocation(p, 'a') };
    const uv = [], order = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) uv.push(i / NX, j / NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * (NX + 1) + i; order.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); }
    this.count = order.length;
    const buffer = (kind, data, use) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, use); return b; };
    buffer(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW); gl.enableVertexAttribArray(this.at.t); gl.vertexAttribPointer(this.at.t, 2, gl.FLOAT, false, 0, 0);
    buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
    this.points = new Float32Array((NX + 1) * (NY + 1) * 2);
    this.pb = buffer(gl.ARRAY_BUFFER, this.points, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(this.at.p); gl.vertexAttribPointer(this.at.p, 2, gl.FLOAT, false, 0, 0);
    this.tex = [0, 1].map(() => gl.createTexture());                                    // eyes open, eyes shut
    for (const t of this.tex) for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, k, w); }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }

  // size = how wide he is while he sits, in points; u = pixels per point
  resize(size, u) {
    this.size = size; this.u = u;
    const px = Math.round(Math.min(960, size * 2 * u * Math.min(3, window.devicePixelRatio || 1)));
    this.cv.style.width = this.cv.style.height = `${size * 2 * u}px`;
    if (px !== this.px) { this.px = px; this.cv.width = this.cv.height = px; this.skin(); }
  }

  // take another pose
  async pose(name) {
    if (name === this.name) return true;
    const want = (this.want = {}), [im, lids] = await Promise.all([picture(`cat/${name}.webp`), picture('cat/lids.webp').catch(() => null)]);
    this.lids = lids;
    if (this.want !== want) return false;                                              // somebody else was quicker
    const rig = rigOf(name), high = im.naturalHeight / im.naturalWidth;
    this.blinkIn = Math.max(this.blinkIn, 700); this.blink = 0;                         // a new face is seen with open eyes first
    Object.assign(this, { name, im, rig, high, net: (NETS[name] ||= makeNet(rig, high)) });
    this.skin();
    return true;
  }
  // the picture in the size in which it is shown, so it is sharp in small, too
  skin() {
    const { gl, im } = this;
    if (!im || !this.px) return;
    const w = Math.max(16, Math.min(im.naturalWidth, Math.ceil(this.px / 2 * this.rig.k * 1.05))), cv = document.createElement('canvas');
    cv.width = w; cv.height = Math.round(w * this.high);
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, cv.width, cv.height);
    const load = (k, from) => { if (!gl) return; gl.bindTexture(gl.TEXTURE_2D, this.tex[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); };
    this.small = cv; load(0, cv);
    this.closed = null;
    if (LIDS[this.name] && this.lids) {                                                // the same picture with closed eyes
      const two = this.closed = document.createElement('canvas'), f = w / im.naturalWidth; two.width = cv.width; two.height = cv.height;
      const d = two.getContext('2d'); d.imageSmoothingQuality = 'high'; d.drawImage(cv, 0, 0);
      for (const [sx, sy, sw, sh, x, y] of LIDS[this.name]) d.drawImage(this.lids, sx, sy, sw, sh, x * f, y * f, sw * f, sh * f);
      load(1, two);
    }
  }

  // ---------- one frame ----------
  frame(dt) {
    if (!this.net) return;
    this.time += dt;
    const v = this.v, s = {};
    for (const k in v) s[k] = v[k].step(dt);
    if (this.closed && (this.blinkIn -= dt) < 0) { this.blink = 1; this.blinkIn = Math.random() < 0.2 ? 260 : 1800 + Math.random() * 4200; }
    this.blink = Math.max(0, this.blink - dt / 190);
    const down = Math.min(1, Math.max(s.shut, Math.sin(Math.min(1, this.blink * 1.15) * Math.PI))), shut = this.closed && down > 0.55, lid = shut ? 0 : Math.min(0.55, down);      // first the eye gets smaller, then the lid is closed
    const breath = Math.sin(this.time / 3300 * TAU), { net, rig, gl } = this;
    // he is turned, squashed and lifted as a whole
    const k = rig.k, a = rig.a, cos = Math.cos(this.spin), sin = Math.sin(this.spin), fx = s.flip * s.sx * k, fy = s.sy * k, py = this.pivot;
    // picture -> cat units -> turned around the pivot -> the square of the canvas (-1..1)
    const m = (x, y) => { const cx = (x - a) * fx, cy = y * fy - py; return [cx * cos - cy * sin, cx * sin + cy * cos + py]; };
    const o = m(0, 0), ex = m(1, 0), ey = m(0, 1), Y = (y) => y - 0.75;
    if (!gl) { this.stiff(o, ex, ey, shut); return; }
    gl.bindTexture(gl.TEXTURE_2D, this.tex[shut ? 1 : 0]);
    this.bend(s, lid, breath);
    gl.viewport(0, 0, this.px, this.px); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix3fv(this.at.m, false, [ex[0] - o[0], ex[1] - o[1], 0, ey[0] - o[0], ey[1] - o[1], 0, o[0], Y(o[1]), 1]);
    gl.uniform1f(this.at.a, this.alpha);
    gl.bufferData(gl.ARRAY_BUFFER, this.points, gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    void net;
  }
  stiff(o, ex, ey, shut) {
    const c = this.flat, h = this.px / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.px, this.px); c.globalAlpha = this.alpha;
    const X = (p) => h + p[0] * h, Y = (p) => h - (p[1] - 0.75) * h, top = [o[0] + (ey[0] - o[0]) * this.high, o[1] + (ey[1] - o[1]) * this.high];
    c.setTransform((X(ex) - X(o)) / this.small.width, (Y(ex) - Y(o)) / this.small.width, (X(o) - X(top)) / this.small.height, (Y(o) - Y(top)) / this.small.height, X(top), Y(top));
    c.drawImage(shut ? this.closed : this.small, 0, 0);
  }

  bend(s, lid, breath) {
    const { net, rig, points } = this, n = net.n, [nx, ny] = rig.neck || [0, 0], side = rig.side || 0;
    const turn = s.turn * (side ? 0.022 : 0.052), nod = s.nod * 0.036, tilt = s.tilt, lean = s.lean, tail = s.tail, walk = this.stride;
    const root = rig.tail?.[0], e0 = rig.ears?.[0], e1 = rig.ears?.[1], a0 = rig.arms?.[0], a1 = rig.arms?.[1], legs = rig.legs || [];
    const swing = legs.map(([, , , , phase]) => { const p = this.step + phase * TAU; return [Math.sin(p) * 0.085 * walk, Math.max(0, Math.cos(p)) * 0.055 * walk]; });
    for (let i = 0; i < n; i++) {
      let x = net.x[i], y = net.y[i], w, dx, dy, c, q;
      if (lid > 0.02 && (w = net.eye[i]) > 0) y = net.eyeY[i] + (y - net.eyeY[i]) * (1 - lid * w * 0.85);
      if ((w = net.face[i]) > 0) { x += turn * w; y += nod * w; }
      if (e0 && (w = net.ear0[i]) > 0 && Math.abs(s.ear0) > 0.004) { c = Math.cos(s.ear0 * w); q = Math.sin(s.ear0 * w); dx = x - e0[0]; dy = y - e0[1]; x = e0[0] + dx * c - dy * q; y = e0[1] + dx * q + dy * c; }
      if (e1 && (w = net.ear1[i]) > 0 && Math.abs(s.ear1) > 0.004) { c = Math.cos(s.ear1 * w); q = Math.sin(s.ear1 * w); dx = x - e1[0]; dy = y - e1[1]; x = e1[0] + dx * c - dy * q; y = e1[1] + dx * q + dy * c; }
      if ((w = net.head[i]) > 0) { const t = tilt * w; c = Math.cos(t); q = Math.sin(t); dx = x - nx; dy = y - ny; x = nx + dx * c - dy * q + turn * 0.35 * w; y = ny + dx * q + dy * c + (nod * 0.3 + breath * 0.004) * w; }
      if (a0 && (w = net.arm0[i]) > 0) { c = Math.cos(s.arm0 * w); q = Math.sin(s.arm0 * w); dx = x - a0[0]; dy = y - a0[1]; x = a0[0] + dx * c - dy * q; y = a0[1] + dx * q + dy * c; }
      if (a1 && (w = net.arm1[i]) > 0) { c = Math.cos(s.arm1 * w); q = Math.sin(s.arm1 * w); dx = x - a1[0]; dy = y - a1[1]; x = a1[0] + dx * c - dy * q; y = a1[1] + dx * q + dy * c; }
      if (root && (w = net.tail[i]) > 0) { const t = tail * w; c = Math.cos(t); q = Math.sin(t); dx = x - root[0]; dy = y - root[1]; x = root[0] + dx * c - dy * q; y = root[1] + dx * q + dy * c; }
      for (let l = 0; l < legs.length; l++) if ((w = net.legs[l][i]) > 0) { x += swing[l][0] * w; y += swing[l][1] * w; }
      w = net.belly[i]; x += (x - rig.a) * breath * 0.012 * w; y *= 1 + breath * 0.0065;
      x += lean * y;
      points[i * 2] = x; points[i * 2 + 1] = y;
    }
  }
}
const NETS = {};

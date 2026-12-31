// Fireworks on a see-through canvas. Every spark is one soft dot of light. The tails come for free: the picture is never wiped,
// it only fades. A second small canvas can show the sky upside down on the water. Places are in stage points (393 x 852).
const TAU = Math.PI * 2;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const one = (list) => list[Math.floor(Math.random() * list.length)];

const LIGHT = { gold: '#ffc861', white: '#fff1cf', red: '#ff4d57', pink: '#ff7ec2', violet: '#b07cff', blue: '#4fbcff', green: '#6df58f', orange: '#ff9136' };
const PAIRS = [['gold', 'white'], ['red', 'gold'], ['pink', 'violet'], ['blue', 'white'], ['green', 'gold'], ['violet', 'blue'], ['orange', 'gold'], ['red', 'white'], ['pink', 'gold']];

const dots = {};
function dot(name) {
  if (dots[name]) return dots[name];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32), hex = LIGHT[name];
  g.addColorStop(0, '#fff'); g.addColorStop(0.1, '#fff'); g.addColorStop(0.24, hex); g.addColorStop(0.46, hex + '4a'); g.addColorStop(1, hex + '00');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return (dots[name] = cv);
}

// ---------- pictures in the sky: points between -1 and 1, some with a colour of their own ----------
const line = (n, x0, y0, x1, y1, colour) => Array.from({ length: n }, (_, k) => [x0 + (x1 - x0) * k / Math.max(1, n - 1), y0 + (y1 - y0) * k / Math.max(1, n - 1), colour]);
const curve = (n, f, colour) => Array.from({ length: n }, (_, k) => [...f(k / n * TAU), colour]);
const corners = Array.from({ length: 10 }, (_, k) => { const a = k * TAU / 10 - TAU / 4, r = k % 2 ? 0.42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
const SHAPES = {
  heart: curve(46, (t) => [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16.5]),
  star: corners.flatMap(([x, y], k) => { const [a, b] = corners[(k + 1) % 10]; return line(6, x, y, a, b).slice(0, 5); }),
  cat: [
    ...curve(40, (t) => [Math.cos(t) * 0.8, 0.12 + Math.sin(t) * 0.68], 'orange').filter(([x, y]) => !(y < -0.36 && Math.abs(x) > 0.24 && Math.abs(x) < 0.68)),
    ...[-1, 1].flatMap((s) => [...line(6, s * 0.7, -0.24, s * 0.66, -0.98, 'orange'), ...line(6, s * 0.6, -0.9, s * 0.25, -0.54, 'orange'), ...line(3, s * 0.56, -0.55, s * 0.6, -0.72, 'pink'),
      ...curve(7, (t) => [s * 0.32 + Math.cos(t) * 0.1, 0 + Math.sin(t) * 0.12], 'green'), ...line(4, s * 0.46, 0.27, s * 1.12, 0.17, 'white'), ...line(4, s * 0.46, 0.39, s * 1.1, 0.45, 'white'),
      ...line(4, s * 0.04, 0.36, s * 0.24, 0.4, 'gold')]),
    [-0.05, 0.22, 'pink'], [0.05, 0.22, 'pink'], [0, 0.29, 'pink'],
  ],
};
function digit(ch) {
  const cv = document.createElement('canvas'); cv.width = 90; cv.height = 120;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.font = '900 118px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(ch, 45, 64);
  const d = c.getImageData(0, 0, 90, 120).data, out = [];
  for (let y = 4; y < 120; y += 9) for (let x = 4; x < 90; x += 9) if (d[(y * 90 + x) * 4 + 3] > 130) out.push([(x - 45) / 45, (y - 60) / 45]);
  return out;
}

export class Fireworks {
  // horizon, deep: where the water begins and how far it is shown. most = how many sparks at the same time
  constructor(canvas, { water = null, horizon = 416, deep = 311, most = 1300, sharp = 2 } = {}) {
    this.cv = canvas; this.c = canvas.getContext('2d'); this.water = water; this.wc = water?.getContext('2d');
    Object.assign(this, { horizon, deep, most, sharp });
    this.sparks = []; this.rockets = []; this.plan = []; this.time = 0; this.on = false; this.rest = 0; this.idle = 0;
    this.heard = null;                       // (what, size) for the sounds
    this.beat = (t) => this.frame(t);
  }
  // u = pixels per stage point, h = height of the screen in pixels. The stage stands on the bottom edge.
  size(w, h, u) {
    const q = this.q = Math.min(this.sharp, window.devicePixelRatio || 1);
    Object.assign(this, { w, h, u, oy: h - 852 * u });
    this.cv.width = Math.round(w * q); this.cv.height = Math.round(h * q);
    if (this.water) { this.water.width = Math.round(w / 2); this.water.height = Math.round(this.deep * u / 2); }
  }
  start() { if (this.on) return; this.on = true; this.last = performance.now(); requestAnimationFrame(this.beat); }
  stop() { this.on = false; this.sparks.length = this.rockets.length = this.plan.length = 0; this.wipe(); }
  wipe() { this.c.clearRect(0, 0, this.cv.width, this.cv.height); this.wc?.clearRect(0, 0, this.water.width, this.water.height); }
  at(ms, f) { this.plan.push([this.time + ms, f]); }                                  // do something later, in the time of the show

  // ---------- rockets ----------
  launch(x, y, kind = 'ball', colours = one(PAIRS), { size = 1, from = null, ms = 880, points = null, quiet = false } = {}) {
    const [x0, y0] = from || [x + rnd(-46, 46), 700];
    this.rockets.push({ x0, y0, x, y, kind, colours, size, ms: ms * rnd(0.92, 1.08), t: 0, sway: rnd(-3, 3), points, quiet });
    if (!quiet) this.heard?.('launch', size);
    this.start();
  }

  add(x, y, vx, vy, ms, name, size, more) {
    if (this.sparks.length >= this.most) return;
    this.sparks.push({ x, y, vx, vy, ms, life: 1, age: 0, dot: dot(name), size, drag: 0.0022, g: 0.00009, glitter: false, pop: false, late: false, ...more });
  }

  burst(x, y, kind, colours, size = 1, points = null, quiet = false) {
    const [a, b] = colours, less = calm ? 0.5 : Math.min(1, 1.25 - this.sparks.length / this.most), R = 104 * size, fine = Math.min(1, 0.3 + size * 0.75);      // a small one has smaller sparks
    const ball = (n, from, to, name, ms, more = {}) => {
      n = Math.round(n * less);
      for (let k = 0; k < n; k++) {
        const t = (k + Math.random()) / n * TAU, r = Math.sqrt(rnd(from * from, to * to)) * R, d = more.drag || 0.0022;
        this.add(x, y, Math.cos(t) * r * d, Math.sin(t) * r * d, ms * rnd(0.75, 1.15), name, rnd(2.3, 3.2) * fine, more);
      }
    };
    const draw = (list, r, ms, more = {}) => {
      const d = 0.0042;
      for (const [px, py, own] of size < 0.6 ? list.filter((_, k) => k % 2 === 0) : list) this.add(x, y, px * r * d, py * r * d, ms * rnd(0.92, 1.05), own || a, 2.9 * fine, { drag: d, g: 0.00016, late: true, ...more });
    };
    if (kind === 'ball') { ball(58 * size, 0.62, 1, a, 1650); ball(34 * size, 0, 0.6, b, 1350); }
    if (kind === 'ring') {
      const n = Math.round(Math.max(18, 44 * Math.min(1, size))), tilt = rnd(-0.5, 0.5), flat = rnd(0.3, 0.85), d = 0.0022;
      for (let k = 0; k < n; k++) { const t = k / n * TAU, px = Math.cos(t), py = Math.sin(t) * flat; this.add(x, y, (px * Math.cos(tilt) - py * Math.sin(tilt)) * R * 1.1 * d, (px * Math.sin(tilt) + py * Math.cos(tilt)) * R * 1.1 * d, rnd(1500, 1700), a, 3 * fine, {}); }
      ball(30 * Math.min(1, size), 0, 0.52, b, 1350);
    }
    if (kind === 'willow') { ball(52 * size, 0.2, 1, 'gold', 2900, { drag: 0.0017, g: 0.00014, glitter: true }); ball(16, 0, 0.5, 'white', 1500, { glitter: true }); }
    if (kind === 'crackle') ball(44 * size, 0.3, 1, a, 1250, { pop: b });
    if (kind === 'palm') for (let k = 0, n = 9; k < n; k++) { const t = -TAU / 4 + (k - (n - 1) / 2) * 0.62 + rnd(-0.1, 0.1); for (let q = 0; q < 7; q++) { const v = R * (0.45 + q * 0.11) * 0.002; this.add(x, y, Math.cos(t) * v, Math.sin(t) * v, 1500 + q * 130, q > 4 ? b : a, 2 + q * 0.24, { drag: 0.002, g: 0.00015, glitter: q < 5 }); } }
    if (SHAPES[kind]) draw(SHAPES[kind], 78 * size, 2300);
    if (kind === 'points') draw(points, 45 * size, 3700, { g: 0.0002, glitter: true });
    this.light(x, y, 30 * size, 0.8 * fine, 'white'); this.light(x, y, 230 * size, calm ? 0.08 : 0.22, a);
    this.idle = 0;
    if (!quiet) this.heard?.('burst', size, kind);
  }
  // one short flash that lights up the sky and fades with the picture
  light(x, y, r, alpha, name) {
    const { c, q, u } = this, s = r * u * q;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha;
    c.drawImage(dot(name), x * u * q - s, (y * u + this.oy) * q - s, s * 2, s * 2);
  }
  // the year, one rocket for every digit
  year(number, y = 235, size = 1) {
    const text = String(number), wide = 78 * size, x0 = 196.5 - (text.length - 1) / 2 * wide;
    [...text].forEach((ch, k) => this.launch(x0 + k * wide, y, 'points', [['gold'], ['white'], ['gold'], ['white']][k % 4], { size, ms: 900, points: digit(ch), from: [196 + (k - 1.5) * 26, 700], quiet: k > 0 }));
  }
  // a finger draws with light: a line that glows for three seconds, long enough for a heart or a short word, and sparks that fly off
  trace(x, y) {
    this.add(x + rnd(-1, 1), y + rnd(-1, 1), 0, 0, rnd(2700, 3300), one(['gold', 'white']), 3.1, { g: 0.000004, late: true, glitter: true });
    for (let k = 0; k < 2; k++) { const t = rnd(0, TAU), v = rnd(0.01, 0.07); this.add(x, y, Math.cos(t) * v, Math.sin(t) * v, rnd(500, 1300), one(['gold', 'white', 'gold', 'orange']), rnd(1.4, 2.6), { glitter: true, g: 0.00006 }); }
    this.start();
  }
  // something for the endless part: any rocket, anywhere in the sky
  any(size = 1) { this.launch(rnd(66, 327), rnd(120, 300), one(['ball', 'ball', 'ring', 'willow', 'crackle', 'palm', 'heart', 'star']), one(PAIRS), { size: size * rnd(0.72, 1.05) }); }

  // ---------- time ----------
  frame(now) {
    if (!this.on) return;
    const dt = Math.min(40, now - this.last), { c, cv, u, q, oy } = this;
    this.last = now; this.time += dt; this.rest += dt; this.idle += dt;
    for (let k = this.plan.length - 1; k >= 0; k--) if (this.plan[k][0] <= this.time) { const [[, f]] = this.plan.splice(k, 1); f(); }
    if (this.rest > 30) { c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1 - Math.pow(0.8, this.rest / 30); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); this.rest = 0; }      // never less than a fifth, or a grey haze stays behind
    for (let k = this.rockets.length - 1; k >= 0; k--) {
      const r = this.rockets[k];
      r.t += dt / r.ms;
      const t = Math.min(1, r.t), e = 1 - (1 - t) * (1 - t), x = r.x0 + (r.x - r.x0) * e + Math.sin(t * 11) * r.sway * (1 - t), y = r.y0 + (r.y - r.y0) * e;
      for (let n = 0; n < 2; n++) this.add(x, y + n * 3, rnd(-0.012, 0.012), rnd(0.01, 0.05), rnd(180, 460), 'gold', rnd(1.1, 2), { glitter: true, drag: 0.001 });
      if (t >= 1) { this.rockets.splice(k, 1); this.burst(r.x, r.y, r.kind, r.colours, r.size, r.points, r.quiet); }
    }
    c.globalCompositeOperation = 'lighter';
    const scale = u * q, list = this.sparks, bright = Math.min(1.7, dt / 16.7);               // the same light at 60 and at 120 pictures a second
    let keep = 0;
    for (let k = 0; k < list.length; k++) {
      const p = list[k];
      p.life -= dt / p.ms; p.age += dt;
      if (p.life <= 0) { if (p.pop) for (let n = 0; n < 3; n++) { const a = rnd(0, TAU); list.push({ ...p, life: 1, ms: rnd(120, 260), vx: Math.cos(a) * 0.06, vy: Math.sin(a) * 0.06, dot: dot(p.pop), pop: false, size: 2.4, glitter: true }); } continue; }
      const f = Math.exp(-p.drag * dt);
      p.vx *= f; p.vy = p.vy * f + (p.late && p.life > 0.42 ? 0 : p.g * dt);
      p.x += p.vx * dt; p.y += p.vy * dt;
      // light adds up where a spark hangs still, so the slow ones are drawn fainter: they keep their colour
      const a = (p.life > 0.36 ? 1 : p.life / 0.36) * (p.glitter ? 0.2 + Math.random() * 0.8 : 1) * Math.min(0.95, 0.2 + Math.hypot(p.vx, p.vy) * 5.5) * Math.min(1, 0.25 + p.age / 130), s = p.size * scale * 2.7 * (0.65 + 0.35 * p.life);
      c.globalAlpha = Math.min(1, a * bright);
      c.drawImage(p.dot, p.x * scale - s, (p.y * u + oy) * q - s, s * 2, s * 2);
      list[keep++] = p;
    }
    list.length = keep;
    c.globalAlpha = 1;
    if (this.water) this.mirror();
    if (keep || this.rockets.length || this.plan.length) this.idle = 0;
    else if (this.idle > 900) { this.on = false; this.wipe(); return; }              // nothing left to see: rest until the next rocket
    requestAnimationFrame(this.beat);
  }
  // the sky on the water, in strips that sway. The page shows this canvas upside down.
  mirror() {
    const { cv, water: w, wc, u, q } = this, n = 24, h = this.deep * u * q, top = ((this.horizon - this.deep) * u + this.oy) * q;
    wc.globalCompositeOperation = 'copy'; wc.globalAlpha = 1;
    wc.fillStyle = 'rgba(0,0,0,0)'; wc.fillRect(0, 0, w.width, w.height);
    wc.globalCompositeOperation = 'source-over';
    for (let k = 0; k < n; k++) {
      const near = 1 - k / n, sway = Math.sin(this.time / 380 + k * 1.9) * (0.6 + near * 4.4) * u / 2;
      wc.drawImage(cv, 0, top + h * k / n, cv.width, h / n + 1, sway, w.height * k / n, w.width, w.height / n + 1);
    }
  }
}

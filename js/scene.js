// Draws the room and the pile, finds what a finger touches, and moves things about.
// Positions are in stage points: one screen is 393 wide and 852 high, and the room stands on the bottom edge of the screen.
// A room can be wider than the screen. view says which part of it is shown: a swipe moves it, two fingers make it bigger or smaller.
import { pics, catalog } from './assets.js';
import { STAGE_W, STAGE_H } from './engine.js';

export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HIGH = 912;                            // how high the pictures of the rooms are, in points
const BACK = 0.82;                           // a wide room is seen from a little further away, so the wall shows below the shelf
const SHADE = 0.4;                           // how dark a thing is while something lies on it
const between = (v, a, b) => Math.max(a, Math.min(b, v));
// pulled over the edge, the room gives way less and less
const give = (d) => 64 * (1 - 1 / (d * 0.55 / 64 + 1));
const rubber = (v, a, b) => (v < a ? a - give(a - v) : v > b ? b + give(v - b) : v);

// the colour at the top of a room, for what is above it
const tops = new WeakMap();
function ceiling(im) {
  if (!tops.has(im)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1;
    const c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, im.naturalWidth, 12, 0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
    tops.set(im, `rgb(${r},${g},${b})`);
  }
  return tops.get(im);
}

// a flat dark copy of a sheet, a quarter of its size: it is laid over the things that have something on top of them
const darks = {};
function darkOf(room) {
  const im = pics[`atlas/${room}.webp`];
  if (darks[room]?.im === im) return darks[room].cv;
  const cv = document.createElement('canvas');
  cv.width = Math.round(im.naturalWidth / 4); cv.height = Math.round(im.naturalHeight / 4);
  const c = cv.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'source-in'; c.fillStyle = '#2a1440'; c.fillRect(0, 0, cv.width, cv.height);
  for (const r of Object.keys(darks)) if (!pics[`atlas/${r}.webp`]) delete darks[r];
  darks[room] = { im, cv };
  return cv;
}

export class Scene {
  constructor(stage, back, front) {
    this.stage = stage; this.back = back; this.front = front;
    this.c = back.getContext('2d'); this.f = front.getContext('2d');
    this.view = { z: 1, x: 0, y: 0 }; this.W = STAGE_W; this.lit = new Float32Array(0); this.flat = false;
    this.glide = null; this.raw = null; this.cam = null; this.drift = 0; this.onMove = null;
    this.tweens = new Set(); this.flyers = new Set(); this.bits = [];
    this.off = new Map();                    // small movements of single things: { x, y, rot, scale, glow }
    this.hidden = new Set();                 // things that are flying and not drawn in the pile
    this.decor = [];                         // things that are back in their place: { sprite, x, y, size, pop }
    this.dim = 0; this.clock = null; this.game = null; this.room = null; this.bgTop = -60;
    this.dirty = true; this.running = false;
    this.layout();
  }

  // ---------- size of the screen ----------
  layout() {
    // measured, not asked: an installed app on an iPhone can report a wrong window height for a moment after the start
    const safeTop = document.getElementById('probe')?.offsetHeight || 0;
    const vw = document.body.clientWidth, vh = document.body.clientHeight;
    // the boxes and the shelf need 225 points at the top, the floor 560 at the bottom; the wall between them may shrink
    const u = Math.min(vw / STAGE_W, (vh - safeTop) / (225 + 560));
    this.u = u; this.w = Math.round(STAGE_W * u); this.h = vh; this.vw = vw;
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    this.oy = vh - STAGE_H * u;
    document.documentElement.style.fontSize = 10 * u + 'px';
    this.stage.style.width = this.w + 'px';
    for (const cv of [this.back, this.front]) {
      cv.width = Math.round(this.w * this.dpr); cv.height = Math.round(this.h * this.dpr);
      cv.style.width = this.w + 'px'; cv.style.height = this.h + 'px';
    }
    this.redraw();
  }

  set(level, game, room) {
    this.game = game; this.level = level; this.room = room; this.W = game ? game.width : STAGE_W;
    this.view = { z: 1, x: 0, y: 0 }; this.glide = this.raw = this.cam = null; this.drift = 0;
    this.lit = new Float32Array(game ? game.things.length : 0).fill(1); this.flat = false;
    this.off.clear(); this.hidden.clear(); this.tweens.clear(); this.flyers.clear(); this.bits = []; this.decor = [];
    this.moved();
  }

  // stage point -> place on the screen inside the stage element
  screen(x, y) { const { z, x: px, y: py } = this.view; return [(x * z + px) * this.u, (y * z + py) * this.u + this.oy]; }
  point(sx, sy) { const { z, x: px, y: py } = this.view; return [(sx / this.u - px) / z, ((sy - this.oy) / this.u - py) / z]; }

  // ---------- looking around ----------
  get wide() { return this.W > STAGE_W + 1; }
  get rest() { return this.wide ? BACK : 1; }                                       // the normal size while playing
  get smallest() { return this.wide ? 0.66 : 1; }
  get canPan() { return this.view.z > 1.01 || this.W * this.view.z > STAGE_W + 1; }
  limits() {
    const { z } = this.view, y = STAGE_H * (1 - z);                                 // small rooms stand on the bottom edge
    return { x0: Math.min(0, STAGE_W - this.W * z), x1: 0, y0: y, y1: Math.max(0, y) };
  }
  moved() { this.redraw(); this.onMove?.(); }
  fence() {
    const v = this.view, l = this.limits();
    v.x = between(v.x, l.x0, l.x1); v.y = between(v.y, l.y0, l.y1);
    this.moved();
  }
  zoom(z, sx, sy) {
    const [x, y] = this.point(sx, sy);
    this.glide = this.cam = null;
    this.view.z = z = between(z, this.smallest, 2.8);
    this.view.x = sx / this.u - x * z; this.view.y = (sy - this.oy) / this.u - y * z;
    this.fence();
  }
  // a finger takes hold of the room. Returns how fast it was still moving.
  grab() { const g = this.glide, fast = g ? Math.hypot(g.x, g.y) : 0; this.glide = this.cam = null; this.raw = { x: this.view.x, y: this.view.y }; return fast; }
  drag(dx, dy) {
    const v = this.view, l = this.limits(), r = (this.raw ||= { x: v.x, y: v.y });
    r.x += dx / this.u; r.y += dy / this.u;
    v.x = rubber(r.x, l.x0, l.x1); v.y = rubber(r.y, l.y0, l.y1);
    this.moved();
  }
  // the finger lets go: the room rolls on, or springs back from the edge. Speeds in pixels per millisecond.
  drop(vx, vy) {
    const v = this.view, l = this.limits(), x = between(v.x, l.x0, l.x1), y = between(v.y, l.y0, l.y1);
    this.raw = null;
    if (x !== v.x || y !== v.y) { this.fly2(x, y, 260); return; }
    if (Math.hypot(vx, vy) > 0.15) { this.glide = { x: between(vx / this.u, -3.2, 3.2), y: between(vy / this.u, -3.2, 3.2) }; this.run(); }
  }
  roll(dt) {
    const v = this.view, l = this.limits();
    if (this.drift) { v.x = between(v.x - this.drift * dt, l.x0, l.x1); this.moved(); return; }
    const g = this.glide, x = v.x + g.x * dt, y = v.y + g.y * dt, slow = Math.exp(-dt / 330);
    v.x = between(x, l.x0, l.x1); v.y = between(y, l.y0, l.y1);
    g.x = v.x === x ? g.x * slow : 0; g.y = v.y === y ? g.y * slow : 0;
    if (Math.abs(g.x) + Math.abs(g.y) < 0.015) this.glide = null;
    this.moved();
  }
  // the camera moves by itself, until a finger takes over
  camera(ms, step, delay = 0) { const me = (this.cam = {}); this.glide = null; return this.tween(ms, (k) => { if (this.cam === me) { step(k); this.moved(); } }, delay, true); }
  fly2(x, y, ms = 420, z = this.view.z) { const v = this.view, a = { ...v }; return this.camera(ms, (k) => { const e = ease.inOut(k); v.z = a.z + (z - a.z) * e; v.x = a.x + (x - a.x) * e; v.y = a.y + (y - a.y) * e; }); }
  // back to the normal size (or to size z), without losing the place
  showAll(z = this.rest, ms = 300) {
    const v = this.view, mid = (STAGE_W / 2 - v.x) / v.z;
    if (Math.abs(v.z - z) < 0.001) return Promise.resolve();
    return this.fly2(between(STAGE_W / 2 - mid * z, Math.min(0, STAGE_W - this.W * z), 0), STAGE_H * (1 - z), ms, z);
  }
  // -1 = further left, 1 = further right, 0 = on the screen
  side(i) { const sx = this.game.things[i].x * this.view.z + this.view.x; return sx < 18 ? -1 : sx > STAGE_W - 18 ? 1 : 0; }
  // bring a place into the middle, but only when it is not well in sight
  goTo(x, y = null, margin = 70) {
    const v = this.view, l = this.limits(), sx = x * v.z + v.x, sy = y === null ? 560 : y * v.z + v.y;
    const okX = sx > margin && sx < STAGE_W - margin, okY = v.z <= 1.01 || (sy > 330 && sy < 800);
    const nx = okX ? v.x : between(STAGE_W / 2 - x * v.z, l.x0, l.x1), ny = okY ? v.y : between(560 - y * v.z, l.y0, l.y1);
    const far = Math.hypot(nx - v.x, ny - v.y);
    return far < 1 ? Promise.resolve() : this.fly2(nx, ny, between(240 + far * 0.55, 300, 900));
  }
  lookAt(i) { const t = this.game.things[i]; return this.goTo(t.x, t.y); }
  // walk along the whole wall, from the nearer end to the other one
  async stroll() {
    if (!this.wide) return;
    const lo = STAGE_W - this.W, near = this.view.x < (STAGE_W - this.W * this.view.z) / 2 ? lo : 0;
    await this.fly2(near, 0, between(Math.abs(this.view.x - near) * 1.1, 60, 420), 1);
    await this.fly2(lo - near, 0, 500 + 480 * this.W / STAGE_W, 1);
  }

  // ---------- what is under the finger ----------
  // A finger is wide: when it lands on something nobody asked for, but touches a wanted thing close by, take the wanted one.
  hit(sx, sy, wanted) {
    const [x, y] = this.point(sx, sy);
    const { pile } = this.game;
    const exact = pile.at(x, y);
    if (exact >= 0 && wanted(exact)) return exact;
    const reach = 9 / this.view.z;
    let near = -1, nearWanted = -1, d1 = 1e9, d2 = 1e9;
    for (let a = 0; a < 16; a++) for (const r of [reach * 0.5, reach, reach * 1.7]) {
      const i = pile.at(x + Math.cos(a * Math.PI / 8) * r, y + Math.sin(a * Math.PI / 8) * r);
      if (i < 0) continue;
      if (r < d1) { d1 = r; near = i; }
      if (r <= reach && r < d2 && wanted(i) && pile.isFree(i)) { d2 = r; nearWanted = i; }
    }
    if (nearWanted >= 0) return nearWanted;
    return exact >= 0 ? exact : near;
  }

  // ---------- time ----------
  redraw() { this.dirty = true; this.run(); }
  run() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }
  frame(now) {
    const dt = Math.min(50, now - this.last); this.last = now;
    for (const t of [...this.tweens]) {
      t.time += dt;
      if (t.time < 0) continue;
      const k = Math.min(1, t.time / t.ms);
      t.step(k);
      this.dirty = true;
      if (k >= 1) { this.tweens.delete(t); t.done?.(); }
    }
    if (this.glide || this.drift) this.roll(dt);
    const fading = this.light(dt);
    if (this.dirty || fading) { this.dirty = false; this.draw(); }
    const busy = this.flyers.size || this.bits.length;
    if (busy || this.frontUsed) this.drawFront(dt);
    this.frontUsed = !!busy;
    if (this.tweens.size || busy || fading || this.glide || this.drift || this.frontUsed || this.dirty) requestAnimationFrame((t) => this.frame(t));
    else this.running = false;
  }
  tween(ms, step, delay = 0, camera = false) {
    return new Promise((done) => { this.tweens.add({ time: -delay, ms: calm ? Math.min(ms, 160) : ms, step, done, camera }); this.run(); });
  }

  // What can be taken is bright. What has something on top of it lies in the shade, and lights up when it comes free.
  light(dt) {
    const { game, lit } = this;
    if (!game || this.flat) return false;
    let busy = false;
    for (let i = 0; i < lit.length; i++) {
      if (game.where[i] !== 'room') continue;
      const goal = game.pile.isFree(i) ? 1 : 0;
      if (lit[i] === goal) continue;
      lit[i] = between(lit[i] + (goal ? dt : -dt) / 240, 0, 1);
      busy = true;
    }
    return busy;
  }

  // ---------- drawing ----------
  draw() {
    const { c, dpr, u, view, game, room, W } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    const k = u * dpr * view.z, X = view.x * u * dpr, Y = (view.y * u + this.oy) * dpr;
    const im = room && pics[`rooms/${room}${this.wide ? '_wide' : ''}.webp`];
    c.fillStyle = im ? ceiling(im) : '#e9c79a'; c.fillRect(0, 0, this.back.width, this.back.height);
    if (im) {
      const h = this.wide ? HIGH : STAGE_W * im.naturalHeight / im.naturalWidth, full = im.naturalWidth / im.naturalHeight * h;
      const top = STAGE_H - h, left = (W - full) / 2;                            // it stands on the bottom edge; a level shows the middle of it
      c.setTransform(k, 0, 0, k, X, Y);
      c.imageSmoothingQuality = 'high';
      c.drawImage(im, left, top, full, h);
      if (this.clock) this.hands(c, this.clock);
      for (const d of this.decor) this.standing(c, d, k, X, Y);
      c.setTransform(k, 0, 0, k, X, Y);
      if (this.dim > 0.004) { c.fillStyle = `rgba(38,26,54,${this.dim})`; c.fillRect(left - 100, top - 600, full + 200, h + 600); }
    }
    if (!game) return;
    const { things, where } = game;
    for (let i = 0; i < things.length; i++) {
      if (where[i] !== 'room' || this.hidden.has(i)) continue;
      const t = things[i], o = this.off.get(i), x = X + (t.x + (o?.x || 0)) * k;
      if (x < -110 * k || x > this.back.width + 110 * k) continue;               // not on the screen
      this.thing(c, t, o, k, X, Y, this.flat ? 0 : (1 - this.lit[i]) * SHADE);
    }
  }

  // the hands of the clock on the terrace. at = [x, y, radius], min = minutes since midnight
  hands(c, { at: [x, y, r], min }) {
    c.save();
    c.translate(x, y); c.lineCap = 'round';
    for (const [turn, long, thick] of [[min / 720, 0.5, 0.13], [min / 60, 0.76, 0.09]]) { c.save(); c.rotate(turn % 1 * Math.PI * 2); c.strokeStyle = '#4a2612'; c.lineWidth = r * thick; c.beginPath(); c.moveTo(0, r * 0.12); c.lineTo(0, -r * long); c.stroke(); c.restore(); }
    c.fillStyle = '#e5533d'; c.beginPath(); c.arc(0, 0, r * 0.1, 0, 7); c.fill();
    c.restore();
  }

  standing(c, d, k, X, Y) {
    const s = catalog.shapes[d.sprite], im = pics[`atlas/${s.room}.webp`], sh = pics[`atlas/${s.room}_s.webp`];
    if (!im) return;
    const z = d.size / Math.max(s.w, s.h) * d.pop * k, x = X + d.x * k, y = Y + (d.y - s.h * d.size / Math.max(s.w, s.h) / 2) * k;
    if (sh) {
      const [sx, sy, sw, shh, pad] = s.shadow, q = 4 / s.px;
      c.globalAlpha = 0.5;
      c.setTransform(z, 0, 0, z, x + 1.2 * k, y + 2 * k);
      c.drawImage(sh, sx, sy, sw, shh, -s.w / 2 - pad * q, -s.h / 2 - pad * q, sw * q, shh * q);
      c.globalAlpha = 1;
    }
    c.setTransform(z, 0, 0, z, x, y);
    c.drawImage(im, ...s.at, -s.w / 2, -s.h / 2, s.w, s.h);
  }
  // put a thing back where it belongs, with a small hop
  settleIn(d) {
    d.pop = 0;
    this.decor.push(d);
    this.decor.sort((a, b) => a.y - b.y);
    this.tween(420, (t) => { d.pop = Math.max(0.01, ease.back(t)); });
  }

  thing(c, t, o, k, X, Y, shade = 0) {
    const s = catalog.shapes[t.sprite];
    const im = pics[`atlas/${s.room}.webp`], sh = pics[`atlas/${s.room}_s.webp`];
    if (!im) return;
    const x = t.x + (o?.x || 0), y = t.y + (o?.y || 0), rot = t.rot + (o?.rot || 0), scale = t.scale * (o?.scale ?? 1);
    const cos = Math.cos(rot) * k * scale, sin = Math.sin(rot) * k * scale, f = t.flip ? -1 : 1;
    const lift = 1 + (o?.lift || 0);
    if (o?.alpha !== undefined) c.globalAlpha = o.alpha;
    if (sh) {                                                                    // the soft shadow it throws on whatever lies below
      const [sx, sy, sw, shh, pad] = s.shadow, q = 4 / s.px;                     // shadow pictures are a quarter of the size
      c.globalAlpha *= 0.62;
      c.setTransform(cos * f, sin * f, -sin, cos, X + (x + 1.6 * lift) * k, Y + (y + 4.2 * lift) * k);
      c.drawImage(sh, sx, sy, sw, shh, -s.w / 2 - pad * q, -s.h / 2 - pad * q, sw * q, shh * q);
      c.globalAlpha = o?.alpha ?? 1;
    }
    c.setTransform(cos * f, sin * f, -sin, cos, X + x * k, Y + y * k);
    const [ax, ay, aw, ah] = s.at;
    if (o?.glow) this.glow(c, s, o.glow);
    c.drawImage(im, ax, ay, aw, ah, -s.w / 2, -s.h / 2, s.w, s.h);
    if (shade > 0.01) { c.globalAlpha = shade; c.drawImage(darkOf(s.room), ax / 4, ay / 4, aw / 4, ah / 4, -s.w / 2, -s.h / 2, s.w, s.h); }
    c.globalAlpha = 1;
  }

  // a bright rim around a thing: its own shape, a little larger, in one colour
  glow(c, s, g) {
    const key = g.color;
    this.rims ||= new Map();
    let rim = this.rims.get(s);
    if (!rim || rim.key !== key) {
      const m = 10, cv = document.createElement('canvas');
      cv.width = s.at[2] + m * 2; cv.height = s.at[3] + m * 2;
      const r = cv.getContext('2d'), im = pics[`atlas/${s.room}.webp`];
      for (let a = 0; a < 16; a++) r.drawImage(im, ...s.at, m + Math.cos(a * Math.PI / 8) * 8, m + Math.sin(a * Math.PI / 8) * 8, s.at[2], s.at[3]);
      r.globalCompositeOperation = 'source-in'; r.fillStyle = key; r.fillRect(0, 0, cv.width, cv.height);
      rim = { key, cv, m };
      if (this.rims.size > 24) this.rims.clear();
      this.rims.set(s, rim);
    }
    const old = c.globalAlpha, q = 1 / s.px;
    c.globalAlpha = old * g.a;
    c.drawImage(rim.cv, -s.w / 2 - rim.m * q, -s.h / 2 - rim.m * q, rim.cv.width * q, rim.cv.height * q);
    c.globalAlpha = old;
  }

  set1(i, o) { if (o) this.off.set(i, o); else this.off.delete(i); this.dirty = true; }

  // ---------- small movements in the pile ----------
  press(i) { this.set1(i, { scale: 1.07, lift: 0.8, y: -2 }); this.run(); }
  release(i) { if (this.off.has(i)) { this.set1(i, null); this.run(); } }
  async wiggle(i) { await this.tween(380, (k) => this.set1(i, { rot: Math.sin(k * Math.PI * 5) * 0.13 * (1 - k) })); this.set1(i, null); }
  async hop(i, delay = 0) { await this.tween(420, (k) => this.set1(i, { y: -13 * Math.sin(k * Math.PI), scale: 1 + 0.07 * Math.sin(k * Math.PI), lift: Math.sin(k * Math.PI) * 2, glow: { color: '#fff6dc', a: Math.sin(k * Math.PI) } }), delay); this.set1(i, null); }
  // what lay around the thing that was just taken settles a little
  settle(x, y, r) {
    const { things, where } = this.game;
    things.forEach((t, i) => {
      if (where[i] !== 'room' || this.off.has(i)) return;
      const d = Math.hypot(t.x - x, t.y - y);
      if (d > r || d < 1) return;
      const f = 1 - d / r, turn = (t.x > x ? 1 : -1) * 0.07 * f;
      this.tween(330, (k) => this.set1(i, { rot: turn * Math.sin(k * Math.PI * 2) * (1 - k), y: 2.4 * f * Math.sin(k * Math.PI) })).then(() => this.set1(i, null));
    });
  }
  // a gentle light on a thing the player is looking for
  async shine(i, times = 3) {
    await this.tween(times * 620, (k) => this.set1(i, { scale: 1 + 0.06 * Math.abs(Math.sin(k * Math.PI * times)), glow: { color: '#ffe27a', a: Math.abs(Math.sin(k * Math.PI * times)) } }));
    this.set1(i, null);
  }

  // The mess tumbles in at the start of a level. In a wide room the camera walks from the far end to the near one while it falls.
  async tumble(onLand) {
    const { things, where, W } = Object.assign({ W: this.W }, { things: this.game.things, where: this.game.where });
    const waits = [], n = things.length, walk = this.wide ? 750 + 430 * W / STAGE_W : 0, per = Math.min(16, (this.wide ? 420 : 900) / n);
    this.flat = true;                                                              // no shade while everything is in the air
    if (walk) { const lo = STAGE_W - W; this.view.x = lo; waits.push(this.camera(walk, (k) => { this.view.x = lo * (1 - ease.inOut(k)); }, 420)); }
    things.forEach((t, i) => {
      if (where[i] !== 'room') return;
      const delay = i * per + (1 - t.x / W) * walk * 0.86 + Math.random() * 90, spin = (Math.random() - 0.5) * 2.4, from = -(t.y + 160 + Math.random() * 120);
      this.off.set(i, { y: -2000 });
      waits.push(this.tween(620, (k) => { const e = ease.bounce(k); this.set1(i, { y: from * (1 - e), rot: spin * (1 - Math.min(1, k * 1.5)), lift: 3 * (1 - e) }); }, delay).then(() => { this.set1(i, null); onLand?.(i); }));
    });
    await Promise.all(waits);
    this.flat = false;
    this.run();
  }

  // a second load pours out of a box that comes in from the side
  async pour(list, from, onLand) {
    const { things } = this.game;
    for (const i of list) this.off.set(i, { y: -3000 });
    await Promise.all(list.map((i, q) => {
      const t = things[i], dx = from.x - t.x, dy = from.y - t.y, up = 150 + Math.random() * 90, spin = (Math.random() - 0.5) * 7;
      return this.tween(640, (k) => { const e = 1 - k; this.set1(i, { x: dx * e, y: dy * e * e - Math.sin(k * Math.PI) * up * e, rot: spin * e, scale: 0.55 + 0.45 * k, lift: 3 * e }); }, q * 55).then(() => { this.set1(i, null); onLand?.(i); });
    }));
  }

  // ---------- things in the air, drawn above everything ----------
  // from, to: { x, y, size?, rot? } on the screen, size = longest side in pixels
  fly(sprite, from, to, { ms = 460, up = 70, spin = 0, flip = false, delay = 0, trail = false } = {}) {
    return new Promise((done) => {
      this.flyers.add({ sprite, from, to, ms: calm ? 200 : ms, up: up * this.u, spin, flip, time: -delay, trail, done });
      this.run();
    });
  }
  place(i) { const t = this.game.things[i], s = catalog.shapes[t.sprite]; const [x, y] = this.screen(t.x, t.y); return { x, y, size: Math.max(s.w, s.h) * t.scale * this.view.z * this.u, rot: t.rot }; }

  drawFront(dt) {
    const { f, dpr } = this;
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.clearRect(0, 0, this.front.width, this.front.height);
    for (const p of this.bits) {
      p.life -= dt / p.ms;
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.life <= 0) continue;
      const a = Math.min(1, p.life * 2.2), s = p.size * dpr * (p.grow ? 1 + (1 - p.life) * p.grow : Math.min(1, p.life * 3)) ;
      f.globalAlpha = a * p.a;
      f.setTransform(Math.cos(p.r) * s, Math.sin(p.r) * s, -Math.sin(p.r) * s * (p.flip ? Math.cos(p.life * 14) : 1), Math.cos(p.r) * s * (p.flip ? Math.cos(p.life * 14) : 1), p.x * dpr, p.y * dpr);
      f.fillStyle = p.color;
      f.fill(SHAPES[p.shape]);
    }
    this.bits = this.bits.filter((p) => p.life > 0);
    f.globalAlpha = 1;
    for (const b of [...this.flyers]) {
      b.time += dt;
      const k = Math.min(1, Math.max(0, b.time / b.ms)), e = ease.inOut(k);
      const mx = (b.from.x + b.to.x) / 2, my = Math.min(b.from.y, b.to.y) - b.up;
      const q = 1 - e, x = q * q * b.from.x + 2 * q * e * mx + e * e * b.to.x, y = q * q * b.from.y + 2 * q * e * my + e * e * b.to.y;
      const size = b.from.size + (b.to.size - b.from.size) * e + Math.sin(k * Math.PI) * b.from.size * 0.16;
      const rot = (b.from.rot || 0) * (1 - e) + (b.to.rot || 0) * e + b.spin * e;
      const s = catalog.shapes[b.sprite], im = pics[`atlas/${s.room}.webp`];
      if (im) {
        const z = size / Math.max(s.w, s.h) * dpr;
        f.setTransform(Math.cos(rot) * z * (b.flip ? -1 : 1), Math.sin(rot) * z * (b.flip ? -1 : 1), -Math.sin(rot) * z, Math.cos(rot) * z, x * dpr, y * dpr);
        f.drawImage(im, ...s.at, -s.w / 2, -s.h / 2, s.w, s.h);
      }
      if (b.trail && k > 0 && k < 0.92 && !calm && Math.random() < 0.55) this.burst(x, y, 1, 'spark', { speed: 0.02, size: 3.4 });
      if (b.time >= b.ms) { this.flyers.delete(b); b.done(); }
    }
    f.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------- small bits: sparks, dust, hearts, confetti ----------
  burst(x, y, n, kind, { speed = 0.16, size = 5, ms = 620, spread = Math.PI * 2, dir = 0 } = {}) {
    if (calm) n = Math.ceil(n / 3);
    const u = this.u;
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - 0.5) * spread, v = speed * u * (0.4 + Math.random() * 0.9);
      const p = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.00022 * u, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.01, life: 1, ms: ms * (0.7 + Math.random() * 0.6), size: size * u * (0.7 + Math.random() * 0.6), a: 1, shape: 'star', color: pickOne(GOLD) };
      if (kind === 'dust') Object.assign(p, { shape: 'dot', color: '#fff3dd', a: 0.55, g: 0, grow: 1.4, vx: p.vx * 0.6, vy: p.vy * 0.45 });
      if (kind === 'heart') Object.assign(p, { shape: 'heart', color: pickOne(['#f0647c', '#ff8fa3', '#e5484d']), g: -0.00008 * u, vy: -Math.abs(p.vy) * 0.7, r: (Math.random() - 0.5) * 0.7, vr: 0 });
      if (kind === 'confetti') Object.assign(p, { shape: 'bar', color: pickOne(PARTY), g: 0.00042 * u, flip: true, vr: (Math.random() - 0.5) * 0.02, ms: p.ms * 2.6 });
      this.bits.push(p);
    }
    this.run();
  }
  party() {
    const w = this.w, h = this.h;
    for (const [x, dir] of [[0, -Math.PI * 0.32], [w, -Math.PI * 0.68]]) this.burst(x, h * 0.72, 46, 'confetti', { speed: 0.86, size: 6.5, ms: 1300, spread: 0.95, dir });
  }
}

const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const GOLD = ['#ffd34d', '#ffe9a3', '#ffb62e', '#fff6dc'];
const PARTY = ['#f08a24', '#e5533d', '#3f9e8f', '#ffd34d', '#8f5bc4', '#f283ab', '#58a845'];
const SHAPES = {
  dot: new Path2D('M1 0A1 1 0 1 1 -1 0A1 1 0 1 1 1 0Z'),
  star: new Path2D('M0 -1.25C.14 -.34 .34 -.14 1.25 0C.34 .14 .14 .34 0 1.25C-.14 .34 -.34 .14 -1.25 0C-.34 -.14 -.14 -.34 0 -1.25Z'),
  heart: new Path2D('M0 1C-1.5 -.05 -1 -1.05 -.45 -1C-.15 -.98 0 -.72 0 -.6C0 -.72 .15 -.98 .45 -1C1 -1.05 1.5 -.05 0 1Z'),
  bar: new Path2D('M-.9 -.5H.9V.5H-.9Z'),
};

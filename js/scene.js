// Draws the room and the pile, finds what a finger touches, and moves things about.
// Positions are in stage points: the room is 393 wide and 852 high and stands on the bottom edge of the screen.
import { pics, catalog } from './assets.js';
import { STAGE_W, STAGE_H } from './engine.js';

export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Scene {
  constructor(stage, back, front) {
    this.stage = stage; this.back = back; this.front = front;
    this.c = back.getContext('2d'); this.f = front.getContext('2d');
    this.view = { z: 1, x: 0, y: 0 };
    this.tweens = new Set(); this.flyers = new Set(); this.bits = [];
    this.off = new Map();                    // small movements of single things: { x, y, rot, scale, glow }
    this.hidden = new Set();                 // things that are flying and not drawn in the pile
    this.decor = [];                         // things that are back in their place: { sprite, x, y, size, pop }
    this.dim = 0; this.game = null; this.room = null; this.bgTop = -60;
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
    this.game = game; this.level = level; this.room = room;
    this.view = { z: 1, x: 0, y: 0 };
    this.off.clear(); this.hidden.clear(); this.tweens.clear(); this.flyers.clear(); this.bits = []; this.decor = [];
    this.redraw();
  }

  // stage point -> place on the screen inside the stage element
  screen(x, y) { const { z, x: px, y: py } = this.view; return [(x * z + px) * this.u, (y * z + py) * this.u + this.oy]; }
  point(sx, sy) { const { z, x: px, y: py } = this.view; return [(sx / this.u - px) / z, ((sy - this.oy) / this.u - py) / z]; }

  zoom(z, sx, sy) {
    const [x, y] = this.point(sx, sy);
    z = Math.max(1, Math.min(2.8, z));
    this.view.z = z;
    this.view.x = sx / this.u - x * z; this.view.y = (sy - this.oy) / this.u - y * z;
    this.fence();
  }
  pan(dx, dy) { this.view.x += dx / this.u; this.view.y += dy / this.u; this.fence(); }
  fence() {
    const v = this.view;
    v.x = Math.min(0, Math.max(STAGE_W * (1 - v.z), v.x));
    v.y = Math.min(0, Math.max(STAGE_H * (1 - v.z), v.y));
    this.redraw();
  }
  showAll() { const { z, x, y } = { ...this.view }; if (z === 1) return; this.tween(280, (k) => { const e = ease.out(k); this.view.z = z + (1 - z) * e; this.view.x = x * (1 - e); this.view.y = y * (1 - e); }); }
  // make sure a thing is on the screen when the player has zoomed in
  lookAt(i) {
    if (this.view.z <= 1.01) return;
    const t = this.game.things[i], v = this.view;
    const goal = { x: STAGE_W / 2 - t.x * v.z, y: 560 - t.y * v.z }, from = { x: v.x, y: v.y };
    goal.x = Math.min(0, Math.max(STAGE_W * (1 - v.z), goal.x)); goal.y = Math.min(0, Math.max(STAGE_H * (1 - v.z), goal.y));
    this.tween(320, (k) => { const e = ease.out(k); v.x = from.x + (goal.x - from.x) * e; v.y = from.y + (goal.y - from.y) * e; });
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
    if (this.dirty) { this.dirty = false; this.draw(); }
    const busy = this.flyers.size || this.bits.length;
    if (busy || this.frontUsed) this.drawFront(dt);
    this.frontUsed = !!busy;
    if (this.tweens.size || busy || this.frontUsed || this.dirty) requestAnimationFrame((t) => this.frame(t));
    else this.running = false;
  }
  tween(ms, step, delay = 0) {
    return new Promise((done) => { this.tweens.add({ time: -delay, ms: calm ? Math.min(ms, 160) : ms, step, done }); this.run(); });
  }

  // ---------- drawing ----------
  draw() {
    const { c, dpr, u, view, game, room } = this;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    const k = u * dpr * view.z, X = view.x * u * dpr, Y = (view.y * u + this.oy) * dpr;
    const im = room && pics[`rooms/${room}.webp`];
    if (im) {
      const h = STAGE_W * im.naturalHeight / im.naturalWidth;
      c.setTransform(k, 0, 0, k, X, Y);
      const top = STAGE_H - h;                                                   // the picture stands on the bottom edge
      if (Y + top * k > 0) { c.fillStyle = '#7a5a40'; c.fillRect(0, -400, STAGE_W, 400 + top + 1); }
      c.imageSmoothingQuality = 'high';
      c.drawImage(im, 0, top, STAGE_W, h);
      for (const d of this.decor) this.standing(c, d, k, X, Y);
      c.setTransform(k, 0, 0, k, X, Y);
      if (this.dim > 0.004) { c.fillStyle = `rgba(38,26,54,${this.dim})`; c.fillRect(-2, top - 2, STAGE_W + 4, h + 4); }
    } else { c.fillStyle = '#e9c79a'; c.fillRect(0, 0, this.back.width, this.back.height); }
    if (!game) return;
    const { things, where } = game;
    for (let i = 0; i < things.length; i++) {
      if (where[i] !== 'room' || this.hidden.has(i)) continue;
      this.thing(c, things[i], this.off.get(i), k, X, Y);
    }
  }

  standing(c, d, k, X, Y) {
    const s = catalog.shapes[d.sprite], im = pics[`atlas/${s.room}.webp`], sh = pics[`atlas/${s.room}_s.webp`];
    if (!im) return;
    const z = d.size / Math.max(s.w, s.h) * d.pop * k, x = X + d.x * k, y = Y + (d.y - s.h * d.size / Math.max(s.w, s.h) / 2) * k;
    if (sh) {
      const [sx, sy, sw, shh, pad] = s.shadow, q = 4 / catalog.px;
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

  thing(c, t, o, k, X, Y) {
    const s = catalog.shapes[t.sprite];
    const im = pics[`atlas/${s.room}.webp`], sh = pics[`atlas/${s.room}_s.webp`];
    if (!im) return;
    const x = t.x + (o?.x || 0), y = t.y + (o?.y || 0), rot = t.rot + (o?.rot || 0), scale = t.scale * (o?.scale ?? 1);
    const cos = Math.cos(rot) * k * scale, sin = Math.sin(rot) * k * scale, f = t.flip ? -1 : 1;
    const lift = 1 + (o?.lift || 0);
    if (o?.alpha !== undefined) c.globalAlpha = o.alpha;
    if (sh) {                                                                    // the soft shadow it throws on whatever lies below
      const [sx, sy, sw, shh, pad] = s.shadow, q = 4 / catalog.px;               // shadow pictures are a quarter of the size
      c.globalAlpha *= 0.62;
      c.setTransform(cos * f, sin * f, -sin, cos, X + (x + 1.6 * lift) * k, Y + (y + 4.2 * lift) * k);
      c.drawImage(sh, sx, sy, sw, shh, -s.w / 2 - pad * q, -s.h / 2 - pad * q, sw * q, shh * q);
      c.globalAlpha = o?.alpha ?? 1;
    }
    c.setTransform(cos * f, sin * f, -sin, cos, X + x * k, Y + y * k);
    const [ax, ay, aw, ah] = s.at;
    if (o?.glow) this.glow(c, s, o.glow);
    c.drawImage(im, ax, ay, aw, ah, -s.w / 2, -s.h / 2, s.w, s.h);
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
    const old = c.globalAlpha, q = 1 / catalog.px;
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

  // the mess tumbles in at the start of a level
  async tumble(onLand) {
    const { things, where } = this.game;
    const waits = [];
    const per = Math.min(16, 900 / things.length);
    things.forEach((t, i) => {
      if (where[i] !== 'room') return;
      const delay = i * per + Math.random() * 90, spin = (Math.random() - 0.5) * 2.4, from = -(t.y + 160 + Math.random() * 120);
      this.off.set(i, { y: -2000 });
      waits.push(this.tween(620, (k) => { const e = ease.bounce(k); this.set1(i, { y: from * (1 - e), rot: spin * (1 - Math.min(1, k * 1.5)), lift: 3 * (1 - e) }); }, delay).then(() => { this.set1(i, null); onLand?.(i); }));
    });
    await Promise.all(waits);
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

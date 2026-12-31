// What Marmalade does on the first page while nobody is playing. He has a life of his own: ACTS is the list of things he does.
// Everything he does starts and ends sitting in his place, so one thing always fits to the next.
// Places are in points of the stage (393 wide): x = the middle of his body, y = where his paws are, counted from the top.
import { Puppet, calm } from './puppet.js';
import { picture } from './assets.js';
import { sound, buzz } from './audio.js';

const STOP = Symbol('stop');
const rnd = (a, b) => a + Math.random() * (b - a);
const one = (list) => list[Math.floor(Math.random() * list.length)];
const between = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = { inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t };
const FLAKE = '<svg viewBox="-12 -12 24 24"><g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round">' + [0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0-10V10M-3-8 0-5.200 3-8M-3 8 0 5.200 3 8"/></g>`).join('') + '</g></svg>';
const WINGS = '<svg viewBox="-16 -12 32 24"><g stroke="#4a2612" stroke-width="1.500" stroke-linejoin="round"><g class="wing"><path fill="#5aa9e6" d="M0 0C-4-10-14-11-14-4-14 1-7 3 0 2z"/><path fill="#8cc8f2" d="M0 1C-6 2-11 5-9 9-7 12-2 8 0 3z"/></g><g class="wing r"><path fill="#5aa9e6" d="M0 0C4-10 14-11 14-4 14 1 7 3 0 2z"/><path fill="#8cc8f2" d="M0 1C6 2 11 5 9 9 7 12 2 8 0 3z"/></g><path fill="#4a2612" d="M-1-4H1V7H-1z"/></g></svg>';

let body = null;                                            // there is only one of him, so one canvas is enough for all visits

export class Marmalade {
  // kit: { scene, outfit() -> name of the picture, asleep() , winter() , fish() , pet(x, y) }
  constructor(home, kit) {
    this.home = home; this.kit = kit;
    this.el = home.querySelector('.cat');
    this.el.innerHTML = '<i class="shade"></i><span class="mark"></span>';
    this.shade = this.el.querySelector('.shade'); this.mark = this.el.querySelector('.mark');
    this.puppet = body ||= new Puppet(document.createElement('canvas'));
    Object.assign(this.puppet, { spin: 0, lift: 0, stride: 0, pivot: 0.5 }); this.puppet.v.flip.now = this.puppet.v.flip.goal = 1; this.puppet.v.sx.goal = this.puppet.v.sy.goal = 1;
    this.el.insertBefore(this.puppet.cv, this.mark);
    this.x = 0; this.y = 0; this.size = 155; this.look = null; this.gaze = 0; this.ear = 2500; this.wag = 0; this.moves = new Set(); this.past = []; this.sleeping = false; this.touched = 0; this.taps = 0;
    this.token = {}; this.on = true; this.last = performance.now();
    this.beat = (t) => this.frame(t);
    requestAnimationFrame(this.beat);
  }
  // the page is left: nothing goes on
  end() { this.on = false; this.token = {}; this.toy?.remove(); }

  // ---------- places ----------
  get u() { return this.kit.scene.u; }
  get tall() { return this.kit.scene.h / this.u; }
  top(q) { const e = this.home.querySelector(q); return e ? e.offsetTop / this.u : null; }
  get ground() { return this.top('.foot') - 22; }
  get spot() { return 287; }                                                          // his place, right of the path
  get roof() { return this.tall - 487; }                                               // the ridge of the house in the picture
  // what he can hang on: the button of the party, or the name of the game
  ledge() { const e = this.home.querySelector('.event') || this.home.querySelector('.logo'); return (e.offsetTop + e.offsetHeight) / this.u - (e.className === 'logo' ? 12 : 3); }

  put(x, y = this.ground, size = 155) { this.x = x; this.y = y; if (size !== this.size || !this.puppet.px) { this.size = size; this.puppet.resize(size, this.u); this.el.style.setProperty('--w', `${size * this.u}px`); } this.place(); }
  place() {
    const u = this.u, { puppet: p } = this;
    this.el.style.transform = `translate3d(${this.x * u}px,${this.y * u}px,0)`;
    p.cv.style.transform = `translate3d(0,${-p.lift * this.size * u}px,0)`;                  // in the air: the shadow stays on the ground
    this.shade.style.transform = `translateX(-50%) scale(${between(1 - p.lift * 0.75, 0.25, 1)})`; this.shade.style.opacity = this.floating ? 0 : between(1 - p.lift, 0.2, 1);
  }
  layer(z) { this.el.style.zIndex = z; }
  sit() { return this.kit.outfit(); }

  // ---------- time ----------
  // waits as long as the page is shown; stops everything when something else has begun in the meantime
  wait(ms) {
    const me = this.token;
    return new Promise((ok, no) => {
      const go = () => { if (this.token !== me) no(STOP); else if (document.hidden || this.home.classList.contains('away')) setTimeout(go, 400); else ok(); };
      setTimeout(go, ms);
    });
  }
  // moves something for a while: step gets 0..1
  move(ms, step) {
    const me = this.token;
    return new Promise((ok, no) => { this.moves.add({ me, t: 0, ms, step, ok, no }); });
  }
  frame(now) {
    if (!this.on) return;
    requestAnimationFrame(this.beat);
    const dt = Math.min(48, now - this.last); this.last = now;
    if (document.hidden || this.home.classList.contains('away')) return;
    for (const m of [...this.moves]) {
      if (m.me !== this.token) { this.moves.delete(m); m.no(STOP); continue; }
      m.t = Math.min(1, m.t + dt / m.ms); m.step(m.t);
      if (m.t >= 1) { this.moves.delete(m); m.ok(); }
    }
    if (this.puppet.u !== this.u && this.puppet.px) { this.puppet.resize(this.size, this.u); this.el.style.setProperty('--w', `${this.size * this.u}px`); if (!this.floating) this.y = this.ground; }      // the phone was turned
    this.alive(dt);
    this.puppet.frame(dt);
    this.place();
  }
  // small things that happen by themselves: where he looks, his ears, his tail
  alive(dt) {
    const { v } = this.puppet, still = this.sleeping || this.busy;
    this.wag += dt;
    v.tail.goal = (this.angry ? 0.42 : this.sleeping ? 0.08 : 0.26) * Math.sin(this.wag / (this.angry ? 150 : 620)) + (this.angry ? 0 : 0.1 * Math.sin(this.wag / 1430));
    if ((this.ear -= dt) < 0) { this.ear = rnd(2200, 7500); const e = v[one(['ear0', 'ear1'])]; e.speed = one([-1, 1]) * rnd(5, 8); }
    if (this.look) {                                                                   // he follows something with his eyes
      const [x, y] = this.look, dx = (x - this.x) * Math.sign(v.flip.goal || 1), dy = this.y - this.size * 0.85 - y;
      v.turn.goal = between(dx / 90, -1, 1); v.nod.goal = between(dy / 110, -0.8, 1); v.tilt.goal = between(-dx / 900, -0.1, 0.1);
    } else if (!still && (this.gaze -= dt) < 0) {
      this.gaze = rnd(1100, 3400);
      const [t, n, a] = one([[0, 0, 0], [0, 0, 0], [0, 0, 0], [-0.9, 0.1, 0.03], [0.9, 0.1, -0.03], [-0.6, 0.7, 0.05], [0.6, 0.7, -0.05], [0, 0.8, 0], [-0.5, -0.5, 0], [0, 0, 0.12], [0, 0, -0.12]]);
      v.turn.goal = t; v.nod.goal = n; v.tilt.goal = a;
    }
  }

  // ---------- small movements ----------
  goals(list) { for (const k in list) this.puppet.v[k].goal = list[k]; }
  calmDown() { this.goals({ turn: 0, nod: 0, tilt: 0, lean: 0, arm0: 0, arm1: 0, shut: 0 }); this.busy = false; this.angry = false; }
  squash(f = 1) { const { sx, sy } = this.puppet.v; sx.speed += 2.3 * f; sy.speed -= 2.7 * f; }
  async pose(name, pop = 0.7) {
    const me = this.token;
    await this.puppet.pose(name);
    if (this.token !== me) throw STOP;
    if (pop) this.squash(pop);
  }
  face(left) { this.puppet.v.flip.goal = left ? 1 : -1; }                                 // the pictures look to the left
  say(text, ms = 1300) { this.mark.textContent = text; this.mark.classList.remove('on'); void this.mark.offsetWidth; this.mark.classList.add('on'); clearTimeout(this.quiet); this.quiet = setTimeout(() => this.mark.classList.remove('on'), ms); }
  dust(n = 5) { const { scene } = this.kit; scene.burst(this.x * this.u, this.y * this.u, n, 'dust', { size: 6 * this.size / 155, speed: 0.07 }); }

  async rest(ms = rnd(2600, 5200)) {
    this.calmDown(); this.look = null;
    this.puppet.spin = 0; this.floating = false; this.layer(3); this.face(true);
    if (Math.abs(this.x - this.spot) > 10) { await this.walk(this.spot, { speed: 80 }); this.face(true); }        // wherever a finger led him: home again
    await this.pose(this.sit(), this.puppet.name === this.sit() ? 0 : 0.6);
    await this.wait(ms);
  }
  // on foot to another place. The legs move as far as he does.
  async walk(x, { speed = 64, pose = 'walk', y = this.y, stay = false } = {}) {
    const x0 = this.x, y0 = this.y, far = Math.hypot(x - x0, y - y0), p = this.puppet, before = p.name;
    if (far < 4) { this.x = x; this.y = y; return; }
    this.busy = true;
    if (before !== pose) await this.pose(pose, 0.5);
    this.face(x < x0); this.goals({ turn: 0, nod: 0.1, tilt: 0 });
    let last = 0;
    await this.move(far / speed * 1000, (t) => {
      const e = t; this.x = x0 + (x - x0) * e; this.y = y0 + (y - y0) * e;
      const d = (e - last) * far; last = e;
      p.step += d / 17; p.stride = Math.min(1, Math.min(t, 1 - t) * far / 12); p.lift = Math.abs(Math.sin(p.step)) * 0.018 * p.stride;
    });
    p.stride = 0; p.lift = 0; this.busy = false;
    if (!stay) await this.pose(this.sit());
  }
  async run(x, { speed = 330 } = {}) {
    const x0 = this.x, far = Math.abs(x - x0), p = this.puppet;
    this.busy = true;
    await this.pose('run', 0.4); this.face(x < x0); this.goals({ turn: 0, nod: 0, tilt: 0 });
    let puff = 0;
    await this.move(far / speed * 1000, (t) => {
      this.x = x0 + (x - x0) * t; const s = t * far / 62 * Math.PI;
      p.lift = Math.abs(Math.sin(s)) * 0.1; p.spin = -Math.cos(s) * 0.09 * p.v.flip.goal;
      if (t * far - puff > 62) { puff = t * far; this.dust(2); }
    });
    p.lift = 0; p.spin = 0; this.busy = false;
  }
  // a jump: down, up, and a soft landing
  async jump(x = this.x, y = this.y, { high = 60, ms = 520, size = this.size, pose = null, crouch = 130, turn = 0 } = {}) {
    const x0 = this.x, y0 = this.y, s0 = this.size, p = this.puppet;
    this.busy = true;
    if (crouch) { this.goals({ sx: 1.1, sy: 0.84 }); await this.wait(crouch); this.goals({ sx: 0.94, sy: 1.08 }); }
    if (pose) await this.pose(pose, 0);
    await this.move(ms, (t) => {
      const s = s0 + (size - s0) * t;
      if (Math.abs(s - this.size) > 1.5 || t === 1) { this.size = s; p.resize(s, this.u); this.el.style.setProperty('--w', `${s * this.u}px`); }
      this.x = x0 + (x - x0) * t; this.y = y0 + (y - y0) * t; p.lift = 4 * t * (1 - t) * high / s; p.spin = turn * t * Math.PI * 2;
    });
    p.lift = 0; p.spin = 0; this.goals({ sx: 1, sy: 1 }); this.squash(1.5); this.dust(6); this.busy = false;
  }
  async away(right = Math.random() < 0.6) { await this.walk(right ? 393 + 100 : -100, { stay: true, speed: 78 }); this.hidden(true); await this.wait(rnd(900, 1900)); }
  async back(from = this.x) { this.hidden(false); this.puppet.spin = 0; this.floating = false; this.layer(3); this.put(from < 0 ? -100 : 493, this.ground, 155); await this.walk(this.spot, { speed: 74 }); }
  hidden(on) { this.el.style.visibility = on ? 'hidden' : ''; }

  // ---------- his day ----------
  async live(hello = false) {
    const me = (this.token = {});
    try {
      if (hello) await this.hello();
      while (this.on) {
        if (this.kit.asleep() && !this.awake) { await ACTS.night.go(this); continue; }
        await this.rest();
        const act = this.choose();
        this.past.unshift(act); this.past.length = Math.min(this.past.length, 7);
        await ACTS[act].go(this);
      }
    } catch (e) { if (e !== STOP) { console.error(e); if (this.token === me) setTimeout(() => this.on && this.token === me && this.live(), 4000); } }
  }
  choose() {
    const list = Object.entries(ACTS).filter(([k, a]) => a.often && !this.past.includes(k) && (!a.when || a.when(this.kit)) && !(calm && a.wild));
    let r = Math.random() * list.reduce((s, [, a]) => s + a.often, 0);
    for (const [k, a] of list) if ((r -= a.often) <= 0) return k;
    return 'wash';
  }
  // something more important: stop what he does, do this, then go on as before
  async instead(f) {
    const me = (this.token = {}), p = this.puppet;
    this.toy?.remove(); this.toy = null; this.look = null; this.sleeping = false; p.stride = 0; p.v.sx.goal = p.v.sy.goal = 1; this.home.classList.remove('dim');
    try { await f(); } catch (e) { if (e !== STOP) console.error(e); return; }
    if (this.token === me) this.live();
  }
  // back to the ground, wherever he is just now
  async home1() {
    const p = this.puppet, up = p.lift * this.size;
    this.hidden(false); this.busy = false;
    if (this.x < 40 || this.x > 353) { this.put(this.x < 40 ? -90 : 483, this.ground, 155); this.layer(3); this.floating = false; p.spin = 0; await this.walk(this.x < 40 ? 90 : this.spot, { speed: 120, stay: true }); return; }
    if (this.floating || this.size < 150 || Math.abs(this.y - this.ground) > 14 || up > 6) {
      this.layer(3); this.floating = false; p.spin = 0;
      await this.jump(between(this.x, 90, 310), this.ground, { high: 30, ms: 480, size: 155, pose: 'pounce', crouch: 0 });
    }
    p.spin = 0; p.lift = 0; this.layer(3);
  }

  async hello() {
    this.put(this.spot, this.ground, 155);
    await this.pose(this.kit.asleep() ? 'sleep_b' : 'wave', 0.8);
    if (this.kit.asleep()) return;
    for (let k = 0; k < 5; k++) { this.goals({ arm0: k % 2 ? 0.22 : -0.16, arm1: k % 2 ? 0.22 : -0.16, tilt: k % 2 ? 0.05 : -0.04 }); await this.wait(230); }
    this.calmDown(); await this.wait(500);
  }

  // ---------- fingers ----------
  // a stroke or a tap. x, y in points of the stage
  stroke(x, y) {
    const now = performance.now(), p = this.puppet, again = now - this.touched < 1500;
    if (this.belly) { this.touched = now; this.squash(0.3); return; }                         // he lies on his back and enjoys it
    this.taps = again ? this.taps + 1 : 1; this.touched = now; this.awake = true;
    const side = between((x - this.x) / (this.size * 0.45), -1, 1) * p.v.flip.goal;
    if (this.sleeping) { this.instead(async () => { await this.home1(); await this.pose('shock', 1.3); this.say('!'); sound.meow(2); await this.wait(900); await this.pose('yawn'); await this.wait(1100); }); return; }
    if (again && this.petting && this.taps < 7) { this.goals({ tilt: -side * 0.16, turn: side * 0.5, nod: 0.5, shut: 1 }); this.squash(0.35); return; }
    if (this.taps === 7) {                                                            // enough: he rolls over
      this.taps = 0; this.petting = false;
      this.belly = true;
      this.instead(async () => { await this.home1(); await ACTS.roll.go(this, true); }).then(() => { this.belly = false; });
      return;
    }
    this.petting = true;
    this.instead(async () => {
      await this.home1(); this.busy = true; this.face(true);
      await this.pose(this.sit(), 0.5);
      this.goals({ tilt: -side * 0.14, turn: side * 0.5, nod: 0.5, shut: 1 });
      while (performance.now() - this.touched < 1500) await this.wait(200);
      this.petting = false; this.calmDown();
      this.goals({ shut: 0.62 }); await this.wait(900); this.goals({ shut: 0 });                     // a slow blink: that is how cats say thank you
    }).then(() => { this.petting = false; });
  }
  // somebody touches the ground or the sky: he looks there, and a light that moves must be caught
  lamp(x, y, down) {
    this.awake = true;
    if (!this.dot) { this.dot = document.createElement('i'); this.dot.className = 'dotlight'; this.home.append(this.dot); }
    this.spotAt = [x, y]; this.dot.style.transform = `translate(${x * this.u}px,${y * this.u}px)`; this.dot.classList.toggle('on', down);
    if (!down) { this.spotAt = null; return; }
    if (this.hunting || this.sleeping) return;
    this.hunting = true;
    this.instead(async () => {
      await this.home1();
      let caught = 0;
      while (this.spotAt) {
        const to = between(this.spotAt[0], 34, 359), far = to - this.x;
        this.look = this.spotAt;
        if (Math.abs(far) > 74) { await this.run(this.x + Math.sign(far) * Math.min(Math.abs(far) - 40, 130), { speed: 300 }); continue; }
        await this.pose('crouch', 0.5); this.face(far < 0); this.goals({ sx: 1.06, sy: 0.88 });
        for (let k = 0; k < 4; k++) { this.goals({ lean: k % 2 ? 0.05 : -0.05 }); await this.wait(90); }            // the bottom wiggles
        this.goals({ lean: 0, sx: 1, sy: 1 });
        const goal = this.spotAt || [to, this.ground], reach = between(this.ground - goal[1], 0, 230);
        this.look = null;
        await this.jump(between(goal[0], 34, 359), this.ground, { high: Math.max(26, reach * 0.8), ms: 380 + reach * 0.9, pose: 'pounce', crouch: 60 });
        if (++caught % 3 === 0) { await this.pose('lookup'); this.say('?'); await this.wait(700); }
      }
      this.look = null; await this.pose(this.sit()); await this.wait(500);
      if (Math.abs(this.x - this.spot) > 20) await this.walk(this.spot, { speed: 80 });
      if (caught) await ACTS.wash.go(this);                                              // as if nothing had happened
    }).then(() => { this.hunting = false; });
  }

  // fish for the cat
  async eat(trick) {
    let done; const ready = new Promise((ok) => { done = ok; });
    this.awake = true;
    this.instead(async () => {
      try {
        await this.home1(); this.busy = true; this.face(true);
        await this.pose('eat', 1);
        for (let k = 0; k < 9; k++) { this.goals({ nod: k % 2 ? 0.35 : -0.25 }); await this.wait(205); }
        this.calmDown(); done(true);
        await this.pose(trick, 1.1); this.busy = true;
        for (let k = 0; k < 8; k++) { this.goals({ tilt: k % 2 ? 0.07 : -0.07 }); await this.wait(300); }
      } finally { done(false); }
    });
    return ready;
  }
  // new clothes
  dress() { this.instead(async () => { await this.pose(this.sit(), 1.4); await this.wait(1200); }); }
}

// something that flies past: a snowflake in winter, a butterfly in the other months
function toy(m) {
  const el = document.createElement('i'), snow = m.kit.winter();
  el.className = `toy ${snow ? 'flake' : 'wings'}`; el.innerHTML = snow ? FLAKE : WINGS;
  m.home.append(el); m.toy = el;
  el.at = (x, y) => { el.x = x; el.y = y; el.style.transform = `translate(${x * m.u}px,${y * m.u}px) rotate(${Math.sin(performance.now() / 400) * 14}deg)`; };
  return el;
}

// name -> { often: how likely, go: what happens, when: only then, wild: not for people who want little movement }
export const ACTS = {
  wash: { often: 3, async go(m) {
    await m.pose('wash'); m.busy = true;
    for (let k = 0; k < 9; k++) { m.goals({ nod: k % 2 ? 0.45 : -0.35, tilt: k % 2 ? 0.035 : -0.025 }); await m.wait(330); }
    m.calmDown(); await m.wait(300);
  } },
  yawn: { often: 2.4, async go(m) {
    m.busy = true; m.goals({ shut: 0.7, nod: -0.2 }); await m.wait(900); m.goals({ shut: 0 });
    await m.pose('yawn', 0.5); m.goals({ nod: 0.7, sy: 1.045, sx: 0.98 }); await m.wait(1150); m.goals({ nod: 0, sx: 1, sy: 1 });
    await m.pose('stretch', 0.6); m.goals({ sx: 1.07, sy: 0.95 }); await m.wait(1250); m.goals({ sx: 1, sy: 1 }); await m.wait(350); m.busy = false;
  } },
  scratch: { often: 2, async go(m) {
    await m.pose('scratch'); m.busy = true;
    for (let k = 0; k < 14; k++) { m.goals({ arm0: k % 2 ? 0.1 : -0.03, tilt: k % 2 ? 0.05 : -0.04, lean: k % 2 ? 0.012 : -0.012 }); await m.wait(88); }
    m.calmDown(); await m.wait(500);
  } },
  roll: { often: 1.8, async go(m, asked) {
    m.busy = true; await m.jump(m.x, m.y, { high: 16, ms: 260, crouch: 90, pose: 'back' }); m.busy = true;
    for (let k = 0; k < (asked ? 9 : 7); k++) { m.puppet.pivot = 0.3; m.goals({ arm0: k % 2 ? 0.08 : -0.17, arm1: k % 2 ? -0.09 : 0.09, tilt: k % 2 ? 0.08 : -0.06 }); const from = m.puppet.spin, to = (k % 2 ? 1 : -1) * 0.07; await m.move(360, (t) => { m.puppet.spin = from + (to - from) * ease.inOut(t); }); }
    const from = m.puppet.spin; m.goals({ arm0: 0, arm1: 0, tilt: 0 }); await m.move(200, (t) => { m.puppet.spin = from * (1 - t); }); m.puppet.pivot = 0.5; m.busy = false;
  } },
  lounge: { often: 2.2, async go(m) {
    await m.pose('lounge', 0.8); await m.wait(2300); m.goals({ shut: 1 }); await m.wait(700); m.goals({ shut: 0 }); await m.wait(rnd(2200, 4200));      // a slow blink means: I like you
  } },
  nap: { often: 1.5, async go(m) {
    m.busy = true; for (let k = 0; k < 3; k++) { m.goals({ shut: 0.75, nod: -0.55 }); await m.wait(850); m.goals({ shut: k < 2 ? 0 : 1, nod: k < 2 ? 0.1 : -0.6 }); await m.wait(420); }
    m.calmDown(); await m.pose(one(['sleep_b', 'sleep_c', 'sleep']), 0.6); m.sleeping = true;
    for (let k = 0; k < 4; k++) { m.say('z z z', 1700); await m.wait(2300); if (k === 2) { m.squash(0.35); m.puppet.v.lean.speed = 0.5; } }                // he dreams
    m.sleeping = false; await ACTS.yawn.go(m);
  } },
  night: { often: 0, async go(m) {
    m.calmDown(); m.layer(3); m.floating = false; m.hidden(false); m.puppet.spin = 0; m.put(m.spot, m.ground, 165); m.home.classList.add('dim');
    await m.pose(one(['sleep_b', 'sleep_c', 'sleep']), 0.4); m.sleeping = true;
    for (let k = 0; k < 6; k++) { m.say('z z z', 1900); await m.wait(rnd(2600, 3600)); if (Math.random() < 0.25) m.squash(0.3); }
    m.sleeping = false;
  } },
  bowl: { often: 2.2, async go(m) {
    await m.walk(176, { stay: true }); m.face(true);
    if (m.kit.fish()) { await m.pose('point', 0.8); m.busy = true; m.say('!'); for (let k = 0; k < 6; k++) { m.goals({ arm0: k % 2 ? 0.12 : -0.08, turn: k < 3 ? -0.6 : 0.2, nod: k % 2 ? 0.2 : 0 }); await m.wait(360); } } else { await m.pose('shock', 1); m.say('…'); await m.wait(1700); }
    m.calmDown(); await m.pose(m.sit()); await m.wait(700); await m.walk(m.spot);
  } },
  dance: { often: 1.6, wild: true, async go(m) {
    m.busy = true;
    await m.pose('dance1', 1);
    for (let k = 0; k < 12; k++) { m.face(k % 4 < 2); m.squash(0.75); m.goals({ lean: k % 2 ? 0.07 : -0.07, tilt: k % 2 ? 0.09 : -0.09 }); m.puppet.lift = 0; await m.move(330, (t) => { m.puppet.lift = Math.sin(t * Math.PI) * 0.05; }); }
    m.face(true); m.calmDown(); await m.pose('happy', 1); await m.wait(900);
  } },
  box: { often: 1.6, async go(m) {
    await m.jump(m.x, m.y, { high: 46, ms: 420, pose: 'happy' }); await m.pose('box', 1.6);
    await m.wait(900); m.busy = true;
    for (const t of [-1, 1, 0]) { m.goals({ turn: t, nod: 0.2 }); await m.wait(800); }
    for (let k = 0; k < 8; k++) { m.goals({ lean: k % 2 ? 0.035 : -0.035 }); await m.wait(80); }
    m.calmDown(); await m.wait(1400); await m.jump(m.x, m.y, { high: 60, ms: 460, pose: 'happy' });
  } },
  stroll: { often: 1.8, async go(m) { const x = rnd(150, 210); await m.walk(x); m.look = null; await m.wait(rnd(1500, 2600)); if (Math.random() < 0.5) await ACTS.wash.go(m); await m.walk(m.spot); } },
  zoomies: { often: 1.5, wild: true, async go(m) {                                        // for no reason at all
    await m.pose('crouch', 0.7); m.busy = true; m.say('!'); await m.wait(420);
    for (let k = 0; k < 6; k++) { m.goals({ lean: k % 2 ? 0.05 : -0.05 }); await m.wait(80); }
    m.goals({ lean: 0 });
    await m.run(-110); await m.wait(260); await m.run(505); await m.wait(240); await m.run(m.spot - 40, { speed: 280 });
    const x = m.x; await m.pose('shock', 1.2); m.dust(8); await m.move(420, (t) => { m.x = x + (m.spot - x) * ease.out(t); });
    await m.wait(500); await ACTS.wash.go(m);
  } },
  hunt: { often: 2.2, wild: true, async go(m) {
    const t = toy(m), y = m.ground - 200, start = performance.now();
    let far = false;
    const fly = (async () => { const x0 = 40; await m.move(3600, (k) => { if (!far) { t.at(x0 + (m.x - 62 - x0) * k + Math.sin(k * 9) * 14, y + k * 74 + Math.sin(k * 13) * 16); m.look = [t.x, t.y]; } }); })();
    fly.catch(() => {});
    await m.wait(1500); await m.pose('crouch', 0.5); await fly; m.busy = true;
    for (let k = 0; k < 8; k++) { m.goals({ lean: k % 2 ? 0.05 : -0.05, sy: 0.92, sx: 1.04 }); await m.wait(80); }
    m.goals({ lean: 0, sx: 1, sy: 1 }); m.look = null; far = true;
    const tx = t.x, ty = t.y, leap = m.jump(m.x - 74, m.y, { high: 104, ms: 640, pose: 'pounce', crouch: 60 });
    m.move(1500, (k) => { t.at(tx - 24 * Math.sin(k * 5) + k * 120, ty - ease.inOut(k) * 330); t.style.opacity = 1 - Math.max(0, k - 0.75) * 4; }).then(() => t.remove()).catch(() => t.remove());
    await leap; m.busy = true; await m.pose('lookup', 0.8); m.say('?'); await m.wait(1300); m.busy = false; t.remove(); m.toy = null; void start;
    await m.walk(m.spot);
  } },
  peek: { often: 2, async go(m) {
    await m.away(true); m.layer(1); m.floating = true; m.hidden(false);
    const edge = m.top('.foot') + 25;                                                       // his paws lie on the edge of the panel
    for (let k = 0, n = 2 + (Math.random() < 0.5); k < n; k++) {
      const x = rnd(70, 320), up = one([1, 1, 0.62]);
      m.put(x, edge + 150, 140); await m.puppet.pose('peek'); m.busy = true; m.goals({ turn: 0, nod: 0 });
      await m.move(520, (t) => { m.y = edge + 150 * (1 - ease.out(t) * up); }); if (up === 1) m.layer(3); m.squash(0.55);
      for (const t of [-1, 1, 0]) { m.goals({ turn: t, nod: 0.1 }); await m.wait(rnd(520, 900)); }
      const y = m.y; m.layer(1); await m.move(260, (t) => { m.y = y + (edge + 160 - y) * ease.in(t); }); await m.wait(rnd(600, 1300));
    }
    m.busy = false; m.hidden(true); m.puppet.v.turn.goal = 0; await m.back(400);
  } },
  hang: { often: 1.8, wild: true, async go(m) {
    await m.away(true); m.hidden(false); m.floating = true; m.layer(4);
    const y = m.ledge(), size = 96; m.put(rnd(252, 316), y, size); await m.puppet.pose('hang');
    const p = m.puppet, long = p.high * p.rig.k; m.y = y + long * size - 9; p.pivot = long; m.busy = true;        // the paws hold on to the edge
    await m.move(5200, (t) => { p.spin = Math.sin(t * 5200 / 330) * 0.13 * (1 - t * 0.35); });
    m.goals({ nod: -0.5 }); m.say('!'); await m.wait(500); p.spin = 0; p.pivot = 0.5;
    await m.jump(m.x, m.ground, { high: 0, ms: 520, size: 155, pose: 'shock', crouch: 0 }); m.floating = false; m.layer(3); await m.wait(800);
    await m.walk(m.spot);
  } },
  // high up: on the roof of the house, or on the button of the party while that is there
  roof: { often: 1.6, wild: true, async go(m) {
    const party = m.top('.event');
    await m.away(true); m.hidden(false); m.floating = true; m.layer(party ? 4 : 1); if (party) m.put(308, party + 4, 66); else m.put(184, m.roof, 52);
    await m.pose(m.sit()); await m.wait(2600); await ACTS.wash.go(m); await m.pose('lounge'); await m.wait(2600); await m.pose('lookup'); await m.wait(1200);
    m.layer(4); m.floating = false; await m.jump(party ? 200 : 236, m.ground, { high: 60, ms: 950, size: 155, pose: 'pounce', crouch: 220 });
    await m.pose('shock', 1.4); await m.wait(700); await m.walk(m.spot);
  } },
  sneak: { often: 1.4, async go(m) {
    await m.away(true); m.hidden(false); m.put(480); await m.pose('thief', 0); m.busy = true; m.face(true); m.goals({ turn: 0 });
    const step = async (x, ms) => { const x0 = m.x; await m.move(ms, (t) => { m.x = x0 + (x - x0) * t; const s = Math.abs(Math.sin(t * Math.PI * ms / 420)); m.puppet.lift = s * 0.035; m.puppet.spin = (s - 0.5) * 0.05; }); m.puppet.lift = 0; };
    await step(250, 3200); m.goals({ turn: 1 }); m.say('…'); await m.wait(1100); m.goals({ turn: 0 });              // did anybody see that?
    await step(-110, 3300); m.busy = false; m.hidden(true); m.puppet.spin = 0; await m.wait(1200); await m.back(-100);
  } },
  move: { often: 1.1, async go(m) {
    await m.away(true); m.hidden(false); m.put(500); await m.pose('push', 0); m.busy = true; m.face(true);
    const x0 = m.x; await m.move(6400, (t) => { m.x = x0 + (-150 - x0) * t; m.puppet.lift = Math.abs(Math.sin(t * 46)) * 0.012; m.puppet.v.lean.goal = Math.sin(t * 46) * 0.012; });
    m.puppet.lift = 0; m.busy = false; m.hidden(true); await m.wait(1300); await m.back(-100);
  } },
  sky: { often: 2.4, when: (kit) => kit.fireworks(), async go(m) {                          // he watches the rockets
    await m.pose('turn', 0.6); m.busy = true;
    for (let k = 0; k < 5; k++) { m.goals({ tilt: rnd(-0.09, 0.09), nod: 0.4 }); if (Math.random() < 0.6) { m.puppet.v.ear0.speed = 6; m.puppet.v.ear1.speed = -6; } await m.wait(rnd(900, 1500)); }
    m.calmDown(); await m.pose('lookup'); await m.wait(1300);
  } },
  cheers: { often: 1.8, when: (kit) => kit.fireworks(), async go(m) {
    await m.pose('toast', 0.9); m.busy = true;
    for (let k = 0; k < 4; k++) { m.goals({ arm0: k % 2 ? 0.13 : -0.03, tilt: k % 2 ? 0.05 : -0.04, nod: k % 2 ? 0 : 0.3 }); await m.wait(520); }
    m.calmDown(); await m.wait(1200);
  } },
};
export const prepareCat = () => Promise.all(['wave', 'wash', 'walk'].map((n) => picture(`cat/${n}.webp`))).catch(() => {});
export { sound, buzz };

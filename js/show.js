// New Year's Eve over the bay: a countdown, then fireworks that you can set off yourself, and a cat who watches.
// A tap sends up a rocket, a finger that moves draws with light, and the cat has his own firework.
import { Fireworks } from './fireworks.js';
import { picture } from './assets.js';
import { sound, music, buzz, wake } from './audio.js';

const el = document.querySelector('#show');
const $ = (q) => el.querySelector(q);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const any = (list) => list[Math.floor(Math.random() * list.length)];
const TICKS = Array.from({ length: 12 }, (_, k) => `<path d="M0 -${k % 3 ? 72 : 66}V-78" transform="rotate(${k * 30})"/>`).join('');
const DIAL = `<svg viewBox="-104 -104 208 208"><circle r="100" fill="#4a2612"/><circle r="95" fill="#ffc93c"/><circle r="88" fill="#4a2612"/><circle r="84.500" fill="#fff6e3"/><g stroke="#4a2612" stroke-width="6" stroke-linecap="round">${TICKS}</g>
  <g fill="none" stroke="#4a2612" stroke-linecap="round"><path class="hour" d="M0 8V-38" stroke-width="9"/><path class="minute" d="M0 8V-60" stroke-width="7"/><path class="second" d="M0 16V-68" stroke="#e5533d" stroke-width="4"/></g><circle r="7" fill="#e5533d" stroke="#4a2612" stroke-width="3"/></svg>`;

let sky = null, me = null, timers = [], picked = null, screen = { w: 393, h: 852, u: 1 };
const later = (ms, f) => timers.push(setTimeout(f, ms));

export const showing = () => !el.classList.contains('away');
export function sizeShow(w, h, u) { screen = { w, h, u }; if (sky && showing()) sky.size(w, h, u); }

function line(words, ms = 5200) {
  const p = $('.line');
  if (!p) return;
  p.innerHTML = words; p.classList.remove('off');
  clearTimeout(p.t); p.t = setTimeout(() => p.classList.add('off'), ms);
}

// Loads the pictures early, so that nothing is missing at twelve.
export const prepare = () => Promise.all(['rooms/show.webp', 'cat/sky.webp', 'ui/happy.webp'].map(picture));

// until = the real midnight (a time in ms) or 0; otherwise it counts down from seconds. Resolves with true when the first big part is over,
// or with false when somebody closed the show before.
export async function playShow({ until = 0, seconds = 10, year, hint = '', short = false } = {}) {
  reset();
  const mine = (me = {});
  try { await prepare(); } catch { /* without the picture there is still a dark sky */ }
  if (me !== mine) return false;
  el.innerHTML = `<div class="bay"></div><canvas class="water"></canvas><canvas class="sky"></canvas>
    <button class="watcher" aria-label="Marmalade"><img alt="" src="assets/cat/sky.webp"></button>
    <div class="dial">${DIAL}</div><div class="count"></div><img class="happy off" alt="Happy New Year!" src="assets/ui/happy.webp"><p class="line off"></p><button class="btn on off"><span></span></button>`;
  el.classList.remove('away');
  sky = new Fireworks($('.sky'), { water: $('.water') });
  sky.size(screen.w, screen.h, screen.u);
  let bang = 0, up = 0;                                            // not every single spark needs a noise
  sky.heard = (what, size, kind) => {
    const t = performance.now();
    if (what === 'launch') { if (t - up > 160) { up = t; sound.whistle(size); } return; }
    if (t - bang < 70) return;
    bang = t; sound.boom(size); if (kind === 'crackle' || kind === 'willow') sound.crackle(kind === 'willow' ? 14 : 22);
  };
  hands();
  music(null);

  // ---------- the countdown ----------
  if (seconds > 0 || until) {
    const end = until || Date.now() + seconds * 1000 + 700;
    if (hint) line(hint, 6000);
    let shown = 99;
    while (me === mine) {
      const ms = end - Date.now(), n = Math.ceil(ms / 1000);
      if (ms <= 0) break;
      const second = $('.second'), minute = $('.minute');
      second.style.transform = `rotate(${-Math.min(ms, 60000) / 1000 * 6}deg)`; minute.style.transform = `rotate(${-ms / 60000 * 6 - 0.4}deg)`;
      if (n !== shown && n <= Math.max(10, seconds)) { shown = n; const c = $('.count'); c.innerHTML = `<b class="${n <= 3 ? 'last' : ''}">${n}</b>`; sound.tick(n <= 3); if (n <= 3) buzz(); }
      await wait(40);
    }
    if (me !== mine) return false;
  }
  $('.dial').classList.add('off'); $('.count').innerHTML = '';

  // ---------- twelve o'clock ----------
  buzz('good');
  const at = (s, f) => sky.at(s * 1000, () => me === mine && f());
  for (let k = 0; k < (short ? 3 : 12); k++) later(k * 1250, () => me === mine && !document.hidden && sound.chime(1 - k * 0.055));
  later(2600, () => me === mine && music('show'));
  sky.burst(196, 226, 'willow', ['gold', 'white'], 1.45);
  sky.start();
  at(0.15, () => sky.burst(196, 226, 'ring', ['white', 'gold'], 0.8, null, true));
  at(0.35, () => { sky.launch(92, 190, 'ball', ['red', 'gold']); sky.launch(302, 180, 'ball', ['blue', 'white']); });
  at(1.05, () => { sky.launch(196, 130, 'palm', ['gold', 'orange'], { size: 1.1 }); sky.launch(70, 280, 'ball', ['green', 'gold'], { size: 0.8 }); });
  at(1.6, () => sky.launch(322, 290, 'crackle', ['pink', 'gold'], { size: 0.9 }));
  at(2.5, () => sky.year(year, 232));
  at(4.6, () => { sky.launch(76, 330, 'ball', ['violet', 'pink'], { size: 0.7 }); sky.launch(318, 336, 'ball', ['orange', 'gold'], { size: 0.7 }); });
  at(6.1, () => { const h = $('.happy'); h.classList.remove('off'); sound.win(); sky.launch(110, 300, 'heart', ['pink', 'pink']); sky.launch(284, 312, 'heart', ['red', 'red'], { size: 0.85 }); });
  at(7.7, () => { sky.launch(196, 260, 'ring', ['blue', 'white'], { size: 1.15 }); });
  at(9.1, () => { sky.launch(196, 326, 'cat', ['orange', 'orange'], { size: 1.2 }); });
  at(10.2, () => sound.meow(0));
  if (!short) {
    at(11.4, () => { sky.launch(204, 344, 'heart', ['gold', 'gold'], { size: 0.32, from: [204, 414], ms: 1500 }); line('And far out at sea, on a small orange boat, somebody lights one too.', 5600); });
    at(13.6, () => { for (let k = 0; k < 5; k++) sky.launch(60 + k * 68, 250 - Math.abs(2 - k) * -26, 'willow', ['gold', 'white'], { size: 0.72, ms: 900 + k * 60, quiet: k % 2 === 1 }); });
  }
  const on = () => { if (me !== mine) return; if (!document.hidden) sky.any(0.95); later(1100 + Math.random() * 1500, on); };
  later(short ? 11000 : 16500, on);
  later(short ? 3000 : 5200, () => me === mine && !mine.touched && line('Tap the sky for a rocket. Or draw with your finger.', 5000));
  await wait(short ? 7200 : 14500);
  return me === mine;
}

// the button at the bottom; resolves with true when it is tapped
export function askOn(words) {
  const b = $('.btn.on');
  if (!b || !me) return Promise.resolve(false);
  $('span', b);
  b.querySelector('span').textContent = words;
  b.classList.remove('off');
  return new Promise((ok) => { picked = ok; b.onclick = () => { wake(); sound.click(); b.classList.add('off'); picked = null; ok(true); }; });
}

// everything stops, but the picture stays
function reset() {
  me = null;
  timers.forEach(clearTimeout); timers = [];
  sky?.stop(); sky = null;
  fingers.clear();
  picked?.(false); picked = null;
}
export function closeShow() { if (me || showing()) { reset(); el.classList.add('away'); } }

// only the bay and the cat, quiet and dark, before it begins
export async function openBay() {
  await prepare().catch(() => {});
  reset();
  el.innerHTML = '<div class="bay"></div><div class="watcher"><img alt="" src="assets/cat/sky.webp"></div>';
  el.classList.remove('away');
}

// ---------- fingers ----------
const fingers = new Map();
const KINDS = ['ball', 'ring', 'willow', 'crackle', 'palm', 'heart', 'star', 'ball', 'willow'], COLOURS = [['gold', 'white'], ['red', 'gold'], ['pink', 'violet'], ['blue', 'white'], ['green', 'gold'], ['violet', 'blue'], ['orange', 'gold']];
let turn = 0;
function hands() {
  const board = $('.sky'), spot = (e) => { const s = board.getBoundingClientRect(); return [(e.clientX - s.left) / screen.u, (e.clientY - s.top - (screen.h - 852 * screen.u)) / screen.u]; };
  board.onpointerdown = (e) => { e.preventDefault(); wake(); const [x, y] = spot(e); fingers.set(e.pointerId, { x, y, moved: false }); try { board.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } };
  board.onpointermove = (e) => {
    const f = fingers.get(e.pointerId);
    if (!f || !sky) return;
    const [x, y] = spot(e), d = Math.hypot(x - f.x, y - f.y);
    if (!f.moved && d < 9) return;
    f.moved = true;
    for (let k = 1, n = Math.max(1, Math.round(d / 7)); k <= n; k++) sky.trace(f.x + (x - f.x) * k / n, f.y + (y - f.y) * k / n);      // no gaps when the finger is quick
    if (performance.now() - (f.fizz || 0) > 90) { f.fizz = performance.now(); sound.fizz(); }
    f.x = x; f.y = y; if (me) me.touched = true;
  };
  const lift = (e) => {
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (!f || f.moved || !sky || e.type !== 'pointerup' || sky.rockets.length > 7) return;
    if (me) me.touched = true;
    turn++;
    sky.launch(Math.max(24, Math.min(369, f.x)), Math.max(24, Math.min(388, f.y)), KINDS[turn % KINDS.length], any(COLOURS), { size: 0.75 + Math.random() * 0.35, ms: 560, from: [f.x + (Math.random() - 0.5) * 30, 690] });
    buzz();
  };
  board.onpointerup = board.onpointercancel = lift;
  $('.watcher').onclick = () => { wake(); if (me) me.touched = true; sound.purr(); if (sky && sky.rockets.length < 6) { sky.launch(196, 318 + Math.random() * 14, 'cat', ['orange', 'orange'], { size: 1.1, ms: 620, from: [196, 640] }); later(900, () => sound.meow(any([0, 2]))); } };
}

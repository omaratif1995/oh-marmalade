// The rooms and their levels. Every level is made from these numbers and a fixed seed, so it is the same for everybody.
import { KINDS } from './catalog.js';
import { TITLES } from './story.js';
import { random } from './engine.js';

// floor: where things may lie, in points of the 393 x 852 stage
export const ROOMS = [
  { id: 'kitchen', name: 'The kitchen', floor: { x0: 3, y0: 290, x1: 390, y1: 822 }, start: 18, end: 64, teaches: 'Tap what the boxes ask for.' },
  { id: 'living', name: 'The living room', floor: { x0: 3, y0: 290, x1: 390, y1: 822 }, start: 32, end: 78, teaches: 'Some boxes now ask for a group, like "It gives light".' },
  { id: 'playroom', name: 'The playroom', floor: { x0: 3, y0: 290, x1: 390, y1: 822 }, start: 38, end: 88, teaches: 'Some boxes only show a shadow.' },
  { id: 'garden', name: 'The greenhouse', floor: { x0: 3, y0: 290, x1: 390, y1: 822 }, start: 42, end: 98, teaches: 'Some boxes speak in riddles.' },
  { id: 'beach', name: 'The beach hut', floor: { x0: 3, y0: 290, x1: 390, y1: 822 }, start: 46, end: 106, teaches: 'Some labels fade. Remember what they said!' },
  { id: 'winter', name: 'The winter cabin', floor: { x0: 3, y0: 290, x1: 390, y1: 822 }, start: 50, end: 118, teaches: 'Everything you have learned, all mixed up.' },
];

// Where things belong when they are tidy: [middle, foot, size]. Every full box puts one thing back.
export const PLACES = {
  kitchen: [[322, 73, 42], [29, 74, 40], [175, 243, 50], [66, 74, 40], [367, 73, 40], [219, 244, 50], [325, 242, 52], [39, 119, 36], [184, 185, 34], [219, 185, 34], [259, 245, 46]],
  living: [[162, 197, 42], [239, 197, 42], [184, 278, 62], [200, 197, 42], [62, 201, 48], [368, 121, 42], [322, 296, 62], [29, 220, 46], [246, 273, 50]],
  playroom: [[303, 284, 48], [77, 305, 50], [189, 349, 58], [118, 302, 46], [338, 320, 34], [235, 349, 58], [149, 350, 50]],
  garden: [[79, 259, 54], [184, 259, 54], [285, 259, 54], [132, 259, 52], [237, 259, 54], [331, 258, 50], [105, 234, 40], [211, 234, 40], [307, 234, 40]],
  beach: [[88, 276, 54], [197, 276, 54], [303, 276, 54], [143, 276, 52], [252, 276, 52], [162, 220, 40], [200, 220, 40], [239, 220, 40]],
  winter: [[75, 291, 56], [171, 284, 56], [123, 288, 54], [219, 279, 54], [145, 210, 40], [189, 209, 40], [232, 208, 40], [53, 293, 40]],
};

export const LEVELS = 8;                                  // per room
const CLIMB = [0, 0.16, 0.34, 0.28, 0.52, 0.68, 0.6, 1];   // up, a rest, up again: a hard level is followed by an easier one

const MIX = {
  kitchen: [{ name: 1 }, { name: 1 }, { name: 1 }, { name: 1, color: 1.3 }, { name: 1, color: 0.35 }, { name: 1, color: 0.35 }, { name: 1, color: 0.45, tag: 0.15 }, { name: 1, color: 0.4, tag: 0.25 }],
  living: [{ name: 0.8, tag: 1.1 }, { name: 1, tag: 0.5, color: 0.25 }],
  playroom: [{ name: 0.6, shadow: 1.4 }, { name: 0.9, shadow: 0.7, tag: 0.35, color: 0.25 }],
  garden: [{ name: 0.6, riddle: 1.4 }, { name: 0.8, riddle: 0.8, tag: 0.35, color: 0.25, shadow: 0.15 }],
  beach: [{ name: 0.6, peek: 1.3 }, { name: 0.8, peek: 0.7, tag: 0.35, color: 0.25, shadow: 0.2, riddle: 0.25 }],
  winter: [{ name: 0.8, riddle: 0.5, shadow: 0.4, peek: 0.35, tag: 0.45, color: 0.3, list: 0.3 }],
};

// What is special about a level, so that no two evenings feel the same (the titles are in story.js):
// cat = he sleeps on the pile, blankets = things under a blanket, late = he drags in a second load half way,
// night = the lights are out, twin = boxes that want exactly one design, quiz = "What did he take?" when the room is tidy
const SPECIAL = {
  kitchen: [{}, {}, { quiz: 1 }, {}, { cat: 1 }, { cat: 1, quiz: 1 }, { late: 1 }, { cat: 1, late: 1 }],
  living: [{}, { cat: 1 }, { night: 1, quiz: 1 }, { cat: 1, twin: 1 }, { blankets: 2 }, { late: 1, twin: 1, quiz: 1 }, { blankets: 1, cat: 1 }, { blankets: 2, late: 1 }],
  playroom: [{ quiz: 1 }, { night: 1 }, { cat: 1, twin: 1 }, { cat: 1, quiz: 1 }, { blankets: 1, twin: 1 }, { cat: 1, late: 1 }, { late: 1, blankets: 1, quiz: 1 }, { cat: 1, blankets: 2, late: 1 }],
  garden: [{}, { cat: 1, quiz: 1 }, { late: 1 }, { cat: 1, twin: 1 }, { blankets: 1, quiz: 1 }, { night: 1 }, { cat: 1, twin: 1 }, { cat: 1, blankets: 2, late: 1 }],
  beach: [{ quiz: 1 }, { cat: 1 }, { late: 1 }, { cat: 1, twin: 1, quiz: 1 }, { blankets: 1 }, { night: 1, quiz: 1 }, { cat: 1, blankets: 1, twin: 1 }, { cat: 1, blankets: 2, late: 1 }],
  winter: [{}, { cat: 1, twin: 1, quiz: 1 }, { late: 1 }, { cat: 1 }, { blankets: 1, twin: 1, quiz: 1 }, { night: 1 }, { late: 1, blankets: 1 }, { cat: 1, blankets: 2, late: 1, twin: 1 }],
};
const LATE = 0.24;                                         // share of the things that comes later

const lerp = (a, b, t) => a + (b - a) * t;

// things = how many, hard 0..1 = how high the heaps are, dig = how many things lie in the way of a typical box
export function shape(things, hard, dig = lerp(0.2, 1.9, hard)) {
  const t = Math.min(1, Math.max(0, (things - 18) / 100));
  return {
    things,
    kinds: Math.max(5, Math.min(18, Math.round(things / lerp(3.7, 5.6, t)))),
    counts: t < 0.1 ? [3, 4] : t < 0.5 ? [2, 6] : [3, 9],
    cover: lerp(0.82, 1.8, t),
    maxScale: 1.4, minScale: 0.86,
    layers: hard < 0.05 ? [0.8, 0.2] : hard < 0.25 ? [0.58, 0.42] : hard < 0.6 ? [0.48, 0.34, 0.18] : [0.42, 0.3, 0.18, 0.1],
    heap: lerp(0, 0.95, Math.min(1, hard * 1.8)),
    pinned: lerp(0.04, 0.62, Math.min(1, hard * 1.3)), unseen: lerp(0, 0.16, hard),
    rules: {
      slots: 6,
      open: things < 30 ? 2 : 3,
      need: t < 0.12 ? [2, 3] : t < 0.6 ? [2, 4] : [3, 5],
      dig,
      mix: { name: 1 },
    },
  };
}

export function level(room, n) {
  const r = ROOMS.findIndex((x) => x.id === room), R = ROOMS[r];
  const things = Math.round(lerp(R.start, R.end, CLIMB[n - 1]));
  const hard = Math.min(1, r * 0.11 + CLIMB[n - 1] * 0.42 + (r > 0 ? 0.08 : 0));
  const out = shape(things, hard, r * 0.1 + CLIMB[n - 1] * (0.95 + r * 0.1));
  const mix = MIX[room];
  const extra = SPECIAL[room][n - 1];
  out.rules.mix = { ...mix[Math.min(n - 1, mix.length - 1)] };
  if (extra.twin) out.rules.mix.twin = 1.1;
  else if (r > 1) out.rules.mix.twin = 0.2;
  out.classes = Object.keys(KINDS[room]);
  const rng = random(room + n + '/guests');
  const guests = r === 0 ? 0 : n >= 7 ? 3 : n >= 5 ? 2 : 0;       // a few things that belong in another room
  if (guests) {
    const from = ROOMS[(r + n) % r].id;
    out.guestRoom = from;
    out.guests = rng.shuffle(Object.keys(KINDS[from]).filter((k) => !TWINS[k] || !out.classes.includes(TWINS[k]))).slice(0, guests);
    out.classes = rng.shuffle(out.classes.slice()).slice(0, Math.max(5, out.kinds - guests)).concat(out.guests);
    out.kinds = out.classes.length;
  }
  out.id = `${room}-${n}`;
  out.room = room; out.n = n; out.title = TITLES[room][n - 1]; out.floor = R.floor;
  out.seed = `marmalade/${room}/${n}`;
  out.cat = !!extra.cat;
  out.blankets = extra.blankets || 0;
  out.night = !!extra.night;
  out.quiz = !!extra.quiz;
  out.late = extra.late ? Math.round(things * LATE) : 0;
  if (extra.twin) out.designs = 3;
  return out;
}

// Never put these in the same level: at a glance they are the same thing.
export const TWINS = { glasses: 'sunglasses', sunglasses: 'glasses', mitten: 'ovenglove', ovenglove: 'mitten', donut: 'swimring', swimring: 'donut', candle: 'lantern', lantern: 'candle', sunhat: 'woolhat', woolhat: 'sunhat', basket: 'bucket', bucket: 'basket', milk: 'bottle', bottle: 'milk' };

export const allLevels = () => ROOMS.flatMap((r) => Array.from({ length: LEVELS }, (_, i) => level(r.id, i + 1)));

// One new mess every day, the same for everybody. Every weekday has its own flavour.
const WEEK = [
  ['Riddle Monday', 'The boxes speak in riddles', 48, 0.3, { riddle: 1.3, name: 0.2 }, {}],
  ['Shadow Tuesday', 'The boxes only show shadows', 52, 0.35, { shadow: 1.3, name: 0.2 }, { cat: true }],
  ['Colourful Wednesday', 'It is all about colours', 56, 0.4, { color: 1.4, tag: 0.5, name: 0.15 }, { blankets: 1, cat: false }],
  ['Lights-out Thursday', 'The power is gone. Bring a torch', 46, 0.35, { name: 1, tag: 0.3 }, { night: true, cat: false, blankets: 0 }],
  ['Twin Friday', 'Look closely: only exact twins count', 60, 0.42, { twin: 1.5, name: 0.25 }, { designs: 2, cat: true }],
  ['Memory Saturday', 'The labels fade', 62, 0.45, { peek: 1.3, name: 0.2 }, { cat: true }],
  ['Big Sunday', 'Everything at once', 98, 0.7, null, { cat: true, blankets: 2, late: 24 }],
];
export function daily(date) {
  const key = date.toISOString().slice(0, 10);
  const rng = random('daily/' + key);
  const [title, about, things, hard, mix, extra] = WEEK[(date.getUTCDay() + 6) % 7];
  const out = free(rng.pick(ROOMS).id, things + rng.int(-3, 3), hard, 'daily/' + key, rng);
  if (mix) out.rules.mix = mix;
  return Object.assign(out, { night: false, late: 0 }, extra, { id: 'daily', title, about, key, quiz: true });
}

// A mess of any size in any room, for playing on without end.
export function free(room, things, hard, seed, rng = random(seed), more = {}) {
  const out = shape(things, hard);
  out.rules.mix = { name: 0.8, riddle: 0.35, shadow: 0.3, peek: hard > 0.4 ? 0.25 : 0, tag: 0.45, color: 0.35, list: 0.25, twin: 0.35 };
  const from = rng.pick(ROOMS.filter((r) => r.id !== room)).id;
  const own = rng.shuffle(Object.keys(KINDS[room]));
  const take = Math.max(5, out.kinds - 3);
  out.classes = own.slice(0, take);
  out.guestRoom = from;
  out.classes = out.classes.concat(rng.shuffle(Object.keys(KINDS[from])).filter((k) => !out.classes.includes(TWINS[k])).slice(0, 3));
  out.kinds = out.classes.length;
  Object.assign(out, { id: 'free', room, title: 'One more mess', hardness: hard, floor: ROOMS.find((r) => r.id === room).floor, seed, cat: rng() < 0.5, blankets: rng() < 0.4 ? 1 : 0, quiz: rng() < 0.5 }, more);
  out.night = things < 80 && rng() < 0.22;
  out.late = !out.night && rng() < 0.4 ? Math.round(things * LATE) : 0;
  return out;
}

export function totalStars(save) {
  let n = 0;
  for (const s of Object.values(save.stars)) n += s;
  return n;
}

// A room opens when most of the room before it is tidy. No stars to grind, nothing to buy.
export const isOpen = (save, r) => r === 0 || ROOMS[r - 1] && Array.from({ length: LEVELS }, (_, i) => save.stars[`${ROOMS[r - 1].id}-${i + 1}`] || 0).filter(Boolean).length >= 6;

export function nextLevel(save) {
  for (let r = 0; r < ROOMS.length; r++) for (let n = 1; n <= LEVELS; n++) if (!save.stars[`${ROOMS[r].id}-${n}`]) return level(ROOMS[r].id, n);
  return null;
}

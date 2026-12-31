// The rooms and their levels. Every level is made from these numbers and a fixed seed, so it is the same for everybody.
import { KINDS, BIG } from './catalog.js';
import { TITLES } from './story.js';
import { random, STAGE_W } from './engine.js';

// start, end = how many things lie about in the first and in the biggest level
export const ROOMS = [
  { id: 'kitchen', name: 'The kitchen', start: 18, end: 120, teaches: 'Tap what the boxes ask for.' },
  { id: 'living', name: 'The living room', start: 40, end: 150, teaches: 'Some boxes now ask for a group, like "It gives light".' },
  { id: 'playroom', name: 'The playroom', start: 46, end: 168, teaches: 'Some boxes only show a shadow.' },
  { id: 'garden', name: 'The greenhouse', start: 50, end: 190, teaches: 'Some boxes speak in riddles.' },
  { id: 'beach', name: 'The beach hut', start: 54, end: 210, teaches: 'Some labels fade. Remember what they said!' },
  { id: 'winter', name: 'The winter cabin', start: 60, end: 240, teaches: 'Everything you have learned, all mixed up.' },
];

// The party: two levels beside the rooms, open for everybody from the start. They count for stars, but not for opening rooms.
export const PARTY = [
  { id: 'silvester', name: 'Silvester', things: 100, wide: 2.5, hard: 0.42, dig: 0.95, late: 20, seed: 1, hours: [21 * 60, 24 * 60 - 1], teaches: 'The clock runs while you tidy up. When the terrace is clean, it is midnight.',
    kinds: 'partyhat bubbly flute blower popper sparkler skyrocket luckypig clover horseshoe ladybird tophat bowtie partymask discoball krapfen microphone fondue icebucket partycake speaker',
    mix: { name: 1, riddle: 0.4, tag: 0.5, color: 0.3, twin: 0.15 } },
  { id: 'newyear', name: 'New Year', things: 138, wide: 3, hard: 0.56, dig: 1.05, late: 30, seed: 1, blankets: 1, quiz: true, hours: [9 * 60, 12 * 60], teaches: 'Everybody had a wonderful time. You can tell. They come back for breakfast at twelve.',
    kinds: 'partyhat bubbly flute blower popper luckypig clover horseshoe tophat krapfen pretzel fondue discoball icebucket partycake thermos woolhat scarf mitten socks slippers snowman sled',
    mix: { name: 0.9, riddle: 0.45, tag: 0.5, color: 0.3, shadow: 0.3, peek: 0.2, twin: 0.3, list: 0.2 } },
];

// The rooms grow while you play: how wide each level is, in screens. Swipe to look around.
// WIDEST = how wide the picture of the room is. A narrower level shows the middle of it.
export const WIDEST = { kitchen: 2, living: 2.5, playroom: 2.5, garden: 3, beach: 3, winter: 3, silvester: 3, newyear: 3 };
export const WIDE = {
  kitchen: [1, 1, 1, 1.5, 1.5, 1.75, 1.75, 2],
  living: [1, 1.5, 1.5, 1.5, 2, 2, 2, 2.5],
  playroom: [1, 1.5, 1.75, 1.75, 2, 2.25, 2.25, 2.5],
  garden: [1, 1.5, 2, 2, 2.25, 2.5, 2.5, 3],
  beach: [1, 1.75, 2, 2, 2.5, 2.75, 2.5, 3],
  winter: [1, 2, 2, 2, 2.75, 3, 2.75, 3],
};
// In the corners of the widest rooms the floor begins further down: [x in the picture, where the floor begins]
const CORNERS = { kitchen: [[0, 385], [39, 326], [180, 300], [650, 300], [746, 332], [786, 368]], living: [[0, 379], [145, 310], [852, 301], [938, 335], [982, 330]], beach: [[0, 385], [155, 301], [1014, 295], [1179, 385]] };
// on the terrace things lie in front of the bench and the tables
CORNERS.silvester = CORNERS.newyear = [[0, 334], [105, 346], [165, 306], [220, 292], [250, 318], [385, 320], [430, 298], [900, 296], [985, 300], [1065, 322], [1137, 312], [1179, 300]];
// where things may lie, in points of the stage (852 high, 393 for every screen)
function floor(room, wide) {
  const cut = (WIDEST[room] - wide) / 2 * STAGE_W;
  return { x0: 3, y0: 290, x1: Math.round(STAGE_W * wide) - 3, y1: 822, line: wide > 1 && CORNERS[room] ? CORNERS[room].map(([x, y]) => [x - cut, y]) : null };
}

// Where things belong when they are tidy: [middle, foot, size]. Every full box puts one thing back.
export const PLACES = {
  kitchen: [[322, 73, 42], [29, 74, 40], [175, 243, 50], [66, 74, 40], [367, 73, 40], [219, 244, 50], [325, 242, 52], [39, 119, 36], [184, 185, 34], [219, 185, 34], [259, 245, 46]],
  living: [[162, 197, 42], [239, 197, 42], [184, 278, 62], [200, 197, 42], [62, 201, 48], [322, 296, 62], [29, 220, 46], [246, 273, 50]],
  playroom: [[303, 284, 48], [77, 305, 50], [189, 349, 58], [118, 302, 46], [338, 320, 34], [235, 349, 58], [149, 350, 50]],
  garden: [[79, 259, 54], [184, 259, 54], [285, 259, 54], [132, 259, 52], [237, 259, 54], [331, 258, 50], [105, 234, 40], [211, 234, 40], [307, 234, 40]],
  beach: [[88, 276, 54], [197, 276, 54], [303, 276, 54], [143, 276, 52], [252, 276, 52], [162, 220, 40], [200, 220, 40], [239, 220, 40]],
  winter: [[75, 291, 56], [171, 284, 56], [123, 288, 54], [219, 279, 54], [145, 210, 40], [189, 209, 40], [232, 208, 40], [53, 293, 40]],
};

// The same for the wide pictures. The middle of the wall comes first, because every level shows it.
const WALLS = {
  kitchen: [[375, 206, 50], [330, 206, 50], [500, 200, 46], [572, 206, 50], [420, 206, 48], [622, 206, 50], [248, 55, 38], [395, 155, 34], [490, 55, 38], [355, 155, 34], [207, 55, 38], [530, 55, 38], [215, 98, 32], [740, 107, 46], [48, 172, 38], [88, 172, 38], [56, 216, 36], [95, 216, 36], [42, 77, 36], [82, 77, 36], [66, 257, 34], [104, 257, 34], [50, 120, 34], [90, 120, 34]],
  living: [[245, 182, 46], [735, 222, 50], [470, 246, 56], [470, 186, 38], [300, 182, 46], [590, 255, 54], [690, 222, 50], [515, 186, 36], [785, 222, 48], [430, 186, 36], [695, 190, 36], [760, 190, 36], [195, 182, 44], [340, 180, 42], [870, 203, 50], [925, 205, 50], [58, 189, 38], [60, 248, 44], [58, 142, 34], [58, 103, 34]],
  playroom: [[675, 186, 50], [342, 212, 52], [394, 210, 50], [620, 186, 50], [730, 186, 50], [640, 243, 44], [705, 243, 44], [820, 247, 52], [290, 214, 50], [640, 281, 32], [705, 281, 32], [95, 208, 48], [880, 248, 52], [45, 208, 48], [940, 250, 52], [45, 266, 34], [103, 257, 34], [50, 304, 32], [105, 293, 32]],
  garden: [[560, 212, 52], [680, 212, 52], [450, 212, 52], [620, 212, 50], [505, 212, 50], [735, 212, 50], [535, 183, 38], [650, 183, 38], [370, 211, 52], [835, 219, 50], [310, 211, 52], [900, 147, 38], [950, 104, 36], [250, 211, 52], [965, 219, 50], [190, 211, 52], [950, 147, 38], [130, 211, 50], [1030, 219, 50], [880, 104, 36], [1000, 147, 38], [900, 219, 48], [480, 268, 34], [640, 268, 34], [560, 268, 34]],
  beach: [[575, 243, 52], [685, 243, 52], [465, 243, 52], [630, 243, 50], [520, 243, 50], [835, 243, 52], [360, 243, 52], [775, 243, 50], [410, 243, 50], [895, 243, 52], [300, 243, 52], [530, 177, 34], [640, 177, 34], [955, 243, 52], [240, 243, 52], [180, 243, 50], [1000, 243, 48]],
  silvester: [[750, 199, 48], [300, 219, 50], [840, 199, 48], [378, 219, 50], [545, 181, 36], [795, 199, 48], [340, 219, 50], [930, 199, 48], [262, 219, 48], [705, 199, 46], [885, 199, 48], [500, 181, 36], [1005, 220, 48], [588, 181, 34], [518, 290, 50], [1045, 221, 48], [180, 238, 44], [137, 251, 44], [1085, 221, 48], [1122, 220, 48], [90, 262, 44]],
  newyear: [[750, 199, 48], [300, 219, 50], [840, 199, 48], [378, 219, 50], [545, 181, 36], [795, 199, 48], [340, 219, 50], [930, 199, 48], [262, 219, 48], [705, 199, 46], [885, 199, 48], [500, 181, 36], [1005, 220, 48], [588, 181, 34], [518, 290, 50], [1045, 221, 48], [180, 238, 44], [137, 251, 44], [1085, 221, 48], [1122, 220, 48], [90, 262, 44]],
  winter: [[620, 153, 40], [545, 262, 46], [715, 262, 46], [415, 230, 50], [795, 243, 50], [570, 153, 40], [670, 153, 40], [850, 243, 50], [360, 233, 50], [905, 243, 50], [305, 236, 50], [520, 153, 38], [720, 153, 38], [462, 227, 46], [240, 244, 50], [1015, 232, 52], [195, 246, 50], [1080, 232, 52], [140, 249, 50], [985, 117, 38], [1030, 117, 38], [1075, 117, 38], [1118, 117, 38], [985, 57, 34], [1030, 57, 34], [1075, 57, 34], [1118, 57, 34], [85, 252, 48]],
};
export function placesFor(l) {
  if (l.wide <= 1) return PLACES[l.room];
  const cut = (WIDEST[l.room] - l.wide) / 2 * STAGE_W, W = l.rules.width;
  return WALLS[l.room].map(([x, y, size]) => [x - cut, y, size]).filter(([x, , size]) => x > size / 2 + 4 && x < W - size / 2 - 4);
}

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
const part = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));

// things = how many, hard 0..1 = how high the heaps are, dig = how many things lie in the way of a typical box, wide = screens
export function shape(room, things, hard, dig = lerp(0.2, 1.9, hard), wide = 1) {
  const t = part(things, 18, 218), full = part(things / wide, 18, 80);
  const kinds = Math.max(5, Math.min(24, Math.round(things / lerp(3.7, 8.6, t))));
  return {
    things, wide, kinds,
    counts: [things < 30 ? 3 : 2, Math.max(4, Math.ceil(things / kinds * 1.6))],
    cover: lerp(0.8, 1.25, full),
    maxScale: wide > 1 ? 1.25 : 1.4, minScale: 0.86,
    layers: hard < 0.05 ? [0.8, 0.2] : hard < 0.25 ? [0.58, 0.42] : hard < 0.6 ? [0.48, 0.34, 0.18] : [0.42, 0.3, 0.18, 0.1],
    heap: lerp(0, 0.95, Math.min(1, hard * 1.8)),
    pinned: lerp(0.04, 0.62, Math.min(1, hard * 1.3)), unseen: lerp(0, 0.16, hard),
    floor: floor(room, wide),
    rules: {
      width: Math.round(STAGE_W * wide),
      slots: 6,
      open: things < 30 ? 2 : 3,
      need: things < 30 ? [2, 3] : things < 80 ? [2, 4] : things < 160 ? [3, 5] : [3, 6],
      dig,
      mix: { name: 1 },
    },
  };
}

// Which kinds lie about: a few big ones, small ones from this room, and some guests that belong in another room.
function choose(out, room, from, guests, rng) {
  const own = rng.shuffle(Object.keys(KINDS[room])), big = own.filter((k) => BIG.has(k)), small = own.filter((k) => !BIG.has(k));
  const few = big.slice(0, out.things < 30 ? 0 : out.things < 45 ? 1 : out.things < 85 ? 2 : 3);
  guests = Math.max(guests, out.kinds - few.length - small.length);
  const visitors = guests > 0 ? rng.shuffle(Object.keys(KINDS[from])).filter((k) => !BIG.has(k)).slice(0, guests + 4) : [];
  const list = few.concat(small.slice(0, Math.max(4, out.kinds - few.length - Math.max(0, guests))));
  let left = guests;
  for (const k of visitors) if (left > 0 && !alike(k, list)) { list.push(k); left--; }
  if (guests > 0) { out.guestRoom = from; out.guests = list.slice(-guests); }
  out.classes = list; out.kinds = list.length;
}

const CLOCK = [646, 208, 26];                             // on the terrace: middle and radius of its face (art/tools/build_ui.py: clock)
function special(S) {
  const out = shape(S.id, S.things, S.hard, S.dig, S.wide);
  out.classes = S.kinds.split(' '); out.kinds = out.classes.length;
  out.counts = [2, Math.ceil(S.things / out.kinds * 1.7)];
  out.rules.mix = { ...S.mix }; out.rules.need = [2, 4];
  const cut = (WIDEST[S.id] - S.wide) / 2 * STAGE_W;
  return Object.assign(out, { id: S.id + '-1', room: S.id, n: 1, special: true, title: TITLES[S.id][0], seed: `marmalade/${S.id}/${S.seed}`, cat: false, blankets: S.blankets || 0, night: false, quiz: !!S.quiz, late: S.late,
    clock: [CLOCK[0] - cut, CLOCK[1], CLOCK[2]], hours: S.hours });
}

export function level(room, n) {
  const party = PARTY.find((x) => x.id === room);
  if (party) return special(party);
  const r = ROOMS.findIndex((x) => x.id === room), R = ROOMS[r];
  const things = Math.round(lerp(R.start, R.end, CLIMB[n - 1]));
  const hard = Math.min(1, r * 0.11 + CLIMB[n - 1] * 0.42 + (r > 0 ? 0.08 : 0));
  const out = shape(room, things, hard, lerp(0.1 + r * 0.14, 1.35 + r * 0.12, CLIMB[n - 1]), WIDE[room][n - 1]);
  const mix = MIX[room];
  const extra = SPECIAL[room][n - 1];
  out.rules.mix = { ...mix[Math.min(n - 1, mix.length - 1)] };
  if (extra.twin) out.rules.mix.twin = 1.1;
  else if (r > 1) out.rules.mix.twin = 0.2;
  choose(out, room, ROOMS[(r + n) % Math.max(1, r)].id, r === 0 ? 0 : n >= 7 ? 3 : n >= 5 ? 2 : 0, random(room + n + '/kinds'));
  out.id = `${room}-${n}`;
  out.room = room; out.n = n; out.title = TITLES[room][n - 1];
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
const PAIRS = 'glasses-sunglasses mitten-ovenglove donut-swimring candle-lantern sunhat-woolhat basket-bucket milk-bottle basket-logbasket stool-ladder shoppingbag-sack suitcase-coolbox flowerpot-firtree'.split(' ').map((p) => p.split('-'));
const alike = (k, list) => PAIRS.some(([a, b]) => (k === a && list.includes(b)) || (k === b && list.includes(a)));

export const allLevels = () => ROOMS.flatMap((r) => Array.from({ length: LEVELS }, (_, i) => level(r.id, i + 1))).concat(PARTY.map((x) => level(x.id, 1)));

// One new mess every day, the same for everybody. Every weekday has its own flavour.
const WEEK = [
  ['Riddle Monday', 'The boxes speak in riddles', 62, 0.3, { riddle: 1.3, name: 0.2 }, {}],
  ['Shadow Tuesday', 'The boxes only show shadows', 74, 0.35, { shadow: 1.3, name: 0.2 }, { cat: true }],
  ['Colourful Wednesday', 'It is all about colours', 84, 0.4, { color: 1.4, tag: 0.5, name: 0.15 }, { blankets: 1, cat: false }],
  ['Lights-out Thursday', 'The power is gone. Bring a torch', 62, 0.35, { name: 1, tag: 0.3 }, { night: true, cat: false, blankets: 0 }],
  ['Twin Friday', 'Look closely: only exact twins count', 84, 0.42, { twin: 1.5, name: 0.25 }, { designs: 2, cat: true }],
  ['Memory Saturday', 'The labels fade', 92, 0.45, { peek: 1.3, name: 0.2 }, { cat: true }],
  ['Big Sunday', 'Everything at once, in one very wide room', 160, 0.7, null, { cat: true, blankets: 2, late: 38 }],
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
  const wide = Math.min(WIDEST[room], Math.max(1, Math.round(things / 27) / 2));
  const out = shape(room, things, hard, undefined, wide);
  out.rules.mix = { name: 0.8, riddle: 0.35, shadow: 0.3, peek: hard > 0.4 ? 0.25 : 0, tag: 0.45, color: 0.35, list: 0.25, twin: 0.35 };
  choose(out, room, rng.pick(ROOMS.filter((r) => r.id !== room)).id, 3, rng);
  Object.assign(out, { id: 'free', room, title: 'One more mess', hardness: hard, seed, cat: rng() < 0.5, blankets: rng() < 0.4 ? 1 : 0, quiz: rng() < 0.5 }, more);
  out.night = things < 90 && rng() < 0.22;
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

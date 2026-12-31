// The rules of the game. No drawing and no page here: the same file runs in the game and in the tests.
//
// The fair-play promise, kept by nextBox() and checked by tests/fair.mjs:
//   1. When a box opens, everything it asks for is at least partly in sight. No digging blind.
//   2. It can be filled with the free places left on the shelf, whatever the player does with the other boxes.
//   3. Things on the shelf can always go back to where they lay. So every level can be finished from every position.

export const STAGE_W = 393;                  // one screen. A room can be wider than that: rules.width
export const STAGE_H = 852;
export const CELL = 3;                       // the room is a grid of 3 x 3 point cells
const GH = Math.ceil(STAGE_H / CELL);
const columns = (width) => Math.ceil(width / CELL);

export const FREE = 0.86;                    // share that must be uncovered before a thing can be picked up: only a touching corner is forgiven
export const SIGHT = 0.14;                   // share that must be uncovered before a box may ask for it
export const SIGHT_CELLS = 16;               // ... and at least this many cells, so it is never just a sliver

// ---------- random numbers that repeat for the same seed ----------

export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function random(seed) {
  let a = (typeof seed === 'string' ? hash(seed) : seed) >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  };
  next.state = () => a;
  next.restore = (s) => { a = s >>> 0; };
  return next;
}

// ---------- which cells a thing covers ----------

// shape = { w, h: size in stage points, mw, mh: mask size, mask: Uint8Array of 0/1 }
export function cellsOf(shape, x, y, rot = 0, flip = false, scale = 1, width = STAGE_W) {
  const GW = columns(width);
  const w = shape.w * scale, h = shape.h * scale;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const ex = (Math.abs(w * cos) + Math.abs(h * sin)) / 2, ey = (Math.abs(w * sin) + Math.abs(h * cos)) / 2;
  const x0 = Math.max(0, Math.floor((x - ex) / CELL)), x1 = Math.min(GW - 1, Math.floor((x + ex) / CELL));
  const y0 = Math.max(0, Math.floor((y - ey) / CELL)), y1 = Math.min(GH - 1, Math.floor((y + ey) / CELL));
  const out = [];
  for (let gy = y0; gy <= y1; gy++) {
    const dy = (gy + 0.5) * CELL - y;
    for (let gx = x0; gx <= x1; gx++) {
      const dx = (gx + 0.5) * CELL - x;
      let u = (dx * cos + dy * sin) / w + 0.5;
      const v = (-dx * sin + dy * cos) / h + 0.5;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      if (flip) u = 1 - u;
      const mx = Math.min(shape.mw - 1, Math.floor(u * shape.mw)), my = Math.min(shape.mh - 1, Math.floor(v * shape.mh));
      if (shape.mask[my * shape.mw + mx]) out.push(gy * GW + gx);
    }
  }
  return Int32Array.from(out);
}

// ---------- the pile: who lies on top of whom ----------

// Things are numbered from the bottom of the pile to the top, so a higher number always lies above a lower one.
export class Pile {
  constructor(cells, width = STAGE_W) {
    const GW = this.gw = columns(width);
    this.cells = cells;
    this.n = cells.length;
    this.here = new Uint8Array(this.n).fill(1);
    this.seen = new Int32Array(this.n);
    this.top = new Int16Array(GW * GH).fill(-1);
    const count = new Int32Array(GW * GH + 1);
    for (const list of cells) for (const c of list) count[c + 1]++;
    for (let c = 0; c < GW * GH; c++) count[c + 1] += count[c];
    this.from = count;
    this.stack = new Int16Array(count[GW * GH]);
    const fill = count.slice();
    for (let i = 0; i < this.n; i++) for (const c of cells[i]) { this.stack[fill[c]++] = i; this.top[c] = i; }
    for (let c = 0; c < GW * GH; c++) if (this.top[c] >= 0) this.seen[this.top[c]]++;
  }
  share(i) { return this.cells[i].length ? this.seen[i] / this.cells[i].length : 0; }
  isFree(i) { return this.here[i] === 1 && this.share(i) >= FREE; }
  inSight(i) { return this.here[i] === 1 && this.share(i) >= SIGHT && this.seen[i] >= Math.min(SIGHT_CELLS, this.cells[i].length * 0.5); }
  take(i) {
    if (!this.here[i]) return;
    this.here[i] = 0;
    const { top, from, stack, here, seen } = this;
    for (const c of this.cells[i]) {
      if (top[c] !== i) continue;
      let j = -1;
      for (let k = from[c + 1] - 1; k >= from[c]; k--) if (here[stack[k]]) { j = stack[k]; break; }
      top[c] = j;
      if (j >= 0) seen[j]++;
    }
    seen[i] = 0;
  }
  put(i) {
    if (this.here[i]) return;
    this.here[i] = 1;
    const { top, seen } = this;
    for (const c of this.cells[i]) {
      const t = top[c];
      if (t < i) { if (t >= 0) seen[t]--; top[c] = i; seen[i]++; }
    }
  }
  // the things lying on i, with the number of cells of i each one covers
  covers(i) {
    const found = new Map();
    const { from, stack, here } = this;
    for (const c of this.cells[i]) {
      for (let k = from[c + 1] - 1; k >= from[c]; k--) {
        const j = stack[k];
        if (j <= i) break;
        if (here[j]) found.set(j, (found.get(j) || 0) + 1);
      }
    }
    return found;
  }
  at(x, y) {
    const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
    return gx < 0 || gy < 0 || gx >= this.gw || gy >= GH ? -1 : this.top[gy * this.gw + gx];
  }
}

// Lift whatever lies on i until i can be picked up. Works on the pile itself and returns the lifted things in order,
// or null when that is not possible. cheap(j) says which things cost nothing to lift. The caller puts them back.
function uncover(pile, i, cheap, lifted, depth = 0) {
  while (!pile.isFree(i)) {
    let best = -1, value = -1;
    for (const [j, cells] of pile.covers(i)) {
      const v = cells * (cheap(j) ? 3 : 1) * (pile.isFree(j) ? 1.6 : 1);
      if (v > value) { value = v; best = j; }
    }
    if (best < 0) return false;
    if (!pile.isFree(best) && (depth > 8 || !uncover(pile, best, cheap, lifted, depth + 1))) return false;
    if (!pile.here[best]) continue;
    pile.take(best);
    lifted.push(best);
  }
  return true;
}

// ---------- boxes ----------

// kinds: name, shadow, riddle, peek (all want one class) | twin (one exact design) | color, tag (many classes) | list (certain things, one of each)
const ONE_CLASS = new Set(['name', 'shadow', 'riddle', 'peek']);

// 2 = surely fits, 1 = also fine (a box is generous, but never counts on these), 0 = does not fit
export function fits(box, thing) {
  if (!box || box.need <= 0 || thing.kind !== 'thing') return 0;
  if (ONE_CLASS.has(box.kind)) return thing.cls === box.key ? 2 : 0;
  if (box.kind === 'twin') return thing.sprite === box.key ? 2 : 0;
  if (box.kind === 'color') return thing.color[box.key] || 0;
  if (box.kind === 'tag') return thing.tags[box.key] || 0;
  if (box.kind === 'list') return box.want.includes(thing.cls) ? 2 : 0;
  return 0;
}

// ---------- one game ----------

export class Game {
  // things: from the bottom of the pile to the top: { kind, cls, sprite, x, y, rot, flip, scale, color:{}, tags:{} }
  // rules: { width, slots, open, need:[lo,hi], dig: how many things lie in the way of a typical box, mix:{name:1,...} }
  constructor(things, shapes, rules, seed, saved = null) {
    this.things = things;
    this.rules = rules;
    this.rng = random(seed);
    this.width = rules.width || STAGE_W;
    this.pile = new Pile(things.map((t) => cellsOf(shapes[t.sprite], t.x, t.y, t.rot, t.flip, t.scale, this.width)), this.width);
    this.where = things.map((t) => (t.late ? 'away' : 'room'));          // room | shelf | box | gone | away (still to come)
    this.first = things.filter((t) => t.kind === 'thing' && !t.late).length;
    things.forEach((t, i) => { if (t.late) this.pile.take(i); });
    this.shelf = [];
    this.boxes = new Array(rules.open).fill(null);
    this.recent = [];
    this.lifts = 0; this.mistakes = 0; this.crashes = 0; this.filled = 0; this.found = 0;
    this.streak = 0; this.bestStreak = 0;
    this.total = things.filter((t) => t.kind === 'thing').length;
    if (saved) this.restore(saved);
  }

  left() { let n = 0; for (let i = 0; i < this.things.length; i++) if (this.things[i].kind === 'thing' && this.where[i] !== 'box') n++; return n; }
  room() { return this.rules.slots - this.shelf.length; }
  isOver() { return this.left() === 0; }
  isFull() { return this.shelf.length >= this.rules.slots; }

  // which open box takes this thing: a sure match first, then the box that is closest to full
  boxFor(i) {
    let best = -1, value = -1;
    this.boxes.forEach((b, k) => {
      const f = fits(b, this.things[i]);
      if (!f) return;
      const v = f * 100 - b.need + (b.kind === 'twin' ? 80 : b.kind === 'color' || b.kind === 'tag' ? 0 : 50);
      if (v > value) { value = v; best = k; }
    });
    return best;
  }

  drop(i, k) {
    const b = this.boxes[k];
    this.where[i] = 'box';
    b.got.push(i);
    b.need--;
    if (b.kind === 'list') b.want.splice(b.want.indexOf(this.things[i].cls), 1);
    this.found++;
  }

  // The player taps thing i. Returns what happened, for the screen to show.
  tap(i) {
    const t = this.things[i];
    if (this.where[i] !== 'room') return { type: 'none' };
    if (!this.pile.isFree(i)) return { type: 'pinned', i, by: [...this.pile.covers(i)].sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]) };
    if (t.kind !== 'thing') {
      this.pile.take(i);
      this.where[i] = 'gone';
      return { type: t.kind, i };
    }
    const k = this.boxFor(i);
    if (k >= 0) {
      this.pile.take(i);
      this.drop(i, k);
      this.bestStreak = Math.max(this.bestStreak, ++this.streak);
      return { type: 'box', i, box: k, full: this.boxes[k].need === 0, streak: this.streak };
    }
    if (this.isFull()) {                              // one thing too many: everything goes back into the room
      const back = this.shelf.slice();
      for (const j of back) { this.pile.put(j); this.where[j] = 'room'; }
      this.shelf = [];
      this.crashes++;
      this.streak = 0;
      return { type: 'crash', i, back };
    }
    const useful = this.inTheWay(i);
    this.pile.take(i);
    this.where[i] = 'shelf';
    this.shelf.push(i);
    this.lifts++;
    if (!useful) { this.mistakes++; this.streak = 0; }
    return { type: 'shelf', i, slot: this.shelf.length - 1, full: this.isFull(), useful };
  }

  // Does this thing lie on something an open box is asking for (or on something that lies on it)?
  inTheWay(i) {
    const seen = new Set();
    const todo = [];
    for (let t = 0; t < this.things.length; t++) if (this.where[t] === 'room' && this.boxFor(t) >= 0) todo.push(t);
    while (todo.length) {
      const t = todo.pop();
      const enough = this.pile.cells[t].length * 0.06;
      for (const [j, cells] of this.pile.covers(t)) {
        if (cells < enough) continue;
        if (j === i) return true;
        if (!seen.has(j)) { seen.add(j); if (!this.pile.isFree(j)) todo.push(j); }
      }
    }
    return false;
  }

  putBack(i) {
    const k = this.shelf.indexOf(i);
    if (k < 0) return false;
    this.shelf.splice(k, 1);
    this.where[i] = 'room';
    this.pile.put(i);
    return true;
  }

  // Take a full box away.
  retire(k) {
    const old = this.boxes[k];
    if (!old || old.need > 0) return null;
    this.filled++;
    this.recent.unshift(old.kind + ':' + old.key);
    this.recent.length = Math.min(this.recent.length, 4);
    this.boxes[k] = null;
    return old;
  }

  // Open a new box in an empty place. Matching things on the shelf jump in by themselves.
  open(k) {
    const box = this.nextBox();
    if (!box) return { box: null, jumped: [] };
    this.boxes[k] = box;
    return { box, jumped: this.absorb(k) };
  }

  absorb(k) {
    const jumped = [];
    for (const i of this.shelf.slice()) {
      const b = this.boxes[k];
      if (!b || b.need <= 0) break;
      if (!fits(b, this.things[i])) continue;
      this.shelf.splice(this.shelf.indexOf(i), 1);
      this.drop(i, k);
      jumped.push(i);
    }
    return jumped;
  }

  // Fill empty places. An empty place can stay empty for a while when a new box could spoil an open one.
  openAll() {
    const events = [];
    for (let k = 0; k < this.boxes.length; k++) this.retire(k);
    this.bringMore();
    for (let k = 0; k < this.boxes.length; k++) {
      if (this.boxes[k]) continue;
      const r = this.open(k);
      if (r.box) events.push({ k, ...r });
    }
    return events;
  }

  // The second load comes when about half of the first is gone. Never when it would make an open box impossible:
  // then it simply waits for the next full box. Returns { late: the things that have just arrived, cat } or null.
  bringMore() {
    const late = [];
    this.where.forEach((w, i) => { if (w === 'away') late.push(i); });
    if (!late.length) return null;
    const here = this.remaining().length;
    if (here > this.first * 0.5) return null;
    const cat = this.things.findIndex((t, i) => t.kind === 'cat' && this.where[i] === 'room');       // he gets up to fetch it
    if (cat >= 0) { this.pile.take(cat); this.where[cat] = 'gone'; }
    for (const i of late) { this.pile.put(i); this.where[i] = 'room'; }
    const items = this.remaining();
    const fine = this.boxes.every((b) => { if (!b || b.need <= 0) return true; const p = this.plan(b, items); return p && p.all <= this.room(); });
    if (fine || !here) return { late, cat };
    for (const i of late.slice().reverse()) { this.pile.take(i); this.where[i] = 'away'; }
    if (cat >= 0) { this.pile.put(cat); this.where[cat] = 'room'; }
    return null;
  }

  // ---------- the fair dealer ----------

  remaining() { const out = []; for (let i = 0; i < this.things.length; i++) if (this.things[i].kind === 'thing' && (this.where[i] === 'room' || this.where[i] === 'shelf')) out.push(i); return out; }

  // Every open box keeps enough things that no other box can take away, whatever the player does.
  safe(box, items) {
    const all = this.boxes.filter((b) => b && b.need > 0).concat(box);
    return all.every((b) => {
      const mine = items.filter((i) => fits(b, this.things[i]) === 2 && !all.some((o) => o !== b && fits(o, this.things[i]) > 0));
      if (b.kind !== 'list') return mine.length >= b.need;
      const have = {};
      for (const i of mine) have[this.things[i].cls] = (have[this.things[i].cls] || 0) + 1;
      return b.want.every((c) => (have[c] = (have[c] || 0) - 1) >= 0);
    });
  }

  // How much must be moved out of the way to fill this box? all = places on the shelf in the worst case,
  // paid = the same, but things that fit an open box are free. null = cannot be filled with this much room.
  plan(box, items, limit = 99) {
    const { pile } = this;
    const lifted = [], order = [];
    let need = box.need;
    const want = box.kind === 'list' ? box.want.slice() : null;
    const suits = (i) => fits(box, this.things[i]) === 2 && (!want || want.includes(this.things[i].cls));
    const free = (j) => this.things[j].kind !== 'thing';
    const got = (i) => { need--; if (want) want.splice(want.indexOf(this.things[i].cls), 1); };
    for (const i of this.shelf) if (need > 0 && suits(i)) got(i);
    let pool = items.filter((i) => this.where[i] === 'room' && suits(i));
    let all = 0, paid = 0, ok = true;
    const cheap = (j) => free(j) || suits(j) || this.boxFor(j) >= 0;
    while (need > 0) {
      pool = pool.filter((i) => pile.here[i] && suits(i));
      if (!pool.length) { ok = false; break; }
      let best = pool.findIndex((i) => pile.isFree(i)), bestCost = 1e9, bestLift = [];
      if (best >= 0) best = pool[best];
      else for (const i of pool.sort((a, b) => pile.share(b) - pile.share(a)).slice(0, 7)) {          // the ones that lie most in the open are the cheapest
        const l = [];
        const can = uncover(pile, i, cheap, l);
        for (let k = l.length - 1; k >= 0; k--) pile.put(l[k]);
        if (!can) continue;
        let cost = 0;
        for (const j of l) if (!free(j) && !suits(j)) cost += this.boxFor(j) >= 0 ? 0.4 : 1;
        if (cost < bestCost) { bestCost = cost; best = i; bestLift = l; }
      }
      if (best < 0) { ok = false; break; }
      for (const j of bestLift) {
        pile.take(j); lifted.push(j); order.push(j);
        if (free(j)) continue;
        if (need > 0 && suits(j)) { got(j); continue; }
        all++;
        if (this.boxFor(j) < 0) paid++;
      }
      if (all > limit) { ok = false; break; }
      if (need > 0 && pile.here[best]) { pile.take(best); lifted.push(best); order.push(best); got(best); }
    }
    for (let k = lifted.length - 1; k >= 0; k--) pile.put(lifted[k]);
    return ok ? { all, paid, order } : null;
  }

  nextBox() {
    const items = this.remaining();
    if (!items.length) return null;
    const { rules, rng, things, pile } = this;
    const room = this.room();
    const handy = items.filter((i) => this.where[i] === 'shelf' || pile.inSight(i));      // promise 1: only these can be asked for
    const crowded = this.shelf.length / rules.slots;
    const [needLo, needHi] = rules.need;
    const goal = Math.floor(rules.dig) + (rng() < rules.dig % 1 ? 1 : 0);                  // dig 1.3 = mostly one thing in the way, now and then two

    const options = [];
    const offer = (kind, key, supply, sight, weight) => {
      if (weight <= 0) return;
      for (let n = needLo; n <= Math.min(needHi, sight); n++) {
        const rest = supply - n;
        options.push({ kind, key, n, w: weight * (rest === 1 ? 0.25 : 1) * (rest === 0 ? 1.25 : 1) });
      }
    };
    const count = (list, key) => { const m = {}; for (const i of list) for (const k of key(things[i])) m[k] = (m[k] || 0) + 1; return m; };
    const mix = rules.mix;
    const cls = count(items, (t) => [t.cls]), clsSeen = count(handy, (t) => [t.cls]);
    for (const c in clsSeen) for (const kind of ONE_CLASS) if (mix[kind]) offer(kind, c, cls[c], clsSeen[c], mix[kind]);
    if (mix.twin) {
      const all = count(items, (t) => [t.sprite]), seen = count(handy, (t) => [t.sprite]);
      for (const s in seen) if (seen[s] >= 2) options.push({ kind: 'twin', key: Number(s), n: Math.min(seen[s], 3), w: mix.twin * (all[s] === seen[s] ? 1 : 0.7) });
    }
    for (const [kind, field] of [['color', 'color'], ['tag', 'tags']]) {
      if (!mix[kind]) continue;
      const sure = (t) => Object.keys(t[field]).filter((k) => t[field][k] === 2);
      const have = count(items, sure), seen = count(handy, sure);
      for (const k in seen) {
        const kinds = new Set(handy.filter((i) => things[i][field][k] === 2).map((i) => things[i].cls));
        if (kinds.size >= 2) offer(kind, k, have[k], seen[k], mix[kind] * Math.min(1, kinds.size / 3));
      }
    }
    if (mix.list) {
      const classes = rng.shuffle(Object.keys(clsSeen)).slice(0, 9);
      for (let k = 0; k + 2 < classes.length; k += 3) options.push({ kind: 'list', key: classes.slice(k, k + 3).join('+'), n: 3, w: mix.list, want: classes.slice(k, k + 3) });
    }

    // try the most promising ones first and take the first few that keep the promise
    for (const o of options) {
      if (this.recent.includes(o.kind + ':' + o.key)) o.w *= 0.15;
      if (this.recent.length && this.recent[0].startsWith(o.kind + ':') && o.kind !== 'name') o.w *= 0.35;
      if (this.boxes.some((b) => b && b.need > 0 && b.kind === o.kind && o.kind !== 'name')) o.w *= 0.2;
      const box = { kind: o.kind, key: o.key, need: o.n, want: o.want || null };
      const hits = this.shelf.filter((i) => fits(box, things[i])).length;
      o.w *= crowded >= 0.5 ? 0.08 + hits * 1.6 : 1 + hits * 0.5;
      o.roll = Math.pow(rng(), 1 / Math.max(o.w, 1e-6));                                  // weighted draw without putting back
    }
    options.sort((a, b) => b.roll - a.roll);
    let best = null, bestScore = -1, looked = 0;
    for (const o of options) {
      if (looked >= 30) break;
      const box = { kind: o.kind, key: o.key, need: o.n, size: o.n, got: [], want: o.want ? o.want.slice() : null, all: o.want ? o.want.slice() : null };
      if (!this.safe(box, items)) continue;
      const sight = o.want ? o.n : handy.filter((i) => fits(box, things[i]) === 2).length;
      if (sight < o.n) continue;
      const hits = this.shelf.filter((i) => fits(box, things[i]) === 2).length;
      const space = Math.min(rules.slots, room + Math.min(hits, o.n));
      const p = this.plan(box, handy, space - 1);
      if (!p || p.all > space - 1) continue;                                              // promise 2: it fits, with one place to spare
      looked++;
      const off = Math.abs(p.paid - goal);
      const score = Math.pow(0.22, off) * (0.35 + 0.65 * o.roll);
      if (score > bestScore) { bestScore = score; best = box; best.cost = p.paid; }
    }
    return best || this.oddsAndEnds(items);
  }

  // Always possible when no other box is open: ask for up to three certain things that can be taken right now.
  oddsAndEnds(items) {
    const open = this.boxes.some((b) => b && b.need > 0);
    let ready = this.shelf.concat(items.filter((i) => this.where[i] === 'room' && this.pile.isFree(i)));
    if (!ready.length) {                                        // only the cat or a blanket lies on what is left: look under it
      const soft = this.things.map((t, i) => i).filter((i) => this.things[i].kind !== 'thing' && this.where[i] === 'room');
      for (const i of soft) this.pile.take(i);
      ready = items.filter((i) => this.pile.isFree(i));
      for (const i of soft.reverse()) this.pile.put(i);
    }
    for (let n = Math.min(3, ready.length); n >= 1; n--) {
      for (let tries = 0; tries < 12; tries++) {
        const pick = this.isFull() || this.room() < 2 ? this.shelf.concat(this.rng.shuffle(ready.slice(this.shelf.length))).slice(0, n) : this.rng.shuffle(ready.slice()).slice(0, n);
        const want = pick.map((i) => this.things[i].cls);
        const same = want.every((c) => c === want[0]);
        const box = same ? { kind: 'name', key: want[0], need: n, size: n, got: [], want: null, all: null, cost: 0 }
          : { kind: 'list', key: want.join('+'), need: n, size: n, got: [], want: want.slice(), all: want.slice(), cost: 0 };
        if (!open || this.safe(box, items)) return box;
      }
    }
    return null;
  }

  // ---------- the helping paw: what would a careful player do now? ----------

  // near(i) = true for things that are on the screen: they are shown first
  advice(near = null) {
    const items = this.remaining();
    const ready = items.filter((i) => this.where[i] === 'room' && this.pile.isFree(i) && this.boxFor(i) >= 0);
    if (ready.length) {
      ready.sort((a, b) => (near ? near(b) - near(a) : 0) || this.pile.seen[b] - this.pile.seen[a]);
      return { type: 'take', i: ready[0], count: ready.length };
    }
    let best = null;
    for (const b of this.boxes) {
      if (!b || b.need <= 0) continue;
      const p = this.plan(b, items);
      if (p && p.order.length && (!best || p.paid < best.p.paid)) best = { p, b };
    }
    if (best && (best.p.paid <= this.room() || !this.shelf.length)) return { type: 'lift', i: best.p.order[0], cost: best.p.paid };
    if (this.shelf.length) {                                    // no room: put back something that does not lie in the way
      const order = best ? new Set(best.p.order) : new Set();
      return { type: 'back', i: this.shelf.find((i) => !order.has(i)) ?? this.shelf[0] };
    }
    const cover = this.things.findIndex((t, i) => t.kind !== 'thing' && this.where[i] === 'room' && this.pile.isFree(i));
    return cover >= 0 ? { type: 'cover', i: cover } : { type: 'none' };
  }

  // ---------- save and resume ----------

  save() {
    return {
      where: this.where.map((w) => w[0]).join(''), shelf: this.shelf.slice(), boxes: this.boxes.map((b) => b && { ...b, got: b.got.slice(), want: b.want && b.want.slice() }),
      recent: this.recent.slice(), rng: this.rng.state(), lifts: this.lifts, mistakes: this.mistakes, crashes: this.crashes, filled: this.filled, found: this.found,
      streak: this.streak, bestStreak: this.bestStreak,
    };
  }

  restore(s) {
    const names = { r: 'room', s: 'shelf', b: 'box', g: 'gone', a: 'away' };
    [...s.where].forEach((c, i) => { this.where[i] = names[c]; if (c === 'r') this.pile.put(i); else this.pile.take(i); });
    this.shelf = s.shelf.slice();
    this.boxes = s.boxes.map((b) => b && { ...b, got: b.got.slice(), want: b.want && b.want.slice() });
    this.recent = s.recent.slice();
    this.rng.restore(s.rng);
    for (const k of ['lifts', 'mistakes', 'crashes', 'filled', 'found', 'streak', 'bestStreak']) this[k] = s[k] || 0;
  }
}

// ---------- making the mess ----------

// level: { things, classes:[ids], counts:[lo,hi], cover, layers:[...shares], floor:{x0,y0,x1,y1}, extras:[{kind,sprite}] }
// catalog: { classes: { id: { sprites:[index], size } }, shapes:[...], traits(sprite) -> {color,tags} }
export function makeMess(level, catalog, seed) {
  let best = null, bestScore = 1e9;
  const width = level.rules.width || STAGE_W;
  for (let t = 0; t < 5; t++) {
    const mess = tryMess(level, catalog, seed + '/' + t);
    const pile = new Pile(mess.map((m) => cellsOf(catalog.shapes[m.sprite], m.x, m.y, m.rot, m.flip, m.scale, width)), width);
    const n = mess.length;
    let pinned = 0, unseen = 0;
    mess.forEach((m, i) => { if (m.late) pile.take(i); });
    for (let i = 0; i < n; i++) if (mess[i].kind === 'thing' && !mess[i].late) { if (!pile.isFree(i)) pinned++; if (!pile.inSight(i)) unseen++; }
    const score = Math.abs(pinned / n - level.pinned) + 1.5 * Math.max(0, unseen / n - level.unseen);
    if (score < bestScore) { bestScore = score; best = mess; best.pinned = pinned / n; best.unseen = unseen / n; }
  }
  return best;
}

// where the floor begins at this place of a room with corners
function floorAt(line, x) {
  for (let k = 1; k < line.length; k++) if (x <= line[k][0]) { const [a, ya] = line[k - 1], [b, yb] = line[k]; return ya + (yb - ya) * Math.max(0, x - a) / (b - a); }
  return line[line.length - 1][1];
}

function tryMess(level, catalog, seed) {
  const rng = random(seed);
  // how many of each class
  const classes = rng.shuffle(level.classes.slice()).slice(0, level.kinds);
  const [lo, hi] = level.counts;
  const most = classes.map((c) => (catalog.classes[c].big ? 2 + Math.round((level.wide || 1) / 1.5) : hi));      // only a few of the big ones
  const amount = classes.map((c, k) => Math.min(lo, most[k]));
  let left = level.things - amount.reduce((a, b) => a + b, 0);
  while (left > 0) {
    const open = amount.map((a, k) => (a < most[k] ? k : -1)).filter((k) => k >= 0);
    if (!open.length) break;
    amount[rng.pick(open)]++; left--;
  }
  const { x0, y0, x1, y1, line } = level.floor;
  const area = (x1 - x0) * (y1 - y0);

  // every class is spread over all layers of the pile, so no class lies only at the bottom. Big things never lie right at the bottom.
  const L = level.layers.length;
  const parts = [];
  classes.forEach((c, k) => {
    const sprites = rng.shuffle(catalog.classes[c].sprites.slice()).slice(0, level.designs || 4);
    const start = rng(), big = catalog.classes[c].big;
    for (let j = 0; j < amount[k]; j++) {
      const pos = (j + start) / amount[k] % 1;
      let layer = 0, sum = 0;
      for (let q = 0; q < L; q++) { sum += level.layers[q]; if (pos < sum) { layer = q; break; } layer = q; }
      if (big && L > 1 && layer === 0) layer = 1;
      parts.push({ kind: 'thing', cls: c, sprite: sprites[j % sprites.length], layer });
    }
  });
  if (level.late) {                                             // things that come later: whole little groups, so they can be asked for at once
    const pick = rng.shuffle(parts.slice());
    for (const c of rng.shuffle(classes.slice())) {
      const mine = pick.filter((p) => p.cls === c && !p.late).slice(0, 3);
      const now = parts.filter((p) => p.late).length;
      if (now >= level.late) break;
      if (mine.length >= 2) mine.forEach((p) => { p.late = true; p.layer = L + 2; });
    }
  }
  let mass = 0;
  for (const p of parts) mass += catalog.shapes[p.sprite].area * (p.late ? 0.5 : 1);
  const scale = Math.min(level.maxScale || 1.5, Math.max(level.minScale || 0.8, Math.sqrt(level.cover * area / mass)));

  const placed = [];
  const place = (p, tries) => {
    const s = catalog.shapes[p.sprite];
    p.scale = scale * (p.grow || 1) * (0.94 + rng() * 0.12);
    p.flip = !catalog.classes[p.cls]?.noFlip && rng() < 0.5;
    const tilt = catalog.classes[p.cls]?.tilt ?? 0.35;
    p.rot = (rng() + rng() - 1) * tilt;
    const w = s.w * p.scale, h = s.h * p.scale;
    const hw = (Math.abs(w * Math.cos(p.rot)) + Math.abs(h * Math.sin(p.rot))) / 2, hh = (Math.abs(w * Math.sin(p.rot)) + Math.abs(h * Math.cos(p.rot))) / 2;
    let bx = 0, by = 0, far = -1;
    const keep = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));
    const from = p.late ? Math.max(x0, x1 - 1.25 * STAGE_W) : x0;                                  // a second load is poured out at the right end
    const down = (x, y) => (line ? keep(Math.max(y, floorAt(line, x - hw * 0.6) - hh + 16, floorAt(line, x + hw * 0.6) - hh + 16), y0 + hh, y1 - hh) : y);      // not on the wall in the corners
    if (p.layer > 0 && p.kind === 'thing' && !p.late && rng() < (level.heap || 0)) {               // lay it right on top of something
      const under = placed.filter((q) => q.kind === 'thing' && q.layer < p.layer && q.cls !== p.cls && (q.load || 0) < (p.layer > 1 ? 2 : 1));
      if (under.length) {
        const q = rng.pick(under), a = rng() * Math.PI * 2, d = rng() * 0.36 * q.r;
        q.load = (q.load || 0) + 1;
        bx = keep(q.x + Math.cos(a) * d, x0 + hw, x1 - hw); by = down(bx, keep(q.y + Math.sin(a) * d * 0.8, y0 + hh, y1 - hh)); far = 9;
      }
    }
    for (let t = 0; t < tries && far < 9; t++) {
      const x = from + hw + rng() * Math.max(1, x1 - from - 2 * hw), y = down(x, y0 + hh + rng() * Math.max(1, y1 - y0 - hh * 2));      // nothing may hide behind the shelf
      let d = 1e9;
      for (const q of placed) {
        const same = q.layer === p.layer;
        const reach = (q.r + Math.max(hw, hh)) * (same ? 1 : 0.55);
        const dist = Math.hypot(q.x - x, q.y - y) / reach;
        const v = (same ? dist : dist * 1.35 + 0.15) + (q.cls === p.cls ? Math.min(0, dist - 1.8) * 0.35 : 0);
        if (v < d) d = v;
      }
      if (d > far) { far = d; bx = x; by = y; }
    }
    p.x = Math.round(bx * 10) / 10; p.y = Math.round(by * 10) / 10; p.r = Math.max(hw, hh); p.foot = by + hh;
    p.rot = Math.round(p.rot * 1000) / 1000; p.scale = Math.round(p.scale * 1000) / 1000;
    placed.push(p);
  };
  for (const e of level.extras || []) if (e.under) parts.push({ kind: e.kind, cls: e.cls || e.kind, sprite: e.sprite, layer: -1, grow: e.grow || 1 });
  for (let q = -1; q < L; q++) {
    const now = parts.filter((p) => p.layer === q);
    rng.shuffle(now).sort((a, b) => catalog.shapes[b.sprite].area - catalog.shapes[a.sprite].area);
    for (const p of now) place(p, 18);
  }
  for (const p of rng.shuffle(parts.filter((q) => q.late))) place(p, 18);
  for (const e of level.extras || []) if (!e.under) place(Object.assign({ kind: e.kind, cls: e.cls || e.kind, sprite: e.sprite, layer: L + (e.above || 0), grow: e.grow || 1 }), 10);

  placed.sort((a, b) => a.layer - b.layer || a.foot - b.foot);
  return placed.map((p) => {
    const traits = catalog.traits ? catalog.traits(p.sprite, p.cls) : { color: {}, tags: {} };
    return { kind: p.kind, cls: p.cls, sprite: p.sprite, x: p.x, y: p.y, rot: p.rot, flip: p.flip, scale: p.scale, layer: p.layer, late: p.late || undefined, color: traits.color, tags: traits.tags };
  });
}

// ---------- a careful player, used for the tests ----------

// Plays to the end without mistakes and returns how often the shelf was needed.
export function autoplay(game, onStep = null) {
  let steps = 0;
  game.openAll();
  while (!game.isOver()) {
    if (++steps > 4000) return { ok: false, steps, lifts: game.lifts };
    const a = game.advice();
    if (a.type === 'none') return { ok: false, steps, lifts: game.lifts };
    if (a.type === 'back') game.putBack(a.i); else game.tap(a.i);
    game.openAll();
    if (onStep) onStep(game, a);
  }
  return { ok: true, steps, lifts: game.lifts, crashes: game.crashes };
}

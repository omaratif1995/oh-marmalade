// Proves the fair-play promise with thousands of simulated games. Run: node tests/fair.mjs [games] [level,level] [number of the first game]
// Several rooms at the same time are quicker: start it once for every room.
//
// Three players: "careful" plays without mistakes, "human" misses half hidden things and makes mistakes,
// "careless" taps anything. For every one of them the level must be finishable from every position.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { Game, makeMess, autoplay, random, fits, SIGHT } from '../js/engine.js';
import { testCatalog, testLevels } from './setup.mjs';

const clone = (game, shapes, rules, things) => { const g = new Game(things, shapes, rules, 1, game.save()); return g; };

function check(game, box, problems, tag) {
  // promise 1: everything a new box asks for is at least partly in sight (or already on the shelf)
  const seen = () => game.remaining().filter((i) => fits(box, game.things[i]) === 2 && (game.where[i] === 'shelf' || game.pile.inSight(i))).length + box.got.length;
  let ready = seen();
  if (ready < box.size && !game.remaining().some((i) => game.where[i] === 'shelf' || game.pile.isFree(i))) {
    // the one exception: everything that is left lies under the sleeping cat or a blanket, and he is easy to see
    const soft = game.things.map((t, i) => i).filter((i) => game.things[i].kind !== 'thing' && game.where[i] === 'room');
    soft.forEach((i) => game.pile.take(i)); ready = seen(); soft.reverse().forEach((i) => game.pile.put(i));
  }
  if (ready < box.size) problems.push(`${tag}: box ${box.kind}:${box.key} asks for ${box.size}, only ${ready} in sight`);
}

function play(kind, level, catalog, seed, problems) {
  const things = makeMess(level, catalog, seed);
  const game = new Game(things, catalog.shapes, level.rules, seed);
  const rng = random(seed + kind);
  const tag = `${level.id} ${kind} ${seed}`;
  const opened = () => { for (const e of game.openAll()) { check(game, e.box, problems, tag); costs.push(e.box.cost ?? 0); kinds[e.box.kind] = (kinds[e.box.kind] || 0) + 1; } };
  const costs = [], kinds = {};
  let taps = 0, peak = 0, rescued = 0;
  opened();
  while (!game.isOver()) {
    if (++taps > 3000) { problems.push(`${tag}: not finished after 3000 taps, ${game.left()} left`); break; }
    peak = Math.max(peak, game.shelf.length);
    if (!game.boxes.some((b) => b && b.need > 0)) { problems.push(`${tag}: no open box although ${game.left()} things are left`); break; }
    let i = -1;
    if (kind === 'careful') {
      const a = game.advice();
      if (a.type === 'none') { problems.push(`${tag}: no move`); break; }
      if (a.type === 'back') { game.putBack(a.i); rescued++; continue; }
      i = a.i;
    } else {
      const room = []; for (let k = 0; k < things.length; k++) if (game.where[k] === 'room' && game.pile.share(k) > 0.04) room.push(k);
      const noise = kind === 'careless' ? 0.6 : 0.05;
      if (rng() < noise) i = rng.pick(room);
      else if (kind === 'careless' && game.shelf.length && rng() < 0.1) { game.putBack(rng.pick(game.shelf)); continue; }
      else {
        const a = game.advice();
        if (a.type === 'none') { problems.push(`${tag}: no move`); break; }
        if (a.type === 'back') { game.putBack(a.i); rescued++; continue; }
        i = a.i;
      }
    }
    game.tap(i);
    opened();
    // promise 3: from here a careful player still gets home without a crash (checked now and then, it is slow)
    if (kind === 'careless' && taps % 23 === 0) {
      const g = clone(game, catalog.shapes, level.rules, things);
      const before = g.crashes;
      const r = autoplay(g);
      if (!r.ok || g.crashes > before) problems.push(`${tag}: stuck position after ${taps} taps`);
    }
  }
  return { taps, lifts: game.lifts, crashes: game.crashes, peak, boxes: game.filled, costs, kinds, pinned: things.pinned, unseen: things.unseen, rescued };
}

if (!isMainThread) {
  const { games, from, step, only, first } = workerData;
  const catalog = await testCatalog();
  const out = {};
  const problems = [];
  for (const level of testLevels(catalog).filter((l) => !only.length || only.includes(l.id))) {
    for (const kind of ['careful', 'human', 'careless']) {
      const rows = [];
      for (let g = from; g < games; g += step) rows.push(play(kind, level, catalog, `t${first + g}`, problems));
      out[level.id + '|' + kind] = rows;
    }
  }
  parentPort.postMessage({ out, problems });
} else {
  const games = Number(process.argv[2] || 24);
  const only = (process.argv[3] || '').split(',').filter(Boolean), first = Number(process.argv[4] || 0);
  const n = Math.max(2, Math.min(4, os.cpus().length - 4));
  const t0 = Date.now();
  const results = await Promise.all(Array.from({ length: n }, (_, from) => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { games, from, step: n, only, first } });
    w.on('message', ok); w.on('error', no);
  })));
  const all = {}, problems = [];
  for (const r of results) { problems.push(...r.problems); for (const k in r.out) (all[k] ||= []).push(...r.out[k]); }
  const avg = (rows, f) => rows.reduce((s, r) => s + f(r), 0) / rows.length;
  console.log('level        player    games  taps  boxes  shelf  peak  crashes  back  dig(avg/max)  pinned  unseen');
  let total = 0;
  for (const k of Object.keys(all)) {
    const rows = all[k]; total += rows.length;
    const [id, kind] = k.split('|');
    const costs = rows.flatMap((r) => r.costs);
    console.log(id.padEnd(12), kind.padEnd(9), String(rows.length).padStart(5), avg(rows, (r) => r.taps).toFixed(0).padStart(5), avg(rows, (r) => r.boxes).toFixed(0).padStart(6),
      avg(rows, (r) => r.lifts).toFixed(1).padStart(6), avg(rows, (r) => r.peak).toFixed(1).padStart(5), avg(rows, (r) => r.crashes).toFixed(2).padStart(8), avg(rows, (r) => r.rescued).toFixed(1).padStart(5),
      `${(costs.reduce((a, b) => a + b, 0) / costs.length).toFixed(2)}/${Math.max(...costs)}`.padStart(12), avg(rows, (r) => r.pinned).toFixed(2).padStart(8), avg(rows, (r) => r.unseen).toFixed(2).padStart(7));
  }
  console.log(`\n${total} games in ${((Date.now() - t0) / 1000).toFixed(0)} s. Broken promises: ${problems.length}`);
  for (const p of problems.slice(0, 12)) console.log('  ' + p);
  process.exit(problems.length ? 1 : 0);
}

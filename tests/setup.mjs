// What the tests play with: the real catalogue and the real levels.
import fs from 'node:fs';
import { buildCatalog } from '../js/catalog.js';
import { KEEPSAKES } from '../js/story.js';
import { allLevels, free, daily } from '../js/levels.js';

const root = new URL('../', import.meta.url);

export async function testCatalog() {
  return buildCatalog(JSON.parse(fs.readFileSync(new URL('assets/sprites.json', root), 'utf8')));
}

// The same extra things the game puts into the pile (keepsake, blankets, the sleeping cat).
export function extrasFor(l, catalog) {
  const c = catalog.classes, out = [];
  if (l.n) { const k = KEEPSAKES[l.room][l.n - 1][0]; if (c[k]) out.push({ kind: 'keepsake', cls: k, sprite: c[k].sprites[0], under: true }); }
  for (let i = 0; i < (l.blankets || 0); i++) if (c.blanket) out.push({ kind: 'blanket', cls: 'blanket', sprite: c.blanket.sprites[(i * 3 + l.things) % c.blanket.sprites.length], above: 0 });
  if (l.cat && c.cat) out.push({ kind: 'cat', cls: 'cat', sprite: c.cat.sprites[0], above: 1 });
  return out;
}

export function testLevels(catalog) {
  const list = allLevels();
  for (let s = 0; s < 4; s++) list.push(Object.assign(free(['kitchen', 'beach', 'living', 'winter'][s], [38, 90, 148, 208][s], [0.25, 0.5, 0.85, 0.85][s], 'test/' + s), { id: 'free-' + s }));
  for (let d = 0; d < 7; d++) list.push(Object.assign(daily(new Date(Date.UTC(2027, 0, 4 + d))), { id: 'daily-' + d }));
  const drawn = list.filter((l) => l.classes.every((c) => catalog.classes[c]));
  for (const l of drawn) l.extras = extrasFor(l, catalog);
  if (drawn.length < list.length) console.error(`(${list.length - drawn.length} levels skipped: their pictures are not there yet)`);
  return drawn;
}

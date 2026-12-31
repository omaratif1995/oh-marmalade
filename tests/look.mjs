// Plays the game with real touches and takes pictures exactly as an iPhone would show them (393 x 852 points, 3 pixels each).
//   LOOK="home ;; shot home ;; level kitchen-7 ;; finish ;; shot end" node <browser.mjs> http://localhost:8820/?test --script tests/look.mjs
// Steps, separated by ";;":
//   home | level <room-n> [seconds] | screen <function> [arg] | wait <ms> | js <code> | shot <name>
//   auto <moves>       a careful player makes some moves            finish [seconds]   ... plays until the stars appear
//   until <js>         ... plays until the expression is true       almost <things>    tidies up at once until only so many things are left
//   careless <moves>   taps things nobody asked for                 pinch [out]        zooms in (or out) with two fingers
//   swipe <left|right> [times]      looks around in a wide room     smooth [slower]    swipes about and measures the pictures per second
//   edge <left|right> [ms]          in the dark: carries the light to the edge of the screen and holds it there
//   tap <css>          touches a button                              at <x>,<y>         touches this point of the screen
//   size <w>x<h>x<dpr>[+top+bottom]   another phone                 reload             closes the game and opens it again
// OUT = folder for the pictures, SAVE = a saved game (JSON), PACE = ms between touches
import fs from 'node:fs';
import path from 'node:path';

export default async function run(page) {
  const out = process.env.OUT || 'art/raw/shots', pace = Number(process.env.PACE || 220);
  fs.mkdirSync(out, { recursive: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.stack || e).slice(0, 400)));
  const cdp = await page.context().newCDPSession(page);
  const phone = async (w, h, dpr, top, bottom) => {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } }).catch(() => {});
  };
  const touch = async (x, y) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await page.waitForTimeout(45);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // where a finger would land to take thing i: in the middle of its largest visible part
  const spot = (i) => page.evaluate((k) => {
    const { pile } = om.game, W = pile.gw;
    const shown = (c) => { const x = (c % W + 0.5) * 3 * om.scene.view.z + om.scene.view.x; return x > 7 && x < 386; };
    const mine = new Set([...pile.cells[k]].filter((c) => pile.top[c] === k && shown(c)));
    let best = null, most = -1;
    for (const c of mine) { let n = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (mine.has(c + dy * W + dx)) n++; if (n > most) { most = n; best = c; } }
    if (best === null) return null;
    const [x, y] = om.scene.screen((best % W + 0.5) * 3, (Math.floor(best / W) + 0.5) * 3), s = document.querySelector('#stage').getBoundingClientRect();
    return [x + s.left, y + s.top];
  }, i);
  // one swipe of a thumb, about as fast as a person does it
  const swipe = async (dir, far = 230) => {
    const w = await page.evaluate(() => innerWidth), h = await page.evaluate(() => innerHeight), y = h * 0.74, x0 = w / 2 - dir * far / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
    for (let k = 1; k <= 9; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + dir * far * k / 9, y: y + k }] }); await page.waitForTimeout(12); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  // in the dark: carry the light to the edge of the screen and hold it there
  const edge = async (dir, ms) => {
    const w = await page.evaluate(() => innerWidth), x = dir < 0 ? 9 : w - 9;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: w / 2, y: 600 }] });
    for (let k = 1; k <= 8; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: w / 2 + (x - w / 2) * k / 8, y: 600 }] }); await page.waitForTimeout(16); }
    await page.waitForTimeout(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const still = () => page.waitForFunction(() => !om.scene.glide && !om.scene.raw && ![...om.scene.tweens].some((t) => t.camera), null, { timeout: 4000 }).catch(() => {});
  let swipes = 0;
  // swipe until thing i is on the screen
  const bring = async (i) => {
    for (let k = 0; k < 9; k++) {
      const off = await page.evaluate((q) => { const { scene: s, game: g } = om, x = g.things[q].x * s.view.z + s.view.x; return x < 34 ? x - 34 : x > 359 ? x - 359 : 0; }, i);
      if (!off) return;
      swipes++;
      if (await page.evaluate(() => om.lvl.night)) { await edge(off, Math.min(1500, Math.abs(off) * 2.4)); continue; }
      await swipe(off > 0 ? -1 : 1, Math.min(260, Math.max(60, Math.abs(off) * 0.8 + 40)));
      await still();
    }
  };
  const slotSpot = (i) => page.evaluate((k) => { const r = document.querySelectorAll('.slot')[om.run.slots.indexOf(k)]?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; }, i);
  const missed = [], why = [];
  const move = async () => {                                            // one move of a careful player, by touch
    const a = await page.evaluate(() => {
      const { game: g, run: r } = om;
      if (!g || !r) return { s: 'gone' };
      if (r.over) { const k = g.things.findIndex((t, i) => t.kind === 'keepsake' && g.where[i] === 'room'); return r.locked || k < 0 ? { s: 'over' } : { s: 'keepsake', i: k }; }
      if (r.locked) return { s: 'busy' };
      const b = g.advice();
      return b.type === 'none' ? { s: 'waiting' } : { s: b.type, i: b.i };
    });
    if (a.i === undefined) return a.s;
    if (a.s !== 'back') await bring(a.i);
    const at = a.s === 'back' ? await slotSpot(a.i) : await spot(a.i);
    if (!at) return 'waiting';
    await touch(at[0], at[1]);
    if (a.s === 'take') {
      const took = await page.evaluate((k) => !om.game || om.game.where[k] !== 'room', a.i);
      if (!took) { missed.push(a.i); why.push(await page.evaluate(([k, x, y]) => { const g = om.game, el = document.elementFromPoint(x, y); return { thing: g && g.things[k].cls, free: g && g.pile.isFree(k), locked: om.run?.locked, under: el && (el.id || el.className), hit: g && om.scene.hit(x - document.querySelector('#stage').getBoundingClientRect().left, y, (j) => g.boxFor(j) >= 0) === k }; }, [a.i, at[0], at[1]])); }
    }
    return a.s;
  };
  const start = async (save) => {
    if (save) await page.evaluate((s) => localStorage.setItem('marmalade1', s), save);
    await page.reload();
    await page.waitForFunction(() => window.om, null, { timeout: 40000 });
    await page.waitForFunction(() => document.querySelector('#wait').classList.contains('away'), null, { timeout: 40000 });
    await page.waitForTimeout(500);
  };

  await page.setViewportSize({ width: 393, height: 852 });
  await phone(393, 852, 3, 59, 34);
  await start(process.env.SAVE || '{"seen":{"letter":1}}');
  const log = [];
  for (const step of (process.env.LOOK || 'home ;; shot home').split(';;').map((s) => s.trim()).filter(Boolean)) {
    const [what, ...rest] = step.split(' ');
    if (what === 'home') await page.evaluate(() => om.goHome());
    if (what === 'reload') await start();
    if (what === 'level') {
      const [room, n] = rest[0].split('-');
      await page.evaluate(([r, k]) => { om.play(om.level(r, k)); }, [room, Number(n)]);
      await page.waitForFunction(() => om.run && !om.run.locked, null, { timeout: 25000 });
      await page.waitForTimeout(Number(rest[1] || 1.2) * 1000);
    }
    if (what === 'screen') await page.evaluate(([f, a]) => { om[f](a); }, rest);
    if (what === 'wait') await page.waitForTimeout(Number(rest[0]));
    if (what === 'tap') { const q = rest.join(' '); await page.waitForSelector(q, { timeout: 20000 }); const p = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); await touch(p[0], p[1]); await page.waitForTimeout(350); }
    if (what === 'at') { const [x, y] = rest[0].split(',').map(Number); await touch(x, y); }
    if (what === 'js') log.push(await page.evaluate(rest.join(' ')));
    if (what === 'size') { const [a, top, bottom] = rest[0].split('+'); const [w, h, d] = a.split('x').map(Number); await phone(w, h, d, Number(top || 0), Number(bottom || 0)); await page.waitForTimeout(500); }
    if (what === 'auto') for (let k = 0; k < Number(rest[0]); k++) { const s = await move(); await page.waitForTimeout(['busy', 'waiting'].includes(s) ? 400 : pace); }
    if (what === 'careless') for (let k = 0; k < Number(rest[0]); k++) {
      const i = await page.evaluate(() => { const g = om.game; if (!g || om.run.locked) return -1; const l = g.things.map((t, q) => q).filter((q) => g.where[q] === 'room' && g.pile.isFree(q) && g.boxFor(q) < 0 && g.things[q].kind === 'thing'); return l.length ? l[Math.floor(Math.random() * l.length)] : -1; });
      if (i >= 0) { await bring(i); const at = await spot(i); if (at) await touch(at[0], at[1]); }
      await page.waitForTimeout(pace);
    }
    if (what === 'almost') await page.evaluate(async (few) => {
      const g = om.game, done = [];
      g.openAll();
      for (let n = 0; g.left() > few && n < 4000; n++) { const a = g.advice(); if (a.type === 'back') g.putBack(a.i); else { const r = g.tap(a.i); if (r.full && r.type === 'box') done.push(g.things[a.i].sprite); } g.openAll(); }
      om.run.placed = [...new Set(done)].slice(0, om.run.places.length);
      window.dispatchEvent(new Event('pagehide'));                          // the game saves itself
      await om.play(om.level(om.lvl.room, om.lvl.n), om.save.resume);
    }, Number(rest[0]));
    if (what === 'until') {                                             // play on until something is true, then stop at once
      const t0 = Date.now(); let last = 0;
      while (Date.now() - t0 < 60000 && !(await page.evaluate(rest.join(' ')))) { if (Date.now() - last > pace) { await move(); last = Date.now(); } await page.waitForTimeout(40); }
    }
    if (what === 'finish') {
      const t0 = Date.now();
      while (Date.now() - t0 < Number(rest[0] || 60) * 1000) {
        const s = await move();
        if (s === 'gone' || s === 'keepsake') break;
        if (s === 'over' && await page.evaluate(() => !document.querySelector('#sheet').classList.contains('away'))) break;
        await page.waitForTimeout(['busy', 'waiting', 'over'].includes(s) ? 300 : pace);
      }
      await page.waitForTimeout(1600);
      log.push(await page.evaluate(() => om.game && { level: om.lvl.id, left: om.game.left(), seconds: om.run?.seconds, lifts: om.game.lifts, mistakes: om.game.mistakes, crashes: om.game.crashes, boxes: om.game.filled }));
    }
    if (what === 'swipe') { for (let k = 0; k < Number(rest[1] || 1); k++) { await swipe(rest[0] === 'left' ? 1 : -1); await still(); } log.push(await page.evaluate(() => ({ at: Math.round(om.scene.view.x), of: Math.round(393 - om.scene.W) }))); }
    if (what === 'edge') {
      await edge(rest[0] === 'left' ? -1 : 1, Number(rest[1] || 500));
      const now = () => page.evaluate(() => Math.round(om.scene.view.x)), stop = await now();
      await page.waitForTimeout(300);
      log.push({ edge: rest[0], at: stop, later: await now() });
    }
    if (what === 'smooth') {
      if (rest[0]) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(rest[0]) });
      await page.evaluate(() => { window.beat = []; let last = 0; const f = (t) => { if (last) beat.push(t - last); last = t; if (window.beat) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      for (let k = 0; k < 8; k++) { await swipe(k % 4 < 2 ? -1 : 1); await page.waitForTimeout(260); }
      const b = (await page.evaluate(() => { const x = window.beat; window.beat = null; return x; })).sort((x, y) => x - y);
      if (rest[0]) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      log.push({ pictures: b.length, middle: +b[b.length >> 1].toFixed(1), slow5percent: +b[Math.floor(b.length * 0.95)].toFixed(1), worst: +b[b.length - 1].toFixed(1) });
    }
    if (what === 'pinch') {
      const out = rest[0] === 'out', at = (d) => [{ x: 196 - d, y: 560, id: 1 }, { x: 196 + d, y: 560, id: 2 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(out ? 110 : 40) });
      if (out) for (let d = 105; d >= 60; d -= 5) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(d) }); await page.waitForTimeout(25); }
      else for (let d = 45; d <= 90; d += 5) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(d) }); await page.waitForTimeout(25); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(300);
      log.push(await page.evaluate(() => ({ zoom: Number(om.scene.view.z.toFixed(2)) })));
    }
    if (what === 'shot') { if (rest[1] !== 'now') await page.waitForTimeout(250); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(out, rest[0] + '.png'), Buffer.from(data, 'base64')); }
  }
  return { log, swipes, missedTaps: missed.length, why: why.slice(0, 6), errors };
}

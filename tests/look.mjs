// Plays the game with real touches and takes pictures exactly as an iPhone would show them (393 x 852 points, 3 pixels each).
//   LOOK="home ;; shot home ;; level kitchen-7 ;; finish ;; shot end" node <browser.mjs> http://localhost:8820/?test --script tests/look.mjs
// Steps, separated by ";;":
//   home | level <room-n> [seconds] | screen <function> [arg] | wait <ms> | js <code> | shot <name>
//   auto <moves>       a careful player makes some moves            finish [seconds]   ... plays until the stars appear
//   until <js>         ... plays until the expression is true
//   careless <moves>   taps things nobody asked for                 pinch              zooms in with two fingers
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
    const { pile } = om.game, W = Math.ceil(393 / 3);
    const mine = new Set([...pile.cells[k]].filter((c) => pile.top[c] === k));
    let best = null, most = -1;
    for (const c of mine) { let n = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (mine.has(c + dy * W + dx)) n++; if (n > most) { most = n; best = c; } }
    if (best === null) return null;
    const [x, y] = om.scene.screen((best % W + 0.5) * 3, (Math.floor(best / W) + 0.5) * 3), s = document.querySelector('#stage').getBoundingClientRect();
    return [x + s.left, y + s.top];
  }, i);
  const slotSpot = (i) => page.evaluate((k) => { const r = document.querySelectorAll('.slot')[om.run.slots.indexOf(k)]?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; }, i);
  const missed = [];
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
    const at = a.s === 'back' ? await slotSpot(a.i) : await spot(a.i);
    if (!at) return 'waiting';
    await touch(at[0], at[1]);
    if (a.s === 'take') {
      const took = await page.evaluate((k) => !om.game || om.game.where[k] !== 'room', a.i);
      if (!took) missed.push(a.i);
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
    if (what === 'js') log.push(await page.evaluate(rest.join(' ')));
    if (what === 'size') { const [a, top, bottom] = rest[0].split('+'); const [w, h, d] = a.split('x').map(Number); await phone(w, h, d, Number(top || 0), Number(bottom || 0)); await page.waitForTimeout(500); }
    if (what === 'auto') for (let k = 0; k < Number(rest[0]); k++) { const s = await move(); await page.waitForTimeout(['busy', 'waiting'].includes(s) ? 400 : pace); }
    if (what === 'careless') for (let k = 0; k < Number(rest[0]); k++) {
      const i = await page.evaluate(() => { const g = om.game; if (!g || om.run.locked) return -1; const l = g.things.map((t, q) => q).filter((q) => g.where[q] === 'room' && g.pile.isFree(q) && g.boxFor(q) < 0 && g.things[q].kind === 'thing'); return l.length ? l[Math.floor(Math.random() * l.length)] : -1; });
      if (i >= 0) { const at = await spot(i); if (at) await touch(at[0], at[1]); }
      await page.waitForTimeout(pace);
    }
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
    if (what === 'pinch') {
      const at = (d) => [{ x: 196 - d, y: 560, id: 1 }, { x: 196 + d, y: 560, id: 2 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(40) });
      for (let d = 45; d <= 90; d += 5) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(d) }); await page.waitForTimeout(25); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(300);
      log.push(await page.evaluate(() => ({ zoom: Number(om.scene.view.z.toFixed(2)) })));
    }
    if (what === 'shot') { if (rest[1] !== 'now') await page.waitForTimeout(250); const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(out, rest[0] + '.png'), Buffer.from(data, 'base64')); }
  }
  return { log, missedTaps: missed.length, errors };
}

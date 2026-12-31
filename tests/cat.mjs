// Photographs what Marmalade does on the first page. Run it with the browser-automation skill:
//   ACTS="wash:300,1500 yawn:700,1700" OUT=<folder> [NOW=2026-12-31T20:00:00] [SAVE=<saved game>] [SIZE=393x852]
//   node <browser.mjs> "http://localhost:8820/?test&now=..." --script tests/cat.mjs
// Every act starts in his place; the numbers are the moments of the pictures in milliseconds.
import fs from 'node:fs';
import path from 'node:path';

export default async function run(page) {
  const out = process.env.OUT; fs.mkdirSync(out, { recursive: true });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e.stack || e).slice(0, 400)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  const cdp = await page.context().newCDPSession(page), [w, h] = (process.env.SIZE || '393x852').split('x').map(Number);
  await page.setViewportSize({ width: w, height: h });
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } }).catch(() => {});
  await page.evaluate((s) => localStorage.setItem('marmalade1', s), process.env.SAVE || '{"seen":{"letter":1,"first":1},"stars":{"kitchen-1":3},"treats":3}');
  await page.reload();
  await page.waitForFunction(() => window.om && om.cat && document.querySelector('#wait').classList.contains('away'), null, { timeout: 30000 });
  await page.waitForTimeout(400);
  const shot = async (n) => { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); fs.writeFileSync(path.join(out, n + '.jpg'), Buffer.from(data, 'base64')); };
  const names = [];
  for (const job of (process.env.ACTS || 'wash:600').split(' ').filter(Boolean)) {
    const [act, times] = job.split(':');
    const t0 = Date.now();
    await page.evaluate((a) => { const c = om.cat; c.instead(async () => { c.hidden(false); c.floating = false; c.puppet.spin = 0; c.puppet.pivot = 0.5; c.layer(3); c.put(c.spot, c.ground, 155); c.calmDown(); await c.pose(c.sit(), 0); await c.wait(120); if (a === 'hello') await c.hello(); else if (a !== 'sit') await om.ACTS[a].go(c); }); }, act);
    for (const t of times.split(',').map(Number)) { await page.waitForTimeout(Math.max(0, t - (Date.now() - t0))); const n = `${act}_${String(t).padStart(5, '0')}`; await shot(n); names.push(n); }
  }
  return { pictures: names.length, errors };
}

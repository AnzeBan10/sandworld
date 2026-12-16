const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../app/src/main/assets/www/index.html'));
  await page.waitForFunction(() => window.__sw && window.__sw.S && document.getElementById('loading').style.display === 'none', null, { timeout: 20000 });
  for (const view of ['side', 'top', 'side']) {
    await page.evaluate(v => __sw.view === v ? null : __sw.switchView(v), view);
    await page.waitForTimeout(2000);
    const n = await page.evaluate(() => __sw.CATS.map(c => c.items.length));
    for (let ci = 0; ci < n.length; ci++) {
      for (let ii = 0; ii < n[ci]; ii++) {
        await page.evaluate(([c, i]) => __sw.pick(__sw.CATS[c].items[i]), [ci, ii]);
        const x0 = 40 + Math.random() * 300, y0 = 200 + Math.random() * 350;
        await page.mouse.move(x0, y0); await page.mouse.down();
        for (let k = 0; k < 5; k++) await page.mouse.move(x0 + k * 18, y0 + k * 9);
        await page.waitForTimeout(250); await page.mouse.up();
        await page.waitForTimeout(120);
      }
    }
    // pospešeno 4x 5 s
    await page.evaluate(() => document.getElementById('bSpeed').click());
    await page.evaluate(() => document.getElementById('bSpeed').click());
    await page.waitForTimeout(4000);
    await page.evaluate(() => document.getElementById('bSpeed').click());
    await page.evaluate(() => document.getElementById('bSpeed').click());
    const st = await page.evaluate(() => ({ ents: __sw.S.ents.length, frame: __sw.S.frame, ema: __sw.ems().toFixed(1) }));
    console.log(view, JSON.stringify(st));
    // shrani / naloži prek menija
    await page.evaluate(() => { __sw.openMenu(false); document.getElementById('mSave').click(); document.getElementById('mLoad').click(); });
    await page.waitForTimeout(500);
  }
  await page.evaluate(() => __sw.setQuality('low')); await page.waitForTimeout(2500);
  console.log('low dims', await page.evaluate(() => JSON.stringify(__sw.dims)));
  await page.evaluate(() => __sw.setQuality('high')); await page.waitForTimeout(2500);
  console.log('high dims', await page.evaluate(() => JSON.stringify(__sw.dims)));
  console.log('errors', errs);
  await browser.close();
})();

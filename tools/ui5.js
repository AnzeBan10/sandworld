const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve('/home/claude/sandworld/app/src/main/assets/www/index.html'));
  await p.waitForFunction(() => window.__sw && window.__sw.S && document.getElementById('loading').style.display === 'none', null, { timeout: 40000 });
  await p.waitForTimeout(1500);
  const D = () => p.evaluate(() => __sw.dims);
  console.log('start', JSON.stringify(await D()));
  await p.screenshot({ path: '/tmp/z_0.png' });
  for (const lv of [1, 0, 3, 4]) {
    await p.evaluate(l => __sw.setZoom(l), lv); await p.waitForTimeout(700);
    console.log('zoom idx', lv, JSON.stringify(await D()));
    await p.screenshot({ path: '/tmp/z_' + lv + '.png' });
  }
  console.log('errors', errs.length ? errs : 'none'); await b.close();
})();

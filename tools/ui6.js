const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve('/home/claude/sandworld/app/src/main/assets/www/index.html'));
  await p.waitForFunction(() => window.__sw && window.__sw.S && document.getElementById('loading').style.display === 'none', null, { timeout: 40000 });
  await p.waitForTimeout(1200);
  const D = () => p.evaluate(() => __sw.dims);
  const perf = () => p.evaluate(() => { const S = __sw.S; let t = performance.now(); for (let i = 0; i < 60; i++) { S.step(); } const st = (performance.now() - t) / 60; t = performance.now(); for (let i = 0; i < 40; i++) __sw.renderOnce(); return { step: +st.toFixed(2), render: +((performance.now() - t) / 40).toFixed(2) }; });
  console.log('side start', JSON.stringify(await D()), JSON.stringify(await perf()));
  await p.screenshot({ path: '/tmp/y_side.png' });
  for (const sz of [0, 1, 2, 3]) { const t0 = Date.now(); await p.evaluate(s => __sw.setSize(s), sz); await p.waitForFunction(() => document.getElementById('loading').style.display === 'none', null, { timeout: 60000 }); await p.waitForTimeout(500); console.log('side size', sz, 'load ms', Date.now() - t0, JSON.stringify(await D()), JSON.stringify(await perf())); }
  await p.evaluate(() => __sw.switchView('top')); await p.waitForFunction(() => document.getElementById('loading').style.display === 'none', null, { timeout: 60000 }); await p.waitForTimeout(1500);
  console.log('top start', JSON.stringify(await D()), JSON.stringify(await perf()));
  await p.screenshot({ path: '/tmp/y_top.png' });
  for (const lv of [1, 0, 3]) { await p.evaluate(l => __sw.setZoom(l), lv); await p.waitForTimeout(600); console.log('top zoom', lv, JSON.stringify(await perf())); await p.screenshot({ path: '/tmp/y_top_z' + lv + '.png' }); }
  for (const sz of [1, 3]) { const t0 = Date.now(); await p.evaluate(s => __sw.setSize(s), sz); await p.waitForFunction(() => document.getElementById('loading').style.display === 'none', null, { timeout: 60000 }); await p.waitForTimeout(600); console.log('top size', sz, 'load ms', Date.now() - t0, JSON.stringify(await D()), JSON.stringify(await perf())); }
  await p.screenshot({ path: '/tmp/y_top_big.png' });
  console.log('errors', errs.length ? errs : 'none'); await b.close();
})();

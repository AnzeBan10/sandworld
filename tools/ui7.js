const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve('/home/claude/sandworld/app/src/main/assets/www/index.html'));
  await p.waitForFunction(() => window.__sw && window.__sw.S && document.getElementById('loading').style.display === 'none', null, { timeout: 40000 });
  await p.waitForTimeout(800);
  for (const view of ['side', 'top']) {
    if (view === 'top') { await p.evaluate(() => __sw.switchView('top')); await p.waitForFunction(() => document.getElementById('loading').style.display === 'none', null, { timeout: 60000 }); await p.waitForTimeout(800); }
    await p.evaluate(() => __sw.setZoom(3)); await p.waitForTimeout(300);
    // zavihek Posasti
    await p.evaluate(() => { const i = __sw.CATS.findIndex(c => c.id === 'mon'); document.querySelectorAll('#tabs .tab')[i].click(); });
    await p.waitForTimeout(300);
    const d = await p.evaluate(() => __sw.dims);
    await p.evaluate(() => {
      const S = __sw.S, d = __sw.dims, cx = d.camX + (d.VW >> 1), cy = d.camY + (d.VH >> 1);
      const ents = [[0, -14], [7, -8], [7, -5], [8, 2], [9, 8], [0, 14], [4, 18], [2, -18]];
      for (const [t, dx] of ents) { let e = S.spawn(t, cx + dx, cy + (S.top ? (dx % 5) : -2)); }
      // zombi + clovek v stiku
    });
    await p.waitForTimeout(250);
    await p.screenshot({ path: '/tmp/m_' + view + '_a.png' });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: '/tmp/m_' + view + '_b.png' });
    console.log(view, 'count', JSON.stringify(await p.evaluate(() => __sw.S.count)), 'causes', JSON.stringify(await p.evaluate(() => __sw.S.stats.causes)));
    await p.evaluate(() => __sw.setZoom(0)); await p.waitForTimeout(500);
    await p.screenshot({ path: '/tmp/m_' + view + '_far.png' });
  }
  console.log('errors', errs.length ? errs : 'none'); await b.close();
})();

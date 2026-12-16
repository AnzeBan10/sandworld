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
  for (const m of ['plains', 'mountains', 'desert', 'ice', 'volcano', 'jungle', 'caves', 'sandbox']) {
    await page.evaluate(id => __sw.newMap(id), m);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: '/tmp/s_' + m + '.png' });
  }
  // moč: atomska z držanjem
  await page.evaluate(id => __sw.newMap(id), 'plains');
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const it = __sw.CATS[6].items.find(i => i.id === 'nuke'); __sw.pick(it); });
  await page.mouse.move(200, 380); await page.mouse.down();
  await page.waitForTimeout(1100);
  await page.screenshot({ path: '/tmp/n1.png' });
  await page.mouse.up();
  for (let k = 0; k < 6; k++) { await page.waitForTimeout(450); await page.screenshot({ path: '/tmp/n' + (k + 2) + '.png' }); }
  console.log('ms ema', await page.evaluate(() => __sw.ems()));
  // zmogljivost
  const perf = await page.evaluate(() => {
    const S = __sw.S; let t = performance.now(); for (let i = 0; i < 120; i++) S.step(); const st = (performance.now() - t) / 120;
    t = performance.now(); for (let i = 0; i < 60; i++) __sw.renderOnce(); const rt = (performance.now() - t) / 60;
    return { step: st.toFixed(2), render: rt.toFixed(2), dims: __sw.dims };
  });
  console.log('perf side', JSON.stringify(perf));
  await page.evaluate(() => __sw.switchView('top'));
  await page.waitForTimeout(2200);
  const perf2 = await page.evaluate(() => {
    const S = __sw.S; let t = performance.now(); for (let i = 0; i < 120; i++) S.step(); const st = (performance.now() - t) / 120;
    t = performance.now(); for (let i = 0; i < 60; i++) __sw.renderOnce(); const rt = (performance.now() - t) / 60;
    return { step: st.toFixed(2), render: rt.toFixed(2), dims: __sw.dims };
  });
  console.log('perf top', JSON.stringify(perf2));
  // ptičji pogled: spawn civ + bomba + ogenj
  await page.evaluate(() => { const S = __sw.S; for (let i = 0; i < 5; i++) S.spawn(0, 60 + i * 2, 100); S.spawn(2, 90, 100); });
  await page.evaluate(() => { const it = __sw.CATS[6].items.find(i => i.id === 'bomb'); __sw.pick(it); });
  await page.mouse.move(200, 420); await page.mouse.down(); await page.waitForTimeout(700); await page.screenshot({ path: '/tmp/tb1.png' }); await page.mouse.up();
  await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/tb2.png' });
  await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/tb3.png' });
  await page.evaluate(() => { const it = __sw.CATS[6].items.find(i => i.id === 'tornado'); __sw.pick(it); });
  await page.mouse.click(120, 300); await page.waitForTimeout(900); await page.screenshot({ path: '/tmp/tb4.png' });
  console.log('errors', errs);
  await browser.close();
})();

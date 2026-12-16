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
  await page.evaluate(() => __sw.openMenu(false));
  await page.waitForTimeout(300);
  await page.screenshot({ path: '/tmp/m1.png' });
  await page.evaluate(() => document.getElementById('menu').scrollTop = 600);
  await page.screenshot({ path: '/tmp/m2.png' });
  await page.evaluate(() => document.getElementById('menu').classList.add('hidden'));
  await page.evaluate(() => __sw.switchView('top'));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: '/tmp/t_arch.png' });
  console.log('top dims', await page.evaluate(() => JSON.stringify(__sw.dims) + ' ents ' + __sw.S.ents.length + ' view ' + __sw.view));
  for (const m of ['continent', 'plains', 'desert', 'ice', 'volcano', 'jungle', 'ocean', 'field']) {
    await page.evaluate(id => __sw.newMap(id), m);
    await page.waitForTimeout(1600);
    await page.screenshot({ path: '/tmp/t_' + m + '.png' });
  }
  console.log('errors', errs);
  await browser.close();
})();

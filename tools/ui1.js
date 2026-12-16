const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push('console: ' + m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../app/src/main/assets/www/index.html'));
  await page.waitForFunction(() => window.__sw && window.__sw.S && document.getElementById('loading').style.display === 'none', null, { timeout: 20000 }).catch(e => errs.push('wait: ' + e.message));
  await page.waitForTimeout(800);
  await page.screenshot({ path: '/tmp/u1.png' });
  console.log('dims', await page.evaluate(() => JSON.stringify(__sw.dims) + ' view ' + __sw.view + ' ents ' + __sw.S.ents.length + ' q ' + JSON.stringify(__sw.cfg)));
  console.log('errors', errs);
  await browser.close();
})();

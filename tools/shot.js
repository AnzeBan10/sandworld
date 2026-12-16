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
  await page.waitForTimeout(1500);
  await page.screenshot({ path: '/tmp/s1.png' });
  console.log('grid', await page.evaluate(() => [__sw.S.W, __sw.S.H, __sw.S.ents.length]));
  console.log('errors', errs);
  await browser.close();
})();

const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../app/src/main/assets/www/index.html'));
  await page.waitForTimeout(800);
  const EL = await page.evaluate(() => window.SandWorld.EL);
  const drag = async (x0, y0, x1, y1, steps = 12, hold = 0) => {
    await page.mouse.move(x0, y0); await page.mouse.down();
    for (let i = 1; i <= steps; i++) { await page.mouse.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); await page.waitForTimeout(30); }
    if (hold) await page.waitForTimeout(hold);
    await page.mouse.up();
  };
  const tab = async (name) => { await page.click('.tab:has-text("' + name + '")'); await page.waitForTimeout(100); };
  const item = async (name) => { await page.click('.item:has-text("' + name + '")'); await page.waitForTimeout(100); };

  // voda z neba, pesek, lava
  await tab('Tekočine'); await item('Voda'); await drag(60, 200, 330, 200, 20, 600);
  await tab('Prah'); await item('Pesek'); await drag(100, 150, 120, 150, 3, 1200);
  await tab('Tekočine'); await item('Lava'); await drag(280, 150, 290, 150, 3, 800);
  await tab('Plini'); await item('Ogenj'); await drag(60, 420, 120, 440, 8, 300);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: '/tmp/p1.png' });
  // bitja
  await tab('Bitja'); await item('Človek'); await drag(190, 330, 200, 330, 3, 400);
  await item('Ork'); await drag(300, 330, 310, 330, 3, 300);
  await item('Vilinec'); await drag(120, 330, 125, 330, 3, 300);
  await item('Pritlikavec'); await drag(240, 330, 245, 330, 3, 300);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: '/tmp/p2.png' });
  // nesreče
  await tab('Moči'); await item('Meteor'); await page.mouse.click(190, 300);
  await page.waitForTimeout(1500);
  await item('Strela'); await page.mouse.click(250, 300);
  await item('Tornado'); await page.mouse.click(100, 300);
  await page.waitForTimeout(2500);
  await item('Atomska'); await page.mouse.click(190, 250);
  await page.waitForTimeout(700);
  await page.screenshot({ path: '/tmp/p3.png' });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: '/tmp/p4.png' });
  console.log('ents', await page.evaluate(() => __sw.S.ents.length), 'errors', errs);
  await browser.close();
})();

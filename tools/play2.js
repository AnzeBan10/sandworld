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
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(800);
  // najdi kopno: poišči stolpec s travo v sredini
  const info = await page.evaluate(() => {
    const S = __sw.S; let best = null;
    for (let x = Math.floor(S.W * 0.3); x < S.W * 0.7; x++) { const y = S.surfaceY(x); if (S.get(x, y) === window.SandWorld.EL.GRASS) { best = { x, y }; break; } }
    return { W: S.W, H: S.H, best };
  });
  console.log(info);
  const rect = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  const sc = rect.w / info.W;
  const toPx = (cx, cy) => [rect.l + (cx + 0.5) * sc, rect.t + (cy + 0.5) * sc];
  await page.click('.tab:has-text("Bitja")');
  await page.click('.item:has-text("Človek")');
  const [px, py] = toPx(info.best.x, info.best.y - 3);
  for (let i = 0; i < 4; i++) { await page.mouse.click(px + i * 4, py); await page.waitForTimeout(100); }
  await page.click('.item:has-text("Vilinec")');
  await page.mouse.click(px - 12, py);
  await page.click('#bSpeed'); await page.click('#bSpeed'); // 4x
  for (let k = 1; k <= 3; k++) {
    await page.waitForTimeout(8000);
    const st = await page.evaluate(() => ({ ents: __sw.S.ents.map(e => e.t).join(''), houses: __sw.S.tribes.map(t => t.houses.length + '/w' + t.wood), planks: Array.from(__sw.S.g).filter(v => v === window.SandWorld.EL.PLANK).length }));
    console.log('t=' + k * 8 + 's', JSON.stringify(st));
  }
  await page.screenshot({ path: '/tmp/c1.png', clip: { x: 0, y: 300, width: 390, height: 330 } });
  // zmerimo čas izrisa + koraka
  const perf = await page.evaluate(() => { const S = __sw.S; const t0 = performance.now(); for (let i = 0; i < 120; i++) S.step(); return (performance.now() - t0) / 120; });
  console.log('ms/step', perf.toFixed(2), 'errors', errs);
  await browser.close();
})();

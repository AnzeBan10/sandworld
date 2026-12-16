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
  await page.waitForFunction(() => window.__sw && window.__sw.S && document.getElementById('loading').style.display === 'none', null, { timeout: 25000 });
  await page.waitForTimeout(1500);
  console.log('dims side', JSON.stringify(await page.evaluate(() => __sw.dims)));
  await page.screenshot({ path: '/tmp/b1.png' });
  // premik kamere
  await page.evaluate(() => __sw.setCam(9999, 0));
  await page.waitForTimeout(500);
  console.log('cam after setCam', JSON.stringify(await page.evaluate(() => __sw.dims)));
  await page.screenshot({ path: '/tmp/b2.png' });
  // mini zemljevid: tap v levi del
  const mb = await page.evaluate(() => { const r = document.getElementById('miniw').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  console.log('mini', JSON.stringify(mb));
  await page.touchscreen.tap(mb.x + 4, mb.y + mb.h / 2);
  await page.waitForTimeout(400);
  console.log('cam after mini tap', JSON.stringify(await page.evaluate(() => __sw.dims)));
  // pan gumb + vlecenje
  await page.click('#bPan');
  const before = await page.evaluate(() => __sw.dims.camX);
  await page.evaluate(() => {
    const st = document.getElementById('stage'); const r = st.getBoundingClientRect();
    function pe(type, x, y, id) { st.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', isPrimary: id === 1 })); }
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    pe('pointerdown', cx, cy, 1); for (let i = 1; i <= 10; i++) pe('pointermove', cx - i * 12, cy, 1); pe('pointerup', cx - 120, cy, 1);
  });
  console.log('pan-mode drag: camX', before, '->', await page.evaluate(() => __sw.dims.camX));
  await page.click('#bPan');
  // dva prsta
  const b2 = await page.evaluate(() => __sw.dims.camX);
  await page.evaluate(() => {
    const st = document.getElementById('stage'); const r = st.getBoundingClientRect();
    function pe(type, x, y, id) { st.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', isPrimary: id === 1 })); }
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    pe('pointerdown', cx, cy, 1); pe('pointerdown', cx + 40, cy, 2);
    for (let i = 1; i <= 10; i++) { pe('pointermove', cx + i * 10, cy, 1); pe('pointermove', cx + 40 + i * 10, cy, 2); }
    pe('pointerup', cx + 100, cy, 1); pe('pointerup', cx + 140, cy, 2);
  });
  console.log('2-finger drag: camX', b2, '->', await page.evaluate(() => __sw.dims.camX));
  // risanje v tem pogledu (peska) – preveri world koordinate
  await page.evaluate(() => { const it = __sw.CATS[0].items[0]; __sw.pick(it); });
  await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(260, 330, { steps: 5 }); await page.mouse.up();
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/tmp/b3.png' });
  // vse velikosti, obe pogleda
  for (const v of ['side', 'top']) {
    if (v === 'top') { await page.evaluate(() => __sw.switchView('top')); await page.waitForTimeout(2500); }
    for (let i = 0; i < 4; i++) {
      await page.evaluate(i => __sw.setSize(i), i);
      await page.waitForTimeout(2500);
      const d = await page.evaluate(() => __sw.dims);
      const perf = await page.evaluate(() => {
        const S = __sw.S; let t = performance.now(); for (let i = 0; i < 60; i++) S.step(); const st = (performance.now() - t) / 60;
        t = performance.now(); for (let i = 0; i < 40; i++) __sw.renderOnce(); const rt = (performance.now() - t) / 40;
        return { step: st.toFixed(2), render: rt.toFixed(2) };
      });
      console.log(v, 'size', i, JSON.stringify(d), JSON.stringify(perf));
      await page.screenshot({ path: '/tmp/b_' + v + i + '.png' });
    }
  }
  // vsi zemljevidi na najvecjem
  await page.evaluate(() => __sw.setSize(3)); await page.waitForTimeout(2500);
  for (const m of ['archipelago', 'continent', 'plains', 'desert', 'ice', 'volcano', 'jungle', 'ocean', 'field']) {
    await page.evaluate(id => __sw.newMap(id), m); await page.waitForTimeout(1800);
    await page.screenshot({ path: '/tmp/bt_' + m + '.png' });
  }
  await page.evaluate(() => __sw.switchView('side')); await page.waitForTimeout(2800);
  await page.evaluate(() => __sw.setSize(3)); await page.waitForTimeout(2800);
  for (const m of ['islands', 'plains', 'mountains', 'desert', 'ice', 'volcano', 'jungle', 'caves', 'sandbox']) {
    await page.evaluate(id => __sw.newMap(id), m); await page.waitForTimeout(1800);
    await page.screenshot({ path: '/tmp/bs_' + m + '.png' });
  }
  console.log('ERRORS', errs.length ? errs.join('\n') : 'none');
  await browser.close();
})();

const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'file://' + path.resolve('/home/claude/sandworld/app/src/main/assets/www/index.html');
  const ready = () => p.waitForFunction(() => window.__sw && window.__sw.S && document.getElementById('loading').style.display === 'none', null, { timeout: 40000 });
  await p.goto(url); await ready(); await p.waitForTimeout(800);
  const D = () => p.evaluate(() => __sw.dims);
  console.log('start', JSON.stringify(await D()));
  // pinch (razprtje) z dvema pointerjema
  await p.evaluate(() => {
    const st = document.getElementById('stage'), r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pe = (t, x, y, id) => st.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', isPrimary: id === 1 }));
    pe('pointerdown', cx - 20, cy, 1); pe('pointerdown', cx + 20, cy, 2);
    for (let i = 1; i <= 12; i++) { pe('pointermove', cx - 20 - i * 8, cy, 1); pe('pointermove', cx + 20 + i * 8, cy, 2); }
    pe('pointerup', cx - 116, cy, 1); pe('pointerup', cx + 116, cy, 2);
  });
  console.log('after pinch out(spread)', JSON.stringify(await D()));
  // stisk (zmanjsanje razdalje)
  await p.evaluate(() => {
    const st = document.getElementById('stage'), r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const pe = (t, x, y, id) => st.dispatchEvent(new PointerEvent(t, { pointerId: id + 10, clientX: x, clientY: y, bubbles: true, pointerType: 'touch', isPrimary: id === 1 }));
    pe('pointerdown', cx - 100, cy, 1); pe('pointerdown', cx + 100, cy, 2);
    for (let i = 1; i <= 16; i++) { pe('pointermove', cx - 100 + i * 5, cy, 1); pe('pointermove', cx + 100 - i * 5, cy, 2); }
    pe('pointerup', cx - 20, cy, 1); pe('pointerup', cx + 20, cy, 2);
  });
  console.log('after pinch in', JSON.stringify(await D()));
  await p.click('#zin'); await p.click('#zin'); await p.waitForTimeout(300);
  console.log('after zout x2', JSON.stringify(await D()));
  // risanje pri zoomu 1:3 / x3 - preveri koordinate
  await p.evaluate(() => __sw.setZoom(4)); await p.waitForTimeout(200);
  await p.evaluate(() => { const it = __sw.CATS[0].items[0]; __sw.pick(it); });
  const before = await p.evaluate(() => { const S = __sw.S; let n = 0; for (let i = 0; i < S.g.length; i++) if (S.g[i] === 1) n++; return n; });
  await p.mouse.move(195, 350); await p.mouse.down(); await p.mouse.move(230, 380, { steps: 4 }); await p.mouse.up();
  await p.waitForTimeout(200);
  const after = await p.evaluate(() => { const S = __sw.S; let n = 0; for (let i = 0; i < S.g.length; i++) if (S.g[i] === 1) n++; return n; });
  console.log('sand cells painted at x3 zoom', after - before);
  await p.screenshot({ path: '/tmp/u_zoom3.png' });
  // shrani + ponovno nalozi z zoomom
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await p.reload(); await ready(); await p.waitForTimeout(600);
  console.log('after reload', JSON.stringify(await D()), 'zoomcfg', await p.evaluate(() => __sw.cfg.zoom));
  console.log('errors', errs.length ? errs : 'none'); await b.close();
})();

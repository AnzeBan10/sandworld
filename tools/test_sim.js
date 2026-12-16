// Hitri test simulacije v Node (brez brskalnika)
const path = require('path');
const SW = require(path.join(__dirname, '../app/src/main/assets/www/sim.js'));
const { createSim, EL } = SW;

function count(S, e) { let n = 0; for (let i = 0; i < S.g.length; i++) if (S.g[i] === e) n++; return n; }
function run(S, n) { for (let i = 0; i < n; i++) S.step(); }
let fails = 0;
function check(name, cond, extra) { console.log((cond ? 'OK   ' : 'FAIL ') + name + (extra !== undefined ? '  ' + extra : '')); if (!cond) fails++; }

// 1) generacija sveta + hitrost
{
  const S = createSim(162, 264, 777);
  S.generate(12345);
  const t0 = process.hrtime.bigint();
  run(S, 300);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 300;
  check('generate + 300 korakov brez napake', true, ms.toFixed(2) + ' ms/korak, ents=' + S.ents.length);
  check('svet ima vodo', count(S, EL.WATER) > 500, count(S, EL.WATER));
  check('svet ima les (drevesa)', count(S, EL.WOOD) > 20, count(S, EL.WOOD));
  check('svet ima travo', count(S, EL.GRASS) > 30, count(S, EL.GRASS));
}

function blank(W = 80, H = 80) { const S = createSim(W, H, 99); S.clear(); return S; }
function floor(S, e = EL.STONE) { for (let x = 0; x < S.W; x++) S.set(x, S.H - 1, e); }

// 2) pesek se ohrani in pada
{
  const S = blank(); floor(S);
  S.paint(40, 10, 5, EL.SAND, 1);
  const n0 = count(S, EL.SAND);
  run(S, 300);
  check('pesek ohranjen', count(S, EL.SAND) === n0, n0 + ' -> ' + count(S, EL.SAND));
  let top = 99; for (let y = 0; y < S.H; y++) { if (S.get(40, y) === EL.SAND) { top = y; break; } }
  check('pesek pade na tla', top > 60, 'vrh kupa y=' + top);
}
// 3) voda se ohrani in se razlije
{
  const S = blank(); floor(S);
  S.paint(40, 30, 6, EL.WATER, 1);
  const n0 = count(S, EL.WATER);
  run(S, 400);
  check('voda ohranjena', count(S, EL.WATER) === n0, n0 + ' -> ' + count(S, EL.WATER));
  let minx = 99, maxx = 0; for (let x = 0; x < S.W; x++) if (S.get(x, S.H - 2) === EL.WATER) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); }
  check('voda se razlije', maxx - minx > 15, minx + '..' + maxx);
}
// 4) pesek potone v vodi, olje plava
{
  const S = blank(); floor(S);
  for (let y = 50; y < 79; y++) for (let x = 20; x < 60; x++) S.set(x, y, EL.WATER);
  S.paint(40, 45, 2, EL.SAND, 1); for (let a=0;a<3;a++) for (let b=0;b<3;b++) S.set(30+a, 72+b, EL.OIL);
  run(S, 300);
  let sandLow = 0, oilTop = 99, waterTop = 99;
  for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) { if (S.get(x, y) === EL.SAND && y > 70) sandLow++; if (S.get(x, y) === EL.OIL) oilTop = Math.min(oilTop, y); if (S.get(x, y) === EL.WATER) waterTop = Math.min(waterTop, y); }
  check('pesek potone', sandLow > 5, sandLow);
  check('olje splava na vrh', oilTop <= waterTop + 1, 'olje y=' + oilTop + ' voda y=' + waterTop);
}
// 5) ogenj in les
{
  const S = blank(); floor(S);
  for (let y = 60; y < 79; y++) for (let x = 30; x < 50; x++) S.set(x, y, EL.WOOD);
  const w0 = count(S, EL.WOOD);
  for (let a=38;a<=42;a++) S.set(a, 59, EL.FIRE);
  run(S, 600);
  const w1 = count(S, EL.WOOD);
  check('ogenj pozre les', w1 < w0 * 0.7, w0 + ' -> ' + w1);
}
// 6) lava + voda -> kamen + para
{
  const S = blank(); floor(S);
  for (let y = 60; y < 79; y++) for (let x = 10; x < 70; x++) S.set(x, y, EL.WATER);
  S.paint(40, 40, 4, EL.LAVA, 1);
  run(S, 400);
  check('lava ohladi v kamen', count(S, EL.STONE) > 80, count(S, EL.STONE));
}
// 7) TNT eksplozija
{
  const S = blank(); floor(S);
  for (let y = 50; y < 79; y++) for (let x = 10; x < 70; x++) S.set(x, y, EL.DIRT);
  const d0 = count(S, EL.DIRT);
  S.set(40, 50, EL.TNT); S.set(41, 50, EL.TNT); S.set(40, 51, EL.TNT);
  S.set(40, 49, EL.FIRE);
  run(S, 120);
  check('TNT naredi krater', count(S, EL.DIRT) < d0 - 15, d0 + ' -> ' + count(S, EL.DIRT));
}
// 8) kislina
{
  const S = blank(); floor(S);
  for (let y = 60; y < 79; y++) for (let x = 30; x < 50; x++) S.set(x, y, EL.STONE);
  S.paint(40, 50, 4, EL.ACID, 1);
  const s0 = count(S, EL.STONE);
  run(S, 800);
  check('kislina raztaplja kamen', count(S, EL.STONE) < s0, s0 + ' -> ' + count(S, EL.STONE));
}
// 9) voda + rastlina raste
{
  const S = blank(); floor(S);
  S.set(40, 78, EL.PLANT);
  for (let x = 38; x < 43; x++) for (let y = 70; y < 78; y++) S.set(x, y, EL.WATER);
  const p0 = count(S, EL.PLANT);
  run(S, 600);
  check('rastlina raste v vodi', count(S, EL.PLANT) > p0, p0 + ' -> ' + count(S, EL.PLANT));
}
// 10) seme -> drevo
{
  const S = blank(); floor(S);
  for (let x = 10; x < 70; x++) { S.set(x, 77, EL.GRASS); S.set(x, 78, EL.DIRT); }
  S.set(40, 76, EL.SEED);
  run(S, 3500);
  check('seme zraste v drevo', count(S, EL.WOOD) > 3, count(S, EL.WOOD));
}
// 11) civilizacija: človek poseka drevo in zgradi hišo
{
  const S = createSim(162, 120, 5); S.clear();
  for (let x = 0; x < S.W; x++) { for (let y = 100; y < S.H; y++) S.set(x, y, y === 100 ? EL.GRASS : EL.DIRT); }
  for (let tx of [30, 45, 60, 100, 115, 130]) S.growTree(tx, 99);
  const h = S.spawn(0, 80, 99), h2 = S.spawn(0, 84, 99);
  check('spawn človeka', !!h && !!h2);
  run(S, 9000);
  const tr = S.tribes[0];
  check('človek zbere les/zgradi hišo', tr.houses.length >= 1 || tr.wood > 0, 'wood=' + tr.wood + ' houses=' + tr.houses.length + ' planks=' + count(S, EL.PLANK));
}
// 12) vojna ork vs človek, brez napak, brez NaN
{
  const S = createSim(162, 120, 6); S.clear();
  for (let x = 0; x < S.W; x++) { for (let y = 100; y < S.H; y++) S.set(x, y, y === 100 ? EL.GRASS : EL.DIRT); }
  for (let i = 0; i < 4; i++) { S.spawn(0, 60 + i * 2, 99); S.spawn(2, 100 + i * 2, 99); }
  run(S, 3000);
  let bad = S.ents.filter(e => !isFinite(e.x) || !isFinite(e.y)).length;
  check('bitja brez NaN, bojevanje', bad === 0, 'živa bitja=' + S.ents.length + ' mrtvi=' + S.stats.died);
}
// 13) nesreče brez napak
{
  const S = createSim(162, 264, 8); S.generate(4242);
  S.meteor(60); S.lightning(80); S.tornado(100); S.earthquake(50); S.blackhole(40, 120); S.bomb(120, 10, 0); S.bomb(30, 26, 1);
  S.weather.rain = 2; S.weather.acid = 0;
  run(S, 700);
  check('nesreče stečejo brez napak', true, 'ents=' + S.ents.length);
}
// 14) klon, praznina
{
  const S = blank(); floor(S);
  S.set(40, 60, EL.CLONE); S.set(40, 59, EL.SAND);
  run(S, 200);
  check('klon množi pesek', count(S, EL.SAND) > 10, count(S, EL.SAND));
}
console.log(fails ? ('NAPAK: ' + fails) : 'VSE OK');
process.exit(fails ? 1 : 0);

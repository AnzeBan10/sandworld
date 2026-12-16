var SW = require('../app/src/main/assets/www/sim.js'), TOP = require('../app/src/main/assets/www/sim_top.js'), EL = SW.EL;
function ok(c, m, x) { console.log((c ? 'OK   ' : 'FAIL ') + m + (x !== undefined ? '  ' + x : '')); if (!c) process.exitCode = 1; }
var W = 130, H = 190;
TOP.TOP_MAPS.forEach(function (m) {
  var S = TOP.createTopSim(W, H, 1234); S.generate(4321 + m.id.length, m.id);
  var c = {}; for (var i = 0; i < S.g.length; i++) c[S.g[i]] = (c[S.g[i]] || 0) + 1;
  var ents0 = S.ents.length;
  var t = process.hrtime.bigint();
  for (var k = 0; k < 600; k++) S.step();
  var ms = Number(process.hrtime.bigint() - t) / 1e6 / 600;
  ok(ms < 3, m.id + ' ms/korak', ms.toFixed(2) + ' ents ' + ents0 + '->' + S.ents.length + ' water ' + (c[9] || 0) + ' grass ' + (c[24] || 0) + ' wood ' + (c[21] || 0));
});
// civilizacija
var S = TOP.createTopSim(W, H, 99); S.generate(777, 'plains');
for (var n = 0; n < 4; n++) S.spawn(0, 40 + n * 3, 90);
S.spawn(1, 70, 90); S.spawn(3, 60, 100);
for (var k = 0; k < 14000; k++) S.step();
S.recount();
var hs = 0; S.tribes.forEach(function (t) { hs += t.houses.length; });
ok(S.count[0] >= 2, 'ljudje preživijo', S.count.join('/'));
ok(hs >= 1, 'zgrajene hiše', hs + ' causes ' + JSON.stringify(S.stats.causes));
// ogenj
var F = TOP.createTopSim(W, H, 5); F.clear();
for (var x = 20; x < 80; x++) for (var y = 40; y < 60; y++) F.g[y * W + x] = EL.GRASS;
F.paint(25, 50, 1, EL.FIRE, 1);
for (k = 0; k < 400; k++) F.step();
var burnt = 0; for (x = 20; x < 80; x++) for (y = 40; y < 60; y++) if (F.g[y * W + x] !== EL.GRASS) burnt++;
ok(burnt > 300, 'ogenj se širi po travi', burnt + '/1200');
// lava + voda
var L = TOP.createTopSim(W, H, 6); L.clear();
for (x = 20; x < 80; x++) for (y = 40; y < 60; y++) L.g[y * W + x] = EL.DIRT;
L.paint(30, 50, 2, EL.LAVA, 1); L.paint(60, 50, 4, EL.WATER, 1);
for (k = 0; k < 900; k++) L.step();
var lv = 0, st = 0; for (i = 0; i < L.g.length; i++) { if (L.g[i] === EL.LAVA) lv++; if (L.g[i] === EL.STONE) st++; }
ok(st > 10, 'lava se ohladi v kamen', 'lava ' + lv + ' stone ' + st);
// eksplozije
var E = TOP.createTopSim(W, H, 7); E.generate(88, 'field');
E.bomb(60, 90, 26, 1); E.meteor(30, 40); E.lightning(100, 100); E.tornado(50, 50); E.earthquake(80, 120); E.blackhole(90, 60);
var mx = 0;
for (k = 0; k < 500; k++) { var t0 = process.hrtime.bigint(); E.step(); mx = Math.max(mx, Number(process.hrtime.bigint() - t0) / 1e6); }
var emp = 0; for (x = 45; x < 75; x++) for (y = 75; y < 105; y++) if (E.g[y * W + x] !== EL.GRASS) emp++;
ok(emp > 500, 'atomska naredi krater', emp);
ok(mx < 10, 'najdaljši korak (ms)', mx.toFixed(2));
// clone / void / acid
var C = TOP.createTopSim(W, H, 8); C.clear();
for (x = 20; x < 80; x++) for (y = 40; y < 60; y++) C.g[y * W + x] = EL.SAND;
C.set(50, 50, EL.CLONE); C.set(51, 50, EL.WATER);
for (k = 0; k < 600; k++) C.step();
var wc = 0; for (i = 0; i < C.g.length; i++) if (C.g[i] === EL.WATER) wc++;
ok(wc > 5, 'klon množi vodo', wc);

var SW = require('../app/src/main/assets/www/sim.js'), EL = SW.EL;
function ok(c, m, x) { console.log((c ? 'OK   ' : 'FAIL ') + m + (x !== undefined ? '  ' + x : '')); if (!c) process.exitCode = 1; }
var S = SW.createSim(162, 264, 31); S.generate(555, 'plains');
// 1) atomska bomba - časovna razporeditev
var before = 0, i; for (i = 0; i < S.g.length; i++) if (S.g[i]) before++;
S.bomb(81, 26, 1);
var maxParts = 0, t0 = Date.now(), maxMs = 0, st;
for (i = 0; i < 420; i++) { st = process.hrtime.bigint(); S.step(); var ms = Number(process.hrtime.bigint() - st) / 1e6; maxMs = Math.max(maxMs, ms); maxParts = Math.max(maxParts, S.parts.length); }
var after = 0; for (i = 0; i < S.g.length; i++) if (S.g[i]) after++;
ok(after < before - 250, 'nuke odstrani snov', before + ' -> ' + after);
ok(S.blasts.length === 0, 'val se konča');
ok(maxParts < 1200, 'delcev ne preveč', maxParts);
ok(maxMs < 14, 'najdaljši korak (ms)', maxMs.toFixed(2));
// 2) podor: lebdeča kamnita plošča nad ničem pade
var T = SW.createSim(100, 120, 5); T.clear();
for (var x = 0; x < 100; x++) for (var y = 110; y < 120; y++) T.g[y * 100 + x] = EL.STONE;
for (x = 24; x < 40; x++) for (var yy = 88; yy < 91; yy++) T.g[yy * 100 + x] = EL.STONE; // lebdi
for (x = 10; x < 20; x++) for (yy = 80; yy < 110; yy++) T.g[yy * 100 + x] = EL.STONE; // steber, pritrjen na tla
S.__x = 0;
T.explode(30, 100, 6, 0); // eksplozija zraven stebra sproži podor
for (i = 0; i < 400; i++) T.step();
var cnt = 0; for (x = 24; x < 40; x++) for (yy = 88; yy < 91; yy++) if (T.g[yy * 100 + x] === EL.STONE) cnt++;
var low = 0; for (x = 0; x < 100; x++) for (yy = 85; yy < 110; yy++) if (T.g[yy * 100 + x] === EL.STONE) low++;
ok(cnt < 20, 'lebdeča plošča je padla', cnt + ' ostalo na mestu');
ok(low > 40, 'plošča pristala spodaj', low);
// 3) stolp stoji
var U = SW.createSim(100, 120, 6); U.clear();
for (x = 0; x < 100; x++) for (y = 110; y < 120; y++) U.g[y * 100 + x] = EL.STONE;
for (x = 40; x < 44; x++) for (y = 70; y < 110; y++) U.g[y * 100 + x] = EL.STONE;
U.explode(60, 100, 8, 0);
for (i = 0; i < 200; i++) U.step();
var tw = 0; for (x = 40; x < 44; x++) for (y = 70; y < 110; y++) if (U.g[y * 100 + x] === EL.STONE) tw++;
ok(tw === 160, 'pritrjen stolp stoji', tw);
// 4) vse mape + hiter test
['islands', 'plains', 'mountains', 'desert', 'ice', 'volcano', 'jungle', 'caves', 'sandbox'].forEach(function (m) {
  var A = SW.createSim(162, 264, 77); A.generate(900 + m.length, m);
  A.bomb(80, 18, 0); A.meteor(40); A.lightning(100); A.tornado(120);
  var t = Date.now(); for (var k = 0; k < 600; k++) A.step();
  var per = (Date.now() - t) / 600;
  ok(per < 3, 'mapa ' + m + ' ms/korak', per.toFixed(2));
});

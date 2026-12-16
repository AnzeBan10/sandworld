const SW = require('../app/src/main/assets/www/sim.js');
const { createSim, EL } = SW;
for (const seed of [1, 2, 3]) {
  const S = createSim(163, 306, seed); S.generate(seed * 777);
  let sx = -1;
  for (let x = 60; x < 100; x++) { const y = S.surfaceY(x); if (S.get(x, y) === EL.GRASS) { sx = x; break; } }
  if (sx < 0) { console.log('seed', seed, 'ni trave'); continue; }
  const sy = S.surfaceY(sx);
  for (let i = 0; i < 4; i++) S.spawn(0, sx + i * 3, sy - 2);
  S.spawn(1, sx - 6, sy - 2);
  const t0 = S.ents.filter(e => e.t < 4).length;
  const log = [];
  for (let f = 1; f <= 12000; f++) { S.step(); if (f % 3000 === 0) { const civ = S.ents.filter(e => e.t < 4).length; log.push(f + ':civ' + civ + '/h' + S.tribes.reduce((a, t) => a + t.houses.length, 0) + '/w' + S.tribes.map(t => t.wood).join(',')); } }
  console.log('seed', seed, 'zacetek', t0, log.join('  '), JSON.stringify(S.stats.causes));
}

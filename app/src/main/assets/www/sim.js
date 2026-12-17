/* SandWorld - simulacija: celični avtomat (sand:box fizika) + bitja in civilizacije (WorldBox) */
(function (root) {
'use strict';

// ------------------------------------------------------------------ snovi
var NAMES = ['EMPTY', 'SAND', 'DIRT', 'SALT', 'SNOW', 'ASH', 'COAL', 'GUNP', 'SEED',
  'WATER', 'SWATER', 'OIL', 'LAVA', 'ACID', 'NITRO', 'BLOOD',
  'STEAM', 'SMOKE', 'GAS', 'FIRE',
  'STONE', 'WOOD', 'PLANK', 'LEAF', 'GRASS', 'PLANT', 'METAL', 'GLASS', 'ICE', 'WALL', 'TNT', 'FUSE',
  'VOID', 'CLONE'];
var EL = {};
NAMES.forEach(function (n, i) { EL[n] = i; });
var N = NAMES.length;
var EMPTY = EL.EMPTY, SAND = EL.SAND, DIRT = EL.DIRT, SALT = EL.SALT, SNOW = EL.SNOW, ASH = EL.ASH,
  COAL = EL.COAL, GUNP = EL.GUNP, SEED = EL.SEED, WATER = EL.WATER, SWATER = EL.SWATER, OIL = EL.OIL,
  LAVA = EL.LAVA, ACID = EL.ACID, NITRO = EL.NITRO, BLOOD = EL.BLOOD, STEAM = EL.STEAM, SMOKE = EL.SMOKE,
  GAS = EL.GAS, FIRE = EL.FIRE, STONE = EL.STONE, WOOD = EL.WOOD, PLANK = EL.PLANK, LEAF = EL.LEAF,
  GRASS = EL.GRASS, PLANT = EL.PLANT, METAL = EL.METAL, GLASS = EL.GLASS, ICE = EL.ICE, WALL = EL.WALL,
  TNT = EL.TNT, FUSE = EL.FUSE, VOID = EL.VOID, CLONE = EL.CLONE;

var K_NONE = 0, K_POW = 1, K_LIQ = 2, K_GAS = 3, K_SOL = 4;

// n: ime, k: vrsta, d: gostota, c: barva, v: variacija barve,
// flow: verjetnost diagonalnega drsenja (prah), visc: verjetnost premika na sličico (tekočina),
// spread: razlivanje, ign: verjetnost vžiga ob ognju, burn: trajanje gorenja, hard: odpornost proti eksploziji
var T = [
  { n: 'Radirka', k: 0, d: 0, c: [0, 0, 0], v: 0 },
  { n: 'Pesek', k: 1, d: 20, c: [226, 196, 110], v: 16, flow: 1 },
  { n: 'Zemlja', k: 1, d: 18, c: [122, 82, 46], v: 14, flow: 0.45 },
  { n: 'Sol', k: 1, d: 17, c: [236, 236, 242], v: 10, flow: 0.85 },
  { n: 'Sneg', k: 1, d: 7, c: [240, 246, 255], v: 8, flow: 0.5 },
  { n: 'Pepel', k: 1, d: 6, c: [112, 112, 118], v: 14, flow: 0.7 },
  { n: 'Premog', k: 1, d: 15, c: [38, 38, 44], v: 10, flow: 0.6, ign: 0.06, burn: 220 },
  { n: 'Smodnik', k: 1, d: 14, c: [92, 86, 76], v: 12, flow: 0.9, ign: 1, burn: 6 },
  { n: 'Seme', k: 1, d: 9, c: [176, 206, 70], v: 22, flow: 0.7, ign: 0.4, burn: 15 },
  { n: 'Voda', k: 2, d: 10, c: [38, 108, 222], v: 10, visc: 1, spread: 5 },
  { n: 'Slana voda', k: 2, d: 11, c: [64, 134, 206], v: 10, visc: 1, spread: 5 },
  { n: 'Olje', k: 2, d: 8, c: [104, 72, 22], v: 8, visc: 1, spread: 4, ign: 0.8, burn: 45 },
  { n: 'Lava', k: 2, d: 30, c: [255, 96, 20], v: 34, visc: 0.2, spread: 2 },
  { n: 'Kislina', k: 2, d: 12, c: [150, 255, 40], v: 24, visc: 1, spread: 4 },
  { n: 'Nitro', k: 2, d: 9, c: [30, 204, 170], v: 14, visc: 1, spread: 4, ign: 1, burn: 6 },
  { n: 'Kri', k: 2, d: 10, c: [164, 10, 22], v: 10, visc: 0.7, spread: 3 },
  { n: 'Para', k: 3, d: -3, c: [196, 208, 228], v: 14 },
  { n: 'Dim', k: 3, d: -2, c: [76, 76, 82], v: 12 },
  { n: 'Plin', k: 3, d: -4, c: [190, 150, 226], v: 16, ign: 0.9, burn: 5 },
  { n: 'Ogenj', k: 3, d: -1, c: [255, 150, 30], v: 0 },
  { n: 'Kamen', k: 4, d: 100, c: [122, 122, 128], v: 14, hard: 0.6 },
  { n: 'Les', k: 4, d: 100, c: [112, 70, 34], v: 8, ign: 0.12, burn: 150, hard: 0.8 },
  { n: 'Deske', k: 4, d: 100, c: [178, 126, 62], v: 8, ign: 0.1, burn: 120, hard: 0.7 },
  { n: 'Listje', k: 4, d: 100, c: [48, 142, 52], v: 26, ign: 0.4, burn: 30 },
  { n: 'Trava', k: 4, d: 100, c: [72, 172, 60], v: 16, ign: 0.4, burn: 25 },
  { n: 'Rastlina', k: 4, d: 100, c: [28, 172, 84], v: 22, ign: 0.45, burn: 25 },
  { n: 'Kovina', k: 4, d: 100, c: [162, 172, 188], v: 8, hard: 0.3 },
  { n: 'Steklo', k: 4, d: 100, c: [172, 228, 238], v: 6, hard: 1.6 },
  { n: 'Led', k: 4, d: 100, c: [158, 216, 246], v: 8, hard: 0.9 },
  { n: 'Zid', k: 4, d: 100, c: [74, 74, 92], v: 4, hard: 0 },
  { n: 'TNT', k: 4, d: 100, c: [208, 52, 52], v: 10, ign: 1, burn: 6 },
  { n: 'Vrvica', k: 4, d: 100, c: [196, 164, 92], v: 10, ign: 0.6, burn: 14 },
  { n: 'Praznina', k: 4, d: 100, c: [26, 0, 40], v: 6, hard: 0 },
  { n: 'Klon', k: 4, d: 100, c: [232, 192, 44], v: 8, hard: 0 }
];

var KIND = new Uint8Array(N), DENS = new Int8Array(N), FLOW = new Float32Array(N), VISC = new Float32Array(N),
  SPREAD = new Uint8Array(N), IGN = new Float32Array(N), BURN = new Uint8Array(N), HARD = new Float32Array(N),
  DISS = new Float32Array(N), STATIC = new Uint8Array(N), CSOL = new Uint8Array(N), BUOY = new Uint8Array(N);
for (var q = 0; q < N; q++) {
  var d0 = T[q];
  KIND[q] = d0.k; DENS[q] = d0.d; FLOW[q] = d0.flow || 0; VISC[q] = d0.visc === undefined ? 1 : d0.visc;
  SPREAD[q] = d0.spread || 0; IGN[q] = d0.ign || 0; BURN[q] = d0.burn || 0; HARD[q] = d0.hard === undefined ? 1 : d0.hard;
  CSOL[q] = (d0.k === K_POW || d0.k === K_SOL) ? 1 : 0;
  BUOY[q] = (d0.k === K_POW && d0.d < 10) ? 1 : 0;
}
CSOL[LEAF] = 0; CSOL[PLANT] = 0; CSOL[FUSE] = 0;
// kar kisline raztapljajo
DISS[DIRT] = 0.3; DISS[GRASS] = 0.6; DISS[PLANT] = 0.8; DISS[LEAF] = 0.8; DISS[WOOD] = 0.25; DISS[PLANK] = 0.25;
DISS[STONE] = 0.08; DISS[SAND] = 0.12; DISS[SALT] = 0.5; DISS[SNOW] = 0.9; DISS[ICE] = 0.3; DISS[METAL] = 0.04;
DISS[COAL] = 0.15; DISS[ASH] = 0.8; DISS[GUNP] = 0.5; DISS[SEED] = 0.8; DISS[TNT] = 0.1; DISS[FUSE] = 0.6;
// brez posodobitve (inertni)
[STONE, WOOD, PLANK, LEAF, METAL, GLASS, WALL, TNT, FUSE].forEach(function (e) { STATIC[e] = 1; });

// ------------------------------------------------------------------ bitja
var HUMAN = 0, ELF = 1, ORC = 2, DWARF = 3, SHEEP = 4, WOLF = 5, FISH = 6, ZOMBIE = 7, TROLL = 8, DEMON = 9;
var TD = [
  { n: 'Človek', hp: 30, sp: 6, h: 4, civ: 1, dmg: 4, life: 26000, sight: 16 },
  { n: 'Vilinec', hp: 24, sp: 5, h: 4, civ: 1, dmg: 3, life: 40000, sight: 18 },
  { n: 'Ork', hp: 44, sp: 6, h: 4, civ: 1, dmg: 6, life: 22000, sight: 18 },
  { n: 'Pritlikavec', hp: 38, sp: 8, h: 3, civ: 1, dmg: 5, life: 34000, sight: 14 },
  { n: 'Ovca', hp: 14, sp: 10, h: 2, civ: 0, dmg: 0, life: 30000, sight: 12 },
  { n: 'Volk', hp: 26, sp: 4, h: 2, civ: 0, dmg: 5, life: 30000, sight: 26 },
  { n: 'Riba', hp: 5, sp: 5, h: 1, civ: 0, dmg: 0, life: 20000, sight: 6, swim: 1 },
  { n: 'Zombi', hp: 36, sp: 9, h: 4, civ: 0, mon: 1, dmg: 5, life: 60000, sight: 22 },
  { n: 'Troll', hp: 90, sp: 8, h: 6, civ: 0, mon: 1, dmg: 10, life: 60000, sight: 20, regen: 1 },
  { n: 'Demon', hp: 52, sp: 4, h: 4, civ: 0, mon: 1, dmg: 7, life: 60000, sight: 26, fire: 1 }
];
var TCOL = [[224, 64, 64], [72, 112, 236], [238, 204, 52], [172, 84, 214], [62, 204, 204], [242, 140, 40], [242, 122, 184], [236, 236, 236]];
var IDLE = 0, WALK = 1, CHASE = 2, FLEE = 3, GOTO = 4;

// ------------------------------------------------------------------ simulacija
function createSim(W, H, seedVal) {
  var NC = W * H;
  var g = new Uint8Array(NC), lf = new Uint8Array(NC), ax = new Uint8Array(NC), mk = new Uint8Array(NC);
  var tag = 0, frame = 0;
  var rs = (seedVal || 123456789) | 0;
  function rnd() { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; }
  function rint(n) { return (rnd() * n) | 0; }

  var S = {
    W: W, H: H, g: g, lf: lf, ax: ax, ents: [], tribes: [], parts: [], bolts: [], pend: [], blasts: [], plumes: [], colQ: [],
    weather: { rain: 0, acid: 0, snow: 0 }, tornados: [], holes: [], quake: null,
    flash: 0, shake: 0, maxEnts: Math.min(900, 260 * Math.max(1, Math.round(W / 130))), count: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], nextTribe: 0, nextId: 1,
    cap: { sheep: 40 * Math.max(1, Math.round(W / 130)), wolf: 8 * Math.max(1, Math.round(W / 130)), fish: 30 * Math.max(1, Math.round(W / 130)) }, rnd: rnd, stats: { born: 0, died: 0, houses: 0, causes: {} }
  };
  Object.defineProperty(S, 'frame', { get: function () { return frame; } });

  function initLife(e) {
    switch (e) {
      case STEAM: return 120 + rint(135);
      case SMOKE: return 80 + rint(120);
      case FIRE: return 20 + rint(30);
      default: return 0;
    }
  }
  function put(i, e) { g[i] = e; lf[i] = initLife(e); ax[i] = 0; }
  function putMk(i, e) { g[i] = e; lf[i] = initLife(e); ax[i] = 0; mk[i] = tag; }
  S.put = put;

  function canEnter(j, d) {
    var t = g[j];
    if (t === 0) return true;
    if (t === FIRE) return ax[j] === 0;
    var k = KIND[t];
    return (k === K_LIQ || k === K_GAS) && DENS[t] < d;
  }
  function canRise(j, d) {
    var t = g[j];
    if (t === 0) return true;
    if (t === FIRE) return false;
    var k = KIND[t];
    return (k === K_LIQ || k === K_GAS) && DENS[t] > d;
  }
  function swap(a, b) {
    var t = g[a]; g[a] = g[b]; g[b] = t;
    t = lf[a]; lf[a] = lf[b]; lf[b] = t;
    t = ax[a]; ax[a] = ax[b]; ax[b] = t;
    mk[a] = tag; mk[b] = tag;
  }

  var NOX = [-1, 0, 1, -1, 1, -1, 0, 1], NOY = [-1, -1, -1, 0, 0, 1, 1, 1];
  function nb(i, x, y) {
    var k = (rnd() * 8) | 0;
    var xx = x + NOX[k], yy = y + NOY[k];
    if (xx < 0 || xx >= W || yy < 0 || yy >= H) return -1;
    return yy * W + xx;
  }

  // ---- premiki
  function powder(i, x, y, e) {
    if (y >= H - 1) return i;
    var d = DENS[e];
    if (e === SNOW && rnd() < 0.55) return i;
    var b = i + W, tb = g[b];
    if (BUOY[e] && y > 0) {
      var ta = g[i - W];
      if (KIND[ta] === K_LIQ && DENS[ta] > d && rnd() < 0.3) { swap(i, i - W); return i - W; }
    }
    if (canEnter(b, d)) {
      if (tb !== 0 && KIND[tb] === K_LIQ && rnd() < 0.4) return i; // počasi tone
      swap(i, b); return b;
    }
    if (rnd() < FLOW[e]) {
      var dir = rnd() < 0.5 ? -1 : 1, x1 = x + dir;
      if (x1 >= 0 && x1 < W && canEnter(b + dir, d) && canEnter(i + dir, d)) { swap(i, b + dir); return b + dir; }
      var x2 = x - dir;
      if (x2 >= 0 && x2 < W && canEnter(b - dir, d) && canEnter(i - dir, d)) { swap(i, b - dir); return b - dir; }
    }
    return i;
  }
  function liquid(i, x, y, e) {
    if (VISC[e] < 1 && rnd() >= VISC[e]) return i;
    var d = DENS[e];
    if (y < H - 1) {
      var b = i + W;
      if (canEnter(b, d)) { swap(i, b); return b; }
      var dir = rnd() < 0.5 ? -1 : 1, x1 = x + dir;
      if (x1 >= 0 && x1 < W && canEnter(b + dir, d)) { swap(i, b + dir); return b + dir; }
      var x2 = x - dir;
      if (x2 >= 0 && x2 < W && canEnter(b - dir, d)) { swap(i, b - dir); return b - dir; }
    }
    var dr = rnd() < 0.5 ? -1 : 1, far = -1, s = SPREAD[e];
    for (var k = 1; k <= s; k++) {
      var xx = x + dr * k;
      if (xx < 0 || xx >= W) break;
      var j = i + dr * k;
      if (canEnter(j, d)) far = j; else break;
    }
    if (far >= 0) { swap(i, far); return far; }
    return i;
  }
  function gasMove(i, x, y, e) {
    var d = DENS[e], r = rnd(), tgt = -1, dx;
    if (y > 0 && r < 0.5) tgt = i - W;
    else if (y > 0 && r < 0.8) { dx = rnd() < 0.5 ? -1 : 1; if (x + dx >= 0 && x + dx < W) tgt = i - W + dx; }
    else { dx = rnd() < 0.5 ? -1 : 1; if (x + dx >= 0 && x + dx < W) tgt = i + dx; }
    if (tgt >= 0 && canRise(tgt, d)) swap(i, tgt);
  }

  // ---- ogenj
  function schedule(x, y, r, delay, opt) { S.pend.push({ x: x, y: y, r: r, t: frame + delay, o: opt || 0 }); }
  function ignite(j, t) {
    var x = j % W, y = (j / W) | 0;
    switch (t) {
      case TNT: schedule(x, y, 6, 1 + rint(4)); g[j] = FIRE; lf[j] = 6; ax[j] = 0; break;
      case NITRO: schedule(x, y, 4, 1 + rint(3)); g[j] = FIRE; lf[j] = 5; ax[j] = 0; break;
      case GUNP: g[j] = FIRE; lf[j] = 6; ax[j] = GUNP; if (rnd() < 0.2) schedule(x, y, 2, 2); break;
      case GAS: g[j] = FIRE; lf[j] = 5; ax[j] = GAS; if (rnd() < 0.12) schedule(x, y, 2, 2); break;
      default: g[j] = FIRE; lf[j] = Math.min(255, BURN[t] + rint((BURN[t] >> 1) + 1)); ax[j] = t;
    }
    mk[j] = tag;
  }
  function burnOut(i, fuel) {
    var r = rnd(), nt = EMPTY;
    switch (fuel) {
      case WOOD: nt = r < 0.2 ? COAL : r < 0.45 ? ASH : (r < 0.6 ? SMOKE : EMPTY); break;
      case PLANK: nt = r < 0.35 ? ASH : (r < 0.5 ? SMOKE : EMPTY); break;
      case LEAF: case GRASS: case PLANT: case SEED: nt = r < 0.35 ? ASH : EMPTY; break;
      case COAL: nt = r < 0.6 ? ASH : EMPTY; break;
      case OIL: nt = r < 0.5 ? SMOKE : EMPTY; break;
      default: nt = r < 0.2 ? SMOKE : EMPTY;
    }
    putMk(i, nt);
    if ((fuel === WOOD || fuel === PLANK) && rnd() < 0.25) queueCollapse(i % W, (i / W) | 0, 7);
  }
  function fireCell(i, x, y) {
    var fuel = ax[i], l = lf[i];
    if (l <= 1) { burnOut(i, fuel); return; }
    lf[i] = l - 1;
    var j = nb(i, x, y);
    if (j >= 0) {
      var t = g[j], p = IGN[t];
      if (p > 0) { if (rnd() < p) ignite(j, t); if (fuel === 0) return; }
      else if (t === WATER || t === SWATER) {
        if (rnd() < 0.6) putMk(j, STEAM);
        putMk(i, rnd() < 0.5 ? STEAM : EMPTY); return;
      } else if (t === ICE) { putMk(j, WATER); }
      else if (t === SNOW) { putMk(j, WATER); }
    }
    if (fuel === 0) {
      if (y > 0 && rnd() < ((y < H - 1 && IGN[g[i + W]] > 0) ? 0.1 : 0.55)) {
        var dx = rnd() < 0.5 ? 0 : (rnd() < 0.5 ? -1 : 1), nx = x + dx;
        if (nx >= 0 && nx < W) {
          var u = i - W + dx;
          if (g[u] === 0) { g[u] = FIRE; lf[u] = l - 2; ax[u] = 0; mk[u] = tag; g[i] = 0; lf[i] = 0; ax[i] = 0; }
        }
      }
    } else if (y > 0 && rnd() < 0.12) {
      var u2 = i - W;
      if (g[u2] === 0) { g[u2] = FIRE; lf[u2] = 12 + rint(18); ax[u2] = 0; mk[u2] = tag; }
    }
  }

  // ---- eksplozije
  function hurtArea(cx, cy, r, dmg, fling) {
    var L = S.ents, R = r * 1.6;
    for (var k = 0; k < L.length; k++) {
      var e = L[k]; if (e.dead) continue;
      var dx = e.x - cx, dy = (e.y - 1) - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < R) {
        var f = 1 - d / R;
        if (fling) {
          var m = Math.max(d, 1);
          e.fvx = (dx / m) * (1 + f * 4); e.fvy = -(1 + f * 3);
        }
        hurt(e, f * dmg, 'blast');
      }
    }
  }
  function blastRing(cx, cy, r, opt, r0, r1) {
    var rr1 = r1 * r1, inner = r0 < 0 ? -1 : r0 * r0, nDeb = 0, ri = Math.ceil(r1);
    var maxDeb = r > 12 ? 70 : 28;
    for (var dy = -ri; dy <= ri; dy++) {
      var y = cy + dy; if (y < 0 || y >= H) continue;
      for (var dx = -ri; dx <= ri; dx++) {
        var x = cx + dx; if (x < 0 || x >= W) continue;
        var d2 = dx * dx + dy * dy; if (d2 > rr1 || d2 <= inner) continue;
        var i = y * W + x, t = g[i];
        if (t === WALL || t === VOID || t === CLONE) continue;
        var d = Math.sqrt(d2) / r;
        if (t === TNT || t === NITRO || t === GUNP) {
          schedule(x, y, t === TNT ? 6 : (t === NITRO ? 4 : 2), 2 + rint(4));
          g[i] = FIRE; lf[i] = 5 + rint(8); ax[i] = 0; mk[i] = tag; continue;
        }
        if (d < 0.55) {
          if (t === EMPTY || KIND[t] === K_GAS || rnd() < HARD[t] + 0.4) {
            if (opt === 1 && d > 0.25 && dy > 0 && rnd() < 0.18) putMk(i, LAVA);
            else if (rnd() < 0.4) { g[i] = FIRE; lf[i] = 6 + rint(14); ax[i] = 0; mk[i] = tag; }
            else putMk(i, EMPTY);
          }
        } else {
          var p = (1 - d) * 1.7 * HARD[t];
          var kk = KIND[t];
          if (kk === K_SOL || kk === K_POW) {
            if (rnd() < p) {
              if (nDeb < maxDeb && (kk === K_POW ? rnd() < 0.3 : rnd() < 0.12)) {
                nDeb++; spawnDebris(x, y, (t === STONE || t === GLASS || t === ICE) ? SAND : t, dx, dy, d);
              }
              putMk(i, EMPTY);
            } else if (IGN[t] > 0 && rnd() < 0.5) ignite(i, t);
          } else if (kk === K_LIQ) {
            if (t === WATER || t === SWATER || t === BLOOD) {
              if (rnd() < p * 1.5) {
                if (nDeb < maxDeb && rnd() < 0.2) { nDeb++; spawnDebris(x, y, t, dx, dy, d); putMk(i, EMPTY); }
                else putMk(i, STEAM);
              }
            } else if (rnd() < p) {
              if (nDeb < maxDeb && rnd() < 0.2) { nDeb++; spawnDebris(x, y, t, dx, dy, d); }
              putMk(i, EMPTY);
            }
          } else if (kk === K_GAS) { if (rnd() < p) putMk(i, EMPTY); }
          else if (t === EMPTY && rnd() < 0.05 * (1 - d)) { g[i] = FIRE; lf[i] = 5 + rint(10); ax[i] = 0; mk[i] = tag; }
        }
      }
    }
  }
  function finishBlast(cx, cy, r, opt) {
    if (opt === 2) { // meteor: lava jedro
      for (var yy = cy - 1; yy <= cy + 2; yy++) for (var xx = cx - 2; xx <= cx + 2; xx++) {
        if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
        var ii = yy * W + xx;
        if (g[ii] === 0 || KIND[g[ii]] === K_GAS) { if (rnd() < 0.6) putMk(ii, rnd() < 0.7 ? LAVA : STONE); }
      }
    }
    if (r >= 8) S.plumes.push({ x: cx, y: cy, t: 0, r: r, o: opt });
    if (r >= 5) queueCollapse(cx, cy, r + 4);
  }
  function explode(cx, cy, r, opt) {
    opt = opt || 0;
    hurtArea(cx, cy, r, r * 7, true);
    S.flash = Math.max(S.flash, Math.min(14, r));
    S.shake = Math.max(S.shake, Math.min(30, r * 1.5));
    if (r <= 5) { blastRing(cx, cy, r, opt, -1, r); finishBlast(cx, cy, r, opt); return; }
    var b = { x: cx, y: cy, r: r, o: opt, cur: 0, sp: Math.max(1.6, r / 13) };
    S.blasts.push(b);
    if (S.blasts.length > 12) { var ob = S.blasts.shift(); blastRing(ob.x, ob.y, ob.r, ob.o, ob.cur <= 0 ? -1 : ob.cur, ob.r); finishBlast(ob.x, ob.y, ob.r, ob.o); }
  }
  function updateBlasts() {
    var B = S.blasts;
    for (var k = B.length - 1; k >= 0; k--) {
      var b = B[k], nr = Math.min(b.r, b.cur + b.sp);
      blastRing(b.x, b.y, b.r, b.o, b.cur <= 0 ? -1 : b.cur, nr);
      b.cur = nr;
      if (nr >= b.r) { B.splice(k, 1); finishBlast(b.x, b.y, b.r, b.o); }
    }
  }
  function updatePlumes() {
    var P = S.plumes;
    for (var k = P.length - 1; k >= 0; k--) {
      var p = P[k]; p.t++;
      var life = 40 + p.r * 3;
      if (p.t > life) { P.splice(k, 1); continue; }
      var rise = Math.min(p.t * 0.5, p.r * 2.2), capR = Math.min(p.r * 0.55, 2 + p.t * 0.15);
      var nuke = p.o === 1, n, xx, yy, i;
      for (n = 0; n < (nuke ? 3 : 1); n++) {
        xx = p.x + rint(3) - 1; yy = Math.round(p.y - rnd() * rise);
        if (xx >= 0 && xx < W && yy >= 0 && yy < H) { i = yy * W + xx; if (g[i] === 0) { if (nuke && rnd() < 0.35) { g[i] = FIRE; lf[i] = 6 + rint(10); ax[i] = 0; mk[i] = tag; } else putMk(i, SMOKE); } }
      }
      for (n = 0; n < (nuke ? 4 : 1); n++) {
        var a = rnd() * 6.2832, rr = capR * (0.6 + rnd() * 0.4);
        xx = Math.round(p.x + Math.cos(a) * rr); yy = Math.round(p.y - rise + Math.sin(a) * rr * 0.55);
        if (xx >= 0 && xx < W && yy >= 0 && yy < H) { i = yy * W + xx; if (g[i] === 0) { if (nuke && rnd() < 0.25) { g[i] = FIRE; lf[i] = 6 + rint(10); ax[i] = 0; mk[i] = tag; } else putMk(i, SMOKE); } }
      }
    }
  }
  function runPending() {
    var P = S.pend, n = 0;
    for (var k = 0; k < P.length;) {
      var p = P[k];
      if (p.t <= frame && n < 24) { P[k] = P[P.length - 1]; P.pop(); explode(p.x, p.y, p.r, p.o); n++; } else k++;
    }
  }

  // ---- podori (nepodprte konstrukcije padejo)
  var STRUCT = new Uint8Array(N);
  [STONE, WOOD, PLANK, METAL, GLASS, ICE, LEAF, PLANT, TNT].forEach(function (e) { STRUCT[e] = 1; });
  var vis = new Int32Array(NC), anch = new Int32Array(NC), qbuf = new Int32Array(NC), visTag = 0;
  function anchorCell(i, x, y) {
    if (y >= H - 1) return true;
    var j, t;
    if (y > 0) { t = g[i - W]; if (t === WALL || t === VOID || t === CLONE || t === GRASS || KIND[t] === K_POW) return true; }
    t = g[i + W]; if (t === WALL || t === VOID || t === CLONE || t === GRASS || KIND[t] === K_POW) return true;
    if (x > 0) { t = g[i - 1]; if (t === WALL || t === VOID || t === CLONE || t === GRASS || KIND[t] === K_POW) return true; }
    if (x < W - 1) { t = g[i + 1]; if (t === WALL || t === VOID || t === CLONE || t === GRASS || KIND[t] === K_POW) return true; }
    return false;
  }
  function collapse(cx, cy, r) {
    var x0 = Math.max(0, cx - r), x1 = Math.min(W - 1, cx + r), y0 = Math.max(0, cy - r), y1 = Math.min(H - 2, cy + r);
    visTag++;
    var budget = 1100 - S.parts.length;
    for (var y = y1; y >= y0; y--) for (var x = x0; x <= x1; x++) {
      var s = y * W + x;
      if (!STRUCT[g[s]] || vis[s] === visTag) continue;
      var head = 0, tail = 0, anchored = anch[s] === visTag;
      qbuf[tail++] = s; vis[s] = visTag;
      while (head < tail && !anchored) {
        var c = qbuf[head++], px = c % W, py = (c / W) | 0;
        if (anchorCell(c, px, py)) { anchored = true; break; }
        if (tail > 650) { anchored = true; break; }
        var nj;
        if (py > 0) { nj = c - W; if (STRUCT[g[nj]]) { if (anch[nj] === visTag) { anchored = true; break; } if (vis[nj] !== visTag) { vis[nj] = visTag; qbuf[tail++] = nj; } } }
        if (py < H - 1) { nj = c + W; if (STRUCT[g[nj]]) { if (anch[nj] === visTag) { anchored = true; break; } if (vis[nj] !== visTag) { vis[nj] = visTag; qbuf[tail++] = nj; } } }
        if (px > 0) { nj = c - 1; if (STRUCT[g[nj]]) { if (anch[nj] === visTag) { anchored = true; break; } if (vis[nj] !== visTag) { vis[nj] = visTag; qbuf[tail++] = nj; } } }
        if (px < W - 1) { nj = c + 1; if (STRUCT[g[nj]]) { if (anch[nj] === visTag) { anchored = true; break; } if (vis[nj] !== visTag) { vis[nj] = visTag; qbuf[tail++] = nj; } } }
      }
      var m;
      if (anchored) { for (m = 0; m < tail; m++) anch[qbuf[m]] = visTag; }
      else if (tail <= budget) {
        budget -= tail;
        for (m = 0; m < tail; m++) {
          var cc = qbuf[m], el = g[cc];
          S.parts.push({ x: (cc % W) + 0.5, y: ((cc / W) | 0) + 0.5, vx: (rnd() - 0.5) * 0.25, vy: 0, el: el, k: 0, life: 400 });
          g[cc] = EMPTY; lf[cc] = 0; ax[cc] = 0; mk[cc] = tag;
        }
        if (tail > 8) S.shake = Math.max(S.shake, Math.min(10, tail / 15));
      }
    }
  }
  function queueCollapse(x, y, r) {
    var Q = S.colQ;
    if (Q.length > 10) return;
    for (var k = 0; k < Q.length; k++) if (Math.abs(Q[k].x - x) < 5 && Math.abs(Q[k].y - y) < 5 && Q[k].r >= r) return;
    Q.push({ x: x, y: y, r: r, t: frame + 6 });
  }
  function updateCollapse() {
    var Q = S.colQ;
    if (Q.length && Q[0].t <= frame && (frame & 3) === 0) { var q = Q.shift(); collapse(q.x, q.y, q.r); }
  }

  // ---- delci (naplavine, meteorji, bombe)
  function spawnDebris(x, y, el, dx, dy, d) {
    if (S.parts.length > 800) return;
    var m = Math.max(Math.sqrt(dx * dx + dy * dy), 0.5), sp = 1.2 + rnd() * 2.6;
    S.parts.push({ x: x, y: y, vx: (dx / m) * sp + (rnd() - 0.5), vy: (dy / m) * sp - 1 - rnd(), el: el, k: 0, life: 220 });
  }
  function updateParts() {
    var P = S.parts;
    for (var k = P.length - 1; k >= 0; k--) {
      var p = P[k];
      var n = Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy))); if (n < 1) n = 1; if (n > 6) n = 6;
      var sx = p.vx / n, sy = p.vy / n, hit = false;
      for (var s = 0; s < n; s++) {
        var nx = p.x + sx, ny = p.y + sy, cx = Math.floor(nx), cy = Math.floor(ny);
        if (cx < 0 || cx >= W) { P.splice(k, 1); p = null; break; }
        if (cy >= H) { hit = true; break; }
        if (cy >= 0) {
          var t = g[cy * W + cx];
          if (t !== 0 && KIND[t] !== K_GAS) {
            if (KIND[t] === K_LIQ && !p.k && KIND[p.el] !== K_LIQ) { p.vy *= 0.92; p.vx *= 0.9; }
            else { hit = true; break; }
          }
        }
        p.x = nx; p.y = ny;
        if (p.k === 1 && cy >= 0 && g[cy * W + cx] === 0 && rnd() < 0.7) { g[cy * W + cx] = FIRE; lf[cy * W + cx] = 8 + rint(12); ax[cy * W + cx] = 0; mk[cy * W + cx] = tag; }
      }
      if (!p) continue;
      if (hit) {
        P.splice(k, 1);
        var lx = Math.floor(p.x), ly = Math.floor(p.y);
        if (p.k === 1) { explode(lx, Math.max(ly, 0), 9, 2); }
        else if (p.k === 2) { explode(lx, Math.max(ly, 0), p.r, p.o); }
        else if (lx >= 0 && lx < W && ly >= 0 && ly < H) {
          var li = ly * W + lx;
          if (g[li] === 0 || KIND[g[li]] === K_GAS) putMk(li, p.el);
          else if (KIND[g[li]] === K_LIQ && KIND[p.el] !== K_LIQ) { var up = li - W; if (ly > 0 && g[up] === 0) putMk(up, p.el); }
        }
        continue;
      }
      p.vy += p.k ? 0.05 : 0.13;
      if (--p.life <= 0) P.splice(k, 1);
    }
  }

  // ---- reakcije in posodobitev celice
  function smother(u) {
    if (u === 0) return false;
    var k = KIND[u];
    return k === K_POW || k === K_LIQ || u === STONE || u === ICE || u === METAL || u === GLASS || u === WALL;
  }
  function growPlant(i, x, y, j) {
    var r = rnd(), tgt = -1, dx;
    if (y > 0 && r < 0.5) tgt = i - W;
    else if (y > 0 && r < 0.75) { dx = rnd() < 0.5 ? -1 : 1; if (x + dx >= 0 && x + dx < W) tgt = i - W + dx; }
    else { dx = rnd() < 0.5 ? -1 : 1; if (x + dx >= 0 && x + dx < W) tgt = i + dx; }
    if (tgt < 0 || g[tgt] !== 0) return;
    var tx = tgt % W, ty = (tgt / W) | 0, c = 0;
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
      var xx = tx + a, yy = ty + b;
      if ((a || b) && xx >= 0 && xx < W && yy >= 0 && yy < H && g[yy * W + xx] === PLANT) c++;
    }
    if (c > 2) return;
    putMk(tgt, PLANT); putMk(j, EMPTY);
  }
  function growTree(x, y) { // y: prva vrstica zraka nad tlemi
    var h = 5 + rint(8);
    for (var k = 0; k < h + 3; k++) {
      var yy = y - k;
      if (yy < 1) return false;
      var t = g[yy * W + x];
      if (t !== 0 && t !== SEED && KIND[t] !== K_GAS && t !== LEAF && t !== PLANT) return false;
    }
    var top = y - h + 1, R = 2 + rint(2) + (h > 9 ? 1 : 0);
    var dy, dx;
    for (dy = -R; dy <= R; dy++) for (dx = -R - 1; dx <= R + 1; dx++) {
      if ((dx * dx) / ((R + 1) * (R + 1)) + (dy * dy) / (R * R) <= 1.0 + rnd() * 0.25) {
        var xx = x + dx, y2 = top - 1 + dy;
        if (xx >= 0 && xx < W && y2 >= 0 && y2 < H) {
          var i = y2 * W + xx, t2 = g[i];
          if (t2 === 0 || KIND[t2] === K_GAS || t2 === SEED || t2 === PLANT) putMk(i, LEAF);
        }
      }
    }
    for (var k2 = 0; k2 < h; k2++) putMk((y - k2) * W + x, WOOD);
    return true;
  }
  S.growTree = growTree;

  function cell(i, x, y) {
    var e = g[i];
    if (e === 0 || STATIC[e] || mk[i] === tag) return;
    var j, t, n, l;
    switch (e) {
      case SAND: case ASH: case COAL: case GUNP: case SNOW:
        powder(i, x, y, e); break;
      case SALT:
        n = powder(i, x, y, e);
        if (n === i) {
          j = nb(i, x, y);
          if (j >= 0) { t = g[j]; if ((t === ICE || t === SNOW) && rnd() < 0.08) { putMk(j, WATER); if (rnd() < 0.5) putMk(i, EMPTY); } }
        }
        break;
      case DIRT:
        n = powder(i, x, y, e);
        if (n === i && y > 0 && g[i - W] === 0 && rnd() < 0.02) {
          j = nb(i, x, y);
          if (j >= 0 && g[j] === GRASS) put(i, GRASS);
        }
        break;
      case SEED:
        n = powder(i, x, y, e);
        if (n !== i) { lf[n] = 0; break; }
        if (y < H - 1) {
          var below = g[i + W];
          if (below === DIRT || below === GRASS) {
            if (rnd() < 0.2 && lf[i] < 255) lf[i]++;
            j = nb(i, x, y);
            if (j >= 0 && g[j] === WATER) lf[i] = Math.min(255, lf[i] + 6);
            if (lf[i] >= 250) { if (growTree(x, y)) return; lf[i] = 200; }
          }
        }
        break;
      case WATER: case SWATER:
        j = nb(i, x, y);
        if (j >= 0) {
          t = g[j];
          if (t === LAVA) { if (rnd() < 0.5) { putMk(j, STONE); putMk(i, STEAM); return; } }
          else if (t === FIRE) { if (rnd() < (ax[j] === 0 ? 0.7 : 0.3)) putMk(j, STEAM); }
          else if (t === SALT && e === WATER) { if (rnd() < 0.04) { putMk(i, SWATER); putMk(j, EMPTY); return; } }
          else if (t === ICE && e === WATER) { if (rnd() < 0.004) { putMk(i, ICE); return; } }
          else if (t === SNOW) { if (rnd() < 0.2) putMk(j, WATER); }
        }
        liquid(i, x, y, e); break;
      case BLOOD:
        if (rnd() < 0.0004) { putMk(i, EMPTY); return; }
        liquid(i, x, y, e); break;
      case OIL: case NITRO:
        liquid(i, x, y, e); break;
      case LAVA:
        j = nb(i, x, y);
        if (j >= 0) {
          t = g[j];
          if (t === WATER || t === SWATER || t === BLOOD) { if (rnd() < 0.5) { putMk(i, STONE); putMk(j, STEAM); return; } }
          else if (t === SNOW) putMk(j, STEAM);
          else if (t === ICE) putMk(j, WATER);
          else if (t === SAND) { if (rnd() < 0.03) putMk(j, GLASS); }
          else if (IGN[t] > 0 && rnd() < Math.min(1, IGN[t] * 4)) ignite(j, t);
        }
        if (y > 0 && rnd() < 0.003 && g[i - W] === 0) { g[i - W] = FIRE; lf[i - W] = 8 + rint(10); ax[i - W] = 0; mk[i - W] = tag; }
        liquid(i, x, y, e); break;
      case ACID:
        j = nb(i, x, y);
        if (j >= 0) {
          t = g[j];
          if (DISS[t] > 0) {
            if (rnd() < DISS[t]) { putMk(j, rnd() < 0.25 ? SMOKE : EMPTY); if (rnd() < 0.3) { putMk(i, EMPTY); return; } }
          } else if (t === WATER && rnd() < 0.04) { putMk(i, WATER); return; }
        }
        liquid(i, x, y, e); break;
      case STEAM:
        l = lf[i];
        if (l === 0 || (y === 0 && rnd() < 0.25)) { putMk(i, rnd() < 0.7 ? WATER : EMPTY); return; }
        lf[i] = l - 1;
        j = nb(i, x, y);
        if (j >= 0) { t = g[j]; if ((t === ICE || t === SNOW) && rnd() < 0.1) { putMk(i, WATER); return; } }
        gasMove(i, x, y, e); break;
      case SMOKE:
        l = lf[i];
        if (l === 0 || (y === 0 && rnd() < 0.3)) { putMk(i, EMPTY); return; }
        lf[i] = l - 1; gasMove(i, x, y, e); break;
      case GAS:
        gasMove(i, x, y, e); break;
      case FIRE:
        fireCell(i, x, y); break;
      case GRASS:
        if (y > 0 && rnd() < 0.004 && smother(g[i - W])) put(i, DIRT);
        break;
      case PLANT:
        j = nb(i, x, y);
        if (j >= 0) {
          t = g[j];
          if (t === WATER) { if (rnd() < 0.12) growPlant(i, x, y, j); }
          else if (t === SWATER || t === SALT || t === ACID || t === LAVA) put(i, EMPTY);
        }
        break;
      case ICE:
        j = nb(i, x, y);
        if (j >= 0) { t = g[j]; if (t === FIRE || t === LAVA || ((t === STEAM || t === SALT) && rnd() < 0.1)) putMk(i, WATER); }
        break;
      case VOID:
        j = nb(i, x, y);
        if (j >= 0) { t = g[j]; if (t !== EMPTY && t !== VOID && t !== WALL && t !== CLONE) put(j, EMPTY); }
        break;
      case CLONE:
        if (ax[i] === 0) {
          for (var a8 = 0; a8 < 8; a8++) {
            var cx8 = x + NOX[a8], cy8 = y + NOY[a8];
            if (cx8 < 0 || cx8 >= W || cy8 < 0 || cy8 >= H) continue;
            t = g[cy8 * W + cx8];
            if (t !== EMPTY && t !== CLONE && t !== WALL && t !== VOID && t !== FIRE) { ax[i] = t; break; }
          }
        } else {
          j = nb(i, x, y);
          if (j >= 0 && g[j] === EMPTY && rnd() < 0.6) putMk(j, ax[i]);
        }
        break;
    }
  }

  // ------------------------------------------------------------------ bitja
  function solidAt(x, y) {
    if (x < 0 || x >= W || y >= H) return true;
    if (y < 0) return false;
    return CSOL[g[y * W + x]] === 1;
  }
  function waterAt(x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    var t = g[y * W + x];
    return t === WATER || t === SWATER;
  }
  function dangerAt(x, y, h) {
    for (var k = 0; k < h; k++) {
      var yy = y - k;
      if (x < 0 || x >= W || yy < 0 || yy >= H) continue;
      var t = g[yy * W + x];
      if (t === LAVA || t === FIRE || t === ACID) return true;
    }
    return false;
  }
  function hostile(a, o) {
    var ta = TD[a.t];
    if (ta.mon) return o.t !== a.t && o.t !== FISH;   // pošasti napadajo vse, razen svoje vrste in rib
    if (!ta.civ) return false;
    if (TD[o.t].mon) return true;
    if (o.t === WOLF) return true;
    if (!TD[o.t].civ) return false;
    if (a.tribe === o.tribe) return false;
    return a.t === ORC || o.t === ORC;
  }
  function tribeFor(type, x) {
    var best = null, bd = 1e9;
    for (var k = 0; k < S.tribes.length; k++) {
      var t = S.tribes[k]; if (t.race !== type) continue;
      var d = Math.abs(t.hx - x);
      if (d < bd) { bd = d; best = t; }
    }
    if (best && bd < 45) return best;
    var nt = { id: S.tribes.length, race: type, color: TCOL[S.nextTribe++ % TCOL.length], hx: x, wood: 0, houses: [], pop: 0 };
    S.tribes.push(nt);
    return nt;
  }
  function addEnt(type, x, y, child) {
    if (S.ents.length >= S.maxEnts) return null;
    var td = TD[type];
    x = x | 0; y = y | 0;
    if (x < 1 || x >= W - 1 || y < 0 || y >= H) return null;
    if (type === FISH) { if (!waterAt(x, y)) return null; }
    else {
      var tries = 0;
      while (tries < 14) {
        var free = true;
        for (var k = 0; k < td.h; k++) if (solidAt(x, y - k)) { free = false; break; }
        if (free) break;
        y--; tries++;
      }
      if (tries >= 14 || y < 1) return null;
    }
    var e = {
      id: S.nextId++, t: type, x: x, y: y, dir: rnd() < 0.5 ? -1 : 1, hp: td.hp, age: child ? 0 : 2000, mode: IDLE, tmr: rint(20),
      cd: 0, mv: 0, fall: 0, drown: 0, burn: 0, dry: 0, energy: type === WOLF ? 80 : 60, tribe: null, goal: null, target: null,
      fvx: 0, fvy: 0, dig: 0, fail: 0, gt: 0, dx: rnd() < 0.5 ? -1 : 1, dy: 0, dead: 0, step: 0
    };
    if (td.civ) e.tribe = tribeFor(type, x);
    S.ents.push(e);
    S.count[type]++;
    S.stats.born++;
    return e;
  }
  S.addEnt = addEnt;

  function bleed(e) {
    if (e.t === FISH) return;
    for (var k = 0; k < 3; k++) {
      var bx = e.x + rint(3) - 1, by = e.y - rint(TD[e.t].h);
      if (bx >= 0 && bx < W && by >= 0 && by < H && g[by * W + bx] === 0) putMk(by * W + bx, BLOOD);
    }
  }
  function die(e, silent, why) {
    if (e.dead) return;
    e.dead = 1; S.stats.died++;
    why = why || 'other'; S.stats.causes[why] = (S.stats.causes[why] || 0) + 1;
    if (!silent && !TD[e.t].mon) bleed(e);
    if (e.infected && !silent && !TD[e.t].mon && e.t !== FISH && rnd() < 0.75) { // okuženi vstanejo kot zombiji
      var z = addEnt(ZOMBIE, e.x, e.y, false); if (z) { z.hp = TD[ZOMBIE].hp * 0.6; S.stats.born--; }
    }
  }
  function hurt(e, d, why) { if (e.dead) return; e.hp -= d; if (e.hp <= 0) die(e, false, why); }
  S.hurt = hurt;
  S.killIn = function (cx, cy, r) {
    var L = S.ents;
    for (var k = 0; k < L.length; k++) {
      var e = L[k], dx = e.x - cx, dy = e.y - cy;
      if (dx * dx + dy * dy <= r * r) die(e, true);
    }
  };

  function env(e, td) {
    var x = e.x, y = e.y, h = td.h, inWater = false, head = false, hot = 0, acid = false, buried = false, k, t;
    for (k = 0; k < h; k++) {
      var yy = y - k;
      if (yy < 0 || yy >= H) continue;
      t = g[yy * W + x];
      if (t === LAVA) hot = 2;
      else if (t === FIRE) { if (hot < 1) hot = 1; }
      else if (t === ACID) acid = true;
      else if (t === WATER || t === SWATER) { inWater = true; if (k === h - 1) head = true; }
      else if (CSOL[t]) buried = true;
    }
    for (var s = -1; s <= 1; s += 2) {
      var xx = x + s;
      if (xx < 0 || xx >= W) continue;
      for (k = 0; k < h; k += 1) {
        var y3 = y - k; if (y3 < 0) continue;
        t = g[y3 * W + xx];
        if (t === FIRE || t === LAVA) { if (hot < 1) hot = 1; }
      }
    }
    if (e.t === FISH) {
      if (inWater) e.dry = Math.max(0, e.dry - 4); else { e.dry += 4; if (e.dry > 240) { die(e, true, 'dry'); return; } }
      if (hot >= 1 || acid) hurt(e, 2, 'burn');
      return;
    }
    if (td.fire) { hot = 0; e.burn = 0; }
    if (hot === 2) { die(e, true, 'lava'); return; }
    if (hot === 1 && e.burn < 200) e.burn = 200;
    if (acid) hurt(e, 2, 'acid');
    if (inWater) {
      e.burn = 0;
      if (head) { e.drown += 3; if (e.drown > 150) { die(e, true, 'drown'); return; } } else e.drown = Math.max(0, e.drown - 3);
    } else e.drown = Math.max(0, e.drown - 3);
    if (buried) {
      var ok = false;
      for (var up = 1; up <= 6 && !ok; up++) {
        var clear = true;
        for (k = 0; k < h; k++) if (solidAt(x, y - up - k)) { clear = false; break; }
        if (clear) { e.y -= up; ok = true; }
      }
      if (!ok) hurt(e, 2, 'buried');
    }
    if (e.burn > 0) {
      e.burn -= 3; hurt(e, 0.6, 'fire');
      var j = nb(e.y * W + e.x, e.x, e.y);
      if (j >= 0 && IGN[g[j]] > 0 && rnd() < 0.3) ignite(j, g[j]);
      if (e.y - h >= 0 && g[(e.y - h) * W + e.x] === 0 && rnd() < 0.5) { var fi = (e.y - h) * W + e.x; g[fi] = FIRE; lf[fi] = 8 + rint(8); ax[fi] = 0; mk[fi] = tag; }
    }
  }
  function fling(e, td) {
    var sx = e.fvx > 0.5 ? 1 : (e.fvx < -0.5 ? -1 : 0), k;
    if (sx) {
      var n = Math.min(2, Math.ceil(Math.abs(e.fvx) / 2));
      for (var s = 0; s < n; s++) {
        var ok = true;
        for (k = 0; k < td.h; k++) if (solidAt(e.x + sx, e.y - k)) { ok = false; break; }
        if (!ok) { e.fvx = 0; break; }
        e.x += sx;
      }
      e.fvx *= 0.88;
      if (Math.abs(e.fvx) <= 0.5) e.fvx = 0;
    }
    if (e.fvy < 0) {
      if (!solidAt(e.x, e.y - td.h)) e.y -= 1; else e.fvy = 0;
      e.fvy += 0.35;
      if (e.fvy >= 0) e.fvy = 0;
      e.fall = 0;
    }
  }
  function physics(e, td) {
    var x = e.x;
    if (e.fvy < 0) return;
    if (td.swim) {
      if (!waterAt(x, e.y) && !solidAt(x, e.y + 1)) e.y++;
      return;
    }
    if (!solidAt(x, e.y + 1)) {
      if (waterAt(x, e.y)) { if ((e.age & 1) === 0) e.y++; e.fall = 0; }
      else {
        e.fall++;
        var st = e.fall > 8 ? 2 : 1;
        for (var s = 0; s < st; s++) { if (!solidAt(x, e.y + 1)) e.y++; else break; }
      }
    } else {
      if (e.fall > 12) hurt(e, (e.fall - 12) * 1.2, 'fall');
      e.fall = 0;
    }
  }
  function tryStep(e, td, dir) {
    var nx = e.x + dir, h = td.h, k;
    if (nx < 1 || nx >= W - 1) return false;
    if (!(e.burn > 0 || e.mode === FLEE) && dangerAt(nx, e.y, h)) return false;
    var free = true;
    for (k = 0; k < h; k++) if (solidAt(nx, e.y - k)) { free = false; break; }
    if (free) {
      if (!solidAt(nx, e.y + 1) && e.mode !== FLEE) {
        var d = 1;
        while (d < 5 && !solidAt(nx, e.y + 1 + d)) d++;
        if (d >= 5) return false;
      }
      e.x = nx; return true;
    }
    for (var up = 1; up <= 2; up++) {
      var ok = true;
      for (k = 0; k < h; k++) if (solidAt(nx, e.y - up - k)) { ok = false; break; }
      if (ok) for (k = 1; k <= up; k++) if (solidAt(e.x, e.y - h + 1 - k)) { ok = false; break; }
      if (ok) { e.x = nx; e.y -= up; return true; }
    }
    if (e.t === DWARF) {
      e.dig++;
      if (e.dig >= 8) {
        e.dig = 0;
        for (k = 0; k < h; k++) {
          var yy = e.y - k;
          if (yy >= 0 && yy < H) {
            var ii = yy * W + nx, tt = g[ii];
            if (CSOL[tt] && tt !== WALL && tt !== VOID && tt !== CLONE) putMk(ii, EMPTY);
          }
        }
      }
      return true;
    }
    return false;
  }
  function evalSpot(x0, yref) {
    if (x0 < 6 || x0 >= W - 6) return null;
    var gs = [], gmin = H, gmax = 0, c, r, x, yy;
    for (c = -4; c <= 4; c++) {
      x = x0 + c; yy = Math.max(1, yref - 10);
      while (yy < H - 1 && !solidAt(x, yy)) yy++;
      gs.push(yy);
      if (yy < gmin) gmin = yy;
      if (yy > gmax) gmax = yy;
    }
    if (gmax - gmin > 3 || gmin < 11) return null;
    var gy = gmin - 1;
    for (c = -4; c <= 4; c++) {
      x = x0 + c;
      for (r = 0; r <= 6; r++) {
        var t = g[(gy - r) * W + x];
        if (CSOL[t] || t === LAVA || t === FIRE || t === ACID || t === WATER || t === SWATER) return null;
      }
      for (yy = gy + 1; yy < gs[c + 4]; yy++) {
        var t2 = g[yy * W + x];
        if (t2 === LAVA || t2 === FIRE || t2 === ACID || t2 === WATER || t2 === SWATER) return null;
      }
      var gt = g[gs[c + 4] * W + x];
      if (gt === ICE || gt === LAVA || gt === WALL) return null;
    }
    for (var k = 0; k < S.tribes.length; k++) {
      var hs = S.tribes[k].houses;
      for (var m = 0; m < hs.length; m++) if (Math.abs(hs[m].x - x0) < 9 && Math.abs(hs[m].y - gy) < 8) return null;
    }
    return { x: x0, y: gy, gs: gs };
  }
  function findSpot(e) {
    var offs = [0];
    for (var o = 5; o <= 45; o += 5) { offs.push(o); offs.push(-o); }
    for (var k = 0; k < offs.length; k++) {
      var sp = evalSpot(e.x + offs[k], e.y);
      if (sp) return sp;
    }
    return null;
  }
  function buildHouse(tr, sp) {
    var x0 = sp.x, gy = sp.y, c, r, yy;
    for (c = -4; c <= 4; c++) for (yy = gy + 1; yy < sp.gs[c + 4]; yy++) putMk(yy * W + x0 + c, DIRT);
    for (c = -3; c <= 3; c++) for (r = 0; r <= 6; r++) {
      var i = (gy - r) * W + x0 + c, wall = (c === -3 || c === 3) && r <= 4, roof = r === 5, peak = r === 6 && c >= -1 && c <= 1;
      if (c === -3 && r <= 3) { if (g[i] === PLANT || g[i] === LEAF) putMk(i, EMPTY); continue; } // vrata
      if (wall || roof || peak) putMk(i, PLANK);
      else if (g[i] === PLANT || g[i] === LEAF) putMk(i, EMPTY);
    }
    for (var k = 0; k < S.ents.length; k++) { // pospravi bitja iz hiše
      var en = S.ents[k];
      if (Math.abs(en.x - x0) <= 3 && en.y >= gy - 6 && en.y <= gy + 1) {
        var nx = en.x < x0 ? x0 - 6 : x0 + 6;
        if (nx > 1 && nx < W - 2) { en.x = nx; en.mode = IDLE; en.goal = null; }
      }
    }
    tr.houses.push({ x: x0, y: gy });
    S.stats.houses++;
  }
  function chopTree(x, y) {
    var q = [], seen = {}, cnt = 0, wood = 0, k, dx, dy;
    for (dy = -4; dy <= 4 && !q.length; dy++) for (dx = -1; dx <= 1; dx++) {
      var xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < W && yy >= 0 && yy < H && g[yy * W + xx] === WOOD) { q.push(yy * W + xx); break; }
    }
    if (!q.length) return 0;
    seen[q[0]] = 1;
    var baseX = q[0] % W, baseY = ((q[0] / W) | 0);
    for (k = 0; k < q.length && cnt < 160; k++) {
      var i = q[k], cx = i % W, cy = (i / W) | 0;
      if (g[i] === WOOD) wood++;
      putMk(i, EMPTY); cnt++;
      for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
        var nx = cx + dx, ny = cy + dy;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        var ni = ny * W + nx;
        if (!seen[ni] && (g[ni] === WOOD || g[ni] === LEAF)) { seen[ni] = 1; q.push(ni); }
      }
    }
    for (var s = 0; s < 4; s++) {
      var sx = baseX + rint(5) - 2, sy = baseY + 1;
      if (sx >= 0 && sx < W && sy < H && g[sy * W + sx] === 0 && rnd() < 0.5) putMk(sy * W + sx, SEED);
    }
    return Math.max(1, Math.round(wood / 3));
  }
  function findTree(e) {
    var best = null, bd = 1e9;
    for (var dx = -32; dx <= 32; dx++) {
      var x = e.x + dx; if (x < 1 || x >= W - 1) continue;
      var ad = Math.abs(dx); if (ad >= bd) continue;
      for (var y = Math.max(0, e.y - 14); y <= Math.min(H - 1, e.y + 6); y++) {
        if (g[y * W + x] === WOOD) { best = { x: x, y: y, act: 'chop' }; bd = ad; break; }
      }
    }
    return best;
  }
  function popCap(e) {
    if (e.t === DWARF) return 8;
    return 4 + e.tribe.houses.length * 4;
  }
  function think(e, td) {
    e.tmr = 18 + rint(30);
    var L = S.ents, ex = e.x, ey = e.y, foe = null, fd = 1e9, mate = null, k;
    for (k = 0; k < L.length; k++) {
      var o = L[k]; if (o === e || o.dead) continue;
      var dx = o.x - ex, dy = o.y - ey, ad = dx < 0 ? -dx : dx;
      if (ad > td.sight || Math.abs(dy) > 12) continue;
      var d = ad + Math.abs(dy) * 0.5;
      if (e.t === WOLF) { if ((o.t === SHEEP || (TD[o.t].civ && e.energy < 35)) && d < fd) { fd = d; foe = o; } }
      else if (td.mon) { if (hostile(e, o) && d < fd) { fd = d; foe = o; } }
      else if (e.t === SHEEP) { if ((o.t === WOLF || o.t === ORC || TD[o.t].mon) && d < fd) { fd = d; foe = o; } }
      else if (td.civ) {
        if (hostile(e, o)) { if (d < fd && (o.t !== WOLF || (d < 6 && o.mode === CHASE))) { fd = d; foe = o; } }
        else if (o.t === e.t && o.tribe === e.tribe && d < 12) mate = o;
      }
    }
    var onGround = solidAt(ex, ey + 1);
    if (e.t === SHEEP) {
      if (foe) { e.mode = FLEE; e.dir = foe.x >= ex ? -1 : 1; e.tmr = 14; return; }
      if (onGround && g[(ey + 1) * W + ex] === GRASS && e.energy < 130 && rnd() < 0.6) {
        put((ey + 1) * W + ex, DIRT); e.energy += 35; e.mode = IDLE; e.tmr = 40; return;
      }
      if (e.energy >= 100 && S.count[SHEEP] < S.cap.sheep && rnd() < 0.5) { addEnt(SHEEP, ex + e.dir, ey, true); e.energy -= 45; }
      if (rnd() < 0.6) { e.mode = WALK; if (rnd() < 0.3) e.dir = -e.dir; } else e.mode = IDLE;
      return;
    }
    if (e.t === WOLF) {
      if (foe) { e.mode = CHASE; e.target = foe; e.dir = foe.x >= ex ? 1 : -1; e.tmr = 12; return; }
      if (e.energy >= 110 && S.count[WOLF] < S.cap.wolf && rnd() < 0.5) { addEnt(WOLF, ex + e.dir, ey, true); e.energy -= 50; }
      if (rnd() < 0.7) { e.mode = WALK; if (rnd() < 0.3) e.dir = -e.dir; } else e.mode = IDLE;
      return;
    }
    if (td.mon) {
      if (foe) { e.mode = CHASE; e.target = foe; e.dir = foe.x >= ex ? 1 : -1; e.tmr = 12; return; }
      if (rnd() < 0.7) { e.mode = WALK; if (rnd() < 0.3) e.dir = -e.dir; } else e.mode = IDLE;
      return;
    }
    if (e.t === FISH) {
      if (rnd() < 0.5) e.dx = rnd() < 0.7 ? e.dx : -e.dx;
      e.dy = rnd() < 0.55 ? 0 : (rnd() < 0.5 ? -1 : 1);
      if (rnd() < 0.03 && S.count[FISH] < S.cap.fish) addEnt(FISH, ex + e.dx, ey, true);
      return;
    }
    // civilizirana bitja
    if (e.mode === GOTO && !foe) { return; }
    if (foe) {
      if (e.hp < td.hp * 0.35 && fd < 10) { e.mode = FLEE; e.dir = foe.x >= ex ? -1 : 1; e.tmr = 18; return; }
      e.mode = CHASE; e.target = foe; e.dir = foe.x >= ex ? 1 : -1; e.tmr = 12; return;
    }
    var tr = e.tribe;
    if (e.t === ORC) {
      var gb = null, gd = 1e9;
      for (k = 0; k < L.length; k++) {
        var o2 = L[k]; if (o2.dead || o2 === e || !TD[o2.t].civ || o2.tribe === tr) continue;
        var dd = Math.abs(o2.x - ex); if (dd < gd) { gd = dd; gb = o2; }
      }
      if (gb && rnd() < 0.8) { e.mode = WALK; e.dir = gb.x >= ex ? 1 : -1; e.goalChase = 1; return; }
    }
    if (mate && e.age > 1500 && tr.pop < popCap(e) && S.ents.length < S.maxEnts - 4 && rnd() < 0.1) {
      addEnt(e.t, ex + e.dir, ey, true); tr.pop++;
    }
    if (e.t === ELF && onGround && rnd() < 0.3) {
      var gt = g[(ey + 1) * W + ex];
      if ((gt === GRASS || gt === DIRT) && g[ey * W + ex] === 0) putMk(ey * W + ex, SEED);
    }
    if (e.t !== DWARF) {
      if (tr.wood >= 5 && tr.houses.length < 8 && rnd() < 0.6) {
        var sp = findSpot(e);
        if (sp) { e.goal = { x: sp.x, y: sp.y, act: 'build' }; e.mode = GOTO; e.gt = 0; e.fail = 0; return; }
      }
      if (tr.wood < 5 && rnd() < 0.7) {
        var trg = findTree(e);
        if (trg) { e.goal = trg; e.mode = GOTO; e.gt = 0; e.fail = 0; return; }
      }
    }
    if (rnd() < 0.65) { e.mode = WALK; if (rnd() < 0.35) e.dir = -e.dir; } else e.mode = IDLE;
  }
  function attack(e, td) {
    var o = e.target;
    if (!o || o.dead) { e.mode = IDLE; e.target = null; return; }
    var dx = o.x - e.x, dy = o.y - e.y;
    if (Math.abs(dx) <= 2 && Math.abs(dy) <= 3 && e.cd <= 0) {
      var dmg = td.dmg * (0.7 + rnd() * 0.6);
      if (rnd() < 0.1) dmg *= 1.8; // kritični zadetek
      if (e.t === ZOMBIE && !TD[o.t].mon && o.t !== FISH) o.infected = 1;
      hurt(o, dmg, 'fight');
      e.cd = e.t === TROLL ? 46 : 30;
      if (!o.dead) {
        if (e.t === DEMON) o.burn = Math.max(o.burn || 0, 110);
        o.fvx = (dx >= 0 ? 1 : -1) * (e.t === TROLL ? 3.4 : 1.6); o.fvy = e.t === TROLL ? -1.4 : -0.8;
        if (rnd() < 0.5 && o.t !== FISH) { var bx = o.x, by = o.y - 1; if (bx >= 0 && bx < W && by >= 0 && g[by * W + bx] === 0) putMk(by * W + bx, BLOOD); }
        if (TD[o.t].civ || TD[o.t].mon) { o.target = e; o.mode = CHASE; o.tmr = 20; }
        else if (o.t === SHEEP) { o.mode = FLEE; o.dir = dx >= 0 ? 1 : -1; o.tmr = 30; }
        else if (o.t === WOLF) { o.target = e; o.mode = CHASE; o.tmr = 20; }
      } else if (e.t === WOLF) e.energy += 50;
    }
  }
  function act(e, td) {
    if (e.t === FISH) {
      if ((e.age % td.sp) !== 0) return;
      var nx = e.x + e.dx, ny = e.y + e.dy;
      if (waterAt(nx, ny) && nx > 0 && nx < W - 1) { e.x = nx; e.y = ny; }
      else { e.dx = -e.dx; e.dy = rnd() < 0.5 ? 0 : (rnd() < 0.5 ? -1 : 1); }
      return;
    }
    if (e.mode === CHASE) attack(e, td);
    var sp = td.sp;
    if (waterAt(e.x, e.y)) sp *= 2;
    if (e.mode === FLEE || e.mode === CHASE) sp = Math.max(2, (sp * 0.7) | 0);
    if (e.burn > 0) sp = Math.max(2, (sp * 0.6) | 0);
    if (e.hp < td.hp * 0.4) sp = Math.ceil(sp * 1.45); // ranjenec šepa
    if (++e.mv < sp) return;
    e.mv = 0;
    switch (e.mode) {
      case IDLE: return;
      case WALK:
        if (!tryStep(e, td, e.dir)) { e.dir = -e.dir; if (rnd() < 0.4) e.mode = IDLE; }
        return;
      case FLEE:
        if (!tryStep(e, td, e.dir)) e.dir = -e.dir;
        return;
      case CHASE: {
        var o = e.target;
        if (!o || o.dead) { e.mode = IDLE; e.target = null; return; }
        var dx = o.x - e.x;
        if (Math.abs(dx) > 1) {
          e.dir = dx > 0 ? 1 : -1;
          if (!tryStep(e, td, e.dir)) { if (++e.fail > 6) { e.mode = IDLE; e.fail = 0; e.target = null; } } else e.fail = 0;
        } else e.dir = dx >= 0 ? 1 : -1;
        return;
      }
      case GOTO: {
        var gl = e.goal;
        if (!gl) { e.mode = IDLE; return; }
        var gx = gl.x - e.x;
        var tol = gl.act === 'build' ? 6 : 1;
        if (Math.abs(gx) <= tol && Math.abs(gl.y - e.y) <= 7) {
          if (gl.act === 'chop') e.tribe.wood += chopTree(gl.x, gl.y);
          else if (gl.act === 'build') { var sp2 = e.tribe.wood >= 5 ? evalSpot(gl.x, e.y) : null; if (sp2) { buildHouse(e.tribe, sp2); e.tribe.wood -= 5; } }
          e.mode = IDLE; e.goal = null; e.tmr = 40; return;
        }
        e.dir = gx > 0 ? 1 : -1;
        if (!tryStep(e, td, e.dir)) { if (++e.fail > 5) { e.mode = IDLE; e.goal = null; e.fail = 0; } } else e.fail = 0;
        if (++e.gt > 500) { e.mode = IDLE; e.goal = null; }
        return;
      }
    }
  }
  function stepEnt(e) {
    var td = TD[e.t];
    e.age++;
    if (e.age > td.life) { die(e, true, 'age'); return; }
    if (e.cd > 0) e.cd--;
    if (((e.age + e.id) & 3) === 0) { env(e, td); if (e.dead) return; }
    if (e.fvx || e.fvy) fling(e, td);
    physics(e, td);
    if (e.dead) return;
    if ((e.t === SHEEP || e.t === WOLF) && (e.age + e.id) % (e.t === SHEEP ? 90 : 55) === 0) {
      e.energy -= 1; if (e.energy <= 0) hurt(e, 2, 'hunger');
    }
    var ph = (e.age + e.id) | 0;
    if (e.hp < td.hp) { // okrevanje: počitek celi rane, troll se regenerira hitro
      if (td.regen ? (ph % 40) === 0 : (e.mode !== CHASE && !td.mon && (ph % 180) === 0)) e.hp = Math.min(td.hp, e.hp + 1);
      if (!td.mon && e.t !== FISH && e.hp < td.hp * 0.35 && (ph % 50) === 0) { var by0 = e.y - rint(td.h), bx0 = e.x; if (by0 >= 0 && g[by0 * W + bx0] === 0) putMk(by0 * W + bx0, BLOOD); }
    }
    if (e.infected && (ph % 45) === 0) { hurt(e, 1, 'infection'); if (e.dead) return; }
    if (e.t === ZOMBIE && (ph % 64) === 0) { hurt(e, 0.5, 'rot'); if (e.dead) return; }
    if (e.t === DEMON && rnd() < 0.003) { var fi2 = e.y * W + e.x; if (g[fi2] === 0) { g[fi2] = FIRE; lf[fi2] = 10 + rint(10); ax[fi2] = 0; mk[fi2] = tag; } }
    if (--e.tmr <= 0) think(e, td);
    act(e, td);
  }
  function stepEnts() {
    var L = S.ents;
    var w = S.win;
    for (var k = L.length - 1; k >= 0; k--) {
      var e = L[k];
      if (e.dead) { L.splice(k, 1); continue; }
      if (w && ((k + frame) & 3) !== 0 && S.far(e)) continue;
      stepEnt(e);
    }
  }
  function recount() {
    var c = S.count, k;
    for (k = 0; k < c.length; k++) c[k] = 0;
    for (k = 0; k < S.tribes.length; k++) S.tribes[k].pop = 0;
    for (k = 0; k < S.ents.length; k++) {
      var e = S.ents[k]; if (e.dead) continue;
      c[e.t]++;
      if (e.tribe) e.tribe.pop++;
    }
    for (k = 0; k < S.tribes.length; k++) {
      var hs = S.tribes[k].houses;
      for (var m = hs.length - 1; m >= 0; m--) {
        var t = g[(hs[m].y - 5) * W + hs[m].x];
        if (t !== PLANK) hs.splice(m, 1);
      }
    }
  }
  S.recount = recount;

  // ------------------------------------------------------------------ nesreče
  S.lightning = function (x) {
    var y = 0, cx = Math.max(1, Math.min(W - 2, x | 0)), pts = [];
    while (y < H) {
      pts.push([cx, y]);
      var t = g[y * W + cx];
      if (t !== EMPTY && KIND[t] !== K_GAS) break;
      y++; cx += rint(3) - 1; cx = Math.max(1, Math.min(W - 2, cx));
    }
    if (y >= H) y = H - 1;
    S.bolts.push({ pts: pts, ttl: 9 });
    for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) {
      var xx = cx + dx, yy = y + dy;
      if (xx < 0 || xx >= W || yy < 0 || yy >= H || dx * dx + dy * dy > 10) continue;
      var i = yy * W + xx, tt = g[i];
      if (tt === SAND && rnd() < 0.8) putMk(i, GLASS);
      else if (IGN[tt] > 0 && rnd() < 0.8) ignite(i, tt);
      else if (tt === 0 && rnd() < 0.15) { g[i] = FIRE; lf[i] = 6 + rint(10); ax[i] = 0; mk[i] = tag; }
    }
    schedule(cx, y, 2, 0);
    hurtArea(cx, y, 3, 60, true);
    S.flash = 10;
  };
  S.meteor = function (x) {
    S.parts.push({ x: x, y: -2, vx: (rnd() - 0.5) * 1.6, vy: 2.4, el: STONE, k: 1, life: 600 });
  };
  S.bomb = function (x, r, opt) {
    S.parts.push({ x: x, y: -1, vx: 0, vy: 1.8, el: TNT, k: 2, r: r, o: opt || 0, life: 800 });
  };
  S.tornado = function (x) { S.tornados.push({ x: x, t: 700, dir: rnd() < 0.5 ? -1 : 1 }); };
  S.blackhole = function (x, y) { S.holes.push({ x: x, y: y, t: 420 }); };
  S.earthquake = function (x) { S.quake = { t: 220, x: x, d: 0 }; };
  function surfaceY(x) {
    for (var y = 0; y < H; y++) { var t = g[y * W + x]; if (t !== EMPTY && KIND[t] !== K_GAS) return y; }
    return H - 1;
  }
  function updateDisasters() {
    var k, a, b;
    // tornado
    for (k = S.tornados.length - 1; k >= 0; k--) {
      var tn = S.tornados[k];
      if (--tn.t <= 0) { S.tornados.splice(k, 1); continue; }
      if (rnd() < 0.02) tn.dir = -tn.dir;
      tn.x += tn.dir * 0.25;
      if (tn.x < 4) { tn.x = 4; tn.dir = 1; } if (tn.x > W - 5) { tn.x = W - 5; tn.dir = -1; }
      var sx = Math.round(tn.x), sy = surfaceY(Math.max(0, Math.min(W - 1, sx)));
      tn.y = sy;
      for (a = 0; a < 60; a++) {
        var hh = rnd() * 40, rad = 2 + hh * 0.18;
        var px = Math.round(sx + (rnd() * 2 - 1) * rad), py = Math.round(sy - hh + rnd() * 5 - 2);
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        var pi = py * W + px, t = g[pi], kk = KIND[t];
        if (t === EMPTY || t === WALL || t === VOID || t === CLONE) continue;
        var weak = t === LEAF || t === PLANT || t === GRASS || t === PLANK || t === WOOD;
        if (kk === K_POW || kk === K_LIQ || (weak && rnd() < 0.5)) {
          if (kk === K_GAS) continue;
          putMk(pi, EMPTY);
          if (S.parts.length < 500) S.parts.push({ x: px, y: py, vx: (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 2), vy: -1.5 - rnd() * 2.5, el: t, k: 0, life: 200 });
        }
      }
      for (a = 0; a < S.ents.length; a++) {
        var en = S.ents[a];
        if (Math.abs(en.x - sx) < 5 && en.y > sy - 45 && en.y < sy + 5) { en.fvy = -2; en.fvx = (rnd() < 0.5 ? -1 : 1) * 3; hurt(en, 0.4, 'tornado'); }
      }
    }
    // črna luknja
    for (k = S.holes.length - 1; k >= 0; k--) {
      var bh = S.holes[k];
      if (--bh.t <= 0) { S.holes.splice(k, 1); continue; }
      var R = 22;
      for (a = 0; a < 140; a++) {
        var ang = rnd() * 6.2832, rr = 2 + rnd() * R;
        var qx = Math.round(bh.x + Math.cos(ang) * rr), qy = Math.round(bh.y + Math.sin(ang) * rr);
        if (qx < 0 || qx >= W || qy < 0 || qy >= H) continue;
        var qi = qy * W + qx, qt = g[qi];
        if (qt === EMPTY || qt === WALL || qt === VOID || qt === CLONE) continue;
        var ddx = bh.x - qx, ddy = bh.y - qy, dist = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dist < 3.5) { putMk(qi, EMPTY); continue; }
        if (KIND[qt] === K_SOL && rnd() < 0.8) continue;
        var tx = qx + Math.sign(ddx), ty = qy + Math.sign(ddy);
        if (tx < 0 || tx >= W || ty < 0 || ty >= H) continue;
        var ti = ty * W + tx;
        if (g[ti] === EMPTY || KIND[g[ti]] === K_GAS) { put(ti, qt); lf[ti] = lf[qi]; mk[ti] = tag; putMk(qi, EMPTY); }
      }
      for (a = 0; a < S.ents.length; a++) {
        var eh = S.ents[a], ex = bh.x - eh.x, ey = bh.y - eh.y, ed = Math.sqrt(ex * ex + ey * ey);
        if (ed < R) {
          if (ed < 3) die(eh, true, 'hole');
          else if (!solidAt(eh.x + Math.sign(ex), eh.y)) { eh.x += Math.sign(ex); if (ey < -1 && !solidAt(eh.x, eh.y - 2)) eh.y--; }
        }
      }
    }
    // potres
    if (S.quake) {
      var q = S.quake;
      q.t--;
      S.shake = Math.max(S.shake, 8);
      if (q.t > 120) {
        q.d += 0.5;
        var cx0 = Math.round(q.x + (rnd() - 0.5) * 6), cy0 = surfaceY(Math.max(0, Math.min(W - 1, Math.round(q.x)))) + Math.round(q.d);
        for (a = -1; a <= 1; a++) {
          var cxx = Math.round(cx0 + a + (rnd() * 3 - 1)), cyy = cy0;
          if (cxx >= 0 && cxx < W && cyy >= 0 && cyy < H) { var ci = cyy * W + cxx; if (g[ci] !== WALL && g[ci] !== VOID && g[ci] !== CLONE) putMk(ci, EMPTY); }
        }
      }
      for (a = 0; a < 70; a++) {
        var rx = Math.max(0, Math.min(W - 1, Math.round(q.x + (rnd() - 0.5) * 70))), ry = surfaceY(rx) + rint(18);
        if (ry >= H) continue;
        var ri = ry * W + rx, rt = g[ri];
        if (rt === GRASS || rt === DIRT) { if (rnd() < 0.5) put(ri, DIRT); }
        else if (rt === STONE && rnd() < 0.3) put(ri, SAND);
        else if ((rt === ICE || rt === GLASS || rt === PLANK) && rnd() < 0.4) putMk(ri, EMPTY);
        if (rnd() < 0.2 && ry + 1 < H && KIND[rt] === K_SOL && rt !== WALL && g[ri + W] === EMPTY) { /* razpoka */ putMk(ri + W, EMPTY); }
      }
      for (a = 0; a < S.ents.length; a++) { var qe = S.ents[a]; if (rnd() < 0.01) { qe.fvy = -1; hurt(qe, 1); } }
      if (q.t <= 0) S.quake = null;
    }
    // vreme
    var w = S.weather;
    if (w.rain || w.acid || w.snow) {
      for (a = 0; a < 3; a++) {
        var wx = rint(W), wi = wx;
        if (g[wi] === 0) {
          if (w.rain) put(wi, WATER); else if (w.acid) put(wi, ACID); else put(wi, SNOW);
          mk[wi] = tag;
        }
      }
      if (w.rain && w.rain > 1) for (a = 0; a < 3; a++) { var wx2 = rint(W); if (g[wx2] === 0) put(wx2, WATER); }
    }
    for (b = S.bolts.length - 1; b >= 0; b--) if (--S.bolts[b].ttl <= 0) S.bolts.splice(b, 1);
    if (S.flash > 0) S.flash--;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - 1);
  }

  // ------------------------------------------------------------------ korak
  // aktivno okno: znotraj teče simulacija v celoti, zunaj le vsak 4. okvir (po trakovih)
  var STRIP = 32, rngIn = [], rngOut = [];
  S.win = null;
  S.setWindow = function (x0, y0, x1, y1) { S.win = { x0: x0, y0: y0, x1: x1, y1: y1 }; };
  function buildRanges() {
    rngIn.length = 0; rngOut.length = 0;
    var w = S.win;
    if (!w) { rngIn.push(0, W); return; }
    var ns = Math.ceil(W / STRIP), s, a = -1, b = -1;
    for (s = 0; s < ns; s++) {
      var sx0 = s * STRIP, sx1 = Math.min(W, sx0 + STRIP), rot = ((s + frame) & 3) === 0;
      var actIn = rot || (sx1 > w.x0 && sx0 < w.x1);
      if (actIn) { if (a < 0) a = sx0; } else if (a >= 0) { rngIn.push(a, sx0); a = -1; }
      if (rot) { if (b < 0) b = sx0; } else if (b >= 0) { rngOut.push(b, sx0); b = -1; }
    }
    if (a >= 0) rngIn.push(a, W);
    if (b >= 0) rngOut.push(b, W);
  }
  S.far = function (e) { var w = S.win; return !!w && (e.x < w.x0 - 12 || e.x >= w.x1 + 12 || e.y < w.y0 - 12 || e.y >= w.y1 + 12); };
  S.step = function () {
    frame++;
    tag = (tag % 255) + 1;
    runPending();
    updateBlasts();
    updateParts();
    updatePlumes();
    updateCollapse();
    updateDisasters();
    var odd = (frame & 1) === 1, x, row, r, rg, wy0 = 0, wy1 = H, w = S.win;
    if (w) { wy0 = w.y0; wy1 = w.y1; }
    buildRanges();
    for (var y = H - 1; y >= 0; y--) {
      row = y * W;
      rg = (y >= wy0 && y < wy1) ? rngIn : rngOut;
      if (odd) { for (r = 0; r < rg.length; r += 2) { var xe = rg[r + 1]; for (x = rg[r]; x < xe; x++) { if (g[row + x]) cell(row + x, x, y); } } }
      else { for (r = rg.length - 2; r >= 0; r -= 2) { var xs = rg[r]; for (x = rg[r + 1] - 1; x >= xs; x--) { if (g[row + x]) cell(row + x, x, y); } } }
    }
    stepEnts();
    if ((frame % 60) === 0) recount();
  };

  // ------------------------------------------------------------------ orodja
  S.paint = function (cx, cy, r, e, prob) {
    var r2 = r * r + 0.5;
    for (var dy = -r; dy <= r; dy++) {
      var y = cy + dy; if (y < 0 || y >= H) continue;
      for (var dx = -r; dx <= r; dx++) {
        var x = cx + dx; if (x < 0 || x >= W || dx * dx + dy * dy > r2) continue;
        var i = y * W + x;
        if (e === 0) { g[i] = 0; lf[i] = 0; ax[i] = 0; }
        else if (g[i] === 0 || (KIND[g[i]] === K_GAS && KIND[e] !== K_GAS && g[i] !== FIRE)) { if (prob >= 1 || rnd() < prob) { put(i, e); mk[i] = tag; } }
      }
    }
  };
  S.clear = function () {
    g.fill(0); lf.fill(0); ax.fill(0); mk.fill(0);
    S.ents.length = 0; S.tribes.length = 0; S.parts.length = 0; S.bolts.length = 0; S.pend.length = 0; S.blasts.length = 0; S.plumes.length = 0; S.colQ.length = 0;
    S.tornados.length = 0; S.holes.length = 0; S.quake = null; S.nextTribe = 0;
    S.weather.rain = S.weather.acid = S.weather.snow = 0;
    for (var k = 0; k < S.count.length; k++) S.count[k] = 0;
  };
  S.spawn = function (type, x, y) {
    x = x | 0; y = Math.max(0, y | 0);
    if (x < 1 || x >= W - 1 || y >= H) return null;
    if (type === FISH) {
      var yy = y;
      while (yy < H && !waterAt(x, yy) && !CSOL[g[yy * W + x]]) yy++;
      if (yy >= H || !waterAt(x, yy)) return null;
      return addEnt(type, x, yy + rint(3), false);
    }
    var yy2 = y;
    while (yy2 < H - 1 && !solidAt(x, yy2 + 1) && !waterAt(x, yy2 + 1)) yy2++;
    if (yy2 >= H - 1) return null;
    return addEnt(type, x, yy2, false);
  };
  S.set = function (x, y, e) { if (x >= 0 && x < W && y >= 0 && y < H) put(y * W + x, e); };
  S.get = function (x, y) { return (x >= 0 && x < W && y >= 0 && y < H) ? g[y * W + x] : WALL; };
  S.explode = function (x, y, r, o) { explode(x | 0, y | 0, r, o || 0); };
  S.initLife = initLife;
  S.surfaceY = surfaceY;

  // ------------------------------------------------------------------ generator sveta (9 map)
  var MAPS = [
    { id: 'islands', n: 'Otoki', ic: '🏝️' }, { id: 'plains', n: 'Ravnica', ic: '🌾' }, { id: 'mountains', n: 'Gore', ic: '🏔️' },
    { id: 'desert', n: 'Puščava', ic: '🏜️' }, { id: 'ice', n: 'Led', ic: '🧊' }, { id: 'volcano', n: 'Vulkan', ic: '🌋' },
    { id: 'jungle', n: 'Džungla', ic: '🌴' }, { id: 'caves', n: 'Jame', ic: '🕳️' }, { id: 'sandbox', n: 'Peskovnik', ic: '📦' }
  ];
  S.MAPS = MAPS;
  S.generate = function (sd, map) {
    if (sd) rs = sd | 0;
    map = map || 'islands';
    S.clear();
    var nv = [], i;
    for (i = 0; i < 80; i++) nv.push(rnd());
    function vn(x) { var xi = Math.floor(x), f = x - xi, a = nv[xi & 63], b = nv[(xi + 1) & 63], t = f * f * (3 - 2 * f); return a + (b - a) * t; }
    function fn(x) { return 0.5 * vn(x * 0.03) + 0.25 * vn(x * 0.07 + 10) + 0.15 * vn(x * 0.15 + 20) + 0.1 * vn(x * 0.3 + 30); }
    function sstep(a, b, v) { var t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }
    function gauss(x, c, w) { var d = (x - c) / w; return Math.exp(-d * d); }
    var ground = [], x, y, n, a, b, bx, by, SEA = 0, mat, lavaDeep = true;
    var P = { tree: 0.2, gap: 4, treeOn: GRASS, sheep: 6, wolf: 2, fish: 12, dwarf: 0, ores: 14 };
    var cfg = {};
    var M = Math.max(1, Math.round(W / 130)), SEGW = W / M;
    function segPos(k, f) { return SEGW * k + SEGW * f; }
    var hx = function (v) { return Math.max(8, Math.min(H - 6, Math.round(H * v))); };
    switch (map) {
      case 'plains': {
        SEA = Math.floor(H * 0.655);
        var rv = [];
        for (i = 0; i < M; i++) { rv.push(segPos(i, 0.15 + rnd() * 0.2)); rv.push(segPos(i, 0.55 + rnd() * 0.3)); }
        for (x = 0; x < W; x++) {
          var dip = 0;
          for (i = 0; i < rv.length; i++) dip += 0.085 * gauss(x, rv[i], 4.5 + (i & 1));
          ground.push(hx(0.62 + 0.035 * (fn(x) - 0.5) * 2 + dip));
        }
        mat = function (x, y, yG, d) { if (yG > SEA - 2) return d < 3 ? SAND : (d < 6 ? DIRT : STONE); return d === 0 ? GRASS : (d <= 4 ? DIRT : STONE); };
        P.tree = 0.34; P.gap = 3; P.sheep = 10; P.wolf = 2; P.fish = 10;
        break;
      }
      case 'mountains': {
        SEA = Math.floor(H * 0.71);
        var pk2 = [];
        for (i = 0; i < M; i++) { pk2.push(segPos(i, 0.15 + rnd() * 0.15)); pk2.push(segPos(i, 0.45 + rnd() * 0.1)); pk2.push(segPos(i, 0.75 + rnd() * 0.12)); }
        for (x = 0; x < W; x++) {
          var rdg = Math.max(0, Math.min(1, (fn(x * 1.4) - 0.34) * 2.4));
          var yf = 0.78 - 0.20 * rdg;
          for (i = 0; i < pk2.length; i++) yf -= (0.30 + 0.05 * (i & 1)) * gauss(x, pk2[i], 10 + 3 * (i % 3));
          ground.push(hx(yf));
        }
        mat = function (x, y, yG, d) {
          if (yG > SEA - 2) return d < 3 ? SAND : (d < 6 ? DIRT : STONE);
          if (yG < H * 0.40) return d < 4 ? SNOW : STONE;
          if (yG < H * 0.52) return STONE;
          return d === 0 ? GRASS : (d <= 3 ? DIRT : STONE);
        };
        P.tree = 0.26; P.sheep = 5; P.wolf = 3; P.fish = 6; P.ores = 22;
        break;
      }
      case 'desert': {
        var ph = rnd() * 6, OR = 11;
        for (x = 0; x < W; x++) ground.push(hx(0.64 + 0.03 * Math.sin(x * 0.085 + ph) + 0.022 * Math.sin(x * 0.21 + ph * 2) + 0.03 * (fn(x) - 0.5) * 2));
        cfg.oases = [];
        for (i = 0; i < M; i++) {
          var ox = Math.floor(segPos(i, 0.25 + rnd() * 0.5)), rim = H;
          ox = Math.max(OR + 2, Math.min(W - OR - 2, ox));
          for (x = ox - OR; x <= ox + OR; x++) rim = Math.min(rim, ground[x]);
          cfg.oases.push({ x: ox, r: OR, rim: rim });
        }
        cfg.oases.forEach(function (oa) {
          for (var xx = oa.x - OR + 2; xx <= oa.x + OR - 2; xx++) if (xx >= 0 && xx < W) ground[xx] = oa.rim + Math.round(4.5 * (1 - Math.pow((xx - oa.x) / (OR - 2), 2)));
        });
        mat = function (x, y, yG, d) {
          for (var q = 0; q < cfg.oases.length; q++) if (Math.abs(x - cfg.oases[q].x) <= OR) return d === 0 ? GRASS : (d < 6 ? DIRT : STONE);
          return d < 9 + (x % 3) ? SAND : STONE;
        };
        P.tree = 0; P.sheep = 2; P.wolf = 1; P.fish = 0; P.ores = 20;
        break;
      }
      case 'ice': {
        cfg.lakes = []; var lw = 28, lakeTop = Math.floor(H * 0.64);
        for (i = 0; i < M; i++) { var lx = Math.floor(segPos(i, 0.1 + rnd() * 0.45)); lx = Math.max(2, Math.min(W - lw - 3, lx)); cfg.lakes.push({ x0: lx, x1: lx + lw, top: lakeTop }); }
        for (x = 0; x < W; x++) {
          var gy = hx(0.62 + 0.04 * (fn(x) - 0.5) * 2 - 0.06 * gauss(x, W * 0.88, 14));
          for (i = 0; i < cfg.lakes.length; i++) {
            var lk = cfg.lakes[i];
            if (x >= lk.x0 && x <= lk.x1) { var u = (x - lk.x0) / lw; gy = lakeTop + 3 + Math.round(8 * Math.sin(u * Math.PI)); }
          }
          ground.push(gy);
        }
        mat = function (x, y, yG, d) { return d < 4 ? SNOW : (d < 9 ? ICE : STONE); };
        P.tree = 0.07; P.treeOn = SNOW; P.sheep = 3; P.wolf = 4; P.fish = 0; P.ores = 14;
        break;
      }
      case 'volcano': {
        SEA = Math.floor(H * 0.69);
        var nV = Math.max(1, Math.ceil(M / 2)), vw = 22;
        cfg.vols = [];
        for (i = 0; i < nV; i++) cfg.vols.push({ c: Math.floor(W * (i + 0.5) / nV + (rnd() - 0.5) * W / nV * 0.3), cr: 5 });
        for (x = 0; x < W; x++) {
          var vy = 0.69 + 0.045 * (fn(x) - 0.5) * 2;
          for (i = 0; i < nV; i++) vy -= 0.32 * gauss(x, cfg.vols[i].c, vw);
          ground.push(hx(vy));
        }
        cfg.vols.forEach(function (V) {
          V.peak = H; for (var xx = Math.max(0, V.c - 20); xx < Math.min(W, V.c + 20); xx++) V.peak = Math.min(V.peak, ground[xx]);
          for (xx = V.c - V.cr; xx <= V.c + V.cr; xx++) if (xx >= 0 && xx < W) ground[xx] = V.peak + 5 + Math.round(8 * (1 - Math.pow((xx - V.c) / V.cr, 2)));
        });
        mat = function (x, y, yG, d) {
          if (yG > SEA - 2) return d < 3 ? SAND : (d < 6 ? DIRT : STONE);
          if (yG < H * 0.66) { var nearC = false; for (var q = 0; q < cfg.vols.length; q++) if (Math.abs(x - cfg.vols[q].c) <= cfg.vols[q].cr + 1) nearC = true; return (d < 2 && !nearC) ? ASH : STONE; }
          return d === 0 ? GRASS : (d <= 3 ? DIRT : STONE);
        };
        P.tree = 0.18; P.sheep = 3; P.wolf = 1; P.fish = 6; P.ores = 16;
        break;
      }
      case 'jungle': {
        SEA = Math.floor(H * 0.612);
        for (x = 0; x < W; x++) ground.push(hx(0.60 + 0.07 * (fn(x) - 0.5) * 2 + 0.012 * Math.sin(x * 0.2)));
        mat = function (x, y, yG, d) { if (yG > SEA - 1) return d < 2 ? SAND : (d < 6 ? DIRT : STONE); return d === 0 ? GRASS : (d <= 5 ? DIRT : STONE); };
        P.tree = 0.62; P.gap = 3; P.sheep = 4; P.wolf = 3; P.fish = 10; P.ores = 14;
        break;
      }
      case 'caves': {
        var base = Math.floor(H * 0.30);
        for (x = 0; x < W; x++) ground.push(hx((base + (fn(x) - 0.5) * H * 0.05) / H));
        mat = function (x, y, yG, d) { return d === 0 ? GRASS : (d < 4 ? DIRT : STONE); };
        P.tree = 0.15; P.sheep = 3; P.wolf = 1; P.fish = 0; P.dwarf = 3; P.ores = 40;
        break;
      }
      case 'sandbox': {
        for (x = 0; x < W; x++) ground.push(hx(0.90));
        mat = function (x, y, yG, d) { return d < 3 ? DIRT : STONE; };
        P.tree = 0; P.sheep = 0; P.wolf = 0; P.fish = 0; P.ores = 0; lavaDeep = false;
        break;
      }
      default: { // otoki
        map = 'islands';
        SEA = Math.floor(H * 0.62);
        var peaks = [];
        for (i = 0; i < M; i++) {
          peaks.push({ c: segPos(i, 0.22 + rnd() * 0.25), w: 5 + rnd() * 6, h: 0.05 + rnd() * 0.07 });
          peaks.push({ c: segPos(i, 0.55 + rnd() * 0.23), w: 5 + rnd() * 6, h: 0.05 + rnd() * 0.07 });
        }
        for (x = 0; x < W; x++) {
          var segi = Math.min(M - 1, Math.floor(x / SEGW)), uu = (x - segi * SEGW) / SEGW;
          var cont = sstep(0.07, 0.30, uu) * sstep(0.07, 0.30, 1 - uu);
          var yf2 = 0.74 - cont * (0.12 + 0.07 * fn(x));
          for (i = 0; i < peaks.length; i++) { var dd = (x - peaks[i].c) / peaks[i].w; yf2 -= peaks[i].h * Math.exp(-dd * dd) * cont; }
          ground.push(hx(yf2));
        }
        mat = function (x, y, yG, d) {
          var beach = yG > SEA - 3, mount = yG < H * 0.50, snowy = yG < H * 0.45;
          if (beach) return d < 4 ? SAND : (d < 7 ? DIRT : STONE);
          if (mount) return (snowy && d < 3) ? SNOW : STONE;
          return d === 0 ? GRASS : (d <= 3 + (x % 3) ? DIRT : STONE);
        };
      }
    }
    P.sheep = Math.round(P.sheep * M); P.wolf = Math.round(P.wolf * M); P.fish = Math.round(P.fish * M); P.dwarf = Math.round(P.dwarf * M); P.ores = Math.round(P.ores * M);
    // zapolni stolpce
    for (x = 0; x < W; x++) {
      var yG = ground[x];
      for (y = yG; y < H; y++) {
        var m = mat(x, y, yG, y - yG);
        if (m === STONE && lavaDeep && y > H * 0.95 && rnd() < 0.4) m = LAVA;
        g[y * W + x] = m;
      }
      if (SEA) for (y = SEA; y < yG; y++) g[y * W + x] = WATER;
    }
    // rude
    for (n = 0; n < P.ores; n++) {
      bx = rint(W); by = (H * 0.66 + rnd() * H * 0.3) | 0;
      var el = rnd() < 0.6 ? COAL : METAL, rr = 1 + rint(3);
      for (a = -rr; a <= rr; a++) for (b = -rr; b <= rr; b++) {
        if (a * a + b * b <= rr * rr + 1 && bx + a >= 0 && bx + a < W && by + b < H && g[(by + b) * W + bx + a] === STONE) g[(by + b) * W + bx + a] = el;
      }
    }
    // jame z vodo / lavo / oljem
    var nCav = map === 'caves' ? 0 : (map === 'sandbox' ? 0 : 4 * M);
    for (n = 0; n < nCav; n++) {
      bx = 14 + rint(W - 28); by = (H * 0.7 + rnd() * H * 0.2) | 0;
      var rx = 5 + rint(7), ry = 3 + rint(4), fill = rnd() < 0.3 ? WATER : (rnd() < 0.25 ? LAVA : (map === 'desert' && rnd() < 0.7 ? OIL : EMPTY));
      for (a = -rx; a <= rx; a++) for (b = -ry; b <= ry; b++) {
        if ((a * a) / (rx * rx) + (b * b) / (ry * ry) <= 1 && by + b < H - 2 && bx + a >= 0 && bx + a < W && g[(by + b) * W + bx + a] === STONE) g[(by + b) * W + bx + a] = (b > 0 && fill !== EMPTY) ? fill : EMPTY;
      }
    }
    if (map === 'desert') { // naftni žepi
      for (n = 0; n < 3 * M; n++) {
        bx = 12 + rint(W - 24); by = (H * 0.76 + rnd() * H * 0.14) | 0;
        for (a = -6; a <= 6; a++) for (b = -2; b <= 2; b++) if (bx + a >= 0 && bx + a < W && by + b < H - 1 && g[(by + b) * W + bx + a] === STONE && (a * a) / 36 + (b * b) / 4 <= 1) g[(by + b) * W + bx + a] = OIL;
      }
    }
    // jamski sistem
    if (map === 'caves') {
      var y0 = ground[0] + 8, rh = H - 5 - y0, cw = W, ca = new Uint8Array(cw * rh), cb = new Uint8Array(cw * rh), it, cx2, cy2;
      for (i = 0; i < ca.length; i++) ca[i] = rnd() < 0.5 ? 1 : 0;
      for (it = 0; it < 5; it++) {
        for (cy2 = 0; cy2 < rh; cy2++) for (cx2 = 0; cx2 < cw; cx2++) {
          var cnt = 0;
          for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) {
            var qx = cx2 + a, qy = cy2 + b;
            cnt += (qx < 0 || qx >= cw || qy < 0 || qy >= rh) ? 1 : ca[qy * cw + qx];
          }
          cb[cy2 * cw + cx2] = cnt >= 5 ? 1 : 0;
        }
        var tmpc = ca; ca = cb; cb = tmpc;
      }
      for (cy2 = 0; cy2 < rh; cy2++) for (cx2 = 0; cx2 < cw; cx2++) if (!ca[cy2 * cw + cx2]) g[(y0 + cy2) * W + cx2] = EMPTY;
      for (n = 0; n < 4 * M; n++) { // jaški od površja
        var sxx = 10 + rint(W - 20);
        for (y = ground[sxx]; y < y0 + 14; y++) for (a = -1; a <= 1; a++) if (g[y * W + sxx + a] !== EMPTY) g[y * W + sxx + a] = EMPTY;
      }
      for (n = 0; n < 6 * M; n++) { // bazeni
        bx = 6 + rint(W - 12); by = y0 + 10 + rint(rh - 20);
        var liq = by > H * 0.84 ? LAVA : WATER;
        for (a = -7; a <= 7; a++) for (b = 0; b <= 6; b++) {
          var fx = bx + a, fy = by + b;
          if (fx >= 0 && fx < W && fy < H - 2 && g[fy * W + fx] === EMPTY && a * a + b * b * 2 <= 50) g[fy * W + fx] = liq;
        }
      }
      for (x = 0; x < W; x++) for (y = H - 4; y < H; y++) if (g[y * W + x] === EMPTY || g[y * W + x] === WATER) g[y * W + x] = STONE;
    }
    // vulkan
    if (map === 'volcano') {
      cfg.vols.forEach(function (V) {
        for (var xx = V.c - V.cr; xx <= V.c + V.cr; xx++) if (xx >= 0 && xx < W) for (var yy = V.peak + 9; yy < ground[xx]; yy++) g[yy * W + xx] = LAVA;
        for (var y2 = ground[V.c]; y2 < H * 0.9; y2++) for (var aa = -1; aa <= 1; aa++) g[y2 * W + V.c + aa] = LAVA;
      });
    }
    // oaza
    if (map === 'desert') {
      cfg.oases.forEach(function (O) {
        for (var xx = O.x - O.r + 3; xx <= O.x + O.r - 3; xx++) if (xx >= 0 && xx < W) for (var yy = O.rim + 2; yy < ground[xx]; yy++) g[yy * W + xx] = WATER;
      });
    }
    // zaledenelo jezero
    if (map === 'ice') {
      cfg.lakes.forEach(function (L) {
        for (var xx = L.x0; xx <= L.x1; xx++) {
          for (var yy = L.top + 2; yy < ground[xx]; yy++) g[yy * W + xx] = WATER;
          for (yy = L.top; yy < L.top + 2 && yy < ground[xx]; yy++) g[yy * W + xx] = ICE;
          if (ground[xx] > L.top + 2) { g[(L.top) * W + xx] = ICE; }
          for (yy = ground[xx]; yy < ground[xx] + 3; yy++) g[yy * W + xx] = STONE;
        }
      });
    }
    // drevesa
    function topOf(xx) { for (var yy = 0; yy < H; yy++) { var t = g[yy * W + xx]; if (t !== EMPTY && KIND[t] !== K_GAS) return yy; } return -1; }
    var last = -9;
    if (P.tree > 0) for (x = 4; x < W - 4; x++) {
      if (x - last < P.gap) continue;
      var ty = topOf(x);
      if (ty > 5 && g[ty * W + x] === P.treeOn && rnd() < P.tree) { if (growTree(x, ty - 1)) last = x; }
    }
    if (map === 'desert') {
      cfg.oases.forEach(function (O2) { for (var nn = 0; nn < 4; nn++) { var xx2 = O2.x - O2.r + 2 + rint(O2.r * 2 - 4), t2 = topOf(xx2); if (t2 > 8 && g[t2 * W + xx2] === GRASS) growTree(xx2, t2 - 1); } });
      for (x = 5; x < W - 5; x += 4 + rint(7)) { // kaktusi
        var nearO = false; for (var oq = 0; oq < cfg.oases.length; oq++) if (Math.abs(x - cfg.oases[oq].x) < cfg.oases[oq].r + 3) nearO = true;
        if (nearO) continue;
        var t3 = topOf(x); if (t3 < 6 || g[t3 * W + x] !== SAND) continue;
        var chh = 3 + rint(4);
        for (a = 1; a <= chh; a++) g[(t3 - a) * W + x] = PLANT;
        if (chh > 4) { g[(t3 - 3) * W + x - 1] = PLANT; g[(t3 - 4) * W + x - 1] = PLANT; }
      }
    }
    if (map === 'jungle') for (x = 3; x < W - 3; x++) { // grmovje
      var t4 = topOf(x); if (t4 < 4 || g[t4 * W + x] !== GRASS || g[(t4 - 1) * W + x] !== EMPTY || rnd() > 0.22) continue;
      var bh = 1 + rint(3); for (a = 1; a <= bh; a++) if (g[(t4 - a) * W + x] === EMPTY) g[(t4 - a) * W + x] = PLANT;
    }
    // živali
    var tries = 0, k;
    function standable(xx) {
      for (var yy = 0; yy < H; yy++) {
        var q = g[yy * W + xx];
        if (q === EMPTY || KIND[q] === K_GAS || q === LEAF || q === PLANT || q === WOOD) continue;
        return (yy < 3 || KIND[q] === K_LIQ) ? -1 : yy;
      }
      return -1;
    }
    for (k = 0; k < P.sheep && tries < 600; tries++) { x = 6 + rint(W - 12); var s1 = standable(x); if (s1 > 0 && addEnt(SHEEP, x, s1 - 1)) k++; }
    tries = 0;
    for (k = 0; k < P.wolf && tries < 600; tries++) { x = 6 + rint(W - 12); var s2 = standable(x); if (s2 > 0 && addEnt(WOLF, x, s2 - 1)) k++; }
    tries = 0;
    for (k = 0; k < P.dwarf && tries < 300; tries++) { x = 8 + rint(W - 16); var s3 = standable(x); if (s3 > 0 && addEnt(DWARF, x, s3 - 1)) k++; }
    tries = 0;
    var wl = SEA || (map === 'ice' ? cfg.lakes[0].top + 2 : (map === 'desert' ? cfg.oases[0].rim + 2 : 0));
    if (P.fish === 0 && map === 'desert') P.fish = 3 * M;
    if (P.fish === 0 && map === 'ice') P.fish = 8 * M;
    if (wl) for (k = 0; k < P.fish && tries < 900; tries++) {
      x = 3 + rint(W - 6); y = wl + 2 + rint(14);
      if (y < H && g[y * W + x] === WATER && addEnt(FISH, x, y)) k++;
    }
    S.recount();
    var preN = Math.max(6, Math.min(40, Math.round(40 * 160000 / (W * H)))), keepWin = S.win; S.win = null;
    for (var s = 0; s < preN; s++) S.step();
    S.win = keepWin;
    for (var q = 0; q < S.ents.length; q++) { S.ents[q].age = 2000; }
  };

  return S;
}

root.SandWorld = { createSim: createSim, EL: EL, NAMES: NAMES, T: T, TD: TD, TCOL: TCOL, N: N, KIND: KIND, DENS: DENS, CSOL: CSOL, IGN: IGN, BURN: BURN, HARD: HARD, DISS: DISS, K_POW: K_POW, K_LIQ: K_LIQ, K_GAS: K_GAS, K_SOL: K_SOL };
if (typeof module !== 'undefined' && module.exports) module.exports = root.SandWorld;
})(typeof window !== 'undefined' ? window : globalThis);

/* SandWorld - pogled iz ptičje perspektive (2D simulacija ploščic) */
(function (root) {
'use strict';
var SW = root.SandWorld || (typeof require !== 'undefined' ? require('./sim.js') : null);
var EL = SW.EL, KIND = SW.KIND, IGN = SW.IGN, BURN = SW.BURN, HARD = SW.HARD, DISS = SW.DISS, TD = SW.TD, TCOL = SW.TCOL, N = SW.N;
var K_POW = SW.K_POW, K_LIQ = SW.K_LIQ, K_GAS = SW.K_GAS, K_SOL = SW.K_SOL;
var EMPTY = EL.EMPTY, SAND = EL.SAND, DIRT = EL.DIRT, SALT = EL.SALT, SNOW = EL.SNOW, ASH = EL.ASH, COAL = EL.COAL, GUNP = EL.GUNP,
  SEED = EL.SEED, WATER = EL.WATER, SWATER = EL.SWATER, OIL = EL.OIL, LAVA = EL.LAVA, ACID = EL.ACID, NITRO = EL.NITRO, BLOOD = EL.BLOOD,
  STEAM = EL.STEAM, SMOKE = EL.SMOKE, GAS = EL.GAS, FIRE = EL.FIRE, STONE = EL.STONE, WOOD = EL.WOOD, PLANK = EL.PLANK, LEAF = EL.LEAF,
  GRASS = EL.GRASS, PLANT = EL.PLANT, METAL = EL.METAL, GLASS = EL.GLASS, ICE = EL.ICE, WALL = EL.WALL, TNT = EL.TNT, FUSE = EL.FUSE,
  VOID = EL.VOID, CLONE = EL.CLONE;
var HUMAN = 0, ELF = 1, ORC = 2, DWARF = 3, SHEEP = 4, WOLF = 5, FISH = 6, ZOMBIE = 7, TROLL = 8, DEMON = 9;
var IDLE = 0, WALK = 1, CHASE = 2, FLEE = 3, GOTO = 4;

var OVL = new Uint8Array(N); OVL[FIRE] = 1; OVL[SMOKE] = 1; OVL[STEAM] = 1; OVL[GAS] = 1;
var PRIO = new Uint8Array(N); PRIO[FIRE] = 4; PRIO[GAS] = 3; PRIO[SMOKE] = 2; PRIO[STEAM] = 1;
// kar bitja lahko prehodijo
var WALKL = new Uint8Array(N);
[EMPTY, SAND, DIRT, SALT, SNOW, ASH, COAL, GUNP, SEED, BLOOD, GRASS, PLANT, FUSE, ICE].forEach(function (e) { WALKL[e] = 1; });
var BUILDOK = new Uint8Array(N);
[EMPTY, SAND, DIRT, SNOW, ASH, GRASS, SALT].forEach(function (e) { BUILDOK[e] = 1; });
var SPREADL = new Uint8Array(N); // kamor se razlije lava
[EMPTY, DIRT, SAND, SALT, ASH, GRASS, SEED, COAL, PLANT, BLOOD, SNOW].forEach(function (e) { SPREADL[e] = 1; });
var UPD = new Uint8Array(N);
[GRASS, DIRT, SEED, ASH, LAVA, ACID, CLONE, VOID, WATER, BLOOD, LEAF, PLANT, SNOW].forEach(function (e) { UPD[e] = 1; });
var SPEED = [0.075, 0.07, 0.08, 0.1, 0.05, 0.1, 0.08, 0.05, 0.06, 0.095];
var D4X = [1, -1, 0, 0], D4Y = [0, 0, 1, -1];
var D8X = [1, -1, 0, 0, 1, -1, 1, -1], D8Y = [0, 0, 1, -1, 1, 1, -1, -1];

var TOP_MAPS = [
  { id: 'archipelago', n: 'Otočje', ic: '🏝️' }, { id: 'continent', n: 'Celina', ic: '🗺️' }, { id: 'plains', n: 'Ravnica z reko', ic: '🌾' },
  { id: 'desert', n: 'Puščava', ic: '🏜️' }, { id: 'ice', n: 'Led', ic: '🧊' }, { id: 'volcano', n: 'Vulkan', ic: '🌋' },
  { id: 'jungle', n: 'Džungla', ic: '🌴' }, { id: 'ocean', n: 'Ocean', ic: '🌊' }, { id: 'field', n: 'Travnik', ic: '🟩' }
];

function createTopSim(W, H, seedVal) {
  var NC = W * H;
  var g = new Uint8Array(NC), lf = new Uint8Array(NC), ax = new Uint8Array(NC), ov = new Uint8Array(NC), ol = new Uint8Array(NC);
  var frame = 0;
  var rs = (seedVal || 123456789) | 0;
  function rnd() { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; }
  function rint(n) { return (rnd() * n) | 0; }
  var S = {
    top: true, W: W, H: H, g: g, lf: lf, ax: ax, ov: ov, ol: ol, ents: [], tribes: [], parts: [], bolts: [], pend: [], blasts: [], plumes: [], drops: [],
    weather: { rain: 0, acid: 0, snow: 0 }, tornados: [], holes: [], quake: null,
    flash: 0, shake: 0, maxEnts: Math.min(900, Math.round(240 * Math.max(1, (W * H) / (130 * 208)))), count: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], nextTribe: 0, nextId: 1,
    cap: { sheep: Math.round(40 * Math.max(1, (W * H) / (130 * 208))), wolf: Math.round(8 * Math.max(1, (W * H) / (130 * 208))), fish: Math.round(30 * Math.max(1, (W * H) / (130 * 208))) }, rnd: rnd, stats: { born: 0, died: 0, houses: 0, causes: {} }
  };
  Object.defineProperty(S, 'frame', { get: function () { return frame; } });
  S.MAPS = TOP_MAPS;

  function inb(x, y) { return x >= 0 && x < W && y >= 0 && y < H; }
  function initLife(e) {
    switch (e) { case STEAM: return 120 + rint(120); case SMOKE: return 70 + rint(100); case FIRE: return 20 + rint(30); default: return 0; }
  }
  function putTile(i, e) { g[i] = e; lf[i] = 0; ax[i] = 0; }
  function putOv(i, e) {
    if (PRIO[ov[i]] > PRIO[e]) return;
    ov[i] = e; ol[i] = initLife(e);
  }
  S.initLife = initLife;
  function schedule(x, y, r, delay, opt) { S.pend.push({ x: x, y: y, r: r, t: frame + delay, o: opt || 0 }); }

  // ------------------------------------------------------------ ogenj
  function igniteTile(i) {
    var t = g[i];
    if (ov[i] === FIRE) return;
    var x = i % W, y = (i / W) | 0;
    switch (t) {
      case GUNP: g[i] = EMPTY; ov[i] = FIRE; ol[i] = 5; schedule(x, y, 2, 2); return;
      case TNT: g[i] = EMPTY; ov[i] = FIRE; ol[i] = 6; schedule(x, y, 6, 3 + rint(4)); return;
      case NITRO: g[i] = EMPTY; ov[i] = FIRE; ol[i] = 6; schedule(x, y, 4, 2 + rint(3)); return;
      case WATER: case SWATER: case ICE: case SNOW: case WALL: case VOID: case BLOOD: return;
    }
    ov[i] = FIRE; ol[i] = BURN[t] ? Math.min(255, BURN[t] + rint((BURN[t] >> 1) + 1)) : 8 + rint(8);
  }
  function burnOutTile(i, t) {
    var r = rnd(), nt = t;
    switch (t) {
      case WOOD: nt = r < 0.2 ? COAL : (r < 0.55 ? ASH : EMPTY); break;
      case PLANK: nt = r < 0.4 ? ASH : EMPTY; break;
      case LEAF: case GRASS: case PLANT: case SEED: nt = r < 0.55 ? ASH : EMPTY; break;
      case COAL: nt = r < 0.7 ? ASH : EMPTY; break;
      case OIL: case GAS: case FUSE: nt = EMPTY; break;
      default: if (BURN[t]) nt = EMPTY;
    }
    g[i] = nt; lf[i] = 0; ax[i] = 0;
  }
  function neighborIdx(i, x, y, d) {
    var nx = x + D8X[d], ny = y + D8Y[d];
    return (nx < 0 || nx >= W || ny < 0 || ny >= H) ? -1 : ny * W + nx;
  }
  var STRIP = 32, rngIn = [], rngOut = [];
  S.win = null;
  S.setWindow = function (x0, y0, x1, y1) { S.win = { x0: x0, y0: y0, x1: x1, y1: y1 }; };
  function buildRanges() {
    rngIn.length = 0; rngOut.length = 0;
    var w = S.win;
    if (!w) { rngIn.push(0, W); return; }
    var ns = Math.ceil(W / STRIP), s, a = -1, b = -1;
    for (s = 0; s < ns; s++) {
      var sx0 = s * STRIP, sx1 = Math.min(W, sx0 + STRIP), rot = ((s + frame) & 3) === 0, rotO = ((s + frame) & 7) === 0;
      var actIn = rot || (sx1 > w.x0 && sx0 < w.x1);
      if (actIn) { if (a < 0) a = sx0; } else if (a >= 0) { rngIn.push(a, sx0); a = -1; }
      if (rotO) { if (b < 0) b = sx0; } else if (b >= 0) { rngOut.push(b, sx0); b = -1; }
    }
    if (a >= 0) rngIn.push(a, W);
    if (b >= 0) rngOut.push(b, W);
  }
  S.far = function (e) { var w = S.win; return !!w && (e.x < w.x0 - 12 || e.x >= w.x1 + 12 || e.y < w.y0 - 12 || e.y >= w.y1 + 12); };
  function updateOverlay() {
    var rain = S.weather.rain, i, x, y, o, l, j, t, k, r, rg, xe, w = S.win, wy0 = 0, wy1 = H;
    if (w) { wy0 = w.y0; wy1 = w.y1; }
    buildRanges();
    for (y = 0; y < H; y++) {
     rg = (y >= wy0 && y < wy1) ? rngIn : rngOut;
     for (r = 0; r < rg.length; r += 2) { xe = rg[r + 1]; for (x = rg[r], i = y * W + x; x < xe; x++, i++) {
      o = ov[i]; if (!o) continue;
      l = ol[i];
      if (o === FIRE) {
        t = g[i];
        if (t === WATER || t === SWATER) { ov[i] = STEAM; ol[i] = 90; continue; }
        if (t === ICE || t === SNOW) { g[i] = WATER; ax[i] = 1; ov[i] = STEAM; ol[i] = 80; continue; }
        if (rain && rnd() < 0.06) { ov[i] = 0; continue; }
        if (l <= 1) { burnOutTile(i, t); ov[i] = (BURN[t] && rnd() < 0.5) ? SMOKE : 0; ol[i] = 70 + rint(60); continue; }
        ol[i] = l - 1;
        for (k = 0; k < 2; k++) {
          j = neighborIdx(i, x, y, rint(8));
          if (j < 0) continue;
          var tj = g[j];
          if (ov[j] === GAS) { ov[j] = FIRE; ol[j] = 6; schedule(j % W, (j / W) | 0, 2, 1 + rint(3)); }
          else if (ov[j] !== FIRE && IGN[tj] > 0 && rnd() < IGN[tj] * (rain ? 0.4 : 1)) igniteTile(j);
          else if (tj === ICE || tj === SNOW) { if (rnd() < 0.2) { g[j] = WATER; ax[j] = 1; putOv(j, STEAM); } }
        }
        if (BURN[t] && rnd() < 0.025) { j = neighborIdx(i, x, y, rint(8)); if (j >= 0 && !ov[j]) putOv(j, SMOKE); }
      } else if (o === SMOKE || o === STEAM) {
        if (l <= 1) {
          if (o === STEAM && rnd() < 0.2) { var gt = g[i]; if ((gt === EMPTY || gt === DIRT || gt === SAND) && rnd() < 0.5) { g[i] = WATER; ax[i] = 1; lf[i] = 0; } }
          ov[i] = 0; continue;
        }
        ol[i] = l - 1;
        if (rnd() < 0.28) {
          j = neighborIdx(i, x, y, rint(4));
          if (j >= 0 && !ov[j]) { ov[j] = o; ol[j] = l - 1; ov[i] = 0; }
        }
      } else if (o === GAS) {
        if (rnd() < 0.12) {
          j = neighborIdx(i, x, y, rint(4));
          if (j >= 0 && !ov[j]) { ov[j] = GAS; ov[i] = 0; }
        }
      }
     } }
    }
  }

  // ------------------------------------------------------------ rast in kemija (naključni vzorci)
  function growTree(x, y) {
    var t = g[y * W + x];
    if (!(BUILDOK[t] || t === SEED || t === PLANT)) return false;
    var R = 1 + rint(2), dx, dy, n = 0;
    for (dy = -R; dy <= R; dy++) for (dx = -R; dx <= R; dx++) {
      var xx = x + dx, yy = y + dy;
      if (!inb(xx, yy) || (dx === 0 && dy === 0)) continue;
      if (dx * dx + dy * dy > (R === 1 ? 2 : 5) + (rnd() < 0.3 ? 1 : 0)) continue;
      var i = yy * W + xx, tt = g[i];
      if (BUILDOK[tt] || tt === SEED || tt === PLANT) { g[i] = LEAF; lf[i] = 0; ax[i] = 0; n++; }
    }
    g[y * W + x] = WOOD; lf[y * W + x] = 0;
    return true;
  }
  S.growTree = growTree;
  function cloneable(t) { return t === EMPTY || KIND[t] === K_POW || t === GRASS || KIND[t] === K_LIQ; }
  function sample() {
    var w = S.win, n, k;
    if (!w) { n = (NC * 0.2) | 0; for (k = 0; k < n; k++) sampleCell((rnd() * NC) | 0); return; }
    var ww = Math.max(1, w.x1 - w.x0), wh = Math.max(1, w.y1 - w.y0);
    n = (ww * wh * 0.2) | 0;
    for (k = 0; k < n; k++) sampleCell((w.y0 + ((rnd() * wh) | 0)) * W + w.x0 + ((rnd() * ww) | 0));
    n = ((NC - ww * wh) * 0.012) | 0; // daleč: počasneje
    for (k = 0; k < n; k++) sampleCell((rnd() * NC) | 0);
  }
  function sampleCell(i) {
    var rain = S.weather.rain, t = g[i];
    {
      if (!UPD[t]) return;
      var x = i % W, y = (i / W) | 0, j, d, tj;
      switch (t) {
        case GRASS:
          d = rint(4); j = neighborIdx(i, x, y, d); if (j >= 0 && g[j] === DIRT && rnd() < (rain ? 0.35 : 0.07)) { g[j] = GRASS; lf[j] = 0; }
          break;
        case DIRT:
          if (rnd() < 0.05) { var ox = x + rint(5) - 2, oy = y + rint(5) - 2; if (inb(ox, oy) && g[oy * W + ox] === WATER && rnd() < 0.6) g[i] = GRASS; }
          else if (rain && rnd() < 0.02) g[i] = GRASS;
          break;
        case SEED:
          if (rnd() < 0.07) {
            var good = 0; for (d = 0; d < 4; d++) { j = neighborIdx(i, x, y, d); if (j >= 0) { tj = g[j]; if (tj === GRASS || tj === DIRT || tj === WATER) good++; } }
            if (good > 0) { if (!growTree(x, y)) g[i] = GRASS; } else if (rnd() < 0.1) g[i] = DIRT;
          }
          break;
        case LEAF:
          if (rnd() < 0.012) {
            var sx = x + rint(7) - 3, sy = y + rint(7) - 3;
            if (inb(sx, sy) && g[sy * W + sx] === GRASS) {
              var c = 0; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) { var qx = sx + a, qy = sy + b; if (inb(qx, qy) && (g[qy * W + qx] === LEAF || g[qy * W + qx] === WOOD)) c++; }
              if (c < 4) { g[sy * W + sx] = SEED; }
            }
          }
          break;
        case PLANT:
          if (rnd() < 0.03) {
            j = neighborIdx(i, x, y, rint(4));
            if (j >= 0 && (g[j] === GRASS || g[j] === DIRT)) { var wx = x + rint(7) - 3, wy = y + rint(7) - 3; if (inb(wx, wy) && g[wy * W + wx] === WATER) g[j] = PLANT; }
          }
          break;
        case ASH: if (rnd() < 0.006) g[i] = DIRT; break;
        case BLOOD: if (rnd() < 0.01) g[i] = DIRT; break;
        case WATER: if (ax[i] && rnd() < 0.03) { g[i] = DIRT; ax[i] = 0; } break;
        case SNOW: if (!S.weather.snow && rnd() < 0.0005 && ov[i] === FIRE) g[i] = WATER; break;
        case LAVA: {
          j = neighborIdx(i, x, y, rint(4));
          var src = ax[i], lv = lf[i];
          if (j >= 0) {
            tj = g[j];
            if (tj === WATER || tj === SWATER) { g[i] = STONE; lf[i] = 0; ax[i] = 0; putOv(i, STEAM); break; }
            if (tj === ICE || tj === SNOW) { g[j] = WATER; ax[j] = 1; putOv(j, STEAM); }
            else if (IGN[tj] > 0 || tj === TNT) { if (rnd() < 0.5) igniteTile(j); }
            if (SPREADL[tj] && lv < 6 && rnd() < (src ? 0.5 : 0.3)) { g[j] = LAVA; lf[j] = src ? 1 : lv + 1; ax[j] = 0; ov[j] = 0; }
          }
          if (!src && lv >= 2 && rnd() < 0.02 + lv * 0.012) { g[i] = STONE; lf[i] = 0; }
          if (rnd() < 0.01 && !ov[i]) putOv(i, SMOKE);
          break;
        }
        case ACID:
          j = neighborIdx(i, x, y, rint(4));
          if (j >= 0) { tj = g[j]; if (DISS[tj] > 0 && rnd() < DISS[tj] * 0.6) { g[j] = rnd() < 0.3 ? ACID : EMPTY; ov[j] = 0; if (rnd() < 0.3) { g[i] = EMPTY; } } }
          break;
        case CLONE:
          if (!ax[i]) { for (d = 0; d < 8; d++) { j = neighborIdx(i, x, y, d); if (j >= 0) { tj = g[j]; if (tj !== EMPTY && tj !== CLONE && tj !== WALL && tj !== VOID) { ax[i] = tj; break; } } } }
          else { j = neighborIdx(i, x, y, rint(8)); if (j >= 0 && cloneable(g[j]) && g[j] !== ax[i] && rnd() < 0.6) { g[j] = ax[i]; lf[j] = 0; ax[j] = 0; } }
          break;
        case VOID:
          j = neighborIdx(i, x, y, rint(8));
          if (j >= 0 && g[j] !== VOID && g[j] !== WALL) { g[j] = EMPTY; lf[j] = 0; ov[j] = 0; }
          break;
      }
    }
  }

  // ------------------------------------------------------------ eksplozije
  function spawnDebris(x, y, el, dx, dy) {
    if (S.parts.length > 260) return;
    var m = Math.max(Math.sqrt(dx * dx + dy * dy), 0.5), sp = 0.6 + rnd() * 1.6;
    S.parts.push({ x: x, y: y, vx: (dx / m) * sp, vy: (dy / m) * sp, el: el, life: 14 + rint(22), k: 0 });
  }
  function hurtArea(cx, cy, r, dmg, fling) {
    var L = S.ents, R = r * 1.6;
    for (var k = 0; k < L.length; k++) {
      var e = L[k]; if (e.dead) continue;
      var dx = e.x - cx, dy = e.y - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < R) {
        var f = 1 - d / R, m = Math.max(d, 1);
        if (fling) { e.fx = (dx / m) * (1 + f * 5); e.fy = (dy / m) * (1 + f * 5); }
        hurt(e, f * dmg, 'blast');
      }
    }
  }
  function blastRing(cx, cy, r, opt, r0, r1) {
    var rr1 = r1 * r1, inner = r0 < 0 ? -1 : r0 * r0, ri = Math.ceil(r1), nDeb = 0, maxDeb = r > 12 ? 60 : 20;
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
          g[i] = EMPTY; ov[i] = FIRE; ol[i] = 5 + rint(8); continue;
        }
        if (d < 0.55) {
          if (rnd() < HARD[t] + 0.4) {
            if (opt === 1 && d > 0.25 && rnd() < 0.2) { g[i] = LAVA; lf[i] = 3; ax[i] = 0; ov[i] = 0; }
            else { g[i] = EMPTY; lf[i] = 0; ax[i] = 0; ov[i] = rnd() < 0.4 ? FIRE : 0; ol[i] = 6 + rint(14); }
          }
        } else {
          var p = (1 - d) * 1.7 * HARD[t], kk = KIND[t];
          if (kk === K_SOL || kk === K_POW) {
            if (rnd() < p) {
              if (nDeb < maxDeb && rnd() < 0.15) { nDeb++; spawnDebris(x, y, (t === STONE || t === GLASS || t === ICE || t === METAL) ? SAND : t, dx, dy); }
              g[i] = (IGN[t] > 0 && rnd() < 0.4) ? ASH : EMPTY; lf[i] = 0; ax[i] = 0; ov[i] = 0;
            } else if (IGN[t] > 0 && rnd() < 0.5) igniteTile(i);
            else if ((t === GRASS || t === DIRT) && rnd() < 0.45 * (1 - d)) g[i] = ASH;
          } else if (kk === K_LIQ) {
            if (rnd() < p * 1.4) { g[i] = EMPTY; lf[i] = 0; ax[i] = 0; if (t === WATER || t === SWATER) putOv(i, STEAM); else if (t === OIL) igniteTile(i); }
          } else if (rnd() < 0.05 * (1 - d) && !ov[i]) { ov[i] = FIRE; ol[i] = 5 + rint(10); }
        }
      }
    }
  }
  function finishBlast(cx, cy, r, opt) {
    if (opt === 2) { // meteor: lava jedro
      for (var yy = cy - 1; yy <= cy + 1; yy++) for (var xx = cx - 1; xx <= cx + 1; xx++) if (inb(xx, yy)) { var ii = yy * W + xx; g[ii] = rnd() < 0.7 ? LAVA : STONE; lf[ii] = 2; ax[ii] = 0; }
    }
    if (r >= 8) S.plumes.push({ x: cx, y: cy, t: 0, r: r, o: opt });
  }
  function explode(cx, cy, r, opt) {
    opt = opt || 0;
    hurtArea(cx, cy, r, r * 7, true);
    S.flash = Math.max(S.flash, Math.min(14, r));
    S.shake = Math.max(S.shake, Math.min(30, r * 1.5));
    if (r <= 5) { blastRing(cx, cy, r, opt, -1, r); finishBlast(cx, cy, r, opt); return; }
    S.blasts.push({ x: cx, y: cy, r: r, o: opt, cur: 0, sp: Math.max(1.3, r / 12) });
    if (S.blasts.length > 12) { var ob = S.blasts.shift(); blastRing(ob.x, ob.y, ob.r, ob.o, ob.cur <= 0 ? -1 : ob.cur, ob.r); finishBlast(ob.x, ob.y, ob.r, ob.o); }
  }
  S.explode = function (x, y, r, o) { explode(x | 0, y | 0, r, o || 0); };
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
      if (p.t > 40 + p.r * 3) { P.splice(k, 1); continue; }
      var R = Math.min(p.r * 0.9, 2 + p.t * 0.35), nuke = p.o === 1;
      for (var n = 0; n < (nuke ? 6 : 2); n++) {
        var a = rnd() * 6.2832, rr = R * Math.sqrt(rnd());
        var xx = Math.round(p.x + Math.cos(a) * rr), yy = Math.round(p.y + Math.sin(a) * rr);
        if (inb(xx, yy)) { var i = yy * W + xx; if (!ov[i] || ov[i] === STEAM) { if (nuke && rnd() < 0.3) { ov[i] = FIRE; ol[i] = 6 + rint(10); } else { ov[i] = SMOKE; ol[i] = 60 + rint(80); } } }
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
  function updateParts() {
    var P = S.parts;
    for (var k = P.length - 1; k >= 0; k--) {
      var p = P[k];
      p.x += p.vx; p.y += p.vy; p.vx *= 0.95; p.vy *= 0.95;
      if (--p.life <= 0 || p.x < 0 || p.x >= W || p.y < 0 || p.y >= H) {
        P.splice(k, 1);
        var lx = Math.floor(p.x), ly = Math.floor(p.y);
        if (inb(lx, ly) && g[ly * W + lx] === EMPTY && rnd() < 0.55 && !OVL[p.el]) { putTile(ly * W + lx, p.el); }
      }
    }
  }

  // ------------------------------------------------------------ bitja
  function tribeFor(type, x, y) {
    var best = null, bd = 1e9;
    for (var k = 0; k < S.tribes.length; k++) {
      var t = S.tribes[k]; if (t.race !== type) continue;
      var d = Math.abs(t.hx - x) + Math.abs(t.hy - y);
      if (d < bd) { bd = d; best = t; }
    }
    if (best && bd < 60) return best;
    var nt = { id: S.tribes.length, race: type, color: TCOL[S.nextTribe++ % TCOL.length], hx: x, hy: y, wood: 0, houses: [], pop: 0 };
    S.tribes.push(nt);
    return nt;
  }
  function stepOk(e, x, y) {
    if (x < 1 || x >= W - 1 || y < 1 || y >= H - 1) return false;
    var t = g[y * W + x];
    if (e.t === FISH) return t === WATER || t === SWATER;
    if (!WALKL[t]) return false;
    if (ov[y * W + x] === FIRE && !e.burn) return false;
    return true;
  }
  function standOk(e) { return stepOk(e, e.x, e.y); }
  function nearestFree(e, R) {
    for (var r = 1; r <= R; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (stepOk(e, e.x + dx, e.y + dy)) return [e.x + dx, e.y + dy];
    }
    return null;
  }
  function addEnt(type, x, y, child) {
    if (S.ents.length >= S.maxEnts) return null;
    var td = TD[type];
    x = x | 0; y = y | 0;
    var e = {
      id: S.nextId++, t: type, x: x, y: y, dir: rnd() < 0.5 ? -1 : 1, fdy: 0, hp: td.hp, age: child ? 0 : 2000, mode: IDLE, tmr: rint(20), cd: 0, mv: rnd(),
      energy: type === WOLF ? 80 : 60, tribe: null, target: null, goal: null, tx: 0, ty: 0, burn: 0, drown: 0, dry: 0, fx: 0, fy: 0, fail: 0,
      side: rnd() < 0.5 ? 1 : -1, wx: 0, wy: 0, dead: 0, gt: 0, last: null
    };
    if (!stepOk(e, x, y)) {
      var f = nearestFree(e, 3); if (!f) return null;
      e.x = f[0]; e.y = f[1];
    }
    if (td.civ) e.tribe = tribeFor(type, e.x, e.y);
    S.ents.push(e); S.count[type]++; S.stats.born++;
    return e;
  }
  S.addEnt = addEnt;
  S.spawn = function (type, x, y) { return addEnt(type, x | 0, y | 0, false); };
  function die(e, silent, why) {
    if (e.dead) return;
    e.dead = 1; S.stats.died++;
    why = why || 'other'; S.stats.causes[why] = (S.stats.causes[why] || 0) + 1;
    if (e.infected && !silent && !TD[e.t].mon && e.t !== FISH && rnd() < 0.75) { // okuženi vstanejo kot zombiji
      var z = addEnt(ZOMBIE, e.x, e.y, false); if (z) { z.hp = TD[ZOMBIE].hp * 0.6; S.stats.born--; }
    }
    if (!silent && e.t !== FISH && !TD[e.t].mon) {
      for (var k = 0; k < 3; k++) {
        var bx = e.x + rint(3) - 1, by = e.y + rint(3) - 1;
        if (inb(bx, by)) { var i = by * W + bx, t = g[i]; if (t === EMPTY || t === DIRT || t === SAND || t === GRASS || t === SNOW || t === ASH) { g[i] = BLOOD; lf[i] = 0; ax[i] = 0; } }
      }
    }
    if (e.last && !e.last.dead) e.last.energy = Math.min(100, e.last.energy + (e.t === SHEEP ? 55 : 35));
  }
  function hurt(e, d, why, by) { if (e.dead) return; e.hp -= d; if (by) e.last = by; if (e.hp <= 0) die(e, false, why); }
  S.hurt = hurt;
  S.killIn = function (cx, cy, r) {
    for (var k = 0; k < S.ents.length; k++) { var e = S.ents[k]; if (!e.dead && Math.abs(e.x - cx) <= r && Math.abs(e.y - cy) <= r) die(e, true, 'erased'); }
  };
  function hostile(a, b) {
    if (a.t === b.t) return false;
    if (TD[a.t].mon) return b.t !== FISH;
    if (TD[a.t].civ && TD[b.t].mon) return true;
    var ca = TD[a.t].civ, cb = TD[b.t].civ;
    if (ca && cb) return a.t === ORC || b.t === ORC;
    return false;
  }
  function nearestEnt(e, pred, R) {
    var best = null, bd = R * R + 1, L = S.ents;
    for (var k = 0; k < L.length; k++) {
      var o = L[k]; if (o === e || o.dead || !pred(o)) continue;
      var dx = o.x - e.x, dy = o.y - e.y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  function findTile(e, pred, R) {
    for (var r = 1; r <= R; r++) for (var dy = -r; dy <= r; dy++) {
      var yy = e.y + dy; if (yy < 0 || yy >= H) continue;
      var edge = Math.abs(dy) === r;
      for (var dx = -r; dx <= r; dx += (edge ? 1 : 2 * r)) {
        var xx = e.x + dx; if (xx < 0 || xx >= W) continue;
        if (pred(g[yy * W + xx], xx, yy)) return [xx, yy];
        if (!edge && r === 0) break;
      }
    }
    return null;
  }
  function tryMove(e, dx, dy) {
    var nx = e.x + dx, ny = e.y + dy;
    if (!stepOk(e, nx, ny)) return false;
    e.x = nx; e.y = ny; if (dx) e.dir = dx; e.fdy = dy; return true;
  }
  function moveToward(e, tx, ty) {
    var dx = tx - e.x, dy = ty - e.y;
    var sx = dx > 0 ? 1 : (dx < 0 ? -1 : 0), sy = dy > 0 ? 1 : (dy < 0 ? -1 : 0), px = Math.abs(dx) >= Math.abs(dy);
    if (px) { if (sx && tryMove(e, sx, 0)) return true; if (sy && tryMove(e, 0, sy)) return true; }
    else { if (sy && tryMove(e, 0, sy)) return true; if (sx && tryMove(e, sx, 0)) return true; }
    var s = e.side;
    if (px) { if (tryMove(e, 0, s)) return true; if (tryMove(e, 0, -s)) { e.side = -s; return true; } }
    else { if (tryMove(e, s, 0)) return true; if (tryMove(e, -s, 0)) { e.side = -s; return true; } }
    e.fail++; return false;
  }
  function wander(e) {
    if (e.gt <= 0 || (e.wx === 0 && e.wy === 0)) {
      var d = rint(4); e.wx = D4X[d]; e.wy = D4Y[d]; e.gt = 5 + rint(25);
      if (rnd() < 0.3) { e.wx = 0; e.wy = 0; }
    }
    e.gt--;
    if ((e.wx || e.wy) && !tryMove(e, e.wx, e.wy)) { e.gt = 0; }
  }
  function adjacent(e, x, y) { return Math.abs(e.x - x) + Math.abs(e.y - y) <= 1; }

  function buildableRect(x0, y0) {
    for (var yy = y0 - 1; yy <= y0 + 4; yy++) for (var xx = x0 - 1; xx <= x0 + 5; xx++) {
      if (!inb(xx, yy) || xx < 2 || yy < 2 || xx >= W - 2 || yy >= H - 2) return false;
      if (!BUILDOK[g[yy * W + xx]]) return false;
    }
    return true;
  }
  function findSpot(tr) {
    var best = null, bd = 1e9;
    for (var n = 0; n < 40; n++) {
      var x0 = tr.hx + rint(35) - 17, y0 = tr.hy + rint(29) - 14;
      if (!buildableRect(x0, y0)) continue;
      var d = Math.abs(x0 - tr.hx) + Math.abs(y0 - tr.hy);
      if (d < bd) { bd = d; best = { x: x0, y: y0 }; }
    }
    return best;
  }
  function buildHouse(tr, x0, y0) {
    for (var yy = y0; yy < y0 + 4; yy++) for (var xx = x0; xx < x0 + 5; xx++) { g[yy * W + xx] = PLANK; lf[yy * W + xx] = 0; ov[yy * W + xx] = 0; }
    for (var k = 0; k < S.ents.length; k++) {
      var e = S.ents[k];
      if (!e.dead && e.x >= x0 && e.x < x0 + 5 && e.y >= y0 && e.y < y0 + 4) {
        var f = nearestFree(e, 8); if (f) { e.x = f[0]; e.y = f[1]; } else die(e, true, 'crush');
      }
    }
    tr.houses.push({ x: x0, y: y0 }); tr.wood -= 5; S.stats.houses++;
    if (tr.houses.length === 1) { tr.hx = x0 + 2; tr.hy = y0 + 5; }
  }
  function popCap(tr) { return 4 + tr.houses.length * 4 + (tr.race === DWARF ? 4 : 0); }

  function setGoto(e, x, y, goal) { e.mode = GOTO; e.tx = x; e.ty = y; e.goal = goal; e.fail = 0; e.gt = 0; e.gt2 = 260; }
  function thinkCiv(e) {
    var td = TD[e.t], tr = e.tribe, foe = null;
    e.tmr = 14 + rint(14);
    // nevarnost
    foe = nearestEnt(e, function (o) { return hostile(e, o) || (o.t === WOLF && (o.mode === CHASE) && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 9); }, td.sight);
    if (foe) {
      if (e.hp < td.hp * 0.3 && e.t !== ORC) { e.mode = FLEE; e.target = foe; e.gt2 = 90; return; }
      e.mode = CHASE; e.target = foe; e.gt2 = 160; return;
    }
    // lakota
    if (e.energy < 38) {
      var prey = nearestEnt(e, function (o) { return o.t === SHEEP; }, td.sight + 8);
      if (prey) { e.mode = CHASE; e.target = prey; e.gt2 = 200; return; }
      var pl = findTile(e, function (t) { return t === PLANT; }, 14);
      if (pl) { setGoto(e, pl[0], pl[1], 'eat'); return; }
    }
    // razmnoževanje
    if (tr && e.energy > 45 && e.age > 1200 && e.cd <= 0 && tr.pop < popCap(tr) && S.ents.length < S.maxEnts - 4 && rnd() < 0.2) {
      var mate = nearestEnt(e, function (o) { return o.t === e.t && o.tribe === tr && o.age > 1200 && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) < 8; }, 8);
      if (mate) {
        var c = addEnt(e.t, e.x + 1, e.y + 1, true);
        if (c) { c.tribe = tr; e.cd = 700; mate.cd = 400; e.energy -= 18; tr.pop++; }
      }
    }
    // hiša
    if (tr && tr.wood >= 5 && tr.houses.length < 12 && tr.houses.length < 1 + tr.pop * 0.6) {
      var sp = findSpot(tr);
      if (sp) { setGoto(e, sp.x + 2, sp.y + 4, 'build'); e.spot = sp; return; }
    }
    // ork ropar
    if (e.t === ORC && rnd() < 0.5) {
      var victim = null, vd = 1e9;
      S.tribes.forEach(function (t2) { if (t2.race !== ORC && t2.houses.length) { var d = Math.abs(t2.hx - e.x) + Math.abs(t2.hy - e.y); if (d < vd) { vd = d; victim = t2; } } });
      if (victim && vd < 140) { setGoto(e, victim.hx, victim.hy, 'raid'); return; }
    }
    // delo
    if (e.t === DWARF || (e.t === HUMAN && tr && tr.wood < 4 && rnd() < 0.15)) {
      var st = findTile(e, function (t) { return t === STONE || t === METAL || t === COAL; }, 12);
      if (st && (e.t === DWARF || rnd() < 0.5)) { setGoto(e, st[0], st[1], 'mine'); return; }
    }
    if (tr && tr.wood < 14 && e.t !== ELF) {
      var tree = findTile(e, function (t) { return t === LEAF || t === WOOD; }, 18);
      if (tree) { setGoto(e, tree[0], tree[1], 'chop'); return; }
    }
    if (e.t === ELF && rnd() < 0.5) {
      var gr = findTile(e, function (t) { return t === GRASS; }, 8);
      if (gr) { setGoto(e, gr[0], gr[1], 'plant'); return; }
    }
    if (e.t === ELF && tr && tr.wood < 14 && rnd() < 0.2) {
      var tr2 = findTile(e, function (t) { return t === LEAF; }, 14);
      if (tr2) { setGoto(e, tr2[0], tr2[1], 'chop'); return; }
    }
    // domov / klepet
    if (tr && rnd() < 0.5 && Math.abs(e.x - tr.hx) + Math.abs(e.y - tr.hy) > 16) { setGoto(e, tr.hx + rint(7) - 3, tr.hy + rint(7) - 3, 'home'); return; }
    e.mode = WALK; e.gt = 0;
  }
  function attack(e, v) {
    var td = TD[e.t];
    if (e.cd > 0) return;
    var dmg = td.dmg * (0.8 + rnd() * 0.5);
    if (rnd() < 0.1) dmg *= 1.8; // kritični zadetek
    if (e.t === ZOMBIE && !TD[v.t].mon && v.t !== FISH) v.infected = 1;
    e.cd = e.t === TROLL ? 42 : 28; hurt(v, dmg, e.t === WOLF ? 'wolf' : 'fight', e);
    var kb = e.t === TROLL ? 2.6 : 0.8;
    v.fx = (v.x - e.x) * kb; v.fy = (v.y - e.y) * kb;
    if (!v.dead && e.t === DEMON) v.burn = Math.max(v.burn || 0, 60);
    if (!v.dead && (TD[v.t].civ || TD[v.t].mon || v.t === WOLF) && v.mode !== CHASE && v.mode !== FLEE) { v.mode = CHASE; v.target = e; v.gt2 = 120; }
    if (!v.dead && v.t === SHEEP) { v.mode = FLEE; v.target = e; v.gt2 = 100; }
  }
  function actGoal(e) {
    var tr = e.tribe, tx = e.tx, ty = e.ty, t, i;
    switch (e.goal) {
      case 'chop':
        if (adjacent(e, tx, ty)) {
          i = ty * W + tx; t = g[i];
          if (e.cd <= 0) {
            if (t === LEAF) { g[i] = DIRT; if (tr) tr.wood += 1; e.cd = 24; }
            else if (t === WOOD) { g[i] = DIRT; if (tr) tr.wood += 3; e.cd = 30; }
            else { e.mode = IDLE; e.goal = null; return; }
            // naslednja ploščica
            var nx = findTile({ x: tx, y: ty }, function (tt) { return tt === LEAF || tt === WOOD; }, 2);
            if (nx) { e.tx = nx[0]; e.ty = nx[1]; } else { e.mode = IDLE; e.goal = null; }
          }
          return true;
        }
        break;
      case 'mine':
        if (adjacent(e, tx, ty)) {
          i = ty * W + tx; t = g[i];
          if (e.cd <= 0) {
            if (t === STONE || t === METAL || t === COAL) { g[i] = EMPTY; if (tr) tr.wood += (t === STONE ? 1 : 3); e.cd = 26; }
            var nx2 = findTile({ x: tx, y: ty }, function (tt) { return tt === STONE || tt === METAL || tt === COAL; }, 2);
            if (nx2 && rnd() < 0.8) { e.tx = nx2[0]; e.ty = nx2[1]; } else { e.mode = IDLE; e.goal = null; }
          }
          return true;
        }
        break;
      case 'plant':
        if (adjacent(e, tx, ty) || (e.x === tx && e.y === ty)) {
          if (g[ty * W + tx] === GRASS && e.cd <= 0) { g[ty * W + tx] = SEED; e.cd = 60; }
          e.mode = IDLE; e.goal = null; return true;
        }
        break;
      case 'eat':
        if (e.x === tx && e.y === ty) { if (g[ty * W + tx] === PLANT) { g[ty * W + tx] = GRASS; e.energy = Math.min(100, e.energy + 28); } e.mode = IDLE; e.goal = null; return true; }
        break;
      case 'build':
        if (e.spot && (Math.abs(e.x - (e.spot.x + 2)) <= 3 && Math.abs(e.y - (e.spot.y + 4)) <= 3 && e.y >= e.spot.y + 4)) {
          if (tr && tr.wood >= 5 && buildableRect(e.spot.x, e.spot.y)) buildHouse(tr, e.spot.x, e.spot.y);
          e.mode = IDLE; e.goal = null; e.spot = null; return true;
        }
        break;
      case 'raid':
        if (Math.abs(e.x - tx) + Math.abs(e.y - ty) < 7) {
          // podiraj hiše
          var hit = findTile(e, function (tt) { return tt === PLANK; }, 2);
          if (hit && rnd() < 0.2) { g[hit[1] * W + hit[0]] = rnd() < 0.5 ? EMPTY : ASH; }
          if (rnd() < 0.05) { e.mode = IDLE; e.goal = null; }
        }
        break;
      default:
        if (Math.abs(e.x - tx) + Math.abs(e.y - ty) <= 1) { e.mode = IDLE; e.goal = null; return true; }
    }
    return false;
  }
  function thinkAnimal(e) {
    var td = TD[e.t];
    e.tmr = 12 + rint(14);
    if (td.mon) {
      var mf = nearestEnt(e, function (o) { return hostile(e, o); }, td.sight);
      if (mf) { e.mode = CHASE; e.target = mf; e.gt2 = 200; return; }
      e.mode = WALK; return;
    }
    if (e.t === SHEEP) {
      var wf = nearestEnt(e, function (o) { return o.t === WOLF || o.t === ORC || TD[o.t].mon; }, 8);
      if (wf) { e.mode = FLEE; e.target = wf; e.gt2 = 60; return; }
      var gi = e.y * W + e.x;
      if (g[gi] === GRASS && e.energy < 70 && rnd() < 0.6) { g[gi] = DIRT; e.energy = Math.min(100, e.energy + 30); }
      if (e.energy > 75 && e.age > 1500 && S.count[SHEEP] < S.cap.sheep && rnd() < 0.05) {
        var l = addEnt(SHEEP, e.x, e.y + 1, true); if (l) e.energy -= 30;
      }
      if (e.energy < 55 && rnd() < 0.5) { var gt = findTile(e, function (t) { return t === GRASS; }, 8); if (gt) { setGoto(e, gt[0], gt[1], 'graze'); return; } }
      e.mode = WALK; return;
    }
    if (e.t === WOLF) {
      var hungry = e.energy < 70;
      var prey = nearestEnt(e, function (o) { return o.t === SHEEP || (TD[o.t].civ && e.energy < 35); }, td.sight);
      if (prey && hungry) { e.mode = CHASE; e.target = prey; e.gt2 = 220; return; }
      if (e.energy > 92 && e.age > 3000 && S.count[WOLF] < S.cap.wolf && e.cd <= 0 && rnd() < 0.05) { var w = addEnt(WOLF, e.x, e.y + 1, true); if (w) { e.energy -= 40; e.cd = 3000; } }
      e.mode = WALK; return;
    }
    if (e.t === FISH) {
      e.mode = WALK;
      if (e.energy > 70 && S.count[FISH] < S.cap.fish && rnd() < 0.02) { var f = addEnt(FISH, e.x, e.y, true); if (f) e.energy -= 30; }
      e.energy = Math.min(100, e.energy + 4);
    }
  }
  function stepEnt(e) {
    var td = TD[e.t], i = e.y * W + e.x, t;
    e.age++;
    if (e.age > td.life) { die(e, true, 'old'); return; }
    if (!td.mon) {
      e.energy -= (e.t === WOLF ? 0.006 : (td.civ ? 0.0028 : 0.003));
      if (e.energy <= 0) { e.energy = 0; hurt(e, 0.03, 'hunger'); }
    }
    var ph = (e.age + e.id) | 0;
    if (e.hp < td.hp) { // okrevanje, krvavenje ranjencev
      if (td.regen ? (ph % 40) === 0 : (e.mode !== CHASE && !td.mon && (ph % 180) === 0)) e.hp = Math.min(td.hp, e.hp + 1);
      if (!td.mon && e.t !== FISH && e.hp < td.hp * 0.35 && (ph % 50) === 0) { var bi0 = e.y * W + e.x; if (g[bi0] === EMPTY || g[bi0] === DIRT || g[bi0] === GRASS) { g[bi0] = BLOOD; lf[bi0] = 0; ax[bi0] = 0; } }
    }
    if (e.infected && (ph % 45) === 0) { hurt(e, 1, 'infection'); if (e.dead) return; }
    if (e.t === ZOMBIE && (ph % 64) === 0) { hurt(e, 0.5, 'rot'); if (e.dead) return; }
    if (e.t === DEMON && rnd() < 0.0007 && !ov[e.y * W + e.x]) putOv(e.y * W + e.x, FIRE);
    if (e.cd > 0) e.cd--;
    t = g[i];
    if (e.t !== FISH) {
      if (ov[i] === FIRE && !td.fire) e.burn = 100;
      if (e.burn > 0) { e.burn--; hurt(e, 0.22, 'fire'); if (e.dead) return; }
      if (t === LAVA && !td.fire) { hurt(e, 6, 'lava'); if (e.dead) return; }
      if (t === ACID) hurt(e, 0.8, 'acid');
      if (t === VOID) { die(e, true, 'hole'); return; }
      if (t === WATER || t === SWATER) {
        e.drown++;
        if (e.drown > 110) { hurt(e, 0.6, 'drown'); if (e.dead) return; }
        var ex = nearestFree(e, 10); if (ex && (e.drown & 3) === 0) { moveToward(e, ex[0], ex[1]); }
      } else if (e.drown > 0) e.drown--;
    } else {
      if (t !== WATER && t !== SWATER) { e.dry++; if (e.dry > 90) { die(e, true, 'dry'); return; } } else e.dry = 0;
    }
    if (!standOk(e) && e.t !== FISH && t !== WATER && t !== SWATER) {
      var fr = nearestFree(e, 8);
      if (fr) { e.x = fr[0]; e.y = fr[1]; } else { hurt(e, 1, 'crush'); return; }
    }
    // odboj
    if (e.fx || e.fy) {
      var ax_ = Math.abs(e.fx) >= Math.abs(e.fy);
      var sx = ax_ ? (e.fx > 0 ? 1 : -1) : 0, sy = ax_ ? 0 : (e.fy > 0 ? 1 : -1);
      if (Math.abs(e.fx) < 0.6 && Math.abs(e.fy) < 0.6) { e.fx = 0; e.fy = 0; }
      else {
        var ok = true;
        var nx = e.x + sx, ny = e.y + sy;
        if (nx > 0 && nx < W - 1 && ny > 0 && ny < H - 1 && (WALKL[g[ny * W + nx]] || g[ny * W + nx] === WATER)) { e.x = nx; e.y = ny; } else ok = false;
        if (ax_) e.fx -= sx; else e.fy -= sy;
        if (!ok) { e.fx = 0; e.fy = 0; }
        return;
      }
    }
    // razmišljanje
    if (--e.tmr <= 0) { if (td.civ) thinkCiv(e); else thinkAnimal(e); }
    // gibanje
    var sp = SPEED[e.t] * (e.mode === CHASE || e.mode === FLEE ? 1.5 : 1) * (e.hp < td.hp * 0.4 ? 0.7 : 1);
    if (e.t === FISH && e.mode === WALK) sp *= 0.8;
    e.mv += sp;
    while (e.mv >= 1) {
      e.mv -= 1;
      var tg;
      switch (e.mode) {
        case CHASE:
          tg = e.target;
          if (!tg || tg.dead || --e.gt2 <= 0) { e.mode = IDLE; e.tmr = 2; break; }
          if (Math.abs(tg.x - e.x) <= 1 && Math.abs(tg.y - e.y) <= 1) { attack(e, tg); }
          else if (!moveToward(e, tg.x, tg.y) && e.fail > 8) { e.mode = IDLE; e.fail = 0; }
          break;
        case FLEE:
          tg = e.target;
          if (!tg || tg.dead || --e.gt2 <= 0) { e.mode = IDLE; e.tmr = 2; break; }
          if (!moveToward(e, e.x * 2 - tg.x, e.y * 2 - tg.y)) wander(e);
          break;
        case GOTO:
          if (--e.gt2 <= 0) { e.mode = IDLE; e.goal = null; break; }
          if (!actGoal(e)) {
            if (e.fail > 10) { e.mode = IDLE; e.goal = null; e.fail = 0; e.wx = 0; e.wy = 0; e.tmr = 2; break; }
            moveToward(e, e.tx, e.ty);
          }
          break;
        default: wander(e);
      }
      if (e.dead) return;
    }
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
    for (k = 0; k < S.ents.length; k++) { var e = S.ents[k]; if (e.dead) continue; c[e.t]++; if (e.tribe) e.tribe.pop++; }
    for (k = 0; k < S.tribes.length; k++) {
      var hs = S.tribes[k].houses;
      for (var m = hs.length - 1; m >= 0; m--) if (g[(hs[m].y + 1) * W + hs[m].x + 2] !== PLANK) hs.splice(m, 1);
    }
  }
  S.recount = recount;

  // ------------------------------------------------------------ nesreče
  S.lightning = function (x, y) {
    x = Math.max(1, Math.min(W - 2, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0));
    var pts = [], cx = x, yy = Math.max(0, y - 34);
    while (yy < y) { pts.push([cx, yy]); yy++; cx += rint(3) - 1; cx = Math.max(1, Math.min(W - 2, cx)); }
    pts.push([x, y]);
    S.bolts.push({ pts: pts, ttl: 9 });
    for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) {
      var xx = x + dx, y2 = y + dy;
      if (!inb(xx, y2) || dx * dx + dy * dy > 10) continue;
      var i = y2 * W + xx, t = g[i];
      if (t === SAND && rnd() < 0.8) g[i] = GLASS;
      else if (IGN[t] > 0 && rnd() < 0.8) igniteTile(i);
      else if (t !== WATER && t !== SWATER && rnd() < 0.12) { ov[i] = FIRE; ol[i] = 6 + rint(10); }
    }
    schedule(x, y, 2, 0);
    hurtArea(x, y, 3, 60, true);
    S.flash = 10;
  };
  S.meteor = function (x, y) {
    x = x | 0; y = y | 0;
    S.drops.push({ x: x, y: y, t0: frame, t1: frame + 70, r: 9, o: 2, k: 1 });
  };
  S.bomb = function (x, y, r, opt) {
    x = x | 0; y = y | 0;
    S.drops.push({ x: x, y: y, t0: frame, t1: frame + 55, r: r, o: opt || 0, k: 2 });
  };
  S.tornado = function (x, y) { S.tornados.push({ x: x, y: y, t: 700, vx: rnd() - 0.5, vy: rnd() - 0.5 }); };
  S.blackhole = function (x, y) { S.holes.push({ x: x, y: y, t: 420 }); };
  S.earthquake = function (x, y) { S.quake = { t: 220, x: x | 0, y: y | 0, d: 0 }; };
  function updateDisasters() {
    var k, n;
    // vreme
    var wt = S.weather;
    if (wt.rain || wt.acid || wt.snow) {
      for (n = 0; n < 18; n++) {
        var i = (rnd() * NC) | 0, t = g[i];
        if (wt.snow) { if (t === DIRT || t === GRASS || t === SAND || t === EMPTY || t === ASH || t === SEED) { if (rnd() < 0.15) { g[i] = SNOW; lf[i] = 0; ax[i] = 0; } } if (ov[i] === FIRE) ov[i] = 0; }
        else if (wt.acid) { if (DISS[t] > 0 && rnd() < DISS[t] * 0.08) { g[i] = EMPTY; } }
        else if (wt.rain) { if (ov[i] === FIRE && rnd() < 0.5) ov[i] = 0; }
      }
      if (wt.acid) for (k = 0; k < S.ents.length; k++) { var ee = S.ents[k]; if (!ee.dead && ee.t !== FISH && rnd() < 0.02) hurt(ee, 1.5, 'acid'); }
    }
    // padajoče bombe/meteorji
    for (k = S.drops.length - 1; k >= 0; k--) {
      var dr = S.drops[k];
      if (dr.t1 <= frame) { S.drops.splice(k, 1); explode(dr.x, dr.y, dr.r, dr.o); }
    }
    // tornado
    for (k = S.tornados.length - 1; k >= 0; k--) {
      var tn = S.tornados[k];
      tn.t--; tn.vx += (rnd() - 0.5) * 0.1; tn.vy += (rnd() - 0.5) * 0.1;
      tn.vx = Math.max(-0.5, Math.min(0.5, tn.vx)); tn.vy = Math.max(-0.5, Math.min(0.5, tn.vy));
      tn.x += tn.vx; tn.y += tn.vy;
      if (tn.x < 3 || tn.x > W - 3) tn.vx = -tn.vx; if (tn.y < 3 || tn.y > H - 3) tn.vy = -tn.vy;
      tn.x = Math.max(2, Math.min(W - 3, tn.x)); tn.y = Math.max(2, Math.min(H - 3, tn.y));
      for (n = 0; n < 14; n++) {
        var qx = Math.round(tn.x + (rnd() - 0.5) * 13), qy = Math.round(tn.y + (rnd() - 0.5) * 13);
        if (!inb(qx, qy)) continue;
        var qi = qy * W + qx, qt = g[qi];
        if (qt === SAND || qt === ASH || qt === SNOW || qt === SEED || qt === PLANT || qt === LEAF || qt === GRASS || qt === SALT || qt === GUNP) {
          if (rnd() < 0.3) { spawnDebris(qx, qy, qt === GRASS ? DIRT : qt, qx - tn.x + 0.1, qy - tn.y, 1); g[qi] = (qt === GRASS || qt === LEAF) ? DIRT : EMPTY; ov[qi] = 0; }
        } else if ((qt === WOOD || qt === PLANK) && rnd() < 0.02) { g[qi] = EMPTY; spawnDebris(qx, qy, qt, qx - tn.x, qy - tn.y, 1); }
        if (ov[qi] === SMOKE || ov[qi] === STEAM) ov[qi] = 0;
      }
      for (n = 0; n < S.ents.length; n++) {
        var te = S.ents[n]; if (te.dead) continue;
        var tdx = tn.x - te.x, tdy = tn.y - te.y, tdd = Math.sqrt(tdx * tdx + tdy * tdy);
        if (tdd < 9) { if (rnd() < 0.3) { te.fx = -tdy * 0.5 + tdx * 0.3; te.fy = tdx * 0.5 + tdy * 0.3; } hurt(te, 0.3, 'tornado'); }
      }
      if (tn.t <= 0) S.tornados.splice(k, 1);
    }
    // črne luknje
    for (k = S.holes.length - 1; k >= 0; k--) {
      var bh = S.holes[k];
      bh.t--;
      for (n = 0; n < S.ents.length; n++) {
        var he = S.ents[n]; if (he.dead) continue;
        var hdx = bh.x - he.x, hdy = bh.y - he.y, hd = Math.sqrt(hdx * hdx + hdy * hdy);
        if (hd < 2) { die(he, true, 'hole'); continue; }
        if (hd < 16 && (frame & 3) === 0) { he.x += hdx > 0 ? 1 : (hdx < 0 ? -1 : 0); he.y += hdy > 0 ? 1 : (hdy < 0 ? -1 : 0); he.x = Math.max(1, Math.min(W - 2, he.x)); he.y = Math.max(1, Math.min(H - 2, he.y)); }
      }
      for (n = 0; n < 10; n++) {
        var ra = rnd() * 6.2832, rr = rnd() * 9;
        var hx = Math.round(bh.x + Math.cos(ra) * rr), hy = Math.round(bh.y + Math.sin(ra) * rr);
        if (!inb(hx, hy)) continue;
        var hi = hy * W + hx, ht = g[hi];
        if (rr < 2.8 && ht !== WALL) { g[hi] = EMPTY; ov[hi] = 0; }
        else if (ht !== WALL && ht !== VOID && (KIND[ht] === K_POW || ht === LEAF || ht === GRASS || ht === PLANT) && rnd() < 0.25) { g[hi] = EMPTY; }
      }
      if (bh.t <= 0) S.holes.splice(k, 1);
    }
    // potres
    if (S.quake) {
      var q = S.quake; q.t--;
      S.shake = Math.max(S.shake, 16);
      if ((q.t % 8) === 0) {
        var ang = rnd() * 6.2832, cx = q.x, cy = q.y, len = 14 + rint(18);
        for (n = 0; n < len; n++) {
          cx += Math.cos(ang) * 1.0; cy += Math.sin(ang) * 1.0; ang += (rnd() - 0.5) * 0.7;
          var rx = Math.round(cx), ry = Math.round(cy);
          if (!inb(rx, ry)) break;
          var ri = ry * W + rx, rt = g[ri];
          if (rt !== WALL && rt !== VOID && rt !== CLONE) { g[ri] = EMPTY; lf[ri] = 0; ov[ri] = 0; }
        }
      }
      for (n = 0; n < 14; n++) {
        var ex = q.x + rint(61) - 30, ey = q.y + rint(61) - 30;
        if (!inb(ex, ey)) continue;
        var ei = ey * W + ex, et = g[ei];
        if ((et === PLANK || et === GLASS) && rnd() < 0.08) { g[ei] = EMPTY; spawnDebris(ex, ey, et === GLASS ? SAND : et, rnd() - 0.5, rnd() - 0.5, 1); }
        else if (et === STONE && rnd() < 0.01) g[ei] = EMPTY;
      }
      for (n = 0; n < S.ents.length; n++) { var qe = S.ents[n]; if (!qe.dead && qe.t !== FISH && rnd() < 0.004) hurt(qe, 2, 'quake'); }
      if (q.t <= 0) S.quake = null;
    }
    for (k = S.bolts.length - 1; k >= 0; k--) { if (--S.bolts[k].ttl <= 0) S.bolts.splice(k, 1); }
    if (S.flash > 0) S.flash = Math.max(0, S.flash - 1);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - 1);
  }

  // ------------------------------------------------------------ korak
  S.step = function () {
    frame++;
    runPending();
    updateBlasts();
    updateParts();
    updatePlumes();
    updateDisasters();
    updateOverlay();
    sample();
    stepEnts();
    if ((frame % 60) === 0) recount();
  };

  // ------------------------------------------------------------ orodja
  S.paint = function (cx, cy, r, e, prob) {
    var r2 = r * r + 0.5;
    for (var dy = -r; dy <= r; dy++) {
      var y = cy + dy; if (y < 0 || y >= H) continue;
      for (var dx = -r; dx <= r; dx++) {
        var x = cx + dx; if (x < 0 || x >= W || dx * dx + dy * dy > r2) continue;
        var i = y * W + x;
        if (e === 0) { g[i] = EMPTY; lf[i] = 0; ax[i] = 0; ov[i] = 0; continue; }
        if (prob < 1 && rnd() >= prob) continue;
        if (OVL[e]) { if (e === FIRE) { var tt = g[i]; if (tt === WATER || tt === SWATER) continue; } putOv(i, e); }
        else {
          if (g[i] === e) continue;
          g[i] = e; lf[i] = 0; ax[i] = 0;
          if (e === WATER || e === SWATER || e === LAVA || e === ACID || e === OIL) { ov[i] = (e === LAVA) ? 0 : ov[i]; if (e === WATER) ov[i] = 0; }
          if (e === LAVA) { ax[i] = 0; lf[i] = 0; }
        }
      }
    }
  };
  S.clear = function () {
    g.fill(EMPTY); lf.fill(0); ax.fill(0); ov.fill(0); ol.fill(0);
    S.ents.length = 0; S.tribes.length = 0; S.parts.length = 0; S.bolts.length = 0; S.pend.length = 0; S.blasts.length = 0; S.plumes.length = 0; S.drops.length = 0;
    S.tornados.length = 0; S.holes.length = 0; S.quake = null; S.nextTribe = 0;
    S.weather.rain = S.weather.acid = S.weather.snow = 0;
    for (var k = 0; k < S.count.length; k++) S.count[k] = 0;
  };
  S.set = function (x, y, e) { if (inb(x, y)) { if (OVL[e]) putOv(y * W + x, e); else putTile(y * W + x, e); } };
  S.get = function (x, y) { return inb(x, y) ? g[y * W + x] : WALL; };

  // ------------------------------------------------------------ generator zemljevidov
  var NZ = new Float32Array(64 * 64);
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) << 6, y1 = ((yi + 1) & 63) << 6;
    var a = NZ[y0 | x0], b = NZ[y0 | x1], c = NZ[y1 | x0], d = NZ[y1 | x1];
    var u = a + (b - a) * sx, v = c + (d - c) * sx;
    return u + (v - u) * sy;
  }
  function fbm(x, y) { return 0.5 * vnoise(x, y) + 0.25 * vnoise(x * 2 + 7.3, y * 2 + 3.1) + 0.15 * vnoise(x * 4 + 11.7, y * 4 + 19.3) + 0.1 * vnoise(x * 8 + 5.9, y * 8 + 13.1); }
  function quantiles(h) {
    var hist = new Float32Array(256), mn = 1e9, mx = -1e9, i;
    for (i = 0; i < h.length; i++) { if (h[i] < mn) mn = h[i]; if (h[i] > mx) mx = h[i]; }
    var sc = 255 / Math.max(1e-6, mx - mn);
    for (i = 0; i < h.length; i++) hist[Math.floor((h[i] - mn) * sc)]++;
    return function (q) { var acc = 0, tgt = q * h.length; for (var b = 0; b < 256; b++) { acc += hist[b]; if (acc >= tgt) return mn + (b + 1) / sc; } return mx; };
  }
  var MAPCFG = {
    archipelago: { f: 0.045, wf: 0.5, bf: 0.05, mf: 0.05, sf: 0.01, fall: 0.5, beach: SAND, low: GRASS, patch: DIRT, peak: SNOW, trees: 0.3, sheep: 8, wolf: 2, fish: 16 },
    continent: { f: 0.035, wf: 0.32, bf: 0.04, mf: 0.12, sf: 0.04, fall: 0.9, beach: SAND, low: GRASS, patch: DIRT, peak: SNOW, trees: 0.32, sheep: 10, wolf: 3, fish: 14 },
    plains: { f: 0.04, wf: 0.0, bf: 0, mf: 0.03, sf: 0.0, fall: 0, beach: SAND, low: GRASS, patch: DIRT, peak: STONE, trees: 0.09, sheep: 14, wolf: 3, fish: 10, river: 1 },
    desert: { f: 0.05, wf: 0.03, bf: 0.02, mf: 0.1, sf: 0.0, fall: 0, beach: SAND, low: SAND, patch: DIRT, peak: STONE, trees: 0.0, sheep: 3, wolf: 2, fish: 4, oasis: 1 },
    ice: { f: 0.045, wf: 0.14, bf: 0.03, mf: 0.12, sf: 0.04, fall: 0.3, beach: SNOW, low: SNOW, patch: ICE, peak: SNOW, trees: 0.12, sheep: 4, wolf: 5, fish: 8, treeOn: SNOW, froze: 1 },
    volcano: { f: 0.05, wf: 0.14, bf: 0.03, mf: 0.05, sf: 0.0, fall: 0.5, beach: ASH, low: DIRT, patch: ASH, peak: STONE, trees: 0.04, sheep: 2, wolf: 1, fish: 6, vol: 1 },
    jungle: { f: 0.06, wf: 0.1, bf: 0.02, mf: 0.03, sf: 0.0, fall: 0.2, beach: SAND, low: GRASS, patch: DIRT, peak: STONE, trees: 0.95, sheep: 5, wolf: 4, fish: 10, river: 1, bush: 1 },
    ocean: { f: 0.05, wf: 0.8, bf: 0.03, mf: 0.01, sf: 0.0, fall: 0.6, beach: SAND, low: GRASS, patch: DIRT, peak: STONE, trees: 0.3, sheep: 3, wolf: 1, fish: 40 },
    field: { f: 0.05, wf: 0.0, bf: 0, mf: 0.0, sf: 0.0, fall: 0, beach: SAND, low: GRASS, patch: DIRT, peak: STONE, trees: 0.06, sheep: 8, wolf: 1, fish: 0 }
  };
  S.generate = function (sd, map) {
    if (sd) rs = sd | 0;
    var C = MAPCFG[map] || MAPCFG.archipelago;
    if (!MAPCFG[map]) map = 'archipelago';
    S.clear();
    var i, x, y, MA = Math.max(1, (W * H) / (130 * 208));
    for (i = 0; i < NZ.length; i++) NZ[i] = rnd();
    var ox = rnd() * 50, oy = rnd() * 50, h = new Float32Array(NC), ridge = new Float32Array(NC), pat = new Float32Array(NC);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var nx = x / W - 0.5, ny = y / H - 0.5, dd = Math.sqrt(nx * nx * 4 + ny * ny * 4) * 0.7071;
      i = y * W + x;
      h[i] = fbm(ox + x * C.f, oy + y * C.f) - C.fall * dd * dd * 0.9;
      ridge[i] = Math.abs(fbm(ox + 40 + x * 0.035, oy + 20 + y * 0.035) - 0.5);
      pat[i] = fbm(ox + 90 + x * 0.09, oy + 60 + y * 0.09);
    }
    var Q = quantiles(h);
    var qW = C.wf > 0 ? Q(C.wf) : -1e9, qB = C.wf > 0 ? Q(C.wf + C.bf) : -1e9, qM = C.mf > 0 ? Q(1 - C.mf) : 1e9, qS = C.sf > 0 ? Q(1 - C.sf) : 1e9;
    var qP = Q(0.5);
    var vcs = [];
    if (C.vol) { var nvc = Math.max(1, Math.round(MA / 2)); for (i = 0; i < nvc; i++) vcs.push({ x: Math.floor(W * (0.2 + 0.6 * rnd())), y: Math.floor(H * (0.2 + 0.6 * rnd())) }); }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x;
      var hh = h[i], e;
      if (hh < qW) e = C.froze && pat[i] < 0.62 ? ICE : WATER;
      else if (hh < qB) e = C.beach;
      else if (hh > qS) e = C.peak === SNOW ? SNOW : STONE;
      else if (hh > qM) e = STONE;
      else e = pat[i] > 0.6 && C.patch ? C.patch : C.low;
      if (C.river && ridge[i] < 0.018 && e !== STONE) e = WATER;
      else if (C.river && ridge[i] < 0.03 && e !== STONE && e !== WATER) e = SAND;
      if (C.vol) {
        for (var vq = 0; vq < vcs.length; vq++) {
          var vd = Math.sqrt((x - vcs[vq].x) * (x - vcs[vq].x) + (y - vcs[vq].y) * (y - vcs[vq].y));
          if (vd < 6) { e = LAVA; break; }
          else if (vd < 15 + (pat[i] - 0.5) * 12) { e = STONE; break; }
          else if (vd < 24 && pat[i] > 0.5 && e !== WATER) e = ASH;
        }
      }
      g[i] = e;
      if (e === LAVA) { lf[i] = 0; ax[i] = 1; }
    }
    if (C.vol) for (var vk = 0; vk < vcs.length; vk++) { // lavni tokovi iz kraterja
      var vc = vcs[vk];
      for (var st = 0; st < 5; st++) {
        var an0 = rnd() * 6.2832, px0 = vc.x + Math.cos(an0) * 6, py0 = vc.y + Math.sin(an0) * 6, len = 18 + rint(26);
        for (var ln = 0; ln < len; ln++) {
          an0 += (rnd() - 0.5) * 0.5; px0 += Math.cos(an0); py0 += Math.sin(an0);
          var lx = Math.round(px0), ly = Math.round(py0);
          if (!inb(lx, ly) || g[ly * W + lx] === WATER) break;
          g[ly * W + lx] = LAVA; lf[ly * W + lx] = 0; ax[ly * W + lx] = (ln % 3 === 0) ? 1 : 0; if (!ax[ly * W + lx]) lf[ly * W + lx] = 1;
        }
      }
    }
    if (C.oasis) { // oaze: jezerca z zelenjem
      for (var o = 0, no = Math.round(3 * MA); o < no; o++) {
        var cx = 12 + rint(W - 24), cy = 12 + rint(H - 24), rr = 3 + rint(3);
        for (y = cy - rr - 4; y <= cy + rr + 4; y++) for (x = cx - rr - 4; x <= cx + rr + 4; x++) {
          if (!inb(x, y)) continue;
          var od = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
          if (od < rr) g[y * W + x] = WATER; else if (od < rr + 3.5) g[y * W + x] = (rnd() < 0.85 ? GRASS : SAND);
        }
      }
    }
    if (C.wf > 0 && !C.froze) { // obala: trava ob vodi, v puščavi pesek
    }
    // rude v kamnu
    for (i = 0; i < NC; i++) if (g[i] === STONE && rnd() < 0.012) g[i] = rnd() < 0.6 ? COAL : METAL;
    // grmovje
    if (C.bush) for (i = 0; i < NC; i++) if (g[i] === GRASS && rnd() < 0.03) g[i] = PLANT;
    // drevesa
    var treeOn = C.treeOn || GRASS;
    if (C.trees > 0) {
      for (y = 3; y < H - 3; y++) for (x = 3; x < W - 3; x++) {
        i = y * W + x;
        if (g[i] !== treeOn) continue;
        var tn = vnoise(ox + x * 0.12 + 5, oy + y * 0.12 + 9);
        if (rnd() > C.trees * 0.14 * (0.3 + tn * 1.3)) continue;
        var near = false;
        for (var a = -2; a <= 2 && !near; a++) for (var b = -2; b <= 2; b++) { var tt = g[(y + b) * W + x + a]; if (tt === WOOD) { near = true; break; } }
        if (!near) growTree(x, y);
      }
    }
    if (map === 'desert') for (i = 0; i < NC; i++) if (g[i] === SAND && rnd() < 0.004) g[i] = PLANT;
    // živali
    function landSpot(pred) {
      for (var tries = 0; tries < 400; tries++) {
        var px = 4 + rint(W - 8), py = 4 + rint(H - 8);
        if (pred(g[py * W + px])) return [px, py];
      }
      return null;
    }
    var k, sp;
    var sc = Math.round;
    for (k = 0; k < sc(C.sheep * MA); k++) { sp = landSpot(function (t) { return t === GRASS || t === SNOW || t === SAND; }); if (sp) addEnt(SHEEP, sp[0], sp[1]); }
    for (k = 0; k < sc(C.wolf * MA); k++) { sp = landSpot(function (t) { return t === GRASS || t === SNOW || t === SAND || t === ASH; }); if (sp) addEnt(WOLF, sp[0], sp[1]); }
    for (k = 0; k < sc(C.fish * MA); k++) { sp = landSpot(function (t) { return t === WATER; }); if (sp) addEnt(FISH, sp[0], sp[1]); }
    if (map === 'volcano') for (k = 0; k < Math.round(3 * MA); k++) { sp = landSpot(function (t) { return t === STONE; }); if (sp) { var de = addEnt(DWARF, sp[0], sp[1]); } }
    S.recount();
    for (var q = 0; q < S.ents.length; q++) S.ents[q].age = 2000;
  };
  S.surfaceY = function () { return 0; };
  return S;
}
var API = { createTopSim: createTopSim, TOP_MAPS: TOP_MAPS };
root.SandWorldTop = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);

/* SandWorld - proceduralne pixel-art slikice (16x16) za snovi, bitja in moči */
(function () {
'use strict';
var SW = window.SandWorld, EL = SW.EL, T = SW.T, KIND = SW.KIND;
var S = 16;
var cache = {};

function hash(x, y, s) { var h = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function clamp(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }
function rgb(c, k) { k = k === undefined ? 1 : k; return 'rgb(' + clamp(c[0] * k) + ',' + clamp(c[1] * k) + ',' + clamp(c[2] * k) + ')'; }
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function newCtx() { var c = document.createElement('canvas'); c.width = S; c.height = S; return c.getContext('2d'); }
function P(ctx, x, y, col) { if (x < 0 || y < 0 || x >= S || y >= S) return; ctx.fillStyle = col; ctx.fillRect(x | 0, y | 0, 1, 1); }
function R(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
function line(ctx, x0, y0, x1, y1, col) {
  var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, er = dx - dy;
  for (var n = 0; n < 60; n++) {
    P(ctx, x0, y0, col);
    if (x0 === x1 && y0 === y1) break;
    var e2 = 2 * er;
    if (e2 > -dy) { er -= dy; x0 += sx; }
    if (e2 < dx) { er += dx; y0 += sy; }
  }
}
function disc(ctx, cx, cy, r, colFn) {
  for (var y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
    var d = Math.sqrt((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy));
    if (d <= r) P(ctx, x, y, typeof colFn === 'function' ? colFn(x, y, d / r) : colFn);
  }
}
function bitmap(ctx, rows, pal, ox, oy) {
  for (var y = 0; y < rows.length; y++) for (var x = 0; x < rows[y].length; x++) {
    var ch = rows[y][x]; if (ch === '.' || ch === ' ') continue;
    P(ctx, x + ox, y + oy, pal[ch] || '#f0f');
  }
}
function done(ctx) { return ctx.canvas.toDataURL(); }

// ---- prah
function powderIcon(id, c) {
  var ctx = newCtx(), s = id * 7;
  var dark = rgb(c, 0.72), mid = rgb(c, 1), lite = rgb(c, 1.2 + (id === 5 ? 0.1 : 0));
  for (var y = 4; y < 15; y++) {
    var hw = (y - 3) * 0.78 + 1;
    for (var x = 0; x < S; x++) {
      var dx = x + 0.5 - 8; if (Math.abs(dx) > hw) continue;
      var r = hash(x, y, s), col = mid;
      if (r < 0.28) col = dark; else if (r > 0.78) col = lite;
      if (dx < -hw + 1.5 && y > 6) col = lite;
      if (dx > hw - 1.5 && y > 6) col = dark;
      P(ctx, x, y, col);
    }
  }
  if (id === EL.SNOW || id === EL.SALT) { P(ctx, 6, 8, '#fff'); P(ctx, 10, 11, '#fff'); P(ctx, 8, 6, '#fff'); P(ctx, 5, 12, '#fff'); }
  if (id === EL.COAL) { P(ctx, 7, 9, '#7a7a88'); P(ctx, 10, 11, '#6a6a78'); P(ctx, 5, 12, '#7a7a88'); }
  if (id === EL.GUNP) { P(ctx, 7, 9, '#c8a050'); P(ctx, 10, 12, '#c8a050'); }
  if (id === EL.SEED) { // zrna
    ctx.clearRect(0, 0, S, S);
    [[4, 9], [8, 6], [10, 11], [6, 12], [11, 7]].forEach(function (p) { P(ctx, p[0], p[1], '#a8cc3c'); P(ctx, p[0] + 1, p[1], '#8cb02a'); P(ctx, p[0], p[1] + 1, '#6e9420'); P(ctx, p[0] + 1, p[1] + 1, '#6e9420'); P(ctx, p[0], p[1], '#d4ec68'); });
  }
  return done(ctx);
}
// ---- tekočina
function liquidIcon(id, c) {
  var ctx = newCtx(), s = id * 5;
  var dark = rgb(c, 0.7), mid = rgb(c, 1), lite = rgb(c, 1.3);
  // kaplja
  var drop = [[8, 0], [7, 1], [8, 1], [7, 2], [8, 2], [9, 2], [6, 3], [7, 3], [8, 3], [9, 3], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [7, 5], [8, 5], [9, 5]];
  drop.forEach(function (p) { P(ctx, p[0], p[1], mid); });
  P(ctx, 7, 3, lite); P(ctx, 7, 4, lite); P(ctx, 9, 5, dark); P(ctx, 10, 4, dark);
  // bazen
  for (var x = 0; x < S; x++) {
    var top = 8 + Math.round(Math.sin(x * 0.9 + id) * 0.9);
    for (var y = top; y < 15; y++) {
      var r = hash(x, y, s), col = mid;
      if (y === top) col = lite; else if (y > 12) col = dark; else if (r > 0.85) col = lite; else if (r < 0.15) col = dark;
      if ((x < 1 || x > 14) && y > top + 1) continue;
      P(ctx, x, y, col);
    }
  }
  if (id === EL.LAVA) { for (var k = 0; k < 6; k++) { P(ctx, 2 + k * 2, 9 + (k & 1) * 2, '#ffe066'); } P(ctx, 5, 11, '#5a1a08'); P(ctx, 10, 10, '#5a1a08'); }
  if (id === EL.ACID || id === EL.NITRO) { P(ctx, 4, 10, '#e8ffd0'); P(ctx, 11, 11, '#e8ffd0'); P(ctx, 8, 9, '#e8ffd0'); }
  if (id === EL.WATER || id === EL.SWATER) { P(ctx, 4, 9, '#cfe8ff'); P(ctx, 5, 9, '#cfe8ff'); P(ctx, 10, 11, '#cfe8ff'); P(ctx, 11, 11, '#cfe8ff'); }
  if (id === EL.OIL) { P(ctx, 4, 9, '#8855aa'); P(ctx, 5, 10, '#4488aa'); P(ctx, 10, 9, '#aa8844'); }
  return done(ctx);
}
// ---- plini
function cloud(ctx, c, k) {
  var pts = [[5, 9, 3.4], [10, 9, 3.4], [8, 6, 3.6], [3, 11, 2.6], [12, 11, 2.6], [8, 11, 3.4]];
  pts.forEach(function (p, n) { disc(ctx, p[0], p[1], p[2], function (x, y, d) { return rgb(c, k * (1.18 - d * 0.5 - (y > 10 ? 0.12 : 0))); }); });
}
function gasIcon(id, c) {
  var ctx = newCtx();
  if (id === EL.FIRE) {
    var rows = [
      '.......o........', '.......oo.......', '......ooo.......', '.....oooor......', '.....ooorr.o....', '....ooooyrro....', '...oooyyyrro....', '...ooyyyyyrro...',
      '..oooyyyyyyro...', '..ooyywwwyyoo...', '..ooyywwwwyoo...', '..ooyywwwwyoo...', '...ooyywwyyoo...', '...rooyyyyoor...', '....rroooorr....', '.....rrrrrr.....'
    ];
    bitmap(ctx, rows, { o: '#ff7a1a', r: '#d83a0a', y: '#ffc933', w: '#fff3a8' }, 0, 0);
    return done(ctx);
  }
  if (id === EL.GAS) {
    cloud(ctx, [190, 150, 226], 1);
    P(ctx, 6, 8, '#fff'); P(ctx, 10, 10, '#fff'); P(ctx, 8, 12, '#e6c8ff');
    return done(ctx);
  }
  cloud(ctx, c, id === EL.SMOKE ? 0.9 : 1.05);
  if (id === EL.STEAM) { P(ctx, 6, 14, '#cfe0ff'); P(ctx, 9, 13, '#cfe0ff'); P(ctx, 8, 15, '#cfe0ff'); P(ctx, 11, 14, '#cfe0ff'); }
  return done(ctx);
}
// ---- trdno
function blockBase(ctx, c, s, flat) {
  var dark = rgb(c, 0.66), lite = rgb(c, 1.28);
  for (var y = 1; y < 15; y++) for (var x = 1; x < 15; x++) {
    var r = hash(x, y, s), col = rgb(c, 0.9 + r * 0.22);
    if (!flat) { if (y === 1 || x === 1) col = lite; else if (y === 14 || x === 14) col = dark; }
    P(ctx, x, y, col);
  }
}
function solidIcon(id, c) {
  var ctx = newCtx(), s = id * 3;
  switch (id) {
    case EL.STONE:
      blockBase(ctx, c, s);
      line(ctx, 3, 5, 7, 8, rgb(c, 0.55)); line(ctx, 7, 8, 6, 12, rgb(c, 0.55)); line(ctx, 10, 3, 12, 7, rgb(c, 0.55));
      P(ctx, 5, 4, rgb(c, 1.4)); P(ctx, 11, 11, rgb(c, 1.4)); P(ctx, 4, 10, rgb(c, 1.35));
      break;
    case EL.WOOD:
      blockBase(ctx, c, s, true);
      for (var x = 2; x < 14; x += 3) line(ctx, x, 2, x, 13, rgb(c, 0.7));
      disc(ctx, 8, 8, 3, function (xx, yy, d) { return rgb(c, d > 0.55 ? 0.62 : 1.1); }); P(ctx, 8, 8, rgb(c, 0.5));
      R(ctx, 1, 1, 14, 1, rgb(c, 1.3)); R(ctx, 1, 14, 14, 1, rgb(c, 0.55));
      break;
    case EL.PLANK:
      blockBase(ctx, c, s, true);
      R(ctx, 1, 5, 14, 1, rgb(c, 0.55)); R(ctx, 1, 10, 14, 1, rgb(c, 0.55)); R(ctx, 1, 1, 14, 1, rgb(c, 1.3)); R(ctx, 1, 14, 14, 1, rgb(c, 0.6));
      P(ctx, 3, 3, '#554'); P(ctx, 12, 3, '#554'); P(ctx, 3, 8, '#554'); P(ctx, 12, 8, '#554'); P(ctx, 3, 12, '#554'); P(ctx, 12, 12, '#554');
      break;
    case EL.LEAF:
      disc(ctx, 8, 8, 7, function (x, y, d) { var r = hash(x, y, s); return rgb(c, (r > 0.7 ? 1.35 : (r < 0.3 ? 0.7 : 1)) * (1.15 - d * 0.35)); });
      P(ctx, 5, 5, '#a8e070'); P(ctx, 10, 6, '#a8e070'); P(ctx, 7, 10, '#a8e070');
      break;
    case EL.GRASS:
      blockBase(ctx, [122, 82, 46], s);
      R(ctx, 1, 1, 14, 4, rgb(c, 1)); for (var gx = 1; gx < 15; gx++) { if (hash(gx, 0, s) > 0.4) P(ctx, gx, 5, rgb(c, 0.9)); if (hash(gx, 1, s) > 0.6) P(ctx, gx, 6, rgb(c, 0.8)); P(ctx, gx, 1, rgb(c, 1.3)); }
      break;
    case EL.PLANT:
      line(ctx, 8, 15, 8, 5, '#2f8a3a'); line(ctx, 8, 11, 4, 8, '#3caa50'); line(ctx, 8, 9, 12, 6, '#3caa50'); line(ctx, 8, 13, 12, 11, '#3caa50'); line(ctx, 8, 13, 4, 12, '#3caa50');
      disc(ctx, 8, 4, 2.2, '#f0507a'); P(ctx, 8, 4, '#ffe066'); P(ctx, 4, 8, '#8ee08a'); P(ctx, 12, 6, '#8ee08a');
      break;
    case EL.METAL:
      blockBase(ctx, c, s, false);
      line(ctx, 3, 12, 11, 4, rgb(c, 1.4)); line(ctx, 4, 12, 12, 4, rgb(c, 1.25));
      P(ctx, 3, 3, '#667'); P(ctx, 12, 3, '#667'); P(ctx, 3, 12, '#667'); P(ctx, 12, 12, '#667');
      break;
    case EL.GLASS:
      blockBase(ctx, c, s, false);
      R(ctx, 2, 2, 12, 12, 'rgba(210,245,255,.35)');
      line(ctx, 3, 8, 8, 3, '#fff'); line(ctx, 3, 11, 11, 3, 'rgba(255,255,255,.7)'); P(ctx, 12, 12, '#fff');
      break;
    case EL.ICE:
      blockBase(ctx, c, s, false);
      line(ctx, 2, 14, 14, 2, rgb(c, 1.35)); line(ctx, 8, 2, 8, 14, rgb(c, 0.8)); line(ctx, 2, 8, 14, 8, rgb(c, 0.85)); P(ctx, 4, 4, '#fff'); P(ctx, 11, 11, '#fff'); P(ctx, 5, 10, '#fff');
      break;
    case EL.WALL:
      blockBase(ctx, c, s, true);
      R(ctx, 1, 5, 14, 1, '#1c1c28'); R(ctx, 1, 10, 14, 1, '#1c1c28');
      R(ctx, 8, 1, 1, 4, '#1c1c28'); R(ctx, 4, 6, 1, 4, '#1c1c28'); R(ctx, 12, 6, 1, 4, '#1c1c28'); R(ctx, 8, 11, 1, 3, '#1c1c28');
      R(ctx, 1, 1, 14, 1, rgb(c, 1.4));
      break;
    case EL.TNT:
      blockBase(ctx, c, s, false);
      R(ctx, 1, 6, 14, 4, '#f0e8d8');
      R(ctx, 3, 7, 3, 1, '#222'); R(ctx, 4, 7, 1, 3, '#222'); R(ctx, 7, 7, 1, 3, '#222'); R(ctx, 8, 7, 1, 1, '#222'); R(ctx, 9, 8, 1, 2, '#222'); R(ctx, 11, 7, 3, 1, '#222'); R(ctx, 12, 7, 1, 3, '#222');
      line(ctx, 8, 1, 10, 0, '#c8a860'); P(ctx, 11, 0, '#ffe066');
      break;
    case EL.FUSE:
      for (var q = 0; q < 14; q++) { var yy = 14 - q; var xx = 3 + Math.round(Math.sin(q * 0.8) * 3) + (q > 7 ? 4 : 0); P(ctx, xx, yy, '#c4a45c'); P(ctx, xx + 1, yy, '#8a7036'); }
      P(ctx, 11, 1, '#ff9a20'); P(ctx, 12, 0, '#ffe066'); P(ctx, 10, 0, '#ffe066'); P(ctx, 12, 2, '#ffe066');
      break;
    case EL.VOID:
      disc(ctx, 8, 8, 7, function (x, y, d) { var r = hash(x, y, s); return rgb([40, 0, 70], (1.3 - d * 0.9) * (0.8 + r * 0.4)); });
      for (var a = 0; a < 14; a++) { var an = a * 0.55; P(ctx, 8 + Math.cos(an) * (a * 0.45), 8 + Math.sin(an) * (a * 0.45), '#b070ff'); }
      P(ctx, 8, 8, '#000');
      break;
    case EL.CLONE:
      blockBase(ctx, c, s, false);
      R(ctx, 3, 3, 6, 6, rgb(c, 0.6)); R(ctx, 7, 7, 6, 6, rgb(c, 1.2)); R(ctx, 8, 8, 4, 4, rgb(c, 0.85));
      break;
    default: blockBase(ctx, c, s);
  }
  return done(ctx);
}

// ---- bitja
var PAL = {
  H: { h: '#6b4423', s: '#f0c8a0', e: '#222', b: '#e04040', p: '#3a3a55', k: '#a0522d' },
  E: { g: '#e8c84a', s: '#d6f0ce', e: '#222', c: '#3a9a50', d: '#2a7040', p: '#e8e0b0' },
  O: { g: '#5aa046', d: '#3a7030', e: '#ffd020', w: '#f4f4e8', a: '#6a5040', b: '#8a7060', r: '#5a2020' },
  D: { c: '#9a9aa6', s: '#e8ac84', e: '#222', r: '#d86a20', b: '#c85a14', t: '#8a5a30', k: '#555568', y: '#e8c050' },
  S: { w: '#f8f8f8', x: '#d4d8e4', d: '#4a4448', e: '#111' },
  W: { g: '#8a909c', d: '#5a606c', l: '#b8bec8', e: '#ffd020', n: '#2a2a30', t: '#6a707c' },
  F: { y: '#ecf478', o: '#aac446', d: '#7a9430', e: '#222', w: '#fff' },
  Z: { g: '#78a860', d: '#4c7a40', e: '#e03030', m: '#2a1a1a', c: '#6a6a58', t: '#4a4a3c', p: '#3a3a55', b: '#8a2020' },
  T: { t: '#7e8a64', d: '#566244', e: '#ffd020', w: '#f4f4e8', b: '#8a6a40', k: '#5a4228', c: '#9a7a50', f: '#3e4630' },
  M: { r: '#d02828', d: '#7a1018', h: '#2a1a1e', e: '#ffe040', m: '#2a0a0a', w: '#5a1030', k: '#331a20', f: '#ff9a20' }
};
var BM = {
  H: ['....hhhh....', '...hhhhhh...', '...ssssss...', '...sesses...', '...ssssss...', '....ssss....', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbbbbbbbs.', '..bbbbbbbb..', '..pp....pp..', '..kk....kk..'],
  E: ['.....gg.....', '....gggg....', '...gggggg...', '..sgggggs...', '.sssssssss..', '..ssesses...', '..ssssss....', '...cccccc...', '..cccdcccc..', '.scccccccs..', '...cc..cc...', '...dd..dd...'],
  O: ['...dddddd...', '..gggggggg..', '..gggggggg..', '..geegeegg..', '..gggggggg..', '..gwggggwg..', '...gggggg...', '.aaaaaaaaaa.', 'agabaaabaaga', '.aaaaaaaaaa.', '..rr....rr..', '..rr....rr..'],
  D: ['............', '...cccccc...', '..cccccccc..', '..cssssssc..', '..sseessss..', '..srrrrrrs..', '..rrrrrrrr..', '..rrbbbbrr..', '..tttyytttt.', '.sttttttttts', '..tt....tt..', '..kk....kk..'],
  S: ['............', '....wwww....', '..wwwwwwww..', '.wwxwwwwxww.', '.wwwwwwwwww.', '.wwxwwwwwwwdd', '.wwwwwwwwwdeed', '..wwwwwwwwdd', '...dd..dd...', '...dd..dd...', '............', '............'],
  W: ['..n.......n.', '.ggn.....ngg.', '.glgggggggl.t', '.gggggggggggt', 'ggeggggggggg.', 'nggggggggggg.', '.nn.ggggggl..', '....gdgddgg..', '....dd..dd...', '....dd..dd...', '............', '............'],
  F: ['............', '............', '.....yyyy...', '...yyyyyyy.o', '.yyyyywyyyoo', 'yyyyeywyyyoo', '.yyyyyyyyyoo', '..dyyyyyyo.o', '....ddddd...', '............', '............', '............'],
  Z: ['....dddd....', '...gggggg...', '..ggeggeg...', '..gggmmggg..', '...gggggg...', '.gg.cccc.gg.', '.g.bcccccc.g', '.g.cctcccc.g', '...cccbcc...', '...cc..cc...', '...pp..pp...', '...tt..tt...'],
  T: ['...fttttf...', '..tttttttt..', '..teettett..', '..twttttwt..', '...tttttt...', 'tcccccccccct', 'ttcccddccctt', 'tt.cccccc.tt', 'tt.cccccc.bk', '...dd..dd.bk', '..ttt..ttt..', '..fff..fff..'],
  M: ['.h........h.', '.hh.rrrr.hh.', '..hrrrrrrh..', '..rreerree..', '...rrrrrr...', 'w..rrmmrr..w', 'ww.rrrrrr.ww', 'www.rrrr.www', '.ww.rrrr.ww.', '....rddr....', '....rr.rr...', '....kk.kk...']
};
function entIcon(type) {
  var ctx = newCtx(), key = 'HEODSWFZTM'[type];
  bitmap(ctx, BM[key], PAL[key], 2, 2);
  return done(ctx);
}

// ---- moči
function powerIcon(id) {
  var ctx = newCtx(), x, y;
  switch (id) {
    case 'lightning':
      [[10, 0, 5, 7], [5, 7, 10, 7], [10, 7, 5, 15]].forEach(function (l) { line(ctx, l[0] + 1, l[1], l[2] + 1, l[3], '#e08a00'); line(ctx, l[0] - 1, l[1], l[2] - 1, l[3], '#e08a00'); line(ctx, l[0], l[1], l[2], l[3], '#ffe44a'); });
      line(ctx, 9, 2, 6, 7, '#fff'); line(ctx, 9, 8, 7, 12, '#fff');
      break;
    case 'meteor':
      for (var k = 0; k < 9; k++) { var fx = 6 - k * 0.7, fy = 6 - k * 0.7; disc(ctx, fx, fy, 3.2 - k * 0.33, k < 3 ? '#ffd24a' : (k < 6 ? '#ff8a20' : '#d83a0a')); }
      disc(ctx, 10, 10, 4.4, function (xx, yy, d) { return d < 0.4 ? '#8a7a70' : (xx + yy > 22 ? '#4a3e3a' : '#6a5e58'); });
      P(ctx, 9, 8, '#c8b8a8'); P(ctx, 12, 11, '#2a2220');
      break;
    case 'tornado':
      for (y = 1; y < 15; y++) {
        var w = 2 + (1 - y / 14) * 11, cx = 8 + Math.sin(y * 0.9) * 1.2;
        for (x = Math.round(cx - w / 2); x <= Math.round(cx + w / 2); x++) P(ctx, x, y, ((x + y) & 1) ? '#c8ccd6' : '#8c92a2');
      }
      break;
    case 'quake':
      R(ctx, 0, 8, 7, 3, '#7a5a38'); R(ctx, 9, 6, 7, 3, '#7a5a38'); R(ctx, 0, 8, 7, 1, '#4a9a40'); R(ctx, 9, 6, 7, 1, '#4a9a40');
      R(ctx, 7, 7, 2, 8, '#1a1008'); P(ctx, 6, 11, '#1a1008'); P(ctx, 9, 11, '#1a1008');
      R(ctx, 0, 11, 6, 4, '#5a4028'); R(ctx, 10, 9, 6, 6, '#5a4028');
      P(ctx, 3, 4, '#c8b090'); P(ctx, 12, 3, '#c8b090'); P(ctx, 8, 3, '#c8b090'); P(ctx, 1, 6, '#c8b090'); P(ctx, 14, 5, '#c8b090');
      break;
    case 'bomb':
      disc(ctx, 7, 9.5, 5.2, function (xx, yy, d) { return d < 0.3 && xx < 6 ? '#8a8a9a' : (d > 0.8 ? '#101018' : '#262634'); });
      P(ctx, 5, 7, '#aaaabc'); P(ctx, 4, 8, '#8a8a9a');
      line(ctx, 10, 5, 12, 3, '#c8a860'); line(ctx, 12, 3, 13, 3, '#c8a860');
      P(ctx, 14, 2, '#ffe066'); P(ctx, 13, 1, '#ff9a20'); P(ctx, 15, 2, '#ff9a20'); P(ctx, 14, 0, '#ff9a20'); P(ctx, 13, 2, '#fff');
      break;
    case 'nuke':
      R(ctx, 7, 8, 2, 7, '#8a6a58'); R(ctx, 6, 11, 4, 4, '#a07a60'); R(ctx, 4, 14, 8, 2, '#5a4030');
      [[8, 5, 5], [4.5, 6.5, 3.2], [11.5, 6.5, 3.2], [8, 3, 3]].forEach(function (c) { disc(ctx, c[0], c[1], c[2], function (xx, yy, d) { return d < 0.4 ? '#ffe066' : (d < 0.75 ? '#ff8a20' : '#d83a0a'); }); });
      P(ctx, 7, 3, '#fff6b0'); P(ctx, 8, 2, '#fff6b0');
      break;
    case 'hole':
      disc(ctx, 8, 8, 7.2, function (xx, yy, d) { return d > 0.8 ? '#7a3ac8' : (d > 0.55 ? '#40186e' : (d > 0.3 ? '#1a0a30' : '#000')); });
      for (var a = 0; a < 18; a++) { var an = a * 0.5; P(ctx, 8 + Math.cos(an) * (1.5 + a * 0.3), 8 + Math.sin(an) * (1.5 + a * 0.3), '#d8a8ff'); }
      break;
    case 'rain': case 'acid': {
      var cc = id === 'rain' ? [150, 160, 180] : [130, 170, 90], dc = id === 'rain' ? '#5aa0ff' : '#a0ff30';
      [[5, 5, 3.4], [10, 5, 3.4], [7.5, 3.6, 3.4]].forEach(function (p) { disc(ctx, p[0], p[1], p[2], function (xx, yy, d) { return rgb(cc, 1.2 - d * 0.45); }); });
      for (var d2 = 0; d2 < 5; d2++) { var dx = 3 + d2 * 2.4; line(ctx, Math.round(dx), 10 + (d2 & 1) * 2, Math.round(dx - 1), 12 + (d2 & 1) * 2, dc); }
      if (id === 'acid') { P(ctx, 6, 5, '#e8ffb0'); P(ctx, 10, 6, '#e8ffb0'); }
      break;
    }
    case 'snow':
      [[8, 1, 8, 15], [1, 8, 15, 8], [3, 3, 13, 13], [13, 3, 3, 13]].forEach(function (l) { line(ctx, l[0], l[1], l[2], l[3], '#bfe4ff'); });
      P(ctx, 8, 8, '#fff'); P(ctx, 8, 2, '#fff'); P(ctx, 8, 14, '#fff'); P(ctx, 2, 8, '#fff'); P(ctx, 14, 8, '#fff');
      [[6, 2], [10, 2], [6, 14], [10, 14], [2, 6], [2, 10], [14, 6], [14, 10]].forEach(function (p) { P(ctx, p[0], p[1], '#9acaf0'); });
      break;
    case 'erase':
      line(ctx, 2, 11, 9, 4, '#3a5aa8'); line(ctx, 3, 12, 10, 5, '#3a5aa8'); line(ctx, 2, 10, 8, 4, '#4a6ac8'); line(ctx, 3, 11, 9, 5, '#4a6ac8');
      for (var q = 0; q < 6; q++) { line(ctx, 9 + q * 0.0, 4 + q, 9 + 5, 4 + q - 5 + 5, '#f0a0b8'); }
      disc(ctx, 11, 8, 4.6, function (xx, yy, d) { return d > 0.8 ? '#d87090' : '#f4a8be'; });
      R(ctx, 3, 14, 11, 1, 'rgba(255,255,255,.25)');
      break;
    default:
      R(ctx, 3, 3, 10, 10, '#778');
  }
  return done(ctx);
}

var API = {
  el: function (id) {
    var k = 'e' + id; if (cache[k]) return cache[k];
    var c = T[id].c, kd = KIND[id], u;
    if (id === EL.EMPTY) u = powerIcon('erase');
    else if (kd === 1) u = powderIcon(id, c);
    else if (kd === 2) u = liquidIcon(id, c);
    else if (kd === 3) u = gasIcon(id, c);
    else u = solidIcon(id, c);
    return (cache[k] = u);
  },
  ent: function (t) { var k = 'n' + t; return cache[k] || (cache[k] = entIcon(t)); },
  power: function (id) { var k = 'p' + id; return cache[k] || (cache[k] = powerIcon(id)); }
};
window.SWIcons = API;
})();

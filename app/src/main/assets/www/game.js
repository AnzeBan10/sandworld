/* SandWorld - zaslon, vnos, meni in izris (stranski + ptičji pogled) */
(function () {
'use strict';
var SW = window.SandWorld, TOPAPI = window.SandWorldTop, EL = SW.EL, T = SW.T, TD = SW.TD, N_EL = SW.N, ICONS = window.SWIcons;
var $ = function (id) { return document.getElementById(id); };
var stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
var DPR = Math.min(window.devicePixelRatio || 1, 4);

// ------------------------------------------------------------ nastavitve
var cfg = { view: 'side', quality: 'auto', qEff: 0, mapSide: 'islands', mapTop: 'archipelago', size: 2 };
try { var cs0 = JSON.parse(localStorage.getItem('sandworld_cfg') || 'null'); if (cs0) for (var kk in cs0) cfg[kk] = cs0[kk]; } catch (e) { }
function saveCfg() { try { localStorage.setItem('sandworld_cfg', JSON.stringify(cfg)); } catch (e) { } }
var QCELL = { low: 10, mid: 8, high: 6 }; // naprave: slikovnih pik na celico

// ------------------------------------------------------------ nalagalni zaslon
var loadingEl = $('loading'), lfill = $('lfill'), lmsg = $('lmsg');
function showLoading(msg, pct) { loadingEl.classList.remove('hide'); loadingEl.style.display = 'flex'; lmsg.textContent = msg || ''; lfill.style.width = (pct || 0) + '%'; }
function hideLoading() { lfill.style.width = '100%'; setTimeout(function () { loadingEl.classList.add('hide'); setTimeout(function () { if (loadingEl.classList.contains('hide')) loadingEl.style.display = 'none'; }, 400); }, 120); }
function tick(ms) { return new Promise(function (r) { setTimeout(r, ms || 30); }); }

// ------------------------------------------------------------ barve
function pk(r, g, b) { return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }
function cl(v) { return v < 0 ? 0 : (v > 255 ? 255 : v | 0); }
var pal = new Uint32Array(N_EL * 32);
for (var e0 = 0; e0 < N_EL; e0++) {
  var t0 = T[e0];
  for (var v0 = 0; v0 < 32; v0++) {
    var dv = (v0 / 31 - 0.5) * 2 * t0.v;
    pal[(e0 << 5) | v0] = pk(cl(t0.c[0] + dv), cl(t0.c[1] + dv * 0.9), cl(t0.c[2] + dv * 0.8));
  }
}
var firePal = new Uint32Array(32), fuelPal = new Uint32Array(32), CAVE = new Uint32Array(32), BARE = new Uint32Array(32);
for (var f0 = 0; f0 < 32; f0++) {
  var u = f0 / 31;
  firePal[f0] = pk(255, cl(235 - u * 150), cl(110 - u * 100));
  fuelPal[f0] = pk(cl(255 - u * 70), cl(120 - u * 90), cl(20 + u * 10));
  CAVE[f0] = pk(24 + (f0 & 3), 20 + (f0 & 3), 32 + ((f0 >> 2) & 3));
  BARE[f0] = pk(76 + (f0 & 7), 58 + (f0 & 5), 46 + (f0 & 3));
}
var ANIM = new Uint8Array(N_EL);
[EL.LAVA, EL.WATER, EL.SWATER, EL.ACID, EL.NITRO, EL.VOID, EL.CLONE, EL.GAS].forEach(function (e) { ANIM[e] = 1; });
ANIM[EL.FIRE] = 2;
var COVER = new Uint8Array(N_EL);
[EL.STONE, EL.GRASS, EL.METAL, EL.WALL].forEach(function (e) { COVER[e] = 1; });
var RAISED = new Uint8Array(N_EL);
[EL.STONE, EL.WOOD, EL.LEAF, EL.PLANK, EL.METAL, EL.GLASS, EL.WALL, EL.TNT, EL.CLONE, EL.VOID].forEach(function (e) { RAISED[e] = 1; });
var WATERL = new Uint8Array(N_EL); WATERL[EL.WATER] = 1; WATERL[EL.SWATER] = 1;
function mulc(c, k) { // k v 1/64 enotah
  var r = ((c & 255) * k) >> 6, g = (((c >> 8) & 255) * k) >> 6, b = (((c >> 16) & 255) * k) >> 6;
  return (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0;
}
function blendc(c, d, a) { // a: 0..256
  var ia = 256 - a;
  var r = (((c & 255) * ia) + ((d & 255) * a)) >> 8, g = ((((c >> 8) & 255) * ia) + (((d >> 8) & 255) * a)) >> 8, b = ((((c >> 16) & 255) * ia) + (((d >> 16) & 255) * a)) >> 8;
  return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
}
var C_WHITE = pk(255, 255, 255), C_GRAY = pk(96, 96, 104), C_STEAM = pk(236, 242, 255), C_GAS = pk(190, 140, 230);

// ------------------------------------------------------------ svet
// W,H = velikost sveta v celicah; VW,VH = kar je vidno na zaslonu (kamera camX,camY)
var S = null, W = 0, H = 0, VW = 0, VH = 0, camX = 0, camY = 0, buf = null, img = null, hv = null, sky = null, cover = null, view = cfg.view, curMap = '';
var CELL = 8, panMode = false;
var SIZE_F = { side: [1, 2, 3, 4], top: [1, 1.41, 1.73, 2] }; // stran: večkratnik širine; ptič: večkratnik stranice (ploščina 1/2/3/4×)
var MAXCELLS = { low: 36000, mid: 72000, high: 130000 };

function computeGrid(q) {
  var cs = QCELL[q] || 8;
  var cw = Math.max(200, stage.clientWidth), ch = Math.max(200, stage.clientHeight);
  var w = Math.floor(cw * DPR / cs), h = Math.floor(ch * DPR / cs);
  w = Math.max(96, Math.min(240, w)); h = Math.max(120, Math.min(480, h));
  return { W: w, H: h, cs: cs };
}
function worldDims(v, gr, q, sizeIdx) {
  var f = SIZE_F[v][Math.max(0, Math.min(3, sizeIdx))], mc = MAXCELLS[q] || 64000, w, h;
  if (v === 'top') {
    w = Math.round(gr.W * f); h = Math.round(gr.H * f);
    if (w * h > mc) { var k = Math.sqrt(mc / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
    w = Math.max(gr.W, w); h = Math.max(gr.H, h);
  } else {
    h = gr.H; w = Math.round(gr.W * f);
    if (w * h > mc) w = Math.floor(mc / h);
    w = Math.max(gr.W, w);
  }
  return { W: w, H: h };
}
function effQuality() { return cfg.quality === 'auto' ? (['low', 'mid', 'high'][cfg.qEff || 1]) : cfg.quality; }
function layout(cs) {
  var cssW = VW * cs / DPR, cssH = VH * cs / DPR;
  cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
}
function setupBuffers() {
  cv.width = VW; cv.height = VH;
  img = ctx.createImageData(VW, VH); buf = new Uint32Array(img.data.buffer);
  hv = new Uint8Array(W * H);
  for (var i = 0; i < hv.length; i++) hv[i] = (Math.random() * 32) | 0;
  sky = new Uint32Array(H);
  for (var y = 0; y < H; y++) { var s = y / (H - 1); sky[y] = pk(cl(22 + s * 70), cl(40 + s * 110), cl(88 + s * 118)); }
  cover = new Int16Array(VW);
}
var camFX = 0, camFY = 0;
function setCam(x, y) {
  camFX = Math.max(0, Math.min(W - VW, x)); camFY = Math.max(0, Math.min(H - VH, y));
  camX = Math.round(camFX); camY = Math.round(camFY);
}
function centerCam() { setCam((W - VW) / 2, (H - VH) / 2); }
function newSim(v, w, h) {
  var seed = (Date.now() & 0x7fffffff) | 1;
  return v === 'top' ? TOPAPI.createTopSim(w, h, seed) : SW.createSim(w, h, seed);
}
function mapsOf(v) { return v === 'top' ? TOPAPI.TOP_MAPS : SW_MAPS(); }
var SIDE_MAPS = null;
function SW_MAPS() { if (!SIDE_MAPS) SIDE_MAPS = newSim('side', 100, 100).MAPS; return SIDE_MAPS; }
function curMapId() { return view === 'top' ? cfg.mapTop : cfg.mapSide; }

// ------------------------------------------------------------ bitja (skice)
function plot(x, y, c) { x -= camX; y -= camY; if (x >= 0 && x < VW && y >= 0 && y < VH) buf[y * VW + x] = c; }
function shadeAt(x, y, k) { x -= camX; y -= camY; if (x >= 0 && x < VW && y >= 0 && y < VH) buf[y * VW + x] = mulc(buf[y * VW + x], k); }
function lightAt(x, y) { x -= camX; y -= camY; if (x >= 0 && x < VW && y >= 0 && y < VH) { var o = buf[y * VW + x]; buf[y * VW + x] = pk(((o & 255) + 255) >> 1, (((o >> 8) & 255) + 255) >> 1, (((o >> 16) & 255) + 255) >> 1); } }
function mix(c, k) { var r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255; return pk(cl(r * k), cl(g * k), cl(b * k)); }
var SKIN = [pk(240, 200, 160), pk(214, 240, 206), pk(96, 170, 70), pk(232, 172, 132)];
var tribeCache = {};
function tcol(tr) {
  if (!tr) return pk(200, 200, 200);
  var k = tr.color.join(',');
  return tribeCache[k] || (tribeCache[k] = pk(tr.color[0], tr.color[1], tr.color[2]));
}
function drawEnt(e) {
  var x = e.x, y = e.y, d = e.dir, f = S.frame;
  var moving = e.mode === 1 || e.mode === 2 || e.mode === 3 || e.mode === 4;
  var step = moving && ((f >> 3) & 1);
  var h = TD[e.t].h, c;
  switch (e.t) {
    case 0: case 1: case 2: case 3: {
      c = tcol(e.tribe);
      var dark = mix(c, 0.65), skin = SKIN[e.t], foot = pk(70, 50, 40);
      if (e.t === 3) {
        plot(x, y - 2, pk(150, 150, 160)); plot(x - 1, y - 2, pk(150, 150, 160)); plot(x + 1, y - 2, pk(150, 150, 160));
        plot(x, y - 1, skin);
        plot(x - 1, y, c); plot(x, y, pk(200, 120, 50)); plot(x + 1, y, c);
        if (step) plot(x - 1, y, foot); else plot(x + 1, y, foot);
        plot(x + d * 2, y - 1, pk(170, 170, 180));
        break;
      }
      plot(x, y - 3, skin);
      if (e.t === 1) { plot(x - 1, y - 3, skin); plot(x + 1, y - 3, skin); plot(x, y - 4, pk(70, 190, 90)); }
      if (e.t === 0) plot(x, y - 4, pk(110, 70, 40));
      if (e.t === 2) { plot(x + d, y - 3, pk(235, 235, 220)); plot(x, y - 4, pk(50, 40, 40)); }
      plot(x - 1, y - 2, dark); plot(x, y - 2, c); plot(x + 1, y - 2, dark);
      plot(x, y - 1, c);
      if (e.t === 2) { plot(x - 1, y - 1, dark); plot(x + 1, y - 1, dark); }
      if (step) { plot(x - 1, y, foot); plot(x + 1, y, foot); } else plot(x, y, foot);
      if (e.mode === 2 && ((f >> 2) & 1)) plot(x + d * 2, y - 2, pk(225, 228, 235));
      else if (e.t === 2 || e.t === 0) plot(x + d * 2, y - 1, pk(160, 160, 170));
      break;
    }
    case 4: {
      var wool = pk(246, 246, 246), dk = pk(60, 56, 56);
      plot(x - 1, y - 1, wool); plot(x, y - 1, wool); plot(x + 1, y - 1, wool); plot(x, y - 2, wool);
      plot(x + 2 * d, y - 1, dk); plot(x - 1, y, dk); plot(x + 1, y, dk);
      break;
    }
    case 5: {
      var gr = pk(120, 122, 132), gr2 = pk(80, 82, 92);
      plot(x - 1, y - 1, gr); plot(x, y - 1, gr); plot(x + 1, y - 1, gr);
      plot(x + 2 * d, y - 1, pk(150, 152, 160)); plot(x + 2 * d, y - 2, gr2); plot(x - 2 * d, y - 2, gr2);
      if (step) { plot(x - 1, y, gr2); plot(x + 1, y, gr2); } else { plot(x, y, gr2); plot(x + 1, y, gr2); }
      break;
    }
    case 6: plot(x, y, pk(236, 244, 120)); plot(x - e.dx, y, pk(170, 196, 70)); break;
  }
  if (e.burn > 0) {
    plot(x + ((Math.random() * 3) | 0) - 1, y - h, firePal[(Math.random() * 12) | 0]);
    plot(x, y - h + 1, firePal[(Math.random() * 16) | 0]);
  }
}
function drawEntTop(e) {
  var x = e.x, y = e.y, d = e.dir, f = S.frame, c;
  var moving = e.mode === 1 || e.mode === 2 || e.mode === 3 || e.mode === 4, st = moving && ((f >> 3) & 1);
  switch (e.t) {
    case 0: case 1: case 2: case 3: {
      c = tcol(e.tribe);
      var dark = mix(c, 0.62), skin = SKIN[e.t];
      plot(x - 1, y, dark); plot(x, y, c); plot(x + 1, y, dark);
      plot(x, y + 1, st ? pk(60, 44, 36) : pk(80, 60, 50)); plot(x + (st ? 1 : -1), y + 1, pk(60, 44, 36));
      plot(x, y - 1, e.t === 3 ? pk(150, 150, 160) : skin);
      if (e.t === 0) plot(x, y - 2, pk(110, 70, 40));
      if (e.t === 1) { plot(x - 1, y - 1, skin); plot(x + 1, y - 1, skin); }
      if (e.t === 2) { plot(x + d, y - 1, pk(235, 235, 220)); plot(x, y - 2, pk(40, 60, 40)); }
      if (e.t === 3) { plot(x, y, pk(210, 120, 50)); plot(x - 1, y - 1, pk(150, 150, 160)); plot(x + 1, y - 1, pk(150, 150, 160)); }
      if (e.mode === 2 && ((f >> 2) & 1)) plot(x + d * 2, y, pk(228, 230, 236));
      break;
    }
    case 4: { var wl = pk(248, 248, 248); plot(x, y, wl); plot(x + 1, y, wl); plot(x, y - 1, wl); plot(x + 1, y - 1, wl); plot(x + (d > 0 ? 2 : -1), y - 1, pk(60, 56, 56)); break; }
    case 5: { var gr = pk(122, 124, 134); plot(x - 1, y, gr); plot(x, y, gr); plot(x + 1, y, gr); plot(x, y - 1, pk(90, 92, 102)); plot(x + 2 * d, y, pk(160, 162, 170)); plot(x - 2 * d, y - 1, pk(80, 82, 92)); break; }
    case 6: plot(x, y, pk(236, 244, 120)); plot(x - e.dir, y, pk(170, 196, 70)); break;
  }
  if (e.burn > 0) { plot(x + ((Math.random() * 3) | 0) - 1, y - 2, firePal[(Math.random() * 12) | 0]); }
}

// ------------------------------------------------------------ orodja
var ptr = { down: false, x: 0, y: 0, lx: 0, ly: 0, has: false, spawnCd: 0 };
var tool = { t: 'el', id: EL.SAND }, brush = 3, playing = true, speed = 1, charge = null;
var CATS = [
  { id: 'powder', name: 'Prah', items: ['SAND', 'DIRT', 'SALT', 'SNOW', 'ASH', 'COAL', 'GUNP', 'SEED'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'liquid', name: 'Tekočine', items: ['WATER', 'SWATER', 'OIL', 'LAVA', 'ACID', 'NITRO', 'BLOOD'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'gas', name: 'Plini', items: ['FIRE', 'STEAM', 'SMOKE', 'GAS'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'solid', name: 'Trdno', items: ['STONE', 'WOOD', 'PLANK', 'LEAF', 'GRASS', 'PLANT', 'METAL', 'GLASS', 'ICE', 'WALL'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'special', name: 'Posebno', items: ['TNT', 'FUSE', 'VOID', 'CLONE'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'life', name: 'Bitja', items: [0, 1, 2, 3, 4, 5, 6].map(function (k) { return { t: 'ent', id: k }; }) },
  {
    id: 'power', name: 'Moči', items: [
      { t: 'w', id: 'rain', n: 'Dež' }, { t: 'w', id: 'acid', n: 'Kisli dež' }, { t: 'w', id: 'snow', n: 'Sneg' },
      { t: 'p', id: 'lightning', n: 'Strela' }, { t: 'p', id: 'meteor', n: 'Meteor' }, { t: 'p', id: 'tornado', n: 'Tornado' },
      { t: 'p', id: 'quake', n: 'Potres' }, { t: 'p', id: 'bomb', n: 'Bomba', hold: [6, 22] }, { t: 'p', id: 'nuke', n: 'Atomska', hold: [16, 38] },
      { t: 'p', id: 'hole', n: 'Črna luknja' }
    ]
  }
];
var toastT = 0;
function toast(msg, ms) {
  var t = $('toast'); t.textContent = msg; t.style.opacity = 1;
  clearTimeout(toastT); toastT = setTimeout(function () { t.style.opacity = 0; }, ms || 1800);
}
var tabsEl = $('tabs'), itemsEl = $('items'), curCat = 0;
function itemLabel(it) {
  if (it.t === 'erase') return { n: 'Radirka', src: ICONS.power('erase') };
  if (it.t === 'el') return { n: T[it.id].n, src: ICONS.el(it.id) };
  if (it.t === 'ent') return { n: TD[it.id].n, src: ICONS.ent(it.id) };
  return { n: it.n, src: ICONS.power(it.t === 'w' ? it.id : it.id) };
}
function sameTool(it) { return tool.t === it.t && tool.id === it.id; }
function buildItems() {
  itemsEl.innerHTML = '';
  var items = [{ t: 'erase', id: 0 }].concat(CATS[curCat].items);
  items.forEach(function (it) {
    var b = document.createElement('button');
    b.className = 'item';
    var lab = itemLabel(it);
    var im = document.createElement('img'); im.src = lab.src; im.alt = ''; im.draggable = false;
    var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = lab.n;
    b.appendChild(im); b.appendChild(nm);
    if ((it.t === 'w' && S && S.weather[it.id]) || sameTool(it)) b.classList.add('sel');
    b.addEventListener('click', function () { pick(it); });
    itemsEl.appendChild(b);
  });
}
function pick(it) {
  if (it.t === 'w') {
    var on = S.weather[it.id] ? 0 : 1;
    S.weather.rain = S.weather.acid = S.weather.snow = 0;
    S.weather[it.id] = on;
    toast(it.n + (on ? ': vklopljeno' : ': izklopljeno'));
  } else {
    tool = { t: it.t, id: it.id, hold: it.hold };
    if (it.t === 'p') toast(it.hold ? 'Drži za večjo eksplozijo, spusti za met' : 'Tapni na svet: ' + it.n);
  }
  buildItems();
}
CATS.forEach(function (c, i) {
  var b = document.createElement('button');
  b.className = 'tab' + (i === 0 ? ' sel' : ''); b.textContent = c.name;
  b.addEventListener('click', function () {
    curCat = i;
    Array.prototype.forEach.call(tabsEl.children, function (x, k) { x.classList.toggle('sel', k === i); });
    buildItems(); itemsEl.scrollLeft = 0;
  });
  tabsEl.appendChild(b);
});

function cellOf(ev) {
  var r = cv.getBoundingClientRect();
  return { x: camX + Math.floor((ev.clientX - r.left) / r.width * VW), y: camY + Math.floor((ev.clientY - r.top) / r.height * VH) };
}
function chargeR() {
  if (!charge) return 0;
  var f = Math.min(1, (performance.now() - charge.t0) / 1500);
  return Math.round(charge.rmin + (charge.rmax - charge.rmin) * f);
}
function firePower(id, x, y, r) {
  var top = view === 'top';
  switch (id) {
    case 'lightning': top ? S.lightning(x, y) : S.lightning(x); break;
    case 'meteor': top ? S.meteor(x, y) : S.meteor(x); break;
    case 'tornado': top ? S.tornado(x, y) : S.tornado(x); break;
    case 'quake': top ? S.earthquake(x, y) : S.earthquake(x); break;
    case 'bomb': top ? S.bomb(x, y, r, 0) : S.bomb(x, r, 0); break;
    case 'nuke': top ? S.bomb(x, y, r, 1) : S.bomb(x, r, 1); break;
    case 'hole': S.blackhole(x, y); break;
  }
}
function applyTool(x, y, first) {
  var tl = tool;
  if (tl.t === 'erase') { S.paint(x, y, brush, 0, 1); S.killIn(x, y, brush); return; }
  if (tl.t === 'el') {
    var k = SW.KIND[tl.id], pr = (k === 1 || k === 2) ? 0.45 : (k === 3 ? 0.25 : 1);
    if (view === 'top') pr = (k === 3) ? 0.3 : (tl.id === EL.CLONE || tl.id === EL.VOID ? 1 : 0.85);
    if (tl.id === EL.FIRE) pr = 0.5;
    S.paint(x, y, brush, tl.id, pr);
    return;
  }
  if (tl.t === 'ent') {
    if (first || ptr.spawnCd <= 0) {
      var rx = x + (first ? 0 : Math.round((Math.random() * 2 - 1) * brush)), ry = y + (first ? 0 : Math.round((Math.random() * 2 - 1) * brush * 0.5));
      var ne = S.spawn(tl.id, rx, ry);
      if (!ne && first) toast(tl.id === 6 ? 'Ribe gredo v vodo' : 'Tukaj ni prostora');
      ptr.spawnCd = 8;
    }
    return;
  }
  if (tl.t === 'p' && first && !tl.hold) firePower(tl.id, x, y, 0);
}
function stroke(x0, y0, x1, y1, first) {
  var dx = x1 - x0, dy = y1 - y0, n = Math.max(Math.abs(dx), Math.abs(dy));
  if (tool.t === 'p' || n < 1) { applyTool(x1, y1, first); return; }
  var step = Math.max(1, Math.floor(brush * 0.7));
  for (var i = 0; i <= n; i += step) applyTool(Math.round(x0 + dx * i / n), Math.round(y0 + dy * i / n), first && i === 0);
  applyTool(x1, y1, false);
}
var pts = {}, npts = 0, pan = null;
function centroid() { var sx = 0, sy = 0, n = 0, id; for (id in pts) { sx += pts[id].x; sy += pts[id].y; n++; } return { x: sx / (n || 1), y: sy / (n || 1) }; }
function beginPan() { var c = centroid(); pan = { x: c.x, y: c.y }; ptr.down = false; charge = null; cv.parentNode.classList.add('panning'); }
function canPan() { return W > VW || H > VH; }
stage.addEventListener('pointerdown', function (ev) {
  if (ev.target.closest && ev.target.closest('button, #miniw')) return;
  ev.preventDefault();
  try { stage.setPointerCapture(ev.pointerId); } catch (e) { }
  pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY }; npts++;
  if (pan || npts >= 2 || (panMode && canPan())) { if (!pan) beginPan(); else { var c0 = centroid(); pan.x = c0.x; pan.y = c0.y; } return; }
  var c = cellOf(ev);
  ptr.down = true; ptr.x = ptr.lx = c.x; ptr.y = ptr.ly = c.y; ptr.has = true;
  if (tool.t === 'p' && tool.hold) { charge = { x: c.x, y: c.y, t0: performance.now(), rmin: tool.hold[0], rmax: tool.hold[1], id: tool.id }; return; }
  stroke(c.x, c.y, c.x, c.y, true);
});
stage.addEventListener('pointermove', function (ev) {
  if (pts[ev.pointerId]) { pts[ev.pointerId].x = ev.clientX; pts[ev.pointerId].y = ev.clientY; }
  if (pan) {
    var c = centroid(), sc = cv.getBoundingClientRect().width / VW;
    if (sc > 0) setCam(camFX - (c.x - pan.x) / sc, camFY - (c.y - pan.y) / sc);
    pan.x = c.x; pan.y = c.y; ptr.has = false; return;
  }
  var cc = cellOf(ev);
  ptr.x = cc.x; ptr.y = cc.y; ptr.has = true;
  if (charge) { charge.x = cc.x; charge.y = cc.y; return; }
  if (ptr.down) { stroke(ptr.lx, ptr.ly, cc.x, cc.y, false); ptr.lx = cc.x; ptr.ly = cc.y; }
});
function up() {
  ptr.down = false;
  if (charge) { var ch = charge; charge = null; firePower(ch.id, Math.max(0, Math.min(W - 1, ch.x)), Math.max(0, Math.min(H - 1, ch.y)), (performance.now() - ch.t0 < 220) ? ch.rmin : Math.round(ch.rmin + (ch.rmax - ch.rmin) * Math.min(1, (performance.now() - ch.t0) / 1500))); }
}
function endPtr(ev, cancel) {
  if (pts[ev.pointerId]) { delete pts[ev.pointerId]; npts = Math.max(0, npts - 1); }
  if (pan) { if (npts === 0) { pan = null; cv.parentNode.classList.remove('panning'); } else { var c = centroid(); pan.x = c.x; pan.y = c.y; } return; }
  if (cancel) { ptr.down = false; charge = null; } else up();
}
stage.addEventListener('pointerup', function (ev) { endPtr(ev, false); });
stage.addEventListener('pointercancel', function (ev) { endPtr(ev, true); });
stage.addEventListener('pointerleave', function (ev) { if (!ptr.down) ptr.has = false; });
stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });

$('brush').addEventListener('input', function (e) { brush = +e.target.value; });
$('bPlay').addEventListener('click', function () { playing = !playing; this.textContent = playing ? '⏸' : '▶'; });
var SPEEDS = [1, 2, 4, 0.5];
$('bSpeed').addEventListener('click', function () {
  var i = (SPEEDS.indexOf(speed) + 1) % SPEEDS.length; speed = SPEEDS[i];
  this.textContent = (speed === 0.5 ? '½' : speed) + '×';
});

// ------------------------------------------------------------ shranjevanje
function keyAuto(v) { return 'sandworld_auto_' + v; }
function keySlot(v) { return 'sandworld_slot_' + v; }
function encodeWorld() {
  var g = S.g, out = [], prev = g[0], n = 0, i;
  for (i = 0; i < g.length; i++) {
    if (g[i] === prev && n < 60000) n++; else { out.push(prev, n); prev = g[i]; n = 1; }
  }
  out.push(prev, n);
  return {
    v: 2, view: view, map: curMap, W: W, H: H, rle: out.join(','), weather: S.weather,
    tribes: S.tribes.map(function (t) { return { id: t.id, race: t.race, color: t.color, hx: t.hx, hy: t.hy, wood: t.wood, houses: t.houses }; }),
    ents: S.ents.filter(function (e) { return !e.dead; }).map(function (e) { return { t: e.t, x: e.x, y: e.y, hp: e.hp, age: e.age, tr: e.tribe ? e.tribe.id : -1, en: e.energy, d: e.dir }; }),
    nextTribe: S.nextTribe
  };
}
function decodeWorld(d) {
  var a = d.rle.split(','), cells = new Uint8Array(d.W * d.H), p = 0, i, k;
  for (i = 0; i < a.length; i += 2) { var val = +a[i], cnt = +a[i + 1]; for (k = 0; k < cnt && p < cells.length; k++) cells[p++] = val; }
  S.clear();
  var top = view === 'top';
  var ox = top ? Math.floor((W - d.W) / 2) : Math.floor((W - d.W) / 2), oy = top ? Math.floor((H - d.H) / 2) : H - d.H;
  if (top) { S.g.fill(EL.EMPTY); }
  for (var y = 0; y < d.H; y++) for (var x = 0; x < d.W; x++) {
    var tx = x + ox, ty = y + oy;
    if (tx >= 0 && tx < W && ty >= 0 && ty < H) { var v = cells[y * d.W + x]; S.g[ty * W + tx] = v; if (!top) S.lf[ty * W + tx] = S.initLife(v); }
  }
  S.nextTribe = d.nextTribe || 0;
  var tmap = {};
  d.tribes.forEach(function (t) {
    var nt = { id: S.tribes.length, race: t.race, color: t.color, hx: t.hx + ox, hy: (t.hy === undefined ? 0 : t.hy + oy), wood: t.wood, houses: t.houses.map(function (h) { return { x: h.x + ox, y: h.y + oy }; }), pop: 0 };
    S.tribes.push(nt); tmap[t.id] = nt;
  });
  d.ents.forEach(function (e) {
    var ne = S.addEnt(e.t, e.x + ox, e.y + oy, false);
    if (ne) { ne.hp = e.hp; ne.age = e.age; ne.energy = e.en; ne.dir = e.d; if (e.tr >= 0 && tmap[e.tr]) ne.tribe = tmap[e.tr]; }
  });
  if (d.weather) { S.weather.rain = d.weather.rain | 0; S.weather.acid = d.weather.acid | 0; S.weather.snow = d.weather.snow | 0; }
  if (d.map) curMap = d.map;
  S.recount();
}
function save(key, quiet) {
  try { localStorage.setItem(key, JSON.stringify(encodeWorld())); if (!quiet) toast('Shranjeno'); return true; }
  catch (e) { if (!quiet) toast('Shranjevanje ni uspelo'); return false; }
}
function resizeWorld(w, h) {
  W = w; H = h; setupBuffers(); S = newSim(view, W, H); renderSide.cov = 0; centerCam(); setupMini();
}
function load(key, quiet) {
  try {
    var s = localStorage.getItem(key);
    if (!s) { if (!quiet) toast('Ni shranjene igre'); return false; }
    var d = JSON.parse(s);
    if (d.view && d.view !== view) { if (!quiet) toast('Shranjeno je v drugem pogledu'); return false; }
    if (d.W && d.H && (d.W !== W || d.H !== H) && d.W >= VW && d.H >= VH && d.W * d.H <= 160000) resizeWorld(d.W, d.H);
    decodeWorld(d); buildItems();
    if (!quiet) toast('Naloženo'); return true;
  } catch (e) { if (!quiet) toast('Nalaganje ni uspelo'); return false; }
}
function autosave() { if (S) save(keyAuto(view), true); }
document.addEventListener('visibilitychange', function () { if (document.hidden) autosave(); });
window.addEventListener('pagehide', autosave);
setInterval(function () { if (playing && !ptr.down && !document.hidden) autosave(); }, 60000);

// ------------------------------------------------------------ izris: stranski pogled
var shakeEl = cv, flashEl = $('flash'), hudEl = $('hud'), lastFlash = -1, lastShake = false;
function drawRing(cx, cy, r, c1, c2, thick) {
  var steps = Math.max(16, Math.round(r * 8));
  for (var s = 0; s < steps; s++) {
    var a = s / steps * 6.2832, ca = Math.cos(a), sa = Math.sin(a);
    plot(Math.round(cx + ca * r), Math.round(cy + sa * r), c1);
    if (thick) plot(Math.round(cx + ca * (r - 1)), Math.round(cy + sa * (r - 1)), c2);
  }
}
function drawFx(f) {
  var k, p;
  for (k = 0; k < S.parts.length; k++) {
    p = S.parts[k];
    var px = Math.floor(p.x), py = Math.floor(p.y);
    if (view === 'top') { plot(px, py, p.k ? pk(255, 200, 80) : pal[(p.el << 5) | 14]); continue; }
    var c = p.k === 1 ? pk(255, 220, 120) : (p.k === 2 ? pk(255, 90, 60) : pal[(p.el << 5) | 12]);
    plot(px, py, c);
    if (p.k) { plot(px + 1, py, c); plot(px, py + 1, c); plot(px + 1, py + 1, pk(255, 160, 40)); plot(px, py - 1, pk(255, 120, 30)); }
  }
  for (k = 0; k < S.blasts.length; k++) { // udarni val
    var b = S.blasts[k];
    drawRing(b.x, b.y, b.cur, pk(255, 244, 200), pk(255, 160, 60), true);
  }
  if (S.drops) for (k = 0; k < S.drops.length; k++) { // padajoče bombe / meteorji (ptičji pogled)
    var dr = S.drops[k], rem = dr.t1 - f, tot = dr.t1 - dr.t0, fr = 1 - rem / tot;
    var sr = Math.max(1, Math.round((dr.k === 1 ? 5 : Math.max(3, dr.r * 0.5)) * fr));
    for (var yy = -sr; yy <= sr; yy++) for (var xx = -sr; xx <= sr; xx++) {
      if (xx * xx + yy * yy > sr * sr) continue;
      shadeAt(dr.x + xx, dr.y + yy, 40);
    }
    if (dr.k === 2 && (f & 4)) drawRing(dr.x, dr.y, Math.max(2, dr.r * fr), pk(255, 80, 60), 0, false);
    var hgt = Math.round(rem * 0.7), ox = dr.k === 1 ? Math.round(rem * 0.5) : 0;
    var oc = dr.k === 1 ? pk(255, 190, 70) : pk(30, 30, 40);
    plot(dr.x - ox, dr.y - hgt, oc); plot(dr.x - ox + 1, dr.y - hgt, oc); plot(dr.x - ox, dr.y - hgt + 1, oc); plot(dr.x - ox + 1, dr.y - hgt + 1, oc);
    if (dr.k === 1) for (var tr = 1; tr < 7; tr++) plot(dr.x - ox - tr, dr.y - hgt - tr, firePal[(tr * 4 + f) & 31]);
    else plot(dr.x - ox, dr.y - hgt - 2, firePal[(f * 3) & 15]);
  }
  for (k = 0; k < S.bolts.length; k++) {
    var bo = S.bolts[k];
    for (var q = 0; q < bo.pts.length; q++) {
      plot(bo.pts[q][0], bo.pts[q][1], pk(255, 255, 255));
      if (bo.ttl > 4) { plot(bo.pts[q][0] + 1, bo.pts[q][1], pk(190, 210, 255)); plot(bo.pts[q][0] - 1, bo.pts[q][1], pk(190, 210, 255)); }
    }
  }
  for (k = 0; k < S.tornados.length; k++) {
    var tn = S.tornados[k];
    if (view === 'top') {
      for (var hh = 0; hh < 5; hh++) {
        var rad = 1 + hh * 1.3, ang0 = f * 0.4 + hh;
        for (var s2 = 0; s2 < 6; s2++) { var an2 = ang0 + s2 * 1.047; plot(Math.round(tn.x + Math.cos(an2) * rad), Math.round(tn.y + Math.sin(an2) * rad), pk(200 - hh * 14, 205 - hh * 14, 215 - hh * 12)); }
      }
    } else {
      var base = tn.y || H - 1;
      for (var h2 = 0; h2 < 42; h2++) {
        var rad2 = 1.5 + h2 * 0.2, ox2 = Math.sin(h2 * 0.5 + f * 0.35) * rad2, yy2 = Math.round(base - h2), gc = pk(200 - h2 * 2, 205 - h2 * 2, 215 - h2 * 2);
        plot(Math.round(tn.x + ox2), yy2, gc); plot(Math.round(tn.x - ox2), yy2, gc); plot(Math.round(tn.x + ox2 * 0.5), yy2, pk(150, 155, 165));
      }
    }
  }
  for (k = 0; k < S.holes.length; k++) {
    var bh = S.holes[k];
    for (var an = 0; an < 24; an++) {
      var ang = an * 0.2618 + f * 0.15, rr = 3 + (an & 1) * 1.5;
      plot(Math.round(bh.x + Math.cos(ang) * rr), Math.round(bh.y + Math.sin(ang) * rr), pk(190, 90, 255));
    }
    plot(bh.x, bh.y, 0xff000000); plot(bh.x + 1, bh.y, 0xff000000); plot(bh.x - 1, bh.y, 0xff000000); plot(bh.x, bh.y + 1, 0xff000000); plot(bh.x, bh.y - 1, 0xff000000);
  }
  // vreme (ptičji pogled: padavine kot črtice)
  if (view === 'top' && (S.weather.rain || S.weather.acid || S.weather.snow)) {
    var n = (VW * VH / 60) | 0, wc = S.weather.snow ? pk(250, 252, 255) : (S.weather.acid ? pk(170, 255, 80) : pk(150, 190, 255));
    for (var rk = 0; rk < n; rk++) { var rx = camX + ((Math.random() * VW) | 0), ry = camY + ((Math.random() * VH) | 0); plot(rx, ry, wc); if (!S.weather.snow) plot(rx - 1, ry + 1, wc); }
  }
  // obroč čopiča in polnjenje
  if (ptr.has && (tool.t === 'el' || tool.t === 'erase' || tool.t === 'ent')) {
    var r = brush, steps = Math.max(12, r * 7);
    for (var s = 0; s < steps; s++) {
      var a2 = s / steps * 6.2832;
      lightAt(Math.round(ptr.x + Math.cos(a2) * (r + 0.5)), Math.round(ptr.y + Math.sin(a2) * (r + 0.5)));
    }
  }
  if (charge) {
    var cr = chargeR(), frc = (cr - charge.rmin) / Math.max(1, charge.rmax - charge.rmin);
    var cc = pk(255, cl(230 - frc * 170), cl(120 - frc * 100));
    drawRing(charge.x, charge.y, cr, cc, mix(cc, 0.6), true);
    if (f & 2) drawRing(charge.x, charge.y, Math.max(1, cr * 0.5), mix(cc, 0.8), 0, false);
    plot(charge.x, charge.y, cc); plot(charge.x + 1, charge.y, cc); plot(charge.x - 1, charge.y, cc); plot(charge.x, charge.y + 1, cc); plot(charge.x, charge.y - 1, cc);
  }
}
function inView(e, m) { return e.x >= camX - m && e.x < camX + VW + m && e.y >= camY - m - 3 && e.y < camY + VH + m + 3; }
function renderSide() {
  var g = S.g, lf = S.lf, ax = S.ax, f = S.frame, x, y, e, vx, vy, bi = 0, gi;
  if ((f & 1) === 0 || renderSide.cx !== camX || !renderSide.cov) {
    for (vx = 0; vx < VW; vx++) {
      x = camX + vx; var cy = 0;
      while (cy < H && !COVER[g[cy * W + x]]) cy++;
      cover[vx] = cy;
    }
    renderSide.cov = 1; renderSide.cx = camX;
  }
  var an = f >> 3, lavaE = EL.LAVA;
  for (vy = 0; vy < VH; vy++) {
    y = camY + vy; gi = y * W + camX;
    var sk = sky[y];
    for (vx = 0; vx < VW; vx++, bi++, gi++) {
      e = g[gi];
      if (e === 0) { buf[bi] = (y > cover[vx] + 1) ? CAVE[hv[gi] & 31] : sk; }
      else {
        var a = ANIM[e];
        if (a === 0) buf[bi] = pal[(e << 5) | hv[gi]];
        else if (a === 2) buf[bi] = ax[gi] ? fuelPal[(hv[gi] + f * 2) & 31] : firePal[(hv[gi] * 3 + f * 5 + lf[gi]) & 31];
        else buf[bi] = pal[(e << 5) | ((hv[gi] + an * (e === lavaE ? 3 : 1)) & 31)];
      }
    }
  }
  var k;
  for (k = 0; k < S.ents.length; k++) if (inView(S.ents[k], 4)) drawEnt(S.ents[k]);
  drawFx(f);
}
// ------------------------------------------------------------ izris: ptičji pogled
function renderTop() {
  var g = S.g, ov = S.ov, f = S.frame, i, bi = 0, x, y, e, col, an = f >> 3, WE = EL.WATER, LV = EL.LAVA, vx, vy;
  for (vy = 0; vy < VH; vy++) {
    y = camY + vy; i = y * W + camX;
    for (vx = 0; vx < VW; vx++, i++, bi++) {
      x = camX + vx; e = g[i];
      if (e === 0) {
        col = BARE[hv[i] & 31];
        if (x > 0 && y > 0 && RAISED[g[i - W - 1]]) col = mulc(col, 52);
      } else {
        var a = ANIM[e];
        if (WATERL[e]) {
          col = pal[(e << 5) | ((hv[i] + an + ((x + y) >> 1)) & 31)];
          if ((x > 0 && !WATERL[g[i - 1]]) || (x < W - 1 && !WATERL[g[i + 1]]) || (y > 0 && !WATERL[g[i - W]]) || (y < H - 1 && !WATERL[g[i + W]])) col = blendc(col, C_WHITE, 78);
        } else if (a === 0) col = pal[(e << 5) | hv[i]];
        else if (a === 2) col = pal[(e << 5) | hv[i]];
        else col = pal[(e << 5) | ((hv[i] + an * (e === LV ? 3 : 1)) & 31)];
        if (RAISED[e]) {
          if (y < H - 1 && !RAISED[g[i + W]]) col = mulc(col, 46);
          else if (y > 0 && !RAISED[g[i - W]]) col = mulc(col, 78);
          else if (x < W - 1 && !RAISED[g[i + 1]]) col = mulc(col, 56);
        } else if (e !== WE && x > 0 && y > 0 && RAISED[g[i - W - 1]]) col = mulc(col, 52);
      }
      var o = ov[i];
      if (o) {
        if (o === 19) col = firePal[(hv[i] * 3 + f * 5 + i) & 31];
        else if (o === 17) col = blendc(col, C_GRAY, 150);
        else if (o === 16) col = blendc(col, C_STEAM, 120);
        else col = blendc(col, C_GAS, 110);
      }
      buf[bi] = col;
    }
  }
  var k;
  for (k = 0; k < S.ents.length; k++) if (inView(S.ents[k], 4)) drawEntTop(S.ents[k]);
  drawFx(f);
}
// ------------------------------------------------------------ mini zemljevid
var miniW = $('miniw'), miniC = $('mini'), miniV = $('miniv'), mctx = miniC.getContext('2d');
var mimg = null, mbuf = null, mw = 0, mh = 0, mCssW = 0, mCssH = 0, miniT = 0, miniCam = '', miniDrag = false, mcol = null;
function setupMini() {
  var big = W > VW || H > VH;
  miniW.style.display = big ? 'block' : 'none';
  $('bPan').style.display = big ? '' : 'none';
  if (!big) { panMode = false; $('bPan').classList.remove('on'); return; }
  var sc = Math.min(116 / W, 116 / H);
  mCssW = Math.max(30, Math.round(W * sc)); mCssH = Math.max(30, Math.round(H * sc));
  miniW.style.width = mCssW + 'px'; miniW.style.height = mCssH + 'px';
  mw = Math.min(W, mCssW * 2); mh = Math.min(H, mCssH * 2);
  miniC.width = mw; miniC.height = mh;
  mimg = mctx.createImageData(mw, mh); mbuf = new Uint32Array(mimg.data.buffer); mcol = new Int16Array(mw);
  miniT = 0; miniCam = '';
}
function drawMini() {
  var g = S.g, x, y, e, px, py, gx, gy, o = 0;
  if (view === 'side') {
    for (px = 0; px < mw; px++) { gx = (px * W / mw) | 0; var cy = 0; while (cy < H && !COVER[g[cy * W + gx]]) cy++; mcol[px] = cy; }
  }
  for (py = 0; py < mh; py++) {
    gy = (py * H / mh) | 0;
    for (px = 0; px < mw; px++, o++) {
      gx = (px * W / mw) | 0; e = g[gy * W + gx];
      if (e === 0) mbuf[o] = view === 'side' ? (gy > mcol[px] + 1 ? CAVE[8] : sky[gy]) : BARE[10];
      else mbuf[o] = pal[(e << 5) | 14];
    }
  }
  mctx.putImageData(mimg, 0, 0);
}
function updateMini() {
  if (miniW.style.display === 'none') return;
  var now = performance.now();
  if (now - miniT > 900) { miniT = now; drawMini(); }
  var key = camX + ',' + camY;
  if (key !== miniCam) {
    miniCam = key;
    miniV.style.left = (camX / W * mCssW) + 'px'; miniV.style.top = (camY / H * mCssH) + 'px';
    miniV.style.width = Math.max(4, VW / W * mCssW) + 'px'; miniV.style.height = Math.max(4, VH / H * mCssH) + 'px';
  }
}
function miniGo(ev) {
  var r = miniW.getBoundingClientRect();
  setCam((ev.clientX - r.left) / r.width * W - VW / 2, (ev.clientY - r.top) / r.height * H - VH / 2);
}
miniW.addEventListener('pointerdown', function (ev) { ev.preventDefault(); ev.stopPropagation(); miniDrag = true; try { miniW.setPointerCapture(ev.pointerId); } catch (e) { } miniGo(ev); });
miniW.addEventListener('pointermove', function (ev) { if (miniDrag) { ev.preventDefault(); miniGo(ev); } });
miniW.addEventListener('pointerup', function () { miniDrag = false; });
miniW.addEventListener('pointercancel', function () { miniDrag = false; });
$('bPan').addEventListener('click', function () {
  panMode = !panMode; this.classList.toggle('on', panMode);
  toast(panMode ? 'Premik: povleci s prstom' : 'Risanje: povleci s prstom', 1500);
});

function render() {
  if (view === 'top') renderTop(); else renderSide();
  ctx.putImageData(img, 0, 0);
  updateMini(S.frame);
  if (S.shake > 0) { var m = S.shake * 0.15; shakeEl.style.transform = 'translate(calc(-50% + ' + ((Math.random() - 0.5) * m).toFixed(1) + 'px), calc(-50% + ' + ((Math.random() - 0.5) * m).toFixed(1) + 'px))'; lastShake = true; }
  else if (lastShake) { shakeEl.style.transform = 'translate(-50%, -50%)'; lastShake = false; }
  var fo = S.flash > 0 ? Math.min(0.75, S.flash / 16) : 0;
  if (fo !== lastFlash) { flashEl.style.opacity = fo; lastFlash = fo; }
}
var ENT_ICON = ['🧑', '🧝', '👹', '⛏️', '🐑', '🐺', '🐟'];
function hud() {
  var c = S.count, parts = [];
  for (var k = 0; k < 7; k++) if (c[k] > 0) parts.push(ENT_ICON[k] + c[k]);
  var hs = 0; S.tribes.forEach(function (t) { hs += t.houses.length; });
  if (hs) parts.push('🏠' + hs);
  hudEl.textContent = parts.join(' ');
}

// ------------------------------------------------------------ zanka z nadzorom zmogljivosti
var last = performance.now(), acc = 0, STEP = 1000 / 60, hudT = 0, running = false, frameEma = 16;
function stepOnce() {
  if (ptr.down && ptr.has && !charge) { if (tool.t === 'el' || tool.t === 'erase' || tool.t === 'ent') applyTool(ptr.x, ptr.y, false); }
  if (ptr.spawnCd > 0) ptr.spawnCd--;
  S.step();
}
function loop(now) {
  requestAnimationFrame(loop);
  if (!running || !S) { last = now; return; }
  var dt = now - last; last = now; if (dt > 60) dt = 60;
  frameEma += (dt - frameEma) * 0.05;
  if (playing) {
    acc += dt * speed;
    var t0 = performance.now(), n = 0, maxN = Math.max(1, Math.ceil(speed));
    while (acc >= STEP && n < maxN) {
      stepOnce(); acc -= STEP; n++;
      if (performance.now() - t0 > 11) break; // nikoli ne zasuj okvirjev
    }
    if (acc > STEP * 2) acc = STEP; // upočasni namesto zdrsa
  }
  render();
  if ((hudT += dt) > 500) { hudT = 0; hud(); }
}
requestAnimationFrame(loop);

// ------------------------------------------------------------ nalaganje sveta / zamenjava pogleda
async function setupWorld(v, opts) {
  opts = opts || {};
  running = false;
  buildItems(); // spodnja vrstica mora imeti končno višino, preden izmerimo zaslon
  var q = effQuality(), gr = computeGrid(q), wd = worldDims(v, gr, q, cfg.size);
  view = v; cfg.view = v;
  VW = gr.W; VH = gr.H; W = wd.W; H = wd.H; CELL = gr.cs;
  panMode = false; $('bPan').classList.remove('on');
  setupBuffers(); layout(gr.cs); centerCam(); setupMini();
  S = newSim(v, W, H);
  curMap = curMapId();
  renderSide.cov = 0;
  var restored = false;
  if (opts.restore) { try { if (localStorage.getItem(keyAuto(v))) restored = load(keyAuto(v), true); } catch (e) { restored = false; } }
  if (!restored && opts.restore && v === 'side') { // star format
    try { var old = localStorage.getItem('sandworld_auto'); if (old) { var od = JSON.parse(old); if (od && od.rle) { decodeWorld(od); restored = true; } } } catch (e) { }
  }
  if (!restored) { showLoading('Ustvarjam svet …', 55); await tick(40); S.generate((Math.random() * 1e9) | 0, curMap); }
  if (!S.ents.length && !restored) S.recount();
  $('bView').textContent = v === 'top' ? '🛰️' : '🏞️';
  buildItems();
  acc = 0; last = performance.now();
  running = true;
  return restored;
}
async function benchmark() {
  showLoading('Merim zmogljivost telefona …', 20); await tick(60);
  var best = 0, res = { low: 0, mid: 1, high: 2 };
  try {
    var gr = computeGrid('high'), wd = worldDims('side', gr, 'high', cfg.size), s = SW.createSim(wd.W, wd.H, 7); s.generate(11, 'islands');
    var tmp = document.createElement('canvas'); tmp.width = gr.W; tmp.height = gr.H;
    var tc = tmp.getContext('2d'), im = tc.createImageData(gr.W, gr.H), bb = new Uint32Array(im.data.buffer);
    var t0 = performance.now(), i, j;
    for (i = 0; i < 40; i++) { s.paint(40 + (i & 7), 30, 4, EL.SAND, 1); s.paint(70, 30, 3, EL.WATER, 1); s.step(); }
    var ts = (performance.now() - t0) / 40;
    t0 = performance.now();
    for (i = 0; i < 20; i++) { for (j = 0; j < bb.length; j++) bb[j] = s.g[j % s.g.length] ? 0xff808080 : 0xffaa5522; tc.putImageData(im, 0, 0); }
    var tr = (performance.now() - t0) / 20;
    var tot = ts + tr;
    best = tot < 6 ? 2 : (tot < 11 ? 1 : 0);
  } catch (e) { best = 1; }
  cfg.qEff = best; saveCfg();
}

// ------------------------------------------------------------ meni
var menuEl = $('menu');
var confirmT = {};
function confirmBtn(btn, key, msg, fn) {
  if (confirmT[key]) { clearTimeout(confirmT[key]); confirmT[key] = 0; btn.classList.remove('warn'); fn(); return; }
  toast(msg + ' (tapni še enkrat)', 2200); btn.classList.add('warn');
  confirmT[key] = setTimeout(function () { confirmT[key] = 0; btn.classList.remove('warn'); }, 2200);
}
function openMenu(scrollMaps) {
  var maps = mapsOf(view), mid = curMapId();
  var h = '<div class="shead"><h2>Meni</h2><button id="mClose">✕</button></div>';
  h += '<h3>Pogled</h3><div class="seg"><button data-view="side" class="' + (view === 'side' ? 'sel' : '') + '">🏞️ Stranski<small>kot sand:box</small></button>' +
    '<button data-view="top" class="' + (view === 'top' ? 'sel' : '') + '">🛰️ Ptičji<small>kot WorldBox</small></button></div>';
  h += '<h3 id="secMaps">Mape (' + (view === 'top' ? 'ptičji pogled' : 'stranski pogled') + ')</h3><div class="cards">';
  maps.forEach(function (m) { h += '<button class="card' + (m.id === mid ? ' sel' : '') + '" data-map="' + m.id + '"><span class="em">' + m.ic + '</span>' + m.n + '</button>'; });
  h += '</div>';
  h += '<h3>Velikost sveta</h3><div class="seg">';
  var q0 = effQuality(), gr0 = computeGrid(q0);
  ['Majhen', 'Velik', 'Večji', 'Ogromen'].forEach(function (nm, i) {
    var wd0 = worldDims(view, gr0, q0, i), fx = wd0.W / gr0.W, fy = wd0.H / gr0.H, lab = (view === 'top') ? '×' + (fx * fy).toFixed(1).replace('.0', '') + ' ploščine' : '×' + fx.toFixed(1).replace('.0', '') + ' širine';
    h += '<button data-size="' + i + '" class="' + (cfg.size === i ? 'sel' : '') + '">' + nm + '<small>' + lab + '</small></button>';
  });
  h += '</div><div class="note">Večji svet = več prostora za premikanje (dva prsta ali ✋, mini zemljevid zgoraj desno). Sprememba ustvari nov svet.</div>';
  h += '<h3>Kakovost / hitrost</h3><div class="seg">';
  [['auto', 'Samodejno'], ['low', 'Hitro'], ['mid', 'Srednje'], ['high', 'Lepo']].forEach(function (q) { h += '<button data-q="' + q[0] + '" class="' + (cfg.quality === q[0] ? 'sel' : '') + '">' + q[1] + '</button>'; });
  h += '</div><div class="note">Če se igra trza, izberi »Hitro«. Sprememba ustvari nov svet.' + (cfg.quality === 'auto' ? ' Samodejno zdaj: ' + ({ low: 'Hitro', mid: 'Srednje', high: 'Lepo' }[effQuality()]) + '.' : '') + '</div>';
  h += '<h3>Svet</h3><div class="acts"><button class="act" id="mNew">🌍 Nov svet</button><button class="act" id="mClear">🗑️ Pobriši vse</button>' +
    '<button class="act" id="mSave">💾 Shrani</button><button class="act" id="mLoad">📂 Naloži</button></div>';
  h += '<div class="note">Vsak pogled ima svoje shranjene svetove. Igra se sama shrani, ko jo zapreš.</div>';
  menuEl.innerHTML = h; menuEl.classList.remove('hidden'); menuEl.scrollTop = 0;
  if (scrollMaps) { var sm = $('secMaps'); if (sm) menuEl.scrollTop = sm.offsetTop - 48; }
  $('mClose').onclick = closeMenu;
  Array.prototype.forEach.call(menuEl.querySelectorAll('[data-view]'), function (b) { b.onclick = function () { switchView(b.getAttribute('data-view')); }; });
  Array.prototype.forEach.call(menuEl.querySelectorAll('[data-map]'), function (b) { b.onclick = function () { newMap(b.getAttribute('data-map')); }; });
  Array.prototype.forEach.call(menuEl.querySelectorAll('[data-size]'), function (b) { b.onclick = function () { setSize(+b.getAttribute('data-size')); }; });
  Array.prototype.forEach.call(menuEl.querySelectorAll('[data-q]'), function (b) { b.onclick = function () { setQuality(b.getAttribute('data-q')); }; });
  $('mNew').onclick = function () { newMap(curMapId()); };
  $('mClear').onclick = function () { confirmBtn(this, 'clr', 'Pobriši vse?', function () { S.clear(); if (view === 'side') { } toast('Prazen svet'); closeMenu(); }); };
  $('mSave').onclick = function () { save(keySlot(view), false); };
  $('mLoad').onclick = function () { if (load(keySlot(view), false)) closeMenu(); };
}
function closeMenu() { menuEl.classList.add('hidden'); }
async function switchView(v) {
  if (v === view) { closeMenu(); return; }
  closeMenu(); autosave(); showLoading(v === 'top' ? 'Pripravljam ptičji pogled …' : 'Pripravljam stranski pogled …', 25); await tick(60);
  saveCfg();
  var restored = await setupWorld(v, { restore: true });
  saveCfg(); hideLoading();
  toast(restored ? 'Nadaljuješ, kjer si ostal' : (v === 'top' ? 'Ptičji pogled' : 'Stranski pogled'), 2200);
}
async function newMap(id) {
  closeMenu(); showLoading('Ustvarjam svet …', 30); await tick(60);
  if (view === 'top') cfg.mapTop = id; else cfg.mapSide = id;
  curMap = id; saveCfg();
  running = false; await tick(20);
  S.generate((Math.random() * 1e9) | 0, id);
  S.weather.rain = S.weather.acid = S.weather.snow = 0;
  buildItems(); acc = 0; last = performance.now(); running = true;
  hideLoading();
  var mm = mapsOf(view).filter(function (m) { return m.id === id; })[0];
  toast(mm ? mm.ic + ' ' + mm.n : 'Nov svet', 1800);
}
async function setSize(i) {
  cfg.size = i; saveCfg();
  closeMenu(); showLoading('Ustvarjam večji svet …', 25); await tick(60);
  await setupWorld(view, { restore: false });
  hideLoading(); toast('Velikost sveta: ' + ['majhen', 'velik', 'večji', 'ogromen'][i] + (canPan() ? ' · premik z dvema prstoma ali ✋' : ''), 2600);
}
async function setQuality(q) {
  cfg.quality = q; saveCfg();
  closeMenu(); showLoading('Spreminjam kakovost …', 25); await tick(60);
  if (q === 'auto' && !cfg.qEff) await benchmark();
  await setupWorld(view, { restore: false });
  hideLoading(); toast('Kakovost: ' + ({ auto: 'samodejno', low: 'hitro', mid: 'srednje', high: 'lepo' }[q]), 2000);
}
$('bMenu').addEventListener('click', function () { openMenu(false); });
$('bMaps').addEventListener('click', function () { openMenu(true); });
$('bView').addEventListener('click', function () { switchView(view === 'top' ? 'side' : 'top'); });
window.addEventListener('resize', function () { if (S && !running) return; });

// ------------------------------------------------------------ zagon
(async function boot() {
  showLoading('Nalagam slikice …', 10); await tick(50);
  try { ['EMPTY'].length; for (var i = 0; i < N_EL; i++) ICONS.el(i); for (var j = 0; j < 7; j++) ICONS.ent(j); ['lightning', 'meteor', 'tornado', 'quake', 'bomb', 'nuke', 'hole', 'rain', 'acid', 'snow', 'erase'].forEach(function (p) { ICONS.power(p); }); } catch (e) { }
  showLoading('Merim zaslon …', 30); await tick(30);
  if (cfg.quality === 'auto' && !cfg.qEff) await benchmark();
  showLoading('Nalagam svet …', 60); await tick(40);
  var restored = await setupWorld(cfg.view === 'top' ? 'top' : 'side', { restore: true });
  saveCfg();
  hideLoading();
  toast(restored ? 'Nadaljuješ, kjer si ostal' : (canPan() ? 'Svet je večji od zaslona: premik z dvema prstoma ali ✋' : 'Izberi snov spodaj in riši s prstom'), 3600);
})();
window.__sw = {
  get S() { return S; }, pick: pick, CATS: CATS, setBrush: function (b) { brush = b; }, tool: function () { return tool; },
  switchView: switchView, newMap: newMap, setQuality: setQuality, openMenu: openMenu, cfg: cfg, get view() { return view; }, get dims() { return { W: W, H: H, VW: VW, VH: VH, camX: camX, camY: camY, CELL: CELL }; }, setSize: setSize, setCam: setCam,
  ems: function () { return frameEma; }, renderOnce: render
};
})();

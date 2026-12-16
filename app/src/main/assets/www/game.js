/* SandWorld - zaslon, vnos in izris */
(function () {
'use strict';
var SW = window.SandWorld, EL = SW.EL, T = SW.T, TD = SW.TD, N_EL = SW.N;
var $ = function (id) { return document.getElementById(id); };

// ------------------------------------------------------------ mreža
var stage = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
function computeGrid() {
  var sw = Math.max(200, stage.clientWidth), sh = Math.max(200, stage.clientHeight);
  var W = Math.round(Math.max(120, Math.min(200, sw / 2.4)));
  var H = Math.round(sh * W / sw);
  H = Math.max(150, Math.min(420, H));
  return { W: W, H: H };
}
var grid = computeGrid(), W = grid.W, H = grid.H;
cv.width = W; cv.height = H;
var S = SW.createSim(W, H, (Date.now() & 0x7fffffff) | 1);
var img = ctx.createImageData(W, H), buf = new Uint32Array(img.data.buffer);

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
var firePal = new Uint32Array(32), fuelPal = new Uint32Array(32);
for (var f0 = 0; f0 < 32; f0++) {
  var u = f0 / 31;
  firePal[f0] = pk(255, cl(235 - u * 150), cl(110 - u * 100));
  fuelPal[f0] = pk(cl(255 - u * 70), cl(120 - u * 90), cl(20 + u * 10));
}
var sky = new Uint32Array(H);
for (var y0 = 0; y0 < H; y0++) {
  var s = y0 / (H - 1);
  sky[y0] = pk(cl(22 + s * 70), cl(40 + s * 110), cl(88 + s * 118));
}
var CAVE = new Uint32Array(32);
for (var c0 = 0; c0 < 32; c0++) CAVE[c0] = pk(24 + (c0 & 3), 20 + (c0 & 3), 32 + ((c0 >> 2) & 3));
var ANIM = new Uint8Array(N_EL);
[EL.LAVA, EL.WATER, EL.SWATER, EL.ACID, EL.NITRO, EL.VOID, EL.CLONE, EL.GAS].forEach(function (e) { ANIM[e] = 1; });
ANIM[EL.FIRE] = 2;
var hv = new Uint8Array(W * H);
for (var h0 = 0; h0 < hv.length; h0++) hv[h0] = (Math.random() * 32) | 0;
var COVER = new Uint8Array(N_EL);
[EL.STONE, EL.GRASS, EL.METAL, EL.WALL].forEach(function (e) { COVER[e] = 1; });
var cover = new Int16Array(W);

// ------------------------------------------------------------ izris bitij
var SKIN = [pk(240, 200, 160), pk(214, 240, 206), pk(96, 170, 70), pk(232, 172, 132)];
function plot(x, y, c) { if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = c; }
function mix(c, k) { // posvetli/potemni
  var r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
  return pk(cl(r * k), cl(g * k), cl(b * k));
}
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
      var dark = mix(c, 0.65), skin = SKIN[e.t];
      var foot = pk(70, 50, 40);
      if (e.t === 3) { // pritlikavec
        plot(x, y - 2, pk(150, 150, 160)); plot(x - 1, y - 2, pk(150, 150, 160)); plot(x + 1, y - 2, pk(150, 150, 160));
        plot(x, y - 1, skin);
        plot(x - 1, y, c); plot(x, y, pk(200, 120, 50)); plot(x + 1, y, c);
        plot(x - 1, y + 0, c);
        if (step) { plot(x - 1, y, foot); } else { plot(x + 1, y, foot); }
        plot(x, y - 1, skin);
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
    case 4: { // ovca
      var wool = pk(246, 246, 246), dk = pk(60, 56, 56);
      plot(x - 1, y - 1, wool); plot(x, y - 1, wool); plot(x + 1, y - 1, wool);
      plot(x, y - 2, wool);
      plot(x + 2 * d, y - 1, dk);
      plot(x - 1, y, dk); plot(x + 1, y, dk);
      break;
    }
    case 5: { // volk
      var gr = pk(120, 122, 132), gr2 = pk(80, 82, 92);
      plot(x - 1, y - 1, gr); plot(x, y - 1, gr); plot(x + 1, y - 1, gr);
      plot(x + 2 * d, y - 1, pk(150, 152, 160)); plot(x + 2 * d, y - 2, gr2);
      plot(x - 2 * d, y - 2, gr2);
      if (step) { plot(x - 1, y, gr2); plot(x + 1, y, gr2); } else { plot(x, y, gr2); plot(x + 1, y, gr2); }
      break;
    }
    case 6: { // riba
      plot(x, y, pk(236, 244, 120)); plot(x - e.dx, y, pk(170, 196, 70));
      break;
    }
  }
  if (e.burn > 0) {
    plot(x + ((Math.random() * 3) | 0) - 1, y - h, firePal[(Math.random() * 12) | 0]);
    plot(x, y - h + 1, firePal[(Math.random() * 16) | 0]);
  }
}

// ------------------------------------------------------------ vnos / orodja
var CATS = [
  { id: 'powder', name: 'Prah', items: ['SAND', 'DIRT', 'SALT', 'SNOW', 'ASH', 'COAL', 'GUNP', 'SEED'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'liquid', name: 'Tekočine', items: ['WATER', 'SWATER', 'OIL', 'LAVA', 'ACID', 'NITRO', 'BLOOD'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'gas', name: 'Plini', items: ['FIRE', 'STEAM', 'SMOKE', 'GAS'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'solid', name: 'Trdno', items: ['STONE', 'WOOD', 'PLANK', 'LEAF', 'GRASS', 'PLANT', 'METAL', 'GLASS', 'ICE', 'WALL'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'special', name: 'Posebno', items: ['TNT', 'FUSE', 'VOID', 'CLONE'].map(function (k) { return { t: 'el', id: EL[k] }; }) },
  { id: 'life', name: 'Bitja', items: [0, 1, 2, 3, 4, 5, 6].map(function (k) { return { t: 'ent', id: k }; }) },
  {
    id: 'power', name: 'Moči', items: [
      { t: 'w', id: 'rain', n: 'Dež', ic: '🌧️' }, { t: 'w', id: 'acid', n: 'Kisli dež', ic: '☣️' }, { t: 'w', id: 'snow', n: 'Sneg', ic: '❄️' },
      { t: 'p', id: 'lightning', n: 'Strela', ic: '⚡' }, { t: 'p', id: 'meteor', n: 'Meteor', ic: '☄️' }, { t: 'p', id: 'tornado', n: 'Tornado', ic: '🌪️' },
      { t: 'p', id: 'quake', n: 'Potres', ic: '🫨' }, { t: 'p', id: 'bomb', n: 'Bomba', ic: '💣' }, { t: 'p', id: 'nuke', n: 'Atomska', ic: '☢️' },
      { t: 'p', id: 'hole', n: 'Črna luknja', ic: '🕳️' }
    ]
  }
];
var ENT_ICON = ['🧑', '🧝', '👹', '⛏️', '🐑', '🐺', '🐟'];
var ENT_COL = ['#f0c8a0', '#d6f0ce', '#60aa46', '#e8ac84', '#f6f6f6', '#78808c', '#ecf478'];
var tool = { t: 'el', id: EL.SAND };
var brush = 3, playing = true, speed = 1;
var ptr = { down: false, x: 0, y: 0, lx: 0, ly: 0, has: false, spawnCd: 0 };

function css(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
function toast(msg, ms) {
  var t = $('toast'); t.textContent = msg; t.style.opacity = 1;
  clearTimeout(toast.h); toast.h = setTimeout(function () { t.style.opacity = 0; }, ms || 1800);
}
var tabsEl = $('tabs'), itemsEl = $('items'), curCat = 0;
function itemLabel(it) {
  if (it.t === 'el') return { n: T[it.id].n, col: css(T[it.id].c) };
  if (it.t === 'ent') return { n: TD[it.id].n, col: ENT_COL[it.id], ic: ENT_ICON[it.id] };
  return { n: it.n, col: '#556', ic: it.ic };
}
function sameTool(it) { return tool.t === it.t && tool.id === it.id; }
function buildItems() {
  itemsEl.innerHTML = '';
  var items = [{ t: 'erase', id: 0 }].concat(CATS[curCat].items);
  items.forEach(function (it) {
    var b = document.createElement('button');
    b.className = 'item';
    var lab = it.t === 'erase' ? { n: 'Radirka', col: '#2a2f3d', ic: '🧽' } : itemLabel(it);
    var sw = document.createElement('span'); sw.className = 'sw';
    if (lab.ic) { sw.textContent = lab.ic; sw.style.background = it.t === 'ent' ? 'rgba(255,255,255,.08)' : 'transparent'; }
    else sw.style.background = lab.col;
    var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = lab.n;
    b.appendChild(sw); b.appendChild(nm);
    b.dataset.t = it.t; b.dataset.id = it.id;
    if ((it.t === 'w' && S.weather[it.id]) || sameTool(it)) b.classList.add('sel');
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
    tool = { t: it.t, id: it.id };
    if (it.t === 'p') toast('Tapni na svet: ' + it.n);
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
buildItems();

function cellOf(ev) {
  var r = stage.getBoundingClientRect();
  var sc = Math.min(r.width / W, r.height / H);
  var ox = (r.width - W * sc) / 2, oy = (r.height - H * sc) / 2;
  return { x: Math.floor((ev.clientX - r.left - ox) / sc), y: Math.floor((ev.clientY - r.top - oy) / sc) };
}
function applyTool(x, y, first) {
  var tl = tool;
  if (tl.t === 'erase') { S.paint(x, y, brush, 0, 1); S.killIn(x, y, brush); return; }
  if (tl.t === 'el') {
    var k = SW.KIND[tl.id], pr = (k === 1 || k === 2) ? 0.45 : (k === 3 ? 0.25 : 1);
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
  if (tl.t === 'p' && first) {
    switch (tl.id) {
      case 'lightning': S.lightning(x); break;
      case 'meteor': S.meteor(x); break;
      case 'tornado': S.tornado(x); break;
      case 'quake': S.earthquake(x); break;
      case 'bomb': S.bomb(x, 10, 0); break;
      case 'nuke': S.bomb(x, 26, 1); break;
      case 'hole': S.blackhole(x, y); break;
    }
  }
}
function stroke(x0, y0, x1, y1, first) {
  var dx = x1 - x0, dy = y1 - y0, n = Math.max(Math.abs(dx), Math.abs(dy));
  if (tool.t === 'p' || n < 1) { applyTool(x1, y1, first); return; }
  var step = Math.max(1, Math.floor(brush * 0.7));
  for (var i = 0; i <= n; i += step) applyTool(Math.round(x0 + dx * i / n), Math.round(y0 + dy * i / n), first && i === 0);
  applyTool(x1, y1, false);
}
stage.addEventListener('pointerdown', function (ev) {
  if (ev.target.closest && ev.target.closest('button')) return;
  ev.preventDefault();
  try { stage.setPointerCapture(ev.pointerId); } catch (e) { }
  var c = cellOf(ev);
  ptr.down = true; ptr.x = ptr.lx = c.x; ptr.y = ptr.ly = c.y; ptr.has = true;
  stroke(c.x, c.y, c.x, c.y, true);
});
stage.addEventListener('pointermove', function (ev) {
  var c = cellOf(ev);
  ptr.x = c.x; ptr.y = c.y; ptr.has = true;
  if (ptr.down) { stroke(ptr.lx, ptr.ly, c.x, c.y, false); ptr.lx = c.x; ptr.ly = c.y; }
});
function up() { ptr.down = false; }
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', up);
stage.addEventListener('pointerleave', function () { if (!ptr.down) ptr.has = false; });
stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });

// zgornja vrstica
$('brush').addEventListener('input', function (e) { brush = +e.target.value; });
$('bPlay').addEventListener('click', function () { playing = !playing; this.textContent = playing ? '⏸' : '▶'; });
var SPEEDS = [1, 2, 4, 0.5];
$('bSpeed').addEventListener('click', function () {
  var i = (SPEEDS.indexOf(speed) + 1) % SPEEDS.length; speed = SPEEDS[i];
  this.textContent = (speed === 0.5 ? '½' : speed) + '×';
});
var confirmT = {};
function confirm2(btn, key, msg, fn) {
  if (confirmT[key]) { clearTimeout(confirmT[key]); confirmT[key] = 0; btn.classList.remove('warn'); fn(); return; }
  toast(msg + ' (tapni še enkrat)', 2200); btn.classList.add('warn');
  confirmT[key] = setTimeout(function () { confirmT[key] = 0; btn.classList.remove('warn'); }, 2200);
}
$('bGen').addEventListener('click', function () { confirm2(this, 'gen', 'Nov svet?', function () { S.generate((Math.random() * 1e9) | 0); toast('Nov svet!'); }); });
$('bClear').addEventListener('click', function () { confirm2(this, 'clr', 'Pobriši vse?', function () { S.clear(); toast('Prazen svet'); }); });

// ------------------------------------------------------------ shranjevanje
function encodeWorld() {
  var g = S.g, out = [], prev = g[0], n = 0;
  for (var i = 0; i < g.length; i++) {
    if (g[i] === prev && n < 60000) n++; else { out.push(prev, n); prev = g[i]; n = 1; }
  }
  out.push(prev, n);
  return {
    W: W, H: H, rle: out.join(','), weather: S.weather,
    tribes: S.tribes.map(function (t) { return { id: t.id, race: t.race, color: t.color, hx: t.hx, wood: t.wood, houses: t.houses }; }),
    ents: S.ents.map(function (e) { return { t: e.t, x: e.x, y: e.y, hp: e.hp, age: e.age, tr: e.tribe ? e.tribe.id : -1, en: e.energy, d: e.dir }; }),
    nextTribe: S.nextTribe
  };
}
function decodeWorld(d) {
  var a = d.rle.split(',').map(Number), cells = new Uint8Array(d.W * d.H), p = 0, i, k;
  for (i = 0; i < a.length; i += 2) for (k = 0; k < a[i + 1]; k++) cells[p++] = a[i];
  S.clear();
  var ox = 0, oy = H - d.H; // poravnaj spodaj
  for (var y = 0; y < d.H; y++) for (var x = 0; x < d.W; x++) {
    var tx = x + ox, ty = y + oy;
    if (tx >= 0 && tx < W && ty >= 0 && ty < H) { var v = cells[y * d.W + x]; S.g[ty * W + tx] = v; S.lf[ty * W + tx] = S.initLife(v); }
  }
  S.nextTribe = d.nextTribe || 0;
  var tmap = {};
  d.tribes.forEach(function (t) {
    var nt = { id: S.tribes.length, race: t.race, color: t.color, hx: t.hx, wood: t.wood, houses: t.houses.map(function (h) { return { x: h.x + ox, y: h.y + oy }; }), pop: 0 };
    S.tribes.push(nt); tmap[t.id] = nt;
  });
  d.ents.forEach(function (e) {
    var ne = S.addEnt(e.t, e.x + ox, e.y + oy, false);
    if (ne) { ne.hp = e.hp; ne.age = e.age; ne.energy = e.en; ne.dir = e.d; if (e.tr >= 0 && tmap[e.tr]) ne.tribe = tmap[e.tr]; }
  });
  if (d.weather) { S.weather.rain = d.weather.rain | 0; S.weather.acid = d.weather.acid | 0; S.weather.snow = d.weather.snow | 0; }
  S.recount();
}
function save(key, quiet) {
  try { localStorage.setItem(key, JSON.stringify(encodeWorld())); if (!quiet) toast('Shranjeno'); return true; }
  catch (e) { if (!quiet) toast('Shranjevanje ni uspelo'); return false; }
}
function load(key, quiet) {
  try {
    var s = localStorage.getItem(key);
    if (!s) { if (!quiet) toast('Ni shranjene igre'); return false; }
    decodeWorld(JSON.parse(s)); buildItems();
    if (!quiet) toast('Naloženo'); return true;
  } catch (e) { if (!quiet) toast('Nalaganje ni uspelo'); return false; }
}
$('bSave').addEventListener('click', function () { save('sandworld_slot', false); });
$('bLoad').addEventListener('click', function () { load('sandworld_slot', false); });
document.addEventListener('visibilitychange', function () { if (document.hidden) save('sandworld_auto', true); });
window.addEventListener('pagehide', function () { save('sandworld_auto', true); });
setInterval(function () { if (playing) save('sandworld_auto', true); }, 20000);

// ------------------------------------------------------------ izris
var shakeEl = cv, flashEl = $('flash'), hudEl = $('hud');
function render() {
  var g = S.g, lf = S.lf, ax = S.ax, f = S.frame, i = 0, x, y, e;
  for (x = 0; x < W; x++) {
    var cy = 0;
    while (cy < H && !COVER[g[cy * W + x]]) cy++;
    cover[x] = cy;
  }
  var an = f >> 3;
  for (y = 0; y < H; y++) {
    var sk = sky[y];
    for (x = 0; x < W; x++, i++) {
      e = g[i];
      if (e === 0) { buf[i] = (y > cover[x] + 1) ? CAVE[hv[i] & 31] : sk; }
      else {
        var a = ANIM[e];
        if (a === 0) buf[i] = pal[(e << 5) | hv[i]];
        else if (a === 2) buf[i] = ax[i] ? fuelPal[(hv[i] + f * 2) & 31] : firePal[(hv[i] * 3 + f * 5 + lf[i]) & 31];
        else buf[i] = pal[(e << 5) | ((hv[i] + an * (e === EL.LAVA ? 3 : 1)) & 31)];
      }
    }
  }
  // hiše, delci
  var k, p;
  for (k = 0; k < S.parts.length; k++) {
    p = S.parts[k];
    var c = p.k === 1 ? pk(255, 220, 120) : (p.k === 2 ? pk(255, 90, 60) : pal[(p.el << 5) | 12]);
    var px = Math.floor(p.x), py = Math.floor(p.y);
    plot(px, py, c);
    if (p.k) { plot(px + 1, py, c); plot(px, py + 1, c); plot(px + 1, py + 1, pk(255, 160, 40)); plot(px, py - 1, pk(255, 120, 30)); }
  }
  for (k = 0; k < S.ents.length; k++) drawEnt(S.ents[k]);
  // strele
  for (k = 0; k < S.bolts.length; k++) {
    var bo = S.bolts[k];
    for (var q = 0; q < bo.pts.length; q++) {
      plot(bo.pts[q][0], bo.pts[q][1], pk(255, 255, 255));
      if (bo.ttl > 4) { plot(bo.pts[q][0] + 1, bo.pts[q][1], pk(190, 210, 255)); plot(bo.pts[q][0] - 1, bo.pts[q][1], pk(190, 210, 255)); }
    }
  }
  // tornado
  for (k = 0; k < S.tornados.length; k++) {
    var tn = S.tornados[k], base = tn.y || H - 1;
    for (var hh = 0; hh < 42; hh++) {
      var rad = 1.5 + hh * 0.2, ox = Math.sin(hh * 0.5 + f * 0.35) * rad;
      var yy = Math.round(base - hh);
      var gc = pk(200 - hh * 2, 205 - hh * 2, 215 - hh * 2);
      plot(Math.round(tn.x + ox), yy, gc); plot(Math.round(tn.x - ox), yy, gc);
      plot(Math.round(tn.x + ox * 0.5), yy, pk(150, 155, 165));
    }
  }
  // črna luknja
  for (k = 0; k < S.holes.length; k++) {
    var bh = S.holes[k];
    for (var an2 = 0; an2 < 24; an2++) {
      var ang = an2 * 0.2618 + f * 0.15, rr = 3 + (an2 & 1) * 1.5;
      plot(Math.round(bh.x + Math.cos(ang) * rr), Math.round(bh.y + Math.sin(ang) * rr), pk(190, 90, 255));
    }
    plot(bh.x, bh.y, pk(0, 0, 0)); plot(bh.x + 1, bh.y, pk(0, 0, 0)); plot(bh.x - 1, bh.y, pk(0, 0, 0)); plot(bh.x, bh.y + 1, pk(0, 0, 0)); plot(bh.x, bh.y - 1, pk(0, 0, 0));
  }
  // obroč čopiča
  if (ptr.has && (tool.t === 'el' || tool.t === 'erase' || tool.t === 'ent')) {
    var r = brush, steps = Math.max(12, r * 7);
    for (var s = 0; s < steps; s++) {
      var a2 = s / steps * 6.2832, rx = Math.round(ptr.x + Math.cos(a2) * (r + 0.5)), ry = Math.round(ptr.y + Math.sin(a2) * (r + 0.5));
      if (rx >= 0 && rx < W && ry >= 0 && ry < H) { var bi = ry * W + rx, old = buf[bi]; buf[bi] = pk(((old & 255) + 255) >> 1, (((old >> 8) & 255) + 255) >> 1, (((old >> 16) & 255) + 255) >> 1); }
    }
  }
  ctx.putImageData(img, 0, 0);
  // tresenje in bliskanje
  if (S.shake > 0) { var m = S.shake * 0.15; shakeEl.style.transform = 'translate(' + ((Math.random() - 0.5) * m).toFixed(1) + 'px,' + ((Math.random() - 0.5) * m).toFixed(1) + 'px)'; }
  else if (shakeEl.style.transform) shakeEl.style.transform = '';
  flashEl.style.opacity = S.flash > 0 ? Math.min(0.75, S.flash / 16) : 0;
}
function hud() {
  var c = S.count, parts = [];
  for (var k = 0; k < 7; k++) if (c[k] > 0) parts.push(ENT_ICON[k] + c[k]);
  var hs = 0; S.tribes.forEach(function (t) { hs += t.houses.length; });
  if (hs) parts.push('🏠' + hs);
  hudEl.textContent = parts.join(' ');
}

// ------------------------------------------------------------ zanka
var last = performance.now(), acc = 0, STEP = 1000 / 60, hudT = 0;
function stepOnce() {
  if (ptr.down && ptr.has) { if (tool.t === 'el' || tool.t === 'erase' || tool.t === 'ent') applyTool(ptr.x, ptr.y, false); }
  if (ptr.spawnCd > 0) ptr.spawnCd--;
  S.step();
}
function loop(now) {
  requestAnimationFrame(loop);
  var dt = now - last; last = now; if (dt > 100) dt = 100;
  if (playing) {
    acc += dt * speed;
    var n = 0;
    while (acc >= STEP && n < 6) { stepOnce(); acc -= STEP; n++; }
    if (n >= 6) acc = 0;
  }
  render();
  if ((hudT += dt) > 500) { hudT = 0; hud(); }
}

// zagon
var restored = false;
try { if (localStorage.getItem('sandworld_auto')) restored = load('sandworld_auto', true); } catch (e) { restored = false; }
if (!restored) S.generate((Math.random() * 1e9) | 0);
if (!S.ents.length && !restored) S.recount();
toast(restored ? 'Nadaljuješ, kjer si ostal' : 'Izberi snov spodaj in riši s prstom', 3200);
requestAnimationFrame(loop);
window.__sw = { S: S, pick: pick, CATS: CATS, setBrush: function (b) { brush = b; }, tool: function () { return tool; } };
})();

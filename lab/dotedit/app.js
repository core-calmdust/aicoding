/* DOT EDIT — a pixel editor for BITBOX art built by tools/<game>/build.py (sheets + art.js frame table).
   Pick a frame, redraw it with the sheet's own colours, watch the motion, save PNGs or an edit bundle (ZIP),
   and try the edit in the game at once: edits live in localStorage[store], and the game page opened with
   ?art=local draws them in place of the built frames (and picks up every change while it is open).
   Bundles go back into the build through tools/<game>/hand.py import (tools/<game>/hand/ wins over the generator). */
(function () {
'use strict';
const GAMES = {
  borrowed: {
    name: 'BORROWED TIME', glob: 'BorrowedArt', art: '../../bitbox/games/borrowed/art.js', dir: '../../bitbox/games/borrowed/art/',
    store: 'dotedit-borrowed', play: '../../bitbox/?g=borrowed&art=local',
    sheets: [['rook', 'ルーク'], ['chr', '敵'], ['boss', 'ボス・画面'], ['fx', 'エフェクト'], ['fire', '炎・煙'], ['deb', '破片'], ['st1', '小物・街']],
    cats: {
      'r.lo': '脚（下半身）', 'r.up': '上半身', 'r.fa': '左手の銃（後ろの腕）', 'r.sc': 'マフラー（風・持ち上がり・揺れ）', 'r.ct': 'コートの裾（風・持ち上がり・揺れ）', 'r.hr': '髪のハネ（なびき・上下・はためき）',
      'e.grunt': '雑兵', 'e.brute': '大男', 'e.jack': 'ジャックドー', 'e.thrower': '投げ屋', 'e.snipe': 'スナイパー',
      b: 'BLACK WING（ボス）', h: '霊柩車（中ボス）', ui: '画面の部品', x: '爆発', f: '弾・火花・煙など', g: '飛び散る破片', p: '小物', a: '街の暮らし', fl: '炎', sm: '煙'
    },
    skip: /^st\d+(near|sky|far|mid)$/,
    first: { rook: 'r.lo.run0', chr: 'e.grunt.idle0' },
    rook: true
  }
};
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const GM = GAMES[Q.get('g')] || GAMES.borrowed;

/* ---------------- state ---------------- */
let ART = null;
const SH = {};          // sheet → canvas with the built pixels
const FR = {};          // key → { key, sheet, x, y, w, h, ax, ay }
const ORIG = {};        // key → buffer of the built frame (lazy)
const EDIT = {};        // key → buffer being edited (only frames that differ from the build)
const BASE = {};        // key → the build's frame as it was when the edit began ({w,h,ax,ay,hash}) — tells a stale edit
const HIST = {};        // key → { u: [], r: [] }
const GROUPS = {};      // sheet → [{ id, cat, keys }]
const GROUP_OF = {};    // key → group
let sheet = 'rook', group = null, key = null;
let color = [255, 255, 255, 255], tool = 'pen';
let grid = true, onion = false, anchorOn = true;
const view = { z: 8, ax: 0, ay: 0 };   // z: screen px per pixel; ax, ay: where the frame's anchor sits on screen (CSS px)
let my = [];

/* ---------------- buffers ---------------- */
const mk = (w, h, ax, ay, d) => ({ w, h, ax, ay, d: d || new Uint8ClampedArray(w * h * 4) });
const clone = b => mk(b.w, b.h, b.ax, b.ay, new Uint8ClampedArray(b.d));
const same = (a, b) => { if (a.w !== b.w || a.h !== b.h || a.ax !== b.ax || a.ay !== b.ay) return false; for (let i = 0; i < a.d.length; i++) if (a.d[i] !== b.d[i]) return false; return true; };
function orig(k) {
  if (ORIG[k]) return ORIG[k];
  const f = FR[k], id = SH[f.sheet].getContext('2d').getImageData(f.x, f.y, f.w, f.h);
  return (ORIG[k] = mk(f.w, f.h, f.ax, f.ay, id.data));
}
const cur = k => EDIT[k] || orig(k);
// the build's pixels, hashed the same way tools/<game>/hand.py does (rgb only where fully opaque: canvases round the rest)
function hash(b) {
  let h = 0x811c9dc5; const d = b.d;
  const f = v => { h ^= v; h = Math.imul(h, 0x01000193) >>> 0; };
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a === 255) { f(d[i]); f(d[i + 1]); f(d[i + 2]); f(255); } else f(a); }
  return ('00000000' + h.toString(16)).slice(-8);
}
function trim(b) {
  let x0 = b.w, y0 = b.h, x1 = -1, y1 = -1;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (b.d[(y * b.w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return mk(1, 1, b.ax, b.ay);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, o = mk(w, h, b.ax - x0, b.ay - y0);
  for (let y = 0; y < h; y++) o.d.set(b.d.subarray(((y + y0) * b.w + x0) * 4, ((y + y0) * b.w + x0 + w) * 4), y * w * 4);
  return o;
}
// grow b so pixel (x, y) is inside (the anchor keeps its place on screen)
function grow(b, l, t, r, btm) {
  if (l <= 0 && t <= 0 && r <= 0 && btm <= 0) return false;
  l = Math.max(0, l); t = Math.max(0, t); r = Math.max(0, r); btm = Math.max(0, btm);
  const w = b.w + l + r, h = b.h + t + btm;
  if (w > 512 || h > 512) return false;
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < b.h; y++) d.set(b.d.subarray(y * b.w * 4, (y + 1) * b.w * 4), ((y + t) * w + l) * 4);
  b.w = w; b.h = h; b.d = d; b.ax += l; b.ay += t;
  return true;
}
const toCanvas = b => { const c = document.createElement('canvas'); c.width = b.w; c.height = b.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.d), b.w, b.h), 0, 0); return c; };
const fromImage = (im, ax, ay) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return mk(im.width, im.height, ax, ay, g.getImageData(0, 0, im.width, im.height).data); };
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error(src)); im.src = src; });

/* ---------------- saving (localStorage) ---------------- */
let saveT = 0;
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveNow, 350); }
function saveNow() {
  const out = { v: 1, game: GM.glob, frames: {} };
  for (const k in EDIT) {
    const t = trim(EDIT[k]);
    out.frames[k] = { ax: t.ax, ay: t.ay, w: t.w, h: t.h, png: toCanvas(t).toDataURL('image/png'), base: BASE[k] };
  }
  try { localStorage.setItem(GM.store, JSON.stringify(out)); } catch (e) { toast('このブラウザに保存できませんでした（容量）。ZIP で保存してください'); }
}
async function loadSaved() {
  let s; try { s = JSON.parse(localStorage.getItem(GM.store) || 'null'); } catch (e) { s = null; }
  try { my = JSON.parse(localStorage.getItem(GM.store + '-my') || '[]'); } catch (e) { my = []; }
  if (!s || !s.frames) return;
  await Promise.all(Object.entries(s.frames).map(async ([k, e]) => {
    if (!FR[k]) return;
    try { const im = await loadImg(e.png); EDIT[k] = fromImage(im, e.ax, e.ay); BASE[k] = e.base || baseOf(k); } catch (er) {}
  }));
}
const baseOf = k => { const o = orig(k); return { w: o.w, h: o.h, ax: o.ax, ay: o.ay, hash: hash(o) }; };
const stale = k => { const b = BASE[k]; if (!b) return false; const o = orig(k); return b.w !== o.w || b.h !== o.h || b.ax !== o.ax || b.ay !== o.ay || b.hash !== hash(o); };

/* ---------------- loading the game's art ---------------- */
async function boot() {
  $('gameName').textContent = GM.name;
  $('btnPlay').href = GM.play;
  $('cvWrap').insertAdjacentHTML('beforeend', '<div id="loading">絵を読み込んでいます…</div>');
  const t = Date.now();
  await new Promise((res, rej) => { const s = document.createElement('script'); s.src = GM.art + '?t=' + t; s.onload = res; s.onerror = () => rej(new Error('art.js')); document.head.appendChild(s); });
  ART = window[GM.glob];
  // a sheet the list does not know yet (a new one from build.py) still shows, under its own name; the baked layers do not
  for (const n in ART.sheets) if (!GM.sheets.some(s => s[0] === n) && !(GM.skip || /^$/).test(n)) GM.sheets.push([n, n]);
  GM.sheets = GM.sheets.filter(s => ART.sheets[s[0]]);
  await Promise.all(GM.sheets.map(async ([n]) => {
    const im = await loadImg(GM.dir + ART.sheets[n] + '?t=' + t);
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); SH[n] = c;
  }));
  for (const k in ART.frames) {
    const [s, x, y, w, h, ax, ay] = ART.frames[k];
    if (!SH[s]) continue;
    FR[k] = { key: k, sheet: s, x, y, w, h, ax, ay };
  }
  buildGroups();
  await loadSaved();
  $('loading').remove();
  buildTabs(); buildRook();
  const last = (() => { try { return JSON.parse(localStorage.getItem(GM.store + '-at') || 'null'); } catch (e) { return null; } })();
  selectSheet(last && FR[last] ? FR[last].sheet : 'rook', last && FR[last] ? last : null);
  setTool('pen'); setColor(color);
  renderMy();
  requestAnimationFrame(tick);
}
const gname = g => g.id.slice(g.cat.length + 1) || g.id;
const num = k => { const m = k.match(/(-?\d+)$/); return m ? +m[1] : 0; };
function buildGroups() {
  for (const [n] of GM.sheets) GROUPS[n] = [];
  const by = {};
  for (const k in FR) {
    const s = FR[k].sheet, gid = k.replace(/\.?-?\d+$/, '') || k;
    const id = s + ':' + gid;
    if (!by[id]) {
      const seg = gid.split('.'), cat = (seg[0] === 'r' || seg[0] === 'e') ? seg.slice(0, 2).join('.') : seg[0];
      by[id] = { id: gid, cat, sheet: s, keys: [] }; GROUPS[s].push(by[id]);
    }
    by[id].keys.push(k); GROUP_OF[k] = by[id];
  }
  for (const s in GROUPS) {
    GROUPS[s].forEach(g => g.keys.sort((a, b) => num(a) - num(b) || (a < b ? -1 : 1)));
    const co = Object.keys(GM.cats), ci = c => { const i = co.indexOf(c); return i < 0 ? 99 : i; };
    GROUPS[s].sort((a, b) => ci(a.cat) - ci(b.cat) || (a.cat < b.cat ? -1 : a.cat > b.cat ? 1 : 0) || (a.id < b.id ? -1 : 1));
  }
}

/* ---------------- the side list ---------------- */
function buildTabs() {
  const t = $('sheetTabs'); t.innerHTML = '';
  for (const [n, label] of GM.sheets) {
    const b = document.createElement('button'); b.textContent = label; b.dataset.s = n;
    b.onclick = () => selectSheet(n); t.appendChild(b);
  }
}
function thumb(cv, k, size) {
  const b = cur(k); cv.width = size; cv.height = size;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const s = Math.max(1, Math.min(Math.floor(size / Math.max(b.w, b.h)) || 1, 4)), sc = Math.min(s, size / Math.max(b.w, b.h));
  const w = b.w * sc, h = b.h * sc; g.drawImage(toCanvas(b), (size - w) / 2, (size - h) / 2, w, h);
}
function renderGroups() {
  const box = $('groups'), q = $('search').value.trim().toLowerCase(); box.innerHTML = '';
  let lastCat = null;
  for (const g of GROUPS[sheet]) {
    if (q && !g.id.toLowerCase().includes(q) && !(GM.cats[g.cat] || '').includes(q)) continue;
    if (g.cat !== lastCat) { lastCat = g.cat; const c = document.createElement('div'); c.className = 'cat'; c.textContent = (GM.cats[g.cat] || g.cat) + '  ' + g.cat; box.appendChild(c); }
    const row = document.createElement('div'); row.className = 'g' + (g === group ? ' on' : ''); row.dataset.id = g.id;
    const cv = document.createElement('canvas'); thumb(cv, g.keys[0], 34);
    const ed = g.keys.some(k => EDIT[k]);
    row.append(cv);
    row.insertAdjacentHTML('beforeend', '<span class="n">' + gname(g) + (ed ? '<i class="dot"></i>' : '') + '</span><span class="c">' + (g.keys.length > 1 ? g.keys.length + 'コマ' : '') + '</span>');
    row.title = g.id;
    row.onclick = () => selectKey(g.keys[0]);
    box.appendChild(row); g.row = row;
  }
}
function selectSheet(s, k) {
  sheet = s;
  document.querySelectorAll('#sheetTabs button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
  group = null; renderGroups(); renderPalette();
  selectKey(k || (GM.first[s] && FR[GM.first[s]] ? GM.first[s] : GROUPS[s][0].keys[0]));
}
function selectKey(k, keepView) {
  if (!FR[k]) return;
  if (FR[k].sheet !== sheet) { selectSheet(FR[k].sheet, k); return; }
  const ng = GROUP_OF[k], changed = ng !== group;
  key = k; group = ng;
  try { localStorage.setItem(GM.store + '-at', JSON.stringify(k)); } catch (e) {}
  if (changed) { document.querySelectorAll('#groups .g').forEach(r => r.classList.toggle('on', r.dataset.id === ng.id)); if (ng.row) ng.row.scrollIntoView({ block: 'nearest' }); }
  renderStrip();
  if (!keepView) fit();
  syncRook(); renderUsed(); draw();
}
function renderStrip() {
  const st = $('strip'); st.innerHTML = '';
  group.keys.forEach(k => {
    const b = document.createElement('button'); b.className = 'fr' + (k === key ? ' on' : ''); b.title = k;
    const c = document.createElement('canvas'), o = cur(k), s = Math.max(1, Math.min(3, Math.floor(48 / o.h) || 1));
    c.width = o.w; c.height = o.h; c.getContext('2d').drawImage(toCanvas(o), 0, 0); c.style.height = Math.min(48, o.h * s) + 'px';
    const lab = k.slice(group.id.length).replace(/^\./, '') || k.split('.').pop();
    b.append(c); b.insertAdjacentHTML('beforeend', '<span>' + lab + (EDIT[k] ? '<i class="dot"></i>' : '') + '</span>');
    b.onclick = () => selectKey(k, true); st.appendChild(b);
  });
  const on = st.querySelector('.on'); if (on) on.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}
function refreshThumbs() {
  if (group && group.row) { const c = group.row.querySelector('canvas'); thumb(c, group.keys[0], 34); const n = group.row.querySelector('.n'); n.innerHTML = gname(group) + (group.keys.some(k => EDIT[k]) ? '<i class="dot"></i>' : ''); }
  renderStrip();
}

/* ---------------- the palette: the sheet's own colours, in hue ramps ---------------- */
const hex = c => '#' + [c[0], c[1], c[2]].map(v => ('0' + v.toString(16)).slice(-2)).join('');
const unhex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)); let h;
  if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
const PALS = {};
function sheetColors(s) {
  if (PALS[s]) return PALS[s];
  const c = SH[s], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = new Map();
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255) { const v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; n.set(v, (n.get(v) || 0) + 1); }
  const rows = {};
  for (const [v, cnt] of n) {
    if (cnt < 2) continue;                 // a lone stray pixel is no palette colour
    const r = v >> 16, g = (v >> 8) & 255, b = v & 255, [h, sa, l] = hsl(r, g, b);
    const row = sa < 0.14 || l < 0.07 ? 'k' : 'h' + Math.floor(((h + 15) % 360) / 30);
    (rows[row] = rows[row] || []).push({ c: [r, g, b, 255], l, cnt });
  }
  const order = ['k'].concat(Array.from({ length: 12 }, (_, i) => 'h' + i));
  return (PALS[s] = order.filter(r => rows[r]).map(r => rows[r].sort((a, b) => a.l - b.l)));
}
function renderPalette() {
  const box = $('pal'); box.innerHTML = '';
  const first = document.createElement('div'); first.className = 'row';
  const tr = document.createElement('button'); tr.className = 'sw clear'; tr.title = '透明（消す）'; tr.onclick = () => setColor(null); tr.dataset.c = 'clear'; first.appendChild(tr);
  box.appendChild(first);
  for (const row of sheetColors(sheet)) {
    const r = document.createElement('div'); r.className = 'row';
    for (const e of row) {
      const b = document.createElement('button'); b.className = 'sw'; b.style.background = hex(e.c); b.dataset.c = hex(e.c); b.title = hex(e.c);
      b.onclick = () => setColor(e.c); r.appendChild(b);
    }
    box.appendChild(r);
  }
  renderUsed();
}
function usedSet() { const b = key && cur(key), s = new Set(); if (!b) return s; for (let i = 0; i < b.d.length; i += 4) if (b.d[i + 3] === 255) s.add(hex([b.d[i], b.d[i + 1], b.d[i + 2]])); return s; }
function renderUsed() {
  const u = usedSet(), only = $('onlyUsed').checked, ch = color ? hex(color) : 'clear';
  document.querySelectorAll('#pal .sw, #myPal .sw').forEach(b => {
    const c = b.dataset.c; b.classList.toggle('used', u.has(c)); b.classList.toggle('dim', only && c !== 'clear' && !u.has(c)); b.classList.toggle('on', c === ch);
  });
}
function setColor(c) {
  color = c;
  $('curSw').style.background = c ? hex(c) : 'repeating-conic-gradient(#555 0 25%,#999 0 50%) 0 0/10px 10px';
  $('curHex').textContent = c ? hex(c) : '透明';
  if (c) { const [h, s, l] = hsl(c[0], c[1], c[2]); $('curInfo').textContent = 'H' + Math.round(h) + ' S' + Math.round(s * 100) + ' L' + Math.round(l * 100); $('colIn').value = hex(c); }
  else $('curInfo').textContent = '消しゴムと同じ';
  renderUsed();
}
function renderMy() {
  const box = $('myPal'); box.innerHTML = ''; $('myHead').hidden = !my.length;
  my.forEach((h, i) => {
    const b = document.createElement('button'); b.className = 'sw'; b.style.background = h; b.dataset.c = h; b.title = h + '（右クリックで外す）';
    b.onclick = () => setColor(unhex(h));
    b.oncontextmenu = e => { e.preventDefault(); my.splice(i, 1); saveMy(); renderMy(); };
    box.appendChild(b);
  });
  renderUsed();
}
const saveMy = () => { try { localStorage.setItem(GM.store + '-my', JSON.stringify(my)); } catch (e) {} };

/* ---------------- the canvas ---------------- */
const cv = $('cv'), wrap = $('cvWrap');
let dpr = 1, CW = 0, CH = 0;
function resize() {
  dpr = window.devicePixelRatio || 1; CW = wrap.clientWidth; CH = wrap.clientHeight;
  cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr); draw();
}
new ResizeObserver(resize).observe(wrap);
function fit() {
  if (!key) return; const b = cur(key);
  const z = Math.max(1, Math.min(40, Math.floor(Math.min((CW - 40) / (b.w + 6), (CH - 40) / (b.h + 6)))));
  view.z = z; view.ax = Math.round((CW - b.w * z) / 2 + b.ax * z); view.ay = Math.round((CH - b.h * z) / 2 + b.ay * z); draw();
}
const ox = b => view.ax - b.ax * view.z, oy = b => view.ay - b.ay * view.z;   // screen position of the buffer's top-left
function toPx(e) { const r = cv.getBoundingClientRect(), b = cur(key); return [Math.floor((e.clientX - r.left - ox(b)) / view.z), Math.floor((e.clientY - r.top - oy(b)) / view.z)]; }
let CHK = null;
function draw() {
  if (!key || !CW) return;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
  g.fillStyle = '#0e1219'; g.fillRect(0, 0, CW, CH);
  const b = cur(key), z = view.z, X = ox(b), Y = oy(b);
  // checkerboard under the frame
  if (!CHK) { CHK = document.createElement('canvas'); CHK.width = CHK.height = 16; const c = CHK.getContext('2d'); c.fillStyle = '#232a36'; c.fillRect(0, 0, 16, 16); c.fillStyle = '#2b3341'; c.fillRect(0, 0, 8, 8); c.fillRect(8, 8, 8, 8); }
  g.save(); g.fillStyle = g.createPattern(CHK, 'repeat'); g.translate(X, Y); g.fillRect(0, 0, b.w * z, b.h * z); g.restore();
  // onion skin: the frames before and after, lined up on the anchor
  if (onion && group.keys.length > 1) {
    const i = group.keys.indexOf(key), n = group.keys.length;
    [[group.keys[(i - 1 + n) % n], 'rgba(255,110,110,1)'], [group.keys[(i + 1) % n], 'rgba(110,190,255,1)']].forEach(([k, tint], j) => {
      if (k === key || (j === 1 && n === 2)) return;
      const o = cur(k), t = tinted(o, tint);
      g.globalAlpha = 0.32; g.drawImage(t, view.ax - o.ax * z, view.ay - o.ay * z, o.w * z, o.h * z); g.globalAlpha = 1;
    });
  }
  let show = b;
  if (moving) { show = clone(b); shift(show, moving.dx, moving.dy, true); }
  g.drawImage(toCanvas(show), X, Y, b.w * z, b.h * z);
  if (preview) {                    // the line / box being dragged
    g.fillStyle = color ? hex(color) : 'rgba(255,255,255,.35)';
    for (const [x, y] of preview) g.fillRect(X + x * z, Y + y * z, z, z);
  }
  if (grid && z >= 6) {
    g.beginPath();
    for (let x = 0; x <= b.w; x++) { g.moveTo(X + x * z + 0.5, Y); g.lineTo(X + x * z + 0.5, Y + b.h * z); }
    for (let y = 0; y <= b.h; y++) { g.moveTo(X, Y + y * z + 0.5); g.lineTo(X + b.w * z, Y + y * z + 0.5); }
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.stroke();
    g.beginPath();
    for (let x = 0; x <= b.w; x += 8) { g.moveTo(X + x * z + 0.5, Y); g.lineTo(X + x * z + 0.5, Y + b.h * z); }
    for (let y = 0; y <= b.h; y += 8) { g.moveTo(X, Y + y * z + 0.5); g.lineTo(X + b.w * z, Y + y * z + 0.5); }
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.stroke();
  }
  g.strokeStyle = 'rgba(94,224,192,.5)'; g.lineWidth = 1; g.strokeRect(X - 0.5, Y - 0.5, b.w * z + 1, b.h * z + 1);
  if (anchorOn) {                   // the anchor: the point the game puts at the character's position
    const ax = view.ax, ay = view.ay;
    g.strokeStyle = 'rgba(255,170,60,.55)'; g.setLineDash([4, 4]); g.beginPath();
    g.moveTo(ax + 0.5, Y - 12); g.lineTo(ax + 0.5, Y + b.h * z + 12); g.moveTo(X - 12, ay + 0.5); g.lineTo(X + b.w * z + 12, ay + 0.5); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffaa3c'; g.beginPath(); g.arc(ax + 0.5, ay + 0.5, 3, 0, 7); g.fill();
  }
  if (hover && !panning) {
    const [x, y] = hover; g.strokeStyle = 'rgba(255,255,255,.8)'; g.strokeRect(X + x * z + 0.5, Y + y * z + 0.5, z - 1, z - 1);
  }
  const ed = EDIT[key] ? '　編集あり' + (stale(key) ? '（元の絵が作り直されています）' : '') : '';
  $('hud').textContent = key + '　' + b.w + '×' + b.h + '　基準点 ' + b.ax + ',' + b.ay + '　' + z + '倍' + (hover ? '　x' + hover[0] + ' y' + hover[1] : '') + ed;
  $('btnUndo').disabled = !(HIST[key] && HIST[key].u.length); $('btnRedo').disabled = !(HIST[key] && HIST[key].r.length);
  $('btnRevert').disabled = !EDIT[key];
}
function tinted(o, tint) { const c = toCanvas(o), g = c.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.globalAlpha = 0.5; g.fillRect(0, 0, o.w, o.h); return c; }

/* ---------------- editing ---------------- */
function begin() {               // before a change: the undo step, and the frame becomes an edit
  const h = HIST[key] = HIST[key] || { u: [], r: [] };
  h.u.push(clone(cur(key))); if (h.u.length > 200) h.u.shift(); h.r.length = 0;
  if (!EDIT[key]) { EDIT[key] = clone(orig(key)); BASE[key] = baseOf(key); }
  return EDIT[key];
}
function commit() {
  if (EDIT[key] && same(EDIT[key], orig(key))) { delete EDIT[key]; delete BASE[key]; }
  saveSoon(); refreshThumbs(); renderUsed(); draw();
}
function undo(redo) {
  const h = HIST[key]; if (!h) return; const from = redo ? h.r : h.u, to = redo ? h.u : h.r;
  if (!from.length) return; to.push(clone(cur(key)));
  const b = from.pop(); EDIT[key] = b; if (!BASE[key]) BASE[key] = baseOf(key);
  commit();
}
const at = (b, x, y) => { const i = (y * b.w + x) * 4; return [b.d[i], b.d[i + 1], b.d[i + 2], b.d[i + 3]]; };
const eq = (p, q) => (p[3] === 0 && q[3] === 0) || (p[0] === q[0] && p[1] === q[1] && p[2] === q[2] && p[3] === q[3]);
function put(b, x, y, c) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
  const i = (y * b.w + x) * 4;
  if (c) { b.d[i] = c[0]; b.d[i + 1] = c[1]; b.d[i + 2] = c[2]; b.d[i + 3] = 255; } else b.d[i] = b.d[i + 1] = b.d[i + 2] = b.d[i + 3] = 0;
}
// paint pixel at frame coords relative to the anchor (so a grow in the middle of a stroke does not shift it)
function paintA(b, rx, ry, c) {
  let x = rx + b.ax, y = ry + b.ay;
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) { if (!c) return; if (!grow(b, -x, -y, x - b.w + 1, y - b.h + 1)) return; x = rx + b.ax; y = ry + b.ay; }
  put(b, x, y, c);
}
function lineA(x0, y0, x1, y1) {
  const out = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { out.push([x0, y0]); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  return out;
}
function rectA(x0, y0, x1, y1, filled) {
  const out = [], xa = Math.min(x0, x1), xb = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1);
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) if (filled || x === xa || x === xb || y === ya || y === yb) out.push([x, y]);
  return out;
}
function fill(b, x, y, c) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
  const t = at(b, x, y); if (c && eq(t, c)) return; if (!c && t[3] === 0) return;
  const st = [[x, y]], seen = new Uint8Array(b.w * b.h);
  while (st.length) {
    const [px, py] = st.pop(); if (px < 0 || py < 0 || px >= b.w || py >= b.h) continue;
    const j = py * b.w + px; if (seen[j]) continue; seen[j] = 1;
    if (!eq(at(b, px, py), t)) continue;
    put(b, px, py, c); st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
  }
}
function swapColor(b, x, y, c) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return 0;
  const t = at(b, x, y); if (t[3] === 0) return 0; let n = 0;
  for (let yy = 0; yy < b.h; yy++) for (let xx = 0; xx < b.w; xx++) if (eq(at(b, xx, yy), t)) { put(b, xx, yy, c); n++; }
  return n;
}
// move every pixel by dx, dy (grows the frame so nothing falls off unless clip)
function shift(b, dx, dy, clip) {
  if (!dx && !dy) return;
  if (!clip) grow(b, -dx, -dy, dx, dy);
  const src = new Uint8ClampedArray(b.d); b.d.fill(0);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const sx = x - dx, sy = y - dy; if (sx < 0 || sy < 0 || sx >= b.w || sy >= b.h) continue;
    const i = (y * b.w + x) * 4, j = (sy * b.w + sx) * 4; b.d[i] = src[j]; b.d[i + 1] = src[j + 1]; b.d[i + 2] = src[j + 2]; b.d[i + 3] = src[j + 3];
  }
}

/* ---------------- pointer ---------------- */
let drag = null, hover = null, preview = null, moving = null, panning = null, space = false;
const pts = new Map();
const relA = p => { const b = cur(key); return [p[0] - b.ax, p[1] - b.ay]; };
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) {           // two fingers: pan and pinch (cancels the stroke the first finger began)
    if (drag && drag.changed) { undo(); HIST[key].r.length = 0; }
    drag = null; preview = null; moving = null;
    const [a, b] = [...pts.values()]; panning = { mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: view.z, ax: view.ax, ay: view.ay }; return;
  }
  if (e.button === 1 || space) { panning = { x: e.clientX, y: e.clientY, ax: view.ax, ay: view.ay }; return; }
  const p = toPx(e), r = relA(p);
  let t = tool; if (e.altKey) t = 'pick'; else if (e.button === 2 && (t === 'pen' || t === 'line' || t === 'rect')) t = 'erase';
  const c = t === 'erase' ? null : color;
  if (t === 'pick') { const b = cur(key); if (p[0] >= 0 && p[1] >= 0 && p[0] < b.w && p[1] < b.h) { const q = at(b, p[0], p[1]); setColor(q[3] ? [q[0], q[1], q[2], 255] : null); } drag = { t }; return; }
  if (t === 'fill') { const b = begin(); fill(b, p[0], p[1], c); commit(); return; }
  if (t === 'swap') { if (!color) { toast('置き換え先の色を選んでください'); return; } const b = begin(); const n = swapColor(b, p[0], p[1], color); commit(); if (n) toast(n + ' か所を置き換えました'); return; }
  if (t === 'move') { drag = { t, x: e.clientX, y: e.clientY }; moving = { dx: 0, dy: 0 }; return; }
  if (t === 'line' || t === 'rect') { drag = { t, r0: r, c }; preview = [[p[0], p[1]]]; draw(); return; }
  const b = begin(); paintA(b, r[0], r[1], c); drag = { t, last: r, c, changed: true }; draw();
});
cv.addEventListener('pointermove', e => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (panning && pts.size === 2 && panning.d) {
    const [a, b] = [...pts.values()], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const z = Math.max(1, Math.min(48, Math.round(panning.z * d / panning.d))), r = cv.getBoundingClientRect();
    const cx = panning.mx - r.left, cy = panning.my - r.top;
    view.z = z; view.ax = Math.round(cx + (panning.ax - cx) * z / panning.z + (mx - panning.mx)); view.ay = Math.round(cy + (panning.ay - cy) * z / panning.z + (my - panning.my)); draw(); return;
  }
  if (panning) { view.ax = panning.ax + e.clientX - panning.x; view.ay = panning.ay + e.clientY - panning.y; draw(); return; }
  if (!key) return;
  const p = toPx(e); hover = p;
  if (drag) {
    const r = relA(p);
    if (drag.t === 'pen' || drag.t === 'erase') {
      const b = EDIT[key]; for (const [x, y] of lineA(drag.last[0], drag.last[1], r[0], r[1])) paintA(b, x, y, drag.c); drag.last = r;
    } else if (drag.t === 'line' || drag.t === 'rect') {
      const b = cur(key), pts2 = drag.t === 'line' ? lineA(drag.r0[0], drag.r0[1], r[0], r[1]) : rectA(drag.r0[0], drag.r0[1], r[0], r[1], e.shiftKey);
      preview = pts2.map(([x, y]) => [x + b.ax, y + b.ay]); drag.r1 = r; drag.filled = e.shiftKey;
    } else if (drag.t === 'move') {
      moving = { dx: Math.round((e.clientX - drag.x) / view.z), dy: Math.round((e.clientY - drag.y) / view.z) };
    } else if (drag.t === 'pick' && e.buttons) {
      const b = cur(key); if (p[0] >= 0 && p[1] >= 0 && p[0] < b.w && p[1] < b.h) { const q = at(b, p[0], p[1]); setColor(q[3] ? [q[0], q[1], q[2], 255] : null); }
    }
  }
  draw();
});
function up(e) {
  pts.delete(e.pointerId);
  if (panning) { if (pts.size === 0) panning = null; else if (pts.size === 1) panning = null; draw(); return; }
  if (!drag) return;
  const d = drag; drag = null;
  if (d.t === 'pen' || d.t === 'erase') commit();
  else if (d.t === 'line' || d.t === 'rect') {
    const r1 = d.r1 || d.r0, list = d.t === 'line' ? lineA(d.r0[0], d.r0[1], r1[0], r1[1]) : rectA(d.r0[0], d.r0[1], r1[0], r1[1], d.filled);
    const b = begin(); for (const [x, y] of list) paintA(b, x, y, d.c); preview = null; commit();
  } else if (d.t === 'move') {
    const m = moving; moving = null;
    if (m && (m.dx || m.dy)) { const b = begin(); shift(b, m.dx, m.dy); commit(); } else draw();
  }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { hover = null; draw(); });
cv.addEventListener('wheel', e => {
  e.preventDefault(); const r = cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
  const z0 = view.z, z = Math.max(1, Math.min(48, e.deltaY < 0 ? Math.ceil(z0 * 1.25) : Math.floor(z0 / 1.25)));
  if (z === z0) return; view.ax = Math.round(cx + (view.ax - cx) * z / z0); view.ay = Math.round(cy + (view.ay - cy) * z / z0); view.z = z; draw();
}, { passive: false });

/* ---------------- tools and buttons ---------------- */
function setTool(t) { tool = t; document.querySelectorAll('#tools [data-tool]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t)); cv.style.cursor = t === 'move' ? 'move' : 'crosshair'; }
document.querySelectorAll('#tools [data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
const tog = (id, get, set) => { const b = $(id); b.onclick = () => { set(!get()); b.setAttribute('aria-pressed', get()); draw(); }; };
tog('btnGrid', () => grid, v => grid = v);
tog('btnOnion', () => onion, v => onion = v);
tog('btnAnchor', () => anchorOn, v => anchorOn = v);
$('btnFit').onclick = fit;
$('btnUndo').onclick = () => undo(false);
$('btnRedo').onclick = () => undo(true);
$('btnPad').onclick = () => { const b = begin(); grow(b, 4, 4, 4, 4); commit(); };
$('btnRevert').onclick = () => { if (!EDIT[key]) return; begin(); delete EDIT[key]; delete BASE[key]; commit(); toast('元の絵に戻しました（元に戻す でやり直せます）'); };
$('search').oninput = renderGroups;
$('onlyUsed').onchange = renderUsed;
$('colIn').oninput = e => setColor(unhex(e.target.value));
$('colIn').onchange = e => { const h = e.target.value; if (!my.includes(h)) { my.push(h); if (my.length > 40) my.shift(); saveMy(); renderMy(); } };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'range' || e.target.tagName === 'SELECT') return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(e.shiftKey); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); undo(true); return; }
  if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); exportZip(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const T = { b: 'pen', p: 'pen', e: 'erase', g: 'fill', l: 'line', u: 'rect', r: 'swap', i: 'pick', m: 'move' };
  if (T[k]) { setTool(T[k]); return; }
  if (k === ' ') { e.preventDefault(); if (!space) { space = true; cv.style.cursor = 'grab'; } return; }
  if (k === 'enter') { $('pvPlay').click(); return; }
  if (k === 'o') { $('btnOnion').click(); return; }
  if (k === '0') { fit(); return; }
  if (k === '+' || k === '=') { view.z = Math.min(48, view.z + 1); draw(); return; }
  if (k === '-') { view.z = Math.max(1, view.z - 1); draw(); return; }
  if (k === ',' || k === '[' || k === 'arrowleft' || k === '.' || k === ']' || k === 'arrowright') {
    const i = group.keys.indexOf(key), n = group.keys.length, d = (k === ',' || k === '[' || k === 'arrowleft') ? -1 : 1;
    selectKey(group.keys[(i + d + n) % n], true); e.preventDefault();
  }
});
addEventListener('keyup', e => { if (e.key === ' ') { space = false; setTool(tool); } });

/* ---------------- the motion preview ---------------- */
let playing = true, pvT = 0, pvLast = 0, pvIdx = 0;
$('pvPlay').onclick = () => { playing = !playing; $('pvPlay').setAttribute('aria-pressed', playing); };
$('pvFps').oninput = e => $('pvFpsV').textContent = e.target.value;
$('pvFlip').onclick = () => { const b = $('pvFlip'); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); };
function tick(now) {
  const fps = +$('pvFps').value;
  if (playing) { pvT += Math.min(100, now - (pvLast || now)) / 1000; pvIdx = Math.floor(pvT * fps); }
  pvLast = now; drawPreview(); requestAnimationFrame(tick);
}
function drawPreview() {
  if (!group) return;
  const pv = $('pv'), g = pv.getContext('2d'), W = pv.width, H = pv.height, flip = $('pvFlip').getAttribute('aria-pressed') === 'true';
  g.imageSmoothingEnabled = false;
  const bg = $('pvBg').value;
  if (bg === 'chk') { g.fillStyle = g.createPattern(CHK || (draw(), CHK), 'repeat'); g.fillRect(0, 0, W, H); } else { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
  // what to draw: a list of [key, x, y] relative to one origin
  let parts;
  const rk = GM.rook && $('rkOn').checked && /^r\./.test(key);
  if (rk) parts = rookParts(pvIdx);
  else { const ks = playing ? group.keys : [key], k = playing ? ks[pvIdx % ks.length] : key; parts = [[k, 0, 0]]; }
  // the box around every frame of the motion, so it does not jump about
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const span = rk ? rookSpan() : group.keys.map(k => [[k, 0, 0]]);
  for (const set of span) for (const [k, x, y] of set) { const b = cur(k); x0 = Math.min(x0, x - b.ax); y0 = Math.min(y0, y - b.ay); x1 = Math.max(x1, x - b.ax + b.w); y1 = Math.max(y1, y - b.ay + b.h); }
  let z = +$('pvZoom').value; while (z > 1 && ((x1 - x0) * z > W - 8 || (y1 - y0) * z > H - 8)) z--;
  const cx = Math.round(W / 2 - ((x0 + x1) / 2) * z), cy = Math.round(H / 2 - ((y0 + y1) / 2) * z);
  for (const [k, x, y] of parts) {
    const b = cur(k), c = toCanvas(b);
    if (!flip) g.drawImage(c, cx + (x - b.ax) * z, cy + (y - b.ay) * z, b.w * z, b.h * z);
    else { g.save(); g.translate(cx + (-x + b.ax) * z, cy + (y - b.ay) * z); g.scale(-1, 1); g.drawImage(c, 0, 0, b.w * z, b.h * z); g.restore(); }
  }
  if (rk || !playing) return;
  g.fillStyle = 'rgba(255,255,255,.4)'; g.font = '10px monospace'; g.fillText((pvIdx % group.keys.length + 1) + '/' + group.keys.length, 5, H - 5);
}

/* Rook put together the way the game draws him (game.js drawRook / _rookAt): scarf, far arm, coat back, legs, upper body, hair */
function buildRook() {
  if (!GM.rook) return; $('rookBox').hidden = false;
  const lo = {}, upg = {};
  for (const k in FR) { if (k.startsWith('r.lo.')) { const g = GROUP_OF[k]; lo[g.id] = g; } if (k.startsWith('r.up.')) { const g = GROUP_OF[k]; upg[g.id] = g; } }
  const fill2 = (sel, m) => { sel.innerHTML = ''; Object.keys(m).sort().forEach(id => { const o = document.createElement('option'); o.value = id; o.textContent = id.replace(/^r\.(lo|up)\./, '') + (m[id].keys.length > 1 ? '（' + m[id].keys.length + '）' : ''); sel.appendChild(o); }); };
  fill2($('rkLo'), lo); fill2($('rkUp'), upg);
  $('rkLo').value = 'r.lo.run'; $('rkUp').value = 'r.up.f.r';
  ROOK = { lo, upg };
}
let ROOK = null;
function syncRook() {
  if (!ROOK) return;
  $('rookBox').hidden = !key.startsWith('r.');
  const g = GROUP_OF[key];
  if (key.startsWith('r.lo.') && ROOK.lo[g.id]) $('rkLo').value = g.id;
  if (key.startsWith('r.up.') && ROOK.upg[g.id]) $('rkUp').value = g.id;
}
function rookParts(i) {
  const M = ART.meta, lg = ROOK.lo[$('rkLo').value], ug = ROOK.upg[$('rkUp').value]; if (!lg || !ug) return [];
  const lk = lg.keys[i % lg.keys.length], uk = ug.keys.length > 1 && !playing ? key.startsWith('r.up.') && ug.keys.includes(key) ? key : ug.keys[0] : ug.keys[i % ug.keys.length];
  const L = playing ? lk : (key.startsWith('r.lo.') && lg.keys.includes(key) ? key : lg.keys[0]);
  const hip = (M[L] || {}).hip || [0, -20], um = M[uk] || {}, hx = hip[0], hy = hip[1];
  const run = /run|cwalk/.test(L), ck = (run ? 4 : 1) + '.0.' + (i % 6), out = [];
  const kn = um.kn || [3, -11]; if (FR['r.sc.' + ck]) out.push(['r.sc.' + ck, hx + kn[0], hy + kn[1]]);
  const sh = um.sh || [0, -11]; if (FR['r.fa.0.0']) out.push(['r.fa.0.0', hx + sh[0], hy + sh[1]]);
  if ((M[L] || {}).ct && FR['r.ct.' + ck]) out.push(['r.ct.' + ck, hx, hy]);
  out.push([L, 0, 0], [uk, hx, hy]);
  const hk = 'r.hr.' + (run ? 2 : 0) + '.0.' + (run ? (i >> 1) & 1 : 0);
  if (um.hd && FR[hk]) out.push([hk, hx + um.hd[0], hy + um.hd[1]]);
  return out.filter(p => FR[p[0]]);
}
function rookSpan() { const n = Math.max(ROOK.lo[$('rkLo').value] ? ROOK.lo[$('rkLo').value].keys.length : 1, 6); const s = []; for (let i = 0; i < n; i++) s.push(rookParts(i)); return s; }

/* ---------------- files ---------------- */
const fileMenu = $('fileMenu');
$('btnFile').onclick = e => { e.stopPropagation(); fileMenu.hidden = !fileMenu.hidden; };
addEventListener('pointerdown', e => { if (!fileMenu.hidden && !fileMenu.contains(e.target) && e.target !== $('btnFile')) fileMenu.hidden = true; });
fileMenu.querySelectorAll('button').forEach(b => b.onclick = () => { fileMenu.hidden = true; ACT[b.dataset.act](); });
const safe = k => k.replace(/[^\w.\-]/g, '_');
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
const pngBlob = c => new Promise(r => c.toBlob(r, 'image/png'));
const stamp = () => { const d = new Date(), p = v => ('0' + v).slice(-2); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); };
async function exportZip() {
  saveNow();
  const ks = Object.keys(EDIT); if (!ks.length) { toast('まだ編集したコマがありません'); return; }
  const files = [], man = { game: GM.glob.replace(/Art$/, '').toLowerCase(), tool: 'lab/dotedit', saved: new Date().toISOString(), frames: {} };
  for (const k of ks.sort()) {
    const t = trim(EDIT[k]), name = 'frames/' + safe(k) + '.png';
    files.push({ name, data: new Uint8Array(await (await pngBlob(toCanvas(t))).arrayBuffer()) });
    man.frames[k] = { file: name, ax: t.ax, ay: t.ay, w: t.w, h: t.h, base: BASE[k] || baseOf(k) };
  }
  files.unshift({ name: 'edits.json', data: new TextEncoder().encode(JSON.stringify(man, null, 1)) });
  download(MiniZip.write(files), man.game + '-dotedit-' + stamp() + '.zip');
  toast(ks.length + ' コマを ZIP にしました。Claude に渡すとゲームに取り込みます');
}
const ACT = {
  async frame() { download(await pngBlob(toCanvas(trim(cur(key)))), safe(key) + '.png'); },
  async group() {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const k of group.keys) { const b = cur(k); x0 = Math.min(x0, -b.ax); y0 = Math.min(y0, -b.ay); x1 = Math.max(x1, b.w - b.ax); y1 = Math.max(y1, b.h - b.ay); }
    const cw = x1 - x0, c = document.createElement('canvas'); c.width = (cw + 1) * group.keys.length - 1; c.height = y1 - y0;
    const g = c.getContext('2d'); group.keys.forEach((k, i) => { const b = cur(k); g.drawImage(toCanvas(b), i * (cw + 1) - x0 - b.ax, -y0 - b.ay); });
    download(await pngBlob(c), safe(group.id) + '-' + group.keys.length + 'f.png');
  },
  async sheet() {
    const c = document.createElement('canvas'), src = SH[sheet]; c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0); let cut = 0;
    for (const k in EDIT) {
      const f = FR[k]; if (f.sheet !== sheet) continue; const t = trim(EDIT[k]);
      g.clearRect(f.x, f.y, f.w, f.h); g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip();
      const dx = f.x + f.ax - t.ax, dy = f.y + f.ay - t.ay; g.drawImage(toCanvas(t), dx, dy); g.restore();
      if (dx < f.x || dy < f.y || dx + t.w > f.x + f.w || dy + t.h > f.y + f.h) cut++;
    }
    download(await pngBlob(c), ART.sheets[sheet].replace('.png', '') + '-edited.png');
    if (cut) toast(cut + ' コマは元の枠からはみ出した分が切れています（ZIP なら切れません）');
  },
  zip: exportZip,
  open() { $('fileIn').value = ''; $('fileIn').click(); },
  list() {
    const ks = Object.keys(EDIT).sort();
    let h = '<h3>編集したコマ（' + ks.length + '）</h3>';
    if (!ks.length) h += '<p>まだありません。</p>';
    h += ks.map(k => '<div class="el"><canvas data-k="' + k + '" style="height:32px;image-rendering:pixelated;background:#1a1622;border-radius:4px"></canvas><a href="#" data-go="' + k + '">' + k + '</a>' + (stale(k) ? '<span class="warn">元の絵が作り直されています</span>' : '') + '</div>').join('');
    if (ks.length) h += '<p style="margin-top:12px"><button class="tb" id="dropAll">編集をすべて捨てる</button></p>';
    dialog(h);
    document.querySelectorAll('#dlg canvas[data-k]').forEach(c => { const b = cur(c.dataset.k); c.width = b.w; c.height = b.h; c.getContext('2d').drawImage(toCanvas(b), 0, 0); });
    document.querySelectorAll('#dlg [data-go]').forEach(a => a.onclick = e => { e.preventDefault(); $('dlg').hidden = true; selectKey(a.dataset.go); });
    const d = $('dropAll'); if (d) d.onclick = () => { if (!confirm('編集したコマ ' + ks.length + ' 個をすべて捨てます。よろしいですか？')) return; ks.forEach(k => { delete EDIT[k]; delete BASE[k]; delete HIST[k]; }); saveNow(); $('dlg').hidden = true; renderGroups(); renderStrip(); draw(); };
  },
  help() {
    dialog('<h3>使い方</h3><ul>' +
      '<li>左でシートと動きを選び、下の列でコマを選びます。<b>[ ]</b> か <b>← →</b> で前後のコマ。</li>' +
      '<li>ペン <b>B</b>・消しゴム <b>E</b>（ペンの右クリックでも）・塗りつぶし <b>G</b>・直線 <b>L</b>・四角 <b>U</b>（Shift で塗り）・色の置き換え <b>R</b>・スポイト <b>I</b>（Alt+クリック）・ずらす <b>M</b>。</li>' +
      '<li>ホイールで拡大縮小、Space を押しながらドラッグで移動、<b>0</b> で画面に合わせる。スマホは2本指で移動と拡大。</li>' +
      '<li>色はそのシートで使われている色を、色合いごとに暗い順で並べています。白い点はこのコマで使っている色です。「作る」で新しい色も作れます。</li>' +
      '<li>枠の外に描くと枠が広がります。オレンジの十字は基準点（足元や腰など、ゲームがキャラの位置に合わせる点）で、ここは動きません。</li>' +
      '<li><b>O</b> で前後のコマを薄く重ねます（赤＝前、青＝次）。右下で動きを再生し、ルークは脚・上半身・マフラー・髪を組み立てて見られます。</li>' +
      '<li>編集はこのブラウザに自動で保存されます。<b>ゲームで試す</b>を押すと、編集を反映したゲームが開きます（開いたままでも、描くたびに反映されます）。</li>' +
      '<li>仕上がったら<b>ファイル → 編集をまとめて保存（ZIP）</b>。ZIP を Claude に渡すと、ゲームの絵に取り込みます。取り込んだコマは、絵を作り直しても上書きされません。</li>' +
      '</ul>');
  }
};
$('fileIn').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    if (/\.zip$/i.test(f.name) || f.type.includes('zip')) {
      const list = await MiniZip.read(await f.arrayBuffer()), man = list.find(x => /(^|\/)edits\.json$/.test(x.name));
      if (!man) throw new Error('edits.json がありません');
      const M = JSON.parse(new TextDecoder().decode(man.data)), dir = man.name.replace(/edits\.json$/, ''); let n = 0, miss = 0;
      for (const k in M.frames) {
        const e2 = M.frames[k], file = list.find(x => x.name === dir + e2.file); if (!FR[k] || !file) { miss++; continue; }
        const url = URL.createObjectURL(new Blob([file.data], { type: 'image/png' })), im = await loadImg(url); URL.revokeObjectURL(url);
        EDIT[k] = fromImage(im, e2.ax, e2.ay); BASE[k] = e2.base || baseOf(k); n++;
      }
      saveNow(); renderGroups(); selectKey(key, true);
      toast(n + ' コマを読み込みました' + (miss ? '（' + miss + ' コマはこの版の絵にありません）' : ''));
    } else {
      const url = URL.createObjectURL(f), im = await loadImg(url); URL.revokeObjectURL(url);
      const o = cur(key); begin(); EDIT[key] = fromImage(im, o.ax, o.ay); commit();
      toast('このコマに貼りました（' + im.width + '×' + im.height + '、左上をそろえました）');
    }
  } catch (er) { toast('読み込めませんでした：' + er.message); }
};
function dialog(h) { $('dlgBody').innerHTML = h; $('dlg').hidden = false; }
$('dlgOk').onclick = () => $('dlg').hidden = true;
$('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').hidden = true; };
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 3200); }
addEventListener('beforeunload', () => { clearTimeout(saveT); saveNow(); });

boot().catch(e => { const l = $('loading'); if (l) l.textContent = '読み込めませんでした：' + e.message; console.error(e); });
})();

/* 鉛筆迷宮 v3 α1 — 画面と進行
   地図は1枚の SVG（印刷の層・折り返し・書き込み・駒と光）。変わったときだけ描き直す（待機中は描画しない）。 */
(function () {
'use strict';
const E = window.ScrawlEngine, D = window.ScrawlData, A = window.ScrawlArt, PR = window.ScrawlPrint, CD = window.ScrawlCards, AI = window.ScrawlAI, I = window.ScrawlI18n, SND = window.ScrawlSound;
const $ = id => document.getElementById(id);
const SAVE = 'scrawl-run-v3', META = 'scrawl-meta-v3', PREF = 'scrawl-pref-v3';
const LANGS = ['ja', 'en'];
let LANG = (() => { try { const l = localStorage.getItem('aicoding-lang'); if (l) return l; } catch (e) {} return (navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en'; })();
const T = (k, v) => I.t(LANG, k, v);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let meta = load(META, { runs: 0, wins: 0, best: 0, ghost: null, seen: {} });
let pref = load(PREF, { snd: 1, diff: 'normal' });
let S = null, sel = [], mode = null, plan = null, pen = null, busy = false;
const snd = (n, o) => { if (pref.snd) SND.play(n, o); };

// ---- 座標（紙の上の設計寸法 380×518、マス 34） ----
const CS = 34, OX = 18, OY = 82, SW = 380, SH = 530;
const cx = c => OX + c * CS, cy = r => OY + r * CS, mid = (c, r) => [cx(c) + CS / 2, cy(r) + CS / 2];
const ESC = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ================= 紙の描画 =================
function letter(x, y, t, c) { return `<path d="M${x - 7} ${y - 6}H${x + 5}L${x + 8} ${y}L${x + 5} ${y + 6}H${x - 7}Z" fill="${c}" stroke="#2a3a4a" stroke-width=".7"/><text x="${x - 1}" y="${y + 3.6}" font-size="10" text-anchor="middle" class="pf" font-weight="800" fill="#fff">${t}</text>`; }
function badge(x, y, n, c) { return `<circle cx="${x}" cy="${y}" r="6.3" fill="${c || '#f6efe0'}" stroke="#3a3028" stroke-width=".9"/><text x="${x}" y="${y + 3.6}" font-size="10" text-anchor="middle" class="pf" font-weight="800" fill="#2a1d14">${n}</text>`; }
const ICON_OF = { '^': 'spikes', c: 'chest', L: 'candle', S: 'skull', B: 'bones', A: 'altar', D: 'stairs', E: 'entry', h: 'herb', F: 'camp', k: 'key', $: 'coin', M: 'merchant', R: 'rack', G: 'armor', o: 'remains' };
function printed() {
  let s = `<rect x="${OX}" y="${OY}" width="${10 * CS}" height="${12 * CS}" fill="#fbf6ea"/>`;
  let cells = '';
  for (let c = 0; c < 10; c++) for (let r = 0; r < 12; r++) cells += `M${cx(c) + 2.5} ${cy(r) + 2.5}h${CS - 5}v${CS - 5}h${-(CS - 5)}Z`;
  s += `<path d="${cells}" fill="#fffdf6" opacity=".75"/>`;
  let g = ''; for (let i = 0; i <= 10; i++) g += `M${cx(i)} ${OY}V${cy(12)}`; for (let j = 0; j <= 12; j++) g += `M${OX} ${cy(j)}H${cx(10)}`;
  s += `<path d="${g}" stroke="#e2d2b0" stroke-width="2.2"/>`;
  // 水路
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) if (S.cells[y][x].t === 'W') { let d = `M${cx(x) + 3} ${cy(y) + 12}`; for (let i = 0; i < 4; i++) d += 'q3.5 -3 7 0'; let d2 = `M${cx(x) + 3} ${cy(y) + 22}`; for (let i = 0; i < 4; i++) d2 += 'q3.5 -3 7 0'; s += `<path d="${d}${d2}" stroke="#3a8fc0" stroke-width="2" fill="none" stroke-linecap="round"/>`; }
  // 壁
  let w = '';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) {
    if (S.hw[y][x] && y < 11 && !S.doors.some(d => d.d === 'H' && d.x === x && d.y === y)) w += `M${cx(x)} ${cy(y + 1)}H${cx(x + 1)}`;
    if (S.vw[y][x] && x < 9 && !S.doors.some(d => d.d === 'V' && d.x === x && d.y === y)) w += `M${cx(x + 1)} ${cy(y)}V${cy(y + 1)}`;
  }
  w += `M${OX} ${OY}H${cx(10)}V${cy(12)}H${OX}Z`;
  s += `<path d="${w}" stroke="#7a5230" stroke-width="5.5" stroke-linecap="round" fill="none"/><path d="${w}" stroke="#b5875a" stroke-width="2" stroke-linecap="round" fill="none"/>`;
  // 扉
  S.doors.forEach(d => {
    if (d.d === 'V') { s += `<rect x="${cx(d.x + 1) - 4}" y="${cy(d.y) + 4}" width="8" height="${CS - 8}" rx="2" fill="${d.open ? '#c9a070' : '#8a5a2a'}" stroke="#3a2010"/>`; if (d.lock) s += letter(cx(d.x + 1) + 1, cy(d.y) - 1, 'B', '#a8574f'); }
    else { s += `<rect x="${cx(d.x) + 4}" y="${cy(d.y + 1) - 4}" width="${CS - 8}" height="8" rx="2" fill="${d.open ? '#c9a070' : '#8a5a2a'}" stroke="#3a2010"/>`; if (d.lock) s += letter(cx(d.x) + CS / 2, cy(d.y + 1) + 11, 'B', '#a8574f'); }
  });
  // 記号
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) {
    const c = S.cells[y][x], X = cx(x) + 5, Y = cy(y) + 5;
    if (c.t === '?') { s += `<rect x="${cx(x) + 3}" y="${cy(y) + 3}" width="${CS - 6}" height="${CS - 6}" rx="4" fill="url(#silverp)" stroke="#6a6e74" stroke-width=".8"/><text x="${cx(x) + CS / 2}" y="${cy(y) + 22}" font-size="15" text-anchor="middle" class="pf" font-weight="800" fill="#6a6e74">?</text>`; continue; }
    if (c.rev && c.rev === 'trap') { s += PR.sym('spikes', X, Y, 24); continue; }
    if (c.t === 'p') { s += PR.sym('potion', X, Y, 24, c.used ? c.pot : 'none'); continue; }
    if (c.t === 'k') { s += PR.sym('key', X, Y, 24) + letter(X + 20, Y + 3, 'B', '#a8574f'); continue; }
    if (c.t === 'o') { s += `<circle cx="${X + 12}" cy="${Y + 12}" r="16" fill="#7ac8ff" opacity=".22"/>` + PR.sym('remains', X, Y, 24); continue; }
    const ic = ICON_OF[c.t]; if (ic) s += PR.sym(ic, X, Y, 24);
    if (c.t === 'E') s += `<text x="${X + 12}" y="${Y + 31}" font-size="7" text-anchor="middle" class="pf" font-weight="700" fill="#5a4a30">${T('m.entry')}</text>`;
  }
  // 座標
  let lab = ''; 'ABCDEFGHIJ'.split('').forEach((t, i) => lab += `<text x="${cx(i) + CS / 2}" y="${OY - 4}" font-size="8.5" text-anchor="middle">${t}</text>`);
  for (let r = 0; r < 12; r++) lab += `<text x="${OX - 8}" y="${cy(r) + CS / 2 + 3}" font-size="8.5" text-anchor="middle">${12 - r}</text>`;
  s += `<g class="pf" font-weight="700" fill="#7a5a3a">${lab}</g>`;
  s += `<path d="M${cx(5)} ${OY}V${cy(12)}M${OX} ${cy(6)}H${cx(10)}" stroke="#c9a77a" stroke-width=".8" stroke-dasharray="2 3"/>`;
  return s;
}
function folded(i) {
  const qx = i % 2, qy = i >> 1, x = cx(qx * 5), y = cy(qy * 6), W = 5 * CS, H = 6 * CS;
  let s = `<g class="fold" data-s="${i}"><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#cbb48a"/><path d="M${x + W - 46} ${y + H}L${x + W} ${y + H - 46}V${y + H}Z" fill="#7a5a3a" opacity=".35"/><path d="M${x} ${y}H${x + W}V${y + H - 46}L${x + W - 46} ${y + H}H${x}Z" fill="#e6d6b4"/>`;
  s += `<path d="M${x} ${y}H${x + W}V${y + H - 46}L${x + W - 46} ${y + H}H${x}Z" filter="url(#papr)" opacity=".9"/>`;
  s += `<path d="M${x + 8} ${y + 8}H${x + W - 8}V${y + H - 50}L${x + W - 50} ${y + H - 8}H${x + 8}Z" fill="none" stroke="#b49a6c" stroke-width="1" stroke-dasharray="3 3"/>`;
  s += `<path d="M${x + W} ${y + H - 46}L${x + W - 46} ${y + H}Q${x + W - 34} ${y + H - 30} ${x + W - 14} ${y + H - 22}Z" fill="#f7efdd" stroke="#b49a6c" stroke-width=".8"/>`;
  const mx = x + W / 2 - 6, my = y + H / 2 - 8;
  s += `<circle cx="${mx}" cy="${my}" r="26" fill="none" stroke="#a88a5a" stroke-width="1"/><circle cx="${mx}" cy="${my}" r="20" fill="none" stroke="#a88a5a" stroke-width=".6"/><path d="M${mx} ${my - 30}L${mx + 5} ${my}L${mx} ${my + 30}L${mx - 5} ${my}Z M${mx - 30} ${my}L${mx} ${my - 5}L${mx + 30} ${my}L${mx} ${my + 5}Z" fill="#a88a5a" opacity=".6"/>`;
  s += `<text x="${mx}" y="${my + 48}" class="pf" font-weight="800" font-size="11" fill="#8a6a3a" text-anchor="middle" letter-spacing="2">${T('m.sector', { n: ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][i] })}</text>`;
  s += `<text x="${mx}" y="${my + 62}" class="pf" font-size="8.5" fill="#8a6a3a" text-anchor="middle">${T('m.unfold')}</text></g>`;
  return s;
}
// ---- 鉛筆・カラーペン ----
const INKC = { pencil: '#2c2a28', red: '#c0392b', blue: '#2a6fb0', green: '#2e9a4a', gold: '#c99a1e', orange: '#d9822b' };
const pencil = (d, w, o) => A.stroke(d, Object.assign({ w: w || 1.6, amp: .9, c: '#2c2a28' }, o || {}));
function arrowD(a, b) {
  const [x1, y1] = mid(...a), [x2, y2] = mid(...b); const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const sx = x1 + ux * 7, sy = y1 + uy * 7, ex = x2 - ux * 8, ey = y2 - uy * 8, hx = ex - ux * 6, hy = ey - uy * 6;
  return `M${sx} ${sy}L${ex} ${ey}M${hx - uy * 4} ${hy + ux * 4}L${ex} ${ey}L${hx + uy * 4} ${hy - ux * 4}`;
}
function routeD(route) {
  // 同じ向きの続きはまとめて1本の矢印に
  const segs = []; let st = route[0], dir = null;
  for (let i = 1; i < route.length; i++) { const p = route[i - 1], q = route[i]; const d = (q[0] - p[0]) + ',' + (q[1] - p[1]); if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) !== 1) { st = q; dir = null; continue; } if (dir && d !== dir) { segs.push([st, p]); st = p; } dir = d; }
  if (route.length > 1) segs.push([st, route[route.length - 1]]);
  return segs;
}
function ink() {
  let s = '';
  // 亡骸：前の冒険の経路（前のページの筆圧の跡のように薄く）
  if (S.ghost && S.ghost.route && S.ghost.route.length > 1) routeD(S.ghost.route).forEach(([a, b], i) => { s += `<path d="${arrowD(a, b)}" stroke="#7a9ac0" stroke-width="1.3" fill="none" opacity=".35" stroke-dasharray="1 2.5" stroke-linecap="round"/>`; });
  const segs = routeD(S.route);
  segs.forEach(([a, b], i) => s += pencil(arrowD(a, b), 1.8, { op: .55 + .45 * i / segs.length, seed: a[0] * 31 + a[1] * 7 + b[0] * 3 + i }));
  S.marks.forEach((m, i) => {
    const [x, y] = mid(m.x, m.y), c = INKC[m.c] || INKC.pencil;
    if (m.k === 'o') { s += A.stroke(A.ell(x, y, 15, 14), { w: 1.5, amp: 1.2, c, seed: i * 13 + 5 }); if (m.n) s += `<text x="${x + 13}" y="${y - 6}" font-size="11" class="hf" fill="${c}">${m.n}</text>`; }
    else if (m.k === 'x') s += A.stroke(`M${x - 11} ${y - 11}L${x + 11} ${y + 11}M${x + 11} ${y - 11}L${x - 11} ${y + 11}`, { w: 1.9, amp: .9, c, seed: i * 7 + 3 });
    else if (m.k === 'fill') s += A.hatch(`M${x - 14} ${y - 14}L${x + 14} ${y - 14}L${x + 14} ${y + 14}L${x - 14} ${y + 14}Z`, { gap: 2.3, ang: 35, c, op: .7, w: 1.3, seed: i + 4 });
    else if (m.k === 'tick') s += A.stroke(`M${x + 8} ${y - 15}L${x + 14} ${y - 9}`, { w: 1.4, c, seed: i });
  });
  S.memo.forEach((m, i) => {
    const [x, y] = mid(m.x, m.y), c = INKC[m.c] || INKC.pencil;
    const ch = { gold: '★', red: '×', blue: '○', green: '✓', pencil: '?' }[m.c] || '?';
    s += `<text x="${x + 9}" y="${y - 6}" font-size="13" class="hf" fill="${c}" transform="rotate(-6 ${x + 9} ${y - 6})">${ch}</text>`;
  });
  // 影の足跡（赤ペン）
  if (S.shadow && S.shadow.trail.length > 1) s += A.stroke('M' + S.shadow.trail.map(p => mid(...p).join(' ')).join('L'), { w: 2.2, c: '#b02a20', amp: 1.4, op: .85, seed: 77 });
  return `<g filter="url(#pgrain)">${s}</g>`;
}
function boxes(x, y, n, used, o) {
  o = o || {}; const w = o.w || 11.5, gap = o.gap || 2.4; let s = '';
  for (let i = 0; i < n; i++) {
    const bx = x + i * (w + gap);
    s += `<rect x="${bx}" y="${y}" width="${w}" height="${w}" rx="1.5" fill="#fffdf6" stroke="#8a6a3a" stroke-width=".9"/>`;
    if (i < used) s += o.x ? A.stroke(`M${bx + 2} ${y + 2}L${bx + w - 2} ${y + w - 2}M${bx + w - 2} ${y + 2}L${bx + 2} ${y + w - 2}`, { w: 1.4, amp: .5, c: '#c0392b', seed: i + (o.seed || 0) }) : A.stroke(`M${bx + 1.5} ${y + w - 1.5}L${bx + w - 1} ${y + 1.5}`, { w: 1.5, amp: .6, c: '#2c2a28', seed: i + (o.seed || 0) });
    if (o.every && (i + 1) % o.every === 0 && i < n - 1) s += `<path d="M${bx + w + gap / 2} ${y - 2}V${y + w + 2}" stroke="#8a6a3a" stroke-width=".7"/>`;
  }
  return s;
}
function topRows() {
  const ico = (k, x, y, c) => `<g transform="translate(${x} ${y}) scale(.6)">${A.icon(k, { c }).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/var\(--graphite\)/g, c)}</g>`;
  let s = `<g class="pf" font-weight="800" font-size="9" fill="#5a3a1a">`;
  s += `<text x="16" y="25">${T('m.torch')}</text>${ico('torch', 40, 13, '#a0522d')}`;
  const tw = S.torchMax > 16 ? 10.5 : 12, tg = S.torchMax > 16 ? 2 : 2.6;
  s += `<g id="torchRow">${boxes(58, 15, S.torchMax, S.torchMax - S.torch, { every: 6, w: tw, gap: tg, seed: 3 })}</g>`;
  s += `<text x="${58 + S.torchMax * (tw + tg) + 4}" y="25" font-size="8" font-weight="700" fill="${S.torch <= 3 ? '#b02a20' : '#5a3a1a'}">${S.torch <= 0 ? T('m.dark') : T('m.torchnote')}</text>`;
  s += `<text x="16" y="44">${T('m.hp')}</text>${ico('heart', 40, 32, '#b03b2a')}`;
  const hw = S.hpMax > 20 ? 7.4 : 8.6, hg = S.hpMax > 20 ? 1.6 : 2;
  s += boxes(58, 34, S.hpMax, S.hpMax - S.hp, { x: 1, w: hw, gap: hg, every: 5, seed: 9 });
  s += `<text x="${58 + S.hpMax * (hw + hg) + 6}" y="44">${T('m.food')}</text>`;
  s += boxes(58 + S.hpMax * (hw + hg) + 30, 34, S.foodMax, S.foodMax - S.food, { w: 9.5, gap: 2.2, seed: 5 });
  s += `<text x="16" y="62" font-size="8.5">${T('m.silver')} <tspan class="hf" font-size="11" fill="#2c2a28">${S.silver}</tspan></text>`;
  s += `<text x="80" y="62" font-size="8.5">${T('m.weapon')} <tspan class="hf" font-size="11" fill="#2c2a28">+${S.weapon + S.might}</tspan></text>`;
  s += `<text x="140" y="62" font-size="8.5">${T('m.armor')} <tspan class="hf" font-size="11" fill="#2c2a28">+${S.armor}</tspan></text>`;
  s += `<text x="196" y="62" font-size="8.5">${T('m.key')} <tspan class="hf" font-size="11" fill="#2c2a28">${S.key ? 'B' : '—'}</tspan></text>`;
  s += `<text x="250" y="62" font-size="8.5">${T('m.turn')} <tspan class="hf" font-size="11" fill="#2c2a28">${S.turn}</tspan></text>`;
  return s + '</g>';
}
function memoRow() {
  let s = `<text x="16" y="${SH - 14}" class="pf" font-weight="800" font-size="9" fill="#5a3a1a">${T('m.memo')}</text><path d="M62 ${SH - 12}H${SW - 16}" stroke="#c9a77a" stroke-width=".8"/>`;
  D.POT_COLORS.forEach((c, i) => {
    const x = 72 + i * 76; s += `<circle cx="${x}" cy="${SH - 18}" r="4.5" fill="${PR.POTC[c]}"/>`;
    const k = S.potKnown[c]; const pr = S.priceSeen && S.priceSeen[c];
    const txt = k ? T('pot.' + k) : pr ? T('m.price', { n: pr }) : '';
    if (txt) s += `<text x="${x + 8}" y="${SH - 14}" font-size="10" class="hf" fill="#2c2a28">${txt}</text>`;
  });
  return s;
}
function pawnSVG(c, r) {
  const [x, y] = mid(c, r);
  return `<g class="pawn" style="transform:translate(${x}px,${y}px)"><ellipse cx="0" cy="9" rx="10" ry="4" fill="#000" opacity=".3"/><path d="M-8 9Q-8 1 -3 -1Q-6 -5 -5 -9Q0 -15 5 -9Q6 -5 3 -1Q8 1 8 9Z" fill="#7b5a3c" stroke="#2a1d14" stroke-width="1.1"/><path d="M-4 -9Q-2 -12 1 -11" stroke="#d8b890" stroke-width="1.2" fill="none"/></g>`;
}
function foesSVG() {
  let s = '';
  S.foes.forEach(f => {
    if (f.hp <= 0 || !S.secs[E.secOf(f.x, f.y)].open) return;
    const X = cx(f.x) + 5, Y = cy(f.y) + 5, ic = f.known ? PR.FOE_ICON[f.kind] : PR.LV_ICON[f.lv];
    const late = ['bones', 'shade'].includes(f.kind) || f.spawn;
    s += `<g class="foe" data-id="${f.id}">`;
    if (late) s += `<circle cx="${X + 12}" cy="${Y + 12}" r="15" fill="#fff6f0" opacity=".85"/>`;
    s += PR.sym(ic, X, Y, 24) + badge(cx(f.x) + CS - 6, cy(f.y) + 7, f.lv, f.awake ? '#f6c8b8' : '#f6d9c8');
    if (f.known) { const mx = D.FOES[f.kind].hp; for (let i = 0; i < Math.min(mx, 12); i++) s += `<rect x="${cx(f.x) + 4 + i * 2.4}" y="${cy(f.y) + CS - 5}" width="1.8" height="3" fill="${i < f.hp ? '#c0392b' : '#d8cfc0'}"/>`; }
    if (f.awake) s += `<text x="${cx(f.x) + 3}" y="${cy(f.y) + 12}" font-size="13" class="hf" fill="#c0392b">!</text>`;
    s += `</g>`;
  });
  if (S.shadow) { const [x, y] = mid(S.shadow.x, S.shadow.y); s += `<g class="shadow"><circle cx="${x}" cy="${y}" r="15" fill="#1a1020" opacity=".55"/><path d="M${x - 9} ${y + 10}Q${x - 10} ${y - 12} ${x} ${y - 13}Q${x + 10} ${y - 12} ${x + 9} ${y + 10}L${x + 5} ${y + 6}L${x} ${y + 11}L${x - 5} ${y + 6}Z" fill="#2a1a2e"/><circle cx="${x - 3.5}" cy="${y - 4}" r="1.8" fill="#ff5a4a"/><circle cx="${x + 3.5}" cy="${y - 4}" r="1.8" fill="#ff5a4a"/></g>`; }
  return s;
}
function lightSVG() {
  const [x, y] = mid(S.x, S.y), r = 2 * CS + 14;
  let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#warm)" opacity="${S.torch > 0 ? .26 : .08}"/>`;
  if (S.torch > 0) s += `<circle cx="${x}" cy="${y}" r="${r - 2}" fill="none" stroke="#e08a2a" stroke-width="1.2" stroke-dasharray="4 4" opacity=".8"/>`;
  return s;
}
let printedCache = null, printedKey = '';
function drawSheet() {
  if (!S) return;
  const pk = JSON.stringify([S.cells, S.doors.map(d => d.open), LANG]);
  if (pk !== printedKey) { printedKey = pk; printedCache = printed(); }
  let s = `<rect x="0" y="0" width="${SW}" height="${SH}" rx="6" fill="url(#sheetg)"/><rect x="0" y="0" width="${SW}" height="${SH}" rx="6" filter="url(#papr)"/>`;
  s += `<rect x="4" y="4" width="${SW - 8}" height="${SH - 8}" rx="4" fill="none" stroke="#7a5230" stroke-width="2.4"/><rect x="8" y="8" width="${SW - 16}" height="${SH - 16}" rx="3" fill="none" stroke="#b5875a" stroke-width=".8"/>`;
  s += `<g filter="url(#print)">${topRows()}${printedCache}</g>`;
  S.secs.forEach((sec, i) => { if (!sec.open) s += folded(i); });
  s += `<g id="inkL">${ink()}</g>`;
  s += `<g filter="url(#print)">${memoRow()}</g>`;
  s += `<g id="fxL">${lightSVG()}${hintsSVG()}${foesSVG()}${pawnSVG(S.x, S.y)}</g>`;
  s += `<rect id="hit" x="${OX}" y="${OY}" width="${10 * CS}" height="${12 * CS}" fill="transparent"/>`;
  $('sheet').innerHTML = s;
}
function hintsSVG() {
  let s = '';
  // 呼応できる印を金で知らせる（選んだダイスの紋章）
  if (sel.length === 1 && S.dice[sel[0]]) { const sym = D.FACE[S.dice[sel[0]].v]; E.echoCells(S, sym).forEach(([x, y]) => { const [a, b] = mid(x, y); s += `<circle cx="${a}" cy="${b}" r="17" fill="none" stroke="#e0b030" stroke-width="2.4" opacity=".9" class="pulse"/>`; }); }
  if (mode === 'move' && sel.length === 1) {
    const R = E.reach(S, S.dice[sel[0]].v);
    for (const k in R) { const [x, y] = k.split(',').map(Number); const [a, b] = mid(x, y); s += `<circle cx="${a}" cy="${b}" r="5" fill="#2c2a28" opacity=".22"/><rect class="tgt" data-x="${x}" data-y="${y}" x="${cx(x)}" y="${cy(y)}" width="${CS}" height="${CS}" fill="transparent"/>`; }
    if (plan) {
      const path = E.pathTo(R, plan[0], plan[1]); let d = `M${mid(S.x, S.y).join(' ')}`; path.forEach(p => d += `L${mid(...p).join(' ')}`);
      s += `<path d="${d}" fill="none" stroke="#2c2a28" stroke-width="1.8" stroke-dasharray="2 4" stroke-linecap="round" opacity=".85"/>`;
      path.forEach((p, i) => { const [x, y] = mid(...p); s += `<circle cx="${x}" cy="${y}" r="7.5" fill="#fff6dd" stroke="#2c2a28" stroke-width="1"/><text x="${x}" y="${y + 3.8}" font-size="10.5" text-anchor="middle" class="hf">${i + 1}</text>`; });
    }
  }
  if (mode === 'target') E.adjFoes(S).forEach(f => { const [a, b] = mid(f.x, f.y); s += `<circle cx="${a}" cy="${b}" r="17" fill="#c0392b" opacity=".18"/><circle cx="${a}" cy="${b}" r="17" fill="none" stroke="#c0392b" stroke-width="2"/>`; });
  return s;
}

// ================= トレイ（ダイスと行動） =================
const SYMC = CD.SCOL;
function dieHTML(d, i) {
  const pip = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]] };
  const f = D.FACE[d.v], echo = !d.used && f !== 'skull' && E.echoCells(S, f).length;
  return `<button class="die${i === 3 ? ' c' : ''}${d.used ? ' used' : ''}${sel.includes(i) ? ' sel' : ''}${echo ? ' echo' : ''}" data-i="${i}" type="button" aria-label="${d.v} ${T('sym.' + f)}"><span class="pips">${pip[d.v].map(p => `<b style="left:${p[0] * .72}%;top:${p[1] * .72}%"></b>`).join('')}</span><svg class="dsym" viewBox="0 0 24 24" style="color:${i === 3 ? '#f6ecd8' : SYMC[f]}">${CD.SYM[f]}</svg></button>`;
}
const ACTS = [['move', 'boot'], ['search', 'eye'], ['fight', 'sword'], ['guard', 'shield'], ['sym', 'star']];
const SKILLS = ['bash', 'sentinel', 'sweep', 'breach'];
function drawTray() {
  if (!S) return;
  $('dice').innerHTML = S.dice.map(dieHTML).join('');
  const o = sel.length ? E.options(S, sel) : {};
  const idle = !sel.length;
  $('acts').innerHTML = ACTS.map(([k, ic]) => {
    let sub = T('a.' + k + '.r'); let name = T('a.' + k);
    if (k === 'sym') { const f = sel.length === 1 ? D.FACE[S.dice[sel[0]].v] : null; name = f ? T('sym.' + f) : T('a.sym'); sub = f ? (f === 'skull' ? T('a.sym.skull') : (E.echoCells(S, f).length ? T('a.sym.echo') : T('sym.' + f + '.r'))) : T('a.sym.r'); }
    const on = !!o[k];
    return `<button class="act${on ? '' : ' off'}${mode === k ? ' hot' : ''}${k === 'sym' && on && o.sym && E.echoCells(S, o.sym).length ? ' gold' : ''}" data-a="${k}" type="button" ${on ? '' : 'aria-disabled="true"'}>${k === 'sym' && sel.length === 1 ? `<svg viewBox="0 0 24 24" style="color:${SYMC[D.FACE[S.dice[sel[0]].v]]}">${CD.SYM[D.FACE[S.dice[sel[0]].v]]}</svg>` : A.icon(ic, {})}<span class="n">${name}</span><span class="r">${idle ? '' : sub}</span></button>`;
  }).join('');
  $('skills').innerHTML = SKILLS.filter(k => k !== 'breach' || E.adjLocked(S)).map(k => `<button class="sk${o[k] ? '' : ' off'}${k === 'sweep' ? ' big' : ''}${S.used[k] ? ' spent' : ''}" data-a="${k}" type="button">${T('s.' + k)}<small>${T('s.' + k + '.r')}</small></button>`).join('');
  const left = S.dice.filter(d => !d.used).length;
  $('endT').innerHTML = `${T('ui.end')} <small>${T('ui.left', { n: left })}</small>`;
  $('endT').classList.toggle('go', left === 0);
  $('pens').querySelectorAll('.pen').forEach(p => p.classList.toggle('on', p.dataset.c === pen));
  $('hint').textContent = trayHint();
}
function trayHint() {
  if (S.over) return '';
  if (pen) return T('h.pen');
  if (mode === 'move') return plan ? T('h.confirm') : T('h.dest', { n: S.dice[sel[0]].v });
  if (mode === 'target') return T('h.target');
  if (sel.length === 2) return T('h.two');
  if (sel.length === 1) return T('h.act');
  if (S.dice.every(d => d.used)) return T('h.end');
  return T('h.die');
}
function drawAll() { drawSheet(); drawTray(); }

// ================= 操作 =================
function tapDie(i) {
  if (busy || !S || S.over || S.pending) return;
  const d = S.dice[i]; if (!d || d.used) { snd('deny'); return; }
  pen = null;
  if (sel.includes(i)) sel = sel.filter(x => x !== i);
  else if (sel.length === 1 && E.options(S, [sel[0], i]).sweep) sel = [sel[0], i];
  else sel = [i];
  mode = null; plan = null; snd('pick'); drawAll();
}
function tapAct(k) {
  if (busy || !S || S.over || S.pending) return;
  if (!sel.length) { flash(T('h.die')); snd('deny'); return; }
  const o = E.options(S, sel); if (!o[k]) { snd('deny'); flash(T('h.cannot')); return; }
  if (k === 'move') { mode = 'move'; plan = null; drawAll(); return; }
  const needT = ['fight', 'bash'].includes(k) || (k === 'sym' && o.sym === 'sword');
  if (needT && E.adjFoes(S).length > 1) { mode = 'target'; pendingAct = k; drawAll(); return; }
  doAct({ a: k, dice: sel.slice() });
}
let pendingAct = null;
function tapCell(x, y) {
  if (!S || busy) return;
  if (pen) { S.memo.push({ x, y, c: pen }); snd('tick'); save(); drawSheet(); return; }
  if (mode === 'move') {
    const R = E.reach(S, S.dice[sel[0]].v); if (!R[E.key(x, y)]) { mode = null; plan = null; drawAll(); return; }
    if (plan && plan[0] === x && plan[1] === y) { doAct({ a: 'move', dice: sel.slice(), x, y }); return; }
    plan = [x, y]; snd('tick'); drawAll(); return;
  }
  if (mode === 'target') { const f = E.foeAt(S, x, y); if (f && E.adjFoes(S).includes(f)) { doAct({ a: pendingAct, dice: sel.slice(), tid: f.id }); return; } mode = null; drawAll(); return; }
  // 印を調べる
  const f = E.foeAt(S, x, y); if (f && f.known) { showFoe(f); return; }
}
async function doAct(a) {
  busy = true; const ev = E.act(S, a); sel = []; mode = null; plan = null; pendingAct = null;
  await play(ev); busy = false; save(); drawAll(); await afterEvents();
}
async function endTurn() {
  if (busy || !S || S.over || S.pending) return;
  const left = S.dice.filter(d => !d.used).length;
  if (left && !(await confirmBox(T('q.endleft', { n: left })))) return;
  busy = true; sel = []; mode = null; plan = null;
  const ev = E.endTurn(S); await play(ev);
  if (!S.over) { const r = E.roll(S); await play(r); }
  busy = false; save(); drawAll(); await afterEvents();
}
async function afterEvents() {
  if (!S) return;
  if (S.over) { await sleep(400); return showResult(); }
  if (S.pending) return openPending();
}

// ---- 出来事の演出 ----
const sleep = ms => new Promise(r => setTimeout(r, ms));
let toastT = 0;
function flash(msg, cls) { logMsg(msg); const t = $('toast'); t.textContent = msg; t.className = 'toast show ' + (cls || ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = 'toast', 1600); }
function logMsg(m) { const L = $('log'); if (!L) return; const p = document.createElement('div'); p.textContent = m; L.prepend(p); while (L.children.length > 30) L.lastChild.remove(); }
async function play(ev) {
  for (const e of ev) {
    switch (e.t) {
      case 'roll': snd('dice'); await rollDice(e.dice); break;
      case 'move': {
        snd('pencil', { dur: Math.min(.9, .12 * e.path.length) });
        for (const p of e.path) { movePawn(p); await sleep(110); }
        drawSheet(); break;
      }
      case 'unfold': snd('page'); flash(T('e.unfold')); await sleep(250); break;
      case 'trap': snd('trap'); flash(T('e.trap', { n: e.n }), 'bad'); shake(); await sleep(200); break;
      case 'pick': snd(e.k === 'coin' ? 'coin' : e.k === 'key' ? 'gem' : 'pick'); flash(T('e.pick.' + e.k, { n: e.n })); break;
      case 'hit': snd('hit'); break;
      case 'miss': snd('weak'); flash(T('e.miss')); break;
      case 'slain': snd('slain'); flash(T('e.slain', { n: e.silver })); await sleep(150); break;
      case 'block': snd('block'); flash(e.n === 'all' ? T('e.sentinel') : T('e.block', { n: e.n })); break;
      case 'sym': break;
      case 'echo': snd('gem'); flash(T('e.echo.' + e.sym), 'gold'); await sleep(250); break;
      case 'torchsave': snd('torch'); flash(T('e.torchsave')); break;
      case 'erase': snd('erase'); flash(T('e.erase', { n: e.n }), 'gold'); break;
      case 'buff': snd('level'); flash(T('e.buff.' + e.k), 'gold'); break;
      case 'moon': snd(e.good ? 'heal' : 'dread'); flash(T('e.moon.' + e.k), e.good ? 'gold' : 'bad'); await sleep(300); break;
      case 'scratch': snd('erase'); flash(T('e.scratch.' + e.k)); await sleep(200); break;
      case 'noise': snd('growl'); flash(T('e.noise'), 'bad'); break;
      case 'nothing': flash(T('e.nothing')); break;
      case 'wake': break;
      case 'reveal': { const f = S.foes.find(x => x.id === e.id); if (f && !(meta.seen || {})[f.kind]) { meta.seen = meta.seen || {}; meta.seen[f.kind] = 1; store(META, meta); drawSheet(); await showFoe(f, 1); } break; }
      case 'push': break;
      case 'breach': snd('hit'); flash(T('e.breach')); break;
      case 'sweep': break;
      case 'torch': if (e.left <= 3) flash(e.left ? T('e.torchlow', { n: e.left }) : T('e.torchout'), 'bad'); break;
      case 'fmove': break;
      case 'atk': snd(e.blocked === 'all' || !e.n ? 'block' : 'hurt'); if (e.n) { shake(); flash(T('e.atk', { n: e.n }), 'bad'); } await sleep(220); break;
      case 'shadow': if (e.spawn) { snd('dread'); flash(T('e.shadow'), 'bad'); await sleep(500); } break;
      case 'caught': snd('hurt'); shake(); flash(T('e.caught', { n: e.n }), 'bad'); await sleep(500); break;
      case 'rise': snd('growl'); flash(T('e.rise'), 'bad'); await sleep(350); break;
      case 'wander': snd('growl'); flash(T('e.wander'), 'bad'); await sleep(300); break;
      case 'miracle': snd('level'); break;
      case 'heal': snd('heal'); flash(T('e.heal', { n: e.n })); break;
      case 'drink': snd('potion'); flash(T('e.drink', { k: T('pot.' + e.k) }), e.k === 'poison' ? 'bad' : ''); break;
      case 'dead': snd('lose'); break;
      case 'win': snd('win'); break;
    }
  }
  drawAll();
}
function movePawn(p) { const g = document.querySelector('#sheet .pawn'); if (!g) return; const [x, y] = mid(...p); g.style.transform = `translate(${x}px,${y}px)`; }
function shake() { const s = $('sheetBox'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); }
async function rollDice(vals) {
  sel = []; drawTray();
  const els = [...document.querySelectorAll('#dice .die')];
  els.forEach(e => e.classList.add('rolling'));
  await sleep(520); els.forEach(e => e.classList.remove('rolling'));
  drawTray();
  const cnt = {}; vals.forEach(v => cnt[v] = (cnt[v] || 0) + 1);
}

// ================= ダイアログ =================
let modalStack = [];
function openModal(html, cls, onClose) {
  const m = $('modal'); m.hidden = false; $('mbox').className = 'mbox ' + (cls || ''); $('mbox').innerHTML = html; modalStack.push(onClose || null); guard(); return $('mbox');
}
function closeModal() { const m = $('modal'); m.hidden = true; $('mbox').innerHTML = ''; const f = modalStack.pop(); guard(); if (f) f(); if (!modalStack.length && S && S.pending && !busy && document.body.dataset.screen === 'play') setTimeout(openPending, 60); }
function confirmBox(msg) {
  return new Promise(res => {
    const b = openModal(`<p class="q">${ESC(msg)}</p><div class="btns"><button class="btn" data-r="0">${T('ui.no')}</button><button class="btn go" data-r="1">${T('ui.yes')}</button></div>`, 'small', () => res(false));
    b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); res(x.dataset.r === '1'); });
  });
}
const face = n => CD.face(n);
function foeCard(f, w) {
  const fd = D.FOES[f.kind];
  return CD.card({ w: w || 250, type: 'foe', art: fd.art, name: T('foe.' + f.kind), badge: 'Lv' + f.lv, h: [T('c.roll'), T('c.atk'), ''],
    rows: [[face(1) + face(2), T('c.hit', { n: fd.atk[0] }), ''], [face(3) + face(4), T('c.hit', { n: fd.atk[1] }), ''], [face(5) + face(6), T('c.hit', { n: fd.atk[2] }), ''], [T('c.guard', { n: fd.guard }), T('c.hp', { n: fd.hp }), T('c.loot', { n: fd.loot })]], foot: T('foe.' + f.kind + '.f') });
}
function showFoe(f, first) {
  return new Promise(res => {
    const b = openModal(`<div class="cardwrap flip">${foeCard(f)}</div>${first ? `<div class="first">${T('c.first')}</div>` : ''}<div class="btns one"><button class="btn go" data-c>${T('ui.ok')}</button></div>`, 'cardm', res);
    snd('card'); b.querySelector('[data-c]').onclick = () => closeModal();
  });
}
function chestCard(p) {
  const rows = [[face(1), T('c.trap'), ''], [face(2) + face(3), T('c.coin'), '+4'], [face(4), T('c.torch'), T('c.torchn')], [face(5), T('c.potion'), ''], [face(6), T('c.coin'), '+6']];
  return CD.card({ w: 250, type: 'loot', art: 'hoard', name: T('c.chest'), badge: `${p.rolls.length}/3`, h: [T('c.roll'), T('c.inside'), ''], rows, foot: T('c.chest.f') });
}
function openPending() {
  const p = S && S.pending; if (!p || modalStack.length || S.over) return;
  if (p.type === 'miracle') {
    const b = openModal(`<h3 class="mt gold">${T('mi.t')}</h3><p class="q">${T('mi.p')}</p><div class="btns col"><button class="btn" data-o="torch">${T('mi.torch')}</button><button class="btn" data-o="hp">${T('mi.hp')}</button><button class="btn" data-o="weapon">${T('mi.weapon')}</button></div>`, 'small');
    b.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); doAct({ a: 'miracle', op: x.dataset.o }); });
    return;
  }
  if (p.type === 'chest') return chestDialog();
  if (p.type === 'remains') return remainsDialog();
  if (p.type === 'shop') return shopDialog();
  if (p.type === 'camp') {
    const b = openModal(`<h3 class="mt">${T('camp.t')}</h3><p class="q">${T('camp.p', { n: S.food })}</p><div class="btns"><button class="btn" data-o="skip">${T('camp.skip')}</button><button class="btn go" data-o="rest" ${S.food > 0 ? '' : 'disabled'}>${T('camp.rest')}</button></div>`, 'small', () => doAct({ a: 'camp', op: 'skip' }));
    b.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); doAct({ a: 'camp', op: x.dataset.o }); });
    return;
  }
  if (p.type === 'stairs') {
    const b = openModal(`<h3 class="mt">${T('st.t')}</h3><p class="q">${T('st.p')}</p><div class="btns"><button class="btn" data-o="stay">${T('st.stay')}</button><button class="btn go" data-o="down">${T('st.down')}</button></div>`, 'small', () => doAct({ a: 'stairs', op: 'stay' }));
    b.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); doAct({ a: 'stairs', op: x.dataset.o }); });
  }
}
function chestDialog() {
  const p = S.pending;
  const render = (hl) => {
    const got = p.got.map(r => `<span class="chip">${T('c.got.' + r)}</span>`).join('');
    return `<div class="cardwrap flip">${chestCard(p)}</div><div class="rollrow">${p.rolls.map(v => `<span class="mini">${face(v)}</span>`).join('')}</div>
      <div class="gotrow">${p.lost ? `<b class="bad">${T('c.lost')}</b>` : got || `<span class="dim">${T('c.empty')}</span>`}${p.safe ? `<span class="chip gold">${T('c.safe')}</span>` : ''}</div>
      <div class="btns"><button class="btn" data-o="take" ${p.rolls.length ? '' : 'hidden'}>${T('c.take')}</button><button class="btn go${p.rolls.length ? ' risk' : ''}" data-o="roll">${p.rolls.length ? T('c.again', { n: 3 - p.rolls.length }) : T('c.open')}<small>${p.rolls.length ? T('c.risk') : ''}</small></button></div>`;
  };
  const b = openModal(render(), 'cardm', null); snd('card');
  const bind = () => b.querySelectorAll('[data-o]').forEach(x => x.onclick = async () => {
    if (busy) return; busy = true;
    const ev = E.act(S, { a: 'chest', op: x.dataset.o });
    const r = ev.find(e => e.t === 'chestroll'); if (r) { snd('die'); await sleep(350); }
    busy = false;
    if (!S.pending) { await play(ev.filter(e => e.t !== 'chestroll')); const done = ev.find(e => e.t === 'chestdone'); b.innerHTML = `<div class="cardwrap">${chestCard({ rolls: done ? (r ? [r.v] : []) : [] })}</div><div class="gotrow">${done && done.lost ? `<b class="bad">${T('c.lost')}</b>` : (done ? done.got.map(g => `<span class="chip">${T('c.got.' + g)}</span>`).join('') || T('c.empty') : '')}</div><div class="btns one"><button class="btn go" data-x>${T('ui.ok')}</button></div>`; snd(done && done.lost ? 'trap' : 'coin'); b.querySelector('[data-x]').onclick = () => closeModal(); save(); drawAll(); return; }
    b.innerHTML = render(); bind(); save(); drawAll();
  });
  bind();
}
function remainsDialog() {
  const p = S.pending, g = S.ghost || {};
  const card = () => CD.card({ w: 250, type: 'remains', art: 'remains', name: T('r.t'), badge: T('r.floor'), h: [T('c.roll'), T('r.find'), ''],
    rows: [[face(1), T('r.shade'), ''], [face(2) + face(3), T('r.coin'), '+6'], [face(4) + face(5), T('r.relic'), T('r.relic.n')], [face(6), T('r.map'), T('r.map.n')]], foot: T('r.foot', { cls: T('cls.' + (g.cls || 'knight')) }) });
  const render = () => `<div class="cardwrap flip">${card()}</div>${p.rolled ? `<div class="rollrow"><span class="mini">${face(p.rolled)}</span><b>${T('r.got.' + D.REMAINS[p.rolled])}</b></div>` : ''}<div class="btns one">${p.rolled ? `<button class="btn go" data-o="close">${T('ui.ok')}</button>` : `<button class="btn go" data-o="roll">${T('r.search')}</button>`}</div>`;
  const b = openModal(render(), 'cardm', null); snd('card');
  const bind = () => b.querySelectorAll('[data-o]').forEach(x => x.onclick = async () => {
    const op = x.dataset.o; const ev = E.act(S, { a: 'remains', op });
    if (op === 'close') { closeModal(); meta.ghost = null; store(META, meta); await play(ev); save(); drawAll(); return; }
    snd('die'); b.innerHTML = render(); bind(); save(); drawAll();
  });
  bind();
}
function shopDialog() {
  const p = S.pending;
  const render = () => {
    const items = D.SHOP.map(it => `<button class="shopit${p.bought[it.id] ? ' sold' : ''}" data-b="${it.id}" ${p.bought[it.id] || S.silver < it.price ? 'disabled' : ''}><b>${T('shop.' + it.id)}</b><small>${T('shop.' + it.id + '.r')}</small><span class="pr">${p.bought[it.id] ? T('shop.sold') : it.price}</span></button>`).join('');
    const pots = S.potions.map((c, i) => `<button class="potbtn" data-s="${i}"><i style="background:${PR.POTC[c]}"></i>${S.potKnown[c] ? T('pot.' + S.potKnown[c]) : T('pot.unknown')}</button>`).join('');
    return `<div class="shophead">${CD.art('peddler')}<div class="shopt"><h3>${T('shop.t')}</h3><p>${T('shop.p')}</p><div class="silver">${T('m.silver')} <b>${S.silver}</b></div></div></div><div class="shoplist">${items}</div>
      <h4>${T('shop.sell')}</h4><p class="small">${T('shop.sell.p')}</p><div class="potrow">${pots || `<span class="dim">${T('inv.nopot')}</span>`}</div><div class="btns one"><button class="btn" data-o="close">${T('ui.leave')}</button></div>`;
  };
  const b = openModal(render(), 'shopm', () => { E.act(S, { a: 'shop', op: 'close' }); save(); drawAll(); }); snd('page');
  const bind = () => {
    b.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const ev = E.act(S, { a: 'shop', op: 'buy', id: x.dataset.b }); if (ev.length) snd('coin'); b.innerHTML = render(); bind(); save(); drawAll(); });
    b.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { const ev = E.act(S, { a: 'shop', op: 'sell', i: +x.dataset.s }); if (ev[0]) { snd('coin'); flash(T('shop.sold.p', { n: ev[0].price })); } b.innerHTML = render(); bind(); save(); drawAll(); });
    b.querySelector('[data-o="close"]').onclick = () => closeModal();
  };
  bind();
}
function openBag() {
  if (!S) return;
  const pots = S.potions.map((c, i) => `<button class="potbtn" data-d="${i}" ${S.over || S.pending ? 'disabled' : ''}><i style="background:${PR.POTC[c]}"></i>${S.potKnown[c] ? T('pot.' + S.potKnown[c]) : T('pot.color.' + c)}<small>${T('inv.drink')}</small></button>`).join('');
  const b = openModal(`<h3 class="mt">${T('inv.t')}</h3><div class="invgrid"><div>${T('m.silver')}<b>${S.silver}</b></div><div>${T('m.key')}<b>${S.key ? 'B' : '—'}</b></div><div>${T('m.weapon')}<b>+${S.weapon + S.might}</b></div><div>${T('m.armor')}<b>+${S.armor}</b></div><div>${T('m.food')}<b>${S.food}</b></div><div>${T('inv.score')}<b>${E.score(S)}</b></div></div><h4>${T('inv.pots')}</h4><div class="potrow">${pots || `<span class="dim">${T('inv.nopot')}</span>`}</div><p class="small">${T('inv.potnote')}</p><div class="btns one"><button class="btn" data-o="close">${T('ui.close')}</button></div>`, 'small');
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { closeModal(); doAct({ a: 'drink', i: +x.dataset.d }); });
  b.querySelector('[data-o="close"]').onclick = () => closeModal();
}
function showResult() {
  const win = S.over === 'win';
  meta.runs++; if (win) meta.wins++; meta.best = Math.max(meta.best || 0, S.score || 0);
  if (!win) meta.ghost = { x: S.x, y: S.y, route: S.route.slice(-80), cls: 'knight' };
  store(META, meta); clearSave();
  const rows = [[T('res.silver'), S.silver], [T('res.torch'), S.torch * 2], [T('res.kills'), S.kills * 3], [T('res.secs'), S.secs.filter(s => s.open).length * 5], [T('res.map'), Math.round(E.explored(S) * 20)], [T('res.stairs'), win ? 20 : 0]];
  const b = openModal(`<h3 class="mt ${win ? 'gold' : 'bad'}">${win ? T('res.win') : T('res.dead')}</h3><p class="q">${win ? T('res.win.p') : T('res.dead.p')}</p>
    <table class="score">${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}<tr class="tot"><td>${T('res.total')}</td><td>${S.score}</td></tr></table>
    <p class="small">${T('res.best', { n: meta.best })}</p>
    <div class="btns"><button class="btn" data-o="title">${T('ui.title')}</button><button class="btn go" data-o="again">${T('ui.again')}</button></div>`, 'small', () => showTitle());
  b.querySelector('[data-o="title"]').onclick = () => closeModal();
  b.querySelector('[data-o="again"]').onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); startRun(); };
}
function openRules() {
  const secs = ['goal', 'dice', 'sym', 'map', 'torch', 'foe', 'cards', 'ghost'];
  const b = openModal(`<h3 class="mt">${T('rule.t')}</h3><div class="rules">${secs.map(k => `<section><h4>${T('rule.' + k + '.h')}</h4><p>${T('rule.' + k)}</p></section>`).join('')}
    <section><h4>${T('rule.faces.h')}</h4><div class="facegrid">${[1, 2, 3, 4, 5, 6].map(v => `<div>${face(v)}<b>${T('sym.' + D.FACE[v])}</b><small>${v === 1 ? T('a.sym.skull') : T('sym.' + D.FACE[v] + '.r')}</small><small class="ec">${T('rule.echo.' + D.FACE[v])}</small></div>`).join('')}</div></section></div>
    <div class="btns one"><button class="btn go" data-o="close">${T('ui.close')}</button></div>`, 'rulesm');
  b.querySelector('[data-o="close"]').onclick = () => closeModal();
}
function openSettings() {
  const b = openModal(`<h3 class="mt">${T('set.t')}</h3><div class="setrow"><span>${T('set.snd')}</span><button class="btn sm" data-o="snd">${pref.snd ? T('set.on') : T('set.off')}</button></div>
    <div class="setrow"><span>${T('set.lang')}</span><span>${LANGS.map(l => `<button class="btn sm${l === LANG ? ' go' : ''}" data-l="${l}">${I.name(l)}</button>`).join('')}</span></div><p class="small">${T('set.langnote')}</p>
    <div class="btns one"><button class="btn" data-o="close">${T('ui.close')}</button></div>`, 'small');
  b.querySelector('[data-o="snd"]').onclick = () => { pref.snd = pref.snd ? 0 : 1; store(PREF, pref); closeModal(); openSettings(); };
  b.querySelectorAll('[data-l]').forEach(x => x.onclick = async () => { LANG = x.dataset.l; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} await I.load(LANG); applyLang(); closeModal(); openSettings(); if (S) drawAll(); });
  b.querySelector('[data-o="close"]').onclick = () => closeModal();
}

// ================= 画面の切り替え・保存 =================
function save() { if (S && !S.over) store(SAVE, S); }
function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }
function show(scr) { document.body.dataset.screen = scr; guard(); }
function showTitle() {
  show('title'); S = null;
  const has = !!load(SAVE, null);
  $('tMenu').innerHTML = `${has ? `<button class="btn go big" data-o="cont">${T('t.cont')}</button>` : ''}<button class="btn ${has ? '' : 'go '}big" data-o="new">${T('t.new')}</button>
    <div class="diffs">${['easy', 'normal', 'hard'].map(d => `<button class="chipb${pref.diff === d ? ' on' : ''}" data-d="${d}">${T('diff.' + d)}<small>${T('diff.' + d + '.r')}</small></button>`).join('')}</div>
    <button class="btn" data-o="rules">${T('t.rules')}</button>`;
  $('tRec').textContent = meta.runs ? T('t.rec', { runs: meta.runs, wins: meta.wins, best: meta.best }) : '';
  $('tGhost').textContent = meta.ghost ? T('t.ghost') : '';
  $('tMenu').querySelectorAll('[data-o]').forEach(x => x.onclick = () => { SND.unlock(); const o = x.dataset.o; if (o === 'new') startRun(); if (o === 'cont') { S = load(SAVE, null); if (S) enterPlay(); } if (o === 'rules') openRules(); });
  $('tMenu').querySelectorAll('[data-d]').forEach(x => x.onclick = () => { pref.diff = x.dataset.d; store(PREF, pref); showTitle(); });
}
async function startRun() {
  if (load(SAVE, null) && document.body.dataset.screen === 'title' && !(await confirmBox(T('q.newrun')))) return;
  const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  S = E.newRun(seed, pref.diff, meta.ghost); enterPlay(true);
}
async function enterPlay(fresh) {
  show('play'); sel = []; mode = null; plan = null; pen = null; printedKey = '';
  drawAll();
  if (fresh) { busy = true; const r = E.roll(S); await play(r); busy = false; save(); drawAll(); flash(T('e.start')); }
  if (S.pending) openPending();
}

// ---- 戻る（ヘッダーの ‹ ・ブラウザの戻る・端スワイプ） ----
let guarded = false, ignorePop = 0;
function guard() {
  const away = document.body.dataset.screen !== 'title' || modalStack.length > 0;
  if (away && !guarded) { try { history.pushState({ scrawl: 1 }, ''); guarded = true; } catch (e) {} }
  else if (!away && guarded) { guarded = false; ignorePop++; try { history.back(); } catch (e) { ignorePop = 0; } }
}
function goBack() {
  if (modalStack.length) { closeModal(); return; }
  if (pen || mode) { pen = null; mode = null; plan = null; sel = []; drawAll(); return; }
  if (document.body.dataset.screen === 'play') { save(); showTitle(); return; }
}
window.addEventListener('popstate', () => { if (ignorePop) { ignorePop--; return; } guarded = false; goBack(); guard(); });

function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = T(e.dataset.t));
  document.title = T('doc.title');
  if (document.body.dataset.screen === 'title') showTitle();
}
function bind() {
  $('bBack').onclick = () => { if (document.body.dataset.screen === 'title' && !modalStack.length) { location.href = '../'; return; } goBack(); guard(); };
  $('bRules').onclick = openRules; $('bOpt').onclick = openSettings;
  $('dice').onclick = e => { const d = e.target.closest('.die'); if (d) tapDie(+d.dataset.i); };
  $('acts').onclick = e => { const b = e.target.closest('.act'); if (b) tapAct(b.dataset.a); };
  $('skills').onclick = e => { const b = e.target.closest('.sk'); if (b) tapAct(b.dataset.a); };
  $('endT').onclick = endTurn; $('bBag').onclick = openBag;
  $('pens').onclick = e => { const p = e.target.closest('.pen'); if (!p) return; pen = pen === p.dataset.c ? null : p.dataset.c; sel = []; mode = null; plan = null; snd('pick'); drawAll(); };
  $('sheet').addEventListener('click', e => {
    const svg = $('sheet'); const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const m = svg.getScreenCTM(); if (!m) return; const p = pt.matrixTransform(m.inverse());
    const x = Math.floor((p.x - OX) / CS), y = Math.floor((p.y - OY) / CS); if (x < 0 || y < 0 || x > 9 || y > 11) return; tapCell(x, y);
  });
  $('modal').addEventListener('click', e => { if (e.target === $('modal') && !(S && S.pending)) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { goBack(); guard(); } });
  document.addEventListener('pointerdown', () => SND.unlock(), { once: true });
}
async function boot() {
  await I.load(LANG); bind(); applyLang();
  const sv = load(SAVE, null);
  if (sv && sv.v === 3) { showTitle(); } else showTitle();
}
window.ScrawlApp = { get S() { return S; }, set S(v) { S = v; }, drawAll, showTitle, startRun, enterPlay, tapDie, tapAct, tapCell, endTurn, goBack, get busy() { return busy; }, get modal() { return modalStack.length; }, closeModal, meta: () => meta };
boot();
})();

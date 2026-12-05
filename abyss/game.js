/* 鉛筆迷宮 v3 α1 — 画面と進行
   地図は1枚の SVG（印刷の層・折り返し・書き込み・駒と光）。変わったときだけ描き直す（待機中は描画しない）。 */
(function () {
'use strict';
const E = window.ScrawlEngine, D = window.ScrawlData, A = window.ScrawlArt, PR = window.ScrawlPrint, CD = window.ScrawlCards, AI = window.ScrawlAI, I = window.ScrawlI18n, SND = window.ScrawlSound;
const $ = id => document.getElementById(id);
const SAVE = 'scrawl-run-v3', META = 'scrawl-meta-v3', PREF = 'scrawl-pref-v3';
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
let LANG = (() => { const ok = l => ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'].includes(l); try { const l = localStorage.getItem('aicoding-lang'); if (ok(l)) return l; } catch (e) {} const n = (navigator.language || 'en').toLowerCase(); if (/^zh-(tw|hk|mo|hant)/.test(n)) return 'zh-TW'; const b = n.split('-')[0]; return ok(b) ? b : 'en'; })();
// PC（マウス）では「タップ」を「クリック」に言い換える（遊び方の付箋・ヒントだけ）。英語の 1 die
let _pcq = null;
const PCW = {
  ja: [[/タップ/g, 'クリック']], en: [[/\btap\b/g, 'click'], [/\bTap\b/g, 'Click']], ko: [[/탭/g, '클릭']],
  zh: [[/(^|[：，。、\s])点(?!击)/g, '$1点击']], 'zh-TW': [[/(^|[：，。、\s])點(?!擊)/g, '$1點擊']],
  es: [[/\bToca\b/g, 'Haz clic en'], [/\btoca\b/g, 'haz clic en']], fr: [[/\bTouchez\b/g, 'Cliquez sur'], [/\btouchez\b/g, 'cliquez sur']],
  pt: [[/\bToque\b/g, 'Clique em'], [/\btoque\b/g, 'clique em']], de: [[/\bTippe (?:auf )?/g, 'Klicke auf '], [/\btippe (?:auf )?/g, 'klicke auf ']],
  ru: [[/Коснитесь/g, 'Нажмите на'], [/коснитесь/g, 'нажмите на']], tr: [[/dokun/g, 'tıkla']], id: [[/\bKetuk\b/g, 'Klik'], [/\bketuk\b/g, 'klik']],
  hi: [[/को छुएँ/g, 'पर क्लिक करें'], [/छुएँ/g, 'क्लिक करें']], ar: [[/المس /g, 'انقر على ']],
};
function T(k, v) {
  let s = I.t(LANG, k, v);
  if (LANG === 'en' && v && v.n === 1) s = s.replace(/\bdice\b/, 'die');
  if (/^(h|tut|coach)\./.test(k) && PCW[LANG]) { _pcq = _pcq || matchMedia('(hover: hover) and (pointer: fine)'); if (_pcq.matches) PCW[LANG].forEach(([a, b]) => { s = s.replace(a, b); }); }
  return s;
}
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
function letter(x, y, t, c) { return `<path d="M${x - 7} ${y - 6}H${x + 5}L${x + 8} ${y}L${x + 5} ${y + 6}H${x - 7}Z" fill="${c}" stroke="#2a3a4a" stroke-width=".7"/><text x="${x - 1}" y="${y + 4.5}" font-size="13" text-anchor="middle" class="pf" font-weight="800" fill="#fff">${t}</text>`; }
function badge(x, y, n, c) { return `<circle cx="${x}" cy="${y}" r="7.6" fill="${c || '#f6efe0'}"/>${A.stroke(A.circ(x, y, 7.6), { w: 1, amp: .35, c: '#3a3028', seed: Math.round(x * 3 + y) })}<text x="${x}" y="${y + 4.5}" font-size="13" text-anchor="middle" class="pf" font-weight="800" fill="#2a1d14">${n}</text>`; }
const ICON_OF = { '^': 'spikes', c: 'chest', L: 'candle', S: 'skull', B: 'bones', A: 'altar', D: 'stairs', E: 'entry', h: 'herb', F: 'camp', k: 'key', $: 'coin', M: 'merchant', R: 'rack', G: 'armor', o: 'remains' };
function printed() {
  let txt = '';
  const R = PR.rng((S.seed ^ (S.floor * 977)) >>> 0), st = A.stroke;
  let s = `<rect x="${OX}" y="${OY}" width="${10 * CS}" height="${12 * CS}" fill="#fbf5e6"/>`;
  // 紙のしみ（水のしみ・手の跡）
  for (let i = 0; i < 4; i++) { const x = OX + R() * 10 * CS, y = OY + R() * 12 * CS, r = 18 + R() * 30; s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r * (.6 + R() * .5)).toFixed(0)}" fill="#d9c08a" opacity="${(.08 + R() * .08).toFixed(2)}" filter="url(#stain)"/>`; }
  // 方眼：定規で引いたが少し揺れる線
  let g = '';
  for (let i = 0; i <= 10; i++) g += st(`M${cx(i)} ${OY + 1}L${cx(i)} ${cy(12) - 1}`, { w: 1.7, amp: .45, c: '#d6c094', seed: 400 + i + S.floor * 50 });
  for (let j = 0; j <= 12; j++) g += st(`M${OX + 1} ${cy(j)}L${cx(10) - 1} ${cy(j)}`, { w: 1.7, amp: .45, c: '#d6c094', seed: 500 + j + S.floor * 50 });
  s += `<g opacity=".95">${g}</g>`;
  // 水路：水彩の淡い塗り＋ペンの波
  let wf = '', wl = '';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) if (S.cells[y][x].t === 'W') {
    wf += `<rect x="${cx(x) + 2}" y="${cy(y) + 2}" width="${CS - 4}" height="${CS - 4}" rx="3" fill="#a9d0e6" opacity=".55"/>`;
    for (let k = 0; k < 2; k++) { let d = `M${cx(x) + 4} ${cy(y) + 12 + k * 10}`; for (let i = 0; i < 4; i++) d += `Q${cx(x) + 7.5 + i * 6.5} ${cy(y) + 9 + k * 10} ${cx(x) + 11 + i * 6.5} ${cy(y) + 12 + k * 10}`; wl += st(d, { w: 1.4, amp: .35, c: '#2f7cb0', seed: x * 7 + y * 3 + k }); }
  }
  // 壁：インクの濃淡のある太い線と、端のにじみ
  let w = '';
  const wall = (x1, y1, x2, y2, sd) => { w += st(`M${x1} ${y1}L${x2} ${y2}`, { w: 5.2, amp: .6, c: '#6b4426', seed: sd }) + st(`M${x1} ${y1}L${x2} ${y2}`, { w: 1.6, amp: .5, c: '#b78a58', seed: sd + 1 }); w += `<circle cx="${x1}" cy="${y1}" r="2.8" fill="#4a2c16" opacity=".5"/><circle cx="${x2}" cy="${y2}" r="2.8" fill="#4a2c16" opacity=".5"/>`; };
  // 続いた壁は1本の線に
  const isH = (x, y) => S.hw[y][x] && y < 11 && !S.doors.some(d => d.d === 'H' && d.x === x && d.y === y);
  const isV = (x, y) => S.vw[y][x] && x < 9 && !S.doors.some(d => d.d === 'V' && d.x === x && d.y === y);
  for (let y = 0; y < 11; y++) for (let x = 0; x < 10; x++) if (isH(x, y) && !(x > 0 && isH(x - 1, y))) { let e = x; while (e + 1 < 10 && isH(e + 1, y)) e++; wall(cx(x), cy(y + 1), cx(e + 1), cy(y + 1), x * 13 + y * 7); }
  for (let x = 0; x < 9; x++) for (let y = 0; y < 12; y++) if (isV(x, y) && !(y > 0 && isV(x, y - 1))) { let e = y; while (e + 1 < 12 && isV(x, e + 1)) e++; wall(cx(x + 1), cy(y), cx(x + 1), cy(e + 1), x * 11 + y * 5 + 3); }
  w += st(`M${OX} ${OY}L${cx(10)} ${OY}L${cx(10)} ${cy(12)}L${OX} ${cy(12)}Z`, { w: 5.5, amp: .3, c: "#6b4426", seed: 9 }); // 外枠は揺れを小さく（2本目の細い線が列の文字の間にはみ出さない）
  // 扉
  let dr = '';
  S.doors.forEach((d, i) => {
    const rr = d.d === 'V' ? [cx(d.x + 1) - 4, cy(d.y) + 4, 8, CS - 8] : [cx(d.x) + 4, cy(d.y + 1) - 4, CS - 8, 8];
    const p = `M${rr[0]} ${rr[1]}L${rr[0] + rr[2]} ${rr[1]}L${rr[0] + rr[2]} ${rr[1] + rr[3]}L${rr[0]} ${rr[1] + rr[3]}Z`;
    dr += `<path d="${p}" fill="${d.open ? '#d0a878' : '#8c5c2c'}"/>` + st(p, { w: 1.2, amp: .4, c: '#3a2010', seed: 70 + i });
    if (d.lock) txt += d.d === 'V' ? letter(cx(d.x + 1) + 1, cy(d.y) - 1, 'B', '#a8574f') : letter(cx(d.x) + CS / 2, cy(d.y + 1) + 11, 'B', '#a8574f');
  });
  // 記号：塗り（水彩）と線（インク）をまとめて別のフィルターに
  let fills = '', lines = '', extra = '';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) {
    const c = S.cells[y][x], X = cx(x) + 5, Y = cy(y) + 5, sd = (S.seed % 9973) + x * 101 + y * 37 + S.floor * 7;
    if (c.t === '?') {
      extra += `<rect x="${cx(x) + 3}" y="${cy(y) + 3}" width="${CS - 6}" height="${CS - 6}" rx="4" fill="url(#silverp)" filter="url(#wcp)"/>` + st(`M${cx(x) + 3} ${cy(y) + 3}L${cx(x + 1) - 3} ${cy(y) + 3}L${cx(x + 1) - 3} ${cy(y + 1) - 3}L${cx(x) + 3} ${cy(y + 1) - 3}Z`, { w: 1, amp: .5, c: '#5e6268', seed: sd });
      if (S.secs[E.secOf(x, y)].open) txt += `<text x="${cx(x) + CS / 2}" y="${cy(y) + 22}" font-size="15" text-anchor="middle" class="hf" fill="#5e6268">?</text>`; continue;
    }
    let k = null, arg;
    if (c.rev === 'trap') k = 'spikes';
    else if (c.t === 'p') { k = 'potion'; arg = c.used ? c.pot : 'none'; }
    else k = ICON_OF[c.t];
    if (!k) continue;
    const p = PR.parts(k, X, Y, 24, arg, sd); fills += p.fill; lines += p.line;
    if (c.t === 'k') txt += letter(X + 20, Y + 3, 'B', '#a8574f');
    if (c.t === 'o') extra += `<circle cx="${X + 12}" cy="${Y + 12}" r="16" fill="#7ac8ff" opacity=".2"/>`;
  }
  s += `<g filter="url(#wcp)">${wf}</g><g filter="url(#inkf)">${wl}</g>`;
  s += `<g filter="url(#wallf)">${w}</g>${dr}`;
  s += `<g filter="url(#wcp)">${fills}</g><g filter="url(#inkf)">${lines}</g>${extra}`;
  // 座標
  // 外枠の上辺は、はみ出した細い線（列の文字の間に見えた短い線）ごと、上から1本のインクの線で引き直す
  let lab = `<path d="M${OX - 1} ${OY}H${cx(10) + 1}" stroke="#6b4426" stroke-width="6.6" stroke-linecap="round" opacity=".96"/>`; 'ABCDEFGHIJ'.split('').forEach((t, i) => lab += `<text x="${cx(i) + CS / 2}" y="${OY - 3.5}" font-size="13" text-anchor="middle">${t}</text>`);
  // 行番号：余白の枠線に重ならないよう、数字の下だけ紙の色で抜く（刷り込んだ見出しのように）
  for (let r = 0; r < 12; r++) { const t = String(12 - r), two = t.length > 1, w = two ? 13.5 : 8.5, xc = two ? OX - 10.5 : OX - 9.5, y0 = cy(r) + CS / 2; lab += `<rect x="${xc - w / 2 - 1}" y="${y0 - 8}" width="${w + 2}" height="15" rx="2" fill="#f2e5c6"/><text x="${xc}" y="${y0 + 4.5}" font-size="13" text-anchor="middle">${t}</text>`; }
  txt += `<g class="pf" font-weight="700" fill="#7a5a3a">${lab}</g>`;
  s += `<path d="M${cx(5)} ${OY}V${cy(12)}M${OX} ${cy(6)}H${cx(10)}" stroke="#c9a77a" stroke-width=".8" stroke-dasharray="2 3"/>`;
  // 折り目（紙を4つ折りにした跡）
  s += `<path d="M${SW / 2 - .6} 6V${SH - 6}" stroke="#fff" stroke-width="1.2" opacity=".35"/><path d="M${SW / 2 + .6} 6V${SH - 6}" stroke="#8a6a3a" stroke-width=".8" opacity=".18"/>`;
  return { s, txt };
}
// 印刷の層は1枚の画像にして、変わったときだけ作り直す（フィルターの再計算を毎回しない＝電池のため）
let printedURL = '';
function printedImage(content) {
  const defs = ['wcp', 'inkf', 'wallf', 'stain', 'papr'].map(id => { const f = document.getElementById(id); return f ? f.outerHTML : ''; }).join('') + (document.getElementById('silverp') || {}).outerHTML + (document.getElementById('sheetg') || {}).outerHTML + (document.getElementById('warm') || {}).outerHTML;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" width="${SW * 3}" height="${SH * 3}"><defs>${defs}</defs><rect x="0" y="0" width="${SW}" height="${SH}" rx="6" fill="url(#sheetg)"/><rect x="0" y="0" width="${SW}" height="${SH}" rx="6" filter="url(#papr)"/><rect x="4" y="4" width="${SW - 8}" height="${SH - 8}" rx="4" fill="none" stroke="#7a5230" stroke-width="2.4"/><rect x="8" y="8" width="${SW - 16}" height="${SH - 16}" rx="3" fill="none" stroke="#b5875a" stroke-width=".8"/>${content}</svg>`;
  if (printedURL) URL.revokeObjectURL(printedURL);
  printedURL = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  return printedURL;
}
const SEC_THEME = { s1: ['entry', 'entry'], s2: ['entry', 'entry'], m1: ['crypt', 'skull'], m2: ['water', 'wave'], m3: ['market', 'merchant'], m4: ['armory', 'rack'], t1: ['stairs', 'stairs'], t2: ['stairs', 'stairs'], b1: ['lair', 'altar'], b2: ['lair', 'altar'] };
function folded(i) {
  const qx = i % 2, qy = i >> 1, x = cx(qx * 5), y = cy(qy * 6), W = 5 * CS, H = 6 * CS, sec = S.secs[i], th = SEC_THEME[sec.id] || ['entry', 'stairs'];
  let s = `<g class="fold" data-s="${i}"><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#cbb48a"/><path d="M${x + W - 46} ${y + H}L${x + W} ${y + H - 46}V${y + H}Z" fill="#7a5a3a" opacity=".35"/><path d="M${x} ${y}H${x + W}V${y + H - 46}L${x + W - 46} ${y + H}H${x}Z" fill="#e6d6b4"/>`;
  s += `<path d="M${x} ${y}H${x + W}V${y + H - 46}L${x + W - 46} ${y + H}H${x}Z" filter="url(#papr)" opacity=".9"/>`;
  // 裏から透けて見える表の印刷（左右反転・薄く）＝区画ごとに違う
  let ghost = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
    const cell = S.cells[qy * 6 + r][qx * 5 + c], k = cell.t === 'p' ? 'potion' : ICON_OF[cell.t]; if (!k) continue;
    const X = x + (4 - c) * CS + 5, Y = y + r * CS + 5; ghost += PR.parts(k, X, Y, 24, 'none', (qx * 5 + c) * 31 + r).fill;
  }
  s += `<g opacity=".16" transform="translate(${2 * x + W} 0) scale(-1 1)" filter="url(#wcp)">${ghost}</g>`;
  // 手描きの飾り枠
  s += A.stroke(`M${x + 8} ${y + 8}L${x + W - 8} ${y + 8}L${x + W - 8} ${y + H - 50}L${x + W - 50} ${y + H - 8}L${x + 8} ${y + H - 8}Z`, { w: 1.1, amp: .6, c: '#a2845a', seed: 300 + i });
  s += A.stroke(`M${x + 13} ${y + 13}L${x + W - 13} ${y + 13}L${x + W - 13} ${y + H - 54}L${x + W - 54} ${y + H - 13}L${x + 13} ${y + H - 13}Z`, { w: .6, amp: .5, c: '#a2845a', seed: 310 + i });
  [[x + 13, y + 13], [x + W - 13, y + 13], [x + 13, y + H - 13]].forEach(([px, py], k) => s += `<path d="M${px - 4} ${py}L${px} ${py - 4}L${px + 4} ${py}L${px} ${py + 4}Z" fill="#a2845a"/>`);
  // 主題の版画（区画の種類ごと）
  const mx = x + W / 2 - 4, my = y + H / 2 - 30;
  s += A.stroke(A.circ(mx, my, 34), { w: 1.2, amp: .6, c: '#8a6a3a', seed: 320 + i }) + A.stroke(A.circ(mx, my, 28), { w: .6, amp: .5, c: '#8a6a3a', seed: 330 + i });
  for (let k = 0; k < 16; k++) { const an = k * Math.PI / 8, r1 = 34, r2 = k % 2 ? 38 : 42; s += `<path d="M${(mx + Math.cos(an) * r1).toFixed(1)} ${(my + Math.sin(an) * r1).toFixed(1)}L${(mx + Math.cos(an) * r2).toFixed(1)} ${(my + Math.sin(an) * r2).toFixed(1)}" stroke="#8a6a3a" stroke-width="1"/>`; }
  if (th[1] === 'wave') { let d = ''; for (let k = 0; k < 3; k++) { d += `M${mx - 20} ${my - 8 + k * 9}`; for (let q = 0; q < 4; q++) d += `q5 -5 10 0`; } s += A.stroke(d, { w: 2, amp: .4, c: '#2f7cb0', seed: 740 + i }); }
  else s += `<g opacity=".85">${PR.sym(th[1], mx - 22, my - 22, 44, 'none', 700 + i)}</g>`;
  const t1 = T('sec.' + th[0]), t2 = T('m.unfold');
  // 題と説明は、右下のめくれにかからない幅（W−64）に収める
  s += `<text x="${mx}" y="${my + 62}" class="pf" font-weight="800" font-size="${fitText(t1, W - 24, 15, 13.2)}" fill="#6a4a2a" text-anchor="middle">${t1}</text>`;
  wrap2(t2, W - 34, 13).forEach((ln, k) => s += `<text x="${mx}" y="${my + 82 + k * 18.5}" class="pf" font-size="${fitText(ln, W - 34, 13, 13)}" fill="#8a6a3a" text-anchor="middle">${ln}</text>`);
  s += `<path d="M${x + W} ${y + H - 46}L${x + W - 46} ${y + H}Q${x + W - 34} ${y + H - 30} ${x + W - 14} ${y + H - 22}Z" fill="#f7efdd" stroke="#b49a6c" stroke-width=".8"/></g>`;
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
    if (m.k === 'o') { s += A.stroke(A.ell(x, y, 15, 14), { w: 1.5, amp: 1.2, c, seed: i * 13 + 5 }); if (m.n) s += `<text x="${x + 13}" y="${y - 6}" font-size="13" class="hf" fill="${c}">${m.n}</text>`; }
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
// 文字幅を測って並べる（14言語で重ならないように）
const _mc = document.createElement('canvas').getContext('2d');
function tw(t, px, w, fam) { _mc.font = `${w || 800} ${px}px ${fam || "'Shippori Mincho B1','Zen Kaku Gothic New',sans-serif"}`; return _mc.measureText(String(t)).width * 1.06; }
function fitText(t, max, px, min) { let p = px; while (p > (min || 12) && tw(t, p) > max) p -= .5; return p; }
function topRows() {
  const ico = (k, x, y, c) => `<g transform="translate(${x} ${y}) scale(.62)">${A.icon(k, { c }).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/var\(--graphite\)/g, c)}</g>`;
  const L = 14, R = SW - 14, FS = 13;
  const lab = Math.max(tw(T('m.torch'), FS), tw(T('m.hp'), FS)) + 18;
  let s = `<g class="pf" font-weight="800" font-size="${FS}" fill="#5a3a1a">`;
  // 1行目：松明（尽きかけたら赤）＋右端に階
  const fl = T('m.floor', { n: S.floor }), fw = tw(fl, 13) + 8;
  s += `<text x="${L}" y="20" fill="${S.torch <= 3 ? '#b02a20' : '#5a3a1a'}">${T('m.torch')}</text>${ico('torch', L + lab - 17, 8, '#a0522d')}`;
  const tStep = Math.min(14.6, (R - fw - (L + lab + 2)) / S.torchMax);
  s += `<g id="torchRow">${boxes(L + lab + 2, 9, S.torchMax, S.torchMax - S.torch, { every: 6, w: tStep - 2.4, gap: 2.4, seed: 3 })}</g>`;
  // 松明が尽きたら、塗り終えた欄の上に赤い札で「影が来る！」（欄の幅に収める）
  if (S.torch <= 0) { const bx = L + lab + 2, bw = tStep * S.torchMax, fsD = fitText(T('m.dark'), bw - 10, 13), dw = Math.min(bw, tw(T('m.dark'), fsD) + 12); s += `<rect x="${(bx + bw / 2 - dw / 2).toFixed(1)}" y="6" width="${dw.toFixed(1)}" height="18" rx="4" fill="#b02a20"/><text x="${(bx + bw / 2).toFixed(1)}" y="20" text-anchor="middle" font-size="${fsD}" fill="#fff4e0">${T('m.dark')}</text>`; }
  s += `<text x="${R}" y="20" text-anchor="end" font-size="13">${fl}</text>`;
  // 2行目：体力
  s += `<text x="${L}" y="38.5">${T('m.hp')}</text>${ico('heart', L + lab - 17, 26.5, '#b03b2a')}`;
  const hStep = Math.min(11, (R - (L + lab + 2)) / S.hpMax);
  s += boxes(L + lab + 2, 28.5, S.hpMax, S.hpMax - S.hp, { x: 1, w: hStep - 1.8, gap: 1.8, every: 5, seed: 9 });
  // 3行目：食料（文字）＋ 銀貨・武器・鎧・鍵（絵と数字。言語に関わらず同じ幅）
  s += `<text x="${L}" y="57">${T('m.food')}</text>`;
  const fx = L + tw(T('m.food'), FS) + 5;
  s += boxes(fx, 46, S.foodMax, S.foodMax - S.food, { w: 10, gap: 2.2, seed: 5 });
  const stats = [['coin', S.silver, '#b8862a'], ['sword', '+' + E.wpn(S), '#6a6a72'], ['shield', '+' + E.arm(S), '#3a6a9a'], ['key', S.key ? 'B' : '—', '#c18a2a']];
  const x0 = fx + S.foodMax * 12.2 + 10, cw = (R - x0) / stats.length;
  stats.forEach(([ic, v, col], i) => { const x = x0 + i * cw; s += ico(ic, x, 43, col) + `<text x="${(x + 19).toFixed(1)}" y="57" class="hf" font-size="15" fill="#2c2a28" font-weight="600">${v}</text>`; });
  return s + '</g>';
}
// 長い文を2行に分ける（空白があれば空白で、なければ半分で）
function wrap2(t, max, px) {
  if (tw(t, px) <= max) return [t];
  const sp = t.split(' '); if (sp.length > 1) { let best = null; for (let i = 1; i < sp.length; i++) { const a = sp.slice(0, i).join(' '), b = sp.slice(i).join(' '); const m = Math.max(tw(a, px), tw(b, px)); if (!best || m < best[2]) best = [a, b, m]; } return [best[0], best[1]]; }
  const ch = [...t], h = Math.ceil(ch.length / 2); return [ch.slice(0, h).join(''), ch.slice(h).join('')];
}
function memoRow() {
  const FS = 13, lw = tw(T('m.memo'), FS) + 8;
  let s = `<text x="14" y="${SH - 13}" class="pf" font-weight="800" font-size="${FS}" fill="#5a3a1a">${T('m.memo')}</text><path d="M${14 + lw} ${SH - 11}H${SW - 14}" stroke="#c9a77a" stroke-width=".8"/>`;
  const step = (SW - 14 - (14 + lw)) / 4;
  D.POT_COLORS.forEach((c, i) => {
    const x = 14 + lw + 6 + i * step; s += `<circle cx="${x}" cy="${SH - 17}" r="5" fill="${PR.POTC[c]}"/>`;
    const k = S.potKnown[c]; const pr = S.priceSeen && S.priceSeen[c];
    const txt = k ? T('pot.' + k) : pr ? T('m.price', { n: pr }) : '';
    if (txt) s += `<text x="${x + 9}" y="${SH - 12}" font-size="${fitText(txt, step - 14, 13)}" class="hf" fill="#2c2a28">${txt}</text>`;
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
  if (S.shadow) { const [x, y] = mid(S.shadow.x, S.shadow.y); s += `<g class="shadow"><circle cx="${x}" cy="${y}" r="15" fill="#1a1020" opacity=".55"/><circle cx="${x}" cy="${y - 8}" r="4.2" fill="#08060c"/><path d="M${x - 8} ${y + 11}Q${x - 9} ${y - 3} ${x} ${y - 3.5}Q${x + 9} ${y - 3} ${x + 8} ${y + 11}L${x + 4.5} ${y + 7.5}L${x} ${y + 11.5}L${x - 4.5} ${y + 7.5}Z" fill="#08060c"/></g>`; }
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
  const pk = JSON.stringify([S.cells, S.doors.map(d => d.open), S.secs.map(q => q.open), LANG]);
  if (pk !== printedKey) { printedKey = pk; const p = printed(); printedCache = { url: printedImage(p.s), txt: p.txt }; }
  let s = `<image href="${printedCache.url}" x="0" y="0" width="${SW}" height="${SH}" preserveAspectRatio="none"/>`;
  s += `<g filter="url(#print)">${topRows()}</g>${printedCache.txt}`;
  S.secs.forEach((sec, i) => { if (!sec.open) s += folded(i); });
  s += `<g id="inkL">${ink()}</g>`;
  s += `<g filter="url(#print)">${memoRow()}</g>`;
  s += `<g id="fxL">${lightSVG()}${hintsSVG()}${foesSVG()}${pawnSVG(S.x, S.y)}</g>`;
  s += `<rect id="hit" x="${OX}" y="${OY}" width="${10 * CS}" height="${12 * CS}" fill="transparent"/>`;
  $('sheet').innerHTML = s;
}
// ---- 選んだダイスで盤上の何ができるか（対象 → 行動の候補） ----
function targets() {
  const T0 = { cells: {}, self: [] }; if (!S || !sel.length || S.over || S.pending) return T0;
  const add = (x, y, o) => { const k = E.key(x, y); (T0.cells[k] = T0.cells[k] || []).push(o); };
  if (sel.length === 2) { const o = E.options(S, sel); if (o.sweep) E.adjFoes(S).forEach(f => add(f.x, f.y, { a: 'sweep', n: 3 + (sel.includes(3) ? 1 : 0) + E.wpn(S) })); return T0; }
  const i = sel[0], v = S.dice[i].v, o = E.options(S, [i]), col = i === 3 ? 1 : 0;
  if (o.move) { const R = E.reach(S, v); for (const k in R) { const [x, y] = k.split(',').map(Number); add(x, y, { a: 'move' }); } }
  E.adjFoes(S).forEach(f => {
    const g = D.FOES[f.kind].guard;
    if (o.fight && v >= g) add(f.x, f.y, { a: 'fight', tid: f.id, n: (v === 6 ? 4 : 2) + E.wpn(S) });
    if (o.bash) add(f.x, f.y, { a: 'bash', tid: f.id, n: 3 + col + E.wpn(S) });
    if (o.sym === 'sword') add(f.x, f.y, { a: 'sym', tid: f.id, sym: 'sword', n: 2 + E.wpn(S) });
  });
  if (v >= 4) E.adjScratch(S).forEach(([x, y]) => add(x, y, { a: 'search' }));
  if (o.sym && o.sym !== 'sword') { const ec = E.echoCells(S, o.sym); ec.forEach(([x, y]) => add(x, y, { a: 'sym', sym: o.sym, echo: 1 })); }
  if (o.breach) { const d = E.adjLocked(S); const nx = d.d === 'V' ? (S.x === d.x ? d.x + 1 : d.x) : d.x, ny = d.d === 'H' ? (S.y === d.y ? d.y + 1 : d.y) : d.y; add(nx, ny, { a: 'breach' }); }
  // 自分のマス（対象のない行動）
  T0.self.push({ a: 'guard', n: Math.max(1, v >> 1) });
  if (o.sentinel) T0.self.push({ a: 'sentinel' });
  if (o.sym && o.sym !== 'sword') T0.self.push({ a: 'sym', sym: o.sym, echo: E.echoCells(S, o.sym).length > 0 });
  if (v === 1) T0.self.push({ a: 'search' });
  return T0;
}
function optLabel(o) {
  if (o.a === 'move') return T('o.move');
  if (o.a === 'fight') return T('o.fight', { n: o.n });
  if (o.a === 'bash') return T('o.bash', { n: o.n });
  if (o.a === 'sweep') return T('o.sweep', { n: o.n });
  if (o.a === 'sym') return T('sym.' + o.sym) + (o.echo ? ' ★' + T('a.sym.echo') : (o.n ? ' ' + o.n : ''));
  if (o.a === 'search') return T('o.search');
  if (o.a === 'guard') return T('o.guard', { n: o.n });
  if (o.a === 'sentinel') return T('s.sentinel');
  if (o.a === 'breach') return T('s.breach');
  return o.a;
}
function hintsSVG() {
  let s = '';
  const tg = targets();
  for (const k in tg.cells) {
    const [x, y] = k.split(',').map(Number), [a, b] = mid(x, y), ops = tg.cells[k];
    const foe = ops.find(o => o.tid || o.a === 'sweep'), sr = ops.find(o => o.a === 'search'), ec = ops.find(o => o.echo), br = ops.find(o => o.a === 'breach');
    if (foe) { s += `<circle cx="${a}" cy="${b}" r="17" fill="#c0392b" opacity=".16"/><circle cx="${a}" cy="${b}" r="17" fill="none" stroke="#c0392b" stroke-width="2.2"/><text x="${a + 12}" y="${b + 16}" font-size="13" class="hf" fill="#c0392b">−${Math.max(...ops.filter(o => o.n).map(o => o.n))}</text>`; }
    else if (sr || br) s += `<rect x="${cx(x) + 2}" y="${cy(y) + 2}" width="${CS - 4}" height="${CS - 4}" rx="5" fill="none" stroke="#3a6aa0" stroke-width="2.2" stroke-dasharray="4 3"/>`;
    else if (ec) s += `<circle cx="${a}" cy="${b}" r="16" fill="#ffd27a" opacity=".25"/><circle cx="${a}" cy="${b}" r="16" fill="none" stroke="#d89a14" stroke-width="2.4"/>`;
    else s += `<rect x="${cx(x) + 3}" y="${cy(y) + 3}" width="${CS - 6}" height="${CS - 6}" rx="5" fill="#ffe7a8" opacity=".55"/><circle cx="${a}" cy="${b}" r="3.2" fill="#2c2a28" opacity=".35"/>`;
  }
  if (tg.self.length) { const [a, b] = mid(S.x, S.y); s += `<circle cx="${a}" cy="${b}" r="16" fill="none" stroke="#2c2a28" stroke-width="1.6" stroke-dasharray="3 3" opacity=".7"/>`; }
  if (hoverCell && tg.cells[E.key(...hoverCell)] && tg.cells[E.key(...hoverCell)].some(o => o.a === 'move')) {
    const R = E.reach(S, S.dice[sel[0]].v), path = E.pathTo(R, hoverCell[0], hoverCell[1]); let d = `M${mid(S.x, S.y).join(' ')}`; path.forEach(p => d += `L${mid(...p).join(' ')}`);
    s += `<path d="${d}" fill="none" stroke="#2c2a28" stroke-width="1.8" stroke-dasharray="2 4" stroke-linecap="round" opacity=".85"/>`;
    path.forEach((p, i) => { const [x, y] = mid(...p); s += `<circle cx="${x}" cy="${y}" r="8.5" fill="#fff6dd" stroke="#2c2a28" stroke-width="1"/><text x="${x}" y="${y + 4.3}" font-size="12" text-anchor="middle" class="hf">${i + 1}</text>`; });
  }
  // 呼応できる印（ダイスを選んでいないときは出さない）
  return s;
}
let hoverCell = null;
const SYMC = CD.SCOL;
function dieHTML(d, i) {
  const pip = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]] };
  const f = D.FACE[d.v], echo = !d.used && f !== 'skull' && E.echoCells(S, f).length;
  return `<button class="die${i === 3 ? ' c' : ''}${d.used ? ' used' : ''}${sel.includes(i) ? ' sel' : ''}${echo ? ' echo' : ''}" data-i="${i}" type="button" aria-label="${d.v} ${T('sym.' + f)}"><span class="pips">${pip[d.v].map(p => `<b style="left:${p[0] * .72}%;top:${p[1] * .72}%"></b>`).join('')}</span><svg class="dsym" viewBox="0 0 24 24" style="color:${i === 3 ? '#f6ecd8' : SYMC[f]}">${CD.SYM[f]}</svg></button>`;
}
function drawTray() {
  if (!S) return;
  $('dice').innerHTML = S.dice.map(dieHTML).join('');
  const tg = targets();
  // 盤に対象のない行動だけをボタンに（構える・紋章・番兵）
  $('acts').innerHTML = sel.length ? tg.self.map((o, k) => `<button class="chipa${o.echo ? ' gold' : ''}" data-k="${k}" type="button">${optLabel(o)}</button>`).join('') + `<button class="chipa x" data-k="x" type="button">${T('ui.cancel')}</button>` : '';
  $('skills').innerHTML = '';
  const left = S.dice.filter(d => !d.used).length;
  $('endT').innerHTML = `${T('ui.end')} <small>${T(left === 1 ? 'ui.left1' : 'ui.left', { n: left })}</small>`;
  $('endT').classList.toggle('go', left === 0);
  $('pens').querySelectorAll('.pn').forEach(p => p.classList.toggle('on', p.dataset.c === pen));
  $('hint').textContent = trayHint();
}
function trayHint() {
  if (S.over) return '';
  if (pen) return T('h.pn');
  if (sel.length === 2) return T('h.two');
  if (sel.length === 1) return T('h.tap');
  if (S.dice.every(d => d.used)) return T('h.end');
  return T('h.die');
}
// ---- 画面の大きさに合わせる：スマホは紙の下を空けない、PC は帯を地図の幅に・ダイスと文字をマスに比例 ----
const PCQ = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)');
function fitLayout() {
  const box = $('sheetBox'), tray = $('tray'); if (!box || document.body.dataset.screen !== 'play') return;
  const root = document.documentElement;
  if (PCQ.matches) {
    box.style.flex = ''; box.style.height = '';
    // 地図の高さ H と右の欄の幅 360×H/900 が横に収まるように H を決める（欄の文字・ダイスも H に比例）
    const full = box.getBoundingClientRect().height, Hfit = (innerWidth - 32 - 24) / (SW / SH + 360 / 900);
    if (full > Hfit && Hfit > 900) box.style.height = Math.floor(Hfit) + 'px';
    const r = $('sheet').getBoundingClientRect();
    root.style.setProperty('--sheeth', Math.round(r.height) + 'px'); root.style.setProperty('--s', Math.max(1, Math.min(2.2, r.height / 900)).toFixed(3));
  } else {
    root.style.removeProperty('--bandw'); root.style.setProperty('--s', '1');
    box.style.flex = ''; box.style.height = ''; tray.style.flex = 'none';
    const avail = innerHeight - 44 - tray.offsetHeight, wNat = box.clientWidth - 10, hNat = wNat * SH / SW + 10;
    tray.classList.remove('roomy');
    if (hNat < avail) { box.style.flex = 'none'; box.style.height = hNat + 'px'; tray.style.flex = '1'; if (avail - hNat > 60) tray.classList.add('roomy'); }
  }
}
addEventListener('resize', () => { if (S) fitLayout(); });
// PC の右の欄：近くの敵の小さなカード（タップでカード）と持ち物の薬。記録はその下に続く
function drawSide() {
  const el = $('side'); if (!el || !S || !PCQ.matches) { if (el) el.innerHTML = ''; return; }
  const fz = Math.round(20 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1));
  const near = S.foes.filter(f => f.hp > 0 && S.secs[E.secOf(f.x, f.y)].open && S.seen[E.key(f.x, f.y)]).map(f => [f, Math.abs(f.x - S.x) + Math.abs(f.y - S.y)]).sort((a, b) => a[1] - b[1]).slice(0, innerHeight < 1100 ? 2 : 3);
  const foes = near.map(([f]) => { const fd = D.FOES[f.kind], hm = f.hpMax || fd.hp;
    return f.known ? `<button class="sfoe" data-f="${f.id}" type="button"><b>${T('foe.' + f.kind)}<i>Lv${fd.lv}</i></b><span>♥ ${f.hp}/${hm} ・ ${T('c.guard', { n: fd.guard })}${f.awake ? '' : ' ・ zZ'}</span><span class="sat">${[1, 3, 5].map((v, i) => CD.face(v, fz) + CD.face(v + 1, fz) + ' −' + (fd.atk[i] + ((D.DIFF[S.diff] || {}).dmg || 0))).join('　')}</span></button>`
      : `<div class="sfoe unk"><b>? <i>Lv${f.lv}</i></b><span>${T('side.unk')}</span></div>`; }).join('') || `<p class="dim">${T('side.none')}</p>`;
  const pots = S.potions.map(c => `<span class="spot"><i style="background:${PR.POTC[c]}"></i>${S.potKnown[c] ? T('pot.' + S.potKnown[c]) : T('pot.unknown')}</span>`).join('') || `<span class="dim">${T('inv.nopot')}</span>`;
  // この階の目安：鍵・行商人・階段・区画と「早く広く」（25手番以内に地図の6割）
  const ft = S.turn - (S.floorT0 || 0), ex = Math.round(E.explored(S) * 100), has = t => { let f = 0; for (const row of S.cells) for (const c of row) if (c.t === t) f = 1; return f; };
  const stairsSeen = (() => { for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) if ('DX'.includes(S.cells[y][x].t) && S.secs[E.secOf(x, y)].open) return 1; return S.boss ? 1 : 0; })();
  const chk = (ok, t) => `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : '·'}</i>${t}</li>`;
  const tl = S.torch > 0 ? T('side.torch', { n: S.torch }) : T('m.dark');
  const goal = `<ul class="sgoal"><li class="${S.torch > 3 ? 'ok' : ''}"><i>☼</i>${tl}</li>${chk(S.key, T('side.key'))}${chk(stairsSeen, T('side.stairs'))}${chk(S.secs.every(q => q.open), T('side.secs', { n: S.secs.filter(q => q.open).length }))}${chk(ft <= D.RULE.effTurns && ex >= D.RULE.effExplore * 100, T('side.eff', { t: Math.max(0, D.RULE.effTurns - ft), p: ex, q: Math.round(D.RULE.effExplore * 100), b: E.effBonus(S, E.explored(S)) + '/' + D.RULE.effBonus }))}</ul>`;
  el.innerHTML = `<h5>${T('side.floor', { n: S.floor })}</h5>${goal}<h5>${T('side.foes')}</h5>${foes}<h5>${T('ui.bag')}</h5><div class="spots">${pots}</div><h5>${T('ui.log')}</h5>`;
  el.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { const f = S.foes.find(f => f.id === +x.dataset.f); if (f && !busy && !S.pending) showFoe(f, 0); });
}
function drawAll() { drawSheet(); drawTray(); fitLayout(); drawSide(); if (tut && tut.place) requestAnimationFrame(tut.place); }

// ================= 操作 =================
function tapDie(i) {
  if (busy || !S || S.over || S.pending) return;
  if (tut && !tut.die(i)) { tutDeny(); return; }
  const d = S.dice[i]; if (!d || d.used) { snd('deny'); return; }
  pen = null; closePop();
  if (sel.includes(i)) sel = sel.filter(x => x !== i);
  else if (sel.length === 1 && E.options(S, [sel[0], i]).sweep) sel = [sel[0], i];
  else sel = [i];
  snd('pick'); drawAll();
}
function tapAct(k) { // 補助のボタン（自分のマスの行動）
  if (tut && k !== 'x' && !tut.act) { tutDeny(); return; }
  if (k === 'x') { sel = []; closePop(); drawAll(); return; }
  const o = targets().self[+k]; if (o) runOpt(o);
}
function runOpt(o, x, y) {
  closePop();
  const a = { a: o.a, dice: sel.slice() }; if (o.tid) a.tid = o.tid; if (o.a === 'move') { a.x = x; a.y = y; }
  doAct(a);
}
function tapCell(x, y, ev) {
  if (!S || busy) return;
  if (tut && sel.length && !tut.cell(x, y)) { tutDeny(); return; }
  if (pen) { S.memo.push({ x, y, c: pen }); snd('tick'); save(); drawSheet(); return; }
  if (!sel.length) { const f = E.foeAt(S, x, y); if (f && f.known) showFoe(f); return; }
  const tg = targets(), k = E.key(x, y);
  let ops = tg.cells[k] || [];
  if (x === S.x && y === S.y) ops = tg.self;
  if (!ops.length) { sel = []; hoverCell = null; drawAll(); return; }
  if (ops.length === 1) { runOpt(ops[0], x, y); return; }
  openPop(ops, x, y);
}
// 候補が複数あるときの小さなメニュー（マスのそば）
function openPop(ops, x, y) {
  closePop();
  const r = cellRect([x, y]); if (!r) return;
  const el = document.createElement('div'); el.className = 'pop'; el.id = 'pop';
  el.innerHTML = ops.map((o, i) => `<button type="button" data-i="${i}">${optLabel(o)}</button>`).join('');
  document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight, gap = 6;
  // マスの右か左に、縦はマスの中心にそろえる（対象を隠さない）
  let left = r.right + gap; if (left + w > innerWidth - 6) left = r.left - gap - w; left = Math.max(6, left);
  let top = r.top + r.height / 2 - h / 2; top = Math.max(50, Math.min(innerHeight - h - 6, top));
  el.style.left = left + 'px'; el.style.top = top + 'px';
  el.onclick = e => { const b = e.target.closest('button'); if (b) runOpt(ops[+b.dataset.i], x, y); };
  if (tut && tut.place) requestAnimationFrame(tut.place); // 付箋がメニューを隠さないよう置き直す
}
function closePop() { const p = $('pop'); if (p) p.remove(); }
async function doAct(a) {
  busy = true; closePop(); hoverCell = null; const ev = E.act(S, a); sel = []; mode = null; plan = null;
  await play(ev); busy = false; save(); drawAll(); await afterEvents();
}
async function endTurn() {
  if (busy || !S || S.over || S.pending) return;
  if (tut && !tut.end) { tutDeny(); return; }
  const left = S.dice.filter(d => !d.used).length;
  if (left && !tut && !S.used.move && !(await confirmBox(T(left === 1 ? 'q.endleft1' : 'q.endleft', { n: left })))) return;
  busy = true; sel = []; mode = null; plan = null;
  const ev = E.endTurn(S); await play(ev);
  if (!S.over) { const r = E.roll(S); if (tut && tut.onRoll) tut.onRoll(); await play(r); }
  busy = false; save(); drawAll(); await afterEvents();
}
async function afterEvents() {
  if (!S) return;
  if (tut) tutNext();
  if (S.over) { await sleep(400); return showResult(); }
  if (S.pending) return openPending();
}

// ---- 出来事の演出 ----
const sleep = ms => new Promise(r => setTimeout(r, ms));
let toastT = 0;
function flash(msg, cls) { logMsg(msg); const t = $('toast'); const sv = $('sheet') && $('sheet').getBoundingClientRect(); if (sv && sv.height && document.body.dataset.screen === 'play') t.style.top = Math.round(sv.top + sv.height * (OY + 8) / SH) + 'px'; else t.style.top = ''; t.textContent = msg; t.className = 'toast show ' + (cls || ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = 'toast', 1600); }
function logMsg(m) { const L = $('log'); if (!L) return; const p = document.createElement('div'); p.textContent = m; L.prepend(p); while (L.children.length > 30) L.lastChild.remove(); }
async function play(ev) {
  for (const e of ev) {
    switch (e.t) {
      case 'roll': logMsg(T('log.turn', { n: S.turn, d: e.dice.join(' ') })); snd('dice'); await rollDice(e.dice); break;
      case 'move': {
        snd('pencil', { dur: Math.min(.9, .12 * e.path.length) });
        for (const p of e.path) { movePawn(p); await sleep(110); }
        drawSheet(); break;
      }
      case 'unfold': snd('page'); flash(T('e.unfold')); await sleep(250); break;
      case 'trap': snd('trap'); flash(T('e.trap', { n: e.n }), 'bad'); shake(); await sleep(200); break;
      case 'pick': if (e.x != null) floatAt(e.x, e.y, e.k === 'coin' ? '+' + e.n : '+', 'gain'); snd(e.k === 'coin' ? 'coin' : e.k === 'key' ? 'gem' : 'pick'); flash(T('e.pick.' + e.k, { n: e.n })); break;
      case 'hit': snd('hit'); floatAt(e.x, e.y, '−' + e.n, 'dmg'); await sleep(160); break;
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
      case 'wake': { const f = S.foes.find(x => x.id === e.id); if (f && f.kind === 'scribe' && !S.bossSeen) { S.bossSeen = 1; f.known = 1; drawSheet(); await bossIntro(f); } break; }
      case 'reveal': { const f = S.foes.find(x => x.id === e.id); if (f && f.kind === 'scribe' && !S.bossSeen) { S.bossSeen = 1; drawSheet(); await bossIntro(f); } if (f && !(meta.seen || {})[f.kind]) { meta.seen = meta.seen || {}; meta.seen[f.kind] = 1; store(META, meta); drawSheet(); await showFoe(f, 1); } break; }
      case 'push': break;
      case 'breach': snd('hit'); flash(T('e.breach')); break;
      case 'sweep': break;
      case 'torch': if (e.n) { flash(T('e.torchu'), 'bad'); await sleep(200); } if (e.left <= 3) flash(e.left ? T('e.torchlow', { n: e.left }) : T('e.torchout'), 'bad'); break;
      case 'fmove': break;
      case 'atk': snd(e.blocked === 'all' || !e.n ? 'block' : 'hurt'); floatAt(S.x, S.y, e.n ? '−' + e.n + '♥' : T('e.blocked'), e.n ? 'hurt' : 'blk'); if (e.n) { shake(); flash(T(e.ink ? 'e.inkatk' : 'e.atk', { n: e.n }), 'bad'); } await sleep(220); break;
      case 'shadow': if (e.spawn) { snd('dread'); flash(T('e.shadow'), 'bad'); await sleep(500); } break;
      case 'inkpot': snd('dread'); flash(T('e.inkpot'), 'bad'); await sleep(400); break;
      case 'potbreak': snd('coin'); flash(T('e.potbreak'), 'gold'); await sleep(300); break;
      case 'enrage': snd('dread'); shake(); flash(T('e.enrage'), 'bad'); await sleep(500); break;
      case 'dark': snd('hurt'); flash(T('e.dark', { n: e.n }), 'bad'); await sleep(300); break;
      case 'caught': snd('hurt'); shake(); flash(T('e.caught', { n: e.n }), 'bad'); await sleep(500); break;
      case 'rise': snd('growl'); flash(T('e.rise'), 'bad'); await sleep(350); break;
      case 'wander': snd('growl'); flash(T('e.wander'), 'bad'); await sleep(300); break;
      case 'miracle': snd('level'); break;
      case 'heal': snd('heal'); flash(T('e.heal', { n: e.n })); break;
      case 'drink': snd('potion'); flash(T('e.drink', { k: T('pot.' + e.k) }), e.k === 'poison' ? 'bad' : ''); break;
      case 'descend': snd('page'); printedKey = ''; flash(T('e.descend', { n: e.floor }), 'gold'); shake(); await sleep(400); break;
      case 'hungry': flash(T('e.hungry'), 'bad'); break;
      case 'phase': snd('dread'); flash(T('e.phase' + e.n), 'bad'); shake(); await sleep(500); break;
      case 'ink': if (e.left <= 3) flash(T('e.ink'), 'bad'); break;
      case 'bossdown': snd('level'); flash(T('e.bossdown'), 'gold'); await sleep(600); break;
      case 'dead': snd('lose'); break;
      case 'win': snd('win'); break;
    }
  }
  drawAll();
}
function movePawn(p) { const g = document.querySelector('#sheet .pawn'); if (!g) return; const [x, y] = mid(...p); g.style.transform = `translate(${x}px,${y}px)`; }
function floatAt(x, y, txt, cls) {
  const r = cellRect([x, y]); if (!r) return; const el = document.createElement('div'); el.className = 'fnum ' + cls; el.textContent = txt;
  el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.top + r.height * .2) + 'px'; el.style.fontSize = Math.max(16, r.width * .55) + 'px';
  document.body.appendChild(el); setTimeout(() => el.remove(), 900);
}
function shake() { const s = $('sheetBox'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); }
async function rollDice(vals) {
  sel = []; drawTray();
  const els = [...document.querySelectorAll('#dice .die')];
  els.forEach((e, i) => { e.style.animationDelay = (i * 60) + 'ms'; e.classList.add('rolling'); });
  // 転がるあいだ目が変わる（0.75秒）
  const real = S.dice.map(d => d.v); const t0 = performance.now();
  while (performance.now() - t0 < 620) { S.dice.forEach(d => d.v = 1 + Math.floor(Math.random() * 6)); $('dice').querySelectorAll('.die').forEach((e, i) => { const n = e.cloneNode(false); }); drawTrayDiceOnly(); await sleep(70); }
  S.dice.forEach((d, i) => d.v = real[i]);
  drawTray(); await sleep(140);
  [...document.querySelectorAll('#dice .die')].forEach(e => { e.classList.add('land'); setTimeout(() => e.classList.remove('land'), 260); });
  snd('die');
  const cnt = {}; vals.forEach(v => cnt[v] = (cnt[v] || 0) + 1);
}
function drawTrayDiceOnly() { $('dice').querySelectorAll('.die').forEach((e, i) => { const d = S.dice[i]; if (!d) return; const tmp = document.createElement('div'); tmp.innerHTML = dieHTML(d, i); const n = tmp.firstChild; e.querySelector('.pips').innerHTML = n.querySelector('.pips').innerHTML; e.querySelector('.dsym').innerHTML = n.querySelector('.dsym').innerHTML; e.querySelector('.dsym').style.color = n.querySelector('.dsym').style.color; }); }
// ボスの登場：幕を引いて名前を出す
function bossIntro(f) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'bossin'; el.innerHTML = `<div class="bi-art">${CD.art(D.FOES[f.kind].art)}</div><div class="bi-t"><small>${T('boss.sub')}</small><b>${T('foe.' + f.kind)}</b></div>`;
    document.body.appendChild(el); snd('dread'); setTimeout(() => snd('growl'), 600);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); res(); }, 450); }, 2100);
  });
}

// カードやダイアログの文字に要るフォントの断片を、待ち時間に先に読む（開いた瞬間にフォントが届くと画面全体を組み直して止まるため）
function prefetchFonts() {
  if (!document.fonts || !document.fonts.load) return; const d = (window.SCRAWL_L || {})[LANG] || {};
  const txt = [...new Set(Object.keys(d).filter(k => /^(foe|c|r|shop|mi|st|camp|ui|res|inv|boss|e)\./.test(k)).map(k => d[k]).join('') + '0123456789−+♥×')].join('');
  const go = () => ['400', '500', '700', '900'].map(w => w + ' 16px "Zen Kaku Gothic New"').concat(['700 16px "Shippori Mincho B1"', '800 16px "Shippori Mincho B1"']).forEach(f => document.fonts.load(f, txt).catch(() => {}));
  go(); // 起動直後に開いたカードでも止まらないよう、待たずにすぐ読む（読み込みは並行で進む）
}

// ================= ダイアログ =================
let modalStack = [];
function openModal(html, cls, onClose) {
  const m = $('modal'); m.hidden = false; $('mbox').className = 'mbox ' + (cls || ''); $('mbox').style.setProperty('--cw', cardW() + 'px'); $('mbox').style.setProperty('--k', (cardW() / 240).toFixed(3)); $('mbox').innerHTML = html; modalStack.push(onClose || null); guard();
  // カードの下の一言が表からはみ出すなら出さない（長い言語・行の多い敵）
  $('mbox').querySelectorAll('.card2 .cfoot').forEach(ft => { const c = ft.closest('.card2'); if (ft.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom - 4 || ft.parentElement.scrollHeight > ft.parentElement.clientHeight + 1) ft.remove(); });
  // めくる演出は、絵のデコードが済んでから始める（裏面が見える前に止まらないように）
  const cw = $('mbox').querySelector('.cardwrap.flip'); if (cw) { cw.classList.add('hold'); const ims = [...cw.querySelectorAll('img')]; Promise.race([Promise.all(ims.map(i => i.decode ? i.decode().catch(() => {}) : 0)), new Promise(r => setTimeout(r, 400))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => cw.classList.remove('hold')))); }
  return $('mbox');
}
function closeModal() { const m = $('modal'); m.hidden = true; $('mbox').innerHTML = ''; const f = modalStack.pop(); if (modalStack.length < pendAt) pendAt = 0; guard(); if (f) f(); if (leaving) return; if (tut && !modalStack.length) setTimeout(tutNext, 30); if (!modalStack.length && S && S.pending && !busy && document.body.dataset.screen === 'play') setTimeout(openPending, 60); }
function confirmBox(msg) {
  return new Promise(res => {
    const b = openModal(`<p class="q">${ESC(msg)}</p><div class="btns"><button class="btn" data-r="0">${T('ui.no')}</button><button class="btn go" data-r="1">${T('ui.yes')}</button></div>`, 'small', () => res(false));
    b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); res(x.dataset.r === '1'); });
  });
}
const face = n => CD.face(n, Math.round(15 * cardW() / 240));
// めくったカードは主役：画面の高さの6〜7割（PC）、スマホ縦は幅の88%
function cardW() { const vw = innerWidth, vh = innerHeight - 44; const byH = (vh - 40 - Math.min(220, vh * .26)) * 63 / 88; const byW = vw * (vw < 700 ? .88 : .6); return Math.max(220, Math.min(860, byH, byW)); }
function foeCard(f, w) {
  const fd = D.FOES[f.kind], tab = E.foeAtk(S || { diff: 'normal' }, f.kind), groups = [];
  // 同じ攻撃の行はまとめる（1-2・3-4・5-6）。値は engine の foeAtk と同じ（インク＝鎧を通る分は青い滴の♥）
  tab.forEach((a, i) => { const g0 = groups[groups.length - 1]; const fs = [i * 2 + 1, i * 2 + 2]; if (g0 && g0.n === a.n && g0.ink === a.ink) g0.f.push(...fs); else groups.push({ n: a.n, ink: a.ink, f: fs }); });
  // 攻撃の重さを♥の数でも見せる（表の右側を空けない）
  const rows = groups.map(g0 => [g0.f.map(face).join(''), '−' + g0.n, `<span style="color:#a8322a;letter-spacing:.05em;font-size:1.15em">${'♥'.repeat(Math.max(0, Math.min(6, g0.n - g0.ink)))}<span style="color:#2a4a8a">${'♥'.repeat(Math.min(6, g0.ink))}</span></span>`]);
  const hp = f.hpMax || fd.hp, arm = fd.armor || 0;
  // 守りの説明行がある種類（ネズミ・ゴブリン・墓守）は、まとめの行に守りを重ねて書かない
  const gLine = ['rat', 'goblin', 'warden', 'warden2'].includes(f.kind) && I.has(LANG, 'foe.' + f.kind + '.t');
  rows.push([[gLine ? '' : T('c.guard', { n: fd.guard }), T('c.hp', { n: hp }), arm ? T('c.armor', { n: arm }) : '', T('c.loot', { n: fd.loot })].filter(Boolean).join(' ・ ')]);
  if (I.has(LANG, 'foe.' + f.kind + '.t')) rows.push([`<span style="font-weight:500">${tab.some(a => a.ink) ? '<span style="color:#2a4a8a">♥</span> ' : ''}${T('foe.' + f.kind + '.t')}</span>`]);
  const nf = Math.max(...groups.map(g0 => g0.f.length));
  return CD.card({ w: w || cardW(), type: 'foe', c1: Math.max(50, nf * 29 + 6), art: fd.art, name: T('foe.' + f.kind), badge: fd.boss ? 'BOSS' : 'Lv' + fd.lv, h: [T('c.roll'), T('c.atk'), ''], rows, foot: T('foe.' + f.kind + '.f') });
}
function showFoe(f, first) {
  return new Promise(res => {
    const b = openModal(`<div class="cardwrap flip">${foeCard(f)}</div>${first ? `<div class="first">${T('c.first')}</div>` : ''}<div class="btns one"><button class="btn go" data-c>${T('ui.ok')}</button></div>`, 'cardm', res);
    snd('card'); b.querySelector('[data-c]').onclick = () => closeModal();
  });
}
function chestCard(p) {
  const rows = [[face(1), T('c.trap'), ''], [face(2) + face(3), T('c.coin'), '+4'], [face(4), T('c.torch'), T('c.torchn')], [face(5), T('c.potion'), ''], [face(6), T('c.gear'), T('c.gearn')]];
  return CD.card({ w: cardW(), type: 'loot', art: 'hoard', name: T('c.chest'), badge: `${p.rolls.length}/3`, h: [T('c.roll'), T('c.inside'), ''], rows });
}
// 答えが要るダイアログ（奇跡・宝箱・亡骸・店・野営・階段）。何段目に開いたかを覚え、戻るでは答えずに保存してタイトルへ出る
let pendAt = 0, leaving = 0;
function openPending() { const n = modalStack.length; openPending0(); if (modalStack.length > n) pendAt = n + 1; }
function openPending0() {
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
    const b = openModal(`<h3 class="mt">${T('st.t')}</h3><p class="q">${T('st.p', { n: S.floor + 1 })}</p><div class="btns"><button class="btn" data-o="stay">${T('st.stay')}</button><button class="btn go" data-o="down">${T('st.down')}</button></div>`, 'small', () => doAct({ a: 'stairs', op: 'stay' }));
    b.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); doAct({ a: 'stairs', op: x.dataset.o }); });
  }
}
function chestDialog() {
  const p = S.pending;
  const render = (hl) => {
    const got = p.got.map(r => `<span class="chip">${T('c.got.' + r)}</span>`).join('');
    return `<div class="cardwrap flip">${chestCard(p)}</div><div class="rollrow">${p.rolls.map(v => `<span class="mini">${face(v)}</span>`).join('')}</div>
      <div class="gotrow">${p.lost ? `<b class="bad">${T('c.lost')}</b>` : got || `<span class="dim">${T('c.empty')}</span>`}${p.safe ? `<span class="chip gold">${T('c.safe')}</span>` : ''}</div>
      ${tut ? `<div class="tutline">${T('tut.6')}</div>` : ''}<div class="btns"><button class="btn" data-o="take" ${p.rolls.length ? '' : 'hidden'}>${T('c.take')}</button><button class="btn go${p.rolls.length ? ' risk' : ''}" data-o="roll">${p.rolls.length ? T('c.again') : T('c.open')}<small>${p.rolls.length ? T('c.risk', { n: 3 - p.rolls.length }) : ''}</small></button></div>`;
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
  const card = () => CD.card({ w: cardW(), type: 'remains', art: 'remains', name: T('r.t'), badge: T('r.floor'), h: [T('c.roll'), T('r.find'), ''],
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
    const items = D.SHOP.map(it => `<button class="shopit${p.bought[it.id] ? ' sold' : ''}" data-b="${it.id}" ${p.bought[it.id] || S.silver < E.shopPrice(S, it) ? 'disabled' : ''}><b>${T('shop.' + it.id)}</b><small>${T('shop.' + it.id + '.r')}</small><span class="pr">${p.bought[it.id] ? T('shop.sold') : E.shopPrice(S, it)}</span></button>`).join('');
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
  S.score = E.score(S); meta.runs++; if (win) meta.wins++; meta.best = Math.max(meta.best || 0, S.score || 0);
  if (!win) meta.ghost = { x: S.x, y: S.y, route: S.route.slice(-80), cls: 'knight', floor: S.floor };
  store(META, meta); clearSave();
  const P = E.scoreParts(S), earned = S.silver + (S.spent || 0);
  const ks = D.RULE.killScore == null ? 3 : D.RULE.killScore, sk = D.RULE.silverWin || 2; // 点の内訳は engine.js の係数をそのまま使う
  const rows = [[T('res.floor'), `${S.floor}/3`], [T('res.explore'), P.base - S.kills * ks], [T('res.kills', { k: ks }), S.kills * ks], [win ? T('res.silver2', { n: earned, k: sk }) : T('res.silverh', { n: earned }), P.sil]];
  if (win) rows.push([T('res.stairs'), P.master], [T('res.mult'), '×1.5']);
  // まず書き込みで埋まった地図を見せてから、点の表
  const ban = document.createElement('div'); ban.className = 'endban ' + (win ? 'win' : 'dead'); ban.innerHTML = `<b>${win ? T('res.win') : T('res.dead')}</b>`; document.body.appendChild(ban);
  setTimeout(() => {
    ban.remove();
    const b = openModal(`<h3 class="mt ${win ? 'gold' : 'bad'}">${win ? T('res.win') : T('res.dead')}</h3><p class="q">${win ? T('res.win.p') : T('res.dead.p', { n: S.floor })}</p>
    <table class="score">${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}<tr class="tot"><td>${T('res.total')}</td><td>${S.score}</td></tr></table>
    <p class="small">${T('res.best', { n: meta.best })}</p>
    <div class="btns"><button class="btn" data-o="map">${T('res.see')}</button><button class="btn" data-o="title">${T('ui.title')}</button><button class="btn go" data-o="again">${T('ui.again')}</button></div>`, 'small resm', () => showTitle());
    b.querySelector('[data-o="title"]').onclick = () => closeModal();
    b.querySelector('[data-o="map"]').onclick = () => { $('modal').classList.add('peek'); setTimeout(() => $('modal').classList.remove('peek'), 1800); };
    b.querySelector('[data-o="again"]').onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); startRun(); };
  }, 1700);
}
function openLog() {
  const items = [...$('log').children].map(d => `<li>${ESC(d.textContent)}</li>`).join('');
  const b = openModal(`<h3 class="mt">${T('log.t')}</h3><ul class="loglist">${items}</ul><div class="btns one"><button class="btn" data-o="close">${T('ui.close')}</button></div>`, 'small');
  b.querySelector('[data-o="close"]').onclick = () => closeModal();
}
const LEG = [['stairs', 'stairs'], ['key', 'key'], ['chest', 'chest'], ['potion', 'potion', 'red'], ['coin', 'coin'], ['herb', 'herb'], ['spikes', 'spikes'], ['scratch'], ['water'], ['candle', 'candle'], ['skull', 'skull'], ['bones', 'bones'], ['altar', 'altar'], ['rack', 'rack'], ['armor', 'armor'], ['camp', 'camp'], ['merchant', 'merchant'], ['remains', 'remains']];
function openRules() {
  const secs = ['goal', 'dice', 'skill', 'sym', 'map', 'torch', 'foe', 'cards', 'ghost'];
  const b = openModal(`<h3 class="mt">${T('rule.t')}</h3><div class="rules">${secs.map(k => `<section><h4>${T('rule.' + k + '.h')}</h4><p>${T('rule.' + k)}</p></section>`).join('')}
    <section><h4>${T('leg.h')}</h4><div class="leggrid">${LEG.map(([k, ic, arg]) => `<div><svg viewBox="0 0 34 34" width="34" height="34">${k === 'scratch' ? '<rect x="3" y="3" width="28" height="28" rx="4" fill="url(#silverp)" stroke="#6a6e74"/><text x="17" y="23" font-size="15" text-anchor="middle" fill="#5e6268">?</text>' : k === 'water' ? '<rect x="2" y="2" width="30" height="30" rx="3" fill="#a9d0e6"/><path d="M5 13q3.5 -3 7 0t7 0t7 0M5 23q3.5 -3 7 0t7 0t7 0" stroke="#2f7cb0" stroke-width="2" fill="none"/>' : PR.sym(ic, 5, 5, 24, arg, 9)}</svg><span>${T('leg.' + k)}</span></div>`).join('')}</div></section>
    <section><h4>${T('rule.faces.h')}</h4><div class="facegrid">${[1, 2, 3, 4, 5, 6].map(v => `<div>${face(v)}<b>${T('sym.' + D.FACE[v])}</b><small>${v === 1 ? T('a.sym.skull') : T('sym.' + D.FACE[v] + '.r')}</small><small class="ec">${T('rule.echo.' + D.FACE[v])}</small></div>`).join('')}</div></section></div>
    <div class="btns one"><button class="btn go" data-o="close">${T('ui.close')}</button></div>`, 'rulesm');
  b.querySelector('[data-o="close"]').onclick = () => closeModal();
}
function openSettings() {
  const b = openModal(`<h3 class="mt">${T('set.t')}</h3><div class="setrow"><span>${T('set.snd')}</span><button class="btn sm" data-o="snd">${pref.snd ? T('set.on') : T('set.off')}</button></div>
    <div class="setrow"><span>${T('set.lang')}</span></div><div class="langgrid">${LANGS.map(l => `<button class="btn sm${l === LANG ? ' go' : ''}" data-l="${l}">${I.name(l)}</button>`).join('')}</div><p class="small">${T('set.langnote')}</p>
    <div class="btns one"><button class="btn" data-o="close">${T('ui.close')}</button></div>`, 'small');
  b.querySelector('[data-o="snd"]').onclick = () => { pref.snd = pref.snd ? 0 : 1; store(PREF, pref); closeModal(); openSettings(); };
  b.querySelectorAll('[data-l]').forEach(x => x.onclick = async () => { LANG = x.dataset.l; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} await I.load(LANG); applyLang(); closeModal(); openSettings(); if (S) drawAll(); });
  b.querySelector('[data-o="close"]').onclick = () => closeModal();
}


// ================= チュートリアル（実際の操作で進む付箋） =================
let tut = null;
function tutDeny() { snd('deny'); flash(T('tut.follow')); const n = $('coach'); if (n) { n.classList.remove('nudge'); void n.offsetWidth; n.classList.add('nudge'); } }
function startTutorial() {
  S = E.newRun(20261205, 'easy'); S.foes = S.foes.filter(f => E.secOf(f.x, f.y) !== 2);
  // 入口の区画を、教える物だけにする
  for (let y = 6; y < 12; y++) for (let x = 0; x < 5; x++) { const c = S.cells[y][x]; if (c.t !== 'E' && c.t !== 'W') S.cells[y][x] = { t: '.' }; }
  const R3 = E.reach(S, 3); let coin = null; for (const k in R3) { const [x, y] = k.split(',').map(Number); if (R3[k].c === 3 && E.secOf(x, y) === 2 && !E.isDoorCell(S, x, y)) { coin = [x, y]; break; } }
  S.cells[coin[1]][coin[0]].t = '$';
  const free = (x, y) => x >= 0 && y >= 6 && x < 5 && y < 12 && S.cells[y][x].t === '.' && !(x === S.x && y === S.y) && !(x === coin[0] && y === coin[1]) && !E.isDoorCell(S, x, y);
  let candle = null; for (let dy = -2; dy <= 2 && !candle; dy++) for (let dx = -2; dx <= 2 && !candle; dx++) { const x = coin[0] + dx, y = coin[1] + dy; if ((Math.abs(dx) === 2 || Math.abs(dy) === 2) && free(x, y)) candle = [x, y]; }
  S.cells[candle[1]][candle[0]].t = 'L';
  tut = { step: 0, coin, candle };
  S.dice = [{ v: 3, used: 0 }, { v: 4, used: 0 }, { v: 5, used: 0 }, { v: 2, used: 0 }]; S.turn = 1;
  show('play'); sel = []; pen = null; printedKey = ''; drawAll(); tutStep(0);
}
function tutStep(n) {
  tut.step = n; tut.die = () => false; tut.cell = () => false; tut.act = false; tut.end = false; tut.onRoll = null; tut.wait = null;
  const S0 = S, t = tut;
  if (n === 0) { t.die = i => i === 0; t.cell = (x, y) => x === t.coin[0] && y === t.coin[1]; t.wait = () => S0.x === t.coin[0] && S0.y === t.coin[1]; coach('tut.1', () => sel.length ? cellRect(t.coin) : dieRect(0)); }
  if (n === 1) { t.die = i => i === 1; t.cell = (x, y) => x === t.candle[0] && y === t.candle[1]; t.wait = () => S0.cells[t.candle[1]][t.candle[0]].used; coach('tut.2', () => sel.length ? cellRect(t.candle) : dieRect(1)); }
  if (n === 2) { t.end = true; t.onRoll = () => { S0.dice = [{ v: 6, used: 0 }, { v: 2, used: 0 }, { v: 3, used: 0 }, { v: 5, used: 0 }]; S0.pending = null;
      const sp = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [S0.x + dx, S0.y + dy]).find(([x, y]) => x >= 0 && y >= 6 && x < 5 && y < 12 && E.edgeOpen(S0, S0.x, S0.y, x, y) && S0.cells[y][x].t === '.');
      S0.foes.push({ id: 900, kind: 'rat', lv: 1, x: sp[0], y: sp[1], hp: 3, awake: 1, known: 1 }); t.rat = sp; };
    t.wait = () => S0.turn >= 2; coach('tut.3', () => $('endT').getBoundingClientRect()); }
  if (n === 3) { t.die = i => i === 0; t.cell = (x, y) => t.rat && x === t.rat[0] && y === t.rat[1]; t.wait = () => !S0.foes.some(f => f.id === 900 && f.hp > 0); coach('tut.4', () => sel.length ? cellRect(t.rat) : dieRect(0)); }
  if (n === 4) { // 宝箱：5の目で届く所に置く
    const R = E.reach(S0, 5); let best = null; for (const k in R) { const [x, y] = k.split(',').map(Number); if (R[k].c >= 2 && E.secOf(x, y) === 2 && S0.cells[y][x].t === '.' && !E.isDoorCell(S0, x, y)) { best = [x, y]; if (R[k].c >= 3) break; } }
    S0.cells[best[1]][best[0]].t = 'c'; printedKey = ''; t.chest = best; drawAll();
    t.die = i => i === 3; t.cell = (x, y) => x === best[0] && y === best[1]; t.wait = () => S0.cells[best[1]][best[0]].used && !S0.pending;
    coach('tut.5', () => S0.pending ? null : sel.length ? cellRect(best) : dieRect(3)); }
  if (n === 5) { // 2回目の手番：扉の向こうへ進めるダイスにする（届かなければ扉の手前へ置き直す）
    t.end = true; t.onRoll = () => { S0.dice = [{ v: 5, used: 0 }, { v: 4, used: 0 }, { v: 2, used: 0 }, { v: 4, used: 0 }]; S0.pending = null; S0.foes = S0.foes.filter(f => f.id >= 900 && f.hp > 0);
      const into = () => Object.keys(E.reach(S0, 5)).map(k => k.split(',').map(Number)).filter(([x, y]) => E.secOf(x, y) !== 2);
      if (!into().length) { for (const d of S0.doors) { if (d.lock) continue; const a = d.d === 'V' ? [d.x, d.y] : [d.x, d.y + 1]; if (E.secOf(a[0], a[1]) === 2 && S0.cells[a[1]][a[0]].t === '.' && !E.foeAt(S0, a[0], a[1])) { S0.x = a[0]; S0.y = a[1]; S0.route.push([a[0], a[1]]); break; } } }
      t.into = into(); };
    t.wait = () => S0.turn >= 3; coach('tut.7', () => $('endT').getBoundingClientRect()); }
  if (n === 6) { const ok = (x, y) => (t.into || []).some(c => c[0] === x && c[1] === y); t.die = i => i === 0; t.cell = ok; t.wait = () => S0.secs.filter(q => q.open).length > 1;
    coach('tut.8', () => sel.length ? (t.into && t.into[0] ? cellRect(t.into[0]) : null) : dieRect(0)); }
  if (n === 7) { // 銀の削りマスを隣に置く
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [S0.x + dx, S0.y + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < 10 && y < 12 && S0.secs[E.secOf(x, y)].open && E.edgeOpen(S0, S0.x, S0.y, x, y) && S0.cells[y][x].t === '.' && !E.foeAt(S0, x, y) && !E.isDoorCell(S0, x, y));
    const q = nb[0]; S0.cells[q[1]][q[0]] = { t: '?', cont: 'coin' }; t.scr = q; t.nb = nb.slice(1); printedKey = ''; drawAll();
    t.die = i => i === 1; t.cell = (x, y) => x === q[0] && y === q[1]; t.wait = () => S0.cells[q[1]][q[0]].t !== '?';
    coach('tut.9', () => sel.length ? cellRect(q) : dieRect(1)); }
  if (n === 8) { // ネズミが隣に来る → 構える
    const sp = (t.nb || []).find(([x, y]) => S0.cells[y][x].t === '.' && !E.foeAt(S0, x, y)) || [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [S0.x + dx, S0.y + dy]).find(([x, y]) => x >= 0 && y >= 0 && x < 10 && y < 12 && S0.secs[E.secOf(x, y)].open && E.edgeOpen(S0, S0.x, S0.y, x, y) && S0.cells[y][x].t === '.' && !E.foeAt(S0, x, y));
    S0.foes.push({ id: 901, kind: 'rat', lv: 1, x: sp[0], y: sp[1], hp: 3, awake: 1, known: 1 }); t.rat2 = sp; drawAll();
    t.die = i => i === 2; t.act = true; t.wait = () => S0.block > 0 || S0.dice[2].used;
    coach('tut.10', () => sel.length ? $('acts').getBoundingClientRect() : dieRect(2)); }
  if (n === 9) { const r = () => { const f = S0.foes.find(f => f.id === 901); return f ? [f.x, f.y] : t.rat2; };
    t.die = i => i === 3; t.cell = (x, y) => { const q = r(); return x === q[0] && y === q[1]; }; t.wait = () => S0.dice[3].used;
    coach('tut.11', () => $('pop') ? $('pop').getBoundingClientRect() : sel.length ? cellRect(r()) : dieRect(3)); }
  if (n === 10) { coachEnd(); }
}
function tutNext() {
  if (!tut) return;
  if (S && S.pending && S.pending.type === 'chest') { S.pending.safe = 1; const n = $('coach'); if (n) n.hidden = true; const r = $('cring'); if (r) r.hidden = true; return; }
  if (tut.wait && tut.wait()) tutStep(tut.step + 1); else if (tut.step < 10) tutStep(tut.step);
}
function dieRect(i) { const d = document.querySelector(`#dice .die[data-i="${i}"]`); return d && d.getBoundingClientRect(); }
function cellRect(c) { const svg = $('sheet'), m = svg.getScreenCTM(); if (!m) return null; const p = svg.createSVGPoint(); p.x = cx(c[0]); p.y = cy(c[1]); const a = p.matrixTransform(m); p.x = cx(c[0] + 1); p.y = cy(c[1] + 1); const b = p.matrixTransform(m); return { left: a.x, top: a.y, right: b.x, bottom: b.y, width: b.x - a.x, height: b.y - a.y }; }
function coach(key, rectFn, onModal) {
  let n = $('coach'); if (!n) { n = document.createElement('div'); n.id = 'coach'; n.className = 'coach'; document.body.appendChild(n); }
  n.innerHTML = `<div class="ct">${T('tut.h', { n: Math.min(tut.step + 1, 10), m: 10 })}</div><div class="cb">${T(key)}</div><button class="cq" type="button">${T('tut.quit')}</button>`;
  n.hidden = false; n.querySelector('.cq').onclick = () => endTutorial();
  n.classList.toggle('over', !!onModal);
  const place = () => {
    if (!tut || tut.place !== place || !$('coach')) { const rg = $('cring'); if (rg) rg.remove(); return; } // 終わった付箋の遅れた置き直しで金の輪を作らない
    const r = rectFn && rectFn(); const ring = $('cring') || Object.assign(document.body.appendChild(document.createElement('div')), { id: 'cring', className: 'cring' });
    if (r) { ring.hidden = false; ring.style.left = (r.left - 6) + 'px'; ring.style.top = (r.top - 6) + 'px'; ring.style.width = (r.width + 12) + 'px'; ring.style.height = (r.height + 12) + 'px'; } else ring.hidden = true;
    // 付箋は目的の物を隠さない側（上半分なら下、下半分なら上）
    const mid = r ? (r.top + r.bottom) / 2 : innerHeight;
    if (onModal) { n.style.top = 'auto'; n.style.bottom = '10px'; }
    else if (mid > innerHeight * .5) { const sv = $('sheet').getBoundingClientRect(); n.style.top = Math.round(sv.top + sv.height * (OY + 2 * CS) / SH) + 'px'; n.style.bottom = 'auto'; }
    else { n.style.top = 'auto'; n.style.bottom = (innerHeight - (document.getElementById('tray').getBoundingClientRect().top) + 8) + 'px'; }
    // それでも目的の物（メニューなど）に重なるなら、目的の上か下の空いている側へずらす
    if (r && !onModal) { const a = n.getBoundingClientRect(); if (a.bottom > r.top - 4 && a.top < r.bottom + 4) { const nh = a.height, hb = 50;
      if (r.top - hb >= nh + 8) { n.style.top = Math.round(r.top - nh - 8) + 'px'; n.style.bottom = 'auto'; } else { n.style.top = Math.round(Math.min(innerHeight - nh - 4, r.bottom + 8)) + 'px'; n.style.bottom = 'auto'; } } }
  };
  tut.place = place; requestAnimationFrame(place); setTimeout(place, 300);
}
function coachEnd() {
  if (modalStack.length) return;
  if (tut) tut.place = null;
  const n = $('coach'); if (n) n.remove(); const r = $('cring'); if (r) r.remove();
  sel = []; closePop(); drawAll(); // 選んだダイスの金の枠を残さない
  const b = openModal(`<h3 class="mt gold">${T('tut.end.t')}</h3><p class="q">${T('tut.end.p')}</p><ul class="tutmore">${[1, 4, 5].map(k => `<li>${T('tut.m' + k)}</li>`).join('')}<li>${T('c.ink')}</li><li>${T('tut.m6')}</li></ul><div class="btns"><button class="btn" data-o="title">${T('ui.title')}</button><button class="btn go" data-o="go">${T('t.new')}</button></div>`, 'small', () => endTutorial());
  b.querySelector('[data-o="title"]').onclick = () => closeModal();
  b.querySelector('[data-o="go"]').onclick = () => { modalStack[modalStack.length - 1] = null; closeModal(); tut = null; meta.tutDone = 1; store(META, meta); startRun(); };
}
function endTutorial() { const n = $('coach'); if (n) n.remove(); const r = $('cring'); if (r) r.remove(); tut = null; meta.tutDone = 1; store(META, meta); S = null; showTitle(); }
window.addEventListener('resize', () => { if (tut && tut.place) tut.place(); });

// ================= 画面の切り替え・保存 =================
function save() { if (S && !S.over && !tut) store(SAVE, S); }
function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }
function show(scr) { document.body.dataset.screen = scr; guard(); }
function showTitle() {
  show('title'); S = null;
  const has = !!load(SAVE, null);
  $('tMenu').innerHTML = `${has ? `<button class="btn go big" data-o="cont">${T('t.cont')}</button>` : ''}<button class="btn ${has ? '' : 'go '}big" data-o="new">${T('t.new')}</button>
    <div class="diffs">${['easy', 'normal', 'hard'].map(d => `<button class="chipb${pref.diff === d ? ' on' : ''}" data-d="${d}">${T('diff.' + d)}<small><span>${T('m.torch')} ${D.DIFF[d].torch}</span> <span>${T('m.hp')} ${D.DIFF[d].hp}</span></small></button>`).join('')}</div>
    <div class="row2"><button class="btn${meta.tutDone ? '' : ' hl'}" data-o="tut">${T('t.tut')}</button><button class="btn" data-o="rules">${T('t.rules')}</button></div>`;
  $('tRec').textContent = meta.runs ? T('t.rec', { runs: meta.runs, wins: meta.wins, best: meta.best }) : '';
  $('tGhost').textContent = meta.ghost ? T('t.ghost') : '';
  $('tMenu').querySelectorAll('[data-o]').forEach(x => x.onclick = () => { SND.unlock(); const o = x.dataset.o; if (o === 'new') startRun(); if (o === 'cont') { S = load(SAVE, null); if (S) enterPlay(); } if (o === 'rules') openRules(); if (o === 'tut') startTutorial(); });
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
function leaveToTitle() {
  leaving = 1; try { while (modalStack.length) { modalStack[modalStack.length - 1] = null; closeModal(); } } finally { leaving = 0; pendAt = 0; }
  if (tut) { endTutorial(); return; } save(); showTitle();
}
function goBack() {
  const pp = document.querySelector('.penpick'); if (pp) { pp.remove(); return; }
  if ($('pop')) { closePop(); return; }
  if (modalStack.length && pendAt && modalStack.length <= pendAt && S && S.pending && S.pending.type !== 'shop' && document.body.dataset.screen === 'play') { leaveToTitle(); return; }
  if (modalStack.length) { closeModal(); return; }
  if (pen || sel.length) { pen = null; sel = []; hoverCell = null; drawAll(); return; }
  if (document.body.dataset.screen === 'play') { if (tut) { endTutorial(); return; } save(); showTitle(); return; }
}
window.addEventListener('popstate', () => { if (ignorePop) { ignorePop--; return; } guarded = false; goBack(); guard(); });

function applyLang() {
  { const L = $('log'); if (L) L.dataset.empty = T('log.empty'); }
  { const tm = document.querySelector('.tmap'); if (tm) tm.src = 'art/' + (LANG === 'ja' ? 'tablemap' : 'tablemap-en') + '.webp?v=3'; } // タイトルの地図は日本語版と英語版
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = T(e.dataset.t));
  document.title = T('doc.title');
  if (document.body.dataset.screen === 'title') showTitle();
}
function cellAt(X, Y) { const svg = $('sheet'); const pt = svg.createSVGPoint(); pt.x = X; pt.y = Y; const m = svg.getScreenCTM(); if (!m) return null; const p = pt.matrixTransform(m.inverse()); const x = Math.floor((p.x - OX) / CS), y = Math.floor((p.y - OY) / CS); return x < 0 || y < 0 || x > 9 || y > 11 ? null : [x, y]; }
// ダイスを盤へドラッグして落とす（タップ選択と両対応）
function bindDrag() {
  let st = null, ghost = null;
  $('dice').addEventListener('pointerdown', e => { const d = e.target.closest('.die'); if (!d || busy || !S || S.pending || S.over) return; const i = +d.dataset.i; if (S.dice[i].used) return; st = { i, x: e.clientX, y: e.clientY, el: d, moved: 0 }; });
  window.addEventListener('pointermove', e => {
    if (!st) return; if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 10) return;
    if (!st.moved) { st.moved = 1; if (!(sel.length === 1 && sel[0] === st.i)) { sel = [st.i]; drawAll(); } ghost = st.el.cloneNode(true); ghost.className = 'die drag' + (st.i === 3 ? ' c' : ''); document.body.appendChild(ghost); }
    ghost.style.left = (e.clientX - 25) + 'px'; ghost.style.top = (e.clientY - 25) + 'px';
    const c = cellAt(e.clientX, e.clientY); const k = c ? c.join() : ''; if (k !== (hoverCell || []).join()) { hoverCell = c; drawSheet(); }
  });
  window.addEventListener('pointerup', e => {
    if (!st) return; const s0 = st; st = null; if (ghost) { ghost.remove(); ghost = null; }
    if (!s0.moved) return; // ただのタップは click で選ぶ
    s0.el.dataset.dragged = '1'; setTimeout(() => delete s0.el.dataset.dragged, 50);
    const c = cellAt(e.clientX, e.clientY); hoverCell = null; if (c) tapCell(c[0], c[1]); else drawAll();
  });
}
function bind() {
  $('bBack').onclick = () => { if (document.body.dataset.screen === 'title' && !modalStack.length) { location.href = '../'; return; } goBack(); guard(); };
  $('bRules').onclick = openRules; $('bOpt').onclick = openSettings;
  $('dice').onclick = e => { const d = e.target.closest('.die'); if (d && !d.dataset.dragged) { const r = document.querySelector('.die.drag'); if (!r) tapDie(+d.dataset.i); } };
  $('acts').onclick = e => { const b = e.target.closest('.chipa'); if (b) tapAct(b.dataset.k); };
  bindDrag();
  $('endT').onclick = endTurn; $('bBag').onclick = openBag; $('bLog').onclick = openLog;
  // ペン立てを押すと色の札（各 48px）が出る。選ぶと地図に書く。もう一度同じ色か × でしまう
  $('pens').setAttribute('role', 'button'); $('pens').tabIndex = 0;
  $('pens').onclick = () => {
    const old = document.querySelector('.penpick'); if (old) { old.remove(); return; }
    const el = document.createElement('div'); el.className = 'penpick';
    el.innerHTML = [...$('pens').querySelectorAll('.pn')].map(p => `<button type="button" data-c="${p.dataset.c}" class="${p.dataset.c === pen ? 'on' : ''}" style="background:${p.style.background}" aria-label="${p.dataset.c}"></button>`).join('') + (pen ? '<button type="button" class="off" data-c="" aria-label="off">×</button>' : '');
    document.body.appendChild(el); const r = $('pens').getBoundingClientRect();
    el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, r.left + r.width / 2 - el.offsetWidth / 2)) + 'px'; el.style.top = Math.max(50, r.top - el.offsetHeight - 8) + 'px';
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; pen = !c || pen === c ? null : c; sel = []; mode = null; plan = null; snd('pick'); el.remove(); drawAll(); };
    setTimeout(() => addEventListener('pointerdown', function off(ev) { if (!el.contains(ev.target) && !$('pens').contains(ev.target)) { el.remove(); } removeEventListener('pointerdown', off, true); }, true), 0);
  };
  $('sheet').addEventListener('click', e => {
    const svg = $('sheet'); const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const m = svg.getScreenCTM(); if (!m) return; const p = pt.matrixTransform(m.inverse());
    const x = Math.floor((p.x - OX) / CS), y = Math.floor((p.y - OY) / CS); if (x < 0 || y < 0 || x > 9 || y > 11) return; tapCell(x, y, e);
  });
  $('sheet').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !sel.length) return; const c = cellAt(e.clientX, e.clientY); const k = c ? c.join() : ''; if (k !== (hoverCell || []).join()) { hoverCell = c; drawSheet(); } });
  $('modal').addEventListener('click', e => { if (e.target === $('modal') && !(S && S.pending)) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { goBack(); guard(); } });
  document.addEventListener('pointerdown', () => SND.unlock(), { once: true });
}
async function boot() {
  await I.load(LANG); bind(); applyLang(); CD.warm(['goblin', 'rat', 'hoard', 'peddler', 'warden', 'bones', 'remains', 'shade', 'elder', 'scribe']); prefetchFonts();
  const sv = load(SAVE, null);
  if (sv && sv.v === 3) { showTitle(); } else showTitle();
}
window.ScrawlApp = { startTutorial, get tut() { return tut; }, showFoe, targets, get sel() { return sel; }, get S() { return S; }, set S(v) { S = v; }, drawAll, showTitle, startRun, enterPlay, tapDie, tapAct, tapCell, endTurn, goBack, get busy() { return busy; }, get modal() { return modalStack.length; }, closeModal, meta: () => meta };
boot();
})();

/* Paper Abyss v4 — 画面と進行
   地図は1枚の SVG（印刷の層・折り返し・書き込み・駒）。下（PC は右）が「卓」：ダイス3個と、めくったカードの置き場。
   操作は「行き先をタップ」だけ。届くいちばん小さい目が自動で使われ、先にダイスをタップすればその目で進む。 */
(function () {
'use strict';
const E = window.AbyssEngine, D = window.AbyssData, A = window.ScrawlArt, PR = window.ScrawlPrint, CD = window.ScrawlCards, I = window.ScrawlI18n, SND = window.ScrawlSound;
const R = D.RULE, $ = id => document.getElementById(id);
const SAVE = 'abyss-run-v4', META = 'abyss-meta-v4', PREF = 'abyss-pref-v4';
const LANGS = ['ja', 'en'];
let LANG = (() => { try { const l = localStorage.getItem('aicoding-lang'); if (LANGS.includes(l)) return l; } catch (e) {} return (navigator.language || 'en').toLowerCase().startsWith('ja') ? 'ja' : 'en'; })();
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let pref = Object.assign({ snd: 1 }, load(PREF, {})), meta = Object.assign({ runs: 0, wins: 0, best: 0, ghost: null, seenRules: 0 }, load(META, {}));
let S = null, O = null, sel = -1, busy = false, disp = { hp: 0, torch: 0 };
// 演出のあいだは、ルール側の状態（もう次の手番まで進んでいる）ではなく「いま見せている所」を描く
let view = null;
const snd = (n, o) => { if (pref.snd) SND.play(n, o); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PC = () => matchMedia('(hover:hover) and (pointer:fine)').matches;
const ESC = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- 言葉 ----
const SYM = {
  skull: '<path d="M12 3Q19 3 19 10Q19 14 16 15V19H8V15Q5 14 5 10Q5 3 12 3Z" fill="currentColor"/><circle cx="9.5" cy="10" r="2" fill="#fff"/><circle cx="14.5" cy="10" r="2" fill="#fff"/>',
  coin: '<circle cx="12" cy="12" r="8.6" fill="currentColor"/><circle cx="12" cy="12" r="5.4" fill="none" stroke="#fff" stroke-width="1.5" opacity=".75"/>',
  torch: '<path d="M10 12H14L13 21H11Z" fill="currentColor"/><path d="M12 2Q7 7 9 11Q12 13 15 11Q17 7 12 2Z" fill="currentColor"/>',
  shield: '<path d="M12 3L20 6Q20 16 12 21Q4 16 4 6Z" fill="currentColor"/>',
  sword: '<path d="M4 20L16 8L19 5L18 9L7 21Z" fill="currentColor"/><path d="M4 17L8 21" stroke="currentColor" stroke-width="2"/>',
  moon: '<path d="M15 3Q7 5 7 12Q7 19 15 21Q5 22 3.5 13Q3 4 15 3Z" fill="currentColor"/>',
  hp: '<path d="M12 20Q3 13.5 3 8.5Q3 4 7.5 4Q10.5 4 12 7Q13.5 4 16.5 4Q21 4 21 8.5Q21 13.5 12 20Z" fill="currentColor"/>',
  quill: '<path d="M20 3Q9 6 7 16L4 21L9 17Q17 14 20 3Z" fill="currentColor"/>',
};
const SCOL = { sword: '#b0382a', shield: '#3a6a9a', coin: '#b8861a', torch: '#d0661a', skull: '#33302c', moon: '#6a4a9a', hp: '#c0392b', quill: '#4a4a52' };
const ic = (k, px) => `<svg class="si" viewBox="0 0 24 24" style="color:${SCOL[k]}${px ? `;width:${px}px;height:${px}px` : ''}">${SYM[k]}</svg>`;
const rich = s => String(s).replace(/\[(skull|coin|torch|shield|sword|moon|hp|quill)\]/g, (m, k) => ic(k));
const T = (k, v) => rich(I.t(LANG, k, v));
const Tp = (k, v) => I.t(LANG, k, v).replace(/\[\w+\]/g, ''); // 記号なし（SVG の中の文字）

// ---- 座標（紙の上の設計寸法 380×530、マス 34） ----
const CS = 34, OX = 18, OY = 82, SW = 380, SH = 530;
const cx = c => OX + c * CS, cy = r => OY + r * CS, mid = (c, r) => [cx(c) + CS / 2, cy(r) + CS / 2];
const key = E.key;

// ================= 紙の描画 =================
function letter(x, y, t, c) { return `<path d="M${x - 7} ${y - 6}H${x + 5}L${x + 8} ${y}L${x + 5} ${y + 6}H${x - 7}Z" fill="${c}" stroke="#2a3a4a" stroke-width=".7"/><text x="${x - 1}" y="${y + 4.5}" font-size="12" text-anchor="middle" class="pf" font-weight="800" fill="#fff">${t}</text>`; }
function badge(x, y, n, c) { return `<circle cx="${x}" cy="${y}" r="7.6" fill="${c || '#f6efe0'}"/>${A.stroke(A.circ(x, y, 7.6), { w: 1, amp: .35, c: '#3a3028', seed: Math.round(x * 3 + y) })}<text x="${x}" y="${y + 4.5}" font-size="13" text-anchor="middle" class="pf" font-weight="800" fill="#2a1d14">${n}</text>`; }
const ICON_OF = { '^': 'spikes', c: 'chest', L: 'candle', S: 'skull', B: 'bones', A: 'altar', D: 'stairs', E: 'entry', h: 'herb', F: 'camp', k: 'key', $: 'coin', M: 'merchant', R: 'rack', G: 'armor', o: 'remains', p: 'potion', '?': 'qmark' };
function printed() {
  let txt = '';
  const Rn = PR.rng((S.seed ^ (S.floor * 977)) >>> 0), st = A.stroke;
  let s = `<rect x="${OX}" y="${OY}" width="${10 * CS}" height="${12 * CS}" fill="#fbf5e6"/>`;
  for (let i = 0; i < 4; i++) { const x = OX + Rn() * 10 * CS, y = OY + Rn() * 12 * CS, r = 18 + Rn() * 30; s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r * (.6 + Rn() * .5)).toFixed(0)}" fill="#d9c08a" opacity="${(.08 + Rn() * .08).toFixed(2)}" filter="url(#stain)"/>`; }
  let g = '';
  for (let i = 0; i <= 10; i++) g += st(`M${cx(i)} ${OY + 1}L${cx(i)} ${cy(12) - 1}`, { w: 1.7, amp: .45, c: '#d6c094', seed: 400 + i + S.floor * 50 });
  for (let j = 0; j <= 12; j++) g += st(`M${OX + 1} ${cy(j)}L${cx(10) - 1} ${cy(j)}`, { w: 1.7, amp: .45, c: '#d6c094', seed: 500 + j + S.floor * 50 });
  s += `<g opacity=".95">${g}</g>`;
  let wf = '', wl = '';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) if (S.cells[y][x].t === 'W') {
    wf += `<rect x="${cx(x) + 2}" y="${cy(y) + 2}" width="${CS - 4}" height="${CS - 4}" rx="3" fill="#a9d0e6" opacity=".55"/>`;
    for (let k = 0; k < 2; k++) { let d = `M${cx(x) + 4} ${cy(y) + 12 + k * 10}`; for (let i = 0; i < 4; i++) d += `Q${cx(x) + 7.5 + i * 6.5} ${cy(y) + 9 + k * 10} ${cx(x) + 11 + i * 6.5} ${cy(y) + 12 + k * 10}`; wl += st(d, { w: 1.4, amp: .35, c: '#2f7cb0', seed: x * 7 + y * 3 + k }); }
  }
  let w = '';
  const wall = (x1, y1, x2, y2, sd) => { w += st(`M${x1} ${y1}L${x2} ${y2}`, { w: 5.2, amp: .6, c: '#6b4426', seed: sd }) + st(`M${x1} ${y1}L${x2} ${y2}`, { w: 1.6, amp: .5, c: '#b78a58', seed: sd + 1 }); w += `<circle cx="${x1}" cy="${y1}" r="2.8" fill="#4a2c16" opacity=".5"/><circle cx="${x2}" cy="${y2}" r="2.8" fill="#4a2c16" opacity=".5"/>`; };
  const isH = (x, y) => S.hw[y][x] && y < 11 && !S.doors.some(d => d.d === 'H' && d.x === x && d.y === y);
  const isV = (x, y) => S.vw[y][x] && x < 9 && !S.doors.some(d => d.d === 'V' && d.x === x && d.y === y);
  for (let y = 0; y < 11; y++) for (let x = 0; x < 10; x++) if (isH(x, y) && !(x > 0 && isH(x - 1, y))) { let e = x; while (e + 1 < 10 && isH(e + 1, y)) e++; wall(cx(x), cy(y + 1), cx(e + 1), cy(y + 1), x * 13 + y * 7); }
  for (let x = 0; x < 9; x++) for (let y = 0; y < 12; y++) if (isV(x, y) && !(y > 0 && isV(x, y - 1))) { let e = y; while (e + 1 < 12 && isV(x, e + 1)) e++; wall(cx(x + 1), cy(y), cx(x + 1), cy(e + 1), x * 11 + y * 5 + 3); }
  w += st(`M${OX} ${OY}L${cx(10)} ${OY}L${cx(10)} ${cy(12)}L${OX} ${cy(12)}Z`, { w: 5.5, amp: .3, c: '#6b4426', seed: 9 });
  let dr = '';
  S.doors.forEach((d, i) => {
    const rr = d.d === 'V' ? [cx(d.x + 1) - 4, cy(d.y) + 4, 8, CS - 8] : [cx(d.x) + 4, cy(d.y + 1) - 4, CS - 8, 8];
    const p = `M${rr[0]} ${rr[1]}L${rr[0] + rr[2]} ${rr[1]}L${rr[0] + rr[2]} ${rr[1] + rr[3]}L${rr[0]} ${rr[1] + rr[3]}Z`;
    dr += `<path d="${p}" fill="${d.open ? '#d0a878' : '#8c5c2c'}"/>` + st(p, { w: 1.2, amp: .4, c: '#3a2010', seed: 70 + i });
    if (d.lock && !d.open) { const [kx, ky] = d.d === 'V' ? [cx(d.x + 1) - 9, cy(d.y) + CS / 2 - 9] : [cx(d.x) + CS / 2 - 9, cy(d.y + 1) - 9]; dr += `<circle cx="${kx + 9}" cy="${ky + 9}" r="9.5" fill="#fbf5e6" stroke="#8c5c2c" stroke-width="1"/>` + PR.sym('key', kx + 1, ky + 1, 16, null, 91); }
  });
  let fills = '', lines = '';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) {
    const c = S.cells[y][x], X = cx(x) + 5, Y = cy(y) + 5, sd = (S.seed % 9973) + x * 101 + y * 37 + S.floor * 7;
    const k = ICON_OF[c.t]; if (!k) continue;
    const p = PR.parts(k, X, Y, 24, c.t === 'p' ? 'blue' : undefined, sd); fills += p.fill; lines += p.line;
  }
  s += `<g filter="url(#wcp)">${wf}</g><g filter="url(#inkf)">${wl}</g>`;
  s += `<g filter="url(#wallf)">${w}</g>${dr}`;
  s += `<g filter="url(#wcp)">${fills}</g><g filter="url(#inkf)">${lines}</g>`;
  s += `<path d="M${cx(5)} ${OY}V${cy(12)}M${OX} ${cy(6)}H${cx(10)}" stroke="#c9a77a" stroke-width=".8" stroke-dasharray="2 3"/>`;
  s += `<path d="M${SW / 2 - .6} 6V${SH - 6}" stroke="#fff" stroke-width="1.2" opacity=".35"/><path d="M${SW / 2 + .6} 6V${SH - 6}" stroke="#8a6a3a" stroke-width=".8" opacity=".18"/>`;
  return { s, txt };
}
let printedURL = '';
function printedImage(content) {
  const defs = ['wcp', 'inkf', 'wallf', 'stain', 'papr'].map(id => { const f = document.getElementById(id); return f ? f.outerHTML : ''; }).join('') + $('sheetg').outerHTML;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" width="${SW * 3}" height="${SH * 3}"><defs>${defs}</defs><rect x="0" y="0" width="${SW}" height="${SH}" rx="6" fill="url(#sheetg)"/><rect x="0" y="0" width="${SW}" height="${SH}" rx="6" filter="url(#papr)"/><rect x="4" y="4" width="${SW - 8}" height="${SH - 8}" rx="4" fill="none" stroke="#7a5230" stroke-width="2.4"/><rect x="8" y="8" width="${SW - 16}" height="${SH - 16}" rx="3" fill="none" stroke="#b5875a" stroke-width=".8"/>${content}</svg>`;
  if (printedURL) URL.revokeObjectURL(printedURL);
  printedURL = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  return printedURL;
}
const SEC_THEME = { s1: ['entry', 'entry'], s2: ['entry', 'entry'], m1: ['crypt', 'skull'], m2: ['water', 'wave'], m3: ['market', 'merchant'], m4: ['armory', 'rack'], t1: ['stairs', 'stairs'], t2: ['stairs', 'stairs'], b1: ['lair', 'altar'], b2: ['lair', 'altar'] };
const _mc = document.createElement('canvas').getContext('2d');
function tw(t, px, w, fam) { _mc.font = `${w || 800} ${px}px ${fam || "'Shippori Mincho B1','Zen Kaku Gothic New',sans-serif"}`; return _mc.measureText(t).width; }
function fitText(t, max, px, min) { let p = px; while (p > (min || 11) && tw(t, p) > max) p -= .5; return p; }
function folded(i) {
  const qx = i % 2, qy = i >> 1, x = cx(qx * 5), y = cy(qy * 6), W = 5 * CS, H = 6 * CS, sec = S.secs[i], th = SEC_THEME[sec.id] || ['entry', 'stairs'];
  let s = `<g class="fold" data-s="${i}"><rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#cbb48a"/><path d="M${x + W - 46} ${y + H}L${x + W} ${y + H - 46}V${y + H}Z" fill="#7a5a3a" opacity=".35"/><path d="M${x} ${y}H${x + W}V${y + H - 46}L${x + W - 46} ${y + H}H${x}Z" fill="#e6d6b4"/>`;
  s += `<path d="M${x} ${y}H${x + W}V${y + H - 46}L${x + W - 46} ${y + H}H${x}Z" filter="url(#papr)" opacity=".9"/>`;
  let ghost = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const cell = S.cells[qy * 6 + r][qx * 5 + c], k = ICON_OF[cell.t]; if (!k) continue; ghost += PR.parts(k, x + (4 - c) * CS + 5, y + r * CS + 5, 24, 'none', (qx * 5 + c) * 31 + r).fill; }
  s += `<g opacity=".16" transform="translate(${2 * x + W} 0) scale(-1 1)" filter="url(#wcp)">${ghost}</g>`;
  s += A.stroke(`M${x + 8} ${y + 8}L${x + W - 8} ${y + 8}L${x + W - 8} ${y + H - 50}L${x + W - 50} ${y + H - 8}L${x + 8} ${y + H - 8}Z`, { w: 1.1, amp: .6, c: '#a2845a', seed: 300 + i });
  s += A.stroke(`M${x + 13} ${y + 13}L${x + W - 13} ${y + 13}L${x + W - 13} ${y + H - 54}L${x + W - 54} ${y + H - 13}L${x + 13} ${y + H - 13}Z`, { w: .6, amp: .5, c: '#a2845a', seed: 310 + i });
  const mx = x + W / 2 - 4, my = y + H / 2 - 22;
  s += A.stroke(A.circ(mx, my, 34), { w: 1.2, amp: .6, c: '#8a6a3a', seed: 320 + i }) + A.stroke(A.circ(mx, my, 28), { w: .6, amp: .5, c: '#8a6a3a', seed: 330 + i });
  for (let k = 0; k < 16; k++) { const an = k * Math.PI / 8, r1 = 34, r2 = k % 2 ? 38 : 42; s += `<path d="M${(mx + Math.cos(an) * r1).toFixed(1)} ${(my + Math.sin(an) * r1).toFixed(1)}L${(mx + Math.cos(an) * r2).toFixed(1)} ${(my + Math.sin(an) * r2).toFixed(1)}" stroke="#8a6a3a" stroke-width="1"/>`; }
  if (th[1] === 'wave') { let d = ''; for (let k = 0; k < 3; k++) { d += `M${mx - 20} ${my - 8 + k * 9}`; for (let q = 0; q < 4; q++) d += `q5 -5 10 0`; } s += A.stroke(d, { w: 2, amp: .4, c: '#2f7cb0', seed: 740 + i }); }
  else s += `<g opacity=".85">${PR.sym(th[1], mx - 22, my - 22, 44, 'none', 700 + i)}</g>`;
  const t1 = Tp('sec.' + th[0]);
  s += `<text x="${mx}" y="${my + 64}" class="pf" font-weight="800" font-size="${fitText(t1, W - 24, 15, 12)}" fill="#6a4a2a" text-anchor="middle">${t1}</text>`;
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
  const segs = []; let st = route[0], dir = null;
  for (let i = 1; i < route.length; i++) { const p = route[i - 1], q = route[i]; const d = (q[0] - p[0]) + ',' + (q[1] - p[1]); if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) !== 1) { st = q; dir = null; continue; } if (dir && d !== dir) { segs.push([st, p]); st = p; } dir = d; }
  if (route.length > 1) segs.push([st, route[route.length - 1]]);
  return segs;
}
function ink() {
  let s = '';
  const segs = routeD(view && view.rlen != null ? S.route.slice(0, view.rlen) : S.route);
  segs.forEach(([a, b], i) => s += pencil(arrowD(a, b), 1.8, { op: .5 + .5 * i / segs.length, seed: a[0] * 31 + a[1] * 7 + b[0] * 3 + i }));
  S.marks.forEach((m, i) => {
    const [x, y] = mid(m.x, m.y), c = INKC[m.c] || INKC.pencil;
    if (m.k === 'o') { s += A.stroke(A.ell(x, y, 15, 14), { w: 1.5, amp: 1.2, c, seed: i * 13 + 5 }); if (m.n) s += `<text x="${x + 5}" y="${y - 8}" font-size="12" class="hf" fill="${c}" stroke="#fbf5e6" stroke-width="2.4" paint-order="stroke">${m.n}</text>`; }
    else if (m.k === 'x') s += A.stroke(`M${x - 11} ${y - 11}L${x + 11} ${y + 11}M${x + 11} ${y - 11}L${x - 11} ${y + 11}`, { w: 2, amp: .9, c, seed: i * 7 + 3 });
    else if (m.k === 'fill') s += A.hatch(`M${x - 14} ${y - 14}L${x + 14} ${y - 14}L${x + 14} ${y + 14}L${x - 14} ${y + 14}Z`, { gap: 2.3, ang: 35, c, op: .7, w: 1.3, seed: i + 4 });
    else if (m.k === 'tick') s += A.stroke(`M${x + 3} ${y - 9}L${x + 7} ${y - 4}L${x + 15} ${y - 15}`, { w: 1.7, c, seed: i });
  });
  if (S.shadow && S.shadow.trail.length > 1) s += A.stroke('M' + S.shadow.trail.map(p => mid(...p).join(' ')).join('L'), { w: 2.2, c: '#b02a20', amp: 1.4, op: .85, seed: 77 });
  return `<g filter="url(#pgrain)">${s}</g>`;
}
function boxes(x, y, n, used, o) {
  o = o || {}; const w = o.w || 11.5, gap = o.gap || 2.4; let s = '';
  for (let i = 0; i < n; i++) {
    const bx = x + i * (w + gap), extra = o.base != null && i >= o.base;
    s += extra ? A.stroke(`M${bx} ${y}L${bx + w} ${y}L${bx + w} ${y + w}L${bx} ${y + w}Z`, { w: 1, amp: .5, c: '#2c2a28', seed: i * 3 + 1 }) : `<rect x="${bx}" y="${y}" width="${w}" height="${w}" rx="1.5" fill="#fffdf6" stroke="#8a6a3a" stroke-width=".9"/>`;
    if (i < used) s += o.x ? A.stroke(`M${bx + 2} ${y + 2}L${bx + w - 2} ${y + w - 2}M${bx + w - 2} ${y + 2}L${bx + 2} ${y + w - 2}`, { w: 1.4, amp: .5, c: '#c0392b', seed: i + (o.seed || 0) }) : A.stroke(`M${bx + 1.5} ${y + w - 1.5}L${bx + w - 1} ${y + 1.5}`, { w: 1.5, amp: .6, c: '#2c2a28', seed: i + (o.seed || 0) });
    if (o.every && (i + 1) % o.every === 0 && i < n - 1) s += `<path d="M${bx + w + gap / 2} ${y - 2}V${y + w + 2}" stroke="#8a6a3a" stroke-width=".7"/>`;
  }
  return s;
}
const pico = (k, x, y, sz) => `<svg x="${x}" y="${y}" width="${sz}" height="${sz}" viewBox="0 0 24 24" style="color:${SCOL[k]}">${SYM[k]}</svg>`;
function topRows() {
  const L = 14, Rr = SW - 14, FS = 13;
  const lab = Math.max(tw(Tp('m.torch'), FS), tw(Tp('m.hp'), FS)) + 20;
  let s = `<g class="pf" font-weight="800" font-size="${FS}" fill="#5a3a1a">`;
  const fl = Tp('m.floor', { n: S.floor, m: S.floors }), fw = tw(fl, 13) + 8;
  // 1行目：松明（足した欄は鉛筆の手描き）＋右に階
  s += `<text x="${L}" y="21" fill="${disp.torch <= 3 ? '#b02a20' : '#5a3a1a'}">${Tp('m.torch')}</text>${pico('torch', L + lab - 18, 8.5, 14)}`;
  const tStep = Math.min(14.6, (Rr - fw - (L + lab + 2)) / S.torchMax);
  s += `<g id="torchRow">${boxes(L + lab + 2, 10, S.torchMax, S.torchMax - disp.torch, { every: 5, w: tStep - 2.2, gap: 2.2, seed: 3, base: R.torch[S.floor - 1] })}</g>`;
  if (disp.torch <= 0) { const bx = L + lab + 2, bw = tStep * S.torchMax, t = Tp('m.dark'), fsD = fitText(t, bw - 10, 13), dw = Math.min(bw, tw(t, fsD) + 14); s += `<rect x="${(bx + bw / 2 - dw / 2).toFixed(1)}" y="7" width="${dw.toFixed(1)}" height="18" rx="4" fill="#b02a20"/><text x="${(bx + bw / 2).toFixed(1)}" y="20.5" text-anchor="middle" font-size="${fsD}" fill="#fff4e0">${t}</text>`; }
  s += `<text x="${Rr}" y="21" text-anchor="end">${fl}</text>`;
  // 2行目：体力＋月の欄
  s += `<text x="${L}" y="41">${Tp('m.hp')}</text>${pico('hp', L + lab - 18, 29, 14)}`;
  s += `<g id="hpRow">${boxes(L + lab + 2, 30.5, S.hpMax, S.hpMax - disp.hp, { x: 1, w: 12, gap: 2.4, every: 5, seed: 9, base: R.hp })}</g>`;
  const rr = '×' + S.rerolls, rl = Tp('m.s3'), rw = tw(rl, 11, 700) + tw(rr, 15, 600, "'Klee One'") + 26;
  s += pico('quill', Rr - rw, 29, 15) + `<text x="${Rr - rw + 19}" y="42" class="hf" font-size="15" fill="#2c2a28" font-weight="600">${rr}</text><text x="${Rr}" y="41.5" text-anchor="end" font-size="11" font-weight="700" fill="#8a6a3a">${rl}</text>`;
  // 3行目：銀貨・薬・鍵
  const stats = [['coin', S.silver], ['flask', '×' + S.potions], ['key', S.key ? '✓' : '—']];
  const cw = (Rr - L) / stats.length;
  stats.forEach(([k, v], i) => {
    const x = L + i * cw; s += k === 'flask' || k === 'key' ? PR.sym(k === 'flask' ? 'potion' : 'key', x, 47.5, 17, 'blue', 40 + i) : pico(k, x + 1, 49, 15);
    s += `<text x="${x + 22}" y="62" class="hf" font-size="15" fill="#2c2a28" font-weight="600">${v}</text><text x="${x + 22 + tw(String(v), 15, 600, "'Klee One'") + 5}" y="61.5" font-size="11" font-weight="700" fill="#8a6a3a" opacity=".9">${Tp('m.s' + i)}</text>`;
  });
  return s + '</g>';
}
function legendRow() {
  const y = SH - 16, items = [['o', 'gold', 'lg.o'], ['x', 'red', 'lg.x'], ['tick', 'green', 'lg.v'], ['arrow', 'pencil', 'lg.a']];
  let s = `<g class="pf" font-size="11.5" font-weight="700" fill="#7a5a3a">`, x = 16;
  const tot = items.reduce((a, it) => a + 18 + tw(Tp(it[2]), 11.5, 700) + 14, 0) - 14; x = (SW - tot) / 2;
  items.forEach(([k, c, t], i) => {
    const col = INKC[c], my = y - 4;
    if (k === 'o') s += A.stroke(A.ell(x + 7, my, 6.5, 6), { w: 1.3, amp: .6, c: col, seed: 5 });
    else if (k === 'x') s += A.stroke(`M${x + 2} ${my - 5}L${x + 12} ${my + 5}M${x + 12} ${my - 5}L${x + 2} ${my + 5}`, { w: 1.6, amp: .5, c: col, seed: 6 });
    else if (k === 'tick') s += A.stroke(`M${x + 1} ${my}L${x + 5} ${my + 5}L${x + 13} ${my - 6}`, { w: 1.6, c: col, seed: 7 });
    else s += A.stroke(`M${x} ${my}L${x + 13} ${my}M${x + 9} ${my - 3.5}L${x + 13} ${my}L${x + 9} ${my + 3.5}`, { w: 1.5, amp: .5, c: col, seed: 8 });
    s += `<text x="${x + 18}" y="${y}">${Tp(t)}</text>`; x += 18 + tw(Tp(t), 11.5, 700) + 14;
  });
  return s + '</g>';
}
function pawnSVG(c, r) {
  const [x, y] = mid(c, r);
  return `<g class="pawn" style="transform:translate(${x}px,${y}px)"><ellipse cx="0" cy="9" rx="10" ry="4" fill="#000" opacity=".3"/><path d="M-8 9Q-8 1 -3 -1Q-6 -5 -5 -9Q0 -15 5 -9Q6 -5 3 -1Q8 1 8 9Z" fill="#7b5a3c" stroke="#2a1d14" stroke-width="1.1"/><path d="M-4 -9Q-2 -12 1 -11" stroke="#d8b890" stroke-width="1.2" fill="none"/></g>`;
}
function foesSVG() {
  let s = '';
  S.foes.forEach(f => {
    if (f.hp <= 0 || !S.secs[E.secOf(f.x, f.y)].open) return;
    const X = cx(f.x) + 5, Y = cy(f.y) + 5, ic2 = f.grave && !f.known ? 'remains' : f.known ? PR.FOE_ICON[f.kind] : PR.LV_ICON[f.lv];
    s += `<g class="foe" data-id="${f.id}">` + PR.sym(ic2, X, Y, 24, null, f.id * 17);
    if (!(f.grave && !f.known)) s += badge(cx(f.x) + CS - 7, cy(f.y) + 8, f.known ? f.hp : f.lv, f.known ? '#f6c8b8' : '#f6efe0');
    if (f.awake) s += `<text x="${cx(f.x) + 3}" y="${cy(f.y) + 13}" font-size="14" class="hf" fill="#c0392b">!</text>`;
    s += `</g>`;
  });
  if (S.shadow) { const [x, y] = mid(S.shadow.x, S.shadow.y); s += `<g class="shadow"><circle cx="${x}" cy="${y}" r="15" fill="#1a1020" opacity=".55"/><circle cx="${x}" cy="${y - 8}" r="4.2" fill="#08060c"/><path d="M${x - 8} ${y + 11}Q${x - 9} ${y - 3} ${x} ${y - 3.5}Q${x + 9} ${y - 3} ${x + 8} ${y + 11}L${x + 4.5} ${y + 7.5}L${x} ${y + 11.5}L${x - 4.5} ${y + 7.5}Z" fill="#08060c"/></g>`; }
  return s;
}
// ---- 届く所の色分け：3個のダイスを小さい順に 緑・青・橙。マスの色＝そこへ行くのに使う目 ----
const BAND = ['#2e9a4a', '#2a6fb0', '#d9822b'];
function ranks(dd) { dd = dd || S.dice; const u = [...new Set(dd)].sort((a, b) => a - b); return dd.map(n => u.indexOf(n)); }
const canAct = () => S && !S.over && S.stage === 0 && !E.top(S) && !busy;
function foeOpt(f) {
  const o = O.foes[f.id]; if (!o) return null;
  if (sel < 0 || o.die === -1) return { die: o.die === -1 ? sel : o.die, c: o.c };
  const st = E.standFor(S, f, O.per[sel]); return st ? { die: sel, c: st.c } : null;
}
function hintsSVG() {
  if (!canAct()) return '';
  const rk = ranks(); let s = '', chips = '';
  const cells = sel >= 0 ? O.per[sel] : O.cells;
  for (const k in cells) {
    const c = cells[k]; if (c.c === 0) continue; const [x, y] = k.split(',').map(Number), col = BAND[rk[sel >= 0 ? sel : c.die]], feat = E.feature(S, x, y) || !S.secs[E.secOf(x, y)].open;
    s += `<rect x="${cx(x) + 2.5}" y="${cy(y) + 2.5}" width="${CS - 5}" height="${CS - 5}" rx="5" fill="${col}" opacity="${feat ? .2 : .13}"/>`;
    if (feat) s += `<rect class="pulse" x="${cx(x) + 2.5}" y="${cy(y) + 2.5}" width="${CS - 5}" height="${CS - 5}" rx="5" fill="none" stroke="${col}" stroke-width="2"/>`;
    const mt = S.secs[E.secOf(x, y)].open && E.feature(S, x, y) ? E.MATCH[S.cells[y][x].t] : 0, dU = sel >= 0 ? sel : c.die;
    if (mt && S.dice.some((n, i) => i !== dU && n === mt)) chips += `<g class="mchip"><circle cx="${cx(x) + CS - 6}" cy="${cy(y) + 6}" r="8.5" fill="#fffdf6" stroke="#c99a1e" stroke-width="1.6"/>${pico(D.FACE[mt], cx(x) + CS - 12.5, cy(y) - .5, 13)}</g>`;
    else s += `<circle cx="${cx(x) + CS / 2}" cy="${cy(y) + CS / 2}" r="2.6" fill="${col}" opacity=".75"/>`;
  }
  S.foes.forEach(f => {
    if (f.hp <= 0) return; const o = foeOpt(f); if (!o) return;
    const [x, y] = mid(f.x, f.y), col = o.die >= 0 && o.c > 0 ? BAND[rk[o.die]] : '#c0392b';
    s += `<circle class="pulse" cx="${x}" cy="${y}" r="16" fill="none" stroke="#c0392b" stroke-width="2.2"/>` + (col !== '#c0392b' ? `<circle cx="${x}" cy="${y}" r="19" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="3 3"/>` : '');
    if (f.known) { const kept = S.dice.filter((n, i) => i !== o.die), h = E.hitsOf(S, f, kept).total; s += `<g class="pf"><rect x="${x - 15}" y="${y + 10}" width="30" height="14" rx="7" fill="#c0392b"/><text x="${x}" y="${y + 21}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">${h > 0 ? '−' + h : '0'}</text></g>`; }
  });
  const [px, py] = mid(S.x, S.y); s += `<circle cx="${px}" cy="${py}" r="15.5" fill="none" stroke="#5a3a1a" stroke-width="1.2" stroke-dasharray="2 3" opacity=".7"/>`;
  return s + chips;
}
// 扉は、折り返した区画との境目でも見えるように上から描く（どこから入れるかが最初から分かる）
function doorsOver() {
  let s = '';
  S.doors.forEach((d, i) => {
    const a = E.secOf(d.x, d.y), b = d.d === 'V' ? E.secOf(d.x + 1, d.y) : E.secOf(d.x, d.y + 1); if (S.secs[a].open && S.secs[b].open) return;
    const rr = d.d === 'V' ? [cx(d.x + 1) - 5, cy(d.y) + 4, 10, CS - 8] : [cx(d.x) + 4, cy(d.y + 1) - 5, CS - 8, 10];
    const p = `M${rr[0]} ${rr[1]}L${rr[0] + rr[2]} ${rr[1]}L${rr[0] + rr[2]} ${rr[1] + rr[3]}L${rr[0]} ${rr[1] + rr[3]}Z`;
    s += `<path d="${p}" fill="${d.lock && !d.open ? '#8c5c2c' : '#d0a878'}"/>` + A.stroke(p, { w: 1.3, amp: .4, c: '#3a2010', seed: 170 + i });
    if (d.lock && !d.open) { const [kx, ky] = d.d === 'V' ? [cx(d.x + 1) - 9, cy(d.y) + CS / 2 - 9] : [cx(d.x) + CS / 2 - 9, cy(d.y + 1) - 9]; s += `<circle cx="${kx + 9}" cy="${ky + 9}" r="9.5" fill="#fbf5e6" stroke="#8c5c2c" stroke-width="1"/>` + PR.sym('key', kx + 1, ky + 1, 16, null, 91); }
  });
  return s;
}
let printedCache = null, printedKey = '';
function drawSheet() {
  if (!S) return;
  const pk = JSON.stringify([S.seed, S.floor, S.doors.map(d => d.open), LANG]);
  if (pk !== printedKey) { printedKey = pk; const p = printed(); printedCache = { url: printedImage(p.s), txt: p.txt }; }
  let s = `<image href="${printedCache.url}" x="0" y="0" width="${SW}" height="${SH}" preserveAspectRatio="none"/>`;
  s += `<g filter="url(#print)">${topRows()}${legendRow()}</g>`;
  S.secs.forEach((sec, i) => { if (!sec.open) s += folded(i); });
  s += doorsOver();
  s += `<g id="inkL">${ink()}</g>`;
  s += `<g id="fxL">${hintsSVG()}<g id="hov"></g>${foesSVG()}${view && view.pos ? pawnSVG(view.pos[0], view.pos[1]) : pawnSVG(S.x, S.y)}</g>`;
  s += `<rect id="hit" x="${OX}" y="${OY}" width="${10 * CS}" height="${12 * CS}" fill="transparent"/>`;
  $('sheet').innerHTML = s;
}

// ================= 卓：ダイスとカード =================
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
function dieHTML(n, cls, tag) {
  return `<${tag || 'span'} class="die ${cls || ''}"><span class="pips">${PIPS[n].map(([x, y]) => `<b style="left:${x}%;top:${y}%"></b>`).join('')}</span><svg class="dsym" viewBox="0 0 24 24" style="color:${SCOL[D.FACE[n]]}">${SYM[D.FACE[n]]}</svg></${tag || 'span'}>`;
}
function symCap(n) {
  const f = D.FACE[n];
  if (f === 'skull' && E.has(S, 'charm')) return T('cap.charm'); if (f === 'coin' && E.has(S, 'gloves')) return T('cap.gloves');
  if (f === 'torch' && E.has(S, 'lantern')) return T('cap.lantern'); if (f === 'shield' && E.has(S, 'tower')) return T('cap.tower');
  if (f === 'moon' && (E.has(S, 'ring') || S.bless.includes('edge'))) return T('cap.ring');
  return T('cap.' + f);
}
const capHTML = n => { const w = WHERE[D.FACE[n]]; return (w ? `<svg class="capi" viewBox="0 0 24 24">${PR.sym(w, 0, 0, 24, null, 5)}</svg>` : '') + symCap(n); };
// 紋章が合うマスの小さな絵（ダイスの説明と、地図の上の札に使う）
const WHERE = { skull: 'bones', coin: 'chest', torch: 'candle', moon: 'altar' };
function drawTray(rolling) {
  if (!S) return;
  const dd = view ? view.dice : S.dice, rk = ranks(dd), act = canAct();
  $('dice').innerHTML = dd.map((n, i) => `<div class="dslot${sel === i ? ' sel' : ''}${view && view.used != null ? (view.used === i ? ' gone' : ' kept') : ''}" style="--band:${BAND[rk[i]]}"><button type="button" data-i="${i}" class="die${rolling ? ' rolling' : ''}" style="animation-delay:${i * 70}ms" aria-label="${n}"><span class="pips">${PIPS[n].map(([x, y]) => `<b style="left:${x}%;top:${y}%"></b>`).join('')}</span><svg class="dsym" viewBox="0 0 24 24" style="color:${SCOL[D.FACE[n]]}">${SYM[D.FACE[n]]}</svg></button><span class="dcap">${sel === i ? T('cap.move', { n: n + (E.has(S, 'boots') ? 1 : 0) }) : capHTML(n)}</span></div>`).join('') +
    `<button type="button" id="bRe" class="reroll"${S.rerolls > 0 && act ? '' : ' disabled'}>${ic('quill', 18)}<span>${T('ui.reroll')}</span><b>×${S.rerolls}</b></button>`;
  $('hint').innerHTML = `<span>${hintText()}</span>`;
  $('faces').innerHTML = `<h4>${T('ui.faces')}</h4>` + [1, 2, 3, 4, 5, 6].map(n => `<span class="${dd.some((d, i) => d === n && !(view && view.used === i)) ? 'on' : ''}">${dieHTML(n, 'sm')}<small>${capHTML(n)}</small></span>`).join('');
  drawTable();
}
function hintText() {
  if (!S || S.over) return '';
  if (sel >= 0) return T('h.sel', { n: S.dice[sel] + (E.has(S, 'boots') ? 1 : 0) });
  if (O && Object.values(O.foes).some(o => o.die === -1)) return T('h.adj');
  return T(S.turn <= 3 && S.floor === 1 ? 'h.first' : 'h.go');
}
// ---- カード ----
const FAM = { foe: '#a8322a', gear: '#b98a1e', moon: '#6a4a9a', loot: '#3a8a5a', bone: '#7d766a', trap: '#5e6068', camp: '#d0661a', shop: '#7a4aa8', stairs: '#7a5a3a', item: '#3f7fae' };
const FAMBG = { gear: ['#f7eccd', '#e3cf9c'], moon: ['#e9e2f6', '#b9a8dc'], loot: ['#e6f1df', '#bcd6ae'], bone: ['#efeadd', '#cfc7b4'], trap: ['#e8e6e2', '#bdb9b2'], camp: ['#fbe9cf', '#eec28c'], stairs: ['#f1e6cc', '#d6c19a'], item: ['#dfeef7', '#a9cbe2'] };
const EMB = { // カードの絵に使う記号
  blade: 'blade', hammer: 'hammer', bow: 'bow', mail: 'mail', tower: 'tower', gloves: 'gloves', lantern: 'lantern', charm: 'charm', ring: 'ring', boots: 'boots', rope: 'rope', lens: 'lens',
  full: 'fullmoon', path: 'candle', rain: 'coin', edge: 'crescent', veil: 'ghost', chart: 'map', echo: 'quill', tide: 'heart',
  purse: 'purse', coins: 'coin', vial: 'potion', stub: 'candle', shard: 'crescent', bats: 'bat', scrap: 'map',
  bsilver: 'coin', curse: 'skull', strike: 'bones', bquill: 'quill', spikes: 'spikes', dart: 'dart', pit: 'pit',
  camp: 'camp', stairs: 'stairs', potion: 'potion', key: 'key', altar: 'altar',
};
// o = { fam, art（絵の id）か emb（記号）, name, tag（右上の札）, body（下半分の HTML）, mini }
function cardHTML(o) {
  const col = FAM[o.fam] || '#7a5a3a', bg = FAMBG[o.fam] || FAMBG.gear;
  const top = o.art ? CD.art(o.art) : `<div class="emb" style="background:radial-gradient(90% 80% at 50% 38%,${bg[0]},${bg[1]})"><svg viewBox="0 0 48 48"><rect x="2.5" y="2.5" width="43" height="43" rx="3" fill="none" stroke="${col}" stroke-width=".5" opacity=".55"/><rect x="4.5" y="4.5" width="39" height="39" rx="2" fill="none" stroke="${col}" stroke-width=".25" opacity=".55"/>${PR.sym(EMB[o.emb] || 'qmark', 9, 10, 30, o.emb === 'vial' || o.emb === 'potion' ? 'blue' : null, 71)}</svg></div>`;
  return `<div class="pcard${o.mini ? ' mini' : ''}${o.cls ? ' ' + o.cls : ''}" style="--fam:${col}"><div class="pc-art">${top}</div>` +
    (o.mini ? (o.tag != null ? `<span class="pc-n">${o.tag}</span>` : '') : `<div class="pc-name"><i></i><span>${o.name}</span>${o.tag != null ? `<em>${o.tag}</em>` : ''}</div><div class="pc-body">${o.body || ''}</div>`) + `</div>`;
}
const hearts = n => n > 0 ? `<span class="hearts">${ic('hp').repeat(n)}</span>` : '0';
function hpBoxes(max, hp, fresh) { let s = '<span class="hpb">'; for (let i = 0; i < max; i++) s += `<i class="${i >= hp ? (i < hp + (fresh || 0) ? 'x new' : 'x') : ''}"></i>`; return s + '</span>'; }
function foeCard(f, o) {
  o = o || {}; const F = D.FOES[f.kind], g = E.guardOf(f);
  let body = `<div class="row"><b>${T('c.guard')}</b><span class="gd">${g}</span><small>${T('c.guard.d', { n: g })}</small></div>` +
    `<div class="row"><b>${T('c.hp')}</b>${hpBoxes(f.hpMax, f.hp, o.fresh)}</div>` +
    `<div class="row"><b>${T('c.atk')}</b>${F.cycle ? F.cycle.map((a, i) => `<span class="cyc${i === f.round % F.cycle.length ? ' on' : ''}">${ic('hp')}${a}</span>`).join('<u>→</u>') : hearts(F.atk)}</div>` +
    (F.trait || F.boss ? `<div class="note">${T('trait.' + (F.boss ? 'boss' : F.trait))}</div>` : '');
  return cardHTML({ fam: 'foe', art: F.art, name: T('foe.' + f.kind), tag: o.mini ? hpBoxes(f.hpMax, f.hp) : 'Lv' + F.lv, body, mini: o.mini, cls: o.cls });
}
const simple = (fam, id, o) => cardHTML(Object.assign({ fam, emb: id, name: T(fam + '.' + id), body: `<div class="desc">${T(fam + '.' + id + '.d')}</div>` }, o || {}));
function drawTable() {
  const el = $('table'); let s = '';
  S.foes.filter(f => f.hp > 0 && f.awake).forEach(f => s += `<button type="button" class="slot hot" data-k="foe" data-id="${f.id}">${foeCard(f, { mini: 1 })}</button>`);
  for (let i = 0; i < D.GEAR_MAX; i++) { const g = S.gear[i]; s += g ? `<button type="button" class="slot" data-k="gear" data-id="${g}">${simple('gear', g, { mini: 1 })}</button>` : `<span class="slot empty"><i>${i === S.gear.length ? T('ui.gearslot') : ''}</i></span>`; }
  if (S.potions > 0) s += `<button type="button" class="slot" data-k="potion">${cardHTML({ fam: 'item', emb: 'potion', mini: 1, tag: '×' + S.potions })}</button>`;
  if (S.key) s += `<button type="button" class="slot" data-k="key">${cardHTML({ fam: 'gear', emb: 'key', mini: 1 })}</button>`;
  S.bless.forEach(b => s += `<button type="button" class="slot" data-k="moon" data-id="${b}">${simple('moon', b, { mini: 1 })}</button>`);
  if (S.veil) s += `<button type="button" class="slot" data-k="moon" data-id="veil">${simple('moon', 'veil', { mini: 1 })}</button>`;
  s += `<button type="button" class="slot pile" data-k="pile"><span class="stack"><i></i><i></i><i></i></span><b>${S.pile.length}</b><small>${T('ui.pile')}</small></button>`;
  el.innerHTML = s;
}
function render(rolling) { O = canActBase() ? E.options(S) : null; drawSheet(); drawTray(rolling); }
const canActBase = () => S && !S.over && S.stage === 0 && !E.top(S);

// ================= 重ねる画面（カード・選択・結果） =================
let ovStack = [];
function openOv(html, cls) {
  const d = document.createElement('div'); d.className = 'ov ' + (cls || ''); d.innerHTML = `<div class="ovin">${html}</div>`; document.body.appendChild(d); ovStack.push(d);
  requestAnimationFrame(() => d.classList.add('in')); return d;
}
function closeOv(d) { d = d || ovStack[ovStack.length - 1]; if (!d) return; ovStack = ovStack.filter(x => x !== d); d.classList.remove('in'); d.classList.add('out'); setTimeout(() => d.remove(), 220); }
const btn = (label, cls, sub) => `<button type="button" class="btn ${cls || ''}">${label}${sub ? `<small>${sub}</small>` : ''}</button>`;
// カードを見せて、ボタンのどれかが押されるのを待つ
function ask(html, buttons, cls, free) {
  return new Promise(res => {
    const d = openOv(html + `<div class="btns${buttons.length === 1 ? ' one' : ''}">${buttons.join('')}</div>`, cls);
    if (free) { d._free = () => { closeOv(d); res(-1); }; d.addEventListener('click', e => { if (e.target === d || e.target.classList.contains('ovin')) d._free(); }); }
    d.querySelectorAll('.btns .btn').forEach((b, i) => b.addEventListener('click', () => { if (b.disabled) return; snd('ui'); closeOv(d); res(i); }));
  });
}
const flip = html => `<div class="flipw"><div class="flipc">${html}<div class="back"></div></div></div>`;
// 選ぶ場面：カードを並べ、タップで選んでから決める
function pickCards(title, cards, descs, okLabel, skip) {
  return new Promise(res => {
    let cur = -1;
    const d = openOv(`<h2 class="ovt">${title}</h2><div class="pick n${cards.length}">${cards.map((c, i) => `<button type="button" class="pk" data-i="${i}" style="animation-delay:${i * 90}ms">${c}</button>`).join('')}</div><div class="pdesc">${T('ui.pick')}</div><div class="btns">${skip ? btn(skip, 'ghost') : ''}${btn(okLabel, 'go')}</div>`, 'choice');
    const ok = d.querySelector('.btn.go'); ok.disabled = true;
    d.querySelectorAll('.pk').forEach(b => b.addEventListener('click', () => { cur = +b.dataset.i; snd('pick'); d.querySelectorAll('.pk').forEach(x => x.classList.toggle('on', x === b)); d.querySelector('.pdesc').innerHTML = descs[cur]; ok.disabled = false; }));
    ok.addEventListener('click', () => { if (cur < 0) return; snd('ui'); closeOv(d); res(cur); });
    const sk = d.querySelector('.btn.ghost'); if (sk) sk.addEventListener('click', () => { snd('ui'); closeOv(d); res(-1); });
    snd('card');
  });
}
async function askPending(p) {
  if (p.type === 'gear') return pickCards(T('p.' + p.src), p.opts.map(g => simple('gear', g)), p.opts.map(g => `<b>${T('gear.' + g)}</b>${T('gear.' + g + '.d')}`), T('ui.take'), T('p.gear.skip', { n: R.chestSilver }));
  if (p.type === 'drop') return pickCards(T('p.drop'), p.opts.map(g => simple('gear', g)), p.opts.map(g => `<b>${T('gear.' + g)}</b>${T('gear.' + g + '.d')}`), T('ui.drop'));
  if (p.type === 'bone') return pickCards(T('p.bone'), p.opts.map(m => simple('bone', m)), p.opts.map(m => `<b>${T('bone.' + m)}</b>${T('bone.' + m + '.d')}`), T('ui.take'));
  if (p.type === 'moon') return pickCards(T('p.altar'), p.opts.map(m => simple('moon', m)), p.opts.map(m => `<b>${T('moon.' + m)}</b>${T('moon.' + m + '.d')}`), T('ui.take'));
  if (p.type === 'camp') { snd('card'); return ask(flip(cardHTML({ fam: 'camp', emb: 'camp', name: T('p.camp'), body: `<div class="desc">${T('p.camp.d')}</div>` })), [btn(T('p.camp.rest'), '', T('p.camp.rest.d', { n: R.campHeal })), btn(T('p.camp.fuel'), '', T('p.camp.fuel.d', { n: R.campTorch }))], 'cardov'); }
  if (p.type === 'stairs') { snd('card'); const k = await ask(flip(cardHTML({ fam: 'stairs', emb: 'stairs', name: T('p.stairs'), body: `<div class="desc">${T('p.stairs.d')}</div>` })), [btn(T('p.stairs.no'), 'ghost'), btn(T('p.stairs.go'), 'go')], 'cardov'); return k === 1 ? 0 : 1; }
  if (p.type === 'boon') return ask(`<h2 class="ovt">${T('p.boon', { n: S.floor })}</h2><p class="ovp">${T('p.boon.d')}</p>`, [btn(T('p.boon.rest'), '', T('p.boon.rest.d', { n: R.boonHeal })), btn(T('p.boon.ready'), '', T('p.boon.ready.d'))], 'plain');
  if (p.type === 'shop') return shopOv();
  return 0;
}
function shopOv() {
  return new Promise(res => {
    const it = E.shopItems(S);
    const row = (o, i) => { const nm = o.k === 'gear' ? T('gear.' + o.id) : T('shop.' + o.k), ds = o.k === 'gear' ? T('gear.' + o.id + '.d') : T('shop.' + o.k + '.d', { n: o.k === 'oil' ? R.shop.oilTorch : R.potionHeal }), no = o.sold || S.silver < o.price;
      return `<button type="button" class="shopit${o.sold ? ' sold' : no ? ' poor' : ''}" data-i="${i}"><span class="si-ic">${cardHTML({ fam: o.k === 'gear' ? 'gear' : o.k === 'oil' ? 'camp' : 'item', emb: o.k === 'gear' ? o.id : o.k === 'oil' ? 'path' : 'potion', mini: 1 })}</span><span class="si-t"><b>${nm}</b><small>${ds}</small></span><span class="si-p">${o.sold ? T('shop.sold') : ic('coin', 16) + o.price}</span></button>`; };
    const d = openOv(`<div class="shophead"><div class="sh-art">${CD.art('peddler')}</div><div><h2 class="ovt">${T('p.shop')}</h2><p class="ovp">${T('p.shop.d')}</p><p class="purse">${ic('coin', 18)}<b>${S.silver}</b></p></div></div><div class="shoplist">${it.map(row).join('')}</div><div class="btns one">${btn(T('p.shop.leave'), 'go')}</div>`, 'shop');
    d.querySelectorAll('.shopit').forEach(b => b.addEventListener('click', () => { closeOv(d); res(+b.dataset.i); }));
    d.querySelector('.btn.go').addEventListener('click', () => { snd('ui'); closeOv(d); res(-1); });
  });
}

// ================= 出来事の演出 =================
function floatAt(x, y, html, cls) {
  const svg = $('sheet'), m = svg.getScreenCTM(); if (!m) return; const [sx, sy] = mid(x, y);
  const d = document.createElement('div'); d.className = 'fl ' + (cls || ''); d.innerHTML = html; d.style.left = (m.a * sx + m.e) + 'px'; d.style.top = (m.d * sy + m.f) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
}
function toast(html, cls) { const t = $('toast'); t.innerHTML = html; t.className = 'toast show ' + (cls || ''); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2000); }
function shake() { const s = $('sheetBox'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); }
function logLine(html) { const L = $('log'); if (!L) return; const p = document.createElement('div'); p.innerHTML = html; L.prepend(p); while (L.children.length > 30) L.lastChild.remove(); }
// 出来事 → 1行の文（カードの下の「起きたこと」や記録に出す）
function lineOf(e) {
  switch (e.t) {
    case 'hurt': return e.n > 0 ? T('l.hurt', { n: e.n }) + (e.blocked ? ' ' + T('l.blocked', { n: e.blocked }) : '') : e.blocked ? T('l.allblocked', { n: e.blocked }) : null;
    case 'heal': return e.n > 0 ? T('l.heal', { n: e.n }) : null;
    case 'torch': return e.n > 0 ? T('l.torch+', { n: e.n }) : e.n < 0 ? T('l.torch-', { n: -e.n }) : null;
    case 'kill': return T('l.kill', { name: T('foe.' + e.kind) }) + (e.loot ? ' ' + T('l.loot', { n: e.loot }) : '');
    case 'foeatk': return T('l.foeatk', { name: T('foe.' + e.kind), n: e.n });
    case 'stolen': return T('l.stolen');
    case 'relic': return T('l.relic');
    case 'gear': return T('l.gear', { name: T('gear.' + e.id) });
    case 'unfold': return T('l.unfold');
  }
  return null;
}
function applyDisp(e) { if (e.t === 'hurt') disp.hp = Math.max(0, disp.hp - e.n); else if (e.t === 'heal') disp.hp += e.n; else if (e.t === 'torch') disp.torch = Math.max(0, disp.torch + e.n); }
async function movePawn(path) {
  const g = document.querySelector('#sheet .pawn'), fx = $('hov'); if (!g) return;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = mid(...path[i]); g.style.transform = `translate(${x}px,${y}px)`;
    if (fx) fx.insertAdjacentHTML('beforeend', pencil(arrowD(path[i - 1], path[i]), 1.8, { seed: i * 9 }));
    if (i % 2) snd('pencil'); await sleep(85);
  }
}
async function play(ev) {
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    // 後ろに続く「結果」をまとめて拾う（カードの下に並べる）
    const take = set => { const out = []; while (i + 1 < ev.length && set.includes(ev[i + 1].t)) { const n = ev[++i]; applyDisp(n); out.push(n); } return out; };
    if (e.t === 'keep') { view.used = e.die; view.kept = e.kept; drawSheet(); drawTray(); await sleep(e.die >= 0 ? 140 : 60); }
    else if (e.t === 'move') { await movePawn(e.path); view.pos = null; view.rlen = null; }
    else if (e.t === 'door') { snd('page'); toast(T('l.door')); }
    else if (e.t === 'unfold') { const f = document.querySelector(`#sheet .fold[data-s="${e.s}"]`); snd('page'); if (f) { f.classList.add('peel'); await sleep(520); } logLine(T('l.unfold')); }
    else if (e.t === 'card') {
      const fx = take(['hurt', 'heal', 'torch']), lines = fx.map(lineOf).filter(Boolean);
      if (e.dodge) lines.unshift(T('l.dodge'));
      const bad = fx.some(x => x.t === 'hurt' && x.n > 0);
      snd(e.deck === 'trap' ? 'trap' : 'card'); if (bad) setTimeout(() => snd('hurt'), 700);
      logLine(`<b>${T(e.deck + '.' + e.id)}</b> ${lines.join(' ')}`);
      await ask(flip(simple(e.deck, e.id)) + keptStrip(e.deck === 'trap' ? D.TRAPS[e.id] : null) + (lines.length ? `<div class="res${bad ? ' bad' : ''}">${lines.map(l => `<p>${l}</p>`).join('')}</div>` : ''), [btn(T('ui.ok'), 'go')], 'cardov');
      drawSheet(); if (bad) shake();
    }
    else if (e.t === 'fight') {
      const f = S.foes.find(q => q.id === e.id), fx = take(['kill', 'relic', 'gear', 'endturn', 'foeatk', 'hurt', 'stolen']), dead = fx.some(x => x.t === 'kill'), bad = fx.some(x => x.t === 'hurt' && x.n > 0);
      const F = D.FOES[e.kind]; snd(e.first ? (F.boss ? 'growl' : 'card') : 'ui', { boss: F.boss });
      setTimeout(() => snd(e.total ? 'hit' : 'weak', { n: e.total * 3 }), e.first ? 900 : 300); if (dead) setTimeout(() => snd('slain'), e.first ? 1300 : 700); else if (bad) setTimeout(() => snd('hurt'), e.first ? 1500 : 900);
      const rows = e.rows.map(r => `<span class="fr ${r.h ? 'hit' : 'miss'}">${dieHTML(r.d, 'sm')}<b>${r.h ? T('f.hit', { n: r.h }) : T('f.miss')}</b></span>`).join('') +
        (e.pre ? `<span class="fr hit plus"><i>${T('gear.bow')}</i><b>${T('f.hit', { n: 1 })}</b></span>` : '') + (e.blade ? `<span class="fr hit plus"><i>${T('gear.blade')}</i><b>${T('f.hit', { n: 1 })}</b></span>` : '');
      const lines = fx.map(lineOf).filter(Boolean); if (!dead && !fx.some(x => x.t === 'foeatk')) lines.push(T('l.away'));
      logLine(`<b>${T('foe.' + e.kind)}</b> ${T('l.dealt', { n: e.total })} ${lines.join(' ')}`);
      const card = foeCard(Object.assign({}, f, { hp: e.hp, round: Math.max(0, f.round - (fx.some(x => x.t === 'foeatk') ? 1 : 0)) }), { fresh: e.total });
      await ask((e.first ? flip(card) : card) + `<div class="frow">${rows}</div><div class="res${dead ? ' good' : bad ? ' bad' : ''}"><p class="big">${T('l.dealt', { n: e.total })}</p>${lines.map(l => `<p>${l}</p>`).join('')}</div>`, [btn(T('ui.ok'), 'go')], 'cardov fight');
      drawSheet(); drawTable(); if (bad) shake();
    }
    else if (e.t === 'foeatk') { const f = S.foes.find(q => q.id === e.id), h = take(['hurt', 'stolen']); snd('hurt'); shake(); if (f) floatAt(f.x, f.y, T('l.foeatk', { name: T('foe.' + e.kind), n: e.n }), 'bad'); logLine(lineOf(e) + ' ' + h.map(lineOf).filter(Boolean).join(' ')); drawSheet(); await sleep(650); }
    else if (e.t === 'hurt') { applyDisp(e); if (e.n > 0) { snd('hurt'); shake(); floatAt(S.x, S.y, `${ic('hp')}−${e.n}`, 'bad'); } drawSheet(); await sleep(350); }
    else if (e.t === 'heal') { applyDisp(e); if (e.n > 0) { snd('heal'); floatAt(S.x, S.y, `${ic('hp')}+${e.n}`, 'good'); } drawSheet(); await sleep(250); }
    else if (e.t === 'torch') { applyDisp(e); if (e.n > 0) { snd('torch'); floatAt(S.x, S.y, `${ic('torch')}+${e.n}`, 'good'); } else snd('tick'); drawSheet(); const r = document.querySelector('#torchRow'); if (r) { r.classList.add('bump'); } if (e.out) { snd('dread'); toast(T('l.dark'), 'bad'); await sleep(900); } else await sleep(e.n > 0 ? 250 : 120); }
    else if (e.t === 'silver') { snd('coin'); floatAt(S.x, S.y, `${ic('coin')}+${e.n}`, 'gold'); drawSheet(); await sleep(250); }
    else if (e.t === 'potion') { snd('potion'); floatAt(S.x, S.y, T('l.potion'), 'good'); drawSheet(); drawTable(); await sleep(250); }
    else if (e.t === 'key') { snd('gem'); floatAt(S.x, S.y, T('l.key'), 'gold'); drawSheet(); drawTable(); await sleep(350); }
    else if (e.t === 'gear') { snd('gem'); drawTable(); logLine(lineOf(e)); }
    else if (e.t === 'drop') { drawTable(); }
    else if (e.t === 'moon') { snd('level'); logLine(`<b>${T('moon.' + e.id)}</b>`); drawSheet(); drawTable(); }
    else if (e.t === 'buy') { snd('coin'); drawSheet(); drawTable(); }
    else if (e.t === 'deny') { snd('deny'); }
    else if (e.t === 'match') { document.querySelectorAll('#dice .dslot.kept').forEach(d => { const n = view.dice[+d.querySelector('.die').dataset.i]; if (D.FACE[n] === e.s) d.classList.add('fire'); }); snd('gem'); toast(T(e.why ? 'l.match.lantern' : 'l.match.' + e.s, { n: e.n }), 'gold'); logLine(T(e.why ? 'l.match.lantern' : 'l.match.' + e.s, { n: e.n })); await sleep(700); }
    else if (e.t === 'shade') { if (e.born) { toast(T('l.shade.born'), 'bad'); snd('dread'); } else if (e.path && e.path.length) { snd('blot'); } drawSheet(); await sleep(e.born ? 900 : 450); }
    else if (e.t === 'caught') { snd('growl'); toast(T('l.caught'), 'bad'); shake(); await sleep(500); }
    else if (e.t === 'veil') { snd('level'); toast(T('l.veil'), 'gold'); await sleep(500); }
    else if (e.t === 'drink') { snd('potion'); }
    else if (e.t === 'floor') { view.pos = null; view.rlen = null; await floorBanner(e.n); }
    else if (e.t === 'roll') { disp.hp = S.hp; disp.torch = S.torch; view = { dice: S.dice.slice() }; sel = -1; snd('dice'); render(true); await sleep(e.re ? 620 : 560); }
    else if (e.t === 'over') { /* 結果は最後に */ }
  }
  disp.hp = S.hp; disp.torch = S.torch;
}
// 残したダイスを見せる帯（罠は「避ける条件」に合うかも示す）
function keptStrip(trap) {
  const kept = (view && view.kept) || []; if (!kept.length) return '';
  return `<div class="frow">${kept.map(d => { const f = D.FACE[d], ok = trap && trap.dodge && d >= trap.dodge; return `<span class="fr ${ok || f === 'shield' ? 'hit' : 'idle'}">${dieHTML(d, 'sm')}${trap ? `<b>${ok ? T('f.dodge') : f === 'shield' ? T('f.block') : '—'}</b>` : ''}</span>`; }).join('')}</div>`;
}
async function floorBanner(n) {
  const d = document.createElement('div'); d.className = 'banner'; d.innerHTML = `<div><small>${T('b.floor.s')}</small><b>${T('b.floor', { n })}</b><i>${T(n >= S.floors ? 'b.last' : 'b.next')}</i></div>`; document.body.appendChild(d); snd('page');
  disp.hp = S.hp; disp.torch = S.torch; $('log').innerHTML = ''; await sleep(350); render(); await sleep(1350); d.classList.add('out'); await sleep(350); d.remove();
}
async function doAct(fn) {
  if (busy) return; busy = true; view = { dice: S.dice.slice(), pos: [S.x, S.y], rlen: S.route.length };
  try {
    let ev = fn(); if (!ev.length) { busy = false; view = null; snd('deny'); return; }
    sel = -1; await play(ev);
    while (E.top(S) && !S.over) { const p = E.top(S); drawSheet(); drawTable(); const k = await askPending(p); ev = E.choose(S, k); await play(ev); }
  } finally { busy = false; view = null; }
  save(); render();
  if (S.over) showResult();
}

// ---- 入力 ----
function cellAt(X, Y) { const svg = $('sheet'), m = svg.getScreenCTM(); if (!m) return null; const x = (X - m.e) / m.a, y = (Y - m.f) / m.d; const c = Math.floor((x - OX) / CS), r = Math.floor((y - OY) / CS); return c >= 0 && r >= 0 && c < 10 && r < 12 ? [c, r] : null; }
function actionAt(x, y) {
  const f = E.foeAt(S, x, y);
  if (f && S.secs[E.secOf(x, y)].open) { const o = foeOpt(f); return o ? { die: o.die, foe: f.id } : null; }
  if (x === S.x && y === S.y) return { die: sel, x, y };
  const k = key(x, y);
  if (sel >= 0) return O.per[sel][k] && O.per[sel][k].c > 0 ? { die: sel, x, y } : null;
  return O.cells[k] ? { die: O.cells[k].die, x, y } : null;
}
function tapCell(x, y) {
  if (!canAct()) return; const a = actionAt(x, y);
  if (!a) { snd('deny'); toast(T(E.foeAt(S, x, y) ? 'h.far.foe' : 'h.far')); return; }
  doAct(() => E.act(S, a));
}
function hover(x, y) {
  const g = $('hov'); if (!g || !canAct()) return; g.innerHTML = '';
  const a = x == null ? null : actionAt(x, y); const h = $('hint');
  if (!a) { h.innerHTML = `<span>${hintText()}</span>`; return; }
  let path = [];
  if (a.foe) { const f = S.foes.find(q => q.id === a.foe); if (a.die >= 0) { const st = E.standFor(S, f, O.per[a.die]); if (st && st.c > 0) path = [[S.x, S.y]].concat(E.pathTo(O.per[a.die], st.x, st.y)); } }
  else if (a.die >= 0 && (x !== S.x || y !== S.y)) path = [[S.x, S.y]].concat(E.pathTo(O.per[a.die], x, y));
  if (path.length > 1) g.innerHTML = `<path d="M${path.map(p => mid(...p).join(' ')).join('L')}" fill="none" stroke="#2c2a28" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round" opacity=".8"/>`;
  const kept = S.dice.filter((n, i) => i !== a.die);
  h.innerHTML = '<span>' + (a.die >= 0 ? T('h.use', { n: S.dice[a.die] }) : T('h.stay')) + ' <span class="keepl">' + T('h.keep') + kept.map(n => ic(D.FACE[n], 17)).join('') + '</span></span>';
}
function tapDie(i) { if (!canAct()) return; snd('pick'); sel = sel === i ? -1 : i; drawSheet(); drawTray(); }
function tapSlot(b) {
  const k = b.dataset.k, id = b.dataset.id; snd('ui');
  if (k === 'foe') { const f = S.foes.find(q => q.id === +id); if (f) ask(foeCard(f), [btn(T('ui.close'), 'go')], 'cardov', true); }
  else if (k === 'gear') ask(simple('gear', id), [btn(T('ui.close'), 'go')], 'cardov', true);
  else if (k === 'moon') ask(simple('moon', id), [btn(T('ui.close'), 'go')], 'cardov', true);
  else if (k === 'key') ask(cardHTML({ fam: 'gear', emb: 'key', name: T('item.key'), body: `<div class="desc">${T('item.key.d')}</div>` }), [btn(T('ui.close'), 'go')], 'cardov', true);
  else if (k === 'potion') { const can = canAct() && S.hp < S.hpMax; ask(cardHTML({ fam: 'item', emb: 'potion', name: T('item.potion'), tag: '×' + S.potions, body: `<div class="desc">${T('item.potion.d', { n: R.potionHeal })}</div>` }), [btn(T('ui.close'), 'ghost'), btn(T('ui.drink'), 'go').replace('<button', can ? '<button' : '<button disabled')], 'cardov', true).then(r => { if (r === 1 && can) doAct(() => E.potion(S)); }); }
  else if (k === 'pile') pileOv();
}
function pileOv() {
  const cnt = {}; S.pile.forEach(p => cnt[p] = (cnt[p] || 0) + 1);
  const deck = (nm, base, fam) => { const left = (S.decks[nm] || base).slice(), c = {}; left.forEach(i => c[i] = (c[i] || 0) + 1); return `<div class="dk"><h3>${T('deck.' + nm)}<small>${T('deck.left', { n: left.length })}</small></h3><div class="dkl">${Object.keys(c).map(i => `<span>${T(fam + '.' + i)}${c[i] > 1 ? ' ×' + c[i] : ''}</span>`).join('')}</div></div>`; };
  const seen = Object.keys(cnt).map(p => { const [fam, id] = p.split(':'); return `<span>${fam === 'foe' ? T('foe.' + id) : fam === 'camp' ? T('p.camp') : T(fam + '.' + id)}${cnt[p] > 1 ? ' ×' + cnt[p] : ''}</span>`; }).join('');
  ask(`<h2 class="ovt">${T('ui.pile.t')}</h2><div class="pilebox"><div class="dk"><h3>${T('deck.seen')}<small>${S.pile.length}</small></h3><div class="dkl">${seen || '—'}</div></div>${deck('loot', D.LOOT, 'loot')}${deck('trap', D.TRAP, 'trap')}${deck('bone', D.BONE, 'bone')}</div>`, [btn(T('ui.close'), 'go')], 'plain wide', true);
}

// ================= 結果・タイトル・あそびかた =================
function showResult() {
  const sc = E.score(S), win = S.over === 'win'; clearSave(); snd(win ? 'win' : 'lose');
  meta.runs++; if (win) meta.wins++; const rec = sc.total > meta.best; if (rec) meta.best = sc.total;
  meta.ghost = win ? null : { floor: S.floor, gear: S.gear.length ? S.gear[Math.floor(Math.random() * S.gear.length)] : null }; store(META, meta);
  const rows = sc.rows.filter(r => r[1] > 0 || r[0] === 'floor').map(r => `<div class="srow"><span>${T('sc.' + r[0])}</span><b>${r[1]}</b></div>`).join('');
  ask(`<h2 class="ovt ${win ? 'gold' : 'bad'}">${T(win ? 'r.win' : 'r.dead')}</h2><p class="ovp">${T(win ? 'r.win.d' : S.shadow && S.torch <= 0 ? 'r.dead.shade' : 'r.dead.d', { n: S.floor })}</p><div class="score">${rows}<div class="srow tot"><span>${T('sc.total')}</span><b>${sc.total}</b></div>${rec ? `<p class="rec">${T('r.best')}</p>` : ''}${!win && meta.ghost.gear ? `<p class="gh">${T('r.ghost', { name: T('gear.' + meta.ghost.gear), n: S.floor })}</p>` : ''}</div>`,
    [btn(T('r.title'), 'ghost'), btn(T('r.again'), 'go')], 'plain result').then(k => { if (k === 1) startRun(); else showTitle(); });
}
const RULES = ['move', 'keep', 'card', 'fight', 'torch'];
function rulesFig(k) {
  const d = (n, c) => dieHTML(n, 'sm ' + (c || ''));
  if (k === 'move') return `<div class="fig">${d(2, 'b0')}${d(4, 'b1 lift')}${d(5, 'b2')}<span class="arr">→</span><span class="path"><i></i><i></i><i></i><i class="p"></i></span></div>`;
  if (k === 'keep') return `<div class="fig faces">${[1, 2, 3, 4, 5, 6].map(n => `<span>${d(n)}<small>${T('capl.' + D.FACE[n])}</small></span>`).join('')}</div>`;
  if (k === 'card') return `<div class="fig cards">${['qmark', 'chest', 'altar', 'camp', 'spikes', 'bones'].map((s, i) => `<svg viewBox="0 0 24 24">${PR.sym(s, 0, 0, 24, null, 50 + i)}</svg>`).join('')}</div>`;
  if (k === 'fight') return `<div class="fig"><span class="gd big">4</span><span class="arr">≤</span>${d(4)}${d(6)}<span class="arr">→</span>${hpBoxes(4, 2, 2)}</div>`;
  return `<div class="fig"><span class="tb">${'<i class="x"></i>'.repeat(5)}<i></i><i></i></span><span class="arr">→</span><svg viewBox="0 0 24 24" class="shd">${PR.sym('ghost', 0, 0, 24, null, 9)}</svg></div>`;
}
function openRules() {
  return new Promise(res => {
    const d = openOv(`<h2 class="ovt">${T('rules.t')}</h2><div class="rules">${RULES.map((k, i) => `<section><div class="rn">${i + 1}</div><div class="rb"><h3>${T('rules.' + k)}</h3>${rulesFig(k)}<p>${T('rules.' + k + '.d')}</p></div></section>`).join('')}</div><div class="btns one">${btn(T('ui.ok'), 'go')}</div>`, 'plain wide rulesov');
    d._free = () => { closeOv(d); res(); };
    d.querySelector('.btn').addEventListener('click', () => { snd('ui'); closeOv(d); res(); });
    meta.seenRules = 1; store(META, meta);
  });
}
function openSettings() {
  const d = openOv(`<h2 class="ovt">${T('set.t')}</h2><div class="setl"><div class="setr"><span>${T('set.snd')}</span><span class="seg" data-k="snd"><button type="button" data-v="1">ON</button><button type="button" data-v="0">OFF</button></span></div><div class="setr"><span>${T('set.lang')}</span><span class="seg" data-k="lang"><button type="button" data-v="ja">日本語</button><button type="button" data-v="en">English</button></span></div></div><div class="btns one">${btn(T('ui.close'), 'go')}</div>`, 'plain');
  const mark = () => d.querySelectorAll('.seg').forEach(s => s.querySelectorAll('button').forEach(b => b.classList.toggle('on', s.dataset.k === 'snd' ? +b.dataset.v === +pref.snd : b.dataset.v === LANG)));
  mark(); d._free = () => closeOv(d);
  d.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', async () => {
    if (b.parentNode.dataset.k === 'snd') { pref.snd = +b.dataset.v; store(PREF, pref); snd('ui'); }
    else { LANG = b.dataset.v; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} await I.load(LANG); applyLang(); closeOv(d); openSettings(); return; }
    mark();
  }));
  d.querySelector('.btns .btn').addEventListener('click', () => closeOv(d));
}
function save() { if (S && !S.over) store(SAVE, S); }
function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }
function show(scr) { document.body.dataset.screen = scr; }
function showTitle() {
  show('title'); const sv = load(SAVE, null), m = $('tMenu');
  m.innerHTML = (sv && sv.v === 4 && !sv.over ? `<button type="button" class="btn big go" id="tCont">${T('t.cont')}<small>${T('t.cont.d', { n: sv.floor, t: sv.turn })}</small></button>` : '') + `<button type="button" class="btn big${sv && sv.v === 4 ? '' : ' go'}" id="tNew">${T('t.new')}</button><button type="button" class="btn" id="tRules">${T('t.rules')}</button>`;
  $('tRec').innerHTML = meta.runs ? T('t.rec', { r: meta.runs, w: meta.wins, b: meta.best }) : '';
  $('tGhost').innerHTML = meta.ghost ? T('t.ghost', { n: meta.ghost.floor }) : '';
  if ($('tCont')) $('tCont').onclick = () => { SND.unlock(); S = sv; enterPlay(); };
  $('tNew').onclick = () => { SND.unlock(); startRun(); };
  $('tRules').onclick = () => { SND.unlock(); openRules(); };
}
async function startRun() {
  S = E.newRun((Date.now() ^ (Math.random() * 1e9)) >>> 0, meta.ghost); save(); enterPlay(true);
  if (!meta.seenRules) await openRules();
}
function enterPlay(fresh) {
  show('play'); sel = -1; busy = false; disp.hp = S.hp; disp.torch = S.torch; printedKey = ''; $('log').innerHTML = ''; view = null;
  try { if (!history.state || history.state.abyss !== 'play') history.pushState({ abyss: 'play' }, ''); } catch (e) {}
  render(!!fresh); if (fresh) snd('dice');
  if (E.top(S)) doResume();
}
async function doResume() { busy = true; view = { dice: S.dice.slice() }; try { while (E.top(S) && !S.over) { const k = await askPending(E.top(S)); await play(E.choose(S, k)); } } finally { busy = false; view = null; } save(); render(); if (S.over) showResult(); }
function goBack(fromPop) {
  const top = ovStack[ovStack.length - 1];
  if (top && top._free) { top._free(); if (fromPop) try { history.pushState({ abyss: 'play' }, ''); } catch (e) {} return; }
  if (busy && !top) { if (fromPop) try { history.pushState({ abyss: 'play' }, ''); } catch (e) {} return; } // 演出の途中は待つ
  // 答えが要るカードの途中なら、そのまま保存してタイトルへ（つづきからで同じカードに戻る）
  if (top) { ovStack.forEach(d => d.remove()); ovStack = []; busy = false; view = null; }
  if (document.body.dataset.screen === 'play') { save(); showTitle(); if (!fromPop) try { if (history.state && history.state.abyss === 'play') history.back(); } catch (e) {} return; }
  if (!fromPop) location.href = '../';
}
function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach(e => e.innerHTML = T(e.dataset.t));
  const tm = document.querySelector('.tmap'); if (tm) tm.src = 'art/' + (LANG === 'ja' ? 'tablemap' : 'tablemap-en') + '.webp?v=3';
  printedKey = ''; if (document.body.dataset.screen === 'play') render(); else showTitle();
}
function bind() {
  const sh = $('sheet');
  sh.addEventListener('click', e => { const c = cellAt(e.clientX, e.clientY); if (c) tapCell(c[0], c[1]); });
  sh.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const c = cellAt(e.clientX, e.clientY); const k = c ? c.join() : ''; if (k === hover.k) return; hover.k = k; if (c) hover(c[0], c[1]); else hover(); });
  sh.addEventListener('pointerleave', () => { hover.k = ''; hover(); });
  $('dice').addEventListener('click', e => { const d = e.target.closest('.die'); if (d) return tapDie(+d.dataset.i); if (e.target.closest('#bRe') && canAct()) doAct(() => E.reroll(S)); });
  $('table').addEventListener('click', e => { const b = e.target.closest('.slot[data-k]'); if (b) tapSlot(b); });
  $('bBack').onclick = () => goBack(false); $('bRules').onclick = () => openRules(); $('bOpt').onclick = openSettings;
  addEventListener('popstate', () => goBack(true));
  addEventListener('keydown', e => { if (e.key === 'Escape') goBack(false); if (document.body.dataset.screen === 'play' && !ovStack.length && '123'.includes(e.key)) tapDie(+e.key - 1); });
  addEventListener('pointerdown', () => SND.unlock(), { once: true });
  addEventListener('resize', () => { if (S && document.body.dataset.screen === 'play') drawSheet(); });
}
async function boot() {
  await I.load(LANG); bind(); applyLang(); CD.warm(['rat', 'goblin', 'bones', 'peddler', 'warden', 'elder', 'shade', 'scribe']);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { printedKey = ''; if (S && document.body.dataset.screen === 'play') drawSheet(); });
}
window.AbyssApp = { get S() { return S; }, set S(v) { S = v; }, startRun, enterPlay, tapCell, tapDie, render, get busy() { return busy; } };
boot();
})();

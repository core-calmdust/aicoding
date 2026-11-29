/* ダイヤモンドゲーム — the 2D board in SVG (window.DiaBoard): the star, the coloured points, the holes and the marbles.
   Used by the game page (app.js), the rules tour (rules.js), the puzzle thumbnails and the new-game cards.
   One unit = the distance between two holes (U px in the viewBox). Point colours follow the point (engine PT order). */
(function () {
'use strict';
const E = window.DiamondEngine, U = 20, R3 = Math.sqrt(3);
// colour of each point: bottom red, lower-left purple, upper-left green, top blue, upper-right yellow, lower-right white
const COL = ['#d8433b', '#8a5cc9', '#2f9e5b', '#2f6fd0', '#e9b72c', '#ece5d6'];
const COL2 = ['#7a1b16', '#3e2368', '#11502b', '#123772', '#8a5d09', '#8f8676'];
const X = i => E.CELLS[i].sx * U, Y = i => E.CELLS[i].sy * U;
let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
E.CELLS.forEach((c, i) => { minX = Math.min(minX, X(i)); maxX = Math.max(maxX, X(i)); minY = Math.min(minY, Y(i)); maxY = Math.max(maxY, Y(i)); });
const M = U * 2.1, VB = [minX - M, minY - M, maxX - minX + 2 * M, maxY - minY + 2 * M];
// the star outline: the six tips pushed out by M, the six inner corners
function starPath(pad) {
  const tips = E.APEX.map(i => [X(i), Y(i)]), pts = [];
  // inner corners: hexagon corners (cells where two coordinates are ±4)
  const corners = []; E.CELLS.forEach((c, i) => { const a = [c.x, c.y, c.z].filter(v => Math.abs(v) === 4).length; if (a >= 2 && E.PT[i] === -1) corners.push([X(i), Y(i)]); });
  const ang = p => Math.atan2(p[1], p[0]);
  const all = tips.map(p => ({ p, a: ang(p), t: 1 })).concat(corners.map(p => ({ p, a: ang(p), t: 0 }))).sort((a, b) => a.a - b.a);
  all.forEach(o => { const [x, y] = o.p, r = Math.hypot(x, y), k = (r + pad * (o.t ? 2 : 1.0)) / r; pts.push([x * k, y * k]); });
  return 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z';
}
function triPath(k, pad) {   // the point triangle k (10 holes), padded
  const cs = E.CAMP10[k].map(i => [X(i), Y(i)]); const apex = [X(E.APEX[k]), Y(E.APEX[k])];
  let far = cs.map(p => ({ p, d: Math.hypot(p[0] - apex[0], p[1] - apex[1]) })).sort((a, b) => b.d - a.d);
  const b1 = far[0].p; const b2 = far.find(o => Math.hypot(o.p[0] - b1[0], o.p[1] - b1[1]) > U * 2.5).p;
  const cx = (apex[0] + b1[0] + b2[0]) / 3, cy = (apex[1] + b1[1] + b2[1]) / 3;
  const P = [apex, b1, b2].map(([x, y]) => { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), q = (r + pad) / r; return [cx + dx * q, cy + dy * q]; });
  return 'M' + P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z';
}
const LOOK = {
  walnut: { a: '#7a4a2a', b: '#4a2814', hole: '#1e0f06', line: 'rgba(255,220,170,.16)', rim: '#c79a5c', tint: .38, grain: 'rgba(255,220,180,.07)' },
  maple: { a: '#e8c58f', b: '#c4955e', hole: '#5c3a18', line: 'rgba(90,50,10,.22)', rim: '#f6e2b8', tint: .42, grain: 'rgba(120,70,20,.09)' },
  tin: { a: '#f4efe2', b: '#d9d0bc', hole: '#3a3630', line: 'rgba(40,40,60,.25)', rim: '#b8b0a0', tint: .9, grain: 'rgba(0,0,0,0)' },
  night: { a: '#22325a', b: '#0f1830', hole: '#04070f', line: 'rgba(242,200,107,.22)', rim: '#e2bd6a', tint: .45, grain: 'rgba(160,190,255,.05)' },
};
let uid = 0;
function defs(id, look) {
  const L = LOOK[look] || LOOK.walnut;
  let s = `<radialGradient id="${id}bd" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="${L.a}"/><stop offset="1" stop-color="${L.b}"/></radialGradient>`;
  s += `<radialGradient id="${id}h" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="${L.hole}" stop-opacity=".55"/><stop offset=".7" stop-color="${L.hole}"/><stop offset="1" stop-color="${L.hole}"/></radialGradient>`;
  COL.forEach((c, k) => { s += `<radialGradient id="${id}m${k}" cx="36%" cy="30%" r="72%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".16" stop-color="${c}"/><stop offset=".72" stop-color="${c}"/><stop offset="1" stop-color="${COL2[k]}"/></radialGradient>`; });
  s += `<radialGradient id="${id}gy" cx="36%" cy="30%" r="72%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".18" stop-color="#a8adb6"/><stop offset=".75" stop-color="#7c818b"/><stop offset="1" stop-color="#40444c"/></radialGradient>`;
  s += `<filter id="${id}sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.4" flood-color="#000" flood-opacity=".55"/></filter>`;
  return s;
}
// the board without pieces
function base(id, look, opt = {}) {
  const L = LOOK[look] || LOOK.walnut; let s = '';
  s += `<path d="${starPath(U * 1.0)}" fill="${L.rim}" opacity=".9"/><path d="${starPath(U * .82)}" fill="url(#${id}bd)"/>`;
  if (!opt.mini) { s += `<clipPath id="${id}cl"><path d="${starPath(U * .82)}"/></clipPath><g clip-path="url(#${id}cl)">`; for (let k = 0; k < 15; k++) s += `<path d="M${VB[0]},${VB[1] + k * VB[3] / 14 + 6} q${VB[2] / 3},${(k % 2 ? 7 : -7)} ${VB[2] / 1.5},${k % 3 - 1} t${VB[2] / 3},0" stroke="${L.grain}" stroke-width="${3 + (k % 3)}" fill="none"/>`; s += '</g>'; }
  const used = opt.used || [0, 1, 2, 3, 4, 5];
  for (let k = 0; k < 6; k++) { const on = used.indexOf(k) >= 0; s += `<path d="${triPath(k, U * .62)}" fill="${COL[k]}" opacity="${on ? L.tint : L.tint * .35}" stroke-linejoin="round"/>`; }
  if (!opt.mini) { let ln = ''; for (let i = 0; i < E.N; i++) for (const d of [0, 2, 4]) { const j = E.NB[i * 6 + d]; if (j >= 0) ln += `M${X(i).toFixed(1)},${Y(i).toFixed(1)}L${X(j).toFixed(1)},${Y(j).toFixed(1)}`; } s += `<path d="${ln}" stroke="${L.line}" stroke-width="1.1"/>`; }
  for (let i = 0; i < E.N; i++) s += `<circle class="cell" data-i="${i}" cx="${X(i).toFixed(1)}" cy="${Y(i).toFixed(1)}" r="${U * .3}" fill="url(#${id}h)"/>`;
  return s;
}
// one marble (centred at 0,0): colour index k (−1 grey stone), king, style 'glass' | 'peg'
function marble(id, k, king, style) {
  const r = U * .4, f = k < 0 ? `url(#${id}gy)` : `url(#${id}m${k})`;
  let s = `<ellipse cx="0" cy="${r * .28}" rx="${r * .95}" ry="${r * .7}" fill="#000" opacity=".28"/>`;
  if (style === 'peg') s += `<circle r="${r}" fill="${k < 0 ? '#8b9099' : COL2[k]}"/><circle r="${r * .8}" fill="${f}"/><circle r="${r * .36}" fill="#fff" opacity=".18"/>`;
  else s += `<circle class="mb" r="${r}" fill="${f}" filter="url(#${id}sh)"/><ellipse cx="${-r * .3}" cy="${-r * .38}" rx="${r * .32}" ry="${r * .2}" fill="#fff" opacity=".55"/>`;
  if (king) s += `<path d="M${-r * .55},${r * .12}L${-r * .6},${-r * .42}L${-r * .27},${-r * .14}L0,${-r * .55}L${r * .27},${-r * .14}L${r * .6},${-r * .42}L${r * .55},${r * .12}Z" fill="#ffd968" stroke="#6b4a06" stroke-width="1.1" stroke-linejoin="round"/>`;
  return s;
}
// a whole position as one SVG string (thumbnails / cards / rules): st = { b, pts } (engine state or { b: string 'a'/'x'/'.', pts })
function svg(st, opt = {}) {
  const id = 'db' + (uid++), look = opt.look || 'walnut', style = opt.pc || 'glass', pts = st.pts || [0, 3];
  let s = `<svg viewBox="${VB.join(' ')}" xmlns="http://www.w3.org/2000/svg"><defs>${defs(id, look)}</defs>${base(id, look, { mini: opt.mini, used: opt.used || pts })}`;
  if (opt.targets) opt.targets.forEach(i => { s += `<circle cx="${X(i)}" cy="${Y(i)}" r="${U * .44}" fill="none" stroke="#f2c86b" stroke-width="2.4" stroke-dasharray="4 3"/>`; });
  const b = st.b;
  for (let i = 0; i < E.N; i++) {
    let v = typeof b === 'string' ? b[i] : b[i]; if (!v || v === '.') continue;
    let k, king = false;
    if (typeof v === 'string') { k = v === 'x' ? -1 : 'abcdef'.indexOf(v.toLowerCase()); king = v !== v.toLowerCase(); if (k >= 0) k = pts[k]; }
    else { const se = (v & 15) - 1; k = pts[se]; king = (v & 16) !== 0; }
    s += `<g transform="translate(${X(i).toFixed(1)} ${Y(i).toFixed(1)})">${marble(id, k, king, style)}</g>`;
  }
  if (opt.star) opt.star.forEach(i => { s += starMark(X(i), Y(i)); });
  return s + '</svg>';
}
function starMark(x, y) { const r = U * .3, p = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; p.push((x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1)); } return `<polygon class="star" points="${p.join(' ')}" fill="#f2c86b"/>`; }
window.DiaBoard = { U, VB, COL, COL2, LOOK, LOOKS: ['walnut', 'maple', 'tin', 'night'], X, Y, defs, base, marble, svg, starMark, newId: () => 'db' + (uid++) };
})();

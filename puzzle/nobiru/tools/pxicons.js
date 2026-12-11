// (2026-12-07 ユーザー「アイコンが相変わらず出来が良くなく、記録で言えば3本の線の太さが違うのは論外」「サイズはもう少し大きく出来るはず」)
// The bars' icons on a 24 × 24 grid, bold: filled shapes where a shape reads (house, trophy, gear, bars, tiles, person), 3-dot strokes
// where a line reads (chevron, arrows). Every straight edge sits on a whole dot (boxes with whole numbers), so equal parts are equal.
// Printed as the rows app.js PXI / PXT hold.   node nobiru/tools/pxicons.js [show]
const N = 24;
const P = {
  box: (x, y, w, h) => (px, py) => px > x && px < x + w && py > y && py < y + h,
  disc: (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r,
  ring: (cx, cy, r, w, a0 = 0, a1 = 360) => (x, y) => { const d = Math.hypot(x - cx, y - cy); if (Math.abs(d - r) > w / 2) return false; let a = Math.atan2(y - cy, x - cx) * 180 / Math.PI; while (a < a0) a += 360; while (a >= a0 + 360) a -= 360; return a <= a1; },
  tri: (ax, ay, bx, by, cx, cy) => (x, y) => { const s = (x1, y1, x2, y2) => (x - x2) * (y1 - y2) - (x1 - x2) * (y - y2); const d1 = s(ax, ay, bx, by), d2 = s(bx, by, cx, cy), d3 = s(cx, cy, ax, ay); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); },
  poly: (...pt) => (x, y) => { let in_ = false; for (let i = 0, j = pt.length - 2; i < pt.length; j = i, i += 2) { const xi = pt[i], yi = pt[i + 1], xj = pt[j], yj = pt[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) in_ = !in_; } return in_; },
  diag: (x0, y0, dx, n, w = 3) => (px, py) => { const i = Math.floor(py - y0); return i >= 0 && i < n && px > x0 + dx * i && px < x0 + dx * i + w; },   // a 45° stroke: n rows, each w dots, stepping dx a row
};
const not = f => Object.assign((x, y) => f(x, y), { cut: true });
const house = [P.tri(12, 2, 1.5, 12.5, 22.5, 12.5), P.box(5, 12, 14, 9), not(P.box(10, 14, 4, 7))];
const ICONS = {
  back: [P.diag(13, 5, -1, 7), P.diag(7, 12, 1, 7)],
  pause: [P.box(6, 5, 4, 14), P.box(14, 5, 4, 14)],
  undo: [P.tri(2, 9.5, 9, 3, 9, 16), P.box(8, 8, 7, 3), P.ring(15, 14, 4.5, 3, -90, 90), P.box(8, 17, 7, 3)],
  reset: [P.ring(12, 12.5, 7, 3.4, -20, 270), P.tri(12, 0.5, 12, 10.5, 18.5, 5.5)],
  hint: [P.disc(12, 9.5, 7), P.box(8, 14, 8, 3), not(P.box(0, 17, 24, 1)), P.box(9, 18, 6, 2), P.box(10, 21, 4, 1.5)],
  home: house,
  gear: [P.disc(12, 12, 7.6), P.box(10, 1, 4, 22), P.box(1, 10, 22, 4), P.tri(4, 6.5, 6.5, 4, 20, 17.5), P.tri(4, 6.5, 17.5, 20, 20, 17.5), P.tri(20, 6.5, 17.5, 4, 4, 17.5), P.tri(20, 6.5, 6.5, 20, 4, 17.5), not(P.disc(12, 12, 3.2))],
  help: [P.ring(12, 8.5, 4.6, 3.2, -190, 100), P.box(10, 12, 4, 4), P.box(10, 18, 4, 4)],
  gacha: [P.disc(12, 9, 7.6), not(P.box(0, 12, 24, 12)), P.box(4, 12, 16, 10), not(P.box(4, 12, 16, 1)), not(P.disc(9.5, 7.5, 2)), not(P.disc(14.5, 8.5, 2)), not(P.box(10, 15, 4, 4)), P.box(11, 16, 2, 2)],
  dress: [P.box(7, 5, 10, 16), P.tri(8, 5, 1, 10.5, 8, 14), P.tri(16, 5, 23, 10.5, 16, 14), not(P.disc(12, 4.2, 3.2))],
  // the medals' marks (records, achievements)
  check: [P.diag(3, 11, 1, 6, 5), P.diag(17, 5, -1, 12, 5)],
  star: [P.poly(12.0, 2.3, 14.59, 9.24, 21.99, 9.56, 16.18, 14.16, 18.17, 21.29, 12.0, 17.2, 5.83, 21.29, 7.82, 14.16, 2.01, 9.56, 9.41, 9.24)],
  crown: [P.poly(3, 18, 3, 7, 8, 12.5, 12, 4, 16, 12.5, 21, 7, 21, 18), P.box(3, 19, 18, 2)],
  flag: [P.box(5, 3, 3, 19), P.poly(8, 4, 20, 4, 16.5, 8.5, 20, 13, 8, 13)],
  cal: [P.box(3, 4, 18, 17), not(P.box(5, 10, 14, 9)), P.box(7, 12, 3, 3), P.box(14, 12, 3, 3), P.box(7, 16, 3, 2), not(P.box(7, 2, 2, 4)), not(P.box(15, 2, 2, 4))],
  flame: [P.poly(12, 1.5, 17, 8, 19.5, 14, 17.5, 19.5, 12, 22.5, 6.5, 19.5, 4.5, 14, 7.5, 9, 9.5, 12), not(P.disc(12, 17, 2.6))],
  face: [P.disc(12, 12, 10), not(P.box(8, 8, 2, 4)), not(P.box(14, 8, 2, 4)), not(P.box(8, 15, 8, 2)), not(P.box(7, 14, 2, 2)), not(P.box(15, 14, 2, 2))],
  stamp: [P.box(3, 3, 18, 18), not(P.box(5, 5, 14, 14)), P.diag(7, 11, 1, 4, 3), P.diag(15, 8, -1, 7, 3)],
  podium: [P.box(9, 5, 6, 16), P.box(2, 11, 7, 10), P.box(15, 14, 7, 7)],
  rank: [P.box(6, 3, 12, 7), P.disc(12, 9.5, 6), not(P.box(0, 0, 24, 3)), P.ring(6.5, 7, 3.4, 2.2, 80, 280), P.ring(17.5, 7, 3.4, 2.2, -100, 100), P.box(11, 14, 2, 4), P.box(8, 18, 8, 2), P.box(6, 20, 12, 2)],
};
const TABS = {
  daily: house,
  stages: [P.box(3, 3, 8, 8), P.box(13, 3, 8, 8), P.box(3, 13, 8, 8), P.box(13, 13, 8, 8)],
  rec: [P.box(3, 12, 4, 8), P.box(10, 7, 4, 13), P.box(17, 2, 4, 18), P.box(2, 20, 20, 2)],
  me: [P.disc(12, 7.5, 4.6), P.disc(12, 23, 9), not(P.box(0, 21, 24, 4))],
};
const rows = prims => Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => { let on = false; for (const f of prims) if (f(x + .5, y + .5)) on = !f.cut; return on ? '#' : '.'; }).join(''));
const out = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rows(v)]));
const A = out(ICONS), B = out(TABS);
if (process.argv[2] === 'show') for (const [k, v] of Object.entries(Object.assign({}, A, Object.fromEntries(Object.entries(B).map(([k, v]) => ['tab ' + k, v]))))) console.log(k + '\n' + v.map(r => r.replace(/#/g, '██').replace(/\./g, '  ')).join('\n'));
else { const f = o => '{\n' + Object.entries(o).map(([k, v]) => `  ${k}: ['${v.join("', '")}'],`).join('\n') + '\n}'; console.log('const PXI = ' + f(A) + ';\nconst PXT = ' + f(B) + ';'); }

// (2026-12-07 ユーザー「ドット絵アイコン（上メニュー、下タブ）が荒い」) the bars' icons on a 20 × 20 grid, every line two dots wide — drawn here from
// lines, arcs and boxes (a dot is on when its centre is within the stroke), printed as the rows app.js PXI / PXT hold.  node nobiru/tools/pxicons.js [show]
const N = 20, W = 1.6;
const dSeg = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy; let t = l ? ((px - x1) * dx + (py - y1) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); };
const P = {
  seg: (x1, y1, x2, y2, w = W) => (x, y) => dSeg(x, y, x1, y1, x2, y2) <= w / 2,
  arc: (cx, cy, r, a0, a1, w = W) => (x, y) => { const d = Math.hypot(x - cx, y - cy); if (Math.abs(d - r) > w / 2) return false; let a = Math.atan2(y - cy, x - cx) * 180 / Math.PI; while (a < a0) a += 360; while (a >= a0 + 360) a -= 360; return a <= a1; },
  box: (x, y0, w, h) => (x1, y1) => x1 >= x && x1 <= x + w && y1 >= y0 && y1 <= y0 + h,
  disc: (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) <= r,
  tri: (ax, ay, bx, by, cx, cy) => (x, y) => { const s = (x1, y1, x2, y2) => (x - x2) * (y1 - y2) - (x1 - x2) * (y - y2); const d1 = s(ax, ay, bx, by), d2 = s(bx, by, cx, cy), d3 = s(cx, cy, ax, ay); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); },
};
const house = [P.seg(3, 10, 10, 3), P.seg(10, 3, 17, 10), P.seg(5, 9, 5, 17), P.seg(15, 9, 15, 17), P.seg(5, 17, 15, 17), P.seg(8, 17, 8, 12), P.seg(8, 12, 12, 12), P.seg(12, 12, 12, 17)];
const ICONS = {
  back: [P.seg(12, 4, 6, 10), P.seg(6, 10, 12, 16)],
  pause: [P.box(6, 4, 2, 12), P.box(12, 4, 2, 12)],
  undo: [P.seg(4, 7, 13, 7), P.arc(13, 11, 4, -90, 90), P.seg(13, 15, 7, 15), P.seg(4, 7, 7.5, 3.5), P.seg(4, 7, 7.5, 10.5)],
  reset: [P.arc(10, 10.5, 6, -30, 270), P.tri(10, 1.2, 10, 7.8, 14.4, 4.5)],
  hint: [P.arc(10, 8, 5, -235, 55), P.seg(7.2, 12, 8, 14), P.seg(12.8, 12, 12, 14), P.seg(8, 14, 12, 14), P.box(8, 16, 4, 1.6), P.box(9, 18, 2, 1.2)],
  home: house,
  gear: [P.arc(10, 10, 2.5, 0, 360, 1.5), P.arc(10, 10, 5.5, 0, 360, 1.6), ...[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return P.seg(10 + c * 6.2, 10 + s * 6.2, 10 + c * 8, 10 + s * 8, 2.2); })],
  help: [P.arc(10, 7, 3.6, -180, 90), P.seg(10, 10.6, 10, 13), P.box(9, 15.2, 2, 2)],
  rank: [P.seg(6, 3, 14, 3), P.seg(6, 3, 6, 8), P.seg(14, 3, 14, 8), P.arc(10, 8, 4, 0, 180), P.seg(10, 12, 10, 15), P.seg(7, 16.5, 13, 16.5), P.arc(6, 6, 2.6, 90, 270, 1.4), P.arc(14, 6, 2.6, -90, 90, 1.4)],
};
const TABS = {
  daily: house,
  stages: [P.seg(2, 16, 7, 7), P.seg(7, 7, 10, 12), P.seg(10, 12, 13, 5), P.seg(13, 5, 18, 16), P.seg(1, 17, 19, 17)],
  rec: [P.box(3, 11, 3, 6), P.box(8.5, 7, 3, 10), P.box(14, 3, 3, 14), P.seg(1, 17.5, 19, 17.5, 1.2)],
  me: [P.arc(10, 6.5, 3.2, 0, 360), P.arc(10, 18, 6.6, 180, 360), P.seg(3.4, 17.5, 16.6, 17.5)],
};
const rows = prims => Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => prims.some(f => f(x + .5, y + .5)) ? '#' : '.').join(''));
const out = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rows(v)]));
const A = out(ICONS), B = out(TABS);
if (process.argv[2] === 'show') for (const [k, v] of Object.entries(Object.assign({}, A, Object.fromEntries(Object.entries(B).map(([k, v]) => ['tab ' + k, v]))))) console.log(k + '\n' + v.map(r => r.replace(/#/g, '██').replace(/\./g, '  ')).join('\n'));
else { const f = o => '{\n' + Object.entries(o).map(([k, v]) => `  ${k}: ['${v.join("', '")}'],`).join('\n') + '\n}'; console.log('const PXI = ' + f(A) + ';\nconst PXT = ' + f(B) + ';'); }

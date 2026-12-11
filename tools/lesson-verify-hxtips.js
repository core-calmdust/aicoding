// (2026-12-12 担当A) hex 追45: the tips of the lessons (2D ls.<id>.hint / intro, 3D ゴイシペン's hints) against the answers of EVERY problem
// (tools/lesson-verify.js hex reads the 3D warm-up = problem 1 only). A tip that the answers of later problems do not follow is a broken
// tip: s_center said 「よい手は盤の中央付近」 for all five, but problems 4・5 already have stones and the best moves (d5・g2) extend the
// own stone toward its edge with a bridge (g2 is on the second row, three from the centre); the 3D asked 「最初の1手が大事」 on problem 5.
// Checks (the answer cells = P.ok or the moves within 15 of the best, as the 2D/3D score 20):
//  b_edge   every answer is on the second row of one of my edges, both cells below empty
//  b_save   every answer is the twin cell of a bridge (stone–stone or stone–edge) whose other cell the opponent just took
//  t_double every answer joins two separate things (my groups or edges) by touching, a bridge or the edge template
//  t_stop   no answer is a cell of an opponent bridge (「ブリッジではない」)
//  t_ladder every answer is on my second row, and an own stone stands on the edge row (the escape)
//  s_center an empty board: the answers on the centre or the short diagonal; with stones: each answer bridges from an own stone along my
//           direction (toward my edges, not sideways) (2D hint 14 languages say both; the 3D ask of a problem with stones does not say 「最初の1手」)
//  s_block  no answer touches an opponent stone (「くっつけずに」)
//  s_plan   every answer shortens my connection, lengthens the opponent's or secures an own stone to my edge (bridge + edge template);
//           the old hint 「両方の最短の道が交わるところ」 fitted 3 of 5 (h8 secures the edge, d6 only shortens mine)
// Called from tools/lesson-verify.js hex.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
function verify(opt) {
  const E = require(path.join(ROOT, 'board/hex/engine.js')), L = (opt && opt.lessons) || JSON.parse(fs.readFileSync(path.join(ROOT, 'board/hex/lessons.json'), 'utf8'));
  const out = [], DR = [-1, -1, 0, 1, 1, 0], DC = [0, 1, 1, 0, -1, -1], BR = [[-2, 1], [-1, 2], [1, 1], [2, -1], [1, -2], [-1, -1]];
  const okOf = P => { if (P.ok) return P.ok.slice(); const best = Math.max(...P.sc.map(e => e[1])); return P.sc.filter(e => e[1] >= best - 15).map(e => e[0]); };
  for (const s of L.steps) s.problems.forEach((P, i) => {
    const a = m => out.push({ step: s.id, q: i + 1, msg: '追45 ' + m });
    const n = P.s.n, b = P.s.b, me = P.s.side, op = 3 - me, C = x => '.rb'.indexOf(b[x]), rc = x => [Math.floor(x / n), x % n], id = (r, c) => r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1;
    const nb = x => { const [r, c] = rc(x); return DR.map((d, k) => id(r + d, c + DC[k])).filter(y => y >= 0); };
    const bridges = x => { const [r, c] = rc(x), o = []; for (const [dr, dc] of BR) { const j = id(r + dr, c + dc); if (j < 0) continue; const cm = nb(x).filter(y => nb(j).includes(y)); if (cm.length === 2) o.push([j, cm]); } return o; };
    const row = (x, p) => { const [r, c] = rc(x); const t = p === 1 ? r : c; return Math.min(t, n - 1 - t); };   // distance from p's nearer edge
    const side = (x, p) => { const [r, c] = rc(x); const t = p === 1 ? r : c; return t <= n - 1 - t ? 0 : 1; };
    const below = (x, p) => nb(x).filter(y => row(y, p) === 0 && side(y, p) === side(x, p) && row(x, p) === 1);
    const g = new Array(n * n).fill(-1); let G = 0; for (let x = 0; x < n * n; x++) if (C(x) === me && g[x] < 0) { const q = [x]; g[x] = G; while (q.length) { const y = q.pop(); for (const z of nb(y)) if (C(z) === me && g[z] < 0) { g[z] = G; q.push(z); } } G++; }
    const joins = x => { const S = new Set(); for (const y of nb(x)) if (C(y) === me) S.add('g' + g[y]); for (const [j, cm] of bridges(x)) if (C(j) === me && cm.every(z => !C(z))) S.add('g' + g[j]);
      if (row(x, me) === 0) S.add('e' + side(x, me)); if (row(x, me) === 1 && below(x, me).length === 2 && below(x, me).every(z => !C(z))) S.add('e' + side(x, me)); return S; };
    const cells = okOf(P).filter(x => x !== 1023), nm = x => E.nameOf(x, n);
    const stones = [...b].filter(ch => ch !== '.').length;
    if (s.id === 'b_edge') cells.forEach(x => { if (row(x, me) !== 1 || below(x, me).some(z => C(z))) a(`${nm(x)} is not a second-row cell with both cells below empty`); });
    if (s.id === 'b_save') cells.forEach(x => { const ok = bridges(x).some(([j, cm]) => false) || (() => {   // x and y = the two cells between two of my stones, or a stone and my edge
        for (let y = 0; y < n * n; y++) { if (C(y) !== op) continue; const cmn = nb(x).filter(z => nb(y).includes(z) && C(z) === me);
          if (cmn.some(z => { const ends = nb(x).filter(w => nb(y).includes(w)); return ends.length === 2 && ends.every(w => C(w) === me); })) return true;   // stone–stone: x, y carriers of a bridge whose stones are both mine
          if (row(x, me) === 0 && row(y, me) === 0 && side(x, me) === side(y, me) && nb(x).some(z => nb(y).includes(z) && C(z) === me && row(z, me) === 1)) return true; }   // stone–edge
        return false; })(); if (!ok) a(`${nm(x)} is not the twin of a bridge cell the opponent took`); });
    if (s.id === 't_double') cells.forEach(x => { if (joins(x).size < 2) a(`${nm(x)} joins ${[...joins(x)]} (two things wanted)`); });
    if (s.id === 't_stop') cells.forEach(x => { for (let y = 0; y < n * n; y++) if (C(y) === op) for (const [j, cm] of bridges(y)) if (C(j) === op && cm.includes(x) && cm.every(z => !C(z))) a(`${nm(x)} is a cell of an opponent bridge`); });
    if (s.id === 't_ladder') { cells.forEach(x => { if (row(x, me) !== 1) a(`${nm(x)} is not on the second row`); }); if (![...b].some((ch, x) => C(x) === me && row(x, me) === 0)) a('no own stone on the edge row (the escape)'); }
    if (s.id === 's_block') cells.forEach(x => { if (nb(x).some(y => C(y) === op)) a(`${nm(x)} touches an opponent stone`); });
    if (s.id === 's_plan') { const q = E.Pos.from(P.s); cells.forEach(x => { const r = q.clone().play(x); const tmpl = bridges(x).some(([j, cm]) => C(j) === me && cm.every(z => !C(z))) && row(x, me) === 1 && below(x, me).length === 2 && below(x, me).every(z => !C(z)); if (!(r.need(me) < q.need(me) || r.need(op) > q.need(op) || tmpl)) a(`${nm(x)} neither shortens mine, lengthens theirs nor secures a stone to my edge`); }); }
    if (s.id === 's_center') cells.forEach(x => { const [r, c] = rc(x), m = (n - 1) / 2;
      if (!stones) { if (!(Math.max(Math.abs(r - m), Math.abs(c - m), Math.abs(r + c - 2 * m)) <= 1 || r + c === n - 1)) a(`empty board: ${nm(x)} is neither near the centre nor on the short diagonal`); }
      else if (!bridges(x).some(([j, cm]) => { const [r2, c2] = rc(j), dr = Math.abs(r - r2), dc = Math.abs(c - c2); return C(j) === me && cm.every(z => !C(z)) && (me === 1 ? dr >= dc : dc >= dr); })) a(`${nm(x)} does not bridge from an own stone toward the edge`); });
  });
  // the words that say it
  { const sp = L.steps.find(x => x.id === 's_plan'), CROSS = /交わる|cross|交叉|교차|cruzan|croisent|cruzam|kreuzen|मिलते|تتقاطع|пересека|bersilangan|kesiş/i;
    const both = sp && sp.problems.every(P => { const q = E.Pos.from(P.s), me = P.s.side; return okOf(P).filter(x => x !== 1023).every(x => { const r = q.clone().play(x); return r.need(me) < q.need(me) && r.need(3 - me) > q.need(3 - me); }); });
    if (sp && !both) { const w0 = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'board/hex/i18n.js'), 'utf8'))(w0); for (const [l, T] of Object.entries(w0.I18N || {})) if (CROSS.test(String(T['ls.s_plan.hint'] || ''))) out.push({ step: 's_plan', q: 0, msg: `追45 ${l} hint says the paths cross, but not every answer both shortens and blocks` }); } }
  const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'board/hex/i18n.js'), 'utf8'))(w);
  const KEY = { ja: 'ブリッジ', en: 'bridge', zh: '桥', ko: '브리지', es: 'puente', fr: 'pont', pt: 'ponte', de: 'Brücke', hi: 'पुल', ar: 'جسر', ru: 'мост', 'zh-TW': '橋', id: 'jembatan', tr: 'köprü' };
  const sc = L.steps.find(x => x.id === 's_center'), withStones = sc && sc.problems.some(P => /[rb]/.test(P.s.b));
  if (withStones) for (const l of Object.keys(KEY)) { const t = String(((w.I18N || {})[l] || {})['ls.s_center.hint'] || ''); if (!t.includes(KEY[l])) out.push({ step: 's_center', q: 0, msg: `追45 ${l} hint 「${t}」 says nothing for the problems with stones` }); }
  const src = fs.readFileSync(path.join(ROOT, 'atlas/lessons3d.js'), 'utf8'), m = src.match(/s_center: (\['いちばん強い最初の1手[^\]]*\])/);
  if (m && sc) { const asks = JSON.parse(m[1].replace(/'/g, '"')); sc.problems.forEach((P, i) => { if (/[rb]/.test(P.s.b) && /最初の1手|1手目/.test(asks[i % 5])) out.push({ step: 's_center', q: i + 1, msg: `追45 3D ask 「${asks[i % 5]}」 on a board with stones` }); }); }
  return out;
}
module.exports = { verify };
if (require.main === module) { const f = verify(); f.forEach(x => console.log(`NG ${x.step} q${x.q}: ${x.msg}`)); console.log(f.length ? `${f.length} NG` : 'hex tips (追45): all hold'); process.exitCode = f.length ? 1 : 0; }

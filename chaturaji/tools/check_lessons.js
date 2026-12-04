/* チャトラジ — レッスンの検査: node chaturaji/tools/check_lessons.js
   ①10レッスン×5問 ②各問の正解（ok）を、その局面の手を全部作り直して「仕事をする最初の1手」と同じ集合か確かめる
     （駒のレッスン＝その駒で取る手、dice＝取る手、bigger＝最大の点の取り、kingtake／safe／triumph＝この番のうちに王を取る／
     番の終わりに王が狙われない／舟の勝利になる手の組の最初の1手）③best が ok に入る・ヒントの輪が best の駒を指す（safe は王・王を狙っている駒でもよい）
     ④間違いの手もある（全部の手が正解ではない）⑤全部の手で say() の言葉が14言語で出る（「ミス」と言わない）
     ⑥タイトル・説明・目標・ヒントが14言語で埋まっている。 */
global.window = {}; global.localStorage = { getItem: () => null, setItem: () => {} };
const E = require('../engine.js'), D = require('../lessons.json');
require('../i18n.js'); const LS = require('../lessons.js');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const PIECE = { king: E.K, elephant: E.EL, horse: E.HO, boat: E.BO, pawn: E.PA };
let ng = 0, n = 0; const bad = m => { ng++; console.log('NG', m); };
function load(P) { const s = E.newGame('biruni', null, 1); s.b = Int8Array.from(P.b); s.turn = P.me; s.ph = 'roll'; s.ctrl = [0, 1, 2, 3].map(k => E.kingOn(s, k) ? k : -1); s.kc = s.ctrl.map(c => c < 0 ? 1 : 0); E.roll(s, P.d); return s; }
const u = m => m.f + '.' + m.t;
function kingSafe(st, me) { const k = E.kingSq(st, me); if (k < 0) return false; for (let i = 0; i < 64; i++) { const v = st.b[i]; if (!v || E.friend(st, E.seatOf(v), me) || st.ctrl[E.seatOf(v)] < 0) continue; if (E.attacks(st, i, []).includes(k)) return false; } return true; }
function plansEnd(s) { return E.plans(s, 4000).map(p => { if (!p.s.done && p.s.turn === s.turn && p.s.ph === 'move') { const c = E.clone(p.s); E.pass(c); p.s = c; } return p; }); }
function boatOf(s, ms) { const c = E.clone(s); for (const m of ms) { const mm = E.moves(c).find(x => x.f === m.f && x.t === m.t && x.pr === m.pr); if (!mm) return false; if (E.apply(c, mm).boat) return true; } return false; }
if (D.steps.length !== 10) bad('レッスンが10でない');
for (const L of D.steps) {
  for (const k of ['title', 'sub', 'intro', 'goal', 'hint']) for (const l of LANGS) { const t = LS.t(l, `ls.${L.id}.${k}`); if (!t || t === `ls.${L.id}.${k}`) bad(`${L.id}.${k} ${l} がない`); }
  if (L.problems.length !== 5) bad(L.id + ' が5問でない');
  L.problems.forEach((P, qi) => {
    n++; const id = `${L.id}#${qi + 1}`, s = load(P); if (s.ph !== 'move' || s.turn !== P.me) { bad(id + ' 目が使えない'); return; }
    const mv = E.moves(s), all = new Set(mv.map(u)); let want;
    if (PIECE[L.id]) want = mv.filter(m => E.typeOf(s.b[m.f]) === PIECE[L.id] && s.b[m.t]);
    else if (L.id === 'dice') want = mv.filter(m => s.b[m.t]);
    else if (L.id === 'bigger') { const caps = mv.filter(m => s.b[m.t]), mx = Math.max(...caps.map(m => E.VAL[E.typeOf(s.b[m.t])])); want = caps.filter(m => E.VAL[E.typeOf(s.b[m.t])] === mx); }
    else { const ps = plansEnd(s).filter(p => p.ms.length);
      const okp = L.id === 'kingtake' ? ps.filter(p => [0, 1, 2, 3].some(k => !E.friend(s, k, P.me) && E.kingOn(s, k) && !E.kingOn(p.s, k)))
        : L.id === 'safe' ? ps.filter(p => kingSafe(p.s, P.me)) : ps.filter(p => boatOf(s, p.ms));
      want = okp.map(p => p.ms[0]); }
    const W = [...new Set(want.map(u))].sort(), O = P.ok.slice().sort();
    if (W.join() !== O.join()) bad(`${id} 正解の集合が違う ok=${O} 計算=${W}`);
    for (const x of P.ok) if (!all.has(x)) bad(id + ' 正解が合法手でない ' + x);
    if (!P.ok.includes(u(P.best))) bad(id + ' best が正解に入っていない');
    const ring = LS.hintPts(P), kq = E.kingSq(s, P.me), attacker = j => s.b[j] && !E.friend(s, E.seatOf(s.b[j]), P.me) && E.attacks(s, j, []).includes(kq);
    // (safe: the hint may ring the attacker — 「王を狙っている駒を探して」)
    if (!ring.includes(P.best.f) && !ring.includes(P.best.t) && !(L.id === 'safe' && ring.some(j => j === kq || attacker(j)))) bad(id + ' ヒントが best（safe は狙っている駒）を指さない');
    if (P.ok.length >= all.size) bad(id + ' 全部の手が正解');
    for (const m of mv) for (const l of LANGS) { const r = LS.say(E, L.id, P, s, m, l); if (!r.text || /undefined|\{|ミス/.test(r.text) || r.right !== P.ok.includes(u(m))) { bad(`${id} say ${l} ${u(m)} ${r.text}`); break; } }
  });
}
console.log(`${D.steps.length}レッスン・${n}問、${ng ? ng + '件の問題' : 'すべて合格'}`); process.exit(ng ? 1 : 0);

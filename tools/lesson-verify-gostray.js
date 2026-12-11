// (2026-12-12 担当A, claude/lesson-quality.md 追42・追20・追78・追61) 詰碁: the words after a move off the solution.
// Every tsumego of 2 moves or more in board/go/puzzles.json × the wrong first moves the pages play on (inside the problem's area, not
// the solution, not hopeless: board/go/learn.js puzzleMove — with --quick the first 6 of each puzzle) × EVERY reply of the opponent
// (its legal points in the area, + pass):
//   - the class of board/go/pzwhy.js why() against the board recomputed here (stones taken = your stones before and after the reply;
//     atari = a chain of yours next to the reply down to one liberty; the target's fewest liberties counted again; in the area);
//   - the words in the 14 languages: every class present and filled ({k} {n} {g}, no '{' left), no praise (追20), no closeness word (追78),
//     the numbers after a colon or in CJK (追58・追61), ゴイシペン's 3D words casual (no です・ます);
//   - the pages use it: atlas/puzzles.js goMoved → goStray, board/go/learn.js puzzleMove → GoPzWhy, both load board/go/pzwhy.js
//     (atlas/lazy.js · board/go/index.html).
// Usage: node tools/lesson-verify-gostray.js [--quick]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const KEYS = ['pass', 'cap1', 'capN', 'atari', 'libUp', 'link', 'libDown', 'inside', 'move', 'reach', 'noreach'];
const PRAISE = /いい調子|すごい|ナイス|お見事|いい手|Nice|Great|Well done|Good move|不错|不錯|좋아|¡Bien|Bravo|Muito bem|Gut gemacht|Отлично|Harika|Bagus|शाबाश|أحسنت/;
const NEAR = /おしい|惜しい|おしかった|あと少し|あと一歩|いい線|So close|Almost|One step short|Too bad|差一|可惜|아깝|Casi|Por poco|Presque|Dommage|Quase|Por pouco|Knapp|Schade|Почти|Чуть-чуть|Жаль|Az kaldı|Hampir|Sayang|लगभग|अफ़सोस|اقتربت|خسارة/;
const COLON = ['en', 'es', 'fr', 'pt', 'de', 'ru', 'hi', 'ar', 'tr', 'id'];
const O_TARGET = new Set(['capture', 'kill', 'semeai', 'cut']);
function verify(opt) {
  opt = opt || {};
  const quick = !!opt.quick;
  const W = opt.W || require(path.join(ROOT, 'board/go/pzwhy.js'));
  const R = require(path.join(ROOT, 'board/go/rules.js')), TS = require(path.join(ROOT, 'board/go/tsumego.js'));
  const out = [], add = (step, q, msg) => out.push({ step, q, msg });
  // ---- the words
  for (const lang of LANGS) for (const k of KEYS) if (!(W.T[lang] && W.T[lang][k])) add('words', lang, `追42 ${lang} has no ${k}`);
  for (const k of KEYS) if (!(W.OWN.ja && W.OWN.ja[k] && W.OWN.ja[k].length)) add('words', 'ja@pen', `追42 ゴイシペン has no ${k}`);
  const all = [...LANGS.flatMap(l => Object.entries(W.T[l] || {}).map(([k, s]) => [l, k, s])), ...Object.entries(W.OWN.ja || {}).flatMap(([k, a]) => a.map(s => ['ja@pen', k, s]))];
  for (const [l, k, s] of all) {
    if (PRAISE.test(s)) add('words', l, `追20 praise in ${k}: ${s}`);
    if (NEAR.test(s)) add('words', l, `追78 a closeness word in ${k}: ${s}`);
    if (/reach/.test(k) && !(/\{n\}/.test(s) && /\{g\}/.test(s))) add('words', l, `${k} does not say the moves left {n} and the goal {g}`);
    if (/^(capN|libUp|libDown)$/.test(k) && !/\{k\}/.test(s)) add('words', l, `${k} does not say the count {k}`);
    if (COLON.includes(l) && /\{[nk]\}/.test(s) && !/:\s?\{[nk]\}/.test(s)) add('words', l, `追61 a number not after a colon in ${k}: ${s}`);
    if (l === 'ja@pen' && /です|ます|でした|ました/.test(s)) add('words', l, `ゴイシペン speaks politely: ${s}`);
  }
  // ---- the pages
  const pj = fs.readFileSync(path.join(ROOT, 'atlas/puzzles.js'), 'utf8'), at = pj.indexOf('async function goMoved'), gm = pj.slice(at, at + 4000);
  if (!/GoPzWhy && window\.GoRules\) return goStray\(p, mv, r\)/.test(gm) || /B\.tx\('pz\.stray'/.test(gm)) add('pages', '3D', 'atlas/puzzles.js goMoved does not call goStray (or still says pz.stray)');
  if (!/"go": \[[^\]]*board\/go\/pzwhy\.js/.test(fs.readFileSync(path.join(ROOT, 'atlas/lazy.js'), 'utf8'))) add('pages', '3D', 'atlas/lazy.js does not load board/go/pzwhy.js');
  if (!/<script src="pzwhy\.js\?v=\w+"><\/script><script src="learn\.js/.test(fs.readFileSync(path.join(ROOT, 'board/go/index.html'), 'utf8'))) add('pages', '2D', 'board/go/index.html does not load pzwhy.js before learn.js');
  if (!/GoPzWhy[\s\S]{0,80}why\(R, Pz\.Pi, mid, r\)/.test(fs.readFileSync(path.join(ROOT, 'board/go/learn.js'), 'utf8'))) add('pages', '2D', 'board/go/learn.js puzzleMove does not use GoPzWhy');
  // ---- the boards
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/go/puzzles.json'), 'utf8'));
  const pts = (a, n) => (a || []).map(s => R.parseCoord(s, n)).filter(i => i != null && i >= 0);
  let nP = 0, nM = 0, nR = 0; const seen = {};
  for (const T of D.themes) for (const [j, P0] of T.puzzles.entries()) {
    if (P0.n < 2 || (quick && j >= 3)) continue;
    nP++;
    const sp = P0.s, pos = R.Pos.from(sp), n = pos.n;
    const P = { s: sp, goal: P0.goal, target: pts(P0.target, n), region: pts(P0.region, n), n: P0.n, answer: R.parseCoord(P0.answer, n), line: pts(P0.line, n) };
    const me = pos.turn, list = TS.solve(P, [], P.n, false) || [];
    let k0 = 0;
    for (const m of P.region) {
      if (!pos.legal(m)) continue;
      const e = list.find(x => x.m === m); if (e && e.need > 0 && e.need <= P.n) continue;   // the solution
      if (e && e.need === 0 && e.hopeless) continue;                                          // taken back at once (pz.bl.reach)
      if (quick && k0++ >= 6) break;
      const mid = pos.tryPlay(m).pos; nM++;
      for (const r of [R.PASS, ...P.region.filter(x => mid.legal(x))]) {
        nR++;
        const w = W.why(R, P, mid, r); seen[w.k] = (seen[w.k] || 0) + 1;
        let exp;
        if (r === R.PASS) exp = 'pass';
        else {
          const af = mid.tryPlay(r).pos, lost = mid.count(me) - af.count(me);
          const nb = R.nbrs(n), atari = [0, 1, 2, 3].some(q => { const s = nb[r * 4 + q]; return s >= 0 && af.b[s] === me && af.group(s).libs === 1 && mid.group(s).libs > 1; });
          const minL = (q, c) => Math.min(Infinity, ...P.target.filter(i => q.b[i] === c).map(i => q.group(i).libs));
          const size = (q, c) => { const S = new Set(); for (const i of P.target) if (q.b[i] === c) q.group(i).stones.forEach(x => S.add(x)); return S.size; };
          if (lost) exp = lost === 1 ? 'cap1' : 'capN';
          else if (atari) exp = 'atari';
          else if (O_TARGET.has(P.goal)) { const o = 3 - me, b = minL(af, o); exp = b > minL(mid, o) && b < Infinity ? 'libUp' : size(af, o) > size(mid, o) + 1 ? 'link' : 'move'; }
          else exp = minL(af, me) < minL(mid, me) ? 'libDown' : P.goal === 'live' && P.region.includes(r) ? 'inside' : 'move';
          if (w.k === 'capN' && w.n !== lost) add(T.id, j, `reply ${r}: capN ${w.n} but ${lost} lost`);
        }
        if (w.k !== exp) add(T.id, j, `move ${m} reply ${r}: why() says ${w.k}, the board says ${exp}`);
        for (const lang of LANGS) for (const reach of [true, false]) { const s = W.say(lang, w, reach, P.n - 1, 'G'); if (/\{|undefined|NaN|Infinity/.test(s)) add(T.id, j, `${lang} unfilled: ${s}`); }
      }
    }
  }
  return { out, nP, nM, nR, seen };
}
module.exports = { verify };
if (require.main === module) {
  const r = verify({ quick: process.argv.includes('--quick') });
  for (const o of r.out.slice(0, 40)) console.log(`NG ${o.step} ${o.q}: ${o.msg}`);
  console.log(`go stray (追42): ${r.nP} tsumego × ${r.nM} wrong moves × ${r.nR} replies; classes ${JSON.stringify(r.seen)}; ${r.out.length ? r.out.length + ' NG' : 'all hold'}`);
  process.exit(r.out.length ? 1 : 0);
}

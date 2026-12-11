// (2026-11-24 第2期・担当A) backgammon: the choice questions — ブロットに当たる目（shots）・レースのピップ（race） — checked strictly:
//   ① every count recounted over the 36 rolls with the rules (bg.js genPlays, an own loop — not shots_facts.js), the pips, the right button
//   ② the right count on one button only, all buttons different   ③ 4 buttons (3 wrong)   ④ shots: the marked checker is the side's
//   single checker and some roll hits it; race: no contact   ⑤ no other lesson / puzzle / warm-up position the same (either side's view)
//   ⑥ shots: distances + sum rolls + blocked rolls never go down; race: the gap never grows   ⑦⑧ every wrong button: its kind
//   (BGChoice.kind, board/backgammon/i18n-ls2.js) is what the count really overlooks, and the words in all 14 languages fill every {…};
//   the parts said in the answer hold on the board (all rolls with a direct number hit; each blocked roll would hit without the
//   owner's points)   追23 the % is n/36   追40 a lesson with 3+ choice questions puts the right answer on 2+ different buttons.
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..');
module.exports = function (opt) {
  const BG = require(path.join(ROOT, 'board/backgammon/bg.js')), F = [], J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const LS = (opt && opt.lessons) || J('board/backgammon/lessons.json'), w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'board/backgammon/i18n-ls2.js'), 'utf8'))(w);
  const C = w.BGChoice, I = w.I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const bad = (step, q, msg) => F.push({ step, q, msg });
  const dec = s => { const p = new Int8Array(52); for (let i = 0; i < 52; i++) p[i] = parseInt(s[i], 16); return p; };
  const hitsOn = (p, sd, pt, a, b) => BG.genPlays(p, 1 - sd, a, b).some(x => x.pos[sd * 26 + pt] === 0 && x.pos[sd * 26 + 25] > p[sd * 26 + 25]);
  // every other position of the course (both halves swapped too = the same board seen from the other side)
  const sw = s => s.slice(26) + s.slice(0, 26), others = new Map();
  const add = (pos, where) => { for (const x of [pos, sw(pos)]) { if (!others.has(x)) others.set(x, []); others.get(x).push(where); } };
  LS.steps.forEach(s => s.problems.forEach((P, i) => add(P.pos, `${s.id} q${i + 1}`)));
  JSON.stringify(J('board/backgammon/puzzles.json')).replace(/"pos":"([0-9a-f]{52})"/g, (_, x) => add(x, 'puzzle'));
  JSON.stringify(J('board/backgammon/ramps.json')).replace(/"pos":"([0-9a-f]{52})"/g, (_, x) => add(x, 'warm-up'));
  const tr = lang => (k, v) => { let s = (I[lang] || {})[k]; if (s === undefined) return '⟨' + k + '⟩'; return String(s).replace(/\{(\w+)\}/g, (m, x) => v && v[x] !== undefined ? v[x] : m); };
  for (const s of LS.steps) {
    const ch = s.problems.map((P, i) => [P, i]).filter(([P]) => P.kind === 'choice');
    if (ch.length >= 3 && new Set(ch.map(([P]) => P.ans)).size < 2) bad(s.id, 0, `追40: the right answer is always button ${ch[0][0].ans + 1}`);
    let prevM = -1, prevGap = Infinity;
    for (const [P, i] of ch) {
      if (P.q !== 'shots' && P.q !== 'race') continue;
      const q = i + 1, p = dec(P.pos), v = P.qv || {}, vals = P.opts.map(o => JSON.stringify(o));
      if (new Set(vals).size !== vals.length) bad(s.id, q, '②: two buttons are the same');
      if (P.opts.length < 4) bad(s.id, q, `③: ${P.opts.length} buttons`);
      const near = (others.get(P.pos) || []).filter(x => x !== `${s.id} q${q}`); if (near.length) bad(s.id, q, `⑤: the same board as ${near.join(', ')}`);
      let right;
      if (P.q === 'shots') {
        const [sd, pt] = (P.mk || [])[0] || [];
        if (sd !== P.side || p[sd * 26 + pt] !== 1) { bad(s.id, q, '④: the marked point is not a single checker of the side'); continue; }
        const o = 1 - sd, t = 25 - pt, ds = []; for (let k = 25; k > t; k--) if (p[o * 26 + k]) ds.push(k - t); ds.sort((a, b) => a - b);
        const hit = [], dir = [], sum = [], blk = [], dsD = ds.filter(d => d <= 6);
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
          const r = a + '-' + b, h = hitsOn(p, sd, pt, a, b), st = a === b ? [a, 2 * a, 3 * a, 4 * a] : [a, b, a + b], dn = dsD.includes(a) || dsD.includes(b);
          if (dn && !h) bad(s.id, q, `⑧: ${r} has a direct number but does not hit (the words say every roll with ${dsD.join('/')} hits)`);
          if (h) { hit.push(r); (dn ? dir : sum).push(r); } else if (ds.some(d => st.includes(d))) {
            blk.push(r); const p2 = p.slice(); for (let k = 1; k <= 24; k++) if (k !== pt && p2[sd * 26 + k] >= 2) p2[sd * 26 + k] = 0;
            if (!hitsOn(p2, sd, pt, a, b)) bad(s.id, q, `⑧: ${r} is said to be blocked by ${sd}'s points, but it misses without them too`);
          }
        }
        const T1 = { 1: 11, 2: 12, 3: 14, 4: 15, 5: 15, 6: 17, 7: 6, 8: 6, 9: 5, 10: 3, 11: 2, 12: 3, 15: 1, 16: 1, 18: 1, 20: 1, 24: 1 };
        const fx = { n: hit.length, p: Math.round(hit.length / 36 * 100), d: ds[0], ds, dn: dir.length, cn: sum.length, cl: sum, bn: blk.length, bl: blk, S: ds.reduce((x, d) => x + (T1[d] || 0), 0) };
        for (const k in fx) if (JSON.stringify(fx[k]) !== JSON.stringify(v[k])) bad(s.id, q, `①: ${k} is ${JSON.stringify(fx[k])} on the board, stored ${JSON.stringify(v[k])}`);
        if (!hit.length) bad(s.id, q, '④: no roll hits the blot');
        right = P.opts.findIndex(o => o[1] === hit.length);
        const M = ds.length + sum.length + blk.length; if (M < prevM) bad(s.id, q, `⑥: easier (distances+sums+blocked ${M}) than the one before (${prevM})`); prevM = M;
        P.opts.forEach((o, k) => { if (k === right) return; const x = o[1];
          const kind = x < fx.n ? (x === fx.dn ? 'direct' : 'low') : fx.bn && x === fx.n + fx.bn ? 'block' : ds.length > 1 && x === fx.S ? 'dup' : 'high';
          if (C.kind(P, k) !== kind) bad(s.id, q, `⑦: ${x} is a "${kind}" miss, BGChoice says "${C.kind(P, k)}"`); });
      } else {
        if (BG.contact(p)) bad(s.id, q, '④: the checkers still meet (not a race)');
        const a = BG.pips(p, P.side), b = BG.pips(p, 1 - P.side); if (a !== v.a || b !== v.b) bad(s.id, q, `①: pips ${a}/${b}, stored ${v.a}/${v.b}`);
        right = P.opts.findIndex(o => { const [k, n] = Array.isArray(o) ? o : [o]; return a === b ? k === 'even' : k === (a < b ? 'lead_c' : 'lead_o') && n === Math.abs(a - b); });
        const gap = Math.abs(a - b); if (gap > prevGap) bad(s.id, q, `⑥: the gap ${gap} is bigger (easier) than the one before (${prevGap})`); prevGap = gap;
        P.opts.forEach((o, k) => { if (k === right) return; const [kk] = Array.isArray(o) ? o : [o];
          const kind = a === b ? 'noLead' : kk === 'even' ? 'even' : kk !== (a < b ? 'lead_c' : 'lead_o') ? 'side' : 'diff';
          if (C.kind(P, k) !== kind) bad(s.id, q, `⑦: ${JSON.stringify(o)} is a "${kind}" miss, BGChoice says "${C.kind(P, k)}"`); });
      }
      if (right !== P.ans) bad(s.id, q, `①: the right button is ${right + 1}, stored ${P.ans + 1}`);
      if (P.opts.filter((o, k) => k !== right).length < 3) bad(s.id, q, '③: fewer than 3 wrong buttons');
      if (P.q === 'shots' && Math.round(v.n / 36 * 100) !== v.p) bad(s.id, q, `追23: ${v.n}/36 is not ${v.p}%`);
      // the words: every wrong button gets its own explanation in every language, with nothing left unfilled
      for (const L of LANGS) { const T = tr(L), V = { c: 'C', o: 'O' };
        const whyT = P.q === 'shots' ? C.shotsWhy(P, T, V) : ''; if (/[{⟨]/.test(whyT)) bad(s.id, q, `⑧ ${L}: the answer's parts unfilled: ${whyT}`);
        if (P.q === 'shots' && L === 'en' && v.dn && !whyT.includes(String(v.dn))) bad(s.id, q, '⑧: the answer does not say the direct count');
        P.opts.forEach((o, k) => { if (k === P.ans) return; const x = C.ng(P, k, T, V);
          if (!x || /[{⟨]/.test(x)) bad(s.id, q, `追22 ${L}: button ${k + 1} has no explanation (${x})`); }); }
    }
  }
  // (2026-12-04 担当A3) the cube questions (cube・racecube・takepoint: ダブル／テイク) — ① the answer is the engine's (pre-roll 2-ply, BG.cubeDecision,
  //   money, centred cube) ② its equity beats the next choice by 0.05+ ⑧ the numbers said (p・g・l・nd・dt・tk) are the engine's now
  //   ⑧ racecube: the lead (gap ÷ pips of the side on roll) agrees with the 8%／12% the step teaches. ③ by the game: take／pass is 2 choices, double 3.
  let EN = null; try { EN = require(path.join(ROOT, 'board/backgammon/tools/load.js')).BG; } catch (e) { bad('cube', 0, 'the engine (board/backgammon/tools/load.js) does not load: ' + e.message); }
  for (const s of EN ? LS.steps : []) s.problems.forEach((P, i) => {
    if (P.kind !== 'choice' || (P.q !== 'double' && P.q !== 'take')) return;
    const q = i + 1, p = dec(P.pos), d = P.q === 'take' ? 1 - P.side : P.side, v = EN.evalRoll(p, d, 2), c = EN.cubeDecision(v, { me: d, cube: 1, owner: -1, matchLen: 0 });
    const ans = P.q === 'take' ? (c.take ? 'take' : 'pass') : !c.double ? 'nd' : c.take ? 'dt' : 'dp';
    if (P.opts[P.ans] !== ans || P.why !== ans) bad(s.id, q, `①: the engine says ${ans}, stored ${P.opts[P.ans]} (why ${P.why})`);
    if (P.opts.length !== (P.q === 'take' ? 2 : 3) || new Set(P.opts).size !== P.opts.length) bad(s.id, q, '③: the choices are not take/pass or nd/dt/dp');
    const m = P.q === 'take' ? Math.abs(c.dt - c.dp) : ans === 'nd' ? c.nd - Math.min(c.dt, c.dp) : Math.min(Math.min(c.dt, c.dp) - c.nd, Math.abs(c.dt - c.dp));
    if (m < 0.05) bad(s.id, q, `②: the next choice is only ${m.toFixed(3)} behind`);
    const pc = x => String(Math.round(x * 100)), V = P.qv || {}, E = P.q === 'take' ? { p: pc(1 - v[0]), g: pc(v[3]), l: pc(v[1]) } : { p: pc(v[0]), g: pc(v[1]), l: pc(v[3]) };
    for (const k in E) if (Math.abs(+E[k] - +V[k]) > 1) bad(s.id, q, `⑧: ${k} is ${E[k]}% now, the words say ${V[k]}%`);
    const num = P.q === 'take' ? { tk: -c.dt } : { nd: c.nd, dt: c.dt }; for (const k in num) if (Math.abs(num[k] - +V[k]) > 0.01) bad(s.id, q, `⑧: ${k} is ${num[k].toFixed(3)} now, the words say ${V[k]}`);
    if (s.id === 'racecube') { const a = EN.pips(p, d), b = EN.pips(p, 1 - d), r = (b - a) / a * 100, R = r < 8 ? (P.q === 'take' ? 'take' : 'nd') : r <= 12 ? (P.q === 'take' ? 'take' : 'dt') : (P.q === 'take' ? 'pass' : 'dp');
      if (EN.contact(p)) bad(s.id, q, '④: not a race');
      if (R !== ans) bad(s.id, q, `⑧: the lead ${r.toFixed(1)}% (${a} vs ${b}) says ${R} by the 8%/12% the step teaches, the answer is ${ans}`); }
  });
  // (2026-12-04 担当A3) the play problems of the verified steps (PLAY_DONE): ① the stored answer is the engine's best play (2-ply on every
  //   legal play, as board/backgammon/tools/load.js) ② it beats the 2nd by 0.05+ ③ 3+ legal plays ⑧ the 2D tags (tag.off・hit・enter・make・prime・
  //   shots・safe・noshots) hold on the board after the answer.
  let PD = null;
  const PLAY_DONE = ['enter', 'hit', 'bearoff', 'prime', 'anchor', 'blitz', 'escape', 'safe', 'bold', 'bearcontact', 'bearopt', 'holding', 'backgame', 'gammon', 'open3', 'race'];
  for (const s of EN ? LS.steps.filter(s => PLAY_DONE.includes(s.id)) : []) s.problems.forEach((P, i) => {
    if (P.kind !== 'play') return;
    const q = i + 1, p = dec(P.pos), sd = P.side, o = 1 - sd, key = x => EN.key(x);
    const pl = EN.analyzePlays(p, sd, P.dice[0], P.dice[1], { ply: 2, keep1: 99, margin1: 99, keep2: 99, margin2: 99 });
    const after = m => { const x = p.slice(); for (let k = 0; k + 1 < m.length; k += 2) EN.apply(x, sd, m.charCodeAt(k) - 65, m.charCodeAt(k + 1) - 65); return x; };
    const a = after(P.plays[0][0]);
    if (key(pl[0].pos) !== key(a)) bad(s.id, q, `①: the engine's best is not the stored answer ${P.plays[0][0]}`);
    if (pl.length < 3) bad(s.id, q, `③: ${pl.length} legal plays`);
    if (pl.length > 1 && pl[0].e - pl[1].e < 0.05) bad(s.id, q, `②: the 2nd play is only ${(pl[0].e - pl[1].e).toFixed(3)} behind`);
    let enter = 0; for (let k = 0; k < P.plays[0][0].length; k += 2) if (P.plays[0][0].charCodeAt(k) - 65 === 25) enter++;
    let run = 0, prime = 0; for (let k = 1; k <= 24; k++) { run = a[sd * 26 + k] >= 2 ? run + 1 : 0; prime = Math.max(prime, run); }
    let shots = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (EN.genPlays(a, o, x, y).some(z => z.pos[sd * 26 + 25] > a[sd * 26 + 25])) shots++;
    const F = { off: a[sd * 26] - p[sd * 26], hit: a[o * 26 + 25] - p[o * 26 + 25], enter, prime, shots, safe: shots, noshots: shots };
    for (const [t, n] of P.tags || []) { const ok = t === 'make' ? a[sd * 26 + n] >= 2 && p[sd * 26 + n] < 2 : F[t] === n; if (F[t] === undefined && t !== 'make') continue;
      if (!ok) bad(s.id, q, `⑧: the tag ${t} ${n} does not hold after ${P.plays[0][0]} (${t === 'make' ? 'point ' + n : F[t]})`); }
    // ④ (2026-12-04 担当A3, a plain count): prime = the answer makes a point and the longest row grows to 3+; anchor = after the answer
    //   the side holds a point in the opponent's home (19–24); blitz = the opponent is on the bar and the answer hits or makes a home point
    let oMax = 0; for (let j = 1; j <= 25; j++) if (p[o * 26 + j]) oMax = j;
    const back = x => { let n = 0; for (let k = 18; k <= 25; k++) n += x[sd * 26 + k]; return n; }, behind = x => { let n = 0; for (let k = 26 - oMax; k <= 25; k++) n += x[sd * 26 + k]; return n; };
    const shotsOf = x => { let n = 0; for (let u = 1; u <= 6; u++) for (let v = 1; v <= 6; v++) if (EN.genPlays(x, o, u, v).some(z => z.pos[sd * 26 + 25] > x[sd * 26 + 25])) n++; return n; };
    let SH = null; const allShots = () => SH || (SH = pl.map(z => shotsOf(z.pos))), minShots = () => Math.min(...allShots()), shotsSpread = () => Math.max(...allShots()) - minShots();
    const made = []; for (let k = 1; k <= 24; k++) if (a[sd * 26 + k] >= 2 && p[sd * 26 + k] < 2) made.push(k);
    let run0 = 0, prime0 = 0; for (let k = 1; k <= 24; k++) { run0 = p[sd * 26 + k] >= 2 ? run0 + 1 : 0; prime0 = Math.max(prime0, run0); }
    const T = { prime: made.length > 0 && prime > prime0 && prime >= 3, anchor: [19, 20, 21, 22, 23, 24].some(k => a[sd * 26 + k] >= 2),
      blitz: p[o * 26 + 25] > 0 && (F.hit > 0 || made.some(k => k <= 6)),
      // (2026-12-04 11:20 担当A3) escape = the side leads in pips and the answer takes a checker out of the back (18–25) or past the
      //   opponent's last checker; safe = a safety choice (the plays' shots spread 6+); bold = the answer leaves more shots than the safest play
      escape: EN.pips(p, sd) < EN.pips(p, o) && (behind(a) < behind(p) || back(a) < back(p)),
      safe: shotsSpread() >= 6, bold: shots > minShots(),
      // (2026-12-04 12:40 担当A3) bearcontact = contact, all the side's checkers home, the answer leaves the fewest shots of all plays;
      //   bearopt = no contact and the answer takes off as many checkers as any play can
      bearcontact: EN.contact(p) && (() => { for (let k = 7; k <= 25; k++) if (p[sd * 26 + k]) return false; return true; })() && shots === minShots(),
      bearopt: !EN.contact(p) && F.off === Math.max(...pl.map(z => z.pos[sd * 26] - p[sd * 26])),
      // (2026-12-04 13:40 担当A3) holding = the answer keeps a point in the opponent's home or bar point (18–24, the hint「アンカーを守り」);
      //   backgame = the side trails by 50+ pips and keeps 2 anchors (19–24) after the answer (the hint「アンカーを2つ保ち」);
      //   gammon = the answer has the most gammon wins (v[1], 10%+) or the fewest gammon losses (v[3], 0.1+ below the worst play) of all plays (±0.01)
      holding: [18, 19, 20, 21, 22, 23, 24].some(k => a[sd * 26 + k] >= 2),
      backgame: EN.pips(p, sd) - EN.pips(p, o) >= 50 && [19, 20, 21, 22, 23, 24].filter(k => a[sd * 26 + k] >= 2).length >= 2,
      // (2026-12-04 14:40 担当A3) open3 = the answer hits a blot or (a double) makes 2+ new points (the hint「ゾロ目なら2つのポイント…ヒット」);
      //   race = no contact and the answer brings a checker from outside into the home board (the hint「インナーに入っていない駒を優先して」)
      open3: F.hit > 0 || (P.dice[0] === P.dice[1] && made.length >= 2),
      race: !EN.contact(p) && (() => { let b = 0, c = 0; for (let k = 7; k <= 24; k++) { b += p[sd * 26 + k]; c += a[sd * 26 + k]; } return c < b; })(),
      gammon: (pl[0].v[1] >= 0.1 && pl[0].v[1] >= Math.max(...pl.map(z => z.v[1])) - 0.01) || (Math.max(...pl.map(z => z.v[3])) - pl[0].v[3] >= 0.1 && pl[0].v[3] <= Math.min(...pl.map(z => z.v[3])) + 0.01) }[s.id];
    if (T === false) bad(s.id, q, `④: the answer ${P.plays[0][0]} does not do what the step teaches`);
    // ⑤ (2026-12-04 12:40 担当A3, a plain count) no earlier problem of the step has the same roll, the same answer and the side's home
    //   board within 2 checkers (bearcontact q1・q2 and bearopt q1・q2 were the same lesson twice)
    // ⑤ (2026-12-04 14:40 担当A3) no lesson / puzzle / warm-up has the same board with the same roll (either side's view; after an opening
    //   move the board itself repeats across the course, so a play problem is the same only with the same dice)
    if (!PD) { PD = new Map(); const walk = (o, w) => { if (o && typeof o === 'object') { if (typeof o.pos === 'string' && o.pos.length === 52 && o.dice) for (const x of [o.pos, sw(o.pos)]) { const k = x + [...o.dice].sort() + ''; if (!PD.has(k)) PD.set(k, []); PD.get(k).push(w); } for (const k in o) if (k !== 'pos') walk(o[k], w); } };
      LS.steps.forEach(t => t.problems.forEach((R, j) => walk(R, `${t.id} q${j + 1}`))); walk(J('board/backgammon/puzzles.json'), 'puzzle'); walk(J('board/backgammon/ramps.json'), 'warm-up'); }
    { const near = (PD.get(P.pos + [...P.dice].sort()) || []).filter(x => x !== `${s.id} q${q}`); if (near.length) bad(s.id, q, `⑤: the same board and roll as ${near.join(', ')}`); }
    s.problems.slice(0, i).forEach((R, j) => { if (R.kind !== 'play' || String(R.dice) !== String(P.dice) || R.plays[0][0] !== P.plays[0][0]) return;
      const r = dec(R.pos); let d = 0; for (let k = 0; k <= 6; k++) d += Math.abs(r[R.side * 26 + k] - p[sd * 26 + k]);
      if (d <= 4) bad(s.id, q, `⑤: the same roll and answer as q${j + 1} with the home board ${d / 2} checkers apart`); });
  });
  // ⑨ the 2D and the 3D judge by the same P.ans and both show the wrong button's words
  const app = fs.readFileSync(path.join(ROOT, 'board/backgammon/app.js'), 'utf8'), l3 = fs.readFileSync(path.join(ROOT, 'atlas/lessons3d.js'), 'utf8');
  if (!/C\.ng\(P, lesson\.choice/.test(app)) bad('2D', 0, '⑨/追22: board/backgammon/app.js does not show the wrong choice\'s words');
  if (!/AtlasBgChoice\.kind\(P, i\)/.test(l3) || !/C\.ng\(P, typeof u/.test(l3)) bad('3D', 0, '⑨/追22: atlas/lessons3d.js does not show the wrong choice\'s words');
  // 追14・追45 (2026-12-12 担当A): the warm-ups against the board (tools/lesson-verify-bgramp.js)
  require('./lesson-verify-bgramp.js').verify().forEach(x => bad(x.step, x.q, x.msg));
  return F;
};
if (require.main === module) { const f = module.exports(); f.forEach(x => console.log(`NG backgammon ${x.step} q${x.q}: ${x.msg}`)); console.log(f.length ? `${f.length} NG` : 'OK backgammon (shots・race の①〜⑨・追22・追23・追40・追54、キューブの①②③⑧、手の問題 enter・hit・bearoff・prime・anchor・blitz・escape・safe・bold・bearcontact・bearopt・holding・backgame・gammon・open3・race の①②③④⑤⑧)'); process.exit(f.length ? 1 : 0); }

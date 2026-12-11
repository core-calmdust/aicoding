// (2026-12-12 担当A) backgammon 追14・追45: the warm-ups (board/backgammon/ramps.json, the same for the 2D and the 3D table) against
// the board, with the rules (bg.js genPlays and app.js rampOk):
//  try      the right plays (every legal play that meets ok) are some but not all of the plays (a choice to make, 追45; ok 'any' is the
//           free first move), the shown answer is one of them; each gold ring (froms) is a point of mine that a right play moves from;
//           each look mark: 'ok' = the point the ok names (make:N / slot:N / has:N) or the blot a right play hits, 'hl' = a blot of mine,
//           'ng' = a point the opponent holds (bearoff 3・bearcontact 1 marked my 24 for the opponent's two on my 1 —
//           the hint glowed an empty point)
//           (the entry lesson's first try: entering is forced by the rule it teaches, like 'any')
//  explain  every arrow (m) is a legal sequence of my moves (from the start or after the arrows before it); every marked point holds checkers (the entry lesson: green = open entry
//           points, red = blocked ones; the first lesson's home board may be empty); the shots cards' titles 「Nつ先のブロットはK通り」 =
//           the distance and the 36-roll count of hits read from the board
//  hints    追45 the 2D hints of move・open1・open2・hit・enter・bearoff against every answer (the other steps: lesson-verify-bg.js ④);
//           open1's hint named the golden, 4- and bar points only, but problem 4 makes the 3-point and problem 5 the 2-point (追32)
// Called from tools/lesson-verify-bg.js (lesson-verify.js backgammon).
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
function verify() {
  const BG = require(path.join(ROOT, 'board/backgammon/bg.js')), SF = require(path.join(ROOT, 'board/backgammon/tools/shots_facts.js'));
  const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/backgammon/ramps.json'), 'utf8')), out = [];
  const dec = s => { const p = new Int8Array(52); for (let i = 0; i < 52; i++) p[i] = parseInt(s[i], 16); return p; };
  const opAt = (p, i) => p[26 + 25 - i];   // the opponent's checkers on my point i
  const ok = (it, p0, pl) => { const q = pl.pos, mv = pl.moves || [];
    return String(it.ok).split('&').every(c => { const [k, a] = c.split(':');
      if (k === 'any') return true; if (k === 'hit') return mv.some(x => BG.mvHit(x)); if (k === 'enter') return q[25] < p0[25];
      if (k === 'make') return q[+a] >= 2 && p0[+a] < 2; if (k === 'off') return q[0] - p0[0] >= +a; if (k === 'has') return q[+a] >= 1; if (k === 'keep') return q[+a] >= 2;
      if (k === 'slot') return q[+a] === 1 && p0[+a] === 0; if (k === 'race') return !BG.contact(q);
      if (k === 'allhome') { for (let i = 7; i <= 25; i++) if (q[i]) return false; return true; }
      if (k === 'safe') { for (let i = 1; i <= 24; i++) if (q[i] === 1) return false; return true; }
      if (k === 'plays') { const K = BG.key(q); return a.split(',').some(tk => { const r = p0.slice(); for (let i = 0; i + 1 < tk.length; i += 2) BG.apply(r, 0, tk.charCodeAt(i) - 65, tk.charCodeAt(i + 1) - 65); return BG.key(r) === K; }); }
      throw new Error('unknown ok ' + k); }); };
  const play = (p0, tk) => { const r = p0.slice(), mv = []; for (let i = 0; i + 1 < tk.length; i += 2) { const f = tk.charCodeAt(i) - 65, t = tk.charCodeAt(i + 1) - 65; if (!r[f]) return null; mv.push(BG.apply(r, 0, f, t)); } return { pos: r, moves: mv }; };
  for (const [id, L] of Object.entries(R.steps || {})) L.forEach((it, j) => {
    const a = m => out.push({ step: id, q: 0, msg: `warm-up ${j + 1}: ${m}` }), p0 = dec(it.pos);
    if (it.k === 'try') {
      const all = BG.genPlays(p0, 0, it.dice[0], it.dice[1]); let S;
      try { S = all.filter(pl => ok(it, p0, pl)); } catch (e) { a('追14 ' + e.message); return; }
      if (!S.length) a(`追14 no legal play with ${it.dice} meets ${it.ok}`);
      if (it.ok !== 'any' && !(it.ok === 'enter' && p0[25]) && S.length === all.length) a(`追45 every one of the ${all.length} plays meets ${it.ok} (nothing to choose)`);
      if (it.ans) {   // (the hint's arrows: the whole play, or its first moves — then some right play starts with them)
        const x = play(p0, it.ans), pre = pl => { const c = (pl.moves || []).map(x2 => String.fromCharCode(65 + BG.mvFrom(x2), 65 + BG.mvTo(x2))).join(''); return c.startsWith(it.ans); };
        if (!x) a(`追14 the answer ${it.ans} moves from an empty point`); else if (!S.some(pl => BG.key(pl.pos) === BG.key(x.pos) || pre(pl))) a(`追14 the answer ${it.ans} is not (the start of) a right play`); }
      (it.marks || []).forEach(m => { if (!m.froms) return; for (const ch of m.froms) { const f = ch.charCodeAt(0) - 65; if (!p0[f]) a(`追14 the ring ${f} holds no checker of mine`); else if (!S.some(pl => (pl.moves || []).some(x => BG.mvFrom(x) === f))) a(`追14 no right play moves from the ring ${f}`); } });
      (it.look || []).forEach(m => { const t = m.pt; if (t == null) return;
        if (m.cls === 'ok') { const named = String(it.ok).split('&').some(c => /^(make|slot|has|keep):/.test(c) && +c.split(':')[1] === t), hits = opAt(p0, t) === 1 && S.some(pl => pl.pos[26 + 25 - t] === 0);
          if (!named && !hits) a(`追14 the green ${t} is neither the point the warm-up names nor a blot a right play hits`); }
        if (m.cls === 'hl' && p0[t] !== 1) a(`追14 the marked ${t} is not a blot of mine`);
        if (m.cls === 'ng' && opAt(p0, t) < 1) a(`追14 the red ${t} holds no checker of the opponent`); });
    } else if (it.k === 'explain') {
      let cur = p0.slice(); const enc = q => Array.from(q, v => v.toString(16)).join('');
      (it.marks || []).forEach(m => {
        if (m.m) { const x = play(p0, m.m) || play(cur, m.m); if (!x) a(`追14 the arrow ${m.m} moves from an empty point`); else cur = x.pos; return; }   // (arrows may follow one checker: each from the board the arrows before left)
        if (m.pt == null) return; const t = m.pt, mine = p0[t], his = opAt(p0, t);
        if (id === 'enter') { const open = his < 2; if ((m.cls === 'ok') !== open) a(`追14 entry point ${t} is ${open ? 'open' : 'blocked'} but marked ${m.cls}`); return; }
        if (id === 'move') return;
        if (!mine && !his) a(`追14 the marked ${t} is empty`);
      });
      if (id === 'shots') { const T = String((it.t || {}).ja || ''), mm = T.match(/(\d+)つ先.*?(\d+)通り/), b = (it.marks || []).find(m => m.cls === 'ng');
        if (mm && b) { const F = SF.shotFacts(it.pos, 0, b.pt); if (F.d !== +mm[1] || F.n !== +mm[2]) a(`追14 「${T}」: the board says ${F.d} away, ${F.n} rolls`); } else a(`追14 the shots card 「${T}」 has no count to check`); }
    }
  });
  // 追45 the 2D hints of the steps the verifier's ④ (tools/lesson-verify-bg.js T) does not read, against every answer (rules only):
  //  move 「作れる目なら作る。作れないなら一番奥の駒か、外に材料」・open1「2つの目で同じポイントに」・open2「走るか、材料を降ろしつつ
  //  後ろの駒を分ける」・hit「届く範囲の相手のブロット」・enter「エンターと同時にヒット…」(the answer enters)・bearoff「できるだけ多く外す。
  //  接触しているときはブロットを残さない」
  const LS = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/backgammon/lessons.json'), 'utf8'));
  for (const st of LS.steps) st.problems.forEach((P, i) => { if (P.kind !== 'play') return;
    const a = m => out.push({ step: st.id, q: i + 1, msg: '追45 ' + m }), p = dec(P.pos), sd = P.side, m0 = sd * 26, ans = P.plays[0][0], A = p.slice(), mv = [];
    for (let k = 0; k + 1 < ans.length; k += 2) mv.push(BG.apply(A, sd, ans.charCodeAt(k) - 65, ans.charCodeAt(k + 1) - 65));
    const all = BG.genPlays(p, sd, P.dice[0], P.dice[1]), madeBy = q => { const r = []; for (let k = 1; k <= 24; k++) if (q[m0 + k] >= 2 && p[m0 + k] < 2) r.push(k); return r; };
    const blots = q => { let b = 0; for (let k = 1; k <= 24; k++) if (q[m0 + k] === 1) b++; return b; }, froms = []; for (let k = 0; k < ans.length; k += 2) froms.push(ans.charCodeAt(k) - 65);
    const made = madeBy(A), canMake = all.some(z => madeBy(z.pos).some(k => k <= 7));
    if (st.id === 'move' && !(canMake ? made.some(k => k <= 7) : froms.some(f => f >= 13))) a(`the answer ${ans} does not follow the hint (make a point in the home board or the bar point if you can, else the back checkers / builders)`);
    if (st.id === 'open1' && !made.length) a(`the answer ${ans} makes no point`);
    if (st.id === 'open2' && !froms.includes(24)) a(`the answer ${ans} neither runs nor splits the back checkers`);
    if (st.id === 'hit' && !mv.some(x => BG.mvHit(x))) a(`the answer ${ans} hits nothing`);
    if (st.id === 'enter' && !(A[m0 + 25] < p[m0 + 25])) a(`the answer ${ans} does not enter`);
    if (st.id === 'bearoff') { if (BG.contact(p)) { if (blots(A) > Math.min(...all.map(z => blots(z.pos)))) a(`the answer ${ans} leaves more blots than it must`); }
      else if (A[m0] - p[m0] < Math.max(...all.map(z => z.pos[m0] - p[m0]))) a(`the answer ${ans} takes off fewer than it can`); }
  });
  return out;
}
module.exports = { verify };
if (require.main === module) { const f = verify(); f.forEach(x => console.log(`NG ${x.step}: ${x.msg}`)); console.log(f.length ? `${f.length} NG` : 'backgammon warm-ups (追14・追45): all hold'); process.exitCode = f.length ? 1 : 0; }

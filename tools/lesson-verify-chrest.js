// (2026-12-12 担当A) chess lessons: the 未確認 criteria left on the tactics, the warm-ups and the diagrams (claude/lesson-quality.md chess row).
//  追75 every warm-up 「やってみよう」(ramp try): its right moves are legal moves of that board, its look squares are squares
//  追14 every warm-up try: the right moves = the moves of the lesson's theme on that board, read from the rules —
//       capture / fork: the one move that wins the most (the material search, 3 plies + captures = 追51: every reply is read);
//       escape: 「いちばん良い手」 the one move that wins the most, else the moves of the threatened piece that lose nothing;
//       pin: the bishop / rook / queen moves lining up two enemy pieces (not a pawn in front); mate1 / b_draw: the mates in 1;
//       mate2: the first moves of a mate in 2; promote: the pawn pushes that run home whatever the other side does
//       every explain card and lesson diagram: each arrow is a move or an attack of the piece on its square (or of the piece an earlier
//       arrow brought there; a line may pass through one piece: a pin, a skewer, a battery), a pawn's arrow its straight path, castling the king's two squares and the rook's jump; every 'hang' mark
//       holds a piece; the escape card's green squares = the safe squares of the try that follows; the mate card's red squares are the
//       king's own blockers; the promotion card's square (green corners) leaves the defending king outside
//  追45 the 2D hints' red frames: capture = every framed piece can be taken without loss; escape = every framed piece of yours is lost
//       if nothing is done
//  追37 b_special: the right promotions are queen promotions only, so the goal says 「クイーンへの」 in all 14 languages and the 3D ask too
//  追48 capture: the values 1・3・3・5・9 are in the intro (2D 14 languages, 3D)
//  追32 fork: every piece that forks in the problems and the warm-ups is named in the intro (2D 14 languages, 3D ja)
// Called from tools/lesson-verify.js chessBasic.
const path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const B = require('./lesson-verify-chbasic.js');
const QUEEN = { ja: 'クイーン', en: 'queen', zh: '后', ko: '퀸', es: 'dama', fr: 'dame', pt: 'dama', de: 'Dame', hi: 'वज़ीर', ar: 'وزير', ru: 'ферз', 'zh-TW': '皇后', id: 'menteri', tr: 'vezir' };
const PIECE = {   // the words of a forking piece in each language (the intro's list)
  P: { ja: 'ポーン', en: 'pawn', zh: '兵', ko: '폰', es: 'peon', fr: 'pion', pt: 'peõ', de: 'Bauer', hi: 'प्यादा', ar: 'البيدق', ru: 'пешк', 'zh-TW': '士兵', id: 'pion', tr: 'piyon' },
  N: { ja: 'ナイト', en: 'Knight', zh: '马', ko: '나이트', es: 'caballo', fr: 'cavalier', pt: 'cavalo', de: 'Springer', hi: 'घोड़', ar: 'الحصان', ru: 'кон', 'zh-TW': '騎士', id: 'kuda', tr: 'at' },
  B: { ja: 'ビショップ', en: 'bishop', zh: '象', ko: '비숍', es: 'alfil', fr: 'fous', pt: 'bispo', de: 'Läufer', hi: 'ऊँट', ar: 'الفيل', ru: 'слон', 'zh-TW': '主教', id: 'gajah', tr: 'fil' },
  R: { ja: 'ルーク', en: 'rook', zh: '车', ko: '룩', es: 'torre', fr: 'tours', pt: 'torre', de: 'Türme', hi: 'हाथी', ar: 'الرخ', ru: 'ладь', 'zh-TW': '城堡', id: 'benteng', tr: 'kale' },
  Q: { ja: 'クイーン', en: 'queen', zh: '后', ko: '퀸', es: 'dama', fr: 'dame', pt: 'dama', de: 'Dame', hi: 'वज़ीर', ar: 'الوزير', ru: 'ферз', 'zh-TW': '皇后', id: 'menteri', tr: 'vezir' },
};
function verify() {
  const Lb = B.lib(), E = Lb.E, out = [], add = (st, q, msg) => out.push({ step: st, q, msg });
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'board/chess/lessons.json'), 'utf8'));
  const SQ = /^[a-h][1-8]$/, ix = q => (q.charCodeAt(0) - 97) + 8 * (+q[1] - 1);
  const grid = fen => { const b = Array(64).fill(''); fen.split(' ')[0].split('/').forEach((row, ri) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) f += +ch; else { b[(7 - ri) * 8 + f] = ch; f++; } } }); return b; };
  // does piece c standing on a attack (or move to) b on board g (sliders stop at the first piece)
  const reach = (g, c, a, b, xr = 0) => {   // (xr: pieces a line may pass through — the line of a pin, a skewer or a battery)
  const t = c.toUpperCase(), fa = a % 8, ra = a >> 3, fb = b % 8, rb = b >> 3, df = fb - fa, dr = rb - ra, white = c === t;
    if (t === 'N') return (Math.abs(df) === 1 && Math.abs(dr) === 2) || (Math.abs(df) === 2 && Math.abs(dr) === 1);
    if (t === 'K') return Math.max(Math.abs(df), Math.abs(dr)) === 1;
    if (t === 'P') { const fw = white ? 1 : -1; if (Math.abs(df) === 1 && dr === fw) return true; if (df) return false; for (let r = ra + fw; r !== rb + fw; r += fw) if (g[r * 8 + fa] && r * 8 + fa !== b) return false; return Math.sign(dr) === fw; }
    const line = (df === 0 || dr === 0) ? 'R' : Math.abs(df) === Math.abs(dr) ? 'B' : ''; if (!line || (t !== 'Q' && t !== line)) return false;
    const sf = Math.sign(df), sr = Math.sign(dr); let n = 0; for (let f = fa + sf, r = ra + sr; f !== fb || r !== rb; f += sf, r += sr) if (g[r * 8 + f]) n++; return n <= xr; };
  const arrowsOk = (who, fen, arrows, castle) => { const g = grid(fen), at = {};
    for (const [a, b] of arrows) { if (!SQ.test(a) || !SQ.test(b)) { add(who, 0, `追14 arrow ${a}-${b} is not on the board`); continue; }
      const A = ix(a), Bq = ix(b), c = g[A] || at[a];
      if (!c) { add(who, 0, `追14 arrow ${a}-${b}: no piece on ${a}`); continue; }
      const ok = reach(g.map((x, k) => k === A ? '' : x), c, A, Bq, 1) || (castle && c.toUpperCase() === 'K' && Math.abs(Bq - A) === 2) || (castle && c.toUpperCase() === 'R' && arrows.some(([x, y]) => (grid(fen)[ix(x)] || '').toUpperCase() === 'K' && Math.abs(ix(y) - ix(x)) === 2 && Bq === (ix(x) + ix(y)) / 2));
      if (!ok) add(who, 0, `追14 arrow ${a}-${b}: the ${c} on ${a} does not reach ${b}`);
      at[b] = c; } };
  const IL = (() => { const w = {}; for (const f of ['i18n.js', 'i18n_basics.js']) new Function('window', fs.readFileSync(path.join(ROOT, 'board/chess', f), 'utf8'))(w); return w.I18N; })();
  const V = (() => { const v = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'board/chess/voice-knight-ja.js'), 'utf8'))(v); return (v.I18N || {})['ja@knight'] || {}; })();
  const src3 = fs.readFileSync(path.join(ROOT, 'atlas/lessons3d.js'), 'utf8');
  const forkers = new Set();
  for (const s of L.steps) {
    const sid = s.id;
    if (s.diagram && s.diagram.fen) {
      const d = s.diagram; arrowsOk(`${sid} diagram`, d.fen, d.arrows || [], sid === 'b_special');
      { const g = grid(d.fen), pcs = g.map((c, k) => [c, k]).filter(([c]) => c); if (pcs.length === 1 && (d.dots || []).length) {   // a lone piece (the drills): the dots = every square it moves to
        const [c, k] = pcs[0], want = []; for (let z = 0; z < 64; z++) if (z !== k && reach(g, c, k, z)) want.push(z);
        const a = (d.dots || []).map(ix).sort((x, y) => x - y).join(), b = want.join(); if (a !== b) add(`${sid} diagram`, 0, `追14 the dots are not the squares the ${c} reaches`); } }
      (d.hl || []).forEach(q => { if (!grid(d.fen)[ix(q)] && !(d.arrows || []).some(([, y]) => y === q)) add(`${sid} diagram`, 0, `追14 the marked ${q} holds no piece and no arrow points to it`); });
      (d.dots || []).forEach(q => { if (!SQ.test(q)) add(`${sid} diagram`, 0, `追14 dot ${q}`); });
      if ((sid === 'b_draw' || sid === 'b_mate') && (d.hl || []).length) {   // the dots: the king's squares, each covered (after the diagram's move)
        let fen = d.fen; const mv = (d.arrows || [])[0]; if (mv) { const g = grid(fen), p = Lb.pos(fen); const u = p.legal().map(m => p.uci(m)).find(x => x === mv[0] + mv[1]); if (u) fen = Lb.after(fen, u).fen ? Lb.after(fen, u).fen() : fen; }
        const k = ix(d.hl[0]); (d.dots || []).forEach(q => { const z = ix(q); if (Math.max(Math.abs(z % 8 - k % 8), Math.abs((z >> 3) - (k >> 3))) !== 1) add(`${sid} diagram`, 0, `追14 dot ${q} is not next to the king ${d.hl[0]}`); });
      }
    }
    (s.ramp || []).forEach((r, j) => {
      const who = `${sid} warm-up ${j + 1}`;
      if (r.k === 'explain') {
        arrowsOk(who, r.fen, (r.ar || []).map(x => x.slice(0, 2)), false);
        const g = grid(r.fen), hl = r.hl || [];
        hl.filter(([, c]) => c === 'hang').forEach(([q]) => { if (!g[ix(q)]) add(who, 0, `追14 the red ${q} holds no piece`); });
        const nx = (s.ramp || [])[j + 1];
        if (sid === 'escape' && nx && nx.k === 'try' && nx.fen === r.fen) { const a = hl.filter(([, c]) => c === 'ok').map(([q]) => q).sort().join(), b = nx.ok.map(u => u.slice(2, 4)).sort().join(); if (a !== b) add(who, 0, `追14 the green squares ${a} are not the safe squares ${b}`); }
        if (sid === 'mate1') { const k = hl.find(([, c]) => c === 'hang'); hl.filter(([, c]) => c === 'ng').forEach(([q]) => { const c = g[ix(q)]; if (!c || !k || (c === c.toUpperCase()) !== (g[ix(k[0])] === g[ix(k[0])].toUpperCase())) add(who, 0, `追14 the red ${q} is not the king's own blocker`); }); }
        if (sid === 'promote') { const ok = hl.filter(([, c]) => c === 'ok').map(([q]) => ix(q)), kq = hl.find(([, c]) => c === 'hang'); if (ok.length >= 3 && kq) { const fs2 = ok.map(z => z % 8), rs = ok.map(z => z >> 3), K = ix(kq[0]); const inside = K % 8 >= Math.min(...fs2) && K % 8 <= Math.max(...fs2) && (K >> 3) >= Math.min(...rs) && (K >> 3) <= Math.max(...rs); if (inside) add(who, 0, '追14 the defending king is inside the square'); if (B.pawnRuns(Lb, r.fen, (nx && nx.ok || [])[0] || '') !== true) add(who, 0, '追14 the pawn of the card does not run home'); } }
        return;
      }
      if (r.k !== 'try') return;
      const p = Lb.pos(r.fen), me = p.side, legal = p.legal().map(m => p.uci(m));
      (r.ok || []).forEach(u => { if (!legal.includes(u)) add(who, 0, `追75 the right move ${u} is not a legal move of the board`); });
      (r.look || []).forEach(q => { if (!SQ.test(q)) add(who, 0, `追75 look ${q} is not a square`); });
      if (!(r.look || []).length) add(who, 0, '追75 the hint marks nothing');
      const m0 = Lb.mat(p, me), keep = Object.fromEntries(legal.map(u => [u, Lb.keep(r.fen, u)])), mx = Math.max(...legal.map(u => keep[u]));
      let th;
      if (sid === 'mate1' || sid === 'b_draw') th = Lb.mates1(p).map(m => p.uci(m));
      else if (sid === 'mate2') th = Lb.m2set(r.fen);
      else if (sid === 'pin') th = legal.filter(u => B.pinLines(Lb, r.fen, u).some(x => x.frT !== 1));
      else if (sid === 'promote') { const pw = []; for (let z = 0; z < 128; z++) { if (z & 0x88) { z += 7; continue; } if ((p.b[z] & 7) === 1 && ((p.b[z] & 8) ? 1 : 0) === me) pw.push(z); }
        th = legal.filter(u => (p.b[E.sqOf(u.slice(0, 2))] & 7) === 1 ? B.pawnRuns(Lb, r.fen, u) : pw.some(z => B.pawnRuns(Lb, r.fen, u, z))); }
      else if (sid === 'escape' && (r.ok || []).length > 1) { const hg = B.hanging(Lb, r.fen, me); th = legal.filter(u => hg.includes(u.slice(0, 2)) && keep[u] >= m0); }
      else { th = legal.filter(u => keep[u] === mx); if (mx <= m0) add(who, 0, `追14 the best move wins nothing (${mx - m0})`); }
      const a = (r.ok || []).slice().sort().join(), b = th.slice().sort().join();
      if (a !== b) add(who, 0, `追14 the right moves ${a} are not the moves of the theme ${b}`);
      if (sid === 'fork') (r.ok || []).forEach(u => forkers.add((grid(r.fen)[ix(u.slice(0, 2))] || '').toUpperCase()));
    });
    if (sid === 'fork') (s.problems || []).forEach(P => forkers.add((grid(P.fen)[ix((P.best || P.ok[0]).slice(0, 2))] || '').toUpperCase()));
    if (sid === 'capture' || sid === 'escape') (s.problems || []).forEach((P, i) => {
      const p = Lb.pos(P.fen), me = p.side, legal = p.legal().map(m => p.uci(m)), m0 = Lb.mat(p, me);
      if (sid === 'capture') B.hanging(Lb, P.fen, me ^ 1).forEach(q => { if (!legal.some(u => u.slice(2, 4) === q && Lb.keep(P.fen, u) >= m0 + 1)) add(sid, i + 1, `追45 the red frame ${q}: no capture of it wins material`); });
      else B.hanging(Lb, P.fen, me).forEach(q => { const z = Lb.pos(P.fen); z.makeNull(); const n0 = Lb.mat(z, z.side), fen2 = z.fen ? z.fen() : null; const gain = z.legal().filter(m => z.uci(m).slice(2, 4) === q).some(m => { z.make(m); const v = -Lb.ms(z, 2, -1e9, 1e9); z.unmake(m); return v > n0; }); z.unmakeNull(); if (!gain) add(sid, i + 1, `追45 the red frame ${q}: the other side cannot win it`); });
    });
    if (sid === 'b_special') {
      const qOnly = (s.problems || []).every(P => (P.ok || [P.best]).every(u => u.length < 5 || u[4] === 'q'));
      if (qOnly) { for (const l of Object.keys(QUEEN)) { const t = String((IL[l] || {})['ls.b_special.goal'] || ''); if (!t.toLowerCase().includes(QUEEN[l].toLowerCase())) add(sid, 0, `追37 ${l} goal 「${t}」 does not say the queen (only queen promotions are right)`); }
        if (!/クイーン/.test(String(V['ls.b_special.goal'] || ''))) add(sid, 0, '追37 3D goal does not say the queen');
        const m = src3.match(/promo: \['(ポーンが奥の段[^']*)'\]/); if (!m || !/クイーン/.test(m[1])) add(sid, 0, '追37 3D ask for a promotion does not say the queen'); }
    }
  }
  // 追48: the capture lesson compares pieces (a defended piece worth more than the taker): the values are said before the problems, 2D and 3D
  for (const l of Object.keys(QUEEN)) { const t = String((IL[l] || {})['ls.capture.intro'] || '').replace(/<[^>]+>/g, ''); if (!/1\D+3\D+3\D+5\D+9/.test(t)) add('capture', 0, `追48 ${l} intro does not give the values 1・3・3・5・9`); }
  if (!/1\D+3\D+3\D+5\D+9/.test(String(V['ls.capture.intro'] || '').replace(/<[^>]+>/g, ''))) add('capture', 0, '追48 3D intro does not give the values 1・3・3・5・9');
  for (const pc of forkers) { if (!PIECE[pc]) continue;
    for (const l of Object.keys(PIECE[pc])) { const t = String((IL[l] || {})['ls.fork.intro'] || '').replace(/<[^>]+>/g, '').toLowerCase(); if (!t.includes(PIECE[pc][l].toLowerCase())) add('fork', 0, `追32 ${l} intro does not name the ${pc} that forks in the lesson`); }
    if (!String(V['ls.fork.intro'] || '').includes(PIECE[pc].ja)) add('fork', 0, `追32 3D intro does not name the ${pc} that forks in the lesson`); }
  return out;
}
module.exports = { verify };
if (require.main === module) { const f = verify(); f.forEach(x => console.log(`NG ${x.step} ${x.q || ''}: ${x.msg}`)); console.log(f.length ? `${f.length} NG` : 'chess warm-ups, diagrams, frames, words (追14・追75・追45・追37・追32・追48・追51): all hold'); process.exitCode = f.length ? 1 : 0; }

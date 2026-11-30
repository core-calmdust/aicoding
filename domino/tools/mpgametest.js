/* the online match (domino/mpgame.js) between two simulated players over an in-memory record: node domino/tools/mpgametest.js [matches=3]
   Checks: whole matches of every online variant end with the same score on both sides; neither side's view holds a tile of the
   other before it is played; nothing a side writes contains a plain tile of its hand; the record and the slots stay within the
   sizes the database rules allow; forged moves (a tile not held, a pass while able to play, a forged peel) are caught. */
const E = require('../engine.js'), AI = require('../ai.js'), NET = require('../mpgame.js'), MP = require('../mpdeal.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const NM = +process.argv[2] || 3;

function world(v, cheatOf) {
  const rec = { moves: [], slots: {}, nt: 0, status: 'play', win: 0, maxSlot: 0 };
  const uids = ['ub', 'uw'];
  const mk = me => {
    const keys = {};
    const io = {
      tokens: () => rec.moves.slice(),
      slot: async i => rec.slots[i] || null,
      async write(i, data, tok, nt, end) {
        if (rec.status !== 'play' || rec.moves.length !== i || rec.nt !== me) return false;
        if (data) { if (rec.slots[i]) return false; const d = JSON.stringify(data); rec.maxSlot = Math.max(rec.maxSlot, d.length); rec.slots[i] = { u: uids[me], d }; }
        if (cheatOf && cheatOf.me === me) { const t2 = cheatOf.tok(tok, rec, drv[me]); if (t2) tok = t2; }
        rec.moves.push(tok); rec.nt = nt; if (end) { rec.status = 'over'; rec.win = end.win; }
        return true;
      },
    };
    return NET.create({ v, me, uids, io, keys: { get: h => keys[h] || null, set: (h, k) => { keys[h] = k; } } });
  };
  const drv = [mk(0), mk(1)];
  return { rec, drv };
}

async function run(v, seed, cheatOf) {
  const W = world(v, cheatOf), rnd = E.rng(seed);
  let guard = 0, leak = 0, cheat = null;
  for (;;) {
    if (guard++ > 20000) break;
    let moved = false;
    for (const d of W.drv) {
      let ev; while ((ev = await d.step())) { moved = true; if (ev.type === 'cheat') cheat = cheat || ev.why; }
      if (d.cheat) cheat = cheat || d.cheat;
    }
    if (cheat || W.rec.status !== 'play') break;
    // the player to move chooses with its own view
    for (const [s, d] of W.drv.entries()) {
      if (!d.myTurn()) continue;
      const G = d.G, other = W.drv[1 - s];
      // the view never shows a tile of the other's real hand (placeholders aside, which are not shown)
      if (other.G && other.hand === d.hand && other.phase === "play") for (const t of other.G.hands[0]) if (G.hands[0].includes(t)) { leak++; if (leak < 3) console.log("leak", t, d.hand, other.hand, d.phase, other.phase, G.hands[0], other.G.hands[0]); }
      const L = E.legal(G); let m = L[0];
      if (L.length > 1) m = AI.choose(G, 6, rnd, { noinf: true });
      await d.send(m); moved = true;
    }
    if (!moved) break;
  }
  for (const d of W.drv) { let ev; while ((ev = await d.step())) if (ev.type === 'cheat') cheat = cheat || ev.why; }
  return { W, leak, cheat };
}

(async () => {
  const t0 = Date.now();
  for (const v of Object.keys(NET.VARS)) {
    for (let k = 0; k < NM; k++) {
      const { W, leak, cheat } = await run(v, 11 + k * 7);
      const [a, b] = W.drv;
      ok(!cheat, v + ' #' + k + ' honest match flagged: ' + cheat);
      ok(W.rec.status === 'over', v + ' #' + k + ' match over (' + W.rec.status + ', ' + W.rec.moves.length + ' tokens)');
      ok(a.M.over && b.M.over, v + ' both views see the end');
      ok(a.M.score[0] === b.M.score[1] && a.M.score[1] === b.M.score[0], v + ' scores agree ' + a.M.score + ' / ' + b.M.score);
      const win = a.M.winner === 0 ? 1 : 2;
      ok(W.rec.win === win, v + ' the record names the winner');
      ok(leak === 0, v + ' no leak');
      ok(W.rec.maxSlot <= 24000, v + ' slot size ' + W.rec.maxSlot);
      ok(W.rec.moves.join(';').length + W.rec.moves.length <= 20000, v + ' moves length');
      // nothing written holds a plain tile value of the writer's hand
      const plainVals = new Set(); for (let t = 0; t < 28; t++) plainVals.add(MP.tileVal(t).toString(16));
      ok(Object.values(W.rec.slots).every(s => !JSON.parse(s.d).d1 || JSON.parse(s.d).d1.every(c => !plainVals.has(c))), v + ' no plain tile in deck1');
      if (k === 0) console.log('  ' + v + ': ' + W.rec.moves.length + ' tokens, ' + a.hand + ' hands, score ' + a.M.score + ', biggest slot ' + W.rec.maxSlot);
    }
  }
  // cheats: b plays a tile it does not hold (its first play becomes a tile of the boneyard or of w)
  {
    let done = false;
    const r = await run('b100', 5, { me: 0, tok: (tok, rec, d) => {
      if (done || tok[0] !== 'P') return null; done = true;
      const held = new Set(d.G.hands[0]); for (let t = 0; t < 28; t++) if (!held.has(t) && !E.playedSet(d.G).has(t) && E.playsFor(d.G, [t]).length) { const m = E.playsFor(d.G, [t])[0]; return 'P' + t + '.' + m.k + '.0'; }
      return null; } });
    ok(!!r.cheat, 'a tile not held is caught (' + r.cheat + ')');
  }
  // b passes once while able to play (seen only at the keys: the true replay)
  {
    let done = false;
    const r = await run('b100', 9, { me: 0, tok: (tok, rec, d) => { if (done || tok[0] !== 'P' || !d.G.root || d.G.hands[0].length < 2) return null; done = true; return 'X';   /* (not the last tile: that write names b as the next writer — a stalled game, lost on time) */ } });
    ok(!!r.cheat && /illegal pass/.test(r.cheat), 'a pass while able to play is caught (' + r.cheat + ')');
  }
  // w forges the peel of a draw (draw rule): the drawer cannot read it, or the audit fails
  {
    let done = false;
    const W = world('d100', null), rnd = E.rng(3);
    const io1 = W.drv[1];
    // tamper with the slot after the E token of w
    const origPush = W.rec.moves.push.bind(W.rec.moves);
    W.rec.moves.push = t => { const i = W.rec.moves.length; if (!done && t === 'E' && W.rec.nt === 1) { done = true; const s = JSON.parse(W.rec.slots[i].d); s.p[0] = (BigInt('0x' + s.p[0]) + 1n).toString(16); W.rec.slots[i].d = JSON.stringify(s); } return origPush(t); };
    let cheat = null;
    for (let g = 0; g < 5000 && !cheat && W.rec.status === 'play'; g++) {
      let moved = false;
      for (const d of W.drv) { let ev; while ((ev = await d.step())) { moved = true; if (ev.type === 'cheat') cheat = ev.why; } }
      for (const [s, d] of W.drv.entries()) if (d.myTurn()) { const L = E.legal(d.G); await d.send(L.length > 1 ? AI.choose(d.G, 3, rnd, { noinf: true }) : L[0]); moved = true; }
      if (!moved) break;
    }
    void io1;
    ok(!!cheat || !done, 'a forged peel is caught (' + cheat + ')');
  }
  console.log(pass + ' passed, ' + fail + ' failed  (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fail ? 1 : 0);
})();

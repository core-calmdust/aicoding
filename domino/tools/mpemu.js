/* the online match against the Firebase emulator, with the real rules (shared/flick.database.rules.json):
     (in a folder with firebase-tools and firebase@10 installed, firebase.json pointing its database rules at a copy of the file)
     npx firebase emulators:exec --only database,auth --project demo-dm "node <repo>/domino/tools/mpemu.js [variant]"
   Two anonymous players play a whole room match (domino/mpgame.js, the moves written as atlas/online3d.js does: the slot
   first, then a transaction on the record); then the rules are poked: a third user can not read the slots, a slot can not be
   overwritten, moves out of turn and slots after the end are refused, the players may clear the slots once it is over. */
const path = require('path');
const fb = require(require.resolve('firebase/compat/app', { paths: [process.cwd()] })).default;
require(require.resolve('firebase/compat/auth', { paths: [process.cwd()] }));
require(require.resolve('firebase/compat/database', { paths: [process.cwd()] }));
const E = require('../engine.js'), AI = require('../ai.js'), NET = require('../mpgame.js');
const V = process.argv[2] || 'b100', ROOT = 'domino/';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const cfg = { apiKey: 'demo', projectId: 'demo-dm', databaseURL: 'http://127.0.0.1:9000?ns=demo-dm-default-rtdb' };
async function client(name) {
  const app = fb.initializeApp(cfg, name);
  app.auth().useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
  app.database().useEmulator('127.0.0.1', 9000);
  const u = (await app.auth().signInAnonymously()).user;
  return { app, uid: u.uid, db: app.database(), ref: p => app.database().ref(ROOT + p) };
}
const refused = async p => { try { await p; return false; } catch (e) { return /permission/i.test(String(e && (e.code || e.message))); } };

(async () => {
  const A = await client('a'), B = await client('b'), C = await client('c');
  for (const X of [A, B]) await X.ref('players/' + X.uid).set({ name: X === A ? 'Ann' : 'Ben', rating: 1500, games: 0, wins: 0, losses: 0, draws: 0 });
  const gid = A.ref('games').push().key, TS = fb.database.ServerValue.TIMESTAMP;
  await A.ref('games/' + gid).set({ b: A.uid, w: B.uid, bn: 'Ann', wn: 'Ben', br: 1500, wr: 1500, moves: '', status: 'play', rated: false, room: 'ABCDE', host: A.uid, v: V, tc: V, mb: 0, mw: 0, k: 1, created: TS, t: TS });
  const recs = {};
  const mk = (X, me) => {
    const keys = {};
    let rec = null; X.ref('games/' + gid).on('value', s => { rec = s.val(); recs[me] = rec; });
    const io = {
      tokens: () => String((rec && rec.moves) || '').split(';').filter(Boolean),
      slot: async i => (await X.ref('xs/' + gid + '/' + i).get()).val(),
      async write(i, data, tok, nt, end) {
        if (data) { const cur = (await X.ref('xs/' + gid + '/' + i).get()).val(); if (!cur) await X.ref('xs/' + gid + '/' + i).set({ u: X.uid, d: JSON.stringify(data) }); }
        const r = await X.ref('games/' + gid).transaction(g => {
          if (g === null) return null;
          const n = String(g.moves || '').split(';').filter(Boolean).length;
          if (g.status !== 'play' || n !== i) return;
          g.moves = String(g.moves || '') + tok + ';'; g.s = JSON.stringify({ n: n + 1 }); g.t = TS; g.lm = X.uid; g.mb = 0; g.mw = 0;
          if (end) { g.status = 'over'; g.win = end.win; g.why = end.why; g.nt = null; } else g.nt = nt === 0 ? g.b : g.w;
          return g;
        });
        return r.committed;
      },
    };
    const d = NET.create({ v: V, me, uids: [A.uid, B.uid], io, keys: { get: h => keys[h] || null, set: (h, k) => { keys[h] = k; } } });
    d.ready = () => !!rec;
    return d;
  };
  const drv = [mk(A, 0), mk(B, 1)], rnd = E.rng(5);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  while (!drv.every(d => d.ready())) await wait(50);
  let cheat = null, idle = 0, t0 = Date.now(), lastN = -1;
  for (let g = 0; g < 40000 && !cheat; g++) {
    for (const d of drv) { let ev; while ((ev = await d.step())) if (ev.type === 'cheat') cheat = ev.why; }
    if (recs[0] && recs[0].status !== 'play') break;
    for (const d of drv) if (d.myTurn()) { const L = E.legal(d.G); await d.send(L.length > 1 ? AI.choose(d.G, 5, rnd, { noinf: true }) : L[0]); }
    const n = String((recs[0] && recs[0].moves) || '').length;
    if (n === lastN) { if (++idle > 400) break; await wait(10); } else { idle = 0; lastN = n; }
  }
  await wait(300);
  const g = (await A.ref('games/' + gid).get()).val();
  ok(!cheat, 'honest match not flagged: ' + cheat);
  ok(g.status === 'over', 'the match ended on the board (' + g.status + ', ' + g.moves.split(';').length + ' tokens, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  ok(drv[0].M.score[0] === drv[1].M.score[1] && drv[0].M.score[1] === drv[1].M.score[0], 'both sides agree: ' + drv[0].M.score);
  console.log('  ' + V + ': ' + drv[0].hand + ' hands, score ' + drv[0].M.score + ', win ' + g.win);
  // the rules
  ok(await refused(C.ref('xs/' + gid + '/0').get()), 'a third user can not read the slots');
  ok(!(await refused(B.ref('xs/' + gid + '/0').get())), 'a player can read them');
  ok(await refused(A.ref('xs/' + gid + '/0').set({ u: A.uid, d: 'x' })), 'a slot can not be overwritten');
  ok(await refused(A.ref('xs/' + gid + '/99999').set({ u: A.uid, d: 'x' })), 'no new slot after the end');
  ok(await refused(C.ref('xs/' + gid).remove()), 'a third user can not clear them');
  // a second game: out-of-turn moves, a slot in another's name, an oversized slot
  const g2 = A.ref('games').push().key;
  await A.ref('games/' + g2).set({ b: A.uid, w: B.uid, bn: 'Ann', wn: 'Ben', br: 1500, wr: 1500, moves: '', status: 'play', rated: false, room: 'FGHJK', host: A.uid, v: V, tc: V, mb: 0, mw: 0, k: 1, created: TS, t: TS });
  ok(await refused(B.ref('games/' + g2).update({ moves: 'A;', t: TS, lm: B.uid, nt: A.uid, s: '{}' })), 'w can not write the first token (b deals)');
  ok(await refused(A.ref('xs/' + g2 + '/0').set({ u: B.uid, d: 'x' })), 'a slot in the other player\'s name is refused');
  ok(await refused(A.ref('xs/' + g2 + '/0').set({ u: A.uid, d: 'x'.repeat(24001) })), 'an oversized slot is refused');
  ok(await refused(C.ref('xs/' + g2 + '/0').set({ u: C.uid, d: 'x' })), 'a third user can not write a slot');
  ok(!(await refused(A.ref('xs/' + g2 + '/0').set({ u: A.uid, d: 'x'.repeat(18000) }))), 'b writes its deck slot');
  ok(!(await refused(A.ref('games/' + g2).update({ moves: 'A;', t: TS, lm: A.uid, nt: B.uid, s: '{}' }))), 'b writes the first token');
  ok(await refused(A.ref('games/' + g2).update({ moves: 'A;B;', t: TS, lm: A.uid, nt: A.uid, s: '{}' })), 'b can not write w\'s token');
  ok(!(await refused(A.ref('xs/' + gid).remove())), 'a player clears the slots of the finished game');
  console.log(pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERROR', e); process.exit(1); });
void path;

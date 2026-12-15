// BITBOX attract demos (bitbox/js/demo.js, claude/bitbox-spec.md §3「デモプレー」): record a game's demo play, or check the
// recordings still play out.
//   node tools/bitbox-demo-rec.js <game ...> [--check] [--len frames] [--seed n] [--append]
// (--append adds a recording to the game's file — the demos play in turn; --seed: another roll of the enemies, for a game
// whose play hangs on S.seed — in some the first stage plays the same whatever the seed: then one recording is enough)
// Needs a local server at the repo root (default http://localhost:8765, env BB_BASE) and Playwright:
//   python3 -m http.server 8765 &   node tools/bitbox-demo-rec.js mochi
// The demo runs the real game (sealed off: bitbox/js/demo.js BB.demo.sim), so a recording is only a list of held buttons.
// It is found by a beam search over short moves (CFG below: each game's moves and what counts as doing well), simulated
// with the game's own step(): a move is kept only if the player can still live LOOK frames after it, so the recording
// never loses a life. Written to bitbox/games/<id>/demo.js (bump its ?v= in bitbox/js/games.js).
// --check plays every recording as the cabinet does and fails if one loses a life or stops short of its length — run it
// after changing a game's stages, physics or enemies (a recording that no longer fits the game plays badly: re-record).
const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const BASE = process.env.BB_BASE || 'http://localhost:8765';
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const games = process.argv.slice(2).filter((a, i, A) => !a.startsWith('--') && !(A[i - 1] || '').startsWith('--'));
const CHECK = process.argv.includes('--check');

// l r u d a b → bits 0..5. A move is a list of [mask, frames]; the search strings moves together.
const L = 1, R = 2, U = 4, D = 8, A = 16, B = 32;
const jumps = (dir, extra) => [[[dir, 16]], [[dir | A, 12], [dir, 4]], [[dir | A, 5], [dir, 11]], [[0, 16]], [[dir | A, 16]]].concat(extra || []);
const CFG = {
  // single-screen platformers: take the dango, nearest first (by the way's rough length), fan the yokai (B)
  mochi: { seg: 16, moves: [[[R, 16]], [[L, 16]], [[R | A, 12], [R, 4]], [[L | A, 12], [L, 4]], [[A, 12], [0, 4]], [[U, 16]], [[D, 16]], [[R | U, 16]], [[L | U, 16]], [[0, 16]], [[B, 4], [0, 12]], [[R | A, 5], [R, 11]], [[L | A, 5], [L, 11]]], fit: 'dango' },
  tatan: { seg: 16, moves: [[[R, 16]], [[L, 16]], [[R | A, 12], [R, 4]], [[L | A, 12], [L, 4]], [[A, 12], [0, 4]], [[U, 16]], [[D, 16]], [[R | U, 16]], [[L | U, 16]], [[0, 16]], [[B, 4], [0, 12]], [[R | A, 5], [R, 11]], [[L | A, 5], [L, 11]],
    // the vines: climb on up, leap for the next one, jump off on to a ledge
    [[U, 32]], [[R | U, 32]], [[L | U, 32]], [[R | A, 12], [R | U, 20]], [[L | A, 12], [L | U, 20]], [[U | A, 12], [U, 20]]], fit: 'dango', beam: 24 },
  // side-scrollers: get on to the right
  roller: { seg: 16, moves: [[[R, 16]], [[R | A, 12], [R, 4]], [[R | A, 5], [R, 11]], [[R | A, 16]], [[R | D, 16]], [[R | B, 3], [R, 13]], [[0, 16]]], fit: 'x' },
  fizz: { seg: 16, moves: jumps(R, [[[L, 16]], [[L | A, 12], [L, 4]], [[R | B, 3], [R, 13]], [[B, 3], [0, 13]], [[U | B, 3], [U, 13]], [[R | B, 20]],
    // flying on the can (↓ + B in the air: the spray pushes Pip up; the bar fills as she runs)
    [[R | A, 6], [R | D | B, 26]], [[A, 6], [D | B, 26]], [[D | B, 16]], [[R | D | B, 16]], [[L | A, 6], [L | D | B, 26]]]), fit: 'x', beam: 20,
    fx: "let n = 0; for (const p of S.pops || []) if (/EMPTY/.test(p.n)) n++; return -n * 400;" },   // no spraying an empty can
  // the cart rolls on by itself: jump the gaps, light the ghosts (B, aimed ↑ / ↓)
  ghost: { seg: 12, moves: [[[0, 12]], [[A, 12]], [[A, 5], [0, 7]], [[B, 12]], [[B | U, 12]], [[B | D, 12]], [[A | B, 12]], [[R, 12]], [[L, 12]], [[R | B, 12]]], fit: 'score' },
  // shooters (the screen scrolls by itself): stay alive and shoot
  sonar: { seg: 12, moves: [[[A, 12]], [[A | U, 12]], [[A | D, 12]], [[A | L, 12]], [[A | R, 12]], [[A | U | R, 12]], [[A | D | R, 12]], [[A | U | L, 12]], [[A | D | L, 12]], [[B, 2], [A, 10]], [[B, 2], [A | R, 10]]], fit: 'score', press: 10,
    fx: 'return -Math.abs(S.P.y - 110) * 6 + (S.air || 0) * 2;' },   // in the open water, not hiding at the edge
  // falling through a tower: POUND down (A, then A again in the air), hammer the crew, save who is in reach
  wreck: { seg: 16, moves: [[[R, 16]], [[L, 16]], [[0, 16]], [[A, 8], [0, 3], [A, 5]], [[R | A, 8], [R, 3], [R | A, 5]], [[L | A, 8], [L, 3], [L | A, 5]], [[R | A, 12], [R, 4]], [[L | A, 12], [L, 4]], [[B, 4], [0, 12]], [[R | B, 4], [R, 12]], [[L | B, 4], [L, 12]]], fit: 'score', press: 20,
    fx: 'return S.P ? S.P.y * 25 : 0;' },   // the deeper the better
  zeppelin: { seg: 12, moves: [[[0, 12]], [[U, 12]], [[D, 12]], [[L, 12]], [[R, 12]], [[U | R, 12]], [[D | R, 12]], [[U | L, 12]], [[D | L, 12]], [[A, 2], [0, 10]], [[B, 12]]], fit: 'score', press: 10,
    fx: 'return (S.hull || 0) * 400 - Math.abs(S.P.y - 100) * 2;' },   // keep the hull whole
  // CONVOY KING (TATE): the rig rolls on by itself — swing the trailers into the HYENAS (A: the hard-over drift), keep the
  // trailers whole and the coupling out of a jackknife
  // CONVOY KING: ← → steer, B (X) throttle, A brake — held into a turn it winds up the whip, let go it cracks — U the cargo
  convoy: { seg: 12, moves: [[[0, 12]], [[L, 12]], [[R, 12]], [[B, 12]], [[B | L, 12]], [[B | R, 12]], [[A | L, 12]], [[A | R, 12]], [[U, 2], [0, 10]]], fit: 'score', press: 20,
    fx: 'let h = 0; for (const t of S.tr || []) h += t.hp; return h * 1500 - (S.jkA || 0) * 800 + (S.water || 0) * 30;' },
  // FLARE DIVE (TATE): down the dark shaft — drop flares ahead (B in the air), throw them at what is in the way (B on the
  // ground), stomp what can be stomped, dive (↓) through the open drops
  flare: { seg: 16, moves: [[[R, 16]], [[L, 16]], [[0, 16]], [[R | A, 12], [R, 4]], [[L | A, 12], [L, 4]], [[A, 12], [0, 4]], [[R | A, 5], [R, 11]], [[L | A, 5], [L, 11]], [[B, 3], [0, 13]], [[R | B, 3], [R, 13]], [[L | B, 3], [L, 13]], [[D, 16]], [[R | D, 16]], [[L | D, 16]], [[D | A, 4], [0, 12]]], fit: 'score', press: 20,
    fx: 'return S.P ? S.P.y * 25 + (S.hearts || 0) * 2000 : 0;' },   // the deeper the better, and unhurt
  // SNOWBALL FRONT (gun shooter): not a search — a pilot plays it, frame by frame, with the lever and the buttons only
  // (pilot: (S, g, i, prev, mem) → the mask to hold next frame): steer the sight to the nearest snowman (pulsing the lever
  // when close, so it does not overshoot), throw when on him, duck when a ball is about to land or the hand is empty
  snow: { pilot: `
    const L = 1, R = 2, U = 4, D = 8, A = 16, B = 32;
    if (S.mode !== 'play') return i % 15 === 0 ? A : 0;
    if (S.adv) return 0;
    const live = S.acts.filter(a => !a.dead && a.st !== 'die' && a.k !== 'B');
    const danger = S.eshots.some(e => !e.dead && e.T - e.t < 16 && g.eshotScr(e).z < 1.5);
    if (danger || S.ammo < 1 || (S.ammo < 4 && !live.length && !S.boss)) return B;
    let t = null, bz = 1e9;
    for (const a of live) { const b = g.box(a); if (!b) continue; const z = a.k === 'I' ? a.z - 3 : a.z; if (z < bz) { bz = z; t = [(b.x0 + b.x1) / 2, b.y0 * 0.4 + b.y1 * 0.6]; } }
    if (!t && S.boss && window.SnowBosses) {
      if (!mem.bt || i - mem.at > 12) { mem.at = i; mem.bt = null; for (let y = 60; y < 400 && !mem.bt; y += 12) for (let x = 20; x < 620; x += 12) if (SnowBosses.hitTest(g, S.boss, x, y)) { mem.bt = [x, y + 10]; break; } }
      t = mem.bt;
    }
    if (!t) return 0;
    const dx = t[0] - S.cx, dy = t[1] - S.cy, near = Math.abs(dx) < 34 && Math.abs(dy) < 34;
    let m = 0;
    if (!near || i % 2) { if (dx > 7) m |= R; else if (dx < -7) m |= L; if (dy > 7) m |= D; else if (dy < -7) m |= U; }
    if (Math.abs(dx) < 13 && Math.abs(dy) < 13 && !(prev & A)) m |= A;
    return m;` },
};

function serve() {
  return new Promise(res => {
    const root = path.join(__dirname, '..'), T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
    const s = http.createServer((q, r) => {
      const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
      const file = q.url.split('?')[0].endsWith('/') ? path.join(f, 'index.html') : f;
      fs.readFile(file, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(file)] || 'application/octet-stream' }); r.end(b); });
    }).listen(0, () => res({ base: 'http://localhost:' + s.address().port, close: () => s.close() }));
  });
}

// in the page: the search
function search(o) {
  const A = 16, B = 32;
  const { cfg, len, dice, look } = o, beamW = cfg.beam || o.beamW, gm = BBX.game, sim = BB.demo.sim;
  const OUT = ['dying', 'miss', 'gameover', 'continue', 'entry', 'ending'];
  const seg = cfg.seg, moves = cfg.moves, fx = cfg.fx ? new Function('S', 'g', cfg.fx) : null;
  // the opening: A every 15 frames until the stage is in play
  const open = []; let show = -1;
  sim(gm, { frames: [[16, 1], [0, 14]].concat(Array(200).fill([[16, 1], [0, 14]]).flat()), dice }, 3000, (S, i) => { if (S.mode === 'play') { show = i + 1; return false; } });
  if (show < 0) return { err: 'never reached play' };
  for (let i = 0; i < show; i++) open.push(i % 15 === 0 ? 16 : 0);
  const rle = a => { const r = []; for (const m of a) { if (r.length && r[r.length - 1][0] === m) r[r.length - 1][1]++; else r.push([m, 1]); } return r; };
  const flat = mv => { const a = []; for (const [m, n] of mv) for (let k = 0; k < n; k++) a.push(m); return a; };
  // how well a state does
  const dist = (S, g) => {
    if (cfg.fit === 'dango') {
      const P = S.P, Ld = g.L; if (!P || !Ld || !Ld.dango) return 0;
      let best = 1e9; for (const d of Ld.dango) if (!d.got) { const dx = Math.abs(d.x - P.x), dy = Math.abs(d.y - P.y); best = Math.min(best, dx + dy * 3); }
      return best === 1e9 ? 0 : best;
    }
    return 0;
  };
  const fitOf = (S, g) => {
    let f = (S.score || 0);
    if (cfg.fit === 'x') { const x = S.P ? S.P.x : 0; f += x * 20; }
    if (cfg.fit === 'dango') { const got = (S.got || []).filter(Boolean).length; f += got * 3000 - dist(S, g) * 8; }
    if (S.mode === 'clear') f += 1e6;
    if (fx) f += fx(S, g);
    return f;
  };
  // progress (what the demo is there to show): the recording is cut a little after the last of it
  const progOf = S => cfg.fit === 'dango' ? (S.got || []).filter(Boolean).length : (S.score || 0) + (cfg.fit === 'x' && S.P ? Math.round(S.P.x / 32) * 500 : 0);
  // play inputs a (frames from the opening on): lost (a life gone) or how well it ended
  let sims = 0;
  const play = (a, n) => {
    sims++; let lives = null, lost = false, cleared = false, endS = null, endG = null;
    sim(gm, { frames: rle(a), dice }, n, (S, i, g) => {
      if (i < show) return;
      if (lives == null) lives = S.lives;
      if (OUT.includes(S.mode) || S.lives < lives) { lost = true; return false; }
      if (S.mode === 'clear') { cleared = true; endS = S; endG = g; return false; }
      endS = S; endG = g;
    });
    const who = endS && (endS.P || endS.C);
    return { lost, cleared, prog: endS ? progOf(endS) : 0, fit: lost ? -1e12 : fitOf(endS, endG), cell: who ? Math.round(who.x / 20) + ',' + Math.round(who.y / 16) : '' };
  };
  let beam = [{ a: open.slice(), fit: 0, last: -1 }];
  let done = null;
  while (!done) {
    const next = [];
    for (const b of beam) {
      for (let mi = 0; mi < moves.length; mi++) {
        const a = b.a.concat(flat(moves[mi]));
        const r = play(a, a.length);
        if (r.lost) continue;
        if (r.cleared) { next.push({ a, fit: r.fit + 1e9, last: mi, cleared: true, prog: r.prog + 1e6 }); continue; }
        // alive LOOK frames on (still, or the same move again, or any one move)?
        let safe = false;
        for (const tail of [mi, 0].concat(moves.map((_, k) => k))) {
          const t = flat(moves[tail]); const rest = []; while (rest.length < look) rest.push(...t);
          const q = play(a.concat(rest.slice(0, look)), a.length + look); if (!q.lost) { safe = true; break; }
        }
        if (!safe) continue;
        // a little against fidgeting: changing the move, and every press of A / B (a demo should look played, not mashed)
        let presses = 0; for (let k = 1; k < moves[mi].length; k++) if (moves[mi][k][0] & ~moves[mi][k - 1][0] & (A | B)) presses++;
        if (moves[mi][0][0] & (A | B) & ~(b.a[b.a.length - 1] || 0)) presses++;
        next.push({ a, fit: r.fit - (mi !== b.last ? 30 : 0) - presses * (cfg.press != null ? cfg.press : 120), last: mi, cell: r.cell, prog: r.prog, hist: (b.hist || []).concat([[a.length, r.prog]]) });
      }
    }
    if (!next.length) return { err: 'stuck at frame ' + (beam[0].a.length - show), best: rle(beam[0].a), show, sims };
    next.sort((x, y) => y.fit - x.fit);
    // keep the beam varied: one way to each place (where the player stands), so a way round (to a ladder, back for a run
    // at a wall) is kept alongside the one that looks best now
    beam = []; const seen = new Set();
    for (const n of next) { const k = n.cell + ':' + Math.round(n.fit / 400); if (seen.has(k)) continue; seen.add(k); beam.push(n); if (beam.length >= beamW) break; }
    const top = beam[0];
    if (top.cleared || top.a.length - show >= len) done = top;
  }
  // cut after the last progress (+ TAIL frames): a demo that has stopped getting anywhere is over
  let cut = done.a.length;
  if (!done.cleared && done.hist) { let best = -1e18, at = show; for (const [n, p] of done.hist) if (p > best) { best = p; at = n; } cut = Math.min(done.a.length, at + 90); }
  return { frames: rle(done.a.slice(0, cut)), show, len: cut - show, full: done.a.length - show, cleared: !!done.cleared, sims };
}

// a game with a pilot (CFG.<id>.pilot): played frame by frame, the buttons written down as it goes
function pilot(o) {
  const { cfg, len, dice } = o, gm = BBX.game, fn = new Function('S', 'g', 'i', 'prev', 'mem', cfg.pilot), mem = {};
  const OUT = ['dying', 'miss', 'gameover', 'continue', 'entry', 'ending'];
  const F = [[0, 1]]; let show = -1, lives = null, lost = -1, clear = false, m = 0;
  BB.demo.sim(gm, { frames: F, dice }, 20000, (S, i, g) => {
    if (show < 0 && S.mode === 'play') show = i + 1;
    if (show >= 0 && i >= show) {
      if (lives == null) lives = S.lives;
      if (OUT.includes(S.mode) || S.lives < lives) { lost = i - show; return false; }
      if (S.mode === 'clear') { clear = true; return false; }
      if (i - show >= len) return false;
    }
    m = fn(S, g, i, m, mem); F.push([m, 1]);
  });
  if (show < 0) return { err: 'never reached play' };
  if (lost >= 0) return { err: 'the pilot lost a life at frame ' + lost };
  const r = []; for (const [k] of F) { if (r.length && r[r.length - 1][0] === k) r[r.length - 1][1]++; else r.push([k, 1]); }
  const n = F.length - show;
  return { frames: r, show, len: n, full: n, cleared: clear, sims: 1 };
}

function check(o) {
  const gm = BBX.game, R = BB.demo.REC[gm.id] || [], OUT = ['dying', 'miss', 'gameover', 'continue', 'entry', 'ending'], out = [];
  for (const rec of R) {
    let lives = null, lostAt = -1, clearAt = -1, last = null;
    BB.demo.sim(gm, rec, rec.show + rec.len, (S, i) => {
      last = S.mode; if (i < rec.show) return;
      if (lives == null) lives = S.lives;
      if (lostAt < 0 && (OUT.includes(S.mode) || S.lives < lives)) lostAt = i - rec.show;
      if (clearAt < 0 && S.mode === 'clear') clearAt = i - rec.show;
    });
    out.push({ len: rec.len, lostAt, clearAt, last });
  }
  return out;
}

(async () => {
  const srv = await serve();
  const b = await pw.chromium.launch({ executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined });
  let bad = 0;
  await Promise.all(games.map(async id => {
    const p = await b.newPage(); p.on('pageerror', e => console.log(id, 'page error', e.message));
    await p.goto((process.env.BB_BASE || srv.base) + '/bitbox/?g=' + id);
    await p.waitForFunction(() => window.BBX && BBX.game && BB.demo, null, { timeout: 60000 });
    if (CHECK) {
      const r = await p.evaluate(check);
      for (const [i, x] of r.entries()) {
        const ok = x.lostAt < 0;
        if (!ok) bad++;
        console.log(`${id} #${i + 1}: ${ok ? 'ok' : 'LOST a life at frame ' + x.lostAt} (length ${x.len}${x.clearAt >= 0 ? ', stage clear at ' + x.clearAt : ''})`);
      }
      if (!r.length) console.log(id + ': no recordings');
      return p.close();
    }
    const cfg = CFG[id]; if (!cfg) { console.log(id + ': no CFG'); bad++; return; }
    const t0 = Date.now();
    const r = await p.evaluate(cfg.pilot ? pilot : search, { cfg, len: +(arg('--len') || 1320), dice: +(arg('--seed') || 1), beamW: +(arg('--beam') || 10), look: +(arg('--look') || 48) });
    if (r.err) { console.log(id + ': ' + r.err, r.sims); bad++; return p.close(); }
    const rec = { gm: 'normal', dice: +(arg('--seed') || 1), show: r.show, len: r.len, frames: r.frames };
    const file = path.join(__dirname, '../bitbox/games', id, 'demo.js');
    const head = `/* ${id}: attract demo recordings (bitbox/js/demo.js). Made by tools/bitbox-demo-rec.js — re-record after changing the\n   game's stages, physics or enemies (node tools/bitbox-demo-rec.js ${id} --check tells). */\n`;
    let recs = [];
    if (process.argv.includes('--append') && fs.existsSync(file)) { const m = fs.readFileSync(file, 'utf8').match(/BB\.demo\.add\('[^']+', (\[[\s\S]*\])\);/); if (m) recs = JSON.parse(m[1]); }
    recs.push(rec);
    fs.writeFileSync(file, head + `BB.demo.add('${id}', ${JSON.stringify(recs)});\n`);
    console.log(`${id}: ${r.len} frames (of ${r.full})${r.cleared ? ' (stage clear)' : ''}, ${r.frames.length} runs, ${r.sims} sims, ${((Date.now() - t0) / 1000) | 0} s → ${path.relative(process.cwd(), file)}`);
    await p.close();
  }));
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})();

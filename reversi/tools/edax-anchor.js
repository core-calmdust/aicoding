// Edax as an outside yardstick on the same axes as tools/train/frontier.js: Edax at fixed levels plays one of our levels
// (the search of engine.js on one thread, no book) from the same balanced openings, each opening twice with the sides
// swapped; the output is Edax's Elo against that level and the thinking time of both. With frontier.js's table for the same
// baseline this shows how far our settings are from Edax at equal time. Edax only runs here (GPL; nothing of it goes into
// the site). Guide: claude/reversi-mac-verification.md.
//   EDAX=~/edax-reversi/bin/mEdax-… node tools/edax-anchor.js --levels 12,15,18,21 [--base lv28|lv31|lv34|d,x,w,e] [--n 100]
//        [--openings tools/train/op10.bin] [--procs 8] [--out edax-anchor.jsonl] [--games games.jsonl]
//   --base 20,22,24,28 (depth, exact, win/loss, to-the-end) | lv28 | lv31 | lv34 (those levels' four numbers as of 2026-11-20) | L31 (the level as it is now)
//   [--weights w.bin.gz] (another evaluation, a v5 file of rvtrain; its name goes into the table)
//   [--t 1.1] (how hard Multi-ProbCut cuts; today 1.5)  [--variant nn_p200] (a test build under tools/variants/, tools/build-variants.sh)
//   … --bases "17,20,22,26;18,22,24,28" (several settings, one after another)      node tools/edax-anchor.js --table (all results so far)
// --games: every position of every game (the side to move as X, who moved) for tools/phase-loss.js — where in the game the discs are lost.
// (Edax is started once per move with -solve; its time is the search time it prints, ours the CPU time of think.)
// --opp egaroucid: Egaroucid for Console as the opponent instead (EGAROUCID_DIR=~/Egaroucid/bin; one thread, no book, started once per move
//   with -solve like Edax, its time the search time it prints). Its rows carry opp:'egaroucid' and --table lists them apart. GPL as well: runs here only.
// --opp neural: Neural Reversi's command-line program in GTP mode (NEURAL=~/neural-reversi/target/release/cli; https://github.com/natsutteatsuiyone/neural-reversi,
//   GPL v3: an opponent here only, none of its code or weights goes into the site). One thread, --hash 256 (MB). It takes seconds to start (its
//   weights), so each worker keeps ONE process for all its games and talks to it through two named pipes: setboard, genmove. Its time is the
//   wall time of genmove; unlike Edax / Egaroucid here it keeps its hash table from move to move (as it does in normal play).
// --book book.bin: the games start from the initial position and our side plays with that opening book as the site does (the moves within
//   --bm 0.3 discs of the book's best, picked at random with a seed per pair of games; then the search). The opponent plays without a book,
//   so the variety comes from our book alone and games repeat: the line shows how many different games there were, and the ± counts each
//   different game once. --n is the number of pairs (one game with each colour). --openings is not used. Rows carry the book's name in base.
// --clock 20: our side plays with a clock of that many seconds for the whole game instead of the level's fixed depths (engine.js think,
//   opts.clock: the time is shared out move by move); --cap 8: the most seconds for one move (default: none beyond the engine's own share).
//   The level given by --base still sets how hard Multi-ProbCut cuts and the book's margin. Rows carry clock<seconds> in base.
//   --inc 0.5: a Fischer clock — that many seconds are added after each of our moves (as on GGS: initial / increment); --margin 0.05: seconds
//   --ck "TRYF=0.45,KEEP=0.1": other values for the clock's shares (engine.js CLOCK), to compare them; they go into the row's name.
//   never used (a connection's delay). With either the clock is strict (the engine never plans past what is on it): the line counts the
//   games in which it ran out all the same.
// --both (with --clock, --levels 0): THE OPPONENT PLAYS ON THE SAME CLOCK — the same seconds for the game and the same increment for both
//   sides, each sharing its time out its own way; the fair comparison at equal time. Edax: started per move with -l 60 -game-time <what
//   is left on its clock> (its own time management for a game; its clock is charged the search time it prints, not the start of the
//   process; it does not know about an increment, so use none against it; as in its own GGS client it is told 10 s less than its clock
//   above a minute and 2 s less above 10 s, and never less than 1 s — its clock runs out in short games: use a minute or more). Neural Reversi: time_settings <seconds> <increment> 0 once a
//   game and time_left before every move (GTP takes whole seconds: its clock is rounded down), charged the wall time of genmove. Our
//   clock is strict (engine.js: never planned past what is on it). The line shows both sides' time and how often either clock ran out.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), cp = require('child_process'), os = require('os');
const RV = path.join(__dirname, '..'), args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
if (args.includes('--table')) {   // every result so far (edax-anchor.jsonl), one table per Edax level: our time, our Elo against Edax, and whether a faster setting is at least as strong
  const rows = fs.readFileSync(opt('out', 'edax-anchor.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)), last = new Map();
  for (const r of rows) last.set((r.opp || 'edax') + '|' + r.level + '|' + r.base, r);
  for (const opp of ['edax', 'egaroucid', 'neural']) for (const level of [...new Set(rows.filter(r => (r.opp || 'edax') === opp).map(r => r.level))].sort((a, b) => a - b)) {
    const rs = [...last.values()].filter(r => (r.opp || 'edax') === opp && r.level === level).sort((a, b) => a.secOurs - b.secOurs), ON = opp === 'edax' ? 'Edax' : opp === 'neural' ? 'Neural Reversi' : 'Egaroucid'; let best = -1e9;
    console.log(`\n${ON} レベル${level}（1局 約${(rs.reduce((t, r) => t + r.secEdax, 0) / rs.length).toFixed(1)}秒）に対して`);
    console.log(`| 自前の設定（深さ,読み切り,勝敗読み,終局まで） | 自前の時間（1局） | ${ON} 比 | 自前の Elo | 局数 | |`);
    console.log('|---|---|---|---|---|---|');
    for (const r of rs) { const e = -r.elo, front = e > best; if (front) best = e;
      console.log(`| ${r.base} | ${r.secOurs.toFixed(2)}秒 | ×${(r.secOurs / r.secEdax).toFixed(2)} | ${e >= 0 ? '+' : ''}${e} ± ${r.eloErr} | ${2 * r.n} | ${front ? '◎ ここまでで最強' : '（もっと速い設定のほうが強い）'} |`); }
  }
  process.exit(0);
}
if (args.includes('--both') && (!+opt('clock', 0) || opt('opp', 'edax') === 'egaroucid')) { console.error('--both needs --clock, and Edax or Neural Reversi as the opponent'); process.exit(1); }
const OPP = opt('opp', 'edax'), ONAME = OPP === 'egaroucid' ? 'Egaroucid' : OPP === 'neural' ? 'Neural Reversi' : OPP === 'lite' ? 'Neural Reversi Lite' : 'Edax'; if (!['edax', 'egaroucid', 'neural', 'lite'].includes(OPP)) { console.error('--opp edax | egaroucid | neural'); process.exit(1); }
const NEURAL = process.env.NEURAL; if (OPP === 'neural' && (!NEURAL || !fs.existsSync(NEURAL))) { console.error('set NEURAL to Neural Reversi\'s cli (…/neural-reversi/target/release/cli)'); process.exit(1); }
// --opp lite: Neural Reversi's browser version (neural-reversi-wasm, GPL v3 — an opponent only, nothing of it goes into the site), its wasm
// run in node like ours: LITE = the folder of its node build (pkg-node or pkg-node-relaxed, with web.js). It has no clock and no way to set
// up a position: --levels is its level (1-24, the midgame depth), each game is replayed into it from the initial position, so the openings
// are --open-ply (10) random plies from a seed per pair, kept when our own search values them within --open-bal (3) discs (not op10.bin) or, with --book, the initial position. Its time is the wall time of
// its moves (one thread). Compare at the same time used: our --clock set near its time a game.
const LITE = process.env.LITE; if (OPP === 'lite' && (!LITE || !fs.existsSync(path.join(LITE, 'web.js')))) { console.error('set LITE to the node build of neural-reversi-wasm (…/pkg-node-relaxed, with web.js)'); process.exit(1); }
const OPLY = +opt('open-ply', 10), OBAL = +opt('open-bal', 3);
const EDAX = process.env.EDAX; if (OPP === 'edax' && (!EDAX || !fs.existsSync(EDAX))) { console.error('set EDAX to the Edax executable (its data/eval.dat beside it)'); process.exit(1); }
const EGA = process.env.EGAROUCID_DIR, EGAEXE = EGA && ['Egaroucid_for_Console.out', 'Egaroucid_for_Console.exe'].map(f => path.join(EGA, f)).find(f => fs.existsSync(f));
if (OPP === 'egaroucid' && !EGAEXE) { console.error('set EGAROUCID_DIR to the directory of Egaroucid_for_Console.out (its resources beside it)'); process.exit(1); }
const BASES = { lv28: [13, 20, 22, 26], lv31: [20, 22, 24, 28], lv34: [25, 23, 25, 30] };
if (opt('bases', '') && args[0] !== '--worker') {   // --bases "17,20,22,26;18,22,24,28": one run after another, same options otherwise
  const rest = args.filter((a, i) => a !== '--bases' && args[i - 1] !== '--bases' && a !== '--base' && args[i - 1] !== '--base');
  for (const b of opt('bases').split(';').map(x => x.trim()).filter(Boolean)) cp.execFileSync(process.execPath, [__filename, ...rest, '--base', b], { stdio: 'inherit' });
  process.exit(0);
}
const BNAME = opt('base', 'lv28'), bv = BASES[BNAME] || BNAME.split(',').map(Number);
const WVER = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'weights.json'), 'utf8')).version | 0; } catch (e) { return 0; } })();
const PNET = opt('pnet', ''), MPCV = opt('mpc', '');   // --pnet blob: a network's blob as the weights (tools/train/netz/pnet-export.py; the same as --weights for a .gz); --mpc A,B,C: Multi-ProbCut's sigma
const BME = opt('bme', '') ? opt('bme', '').split(',').map(Number) : null;   // --bme 0.8,6: the book's margin before that ply (engine.js opts.bookEarly)
const BOOKF = opt('book', ''), BM = +opt('bm', 0.3), CLK = +opt('clock', 0) * 1000, CAPMS = +opt('cap', 0) * 1000, BOTH = args.includes('--both'), CKV = opt('ck', ''), INCMS = args.includes('--inc') ? +opt('inc', 0) * 1000 : null, MARMS = args.includes('--margin') ? +opt('margin', 0) * 1000 : null;
const TV = opt('t', ''), VAR = opt('variant', ''), WFILE = opt('weights', '') || PNET, TAG = (CLK ? (BOTH ? ' both' : '') + ' clock' + CLK / 1000 + (INCMS != null ? '+' + INCMS / 1000 : '') + (MARMS != null ? ' margin' + MARMS / 1000 : '') + (CAPMS ? ' cap' + CAPMS / 1000 : '') + (CKV ? ' ' + CKV : '') : '') + (BOOKF ? ' book:' + path.basename(BOOKF).replace(/\.bin$/, '') + (BM !== 0.3 ? ' bm' + BM : '') + (BME ? ' bme' + BME.join(',') : '') : '') + (TV ? ' t' + TV : '') + (VAR ? ' ' + VAR : '') + (PNET ? ' ' + path.basename(PNET).replace(/\.bin$/, '') : '') + (MPCV ? ' mpc' + MPCV : '') + (WFILE && !PNET ? ' ' + path.basename(WFILE).replace(/\.bin\.gz$/, '') : '') + (!WFILE && WVER >= 6 ? ' v' + WVER : '');   // (the site's own weights: tagged from version 6 on, so the table keeps the older results apart)
const LVN = /^L(\d+)$/.test(BNAME) ? +BNAME.slice(1) : 0;   // --base L30: the site's level 30 as it is (engine.js LEVELS: mix, extra solves, its own t), without the book
const CFG = { depth: bv[0], exact: bv[1], wld: bv[2], end: bv[3], mpc: 1 };
const LEVELS = opt('levels', '12,15,18,21').split(',').map(Number), N = +opt('n', 100), PROCS = +opt('procs', Math.max(1, os.cpus().length - 2));
const OPEN = path.resolve(opt('openings', path.join(__dirname, 'train/op10.bin'))), OUT = opt('out', 'edax-anchor.jsonl'), GAMES = opt('games', '');
const M64 = (1n << 64n) - 1n;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function flips(s, P, O) { let f = 0n; const x0 = s & 7, y0 = s >> 3;
  for (const [dx, dy] of DIRS) { let x = x0 + dx, y = y0 + dy, t = 0n; while (x >= 0 && x < 8 && y >= 0 && y < 8 && (O >> BigInt(y * 8 + x)) & 1n) { t |= 1n << BigInt(y * 8 + x); x += dx; y += dy; }
    if (t && x >= 0 && x < 8 && y >= 0 && y < 8 && (P >> BigInt(y * 8 + x)) & 1n) f |= t; }
  return f; }
const moves = (P, O) => { const m = []; for (let s = 0; s < 64; s++) if (!(((P | O) >> BigInt(s)) & 1n) && flips(s, P, O)) m.push(s); return m; };
const pc = x => { let n = 0; for (; x; x &= x - 1n) n++; return n; };

if (args[0] === '--worker') {   // one process: its share of the openings for one level
  let dir = RV;
  if (VAR) {   // a test build: engine.js beside that engine.wasm in a directory of its own (engine.js loads the engine.wasm next to it)
    const w = path.join(__dirname, 'variants', `engine_${VAR}.wasm`); if (!fs.existsSync(w)) { console.error('no ' + w + ' (sh tools/build-variants.sh)'); process.exit(1); }
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-variant-')); fs.writeFileSync(path.join(dir, 'engine.js'), fs.readFileSync(path.join(RV, 'engine.js'), 'utf8').replace('let WX = null, WON = false;', 'let WX = null, WON = false; globalThis.__rvwx = () => WX;')); fs.copyFileSync(w, path.join(dir, 'engine.wasm'));
  }
  const E = require(path.join(dir, 'engine.js')); if (TV) E.MPC.t = +TV;
  let b = fs.readFileSync(WFILE ? path.resolve(WFILE) : path.join(RV, 'weights.bin.gz')); if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b); b = new Uint8Array(b); E.setWeights(new Int16Array(b.buffer, 0, b.length >> 1), 30);   // (a v5 file says its own phases)
  if (MPCV) { const m = MPCV.split(',').map(Number); E.MPC.A = m[0]; E.MPC.B = m[1]; E.MPC.C = m[2]; }
  if (CKV) for (const kv of CKV.split(',')) { const [k, v] = kv.split('='); if (!(k in E.CLOCK) || !isFinite(+v)) { console.error('--ck: ' + kv); process.exit(1); } E.CLOCK[k] = +v; }
  if (BOOKF) E.setBook(new Uint8Array(fs.readFileSync(path.resolve(BOOKF))));
  let rnd = Math.random; const seed = n => { let a = (n * 2654435761 + 12345) >>> 0; rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const level = +args[1], k = +args[2], d = BOOKF || OPP === 'lite' ? null : fs.readFileSync(OPEN), tmp = path.join(os.tmpdir(), `edax-anchor-${process.pid}.obf`);
  const egaMove = (P, O) => {   // Egaroucid for Console: one table row per problem — | level | depth | move | score | hhh:mm:ss.mmm | nodes | nps |
    let s = ''; for (let q = 0; q < 64; q++) s += (P >> BigInt(q)) & 1n ? 'X' : (O >> BigInt(q)) & 1n ? 'O' : '-';
    fs.writeFileSync(tmp, s + ' X\n');
    const o = cp.execFileSync(EGAEXE, ['-solve', tmp, '-l', String(level), '-nobook', '-t', '1'], { cwd: EGA, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    const l = o.split('\n').filter(x => x.startsWith('|') && !x.includes('Level')).map(x => x.split('|').map(y => y.trim())), m = l.length === 1 && /^[a-h][1-8]$/i.test(l[0][3]) && l[0][5].match(/^(\d+):(\d+):(\d+)\.(\d+)$/); if (!m) throw new Error('egaroucid: ' + o);
    return { move: (l[0][3].toLowerCase().charCodeAt(0) - 97) + 8 * (+l[0][3][1] - 1), sec: +m[1] * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4]) };
  };
  // Neural Reversi: one GTP process for this worker, through two named pipes (blocking reads: this process does nothing else meanwhile)
  let nr = null;
  const nrOpen = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-neural-')), fin = path.join(dir, 'in'), fout = path.join(dir, 'out');
    cp.execFileSync('mkfifo', [fin, fout]);
    const child = cp.spawn('sh', ['-c', 'exec "$0" gtp --level "$1" --threads 1 --hash-size "$2" < "$3" > "$4"', NEURAL, String(Math.max(1, level)), opt('hash', '256'), fin, fout], { stdio: 'ignore', cwd: path.dirname(NEURAL) });
    const wfd = fs.openSync(fin, 'w'), rfd = fs.openSync(fout, 'r'), buf = Buffer.alloc(8192);   // (each open waits for the other end: the child opens them in this order)
    const ask = cmd => { fs.writeSync(wfd, cmd + '\n'); let r = ''; for (;;) { const n = fs.readSync(rfd, buf, 0, buf.length, null); if (n <= 0) throw new Error('neural: closed after ' + cmd); r += buf.toString('utf8', 0, n); if (r.endsWith('\n\n')) break; } if (r[0] !== '=') throw new Error('neural: ' + cmd + ' → ' + r.trim()); return r.slice(1).trim(); };
    const close = () => { try { fs.writeSync(wfd, 'quit\n'); } catch (e) {} try { fs.closeSync(wfd); fs.closeSync(rfd); } catch (e) {} try { child.kill(); } catch (e) {} try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} };
    ask('name'); return { ask, close };
  };
  const nrMove = (P, O) => {
    if (!nr) nr = nrOpen();
    let s = ''; for (let q = 0; q < 64; q++) s += (P >> BigInt(q)) & 1n ? 'X' : (O >> BigInt(q)) & 1n ? 'O' : '-';
    nr.ask('setboard ' + s + ' X');
    if (BOTH) { if (oppNew) { nr.ask(`time_settings ${Math.round(CLK / 1000)} ${Math.round((INCMS || 0) / 1000)} 0`); oppNew = false; } nr.ask(`time_left b ${Math.max(0, Math.floor(oppLeft / 1000))} 0`); }
    const t0 = process.hrtime.bigint(), m = nr.ask('genmove b'), sec = Number(process.hrtime.bigint() - t0) / 1e9;
    if (!/^[a-h][1-8]$/i.test(m)) throw new Error('neural: genmove → ' + m);
    return { move: (m.toLowerCase().charCodeAt(0) - 97) + 8 * (+m[1] - 1), sec };
  };
  const LW = OPP === 'lite' ? require(path.resolve(LITE, 'web.js')) : null; let LG = null;
  const liteStart = (hist, liteBlack) => { if (!LG) LG = new LW.Game(!liteBlack); else LG.reset(!liteBlack); LG.set_level(level); for (const m of hist) if (!LG.make_move_unchecked(m)) throw new Error('lite: opening move ' + m); };
  const liteMove = () => { const t0 = process.hrtime.bigint(), m = LG.ai_move(), sec = Number(process.hrtime.bigint() - t0) / 1e9; if (m == null) throw new Error('lite: no move'); return { move: m, sec, applied: true }; };
  const edaxMove = OPP === 'lite' ? liteMove : OPP === 'neural' ? nrMove : OPP === 'egaroucid' ? egaMove : (P, O) => {
    let s = ''; for (let q = 0; q < 64; q++) s += (P >> BigInt(q)) & 1n ? 'X' : (O >> BigInt(q)) & 1n ? 'O' : '-';
    fs.writeFileSync(tmp, s + ' X;\n');
    const o = cp.execFileSync(EDAX, ['-solve', tmp, '-l', BOTH ? '60' : String(level), '-n', '1', '-book-usage', 'off', ...(BOTH ? ['-game-time', (Math.max(1000, oppLeft > 60000 ? oppLeft - 10000 : oppLeft > 10000 ? oppLeft - 2000 : oppLeft) / 1000).toFixed(3)] : [])], { cwd: path.dirname(EDAX), stdio: ['ignore', 'pipe', 'ignore'] }).toString().replace(/\*\*\*[^\n]*\*\*\*\r?\n?/g, '');   // (on a clock Edax can print a notice — *** SEARCH STILL RUNNING ? (0) *** — in the middle of the result's line)
    const m = o.match(/^\s*1\|\s*\S+\s+[^\s\d+-]*[+-]\d+\s+(\d+):(\d+)\.(\d+)\s+\d+\s+(?:\d+\s+)?([a-hA-H][1-8])/m); if (!m) throw new Error('edax: ' + o);
    return { move: (m[4].toLowerCase().charCodeAt(0) - 97) + 8 * (+m[4][1] - 1), sec: +m[1] * 60 + +m[2] + +('0.' + m[3]) };
  };
  const ourMove = (P, O) => { const c = []; for (let q = 0; q < 64; q++) c.push((P >> BigInt(q)) & 1n ? 1 : (O >> BigInt(q)) & 1n ? 2 : 0);
    const B = BOOKF ? { book: true, bookMargin: BM, ...(BME ? { bookEarly: BME } : {}), random: rnd } : { noBook: true }, K = CLK ? { clock: { left: clockLeft, total: CLK, ...(CAPMS ? { cap: CAPMS } : {}), ...(INCMS != null || BOTH ? { inc: INCMS || 0 } : {}), ...(MARMS != null ? { margin: MARMS } : {}) } } : {};
    const t0 = process.cpuUsage(), w0 = Date.now(), t = E.think(c, 1, LVN ? { level: LVN, variety: false, ...B, ...K } : { cfg: CFG, variety: false, ...(CLK ? {} : { time: 0 }), ...B, ...K }), u = process.cpuUsage(t0);
    if (CLK) { const ms = Date.now() - w0; if (t.exact && !firstX) { firstX = c.filter(x => !x).length; firstXn++; firstXs += firstX; } clockLeft -= ms; if (clockLeft < 0) clockOver = 1; clockLeft += INCMS || 0; if (ms > clockMaxMove) clockMaxMove = ms; }
    return { move: t.move, sec: (u.user + u.system) / 1e6, book: !!t.book }; };
  let firstX = 0, firstXn = 0, firstXs = 0;   // (the empties at our first exact solve of a game)
  let clockLeft = CLK, clockMaxMove = 0, clockOver = 0, oppLeft = CLK, oppOver = 0, oppNew = true;
  const game = (P, O, edaxFirst, hist, blackToMove) => {   // the disc difference for Edax
    if (LW) liteStart(hist || [], edaxFirst ? blackToMove !== false : blackToMove === false);
    let side = edaxFirst ? 0 : 1, passes = 0, tE = 0, tU = 0, ply = 0, bookEnd = 0, seq = ''; const log = []; E.clearTT(); firstX = 0; clockLeft = CLK; clockMaxMove = 0; clockOver = 0; oppLeft = CLK; oppOver = 0; oppNew = true;
    while (passes < 2) {
      const ms = moves(P, O); if (!ms.length) { [P, O] = [O, P]; side ^= 1; passes++; continue; } passes = 0;
      let r; if (ms.length === 1) r = { move: ms[0], sec: 0 }; else if (side === 0) { r = edaxMove(P, O); tE += r.sec; if (BOTH) { oppLeft -= r.sec * 1000; if (oppLeft < 0) oppOver = 1; oppLeft += INCMS || 0; } } else { r = ourMove(P, O); tU += r.sec; }
      if (!ms.includes(r.move)) throw new Error('illegal move ' + r.move);
      if (LW && !r.applied && !LG.make_move_unchecked(r.move)) throw new Error('lite: move ' + r.move);
      ply++; if (r.book) bookEnd = ply; seq += String.fromCharCode(48 + r.move);
      if (GAMES) { let t = ''; for (let q = 0; q < 64; q++) t += (P >> BigInt(q)) & 1n ? 'X' : (O >> BigInt(q)) & 1n ? 'O' : '-'; log.push([t, side, ms.length]); }
      const f = flips(r.move, P, O), nP = P | f | (1n << BigInt(r.move)); [P, O] = [O & ~f & M64, nP]; side ^= 1;
    }
    const p = pc(P), o = pc(O), em = 64 - p - o; let df = p - o; df = df > 0 ? df + em : df < 0 ? df - em : 0;
    return { d: side === 0 ? df : -df, tE, tU, log, seq, bookEnd, mx: clockMaxMove, over: clockOver, oover: oppOver, fx: firstX };
  };
  const randomOpening = i => {   // (--opp lite: OPLY random plies from the initial position, no pass among them; the seed is the pair's number)
    for (let tr = 0; ; tr++) { seed(i * 1000 + tr); let P = 0x0000000810000000n, O = 0x0000001008000000n, ok = true; const hist = [];
      for (let p = 0; p < OPLY; p++) { const ms = moves(P, O); if (!ms.length) { ok = false; break; } const m = ms[Math.floor(rnd() * ms.length)]; hist.push(m); const f = flips(m, P, O), nP = P | f | (1n << BigInt(m)); [P, O] = [O & ~f & M64, nP]; }
      if (!ok || !moves(P, O).length) continue;
      // (only openings our own 8-ply search values within OBAL (3) discs of even: random plies otherwise give positions 9 discs apart by colour,
      //  where both players win the same side and the match says little)
      const c = []; for (let q = 0; q < 64; q++) c.push((P >> BigInt(q)) & 1n ? 1 : (O >> BigInt(q)) & 1n ? 2 : 0);
      if (Math.abs(E.think(c, 1, { level: 12, variety: false, noBook: true }).score) > OBAL) continue;
      return { P, O, hist, black: OPLY % 2 === 0 }; } };
  for (let i = k; i < N && (BOOKF || LW || (i + 1) * 17 <= d.length); i += PROCS) {
    const ro = LW && !BOOKF ? randomOpening(i) : null, hist = ro ? ro.hist : [], btm = ro ? ro.black : true;
    const P = ro ? ro.P : BOOKF ? 0x0000000810000000n : d.readBigUInt64LE(i * 17), O = ro ? ro.O : BOOKF ? 0x0000001008000000n : d.readBigUInt64LE(i * 17 + 8);   // (the initial position: black to move)
    if (BOOKF) seed(i); const a = game(P, O, true, hist, btm); if (BOOKF) seed(i); const c = game(P, O, false, hist, btm);
    if (GAMES) for (const g of [a, c]) fs.appendFileSync(GAMES, JSON.stringify({ ...(OPP === 'edax' ? {} : { opp: OPP }), level, base: BNAME + TAG, i, edaxFirst: g === a, d: g.d, pos: g.log }) + '\n');
    process.stdout.write(JSON.stringify({ i, d1: a.d, d2: c.d, tE: a.tE + c.tE, tU: a.tU + c.tU, ...(BOOKF ? { s1: a.seq, s2: c.seq, b1: a.bookEnd, b2: c.bookEnd } : {}), ...(CLK ? { mx: Math.max(a.mx, c.mx), mxs: a.mx + c.mx, over: a.over + c.over, oover: a.oover + c.oover, fx: a.fx + c.fx, fxn: (a.fx ? 1 : 0) + (c.fx ? 1 : 0) } : {}) }) + '\n');
  }
  try { fs.unlinkSync(tmp); } catch (e) {}
  if (nr) nr.close();
} else (async () => {
  for (const level of LEVELS) {
    const rs = []; console.error(`${ONAME} level ${level} against ${BNAME}${TAG} (${N} openings × 2 games, ${PROCS} processes)`);
    await Promise.all([...Array(PROCS).keys()].map(k => new Promise((res, rej) => {
      const c = cp.spawn(process.execPath, [__filename, '--worker', String(level), String(k), ...args], { stdio: ['ignore', 'pipe', 'inherit'] }); let buf = '';
      c.stdout.on('data', x => { buf += x; let j; while ((j = buf.indexOf('\n')) >= 0) { rs.push(JSON.parse(buf.slice(0, j))); buf = buf.slice(j + 1); process.stderr.write(`\r${rs.length} / ${N}  `); } });
      c.on('exit', code => code ? rej(new Error('worker ' + code)) : res());
    })));
    const n = rs.length; let sw = 0, sw2 = 0, sd = 0, tE = 0, tU = 0, ub = 0, uw = 0, dbl = 0, dwh = 0;   // ub / uw: our score with black / white (the openings have black to move)
    for (const r of rs) { ub += r.d2 < 0 ? 1 : r.d2 ? 0 : 0.5; uw += r.d1 < 0 ? 1 : r.d1 ? 0 : 0.5; dbl -= r.d2; dwh -= r.d1; const p = ((r.d1 > 0 ? 1 : r.d1 ? 0 : 0.5) + (r.d2 > 0 ? 1 : r.d2 ? 0 : 0.5)) / 2; sw += p; sw2 += p * p; sd += (r.d1 + r.d2) / 2; tE += r.tE; tU += r.tU; }
    let se = Math.sqrt((sw2 / n - (sw / n) * (sw / n)) / n), bk = null;
    if (BOOKF) {   // the same game again adds nothing: each different game (by colour) counts once in the ±, weighted by how often it came up
      const cl = new Map(); let be = 0; for (const r of rs) { for (const [key, dd] of [['w' + r.s1, r.d1], ['b' + r.s2, r.d2]]) { const c = cl.get(key) || { w: 0, p: dd > 0 ? 1 : dd ? 0 : 0.5 }; c.w++; cl.set(key, c); } be += r.b1 + r.b2; }
      const tot = 2 * n, mean = sw / n; let v = 0; for (const c of cl.values()) v += c.w * c.w * (c.p - mean) * (c.p - mean);
      se = Math.sqrt(v) / tot; bk = { distinct: cl.size, bookEnd: +(be / tot).toFixed(1) };
    }
    const sc = sw / n, cl = Math.min(0.999, Math.max(0.001, sc)), elo = -400 * Math.log10(1 / cl - 1), dElo = se * 400 / (Math.LN10 * cl * (1 - cl));
    const out = { ...(OPP === 'edax' ? {} : { opp: OPP }), ...(bk || {}), level, base: BNAME + TAG, n, oursBlack: +(100 * ub / n).toFixed(1), oursWhite: +(100 * uw / n).toFixed(1), oursBlackDiscs: +(dbl / n).toFixed(2), oursWhiteDiscs: +(dwh / n).toFixed(2), score: +(100 * sc).toFixed(1), elo: Math.round(elo), eloErr: Math.round(dElo), discs: +(sd / n).toFixed(2), secEdax: +(tE / (2 * n)).toFixed(3), secOurs: +(tU / (2 * n)).toFixed(3) };
    fs.appendFileSync(OUT, JSON.stringify(out) + '\n');
    console.log(`\r${ONAME} レベル${level} 対 ${BNAME}${TAG}: ${ONAME} の得点率 ${out.score}%  Elo ${elo >= 0 ? '+' : ''}${out.elo} ± ${out.eloErr}  平均石差 ${out.discs >= 0 ? '+' : ''}${out.discs}  考えた時間（1局）${ONAME} ${out.secEdax} 秒 / 自前 ${out.secOurs} 秒（×${(out.secEdax / out.secOurs).toFixed(2)}）`);
    if (CLK) console.log(`    持ち時間 ${CLK / 1000} 秒${INCMS != null ? '＋1手 ' + INCMS / 1000 + ' 秒' : ''}：1手の最長 平均 ${(rs.reduce((t, r) => t + r.mxs, 0) / (2 * n) / 1000).toFixed(2)} 秒・最大 ${(Math.max(...rs.map(r => r.mx)) / 1000).toFixed(2)} 秒、持ち時間を超えた対局 ${rs.reduce((t, r) => t + r.over, 0)} / ${2 * n}、最初の完全読み 平均 残り ${(rs.reduce((t, r) => t + (r.fx || 0), 0) / Math.max(1, rs.reduce((t, r) => t + (r.fxn || 0), 0))).toFixed(1)} マス${BOTH ? `（両者とも同じ時計。${ONAME} が超えた対局 ${rs.reduce((t, r) => t + r.oover, 0)}）` : ''}`);
    if (bk) console.log(`    初期局面から・自前は定石あり：別々の棋譜 ${bk.distinct} / ${2 * n} 局、定石の最後の手 平均 ${bk.bookEnd} 手目（± は別々の棋譜を1回ずつ数えた値）`);
    console.log(`    自前の得点率：黒番 ${out.oursBlack}%（平均 ${out.oursBlackDiscs >= 0 ? '+' : ''}${out.oursBlackDiscs} 石）／白番 ${out.oursWhite}%（平均 ${out.oursWhiteDiscs >= 0 ? '+' : ''}${out.oursWhiteDiscs} 石）`);
  }
})().catch(e => { console.error(e); process.exit(1); });

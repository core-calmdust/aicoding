/* =====================================================================
   カーリングリバーシ (Curling Reversi, icereversi/) — rules, physics and AI. Shared by the page (app.js), the AI worker (worker.js) and the
   tools (Node). No DOM.
   Units: cells. The board is 8 × 8, x to the right 0..8, y downwards 0..8; cell (r, c) has its centre at (c + .5, r + .5).
   The board has NO rim: a disc whose centre goes over an edge falls off and is gone.
   A turn: the player flicks one disc of their colour onto the board from outside it — anywhere along any of the four sides,
   in any direction into the board, with the strength of their pull. The discs on the board are free: the flicked disc
   knocks them about, and they knock others (the physics of the crokinole table, board/crokinole/engine.js: constant friction,
   restitution .9). A disc lying on the board, once struck, slows down HEAVY times faster than the flicked disc (it sits
   on the felt; the flicked disc glides on its edge — see HEAVY). When everything has stopped, every disc that moved
   settles into the nearest empty cell (the nearest pair first); discs that did not move keep their cells. Then the
   flicked disc flips what it sandwiches, as in reversi; then a disc knocked into a new cell flips what it sandwiches too
   (see chain()). The flicked disc stays whether it flips anything or not.
   Each player has STOCK discs in hand; they take turns until both hands are empty — or until only one colour is left on
   the board: that colour wins at once (a sweep). More discs on the board wins — white,
   who flicks second (and last), gives KOMI (see KOMI).
   (2026-12-08, the first rules — discs frozen to the ice, three throws to make a reversi move — played as plain reversi
    with a fiddly way of putting a disc down: dropped. With every disc as free as a crokinole disc, a hard flick sent any
    disc off the board and the board stayed empty: 3–4 discs left at the end, 0.1–0.3 flips a throw, the second player
    won 70 % (CPU vs CPU). The heavy discs on the board keep both: see HEAVY.)
   ===================================================================== */
(function (root) {
  'use strict';
  const N = 8;
  // the crokinole table in cells (a cell = 4 cm, a disc 1¼ in)
  const CM = 1 / 4;
  const R = 1.5875 * CM,               // disc radius (0.40)
    DECEL = 62 * CM,                   // cells / s², the flicked disc
    VMAX = 320 * CM,                   // cells / s, a full flick
    V0 = 14 * CM,                      // the softest flick (glides ~0.4 cell… into the first row)
    E_DD = 0.9,
    DT = 1 / 480, TMAX = 16, FRAME = 1 / 60;
  // a struck disc slows down this many times faster than the flicked one. Measured 2026-12-08 (CPU vs CPU, 30 discs each):
  // 1 → 3–4 discs left on the board, 0.1–0.3 flips a throw; 3 → ~38 left; 4 → ~42; 6 → ~48 (3.1 flips a throw); 15 → ~62
  // (almost nothing falls off: plain reversi again). The real engine, Lv5 vs Lv5, 60 games: 4 → 40 left, 0.40 knocked off and
  // 2.35 flips a flick; 5 → 44, 0.33, 2.58; 6 → 48, 0.27, 2.86. Lv9, 120 games at 5: 33 left, 0.52 knocked off a flick.
  // 5: about one flick in three sends a disc into the water, and the board still fills two thirds. (All of that with MASS 1.)
  // MASS: the flicked disc is this many times as massive as a disc lying on the board — a shooter that ploughs on through
  // what it hits. With equal masses a row of discs is a Newton's cradle: the flicked disc stops dead, only the far disc of
  // the row moves, and a flick into a group shifts it a cell at most (the player's report, 2026-12-08: "the attack is weak").
  // A flick along a row of three (c4 d4 e4) at half / three-quarter / full strength, HEAVY 8 MASS 3: every disc one cell on,
  // none lost / two to four cells on, one lost / all three lost (HEAVY 5 MASS 1: only the far disc moves, at any strength).
  // Lv5 vs Lv5, 40 games, discs left / knocked off a flick / flips a flick: HEAVY 5 MASS 2 → 36 / 0.47 / 2.9; 5, 3 → 36 /
  // 0.47 / 3.1; 6, 2.5 → 41 / 0.39 / 3.5; 8, 2 → 46 / 0.30 / 3.5; 8, 3 → 42 / 0.37 / 3.4; 8, 4 → 41 / 0.39 / 3.4;
  // 10, 3 → 48 / 0.27 / 4.0; 12, 4 → 48 / 0.28 / 3.8 (before: 5, 1 → 44 / 0.33 / 2.6).
  // 8 and 3: a group gives way to a hard flick, and the board still fills two thirds.
  const HEAVY = (typeof process !== 'undefined' && process.env && +process.env.HEAVY) || 8;
  const MASS = (typeof process !== 'undefined' && process.env && +process.env.MASS) || 3;
  const STOCK = 30;
  const ANG_MAX = 80 * Math.PI / 180;
  const DIM = { N, R, DECEL, VMAX, ANG_MAX, HEAVY, MASS };
  // power p in 0..1 → speed (a square law like the crokinole hand: fine control of the soft flicks)
  const speedOf = p => V0 + (VMAX - V0) * Math.max(0, Math.min(1, p)) ** 2;
  const powerOf = v => Math.max(0, Math.min(1, Math.sqrt(Math.max(0, (v - V0) / (VMAX - V0)))));
  const glideOf = v => v * v / (2 * DECEL);

  /* ---------- the board ---------- */
  function start() { const b = new Int8Array(64); b[27] = 2; b[36] = 2; b[28] = 1; b[35] = 1; return b; }
  const DIRS8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  // (fz: the frozen cells — a line with a frozen opponent's disc in it flips nothing)
  function flipsAt(b, sq, p, fz) {
    const o = 3 - p, r0 = sq >> 3, c0 = sq & 7, out = [];
    for (const [dr, dc] of DIRS8) {
      const t = []; let r = r0 + dr, c = c0 + dc, ice = false;
      while (r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === o) { if (fz && fz[r * N + c]) ice = true; t.push(r * N + c); r += dr; c += dc; }
      if (t.length && !ice && r >= 0 && r < N && c >= 0 && c < N && b[r * N + c] === p) out.push(...t);
    }
    return out;
  }
  function count(b) { let x = 0, o = 0; for (let i = 0; i < 64; i++) { if (b[i] === 1) x++; else if (b[i] === 2) o++; } return [x, o]; }
  /* ---------- the rules (2026-12-08, the player): the house is the rule, the wall the one option ----------
     house — the curling house (always on): a disc scores by how near the middle it lies: the middle 4 cells 3 points, the 12
             cells round them 2, every other cell 1 (HOUSE). Sandwiching and flipping are unchanged.
     pro   — the PRO event (2026-12-09): the red circle 2, every other cell 1 (HOUSE_PRO, see there): first and second even.
     wall  — (optional, off by default) a wall round the board: discs bounce off it (E_W) and nothing falls over the edge; the
             four corner cells are holes in the ice, and a disc whose centre comes over one falls in. No disc can lie on a corner.
     chain — dropped (it flipped with the opponent's knocked discs too: too much chance). Only the flicker's own knocked discs
             flip (chain()); the flag stays false. */
  // ice (2026-12-09 ユーザー「盤面によって滑りの差が生まれるようにしたい」): each board's ice slides its own way —
  //   k: the flicked disc's friction, h: the discs lying on the board (multipliers on DECEL and on DECEL·HEAVY).
  //   How far a struck disc flies goes with k / h (the flicker's speed at the hit, for a flick aimed to stop just past it).
  //   rink std · lake slick (everything slides: a light pull goes far, the strength tells more) · glacier lively (hard ice:
  //   a struck disc flies — more off the board) · frost felt (the felt grips: pull harder, and the discs on it hold on —
  //   a fuller board). The AI aims with the same ice.
  // (2026-12-09 ユーザー「カーリングの盤を追加で2種」) cave firm (the ice cave: the flicked disc glides far, the discs on the board
  //   dig in — pushing matches, fewer drops) · crater bowl (the frozen crater lake: the ice dips a little to the middle — g: a
  //   pull of g·(distance from the middle) cells / s² on a sliding disc on the board, so a slowing disc curls in towards the
  //   house; the struck discs, slowed HEAVY times faster, hardly feel it. A disc at rest stays put.)
  const BOWL_G = (typeof process !== 'undefined' && process.env && +process.env.BOWLG) || 1.8;
  const ICES = { std: { k: 1, h: 1 }, slick: { k: .7, h: .7 }, lively: { k: 1, h: .75 }, felt: { k: 1.3, h: 1.8 }, firm: { k: .8, h: 1.45 }, bowl: { k: 1, h: 1, g: BOWL_G } };
  const ICE_OF = { rink: 'std', lake: 'slick', glacier: 'lively', frost: 'felt', cave: 'firm', crater: 'bowl' };
  const RUC = {};
  // ev — the events of 2026-12-09 (ユーザー「ダブルテイクアウト・ひび割れ・吹雪…勝率なども検討してください」), each on the standard
  //   house: 'dt' double takeout (DT_BONUS for knocking two or more of the opponent's discs into the water with one flick),
  //   'crack' cracking ice (CRACK: a cell cracks each time a disc comes to rest on it; the third time it breaks into a hole),
  //   'wind' blizzard (windOf: a side wind, new each flick, that pushes the sliding discs).
  // ends — 2: two ends (2026-12-09 ユーザー「2エンドは盤面選択画面でオプション形式（ON/OFF）」): 15 flicks each an end, the board
  //   cleared between them, the second end in the other order (white first, black last); the points of both ends add up.
  //   'sp' special stones (2026-12-09 ユーザー「重い石・氷の石・爆ぜる石・磁石の石・影の石が良いです」): each player may flick a
  //   special stone SP_N times a game (any of the five, chosen before the flick: th.k), see SPK.
  //   'zone' 陣取り (2026-12-09 ユーザー「陣取りがいわゆる撃ち合いだけで終わらないルールになりそうで良いかも」): the board in four
  //   quarters (4×4 each, ZONES); at the end each quarter's majority (more discs in it) scores ZONE_P more. A tie: no one.
  const EVS = { dt: 1, crack: 1, wind: 1, sp: 1, zone: 1 };
  // guard — the guard rail (2026-12-10 ユーザー「最初の数手は外に出せないガードレール付き、というのもいいかも」→ 盤選びのON/OFF):
  //   for the first GUARD_N flicks of an end (up to the sweep's first judging), a rail of ice round the board: every disc bounces off
  //   the edge as off the glacier's wall (E_W), and nothing falls; from the next flick on the board is open as ever. With the wall
  //   (that has its own) it is off. The flick's own number decides: guardOn(rules, n) — n flicks made before it.
  const GUARD_N = 10;
  /* ---------- special stones (ev 'sp') ----------
     heavy  — SP_HEAVY times the flicked disc's mass: it ploughs through a row and is hardly turned aside.
     ice    — it freezes where it stops (2026-12-09, the proposal こあ chose: 「止まったマスで凍りつき、以後3投のあいだ動かず裏返りも
              しない」): for the next SP_FRZ flicks (both players' counted) it cannot be moved — a disc that hits it stops as against
              a wall — and it cannot be flipped: a line with a frozen disc in it flips nothing (x.frz: the flicks left frozen).
     burst  — when everything has stopped, it bursts: the discs round it (the 8 cells about it: within SP_BURST) are thrown
              straight out, each about one cell further on along its own line, and the knocks go on as usual. It stays put.
     mag    — the magnet: when everything has stopped, its own colour's discs within SP_MAG (two cells, the diagonal too) are
              pulled one cell nearer (a neighbour stays put; the opponent's are not pulled); the magnet itself does not move.
     A frozen disc is moved by neither.
     ghost  — the shadow: it passes through every disc while it slides (no knocks); where it stops it becomes a disc — on a
              disc, it takes that place and shoves the disc it lies over out of the way (2026-12-09: with only the empty cells to
              stop in it was a plain flick that cannot knock, and the AI found a use for it once in 30 games).
     A stone that falls off the board does nothing. After its flick it is an ordinary disc of its colour. */
  const SPK = { heavy: 1, ice: 1, burst: 1, mag: 1, ghost: 1 }, SP_KINDS = Object.keys(SPK);
  const SP_N = (typeof process !== 'undefined' && process.env && +process.env.SPN) || 2;
  const SP_HEAVY = 3, SP_FRZ = 3, SP_BURST = 1.6, SP_MAG = 2.95, SP_SHOVE = .35, SP_FRZ_V = (typeof process !== 'undefined' && process.env && process.env.FRZV != null) ? +process.env.FRZV : .35;
  const SP_THR = (typeof process !== 'undefined' && process.env && process.env.SPT != null) ? +process.env.SPT : 5, SP_SUB = .5;   // (the AI: see think)
  const spOf = (ru, th) => ru.ev === 'sp' && th && SPK[th.k] ? th.k : '';
  const ruleOf = (wall, ice, pro, ev, ends, guard) => { ice = ICES[ice] ? ice : 'std'; ev = EVS[ev] ? ev : ''; ends = ends === 2 ? 2 : 1; guard = !!guard && !wall; const key = (wall ? 'w' : '') + (pro ? 'p' : '') + ice + ev + (ends === 2 ? '2' : '') + (guard ? 'g' : ''); return RUC[key] || (RUC[key] = Object.freeze({ house: true, wall: !!wall, chain: false, pro: !!pro, ice, k: ICES[ice].k, h: ICES[ice].h, g: ICES[ice].g || 0, ev, ends, guard })); };
  const RU0 = ruleOf(false, 'std'), RUW = ruleOf(true, 'std');
  let RU = RU0;
  const rulesOf = r => { r = r || RU; return r === RU0 || r === RUW ? r : ruleOf(r.wall, r.ice, r.pro, r.ev, r.ends, r.guard); };
  const setRules = r => { RU = rulesOf(r || RU0); return RU; };
  // the points. Standard (2026-12-08): the red circle (the 4 middle cells) 3, the blue ring round it (12 cells) 2, every other
  // cell 1 (HOUSE). The PRO event (2026-12-09 ユーザー「青い円がないとカーリングっぽくないので、標準：3-2-1、PRO：2-1-1」): the red
  // circle 2, every other cell 1 (HOUSE_PRO) — the even one for the first/second edge (2026-12-09 ユーザー「物理などで検証を重ねて」):
  // with 3 / 2 / 1 (the 12 cells round the middle 2): a late flick into the full rings then swung about
  // 27 points, and whoever flicked last won more — black, flicking last, 56 % at Lv8 (320 games), 58 % at Lv12. Measured, CPU
  // vs CPU, same level, black's wins (Lv8, 320 games each): 3/2/1 56 %, 2/2/1 53 %, 2/1/1 52 %, 3/1/1 48 %, 1/1/1 47 %; the
  // physics left it where it was (the flicked disc's mass 2 / 2.5 / lighter as the board fills: 58 / 53 / 53 %; the discs on
  // the board heavier as it fills: 54–59 % at Lv12), and so did the order of the last flicks (whoever flicks last gains ~6 %).
  // On the rink 3/1/1 held too (Lv4 51 %, Lv12 52 %, Lv16 50 %), but not on the other ice (lake 56 %, glacier 56 %, frost 54 %,
  // Lv8, 320 games each; easing the lake's ice did not help: 57 %). 2/1/1 holds on every board: rink Lv4 50 %, Lv8 52 %, Lv12
  // 51 %, Lv16 53 %; lake 52 %, glacier 51 %, frost 48 % (Lv8) — the late swing down from ~27 to ~16 points.
  const HOUSE = Array.from({ length: 64 }, (_, i) => { const d = Math.hypot((i & 7) - 3.5, (i >> 3) - 3.5); return d < 1 ? 3 : d < 2.2 ? 2 : 1; });
  const HOUSE_PRO = HOUSE.map(v => v === 3 ? 2 : 1);
  const houseOf = r => rulesOf(r).pro ? HOUSE_PRO : HOUSE;
  const HOLE = Array.from({ length: 64 }, (_, i) => i === 0 || i === 7 || i === 56 || i === 63);
  const E_W = 0.6;
  const inHole = (x, y) => (x < 1 || x > N - 1) && (y < 1 || y > N - 1);
  // the points on the board [black, white] (the disc count unless the house is on)
  function points(b, r) { const ru = rulesOf(r); if (!ru.house) return count(b); const H = houseOf(ru); let x = 0, o = 0; for (let i = 0; i < 64; i++) { if (b[i] === 1) x += H[i]; else if (b[i] === 2) o += H[i]; }
    if (ru.ev === 'zone') for (const z of zones(b)) if (z[0] === 1) x += ZONE_P; else if (z[0] === 2) o += ZONE_P;
    return [x, o]; }
  // 陣取り: the quarter of a cell (0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right) and each quarter's [holder (0 a tie),
  // black's discs, white's]
  const ZONE_SOFT = (typeof process !== 'undefined' && process.env && process.env.ZS != null) ? +process.env.ZS : 2;
  const ZONE_P = (typeof process !== 'undefined' && process.env && process.env.ZP != null) ? +process.env.ZP : 5;
  const zoneOf = q => ((q >> 5) << 1) | ((q & 7) >> 2);
  function zones(b) { const z = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let q = 0; q < 64; q++) if (b[q]) z[zoneOf(q)][b[q]]++; for (const v of z) v[0] = v[1] > v[2] ? 1 : v[2] > v[1] ? 2 : 0; return z; }
  // KOMI (2026-12-08): none. The first/second edge came from when the sweep was judged (see sweepOf), not from the play; with
  // it judged at equal flick counts, CPU vs CPU, same level both sides, colours swapped, black's wins / white's wins:
  //   house        Lv5 50/50 (240 games), Lv9 56/44 (160) → 0
  //   house+wall   Lv5 57/43 (160), Lv9 64/36 (96); a komi hardly moves it (white +20: 52/48, 60/40; the margins are all or
  //                nothing), so none is given: the wall is an option, and its lean is told to the player
  const ENVK = (typeof process !== 'undefined' && process.env && process.env.KOMI != null && process.env.KOMI !== '') ? +process.env.KOMI : null;
  const KOMIS = { h: 0, hw: 0 };
  const KOMI = ENVK != null ? ENVK : KOMIS.h;   // the komi of the basic rules
  const keyOf = r => rulesOf(r).wall ? 'hw' : 'h';
  const komiOf = r => ENVK != null ? ENVK : KOMIS[keyOf(r)];
  // the score: black's points against white's + komi for black — { b, w, komi, diff (black − white, komi in), winner 1 / 2 / 0 }
  // a sweep (2026-12-08, the player): when only one colour is left on the board, that colour has won, there and then
  // (komi and points do not count; an empty board is not a sweep)
  // SWEEP: the sweep counts from this flick on (the board after the n-th flick, counted from 1); before it the game goes on
  // (the first flicks, with 4–10 discs on the board, swept too easily: Lv5 vs Lv5, 9 games in 10 ended in a sweep, 3 within
  // 3 flicks)
  const SWEEP = (typeof process !== 'undefined' && process.env && +process.env.SWEEP) || 11;
  function sole(b) { const [x, o] = count(b); return x && !o ? 1 : o && !x ? 2 : 0; }
  // the sweep on board b after n flicks (n left out: the end of the game). It is judged only when both have flicked the same
  // number of times (n even, after White's flick): right after Black's own flick Black has placed one disc more than White,
  // and judged then, one-colour boards came 2.4 times as often after Black's flicks as after White's (no sweep rule, Lv9,
  // 500 / 207) — the sweep was Black's edge, not the play. So a sweep by Black stands only if White's answer leaves no white
  // disc on the board (pendingOf: swept, the answer still to come)
  // (two ends: counted within the end — the flicks of this end, from 1)
  const inEnd = (n, r) => { const P = perEnd(r); return n > 0 ? ((n - 1) % P) + 1 : 0; };
  const guardOn = (r, n) => { r = rulesOf(r); return !!r.guard && n != null && inEnd(n + 1, r) <= GUARD_N; };
  const sweepOf = (b, n, r) => (n == null || (inEnd(n, r) >= SWEEP && n % 2 === 0)) ? sole(b) : 0;
  const pendingOf = (b, n, r) => (n != null && inEnd(n, r) >= SWEEP && n % 2 === 1) ? sole(b) : 0;
  // x: the game's extras (replay's x) — the double takeout's bonus points and the points of the ends already played
  function score(b, r, n, x) {
    let [bp, wp] = points(b, r); if (x) { bp += x.bonus[1] + x.bank[1]; wp += x.bonus[2] + x.bank[2]; }
    const k = komiOf(r), d = bp + k - wp, sw = sweepOf(b, n, r);
    return { b: bp, w: wp, komi: k, diff: sw ? (sw === 1 ? 1 : -1) * Math.max(Math.abs(d), 1) : d, winner: sw || (d > 0 ? 1 : d < 0 ? 2 : 0), sweep: sw, bonus: x ? [x.bonus[1], x.bonus[2]] : [0, 0], bank: x ? [x.bank[1], x.bank[2]] : [0, 0] };
  }
  /* ---------- the events' own rules ---------- */
  // double takeout: knocking k ≥ 2 of the opponent's discs into the water with one flick scores DT_BONUS[k] more (k ≥ 5: the last)
  const DTB = (typeof process !== 'undefined' && process.env && process.env.DTB) || '';
  const DT_BONUS = DTB ? DTB.split(',').map(Number) : [0, 0, 5, 10, 15];
  const dtBonus = k => k < 2 ? 0 : DT_BONUS[Math.min(k, DT_BONUS.length - 1)];
  const knocked = (fell, p) => fell.filter(f => f.c !== p && f.sq >= 0 && f.hole == null).length;
  // cracking ice: CRACK rests of a flicked disc break a cell; a disc whose centre comes within HOLE_R of a broken cell's centre falls in
  const CRACK = (typeof process !== 'undefined' && process.env && +process.env.CRACK) || 3, HOLE_R = 0.42;
  const CRK_FLICK = (typeof process !== 'undefined' && process.env && process.env.CRKF != null) ? +process.env.CRKF : 1;   // only the flicked disc's rest cracks (measured 2026-12-09, Lv8: every disc's rest → 14 holes a game and the board emptied; the flicked disc's alone → about 4 holes a game)
  // blizzard: the wind of the n-th flick (cells / s², board x / y) — from the game's seed, so both sides and a replay agree.
  // Its strength goes from W_MIN to W_MAX (a gust that bends a long slide by up to about a cell and a half; Flick Links' wind
  // is gentler: 2026-12-09 ユーザー「フリック〜よりも大袈裟に風の影響があると良いかも」)
  const W_MIN = (typeof process !== 'undefined' && process.env && +process.env.WMIN) || 3, W_MAX = (typeof process !== 'undefined' && process.env && +process.env.WMAX) || 11;
  function windOf(seed, n) { const r = rng(((seed | 0) ^ Math.imul(n + 1, 2654435761)) >>> 0 || 7); r(); r(); const a = r() * Math.PI * 2, v = W_MIN + (W_MAX - W_MIN) * r(); return [Math.cos(a) * v, Math.sin(a) * v]; }
  const windLv = w => { const v = w ? Math.hypot(w[0], w[1]) : 0; return v < .05 ? 0 : Math.max(1, Math.min(5, Math.ceil((v - W_MIN) / ((W_MAX - W_MIN) / 5) + 1e-9))); };
  const cx = sq => (sq & 7) + 0.5, cy = sq => (sq >> 3) + 0.5;

  /* ---------- a flick: { s: side 0 T / 1 R / 2 B / 3 L, t: position along the side 0..8 (from the left / top),
                          a: angle off square (radians), p: power 0..1 } ---------- */
  // where the disc starts (just outside the board) and the unit vector it travels along
  function startOf(th, r) {
    const m = rulesOf(r).wall ? 1 + R : R, t = Math.max(m, Math.min(N - m, th.t));   // with the wall: not in line with a corner hole
    return th.s === 0 ? [t, -R] : th.s === 1 ? [N + R, t] : th.s === 2 ? [t, N + R] : [-R, t];
  }
  function dirOf(th) {
    const a = Math.max(-ANG_MAX, Math.min(ANG_MAX, th.a || 0));
    const inX = [0, -1, 0, 1][th.s], inY = [1, 0, -1, 0][th.s];
    const c = Math.cos(a), s = Math.sin(a);
    return [inX * c - inY * s, inX * s + inY * c];
  }
  const onBoard = (x, y) => x >= 0 && x <= N && y >= 0 && y <= N;

  /* ---------- physics ---------- */
  // simulate a flick on board b by p. o.frames: keep every disc's position every FRAME (for the animation).
  // returns { board, cell (where the flicked disc settled, -1 = it is gone), flips, fell: [{ c: colour, sq: its cell before
  //   (-1 = the flicked disc) }], moves: [{ from (-1 = the flicked disc), to, c }], frames: [Float32Array(n·3): x, y, on],
  //   ids: the cell each frame slot started in (-1 for the flicked disc, the last slot), rest: [[x, y, on]…],
  //   events: [{ f, k: 'hit' | 'fall', v, a, b }] }
  function simulate(b, p, th, o) {
    o = o || {};
    const ru = rulesOf(o.rules), wall = ru.wall, rail = !wall && !!o.guard;
    // (the wind pushes as hard against each ice's grip — × k: 2026-12-16, on the lake's slick ice (k .7) the strongest gusts outpulled
    // the friction and a flick downwind never stopped: every one, however soft, slid off the board)
    const WX = o.wind ? o.wind[0] * ru.k : 0, WY = o.wind ? o.wind[1] * ru.k : 0, windy = !!(WX || WY), BG = ru.g || 0, MID = N / 2;
    const crk = o.crack || null, hole = q => !!crk && crk[q] >= CRACK;
    const ids = []; for (let i = 0; i < 64; i++) if (b[i]) ids.push(i);
    const n = ids.length + 1, S = n - 1;
    const X = new Float64Array(n), Y = new Float64Array(n), VX = new Float64Array(n), VY = new Float64Array(n), ON = new Uint8Array(n), C = new Int8Array(n), MV = new Uint8Array(n), K = new Float64Array(n), IM = new Float64Array(n);
    const fz0 = o.frz || null, FZ = new Uint8Array(n);   // (frozen: the ice stone's, for SP_FRZ flicks — fixed in place)
    for (let k = 0; k < S; k++) { X[k] = cx(ids[k]); Y[k] = cy(ids[k]); ON[k] = 1; C[k] = b[ids[k]]; K[k] = DECEL * HEAVY * ru.h; IM[k] = 1; if (fz0 && fz0[ids[k]]) { FZ[k] = 1; IM[k] = 0; } }
    IM[S] = 1 / MASS;
    const [x0, y0] = startOf(th, ru), [dx, dy] = dirOf(th), v0 = speedOf(th.p);
    X[S] = x0; Y[S] = y0; VX[S] = dx * v0; VY[S] = dy * v0; ON[S] = 1; C[S] = p; MV[S] = 1; K[S] = DECEL * ru.k;
    const sk = spOf(ru, th);
    if (sk === 'heavy') IM[S] = 1 / (MASS * SP_HEAVY);
    // the burst / the magnet, once everything has stopped: the discs round the stone set moving (→ true when any)
    let fired = !(sk === 'burst' || sk === 'mag' || sk === 'ghost');
    const fire = () => {
      fired = true; if (!ON[S] || !onBoard(X[S], Y[S])) return false;
      let on = false; const mag = sk === 'mag', gh = sk === 'ghost', lim = mag ? SP_MAG : gh ? 2 * R : SP_BURST;
      for (let k = 0; k < S; k++) {
        if (!ON[k] || FZ[k] || (mag && C[k] !== C[S])) continue; let ex = X[k] - X[S], ey = Y[k] - Y[S], d = Math.hypot(ex, ey); if (d >= lim) continue;
        if (d < 1e-6) { if (!gh) continue; ex = dx; ey = dy; d = 1; }   // (right under the shadow: on along its way)
        // (the burst: out to twice its distance — one cell on along its line; the magnet: half way in, one cell nearer;
        // the shadow: the disc under it out of its way, clear of it and a little on)
        const g = mag ? Math.min(d - 2 * R - .02, d / 2) : gh ? 2 * R - Math.min(d, 2 * R) + SP_SHOVE : d; if (g <= .05) continue;
        const v = Math.sqrt(2 * K[k] * g) * (mag ? -1 : 1);
        VX[k] = ex / d * v; VY[k] = ey / d * v; moving[k] = 1; MV[k] = 1; on = true;
      }
      if (mag || gh) IM[S] = 0;   // (the magnet / the shadow holds its place: the discs pulled in stop against it)
      if (ev && (on || !gh)) ev.push({ f: frames.length, k: sk, a: S });
      return on;
    };
    ids.push(-1);
    const frames = o.frames ? [] : null, ev = o.frames ? [] : null, fell = [];
    const snap = () => { const f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = X[i]; f[i * 3 + 1] = Y[i]; f[i * 3 + 2] = ON[i]; } frames.push(f); };
    if (frames) snap();
    let t = 0, nextF = FRAME, entered = false, any = true;
    const moving = new Uint8Array(n); moving[S] = 1;
    while ((any || (!fired && fire())) && t < TMAX) {
      t += DT; any = false;
      for (let i = 0; i < n; i++) {
        if (!ON[i] || !moving[i]) continue;
        const sp = Math.hypot(VX[i], VY[i]), ns = sp - K[i] * DT;
        if (ns <= 0.01) { VX[i] = VY[i] = 0; moving[i] = 0; continue; }
        VX[i] *= ns / sp; VY[i] *= ns / sp; if (windy) { VX[i] += WX * DT; VY[i] += WY * DT; } if (BG && onBoard(X[i], Y[i])) { VX[i] -= BG * (X[i] - MID) * DT; VY[i] -= BG * (Y[i] - MID) * DT; } X[i] += VX[i] * DT; Y[i] += VY[i] * DT; any = true;
        const inside = onBoard(X[i], Y[i]);
        if (i === S && !entered) { if (inside) entered = true; continue; }
        if (crk && inside) { const q = Math.min(N - 1, Math.floor(Y[i])) * N + Math.min(N - 1, Math.floor(X[i])); if (hole(q) && (X[i] - cx(q)) ** 2 + (Y[i] - cy(q)) ** 2 < HOLE_R * HOLE_R) { ON[i] = 0; moving[i] = 0; fell.push({ c: C[i], sq: ids[i], hole: q, pre: true }); if (ev) ev.push({ f: frames.length, k: 'hole', a: i, q }); continue; } }
        if (wall) {
          if (inHole(X[i], Y[i])) { ON[i] = 0; moving[i] = 0; fell.push({ c: C[i], sq: ids[i] }); if (ev) ev.push({ f: frames.length, k: 'fall', a: i }); continue; }
          let hit = 0;
          if (X[i] < R && VX[i] < 0) { X[i] = 2 * R - X[i]; VX[i] = -VX[i] * E_W; hit = Math.abs(VX[i]); }
          else if (X[i] > N - R && VX[i] > 0) { X[i] = 2 * (N - R) - X[i]; VX[i] = -VX[i] * E_W; hit = Math.abs(VX[i]); }
          if (Y[i] < R && VY[i] < 0) { Y[i] = 2 * R - Y[i]; VY[i] = -VY[i] * E_W; hit = Math.max(hit, Math.abs(VY[i])); }
          else if (Y[i] > N - R && VY[i] > 0) { Y[i] = 2 * (N - R) - Y[i]; VY[i] = -VY[i] * E_W; hit = Math.max(hit, Math.abs(VY[i])); }
          if (hit && ev) ev.push({ f: frames.length, k: 'wall', v: hit, a: i });
          continue;
        }
        if (rail) {   // the guard rail: the same bounce, no corner holes
          let hit = 0;
          if (X[i] < R && VX[i] < 0) { X[i] = 2 * R - X[i]; VX[i] = -VX[i] * E_W; hit = Math.abs(VX[i]); }
          else if (X[i] > N - R && VX[i] > 0) { X[i] = 2 * (N - R) - X[i]; VX[i] = -VX[i] * E_W; hit = Math.abs(VX[i]); }
          if (Y[i] < R && VY[i] < 0) { Y[i] = 2 * R - Y[i]; VY[i] = -VY[i] * E_W; hit = Math.max(hit, Math.abs(VY[i])); }
          else if (Y[i] > N - R && VY[i] > 0) { Y[i] = 2 * (N - R) - Y[i]; VY[i] = -VY[i] * E_W; hit = Math.max(hit, Math.abs(VY[i])); }
          if (hit && ev) ev.push({ f: frames.length, k: 'rail', v: hit, a: i });
          continue;
        }
        if (!inside) { ON[i] = 0; moving[i] = 0; fell.push({ c: C[i], sq: ids[i] }); if (ev) ev.push({ f: frames.length, k: 'fall', a: i }); }
      }
      // knocks (a pair with at least one disc moving)
      for (let i = 0; i < n; i++) {
        if (!ON[i] || !moving[i]) continue;
        for (let j = 0; j < n; j++) {
          if (j === i || !ON[j] || (moving[j] && j < i)) continue;
          if (sk === 'ghost' && (i === S || j === S) && moving[S]) continue;   // (the shadow passes through)
          const ex = X[j] - X[i], ey = Y[j] - Y[i], d2 = ex * ex + ey * ey, rr = 2 * R;
          if (d2 >= rr * rr || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = ex / d, ny = ey / d, ov = rr - d;
          if (FZ[j]) { X[i] -= nx * ov; Y[i] -= ny * ov; } else { X[i] -= nx * ov / 2; Y[i] -= ny * ov / 2; X[j] += nx * ov / 2; Y[j] += ny * ov / 2; }
          const rv = (VX[i] - VX[j]) * nx + (VY[i] - VY[j]) * ny;
          if (rv <= 0) continue;
          const jm = (1 + E_DD) * rv / (IM[i] + IM[j]);
          VX[i] -= jm * IM[i] * nx; VY[i] -= jm * IM[i] * ny; VX[j] += jm * IM[j] * nx; VY[j] += jm * IM[j] * ny;
          if (!FZ[j]) { moving[j] = 1; MV[j] = 1; } any = true;
          if (ev) ev.push({ f: frames.length, k: 'hit', v: rv, a: i, b: j });
        }
      }
      if (frames && t >= nextF) { snap(); nextF += FRAME; }
    }
    // a flick too soft to get onto the board: the disc is gone too
    if (ON[S] && !onBoard(X[S], Y[S])) { ON[S] = 0; fell.push({ c: p, sq: -1 }); if (ev) ev.push({ f: frames.length, k: 'fall', a: S }); }
    if (frames) snap();
    // settle: discs that did not move keep their cells; the others take the nearest empty cell, the nearest pair first
    const nb = new Int8Array(64), pend = [], moves = [];
    for (let k = 0; k < S; k++) if (ON[k] && !MV[k]) nb[ids[k]] = C[k];
    for (let k = 0; k < n; k++) if (ON[k] && MV[k]) pend.push(k);
    const where = new Map();
    while (pend.length) {
      let bk = -1, bq = -1, bd = Infinity;
      for (const k of pend) for (let q = 0; q < 64; q++) if (!nb[q] && !(wall && HOLE[q]) && !hole(q)) { const d = (X[k] - cx(q)) ** 2 + (Y[k] - cy(q)) ** 2; if (d < bd) { bd = d; bk = k; bq = q; } }
      if (bq < 0) { for (const k of pend) fell.push({ c: C[k], sq: ids[k], full: true, slot: k }); break; }   // no cell left (the wall: 60 cells for 64 discs): they are taken off
      nb[bq] = C[bk]; where.set(bk, bq); moves.push({ from: ids[bk], to: bq, c: C[bk], slot: bk }); pend.splice(pend.indexOf(bk), 1);
    }
    let cell = where.has(S) ? where.get(S) : -1;
    // cracking ice: each disc that came to rest in a new cell cracks it; the CRACK-th rest breaks it and the disc sinks
    let crack = crk, broke = [];
    if (crk) {
      crack = Uint8Array.from(crk);
      for (const m of moves) if (m.slot === S || (!CRK_FLICK && m.from !== m.to)) { crack[m.to]++; if (crack[m.to] >= CRACK) { broke.push(m.to); fell.push({ c: m.c, sq: m.from, hole: m.to }); nb[m.to] = 0; if (m.slot === S) cell = -1; } }
    }
    const sunk = new Set(broke);
    // the knocked discs that may flip: only the flicker's own (the default), or every one (the chain rule) — and only those that
    // ended in another cell (2026-12-08 ユーザー「当たっただけで移動もしてない駒まで連鎖してませんか」: a disc nudged that settles
    // back into its own cell is no source)
    // the frozen cells this flick (the ice stone freezes once its own flips are done)
    let frz = null;
    if (fz0 || sk === 'ice') { frz = new Uint8Array(64); if (fz0) for (let q = 0; q < 64; q++) if (fz0[q] && nb[q]) frz[q] = fz0[q]; }
    const ch = chain(nb, cell, moves.filter(m => m.slot !== S && m.from !== m.to && !sunk.has(m.to) && (ru.chain || m.c === p)).map(m => m.to), cell >= 0 ? [cx(cell), cy(cell)] : [X[S], Y[S]], o.blind ? 0 : CHAIN, frz);
    if (frz) { for (let q = 0; q < 64; q++) if (frz[q]) frz[q]--; if (sk === 'ice' && cell >= 0) frz[cell] = SP_FRZ; }
    const rest = []; for (let i = 0; i < n; i++) rest.push([X[i], Y[i], ON[i]]);
    const kn = knocked(fell, p), bonus = ru.ev === 'dt' ? dtBonus(kn) : 0;
    return { board: nb, cell, flips: ch.flips, steps: ch.steps, by: ch.by, fell, moves, frames, ids, rest, events: ev, crack, broke, knocked: kn, bonus, sp: sk, frz };
  }

  /* ---------- the chain (2026-12-08, the player: "a disc that is knocked into a sandwich flips it too, in a chain") ----------
     On the settled board nb, the discs that can flip are the sources: first the flicked disc (cell, −1 = gone), then the
     discs knocked into a new cell (moved, nearest to the flicked disc first) — by default only the flicker's own (2026-12-08,
     the player: "only when my own disc, knocked, sandwiches theirs"; the opponent's knocked discs flipping back made the
     game too much a matter of luck), with the chain rule every one; a flipped disc would be next (wave 2…),
     but CHAIN stops at the knocked discs. Each source flips, in its own colour, what it sandwiches, as in reversi. A disc
     is flipped at most once a flick (it then stays as it is: no disc flips back and forth). nb is changed in place.
     Returns { flips: every flipped cell in order, steps: [{ src, c (the colour flipped to), flips, wave (0 the flicked disc,
     1 a knocked disc, 2… a flipped disc) }], by: [_, flipped to black, flipped to white] } */
  // CHAIN: the deepest wave that may flip — 1: the flicked disc and the knocked discs; a disc that has just been flipped does
  // not flip any further (the player's choice, 2026-12-08). Lv5, 10 games: flips a flick at most 10 without the chain (0),
  // 28 with it (1), 35 with every flipped disc flipping on (∞); the final margin averages about ±30 (1) and ±35 (∞).
  const CHAIN = (typeof process !== 'undefined' && process.env && process.env.CHAIN != null && process.env.CHAIN !== '') ? +process.env.CHAIN : 1;
  function chain(nb, cell, moved, at, lim, fz) {
    if (lim == null) lim = CHAIN;
    const done = new Uint8Array(64), q = [], steps = [], flips = [], by = [0, 0, 0];
    if (cell >= 0) q.push([cell, 0]);
    const d2 = c => (cx(c) - at[0]) ** 2 + (cy(c) - at[1]) ** 2;
    for (const c of moved.slice().sort((a, b) => d2(a) - d2(b) || a - b)) if (c !== cell) q.push([c, 1]);
    for (let k = 0; k < q.length; k++) {
      const [src, w] = q[k], c = nb[src]; if (!c || w > lim) continue;
      const f = flipsAt(nb, src, c, fz).filter(x => !done[x]);
      if (!f.length) continue;
      for (const x of f) { nb[x] = c; done[x] = 1; flips.push(x); by[c]++; q.push([x, w < 2 ? 2 : w + 1]); }
      steps.push({ src, c, flips: f, wave: w });
    }
    return { flips, steps, by };
  }

  /* ---------- AI ---------- */
  // value of board b for p with k flicks left for each (higher = better): the disc count, a little for discs in the middle
  // (hard to knock off) and against discs on the edge rows (one soft knock and they fall)
  const SAFE = Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i & 7, e = Math.min(r, c, 7 - r, 7 - c); return e === 0 ? -0.35 : e === 1 ? 0 : 0.12; });
  // with the wall only the cells beside a corner hole are in danger (SAFE_W); with the house a disc is worth its points
  const SAFE_W = Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i & 7, a = Math.min(r, 7 - r), d = Math.min(c, 7 - c); return a + d === 1 ? -0.35 : 0; });
  const SWR = [10, 6, 3, 1.4, .5];   // the sweep's threat: no disc left, one, two, three, four (none was 0 until 2026-12-10: the AI emptied its own side)
  // KO (2026-12-16 ユーザー「もうこのゲームに穴はないかどうか精査」): each of the other side's discs on the board weighs this much more
  // than its points — a disc knocked off (or flipped) is gone from the house and from the sweep's count for good, while a disc of
  // one's own is only as safe as the flicks still to come. Measured (same level both sides, 48 games each): a player who only
  // knocks the other's discs off (selfplay BASH) beat the AI at its own aim 73 % at Lv16, 79 % at Lv20 — and 90 % at Lv16 with no
  // sweep rule at all, so it is the knocking, not the sweep; against a Lv16 the basher won 90 % with Lv17's aim (an ordinary Lv17
  // 65 %). With KO 20 the AI holds the basher to about even (Lv16 52–56 %) and beats the AI before it about 70 %. It comes in over
  // the end's first KO_RAMP flicks (an opening that only knocks empties the board: 2026-12-10 ユーザー「序盤に無理打ちしがち」),
  // and by level (KO_LV: the weak levels hardly think of it). env KO: every level's (measuring).
  const KO_ENV = (typeof process !== 'undefined' && process.env && process.env.KO != null && process.env.KO !== '') ? +process.env.KO : null;
  const KO_RAMP = 11, KO_LV = [0, 16, 19, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20];
  let koW = 0;   // (set by think for its level)
  function evaluate(b, p, left, ru, nAfter, crack, frz) {
    // a sweep ends the game (left: p's flicks left after this one → the flicks made so far: madeAfter; or nAfter given)
    ru = rulesOf(ru);
    const nA = nAfter != null ? nAfter : left == null ? null : madeAfter(p, left, ru);
    { const sw = sweepOf(b, nA, ru); if (sw) return sw === p ? 1000 : -1000; }
    // (2026-12-10 ユーザー「11手目に差し掛かるときに自死しながらプレイヤーの石を落とそうとする（Lv20でも）」): with none of p's discs
    // left and the other side's flick next, judged right after it (nA odd, the sweep's flicks reached), the other side needs only one
    // disc to stay on the ice — all but lost. (It was read as nothing at all: emptying the board, own discs too, looked fine.)
    if (nA != null && nA % 2 === 1 && inEnd(nA + 1, ru) >= SWEEP) { const [cb, cw] = count(b); if (!(p === 1 ? cb : cw)) return -900 + (p === 1 ? cw : cb) * -5; }
    const SE = STOCK / ends(ru);
    let v = 0; const w = Math.min(1, (left == null ? SE : left) / SE), sf = ru.wall ? SAFE_W : SAFE, H = houseOf(ru);
    // (cracking ice: a disc on a cell one rest from breaking is a little weaker — a knock and a disc settling there sinks it)
    if (crack) for (let i = 0; i < 64; i++) if (b[i] && crack[i] === CRACK - 1) v -= (b[i] === p ? 1 : -1) * .25 * w;
    for (let i = 0; i < 64; i++) if (b[i]) v += (b[i] === p ? 1 : -1) * ((ru.house ? H[i] : 1) + sf[i] * w);
    // (2026-12-10 ユーザー「序盤が弱く、無理打ちしがちで盤に石がなくなりかけ…勝つならそこが狙い目」): a side down to its last few
    // discs is one good knock from being swept, so few discs weigh more than their count (SWR by discs left, either side)
    { const [cb, cw] = count(b), mine = p === 1 ? cb : cw, theirs = p === 1 ? cw : cb; v += (SWR[Math.min(4, theirs)] - SWR[Math.min(4, mine)]);
      if (koW) v -= theirs * koW * (nA != null ? Math.min(1, inEnd(nA, ru) / KO_RAMP) : 1); }
    // (陣取り: a quarter's lead counts its points in part while flicks remain — a lead of one is easily undone — and in full at the end)
    if (ru.ev === 'zone') for (const z of zones(b)) { const d = (z[p] - z[3 - p]) / (1 + ZONE_SOFT * w); v += ZONE_P * Math.max(-1, Math.min(1, d)); }
    // (the ice stone: a frozen disc can be neither knocked away nor flipped for a few flicks — a little firmer)
    if (frz) for (let i = 0; i < 64; i++) if (b[i] && frz[i]) v += (b[i] === p ? 1 : -1) * SP_FRZ_V * (ru.house ? H[i] : 1) * frz[i] / SP_FRZ;
    return v;
  }
  // flicks to try for p: at every empty cell (to stop there, from every side, square and at angles) and at every opponent's
  // disc (to stop against it, and to knock it away hard)
  // (gh: the shadow — it passes through, so on an opponent's disc it is aimed to stop right on it)
  // (only: a set of the cells to aim at — the sweep's threat, think; offs: the places along the side)
  function candidates(b, p, rnd, sub, ru, crack, frz, gh, only, offs) {
    const out = [], m = ru.wall ? 1 + R : R, DK = DECEL * ru.k;
    for (let q = 0; q < 64; q++) {
      if ((only && !only.has(q)) || b[q] === p || (ru.wall && HOLE[q]) || (crack && crack[q] >= CRACK) || (frz && frz[q] && b[q])) continue;
      const X = cx(q), Y = cy(q), opp = !!b[q];
      for (let s = 0; s < 4; s++) {
        const along = s === 0 || s === 2 ? X : Y;
        for (const off of offs || [0, -1.5, 1.5, -3, 3]) {
          const t = along + off; if (t < m || t > N - m) continue;
          if (sub < 1 && rnd() > sub) continue;
          const th = { s, t, a: 0, p: 0 };
          const [x0, y0] = startOf(th, ru), ex = X - x0, ey = Y - y0, d = Math.hypot(ex, ey);
          const [ix, iy] = dirOf({ s, a: 0 }), a = Math.atan2(ix * ey - iy * ex, ix * ex + iy * ey);
          if (Math.abs(a) > ANG_MAX) continue;
          if (!opp || gh) out.push({ s, t, a, p: powerOf(Math.sqrt(2 * DK * d)) });
          if (gh) continue;
          else for (const extra of [1.2, 6, 25]) out.push({ s, t, a, p: powerOf(Math.sqrt(2 * DK * (d + extra))) });
        }
      }
    }
    return out;
  }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  // the levels: aim noise (angle in radians, position along the side in cells, power) and how much it looks at
  //   sub: share of the candidate flicks it considers; k: noisy tries of each; top: the best few tried again (k2 tries)
  // 2026-12-08 ユーザー「レベル幅を倍くらいまで広げて、下の方のレベルを拡充（Lv1もまだまだ強い）」: 20 levels — Lv11–20 are the
  // former Lv1–10; Lv1–10 are new and weaker: a wider aim noise, and two kinds of slips — pick: it takes any of the best
  // share `pick` of the flicks it looked at, not the best; rand: now and then a flick with no plan at all
  // 2026-12-09 ユーザー「今のルールで試してみたらLv11が程よく弱いので、これがLv4くらいになるのが目安で」: re-spread — Lv1–3 are the
  // former Lv2 · Lv5 · Lv8, Lv4 the former Lv11, Lv5–19 step evenly (each setting eased between the former levels) up to the
  // former Lv20, and Lv20 is the former Lv20 weighing each flick twice over its aim's spread (k 2, top 16). Looking one flick
  // further (the opponent’s best answer to the best few) was measured too and gained nothing (42 % against this Lv20,
  // 60 games): the flicks’ scatter outweighs it.
  // 2026-12-10 ユーザー「60%くらいまでさらに緩める」「Lv12の連鎖読みの精度はLv20クラスに感じる…連鎖読みは抑えて、タクティクスがそこそこ
  // 強いくらい」「ただただ弱く感じるのは困る」: re-drawn so a level beats the one below about 62 % of the time (two levels 65–76 %,
  // 60–80 games each) — Lv1–4 as they were, Lv5–20 the aim and search of the PR 5707 levels noted at the end of each line (eased
  // between them), Lv20 that of the former Lv15·16; see (each spot of a chain noticed) much lower: Lv12 .27, Lv20 .65 — no level
  // reads every chain. The strength is in the aim and the search, and in SWR (evaluate): a side down to its last discs is in danger.
  // 2026-12-16 ユーザー「Lv1〜3が弱すぎなので4〜をLv1にして、それからLv12くらいまでを目処に程よく慣らして（それより上は今のまま）」:
  // Lv1 is the former Lv4, Lv1–12 spread the former Lv4–12 evenly (each setting eased between them — the former level in each
  // line's note; KO_LV, CHAIN_K, SWT_LV and the wind's read `wr` the same way); Lv13–20 as they were. The former Lv1–3 (a wide
  // aim, `pick` and `rand` slips) are gone.
  const LEVELS = [null,
    { na: 0.06, nt: 0.2, np: 0.06, sub: 0.15, k: 1, top: 0, k2: 0, see: 0, wr: 0.65 },   // ≈ the former Lv4.00
    { na: 0.0564, nt: 0.1876, np: 0.0564, sub: 0.1791, k: 1, top: 0, k2: 0, see: 0.0436, wr: 0.65 },   // ≈ the former Lv4.73
    { na: 0.0532, nt: 0.1771, np: 0.0532, sub: 0.2036, k: 1, top: 1, k2: 1, topP: 0.0682, see: 0.0736, wr: 0.65 },   // ≈ the former Lv5.45
    { na: 0.0504, nt: 0.1675, np: 0.0504, sub: 0.2255, k: 1, top: 1, k2: 1, topP: 0.1864, see: 0.0955, wr: 0.6864 },   // ≈ the former Lv6.18
    { na: 0.0474, nt: 0.1573, np: 0.0474, sub: 0.2473, k: 1, top: 2, k2: 2, topP: 0.3318, see: 0.1173, wr: 0.8318 },   // ≈ the former Lv6.91
    { na: 0.0439, nt: 0.1471, np: 0.0439, sub: 0.2882, k: 1, top: 3, k2: 2, topP: 0.5727, see: 0.1391, wr: 0.85 },   // ≈ the former Lv7.64
    { na: 0.0411, nt: 0.1391, np: 0.0411, sub: 0.3245, k: 1, top: 3, k2: 2, topP: 0.7545, see: 0.1609, wr: 0.85 },   // ≈ the former Lv8.36
    { na: 0.0391, nt: 0.1331, np: 0.0391, sub: 0.3573, k: 1, top: 3, k2: 3, topP: 0.8636, see: 0.1827, wr: 0.8636 },   // ≈ the former Lv9.09
    { na: 0.037, nt: 0.1258, np: 0.037, sub: 0.4155, k: 1, top: 5, k2: 5, topP: 0.9727, see: 0.2045, wr: 0.9727 },   // ≈ the former Lv9.82
    { na: 0.0356, nt: 0.1207, np: 0.0356, sub: 0.4573, k: 1, top: 5, k2: 5, see: 0.2264 },   // ≈ the former Lv10.55
    { na: 0.0344, nt: 0.1161, np: 0.0344, sub: 0.4964, k: 1, top: 5, k2: 5, see: 0.2482 },   // ≈ the former Lv11.27
    { na: 0.0329, nt: 0.111, np: 0.0329, sub: 0.54, k: 1, top: 6, k2: 6, see: 0.27 },   // ≈ the former Lv12.00
    { na: 0.0298, nt: 0.1, np: 0.0298, sub: 0.62, k: 1, top: 7, k2: 6, see: 0.3 },   // ≈ 5707 Lv9.4
    { na: 0.0271, nt: 0.09, np: 0.0271, sub: 0.72, k: 1, top: 8, k2: 7, see: 0.34 },   // ≈ 5707 Lv10.2
    { na: 0.024, nt: 0.081, np: 0.024, sub: 0.86, k: 1, top: 10, k2: 7, see: 0.38 },   // ≈ 5707 Lv11.0
    { na: 0.0216, nt: 0.074, np: 0.0216, sub: 1, k: 1, top: 12, k2: 8, see: 0.42 },   // ≈ 5707 Lv11.8
    { na: 0.0186, nt: 0.0627, np: 0.0186, sub: 1, k: 1, top: 12, k2: 8, see: 0.47 },   // ≈ 5707 Lv12.7
    { na: 0.0154, nt: 0.0522, np: 0.0154, sub: 1, k: 1, top: 12, k2: 9, see: 0.52 },   // ≈ 5707 Lv13.6
    { na: 0.0126, nt: 0.0433, np: 0.0126, sub: 1, k: 1, top: 12, k2: 9, see: 0.57 },   // ≈ 5707 Lv14.6
    { na: 0.0108, nt: 0.036, np: 0.0108, sub: 1, k: 1, top: 12, k2: 9, see: 0.65 },   // ≈ 5707 Lv15.5
  ];
  const LV_MAX = LEVELS.length - 1;
  // the chain shot's extra shake (think): × the level's aim noise, Lv5 up
  const CHAIN_K = [1, 1, 1.58, 1.85, 1.92, 1.99, 2, 2.04, 2.11, 2.18, 2.25, 2.33, 2.4, 2.5, 2.6, 2.7, 2.8, 3.16, 3.56, 4, 4.5];   // (Lv17–20: their plain aim sharpened ×.95–.8 on 2026-12-10 — the chain shot shakes as much as before)
  const CHK_ENV = (typeof process !== 'undefined' && process.env && process.env.CHK) ? +process.env.CHK : 0;
  const chainK = lv => CHK_ENV || CHAIN_K[lv] || 1;
  // the sweep's threat (think): how many of the best flicks are weighed again with it, the shaken tries of each sweeping answer,
  // and its weight (a sweep is the game: near the −900 of an empty side). env SWT: every level's count (0 = off, measuring)
  const SWT_ENV = (typeof process !== 'undefined' && process.env && process.env.SWT != null && process.env.SWT !== '') ? +process.env.SWT : null;
  const SWT_K = 3, SWT_V = 700, SWT_LV = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10];
  if (typeof process !== 'undefined' && process.env && process.env.LVSET) { const o = JSON.parse(process.env.LVSET); for (const k in o) LEVELS[k] = Object.assign({}, LEVELS[k], o[k]); }   // (measuring: '{"7":{"top":1}}')
  // (measuring: SEE="4:1,7:0.4" sets L.see for those levels — e.g. a level as it was before, against the new ones)
  const SEE = (typeof process !== 'undefined' && process.env && process.env.SEE) ? Object.fromEntries(process.env.SEE.split(',').map(x => x.split(':').map(Number))) : null;
  const noisy = (th, L, rnd) => { const o = { s: th.s, t: Math.max(R, Math.min(N - R, th.t + gauss(rnd) * L.nt)), a: th.a + gauss(rnd) * L.na, p: Math.max(0, Math.min(1, th.p + gauss(rnd) * L.np)) }; if (th.k) o.k = th.k; return o; };
  function gauss(rnd) { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  // pick a flick for p on b at a level; left = flicks p has left in hand (this one included).
  // returns { th (what it aims at), shot (what it actually flicks, with its noise), v }
  // the wind's pull on a lone disc: where a flick comes to rest (or how far it gets in TMAX), the ice's friction and the wind
  // (g: the crater's bowl as the thrower reads it; 0 = flat ice)
  function lone(th, ru, wind, g) {
    const [x0, y0] = startOf(th, ru), [dx, dy] = dirOf(th), v0 = speedOf(th.p), K = DECEL * ru.k, h = 1 / 120, M = N / 2;
    let x = x0, y = y0, vx = dx * v0, vy = dy * v0, t = 0;
    while (t < TMAX) { t += h; const sp = Math.hypot(vx, vy), ns = sp - K * h; if (ns <= .01) break; vx *= ns / sp; vy *= ns / sp; if (wind) { vx += wind[0] * ru.k * h; vy += wind[1] * ru.k * h; } if (g && onBoard(x, y)) { vx -= g * (x - M) * h; vy -= g * (y - M) * h; } x += vx * h; y += vy * h; }
    return [x, y];
  }
  // a flick aimed for still air (and flat ice), turned and weighted so that in this wind (on this bowl) it comes to rest where it
  // would have (three secant steps)
  function windAim(th, ru, wind, g) {
    const goal = lone(th, ru, null, 0), m = ru.wall ? 1 + R : R; let a = th.a, pw = Math.max(.02, th.p);
    for (let it = 0; it < 3; it++) {
      const f = (aa, pp) => lone({ s: th.s, t: th.t, a: aa, p: pp, k: th.k }, ru, wind, g), e = f(a, pw), ex = goal[0] - e[0], ey = goal[1] - e[1];
      if (ex * ex + ey * ey < .0025) break;
      const da = .01, dp = .01, ea = f(a + da, pw), ep = f(a, Math.min(1, pw + dp));
      const j11 = (ea[0] - e[0]) / da, j21 = (ea[1] - e[1]) / da, j12 = (ep[0] - e[0]) / dp, j22 = (ep[1] - e[1]) / dp, det = j11 * j22 - j12 * j21;
      if (Math.abs(det) < 1e-9) break;
      a += Math.max(-.4, Math.min(.4, (j22 * ex - j12 * ey) / det)); pw = Math.max(0, Math.min(1, pw + Math.max(-.3, Math.min(.3, (-j21 * ex + j11 * ey) / det))));
      a = Math.max(-ANG_MAX, Math.min(ANG_MAX, a));
    }
    const out = { s: th.s, t: Math.max(m, Math.min(N - m, th.t)), a, p: pw }; if (th.k) out.k = th.k; return out;
  }
  // o (optional, the game's state for this flick): { n: the flicks made, crack, wind, bonus, sp: p's special stones left, frz } — the events' needs
  function think(b, p, lv, seed, left, rules, o) {
    const ru = rulesOf(rules), rnd = rng(seed || (Date.now() & 0xffffffff));
    let L = LEVELS[Math.max(1, Math.min(LV_MAX, lv | 0))];
    o = o || {}; if (o.lvx) L = Object.assign({}, L, o.lvx);   // (measuring: one side's level settings changed — tools/selfplay.js AX)
    const crack = ru.ev === 'crack' ? o.crack || null : null, wind = ru.ev === 'wind' ? o.wind || null : null, frz = ru.ev === 'sp' ? o.frz || null : null, nA = o.n != null ? o.n + 1 : null;
    // (the bonus counts as points; a level's grasp of the wind: the weak levels read it only in part)
    // (2026-12-09 ユーザー「Lv7でもだいぶ強く感じるのは、どこを狙えばどう連鎖するかを計算できてるから。人間はそこまで正確に計算できない」):
    // a level sees the chain — the knocked discs' own flips — only for a share of its candidates (L.see; up to Lv4 never, from
    // Lv13 always); otherwise it plans as a person does, with where its disc lands and what that disc sandwiches
    // (2026-12-10 ユーザー「Lv9から急激に強く…連鎖をしっかり読んでくる。物理挙動なので人間はそこまで正確に読みきれない」): the share of
    // candidates read in full still found every good chain (many candidates, each read exactly by the physics). Now each spot of
    // the chain — a knocked disc that sandwiches something — is noticed on its own with the level's chance (L.see), every time a
    // flick is weighed: a chain of three spots is seen whole only see³ of the time, as a person half-sees where the knocked discs
    // will stop. Only Lv20 reads every chain in full.
    const lvN = Math.max(1, Math.min(LV_MAX, lv | 0));
    koW = o.ko != null ? o.ko : L.ko != null ? L.ko : KO_ENV != null ? KO_ENV : KO_LV[lvN];
    const see = SEE && SEE[lvN] != null ? SEE[lvN] : L.see == null ? 1 : L.see;
    const val = th => {
      const r = simulate(b, p, th, { rules: ru, crack, wind, frz, blind: see <= 0, guard: nA != null && guardOn(ru, nA - 1) });
      let bd = r.board;
      if (see > 0 && see < 1) for (const st of r.steps) if (st.wave >= 1 && rnd() >= see) { if (bd === r.board) bd = r.board.slice(); for (const x of st.flips) bd[x] = 3 - st.c; }
      if (o.bash) { const sw = sweepOf(bd, nA, ru); if (sw) return sw === p ? 1000 : -1000; const [cb, cw] = count(bd), mine = p === 1 ? cb : cw, theirs = p === 1 ? cw : cb; return -2 * theirs + .5 * mine + (r.bonus || 0); }   // (measuring: a player who only knocks the other's discs off — tools/selfplay.js BASH)
      return evaluate(bd, p, (left || STOCK) - 1, ru, nA, r.crack, r.frz) + (r.bonus || 0); };
    const wr = L.wr != null ? L.wr : 1, wRead = wind ? [wind[0] * wr, wind[1] * wr] : null;
    let cands = candidates(b, p, rnd, L.sub, ru, crack, frz);
    const gRead = ru.g ? ru.g * wr : 0;   // (the bowl: read like the wind, the weak levels only in part)
    if (wRead || gRead) cands = cands.map(th => windAim(th, ru, wRead, gRead));
    if (!cands.length) cands = [{ s: 2, t: 4, a: 0, p: .2 }];
    const scored = cands.map(th => { let v = 0; for (let k = 0; k < L.k; k++) v += val(noisy(th, L, rnd)); return { th, v: v / L.k }; });
    scored.sort((u, v) => v.v - u.v);
    let best = scored[0];
    // (topP: the share of flicks on which the level checks its best few again — a person double-checks only sometimes; 2026-12-09
    // the re-check made a cliff between Lv6 and Lv7, 54 → 83 % against Lv4: it now comes in by degrees from Lv6)
    // (2026-12-10 ユーザー「真っ当に遊んでもLv16とかに勝てる」「単に戻すのではなく、戦略性を厚くする方向で」): the hand shakes more on a chain
    // shot (CHAIN_K, below) — the level knows it of itself: its best few that hang on a chain are weighed again with that shake
    // (their first, steadier weighing dropped), so a sure flick beats a chain it would likely miss
    const ckL = o.nochk ? 1 : chainK(lvN), Lc = ckL > 1 ? { na: L.na * ckL, nt: L.nt * ckL, np: L.np * ckL } : L;
    const isChain = th => simulate(b, p, th, { rules: ru, crack, wind, frz, guard: nA != null && guardOn(ru, nA - 1) }).steps.some(st => st.wave >= 1 && st.flips.length);
    const recheck = !!L.top && (L.topP == null || rnd() < L.topP);
    if (recheck || ckL > 1) {
      const pool = scored.slice(0, Math.max(recheck ? L.top : 0, ckL > 1 ? 3 : 0));
      for (const e of pool) {
        if (ckL > 1 && (e.ch = isChain(e.th))) { const kk = Math.max(2, L.k2 || 0); let v = 0; for (let k = 0; k < kk; k++) v += val(noisy(e.th, Lc, rnd)); e.v = v / kk; }
        else if (recheck) { let v = e.v * L.k; for (let k = 0; k < L.k2; k++) v += val(noisy(e.th, L, rnd)); e.v = v / (L.k + L.k2); } }
      pool.sort((u, v) => v.v - u.v); best = pool[0];
    }
    // the sweep's threat (2026-12-10 ユーザー「レベル14、序盤リードを保った上で連鎖以外のタクティクスが強くないので石が少ない状況下に弱い」):
    // when the other side's next flick is judged for the sweep and p is down to a few discs, a board it can be swept from in one
    // flick is nearly lost. The level's best few (L.swt) are weighed again with that threat: the other side's flicks at p's discs
    // and at the cells beside them (to knock them off, to sandwich them), each that sweeps tried with a hand's shake (this level's)
    const SWT = SWT_ENV != null ? SWT_ENV : SWT_LV[lvN] || 0;
    if (SWT && nA != null && nA % 2 === 1 && inEnd(nA + 1, ru) >= SWEEP && !o.bash && !o.noswt) {
      const q = 3 - p, gq = guardOn(ru, nA);
      const threat = th => {
        const r = simulate(b, p, th, { rules: ru, crack, wind, frz, guard: nA != null && guardOn(ru, nA - 1) }), bd = r.board;
        let mine = 0; for (let i = 0; i < 64; i++) if (bd[i] === p) mine++;
        if (!mine || mine > 4) return 0;
        const tg = new Set(); for (let i = 0; i < 64; i++) if (bd[i] === p) { tg.add(i); const x = i & 7, y = i >> 3; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && X < 8 && Y >= 0 && Y < 8 && !bd[Y * 8 + X]) tg.add(Y * 8 + X); } }
        const so = { rules: ru, crack: r.crack, frz: r.frz, guard: gq };
        let worst = 0;
        for (const t of candidates(bd, q, rnd, 1, ru, r.crack, r.frz, false, tg, [0, -1.5, 1.5])) {
          if (sole(simulate(bd, q, t, so).board) !== q) continue;
          let hit = 1; for (let k = 0; k < SWT_K; k++) if (sole(simulate(bd, q, noisy(t, L, rnd), so).board) === q) hit++;
          worst = Math.max(worst, hit / (SWT_K + 1)); if (worst > .95) break;
        }
        return worst; };
      // (down to a few discs already: the safe flicks may lie lower in the list — three times as many weighed again)
      let m0 = 0; for (let i = 0; i < 64; i++) if (b[i] === p) m0++;
      const pool = scored.slice(0, Math.min(16, SWT * (m0 <= 5 ? 3 : 1)));   // (at most 16: the time a phone takes)
      if (pool.indexOf(best) < 0) pool.unshift(best);
      for (const e of pool) { let w = 0; for (let k = 0; k < 2; k++) w += threat(noisy(e.th, L, rnd)); e.sv = e.v - SWT_V * w / 2; }
      pool.sort((u, v) => v.sv - u.sv); best = pool[0];
    }
    if (L.rand && rnd() < L.rand) {   // a flick with no plan: any side, any place, roughly straight in, a middling strength
      const m = ru.wall ? 1 + R : R, th = { s: (rnd() * 4) | 0, t: m + rnd() * (N - 2 * m), a: gauss(rnd) * .25, p: .15 + rnd() * .55 };
      th.a = Math.max(-ANG_MAX, Math.min(ANG_MAX, th.a)); return { th, shot: noisy(th, L, rnd), v: 0 };
    }
    if (L.pick) best = scored[Math.min(scored.length - 1, (rnd() * Math.max(1, Math.round(L.pick * scored.length))) | 0)];
    // special stones (o.sp: p's left): each kind tried on its own share of flicks; one is flicked when it beats the plain flick
    // by more than a margin that shrinks as the flicks run out (the last ones are never kept back: left ≤ o.sp spends them)
    const spL = ru.ev === 'sp' ? o.sp | 0 : 0;
    if (spL > 0) {
      const lf = left || STOCK, thr = lf <= spL ? -1e9 : SP_THR * (lf - spL) / (STOCK / ends(ru));
      let sb = null;
      for (const k of SP_KINDS) {
        let cs = candidates(b, p, rnd, L.sub * (k === 'ghost' ? 1 : SP_SUB), ru, crack, frz, k === 'ghost'); cs.forEach(th => { th.k = k; });
        if (gRead) cs = cs.map(th => windAim(th, ru, null, gRead));
        const sc = cs.map(th => { let v = 0; for (let j = 0; j < L.k; j++) v += val(noisy(th, L, rnd)); return { th, v: v / L.k }; }).sort((u, v) => v.v - u.v);
        // (its best few weighed again, as the plain flick's: one lucky try is no plan)
        const pool = sc.slice(0, 3), kk = Math.max(2, L.k2 || 0);
        for (const e of pool) { let v = e.v * L.k; for (let j = 0; j < kk; j++) v += val(noisy(e.th, L, rnd)); e.v = v / (L.k + kk); }
        pool.sort((u, v) => v.v - u.v); if (pool[0] && (!sb || pool[0].v > sb.v)) sb = pool[0];
      }
      if (sb && sb.v - best.v > thr) best = sb;
    }
    // (2026-12-10 ユーザー「上級以上の連鎖検出がまだ強く感じる」→ 案1「連鎖を当てにする手のときだけ狙いのぶれを大きく（レベルによって調整）」):
    // a flick whose plan turns discs through the chain (its knocked discs settling to sandwich) is a fine shot to make — the
    // hand shakes more on it (CHAIN_K by level), as a person's does on a shot that must land just so
    const ck = ckL;
    if (ck > 1) { const pr = simulate(b, p, best.th, { rules: ru, crack, wind, frz, guard: nA != null && guardOn(ru, nA - 1) });
      if (pr.steps.some(st => st.wave >= 1 && st.flips.length)) return { th: best.th, shot: noisy(best.th, { na: L.na * ck, nt: L.nt * ck, np: L.np * ck }, rnd), v: best.v, chain: true }; }
    return { th: best.th, shot: noisy(best.th, L, rnd), v: best.v };
  }

  /* ---------- a game ---------- */
  // who flicks the n-th flick (from 0): black first, then turn about
  // the order of the flicks (2026-12-09 ユーザー「黒白白黒で」): black, white, white, black, black, white, white, … — pairs taking
  // turns to go first, as the hammer changes hands in curling. With plain alternation white always flicked last, and a flick
  // moves about 17 points (23 near the end) to the one who flicks: black won 38 % (Lv15, 370 games); this order evens it.
  // After an even number of flicks both have flicked as often (the sweep is judged then, sweepOf).
  const who = n => 1 + (((n + 1) >> 1) & 1);
  // two ends (rules.ends 2): 30 flicks an end, the second in the other order (white first and black last)
  function ends(r) { return rulesOf(r).ends === 2 ? 2 : 1; }
  function perEnd(r) { return 2 * STOCK / ends(r); }
  const endOf = (n, r) => Math.min(ends(r) - 1, Math.floor(n / perEnd(r)));
  const whoR = (n, r) => { const P = perEnd(r), e = Math.floor(n / P), c = who(n - e * P); return e % 2 ? 3 - c : c; };
  const turnOf = (n, r) => n < 2 * STOCK ? whoR(n, r) : 0;
  // p's discs left in hand for this end
  const leftOf = (n, p, r) => { const P = perEnd(r), e1 = (Math.floor(Math.min(n, 2 * STOCK - 1) / P) + 1) * P; let k = 0; for (let i = n; i < e1; i++) if (whoR(i, r) === p) k++; return k; };
  // the number of flicks made once p has made its flick that leaves it `left` in hand (in this game's first end)
  const madeAfter = (p, left, r) => { const P = perEnd(r), SE = P / 2; let k = 0; for (let i = 0; i < P; i++) if (whoR(i, r) === p && ++k === SE - left) return i + 1; return P; };
  // replay a list of flicks from the start (seed: the game's, for the blizzard's winds). Returns { board, turn (0 = over), n,
  // hist: [{ th, p, cell, flips, fell, moves, bonus, end (the points of an end just played: [_, black, white]) }], over, left,
  // x: { bonus, bank (the ends played), crack }, wind (the next flick's), end (0 / 1) }
  function fresh(rules, seed) { const ru = rulesOf(rules); return { ru, seed, b: start(), hist: [], x: { bonus: [0, 0, 0], bank: [0, 0, 0], crack: ru.ev === 'crack' ? new Uint8Array(64) : null, sp: ru.ev === 'sp' ? [0, SP_N, SP_N] : null, frz: ru.ev === 'sp' ? new Uint8Array(64) : null } }; }
  // one flick on from a fresh() state (changed in place); false when the game is already over
  function advance(st, th, o) {
    const ru = st.ru, P = perEnd(ru), x = st.x, n = st.hist.length, p = turnOf(n, ru); if (!p || sweepOf(st.b, n, ru)) return false;
    const wind = ru.ev === 'wind' ? windOf(st.seed, n) : null;
    // (a special stone: only while the player has one left; otherwise the flick is an ordinary one)
    if (th && th.k) { if (x.sp && SPK[th.k] && x.sp[p] > 0) x.sp[p]--; else th = { s: th.s, t: th.t, a: th.a, p: th.p }; }
    const r = simulate(st.b, p, th, Object.assign({ rules: ru, crack: x.crack, wind, frz: x.frz, guard: guardOn(ru, n) }, o || {}));
    const h = { th, p, cell: r.cell, flips: r.flips, steps: r.steps, by: r.by, fell: r.fell, moves: r.moves, bonus: r.bonus, knocked: r.knocked, broke: r.broke, wind };
    st.hist.push(h); st.b = r.board; if (r.bonus) x.bonus[p] += r.bonus; if (x.crack) x.crack = r.crack; if (x.frz && r.frz) x.frz = r.frz;
    const m = st.hist.length;
    if (ends(ru) === 2 && m % P === 0 && m < 2 * STOCK && !sweepOf(st.b, m, ru)) {   // the end is over: its points banked, a fresh sheet
      const [bp, wp] = points(st.b, ru); x.bank[1] += bp; x.bank[2] += wp; h.end = [0, bp, wp]; h.endBoard = st.b; st.b = start(); if (x.crack) x.crack = new Uint8Array(64); if (x.frz) x.frz = new Uint8Array(64);
    }
    st.last = r; return true;
  }
  const view = st => { const ru = st.ru, n = st.hist.length, turn = sweepOf(st.b, n, ru) ? 0 : turnOf(n, ru);
    return { board: st.b, turn, n, hist: st.hist, over: !turn, left: [0, leftOf(n, 1, ru), leftOf(n, 2, ru)], x: st.x, wind: turn && ru.ev === 'wind' ? windOf(st.seed, n) : null, end: endOf(Math.min(n, 2 * STOCK - 1), ru) }; };
  function replay(list, rules, seed) { const st = fresh(rules, seed); for (const th of list) if (!advance(st, th)) break; return view(st); }
  const sqName = sq => sq < 0 ? '—' : 'abcdefgh'[sq & 7] + ((sq >> 3) + 1);
  const ICE = { guardOn, GUARD_N, fresh, advance, view, ICES, ICE_OF, EVS, SPK, SP_KINDS, SP_N, SP_FRZ, ZONE_P, zoneOf, zones, rulesOf, sole, sweepOf, pendingOf, SWEEP, STOCK, ends, perEnd, endOf, windOf, windLv, W_MAX, CRACK, HOLE_R, DT_BONUS, dtBonus, KOMI, HEAVY, MASS, setRules, rules: () => RU, komiOf, points, HOUSE, HOUSE_PRO, houseOf, HOLE, score, DIM, N, R, start, flipsAt, count, startOf, dirOf, speedOf, powerOf, glideOf, simulate, evaluate, think, LEVELS, LV_MAX, replay, turnOf, leftOf, sqName, cellX: cx, cellY: cy, rng, onBoard };
  if (typeof module !== 'undefined') module.exports = ICE; else root.ICE = ICE;
})(typeof self !== 'undefined' ? self : this);

/* =====================================================================
   OLBoard — online play of the board games on the portal's 3D table, in the full game's own online (2026-12-09 ユーザー
   「フル機能はフル機能でレート戦が行えて、3Dと互換性がある、3D版がある場合は3Dで」).
   · The 3D table speaks the full game's protocol: it loads <game>/firebase-config.js, shared/onlinesec.js and <game>/online.js
     — the very files of the 2D / full page — so a player on the 3D table and a player on the full game meet in the same lobby,
     play the same game record and keep one online rating (the same Firebase project, node, uid and players/<uid>).
   · The lobby is atlas/online3d.js's (Online3D.open with this backend: OLBoard.net(game)); a matched game is handed to the
     game's 3D adapter as ctx.online (board: true): m.side (1 = the record's b, the first player), m.moves() (the engine's moves
     of the record), m.next(n) → the n-th move once it is there (null: the game ended off the board), m.send(n, move) → the
     record (the online.js transaction checks it and the clock), m.clocks(), m.result(), m.finish() (the rating), m.resign().
   · Firebase: online.js uses the default app. A page holds one default app, so a game of another Firebase project than the one
     already opened reloads the portal straight into this game's lobby (?olgo=<game>#games/<game>).
   · ?mock=1: online.js's own in-browser database (localStorage, shared between tabs) — the 2D page with ?mock=1 in another tab
     is the opponent.
   ===================================================================== */
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search), MOCK = Q.has('mock');
  const SEC = '../shared/onlinesec.js?v=2l14as1sh1m';
  // per game: the online module's global, its files (as the game's index.html loads them), the variants (record v) with the
  // clock of each (online.js TC, ms), the default, and the table's board size / 種目 code for each variant (the adapter's size)
  const T = (main, inc) => ({ main, inc });
  const G = {
    amazons: { mod: 'CheckersOnline', pre: ['../board/amazons/engine.js?v=19'], cfg: 'firebase-config.js?v=1', js: 'online.js?v=1', V: ['std'], tc: { std: T(600000, 5000) } },
    konane: { mod: 'CheckersOnline', pre: ['../board/konane/engine.js?v=10-v3nn'], cfg: 'firebase-config.js?v=2', js: 'online.js?v=1pfas1tqsh1', V: ['s8', 's6'], tc: { s8: T(300000, 5000), s6: T(180000, 3000) }, size: { s8: 8, s6: 6 } },
    ugolki: { mod: 'CheckersOnline', pre: ['../board/ugolki/engine.js?v=13-v3nn-b3'], cfg: 'firebase-config.js?v=2sh1', js: 'online.js?v=stale2pfas1tqsh1', V: ['c33', 'c34', 'c44', 'diag'], tc: { c33: T(300000, 5000), c34: T(300000, 5000), c44: T(420000, 5000), diag: T(300000, 5000) }, size: { c33: 1, c34: 2, c44: 3, diag: 4 } },
    agon: { mod: 'CheckersOnline', pre: ['../board/agon/engine.js?v=12-nn2-bk1'], cfg: 'firebase-config.js?v=3sh1', js: 'online.js?v=stale2pfas1tqsh1', V: ['std', 'place'], tc: { std: T(420000, 5000), place: T(480000, 5000) }, size: { std: 1, place: 2 } },
    latrunculi: { mod: 'CheckersOnline', pre: ['../board/latrunculi/engine.js?v=12'], cfg: 'firebase-config.js?v=2', js: 'online.js?v=3', V: ['seneca', 'piso', 'quintana'], tc: { seneca: T(480000, 5000), piso: T(480000, 5000), quintana: T(420000, 5000) }, size: { seneca: 1, piso: 2, quintana: 3 } },
    foxgeese: { mod: 'CheckersOnline', pre: ['../board/foxgeese/engine.js?v=13'], cfg: 'firebase-config.js?v=2', js: 'online.js?v=4', V: ['g15', 'g17', 'g13', 'g13n'], tc: { g15: T(300000, 5000), g17: T(300000, 5000), g13: T(300000, 5000), g13n: T(300000, 5000) }, size: { g15: 15, g17: 17, g13: 13, g13n: 113 } },
    checkers: { mod: 'CheckersOnline', pre: ['../board/checkers/engine.js?v=rb4-pro1-n43-mt1-sv2-zf1-eg6tm'], cfg: 'firebase-config.js?v=ac1', js: 'online.js?v=stale2pfas1tqsh1', V: ['english'], tc: { english: T(300000, 5000) } },
    breakthrough: { mod: 'CheckersOnline', pre: ['../board/breakthrough/engine.js?v=2'], cfg: 'firebase-config.js?v=1', js: 'online.js?v=1', V: ['s8', 's7', 's6'], tc: { s8: T(300000, 5000), s7: T(240000, 4000), s6: T(180000, 3000) }, size: { s8: 8, s7: 7, s6: 6 } },
    uttt: { mod: 'CheckersOnline', pre: ['../board/uttt/engine.js?v=2'], cfg: 'firebase-config.js?v=2', js: 'online.js?v=2ut', V: ['std'], tc: { std: T(300000, 3000) } },
    fanorona: { mod: 'FanoronaOnline', pre: ['../board/fanorona/engine.js?v=fb5s-pro1-mt1-aq4m'], cfg: 'firebase-config.js?v=fa2sh1', js: 'online.js?v=fb3pfas1tqsh1', V: ['sivy', 'dimy', 'telo'], tc: { sivy: T(480000, 5000), dimy: T(240000, 3000), telo: T(120000, 2000) }, size: { sivy: 1, dimy: 2, telo: 3 } },
    xiangqi: { mod: 'XiangqiOnline', pre: ['../board/xiangqi/engine.js?v=20261114w-zf1'], cfg: 'firebase-config.js?v=3sh1', js: 'online.js?v=stale2pfas1tqsh1', V: ['standard'], tc: { standard: T(600000, 5000) } },
    janggi: { mod: 'JanggiOnline', pre: ['../board/janggi/engine.js?v=8', '../shared/olroom.js?v=1'], cfg: 'firebase-config.js?v=2sh1', js: 'online.js?v=2ro', repG: true, V: ['standard'], tc: { standard: T(600000, 5000) } },
    tafl: { mod: 'TaflOnline', pre: ['../board/tafl/engine.js?v=nn2sr-lv25-zf1'], cfg: 'firebase-config.js?v=3', js: 'online.js?v=stale2twpfas1tqsh1', V: ['copenhagen', 'fetlar', 'tawlbwrdd', 'tablut', 'brandubh', 'ardri'], tc: { copenhagen: T(600000, 5000), fetlar: T(600000, 5000), tawlbwrdd: T(600000, 5000), tablut: T(420000, 4000), brandubh: T(300000, 3000), ardri: T(300000, 3000) }, size: { copenhagen: 11, fetlar: 111, tawlbwrdd: 112, tablut: 9, brandubh: 7, ardri: 71 } },
    hex: { mod: 'HexOnline', pre: ['../board/hex/engine.js?v=4-pro1-mt1', '../shared/olroom.js?v=1'], cfg: 'firebase-config.js?v=2sh1', js: 'online.js?v=stale2pfas1tqsh1ro1', repG: true, V: ['s11', 's9', 's13'], tc: { s9: T(180000, 3000), s11: T(300000, 5000), s13: T(420000, 5000) }, size: { s11: 11, s9: 9, s13: 13 } },
    connect4: { mod: 'C4Online', pre: [], cfg: 'firebase-config.js?v=ac1sh1', js: 'online.js?v=stale2pfas1tqsh1', V: ['std'], tc: { std: T(120000, 3000) } },
    go: { mod: 'GoOnline', pre: ['../board/go/rules.js?v=2', '../shared/olroom.js?v=1'], cfg: 'firebase-config.js?v=2sh1', js: 'online.js?v=stale2pfas1tqsh1ro1', rp: true, V: ['9', '13', '19'], tc: { 9: T(300000, 5000), 13: T(600000, 10000), 19: T(1200000, 15000) }, size: { 9: 9, 13: 13, 19: 19 } },
    dots: { mod: 'DotsOnline', pre: ['../board/dots/engine.js?v=20261115p'], cfg: 'firebase-config.js?v=ac1sh1', js: 'online.js?v=stale2pfas1tqsh1', shim: 'n', V: ['4', '3', '5'], tc: { 3: T(60000, 3000), 4: T(120000, 3000), 5: T(180000, 3000) }, size: { 3: 3, 4: 4, 5: 5 } },
    mancala: { mod: 'MancalaOnline', pre: ['../board/mancala/engine.js?v=20261114p1'], cfg: 'firebase-config.js?v=ac2sh1', js: 'online.js?v=stale2pfas1tqsh1', dly: 5000, V: ['kalah4', 'kalah6', 'basic4', 'basic6', 'easy4', 'easy6', 'sunka4', 'sunka6'], tc: { kalah4: T(180000, 0), kalah6: T(300000, 0), basic4: T(180000, 0), basic6: T(300000, 0), easy4: T(180000, 0), easy6: T(300000, 0), sunka4: T(180000, 0), sunka6: T(300000, 0) }, size: { kalah4: 304, kalah6: 306, basic4: 204, basic6: 206, easy4: 104, easy6: 106, sunka4: 404, sunka6: 406 } },
    // the older family (window.Online): moves as text tokens (USI / UCI / squares), the variant = the clock (tc), byoyomi,
    // the board's end reported by the players (markOver). first: the record's side that moves first; win: how the record says the winner
    shogi: { mod: 'Online', fam: 'B', tok: ' ', first: 'b', win: 'c01', pre: [], cfg: 'firebase-config.js?v=ac1', js: 'online.js?v=stale2fisoas1rtftqsh1ro1', V: ['fast', 'long', 'blitz'], tc: { fast: { main: 300000, byo: 30000 }, long: { main: 600000, byo: 30000 }, blitz: { main: 0, byo: 30000 } } },
    chess: { mod: 'Online', fam: 'B', tok: ' ', first: 'w', win: 'p12', pre: [], cfg: 'firebase-config.js?v=ac1sh1', js: 'online.js?v=stale1od1pfas1tqsh1', V: ['blitz', 'rapid', 'classical'], tc: { blitz: T(180000, 2000), rapid: T(600000, 5000), classical: T(900000, 10000) } },
    reversi: { mod: 'Online', fam: 'B', tok: 2, first: 'b', win: 'none', pre: [], cfg: 'firebase-config.js?v=ac1', js: 'online.js?v=stale2fisas1tqsh1', V: ['fast', 'long', 'blitz'], tc: { fast: { main: 300000, byo: 30000 }, long: { main: 600000, byo: 30000 }, blitz: { main: 0, byo: 30000 } } },
    gomoku: { mod: 'Online', fam: 'B', tok: ' ', first: 'w', win: 'p12', pre: [], cfg: 'firebase-config.js?v=ac1sh1', js: 'online.js?v=stale2pfas1tqsh1ru1', V: ['blitz', 'rapid', 'classical'], tc: { blitz: T(180000, 2000), rapid: T(600000, 5000), classical: T(900000, 10000) } },
    // dice games with commit–reveal dice (ur, senet, patolli): the record is tokens (c commit · r reveal · m reveal + move); each roll
    // comes from both players' hash chains (m.dice), the commits / reveals the record waits for from me are written here at once.
    // One clock: every action has 30 s (online.js DELAY), shown as byoyomi
    // backgammon (its own record: BG.encodeGame actions, the dice chains in ch / kb / kw, the format in f): the single rated game
    // without the cube (g1) — the matches with the cube are played in the full game. 12 s free per action (dly), then the reserve
    backgammon: { mod: 'BgOnline', fam: 'E', repG: true, pre: ['../board/backgammon/bg.js?v=20261115p'], cfg: 'firebase-config.js?v=ac1', js: 'online.js?v=stale2pfas1tqsh1ri1', dly: 12000, V: ['g1'], tc: { g1: T(180000, 0) } },
    ur: { mod: 'UrOnline', fam: 'D', pre: ['../board/ur/engine.js?v=6'], cfg: 'firebase-config.js?v=1sh1', js: 'online.js?v=1pfas1tqsh1', V: ['finkel', 'blitz', 'masters'], tc: { finkel: { main: 0, byo: 30000 }, blitz: { main: 0, byo: 30000 }, masters: { main: 0, byo: 30000 } }, size: { finkel: 1, blitz: 2, masters: 3 } },
    // ludo / pachisi (two players): the same commit–reveal record; a move is its index in LudoEngine.legalMoves, + 'a' (thrown for an
    // idle player after 10 s) / 'p' (the penalty move after 10 s more — penaltyPick); three penalties in a row lose (why 'idle')
    ludo: { mod: 'LudoOnline', fam: 'D', pre: ['../board/ludo/engine.js?v=4'], cfg: 'firebase-config.js?v=1', js: 'online.js?v=2', V: ['ludo', 'pachisi'], tc: { ludo: { main: 0, byo: 30000 }, pachisi: { main: 0, byo: 30000 } }, size: { ludo: 2, pachisi: 12 } },
    senet: { mod: 'SenetOnline', fam: 'D', pre: ['../board/senet/engine.js?v=7'], cfg: 'firebase-config.js?v=2sh1', js: 'online.js?v=1pfas1tqsh1', V: ['std', 'long'], tc: { std: { main: 0, byo: 30000 }, long: { main: 0, byo: 30000 } }, size: { std: 1, long: 2 } },
    patolli: { mod: 'PatolliOnline', fam: 'D', repG: true, pre: ['../board/patolli/engine.js?v=2', '../shared/olroom.js?v=1'], cfg: 'firebase-config.js?v=1', js: 'online.js?v=3ro', V: ['bell', 'popular'], tc: { bell: { main: 0, byo: 30000 }, popular: { main: 0, byo: 30000 } }, size: { bell: 1, popular: 2 } },
    morris: { mod: 'MorrisOnline', pre: ['../board/morris/engine.js?v=20261114eg-zf1'], cfg: 'firebase-config.js?v=ac1', js: 'online.js?v=stale2pfas1tqsh1', V: ['nine', 'twelve', 'six'], tc: { nine: T(300000, 5000), twelve: T(360000, 5000), six: T(180000, 3000) }, size: { nine: 9, twelve: 12, six: 6 } },
  };
  Object.keys(G).forEach(id => { const g = G[id]; g.def = g.def || g.V[0]; });
  const has = id => !!G[id];

  function loadScript(src) { const C = window.__fbScripts = window.__fbScripts || {}; return C[src] || (C[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete C[src]; rej(new Error('load ' + src)); }; document.head.appendChild(s); })); }
  const FK = ['FIREBASE_ROOT', 'FIREBASE_CONFIG', 'FIREBASE_APPCHECK_SITE_KEY', 'FIREBASE_CONFIG_PREV', 'FIREBASE_APPCHECK_SITE_KEY_PREV', 'FIREBASE_ROOT_PREV', 'OL_DB_PREFIX', 'OL_VARIANTS'];
  const CFG = {}, MODS = {};
  const put = c => FK.forEach(k => { if (c[k] === undefined) delete window[k]; else window[k] = c[k]; });
  // the game's settings, read from its firebase-config.js (the globals it sets, kept per game — several games share the page)
  async function config(id) {
    if (CFG[id]) return CFG[id];
    FK.forEach(k => { delete window[k]; });
    await loadScript('../' + (window.GameDir ? GameDir(id) : id) + '/' + G[id].cfg);
    const c = {}; FK.forEach(k => { if (window[k] !== undefined) c[k] = window[k]; });
    return CFG[id] = c;
  }
  // the game's online module: its globals set first (online.js reads FIREBASE_CONFIG when it runs)
  async function module(id) {
    if (MODS[id]) return MODS[id];
    const S = G[id], c = await config(id);
    await loadScript(SEC);
    for (const f of S.pre || []) await loadScript(f);
    put(c);
    const prev = window[S.mod];
    delete window[S.mod];
    await loadScript('../' + (window.GameDir ? GameDir(id) : id) + '/' + S.js);
    const M = window[S.mod];
    if (prev !== undefined) window[S.mod] = prev; else delete window[S.mod];
    if (!M) throw new Error('module ' + id);
    return MODS[id] = S.fam === 'B' ? SHIM.tc(M, S) : S.fam === 'D' ? SHIM.d(M) : S.fam === 'E' ? SHIM.bg(M, S) : S.shim ? SHIM[S.shim](M) : M;
  }
  // an older online.js (dots): the board size n instead of the variant v, replay(n, s) → { edges, turn 0 / 1, scores } — seen here
  // through the same calls as the others (v = String(n), moves = the edges, turn 1 / 2)
  const SHIM = {
    // window.Online (shogi, chess, reversi, gomoku): the clock id tc plays the part of v; sides by S.first
    tc(M, S) {
      const V = x => (x && x.tc != null ? Object.assign({}, x, { v: x.tc, sv: x.v || '' }) : x), F = S.first, X = F === 'b' ? 'w' : 'b';
      const W = Object.create(M);
      Object.assign(W, {
        tcOf: g => (M.TC && g && M.TC[g.tc]) || S.tc[S.def],
        sideNo: (g, u) => (g[F] === u ? 1 : g[X] === u ? 2 : 0),
        // 1 = the first player, 2 = the second, 0 = a draw, undefined = ended on the board without a winner in the record (reversi: the board says)
        winnerOf(g) {
          if (!g || g.status === 'play') return null;
          if (g.status === 'resign' || g.status === 'timeout' || g.status === 'abandon') return g.draw ? 0 : g.loser === g[F] ? 2 : 1;
          if (g.status === 'draw') return 0;
          if (typeof g.win !== 'number') return undefined;
          return S.win === 'c01' ? (g.win < 0 ? 0 : g.win + 1) : g.win;
        },
        enterLobby: o => M.enterLobby(Object.assign({}, o, { tc: o.v, v: '' })),
        createRoom: o => M.createRoom(Object.assign({}, o, { tc: o.v, v: '' })),
        watchRooms: cb => M.watchRooms(L => cb((L || []).map(V))),
        onRoom: f => M.onRoom((ev, r, x) => f(ev, V(r), x)),
        watchGame: (gid, cb) => M.watchGame(gid, g => cb(V(g))),
        getGame: gid => M.getGame(gid).then(V),
        replay(v, s) { const L = S.tok === 2 ? String(s || '').match(/../g) || [] : String(s || '').split(' ').filter(Boolean); return { ok: true, moves: L, turn: (L.length & 1) + 1, over: false }; },
      });
      Object.defineProperty(W, 'room', { get: () => V(M.room) });
      return W;
    },
    // fam D (dice, commit–reveal): the record's plies are the moves ({ s 0 / 1, d dice, n, m {from, to} | null }), the side to
    // write next is the turn (also for a commit / reveal); R: the module's own replay
    d(M) {
      const W = Object.create(M);
      W.replay = (x, s) => { const R = M.replay(x, s); return { ok: R.ok, moves: R.plies || [], turn: R.over || R.actor < 0 ? 0 : R.actor + 1, over: R.over, win: R.win, R }; };
      return W;
    },
    // backgammon: the record's format f plays the part of v, sides 0 / 1 → 1 / 2; the actions are the moves; the side whose clock
    // runs is the turn. A room with the cube (or another format) is played in the full game
    bg(M, S) {
      const V = x => (x && x.f != null && x.v == null ? Object.assign({}, x, { v: x.f }) : x);
      const W = Object.create(M);
      Object.assign(W, {
        replay(g, s) { const R = M.replay(Object.assign({}, g, { moves: s })); return { ok: R.ok, moves: R.actions || [], turn: R.phase === 'over' || R.actor < 0 ? 0 : R.actor + 1, over: R.phase === 'over', R }; },
        tcOf: g => S.tc[g && S.tc[g.f] ? g.f : S.def],
        sideNo: (g, u) => M.sideNo(g, u) + 1,
        winnerOf: g => { const w = M.winnerOf(g); return w === null || w === undefined ? w : w + 1; },
        createRoom: o => M.createRoom(Object.assign({}, o, { cube: false })),
        // a room with the cube or a match (its code typed here): played in the full game — said so instead of a game this table can not play
        joinRoom: async code => { const i = M.roomInfo ? await M.roomInfo(code) : null; if (i && (!S.V.includes(i.v) || i.cube)) { const e = new Error('full-game room'); e.fullRoom = true; throw e; } return M.joinRoom(code); },
        watchRooms: cb => M.watchRooms(L => cb((L || []).map(V).filter(r => S.V.includes(r.v) && !r.cube))),
        onRoom: f => M.onRoom((ev, r, x) => f(ev, V(r), x)),
        watchGame: (gid, cb) => M.watchGame(gid, g => cb(V(g))),
        getGame: gid => M.getGame(gid).then(V),
      });
      Object.defineProperty(W, 'room', { get: () => V(M.room) });
      return W;
    },
    n(M) {
      const V = x => (x && x.n != null && x.v == null ? Object.assign({}, x, { v: String(x.n) }) : x);
      const W = Object.create(M);
      Object.assign(W, {
        replay(v, s) { const r = M.replay(+v, s); return { ok: r.ok, moves: r.edges, turn: r.turn + 1, over: r.over, win: r.over && M.winOf ? M.winOf(r.scores) : undefined, scores: r.scores }; },
        tcOf: g => M.tcOf(g),
        sideNo: (g, u) => (g.b === u ? 1 : g.w === u ? 2 : 0),
        winnerOf: g => (!g || g.status === 'play' ? null : g.status === 'resign' || g.status === 'timeout' || g.status === 'abandon' ? (g.loser === g.b ? 2 : 1) : typeof g.win === 'number' ? g.win : 0),
        enterLobby: o => M.enterLobby(Object.assign({}, o, { n: +o.v })),
        createRoom: o => M.createRoom(Object.assign({}, o, { n: +o.v })),
        watchRooms: cb => M.watchRooms(L => cb((L || []).map(V))),
        onRoom: f => M.onRoom((ev, r, x) => f(ev, V(r), x)),
        watchGame: (gid, cb) => M.watchGame(gid, g => cb(V(g))),
        getGame: gid => M.getGame(gid).then(V),
      });
      Object.defineProperty(W, 'room', { get: () => V(M.room) });
      return W;
    },
  };
  // the default Firebase app is another project's (a game opened before in this page): open this game's lobby after a reload
  function needReload(c) {
    if (MOCK || !window.firebase || !firebase.apps) return false;
    const d = firebase.apps.find(a => a.name === '[DEFAULT]'); if (!d) return false;
    const pid = d.options && d.options.projectId, cfgs = [c.FIREBASE_CONFIG, c.FIREBASE_CONFIG_PREV].filter(Boolean);
    return !cfgs.some(x => x.projectId === pid);
  }
  function reloadInto(id) {
    const q = new URLSearchParams(location.search); q.delete('room'); q.set('olgo', id);
    location.replace(location.pathname + '?' + q.toString() + '#games/' + id);
  }

  // ---------------------------------------------------------------- the backend for the lobby (Online3D.open)
  const NETS = {};
  const portalName = () => { try { const n = window.Atlas && Atlas.load && Atlas.load().name; return String(n || '').replace(/[\u0000-\u001f\u007f<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); } catch (e) { return ''; } };
  function net(id) {
    if (NETS[id]) return NETS[id];
    const S = G[id];
    let M = null, ready = null;
    const roomFs = new Set();   // (the lobby listens before the module is there: passed on once it is)
    const cacheRt = () => { try { const p = M && M.profile; if (!MOCK && p && typeof p.rating === 'number') localStorage.setItem(id + '-online-rt', JSON.stringify({ r: p.rating, n: p.games || 0 })); } catch (e) {} };
    async function init() {
      if (ready) return ready;
      ready = (async () => {
        const c = await config(id);
        if (!MOCK && !c.FIREBASE_CONFIG) throw new Error('not-configured');
        if (needReload(c)) { reloadInto(id); await new Promise(() => {}); }
        if (!M) { M = await module(id); M.onRoom((ev, r, x) => roomFs.forEach(f => { try { f(ev, r, x); } catch (e) { console.warn(e); } })); }
        put(c); window.__fbRehomed = undefined;   // (shared/onlinesec.js rehome(): asked per game)
        const r = await M.init();
        const pn = portalName(); if (pn && M.profile && M.profile.name !== pn) { try { await M.setName(pn); } catch (e) {} }
        cacheRt();
        return r;
      })();
      ready.catch(() => { ready = null; });
      return ready;
    }
    const LIVE = 'atlas-olb-live:' + id;
    const live = { get: () => { try { return M && M.uid ? localStorage.getItem(LIVE + ':' + M.uid) || null : null; } catch (e) { return null; } }, set: gid => { try { if (!M || !M.uid) return; if (gid) localStorage.setItem(LIVE + ':' + M.uid, gid); else localStorage.removeItem(LIVE + ':' + M.uid); } catch (e) {} } };
    const plain = r => !r || (!r.o && !r.sv);   // (a room with its own rules (o, shared/olroom.js): played in the full game only)
    const N = {
      game: id, board: true, mock: MOCK, DELAY: 0, GRACE: 3000, FREE: 0, perMove: false, V: S.V, def: S.def,
      clock: v => { const c = S.tc[v]; return c ? [c.main, c.inc || 0] : null; },
      get configured() { return true; }, get uid() { return M && M.uid; }, get profile() { return M && M.profile; }, get ready() { return !!(M && M.ready); },
      get room() { return M && M.ready ? M.room : null; }, get secure() { return !!(M && M.secure); }, get mod() { return M; },
      now: () => (M ? M.now() : Date.now()), init, live,
      // the card's probe (Online3D.probe): never the reload — another game's database already open in this page is not a reason to
      // leave the card (2026-12-09 ユーザー「スマホ→左右に盤を切り替えると読み込みが入ってオンライン待ち画面になる」); the lobby reloads
      probe: async () => { const c = await config(id); if (!MOCK && !c.FIREBASE_CONFIG) throw new Error('not-configured'); if (needReload(c)) return true; return init(); },
      setName: async n => { const r = await M.setName(n); cacheRt(); return r; },
      cleanName: n => M.cleanName(n),
      enterLobby: o => M.enterLobby(o), leaveLobby: () => M.leaveLobby(), leave: k => M.leave(k),
      createRoom: o => M.createRoom({ onMatched: o.onMatched, onExpired: o.onExpired, priv: o.priv, v: o.v }),
      closeRoom: w => M.closeRoom(w), extendRoom: () => M.extendRoom(), onRoom: f => { roomFs.add(f); return () => roomFs.delete(f); },
      joinRoom: code => M.joinRoom(code),
      watchRooms: cb => M.watchRooms(list => cb(list.filter(plain))),
      getGame: gid => M.getGame(gid), sideNo: (g, u) => M.sideNo(g, u), winnerOf: g => M.winnerOf(g),
      history: () => (M.history ? M.history() : []), topPlayers: n => M.topPlayers(n),
      // (the full games have no avatars: the defaults everywhere, never read)
      avKnown: () => null, avatarOf: () => Promise.resolve(null), pubProfile: () => {},
      match: (gid, g) => match(N, gid, g), cacheRt,
    };
    return NETS[id] = N;
  }

  // ---------------------------------------------------------------- one game on the table
  function match(N, gid, g0) {
    const M = N.mod, uid = M.uid, S = G[N.game];
    let g = g0, stopped = false, claimT = 0, lastClaim = 0, marked = '', own, bw;   // bw: the board's own winner (fam B: reported by the table)
    const F = S.first || 'b', X = F === 'b' ? 'w' : 'b', FB = S.fam === 'B', FD = S.fam === 'D', FE = S.fam === 'E';
    let autoBusy = false, autoAt = 0;   // F: the record's side that moves first (chess: w)
    const me = g0[F] === uid ? 0 : 1, opp = me === 0 ? g0[X] : g0[F];
    const fns = new Set(), waits = new Set();
    const rep = () => { if (FB) { const r = M.replay(g.v, g.moves); if (m.tm) r.turn = m.tm; return r; } try { return S.rp ? M.rp(g) : S.repG ? M.replay(g, g.moves || '') : M.replay(g.v, g.moves || ''); } catch (e) { console.warn(e); return { ok: false, moves: [], turn: 0, over: false }; } };
    const tcOf = () => !FD && M.tcOf ? M.tcOf(g) : S.tc[g.v] || S.tc[S.def];   // (fam D: online.js's TC has no main time — its per-action DELAY is shown as byoyomi)
    const sideKey = n => n === 1 ? F : X;
    const mainOf = k => { const v = g['m' + k]; return typeof v === 'number' ? Math.max(0, v) : tcOf().main; };
    const m = {
      board: true, gid, me, side: me + 1, net: N, get g() { return g; }, v: g0.v,
      names: [g0[F + 'n'] || '?', g0[X + 'n'] || '?'], ratings: [g0[F + 'r'], g0[X + 'r']], rated: !!g0.rated,
      tm: 0,   // (fam B with passes the record does not hold — reversi: the table says whose turn it is, 1 / 2)
      moves() { const r = rep(); return r.ok || r.moves ? r.moves.slice() : []; },
      get n() { return m.moves().length; },
      toMove() { if (!g || g.status !== 'play') return -1; const r = rep(); return r.over ? -1 : r.turn - 1; },
      // each side's time as it stands now: [b, w] in ms (the side to move: less what it has used since the last move)
      clocks() {
        if (!g) return [0, 0];
        const r = [F, X].map(mainOf), tm = m.toMove(), byo = tcOf().byo || 0;
        if (tm >= 0) { const left = r[tm] - Math.max(0, M.now() - (g.t || 0) - (S.dly || 0)); r[tm] = left > 0 || !byo ? Math.max(0, left) : Math.max(0, byo + left); }   // (dly: the free seconds of every move, mancala; byo: then the byoyomi)
        r.forEach((x, i) => { if (i !== tm && !x && byo) r[i] = byo; });
        if (g.status === 'timeout') r[g.loser === g[F] ? 0 : 1] = 0;
        return r;
      },
      // the move with index n, once the record has it; null when the game ended first (resign, time, abandonment) or stopped
      next(n) {
        return new Promise(res => {
          const chk = () => {
            if (stopped) { res(null); return true; }
            const L = m.moves(); if (L.length > n) { res(L[n]); return true; }
            if (g.status !== 'play') { res(null); return true; }
            return false;
          };
          if (!chk()) waits.add(chk);
        });
      },
      // fam D: the dice of my roll k (the k-th ply of the record) once both chains give them: { d, n }; null when the game ended first
      dice(k) {
        return new Promise(res => {
          const chk = () => {
            if (stopped || !g || g.status !== 'play') { res(null); return true; }
            const R = rep().R;
            if (FE) { if (R && R.ok && R.phase === 'move' && R.actions.length === k) { res({ d: R.dice.slice(), mover: R.mover, first: R.st.nRolls === 0 }); return true; } return false; }   // (backgammon: either side's roll, once both reveals are in)
            if (R && R.ok && !R.over && R.need === 'm' && R.actor === me && R.plies.length === k) { const d = M.myDice(g, gid); if (d) { res(d); return true; } }
            return false;
          };
          if (!chk()) waits.add(chk);
        });
      },
      // fam E (backgammon): my roll — my reveal is written (the record waits for it from me); the dice come with m.dice(k)
      roll(k) {
        const go = () => { if (stopped || !g || g.status !== 'play') return; const R = rep().R; if (!R || !R.ok || R.phase !== 'roll' || R.mover !== me || R.actions.length !== k) return;
          M.reveal(gid).then(r => { if (!r || !r.committed) setTimeout(go, 1500); }).catch(e => { console.warn(e); setTimeout(go, 1500); }); };
        go();
      },
      penaltyPick: ms => (M.penaltyPick ? M.penaltyPick(g, gid, ms) : -1),   // (ludo: the move played for an idle player, from its own reveal)
      async send(n, mv, flag) {
        if (FE) {   // (mv: the action's token, "<dice><moves>")
          try { const ok = await M.act(gid, n, mv); if (!ok) setTimeout(resync, 400); return ok; }
          catch (e) { console.warn(e); setTimeout(resync, 1500); return false; }
        }
        if (FD) {   // (mv: the moved piece's from, null = no move)
          const R = rep().R; if (!R || !R.ok || R.over || R.need !== 'm' || R.actor !== me || R.plies.length !== n) return false;
          try { const ok = await M.act(gid, R.n, mv, flag); if (!ok) setTimeout(resync, 400); return ok; }
          catch (e) { console.warn(e); setTimeout(resync, 1500); return false; }
        }
        try { const ok = await M.sendMove(gid, n, mv); if (!ok) setTimeout(resync, 400); return ok; }
        catch (e) { console.warn(e); setTimeout(resync, 1500); return false; }
      },
      resign: () => M.resign(gid).catch(e => console.warn(e)),
      // go: both passed — my own count settles the record (status 'over', why 'score'); the rating uses my count (secure: both must agree)
      settle(diff, dead) { if (!M.settleScore || !g || g.status !== 'play') return; own = diff === 0 ? .5 : (diff > 0) === (me === 0) ? 1 : 0; M.settleScore(gid, m.moves().length, diff, M.encList ? M.encList(dead) : '').catch(e => console.warn(e)); },
      on(f) { fns.add(f); return () => fns.delete(f); },
      onResync: null,
      winner: () => win(),
      // fam B: the table's board ended the game (w: 1 first player, 2 second, 0 draw; why: the game's own reason) — the record is marked over
      over(w, why) {
        if (!FB || !g) return;
        bw = w; own = w === 0 ? .5 : w === me + 1 ? 1 : 0;   // (also when the other player marked the record first: reversi's record has no winner)
        if (g.status !== 'play') return;
        const n = m.moves().length;
        (S.win === 'none' ? M.markOver(gid) : M.markOver(gid, S.win === 'c01' ? (w === 0 ? -1 : w - 1) : w, why || 'board', n)).catch(e => console.warn(e));
      },
      // my result: { s (1 / 0.5 / 0), why: the board's reason | 'resign' | 'timeout' | 'abandon', mine: the loser was me }
      result() { const w = win(); if (w === null || w === undefined) return null; return { s: w === 0 ? .5 : w === me + 1 ? 1 : 0, why: g.status === 'over' ? g.why || g.reason || 'board' : g.status, mine: g.loser === uid }; },
      async finish() {
        N.live.set(null);
        const r = m.result();
        try { const x = await M.applyResult(gid, g, own !== undefined && g.status === 'over' ? own : r ? r.s : 0); N.cacheRt(); return x; }
        catch (e) { console.warn(e); return { rated: false, note: 'pending' }; }
        finally { if (M.setPresence) M.setPresence('idle').catch(() => {}); }
      },
      stop() { stopped = true; clearInterval(claimT); off(); waits.forEach(f => f()); waits.clear(); },
    };
    // fam D: the commit / reveal the record waits for from me goes out at once (it needs no decision)
    function auto() {
      if (FE) return autoE();
      if (!FD || stopped || autoBusy || !g || g.status !== 'play' || Date.now() < autoAt) return;
      const R = rep().R; if (!R || !R.ok || R.over || R.actor !== me || (R.need !== 'c' && R.need !== 'r')) return;
      autoBusy = true;
      M.act(gid, R.n).then(ok => { if (!ok) autoAt = Date.now() + 1500; }).catch(e => { console.warn(e); autoAt = Date.now() + 1500; }).finally(() => { autoBusy = false; setTimeout(auto, 0); });
    }
    function autoE() {   // backgammon: my chain's commitment, my part of the opening roll, my part after the opponent's roll
      if (stopped || autoBusy || !g || g.status !== 'play' || Date.now() < autoAt) return;
      const R = rep().R; if (!R || !R.ok) return;
      const f = R.phase === 'commit' && R.need.includes(me) ? M.commit : (R.phase === 'open' && R.need.includes(me)) || (R.phase === 'reveal' && R.actor === me) ? M.reveal : null;
      if (!f) return;
      autoBusy = true;
      f(gid).then(r => { if (!r || !r.committed) autoAt = Date.now() + 1500; }).catch(e => { console.warn(e); autoAt = Date.now() + 1500; }).finally(() => { autoBusy = false; setTimeout(auto, 0); });
    }
    function win() { const w = M.winnerOf(g); return w === undefined && g && g.status === 'over' ? (bw === undefined ? null : bw) : w; }
    // the move written here was refused (the clock, a race): the table starts again from the record
    function resync() { if (stopped || !g || g.status !== 'play') return; if (m.onResync) m.onResync(); }
    N.live.set(gid);
    const off = M.watchGame(gid, x => {
      if (stopped || !x) return; g = x;
      [...waits].forEach(f => { if (f()) waits.delete(f); });
      auto();
      fns.forEach(f => { try { f(g); } catch (e) { console.warn(e); } });
    });
    // the opponent's time: claim a timeout once it has run out (+ GRACE); gone from presence on its turn → abandonment.
    // A finished board the record does not say yet: marked over (either player may)
    claimT = setInterval(() => {
      if (stopped || !g || g.status !== 'play') return;
      auto();
      const r = rep();
      if (r.over) { if (marked !== g.moves && M.markOver) { marked = g.moves; M.markOver(gid).catch(() => {}); } return; }
      if (r.turn !== 2 - me) return;
      const now = Date.now(); if (now - lastClaim < 2500) return;
      const el = M.now() - (g.t || 0), tc = tcOf();
      if (el >= mainOf(sideKey(r.turn)) + (tc.byo || 0) + (S.dly || 0) + (M.GRACE || 3000)) { lastClaim = now; M.claimTimeout(gid, opp).catch(() => {}); }
      else if (M.claimAbandon && el >= (M.ABANDON_MS || 45000)) { lastClaim = now; M.claimAbandon(gid, opp).catch(() => {}); }
    }, 1000);
    return m;
  }

  window.OLBoard = { has, net, games: G, V: id => G[id] ? G[id].V : [], tc: (id, v) => G[id] && G[id].tc[v], size: (id, v) => G[id] && G[id].size ? G[id].size[v] : null, mock: MOCK };
})();

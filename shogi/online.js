window.maskMail = window.maskMail || (e => { e = String(e || ''); const i = e.indexOf('@'); if (i < 1) return e; const l = e.slice(0, i); return (l.length <= 2 ? l[0] : l.slice(0, 2)) + '***' + e.slice(i); }); // 連携中の表示用にメールアドレスの一部を隠す
// Online play for Shogi: lobby, Elo rating, rating-based matchmaking, private rooms.
// Moves are USI strings, stored in games/<gid>/moves as one space-separated string.
// Google sign-in (an anonymous player is upgraded / switched to the Google account) and cloud sync of local progress (sync/<uid>).
// Backend: Firebase (anonymous / Google auth + Realtime Database) when window.FIREBASE_CONFIG is set,
// or an in-browser mock (localStorage, shared between tabs) with ?mock=1 for testing.
(function () {
  'use strict';
  let CFG = window.FIREBASE_CONFIG || null;
  const MOCK = new URLSearchParams(location.search).has('mock');
  const FB_VER = '10.12.2';
  const INITIAL = 1500;
  const MOVE_LIMIT = 90 * 1000;          // legacy games (records without tc): fixed 90 s per move
  // time controls: main time (ms) is used up first, then every move must be made within byo (byoyomi)
  // fis: Fischer 5 min + 10 s added after each move, no byoyomi (2026-11-08). Offered only once the database has the rules that
  // know it (the probe secf is readable; shared/tools/secrules.py) — with the old rules a fis game could not be created
  const TC = { fast: { main: 5 * 60000, byo: 30000 }, long: { main: 10 * 60000, byo: 30000 }, blitz: { main: 0, byo: 30000 }, fis: { main: 5 * 60000, byo: 0, inc: 10000 } };
  let fisOn = false;
  const tcIds = () => fisOn ? ['fast', 'long', 'blitz', 'fis'] : ['fast', 'long', 'blitz'];
  const tcOk = tc => !!TC[tc] && (tc !== 'fis' || fisOn);
  const LEGACY = { main: 0, byo: MOVE_LIMIT };
  const GRACE = 3000;                    // latency allowance before the opponent may claim a timeout
  const CROSS_WAIT = 20000;
  const ROOM_TTL = 10 * 60000;           // a room nobody joins expires after 10 min (the host's 「部屋を表示」 restarts the timer)              // after this wait, players with a different time control may be matched (played as 'fast')
  const tcOf = g => (g && TC[g.tc]) || LEGACY;
  const sideOf = (g, u) => (g.b === u ? 'b' : 'w');
  const mainOf = (g, side) => { const v = g && g['m' + side]; return typeof v === 'number' ? Math.max(0, v) : tcOf(g).main; };
  const tcFields = tc => (TC[tc] ? { tc, mb: TC[tc].main, mw: TC[tc].main } : {});
  const tcDist = (a, b) => (a === b ? 0 : a === 'fast' || b === 'fast' ? 1 : 2);   // fast is "between" long and blitz
  const tcMerge = (a, b) => (a === b ? a : 'fast');
  // clock of one side ('b' / 'w'); moving = it is this side's turn (time since g.t is running)
  function clockOf(g, side, moving, now) {
    const c = tcOf(g), m = mainOf(g, side);
    if (!moving) return { main: m, byo: m > 0 || !c.byo ? null : c.byo, left: m + c.byo, moving: false };   // (Fischer: no byoyomi)
    const el = Math.max(0, (now == null ? (db ? db.now() : Date.now()) : now) - (g.t || now || Date.now()));
    const main = Math.max(0, m - el);
    return { main, byo: main > 0 || !c.byo ? null : m + c.byo - el, left: m + c.byo - el, moving: true };
  }
  let db = null, uid = null, profile = null, ready = null;
  // anti-tamper protocol (shared/onlinesec.js): 'secure' once the new rules are published, else exactly the old behaviour
  const SEC = window.OnlineSec ? OnlineSec.make({ db: () => db, uid: () => uid, mock: MOCK, initial: INITIAL, opts: {},
    decorate: typeof secDecorate === 'function' ? (...a) => secDecorate(...a) : null,
    onProfile: p => { profile = p; cacheRt(); if (presOn) db.update('presence/' + uid, { rating: p.rating }).catch(() => {}); } }) : null;
  const secure = () => !!(SEC && SEC.secure());

  // ---------------------------------------------------------------- backend adapters
  function loadScript(src) { const C = window.__fbScripts = window.__fbScripts || {}; return C[src] || (C[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); })); }  // shared with shared/atlas-account.js

  function firebaseDB() {
    const f = firebase.database();
    // a game sharing its Firebase project with others keeps everything under its own node (window.FIREBASE_ROOT, e.g. 'board/chess/'):
    // rooms, players, ratings, chat and sync never mix with the other games of that database
    const ROOT = window.FIREBASE_ROOT || '', at = p => ROOT + p;
    let offset = 0;
    f.ref('.info/serverTimeOffset').on('value', s => { offset = s.val() || 0; });
    // onDisconnect handlers fire once and are gone: after every reconnect (sleep, network change) register them again and let the app rewrite its presence
    const disc = new Set(), recon = new Set(); let wasUp = false;
    f.ref('.info/connected').on('value', s => {
      const up = !!s.val();
      if (up && wasUp === 'down') { disc.forEach(p => f.ref(p).onDisconnect().remove()); recon.forEach(cb => { try { cb(); } catch (e) {} }); }
      wasUp = up ? true : (wasUp ? 'down' : false);
    });
    return {
      on(path, cb) { const r = f.ref(at(path)), h = s => cb(s.val()); r.on('value', h); return () => r.off('value', h); },
      get: async p => (await f.ref(at(p)).get()).val(),
      set: (p, v) => f.ref(at(p)).set(v),
      update: (p, v) => f.ref(at(p)).update(v),
      remove: p => f.ref(at(p)).remove(),
      async txn(p, fn) {   // (one transaction at a time per path, each on the server's own answer: a second one queued on the first's optimistic result — the game-over mark right after the mating move — was sent with them as one write and the rules refused both, 2026-11-12)
        const Q = window.__fbTxq || (window.__fbTxq = {}), run = (Q[p] || Promise.resolve()).then(() => f.ref(at(p)).transaction(fn)), tail = Q[p] = run.catch(() => {});
        try { const r = await run; return { committed: r.committed, value: r.snapshot.val() }; } finally { if (Q[p] === tail) delete Q[p]; }
      },
      onDisconnectRemove: p => { disc.add(at(p)); return f.ref(at(p)).onDisconnect().remove(); },
      cancelDisconnect: p => { disc.delete(at(p)); return f.ref(at(p)).onDisconnect().cancel(); },
      onReconnect: cb => recon.add(cb),
      stamp: () => firebase.database.ServerValue.TIMESTAMP,
      now: () => Date.now() + offset,
      push: p => f.ref(at(p)).push().key,
    };
  }

  // in-browser mock with the same surface (tree in localStorage, change events across tabs)
  function mockDB() {
    // sharded by the first two path segments (e.g. "players/<uid>") so that tabs writing different records do not overwrite each other
    const PFX = 'shogi-mockdb:';
    const parts = p => p.split('/').filter(Boolean);
    const shardOf = ks => PFX + ks.slice(0, 2).join('/');
    const readKey = k => { try { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; } };
    function getPath(p) {
      const ks = parts(p);
      if (ks.length < 2) {     // aggregate children
        const out = {}; const pre = PFX + (ks[0] ? ks[0] + '/' : '');
        for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre)) { const v = readKey(k); if (v !== null) { const sub = k.slice(PFX.length).split('/'); if (ks.length) out[sub[1]] = v; else { (out[sub[0]] = out[sub[0]] || {})[sub[1]] = v; } } } }
        return Object.keys(out).length ? out : null;
      }
      let x = readKey(shardOf(ks));
      for (const k of ks.slice(2)) { if (x == null || typeof x !== 'object') return null; x = x[k]; }
      return x === undefined ? null : x;
    }
    function setPath(p, v) {
      const ks = parts(p);
      if (ks.length < 2) { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith(PFX + ks[0] + '/')) localStorage.removeItem(k); } if (v) for (const [c, x] of Object.entries(v)) setPath(ks[0] + '/' + c, x); return; }
      const key = shardOf(ks);
      if (ks.length === 2) { if (v === null || v === undefined) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); return; }
      let root = readKey(key) || {}, x = root;
      for (let i = 2; i < ks.length - 1; i++) { if (x[ks[i]] == null || typeof x[ks[i]] !== 'object') x[ks[i]] = {}; x = x[ks[i]]; }
      if (v === null || v === undefined) delete x[ks[ks.length - 1]]; else x[ks[ks.length - 1]] = JSON.parse(JSON.stringify(v));
      localStorage.setItem(key, JSON.stringify(root));
    }
    const listeners = new Set();
    const fire = () => { for (const l of listeners) { const v = JSON.stringify(getPath(l.path)); if (v !== l.last) { l.last = v; l.cb(JSON.parse(v)); } } };
    window.addEventListener('storage', e => { if (!e.key || e.key.startsWith(PFX)) fire(); });
    const write = fn => { fn(); setTimeout(fire, 0); };
    const disc = new Set();
    window.addEventListener('pagehide', () => { disc.forEach(p => setPath(p, null)); });
    let n = 0;
    return {
      on(path, cb) { const l = { path, cb, last: undefined }; listeners.add(l); setTimeout(fire, 0); return () => listeners.delete(l); },
      get: async p => getPath(p),
      set: async (p, v) => write(() => setPath(p, v)),
      update: async (p, v) => write(() => { for (const [k, x] of Object.entries(v)) setPath(p + '/' + k, x); }),
      remove: async p => write(() => setPath(p, null)),
      async txn(p, fn) { let out; write(() => { const cur = getPath(p); const nv = fn(cur === null ? null : JSON.parse(JSON.stringify(cur))); if (nv !== undefined) { setPath(p, nv); out = { committed: true, value: nv }; } else out = { committed: false, value: cur }; }); return out; },
      onDisconnectRemove: p => { disc.add(p); },
      cancelDisconnect: p => { disc.delete(p); },
      stamp: () => Date.now(),
      now: () => Date.now(),
      push: () => Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 6),
    };
  }

  // ---------------------------------------------------------------- auth
  // mock Google: one fake Google account per browser profile (localStorage); a tab is "signed in" through sessionStorage
  const MOCK_G = 'shogi-mock-gacct', MOCK_UID = 'shogi-mock-uid', MOCK_SIGNED = 'shogi-mock-gsigned';
  const mockAcc = () => { try { return JSON.parse(localStorage.getItem(MOCK_G) || 'null'); } catch (e) { return null; } };
  let authUser = null;     // real Firebase user

  async function init() {
    if (ready) return ready;
    ready = (async () => {
      if (MOCK) {
        db = db || mockDB();
        uid = sessionStorage.getItem(MOCK_UID) || ('u' + Math.random().toString(36).slice(2, 10));
        sessionStorage.setItem(MOCK_UID, uid);
      } else {
        if (!CFG) throw new Error('not-configured');
        const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
        if (!window.firebase || !firebase.auth || !firebase.database) {
          await loadScript(base + 'firebase-app-compat.js');
          await Promise.all([loadScript(base + 'firebase-auth-compat.js'), loadScript(base + 'firebase-database-compat.js')]);
        }
        if (!firebase.apps.some(a => a.name === '[DEFAULT]')) firebase.initializeApp(CFG);   // the shared-account app ('atlas') may already exist
        if (window.OnlineSec) await OnlineSec.appCheck(firebase.app(), window.FIREBASE_APPCHECK_SITE_KEY, FB_VER);
        const auth = firebase.auth();
        // keep an existing session (Google or anonymous); only create an anonymous one if there is none
        const cur = await (window.OnlineSec && OnlineSec.authStart ? OnlineSec.authStart(auth) : new Promise(res => { const off = auth.onAuthStateChanged(u => { off(); res(u); }); }).then(async u => { try { await auth.getRedirectResult(); } catch (e) { console.warn(e); } return u; }));   // (OnlineSec.authStart: recovers a Safari start stuck on an old redirect)
        authUser = auth.currentUser || cur || (await auth.signInAnonymously()).user;
        uid = authUser.uid;
        if (window.OnlineSec && OnlineSec.rehome && await OnlineSec.rehome()) { CFG = window.FIREBASE_CONFIG; ready = null; return init(); }   // the shared database does not know this game's node yet: back to the game's previous project
        db = db || firebaseDB();
      }
      await loadProfile();
      if (SEC) await SEC.init();
      fisOn = MOCK || (secure() && await db.get('secf').then(() => true, () => false));
      if (!MOCK && secure() && authUser && authUser.isAnonymous && profile && (profile.games || 0) > 0) xferOut().then(v => { preX = v; });
      return { uid, profile };
    })();
    ready.catch(() => { ready = null; });
    return ready;
  }
  // serverName: the session switched to an existing account, which keeps its own name (and this device takes it)
  async function loadProfile(serverName) {
    profile = await db.get('players/' + uid);
    if (!profile || typeof profile.rating !== 'number' || typeof profile.name !== 'string' || !profile.name) {
      profile = Object.assign({ games: 0, wins: 0, losses: 0, draws: 0 }, profile || {}, { name: cleanName(profile && profile.name), rating: profile && typeof profile.rating === 'number' ? profile.rating : INITIAL });
      await db.set('players/' + uid, profile);
    }
    // a fresh / this device's player takes the name chosen on this device; an existing account switched to keeps its own name
    const ln = localName();
    if (serverName) { try { localStorage.setItem(NAME_KEY, profile.name); } catch (e) {} }
    else if (ln && ln !== profile.name) { profile.name = ln; await db.update('players/' + uid, { name: ln }); }
    db.set('profiles/' + uid, { n: profile.name }).catch(() => {});
    cacheRt();
  }
  // the online rating on this device, for the portal's レート戦 tab (atlas/app.js: <game>-online-rt; one rating for every variant)
  function cacheRt() { try { if (!MOCK && profile && typeof profile.rating === 'number') localStorage.setItem('shogi-online-rt', JSON.stringify({ r: profile.rating, n: profile.games || 0 })); } catch (e) {} }
  const NAME_KEY = 'shogi-online-name';
  function localName() { try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; } }
  function defaultName() { const n = localName(); if (n) return n; const d = 'Player' + Math.floor(1000 + Math.random() * 9000); try { localStorage.setItem(NAME_KEY, d); } catch (e) {} return d; }
  const cleanName = s => String(s || '').replace(/[\u0000-\u001f\u007f<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) || defaultName();

  async function setName(name) {
    name = cleanName(name);
    try { localStorage.setItem(NAME_KEY, name); } catch (e) {}
    if (!profile) return name;
    profile.name = name; if (presOn) db.update('presence/' + uid, { name });
    await db.update('players/' + uid, { name });
    db.set('profiles/' + uid, { n: name }).catch(() => {});
    return name;
  }

  // the linked Google account of this session (null: anonymous / not signed in)
  function account() {
    if (MOCK) { if (sessionStorage.getItem(MOCK_SIGNED) !== '1') return null; const a = mockAcc(); return a ? { email: maskMail(a.email), name: a.name } : null; }
    try { const u = window.firebase && firebase.auth && firebase.auth().currentUser; return u && !u.isAnonymous ? { email: maskMail(u.email), name: u.displayName || '' } : null; } catch (e) { return null; }
  }
  // drop this session's live records (before switching account / signing out)
  async function dropLive() {
    try { await leave(); } catch (e) {}
    clearInterval(matchTimer);
    if (presOn) { db.cancelDisconnect('presence/' + uid); await db.remove('presence/' + uid).catch(() => {}); presOn = false; }
  }
  // keep the record with more rated games when an anonymous player switches to an existing Google account
  // secure: through a private snapshot (xfer) taken by the old uid before the switch (x = OnlineSec.xferOut result)
  async function carryPlayer(old, x) {
    const cur = await db.get('players/' + uid);
    if (!old || (cur && (old.games || 0) <= (cur.games || 0))) return;
    if (x) { try { await OnlineSec.xferIn(db, uid, x); } catch (e) { console.warn(e); } return; }
    if (!secure()) await db.set('players/' + uid, Object.assign({}, old, { last: null }));
  }
  let preX = null;   // a snapshot of an anonymous player's record, made in advance for the switch at sign-in (secure mode)
  const xferOut = async () => { if (!secure()) return null; try { return await OnlineSec.xferOut(db, uid); } catch (e) { console.warn(e); return null; } };
  // sign in with Google: the anonymous account is upgraded (same uid) when possible, otherwise this session switches to
  // the existing Google account (its uid); returns { uid, linked, switched }
  async function google() {
    await init();
    if (MOCK) {
      const a = mockAcc();
      if (a && a.uid !== uid) {                       // credential already in use → switch
        const old = profile; await dropLive();
        const x = await xferOut();
        await db.remove('players/' + uid).catch(() => {});
        await db.remove('profiles/' + uid).catch(() => {});
        uid = a.uid; sessionStorage.setItem(MOCK_UID, uid); sessionStorage.setItem(MOCK_SIGNED, '1');
        await carryPlayer(old, x); await loadProfile(true); emitAuth();
        return { uid, linked: false, switched: true };
      }
      localStorage.setItem(MOCK_G, JSON.stringify({ uid, email: 'player@example.com', name: 'Mock Player' }));
      sessionStorage.setItem(MOCK_SIGNED, '1'); emitAuth();
      return { uid, linked: true, switched: false };
    }
    const auth = firebase.auth(), prov = new firebase.auth.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: 'select_account' });
    const u = auth.currentUser, anon = !!(u && u.isAnonymous), old = anon ? profile : null, x0 = anon ? preX : null;
    try {
      // the popup opens before anything is awaited: linkWithPopup first checks the account over the network and Safari (iPhone)
      // then blocks the popup — so sign in directly and carry the anonymous player's record over afterwards (x0: made in advance)
      const r = await auth.signInWithPopup(prov);
      const fresh = !!(r.additionalUserInfo && r.additionalUserInfo.isNewUser);
      const switched = r.user.uid !== uid && !(anon && fresh);
      if (r.user.uid !== uid) { await dropLive(); uid = r.user.uid; if (anon) await carryPlayer(old, x0); await loadProfile(true); }
      authUser = r.user; emitAuth();
      return { uid, linked: !switched, switched };
    } catch (e) {
      if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use') {
        const cred = e.credential || firebase.auth.GoogleAuthProvider.credentialFromError(e);
        const old = profile; await dropLive();
        const x = await xferOut();
        await db.remove('players/' + uid).catch(() => {});
        await db.remove('profiles/' + uid).catch(() => {});
        const r = await auth.signInWithCredential(cred);
        authUser = r.user; uid = r.user.uid;
        await carryPlayer(old, x); await loadProfile(true); emitAuth();
        return { uid, linked: false, switched: true };
      }
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
        await (u && u.isAnonymous ? u.linkWithRedirect(prov) : auth.signInWithRedirect(prov));
      }
      throw e;
    }
  }
  // sign out of Google: back to a fresh anonymous player on this device
  async function logout() {
    await init();
    await dropLive();
    if (MOCK) { sessionStorage.removeItem(MOCK_SIGNED); sessionStorage.removeItem(MOCK_UID); }
    else { await firebase.auth().signOut(); authUser = null; }
    ready = null; uid = null; profile = null;
    await init(); emitAuth();
  }
  const authListeners = new Set();
  function emitAuth() { authListeners.forEach(f => { try { f(account()); } catch (e) { console.warn(e); } }); }
  const onAuth = f => { authListeners.add(f); return () => authListeners.delete(f); };

  // cloud sync of local progress: sync/<uid> = { d: JSON string, t: time }
  async function pull() { await init(); return db.get('sync/' + uid); }
  async function push(d) { await init(); return db.set('sync/' + uid, { d, t: db.now() }); }

  // ---------------------------------------------------------------- presence (who is online and what they are doing)
  let presOn = false, presState = 'idle', presBeat = false;
  async function setPresence(st, extra) {
    if (!db || !uid || !profile) return;
    presState = st || presState;
    const v = Object.assign({ name: profile.name, rating: profile.rating, st: presState, t: db.stamp() }, extra || {});
    await db.set('presence/' + uid, v);
    if (!presOn) {
      db.onDisconnectRemove('presence/' + uid); presOn = true;
      if (!presBeat) {      // once per page (presence is dropped and set again when the account changes)
        presBeat = true;
        if (db.onReconnect) db.onReconnect(() => { if (presOn) setPresence().catch(() => {}); });
        setInterval(() => { if (presOn) setPresence().catch(() => {}); }, PRES_BEAT);   // heartbeat: rewrite the whole entry (a bare {t} update after an onDisconnect removal left nameless ghosts)
      }
    }
  }
  // entries whose owner stopped beating (crashed tab, lost disconnect handler) are not shown
  const PRES_BEAT = 60000, PRES_STALE = 150000;
  const presLive = x => typeof x.t === 'number' && !!x.name && db.now() - x.t < PRES_STALE;
  // ---- stale records: a tab that vanished without its disconnect handler (crash, sleep, lost connection, failed delete) must not
  // leave a room / lobby entry / presence behind for good. Rooms and lobby entries carry hb (server time) rewritten by the owner
  // every LIVE_BEAT; older than LIVE_STALE = not listed / joined / matched. Records of older clients (no hb) are judged by
  // created / since with LEGACY_STALE. Dead records (a margin past the limits) are deleted by whoever sees them (the rules allow
  // that only for stale records), so leftovers in the database disappear the next time anyone opens the online lists.
  const LIVE_BEAT = 60000, LIVE_STALE = 180000, LEGACY_STALE = 3600000, PRES_GONE = 300000, POST_IDLE = 180000, SWEEP_MARGIN = 20000;
  const recOld = (x, base, now, margin) => {
    if (!x || typeof x !== 'object') return true;
    if (typeof x.hb === 'number') return now - x.hb > LIVE_STALE + margin;
    return typeof base === 'number' ? now - base > LEGACY_STALE + margin : true;
  };
  const roomStale = (r, now) => recOld(r, r && r.created, now == null ? db.now() : now, 0);
  const lobbyStale = (x, now) => recOld(x, x && x.since, now == null ? db.now() : now, 0);
  const roomDead = (r, now) => recOld(r, r && r.created, now, SWEEP_MARGIN) || (!r.game && typeof r.expires === 'number' && now - r.expires > 60000 + SWEEP_MARGIN);
  const lobbyDead = (x, now) => recOld(x, x && x.since, now, SWEEP_MARGIN);
  const presDead = (x, now) => !x || typeof x !== 'object' || typeof x.t !== 'number' || now - x.t > PRES_GONE + SWEEP_MARGIN;
  const swept = new Map();
  // delete the dead children of node (not my own live records); each path is tried at most every 5 min; returns v
  function sweep(node, v, dead) {
    if (!v || typeof v !== 'object' || !db || !(MOCK || secure())) return v;    // the old (legacy) rules do not allow these deletes
    const now = db.now();
    for (const [id, x] of Object.entries(v)) {
      if (node === 'rooms' ? id === roomCode : id === uid) continue;
      if (!dead(x, now)) continue;
      const p = node + '/' + id;
      if (swept.get(p) > now) continue;
      swept.set(p, now + 300000);
      db.remove(p).catch(() => {});
    }
    return v;
  }
  // leaving the page: drop the own live records right away (the disconnect handlers are the fallback, the staleness above the last resort)
  window.addEventListener('pagehide', () => {
    if (!db || !uid) return;
    try {
      if (roomCode) db.remove('rooms/' + roomCode).catch(() => {});
      if (lobbyState) db.remove('lobby/' + uid).catch(() => {});
      if (presOn) db.remove('presence/' + uid).catch(() => {});
    } catch (e) {}
  });
  // own heartbeats (transactions: never recreate a record that is gone)
  function lobbyBeat(st) {
    if (db.now() - (st.hbAt || st.since) < LIVE_BEAT) return;
    st.hbAt = db.now();
    db.txn('lobby/' + uid, cur => (cur === null ? null : Object.assign(cur, { hb: db.stamp() }))).catch(() => {});
  }
  let roomBeatAt = 0, roomIdle = null;
  function roomBeat() {
    if (db.now() - roomBeatAt < LIVE_BEAT) return;
    roomBeatAt = db.now();
    db.txn('rooms/' + roomCode, cur => (cur === null ? null : cur.host === uid ? Object.assign(cur, { hb: db.stamp() }) : undefined)).catch(() => {});
  }
  // delete the own room / lobby entry; the disconnect handler stays registered until the delete went through
  async function roomDrop(c) {
    try { await db.txn('rooms/' + c, cur => (cur === null ? null : cur.host === uid ? null : undefined)); db.cancelDisconnect('rooms/' + c); }
    catch (e) { console.warn(e); }
  }
  async function lobbyDrop() {
    const p = 'lobby/' + uid;
    try { await db.remove(p); db.cancelDisconnect(p); } catch (e) { console.warn(e); }
  }
  const listOf = (v, me) => Object.entries(v || {}).map(([id, x]) => ({ id, ...x, me: id === uid }));
  function watchPresence(cb) { return db.on('presence', v => cb(listOf(sweep('presence', v, presDead)).filter(x => x.me || presLive(x)).sort((a, b) => (b.rating || 0) - (a.rating || 0)))); }
  // a room is usable while nobody joined it and it has not expired (expires; old records: created + ROOM_TTL). Lists hide expired rooms even if the host vanished without cleanup.
  // Open rooms with a game in progress stay listed (marked as playing, with a watch button); closed rooms are never listed
  const roomExp = r => (typeof r.expires === 'number' ? r.expires : (typeof r.created === 'number' ? r.created : 0) + ROOM_TTL);
  const roomLive = (r, now) => { now = now == null ? db.now() : now; return !!r && !r.game && roomExp(r) > now && !roomStale(r, now); };
  function watchRooms(cb) {
    let last = null;
    const emit = () => cb(listOf(last).filter(r => !r.priv && !roomStale(r) && (r.game ? !!r.host : roomLive(r))).sort((a, b) => (a.game ? 1 : 0) - (b.game ? 1 : 0) || (a.created || 0) - (b.created || 0)));
    const off = db.on('rooms', v => { last = sweep('rooms', v, roomDead); emit(); });
    const iv = setInterval(() => { if (last) emit(); }, 15000);     // drop rooms that expire while nothing changes
    return () => { off(); clearInterval(iv); };
  }
  function watchLobby(cb) { return db.on('lobby', v => cb(listOf(sweep('lobby', v, lobbyDead)).filter(x => !x.game && (x.me || !lobbyStale(x))))); }

  // ---------------------------------------------------------------- 種目 (2026-11-12): the variants of shogi/variants/ online too.
  // games / rooms / lobby entries carry v (the variant's key, absent = the standard game) and, for ランダム将棋, sd (the seed of the
  // shuffled start, the same for both players). Matching pairs only the same variant; the online rating is one for all variants.
  const VKEYS = ['random', 'nigyoku', 'heian9', 'heian98', 'heian8', 'mini', 'judkins', 'goro', 'micro', 'hasami'];
  const vOk = v => VKEYS.includes(v) ? v : '';
  const vFields = v => (v = vOk(v)) ? (v === 'random' ? { v, sd: String(Math.floor(Math.random() * 1e9)).padStart(9, '0') } : { v }) : {};
  // ---------------------------------------------------------------- Elo
  const kFactor = games => games < 10 ? 40 : games < 30 ? 32 : 24;
  function elo(my, opp, score, games) {    // score: 1 win, .5 draw, 0 loss
    const exp = 1 / (1 + Math.pow(10, (opp - my) / 400));
    return Math.round(my + kFactor(games) * (score - exp));
  }

  // ---------------------------------------------------------------- lobby & matchmaking
  let lobbyUnsub = null, selfUnsub = null, matchTimer = 0, lobbyState = null;
  // window of acceptable rating difference grows with waiting time
  const windowFor = waitMs => Math.min(400, 100 + 50 * Math.floor(waitMs / 10000));

  async function enterLobby({ onList, onMatched, onStatus, tc, v }) {
    await leave();       // searching for a rated game closes the own room (so two games can not start at once)
    setPresence('lobby');
    const since = db.now();
    tc = tcOk(tc) ? tc : 'fast';
    v = vOk(v); lobbyState = { since, onMatched, onStatus, tc, v };
    await secPrepare(lobbyState);
    await db.set('lobby/' + uid, { name: profile.name, rating: profile.rating, tc, since: db.stamp(), hb: db.stamp(), game: null, ...(v ? { v } : {}) });
    db.onDisconnectRemove('lobby/' + uid);
    lobbyUnsub = db.on('lobby', v => {
      const list = Object.entries(v || {}).map(([id, x]) => ({ id, ...x, me: id === uid })).filter(x => x.me || !lobbyStale(x)).sort((a, b) => b.rating - a.rating);
      lobbyState && (lobbyState.list = list);
      onList && onList(list);
    });
    selfUnsub = db.on('lobby/' + uid + '/game', gid => { if (gid && lobbyState) { const cb = lobbyState.onMatched; leave(true); cb(gid); } });
    matchTimer = setInterval(tryMatch, 2000);
    setTimeout(tryMatch, 600);
  }
  // secure protocol: an unsettled rated game blocks matching until it is settled (retried while searching); fresh stored rating
  async function secPrepare(st) {
    if (!secure()) return;
    try { const p = await db.get('players/' + uid); if (p && typeof p.rating === 'number') profile.rating = p.rating; } catch (e) {}
    st.blocked = !(await SEC.resolve().catch(() => false));
    if (st.blocked) OnlineSec.notice('open', 6000);
  }
  const skip = new Map();     // candidates that still have an unsettled rated game (re-checked after a while)
  async function tryMatch() {
    const st = lobbyState; if (st) lobbyBeat(st); if (!st || !st.list || st.busy) return;
    if (st.blocked) {
      st.busy = true;
      try { if (db.now() - (st.lastTry || 0) > 10000) { st.lastTry = db.now(); if (await SEC.resolve().catch(() => false)) { st.blocked = false; const p = await db.get('players/' + uid); if (p) { profile.rating = p.rating; await db.update('lobby/' + uid, { rating: p.rating }); } } } } finally { st.busy = false; }
      if (st.blocked) return;
    }
    const now = db.now(), myWait = now - st.since;
    const others = st.list.filter(x => !x.me && !x.game && !lobbyStale(x) && typeof x.rating === 'number' && vOk(x.v) === st.v);   // (the same variant only)
    // same time control first; once both have waited CROSS_WAIT, nearer controls, then farther ones; closest rating within each
    let best = null;
    for (const o of others) {
      if (!TC[o.tc]) continue;                // old clients without time control support
      const oWait = now - (o.since || now), dist = tcDist(st.tc, o.tc);
      if (dist && (myWait < CROSS_WAIT || oWait < CROSS_WAIT)) continue;
      const w = windowFor(Math.max(myWait, oWait));
      const d = Math.abs(o.rating - profile.rating), key = dist * 1e6 + d;
      if (d <= w && (!best || key < best.key) && !(skip.get(o.id) > now)) best = { ...o, d, key };
    }
    st.onStatus && st.onStatus({ waiting: others.length, same: others.filter(o => o.tc === st.tc).length, window: windowFor(myWait), wait: myWait, tc: st.tc, crossIn: Math.max(0, CROSS_WAIT - myWait) });
    if (!best || uid > best.id) return;        // the smaller uid starts the game so both sides do not create one
    st.busy = true;
    try {
      if (secure()) {        // the rules want both players' stored ratings and no unsettled rated game on either side
        if (await SEC.blocked(best.id)) { skip.set(best.id, now + 30000); return; }
        const [pm, po] = await Promise.all([db.get('players/' + uid), db.get('players/' + best.id)]);
        if (!pm || !po) return;
        profile.rating = pm.rating; best.rating = po.rating;
      }
      const gid = db.push('games');
      const black = Math.random() < 0.5 ? uid : best.id, white = black === uid ? best.id : uid;
      const names = { [uid]: profile.name, [best.id]: best.name }, rates = { [uid]: profile.rating, [best.id]: best.rating };
      const rec = { b: black, w: white, bn: names[black], wn: names[white], br: rates[black], wr: rates[white], moves: '', status: 'play', rated: true, ...tcFields(tcMerge(st.tc, best.tc)), ...vFields(st.v), created: db.stamp(), t: db.stamp() };
      await (SEC ? SEC.createRated(gid, rec) : db.set('games/' + gid, rec));
      const r = await db.txn('lobby/' + best.id, cur => { if (cur === null) return null; if (cur.game) return; cur.game = gid; return cur; });
      if (r.committed && r.value && r.value.game === gid) await db.update('lobby/' + uid, { game: gid });
      else { await db.remove('games/' + gid); if (secure()) SEC.resolve().catch(() => {}); }   // the link points at nothing now: cleared
    } catch (e) { console.warn(e); skip.set(best.id, db.now() + 15000); } finally { if (lobbyState === st) st.busy = false; }
  }

  // ---------------------------------------------------------------- rooms (unrated): open = listed under rooms, priv (closed) = joined only with the code (the key)
  // The room lives on until the host closes it (closeRoom), it expires (ROOM_TTL, deleted by the host's client) or the host disconnects
  // (onDisconnect). Closing the online dialog does not touch it. A guest joining sets rooms/<code>/game (+ guest); after that game the
  // two may agree on a rematch (games/<gid>/again → post 'again' → the host creates the next game, swapped colours, and sets next).
  // Otherwise post records why the guest left ('no' declined, 'timeout' no answer in REMATCH_MS, 'left' guest left, 'host' host declined)
  // and the host's client reopens the room (game/guest cleared, fresh expiry) for the next entrant.
  const REMATCH_MS = 10000;
  let roomV = '', roomO = '', roomCode = null, roomTc = null, roomPriv = false, roomTitle = '', roomExpires = 0, roomUnsub = null, roomTimer = 0, roomCbs = null;
  let roomGame = null, roomG = null, roomGameUnsub = null, roomBusy = false;
  const roomListeners = new Set();
  const roomEmit = (ev, x) => roomListeners.forEach(f => { try { f(ev, room(), x); } catch (e) { console.warn(e); } });
  function onRoom(f) { roomListeners.add(f); return () => roomListeners.delete(f); }   // ev: 'open' | 'extend' | 'closed' | 'expired' | 'gone' | 'matched' | 'reopen' (x = the finished game)
  const room = () => (roomCode ? { code: roomCode, v: roomV, o: roomO, priv: roomPriv, title: roomTitle, tc: roomTc, expires: roomExpires, left: Math.max(0, roomExpires - db.now()), game: roomGame } : null);
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function roomAttach(code, d, cbs) {
    roomBeatAt = 0; roomIdle = null;
    roomCode = code; roomTc = d.tc; roomV = vOk(d.v); roomO = oOk(d.o) ? d.o : ''; roomPriv = !!d.priv; roomTitle = d.title || ''; roomExpires = d.expires; roomCbs = cbs;
    if (!d.game) setPresence('room', { room: d.priv ? null : code });
    db.onDisconnectRemove('rooms/' + code);
    let seen = false;
    roomUnsub = db.on('rooms/' + code, v => {
      if (roomCode !== code) return;
      if (v && v.host === uid) {
        seen = true;
        if (typeof v.expires === 'number' && !v.game) roomExpires = v.expires;
        if (v.game && v.game !== roomGame) {            // someone joined (or a rematch started): the room stays with the host
          roomWatchGame(v.game);
          const cb = roomCbs && roomCbs.onMatched; roomEmit('matched'); cb && cb(v.game);
        } else if (!v.game && roomGame) {               // the guest left: the room takes entrants again
          const g = roomG; roomWatchGame(null);
          if (presState !== 'play' || !g || g.status !== 'play') setPresence('room', { room: roomPriv ? null : code });
          roomEmit('reopen', g);
        }
        return;
      }
      if (seen || v) { roomEnd(); if (!v) roomEmit('gone'); }       // deleted elsewhere (e.g. another tab) or taken over after expiry
    });
    roomTimer = setInterval(roomCheck, 5000);
    roomEmit('open');
  }
  // after a reload during a game in the own room: put the room back (the disconnect removed it) and follow that game again
  async function resumeRoom(s, cbs) {
    if (!s || !s.code || !s.gid || roomCode) return null;
    const g = await db.get('games/' + s.gid);
    if (!g || g.room !== s.code || g.host !== uid || g.status !== 'play') return null;
    const expires = db.now() + ROOM_TTL, guest = g.b === uid ? g.w : g.b, gname = g.b === uid ? g.wn : g.bn;
    const r = await db.txn('rooms/' + s.code, cur => cur === null ? { host: uid, name: profile.name, rating: profile.rating, tc: s.tc || g.tc || 'fast', created: db.stamp(), hb: db.stamp(), expires, game: s.gid, guest, gname, priv: !!s.priv, title: s.title || '', ...(vOk(g.v) ? { v: g.v } : {}) } : cur.host === uid ? cur : undefined);
    if (!r.committed || !r.value || r.value.host !== uid) return null;
    const v = r.value;
    roomAttach(s.code, { tc: v.tc, v: v.v, o: v.o, priv: v.priv, title: v.title, expires: v.expires, game: v.game }, cbs);
    return s.code;
  }
  async function createRoom({ onMatched, onExpired, priv, tc, title, v, o }) {
    v = vOk(v); o = oOk(o) ? o : '';   // o: the room's own settings (shared/olroom.js: 駒落ち, colours)
    title = String(title || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    tc = tcOk(tc) ? tc : 'fast';
    await leave();
    for (let tries = 0; tries < 6; tries++) {
      const code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
      const expires = db.now() + ROOM_TTL;
      const r = await db.txn('rooms/' + code, cur => cur === null ? { host: uid, name: profile.name, rating: profile.rating, tc, created: db.stamp(), hb: db.stamp(), expires, game: null, guest: null, priv: !!priv, title, ...(v ? { v } : {}), ...(o ? { o } : {}) } : undefined);
      if (!r.committed || !r.value || r.value.host !== uid || r.value.expires !== expires) continue;
      roomAttach(code, { tc, v, o, priv: !!priv, title, expires }, { onMatched, onExpired });
      return code;
    }
    throw new Error('room');
  }
  function roomCheck() {
    if (!roomCode) return;
    roomBeat();
    if (roomGame) {          // a game in the room (no expiry); after it, drop a guest who went offline without leaving
      const g = roomG, gid = roomGame;
      if (g && g.status !== 'play' && !g.post) {
        // nobody decides after the game (both idle / gone elsewhere): stop listing it as playing, reopen the room
        if (!roomIdle || roomIdle.gid !== gid) roomIdle = { gid, t: db.now() };
        else if (!g.again && db.now() - roomIdle.t > POST_IDLE) setPost(gid, 'timeout').catch(() => {});
        const guest = g.b === uid ? g.w : g.b;
        db.get('presence/' + guest).then(p => { if ((!p || !presLive(p)) && roomGame === gid) setPost(gid, 'left'); }).catch(() => {});
        if (g.again && db.now() - g.again.t > REMATCH_MS + 2000) expireRematch(gid);
      }
      return;
    }
    if (db.now() < roomExpires) return;
    const cb = roomCbs && roomCbs.onExpired;
    closeRoom('expired').then(() => cb && cb());
  }
  // the host follows the game played in the own room: create the rematch / reopen the room when the guest leaves
  function roomWatchGame(gid) {
    roomGameUnsub && roomGameUnsub(); roomGameUnsub = null;
    roomGame = gid || null; roomG = null;
    if (!gid) return;
    roomGameUnsub = db.on('games/' + gid, g => { if (roomGame !== gid) return; roomG = g; roomFollow(gid, g); });
  }
  async function roomFollow(gid, g) {
    if (roomBusy || roomGame !== gid || !roomCode) return;
    const code = roomCode;
    if (g && (g.status === 'play' || !g.post || g.next)) return;
    roomBusy = true;
    try {
      if (g && g.post === 'again') {      // both agreed: next game in the same room, colours swapped
        const ngid = db.push('games');
        // (a room with a fixed colour (o: c=b / c=w, e.g. a 駒落ち room's 上手) keeps the colours; otherwise they swap)
        const keep = /(^|;)c=[bw](;|$)/.test(oOk(g.o) ? g.o : ''), nb = keep ? g.b : g.w, nw = keep ? g.w : g.b;
        const meB = nb === uid, me = { n: profile.name, r: profile.rating }, op = g.b === uid ? { n: g.wn, r: g.wr } : { n: g.bn, r: g.br };
        const B = meB ? me : op, W = meB ? op : me;
        await db.set('games/' + ngid, { b: nb, w: nw, bn: B.n, wn: W.n, br: B.r, wr: W.r, moves: '', status: 'play', rated: false, room: code, host: uid, ...tcFields(g.tc), ...vFields(g.v), ...(oOk(g.o) ? { o: g.o } : {}), created: db.stamp(), t: db.stamp() });
        const r = await db.txn('rooms/' + code, cur => { if (cur === null) return null; if (cur.host !== uid || cur.game !== gid) return; cur.game = ngid; return cur; });
        if (r.committed && r.value && r.value.game === ngid) await db.update('games/' + gid, { next: ngid });
        else await db.remove('games/' + ngid);
      } else {                              // the guest leaves: reopen with a fresh expiry
        await db.txn('rooms/' + code, cur => { if (cur === null) return null; if (cur.host !== uid || cur.game !== gid) return; cur.game = null; cur.guest = null; cur.gname = null; cur.expires = db.now() + ROOM_TTL; return cur; });
      }
    } catch (e) { console.warn(e); } finally {
      roomBusy = false;
      setTimeout(() => { if (roomGame === gid && roomG && roomG !== g) roomFollow(gid, roomG); }, 0);    // changed meanwhile
    }
  }
  // stop watching the own room (does not delete it)
  function roomEnd(keepDisc) {
    roomUnsub && roomUnsub(); roomUnsub = null; clearInterval(roomTimer); roomTimer = 0;
    roomWatchGame(null);
    if (roomCode && !keepDisc) db.cancelDisconnect('rooms/' + roomCode);
    roomCode = null; roomCbs = null; roomExpires = 0;
  }
  // delete the own room (部屋を閉じる / expiry); a guest still in it is told that there is no rematch
  async function closeRoom(why) {
    if (!roomCode) return;
    const c = roomCode, gid = roomGame; roomEnd(true);
    if (gid) setPost(gid, 'host').catch(() => {});
    if (presOn && presState === 'room') setPresence('idle', { room: null });
    await roomDrop(c);
    roomEmit(why === 'expired' ? 'expired' : 'closed');
  }
  // restart the expiry timer (the host looked at the room again)
  async function extendRoom() {
    if (!roomCode) return;
    roomExpires = db.now() + ROOM_TTL;
    await db.update('rooms/' + roomCode, { expires: roomExpires });
    roomEmit('extend');
  }
  async function joinRoom(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return null;
    const rm = await db.get('rooms/' + code);
    if (!roomLive(rm) || rm.host === uid) return null;
    await leave();
    const gid = db.push('games');
    const hc = (/(?:^|;)c=([bw])(?:;|$)/.exec(oOk(rm.o) ? rm.o : '') || [])[1];   // the host's colour from the room's settings (else drawn)
    const black = hc === 'b' ? rm.host : hc === 'w' ? uid : Math.random() < 0.5 ? uid : rm.host, white = black === uid ? rm.host : uid;
    const names = { [uid]: profile.name, [rm.host]: rm.name }, rates = { [uid]: profile.rating, [rm.host]: rm.rating };
    await db.set('games/' + gid, { b: black, w: white, bn: names[black], wn: names[white], br: rates[black], wr: rates[white], moves: '', status: 'play', rated: false, room: code, host: rm.host, ...tcFields(rm.tc), ...vFields(rm.v), ...(oOk(rm.o) ? { o: rm.o } : {}), created: db.stamp(), t: db.stamp() });
    const r = await db.txn('rooms/' + code, cur => { if (cur === null) return null; if (!roomLive(cur) || cur.host !== rm.host) return; cur.game = gid; cur.guest = uid; cur.gname = profile.name; return cur; });
    if (!(r.committed && r.value && r.value.game === gid)) { await db.remove('games/' + gid); return null; }
    return gid;
  }
  // ---- after a room game (either player; the host's client acts on the result in roomFollow)
  const postable = (g, v) => g && !g.post && !g.next && g.room && !g.rated && (g.status !== 'play' || v === 'host');
  // the guest leaves / the host declines (v: 'left' | 'host'); no-op once decided
  const setPost = (gid, v) => db.txn('games/' + gid, g => { if (g === null) return null; if (!postable(g, v)) return; g.post = v; return g; });
  // ask for a rematch; if the opponent already asked, this accepts it
  const requestRematch = gid => db.txn('games/' + gid, g => {
    if (g === null) return null; if (!postable(g)) return;
    if (g.again) { if (g.again.by === uid) return; g.post = 'again'; return g; }
    g.again = { by: uid, t: db.stamp() }; return g;
  });
  const answerRematch = (gid, yes) => db.txn('games/' + gid, g => { if (g === null) return null; if (!postable(g) || !g.again || g.again.by === uid) return; g.post = yes ? 'again' : 'no'; return g; });
  const expireRematch = gid => db.txn('games/' + gid, g => { if (g === null) return null; if (!postable(g) || !g.again || db.now() - g.again.t < REMATCH_MS) return; g.post = 'timeout'; return g; });

  // ---- spectating: anyone may follow the game of an OPEN room read-only. The only write is the spectator count
  // watch/<gid>/<uid> = true (removed on leaving / disconnect)
  let watchGid = null;
  async function roomGameOf(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const rm = code ? await db.get('rooms/' + code) : null;
    return rm && !rm.priv && rm.game && rm.host !== uid && rm.guest !== uid ? rm.game : null;
  }
  function watchUnmark() {
    if (!watchGid) return;
    const p = 'watch/' + watchGid + '/' + uid; watchGid = null;
    db.cancelDisconnect(p); db.remove(p).catch(() => {});
  }
  function spectate(gid, cb) {
    setPresence('watch', { room: null });
    watchUnmark(); watchGid = gid;
    db.set('watch/' + gid + '/' + uid, true).then(() => { if (watchGid === gid) db.onDisconnectRemove('watch/' + gid + '/' + uid); }).catch(() => {});
    const off = db.on('games/' + gid, cb);
    return () => { off(); if (watchGid === gid) watchUnmark(); };
  }
  const watchCount = (gid, cb) => db.on('watch/' + gid, v => cb(Object.keys(v || {}).length));

  // cancel the rated-game search only (closing the online dialog)
  async function leaveLobby() {
    clearInterval(matchTimer); matchTimer = 0;
    lobbyUnsub && lobbyUnsub(); selfUnsub && selfUnsub();
    lobbyUnsub = selfUnsub = null;
    if (lobbyState) { lobbyState = null; await lobbyDrop(); if (presOn && presState === 'lobby') setPresence(roomCode ? 'room' : 'idle', { room: roomCode && !roomPriv ? roomCode : null }); }
  }
  // leave the lobby and close the own room (before searching / creating / joining; keepMatched = a game was found, keep presence)
  async function leave(keepMatched) {
    if (!keepMatched && presOn) setPresence('idle', { room: null });
    clearInterval(matchTimer); matchTimer = 0;
    lobbyUnsub && lobbyUnsub(); selfUnsub && selfUnsub();
    lobbyUnsub = selfUnsub = null;
    if (lobbyState) { lobbyState = null; await lobbyDrop(); }
    if (roomCode) { const c = roomCode, gid = roomGame; roomEnd(true); if (gid) setPost(gid, 'host').catch(() => {}); await roomDrop(c); roomEmit('closed'); }
  }

  // ---------------------------------------------------------------- games
  // 駒落ち (room games, 2026-12-09): 上手 (gote, w) moves first, but the record's first mover is always b (the published rules check
  // the order) — so 下手's page writes the placeholder PASS0 as the record's first token and the board's moves follow it
  const PASS0 = 'pass';
  const oOk = o => !!(o && window.OLRoom && OLRoom.ok(o));
  const USI_RE = /^([1-9][a-i][1-9][a-i]\+?|\+?[PLNSBRG]\*[1-9][a-i])$/;   // (+P*: マイクロ将棋 drops a piece on its back face)
  const moveCount = s => (s ? String(s).split(' ').filter(Boolean).length : 0);
  function watchGame(gid, cb) { setPresence('play', { room: null }); if (SEC) SEC.join(gid); return db.on('games/' + gid, cb); }
  // the sender is the side to move: subtract the time since the last move from its main time.
  // false = it already used main + byoyomi (the move is refused and the opponent may claim the win)
  function chargeClock(g) {
    if (!TC[g.tc]) return true;            // legacy record: fixed per-move limit, nothing to store
    const side = sideOf(g, uid), m = mainOf(g, side), el = Math.max(0, db.now() - (g.t || db.now()));
    if (el > m + TC[g.tc].byo + 1000) return false;
    g['m' + side] = Math.max(0, m - el) + (TC[g.tc].inc || 0);   // Fischer: + the increment
    return true;
  }
  // append a move; n = number of moves already played (guards against double sends / races)
  async function sendMove(gid, n, usi) {
    if (!USI_RE.test(usi) && !(usi === PASS0 && n === 0)) return false;   // (PASS0: 駒落ち — 下手's placeholder that opens the record)
    const r = await db.txn('games/' + gid, g => {
      if (g === null) return null;
      if (g.status !== 'play' || moveCount(g.moves) !== n) return;
      g.moves = g.moves ? g.moves + ' ' + usi : usi; if (!chargeClock(g)) return; g.t = db.stamp(), g.lm = uid; return g;
    });
    return r.committed;
  }
  const resign = gid => db.txn('games/' + gid, g => { if (g === null) return null; if (g.status !== 'play') return; g.status = 'resign'; g.loser = uid; return g; });
  const claimTimeout = (gid, oppUid) => db.txn('games/' + gid, g => { if (g === null) return null; if (g.status !== 'play' || db.now() - g.t < (TC[g.tc] ? mainOf(g, sideOf(g, oppUid)) + TC[g.tc].byo + GRACE : MOVE_LIMIT)) return; g.status = 'timeout'; g.loser = oppUid; return g; });
  // game ended on the board (mate, repetition, ...): win = winning colour (0 sente, 1 gote) or -1 for a draw; n = moves played
  const markOver = (gid, win, reason, n) => db.txn('games/' + gid, g => { if (g === null) return null; if (g.status !== 'play' || moveCount(g.moves) !== n) return; g.status = 'over'; g.win = win; g.reason = reason; return g; });

  // apply the rating change for my side once per game. score: 1 / .5 / 0
  // own: my own view of a game that ended on the board (null = not finished here → disputed). Secure protocol: OnlineSec settles
  // the linked game (both reports must agree; resign / timeout / abandon / agreed draw are decided by the record itself).
  async function applyResult(gid, game, score, own) {
    if (secure()) {
      const r = await SEC.settle(gid, game, game && game.status === 'over' ? (own === undefined ? (typeof secOwn === 'function' ? secOwn(game, score) : score) : own) : score);
      if (r.rated) profile = (await db.get('players/' + uid)) || profile;
      return r;
    }
    const opp = game.b === uid ? game.wr : game.br;
    let out = { old: profile.rating, now: profile.rating, rated: !!game.rated };
    const r = await db.txn('players/' + uid, p => {
      if (p === null) return null;
      if (p.last === gid) return;
      if (typeof p.rating !== 'number') p.rating = INITIAL;
      const nr = game.rated ? elo(p.rating, opp, score, p.games || 0) : p.rating;
      p.rating = nr; p.games = (p.games || 0) + (game.rated ? 1 : 0);
      if (game.rated) { if (score === 1) p.wins = (p.wins || 0) + 1; else if (score === 0) p.losses = (p.losses || 0) + 1; else p.draws = (p.draws || 0) + 1; }
      p.last = gid; return p;
    });
    if (r.committed && r.value) { out = { old: profile.rating, now: r.value.rating, rated: !!game.rated }; profile = r.value; cacheRt(); if (presOn) db.update('presence/' + uid, { rating: profile.rating }); }
    return out;
  }

  async function topPlayers(n = 20) {
    const all = await db.get('players') || {};
    return Object.entries(all).filter(([, p]) => p && p.games > 0).map(([id, p]) => ({ id, ...p, me: id === uid })).sort((a, b) => b.rating - a.rating).slice(0, n);
  }

  // ---------------------------------------------------------------- public chat (everyone online in this game; no private messages)
  // A ring of CHAT_N slots: chat/seq counts messages (transaction), message n goes to chat/msgs/<n % CHAT_N>, overwriting the oldest,
  // so the database never holds more than the latest CHAT_N messages.
  const CHAT_N = 20, CHAT_LEN = 100, CHAT_GAP = 3000;
  let chatLast = 0;
  const chatClean = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, CHAT_LEN).trim();
  function watchChat(cb) {
    return db.on('chat/msgs', v => cb(Object.values(v || {}).filter(m => m && typeof m.n === 'number' && typeof m.text === 'string').sort((a, b) => a.n - b.n).slice(-CHAT_N).map(m => ({ ...m, me: m.uid === uid }))));
  }
  // → { ok } | { ok: false, why: 'empty' | 'rate' | 'error', wait }
  async function sendChat(text) {
    text = chatClean(text);
    if (!text) return { ok: false, why: 'empty' };
    const now = Date.now();
    if (now - chatLast < CHAT_GAP) return { ok: false, why: 'rate', wait: CHAT_GAP - (now - chatLast) };
    chatLast = now;
    try {
      const r = await db.txn('chat/seq', n => (typeof n === 'number' ? n : 0) + 1);
      if (!r.committed || typeof r.value !== 'number') return { ok: false, why: 'error' };
      const msg = { n: r.value, uid, name: profile.name, text, t: db.stamp() };
      if (secure()) await db.update('/', { ['chat/msgs/' + (r.value % CHAT_N)]: msg, ['chatLast/' + uid]: db.stamp() });
      else await db.set('chat/msgs/' + (r.value % CHAT_N), msg);
      return { ok: true };
    } catch (e) { console.warn(e); return { ok: false, why: 'error' }; }
  }

  window.Online = {
    PASS0, available: !!CFG || MOCK, mock: MOCK, MOVE_LIMIT, INITIAL, TC, get TC_IDS() { return tcIds(); }, get fis() { return fisOn; }, tcOk, GRACE, CROSS_WAIT, tcOf, clockOf, ROOM_TTL, REMATCH_MS, CHAT_N, CHAT_LEN, CHAT_GAP, get roomTc() { return roomTc; }, get roomPriv() { return roomPriv; }, get room() { return db ? room() : null; },
    getGame: gid => db.get('games/' + gid), resumeRoom,
    init, setName, setPresence, watchPresence, watchRooms, watchLobby, enterLobby, createRoom, joinRoom, leave, leaveLobby, closeRoom, extendRoom, onRoom,
    setPost, requestRematch, answerRematch, expireRematch, watchChat, sendChat, roomGameOf, spectate, watchCount,
    watchGame, sendMove, moveCount, fetchGame: gid => db.get('games/' + gid), USI_RE, resign, claimTimeout, markOver, applyResult, topPlayers, elo,
    account, google, logout, onAuth, pull, push, cleanName, defaultName, localName, configured: !!CFG,
    get uid() { return uid; }, get profile() { return profile; }, get ready() { return !!(db && uid && profile); }, now: () => (db ? db.now() : Date.now()),
    get secure() { return secure(); }, secMsg: k => (window.OnlineSec ? OnlineSec.msg(k) : ''),
  };
})();

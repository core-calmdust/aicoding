window.maskMail = window.maskMail || (e => { e = String(e || ''); const i = e.indexOf('@'); if (i < 1) return e; const l = e.slice(0, i); return (l.length <= 2 ? l[0] : l.slice(0, 2)) + '***' + e.slice(i); });
/* キノコスイーパー — rankings. Shares the まいにち数独 Firebase project (everyday-sudoku), stored under mines/
   (rules: puzzle/sudoku/database.rules.json "mines": d = today's boards, s = ★ total, ta = time attack best times). Until the rules are published every call fails quietly and the page shows
   "rankings are being prepared"; nothing else depends on it. ?mock=1 uses an in-browser mock with rivals (tests). */
(function () {
'use strict';
const CFG = window.FIREBASE_CONFIG || null;
const MOCK = new URLSearchParams(location.search).has('mock');
const FB_VER = '10.12.2';
let db = null, uid = null, ready = null;
const loadScript = src => { const C = window.__fbScripts = window.__fbScripts || {}; return C[src] || (C[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); })); };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
function fbDB() {
  const f = firebase.database();
  return {
    set: (p, v) => f.ref(p).set(v),
    get: async p => (await f.ref(p).get()).val(),
    // asc: smallest first (times); otherwise largest first (stars)
    top: async (p, n, by, asc) => { const q = f.ref(p).orderByChild(by); const snap = await (asc ? q.limitToFirst(n) : q.limitToLast(n)).get(); const out = []; snap.forEach(c => { out.push(Object.assign({ uid: c.key }, c.val())); }); return asc ? out : out.reverse(); },
    better: async (p, by, v, asc) => (await (asc ? f.ref(p).orderByChild(by).endBefore(v) : f.ref(p).orderByChild(by).startAfter(v)).get()).numChildren(),
  };
}
function mockDB() {
  const K = 'mines-mockdb';
  const load = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } };
  const save = t => localStorage.setItem(K, JSON.stringify(t));
  const at = (t, p, mk) => { const ks = p.split('/'); let o = t; for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]]) { if (!mk) return [null, null]; o[ks[i]] = {}; } o = o[ks[i]]; } return [o, ks[ks.length - 1]]; };
  const list = p => { const [o, k] = at(load(), p); const v = o && o[k]; return v ? Object.entries(v).map(([u, x]) => Object.assign({ uid: u }, x)) : []; };
  const d = new Date(), pad = n => String(n).padStart(2, '0'), ymd = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const t0 = load();
  if (t0.__seed !== ymd) {
    const names = ['Lumi', 'もりこ', 'Sora', 'キノピー', 'Kai', 'Ari', 'りん', 'Noa', 'Moss', 'ZEN'];
    t0.mines = { d: { [ymd]: { e: {}, m: {}, h: {} } }, s: {}, ta: { s: {}, m: {}, l: {}, l2: {} } };
    names.forEach((n, k) => { const u = 'rival' + k; ['e', 'm', 'h'].forEach((x, j) => { t0.mines.d[ymd][x][u] = { n, i: 0, t: (14000 + k * 3100) * (j + 1) }; }); t0.mines.s[u] = { n, i: 0, s: 30 + k * 41 }; ['s', 'm', 'l'].forEach((x, j) => { t0.mines.ta[x][u] = { n, i: 0, t: (11000 + k * 2900) * (j + 1) * (j + 1) }; }); });
    t0.__seed = ymd; save(t0);
  }
  return {
    set: async (p, v) => { const t = load(); const [o, k] = at(t, p, true); o[k] = v; save(t); },
    get: async p => { const [o, k] = at(load(), p); return o ? (o[k] ?? null) : null; },
    top: async (p, n, by, asc) => list(p).filter(x => typeof x[by] === 'number').sort((a, b) => asc ? a[by] - b[by] : b[by] - a[by]).slice(0, n),
    better: async (p, by, v, asc) => list(p).filter(x => asc ? x[by] < v : x[by] > v).length,
  };
}
async function init() {
  if (ready) return ready;
  ready = (async () => {
    if (MOCK) { db = mockDB(); uid = localStorage.getItem('mines-mock-uid') || ('u' + Math.random().toString(36).slice(2, 10)); localStorage.setItem('mines-mock-uid', uid); return uid; }
    if (!CFG) throw new Error('not-configured');
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    await withTimeout(loadScript(base + 'firebase-app-compat.js'), 12000);
    await withTimeout(Promise.all([loadScript(base + 'firebase-auth-compat.js'), loadScript(base + 'firebase-database-compat.js')]), 12000);
    if (!firebase.apps.some(a => a.name === '[DEFAULT]')) firebase.initializeApp(CFG);
    if (window.OnlineSec) await OnlineSec.appCheck(firebase.app(), window.FIREBASE_APPCHECK_SITE_KEY, FB_VER);
    const auth = firebase.auth();
    const cur = await withTimeout(new Promise(res => { const off = auth.onAuthStateChanged(u => { off(); res(u); }); }), 8000);
    const u = auth.currentUser || cur || (await withTimeout(auth.signInAnonymously(), 10000)).user;
    uid = u.uid; db = fbDB(); return uid;
  })();
  ready.catch(() => { ready = null; });
  return ready;
}
const clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || '???';
window.MinesOnline = {
  get available() { return !!CFG || MOCK; },
  get uid() { return uid; },
  init,
  // today's puzzles: the first clear of the day counts (write once: a later time is not taken — 2026-12-07)
  async putDaily(date, k, v) {
    await init();
    const path = `mines/d/${date}/${k}/${uid}`, old = await db.get(path);
    if (old) return false;
    await db.set(path, { n: clean(v.n), i: v.i | 0, t: Math.max(1500, Math.round(v.t)) }); return true;
  },
  async putStars(v) { await init(); await db.set(`mines/s/${uid}`, { n: clean(v.n), i: v.i | 0, s: Math.max(0, Math.min(1800, v.s | 0)) }); },
  // time attack: the best time per size stays (the rules only accept a faster one)
  async putTA(k, v) { await init(); const path = `mines/ta/${k}/${uid}`, old = await db.get(path); if (old && old.t <= v.t) return false; await db.set(path, { n: clean(v.n), i: v.i | 0, t: Math.max(1500, Math.round(v.t)) }); return true; },
  async top(path, n = 50, by = 't', asc = true) { await init(); return db.top(path, n, by, asc); },
  async mine(path, by = 't', asc = true) { await init(); const me = await db.get(`${path}/${uid}`); if (!me) return null; return { me, rank: 1 + await db.better(path, by, me[by], asc) }; },
  get mock() { return MOCK; },
};
})();

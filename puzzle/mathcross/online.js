/* さんすうクロス — daily rankings on the まいにち数独 Firebase project (everyday-sudoku, the user allowed sharing it).
   Uses ../sudoku/firebase-config.js. Data lives under mx/ (rules: puzzle/sudoku/database.rules.json, the "mx" node):
     mx/d/<YYYY-MM-DD>/<e|m|h>/<uid> = { n: name ≤ 12, i: icon 0..999, t: ranked time ms (time + 30 s per hint), h: hints }  (write once)
     mx/s/<uid> = { n, i, s: stars in the stage book (0..600) }
     mx/sync/<uid> = { d: this game's save as JSON, t } (Google sign-in, owner only)
   Until the rules are published the writes are refused: everything here turns that into { off: true } and the page shows
   "rankings are being prepared" — nothing breaks. ?mock=1 uses an in-browser mock (localStorage) with a few rivals. */
(function () {
'use strict';
window.maskMail = window.maskMail || (e => { e = String(e || ''); const i = e.indexOf('@'); if (i < 1) return e; const l = e.slice(0, i); return (l.length <= 2 ? l[0] : l.slice(0, 2)) + '***' + e.slice(i); });   // the linked account, partly hidden
const CFG = window.FIREBASE_CONFIG || null;
const MOCK = /[?&]mock=1/.test(location.search);
const FB_VER = '10.12.2';
let db = null, uid = null, ready = null;
const within = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout: ' + what)), ms))]);
const loadScript = src => { const C = window.__fbScripts = window.__fbScripts || {}; return C[src] || (C[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); })); };
function firebaseDB() {
  const f = firebase.database();
  return {
    set: (p, v) => within(f.ref(p).set(v), 12000, 'set'),
    get: async p => (await within(f.ref(p).get(), 12000, 'get')).val(),
    top: async (p, key, n, asc) => { const q = asc ? f.ref(p).orderByChild(key).limitToFirst(n) : f.ref(p).orderByChild(key).limitToLast(n); const snap = await within(q.get(), 12000, 'top'); const out = []; snap.forEach(c => { out.push(Object.assign({ uid: c.key }, c.val())); }); return asc ? out : out.reverse(); },
    better: async (p, key, v, asc) => { const q = asc ? f.ref(p).orderByChild(key).endBefore(v) : f.ref(p).orderByChild(key).startAfter(v); return (await within(q.get(), 12000, 'better')).numChildren(); },
  };
}
function mockDB() {
  const K = 'mathcross-mockdb';
  const load = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } };
  const save = t => localStorage.setItem(K, JSON.stringify(t));
  const at = (t, p, mk) => { const ks = p.split('/'); let o = t; for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]]) { if (!mk) return [null, null]; o[ks[i]] = {}; } o = o[ks[i]]; } return [o, ks[ks.length - 1]]; };
  const list = p => { const [o, k] = at(load(), p); const v = o && o[k]; return v ? Object.entries(v).map(([u, x]) => Object.assign({ uid: u }, x)) : []; };
  const t0 = load(), d = new Date(), ymd = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  if (!t0.__seed || t0.__seed !== ymd) {
    t0.mx = { d: { [ymd]: { e: {}, m: {}, h: {} } }, s: {}, m: { [ymd.slice(0, 7)]: {} } };
    ['みかん', 'Sora', 'ねこまる', 'Lumi', 'たぬき', 'Kai', 'もち', 'Ari'].forEach((n, k) => { for (const lv of ['e', 'm', 'h']) t0.mx.d[ymd][lv]['r' + k] = { n, i: k, t: ({ e: 50000, m: 120000, h: 260000 }[lv]) + k * 17000, h: k % 2 }; t0.mx.s['r' + k] = { n, i: k, s: 40 + k * 33 }; t0.mx.m[ymd.slice(0, 7)]['r' + k] = { n, i: k * 37, s: 3200 - k * 310 }; });
    t0.__seed = ymd; save(t0);
  }
  return {
    set: async (p, v) => { const t = load(); const [o, k] = at(t, p, true); o[k] = v; save(t); },
    get: async p => { const [o, k] = at(load(), p); return o ? (o[k] ?? null) : null; },
    top: async (p, key, n, asc) => list(p).filter(x => typeof x[key] === 'number').sort((a, b) => (asc ? a[key] - b[key] : b[key] - a[key])).slice(0, n),
    better: async (p, key, v, asc) => list(p).filter(x => (asc ? x[key] < v : x[key] > v)).length,
  };
}
async function init() {
  if (ready) return ready;
  ready = (async () => {
    if (MOCK) { db = mockDB(); uid = localStorage.getItem('mathcross-mock-uid') || ('u' + Math.random().toString(36).slice(2, 10)); localStorage.setItem('mathcross-mock-uid', uid); return uid; }
    if (!CFG) throw new Error('not-configured');
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    await loadScript(base + 'firebase-app-compat.js');
    await Promise.all([loadScript(base + 'firebase-auth-compat.js'), loadScript(base + 'firebase-database-compat.js')]);
    if (!firebase.apps.some(a => a.name === '[DEFAULT]')) firebase.initializeApp(CFG);
    if (window.OnlineSec) await OnlineSec.appCheck(firebase.app(), window.FIREBASE_APPCHECK_SITE_KEY, FB_VER);
    const auth = firebase.auth();
    const cur = await within(new Promise(res => { const off = auth.onAuthStateChanged(u => { off(); res(u); }); }), 8000, 'auth').catch(() => auth.currentUser);
    // getRedirectResult can stall on some mobile browsers — don't let it block the rankings (the Google sign-in's redirect fallback)
    try { await within(auth.getRedirectResult(), 3000, 'redirect'); } catch (e) {}
    const u = auth.currentUser || cur || (await within(auth.signInAnonymously(), 10000, 'signin')).user;
    uid = u.uid; db = firebaseDB(); return uid;
  })();
  ready.catch(() => { ready = null; });
  return ready;
}
const clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || '???';
// permission_denied (rules not published yet) and the like → { off: true }
const denied = e => /permission|denied|PERMISSION/i.test(String(e && (e.code || e.message || e)));
async function guard(fn) { try { return await fn(); } catch (e) { return { off: true, denied: denied(e), err: String(e && e.message || e) }; } }
window.MathCrossOnline = {
  get available() { return !!CFG || MOCK; },
  mock: MOCK,
  init,
  // first clear of the day counts (write once); returns { ok } or { off }
  submitDaily: (date, lv, v) => guard(async () => {
    await init(); const path = `mx/d/${date}/${lv}/${uid}`;
    if (await db.get(path)) return { ok: false, dup: true };
    await db.set(path, { n: clean(v.n), i: v.i | 0, t: Math.max(5000, Math.round(v.t)), h: v.h | 0 }); return { ok: true };
  }),
  topDaily: (date, lv, n = 50) => guard(async () => { await init(); return { list: await db.top(`mx/d/${date}/${lv}`, 't', n, true), uid }; }),
  myDaily: (date, lv) => guard(async () => { await init(); const me = await db.get(`mx/d/${date}/${lv}/${uid}`); if (!me) return { me: null }; return { me, rank: 1 + await db.better(`mx/d/${date}/${lv}`, 't', me.t, true) }; }),
  putStars: v => guard(async () => { await init(); await db.set(`mx/s/${uid}`, { n: clean(v.n), i: v.i | 0, s: Math.max(0, Math.min(600, v.s | 0)) }); return { ok: true }; }),
  // monthly score (v7): mx/m/<yyyy-mm>/<uid> = { n, i, s } — the score only goes up
  putMonth: (ym, v) => guard(async () => { await init(); await db.set(`mx/m/${ym}/${uid}`, { n: clean(v.n), i: v.i | 0, s: Math.max(0, Math.min(9999999, v.s | 0)) }); return { ok: true }; }),
  topMonth: (ym, n = 50) => guard(async () => { await init(); return { list: await db.top(`mx/m/${ym}`, 's', n, false), uid }; }),
  myMonth: ym => guard(async () => { await init(); const me = await db.get(`mx/m/${ym}/${uid}`); if (!me) return { me: null }; return { me, rank: 1 + await db.better(`mx/m/${ym}`, 's', me.s, false) }; }),
  topStars: (n = 50) => guard(async () => { await init(); return { list: await db.top('mx/s', 's', n, false), uid }; }),
  /* Google sign-in and cloud sync (2026-12-03, like まいにち数独): the same Firebase project and the same sign-in as まいにち数独
     (one Google sign-in on this site serves both). This game's save goes to mx/sync/<uid> = { d: JSON ≤ 400 kB, t }. */
  account() { if (MOCK) return null; try { const u = firebase.auth().currentUser; return u && !u.isAnonymous ? { email: maskMail(u.email), name: u.displayName || '' } : null; } catch (e) { return null; } },
  // upgrades the anonymous account when possible; when the Google account already exists, this player's anonymous ranking
  // entries (paths) are removed and the existing account is used
  async google(paths) {
    if (MOCK) throw new Error('mock');
    await init();
    const auth = firebase.auth(), prov = new firebase.auth.GoogleAuthProvider();
    prov.setCustomParameters({ prompt: 'select_account' });
    const u = auth.currentUser;
    try { const r = u && u.isAnonymous ? await u.linkWithPopup(prov) : await auth.signInWithPopup(prov); uid = r.user.uid; return { uid, linked: true }; }
    catch (e) {
      if (e.code === 'auth/credential-already-in-use' || e.code === 'auth/email-already-in-use') {
        const cred = e.credential || firebase.auth.GoogleAuthProvider.credentialFromError(e);
        await Promise.all((paths || []).map(p => db.set(p + '/' + uid, null).catch(() => {})));
        const r = await auth.signInWithCredential(cred); uid = r.user.uid; return { uid, linked: false };
      }
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { await (u && u.isAnonymous ? u.linkWithRedirect(prov) : auth.signInWithRedirect(prov)); }
      throw e;
    }
  },
  async logout() { if (MOCK) return; await firebase.auth().signOut(); ready = null; uid = null; await init(); },
  async pull() { await init(); return db.get('mx/sync/' + uid); },
  async push(d) { await init(); return db.set('mx/sync/' + uid, { d, t: Date.now() }); },
};
})();

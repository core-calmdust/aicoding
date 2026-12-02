/* shared/chars/chars.js — 共通キャラ図鑑（まいにち数独・すぴーど数独・さんすうクロス・ひとふでライン、2026-12）
   One collection for the three puzzle games that share their coins. Spec: claude/shared-chars-spec.md.

   Data: shared/chars/roster.js (window.SharedCharsRoster / SharedCharsText) — append-only; a character's INDEX in the list
   is its number in every save (never reorder or delete). Images: shared/chars/img/<id>.webp (whole body, 320px) and
   <id>-b.webp (face close-up, 128px, for small icons).

   Who owns what — まいにち数独's save ('mainichi-sudoku-v1') is the master (it is cloud-synced):
     D.ch      { index: copies }     the shared characters owned
     D.prof.ch index | -1            the profile icon
     D.sk      { skinId: 1 }         the shared skins owned (shared/chars/skins.js)
     D.set.skin skinId               the worn skin
     D.mig2    { at, coins, rows, gift, seen }   the one-time retirement of the old characters (see migrate)
   The other games never write that save. They write the ledger ('atlas-sudoku-ledger'), which まいにち数独 folds into its
   save (takeLedger) on load, when its tab comes back and on the storage event:
     earn / spend / refund (coins), ch { id: +copies }, chMax { id: copies } (at least that many — idempotent),
     icon2 id (chose an icon), sk { skinId: 1 }, skin skinId (wore a skin), name
   What a game shows = SharedChars.view(): the sudoku save (as if already migrated) + the ledger.

   Ranking rows store a number `i` (Firebase rules: 0 ≤ i < 1000). num(index) = 600 + index for the first 400 (さんすうクロス's
   rows already used 600 + its roster index, and its 101 characters are the first 101 here), then index − 400 for the rest.
   fromNum(i) always gives a character to draw: numbers from before the renewal (the old sudoku 0–536) map to some character. */
(function () {
  'use strict';
  const RO = window.SharedCharsRoster || [], TX = window.SharedCharsText || { titles: {}, likes: {}, traits: {}, likeT: [] };
  const BASE = (() => { try { return new URL('./', document.currentScript.src).href; } catch (e) { return '../shared/chars/'; } })();
  const V = 5;   // bump when the images are re-rendered (3: the felt v4 look, 4: 170+ shapes, 5: faces kept clear, 2026-12-02)
  const RAR = ['N', 'R', 'SR', 'SSR', 'UR', 'SP'];
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const IDX = {}; RO.forEach((d, i) => { IDX[d.id] = i; });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ok = i => Number.isInteger(i) && i >= 0 && i < RO.length;
  const rarity = i => ok(i) ? RAR[RO[i].r] || 'N' : 'N';
  const lix = lang => Math.max(0, LANGS.indexOf(lang));
  const name = (i, lang) => ok(i) ? (RO[i].n[lang] || RO[i].n.en || RO[i].n.ja) : '';
  const title = (i, lang) => ok(i) && TX.titles[RO[i].t] ? TX.titles[RO[i].t][lix(lang)] || '' : '';
  const desc = (i, lang) => {
    if (!ok(i)) return ''; const d = RO[i], k = lix(lang);
    if (d.d) return d.d[lang] || d.d.en || '';   // a hand-written introduction wins
    return (TX.likeT[k] || '{x}').replace('{x}', (TX.likes[d.like] || [])[k] || '') + ([0, 2, 3].includes(k) ? '' : ' ') + ((TX.traits[d.tr] || [])[k] || '');
  };
  const src = (i, bust) => BASE + 'img/' + RO[i].id + (bust ? '-b' : '') + '.webp?v=' + V;
  // <img> of a character; o.bust = the face close-up (small icons), o.cls extra classes, o.eager = no lazy loading
  function img(i, o) {
    o = o || {};
    if (!ok(i)) return '';
    return `<img class="sci${o.bust ? ' bust' : ''}${o.cls ? ' ' + o.cls : ''}" src="${src(i, o.bust)}" alt="${esc(name(i, o.lang || 'ja'))}"${o.eager ? '' : ' loading="lazy"'} decoding="async" draggable="false">`;
  }
  const silhouette = i => ok(i) ? `<img class="sci sil" src="${src(i)}" alt="" loading="lazy" decoding="async" draggable="false">` : '';
  // gacha pools: SP (special: rewards, never in the gacha) and characters flagged nog (taken out of the gacha) are left out
  const POOL = {}; RAR.forEach(r => { POOL[r] = []; }); RO.forEach((d, i) => { if (!d.nog) POOL[RAR[d.r]].push(i); });
  const byRarity = r => RO.map((d, i) => RAR[d.r] === r ? i : -1).filter(i => i >= 0);
  const pool = r => r === 'SP' ? [] : POOL[r] || [];
  /* one gacha for characters and skins (2026-12-02, like the atlas): the rarity is drawn first, then one prize out of every
     character and every skin of that rarity, all equally likely. → { r, c: index } or { r, s: skinId } */
  function pick(r) {
    const sk = window.SharedSkins ? window.SharedSkins.pool(r) : [], ch = pool(r), n = ch.length + sk.length;
    if (!n) return null;
    const k = Math.floor(Math.random() * n);
    return k < ch.length ? { r, c: ch[k] } : { r, s: sk[k - ch.length] };
  }
  function pickDown(r) { const O = ['N', 'R', 'SR', 'SSR', 'UR']; let i = O.indexOf(r); for (; i >= 0; i--) { const x = pick(O[i]); if (x) return x; } return null; }
  const num = i => !ok(i) ? 0 : i < 400 ? 600 + i : i - 400;
  function fromNum(n) {
    n = n | 0; if (!RO.length) return -1;
    if (n >= 600 && n - 600 < RO.length) return n - 600;
    if (n >= 0 && n < 400 && n + 400 < RO.length) return n + 400;
    return ((n * 2654435761) >>> 0) % Math.min(RO.length, 400);   // a number from before the renewal: some character
  }
  // the book's number (display order, 2026-12-02): bodies interleaved so the same shape does not repeat side by side; saves keep the index
  const bookNo = i => ok(i) ? (RO[i].k || i + 1) : 0;
  const BOOK = RO.map((d, i) => i).sort((a, b) => bookNo(a) - bookNo(b));
  const bookOrder = () => BOOK.slice();
  const has = id => IDX[id] != null;
  const index = id => IDX[id] != null ? IDX[id] : -1;

  /* ---------- the old characters (まいにち数独 0–499, すぴーど数独's rewards 500–536): retired for coins, once ---------- */
  const OLD_RAR = id => id < 0 ? null : id < 250 ? 'N' : id < 400 ? 'R' : id < 470 ? 'SR' : id < 495 ? 'SSR' : id < 500 ? 'UR' : id < 537 ? 'SP' : null;
  const REFUND = { N: 1000, R: 1200, SR: 2000, SSR: 4000, UR: 8000, SP: 2000 };   // per character owned (copies do not count — they were paid back when drawn)
  function oldRefund(icons) {
    const rows = {}; let coins = 0, n = 0;
    for (const k in (icons || {})) { const r = OLD_RAR(+k); if (!r || !(+icons[k] > 0)) continue; rows[r] = rows[r] || [0, 0]; rows[r][0]++; rows[r][1] += REFUND[r]; coins += REFUND[r]; n++; }
    return { coins, rows, n };
  }
  const STARTERS = ['ichika', 'nikoro', 'mitsuba', 'enpi', 'keshiko', 'maruko'].map(index).filter(i => i >= 0);   // the first-time pick
  const GIFT = index('futaba');   // the apology present for players who had old characters (and their new icon)
  /* Retire the old characters of a sudoku save D (in place). Returns the record when coins were paid now, else null.
     Safe to call any number of times: once D.mig2 is set it only drops old characters that a merge brought back (no coins). */
  function migrate(D) {
    if (!D || typeof D !== 'object') return null;
    D.ch = D.ch && typeof D.ch === 'object' ? D.ch : {};
    D.prof = D.prof || {};
    if (D.mig2) { if (D.icons && Object.keys(D.icons).length) D.icons = {}; if (D.prof.ch == null) D.prof.ch = -1; return null; }
    const R = oldRefund(D.icons), had = R.n > 0;
    D.pts = Math.max(0, (+D.pts || 0) + R.coins);
    if (had && GIFT >= 0) D.ch[GIFT] = Math.max(1, D.ch[GIFT] | 0);
    if (D.prof.ch == null || !(D.ch[D.prof.ch] > 0)) D.prof.ch = had && GIFT >= 0 ? GIFT : (D.prof.ch != null && D.ch[D.prof.ch] > 0 ? D.prof.ch : -1);
    D.icons = {};
    D.mig2 = { at: Date.now(), coins: R.coins, n: R.n, rows: R.rows, gift: had && GIFT >= 0 ? GIFT : -1, seen: had ? 0 : 1 };
    return had ? D.mig2 : null;
  }

  /* ---------- the ledger (written by the games other than まいにち数独) ---------- */
  const SAVE = 'mainichi-sudoku-v1', LEDGER = 'atlas-sudoku-ledger';
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  /* The ledger is append-only (2026-12-01, gacha-econ): every write is its own key 'atlas-sudoku-ledger:<time>-<random>' holding
     only that change; まいにち数独 takes (reads + removes) each key once. Writers never read-modify-write a shared key, so a
     sudoku tab taking the ledger in the middle of two writes (tabs run in parallel) can't make a change count twice — the old
     single key could (measured: a pull's spend was taken twice). The old single key is still read and taken. */
  const LPFX = LEDGER + ':';
  const isLedgerKey = k => k === LEDGER || (typeof k === 'string' && k.startsWith(LPFX));
  function ledgerKeys() { const ks = []; if (typeof localStorage.key !== 'function') return localStorage.getItem(LEDGER) != null ? [LEDGER] : ks; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (isLedgerKey(k)) ks.push(k); } } catch (e) {} return ks.sort(); }
  // add one entry into a running total (numbers and character counts add up; the latest icon / skin / name wins)
  function addEntry(out, L) {
    for (const k of ['earn', 'spend', 'refund']) if (L[k]) out[k] = (out[k] | 0) + nn(L[k]);
    for (const m of ['ch', 'icons']) for (const id in (L[m] || {})) { out[m] = out[m] || {}; out[m][id] = (out[m][id] | 0) + nn(L[m][id]); }
    for (const id in (L.chMax || {})) { out.chMax = out.chMax || {}; out.chMax[id] = Math.max(out.chMax[id] | 0, nn(L.chMax[id])); }
    for (const k in (L.sk || {})) if (L.sk[k]) { out.sk = out.sk || {}; out.sk[k] = 1; }
    for (const k of ['icon2', 'skin', 'name', 'icon']) if (L[k] != null) out[k] = L[k];
    return out;
  }
  function ledger() { const out = {}; for (const k of ledgerKeys()) { const L = rd(k); if (L && typeof L === 'object') addEntry(out, L); } return out; }
  // the sudoku side: read and remove every pending entry, oldest first, and return their sum (null if none)
  function takeLedger() { const ks = ledgerKeys(); if (!ks.length) return null; const out = {}; for (const k of ks) { const L = rd(k); try { localStorage.removeItem(k); } catch (e) {} if (L && typeof L === 'object') addEntry(out, L); } return out; }
  let lseq = 0;
  function writeLedger(f) { const L = {}; f(L); L.at = Date.now(); const k = LPFX + Date.now().toString(36) + '-' + (++lseq).toString(36) + Math.random().toString(36).slice(2, 7); try { localStorage.setItem(k, JSON.stringify(L)); } catch (e) {} }
  const nn = v => Math.max(0, Math.floor(+v || 0));
  /* fold a ledger into a sudoku save (まいにち数独's takeLedger; also view()) */
  function applyLedger(D, L) {
    D.pts = Math.max(0, (+D.pts || 0) + nn(L.earn) + nn(L.refund) - nn(L.spend)); D.ptsAll = (+D.ptsAll || 0) + nn(L.earn);
    D.ch = D.ch || {}; D.sk = D.sk || {}; D.prof = D.prof || {}; D.set = D.set || {};
    for (const id in (L.ch || {})) { const i = index(id); if (i >= 0) D.ch[i] = (D.ch[i] | 0) + nn(L.ch[id]); }
    for (const id in (L.chMax || {})) { const i = index(id); if (i >= 0) D.ch[i] = Math.max(D.ch[i] | 0, nn(L.chMax[id])); }
    for (const k in (L.sk || {})) if (L.sk[k]) D.sk[k] = 1;
    // old-character ledgers from before the renewal (さんすうクロス v7–v8 wrote sudoku numbers): paid back like the retirement
    if (L.icons && D.mig2) D.pts += oldRefund(L.icons).coins;
    if (L.icon2 != null) { const i = index(L.icon2); if (i >= 0 && D.ch[i] > 0) D.prof.ch = i; }
    if (L.skin != null) D.set.skin = String(L.skin);
    if (L.name && !D.prof.name) D.prof.name = String(L.name).replace(/[\u0000-\u001f<>]/g, '').slice(0, 12);
    return D;
  }
  /* what the shared wallet looks like right now (sudoku save as if migrated + the ledger), for the games other than sudoku */
  function view() {
    const raw = rd(SAVE), D = raw && typeof raw === 'object' ? JSON.parse(JSON.stringify(raw)) : {};
    const sudoku = !!raw;
    D.pts = +D.pts || 0; D.prof = D.prof || {}; D.set = D.set || {};
    const mig = sudoku ? migrate(D) : (D.mig2 = { at: 0, coins: 0, n: 0, rows: {}, gift: -1, seen: 1 }, null);
    applyLedger(D, ledger());
    return { pts: D.pts, ch: D.ch || {}, sk: D.sk || {}, icon: D.prof.ch != null ? D.prof.ch : -1, skin: D.set.skin || '', name: D.prof.name || '', sudoku, mig: sudoku && D.mig2 && D.mig2.n ? D.mig2 : mig };
  }
  const ownedCount = ch => Object.keys(ch || {}).filter(k => ok(+k) && ch[k] > 0 && rarity(+k) !== 'SP').length;
  // the games other than sudoku: add characters (+1 copy each), choose the icon, wear a skin, own a skin
  const grant = ids => writeLedger(L => { L.ch = L.ch || {}; ids.forEach(i => { if (ok(i)) L.ch[RO[i].id] = (L.ch[RO[i].id] | 0) + 1; }); });
  const setIcon = i => { if (ok(i)) writeLedger(L => { L.icon2 = RO[i].id; }); };

  // keep a bracketed tail together (（1回分おとく） / (one pull cheaper)) so it never leaves one bracket alone on the next line; takes escaped HTML
  const nw = h => String(h).replace(/(（[^（）]*）|\([^()]*\))/g, '<span style="white-space:nowrap">$1</span>');
  window.SharedChars = {
    nw,
    list: RO, COUNT: RO.length, RAR, LANGS, V, BASE,
    ok, rarity, name, title, desc, img, silhouette, bookNo, bookOrder, pick, pickDown, byRarity, pool, num, fromNum, has, index, id: i => ok(i) ? RO[i].id : '',
    OLD_RAR, REFUND, oldRefund, migrate, STARTERS, GIFT,
    SAVE, LEDGER, isLedgerKey, ledger, takeLedger, writeLedger, applyLedger, view, ownedCount, grant, setIcon,
  };
})();

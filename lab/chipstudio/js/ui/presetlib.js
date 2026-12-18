/* BIT8YTE — the preset library (opened from the instrument list's book icon, inst.js presetDialog).
   12-17 こあ「プリセット集のUIをグラフィカルにカッコよく」: a browser of cards, each with a picture of its own sound.
   Every preset is rendered offline on the channel being edited (CS.presetRun: the note the audition plays, held as long,
   then its tail) a few at a time between frames, the cards on screen first; the picture is the sound's envelope (peak
   and RMS, mirrored) with the note-off marked, in the genre's colour. Above the cards, the deck: the preset picked, its
   waveform at a few cycles (the scope), the envelope large with a playhead while it is heard, the buttons to hear and add.
   The genres are tiles with a gauge of their share, the categories a list with icons. Keys: arrows move (and hear), Space
   hears, Enter adds; ↓ from the search goes to the cards. */
(function () {
'use strict';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const svg = d => '<svg viewBox="0 0 24 24">' + d + '</svg>';
// the categories' icons (24 × 24, drawn with the page's stroke)
const CAT_ICON = {
  all: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
  lead: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  bass: '<path d="M2 12c2.5-8 7.5-8 10 0s7.5 8 10 0"/>',
  pad: '<path d="M2 9c3.3-3 6.7-3 10 0s6.7 3 10 0M2 15c3.3-3 6.7-3 10 0s6.7 3 10 0"/>',
  keys: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 19v-5M15 19v-5"/><path d="M7.5 5v9h3V5M13.5 5v9h3V5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  brass: '<path d="M3 10h4l9-5v14l-9-5H3z"/><path d="M19.5 9c1.4 1.7 1.4 4.3 0 6"/>',
  arp: '<path d="M3 20h4v-4h4v-4h4V8h4V4h2"/>',
  kick: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>',
  snare: '<path d="M4 10c0-2.2 16-2.2 16 0v6c0 2.2-16 2.2-16 0z"/><path d="M4 10c0 2.2 16 2.2 16 0"/><path d="M6 3l5 5M18 3l-5 5"/>',
  hat: '<path d="M3 10c3-3.5 15-3.5 18 0z"/><path d="M3 14c3 3.5 15 3.5 18 0z"/><path d="M12 3v18"/>',
  cymbal: '<path d="M2 11c4-4.5 16-4.5 20 0z"/><path d="M12 11v10M9 21h6M12 3v3"/>',
  tom: '<path d="M5 7c0-2.2 14-2.2 14 0v10c0 2.2-14 2.2-14 0z"/><path d="M5 7c0 2.2 14 2.2 14 0"/>',
  perc: '<path d="M8.5 4h7l3.5 14h-14z"/><path d="M10 18v1.5a2 2 0 0 0 4 0V18M8 9h8"/>',
  fx: '<path d="M11 3l2 6.5L19.5 12 13 14.5 11 21l-2-6.5L2.5 12 9 9.5z"/><path d="M19 3v4M17 5h4"/>'
};
const catIcon = c => svg(CAT_ICON[c] || CAT_ICON.fx);
const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
};
const SR = 16000, COLS = 120, BLOCK = 512, BUDGET = 7;

/* ---------- the pictures: rendered by helpers (js/ui/pworker.js) side by side, else between frames; kept while the
   project is the same ---------- */
let cacheOf = null, cache = new Map();
const queue = [];   // { key, p, c, vel, A, cbs } waiting; the cards on screen go first
let busy = false, pool = null, poolFor = null, nextId = 1;
const running = new Map();   // id → job, at a helper
function keyOf(c, p, vel) { return c.id + '|' + p.fam + '|' + p.name + '|' + vel; }
function want(A, c, p, vel, cb, first) {
  if (cacheOf !== A.P) { cacheOf = A.P; cache = new Map(); queue.length = 0; }
  const k = keyOf(c, p, vel), got = cache.get(k); if (got) { cb(got); return; }
  let j = queue.find(x => x.key === k) || [...running.values()].find(x => x.key === k);
  if (!j) { j = { key: k, p, c, vel, A, cbs: [] }; queue.push(j); }
  if (!j.cbs.includes(cb)) j.cbs.push(cb);
  if (first && queue.includes(j)) { queue.splice(queue.indexOf(j), 1); queue.unshift(j); }
  feed();
}
function drop(cb) { for (const j of queue.concat([...running.values()])) { const i = j.cbs.indexOf(cb); if (i >= 0) j.cbs.splice(i, 1); } }
function done(j, pic) { if (pic) cache.set(j.key, pic); for (const cb of j.cbs) cb(pic); }
// the helpers: one fewer than the machine's threads, at most 4 (none where the browser has no workers)
const CORE = ['blip', 'apu', 'vrc6', 'vrc7', 'fds', 'mmc5', 'n163', 's5b', 'gb', 'pce', 'msx', 'fm4', 'sn76489', 'pcm', 'md', 'opn', 'x68k', 'sid', 'spc', 'paula', 'bubble', 'psx', 'engine', 'dmc', 'b8core', 'wasm', 'dac', 'render', 'model', 'presets'].map(n => 'js/core/' + n + '.js');
function src(path) { for (const s of document.scripts) if (s.src && new URL(s.src).pathname.endsWith('/' + path)) return s.src; return null; }
function helpers(A) {
  if (pool === false) return null;
  if (!pool) {
    const urls = CORE.map(src), me = src('js/ui/presetlib.js');
    if (!window.Worker || !me || urls.some(u => !u)) { pool = false; return null; }
    const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); pool = [];
    try {
      for (let i = 0; i < n; i++) {
        const w = new Worker(me.replace(/presetlib\.js(?=\?|$)/, 'pworker.js')); w.job = null; w.ready = false;
        w.onmessage = e => {
          const m = e.data;
          if (m.type === 'ready') { w.ready = true; feed(); return; }
          if (m.type === 'pic') { const j = running.get(m.id); running.delete(m.id); w.job = null; if (j) { if (m.err) console.warn('preset picture', j.p.name, m.err); done(j, m.pic || null); } feed(); }
        };
        w.onerror = ev => { console.warn('preset helper', ev.message); ev.preventDefault(); kill(); feed(); };
        w.postMessage({ type: 'init', scripts: urls }); pool.push(w);
      }
    } catch (x) { kill(); pool = false; return null; }
  }
  if (poolFor !== A.P) { poolFor = A.P; for (const w of pool) w.postMessage({ type: 'proj', proj: A.P }); }
  return pool;
}
// the helpers stopped (the dialog closed): what they were doing goes back to the queue for next time
function kill() {
  if (pool) for (const w of pool) w.terminate();
  for (const j of running.values()) queue.unshift(j); running.clear();
  pool = pool === false ? false : null; poolFor = null;
}
function feed() {
  while (queue.length && !queue[0].cbs.length) queue.shift();   // (nobody waits for it any more: its card scrolled away or the dialog closed)
  if (!queue.length) return;
  const ws = helpers(queue[0].A);
  if (!ws) { if (!busy) { busy = true; requestAnimationFrame(pump); } return; }
  for (const w of ws) {
    if (!w.ready || w.job) continue;
    let j; while ((j = queue.shift()) && !j.cbs.length) { /* skip */ } if (!j) break;
    const id = nextId++; running.set(id, j); w.job = id;
    w.postMessage({ type: 'job', id, ch: j.c.id, p: j.p, vel: j.vel, sr: SR });
  }
}
// no helpers: a few at a time between frames
function pump() {
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < BUDGET) {
    const j = queue[0];
    if (!j.cbs.length) { queue.shift(); continue; }
    if (!j.run) {
      try { j.run = CS.presetRun(j.A.P, j.c.id, j.p, j.vel, SR); } catch (e) { console.warn('preset picture', j.p.name, e); queue.shift(); continue; }
      j.N = Math.round(j.run.secs * SR); j.out = new Float32Array(j.N); j.R = j.run.two ? new Float32Array(j.N) : null; j.at = 0;
    }
    while (j.at < j.N && performance.now() - t0 < BUDGET) { const n = Math.min(BLOCK, j.N - j.at); j.run.r.render(j.out, n, j.at, j.R); j.at += n; }
    if (j.at >= j.N) { queue.shift(); if (j.run.r.free) j.run.r.free(); if (j.R && !j.run.sur) for (let i = 0; i < j.N; i++) j.out[i] = (j.out[i] + j.R[i]) * 0.5; const pic = CS.presetPicture(j.out, SR, j.p, j.run.secs, COLS); j.run = j.out = j.R = null; done(j, pic); }
  }
  if (queue.length) requestAnimationFrame(pump); else busy = false;
}

/* ---------- drawing ---------- */
function fit(cv) {
  const r = window.devicePixelRatio || 1, w = Math.max(1, Math.round(cv.clientWidth * r)), hh = Math.max(1, Math.round(cv.clientHeight * r));
  if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
  return [w, hh, r];
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
// the envelope, mirrored about the middle: the peaks faint, the RMS solid, the note-off a dotted line
function drawEnv(cv, pic, col, big) {
  const [W, H, r] = fit(cv), g = cv.getContext('2d'); g.clearRect(0, 0, W, H); if (!pic) return;
  const mid = H / 2, sc = (H / 2 - 3 * r) / Math.max(pic.top, 0.005), n = pic.pk.length, X = i => (i + 0.5) * W / n;
  const shape = (A, al, blur) => {
    g.beginPath(); g.moveTo(0, mid);
    for (let i = 0; i < n; i++) g.lineTo(X(i), mid - Math.min(mid - r, Math.max(r * 0.5, A[i] * sc)));
    g.lineTo(W, mid); for (let i = n - 1; i >= 0; i--) g.lineTo(X(i), mid + Math.min(mid - r, Math.max(r * 0.5, A[i] * sc)));
    g.closePath(); g.fillStyle = rgba(col, al); if (blur) { g.shadowColor = rgba(col, 0.55); g.shadowBlur = blur * r; } g.fill(); g.shadowBlur = 0;
  };
  shape(pic.pk, big ? 0.22 : 0.26, 0); shape(pic.rm, 0.9, big ? 10 : 6);
  g.fillStyle = rgba(col, 0.35); g.fillRect(0, Math.round(mid), W, Math.max(1, Math.round(r * 0.5)));
  if (pic.off < 1) { const x = Math.round(pic.off * W) + 0.5; g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = r; g.setLineDash([2 * r, 3 * r]); g.beginPath(); g.moveTo(x, 2 * r); g.lineTo(x, H - 2 * r); g.stroke(); g.setLineDash([]); }
}
// the scope: the wave itself (a line), or a drum's strike in columns when it has more samples than pixels
function drawScope(cv, pic, col) {
  const [W, H, r] = fit(cv), g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
  for (let k = 1; k < 6; k++) { const x = Math.round(k * W / 6) + 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let k = 1; k < 4; k++) { const y = Math.round(k * H / 4) + 0.5; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  if (!pic) return;
  const s = pic.sc, n = s.length; let m = 0; for (const v of s) m = Math.max(m, Math.abs(v)); const k = (H / 2 - 4 * r) / Math.max(m, 0.05), mid = H / 2;
  g.shadowColor = rgba(col, 0.8); g.shadowBlur = 8 * r; g.strokeStyle = col; g.lineWidth = 1.6 * r; g.lineJoin = 'round';
  g.beginPath();
  if (n > W * 1.5) { for (let x = 0; x < W; x++) { const a = Math.floor(x * n / W), b = Math.floor((x + 1) * n / W); let lo = 0, hi = 0; for (let i = a; i < b; i++) { if (s[i] < lo) lo = s[i]; if (s[i] > hi) hi = s[i]; } g.moveTo(x + 0.5, mid - hi * k); g.lineTo(x + 0.5, mid - lo * k + 0.5); } }
  else for (let i = 0; i < n; i++) { const x = i * W / (n - 1), y = mid - s[i] * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke(); g.shadowBlur = 0;
}

/* ---------- the dialog ---------- */
function open(panel, fam) {
  const A = panel.app, P = A.P, c = A.chan(), vel = A.S.vel || 100, G = CS.presetGenre;
  const all = CS.presetsFor(fam, c.hw || CS.hwOf(P));   // (a stack: the presets of the channel's own machine)
  const gens = CS.PRESET_GENRES.filter(g => all.some(p => G(p) === g));
  const st = panel.presetSt || (panel.presetSt = { gen: 'all', cat: 'all', sort: 'genre', q: '', pick: null });
  if (st.gen !== 'all' && !gens.includes(st.gen)) st.gen = 'all';
  const cn = k => T('pc_' + k), gn = g => T('pg_' + g);
  const colOf = el => (getComputedStyle(el).getPropertyValue('--g') || '#9aa3b2').trim();
  const have = p => A.P.insts.some(I => I.kind === p.fam && I.name === p.name);
  const nameParts = s => { const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(s); return m ? [m[1], m[2]] : [s, '']; };

  const body = h('div', 'plib'), top = h('div', 'plt'), tabs = h('div', 'plg'), side = h('div', 'pls'), list = h('div', 'pll'), deck = h('div', 'pld');
  // the top: the chip family, the search, the order, the help
  const fl = h('span', 'plf'); fl.innerHTML = '<i class="kg" data-k="' + CS.glyphOf(c.kind) + '"></i>'; fl.append(document.createTextNode(CS.famName(fam, c.hw)));
  const qw = h('label', 'plqw', ICON.find), q = h('input', 'plq'); q.type = 'search'; q.placeholder = T('presetSearch'); q.value = st.q; q.spellcheck = false; qw.append(q);
  const so = h('div', 'plso'); const sorts = [['genre', 'presetSortGenre'], ['cat', 'presetSortCat'], ['name', 'presetSortName']];
  for (const [v, k] of sorts) { const b = h('button', '', T(k)); b.dataset.v = v; b.onclick = () => { st.sort = v; draw(); }; so.append(b); }
  const hint = h('i', 'hq', '?'); hint.title = T('presetH');
  top.append(fl, qw, so);

  // the deck: the preset picked
  const dScope = h('canvas', 'pldsc'), dEnvW = h('div', 'pldew'), dEnv = h('canvas', 'pldev'), dPh = h('i', 'plph');
  dEnvW.append(dEnv, dPh);
  const dInfo = h('div', 'pldi'), dName = h('b', 'pldn'), dSub = h('div', 'plds');
  dInfo.append(dName, dSub);
  const dPlay = h('button', 'tb pldp', ICON.play + '<span>' + T('presetPlay') + '</span>'), dAdd = h('button', 'tb go pldp', ICON.plus + '<span>' + T('presetAdd') + '</span>');
  const dBtns = h('div', 'pldb'); dBtns.append(dPlay, dAdd);
  const scw = h('div', 'pldscw'); scw.append(dScope);
  deck.append(scw, dInfo, dEnvW, dBtns);

  let cards = [], pick = null, deckCb = null, playing = null, closed = false;
  const byP = new Map();
  const showDeck = () => {
    const p = pick; deck.classList.toggle('empty', !p); if (!p) { dName.textContent = ''; dSub.innerHTML = ''; drawEnv(dEnv, null); drawScope(dScope, null); return; }
    deck.dataset.g = G(p); const col = colOf(deck), [n1, n2] = nameParts(p.name);
    dName.textContent = n1; if (n2) { const s = h('small', '', ''); s.textContent = n2; dName.append(s); }
    dSub.innerHTML = '';
    const gt = h('span', 'plgtag'); gt.dataset.g = G(p); gt.textContent = gn(G(p));
    const ct = h('span', 'plctag', catIcon(p.cat)); ct.append(document.createTextNode(cn(p.cat)));
    dSub.append(gt, ct); if (have(p)) { const o = h('span', 'plhave', ICON.ok); o.title = T('presetAdd'); dSub.append(o); }
    if (deckCb) drop(deckCb);
    deckCb = pic => { if (pick !== p || closed) return; drawEnv(dEnv, pic, col, true); drawScope(dScope, pic, col); deck.pic = pic; };
    deck.pic = null; drawEnv(dEnv, null); drawScope(dScope, null, col);
    want(A, c, p, vel, deckCb, true);
  };
  const select = (p, scroll) => {
    pick = p; st.pick = p ? p.name : null; A.keyInst = p ? tryOf(p) : null;   // (the keys, MIDI or the PC's, play the one picked)
    for (const el of cards) el.classList.toggle('cur', el.p === p);
    const el = cards.find(x => x.p === p); if (el && scroll) el.scrollIntoView({ block: 'nearest' });
    showDeck();
  };
  // a sweep over the card and the deck as long as the note and its tail
  const sweep = (el, p) => {
    for (const x of list.querySelectorAll('.pc.play')) x.classList.remove('play');
    const secs = CS.presetHearMs(p) / 1000 + 0.55;
    const run = (box, ph) => { box.style.setProperty('--dur', secs + 's'); ph.style.animation = 'none'; void ph.offsetWidth; ph.style.animation = ''; box.classList.add('play'); };
    if (el) run(el, el.querySelector('.plph'));
    run(deck, dPh);
    clearTimeout(playing); playing = setTimeout(() => { if (el) el.classList.remove('play'); deck.classList.remove('play'); }, secs * 1000 + 40);
  };
  const tryOf = p => ({ name: p.name, kind: p.fam, layers: p.fam === 'brr' || p.fam === 'paula' || p.fam === 'vag' ? CS.spcLayers(A.P, p.layers, true, p.fam) : p.layers });
  const hear = p => {
    A.ensureAudio();
    A.audition(tryOf(p), p.p != null ? p.p : 60, CS.presetHearMs(p), true);
    sweep(cards.find(x => x.p === p), p);
  };
  const take = p => {
    let k = -1; A.editProj(() => { A.P.insts.push(CS.presetInst(A.P, p)); k = A.P.insts.length - 1; panel.S.inst = k; panel.S.layer = 0; });
    A.instPicked(); if (p.fam === 'brr' || p.fam === 'paula' || p.fam === 'vag') A.sendChips(); A.toast(T('presetAdded', { n: p.name }));
    const el = cards.find(x => x.p === p); if (el) { el.classList.add('have', 'added'); setTimeout(() => el.classList.remove('added'), 650); }
    if (pick === p) showDeck();
  };
  dPlay.onclick = () => { if (pick) hear(pick); };
  dAdd.onclick = () => { if (pick) take(pick); };

  // the cards' pictures as they come into view
  // a card is drawn at its size; one out of view is not laid out (content-visibility), so it is drawn when it comes in
  const paint = el => { if (!el.pic) return; if (!el.cv.clientWidth) { el.stale = true; return; } el.stale = false; drawEnv(el.cv, el.pic, colOf(el), false); };
  const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && e.target.stale) paint(e.target); }, { root: list });
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      const el = e.target;
      if (!e.isIntersecting) { if (el.drawn && !el.pic && el.cb) { drop(el.cb); el.drawn = false; } continue; }   // (scrolled past before its picture came: the ones now in view go first)
      if (el.drawn) continue; el.drawn = true;
      el.cb = pic => { if (closed) return; el.pic = pic; paint(el); el.classList.add('ready'); };
      want(A, c, el.p, vel, el.cb);
    }
  }, { root: list, rootMargin: '160px 0px' });
  const ro = new ResizeObserver(() => { for (const el of cards) paint(el); if (deck.pic) { const col = colOf(deck); drawEnv(dEnv, deck.pic, col, true); drawScope(dScope, deck.pic, col); } });

  const card = p => {
    const el = h('div', 'pc' + (have(p) ? ' have' : '')); el.dataset.g = G(p); el.p = p;
    const [n1, n2] = nameParts(p.name);
    const art = h('div', 'pcart'), cv = h('canvas', 'pcw'), ph = h('i', 'plph'); art.append(cv, ph); el.cv = cv;
    const foot = h('div', 'pcf'), ic = h('i', 'pci', catIcon(p.cat)), nm = h('b', 'pcn'); nm.textContent = n1; ic.title = cn(p.cat);
    if (n2) { const s = h('small', '', ''); s.textContent = n2; nm.append(s); }
    nm.title = p.name + (p.src ? '\n' + p.src : '');
    foot.append(ic, nm, h('i', 'pchv', ICON.ok));
    const acts = h('div', 'pca'), pb = h('button', 'pcb', ICON.play), ab = h('button', 'pcb add', ICON.plus); pb.title = T('presetPlay'); ab.title = T('presetAdd');
    pb.onclick = e => { e.stopPropagation(); select(p); hear(p); }; ab.onclick = e => { e.stopPropagation(); select(p); take(p); };
    acts.append(pb, ab);
    if (st.gen === 'all' && st.sort !== 'genre') { const gt = h('span', 'pcg'); gt.textContent = gn(G(p)); art.append(gt); }
    el.append(art, foot, acts);
    el.onclick = () => { select(p); hear(p); }; el.ondblclick = () => take(p);
    return el;
  };

  const draw = () => {
    for (const b of so.children) b.classList.toggle('on', b.dataset.v === st.sort);
    const words = st.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hit = p => words.every(w => (p.name + ' ' + cn(p.cat) + ' ' + gn(G(p)) + ' ' + G(p) + ' ' + p.cat).toLowerCase().includes(w));
    const found = all.filter(hit), inGen = found.filter(p => st.gen === 'all' || G(p) === st.gen);
    // the genres: tiles with a gauge of their share of what is found
    tabs.innerHTML = ''; tabs.style.setProperty('--n', gens.length + 1); const most = Math.max(1, ...gens.map(g => found.filter(p => G(p) === g).length));
    for (const g of ['all', ...gens]) {
      const k = g === 'all' ? found.length : found.filter(p => G(p) === g).length;
      const b = h('button', 'plgt' + (st.gen === g ? ' on' : '') + (k ? '' : ' none')); b.dataset.g = g;
      const gauge = h('i', 'plgg'); gauge.style.setProperty('--w', g === 'all' ? '100%' : Math.round(100 * k / most) + '%');
      const nm = g === 'all' ? T('presetAllGenres') : gn(g), row = h('span', 'plgb'); row.append(gauge, h('em', '', String(k))); b.title = nm;
      b.append(h('span', 'plgn', ''), row); b.firstChild.textContent = nm;
      b.onclick = () => { st.gen = g; st.cat = 'all'; draw(); }; tabs.append(b);
    }
    const cats = CS.PRESET_CATS.filter(k => inGen.some(p => p.cat === k)); if (st.cat !== 'all' && !cats.includes(st.cat)) st.cat = 'all';
    side.innerHTML = '';
    for (const k of ['all', ...cats]) {
      const n = inGen.filter(p => k === 'all' || p.cat === k).length;
      const b = h('button', 'plc' + (st.cat === k ? ' on' : ''), catIcon(k)); b.append(h('span', '', k === 'all' ? T('presetAll') : cn(k)), h('em', '', String(n)));
      b.onclick = () => { st.cat = k; draw(); }; side.append(b);
    }
    for (const el of cards) { io.unobserve(el); seen.unobserve(el); if (el.cb) drop(el.cb); }
    list.innerHTML = ''; cards = []; byP.clear();
    let L = inGen.filter(p => st.cat === 'all' || p.cat === st.cat);
    const byName = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }), byCat = (a, b) => CS.PRESET_CATS.indexOf(a.cat) - CS.PRESET_CATS.indexOf(b.cat), byGen = (a, b) => CS.PRESET_GENRES.indexOf(G(a)) - CS.PRESET_GENRES.indexOf(G(b));
    L = L.slice().sort(st.sort === 'name' ? byName : st.sort === 'cat' ? (a, b) => byCat(a, b) || byGen(a, b) || byName(a, b) : (a, b) => byGen(a, b) || byCat(a, b) || byName(a, b));
    if (!L.length) { list.append(h('p', 'pln', T('presetNone'))); select(null); return; }
    let lastG = null, lastC = null;
    for (const p of L) {
      if (st.sort === 'genre' && G(p) !== lastG) { lastG = G(p); lastC = null; if (st.gen === 'all') { const hd = h('h5', 'plgh'); hd.dataset.g = lastG; hd.append(h('span', '', '')); hd.firstChild.textContent = gn(lastG); hd.append(h('em', '', String(L.filter(x => G(x) === lastG).length))); list.append(hd); } }
      if (st.sort === 'cat' && p.cat !== lastC) { lastC = p.cat; const hd = h('h6', '', catIcon(p.cat)); hd.append(document.createTextNode(cn(p.cat))); list.append(hd); }
      const el = card(p); cards.push(el); byP.set(p, el); list.append(el); io.observe(el); seen.observe(el);
    }
    const keep = L.find(p => p.name === st.pick) || L[0]; select(keep, true);
  };

  // keys: the arrows move through the cards (and hear the one reached), Space hears, Enter adds
  const step = dir => {
    if (!cards.length) return; const cur = cards.find(x => x.p === pick) || cards[0];
    let nx = null;
    if (dir === 'l' || dir === 'r') nx = cards[Math.max(0, Math.min(cards.length - 1, cards.indexOf(cur) + (dir === 'r' ? 1 : -1)))];
    else {
      const a = cur.getBoundingClientRect(), cx = a.left + a.width / 2, down = dir === 'd';
      const rows = cards.map(el => [el, el.getBoundingClientRect()]).filter(([, b]) => (down ? b.top > a.top + 4 : b.top < a.top - 4));
      if (rows.length) { const ty = down ? Math.min(...rows.map(([, b]) => b.top)) : Math.max(...rows.map(([, b]) => b.top)); let best = Infinity; for (const [el, b] of rows) if (Math.abs(b.top - ty) < 4) { const d = Math.abs(b.left + b.width / 2 - cx); if (d < best) { best = d; nx = el; } } }
    }
    if (nx && nx !== cur) { select(nx.p, true); hear(nx.p); } else if (!pick && nx) select(nx.p, true);
  };
  const keys = e => {
    const inQ = e.target === q, K = e.key;
    if (K === 'Escape') { if (inQ && q.value) { q.value = ''; st.q = ''; draw(); } else document.getElementById('dlg').hidden = true; e.preventDefault(); e.stopPropagation(); return; }
    if (inQ && K !== 'ArrowDown' && K !== 'Enter') return;
    if (inQ && (K === 'ArrowDown' || K === 'Enter')) { e.preventDefault(); e.stopPropagation(); list.focus({ preventScroll: true }); if (K === 'Enter' && pick) hear(pick); return; }
    const M = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
    if (M[K]) { e.preventDefault(); e.stopPropagation(); step(M[K]); return; }
    if (K === ' ') { e.preventDefault(); e.stopPropagation(); if (pick) hear(pick); return; }
    if (K === 'Enter') { e.preventDefault(); e.stopPropagation(); if (pick) take(pick); return; }
    const k = A.pcKey(e.code);   // the PC keyboard is a piano for the preset picked (Z row from C4, Q row from C5; let go in the page's keyup)
    if (k != null && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && pick) A.midi.noteOn(k, A.S.vel); return; }
    if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
  };
  body.addEventListener('keydown', keys);
  list.tabIndex = 0;
  q.oninput = () => { st.q = q.value; if (st.q.trim()) st.cat = 'all'; draw(); };

  const main = h('div', 'plm'), right = h('div', 'plr2'); right.append(deck, list); main.append(side, right);
  body.append(top, tabs, main);
  const C = A.dialog('PRESET', body, [[T('close')]]); C.classList.add('wide', 'presets'); C.querySelector('h3').append(hint);
  draw(); ro.observe(list); ro.observe(deck);
  // the dialog closed (by a button, a click outside or another dialog in its place): stop the pictures
  const D = document.getElementById('dlg');
  const mo = new MutationObserver(() => { if (D.hidden || !body.isConnected) { closed = true; A.keyInst = null; A.midi.allOff(); io.disconnect(); seen.disconnect(); ro.disconnect(); mo.disconnect(); for (const el of cards) if (el.cb) drop(el.cb); if (deckCb) drop(deckCb); clearTimeout(playing); kill(); } });
  mo.observe(D, { attributes: true, attributeFilter: ['hidden'] }); mo.observe(C, { childList: true });
  setTimeout(() => q.focus({ preventScroll: true }), 30);
}
window.StudioPresetLib = { open, CAT_ICON };
})();

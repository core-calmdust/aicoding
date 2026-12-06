#!/usr/bin/env node
/* にょろろんアナゴン — the strict UI audit (2026-12-05 ユーザー「きちんとUIは精査、評価基準を高くして」). Every screen (home, stage list, a level,
   play, the result card, settings, the rule course, gacha, the character book, rankings) at PC 1920×1080 / 1440×900, tablet 1024×768 and an
   iPhone 13, both looks (ひる / よる), and in de / ar / ru / hi on the main screens. Measures, per screen:
   - centre: the main thing (the room / the card / the dialog / the page column) against the window's centre (±4 px)
   - overlap: plates, buttons and cards that cross each other (not one inside the other; an overlay over what is under it is allowed)
   - overflow: the page wider than the window, text cut by its box
   - type: text under 13 px on PC (12 on a phone), the play screen's body text under 16 px on PC
   - contrast: text against its plain background under WCAG AA (4.5, large text 3)
   - tap: buttons and links under 44 px in either side (their ::after hit area counts)
   node nobiru/tools/uiaudit.js [out dir]   (UA_W=1440,390 UA_T=day UA_L=ja,de to pick) → prints the issues and a score per criterion. */
'use strict';
const W = require('./pw.js'), fs = require('fs');
const OUT = process.argv[2] || '/tmp/nobi-ui'; fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.UA_SZ ? process.env.UA_SZ.split(',').map(x => x.split('x').map(Number)).map(([w, h]) => [w, h, w < 760 ? 3 : w <= 1024 ? 2 : 1]) : [[1920, 1080, 1], [1440, 900, 1], [1024, 768, 2], [390, 844, 3]]).filter(([w]) => !process.env.UA_W || process.env.UA_W.split(',').includes(String(w)));
const TONES = (process.env.UA_T || 'day,night').split(',');
const LANGS = (process.env.UA_L || 'ja,de,ar,ru,hi').split(',');
const ALL = (process.env.UA_S || 'home,stages,level,play,clear,lvdone,settings,rules,gacha,zukan,rank,flow').split(','), MAIN = ['home', 'play', 'clear', 'settings', 'level'];
function audit(o) {
  const out = { center: [], overlap: [], overflow: [], type: [], contrast: [], tap: [] };
  const vis = e => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + (e.textContent ? ' «' + e.textContent.trim().slice(0, 14) + '»' : '');
  const phone = innerWidth < 760, wide = innerWidth >= 1000 && innerHeight >= 560;
  const scrolledAway = e => { const r = e.getBoundingClientRect(), cy = (r.top + r.bottom) / 2, cx = (r.left + r.right) / 2; for (let p = e.parentElement; p; p = p.parentElement) { const ps = getComputedStyle(p); if (/auto|scroll/.test(ps.overflowY + ps.overflowX) && p !== document.documentElement && p !== document.body) { const q = p.getBoundingClientRect(); return { inside: true, away: cy < q.top || cy > q.bottom || cx < q.left || cx > q.right }; } } return { inside: false, away: false }; };
  const ov = !document.getElementById('clearOv').hidden ? document.querySelector('#clearOv .cbox') : !document.getElementById('mw').hidden ? document.querySelector('#mw .modal') : !document.getElementById('rulesWrap').hidden ? document.querySelector('#rulesWrap .modal') : null;
  const scope = ov || document.querySelector('.screen:not([hidden])') || document.body;
  // centre
  const cx = document.documentElement.clientWidth / 2; let main = null, what = '';
  if (ov) { main = ov; what = 'dialog'; }
  else if (document.body.dataset.screen === 'play' && window.NobiApp && NobiApp.board && NobiApp.board.puzzle) { const B = NobiApp.board, m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(); const c = r.left + m.x0 + m.cs * B.puzzle.w / 2; out.centerVal = +(c - cx).toFixed(1); what = 'room'; }
  else { main = document.querySelector('.screen:not([hidden]) .hwrap, .screen:not([hidden]) .lwrap'); what = 'column'; }
  if (main) { const r = main.getBoundingClientRect(); out.centerVal = +((r.left + r.right) / 2 - cx).toFixed(1); }
  if (out.centerVal != null && Math.abs(out.centerVal) > 4) out.center.push(`${what} off centre by ${out.centerVal}px`);
  // overlap of plates (siblings in the layout, not nested)
  const PL = '.card,.pbar,.ppal,.pnote,.pctl,.tabs,.lv,.stt,.dcard,.top,.cbox,.btn,.ib,.cb,.segs,.ccoin,.sgbar';
  const plates = [...scope.querySelectorAll(PL)].filter(vis);
  if (!ov && document.body.dataset.screen === 'play') { const tp = document.querySelector('header.top'); if (tp && vis(tp)) plates.push(tp); }
  const pinned = e => { for (let p = e; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'sticky' || ps === 'fixed') return true; } return false; };   /* (a sticky bar over the list scrolling under it is meant) */
  for (let i = 0; i < plates.length; i++) for (let j = i + 1; j < plates.length; j++) { const a = plates[i], b = plates[j]; if (a.contains(b) || b.contains(a)) continue; if (pinned(a) !== pinned(b)) continue;
    const A = a.getBoundingClientRect(), B2 = b.getBoundingClientRect(); const ix = Math.min(A.right, B2.right) - Math.max(A.left, B2.left), iy = Math.min(A.bottom, B2.bottom) - Math.max(A.top, B2.top);
    if (ix > 3 && iy > 3) out.overlap.push(`${name(a)} × ${name(b)} (${Math.round(ix)}×${Math.round(iy)})`); }
  // the room against the plates
  if (!ov && document.body.dataset.screen === 'play' && window.NobiApp && NobiApp.board && NobiApp.board.puzzle) { const B = NobiApp.board, m = B.metrics, r = document.getElementById('pBoardWrap').getBoundingClientRect(), fr = m.cs * 10 / 16;
    const R = { left: r.left + m.x0 - fr, top: r.top + m.y0 - fr, right: r.left + m.x0 + m.cs * B.puzzle.w + fr, bottom: r.top + m.y0 + m.cs * B.puzzle.h + fr };
    for (const p of plates) { if (p.closest('#pBoardWrap') && !p.closest('.ppal')) continue; const A = p.getBoundingClientRect(); const ix = Math.min(A.right, R.right) - Math.max(A.left, R.left), iy = Math.min(A.bottom, R.bottom) - Math.max(A.top, R.top); if (ix > 3 && iy > 3) out.overlap.push(`the room × ${name(p)}`); } }
  // overflow
  if (document.documentElement.scrollWidth > innerWidth + 1) out.overflow.push(`page ${document.documentElement.scrollWidth}px wide`);
  for (const e of scope.querySelectorAll('button, .btn, b, span, small, h2, h3, h4, label, a, p')) { if (!vis(e) || !e.childNodes.length) continue; const s = getComputedStyle(e); if (s.overflow === 'visible' && s.textOverflow !== 'ellipsis') { if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && s.display !== 'inline' && !/scroll|auto/.test(s.overflowX)) { const p = e.parentElement; if (p && e.getBoundingClientRect().right > p.getBoundingClientRect().right + 2 && getComputedStyle(p).overflow !== 'visible') out.overflow.push(`${name(e)} runs out of its box`); } continue; }
    if (e.scrollWidth > e.clientWidth + 1 && !/scroll|auto/.test(s.overflowX)) out.overflow.push(`${name(e)} cut (${e.scrollWidth}>${e.clientWidth})`); }
  // type, contrast
  // any CSS colour (oklch, color-mix …) → sRGB through a 1-pixel canvas
  const cv1 = document.createElement('canvas'); cv1.width = cv1.height = 1; const g1 = cv1.getContext('2d', { willReadFrequently: true });
  const lum = c => { if (!c || c === 'transparent') return null; g1.clearRect(0, 0, 1, 1); g1.fillStyle = '#000'; g1.fillStyle = c; g1.fillRect(0, 0, 1, 1); const d = g1.getImageData(0, 0, 1, 1).data; if (!d[3]) return { L: 0, a: 0 };
    const [r, g, b] = [d[0], d[1], d[2]].map(v => { v = v / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return { L: .2126 * r + .7152 * g + .0722 * b, a: d[3] / 255 }; };
  // (2026-12-06) a pixel box (border-image … fill, app.js pxBoxes) has no background colour: its face is the commonest fill of its 12 × 12 dots
  const boxFace = s => { const m = /^url\("data:image\/svg\+xml,([^"]+)"\)/.exec(s.borderImageSource || ''); if (!m) return null; const n = {}; let best = null; for (const x of decodeURIComponent(m[1]).matchAll(/fill="(rgb\([^)]+\))"/g)) { n[x[1]] = (n[x[1]] || 0) + 1; if (!best || n[x[1]] > n[best]) best = x[1]; } return best ? lum(best) : null; };
  const bgOf = e => { for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); const bf = boxFace(s); if (bf) return bf; if (s.backgroundImage && s.backgroundImage !== 'none' && !/^linear-gradient\(rgba?\(255, 255, 255, 0\.1/.test(s.backgroundImage)) return null; const l = lum(s.backgroundColor); if (l && l.a > .85) return l; } return null; };
  const seen = new Set();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const tn = walker.currentNode; if (!tn.textContent.trim()) continue; const e = tn.parentElement; if (!e || seen.has(e) || !vis(e)) continue; seen.add(e); if (e.closest('svg, canvas, .aqfx, [aria-hidden="true"]')) continue; const deco = !!e.closest('.cstars, .tabs button');   /* (the tabs' pill is a separate element under the label: its contrast is checked by eye) */
    const s = getComputedStyle(e), fz = parseFloat(s.fontSize), min = phone ? 12 : 13;
    if (fz < min - .05) out.type.push(`${name(e)} ${fz.toFixed(1)}px`);
    if (wide && e.closest('#play .pnote, #play .ppal .prm')) { if (fz < 16) out.type.push(`play body ${name(e)} ${fz.toFixed(1)}px < 16`); }
    if (deco || +s.opacity < .5 || (e.closest('[disabled]'))) continue;
    const fg = lum(s.color), bg = bgOf(e); if (!fg || !bg || fg.a < .5) continue;
    const ratio = (Math.max(fg.L, bg.L) + .05) / (Math.min(fg.L, bg.L) + .05), large = fz >= 24 || (fz >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) out.contrast.push(`${name(e)} ${ratio.toFixed(2)}`); }
  // tap
  for (const e of scope.querySelectorAll('button, a[href], [role=tab], [role=radio], input')) { if (!vis(e) || e.disabled) continue; if (e.closest('.hfr-prog, .mcal, .dd, .top .brand')) continue; const r = e.getBoundingClientRect(); let w = r.width, h = r.height; const af = getComputedStyle(e, '::after'); if (af.content && af.content !== 'none' && af.position === 'absolute') { w = Math.max(w, parseFloat(af.width) || 0); h = Math.max(h, parseFloat(af.height) || 0); }
    if (w < 43.5 || h < 43.5) out.tap.push(`${name(e)} ${Math.round(w)}×${Math.round(h)}`); }
  // clipping: text pushed off the window or cut by a box that hides overflow (review 3: the guide cut at the bottom)
  out.clip = [];
  for (const e of scope.querySelectorAll('p, span, b, small, h2, h3, h4, button, a, label, em, i')) { if (!e.childNodes.length || !e.textContent.trim() || !vis(e) || e.closest('svg, .aqfx, [aria-hidden="true"]')) continue; const r = e.getBoundingClientRect();
    if (!scrolledAway(e).inside && (r.right > innerWidth + 1 || r.left < -1 || (r.bottom > innerHeight + 1 && !ov && document.body.dataset.screen === 'play'))) out.clip.push(`${name(e)} off the window`);
    for (let p = e.parentElement; p && p !== scope.parentElement; p = p.parentElement) { const ps = getComputedStyle(p); if (/auto|scroll/.test(ps.overflowY + ps.overflowX)) break; if (/hidden|clip/.test(ps.overflow + ps.overflowY + ps.overflowX)) { const q = p.getBoundingClientRect(); if (r.bottom > q.bottom + 2 || r.right > q.right + 2 || r.top < q.top - 2 || r.left < q.left - 2) { out.clip.push(`${name(e)} cut by ${name(p).slice(0, 30)}`); } break; } } }
  if (document.body.dataset.screen === 'play' && !ov && document.documentElement.scrollHeight > innerHeight + 2) out.clip.push(`play page ${document.documentElement.scrollHeight}px tall`);
  // (review 4) things cut inside a plate (an icon button pushed out of a clipped plate) and the result card's buttons out of reach
  for (const e of scope.querySelectorAll('#play .pside button, #play .pside svg, #play .pcol2 button, #play .pctl button, .cbox .cact .btn')) { if (!e.getClientRects().length) continue; const r = e.getBoundingClientRect();
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p); if (/hidden|clip|auto|scroll/.test(ps.overflow + ps.overflowY + ps.overflowX)) { const q = p.getBoundingClientRect(); if (r.bottom > q.bottom + 1 || r.right > q.right + 1 || r.top < q.top - 1 || r.left < q.left - 1) out.clip.push(`${name(e)} not whole inside ${name(p).slice(0, 24)}`); break; } }
    if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1) out.clip.push(`${name(e)} off the window`); }
  if (ov && ov.classList.contains('cbox')) { const nx = document.querySelector('#cNext, #cHome'); if (nx) { const r = nx.getBoundingClientRect(), q = ov.getBoundingClientRect(); if (r.bottom > Math.min(q.bottom, innerHeight) + 1) out.clip.push(`the result card's ${nx.id} below the card (${Math.round(r.bottom)} > ${Math.round(Math.min(q.bottom, innerHeight))})`); } }
  // layout facts: edges, gaps, plate sizes (listed in the report, judged by eye and by the rules below)
  const L = {}; const R = e => { if (!e || !vis(e)) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  if (document.body.dataset.screen === 'play' && window.NobiApp && NobiApp.board && NobiApp.board.puzzle && !ov) { const B = NobiApp.board, m = B.metrics, wr = document.getElementById('pBoardWrap').getBoundingClientRect(), k = m.cs / 16;
    L.frame = [Math.round(wr.left + m.x0 - 7 * k), Math.round(wr.top + m.y0 - 10 * k), Math.round(wr.left + m.x0 + B.puzzle.w * m.cs + 7 * k), Math.round(wr.top + m.y0 + B.puzzle.h * m.cs + 7 * k)];
    L.side = R(document.getElementById('pSide')); L.ctl = R(document.querySelector('.pctl')); L.bar = R(document.querySelector('.pbar')); L.pal = R(document.getElementById('pPal')); L.note = R(document.getElementById('pNote'));
    const wl = document.getElementById('play').classList.contains('wl'), wt = document.getElementById('play').classList.contains('wt');
    out.align = [];
    if (wl && !wt && L.side && L.ctl) { const fh = L.frame[3] - L.frame[1]; { const fm = (L.frame[1] + L.frame[3]) / 2; for (const [n, b] of [['left column', L.side], ['right column', R(document.getElementById('pCol2')) || L.ctl]]) { if (Math.abs((b[1] + b[3]) / 2 - fm) > 3) out.align.push(`${n} middle ${(b[1] + b[3]) / 2} ≠ frame ${fm}`); if (b[1] < L.frame[1] - 2 && b[3] - b[1] <= fh) out.align.push(`${n} above the frame`); } }   /* (review 5: the columns are as tall as their contents, centred on the room) */
      // (2026-12-06 Fable) one plate on the left, three icon keys on the right: both right beside the room at the same gap (the room itself is
      // the window's centre — the centre criterion)
      const c2 = R(document.getElementById('pCol2')) || L.ctl; const gl = L.frame[0] - L.side[2], gr = c2[0] - L.frame[2];
      if (Math.abs(gl - gr) > 2) out.align.push(`gaps to the room ${gl} / ${gr}`); if (Math.max(gl, gr) > 64) out.align.push(`columns ${gl}/${gr}px from the room (review 4: floating)`); if (Math.min(gl, gr) < 8) out.align.push(`columns touch the room (${gl}/${gr})`); }
    if (wt && L.side && L.ctl) { if (Math.abs(L.side[0] - L.ctl[0]) > 2 || Math.abs(L.side[2] - L.ctl[2]) > 2) out.align.push(`row ${L.side[0]}–${L.side[2]} / band ${L.ctl[0]}–${L.ctl[2]}`);
      for (const [n, b] of [['row', L.side], ['band', L.ctl]]) if (Math.abs(b[0] - L.frame[0]) > 2 || Math.abs(b[2] - L.frame[2]) > 2) out.align.push(`${n} ${b[0]}–${b[2]} vs frame ${L.frame[0]}–${L.frame[2]} (review 4: ±81)`);
      const kids = [...document.getElementById('pSide').children].filter(vis).map(R); const tops = new Set(kids.map(b => b[1])), hs = new Set(kids.map(b => b[3] - b[1])); if (tops.size > 1 || hs.size > 1) out.align.push(`row plates tops ${[...tops]} heights ${[...hs]}`); }
    if (!wl && L.pal && L.ctl) { if (Math.abs(L.pal[0] - L.frame[0]) > 3 || Math.abs(L.pal[2] - L.frame[2]) > 3) out.align.push(`label ${L.pal[0]}–${L.pal[2]} vs frame ${L.frame[0]}–${L.frame[2]}`); if (Math.abs(L.ctl[0] - L.frame[0]) > 3 || Math.abs(L.ctl[2] - L.frame[2]) > 3) out.align.push(`band ${L.ctl[0]}–${L.ctl[2]} vs frame ${L.frame[0]}–${L.frame[2]}`); }
    // the plates as one part: padding and frame
    out.parts = [...document.querySelectorAll('#play .pbar, #play .ppal, #play .pnote, #play .pctl')].filter(vis).map(e => { const c = getComputedStyle(e); return `${e.className.split(' ')[0]} pad ${c.paddingTop}/${c.paddingLeft} bg ${c.backgroundColor.slice(0, 24)}`; });
    // the gaps between the plates in a column
    const col = document.getElementById('pSide'); if (col && vis(col)) { const kids = [...col.children].filter(vis).map(R); out.gaps = []; for (let i = 1; i < kids.length; i++) out.gaps.push(wt ? kids[i][0] - kids[i - 1][2] : kids[i][1] - kids[i - 1][3]); }
  }
  // spacing steps on the page column: gaps between stacked sections
  const colm = document.querySelector('.screen:not([hidden]) .hwrap, .screen:not([hidden]) .lwrap'); if (colm && !ov) { const kids = [...colm.querySelectorAll(':scope > *')].filter(vis).map(R); out.gaps = (out.gaps || []).concat(kids.slice(1).map((b, i) => b[1] - kids[i][3])); }
  out.L = L;
  return out;
}
(async () => {
  const b = await W.browser(); const rows = [], facts = [];
  try {
    for (const [w, h, dpr] of SIZES) for (const tn of TONES) for (const lang of LANGS) {
      if (lang !== 'ja' && tn !== 'day') continue;
      const phone = w < 760, tag = `${w}×${h} ${tn} ${lang}`;
      const ctx = await W.context(b, phone ? Object.assign({}, W.devices['iPhone 13']) : { viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const pg = await ctx.newPage(); pg.on('pageerror', e => rows.push({ tag, scr: 'js', k: 'overflow', v: [e.message] }));
      await pg.addInitScript(([t, l]) => { localStorage.setItem('aicoding-lang', l); localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'テスト', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: ((d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), n: 1 }, st: Object.fromEntries(Array.from({ length: 29 }, (_, i) => ['2-' + (i + 1), { s: 3, t: 9000 }])) })); }, [tn, lang]);
      const open = async q => { await pg.goto(W.BASE + 'nobiru/?mock=1' + (q || ''), { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1100);
        for (let k = 0; k < 4; k++) { if (await pg.evaluate(() => document.getElementById('mw').hidden)) break; await pg.evaluate(() => { const b = document.querySelector('#mw .mact .btn, #mw .mclose'); b && b.click(); }); await pg.waitForTimeout(600); } };   /* (the day's stamp card when the date turns) */
      const skip = async () => { for (let i = 0; i < 8; i++) { const on = await pg.evaluate(() => { const e = document.getElementById('lvx'); return !!(e && !e.hidden); }); if (!on) break; await pg.evaluate(() => { const e = document.getElementById('lvx'); e.onpointerdown && e.onpointerdown(); e.onpointerdown && e.onpointerdown(); }); await pg.waitForTimeout(500); } };
      const solve = async () => { await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } }); await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(2600); };
      const pixContrast = async () => {   // text over pictures: the background read from the screenshot's pixels round the text box
        const buf = await pg.screenshot({ type: 'png' });
        return pg.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const sx = img.width / innerWidth;
          const L = (r, g2, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g2) + .0722 * f(b); };
          const c1 = document.createElement('canvas'); c1.width = c1.height = 1; const x1 = c1.getContext('2d', { willReadFrequently: true });
          const rgb = c => { x1.clearRect(0, 0, 1, 1); x1.fillStyle = c; x1.fillRect(0, 0, 1, 1); return x1.getImageData(0, 0, 1, 1).data; };
          const ov = !document.getElementById('clearOv').hidden ? document.querySelector('#clearOv .cbox') : !document.getElementById('mw').hidden ? document.querySelector('#mw .modal') : !document.getElementById('rulesWrap').hidden ? document.querySelector('#rulesWrap .modal') : null;
          const scope = ov || document.querySelector('.screen:not([hidden])') || document.body; const out = [], seen = new Set();
          const tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
          while (tw.nextNode()) { const e = tw.currentNode.parentElement; if (!e || seen.has(e) || !tw.currentNode.textContent.trim()) continue; seen.add(e); if (e.closest('svg, .aqfx, [aria-hidden="true"], .cstars, .tabs button, [disabled], .ctitle')) continue;
            const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) continue; const cs = getComputedStyle(e); if (+cs.opacity < .5) continue; { const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!hit || !(e.contains(hit) || hit.contains(e))) continue; } { let away = false; for (let p = e.parentElement; p; p = p.parentElement) { const ps = getComputedStyle(p); if (/auto|scroll/.test(ps.overflowY) && p !== document.documentElement && p !== document.body) { const q = p.getBoundingClientRect(); away = r.top < q.top - 1 || r.bottom > q.bottom + 1; break; } } if (away) continue; }   /* (only what is really on top: not rows scrolled under a box) */
            // the background: the most common colour inside the text's box (the letters cover the smaller part of it)
            const fg = rgb(cs.color); const cnt = {}, col = {}; let best = null, bn = 0;
            for (let iy = 0; iy < 6; iy++) for (let ix = 0; ix < 12; ix++) { const x = r.left + (ix + .5) / 12 * r.width, y = r.top + (iy + .5) / 6 * r.height; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; const d = g.getImageData(Math.floor(x * sx), Math.floor(y * sx), 1, 1).data; const q = (d[0] >> 3) + ',' + (d[1] >> 3) + ',' + (d[2] >> 3); cnt[q] = (cnt[q] || 0) + 1; col[q] = d; if (cnt[q] > bn) { bn = cnt[q]; best = d; } }
            // the letters can be the commonest colour in a tight box: of the three commonest colours, the one farthest from the letters is the background
            let worst = 99; const top = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]).slice(0, 3).filter(q => cnt[q] >= 8); const a0 = L(fg[0], fg[1], fg[2]);
            if (top.length) { worst = Math.max(...top.map(q => { const d = col[q], bb = L(d[0], d[1], d[2]); return (Math.max(a0, bb) + .05) / (Math.min(a0, bb) + .05); })); }
            const fz = parseFloat(cs.fontSize), large = fz >= 24 || (fz >= 18.66 && +cs.fontWeight >= 700); if (worst < (large ? 3 : 4.5) && worst < 99) out.push(`${e.tagName.toLowerCase()}«${e.textContent.trim().slice(0, 12)}» ${worst.toFixed(2)}`); }
          return out; }, buf.toString('base64')); };
      const take = async scr => { const r = await pg.evaluate(audit); r.contrast = r.contrast.concat((await pixContrast()).filter(x => !r.contrast.some(y => y.includes(x.split('»')[0].split('«')[1])))).slice(0, 40); await pg.screenshot({ path: `${OUT}/${w}x${h}-${tn}-${lang}-${scr}.png` }); for (const k of ['center', 'overlap', 'overflow', 'type', 'contrast', 'tap', 'clip', 'align']) rows.push({ tag, scr, k, v: r[k] || [], c: r.centerVal }); facts.push({ tag, scr, L: r.L, gaps: r.gaps, parts: r.parts }); };
      const list = lang === 'ja' ? ALL : MAIN.filter(x => ALL.includes(x));
      for (const scr of list) {
        try {
          if (scr === 'home') { await open(); await take(scr); }
          else if (scr === 'stages') { await open(); await pg.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); t && t.click(); }); await pg.waitForTimeout(600); await take(scr); }
          else if (scr === 'level') { await open(); await pg.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); t && t.click(); }); await pg.waitForTimeout(500); await pg.evaluate(() => { const lv = document.querySelectorAll('#lvGrid .lv')[1]; lv && lv.click(); }); await pg.waitForTimeout(900); await take(scr); }
          else if (scr === 'play') { await open('&stage=12-30'); await skip(); await pg.waitForTimeout(500); await take(scr); }
          else if (scr === 'clear') { await open('&stage=2-3'); await skip(); await solve(); await take(scr); }
          else if (scr === 'lvdone') { await open('&stage=2-30'); await skip(); await solve(); await pg.waitForTimeout(1500); await take(scr); }
          else if (scr === 'flow') { await open(); await pg.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); t && t.click(); }); await pg.waitForTimeout(400); await pg.evaluate(() => { const lv = document.querySelectorAll('#lvGrid .lv')[0]; lv && lv.click(); }); await pg.waitForTimeout(700); await pg.evaluate(() => { const t = document.querySelector('#stGrid .stt'); t && t.click(); }); await pg.waitForTimeout(900); await skip(); await solve(); await pg.evaluate(() => { const b = document.getElementById('cList'); b && b.click(); }); await pg.waitForTimeout(900); await pg.evaluate(() => { const b = document.getElementById('lvBack'); b && b.click(); }); await pg.waitForTimeout(900);
            const fz = await pg.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#logo span')).fontSize)); const fresh = await pg.evaluate(() => { const sp = document.querySelector('#logo span'); return parseFloat(getComputedStyle(sp).fontSize); }); await take(scr); rows.push({ tag, scr, k: 'clip', v: fz < 16 && !phone ? [`title ${fz}px after the trip`] : [] }); }
          else if (scr === 'settings') { await open(); await pg.click('#btnSet'); await pg.waitForTimeout(600); await take(scr); }
          else if (scr === 'rules') { await open(); await pg.click('#btnHelp'); await pg.waitForTimeout(1000); await take(scr); }
          else if (scr === 'gacha' || scr === 'zukan' || scr === 'rank') { await open(); await pg.evaluate(k => { const M = NobiApp.M; if (k === 'gacha') M.openGacha(); else if (k === 'zukan') M.openZukan(); else { const b = document.getElementById('pRk'); if (b) b.click(); else { const t = document.querySelector('#tabs button[data-t="me"]'); t && t.click(); const x = document.querySelector('#meP [data-me="rk"]'); x && x.click(); } } }, scr); await pg.waitForTimeout(1000); await take(scr); }
        } catch (e) { rows.push({ tag, scr, k: 'overflow', v: ['audit failed: ' + e.message.slice(0, 80)] }); }
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  // scores: 10 − (screens with an issue in that criterion ÷ screens × 10), rounded down to halves
  const crit = ['center', 'overlap', 'overflow', 'type', 'contrast', 'tap', 'clip', 'align'], shots = new Set(rows.map(r => r.tag + r.scr)).size; const sc = {};
  for (const k of crit) { const badS = new Set(rows.filter(r => r.k === k && r.v.length).map(r => r.tag + r.scr)).size; sc[k] = Math.floor((10 - badS / shots * 10) * 2) / 2; }
  const issues = rows.filter(r => r.v.length);
  const gapSet = {}; facts.forEach(f => (f.gaps || []).forEach(g => { gapSet[g] = (gapSet[g] || 0) + 1; }));
  fs.writeFileSync(`${OUT}/audit.json`, JSON.stringify({ scores: sc, shots, issues, gaps: gapSet, facts }, null, 1));
  console.log('gaps used (px: count):', JSON.stringify(gapSet));
  console.log(`uiaudit: ${shots} screens`); console.log(JSON.stringify(sc));
  for (const r of issues.slice(0, 120)) console.log(`  ${r.tag} ${r.scr} [${r.k}] ${r.v.slice(0, 4).join(' | ')}${r.v.length > 4 ? ` (+${r.v.length - 4})` : ''}`);
})();

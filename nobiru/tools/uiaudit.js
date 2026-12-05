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
const SIZES = [[1920, 1080, 1], [1440, 900, 1], [1024, 768, 2], [390, 844, 3]].filter(([w]) => !process.env.UA_W || process.env.UA_W.split(',').includes(String(w)));
const TONES = (process.env.UA_T || 'day,night').split(',');
const LANGS = (process.env.UA_L || 'ja,de,ar,ru,hi').split(',');
const ALL = ['home', 'stages', 'level', 'play', 'clear', 'lvdone', 'settings', 'rules', 'gacha', 'zukan', 'rank'], MAIN = ['home', 'play', 'clear', 'settings', 'level'];
function audit(o) {
  const out = { center: [], overlap: [], overflow: [], type: [], contrast: [], tap: [] };
  const vis = e => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + (e.textContent ? ' «' + e.textContent.trim().slice(0, 14) + '»' : '');
  const phone = innerWidth < 760, wide = innerWidth >= 1000 && innerHeight >= 560;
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
  for (let i = 0; i < plates.length; i++) for (let j = i + 1; j < plates.length; j++) { const a = plates[i], b = plates[j]; if (a.contains(b) || b.contains(a)) continue;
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
  const bgOf = e => { for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage && s.backgroundImage !== 'none' && !/^linear-gradient\(rgba?\(255, 255, 255, 0\.1/.test(s.backgroundImage)) return null; const l = lum(s.backgroundColor); if (l && l.a > .85) return l; } return null; };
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
  return out;
}
(async () => {
  const b = await W.browser(); const rows = [];
  try {
    for (const [w, h, dpr] of SIZES) for (const tn of TONES) for (const lang of LANGS) {
      if (lang !== 'ja' && tn !== 'day') continue;
      const phone = w < 760, tag = `${w}×${h} ${tn} ${lang}`;
      const ctx = await W.context(b, phone ? Object.assign({}, W.devices['iPhone 13']) : { viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const pg = await ctx.newPage(); pg.on('pageerror', e => rows.push({ tag, scr: 'js', k: 'overflow', v: [e.message] }));
      await pg.addInitScript(([t, l]) => { localStorage.setItem('aicoding-lang', l); localStorage.setItem('aicoding-nobiru-aq', t); localStorage.setItem('aicoding-nobiru', JSON.stringify({ name: 'テスト', gift: 1, migSeen: 1, auto: 0, seenRule: { w: 1, o: 1, s: 1, z: 1, f: 1 }, login: { last: new Date().toISOString().slice(0, 10), n: 1 }, st: Object.fromEntries(Array.from({ length: 29 }, (_, i) => ['2-' + (i + 1), { s: 3, t: 9000 }])) })); }, [tn, lang]);
      const open = async q => { await pg.goto(W.BASE + 'nobiru/?mock=1' + (q || ''), { timeout: 180000 }); await pg.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 180000 }); await pg.waitForTimeout(1100); };
      const skip = async () => { for (let i = 0; i < 8; i++) { const on = await pg.evaluate(() => { const e = document.getElementById('lvx'); return !!(e && !e.hidden); }); if (!on) break; await pg.evaluate(() => { const e = document.getElementById('lvx'); e.onpointerdown && e.onpointerdown(); e.onpointerdown && e.onpointerdown(); }); await pg.waitForTimeout(500); } };
      const solve = async () => { await pg.evaluate(() => { const B = NobiApp.board, P = B.puzzle, E = NobiApp.E; for (let i = 1; i < P.sol.length; i++) { if (B.state.path.length > i) continue; B.go(E.dirOf(P, B.state.path[B.state.path.length - 1], P.sol[i])); } }); await pg.waitForFunction(() => !document.getElementById('clearOv').hidden, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(2600); };
      const take = async scr => { const r = await pg.evaluate(audit); await pg.screenshot({ path: `${OUT}/${w}x${h}-${tn}-${lang}-${scr}.png` }); for (const k of ['center', 'overlap', 'overflow', 'type', 'contrast', 'tap']) rows.push({ tag, scr, k, v: r[k], c: r.centerVal }); };
      const list = lang === 'ja' ? ALL : MAIN;
      for (const scr of list) {
        try {
          if (scr === 'home') { await open(); await take(scr); }
          else if (scr === 'stages') { await open(); await pg.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); t && t.click(); }); await pg.waitForTimeout(600); await take(scr); }
          else if (scr === 'level') { await open(); await pg.evaluate(() => { const t = document.querySelector('#tabs button[data-t="stages"]'); t && t.click(); }); await pg.waitForTimeout(500); await pg.evaluate(() => { const lv = document.querySelectorAll('#lvGrid .lv')[1]; lv && lv.click(); }); await pg.waitForTimeout(900); await take(scr); }
          else if (scr === 'play') { await open('&stage=12-30'); await skip(); await pg.waitForTimeout(500); await take(scr); }
          else if (scr === 'clear') { await open('&stage=2-3'); await skip(); await solve(); await take(scr); }
          else if (scr === 'lvdone') { await open('&stage=2-30'); await skip(); await solve(); await pg.waitForTimeout(1500); await take(scr); }
          else if (scr === 'settings') { await open(); await pg.click('#btnSet'); await pg.waitForTimeout(600); await take(scr); }
          else if (scr === 'rules') { await open(); await pg.click('#btnHelp'); await pg.waitForTimeout(1000); await take(scr); }
          else if (scr === 'gacha' || scr === 'zukan' || scr === 'rank') { await open(); await pg.evaluate(k => { const M = NobiApp.M; if (k === 'gacha') M.openGacha(); else if (k === 'zukan') M.openZukan(); else { const b = document.getElementById('pRk'); if (b) b.click(); else { const t = document.querySelector('#tabs button[data-t="me"]'); t && t.click(); const x = document.querySelector('#meP [data-me="rk"]'); x && x.click(); } } }, scr); await pg.waitForTimeout(1000); await take(scr); }
        } catch (e) { rows.push({ tag, scr, k: 'overflow', v: ['audit failed: ' + e.message.slice(0, 80)] }); }
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  // scores: 10 − (screens with an issue in that criterion ÷ screens × 10), rounded down to halves
  const crit = ['center', 'overlap', 'overflow', 'type', 'contrast', 'tap'], shots = new Set(rows.map(r => r.tag + r.scr)).size; const sc = {};
  for (const k of crit) { const badS = new Set(rows.filter(r => r.k === k && r.v.length).map(r => r.tag + r.scr)).size; sc[k] = Math.floor((10 - badS / shots * 10) * 2) / 2; }
  const issues = rows.filter(r => r.v.length);
  fs.writeFileSync(`${OUT}/audit.json`, JSON.stringify({ scores: sc, shots, issues }, null, 1));
  console.log(`uiaudit: ${shots} screens`); console.log(JSON.stringify(sc));
  for (const r of issues.slice(0, 120)) console.log(`  ${r.tag} ${r.scr} [${r.k}] ${r.v.slice(0, 4).join(' | ')}${r.v.length > 4 ? ` (+${r.v.length - 4})` : ''}`);
})();

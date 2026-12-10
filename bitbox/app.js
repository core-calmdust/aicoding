/* BITBOX ARCADE — the cabinet: layout, the select screen, overlays, touch decks, the loop, saves (2026-12-10).
   PC: the whole cabinet (marquee, bezel, screen, control panel that moves with your keys).
   Phone: marquee + screen on top, the control deck under it (its layout follows the game: pad, drag, tap, swipe, two sticks, lanes). */
(function () {
'use strict';
const { W, H, D, E } = BB;
const $ = id => document.getElementById(id);
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
BB.loadAll();
const SET = BB.SET;
let lang = (() => { let l = null; try { l = localStorage.getItem('aicoding-lang'); } catch (e) {} if (!l) { const n = (navigator.language || 'ja').toLowerCase(); l = n.startsWith('zh') ? (/tw|hk|hant/.test(n) ? 'zh-TW' : 'zh') : n.slice(0, 2); } return LANGS.includes(l) ? l : 'en'; })();
const T = (k, v) => { const L = window.BB_I18N || {}; let s = (L[lang] && L[lang][k]) ?? (L.en && L.en[k]) ?? (L.ja && L.ja[k]) ?? k; if (v) for (const q in v) s = s.split('{' + q + '}').join(v[q]); return s; };
BB.T = T;
const touchDev = () => matchMedia('(hover: none), (pointer: coarse)').matches;
const pcLayout = () => matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)').matches;
const phone = () => window.GameSave && GameSave.phone ? GameSave.phone() : innerWidth <= 560;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- state ---------------- */
let mode = 'menu';        // menu | ready | play | pause | over
let sel = 0, gm = null, S = null, readyT = 0, overT = 0, menuT = 0, resumedSid = null, lastStepAt = 0;
const saveKey = id => 'bitbox-save-' + id;
const seenKey = id => 'bitbox-howto-' + id;

/* ---------------- display ---------------- */
const cv = $('cv'), cx = cv.getContext('2d', { alpha: false, desynchronized: true });
const mid = document.createElement('canvas'), mx = mid.getContext('2d');
const b1 = document.createElement('canvas'); b1.width = W / 2; b1.height = H / 2; const b1x = b1.getContext('2d');
const b2 = document.createElement('canvas'); b2.width = W / 4; b2.height = H / 4; const b2x = b2.getContext('2d');
const mq = $('mq'), mqx = mq.getContext('2d');
const MQW = 224, MQH = 28;
const mqLo = document.createElement('canvas'); mqLo.width = MQW; mqLo.height = MQH; const mqg = mqLo.getContext('2d'); mqg.imageSmoothingEnabled = false;
const mqTxt = document.createElement('canvas'); mqTxt.width = MQW; mqTxt.height = MQH;
let scale = 2;
// sharp-bilinear: nearest up to the next whole multiple, then a smooth fit — square pixels at any size
function blit(src, sw, sh, dst, dctx, k0) {
  const k = k0 || Math.max(1, Math.ceil(dst.width / sw));
  if (k * sw === dst.width && k * sh === dst.height) { dctx.imageSmoothingEnabled = false; dctx.drawImage(src, 0, 0, dst.width, dst.height); return; }
  if (mid.width !== sw * k || mid.height !== sh * k) { mid.width = sw * k; mid.height = sh * k; }
  mx.imageSmoothingEnabled = false; mx.clearRect(0, 0, mid.width, mid.height); mx.drawImage(src, 0, 0, mid.width, mid.height);
  dctx.imageSmoothingEnabled = true; dctx.imageSmoothingQuality = 'high'; dctx.drawImage(mid, 0, 0, sw * k, sh * k, 0, 0, dst.width, dst.height);
}
function present() {
  blit(BB.lo, W, H, cv, cx);
  if (SET.crt) {
    b1x.imageSmoothingEnabled = true; b1x.drawImage(BB.lo, 0, 0, W / 2, H / 2);
    b2x.imageSmoothingEnabled = true; b2x.drawImage(b1, 0, 0, W / 4, H / 4);
    cx.globalCompositeOperation = 'lighter'; cx.imageSmoothingEnabled = true;
    cx.globalAlpha = .34; cx.drawImage(b2, 0, 0, cv.width, cv.height);
    cx.globalAlpha = .16; cx.drawImage(b1, 0, 0, cv.width, cv.height);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
}

/* ---------------- layout ---------------- */
function layout() {
  const pc = pcLayout(); document.documentElement.classList.toggle('pc', pc); document.documentElement.classList.toggle('touch', touchDev());
  const vw = window.visualViewport ? visualViewport.width : innerWidth, vh = window.visualViewport ? visualViewport.height : innerHeight;
  const hdr = $('top').offsetHeight || 48;
  let sw, sh, mqh;
  if (pc) {
    mqh = Math.round(Math.min(84, Math.max(56, vh * .07)));
    const panel = 124, room = vh - hdr - mqh - panel - 34;
    sh = Math.min(room, 3 * H); sw = sh * W / H;
    if (sw > vw - 520) { sw = Math.max(W * 1.5, vw - 520); sh = sw * H / W; }
  } else {
    mqh = vh < 640 ? 0 : Math.round(Math.min(44, Math.max(30, vw * .085)));
    const deckMin = Math.max(150, Math.min(230, vh * .26)), room = vh - hdr - mqh - deckMin - 18;
    sw = Math.min(vw - 16, room * W / H, 3 * W); sh = sw * H / W;
  }
  sw = Math.floor(sw); sh = Math.floor(sw * H / W);
  const r = document.documentElement.style;
  r.setProperty('--sw', sw + 'px'); r.setProperty('--sh', sh + 'px'); r.setProperty('--mqh', mqh + 'px'); r.setProperty('--px', (sh / H) + 'px'); r.setProperty('--vh', vh + 'px');
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = Math.round(sw * dpr); cv.height = Math.round(sh * dpr);
  mq.width = Math.round(sw * dpr); mq.height = Math.round(sw * MQH / MQW * dpr);
  scale = sw / W;
  present(); drawMarquee();
}
const relayout = () => { layout(); if (deckMode === 'menu') deckInfo(); };
addEventListener('resize', relayout); if (window.visualViewport) visualViewport.addEventListener('resize', relayout);

/* ---------------- marquee ---------------- */
function drawMarquee() {
  const g = mqg, t = performance.now() / 1000, hue = gm && mode !== 'menu' ? gm.color : '#ff5cb8';
  const gr = g.createLinearGradient(0, 0, 0, MQH); gr.addColorStop(0, '#120a24'); gr.addColorStop(.5, '#241046'); gr.addColorStop(1, '#0b0716');
  g.fillStyle = gr; g.fillRect(0, 0, MQW, MQH);
  // light tubes behind the glass
  for (let x = 0; x < MQW; x += 4) { const k = .5 + .5 * Math.sin(x * .07 + t * 2.2); g.fillStyle = `rgba(255,255,255,${.025 + .03 * k})`; g.fillRect(x, 3, 2, MQH - 6); }
  const BBD = BB.D, keepG = BBD.use(g);
  const name = gm && mode !== 'menu' ? gm.name : 'BITBOX ARCADE';
  // the marquee writes with the same pixel font, into its own little canvas
  const s = 2, wd = BBD.tw(name, s), x0 = Math.round(MQW / 2 - wd / 2);
  BBD._text(name, x0 + 1, 8, 'k', s);
  // the lettering goes on its own layer so the sweeping glint lights only the letters
  const tg = mqTxt.getContext('2d'); tg.clearRect(0, 0, MQW, MQH); BBD.use(tg); BBD._text(name, x0, 7, hue, s);
  const gx = ((t * 60) % (MQW + 80)) - 40; tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = 'rgba(255,255,255,.6)'; tg.fillRect(gx, 0, 6, MQH); tg.globalCompositeOperation = 'source-over';
  BBD.use(g); g.drawImage(mqTxt, 0, 0);
  for (let i = 0; i < 6; i++) { const sx = (i * 41 + Math.floor(t * 3) * 17) % MQW, sy = 3 + (i * 7) % (MQH - 6); if (((t * 4 + i) | 0) % 3 === 0) { g.fillStyle = '#fff3b0'; g.fillRect(sx, sy, 1, 1); } }
  BBD.use(keepG);
  blit(mqLo, MQW, MQH, mq, mqx);
}

/* ---------------- select screen (drawn on the arcade screen itself) ---------------- */
const stars = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97) % W, y: (i * 53) % H, s: 1 + (i % 3) }));
function drawMenu() {
  D.clear('z');
  const t = menuT;
  for (const s of stars) { const y = (s.y + t * s.s * .25) % H; D.px(s.x, y, s.s === 3 ? 'G' : s.s === 2 ? 'g' : 'N'); }
  // horizon grid
  for (let i = 0; i < 6; i++) { const y = 238 + i * i * .6; if (y < H) D.rect(0, y, W, 1, i % 2 ? 'n' : 'v'); }
  // logo
  const lw = D.tw('BITBOX', 3), lx = W / 2 - lw / 2;
  D._text('BITBOX', lx + 2, 9, 'v', 3); D._text('BITBOX', lx + 1, 8, 'q', 3); D._text('BITBOX', lx, 7, 'Q', 3);
  D.g.save(); D.g.beginPath(); D.g.rect(lx, 7, lw, 10); D.g.clip(); D._text('BITBOX', lx, 7, 'p', 3); D.g.restore();
  D.text('ARCADE', W / 2, 31, (t >> 4) % 2 ? 'C' : 'a', { a: 'c' });
  const n = BB.GAMES.length;
  for (let i = 0; i < n; i++) {
    const g = BB.GAMES[i], col = i % 2, row = (i / 2) | 0, x = 4 + col * 112, y = 44 + row * 40, on = i === sel;
    D.rect(x, y, 104, 36, on ? 'n' : 'd');
    if (on) { const c = (t >> 3) % 2 ? g.color : 'w'; D.frame(x - 1, y - 1, 106, 38, c); D.frame(x, y, 104, 36, c); }
    else D.frame(x, y, 104, 36, 'N');
    D.rect(x + 2, y + 2, 32, 32, 'k');
    D.g.save(); D.g.beginPath(); D.g.rect(x + 2, y + 2, 32, 32); D.g.clip();
    try { g.icon(D, x + 2, y + 2, on ? t : 0); } catch (e) {}
    D.g.restore();
    D.text(g.name, x + 37, y + 6, on ? 'w' : 'G', { sh: on ? 'k' : false });
    const r = BB.REC[g.id], hi = r ? r.hi : 0;
    D.text('HI ' + D.num(hi, 6), x + 37, y + 17, on ? 'Y' : 'g', { sh: false });
    if (hasSave(g.id)) { D.rect(x + 37, y + 26, 25, 7, 'b'); D.text('SAVE', x + 38, y + 26, 'w', { sh: false }); }
  }
  if ((t >> 5) % 2 === 0) D.text(touchDev() ? 'TAP TO PLAY' : 'PRESS START', W / 2, 247, 'Y', { a: 'c' });
  else D.text('FREE PLAY', W / 2, 247, 'G', { a: 'c' });
}
function menuStep(I) {
  menuT++;
  const n = BB.GAMES.length; let moved = false;
  for (const d of I.dirs) { const c = sel % 2, r = (sel / 2) | 0;
    if (d === 1 && c === 0 && sel + 1 < n) { sel++; moved = true; } else if (d === 3 && c === 1) { sel--; moved = true; }
    else if (d === 2 && sel + 2 < n) { sel += 2; moved = true; } else if (d === 0 && r > 0) { sel -= 2; moved = true; } }
  if (I.tap) { const t = I.tap; const c = t.x < W / 2 ? 0 : 1, r = Math.floor((t.y - 44) / 40); const k = r * 2 + c;
    if (t.y >= 44 && r >= 0 && r < 5 && k < n) { if (k === sel) { pick(); return; } sel = k; moved = true; } }
  if (moved) { BB.sfx('move'); deckInfo(); try { localStorage.setItem('bitbox-sel', sel); } catch (e) {} }
  if (I.ap || IN_start) { IN_start = false; pick(); }
}
let IN_start = false;

/* ---------------- saves (shared/gamesave.js: one slot per game) ---------------- */
const hasSave = id => !!(window.GameSave && GameSave.get(saveKey(id)));
function doSave() {
  if (!S || !gm || S.over) return false;
  const snap = JSON.parse(JSON.stringify(S));
  const ok = GameSave.put(saveKey(gm.id), { v: 1, sid: S.sid, S: snap, score: S.score, stage: S.stage || 0 });
  return ok;
}

/* ---------------- game flow ---------------- */
function pick() {
  const g = BB.GAMES[sel]; if (!g) return;
  BB.audio(); if (BB.AU.ctx && BB.AU.ctx.state !== 'running') BB.AU.ctx.resume();
  BB.sfx('coin');
  const sv = window.GameSave && GameSave.get(saveKey(g.id));
  if (sv && sv.S) { overlay('resume', g, sv); return; }
  let seen = false; try { seen = localStorage.getItem(seenKey(g.id)) === '1'; } catch (e) {}
  if (!seen) overlay('howto', g, { first: true }); else begin(g);
}
function begin(g, resumeS) {
  closeOverlay(); gm = g; BB.resetFX(); BB.clearInput();
  const r = BB.rec(g.id);
  if (resumeS) { S = resumeS; resumedSid = S.sid; }
  else { S = { id: g.id, sid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), score: 0, t: 0, over: 0, seed: (Math.random() * 4294967296) >>> 0 }; resumedSid = null; g.init(S); }
  S.hi = r.hi;
  mode = 'ready'; readyT = 0; overT = 0;
  setDeck(g.ctrl); BB.IN.twinKeys = g.ctrl === 'stick2';
  if (!resumeS) BB.sfx('start');
  if (g.music && !g.ownMusic) setTimeout(() => { if (gm === g && (mode === 'ready' || mode === 'play')) BB.music(g.music); }, resumeS ? 100 : 700);
  document.body.dataset.mode = 'play'; drawMarquee(); paint();
}
function toMenu() {
  closeOverlay(); BB.musStop(); mode = 'menu'; gm = null; S = null; BB.resetFX(); BB.clearInput(); BB.IN.twinKeys = false;
  setDeck('menu'); document.body.dataset.mode = 'menu'; drawMarquee(); paint();
}
function pause(auto) {
  if (mode !== 'play' && mode !== 'ready') return;
  mode = 'pause'; BB.clearInput();
  if (gm && gm.ownMusic && gm.pause) gm.pause(S); else BB.musStop();
  if (!auto) BB.sfx('pause');
  overlay('pause');
}
function resume() {
  closeOverlay(); BB.clearInput(); mode = 'play';
  if (gm.ownMusic && gm.resume) gm.resume(S); else if (gm.music) BB.music(gm.music);
}
function gameOver() {
  const r = BB.rec(gm.id), sc = Math.floor(S.score), isHi = sc > r.hi && sc > 0;
  r.plays = (r.plays || 0) + 1; if (isHi) r.hi = sc;
  r.best = (r.best || []).concat([{ s: sc, d: Date.now(), st: S.stage || 0 }]).sort((a, b) => b.s - a.s).slice(0, 5);
  if ((S.stage || 0) > (r.stage || 0)) r.stage = S.stage;
  BB.saveAll();
  if (resumedSid) { const sv = GameSave.get(saveKey(gm.id)); if (sv && sv.sid === resumedSid) GameSave.clear(saveKey(gm.id)); }
  overlay('over', gm, { score: sc, hi: r.hi, isHi, stage: S.stage, best: r.best, extra: gm.result ? gm.result(S) : null });
}

/* ---------------- overlays (HTML on the screen glass: how to play, pause, result, continue) ---------------- */
const ov = $('ov');
let ovKind = null, ovBtns = [], ovFocus = 0, ovAt = 0;
function ctrlLines(g) {
  const k = g.keys || {}, out = [];
  const tch = touchDev();
  const a = k.a ? T('g.' + g.id + '.a') : null, b = k.b ? T('g.' + g.id + '.b') : null;
  const IC = { move: '✥', a: 'A', b: 'B', tap: '☝', drag: '☝', swipe: '⇆' };
  if (tch) {
    if (g.ctrl === 'pad') { out.push([IC.move, T('c.padMove')]); }
    else if (g.ctrl === 'drag') { out.push([IC.drag, T('c.drag')]); }
    else if (g.ctrl === 'tap') { out.push([IC.tap, T('c.tap')]); }
    else if (g.ctrl === 'swipe') { out.push([IC.swipe, T('c.swipe')]); }
    else if (g.ctrl === 'stick2') { out.push(['◎', T('c.stickL')], ['◎', T('c.stickR')]); }
    else if (g.ctrl === 'lanes') { out.push([IC.tap, T('c.lanes')]); }
    else if (g.ctrl === 'one') { out.push([IC.tap, T('c.one')]); }
    if (a && g.ctrl !== 'lanes' && g.ctrl !== 'one') out.push(['A', a]); if (b) out.push(['B', b]);
  } else {
    if (g.ctrl === 'stick2') out.push(['WASD', T('c.kMove')], ['↑←↓→', T('c.kAim')]);
    else if (g.ctrl === 'lanes') out.push(['D F J K', T('c.kLanes')]);
    else if (g.ctrl === 'tap') out.push(['🖱', T('c.click')], ['←↑↓→', T('c.kCursor')]);
    else out.push(['←↑↓→', T('c.kMove')]);
    if (a && g.ctrl !== 'lanes') out.push(['Z', a]); if (b) out.push(['X', b]);
    out.push(['P', T('c.pause')]);
  }
  return out;
}
function overlay(kind, g, o) {
  o = o || {}; ovKind = kind; ovAt = performance.now();
  let h = '';
  if (kind === 'howto') {
    const lines = ctrlLines(g).map(([k, v]) => `<li><kbd>${esc(k)}</kbd><span>${esc(v)}</span></li>`).join('');
    h = `<div class="card how" style="--gc:${g.color}"><div class="ttl"><canvas class="ico" width="32" height="32" data-icon="${g.id}"></canvas><div><small>${esc(T('ui.howto'))}</small><b class="en">${esc(g.name)}</b></div></div>
      <p class="goal">${esc(T('g.' + g.id + '.goal'))}</p><ul class="keys">${lines}</ul>
      <p class="tip"><i>★</i>${esc(T('g.' + g.id + '.tip'))}</p>
      <div class="btns">${o.fromPause ? `<button data-k="back">${esc(T('ui.back'))}</button>` : `<button data-k="menu">${esc(T('ui.cancel'))}</button><button class="go" data-k="start">${esc(T('ui.start'))} ▶</button>`}</div></div>`;
  } else if (kind === 'pause') {
    const canSave = !GameSave.phone();
    h = `<div class="card pz"><b class="big en">PAUSE</b><div class="col">
      <button class="go" data-k="resume">${esc(T('ui.resume'))}</button>
      <button data-k="retry">${esc(T('ui.retry'))}</button>
      <button data-k="how">${esc(T('ui.howto'))}</button>
      ${canSave ? `<button data-k="save">${esc(GameSave.tx('btn', lang))}</button>` : ''}
      <button data-k="quit">${esc(T('ui.quit'))}</button></div></div>`;
  } else if (kind === 'over') {
    const best = (o.best || []).map((b, i) => `<li${b.s === o.score && !o._m && (o._m = 1) ? ' class="me"' : ''}><em>${i + 1}</em><span class="en">${D.num(b.s, 7)}</span><small>${new Date(b.d).toLocaleDateString(lang === 'zh-TW' ? 'zh-TW' : lang, { month: 'numeric', day: 'numeric' })}</small></li>`).join('');
    h = `<div class="card ov2" style="--gc:${g.color}"><b class="big en">GAME OVER</b>
      ${o.isHi ? `<p class="newrec en">NEW RECORD!</p>` : ''}
      <div class="sc"><small>${esc(T('ui.score'))}</small><b class="en">${o.score.toLocaleString('en')}</b></div>
      ${o.extra ? `<p class="ex">${esc(o.extra)}</p>` : ''}
      <ol class="best">${best}</ol>
      <div class="btns"><button data-k="menu">${esc(T('ui.select'))}</button><button class="go" data-k="retry">${esc(T('ui.again'))}</button></div></div>`;
  } else if (kind === 'resume') {
    h = `<div class="card how" style="--gc:${g.color}"><div class="ttl"><canvas class="ico" width="32" height="32" data-icon="${g.id}"></canvas><div><small>${esc(GameSave.tx('data', lang))} · ${esc(GameSave.when(o.at, lang))}</small><b class="en">${esc(g.name)}</b></div></div>
      <p class="goal">${esc(T('ui.saved', { s: (o.score || 0).toLocaleString('en') }))}</p>
      <div class="col"><button class="go" data-k="cont">${esc(GameSave.tx('resume', lang))} ▶</button><button data-k="new">${esc(T('ui.newgame'))}</button><button data-k="del" class="del">${esc(GameSave.tx('del', lang))}</button><button data-k="menu" class="ghost">${esc(T('ui.cancel'))}</button></div></div>`;
  }
  ov.innerHTML = h; ov.hidden = false; ov.dataset.kind = kind;
  ov.querySelectorAll('canvas[data-icon]').forEach(c => { const gg = BB.GAMES.find(x => x.id === c.dataset.icon); const x = c.getContext('2d'); const keep = D.use(x); x.imageSmoothingEnabled = false; x.fillStyle = '#0b0e1a'; x.fillRect(0, 0, 32, 32); try { gg.icon(D, 0, 0, 0); } catch (e) {} D.use(keep); });
  ovBtns = [...ov.querySelectorAll('button')]; ovFocus = Math.max(0, ovBtns.findIndex(b => b.classList.contains('go')));
  focusBtn();
  ov.onclick = e => { const b = e.target.closest('button'); if (b && performance.now() - ovAt > 150) ovAct(b.dataset.k, g, o); };
  requestAnimationFrame(() => ov.classList.add('show'));
}
function focusBtn() { ovBtns.forEach((b, i) => b.classList.toggle('foc', i === ovFocus)); }
function closeOverlay() { ov.hidden = true; ov.innerHTML = ''; ov.classList.remove('show'); ovKind = null; ovBtns = []; }
function ovNav(I) {
  if (!ovKind || !ovBtns.length) return;
  for (const d of I.dirs) { const prev = ovFocus; if (d === 0 || d === 3) ovFocus = (ovFocus + ovBtns.length - 1) % ovBtns.length; else ovFocus = (ovFocus + 1) % ovBtns.length; if (prev !== ovFocus) BB.sfx('move'); }
  focusBtn();
  if ((I.ap || IN_start) && performance.now() - ovAt > 250) { IN_start = false; ovBtns[ovFocus].click(); }
  else if (I.bp) { const back = ovBtns.find(b => ['resume', 'menu', 'back'].includes(b.dataset.k)); if (back) back.click(); }
}
async function ovAct(k, g, o) {
  if (ovKind === 'howto') {
    if (k === 'start') { try { localStorage.setItem(seenKey(g.id), '1'); } catch (e) {} begin(g); }
    else if (k === 'menu') { BB.sfx('back'); closeOverlay(); }
    else if (k === 'back') { BB.sfx('back'); overlay('pause'); }
  } else if (ovKind === 'pause') {
    if (k === 'resume') resume();
    else if (k === 'retry') { BB.musStop(); begin(gm); }
    else if (k === 'how') overlay('howto', gm, { fromPause: true });
    else if (k === 'save') { if (doSave()) GameSave.toast(GameSave.tx('saved', lang), lang); }
    else if (k === 'quit') { const a = await GameSave.ask({ lang }); if (a === 'save') { doSave(); GameSave.toast(GameSave.tx('saved', lang), lang); toMenu(); } else if (a === 'quit') toMenu(); }
  } else if (ovKind === 'over') {
    if (k === 'retry') begin(gm); else toMenu();
  } else if (ovKind === 'resume') {
    if (k === 'cont') { const sv = GameSave.get(saveKey(g.id)); begin(g, sv && sv.S ? sv.S : null); }
    else if (k === 'new') { let seen = false; try { seen = localStorage.getItem(seenKey(g.id)) === '1'; } catch (e) {} if (!seen) overlay('howto', g, { first: true }); else begin(g); }
    else if (k === 'del') { if (await GameSave.confirmDel({ lang })) { GameSave.clear(saveKey(g.id)); closeOverlay(); } }
    else { BB.sfx('back'); closeOverlay(); }
  }
}

/* ---------------- control deck (phones) & control panel (PC) ---------------- */
const deck = $('deck');
let deckMode = null;
function setDeck(m) {
  deckMode = m; deck.dataset.mode = m;
  const g = gm, ka = g && g.keys && g.keys.a ? T('g.' + g.id + '.a') : '', kb = g && g.keys && g.keys.b ? T('g.' + g.id + '.b') : '';
  const btnA = ka ? `<button class="tb ta" data-b="a"><b>A</b><small>${esc(ka)}</small></button>` : '';
  const btnB = kb ? `<button class="tb tbb" data-b="b"><b>B</b><small>${esc(kb)}</small></button>` : '';
  let h = '';
  if (m === 'menu') h = `<div class="dk-menu"><div class="dk-info" id="dkInfo"></div><button class="dk-go" id="dkGo"><span>${esc(T('ui.play'))}</span> ▶</button></div>`;
  else if (m === 'pad') h = `<div class="dk-pad"><div class="dpad" id="dpad"><i class="u"></i><i class="r"></i><i class="d"></i><i class="l"></i><span class="hub"></span></div><div class="abtns">${btnB}${btnA}</div></div>`;
  else if (m === 'drag') h = `<div class="dk-drag"><div class="track" id="track"><span class="grip"></span><em>${esc(T('c.dragHere'))}</em></div>${btnA || btnB ? `<div class="abtns v">${btnB}${btnA}</div>` : ''}</div>`;
  else if (m === 'swipe') h = `<div class="dk-swipe"><div class="track" id="track"><span class="arrows">⇧<br>⇦ ⇨<br>⇩</span><em>${esc(T('c.swipeHere'))}</em></div>${btnB ? `<div class="abtns v">${btnB}</div>` : ''}</div>`;
  else if (m === 'tap') h = `<div class="dk-tap"><div class="track still"><em>${esc(T('c.tapScreen'))}</em></div>${btnA || btnB ? `<div class="abtns v">${btnB}${btnA}</div>` : ''}</div>`;
  else if (m === 'stick2') h = `<div class="dk-sticks"><div class="stk" id="stk0"><span class="base"></span><span class="knob"></span><em>${esc(T('c.move'))}</em></div><div class="stk" id="stk1"><span class="base"></span><span class="knob"></span><em>${esc(T('c.aim'))}</em></div></div>`;
  else if (m === 'one') h = `<div class="dk-one"><button class="track one" data-b="a"><span class="big">A</span><em>${esc(T('c.oneHere'))}</em></button></div>`;
  else if (m === 'lanes') h = `<div class="dk-lanes">${[0, 1, 2, 3].map(i => `<button class="ln" data-l="${i}"><i></i></button>`).join('')}</div>`;
  deck.innerHTML = h + pcPanel(m, ka, kb);
  if (m === 'menu') { deckInfo(); $('dkGo').onclick = () => pick(); }
}
function pcPanel(m, ka, kb) {
  const g = gm;
  const hint = m === 'menu' ? `<span><kbd>←↑↓→</kbd>${esc(T('c.choose'))}</span><span><kbd>Z</kbd>${esc(T('ui.start'))}</span>`
    : ctrlLines(g).map(([k, v]) => `<span><kbd>${esc(k)}</kbd>${esc(v)}</span>`).join('');
  return `<div class="panel"><div class="stick" id="pcStick"><span class="shaft"></span><span class="ball"></span></div>
    <div class="pbtns"><span class="pb pa" id="pcA"><i></i><small>${esc(ka || 'A')}</small></span><span class="pb pbb" id="pcB"><i></i><small>${esc(kb || 'B')}</small></span></div>
    <div class="card-strip">${hint}</div></div>`;
}
function deckInfo() {
  const el = $('dkInfo'); const g = BB.GAMES[sel]; if (!el || !g) return;
  const r = BB.REC[g.id] || {};
  el.innerHTML = `<b class="en" style="color:${g.color}">${esc(g.name)}</b><small>${esc(T('g.' + g.id + '.tag'))}</small><p>${esc(T('g.' + g.id + '.goal'))}</p><span class="hi en">HI ${D.num(r.hi || 0, 6)}</span>`;
  // clamp the blurb to the lines that really fit, so no half-cut line shows on short phones
  const fit = () => { const p = el.querySelector('p'); if (!p) return; const lh = parseFloat(getComputedStyle(p).lineHeight) || 20; p.style.webkitLineClamp = Math.max(1, Math.floor((el.clientHeight - p.offsetTop - 6) / lh)); };
  fit(); requestAnimationFrame(fit);
  $('info').innerHTML = `<b class="en" style="color:${g.color}">${esc(g.name)}</b><small>${esc(T('g.' + g.id + '.tag'))}</small><p>${esc(T('g.' + g.id + '.goal'))}</p>`;
}

/* ---------------- pointer input ---------------- */
const IN = BB.IN;
const ptrs = new Map();   // pointerId → { kind, x0, y0, x, y, t0, moved, k }
const scr = $('screen');
function toGame(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
const DRAG_SENS = 1.25;
function dirOf(dx, dy) { return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); }
function swipeMove(p, e, thr) {
  const dx = e.clientX - p.sx, dy = e.clientY - p.sy;
  if (Math.hypot(dx, dy) > thr) { const d = dirOf(dx, dy); if (d !== p.lastDir || Math.hypot(dx, dy) > thr * 2.2) { IN.dirs.push(d); p.lastDir = d; } p.sx = e.clientX; p.sy = e.clientY; p.moved = true; }
}
function down(e, kind, k) {
  IN.touch = e.pointerType === 'touch' || e.pointerType === 'pen'; document.documentElement.classList.toggle('touching', IN.touch);
  BB.audio(); if (BB.AU.ctx && BB.AU.ctx.state === 'suspended') BB.AU.ctx.resume();
  const p = { kind, k, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: false, lastDir: -1 };
  ptrs.set(e.pointerId, p);
  try { e.target.setPointerCapture(e.pointerId); } catch (er) {}
  return p;
}
// the screen: taps / pointer position everywhere; drags and swipes when the game uses them
scr.addEventListener('pointerdown', e => {
  if (e.target.closest('#ov')) return;
  e.preventDefault(); const p = down(e, 'screen'); const q = toGame(e);
  IN.ptr.x = q.x; IN.ptr.y = q.y; IN.ptr.down = true; IN.ptr.in = true;
  if (mode === 'menu' || (gm && (gm.ctrl === 'tap' || gm.tapToo))) IN.tap = q;
  if (gm && gm.ctrl === 'stick2' && !IN.touch) { IN.held.a = true; }
  if (gm && gm.ctrl === 'one' && mode === 'play') { BB.pressK('a'); p.oneA = true; }
  p.tapQ = q;
}, { passive: false });
scr.addEventListener('pointermove', e => {
  const q = toGame(e); IN.ptr.x = q.x; IN.ptr.y = q.y; IN.ptr.in = true;
  const p = ptrs.get(e.pointerId); if (!p || p.kind !== 'screen') return;
  if (gm && mode === 'play') {
    if (gm.ctrl === 'drag') { IN.mdx += (e.clientX - p.x) / scale; IN.mdy += (e.clientY - p.y) / scale; }
    else if (gm.ctrl === 'swipe') swipeMove(p, e, 24);
  }
  p.x = e.clientX; p.y = e.clientY;
});
const endScreen = e => { const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); IN.ptr.down = false;
  if (gm && gm.ctrl === 'stick2' && !IN.touch) IN.held.a = false;
  if (p.oneA) BB.releaseK('a');
  if (gm && gm.ctrl === 'swipe' && !p.moved && performance.now() - p.t0 < 320 && mode === 'play') IN.press.a = true; };
scr.addEventListener('pointerup', endScreen); scr.addEventListener('pointercancel', endScreen);
scr.addEventListener('pointerleave', () => { IN.ptr.in = false; });
// the deck
deck.addEventListener('pointerdown', e => {
  const t = e.target;
  if (t.closest('#dkGo')) return;
  e.preventDefault();
  const b = t.closest('[data-b]'), ln = t.closest('[data-l]'), dp = t.closest('#dpad'), tr = t.closest('#track'), st = t.closest('.stk');
  if (b) { const p = down(e, 'btn', b.dataset.b); BB.pressK(p.k); b.classList.add('on'); p.el = b; BB.buzz(8); }
  else if (ln) { const k = +ln.dataset.l; const p = down(e, 'lane', k); IN.lanes[k] = 1; IN.lanePress[k] = 1; IN.laneT[k] = BB.musPos(); ln.classList.add('on'); p.el = ln; }
  else if (dp) { const p = down(e, 'dpad'); p.el = dp; dpadAt(p, e); }
  else if (tr) { const p = down(e, 'track'); p.el = tr; tr.classList.add('on'); IN.held.drag = true; }
  else if (st) { const i = +st.id.slice(3), p = down(e, 'stick', i); p.el = st; const r = st.getBoundingClientRect(); p.ox = e.clientX; p.oy = e.clientY;
    st.style.setProperty('--ox', (e.clientX - r.left) + 'px'); st.style.setProperty('--oy', (e.clientY - r.top) + 'px'); st.classList.add('on'); IN.stick[i].on = true; IN.stick[i].x = IN.stick[i].y = 0; stickKnob(st, 0, 0); }
}, { passive: false });
deck.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (p.kind === 'dpad') dpadAt(p, e);
  else if (p.kind === 'track') {
    if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 10) p.moved = true;
    if (deckMode === 'drag') { IN.mdx += (e.clientX - p.x) / scale * DRAG_SENS; IN.mdy += (e.clientY - p.y) / scale * DRAG_SENS; }
    else if (deckMode === 'swipe') swipeMove(p, e, 22);
  } else if (p.kind === 'stick') {
    const R = 46; let dx = (e.clientX - p.ox) / R, dy = (e.clientY - p.oy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    const s = IN.stick[p.k]; if (m < .14) { s.x = s.y = 0; } else { s.x = dx; s.y = dy; } stickKnob(p.el, dx * R, dy * R);
    if (m > 1.6) { p.ox += (e.clientX - p.ox) * .08; p.oy += (e.clientY - p.oy) * .08; }   // the base follows a thumb that runs off
  }
  p.x = e.clientX; p.y = e.clientY;
});
function deckEnd(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (p.kind === 'btn') { BB.releaseK(p.k); p.el.classList.remove('on'); }
  else if (p.kind === 'lane') { IN.lanes[p.k] = 0; p.el.classList.remove('on'); }
  else if (p.kind === 'dpad') { ['u', 'r', 'd', 'l'].forEach(k => BB.releaseK(k)); p.el.className = 'dpad'; }
  else if (p.kind === 'track') { p.el.classList.remove('on'); IN.held.drag = false; if ((deckMode === 'swipe' || deckMode === 'drag') && !p.moved && performance.now() - p.t0 < 320) IN.press.a = true; }
  else if (p.kind === 'stick') { const s = IN.stick[p.k]; s.on = false; s.x = s.y = 0; p.el.classList.remove('on'); stickKnob(p.el, 0, 0); }
}
deck.addEventListener('pointerup', deckEnd); deck.addEventListener('pointercancel', deckEnd);
function stickKnob(el, x, y) { el.style.setProperty('--kx', x + 'px'); el.style.setProperty('--ky', y + 'px'); }
function dpadAt(p, e) {
  const r = p.el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.hypot(dx, dy);
  const want = { u: false, r: false, d: false, l: false };
  if (m > r.width * .1) { const a = Math.atan2(dy, dx) * 180 / Math.PI;   // 8 ways, the diagonals a little narrower than the straights
    if (a > -67.5 && a < 67.5) want.r = true; if (a > 112.5 || a < -112.5) want.l = true; if (a > 22.5 && a < 157.5) want.d = true; if (a < -22.5 && a > -157.5) want.u = true; }
  for (const k in want) { if (want[k] && !IN.held[k]) { BB.pressK(k); BB.buzz(6); } else if (!want[k] && IN.held[k]) BB.releaseK(k); }
  p.el.className = 'dpad ' + Object.keys(want).filter(k => want[k]).map(k => 'h' + k).join(' ');
}
document.addEventListener('contextmenu', e => { if (e.target.closest('#cab')) e.preventDefault(); });

/* ---------------- keyboard ---------------- */
const LANEKEYS = { KeyD: 0, ArrowLeft: 0, KeyF: 1, ArrowDown: 1, KeyJ: 2, ArrowUp: 2, KeyK: 3, ArrowRight: 3 };
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea,.lsel-pop')) return;
  if (document.querySelector('.gsv-ov')) return;   // the save dialog has the keys
  IN.touch = false; document.documentElement.classList.remove('touching');
  const c = e.code, k = BB.KEYMAP[c];
  if (k || c in LANEKEYS) e.preventDefault();
  if (e.repeat) return;
  BB.audio(); if (BB.AU.ctx && BB.AU.ctx.state === 'suspended') BB.AU.ctx.resume();
  IN.keysOnly[c] = true;
  if (gm && gm.ctrl === 'lanes' && (mode === 'play' || mode === 'ready') && c in LANEKEYS) { const l = LANEKEYS[c]; IN.lanes[l] = 1; IN.lanePress[l] = 1; IN.laneT[l] = BB.musPos(); panelKey(); return; }
  if (k === 'pause' || k === 'esc') { if (mode === 'play' || mode === 'ready') pause(); else if (mode === 'pause' && ovKind === 'pause') resume(); else if (ovKind && k === 'esc') { const back = ovBtns.find(b => ['resume', 'menu', 'back'].includes(b.dataset.k)); if (back) back.click(); } return; }
  if (k === 'start') { if (mode === 'play' || mode === 'ready') { pause(); return; } IN_start = true; return; }
  if (k) BB.pressK(k); panelKey();
});
addEventListener('keyup', e => { const c = e.code, k = BB.KEYMAP[c]; IN.keysOnly[c] = false; if (c in LANEKEYS) IN.lanes[LANEKEYS[c]] = 0; if (k) BB.releaseK(k); panelKey(); });
addEventListener('blur', () => { BB.clearInput(); pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); } });
// the PC panel's stick and buttons follow the keys
function panelKey() {
  const st = $('pcStick'); if (!st) return; const h = IN.held, pd = IN.padState || {};
  const x = ((h.r || pd.r || IN.keysOnly.ArrowRight || IN.keysOnly.KeyD) ? 1 : 0) - ((h.l || pd.l || IN.keysOnly.ArrowLeft || IN.keysOnly.KeyA) ? 1 : 0), y = ((h.d || pd.d) ? 1 : 0) - ((h.u || pd.u) ? 1 : 0);
  st.style.setProperty('--tx', x * 9 + 'px'); st.style.setProperty('--ty', y * 7 + 'px');
  const a = $('pcA'), b = $('pcB'); if (a) a.classList.toggle('on', !!(h.a || pd.a || IN.lanes[2] || IN.lanes[3])); if (b) b.classList.toggle('on', !!(h.b || pd.b || IN.lanes[0] || IN.lanes[1]));
}

/* ---------------- gamepad ---------------- */
let padPrev = {};
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; let p = null;
  for (const x of pads) if (x && x.connected) { p = x; break; }
  if (!p) { if (IN.padState) { IN.padState = null; padPrev = {}; } return; }
  const B = i => !!(p.buttons[i] && p.buttons[i].pressed), ax = i => p.axes[i] || 0;
  const s = { l: B(14) || ax(0) < -.5, r: B(15) || ax(0) > .5, u: B(12) || ax(1) < -.5, d: B(13) || ax(1) > .5, a: B(0) || B(2), b: B(1) || B(3), start: B(9), sel: B(8),
    sx: ax(0), sy: ax(1), ax: ax(2), ay: ax(3) };
  if (gm && gm.ctrl === 'lanes') { const L = [B(14) || B(12), B(13) || B(15), B(2) || B(3), B(0) || B(1)]; L.forEach((v, i) => { if (v && !padPrev['L' + i]) { IN.lanePress[i] = 1; IN.laneT[i] = BB.musPos(); } IN.lanes[i] = v ? 1 : (IN.keysOnly && Object.keys(LANEKEYS).some(c => IN.keysOnly[c] && LANEKEYS[c] === i)) ? 1 : 0; s['L' + i] = v; }); }
  for (const k of ['l', 'r', 'u', 'd', 'a', 'b']) if (s[k] && !padPrev[k]) { IN.press[k] = true; if (k in BB.DIRS) IN.dirs.push(BB.DIRS[k]); IN.touch = false; }
  if (s.start && !padPrev.start) { if (mode === 'play' || mode === 'ready') pause(); else if (mode === 'pause' && ovKind === 'pause') resume(); else IN_start = true; }
  padPrev = s; IN.padState = s; panelKey();
}

/* ---------------- the loop ---------------- */
const STEP = 1000 / 60;
let acc = 0, last = performance.now(), dirty = true;
function tick() {
  const I = BB.frameInput();
  if (ovKind) { ovNav(I); if (mode !== 'menu') return; return; }
  if (mode === 'menu') { menuStep(I); return; }
  if (mode === 'ready') { readyT++; if (readyT === 1) E.banner(S.t ? 'GO!' : 'READY', S.t ? 40 : 70, 'Y'); if (readyT >= (S.t ? 30 : 60)) mode = 'play'; BB.fxStep(); return; }
  if (mode === 'play') {
    if (S.over) { overT++; if (overT === 1) { BB.musStop(); BB.sfx('over'); E.banner('GAME OVER', 999, 'R'); } BB.fxStep(); if (gm.stepOver) gm.stepOver(S, E); if (overT === 120) { mode = 'over'; gameOver(); } return; }
    gm.step(S, I, E); S.t++; BB.fxStep();
    if (S.score > (S.hi || 0) && S.hi > 0 && !S._hiShown) { S._hiShown = 1; E.pop(W / 2, 22, 'HI SCORE!', 'C'); BB.sfx('pick'); }
  }
  if (mode === 'over') BB.fxStep();
}
function paint() {
  const [ox, oy] = BB.shakeOff();
  if (mode === 'menu' || !gm) drawMenu();
  else { D.g.setTransform(1, 0, 0, 1, ox, oy); D.clear('z'); gm.draw(S, D); D.g.setTransform(1, 0, 0, 1, 0, 0); BB.fxDraw(); }
  present();
}
let mqT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  pollPad();
  const dt = Math.min(100, now - last); last = now; acc += dt;
  let n = 0; while (acc >= STEP - .5 && n < 5) { tick(); acc -= STEP; n++; }
  if (acc > STEP * 2) acc = 0;
  if (n || dirty) { paint(); dirty = false; }
  if (now - mqT > 66) { mqT = now; drawMarquee(); }
}

/* ---------------- header: language, options, pause, home ---------------- */
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = T(el.dataset.t); });
  document.querySelectorAll('[data-tl]').forEach(el => { el.setAttribute('aria-label', T(el.dataset.tl)); el.title = T(el.dataset.tl); });
  document.title = 'BITBOX ARCADE — ' + T('ui.subtitle');
  setDeck(deckMode || 'menu'); if (ovKind === 'pause') overlay('pause');
}
const ls = $('langSel');
ls.innerHTML = LANGS.map(l => `<option value="${l}">${({ ja: '日本語', en: 'English', zh: '简体中文', 'zh-TW': '繁體中文', ko: '한국어', es: 'Español', fr: 'Français', pt: 'Português', de: 'Deutsch', ru: 'Русский', tr: 'Türkçe', id: 'Bahasa Indonesia', hi: 'हिन्दी', ar: 'العربية' })[l]}</option>`).join('');
ls.value = lang;
ls.addEventListener('change', () => { lang = ls.value; try { localStorage.setItem('aicoding-lang', lang); } catch (e) {} applyLang(); });
function syncOpts() {
  $('optSnd').setAttribute('aria-pressed', SET.snd); $('optCrt').setAttribute('aria-pressed', SET.crt); $('optVib').setAttribute('aria-pressed', SET.vib);
  document.documentElement.classList.toggle('crt', SET.crt);
  BB.AU.on = SET.snd; if (BB.AU.master) BB.AU.master.gain.value = SET.snd ? BB.AU.vol : 0;
}
$('optSnd').onclick = () => { SET.snd = !SET.snd; BB.saveAll(); syncOpts(); };
$('optCrt').onclick = () => { SET.crt = !SET.crt; BB.saveAll(); syncOpts(); dirty = true; };
$('optVib').onclick = () => { SET.vib = !SET.vib; BB.saveAll(); syncOpts(); };
$('btnOpt').onclick = e => { e.stopPropagation(); const p = $('optPop'); p.hidden = !p.hidden; if (!p.hidden && (mode === 'play' || mode === 'ready')) pause(); };
document.addEventListener('pointerdown', e => { const p = $('optPop'); if (!p.hidden && !e.target.closest('#optPop,#btnOpt,.lsel-pop')) p.hidden = true; });
$('btnPause').onclick = () => { if (mode === 'play' || mode === 'ready') pause(); else if (mode === 'pause' && ovKind === 'pause') resume(); };
// leaving the page in the middle of a game: the same question as everywhere (save / quit / cancel)
document.querySelectorAll('a.home').forEach(a => a.addEventListener('click', async e => {
  if (!(mode === 'play' || mode === 'ready' || mode === 'pause') || !S || S.over) return;
  e.preventDefault(); if (mode !== 'pause') pause(true);
  const r = await GameSave.ask({ lang }); if (r === 'save') { doSave(); location.href = a.href; } else if (r === 'quit') location.href = a.href;
}));
addEventListener('pagehide', () => { BB.saveAll(); });

/* ---------------- start ---------------- */
try { sel = Math.min(BB.GAMES.length - 1, Math.max(0, +localStorage.getItem('bitbox-sel') || 0)); } catch (e) {}
const q = new URLSearchParams(location.search).get('g');
if (q) { const k = BB.GAMES.findIndex(g => g.id === q); if (k >= 0) sel = k; }
syncOpts(); applyLang(); setDeck('menu'); document.body.dataset.mode = 'menu';
layout(); requestAnimationFrame(() => { layout(); requestAnimationFrame(frame); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
// (tests) window.BBX
window.BBX = { get mode() { return mode; }, get S() { return S; }, get gm() { return gm; }, begin: id => begin(BB.GAMES.find(g => g.id === id)), pick, toMenu, pause, resume, overlay: () => ovKind, sel: k => { sel = k; deckInfo(); } };
})();

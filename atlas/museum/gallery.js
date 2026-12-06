/* World Board Game Atlas — 博物館の「所蔵品」 (collection room, 2026-11-21).
   Real treasures of game history, each rebuilt in 3D as faithfully as the polygon budget allows and shown in a dark
   gallery case: drag to turn it, wheel / pinch to come closer, numbered points pick out the details, a 10 cm bar gives the
   real size. Every piece names its museum, its number and the sources it was modelled from.
   Room: a grid of cards (images/atlas/ex/<id>.webp, made by atlas/tools/exhibits.html) → the viewer (a full-screen case).
   Some pieces are special exhibitions: they open when the player reaches a goal in a game (achievements of that game).
   Code: this file (room + viewer) · museum/ex/<id>.js builds each piece (AtlasEx[id].build(THREE, Table3D) → Group)
   Texts: museum/gallery-<lang>.js (MUSEUM_GAL_T[lang]): ui + one entry per piece.
   The viewer has its own small WebGL renderer, made on open and disposed on close; it draws only while something moves
   (a turn, a zoom, the slow turntable) and never while the window is in the background. */
(function () {
  'use strict';
  const V = 145;
  /* ---------- the pieces: id, the game it belongs to, its scale (cm per model unit), the camera's start, the details ----------
     lock: { game, ach } → open after that many achievements of the game. src: the files the piece needs (besides ex/<id>.js) */
  const EX = [
    { id: 'ur', game: 'ur', src: () => window.AtlasLazy ? AtlasLazy.need('ur') : 0, cm: 30.1 / 8.52, view: [-.45, .7, .92],
      spots: [[-3.5, .44, -1], [-.5, .44, 0], [1, .44, 0], [3.5, .44, -1], [-2.5, .22, 1.62]] },
    { id: 'senet', game: 'senet', cm: 1, view: [.62, .4, .9], spots: [[-11, 25.2, -3.5], [17, 25.2, 4], [-6, 20.6, 7.2], [28.5, 20.6, 0], [23.4, 3.4, 7.1], [-10, 1.2, 7.1], [-12.5, 1.0, 13.9]] },
    { id: 'shosoin', game: 'go', cm: 1, view: [.35, .58, .82], spots: [[0, 12.8, 0], [-15.5, 12.8, -15.5], [0, 10.4, 24.6], [27.4, 9.6, 18.0], [32.3, 10.2, 18.0], [-14, .8, 23.2]] },
    { id: 'sugoroku', game: 'backgammon', cm: 1, view: [.45, .55, .92],
      spots: [[0, 16.0, 12.6], [-12.4, 16.0, 12.8], [-24.2, 16.0, 0], [8, 14.8, 15.55], [-17, 7, 15.5], [5.7, 16.7, -1.3]] },
    { id: 'pyrgus', game: 'backgammon', cm: 1, view: [.55, .32, 1], spots: [[0, 18.6, 4.6], [4.6, 20.4, 0], [0, 12, 0], [0, 3.2, 4.6], [-6.6, 1.2, 9.5]] },
    { id: 'ballinderry', game: 'tafl', cm: 1, view: [.2, .78, .95],
      spots: [[0, 1.05, 0], [-7.95, 1.05, 7.95], [10.85, 2.5, 0], [-10.85, 2.5, 8], [-16.6, 2.3, 0], [14.2, 2.2, 0], [0, 1.05, 4.3]] },
    { id: 'lewis', game: 'chess', cm: 1, view: [.12, .4, .82],
      spots: [[-2.8, 4.6, -2.0], [2.6, 7.4, -2.4], [8.4, 9.0, -1.6], [-8.4, 5.5, .2], [-.2, 6.4, 5.9], [5.6, 2.6, 5.4], [-3.6, 6.4, -5.3]] },
    // (「シャルルマーニュのチェス駒」は取り下げ中：公開できる水準に届かないため 2026-11-22。モデル ex/charlemagne.js と解説文は残してある。戻すときは museum-spec.md を参照)
    { id: 'nishapur', game: 'chess', cm: 1, view: [.9, .55, .78],
      spots: [[2.5, 5.2, 10.25], [-2.5, 4.7, 10.25], [-7.5, 5.0, 10.25], [-12.5, 4.6, 10.25], [-17.5, 3.4, 10.25], [-1.3, 3.1, 3.75], [2.5, 5.2, -10.25]] },
    { id: 'liubo', game: 'go', cm: 1, view: [.35, .6, .9],   // (The Met 1994.285: played by a reconstruction of our own, atlas/games/liubo.js — the rules of liubo are lost; 'go' only gives the card its colour)
      spots: [[-.6, 5.2, .3], [-.6, 5.2, -8], [1, 5.2, 12.6], [14.5, 5.2, -13], [11.15, 1.8, 10.4], [5, 1.3, 21]] },
    { id: 'goose', game: 'chess', cm: 1, flip: true, view: [0, .95, .82],   // (The Met 62.14: the goose side up, chess underneath)
      spots: [[.06, 2.6, 7.22], [-.25, 2.6, -15.4], [-14.04, 2.6, -1.8], [-8.26, 2.6, 9.75], [10.55, 2.6, .13], [-5.58, 2.6, -9.96], [-9.47, 2.6, 2.41], [9.66, 2.6, 13.6], [1.7, .3, -1.7], [17.4, .15, -8.6], [18.2, 0, 0]], side: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1] },
    { id: 'ottoman', game: 'backgammon', cm: 1, flip: true, view: [0, .95, .82], lock: { game: 'backgammon', ach: 3 },
      spots: [[-21.5, 2.1, -15], [-14.1, 2.1, 0], [-27.6, 2.55, 12], [-8.2, 0, 2.7], [-2.7, 0, 8.1], [-24.9, 0, 0], [-24.9, 0, -24.8], [28.3, 1.0, 12]], side: [0, 0, 0, 1, 1, 1, 1, 1] },
    { id: 'kofukuji', game: 'shogi', cm: 1, view: [0, .95, .78], lock: { game: 'shogi', ach: 3 } },   // (spots: from the model's userData)
  ];
  const T = l => (window.MUSEUM_GAL_T && (MUSEUM_GAL_T[l] || MUSEUM_GAL_T.en)) || {};
  const PLAY = { ballinderry: { game: 'tafl', levels: 30, long: true }, senet: { game: 'senet', levels: 20, long: true, zoom: true }, shosoin: { game: 'go', levels: 37 }, sugoroku: { game: 'sugoroku', levels: 20, long: true }, ur: { game: 'ur', levels: 20, long: true }, liubo: { game: 'liubo', levels: 20 }, goose: { game: 'goose', levels: 20, alt: { key: 'goose-ch', game: 'chess', levels: 33 } }, ottoman: { game: 'chess', levels: 33, alt: { key: 'ottoman-bg', game: 'backgammon', levels: 10, src: 'games/backgammon-museum.js' } } };   // (ottoman: no museum rules course yet — the portal's own tour teaches it)   // (levels: the game's own count — the names come from its adapter once it has loaded)   // 所蔵品で遊ぶ (2026-11-22): the exhibits that can be played on, and the game (and board size) that plays them
  const ui = (l, k) => { const a = T(l).ui || {}, b = T('en').ui || {}; return a[k] != null ? a[k] : (b[k] != null ? b[k] : k); };
  const ex = (l, id) => Object.assign({}, (T('en').ex || {})[id] || {}, (T(l).ex || {})[id] || {});
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const loaded = {};
  const load = src => loaded[src] || (loaded[src] = new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); }));
  const textsFor = l => Promise.all([...new Set(['ja', 'en', l])].map(x => (window.MUSEUM_GAL_T && MUSEUM_GAL_T[x]) ? 0 : load('museum/gallery-' + x + '.js?v=' + V)));
  const phone = () => innerWidth < 820;
  // the zoom button of a game that comes in to its pieces on a phone (senet): [come in, the whole board]; the icon shows what it does
  const ZOOML = { ja: ['寄る', '全体'], en: ['Zoom', 'Whole'], zh: ['聚焦', '全盘'], 'zh-TW': ['聚焦', '全盤'], ko: ['확대', '전체'], es: ['Acercar', 'Todo'], fr: ['Zoom', 'Entier'], pt: ['Aproximar', 'Inteiro'], de: ['Zoom', 'Ganz'], ru: ['Ближе', 'Целиком'], tr: ['Yakın', 'Tümü'], id: ['Dekat', 'Semua'], hi: ['पास', 'पूरा'], ar: ['تقريب', 'الكل'] };
  const ZOOMI = ['<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/>'];

  let ctx = null, lang = 'ja', host = null;
  const isOpen = e => { if (!e.lock) return true; try { return (ctx.achDone ? ctx.achDone(e.lock.game) : 0) >= e.lock.ach; } catch (x) { return false; } };

  /* ---------- the room: an intro and the cards ---------- */
  function render(sec, c) {
    ctx = c; lang = c.lang || 'ja'; host = sec; MK('gallery', seenList().filter(i => EX.some(e => e.id === i)), EX.length);
    if (!sec.querySelector('.gxgrid')) sec.innerHTML = `<p class="gxsub"></p><div class="gxguide"></div><div class="gxgrid"></div>`;
    textsFor(lang).then(() => {
      if (host !== sec) return;
      sec.querySelector('.gxsub').textContent = ui(lang, 'sub');
      // the guide: ミュゼフク's four ranks, the ones earned in colour
      const R = ranks(seenList()), gd = sec.querySelector('.gxguide');
      gd.innerHTML = `<span class="gxav">${[0, 1, 2, 3].map(t => `<img src="../images/atlas/av/musowl-${t}.webp" alt="" class="${R.includes(t) ? 'on' : ''}">`).join('')}</span><span class="gxgt"><b>${esc(ui(lang, 'guideH'))}</b><small>${esc(ui(lang, 'guide'))}</small></span><i>${R.length}/4</i>`;
      sec.querySelector('.gxgrid').innerHTML = EX.map(e => {
        const t = ex(lang, e.id), g = ctx.games.find(x => x.id === e.game), op = isOpen(e);
        const cond = e.lock && !op ? ui(lang, 'lock').replace('{g}', g ? ctx.gname(g).replace(/\s*V\d+$/, '') : e.lock.game).replace('{n}', e.lock.ach) : '';
        return `<button type="button" class="card gxc${op ? '' : ' locked'}${e.lock ? ' sp' : ''}" data-id="${e.id}" style="--c:${g ? g.color : '#8a6a3a'}">
          <span class="gxpic"><img src="../images/atlas/ex/${e.id}.webp?v=${V}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">${op ? '' : `<span class="gxlock"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg></span>`}${e.lock ? `<span class="gxsp">${esc(ui(lang, 'special'))}</span>` : ''}${PLAY[e.id] && op ? `<span class="gxplay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>${esc(ui(lang, 'playable'))}</span>` : ''}</span>
          <span class="gxtx"><b>${esc(t.name || e.id)}</b><small>${esc(t.date || '')} · ${esc(t.where || '')}</small><i>${esc(op ? (t.museum || '') : cond)}</i></span></button>`;
      }).join('');
      if (window.AtlasMuseum && AtlasMuseum.catalog) AtlasMuseum.catalog('gallery', EX.map(e => ({ id: e.id, img: `../images/atlas/ex/${e.id}.webp?v=${V}`, t: ex(lang, e.id).name || e.id })));
      if (window.AtlasMuseum && AtlasMuseum.pager) AtlasMuseum.pager(sec.querySelector('.gxgrid'), 'gallery', { rows: { pc: 2, phone: 6 } });
      sec.querySelectorAll('.gxc').forEach(b => b.onclick = () => { const e = EX.find(x => x.id === b.dataset.id); if (isOpen(e)) open(e.id); else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); } });
    });
  }

  /* ---------- the viewer ---------- */
  let V3 = null;   // { R, scene, cam, obj, … } while open
  function open(id) {
    const e = EX.find(x => x.id === id); if (!e || V3) return;
    const t = ex(lang, id), g = ctx.games.find(x => x.id === e.game), B0 = e.flip ? { flip: true } : null;
    const ret = document.activeElement;   // (focus goes back here when the case closes)
    const ov = document.createElement('div'); ov.className = 'exv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `<div class="exstage"><canvas></canvas><div class="exspots"></div><div class="exhud" aria-live="polite"></div>${PLAY[id] ? `<div class="expcard">${PLAY[id].alt ? `<div class="expseg expgm" data-k="pgame" data-v="0"><button type="button" data-v="0" class="on">${esc(ui(lang, 'play_' + id))}</button><button type="button" data-v="1">${esc(ui(lang, 'play_' + PLAY[id].alt.key))}</button></div>` : `<b>${esc(ui(lang, 'play_' + id))}</b>`}
          <div class="expf"><span>${esc(ui(lang, 'p_level'))}</span><div class="expdd" data-k="plv" data-v="1"><button type="button" class="expdd-b" aria-haspopup="listbox"><span class="lvb"></span><b>Lv.1</b><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><div class="expdd-l" role="listbox">${Array.from({ length: PLAY[id].levels }, (_, i) => `<button type="button" role="option" data-v="${i + 1}"${i ? '' : ' class="on"'}>Lv.${i + 1}</button>`).join('')}</div></div></div>
          <div class="expf"><span>${esc(ui(lang, 'p_side'))}</span><div class="expseg" data-k="pside" data-v="1"><button type="button" data-v="1" class="on">${esc(ui(lang, 'p_first'))}</button><button type="button" data-v="2">${esc(ui(lang, 'p_second'))}</button></div></div>
          <button type="button" class="exprul" data-k="prules"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h9a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M9 9h5M9 13h5"/></svg>${esc(ui(lang, 'p_rules'))}</button><button type="button" class="explay" data-k="play">${esc(ui(lang, 'p_start'))}</button><div class="expacts" hidden>${[['pundo', 'p_undo', '<path d="M9 6 4 11l5 5"/><path d="M4 11h9.5a5.5 5.5 0 0 1 0 11H11"/>'], ['presign', 'p_resign', '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/>'], ['phint', 'p_hint', '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>']]
            .concat(PLAY[id].zoom ? [['pzoom', 'p_zoomW', ZOOMI[0], 'p_zoomW']] : []).concat(PLAY[id].long ? [['pturn', 'p_orient', '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 9a6 6 0 0 1 4-5M3 9V5.5M3 9h3.5M21 15a6 6 0 0 1-4 5M21 15v3.5M21 15h-3.5"/>', 'p_orientS']] : [])
            .map(([k, l, d, sl]) => `<button type="button" class="expa" data-k="${k}" title="${esc(ui(lang, l))}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg><span>${esc(ui(lang, sl || l))}</span></button>`).join('')}</div></div>` : ''}
        <div class="exscale" aria-hidden="true" dir="ltr"><i></i><span>10 cm</span></div>
        <p class="exhint">${esc(ui(lang, phone() ? 'hintT' : 'hint'))}</p>
        <div class="exbtns"><button type="button" class="exb exnum" data-k="spots" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="sl" d="M4 4l16 16"/></svg></button><button type="button" class="exb" data-k="spin" aria-label="${esc(ui(lang, 'spin'))}" title="${esc(ui(lang, 'spin'))}"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/></svg></button>${B0 && B0.flip ? `<button type="button" class="exb" data-k="flip" aria-label="${esc(ui(lang, 'flip'))}" title="${esc(ui(lang, 'flip'))}"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"/><path d="M18 3v4h-4M6 21v-4h4"/></svg></button>` : ''}<button type="button" class="exb" data-k="reset" aria-label="${esc(ui(lang, 'reset'))}" title="${esc(ui(lang, 'reset'))}"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button type="button" class="exb" data-k="wide" aria-label="${esc(ui(lang, 'wide'))}" title="${esc(ui(lang, 'wide'))}"><svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path class="pc" d="M14.5 4.5v15"/><path class="sp" d="M3.5 13.5h17"/></svg></button></div>
        <p class="exload">${esc(ui(lang, 'loading'))}</p></div>
      <aside class="exinfo"><div class="exgrab" aria-hidden="true"><i></i></div><button type="button" class="exclose" aria-label="${esc(ui(lang, 'close'))}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <div class="exscroll"><small class="exkind">${esc(ui(lang, 'collection'))}${e.lock ? ` · ${esc(ui(lang, 'special'))}` : ''}</small><h2>${esc(t.name || id)}</h2>${t.alt ? `<p class="exalt">${esc(t.alt)}</p>` : ''}${PLAY[id] ? `<button type="button" class="excfg" data-k="pcfg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><span>${esc(ui(lang, 'p_start'))}</span><small>${esc(ui(lang, 'play_' + id))}</small></button>` : ''}
        <dl class="exfacts">${[['date', t.date], ['where', t.found], ['museum', t.museum ? t.museum + (t.no ? `（${t.no}）` : '') : ''], ['mat', t.mat], ['size', t.size]].filter(r => r[1]).map(([k, v]) => `<dt>${esc(ui(lang, k))}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        ${(t.p || []).map(p => `<p class="exp">${esc(p)}</p>`).join('')}
        ${(t.spots || []).length ? `<h3>${esc(ui(lang, 'look'))}</h3><ol class="exlook">${t.spots.map((s, i) => `<li><button type="button" data-n="${i}"><u>${i + 1}</u><span><b>${esc(s[0])}</b>${esc(s[1])}</span></button></li>`).join('')}</ol>` : ''}
        ${t.model ? `<h3>${esc(ui(lang, 'aboutModel'))}</h3><p class="exp sm">${esc(t.model)}</p>` : ''}
        ${(t.src || []).length ? `<h3>${esc(ui(lang, 'sources'))}</h3><ul class="exsrc">${t.src.map(([n, u]) => `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)}</li>`).join('')}</ul>` : ''}
        ${g ? `<div class="exacts"><button type="button" class="amplay" style="--c:${g.color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>${esc(ui(lang, 'play').replace('{g}', ctx.gname(g).replace(/\s*V\d+$/, '')))}</button></div>` : ''}
        </div></aside>`;
    document.body.appendChild(ov); document.documentElement.classList.add('exv-open');
    requestAnimationFrame(() => { ov.classList.add('on'); const x = ov.querySelector('.exclose'); if (x) x.focus({ preventScroll: true }); });
    // the phone's back gesture / the browser's back button closes the case (a history entry while it is open)
    let hist = false; try { history.pushState(Object.assign({}, history.state, { exv: id }), ''); hist = true; } catch (x) {}
    const onPop = () => { hist = false; close(); };
    addEventListener('popstate', onPop);
    const close = () => { if (!V3 || V3.ov !== ov) return; removeEventListener('popstate', onPop); if (hist) { hist = false; try { history.back(); } catch (x) {} }
      if (window.AtlasMuseumPlay) AtlasMuseumPlay.stop(); teardown(); ov.classList.remove('on'); document.documentElement.classList.remove('exv-open'); setTimeout(() => ov.remove(), 260);
      // (2026-11-24 audit) opened from a story's figure: back to the story; otherwise focus returns to what opened the case
      const f = window.AtlasGallery.onClose; window.AtlasGallery.onClose = null; if (f) f(); else setTimeout(() => { const b = ret && ret.isConnected && ret.offsetParent ? ret : document.querySelector(`.muroom.on .gxc[data-id="${id}"]`); if (b) b.focus({ preventScroll: true }); }, 150); };   // (after the history step back, which may redraw the room)
    ov.querySelector('.exclose').onclick = () => { if (ov.quitPlay && ov.classList.contains('exv-play')) ov.quitPlay(); else close(); };   // (during a game the × at the top right ends the game — as in the portal's 3D games — and a second one closes the case)
    { const pb = ov.querySelector('[data-k="play"]'); let P = PLAY[id], pid = id;   // (pid: the board's key in museum/play.js and museum/rules.js — a two-sided exhibit has a second game, P.alt)
      const need = () => Promise.resolve(window.AtlasLazy ? AtlasLazy.need(P.game) : 0).then(() => P.src ? load(P.src + '?v=' + V) : 0);     // 所蔵品で遊ぶ: a game on this board, here in the museum (museum/play.js)
      if (pb && P) { const hudEl = ov.querySelector('.exhud'), PK = 'atlas-museum-play', lvS = ov.querySelector('[data-k="plv"]'), sdS = ov.querySelector('[data-k="pside"]');
        // the card's own pull-downs (the portal's rule: no system <select>): a button showing the choice, its list opening upward over the case
        let lock = false; const setDD = (dd, v) => { const o = [...dd.querySelectorAll('.expdd-l button')], b = o.find(x => +x.dataset.v === +v) || o.find(x => +x.dataset.v === 1) || o[0]; dd.dataset.v = b.dataset.v; dd.querySelector('.expdd-b b').textContent = b.dataset.lb || b.textContent; const im = b.querySelector('img'); dd.querySelector('.expdd-b .lvb').innerHTML = im ? `<img src="${im.getAttribute('src')}" alt="">` : ''; o.forEach(x => x.classList.toggle('on', x === b)); if (dd === lvS) sdS.classList.toggle('off', +b.dataset.v === 0); };
        const sheetQ = matchMedia('(max-width:640px) and (orientation:portrait)');   // (phones held upright: the list as a sheet over the whole case — the card's corner is too small for it)
        const shut = () => { ov.querySelectorAll('.expdd.open').forEach(d => d.classList.remove('open')); const l = ov.querySelector('.expdd-l.sheet'); if (l) { l.classList.remove('sheet'); l._dd.appendChild(l); } const bk = ov.querySelector('.expdd-bk'); if (bk) bk.remove(); };
        [lvS].forEach(dd => { dd.querySelector('.expdd-b').onclick = ev => { ev.stopPropagation(); if (lock) return; const was = dd.classList.contains('open'); shut(); if (!was) { dd.classList.add('open'); const l = dd.querySelector('.expdd-l');
            // (always a sheet over the case, as the portal's level list is — 2026-11-23: inside the card the list could not be scrolled on a
            //  computer (the case takes the wheel for zooming), so the Atlamo further down could not be reached)
            { l._dd = dd; l.classList.add('sheet'); l.classList.toggle('pc', !sheetQ.matches); const bk = document.createElement('div'); bk.className = 'expdd-bk'; ov.appendChild(bk); ov.appendChild(l); }
            const on = l.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' }); } };
          dd.querySelector('.expdd-l').onclick = ev => { ev.stopPropagation(); const b = ev.target.closest('button[data-v]'); if (b) { shut(); setDD(dd, b.dataset.v); } }; });
        const setSd = v => { v = +v === 2 ? 2 : 1; sdS.dataset.v = v; sdS.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === v)); };   // 手番: 先手 / 後手, two buttons side by side (as on the portal's card)
        sdS.querySelectorAll('button').forEach(b => b.onclick = () => { if (!lock && !sdS.classList.contains('off')) setSd(b.dataset.v); });
        ov.addEventListener('click', shut);
        const setLv = v => setDD(lvS, v);
        // the levels' names are the game's own (Lv.1 … and the ones above them): filled in once its adapter has loaded
        // the level list, as on the portal's level sheet: 二人で対戦 at the top, then the AI's levels under their Atlamo boss (one per three levels) with
        // what a win there gives — the boss's N / R / SR (dimmed and ✓ once owned; the celestial levels give nothing) — 2026-11-23 user
        const I18 = k => { const I = window.ATLAS_I18N; return (I && I[lang] && I[lang][k]) || (I && I.en && I.en[k]) || ''; };
        const fillLv = () => { if (!ov.isConnected) return; const ad = window.Atlas3D && Atlas3D[P.game], N = window.AtlasNPC, g = P.game, B = N && N.BOSSES && N.BOSSES[g] && N.tier ? N.BOSSES[g] : null;
          let owned = []; try { owned = (window.Atlas && Atlas.load && Atlas.load().owned) || []; } catch (x) {}
          const TT = N && N.T && (N.T[lang] || N.T.en), ttl = TT && TT.bosses && TT.bosses[g];
          const nm = n => { try { const x = ad && ad.levelInfo && ad.levelInfo(n, lang); return x && x.name && x.name !== 'Lv.' + n ? x.name : ''; } catch (x) { return ''; } };
          const own = n => !!B && N.tier(g, n) >= 0 && owned.includes(`av-${N.bossId(g, N.band(g, n))}-${N.tier(g, n)}`);
          const pvp = !!(ad && ad.modes && ad.modes.includes('pvp'));
          let h = pvp ? `<div class="expdd-sec">${esc(I18('bv.friends'))}</div><button type="button" role="option" data-v="0" data-lb="${esc(I18('bv.m.pvp'))}" class="pvp"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.7"/><path d="M2.5 19.5c.6-3.4 3-5.3 5.5-5.3s4.9 1.9 5.5 5.3M13.8 14.6c.8-.5 1.7-.8 2.7-.8 2.2 0 4.2 1.6 4.8 4.6"/></svg><span><b>${esc(I18('bv.m.pvp'))}</b><small>${esc(I18('bv.pvpSub'))}</small></span></button><div class="expdd-sec">${esc(I18('bv.atlamo'))}</div>` : '';
          for (let n = 1; n <= P.levels; n++) {
            if (B && (N.isCel(g, n) ? n === N.CEL[g] + 1 : (n - 1) % 3 === 0)) { const i = N.band(g, n), b = B[i], top = N.top(g, i);
              h += `<div class="expdd-boss${top ? ' ur' : ''}"><img src="../images/atlas/av/${N.bossId(g, i)}-${top ? 3 : 2}.webp?v=${(N.avv && N.avv(g)) || 1}" alt="" loading="lazy"><div><small>${esc(N.range(g, i))}${top ? ' · UR' : ''}</small><b>${esc(b.n[lang] || b.n.en)}</b>${ttl && ttl[i] ? `<small>${esc(ttl[i])}</small>` : ''}</div></div>`; }
            const t = B ? N.tier(g, n) : -1, rw = t >= 0 ? `<i class="rw r${t}${own(n) ? ' got' : ''}">${['N', 'R', 'SR'][t]}</i>` : '', im = B ? `<img hidden src="../images/atlas/av/${N.bossId(g, N.band(g, n))}-${t < 0 ? 3 : t}.webp?v=${(N.avv && N.avv(g)) || 1}" alt="">` : '';
            h += `<button type="button" role="option" data-v="${n}" data-lb="${P.levels === 1 ? 'AI' : 'Lv.' + n}">${im}<b>${P.levels === 1 ? 'AI' : 'Lv.' + n}</b><span class="nt">${esc(nm(n))}</span>${rw}${own(n) ? '<i class="ck">✓</i>' : ''}</button>`; }
          lvS.querySelector('.expdd-l').innerHTML = h; setDD(lvS, lvS.dataset.want != null ? lvS.dataset.want : lvS.dataset.v); delete lvS.dataset.want; };
        ov.fillLv = fillLv;
        const loadLv = () => { Promise.all([need(), window.AtlasNPC && AtlasNPC.ensure ? AtlasNPC.ensure(lang).catch(() => {}) : 0]).then(fillLv);
          try { const q = JSON.parse(localStorage.getItem(PK) || '{}')[pid]; if (q) { lvS.dataset.want = q.lv; setLv(q.lv); setSd(q.side); } else { lvS.dataset.want = 1; setSd(1); } } catch (x) {} };
        loadLv();
        const tt = k => ({ 'p.you': ui(lang, 'p_you'), 'p.ai': 'AI', 'p.turn': ui(lang, 'p_turn'), 'p.think': ui(lang, 'p_think'), 'res.win': ui(lang, 'p_win'), 'res.lose': ui(lang, 'p_lose'), 'res.draw': ui(lang, 'p_draw') })[k] || '';
        // during a game the card is the game's own buttons, as in the portal's 3D games: 待った・投了・ヒント (the board's turn on a long board) and やめる
        const acts = ov.querySelector('.expacts'), AB = k => acts.querySelector(`[data-k="${k}"]`), MP = () => window.AtlasMuseumPlay;
        let poll = 0, sure = 0;
        const syncActs = () => { const m = MP(); if (!m || !ov.isConnected) return; AB('pundo').disabled = !m.can('undo'); AB('phint').disabled = !m.can('hint'); AB('presign').disabled = !m.can('resign'); };
        AB('pundo').onclick = () => { const m = MP(); if (m) m.act('undo'); syncActs(); };
        AB('phint').onclick = () => { const m = MP(); if (m) m.act('hint'); syncActs(); };
        AB('presign').onclick = () => { const b = AB('presign'), m = MP(); if (!m) return;   // (twice: the first tap asks)
          if (!sure) { sure = setTimeout(() => { sure = 0; b.classList.remove('ask'); b.querySelector('span').textContent = ui(lang, 'p_resign'); }, 2600); b.classList.add('ask'); b.querySelector('span').textContent = ui(lang, 'p_sure'); return; }
          clearTimeout(sure); sure = 0; b.classList.remove('ask'); b.querySelector('span').textContent = ui(lang, 'p_resign'); m.act('resign'); syncActs(); };
        const tb = AB('pturn'); if (tb) tb.onclick = () => { if (MP()) MP().turn(); };
        // (a phone: the camera comes in to the pieces that can move — this switches it off and on: the whole board / come in; 2026-11-24 user)
        const zb = AB('pzoom'); if (zb) { const zp = () => { const on = !MP() || !MP().zoomOn || MP().zoomOn(), L = ZOOML[lang] || ZOOML.en, t2 = on ? L[1] : L[0];
            zb.hidden = !(phone() || matchMedia('(pointer:coarse)').matches); zb.title = t2; zb.querySelector('svg').innerHTML = ZOOMI[on ? 0 : 1]; zb.querySelector('span').textContent = t2; };
          zp(); addEventListener('resize', zp); zb.onclick = () => { if (MP() && MP().zoom) MP().zoom(); zp(); }; }   // (a long board: lengthwise / across)
        // phones: the card stays out of the way until the play button at the top of the texts asks for it (tapping it again puts it away)
        const cfg = ov.querySelector('[data-k="pcfg"]'); if (cfg) cfg.onclick = () => { const on = !ov.classList.contains('exv-cfg'); ov.classList.toggle('exv-cfg', on); cfg.classList.toggle('on', on); };
        // ルール: the rules course on this board, ミュゼフク guiding (museum/rules.js); its last page's button starts a game with the card's choices
        const rul = ov.querySelector('[data-k="prules"]'); if (PLAY[id].rules === false) rul.remove(); const rulNew = () => { try { rul.classList.toggle('new', !localStorage.getItem('aicoding-museum-' + pid + '-rules-seen')); } catch (x) {} };
        // a two-sided exhibit: which of its two games (the card's switch; the last one played is kept)
        const gm = ov.querySelector('[data-k="pgame"]'), GK = 'atlas-museum-game';
        const setGame = k => { k = +k ? 1 : 0; if (lock) return; P = k ? PLAY[id].alt : PLAY[id]; pid = k ? P.key : id; gm.dataset.v = k; gm.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v === k)); lvS.querySelector('.expdd-l').innerHTML = Array.from({ length: P.levels }, (_, i) => `<button type="button" role="option" data-v="${i + 1}">Lv.${i + 1}</button>`).join(''); loadLv(); rulNew(); try { const q = JSON.parse(localStorage.getItem(GK) || '{}'); q[id] = k; localStorage.setItem(GK, JSON.stringify(q)); } catch (x) {} };
        if (gm) { gm.querySelectorAll('button').forEach(b => b.onclick = ev => { ev.stopPropagation(); setGame(b.dataset.v); }); try { if (JSON.parse(localStorage.getItem(GK) || '{}')[id]) setGame(1); } catch (x) {} }
        const rulesOn = on => { ov.classList.toggle('exv-rul', on); };
        rulNew();
        rul.onclick = () => { if (!V3 || !V3.obj || lock) return; rul.disabled = true;
          Promise.all([need(), load('museum/play.js?v=' + V), load('museum/rules.js?v=' + V), load('museum/rules-tx-en.js?v=' + V), lang !== 'en' ? load('museum/rules-tx-' + lang + '.js?v=' + V) : 0]).then(() => { rul.disabled = false; if (!V3 || V3.ov !== ov || !window.AtlasMuseumPlay) return;
            const quit = () => { if (window.AtlasMuseumPlay) AtlasMuseumPlay.stop(); rulesOn(false); playing(false); };
            prePlay(); const ok = AtlasMuseumPlay.start(pid, { course: true, lang, onExit: quit, onPlay: () => { quit(); setTimeout(() => pb.click(), 60); } });
            if (!ok) return; rul.classList.remove('new'); playing(true); acts.hidden = true; clearInterval(poll); rulesOn(true); ov.quitPlay = quit; }); };
        const prePlay = () => { if (ov.slide && !ov.classList.contains('exv-play')) ov.slide(() => ov.classList.add('exv-play'), { play: true }); };   // (first the case at its game size, then the game: it flies to the board in one move)
        const playing = on => { if (!on && ov.fillLv) setTimeout(ov.fillLv, 50); { const rb = ov.querySelector('.exres'); if (rb) rb.remove(); } ov.classList.remove('exv-cfg'); if (cfg) cfg.classList.remove('on'); if (on !== ov.classList.contains('exv-play')) { if (ov.slide) ov.slide(() => ov.classList.toggle('exv-play', on), on ? { play: true } : { noD: true }); else ov.classList.toggle('exv-play', on); } pb.hidden = on; acts.hidden = !on; clearInterval(poll); if (on) { syncActs(); poll = setInterval(syncActs, 350); } lock = on; shut(); if (!on) hudEl.innerHTML = ''; };
        const quitGame = () => { if (window.AtlasMuseumPlay) AtlasMuseumPlay.stop(); playing(false); }; ov.quitPlay = quitGame;
        pb.onclick = () => { if (!V3 || !V3.obj) return; pb.disabled = true;
          try { const q = JSON.parse(localStorage.getItem(PK) || '{}'); q[pid] = { lv: +lvS.dataset.v, side: +sdS.dataset.v }; localStorage.setItem(PK, JSON.stringify(q)); } catch (x) {}
          Promise.all([load('museum/play.js?v=' + V), need()]).then(() => { pb.disabled = false; if (!V3 || V3.ov !== ov || !window.AtlasMuseumPlay) return;
            prePlay(); const lv = +lvS.dataset.v, ok = AtlasMuseumPlay.start(pid, { level: lv || 1, mode: lv ? 'ai' : 'pvp', side: +sdS.dataset.v, lang, t: tt, hud: h => { hudEl.innerHTML = h; }, onEnd: res => { try { dispatchEvent(new CustomEvent('atlas-museum-played', { detail: { id, game: pid, res: { win: !!res.win && !res.pvp, draw: !!res.draw, pvp: !!res.pvp, level: lv } } })); } catch (x) {}   /* (2026-12-02: a finished game counts as playing this exhibit — the portal's 「遊んだゲーム」, app.js) */ const k = res.pvp ? 'win' : res.draw ? 'draw' : res.win ? 'win' : 'lose', tx = res.pvp ? (res.winnerText || ui(lang, 'p_draw')) : ui(lang, 'p_' + k); hudEl.innerHTML = `<span class="hm">${esc(tx)}</span>`;
              // the result in the middle of the case (a plaque in the museum's manner) with the portal's end-of-game choices (2026-11-24 user):
              // やめる (back to the card: another level, the other side) · もう一局 (the same level and side again); its × puts it away to look at the board
              const old = ov.querySelector('.exres'); if (old) old.remove(); const rb = document.createElement('div'); rb.className = 'exres ' + k;
              const sc = String(res.score || '').replace(/<[^>]*>/g, '').trim(), sub = [res.pvp ? '' : lv ? (P.levels === 1 ? 'AI' : 'Lv.' + lv) : '', sc && sc !== tx ? sc : ''].filter(Boolean).join(' · ');
              rb.innerHTML = `<button type="button" class="exres-x" data-r="x" aria-label="${esc(ui(lang, 'p_quit'))}">×</button><b>${esc(tx)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}<div class="exres-a"><button type="button" data-r="quit">${esc(I18('bv.quit') || ui(lang, 'p_quit'))}</button><button type="button" class="go" data-r="again">${esc(I18('bv.again') || ui(lang, 'p_start'))}</button></div>`;
              rb.onclick = ev => { const b = ev.target.closest('[data-r]'); if (!b) return; ev.stopPropagation(); const r = b.dataset.r; rb.remove();
                if (r === 'quit') quitGame(); else if (r === 'again') pb.onclick(); };
              setTimeout(() => { if (!rb.isConnected && ov.isConnected && ov.classList.contains('exv-play') && !ov.querySelector('.exres')) { ov.querySelector('.exstage').appendChild(rb); requestAnimationFrame(() => rb.classList.add('on')); } }, 900); } });
            playing(!!ok); if (ok) ov.quitPlay = quitGame; }); }; } }
    const pb = ov.querySelector('.amplay'); if (pb) pb.onclick = () => { close(); setTimeout(() => ctx.open(g.id, null), 280); };
    V3 = { ov, e, close, spin: true };
    const onKey = ev => { if ((ev.key === 'w' || ev.key === 'W') && !ev.repeat && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ov.classList.contains('exv-play')) { const b = ov.querySelector('[data-k="wide"]'); if (b) b.click(); return; }
      if (ev.key === 'Escape') { ev.preventDefault(); if (ov.quitPlay && ov.classList.contains('exv-play')) ov.quitPlay(); else close(); return; }
      // (2026-11-21) I: the 3D debug panel for the piece on show (the room's own panel — table3d.js — stays out of it: stopPropagation)
      if ((ev.key === 'i' || ev.key === 'I') && !ev.repeat && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !(ev.target && ev.target.closest && ev.target.closest('input,textarea,select,[contenteditable]'))) { ev.stopPropagation(); dbgToggle(); } };
    document.addEventListener('keydown', onKey); V3.offKey = () => document.removeEventListener('keydown', onKey);
    ov.querySelectorAll('.exlook [data-n]').forEach(b => b.onclick = () => focusSpot(+b.dataset.n));
    ov.querySelector('[data-k="reset"]').onclick = () => { if (V3 && V3.home) { V3.spin = false; tween(V3.home); } };
    /* the texts can be put away so the piece fills the case (2026-11-23): on a computer the panel folds to the side (the button at the bottom
       right, or the W key); on a phone the sheet is dragged by its grip — down to a strip with the title, up to nearly the whole screen — or
       toggled with the same button. The case really changes size (the layout's own rows / columns) and is redrawn at every step, so the piece follows the panel. */
    { const info = ov.querySelector('.exinfo'), grab = ov.querySelector('.exgrab'), wb = ov.querySelector('[data-k="wide"]'), stage = ov.querySelector('.exstage');
      const sheet = () => getComputedStyle(grab).display !== 'none';   // (the phone layout: the texts under the case)
      /* A change of layout — the texts put away or brought back, a game starting or ending, the sheet dragged — is shown like this: the case
         takes its larger size at once, the panel lies over it at its larger size and is moved with a transform, and the camera draws what the
         case of the moment would show (V3.frame). Nothing is laid out or made anew while it moves; at the end the real layout takes over. */
      let anim = 0, A = null;
      const ext = () => sheet() ? ov.clientHeight - stage.clientHeight : ov.clientWidth - stage.clientWidth;   // how much the panel takes
      const enter = (pMin, pMax) => { const sh = sheet(); A = { sh, pMin, pMax, key: sh ? '--sth' : '--exw', left: !sh && info.getBoundingClientRect().left < stage.getBoundingClientRect().left };
        if (V3) V3.hold = true; ov.style.setProperty(A.key, (sh ? ov.clientHeight - pMin : pMin) + 'px'); ov.classList.add('exv-anim'); info.style.setProperty(sh ? 'height' : 'width', pMax + 'px'); A.W = stage.clientWidth; A.H = stage.clientHeight; };
      const show = (p, noD) => { if (!A) return; const k = p - A.pMin; info.style.transform = A.sh ? `translateY(${(A.pMax - p).toFixed(1)}px)` : `translateX(${((A.left ? -1 : 1) * (A.pMax - p)).toFixed(1)}px)`;
        if (V3 && V3.frame) { if (A.play) V3.frame(A.W, A.H, A.W, A.H); else V3.frame(A.W, A.H, A.sh ? A.W : A.W - k, A.sh ? A.H - k : A.H, A.left ? -k : 0, 0, noD); } };
      const leave = () => { if (!A) return; info.style.removeProperty('width'); info.style.removeProperty('height'); info.style.removeProperty('transform'); ov.style.removeProperty(A.key); ov.classList.remove('exv-anim'); const nd = !!A.noD; A = null; if (V3) { V3.hold = false; if (V3.resize) V3.resize(nd); } };
      // slide(change, o): o.play — a game starts (the case is at its full size at once, so the game frames the board once); o.noD — a game ends
      const slide = (change, o = {}) => { cancelAnimationFrame(anim); const from = A ? A.cur : ext(); leave(); change(); const to = ext();
        if (Math.abs(to - from) < 2 || !ov.isConnected) { if (V3 && V3.resize) V3.resize(!!o.noD); return; } enter(Math.min(from, to), Math.max(from, to)); A.play = o.play; A.noD = o.noD; A.cur = from; show(from, o.noD); const t0 = performance.now(), ms = 300;
        const step = now => { if (!A) return; const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); A.cur = from + (to - from) * e; if (k >= 1 || !ov.isConnected) { leave(); return; } show(A.cur, o.noD); anim = requestAnimationFrame(step); };
        anim = requestAnimationFrame(step); };
      const setSt = st => slide(() => { ov.dataset.st = st; wb.classList.toggle('on', st === 'big'); });
      ov.slide = slide;
      wb.onclick = () => setSt(ov.dataset.st === 'big' ? '' : 'big');
      let d = null;
      grab.onpointerdown = ev => { if (!sheet()) return; cancelAnimationFrame(anim); const p0 = A ? A.cur : ext(); leave(); grab.setPointerCapture(ev.pointerId); const H = ov.clientHeight; d = { y: ev.clientY, p: p0, moved: 0 };
        enter(84, H - 60); A.cur = p0; show(p0); };
      grab.onpointermove = ev => { if (!d || !A) return; const dy = ev.clientY - d.y; d.moved = Math.max(d.moved, Math.abs(dy)); A.cur = Math.max(A.pMin, Math.min(A.pMax, d.p - dy)); show(A.cur); };
      const up = ev => { if (!d) return; const H = ov.clientHeight, h = H - (A ? A.cur : ext()), was = ov.dataset.st || '', tap = d.moved < 6; d = null;
        setSt(tap ? (was === 'big' ? '' : was === 'text' ? '' : 'big') : h > H * .68 ? 'big' : h < H * .36 ? 'text' : ''); };
      grab.onpointerup = up; grab.onpointercancel = up; }
    ov.querySelector('[data-k="spin"]').onclick = () => { if (!V3) return; V3.spin = !V3.spin; ov.querySelector('[data-k="spin"]').classList.toggle('on', V3.spin); go(); };
    ov.querySelector('[data-k="spin"]').classList.add('on');
    { const sb = ov.querySelector('[data-k="spots"]'), setSp = off => { ov.classList.toggle('nospots', off); sb.classList.toggle('on', off); sb.setAttribute('aria-pressed', off); const l = SPT[lang] || SPT.en; sb.setAttribute('aria-label', l); sb.title = l; };
      sb.onclick = () => { const off = !ov.classList.contains('nospots'); try { localStorage.setItem(NOSP, off ? '1' : '0'); } catch (e) {} setSp(off); };
      setSp(noSpots()); }
    const fb = ov.querySelector('[data-k="flip"]'); if (fb) fb.onclick = () => { if (!V3 || !V3.flip) return; V3.flip.to = V3.flip.to ? 0 : 1; fb.classList.toggle('on', !!V3.flip.to); go(); };
    Promise.all([load('museum/ex/' + id + '.js?v=' + V), e.src ? e.src() : 0]).then(() => { const B = window.AtlasEx && AtlasEx[id]; return B && B.ready ? B.ready() : 0; }).then(() => { if (V3 && V3.ov === ov) build(e); });
  }

  // a soft gallery environment for reflections (a dark room with a bright ceiling panel and warm side washes), made once per renderer
  function envMap(R, TT) {
    const s = new TT.Scene(), pm = new TT.PMREMGenerator(R);
    const room = new TT.Mesh(new TT.BoxGeometry(20, 12, 20), new TT.MeshBasicMaterial({ color: 0x1a120c, side: TT.BackSide })); s.add(room);
    const panel = (w, h, c, x, y, z, rx, ry) => { const m = new TT.Mesh(new TT.PlaneGeometry(w, h), new TT.MeshBasicMaterial({ color: c, side: TT.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); s.add(m); };
    /* (the ceiling light: two narrow strips, not one big panel — a big bright panel mirrored in flat glossy boards as a white wash that hid the inlay) */ panel(1.6, 7, 0xd8cdb8, -3.2, 5.9, -1.5, Math.PI / 2); panel(1.6, 7, 0xb8ad9c, 3.4, 5.9, 2.5, Math.PI / 2); panel(8, 8, 0x3a3128, 0, 5.95, 0, Math.PI / 2); panel(6, 4, 0x7a5a3a, -9.9, 1, 0, 0, Math.PI / 2); panel(6, 4, 0x6a5040, 9.9, 1, 0, 0, -Math.PI / 2); panel(10, 3, 0x3a2a1e, 0, -1, -9.9);
    const rt = pm.fromScene(s, .04); pm.dispose(); s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return rt;
  }
  function build(e) {
    const TT = window.THREE, X = window.Table3D, ov = V3.ov, cv = ov.querySelector('canvas'), stage = ov.querySelector('.exstage');
    const B = window.AtlasEx && AtlasEx[e.id]; if (!TT || !B) { ov.querySelector('.exload').textContent = ui(lang, 'fail'); return; }
    // the case's drawing surface is kept from one piece to the next (2026-11-23): making a WebGL context and the room's reflections anew
    // at every opening was a large part of the wait. It is let go a minute after the last case is closed.
    clearTimeout(poolT); if (POOL) { let lost = true; try { lost = POOL.R.getContext().isContextLost(); } catch (x) {} if (lost) dropPool(); }
    const fresh = !POOL; if (fresh) POOL = { R: new TT.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }) }; else cv.replaceWith(POOL.R.domElement);
    const R = POOL.R; if (fresh) POOL.env = envMap(R, TT);
    R.setPixelRatio(Math.min(devicePixelRatio || 1, phone() ? 1.5 : 2));
    R.outputColorSpace = TT.SRGBColorSpace; R.toneMapping = TT.ACESFilmicToneMapping; R.toneMappingExposure = .85;   // (.98 blew out ivory and pale wood on phones)
    R.shadowMap.enabled = true; R.shadowMap.type = TT.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
    if (R.debug && !DBG.on) R.debug.checkShaderErrors = false;   // (asking the driver for each program's log waits for its compile: 0.1–0.2 s when a case opens)
    const scene = new TT.Scene(), env = POOL.env; scene.environment = env.texture;
    let obj; try { obj = B.build(TT, X, kit); } catch (err) { console.warn('[gallery]', err); ov.querySelector('.exload').textContent = ui(lang, 'fail'); return; }
    const aniso = R.capabilities.getMaxAnisotropy();
    // on a phone no texture is kept longer than 1536 px (a 2048² picture is 22 MB of video memory with its mip-maps; the screen cannot show the difference)
    const small = t => { const im = t.image, cap = 1536; if (!phone() || !im || !im.getContext || Math.max(im.width, im.height) <= cap) return; const k = cap / Math.max(im.width, im.height), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; };
    obj.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
      // every texture mip-mapped and filtered at the device's best anisotropy (fine inlay lines shimmered at a distance on phones)
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k in m) { const t = m[k]; if (t && t.isTexture) { t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = TT.LinearMipmapLinearFilter; small(t); } } }); });
    // sit it on a plinth: the plinth fits the piece's footprint with a margin
    const bb = new TT.Box3().setFromObject(obj), sz = bb.getSize(new TT.Vector3()), cen = bb.getCenter(new TT.Vector3());
    obj.position.x -= cen.x; obj.position.z -= cen.z; obj.position.y -= bb.min.y;
    const pw = sz.x * 1.16 + Math.max(sz.x, sz.z) * .08, pd = sz.z * 1.16 + Math.max(sz.x, sz.z) * .08, ph = Math.max(sz.x, sz.z) * .14;
    const plMat = new TT.MeshStandardMaterial({ color: new TT.Color('#1b1612').convertSRGBToLinear(), roughness: .9, metalness: 0 });
    const plTop = new TT.MeshStandardMaterial({ color: new TT.Color('#231d18').convertSRGBToLinear(), roughness: .95, metalness: 0 });
    const plinth = new TT.Mesh(new TT.BoxGeometry(pw, ph, pd), [plMat, plMat, plTop, plMat, plMat, plMat]); plinth.position.y = -ph / 2; plinth.receiveShadow = true;
    // a pivot at the piece's middle, so a two-sided piece (B.flip) can be turned over in the case
    const pivot = new TT.Group(); pivot.position.y = sz.y / 2; obj.position.y -= sz.y / 2; pivot.add(obj);
    scene.add(plinth, pivot);
    // light: a warm key spot from above and in front (the only shadow), a cool rim from behind, a soft fill
    const rf = Math.hypot(sz.x, sz.z) / 2, r = Math.max(rf, Math.hypot(rf, sz.y / 2) * .92) + .2;   // (tall pieces: the height counts too)
    scene.add(new TT.HemisphereLight(0xfff2e0, 0x2a1d14, .62)); scene.environmentIntensity = .5;   // (the room's reflections halved, the diffuse fill raised instead: seen at a low angle, glossy tops mirrored the walls and washed out)
    const key = new TT.SpotLight(0xfff0dc, 2.5, 0, .55, .6, 0); key.position.set(r * .2, r * 3.7, r * .5);   // (steep, ~82°: its glare on a flat board then falls outside the camera's range of pitch) key.target.position.set(0, 0, 0); key.castShadow = true;
    key.shadow.mapSize.set(phone() ? 1024 : 2048, phone() ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.camera.near = r * .5; key.shadow.camera.far = r * 8; key.shadow.radius = 4;
    scene.add(key, key.target); V3.key = key;
    // rim and fill come in almost level with the table: they edge and fill the sides but barely touch a flat top. (Higher up — 25° and 17° —
    // each one's mirror image flashed across the whole top of a glossy board as the camera passed: the "white-out" and the flicker.)
    const rim = new TT.DirectionalLight(0xcfe0ff, .6); rim.position.set(-r * 2, r * .08, -r * 2.5); scene.add(rim);
    const fill = new TT.DirectionalLight(0xffe2c4, .34); fill.position.set(-r * 2.5, r * .1, r * 2); scene.add(fill);
    const cam = new TT.PerspectiveCamera(30, 1, Math.max(.01, r * .08), r * 14);   // (a tight near/far: phones have little depth precision, and coplanar inlays shimmered)
    const tgt = new TT.Vector3(0, sz.y > rf ? sz.y * .46 : Math.min(sz.y * .45, r * .3), 0);
    // the start view: [yaw, pitch, distance factor]
    const [yaw0, pit0, df] = e.view || [-.5, .6, 1];
    const fitD = () => { const a = cam.aspect, vf = cam.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * a); return r * 1.32 / Math.sin(Math.min(vf, hf) / 2); };
    Object.assign(V3, { slow: phone(), R, scene, cam, obj, pivot, py: sz.y / 2, flip: B.flip ? { t: 0, to: 0 } : null, env, tgt, r, e, sph: { yaw: yaw0, pit: pit0, d: 0 }, vel: { yaw: 0, pit: 0 }, home: null, raf: 0, need: 2, last: 0, plinth, fitD, df });
    let rw = 0, rh = 0;
    /* frame(W, H, w, h, ox, oy, noD): the drawing surface is W × H; the picture is what a case of w × h would show, at the surface's corner
       (shifted by ox, oy), and goes on beyond it. So a panel can slide over the case without the surface being made anew at every step
       (that was the stutter: 2026-11-23) — while it slides the camera alone changes, and when it has arrived the real size gives the same picture. */
    const frame = (W, H, w, h, ox, oy, noD) => { if (W !== rw || H !== rh) { rw = W; rh = H; R.setSize(W, H, false); }
      cam.aspect = w / h; if (w === W && h === H) cam.clearViewOffset(); else cam.setViewOffset(w, h, ox || 0, oy || 0, W, H); cam.updateProjectionMatrix(); const nd = fitD() * df, play = ov.classList.contains('exv-play');
      // (the case grew or shrank — the texts were put away or brought back: the piece keeps its share of the picture)
      if (!V3.sph.d) V3.sph.d = nd; else if (V3.fit0 && !play && !V3.fitP && !noD) { V3.tw = null; V3.sph.d *= nd / V3.fit0; }
      V3.fit0 = nd; V3.fitP = play;   /* (a game sets its own view, and gives the old one back when it ends) */ if (!play) V3.home = { yaw: yaw0, pit: pit0, d: nd };
      // drawn at once (a canvas is blank after it is resized)
      if (V3.spots) { const S = V3.sph, t = V3.tgt; cam.position.set(t.x + S.d * Math.cos(S.pit) * Math.sin(S.yaw), t.y + S.d * Math.sin(S.pit), t.z + S.d * Math.cos(S.pit) * Math.cos(S.yaw)); cam.lookAt(t); R.render(scene, cam); place(); }
      go(); };
    V3.frame = frame;
    const resize = noD => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || V3.hold || (w === rw && h === rh && !(cam.view && cam.view.enabled))) return; frame(w, h, w, h, 0, 0, noD === true); };
    V3.resize = resize; V3.ro = new ResizeObserver(resize); V3.ro.observe(stage); resize();
    // spots: the numbered details (model coordinates; the piece was moved onto the plinth, so add its offset)
    V3.spots = (e.spots || obj.userData.spots || []).map(p => new TT.Vector3(p[0], p[1], p[2]));   // (model coordinates: placed through the piece's matrix each frame)
    const sl = ov.querySelector('.exspots'); sl.innerHTML = V3.spots.map((_, i) => `<button type="button" class="exspot" data-n="${i}">${i + 1}</button>`).join('');
    sl.querySelectorAll('.exspot').forEach(b => b.onclick = () => focusSpot(+b.dataset.n));
    bindInput(stage);
    R.shadowMap.needsUpdate = true;
    ov.querySelector('.exload').hidden = true;
    go();
    seen(e.id);
  }
  /* ---------- ミュゼフク (musowl): the museum's Atlamo, earned by looking round the collection ----------
     N one piece seen · R every regular piece · SR a special exhibit opened · SSR every piece, special ones included */
  // 番号を隠す (2026-11-24 ユーザー): one switch for the numbered spots, shared with the other room ('atlas-museum-nospots')
  const NOSP = 'atlas-museum-nospots', SPT = { ja: '番号を隠す', en: 'Hide numbers', zh: '隐藏编号', 'zh-TW': '隱藏編號', ko: '번호 숨기기', es: 'Ocultar números', fr: 'Masquer les numéros', pt: 'Ocultar números', de: 'Nummern ausblenden', ru: 'Скрыть номера', tr: 'Numaraları gizle', id: 'Sembunyikan nomor', hi: 'नंबर छिपाएँ', ar: 'إخفاء الأرقام' };
  const noSpots = () => { try { return localStorage.getItem(NOSP) === '1'; } catch (e) { return false; } };
  const SEEN = 'atlas-museum-seen';
  const MK = (r, ids, n) => { try { if (window.AtlasMuseum && AtlasMuseum.mark) AtlasMuseum.mark(r, ids, n); } catch (e) {} };   // (館内スタンプ帳)

  const seenList = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]') || []; } catch (x) { return []; } };
  function ranks(L) {
    const reg = EX.filter(x => !x.lock), sp = EX.filter(x => x.lock), has = x => L.includes(x.id), r = [];
    if (L.length) r.push(0); if (reg.every(has)) r.push(1); if (sp.some(isOpen)) r.push(2); if (EX.every(has)) r.push(3); return r;
  }
  function seen(id) {
    let L = seenList();
    if (!L.includes(id)) { L.push(id); try { localStorage.setItem(SEEN, JSON.stringify(L)); } catch (x) {} }
    MK('gallery', L.filter(i => EX.some(e => e.id === i)), EX.length);
    reward(L);
  }
  function reward(L) {
    if (!ctx.grant) return;
    const want = ranks(L);
    if (host && host.isConnected) render(host, ctx);   // (the guide strip in the room shows the new rank)
    const got = ctx.grant(want.map(t => 'av-musowl-' + t)); if (!got.length || !V3) return;
    const box = document.createElement('div'); box.className = 'exgift';
    box.innerHTML = got.map(g => `<div class="exg"><img src="${g.img}" alt=""><div><small>${esc(ui(lang, 'gift'))}</small><b>${esc(g.name)}</b></div></div>`).join('');
    // shown once the case has settled (the first frames upload the textures), then kept for a while
    const ov = V3.ov; setTimeout(() => { if (!ov.isConnected) return; ov.querySelector('.exstage').appendChild(box);
      requestAnimationFrame(() => requestAnimationFrame(() => { box.classList.add('on'); setTimeout(() => { box.classList.remove('on'); setTimeout(() => box.remove(), 400); }, 4600); })); }, 900);
  }
  function teardown() {
    if (!V3) return;
    cancelAnimationFrame(V3.raf); if (V3.ro) V3.ro.disconnect(); if (V3.offKey) V3.offKey(); if (V3.offIn) V3.offIn();
    if (V3.obj && V3.obj.userData.dispose) { try { V3.obj.userData.dispose(); } catch (x) {} }
    if (V3.scene) V3.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { for (const k in x) { const v = x[k]; if (v && v.isTexture) v.dispose(); } x.dispose(); }); });
    if (DBG.el) DBG.el.hidden = true;
    if (V3.scene) V3.scene.traverse(o => { if (o.isLight && o.dispose) o.dispose(); });   // (the shadow map)
    if (V3.R) { try { V3.R.renderLists.dispose(); V3.R.setSize(2, 2, false); V3.R.clear(); } catch (x) {} }   // (the surface itself is kept — see build — but small while it waits)
    V3 = null;
    clearTimeout(poolT); poolT = setTimeout(() => { if (!V3) dropPool(); }, 60000);
  }
  let POOL = null, poolT = 0;
  function dropPool() { if (!POOL) return; try { POOL.env.dispose(); POOL.R.dispose(); POOL.R.forceContextLoss(); } catch (x) {} POOL = null; }
  addEventListener('pagehide', () => { if (!V3) dropPool(); });

  /* ---------- I key: the debug panel (2026-11-21; the same look as the 3D table's, atlas/table3d.js) ---------- */
  const DBG = { on: (() => { try { return !!sessionStorage.getItem('t3d-debug'); } catch (x) { return false; } })(), el: null, fr: 0, t: 0, fps: 0, last: 0 };
  const fmtN = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n);
  function dbgPaint() {
    if (!DBG.on) return;
    if (!DBG.el) { if (!document.querySelector('style[data-t3dbg]')) { const st = document.createElement('style'); st.dataset.t3dbg = '1'; st.textContent = '.t3dbg{position:fixed;left:10px;bottom:10px;z-index:2147483000;min-width:300px;max-width:min(440px,calc(100vw - 20px));padding:10px 12px;border-radius:10px;background:rgba(14,16,22,.82);color:#e8ecf4;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;pointer-events:none;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-shadow:0 4px 18px rgba(0,0,0,.3)}.t3dbg div{display:flex;gap:10px;justify-content:space-between}.t3dbg i{font-style:normal;color:#9aa6bc;white-space:nowrap}.t3dbg span{text-align:right}.t3dbg b{color:#fff}.t3dbg hr{border:0;border-top:1px solid rgba(255,255,255,.14);margin:5px 0}.t3dbg .t3dbg-h{font-weight:700;letter-spacing:.08em;color:#ffd27a;margin-bottom:4px}.t3dbg .t3dbg-h span{font-weight:400;color:#8a94a8;letter-spacing:0}'; document.head.appendChild(st); }
      DBG.el = document.createElement('div'); DBG.el.className = 't3dbg'; DBG.el.style.zIndex = '2147483600'; document.body.appendChild(DBG.el); }
    if (!V3 || !V3.R || !V3.scene) { DBG.el.hidden = true; return; }
    DBG.el.hidden = false;
    let tri = 0, mesh = 0, pts = 0, lights = 0, shadows = 0;
    V3.scene.traverse(o => { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) { v = false; break; } if (!v) return;
      if (o.isLight) { lights++; if (o.castShadow) shadows++; }
      if ((o.isMesh || o.isPoints || o.isLine) && o.geometry) { const gm = o.geometry, n = gm.index ? gm.index.count : gm.attributes.position ? gm.attributes.position.count : 0, k = o.isInstancedMesh ? o.count : 1; if (o.isMesh) { tri += n / 3 * k; mesh++; } else pts += n * k; } });
    const R = V3.R, info = R.info, gl = R.getContext(), sz = R.getSize(new (window.THREE.Vector2)()), idle = performance.now() - DBG.last > 700, c = V3.cam, S = V3.sph || {};
    const gpu = (() => { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)).slice(0, 48) : 'webgl' + (R.capabilities.isWebGL2 ? '2' : '1'); } catch (x) { return '-'; } })();
    const rows = [
      ['place', 'museum · 所蔵品'],
      ['piece', (V3.e && V3.e.id) || '-'],
      ['', ''],
      ['tris · piece', `<b${tri > 120000 ? ' style="color:#ff8a7a"' : ''}>${fmtN(Math.round(tri))}</b>` + (idle ? '  (停止中 · 描画なし)' : `  (drawn ${fmtN(info.render.triangles)})`)],
      ['meshes', String(mesh)],
      ['points / lines', fmtN(pts)],
      ['draw calls', String(idle ? 0 : info.render.calls)],
      ['lights', `${lights} (${shadows} with shadow)`],
      ['geom / tex', `${info.memory.geometries} / ${info.memory.textures}`],
      ['programs', String((info.programs || []).length)],
      ['', ''],
      ['fps', idle ? '0 (停止中)' : DBG.fps ? DBG.fps.toFixed(0) : '-'],
      ['canvas', `${Math.round(sz.x)}×${Math.round(sz.y)} @${R.getPixelRatio().toFixed(2)}x · exp ${R.toneMappingExposure.toFixed(2)}`],
      ['camera', c ? `fov ${c.fov.toFixed(1)} · dist ${(S.d || 0).toFixed(2)} · pitch ${(S.pit || 0).toFixed(2)} · yaw ${((S.yaw || 0) % 6.283).toFixed(2)}` : '-'],
      ['gpu', gpu],
    ];
    DBG.el.innerHTML = '<div class="t3dbg-h">3D DEBUG <span>I で閉じる</span></div>' + rows.map(([k, v]) => k ? `<div><i>${k}</i><span>${v}</span></div>` : '<hr>').join('');
  }
  function dbgTick(now) { DBG.fr++; DBG.last = now; if (now - DBG.t > 500) { DBG.fps = DBG.fr * 1000 / (now - DBG.t); DBG.fr = 0; DBG.t = now; dbgPaint(); } }
  function dbgToggle(on) {
    DBG.on = on === undefined ? !DBG.on : !!on; try { sessionStorage.setItem('t3d-debug', DBG.on ? '1' : ''); } catch (x) {}
    if (!DBG.on) { if (DBG.el) DBG.el.hidden = true; return; }
    DBG.t = performance.now(); DBG.fr = 0; dbgPaint(); if (V3) { V3.need = Math.max(V3.need || 0, 40); go(); }
  }
  setInterval(() => { if (DBG.on && V3 && V3.R) dbgPaint(); }, 1000);   // (drawing sleeps when nothing moves: keep the numbers fresh)

  /* ---------- drawing: only while something moves ---------- */
  const awake = () => !document.hidden && document.hasFocus();
  function go() { if (V3 && V3.R && !V3.raf) { V3.last = performance.now(); V3.raf = requestAnimationFrame(frame); } }
  function frame(now) {
    if (!V3 || !V3.R) return; V3.raf = 0;
    const dt = Math.min(.05, (now - V3.last) / 1000); V3.last = now;
    const S = V3.sph; let moving = false;
    if (V3.tw) { const k = Math.min(1, (now - V3.tw.t0) / V3.tw.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; S.yaw = V3.tw.a.yaw + (V3.tw.b.yaw - V3.tw.a.yaw) * e; S.pit = V3.tw.a.pit + (V3.tw.b.pit - V3.tw.a.pit) * e; S.d = V3.tw.a.d + (V3.tw.b.d - V3.tw.a.d) * e; if (V3.tw.ta) V3.tgt.lerpVectors(V3.tw.ta, V3.tw.tb, e); if (k >= 1) V3.tw = null; moving = true; }   // (tgt: the point looked at glides too — a game's focus, museum/play.js)
    if (!V3.drag && (Math.abs(V3.vel.yaw) > 1e-4 || Math.abs(V3.vel.pit) > 1e-4)) { S.yaw += V3.vel.yaw; S.pit += V3.vel.pit; V3.vel.yaw *= .9; V3.vel.pit *= .9; moving = true; }
    if (V3.spin && !V3.drag && !V3.tw && awake()) { S.yaw += dt * .16; moving = true; }   // (the turntable keeps turning until it is touched or switched off: 2026-11-23, the user's choice)
    if (V3.flip && V3.flip.t !== V3.flip.to) {   // turning a two-sided piece over: lift, roll half a turn, set down
      const F = V3.flip; F.t = F.to > F.t ? Math.min(F.to, F.t + dt / .9) : Math.max(F.to, F.t - dt / .9);
      const k = F.t < .5 ? 2 * F.t * F.t : 1 - Math.pow(-2 * F.t + 2, 2) / 2;
      V3.pivot.rotation.z = Math.PI * k; V3.pivot.position.y = V3.py + Math.sin(Math.PI * F.t) * V3.r * .5; V3.R.shadowMap.needsUpdate = true; moving = true;
    }
    S.pit = Math.max(.08, Math.min(V3.pitMax || 1.35, S.pit));   // (pitMax: a game looks straight down on its board, museum/play.js)
    // phones (battery): the slow things — the case turning by itself, a game's pulsing marks and moving pieces — are drawn at 30 frames a second; a finger, a zoom, a camera move stay at full rate
    if (V3.slow && !V3.tw && !V3.drag && now - (V3.drawn || 0) < 30) { V3.raf = requestAnimationFrame(frame); return; }
    V3.drawn = now;
    const c = V3.cam, t = V3.tgt; c.position.set(t.x + S.d * Math.cos(S.pit) * Math.sin(S.yaw), t.y + S.d * Math.sin(S.pit), t.z + S.d * Math.cos(S.pit) * Math.cos(S.yaw)); c.lookAt(t);
    V3.R.render(V3.scene, c);
    if (DBG.on) dbgTick(now);
    place();
    if (moving || V3.need-- > 0) { if (awake()) go(); }
  }
  // the numbered spots and the 10 cm bar follow the camera
  function place() {
    const ov = V3.ov, st = ov.querySelector('.exstage'), w = st.clientWidth, h = st.clientHeight, c = V3.cam;
    const P = new (window.THREE.Vector3)();
    V3.obj.updateWorldMatrix(true, false);
    ov.querySelectorAll('.exspot').forEach((b, i) => { P.copy(V3.spots[i]).applyMatrix4(V3.obj.matrixWorld); const up = V3.flip && V3.flip.t > .5; b.hidden = !!V3.e.side && (V3.e.side[i] === 1) !== !!up; P.project(c); const vis = P.z < 1; b.style.transform = `translate(${((P.x + 1) / 2 * w).toFixed(1)}px,${((1 - P.y) / 2 * h).toFixed(1)}px)`; b.style.opacity = vis ? '' : '0'; });
    // 10 cm on screen at the target's depth
    if (!V3.e.cm) { ov.querySelector('.exscale').hidden = true; return; }
    const cm = V3.e.cm, u = 10 / cm, dist = c.position.distanceTo(V3.tgt), px = u / (2 * dist * Math.tan(c.fov * Math.PI / 360)) * h;
    const bar = ov.querySelector('.exscale'); bar.style.setProperty('--w', Math.max(12, Math.min(w * .4, px)).toFixed(1) + 'px'); bar.hidden = !(px > 10);
  }
  function tween(to, ms = 700) { if (!V3) return; V3.vel.yaw = V3.vel.pit = 0; V3.tw = { a: Object.assign({}, V3.sph), b: Object.assign({}, to), t0: performance.now(), ms, ta: to.tgt ? V3.tgt.clone() : null, tb: to.tgt || null }; const d = to.yaw - V3.sph.yaw; V3.tw.b.yaw = V3.sph.yaw + Math.atan2(Math.sin(d), Math.cos(d)); go(); }
  function focusSpot(i) {
    if (!V3 || !V3.spots || !V3.spots[i]) return;
    V3.spin = false; V3.ov.querySelector('[data-k="spin"]').classList.remove('on');
    V3.obj.updateWorldMatrix(true, false); const p = V3.spots[i].clone().applyMatrix4(V3.obj.matrixWorld), t = V3.tgt, yaw = Math.atan2(p.x - t.x, p.z - t.z + .001);
    tween({ yaw: Math.hypot(p.x, p.z) > V3.r * .25 ? yaw : V3.sph.yaw, pit: .72, d: V3.fitD() * .62 });
    V3.ov.querySelectorAll('.exlook li').forEach((li, k) => li.classList.toggle('on', k === i));
    V3.ov.querySelectorAll('.exspot').forEach((b, k) => b.classList.toggle('on', k === i));
    const li = V3.ov.querySelector(`.exlook li:nth-child(${i + 1})`); if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function bindInput(el) {
    const pts = new Map(); let pinch = 0, d0 = 0, tap = 0;
    const down = e => { if (e.target.closest('.exb,.exspot,.expcard')) return;   /* (a game on the board: no turning — a tap is always a move — but the wheel and a pinch still zoom, as in every game) */ el.setPointerCapture && el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); V3.dragD = 0; V3.drag = true; V3.tw = null; V3.vel.yaw = V3.vel.pit = 0;
      if (V3.spin) { V3.spin = false; V3.ov.querySelector('[data-k="spin"]').classList.remove('on'); }
      if (pts.size === 2) { const a = [...pts.values()]; pinch = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); d0 = V3.sph.d; }
      const now = performance.now(); if (pts.size === 1 && now - tap < 320 && V3.home && !V3.playing) { tween(V3.home); } tap = now; go(); };
    const move = e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const a = [...pts.values()], dd = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); V3.sph.d = clampD(d0 * pinch / Math.max(1, dd)); }
      else if (V3.playing) {   // a game: a slide moves the board sideways (along the screen's width — or its height while the board is turned for a phone held sideways), a tap stays a move
        V3.dragD = (V3.dragD || 0) + Math.abs(dx) + Math.abs(dy); if (V3.dragD > 8) V3.dragEnd = performance.now();
        if (V3.tgtBase && V3.panLim && V3.dragD > 8) { const k = 2 * V3.sph.d * Math.tan(V3.cam.fov * Math.PI / 360) / Math.max(1, el.clientHeight), y = V3.sph.yaw, L = V3.panLim;
          // the board follows the finger both ways (the screen's right and up, read on the table); kept within reach of the board
          const R = [Math.cos(y), -Math.sin(y)], U = [-Math.sin(y), -Math.cos(y)], o = V3.panXZ || (V3.panXZ = [0, 0]);
          o[0] += (-dx * R[0] + dy * U[0]) * k; o[1] += (-dx * R[1] + dy * U[1]) * k; o[0] = Math.max(-L, Math.min(L, o[0])); o[1] = Math.max(-L, Math.min(L, o[1]));
          V3.tgt.set(V3.tgtBase.x + o[0], V3.tgtBase.y, V3.tgtBase.z + o[1]); } }
      else if (!V3.playing) { V3.dragD = (V3.dragD || 0) + Math.abs(dx) + Math.abs(dy); if (V3.dragD > 8) V3.dragEnd = performance.now(); const k = 5.5 / Math.max(300, el.clientWidth); V3.vel.yaw = -dx * k; V3.vel.pit = dy * k; V3.sph.yaw += V3.vel.yaw; V3.sph.pit += V3.vel.pit; }
      go(); };
    const up = e => { pts.delete(e.pointerId); if (!pts.size) { V3.drag = false; go(); } };
    const wheel = e => { e.preventDefault(); V3.tw = null; V3.sph.d = clampD(V3.sph.d * Math.exp(e.deltaY * .0012)); go(); };
    const vis = () => go();
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false });
    addEventListener('focus', vis); document.addEventListener('visibilitychange', vis);
    V3.offIn = () => { removeEventListener('focus', vis); document.removeEventListener('visibilitychange', vis); };
  }
  const clampD = d => Math.max(V3.fitD() * (V3.playing ? .12 : .32), Math.min(V3.fitD() * 1.9, d));

  /* ---------- a small kit for the pieces' builders (museum/ex/*.js) ---------- */
  const kit = {
    // a canvas texture drawn by fn(g, w, h); srgb for colour maps, linear for roughness / bump
    tex(w, h, fn, o = {}) { const TT = window.THREE, c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new TT.CanvasTexture(c);
      t.colorSpace = o.data ? TT.NoColorSpace : TT.SRGBColorSpace; t.anisotropy = 8; if (o.rep) { t.wrapS = t.wrapT = TT.RepeatWrapping; t.repeat.set(o.rep[0], o.rep[1]); } return t; },
    lin: c => new (window.THREE.Color)(c).convertSRGBToLinear(),
    mat(o) { const TT = window.THREE, p = Object.assign({}, o); if (typeof p.color === 'string') p.color = kit.lin(p.color); return new TT[p.clearcoat != null || p.sheen != null ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](p); },
    /* A carved block from two height paintings (front and back) — for figures cut from one piece of ivory, wood or stone.
       o: { w, h (cm, the painting's size; the block stands on y = 0, centred on x), px (painting width in pixels, 320),
            mask(g)   paints the silhouette in white on black            } all painters draw in centimetres, x from the middle,
            thick(g)  optional: greys for the block's thickness (white = 1)  } y up from the base, on a canvas 2D context
            front(g), back(g)  paint the carving on mid-grey #808080: lighter stands out, darker is cut in (± o.relief cm)
            depth (cm, half the block's thickness), round (cm, how far in from the outline the surface curves away),
            relief (cm), nx (grid columns per side, 36), tex (a canvas: the material's colour), dirt [r,g,b] (what gathers in the cuts),
            dirtK (how much, 1), mat { roughness, … } }
       Returns a Group (front faces +z). The mesh carries the large forms; a bump map carries what the grid is too coarse for;
       the colour map darkens the cuts the way grime does. Triangles: about 4 · nx · nx · h / w, less outside the outline. */
    relief(o) {
      const TT = window.THREE, W = o.px || 320, H = Math.round(W * o.h / o.w), N = W * H, s = W / o.w;
      const paint = (fn, fill) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, W, H);
        if (fn) { g.save(); g.translate(W / 2, H); g.scale(s, -s); g.lineCap = g.lineJoin = 'round'; fn(g); g.restore(); }
        const d = g.getImageData(0, 0, W, H).data, a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = d[i * 4] / 255; return a; };
      const blur = (a, r) => { r = Math.max(1, Math.round(r)); const k = 1 / (2 * r + 1); let src = a; const tmp = new Float32Array(N);
        for (let p = 0; p < 3; p++) { const out = new Float32Array(N);
          for (let y = 0; y < H; y++) { const row = y * W; let acc = 0; for (let x = -r; x <= r; x++) acc += src[row + Math.min(W - 1, Math.max(0, x))];
            for (let x = 0; x < W; x++) { tmp[row + x] = acc * k; acc += src[row + Math.min(W - 1, x + r + 1)] - src[row + Math.max(0, x - r)]; } }
          for (let x = 0; x < W; x++) { let acc = 0; for (let y = -r; y <= r; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
            for (let y = 0; y < H; y++) { out[y * W + x] = acc * k; acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } }
          src = out; }
        return src; };
      const mask = paint(o.mask, '#000'), pil = blur(mask, (o.round || .5) * s / 2.2), thick = o.thick ? blur(paint(o.thick, '#fff'), (o.round || .5) * s / 2.2) : null;
      const depth = o.depth || 1, rel = o.relief || .3, nx = o.nx || 36, ny = Math.max(2, Math.round(nx * o.h / o.w)), dirt = o.dirt || [92, 62, 34], dk = o.dirtK == null ? 1 : o.dirtK;
      const texD = (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); if (o.tex) g.drawImage(o.tex, 0, 0, W, H); else { g.fillStyle = '#d8c8a4'; g.fillRect(0, 0, W, H); } return g.getImageData(0, 0, W, H); })();
      const G = new TT.Group();
      const side = (fn, back) => {
        const det = fn ? blur(paint(fn, '#808080'), o.soft || 1) : null, Hh = new Float32Array(N);
        const M = i => { if (!back) return i; const x = i % W; return i - x + (W - 1 - x); };   // (the outline as seen from behind)
        for (let i = 0; i < N; i++) { const j = M(i), p = Math.sqrt(Math.max(0, Math.min(1, pil[j] * 2 - 1))); Hh[i] = p * (depth * (thick ? thick[j] : 1) + (det ? (det[i] - .502) * 2 * rel : 0)); }
        const lo = blur(Hh, Math.max(1, W / nx * .6)), c1 = blur(Hh, 2), c2 = blur(Hh, Math.max(3, W / 28));
        const col = new ImageData(W, H), bmp = new ImageData(W, H), cd = col.data, bd = bmp.data, td = texD.data;
        for (let i = 0; i < N; i++) { const j = M(i), q = i * 4;
          const edge = Math.max(0, Math.min(1, (pil[j] - .62) * 6)), cut = Math.max(0, Math.min(1, ((c1[i] - Hh[i]) * 9 + (c2[i] - Hh[i]) * 2.2) / rel)) * dk * edge, k = Math.min(.85, cut);
          cd[q] = td[q] + (dirt[0] - td[q]) * k; cd[q + 1] = td[q + 1] + (dirt[1] - td[q + 1]) * k; cd[q + 2] = td[q + 2] + (dirt[2] - td[q + 2]) * k;
          cd[q + 3] = 255;
          const b = Math.max(0, Math.min(255, 128 + (Hh[i] - lo[i]) / rel * 150)); bd[q] = bd[q + 1] = bd[q + 2] = b; bd[q + 3] = 255; }
        // colour bleeds a little past the outline, so the mip-maps do not pull black in at the edge
        const map = kit.tex(W, H, g => g.putImageData(col, 0, 0)), bump = kit.tex(W, H, g => g.putImageData(bmp, 0, 0), { data: true });
        const bil = (A, x, y, mir) => { x = Math.min(W - 1.001, Math.max(0, x)); y = Math.min(H - 1.001, Math.max(0, y)); if (mir) x = W - 1 - x; const x0 = Math.min(W - 2, x | 0), y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * W + x0;
          return (A[i] * (1 - fx) + A[i + 1] * fx) * (1 - fy) + (A[i + W] * (1 - fx) + A[i + W + 1] * fx) * fy; };
        // the grid; a vertex outside the outline is slid onto it (down the slope of the blurred mask), so the block ends in a clean edge at z = 0
        const pos = [], uv = [], idx = [], inside = [], cell = (W - 1) / nx;
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let x = i / nx * (W - 1), y = (1 - j / ny) * (H - 1), mv = bil(pil, x, y, back); const was = mv >= .5;
          if (!was) { const x0 = x, y0 = y; for (let k = 0; k < 10 && mv < .497; k++) { const gx = (bil(pil, x + 1, y, back) - bil(pil, x - 1, y, back)) / 2, gy = (bil(pil, x, y + 1, back) - bil(pil, x, y - 1, back)) / 2, g2 = gx * gx + gy * gy; if (g2 < 1e-9) break;
              const st = Math.min(cell * .6, (.5 - mv) / Math.sqrt(g2)) / Math.sqrt(g2); x += gx * st; y += gy * st; mv = bil(pil, x, y, back); if (Math.hypot(x - x0, y - y0) > cell * 2.2) break; } }
          const ok = was || mv >= .49, u = x / (W - 1), v = 1 - y / (H - 1);
          pos.push((u - .5) * o.w, v * o.h, was ? Math.max(0, bil(Hh, x, y, false)) : -depth * .14); uv.push(u, v); inside.push(was ? 2 : ok ? 1 : 0); }   // (edge vertices dip past the mid-plane: the two halves overlap instead of leaving a crack)
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (inside[a] > 1 || inside[b] > 1 || inside[c] > 1 || inside[d] > 1) idx.push(a, b, d, a, d, c); }
        const geo = new TT.BufferGeometry(); geo.setAttribute('position', new TT.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new TT.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
        const m = new TT.Mesh(geo, kit.mat(Object.assign({ map, bumpMap: bump, bumpScale: o.bump == null ? 2.2 : o.bump, color: '#ffffff', roughness: .5 }, o.mat || {})));
        if (back) m.rotation.y = Math.PI; m.castShadow = m.receiveShadow = true; G.add(m); return m; };
      side(o.front, false); side(o.back, true);
      return G; },
    /* brushes for kit.relief's height paintings (centimetres; amt > 0 stands out, < 0 is cut in; 1 ≈ the full relief):
       path(g, pts, close) a smooth curve through pts · line: a soft ridge / groove · blob: a round swelling / hollow · area: a flat step */
    ink: (() => { const sh = (g, c, a) => { g.fillStyle = g.strokeStyle = `rgba(${c},${c},${c},${a})`; };
      const path = (g, pts, close) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); if (close) g.closePath(); };
      const poly = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
      return { sh, path, poly,
        line(g, pts, w, amt) { sh(g, amt > 0 ? 255 : 0, Math.abs(amt) / 2.6); for (const k of [1, .62, .3]) { g.lineWidth = w * k; path(g, pts); g.stroke(); } },
        blob(g, x, y, rx, ry, amt, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); const c = amt > 0 ? 255 : 0, a = Math.abs(amt), gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
          gr.addColorStop(0, `rgba(${c},${c},${c},${a})`); gr.addColorStop(.55, `rgba(${c},${c},${c},${a * .7})`); gr.addColorStop(1, `rgba(${c},${c},${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 6.29); g.fill(); g.restore(); },
        area(g, pts, amt, sharp) { sh(g, amt > 0 ? 255 : 0, Math.abs(amt)); if (sharp) poly(g, pts); else path(g, pts, true); g.fill(); } }; })(),
    // a value-noise field 0..1 (seeded): n(x, y)
    // (the same numbers as Table3D.makeNoise — the portal's value noise — written out flat: the pieces' wood, shell and cloth are painted
    //  pixel by pixel with it, and the nested calls were most of the time a case took to open)
    noise(seed) {
      const P = new Uint8Array(512); let x = seed * 9301 + 49297 | 0;
      for (let i = 0; i < 256; i++) P[i] = i;
      for (let i = 255; i > 0; i--) { x = (x * 1103515245 + 12345) & 0x7fffffff; const j = x % (i + 1), t = P[i]; P[i] = P[j]; P[j] = t; }
      for (let i = 0; i < 256; i++) P[i + 256] = P[i];
      const NORM = [0, 1 / .5, 1 / .75, 1 / .875, 1 / .9375, 1 / .96875, 1 / .984375];
      return (px, py, oct = 4) => { let s = 0, a = .5, fr = 1;
        for (let o = 0; o < oct; o++) { const X = px * fr, Y = py * fr, xi = Math.floor(X), yi = Math.floor(Y), xf = X - xi, yf = Y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
          const A = P[xi & 255], B = P[(xi + 1) & 255], j0 = yi & 255, j1 = (yi + 1) & 255;
          s += a * ((P[A + j0] * (1 - u) + P[B + j0] * u) * (1 - v) + (P[A + j1] * (1 - u) + P[B + j1] * u) * v); a *= .5; fr *= 2.03; }
        return s / 255 * (NORM[oct] || 1 / (1 - Math.pow(.5, oct))); }; },
    // fine grain lines for wood / ivory (pixel loop, fast enough for 512–1024²)
    grain(g, w, h, { a, b, seed = 1, sx = 1, sy = 24, warp = 2, pores = 0 }) {
      const n = kit.noise(seed), img = g.createImageData(w, h), d = img.data, A = hexRGB(a), B = hexRGB(b);
      // (the two slow fields — the warp and the drift of the lines — change over tens of pixels: worked out on every 4th pixel and read
      //  between; only the fine streaks and the pores are worked out for every pixel. Twice as fast, the same picture.)
      const GS = 4, gw = Math.ceil(w / GS) + 2, gh = Math.ceil(h / GS) + 2, F1 = new Float32Array(gw * gh), F2 = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const u = i * GS / w, v = j * GS / h; F1[j * gw + i] = n(u * 3, v * 3); F2[j * gw + i] = n(u * sx * 2, v * 4); }
      const rd = (F, x, y) => { const fx = x / GS, fy = y / GS, i = fx | 0, j = fy | 0, p = fx - i, q = fy - j, k = j * gw + i; return (F[k] * (1 - p) + F[k + 1] * p) * (1 - q) + (F[k + gw] * (1 - p) + F[k + gw + 1] * p) * q; };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h, wv = rd(F1, x, y) * warp, s = .5 + .5 * Math.sin((v * sy + wv * 6 + rd(F2, x, y) * 2) * Math.PI * 2);
        let k = Math.pow(s, 3) * .7 + n(u * 40, v * 6) * .3; if (pores && n(u * 300, v * 60, 1) > 1 - pores) k = 1;
        const i = (y * w + x) * 4; d[i] = A[0] + (B[0] - A[0]) * k; d[i + 1] = A[1] + (B[1] - A[1]) * k; d[i + 2] = A[2] + (B[2] - A[2]) * k; d[i + 3] = 255; }
      g.putImageData(img, 0, 0);
    },
  };
  const hexRGB = h => { const v = parseInt(h.replace('#', ''), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };

  window.AtlasGallery = { render, open, EX, V, kit, go, tween, _v: () => V3 };   // (_v: the open viewer, for the test tools)
  window.AtlasEx = window.AtlasEx || {};
})();

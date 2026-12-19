/* Games tab: a visual game list — a real play screenshot per game, the name and a few feature icons,
   grouped by category, with a one-line tagline and ルール / ヒストリア buttons. The long description is in the board sheet a tap opens.
   Thumbnails: atlas/shots/<id>.webp (520×390), made by tools/shots.js — add the id to SHOTS when a new one lands. */
(function () {
  'use strict';
  const SHOTS = new Set(['slither', 'quilt', 'pearl', 'gallery', 'hotaru', 'potion', 'camp', 'floe', 'icereversi', 'molereversi', 'blackhole', 'neonmirror', 'zeroone', 'shogi', 'chess', 'checkers', 'ugolki', 'fanorona', 'alquerque', 'xiangqi', 'janggi', 'tafl', 'reversi', 'go', 'gomoku', 'dots', 'connect4', 'uttt', 'morris', 'hex',
    'mancala', 'backgammon', 'sudoku', 'speedsudoku', 'samegame', 'jailbreak', 'poker', 'baccarat', 'blackjack', 'guandan', 'bridge', 'hearts', 'liarsdice', 'domino', 'solitaire', 'ur', 'agon', 'konane', 'senet', 'ludo', 'carrom', 'crokinole', 'hockey', 'botao', 'amazons', 'peg', 'shanghai', 'latrunculi', 'foxgeese', 'patolli', 'hitblow', 'riichi', 'gbmj', 'cube4', 'mathcross', 'hitofude', 'slither', 'golf', 'hashi', 'nobiru', 'mines', 'chaturaji', 'vanished', 'sumcross']);
  const SHOT_V = 72;                                   // bump after regenerating the thumbnails
  const FX = ['ai', 'online', 'lessons', 'puzzles'];  // the feature icons shown on a card (labels come from the tag.* strings)

  const IC = {   // small line icons for the footer buttons
    rules: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 6v13.5"/></svg>',
    hist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20h14M6 20V10M10 20V10M14 20V10M18 20V10M4 10h16M12 3l8 4.5H4z"/></svg>',
  };
  /* c: { t, esc, gname, about(g) → the long description (hover tooltip), tl(g) → one-line tagline, art(g), badge(g) → html, pct(g) → 0..100,
          tags (A_.TAGS), cats (category order), group (false = no headings), hasRules(g), onRules(id), onHistoria(id) } */
  function card(g, c) {
    const fx = FX.filter(k => g.tags.includes(k) && c.tags[k]).map(k => { const T = c.tags[k], l = c.esc(c.t('tag.' + k));
      return `<i class="fx" style="--c:${T.c}" role="img" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${T.i}"/></svg></i>`; }).join('');
    const pct = c.pct(g), b = c.badge(g), own = c.shot ? c.shot(g) : '', shot = SHOTS.has(g.id) || !!own;   // (c.shot: a card's own picture — the museum's exhibits)
    const about = c.about ? c.about(g) : '', tl = c.tl ? c.tl(g) : '';
    // ルール (the 3D rules tour, or the 2D game opened on its rules via ?rules=1) · ヒストリア (once window.Historia exists)
    const btn = (k, ic, lbl) => `<button type="button" class="glb" data-${k}="${g.id}">${ic}<span>${c.esc(lbl)}</span></button>`;
    const btns = (c.hasRules && c.hasRules(g) ? btn('rules', IC.rules, c.t('bv.rules')) : '') + (window.Historia && (!c.hasHist || c.hasHist(g)) && (!Historia.has || Historia.has(g.id)) ? btn('hist', IC.hist, c.t('gl.historia')) : '');
    return `<div class="glc" style="--c:${g.color}"><a class="glk" href="../${g.href}" data-open="${g.id}"${about ? ` title="${c.esc(about)}"` : ''}>
      <span class="sh${shot ? '' : ' noshot'}">${shot ? `<img class="ss" src="${own || `shots/${g.id}.webp?v=${SHOT_V}`}" width="520" height="390" alt="" loading="lazy" decoding="async">` : ''}
        <span class="g3m">${c.art(g)}</span>${b ? `<span class="bd">${b}</span>` : ''}${pct > 0 ? `<span class="pr"><i style="width:${pct}%"></i></span>` : ''}</span>
      <span class="mt"><b class="n">${c.esc(c.gname(g))}</b>${tl ? `<span class="tl">${c.esc(tl)}</span>` : ''}</span></a>
      <div class="ft"><span class="fxs">${fx}</span>${btns ? `<span class="glbs">${btns}</span>` : ''}</div></div>`;
  }
  function render(root, list, c) {
    root.className = 'glist';
    const grp = g => g.tags.includes('card') ? 'card' : g.cat;   // solitaire sits with the card games here
    const cats = [...c.cats, ...new Set(list.map(grp).filter(k => !c.cats.includes(k)))];
    const groups = cats.map(k => [k, list.filter(g => grp(g) === k)]).filter(([, a]) => a.length);
    // a category heading over every group, whatever the chip or search (counts are of the shown games); group: false turns them off
    const head = c.group !== false && groups.length > 0;
    const secs = groups.map(([k, a]) => `<section class="glg">${head ? `<h3 class="glh"><span>${c.esc(c.t('cat.' + k))}</span><em>${a.length}</em></h3>` : ''}
      <div class="glgrid">${a.map(g => card(g, c)).join('')}</div></section>`), html = secs.join('');
    // (2026-12-03 perf) the same list again (coming back to the tab, a refresh with nothing new): the cards stay as they are,
    // already fitted — it rebuilt ~60 cards and measured every name each time
    // (2026-12-10 perf) the window's width is read only when the list is the same (fcCtx reads innerWidth, which lays the page out: on a
    // first render that was a whole layout of the page before the list was even in it). _glCtx is set once the list has been fitted
    if (root._glHtml === html && root.firstElementChild && root._glCtx === fcCtx()) return;
    root._glHtml = html; root._glCtx = ''; root._glTok = null;
    // (2026-12-10 perf) the groups that fill the first screens (FIRST cards) go in now; the others follow a few groups per task after the
    // first frame is drawn, so the tab opens without laying out, styling and fitting ~70 cards in one go (≈1 s on a phone's CPU, one
    // long freeze). A newer render drops what was still to come. c.onChunk(el): called for each part put in (the card links)
    let k = 0, n = 0; while (k < secs.length && (n < FIRST || !k)) n += groups[k++][1].length;
    root.innerHTML = secs.slice(0, k).join('');
    wire(root, c);
    if (c.onChunk) c.onChunk(root);
    fitSoon(root);
    const rest = secs.slice(k).map((h, i) => [h, groups[k + i][1].length]);
    if (rest.length) {
      const tok = root._glTok = {};
      const next = () => {
        if (root._glTok !== tok) return;
        // a few groups at a time (CHUNK cards): each part costs a layout of the page and a fitting pass of its own
        let h = '', m = 0; while (rest.length && (m < CHUNK || !m)) { const [x, cnt] = rest.shift(); h += x; m += cnt; }
        const tp = document.createElement('template'); tp.innerHTML = h;   // (a template: its pictures don't start loading before they are in the page)
        const add = [...tp.content.children]; root.append(tp.content);
        add.forEach(sec => { wire(sec, c); if (c.onChunk) c.onChunk(sec); fitSoon(root, sec); });
        if (rest.length) later(next); else root._glTok = null;
      };
      requestAnimationFrame(() => later(next));   // (after the first part has been drawn)
    }
  }
  const FIRST = 14;   // cards put in at once: more than a phone's first two screens and a PC's first screen
  const CHUNK = 10;   // cards per later part (at least one group: small groups go together, each part its own task)
  const later = f => setTimeout(f, 0);
  // the footer buttons act on their own (the card's link is a sibling, so they never open it)
  function wire(el, c) {
    el.querySelectorAll('[data-rules]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); c.onRules && c.onRules(b.dataset.rules); });
    el.querySelectorAll('[data-hist]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); if (window.Historia) (c.onHistoria ? c.onHistoria(b.dataset.hist) : Historia.open(b.dataset.hist)); });
  }
  // (2026-12-10 perf) fitted in the next frame, before it is drawn: measured mid-render, it laid the whole page out once with the new
  // list and the page's other renders (the rest of the tab, the header …) then made the frame lay it out again. A part added later is
  // fitted on its own (scope); the whole list is fitted when the window / the fonts change (watchFit)
  function fitSoon(root, scope) {
    (root._fitS = root._fitS || new Set()).add(scope || root);
    if (root._fitQ) return;
    root._fitQ = requestAnimationFrame(() => {
      root._fitQ = 0; const S = [...root._fitS]; root._fitS.clear();
      if (!root.offsetParent) return;
      if (!fitRoot || S.includes(root)) { watchFit(root); root._glCtx = fcCtx(); }
      else S.forEach(sc => sc.isConnected && fit(root, false, sc));
    });
  }
  // (2026-12-03 perf) what fitting found for a label (its step, its shortened text) is kept per text and place, for this window
  // width and language: a list built again (a filter, a search, the language back) puts the same labels right without measuring
  const FC = new Map(); let fcKey = '';
  const fcCtx = () => innerWidth + '|' + document.documentElement.lang;   // (fonts arriving: fit(root, true) clears it)
  const fcK = e => { const p = e.parentElement; return e.tagName + '.' + e.className.replace(/\bfit\d\b/g, '').trim() + '|' + (p ? p.className + ':' + p.childElementCount : '') + '|' + e.textContent; };
  // keep every name and tagline on one line: tighter letter-spacing, then a smaller size, then (last resort) the CSS ellipsis.
  // Reads all, then writes all (two passes per step), so it costs a few layouts per render / resize, not one per card.
  const FIT = ['fit1', 'fit2', 'fit3', 'fit4'];
  const PAREN = /\s*[(（].*[)）]\s*$/;   // 「シャンチー（中国象棋）」→「シャンチー」 when even the smallest step does not fit
  // cut = the text is wider than its box (measured on the text itself: scrollWidth rounds away the sub-pixel overflow that still shows "…")
  const RNG = document.createRange();
  const cut = e => { if (e.scrollWidth > e.clientWidth + 1) return true; RNG.selectNodeContents(e); return RNG.getBoundingClientRect().width > e.clientWidth + .25; };
  function steps(over) {   // tighter → smaller, in batches
    for (const k of FIT) {
      if (!over.length) break;
      over.forEach(e => { e.classList.remove(...FIT); e.classList.add(k); });
      over = over.filter(cut);
    }
    return over;
  }
  function fit(root, fresh, scope) {
    const ctx = fcCtx(); if (fresh || ctx !== fcKey) { FC.clear(); fcKey = ctx; }
    const all = [...(scope || root).querySelectorAll('.glc .n, .glc .tl, .glc .glb span')];
    all.forEach(e => { e.classList.remove(...FIT); if (e.dataset.full) { e.textContent = e.dataset.full; e.removeAttribute('title'); delete e.dataset.full; } });
    const els = [];
    all.forEach(e => { const k = e._fk = fcK(e), r = FC.get(k); if (!r) { els.push(e); return; }
      if (r.cls) e.classList.add(r.cls); if (r.short != null) { e.dataset.full = e.title = e.textContent; e.textContent = r.short; } });
    if (!els.length) return [];
    if (!(root.clientWidth > 0)) return [];   // (not shown: nothing to measure, nothing kept)
    let over = steps(els.filter(cut));
    const sh = over.filter(e => PAREN.test(e.textContent));
    sh.forEach(e => { e.dataset.full = e.title = e.textContent; e.textContent = e.textContent.replace(PAREN, ''); e.classList.remove(...FIT); });
    if (sh.length) steps(sh.filter(cut));
    els.forEach(e => FC.set(e._fk, { cls: FIT.find(k => e.classList.contains(k)) || '', short: e.dataset.full ? e.textContent : null }));
    return over.filter(cut);   // still cut (ellipsis)
  }
  let fitRoot = null, rzT = 0;
  function watchFit(root) {
    if (fitRoot) { fit(root); return; }
    fitRoot = root; fit(root);
    addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => fitRoot.isConnected && fit(fitRoot), 150); });
    if (document.fonts) {   // web fonts change the widths (the Arabic / Devanagari faces load only when a language first needs them)
      if (document.fonts.ready) document.fonts.ready.then(() => fit(fitRoot, true));
      document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { clearTimeout(rzT); rzT = setTimeout(() => fitRoot.isConnected && fit(fitRoot, true), 50); });
    }
  }
  /* a game's name as a heading (the board sheet): always shown in full — step the size down to fit one line,
     then (still too long) two balanced lines at a smaller size; never an ellipsis. Refits when its width changes. */
  const TRO = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => { const w = Math.round(e.contentRect.width); if (w && w !== e.target._tw) { e.target._tw = w; fitTitleNow(e.target); } }));
  function fitTitleNow(el) {
    if (!el || !el.isConnected) return;
    el.classList.remove('tf2'); el.style.fontSize = '';
    const base = parseFloat(getComputedStyle(el).fontSize), min = Math.max(11, base * .48);   // (one line down to about half size: シャンチー（中国象棋） stays on one line on phones)
    if (!(el.clientWidth > 0)) return;
    let f = base; const step = Math.max(1, base * .05), sw = el.scrollWidth, cw = el.clientWidth;
    // (2026-12-03 perf) jump straight to the step where it should fit (the width follows the size), then step on as before if
    // it still doesn't — the same size as stepping from the top, without a layout per step
    if (sw > cw + 1 && f > min) { const k = Math.max(1, Math.ceil((base - base * (cw + 1) / sw) / step)); f = Math.max(min, base - k * step); el.style.fontSize = f + 'px'; }
    while (el.scrollWidth > el.clientWidth + 1 && f > min) { f = Math.max(min, f - step); el.style.fontSize = f + 'px'; }
    if (el.scrollWidth > el.clientWidth + 1) { el.style.fontSize = Math.max(12, base * .78) + 'px'; el.classList.add('tf2'); }
  }
  let lastT = null;
  function fitTitle(el) {
    if (!el) return; el.classList.add('tfit'); fitTitleNow(el);
    if (TRO) { if (lastT && lastT !== el) TRO.unobserve(lastT); lastT = el; el._tw = 0; TRO.observe(el); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitTitleNow(el));
  }
  // small clamped labels (the home icon grid): a step or two smaller, then the name without its bracketed gloss — no "…"
  function fitLabels(els) {
    const over = e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2;
    // (2026-12-03 perf) reset all, then read all once (one layout), and only the labels that overflow go step by step — it used to
    // reset one, read it, reset the next … a layout per label
    els = [...els];
    els.forEach(e => { e.style.fontSize = ''; if (e.dataset.full) { e.textContent = e.dataset.full; delete e.dataset.full; } });
    els.filter(e => e.offsetParent && over(e)).forEach(e => {
      const base = parseFloat(getComputedStyle(e).fontSize);
      for (let f = base - .5; f >= Math.max(8, base * .78) && over(e); f -= .5) e.style.fontSize = f + 'px';
      if (over(e) && PAREN.test(e.textContent)) { e.dataset.full = e.textContent; e.textContent = e.textContent.replace(PAREN, ''); e.style.fontSize = ''; if (over(e)) for (let f = base - .5; f >= Math.max(8, base * .78) && over(e); f -= .5) e.style.fontSize = f + 'px'; }
    });
  }
  /* a paragraph that fills the height its box is given (flex): all of it when it fits, otherwise as many whole lines as fit, then "…".
     Refits when the box changes size (window, fonts, the card next to it). */
  const CRO = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => { const k = Math.round(e.contentRect.width) + 'x' + Math.round(e.contentRect.height); if (k !== e.target._ck) { e.target._ck = k; clampNow(e.target); } }));
  let lastC = null;
  function clampNow(el) {
    if (!el || !el.isConnected) return;
    el.style.webkitLineClamp = ''; el.classList.remove('clamp');
    if (el.scrollHeight <= el.clientHeight + 1) return;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 20, n = Math.max(1, Math.floor((el.clientHeight + 1) / lh));
    el.classList.add('clamp'); el.style.webkitLineClamp = String(n);
  }
  function clampFit(el) {
    if (!el) return; clampNow(el);
    if (CRO) { if (lastC && lastC !== el) CRO.unobserve(lastC); lastC = el; el._ck = ''; CRO.observe(el); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => clampNow(el));
  }
  /* board sheet (PC): ヒストリア leaves the feature-tag row and sits under ルール + the progress ring, spanning that block,
     so the two read as the actions next to the title; the tags become a quiet single line with "+N" (tap to show all). */
  function sheetActions(bvi, t) {
    if (!bvi) return;
    const row = bvi.querySelector('.L .row'), hs = bvi.querySelector('.L .tags .hstag'), tags = bvi.querySelector('.L .tags');
    // games played on their own page (no 3D board: only 「あそぶ」 on the right): ヒストリアを見る goes right under あそぶ, full width,
    // on PC and phone alike (on phones it replaces the top-left pill there)
    const play = bvi.querySelector('.R .act > a.btn.big'), solo = play && !bvi.querySelector('#bvStart, #bvFull, #bvTable');
    const pill = document.getElementById('bvHist'), hasH = window.Historia && pill && pill.style.display !== 'none';
    document.getElementById('bv') && document.getElementById('bv').classList.toggle('hsin', !!(solo && hasH));
    if (solo) {
      if (hs) hs.remove();
      if (hasH && !bvi.querySelector('.hsplay')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn big2 hsplay';
        b.innerHTML = `<span class="hb-ic">${(pill.querySelector('.hb-ic') || {}).innerHTML || ''}</span><b>${(window.ATLAS_I18N && t ? t('gl.histSee') : '') || (pill.querySelector('b') || {}).textContent || 'Historia'}</b>`;
        b.setAttribute('aria-label', pill.getAttribute('aria-label') || '');
        b.onclick = () => pill.click();
        play.parentNode.classList.add('act-hs'); play.after(b);
      }
      return sheetTags(tags);
    }
    if (row && hs && !row.querySelector('.bvact')) {
      const act = document.createElement('div'), top = document.createElement('div'); act.className = 'bvact'; top.className = 'bvact-t';
      const rules = row.querySelector('#bvRules'), ring = row.querySelector('.ring');
      if (rules) top.appendChild(rules); if (ring) top.appendChild(ring);
      act.append(top, hs); row.appendChild(act);
    }
    sheetTags(tags);
  }
  function sheetTags(tags) {
    if (tags && !tags.dataset.one && matchMedia('(min-width: 820px)').matches) {
      tags.dataset.one = '1'; tags.classList.add('one');
      const all = [...tags.children], more = document.createElement('button'); more.type = 'button'; more.className = 'tgmore';
      const lay = () => {
        all.forEach(e => { e.hidden = false; }); more.remove(); tags.classList.remove('open');
        if (tags.scrollWidth <= tags.clientWidth + 1) return;
        tags.appendChild(more); let n = 0;
        for (let i = all.length - 1; i > 0 && tags.scrollWidth > tags.clientWidth + 1; i--) { all[i].hidden = true; n++; more.textContent = '+' + n; }
        more.setAttribute('aria-label', all.filter(e => e.hidden).map(e => e.textContent.trim()).join(', '));
        more.title = more.getAttribute('aria-label');
      };
      more.onclick = e => { e.stopPropagation(); all.forEach(x => { x.hidden = false; }); more.remove(); tags.classList.add('open'); };
      lay(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!tags.classList.contains('open')) lay(); });
    }
  }
  const shotSrc = id => SHOTS.has(id) ? `shots/${id}.webp?v=${SHOT_V}` : '';   // (the home's オススメ on PC)
  window.AtlasGameList = { render, fit, fitTitle, fitLabels, clampFit, sheetActions, SHOTS, shotSrc };
})();

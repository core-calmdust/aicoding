/* builds the "loading" overlay (see loading.css); window.AtlasLoading.show() / .hide()
   (2026-12-08 ユーザー「ロード中のバーと進捗がわかるようにしたい」) a bar with its percentage under the words. A page cannot know its
   own size up front, so the bar follows what the page really does: the files it has asked for and got (scripts, style sheets — read from
   the page and the browser's resource timing), the page's own milestones (parsed, loaded), and every file fetched after that (the 3D
   board's chain) — never going back, creeping on slowly between them, and filling up when the page calls hide(). The portal's curtain
   (leaving for a game) hands its value on to the game page's (sessionStorage), so the bar goes on from where it was. */
(function () {
  if (window.AtlasLoading) return;   // (2026-11-28: a page that showed the overlay from its <head> loads this file again at the end — keep that one)
  const W = { ja: 'よみこみちゅう', en: 'Loading', zh: '加载中', ko: '불러오는 중', es: 'Cargando', fr: 'Chargement', pt: 'Carregando', de: 'Lädt', hi: 'लोड हो रहा है', ar: 'جارٍ التحميل', ru: 'Загрузка', 'zh-TW': '載入中', id: 'Memuat', tr: 'Yükleniyor' };
  let el = null, t0 = 0, raf = 0, shown = 0, base = 0, last = -1, fill = null, pct = null, ending = false;
  const MIN = 600;   // it's cute — keep it on screen a little while
  const HAND = 'atlas-load-p';
  try { if (performance.setResourceTimingBufferSize) performance.setResourceTimingBufferSize(1500); } catch (e) {}
  // what the page has done so far, 0…1, and how far the stage it is in reaches (see the note at the top)
  let k0 = -1;   // files finished when the page had loaded
  function work() {
    let got = 0, all = 0;
    try {
      const fin = new Set(performance.getEntriesByType('resource').map(e => e.name));
      document.querySelectorAll('script[src],link[rel=stylesheet][href]').forEach(n => { const u = n.src || n.href; if (!u || u.startsWith('data:')) return; all++; if (fin.has(u)) got++; });
      const rs = document.readyState, f = all ? got / all : 0;
      if (rs === 'loading') return [.45 * f, .45];   // (the page itself still coming)
      if (rs === 'interactive') return [.45 + .2 * f, .65];
      // loaded: the files fetched after that (the 3D board and its parts, one after another) take the rest a step at a time
      const n = fin.size; if (k0 < 0) k0 = n;
      return [.65 + .3 * (1 - Math.pow(.8, Math.max(0, n - k0))), .97];
    } catch (e) { return [0, .45]; }
  }
  let lastR = 0, lastRT = 0;
  function tick(now) {
    raf = 0; if (!el) return;
    const [w, cap] = work(), real = base + (1 - base) * w, top = base + (1 - base) * cap;
    if (real > lastR + 1e-4) { lastR = real; lastRT = now; }
    const idle = (now - (lastRT || t0)) / 1000;   // between two steps the bar creeps on toward the end of the stage (never past it)
    const goal = ending ? 1 : Math.min(.97, real + Math.max(0, top - real) * .6 * (1 - Math.exp(-idle / 2.5)));
    if (goal > shown) shown += (goal - shown) * (ending ? .3 : .12);
    if (goal - shown < .002) shown = Math.max(shown, goal);
    const p = Math.min(100, Math.floor(shown * 100 + 1e-6));
    if (fill) fill.style.transform = `scaleX(${shown.toFixed(4)})`;
    if (p !== last && pct) { last = p; pct.firstChild.nodeValue = String(p); el.setAttribute('aria-valuenow', String(p)); }
    raf = requestAnimationFrame(tick);
  }
  function show(lang) {
    if (el) return el;
    let l = lang; try { l = l || localStorage.getItem('aicoding-lang'); } catch (e) {}
    l = W[l] ? l : 'ja';
    const word = W[l], split = !/^(hi|ar)$/.test(l);
    t0 = performance.now(); ending = false; last = -1; lastR = 0; lastRT = 0;
    // carried on from the page before (its curtain, a moment ago)
    base = 0; try { const h = JSON.parse(sessionStorage.getItem(HAND) || 'null'); sessionStorage.removeItem(HAND); if (h && Date.now() - h.t < 8000 && h.p > 0) base = Math.min(.3, h.p); } catch (e) {}
    shown = base;
    el = document.createElement('div'); el.className = 'atlas-load'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-label', word);
    el.innerHTML = `<div class="stage"><span class="sh"></span><div class="dk"><i><b></b></i><i></i></div></div><div class="tx">${split ? [...word].map((c, i) => `<span style="animation-delay:${i * .08}s">${c}</span>`).join('') : `<span>${word}</span>`}</div><div class="pb"${l === 'ar' ? ' dir="rtl"' : ''}><div class="tr"><i></i></div><b>${Math.floor(base * 100)}<small>%</small></b></div>`;
    (document.body || document.documentElement).appendChild(el);
    fill = el.querySelector('.pb i'); pct = el.querySelector('.pb b');
    if (!raf) raf = requestAnimationFrame(tick);
    return el;
  }
  function hide() {
    document.documentElement.classList.add('atlas-ready'); if (!el) return;
    const e = el; ending = true;
    setTimeout(() => { if (el !== e) return; el = null; cancelAnimationFrame(raf); raf = 0; if (fill) fill.style.transform = 'scaleX(1)'; if (pct) pct.firstChild.nodeValue = '100';
      setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 500); }, 140); }, Math.max(220, MIN - (performance.now() - t0)));   // (a moment for the bar to fill)
  }
  // leaving with the curtain up: the next page's curtain goes on from here
  addEventListener('pagehide', () => { if (!el || ending) return; try { sessionStorage.setItem(HAND, JSON.stringify({ p: shown, t: Date.now() })); } catch (e) {} });
  window.AtlasLoading = { show, hide };
})();

/* AtlasProgress — the "loading" bar with its percentage, for every wait in the portal that has no animation of its own (2026-12-08
   ユーザー「ロード中のバーと進捗がわかるようにしたい」: the 3D view's ‹ › to a board not loaded yet, a place / board drawn anew,
   lessons, online, フリックリンクス' courses …). The icon's flight from the home (app.js flyOpen) keeps its own show and has no bar.

     const h = AtlasProgress.start({ at, icon, label, delay })   one bar at a time: a new start takes the old one's place
       at:    () => DOMRect-like { left, top, width, height } the bar is centred in (default: the screen), or an element
       icon:  a picture shown at the bar's start (the game's icon) · label: the words (default: よみこみちゅう in the page's language)
       delay: ms before it shows (default 220): a wait shorter than that shows nothing at all · fit: as wide as `at` allows
     h.set(f)        the real progress, 0…1 (never goes back)
     h.part(w)       → a part of the bar w wide (the parts in the order they run): part.set(f) moves the bar through it — between
                     two reports the bar creeps on inside the part (never past it), so a long step never looks frozen
     h.done()        fills to 100 % and fades out · h.cancel() takes it away at once · h.alive · h.shown */
(function () {
  'use strict';
  if (window.AtlasProgress) return;
  const W = { ja: 'よみこみちゅう', en: 'Loading', zh: '加载中', 'zh-TW': '載入中', ko: '불러오는 중', es: 'Cargando', fr: 'Chargement', pt: 'Carregando', de: 'Lädt', ru: 'Загрузка', tr: 'Yükleniyor', id: 'Memuat', hi: 'लोड हो रहा है', ar: 'جارٍ التحميل' };
  const lang = () => { let l = document.documentElement.lang || ''; try { l = localStorage.getItem('aicoding-lang') || l; } catch (e) {} return W[l] ? l : W[String(l).slice(0, 2)] ? String(l).slice(0, 2) : 'en'; };
  const CSS = `
.atp{position:fixed;z-index:2147483000;left:0;top:0;pointer-events:none;display:flex;align-items:center;gap:12px;box-sizing:border-box;width:clamp(232px,30vw,340px);padding:11px 16px 13px 12px;border-radius:20px;background:rgba(255,253,247,.97);border:2px solid #ead9b6;box-shadow:0 4px 0 #efe3c8,0 16px 36px -10px rgba(60,36,6,.42);color:#2b3044;font-family:var(--font,'Zen Maru Gothic','Fredoka',system-ui,sans-serif);opacity:0;transform:translate(-50%,-50%) scale(.94);transition:opacity .2s ease,transform .26s cubic-bezier(.3,1.5,.5,1)}
.atp *{box-sizing:border-box;margin:0}
.atp.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.atp.out{opacity:0;transform:translate(-50%,-50%) scale(.97);transition:opacity .32s ease,transform .32s ease}
.atp.noic{padding-inline-start:16px}
.atp .atp-ic{flex:none;width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(0,0,0,.18));animation:atpBob 1.1s ease-in-out infinite}
.atp .atp-ic[hidden]{display:none}
.atp .atp-bd{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
.atp .atp-hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;line-height:1.1}
.atp .atp-lb{font-size:15px;font-weight:900;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.atp .atp-lb i{font-style:normal;display:inline-block;animation:atpDot 1.2s ease-in-out infinite}.atp .atp-lb i:nth-child(2){animation-delay:.15s}.atp .atp-lb i:nth-child(3){animation-delay:.3s}
.atp .atp-pc{flex:none;font-family:var(--round,'Fredoka','Zen Maru Gothic',sans-serif);font-size:19px;font-weight:700;font-variant-numeric:tabular-nums;color:#2b3044}
.atp .atp-pc small{font-size:.62em;margin-inline-start:1px;opacity:.7}
.atp .atp-tr{position:relative;height:11px;border-radius:99px;background:#f2e6cb;box-shadow:inset 0 2px 0 rgba(120,80,20,.12);overflow:hidden}
.atp .atp-fl{position:absolute;inset:0;border-radius:99px;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#ffc928,#ff7fbe 55%,#36b4ff)}
.atp .atp-fl::after{content:'';position:absolute;inset:0;border-radius:inherit;background:repeating-linear-gradient(-45deg,rgba(255,255,255,.32) 0 7px,transparent 7px 14px);background-size:20px 20px;animation:atpRun .7s linear infinite}
[dir=rtl] .atp .atp-fl,.atp[dir=rtl] .atp-fl{transform-origin:100% 50%}
@keyframes atpRun{to{background-position:20px 0}}
@keyframes atpBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-4px) rotate(4deg)}}
@keyframes atpDot{0%,60%,100%{opacity:.25}30%{opacity:1}}
@media (max-width:560px){.atp{width:min(72vw,280px);padding:9px 14px 11px 10px;gap:10px;border-radius:18px}.atp .atp-ic{width:38px;height:38px}.atp .atp-lb{font-size:14px}.atp .atp-pc{font-size:17px}.atp .atp-tr{height:10px}}`;
  let st = null;
  function css() { if (st) return; st = document.createElement('style'); st.id = 'atpCss'; st.textContent = CSS; document.head.appendChild(st); }

  let cur = null, seq = 0;
  function start(o = {}) {
    if (cur) cur.cancel();
    const id = ++seq, delay = o.delay == null ? 220 : o.delay, t0 = performance.now();
    let real = 0, shown = 0, el = null, raf = 0, ended = false, fill = null, pct = null, lastReal = t0, last = -1;
    const ends = [];   // where each part ends: the bar creeps no further than the end of the part under way
    const H = {
      alive: true, get shown() { return !!el; },
      set(f) { if (!H.alive) return; f = Math.max(0, Math.min(1, +f || 0)); if (f > real) { real = f; lastReal = performance.now(); } },
      part(w) {   // the parts run one after another: each starts where the ones made before it end
        const a = ends.length ? ends[ends.length - 1] : 0, b = Math.min(1, a + Math.max(0, +w || 0)); ends.push(b);
        return { set(f) { if (!H.alive) return; f = Math.max(0, Math.min(1, +f || 0)); H.set(a + (b - a) * f); } };
      },
      done() { if (!H.alive || ended) return; ended = true; real = 1; if (!el) return end(); },
      cancel() { if (!H.alive) return; H.alive = false; clearTimeout(tm); cancelAnimationFrame(raf); if (el) el.remove(); el = null; if (cur === H) cur = null; }
    };
    const place = () => {
      if (!el) return; let r = null;
      try { r = typeof o.at === 'function' ? o.at() : o.at && o.at.getBoundingClientRect ? o.at.getBoundingClientRect() : null; } catch (e) { r = null; }
      if (!r || !(r.width > 0)) r = { left: 0, top: 0, width: innerWidth, height: innerHeight };
      const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
      el.style.left = x + 'px'; el.style.top = y + 'px';
      if (o.fit) el.style.width = Math.round(Math.max(190, Math.min(340, r.width - 24))) + 'px';   // (inside a card: as wide as the card allows)
    };
    function end() {
      H.alive = false; cancelAnimationFrame(raf); clearTimeout(tm); if (cur === H) cur = null;
      if (!el) return; const e = el; el = null;
      setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 340); }, 160);   // (a moment at 100 %)
    }
    function tick(now) {
      raf = 0; if (!el) return;
      // the bar: toward the real value, and between reports creeping on inside the part under way (never past its end)
      const nx = ends.find(e => e > real + 1e-6), cap = Math.min(nx == null ? (ends.length ? real : 1) : nx, .985), idle = (now - lastReal) / 1000;
      const goal = ended ? 1 : Math.max(real, real + (Math.max(cap, real) - real) * .9 * (1 - Math.exp(-idle / 1.8)));
      shown += (goal - shown) * (ended ? .34 : .16); if (goal - shown < .002) shown = goal;
      const p = Math.min(100, Math.floor(shown * 100 + 1e-6));
      fill.style.transform = `scaleX(${shown.toFixed(4)})`;
      if (p !== last) { last = p; pct.firstChild.nodeValue = String(p); }
      place();
      if (ended && shown >= .999) return end();
      raf = requestAnimationFrame(tick);
    }
    function mount() {
      if (!H.alive || el) return;
      if (ended) { H.alive = false; if (cur === H) cur = null; return; }   // (done before it showed: nothing to see)
      css(); const l = lang();
      el = document.createElement('div'); el.className = 'atp' + (o.icon ? '' : ' noic'); el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100');
      if (l === 'ar') el.dir = 'rtl';
      const word = o.label || W[l], dots = o.label ? '' : '<i>.</i><i>.</i><i>.</i>';
      el.innerHTML = `<img class="atp-ic" alt=""${o.icon ? '' : ' hidden'}><div class="atp-bd"><div class="atp-hd"><span class="atp-lb"></span><span class="atp-pc">0<small>%</small></span></div><div class="atp-tr"><i class="atp-fl"></i></div></div>`;
      if (o.icon) el.querySelector('.atp-ic').src = o.icon;
      el.querySelector('.atp-lb').textContent = word; if (dots) el.querySelector('.atp-lb').insertAdjacentHTML('beforeend', dots);
      el.setAttribute('aria-label', word);
      fill = el.querySelector('.atp-fl'); pct = el.querySelector('.atp-pc');
      shown = Math.min(real, .985);   // (it shows where the work has got to)
      document.body.appendChild(el); place();
      requestAnimationFrame(() => { if (el) el.classList.add('on'); });
      raf = requestAnimationFrame(tick);
      const ar = setInterval(() => { if (!el) return clearInterval(ar); el.setAttribute('aria-valuenow', String(Math.max(0, last))); }, 500);
    }
    const tm = setTimeout(mount, Math.max(0, delay - (performance.now() - t0)));
    cur = H; return H;
  }
  // a promise with the bar: shown while it runs (f(part) gets the bar's single part to report through, if it can)
  function wrap(o, f) { const h = start(o), p = Promise.resolve(f(h.part(1))); p.then(() => h.done(), () => h.cancel()); return p; }
  window.AtlasProgress = { start, wrap, get active() { return cur; } };
})();

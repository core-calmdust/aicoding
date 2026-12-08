// ModelGate — 「AIのモデルを読み込み中」: the AI's model is read when a game that needs it is started (the 対局開始 button of the
// new-game dialog, あそぶ on the 3D table), behind a small box with the progress — not at the AI's first move, where the game
// seemed to hang. (Common structure for every game whose AI has a model file to fetch, 2026-12-08: claude/game-conventions-addendum.md.)
//
// Usage (the game owns the loading; the gate only waits for it and shows it):
//   ModelGate.wait({
//     lang: LANG,
//     ready: () => weightsDone,            // already there → resolves true at once, nothing is shown
//     load: () => loadWeights(),           // starts the load (once) and returns its promise; however it ends, the gate lets the game start
//     pct: () => weightsPct,               // 0-100 so far, or null when it is not known (the bar then only moves)
//     size: '9.6 MB',                      // shown under the bar: "9.6 MB · first time only"
//     cancel: true,                        // a キャンセル button (the new-game dialog stays open behind it); false on the 3D table
//   }).then(ok => { if (ok) startGame(); });   // ok false: cancelled
//   ModelGate.need(models, level)          // which of a game's model files a level uses — see below
// The box appears only when the load takes more than DELAY (250 ms) and then stays at least HOLD (500 ms), so it never flashes.
//
// A game with more than one model (a small one for the lower levels, a large one for the upper) lists them, smallest first:
//   const MODELS = [{ id: 'base', from: 1, size: '9.6 MB', ... }, { id: 'large', from: 29, size: '36 MB', ... }];
//   ModelGate.need(MODELS, level) → the entry with the largest `from` that is <= level
(function () {
'use strict';
const T = {
  ja: { title: 'AIのモデルを読み込み中', sub: '{s}・初回のみ', sub0: '初回のみ', cancel: 'キャンセル' },
  en: { title: 'Loading the AI model', sub: '{s} · first time only', sub0: 'First time only', cancel: 'Cancel' },
  zh: { title: '正在加载AI模型', sub: '{s}・仅首次', sub0: '仅首次', cancel: '取消' },
  'zh-TW': { title: '正在載入AI模型', sub: '{s}・僅首次', sub0: '僅首次', cancel: '取消' },
  ko: { title: 'AI 모델 불러오는 중', sub: '{s} · 처음 한 번만', sub0: '처음 한 번만', cancel: '취소' },
  es: { title: 'Cargando el modelo de la IA', sub: '{s} · solo la primera vez', sub0: 'Solo la primera vez', cancel: 'Cancelar' },
  fr: { title: 'Chargement du modèle de l’IA', sub: '{s} · la première fois seulement', sub0: 'La première fois seulement', cancel: 'Annuler' },
  pt: { title: 'Carregando o modelo da IA', sub: '{s} · só na primeira vez', sub0: 'Só na primeira vez', cancel: 'Cancelar' },
  de: { title: 'KI-Modell wird geladen', sub: '{s} · nur beim ersten Mal', sub0: 'Nur beim ersten Mal', cancel: 'Abbrechen' },
  ru: { title: 'Загружаем модель ИИ', sub: '{s} · только в первый раз', sub0: 'Только в первый раз', cancel: 'Отмена' },
  tr: { title: 'Yapay zekâ modeli yükleniyor', sub: '{s} · yalnızca ilk sefer', sub0: 'Yalnızca ilk sefer', cancel: 'İptal' },
  id: { title: 'Memuat model AI', sub: '{s} · hanya pertama kali', sub0: 'Hanya pertama kali', cancel: 'Batal' },
  hi: { title: 'AI मॉडल लोड हो रहा है', sub: '{s} · सिर्फ़ पहली बार', sub0: 'सिर्फ़ पहली बार', cancel: 'रद्द करें' },
  ar: { title: 'جارٍ تحميل نموذج الذكاء الاصطناعي', sub: '{s} · في المرة الأولى فقط', sub0: 'في المرة الأولى فقط', cancel: 'إلغاء' },
};
const DELAY = 250, HOLD = 500;
const CSS = `
.mdg-ov{position:fixed;inset:0;z-index:400;display:grid;place-items:center;background:rgba(0,0,0,.5);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);opacity:0;transition:opacity .15s}
.mdg-ov.show{opacity:1}
.mdg-box{width:min(380px,calc(100vw - 40px));padding:24px 22px 20px;border-radius:18px;background:var(--panel,#1a1f26);color:var(--text,#eee);border:1px solid var(--line,rgba(255,255,255,.14));box-shadow:0 24px 60px rgba(0,0,0,.5);text-align:center}
.mdg-title{font-size:18px;font-weight:700;line-height:1.4;margin:0 0 14px}
.mdg-bar{position:relative;height:10px;border-radius:5px;background:rgba(128,128,128,.28);overflow:hidden}
.mdg-bar i{position:absolute;inset:0 auto 0 0;width:0;border-radius:5px;background:var(--accent,#e2c275);transition:width .2s}
.mdg-bar.un i{width:36%;transition:none;animation:mdgRun 1.1s ease-in-out infinite alternate}
@keyframes mdgRun{from{transform:translateX(-20%)}to{transform:translateX(198%)}}
.mdg-row{display:flex;justify-content:space-between;gap:12px;margin:9px 2px 0;font-size:14px;line-height:1.5;color:var(--muted,#9aa)}
.mdg-row b{font-weight:700;color:var(--text,#eee);font-variant-numeric:tabular-nums;direction:ltr}
.mdg-cancel{margin:16px auto 0;display:block;min-width:140px;padding:11px 18px;border-radius:12px;font:inherit;font-size:15px;font-weight:700;cursor:pointer;border:1px solid var(--line,rgba(255,255,255,.16));background:rgba(128,128,128,.12);color:var(--text,#eee)}
.mdg-cancel:focus-visible{outline:2px solid var(--accent,#e2c275);outline-offset:2px}
html[lang=ar] .mdg-box{direction:rtl}
`;
function tx(lang) { return T[lang] || T[document.documentElement.lang || 'en'] || T.en; }
let open = null;
function wait(o) {
  o = o || {};
  if (!o.load || (o.ready && o.ready())) return Promise.resolve(true);
  if (open) return open;
  const L = tx(o.lang);
  let ov = null, shownAt = 0, timer = 0, tick = 0, ended = false, cancelled = false;
  const paint = () => {
    if (!ov) return;
    let p = null; try { p = o.pct ? o.pct() : null; } catch (e) {}
    const bar = ov.querySelector('.mdg-bar'), known = typeof p === 'number' && p > 0;
    bar.classList.toggle('un', !known);
    if (known) { bar.firstChild.style.width = Math.min(100, p) + '%'; ov.querySelector('b').textContent = Math.min(100, Math.floor(p)) + '%'; }
  };
  const show = () => {
    if (ended) return;
    if (!document.getElementById('mdgCss')) { const st = document.createElement('style'); st.id = 'mdgCss'; st.textContent = CSS; document.head.appendChild(st); }
    ov = document.createElement('div'); ov.className = 'mdg-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-live', 'polite');
    ov.innerHTML = '<div class="mdg-box"><p class="mdg-title"></p><div class="mdg-bar un"><i></i></div><div class="mdg-row"><span></span><b></b></div>' + (o.cancel === false ? '' : '<button type="button" class="mdg-cancel"></button>') + '</div>';
    ov.querySelector('.mdg-title').textContent = o.title || L.title;
    ov.querySelector('.mdg-row span').textContent = o.size ? L.sub.replace('{s}', o.size) : L.sub0;
    const c = ov.querySelector('.mdg-cancel'); if (c) { c.textContent = L.cancel; c.onclick = () => { cancelled = true; finish(false); }; }
    document.body.appendChild(ov); shownAt = Date.now();
    requestAnimationFrame(() => ov && ov.classList.add('show'));
    paint(); tick = setInterval(paint, 120);
  };
  let res;
  open = new Promise(r => (res = r));
  const finish = v => {
    if (ended) return; ended = true; clearTimeout(timer); clearInterval(tick);
    const close = () => { if (ov) { const x = ov; ov = null; x.classList.remove('show'); setTimeout(() => x.remove(), 160); } open = null; res(v); };
    if (ov && v) { const b = ov.querySelector('.mdg-bar'); b.classList.remove('un'); b.firstChild.style.width = '100%'; ov.querySelector('b').textContent = '100%'; setTimeout(close, Math.max(0, HOLD - (Date.now() - shownAt))); } else close();
  };
  timer = setTimeout(show, DELAY);
  let p; try { p = o.load(); } catch (e) { p = null; }
  Promise.resolve(p).then(() => { if (!cancelled) finish(true); }, () => { if (!cancelled) finish(true); });   // (a load that failed: the game starts all the same — it has its own fallback)
  return open;
}
function need(models, level) { let m = null; for (const x of models || []) if ((x.from || 0) <= level && (!m || (x.from || 0) >= (m.from || 0))) m = x; return m; }
window.ModelGate = { wait, need, T };
})();

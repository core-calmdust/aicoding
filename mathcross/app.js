/* さんすうクロス — the page (home, play, rules tour, rankings). claude/mathcross-spec.md */
(function () {
'use strict';
const E = window.MathCrossEngine, V = window.MathCrossVariants, PL = window.MathCrossPools, I18N = window.MATHCROSS_I18N, ON = window.MathCrossOnline;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const LANG_NAME = { ja: '日本語', en: 'English', zh: '简体中文', 'zh-TW': '繁體中文', ko: '한국어', es: 'Español', fr: 'Français', pt: 'Português', de: 'Deutsch', ru: 'Русский', tr: 'Türkçe', id: 'Indonesian', hi: 'हिन्दी', ar: 'العربية' };
const KEY = 'aicoding-mathcross', PZK = 'aicoding-mathcross-pz', DLK = 'aicoding-mathcross-daily', RSK = 'aicoding-mathcross-rules-seen';
const J = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const W = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const S = Object.assign({ set: {}, dl: {}, free: { diff: 'easy', shape: 'auto' }, ta: {}, cur: {}, best: {} }, J(KEY) || {});
S.set = Object.assign({ input: 'key', slots: true, mist: true, eqok: true, same: true, snd: true, vib: true, bgm: true, skin: 'paper', lang: null }, S.set);
// v7: typing digits is the default way in (the number tiles become a setting); older saves move over once
if (!S.set.v7) { S.set.v7 = 1; S.set.input = 'key'; if (S.set.slots == null) S.set.slots = true; }
const save = () => { S.mt = Date.now(); W(KEY, S); schedPush(); };   // (S.mt: which side is newer when the cloud copy is merged)
const PZ = J(PZK) || {};   // 'chapter:i' → stars
const savePz = () => { W(PZK, PZ); save(); };

/* ---------- language ---------- */
function detect() {
  const q = new URLSearchParams(location.search).get('lang'); if (q && LANGS.includes(q)) return q;
  if (S.set.lang && LANGS.includes(S.set.lang)) return S.set.lang;
  try { const a = (JSON.parse(localStorage.getItem('atlas-v1') || '{}') || {}).lang; if (a && LANGS.includes(a)) return a; } catch (e) {}
  for (const l of navigator.languages || [navigator.language || 'ja']) {
    const x = String(l).toLowerCase();
    if (x.startsWith('zh')) return /tw|hk|hant/.test(x) ? 'zh-TW' : 'zh';
    const b = x.slice(0, 2); if (LANGS.includes(b)) return b;
  }
  return 'en';
}
let lang = detect();
const t = (k, v) => { const d = I18N[k]; let s = d ? (d[lang] != null ? d[lang] : d.en != null ? d.en : '') : k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  document.title = t('title') + ' — ' + t('series');
}

/* ---------- small helpers ---------- */
const pad2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const today = () => ymd(new Date());
const fmtT = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + pad2(m) : m) + ':' + pad2(s % 60); };
const dateLabel = ds => { try { return new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(ds + 'T00:00:00')); } catch (e) { return ds; } };
const OPS = E.OPS_TXT;
const LV = { e: 'easy', m: 'normal', h: 'hard' };
const DIFF_NAME = d => t('d.' + d);
let toastT = 0;
function toastHtml(html, cls) {   // a stacked card toast (achievements, coins), like まいにち数独's
  const box = $('#toasts'); if (!box) return; const el = document.createElement('div'); el.className = 'tcard ' + (cls || ''); el.innerHTML = html; box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3200);
}
function confetti(n) {
  if (LITE) return; const box = document.createElement('div'); box.className = 'confetti'; document.body.appendChild(box);
  const cols = ['#e0604a', '#5b6abf', '#f2c14e', '#4f9fa8', '#f08aa0', '#9fe0b4'], sym = ['+', '−', '×', '÷', '=', '★', '●'];
  for (let i = 0; i < (n || 100); i++) { const c = document.createElement('i'); c.textContent = sym[i % sym.length]; c.style.cssText = `left:${Math.random() * 100}%;color:${cols[i % cols.length]};font-size:${12 + Math.random() * 14}px;--x:${(Math.random() - .5) * 240}px;--r:${(Math.random() - .5) * 900}deg;animation-delay:${Math.random() * .5}s;animation-duration:${1.8 + Math.random() * 1.4}s`; box.appendChild(c); }
  setTimeout(() => box.remove(), 4200);
}
function toast(s, ms) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms || 2200); }
const SVG = {
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>',
  dice: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="9"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 3h5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>',
  l: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  // ⌫ (2026-12-07 ユーザー「バツがセンターになるように」): 外形 x2.5〜21.5・y5.5〜18.5（中心 12,12）、四角い部分 x8.5〜21.5 の中心 15 に ×（12.5〜17.5）
  back: '<svg viewBox="0 0 24 24"><path d="M21.5 5.5H8.5L2.5 12l6 6.5h13z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
const medal = (c, on) => `<svg class="md" viewBox="0 0 40 40"><path d="M13 2h6l-3 12h-6zM21 2h6l4 12h-6z" fill="${on ? '#c8483a' : '#c9c1b2'}"/><circle cx="20" cy="25" r="12" fill="${on ? c : '#ddd5c4'}"/><circle cx="20" cy="25" r="8.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><path d="M20 19.5l1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.9-3.4 1.9.7-3.8-2.8-2.6 3.8-.5z" fill="#fff" fill-opacity="${on ? .9 : .7}"/></svg>`;
const MED = { e: '#c48451', m: '#a7b3c2', h: '#e3b043' };

/* ---------- sound (v4): voices with partials and shaped envelopes, through a master bus with a soft room reverb
   (generated impulse, no files). Wooden tile knocks, a felt-pen chime for equations, a stamp thump, a bell arpeggio ---------- */
const SFX = (() => {
  let C = null, bus = null;
  const ac = () => {
    if (!S.set.snd || document.hidden) return null;
    try {
      if (!C) {
        C = new (window.AudioContext || window.webkitAudioContext)();
        const master = C.createGain(); master.gain.value = .9;
        const comp = C.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
        const rev = C.createConvolver(), len = C.sampleRate * 1.3, ir = C.createBuffer(2, len, C.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 40 ? i / 40 : 1); }
        rev.buffer = ir; const wet = C.createGain(); wet.gain.value = .16;
        master.connect(comp); comp.connect(C.destination); master.connect(rev); rev.connect(wet); wet.connect(comp);
        bus = master;
      }
      if (C.state !== 'running' && C.state !== 'closed') C.resume().catch(() => {}); return C;   // also 'interrupted' (iOS, after another app)
    } catch (e) { return null; }
  };
  // a voice: partials [ratio, gain], an attack / decay envelope, optional pitch glide and a lowpass
  function voice(f, o) {
    const c = ac(); if (!c) return; o = o || {};
    const t0 = c.currentTime + (o.d || 0), dur = o.dur || .3, out = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = o.lp || 6000; lp.Q.value = .6;
    out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(o.vol || .05, t0 + (o.att || .004)); out.gain.exponentialRampToValueAtTime(.0008, t0 + dur);
    out.connect(lp).connect(bus);
    (o.parts || [[1, 1]]).forEach(([r, g]) => { const os = c.createOscillator(), gg = c.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f * r, t0); if (o.glide) os.frequency.exponentialRampToValueAtTime(f * r * o.glide, t0 + dur * .6); gg.gain.value = g; os.connect(gg).connect(out); os.start(t0); os.stop(t0 + dur + .05); });
  }
  function knock(f, vol, d) {   // a short filtered noise burst + body tone: wood
    const c = ac(); if (!c) return; const t0 = c.currentTime + (d || 0), n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * .05, c.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 4);
    n.buffer = b; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 2.5; const g = c.createGain(); g.gain.value = vol; n.connect(bp).connect(g).connect(bus); n.start(t0);
    voice(f, { dur: .09, vol: vol * .7, parts: [[1, 1], [2.76, .3]], d });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) away = true; if (C) { if (document.hidden) C.suspend(); else C.resume(); } });
  /* (2026-12-02 ユーザー「ブラウザから別の画面を出して戻した後にサウンドがならなくなる」 — ひとふでと同じ) iPhone Safari can hand back a
     context that says 'running' but no longer reaches the speakers once the page was hidden or lost focus (another tab, the tab list,
     the share sheet). Its state can't tell, so the first touch after such an absence builds a fresh context inside the gesture and
     plays a silent sample to open the output. Once per return. */
  let away = false;
  addEventListener('pagehide', () => { away = true; }); addEventListener('blur', () => { away = true; });
  addEventListener('pageshow', e => { if (e.persisted) away = true; });
  const wake = () => {
    if (!away || !C || document.hidden || !S.set.snd) return; away = false;
    const old = C; C = null; bus = null; try { if (old.state !== 'closed') old.close(); } catch (e) {}
    const c = ac(); if (!c) return;
    try { const b = c.createBuffer(1, 1, c.sampleRate), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {}
  };
  addEventListener('pointerdown', wake, true); addEventListener('touchend', wake, true); addEventListener('keydown', wake, true);
  const BELL = [[1, 1], [2.01, .35], [3.98, .12], [5.4, .05]];
  const MX_LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].map(k => 523.25 * Math.pow(2, k / 12));   // C5 D E G A C6 D E G A C7
  return {
    tap: () => knock(700, .035),
    put: () => knock(520, .05),
    lift: () => { knock(900, .03); voice(880, { dur: .08, vol: .015, glide: 1.4 }); },
    land: () => { knock(440, .07); voice(1760, { dur: .06, vol: .012, type: 'triangle' }); },
    eq: () => voice(988, { dur: .5, vol: .05, parts: BELL }),
    // an equation coming true: a two-note bell that climbs with the combo (a major pentatonic). (2026-12-03 ユーザー「連続正解の音程を
    // もっと高いところまで」) The ladder now runs two octaves, C5 → C7 (11 steps; it used to stop at D6 on the 7th). Up high the bell
    // gets softer and rounder so the top stays sweet: the volume tapers, the shimmer partial drops out and the lowpass closes a little.
    eqc: n => {
      const i = Math.max(0, Math.min(MX_LADDER.length - 1, n)), f = MX_LADDER[i], hi = Math.max(0, i - 5) / 5;   // 0 … 1 over the top octave
      const parts = hi > 0 ? BELL.slice(0, 3) : BELL, lp = 6000 - hi * 1800, v = 1 - hi * .3;
      voice(f, { dur: .55 + hi * .15, vol: .045 * v, parts, lp }); voice(f * 1.5, { dur: .6 + hi * .15, vol: .03 * v * (1 - hi * .35), parts, lp, d: .07 });
    },
    no: () => voice(220, { dur: .22, vol: .045, type: 'triangle', glide: .8, lp: 1200 }),
    pen: () => { const c = ac(); if (!c) return; for (let k = 0; k < 10; k++) knock(1800 + k * 90, .006, k * .05); },
    stamp: () => { knock(180, .16); voice(90, { dur: .35, vol: .09, glide: .6, lp: 500 }); },
    clear: () => [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => voice(f, { dur: .9 - i * .08, vol: .045, parts: BELL, d: i * .085 })),
    good: () => { voice(784, { dur: .5, vol: .05, parts: BELL }); voice(1046.5, { dur: .7, vol: .05, parts: BELL, d: .14 }); },
    // rewards (v7): a coin is a short bright bell with a metallic partial; the gacha has a crank rattle, a capsule pop and a
    // rising fanfare for the rare ones
    coin: k => voice([1568, 1760, 2093, 2349][(k || 0) % 4], { dur: .22, vol: .03, parts: [[1, 1], [2.4, .25], [4.1, .1]], type: 'triangle' }),
    rumble: () => { for (let k = 0; k < 9; k++) knock(260 + (k % 3) * 40, .05, k * .06); voice(110, { dur: .6, vol: .05, glide: 1.6, lp: 600 }); },
    pop: () => { knock(900, .08); voice(660, { dur: .25, vol: .05, glide: 1.8, type: 'triangle' }); },
    rare: () => { [523.3, 659.3, 784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => voice(f, { dur: 1.1 - i * .08, vol: .04, parts: BELL, d: i * .07 })); voice(130.8, { dur: 1.4, vol: .06, lp: 800 }); },
    ach: () => { voice(784, { dur: .5, vol: .045, parts: BELL }); voice(988, { dur: .5, vol: .045, parts: BELL, d: .1 }); voice(1318.5, { dur: .8, vol: .05, parts: BELL, d: .2 }); },
    ctx: () => ac(), bus: () => bus,
  };
})();

/* BGM: the songs are the owner's own (none yet). Put files in mathcross/bgm/ and list them in mathcross/bgm/list.json
   (["name.mp3", …]); the settings then show a BGM switch and the tracks loop with a fade, paused while the page is hidden. */
const BGM = (() => {
  let list = null, el = null, idx = 0;
  const load = () => list ? Promise.resolve(list) : fetch('bgm/list.json?v=1').then(r => r.ok ? r.json() : []).catch(() => []).then(a => (list = Array.isArray(a) ? a : []));
  function play() { if (!list || !list.length || S.set.bgm === false) return stop(); if (!el) { el = new Audio(); el.loop = false; el.volume = .35; el.addEventListener('ended', () => { idx = (idx + 1) % list.length; el.src = 'bgm/' + list[idx]; el.play().catch(() => {}); }); } if (!el.src) el.src = 'bgm/' + list[idx]; el.play().catch(() => {}); }
  function stop() { if (el) el.pause(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (list && list.length && S.set.bgm !== false && el) el.play().catch(() => {}); });
  addEventListener('pointerdown', () => load().then(play), { once: true });
  return { load, play, stop, get has() { return !!(list && list.length); } };
})();

/* haptics (devices that have them; iOS Safari ignores navigator.vibrate) and a lighter effects mode for weak devices */
const buzz = p => { try { if (S.set.vib !== false && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
const LITE = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2;

/* ---------- the numerals: our own glyphs (SVG strokes, 10 × 16 box) — one set for the printed numbers (ink), the same set
   drawn a little thinner and looser for the numbers the player writes (pencil); the operators match them (v4 2026-12-01) ---------- */
const GLY = {
  0: 'M5 1.5C8 1.5 9 4.6 9 8S8 14.5 5 14.5 1 11.4 1 8 2 1.5 5 1.5Z',
  1: 'M2.4 4.3 5.7 1.6V14.5M2.4 14.5H8.8',
  2: 'M1.5 4.5C2.1 2.6 3.6 1.5 5.4 1.5 7.6 1.5 8.8 3 8.8 4.8 8.8 6.4 8 7.6 6.6 9L1.5 14.5H9.1',
  3: 'M1.7 2.1H8.4L4.8 6.7C7.6 6.6 9 8.2 9 10.4 9 12.8 7.3 14.5 5 14.5 3.3 14.5 2 13.7 1.3 12.4',
  4: 'M7 14.5V1.6L1 10.7H9.4',
  5: 'M8.4 1.6H2.7L2 7.4C2.8 6.6 3.9 6.2 5.1 6.2 7.4 6.2 9 7.9 9 10.3 9 12.8 7.3 14.5 4.9 14.5 3.3 14.5 2 13.8 1.3 12.6',
  6: 'M7.8 2.2C7 1.7 6.1 1.5 5.3 1.5 2.8 1.5 1.2 4 1.2 8.6 1.2 12.3 2.7 14.5 5.1 14.5 7.3 14.5 8.9 12.8 8.9 10.4 8.9 8.1 7.3 6.5 5.2 6.5 3.4 6.5 1.9 7.6 1.3 9.3',
  7: 'M1.3 1.6H8.9L4 14.5',
  8: 'M5 7.6C3 7.6 1.7 6.5 1.7 4.6 1.7 2.7 3.1 1.5 5 1.5S8.3 2.7 8.3 4.6 7 7.6 5 7.6ZM5 7.6C7.4 7.6 9 9 9 11S7.4 14.5 5 14.5 1 13 1 11 2.6 7.6 5 7.6Z',
  9: 'M2.2 13.8C3 14.3 3.9 14.5 4.7 14.5 7.2 14.5 8.8 12 8.8 7.4 8.8 3.7 7.3 1.5 4.9 1.5 2.7 1.5 1.1 3.2 1.1 5.6 1.1 7.9 2.7 9.5 4.8 9.5 6.6 9.5 8.1 8.4 8.7 6.7',
  '+': 'M5 4.2V11.8M1.2 8H8.8', '-': 'M1.6 8H8.4', '*': 'M2.2 5.2 7.8 10.8M7.8 5.2 2.2 10.8', '/': 'M1.4 8H8.6M5 4.4V4.5M5 11.5V11.6', '=': 'M1.4 5.9H8.6M1.4 10.1H8.6',
};
function glyph(str, cls) {
  str = String(str); const n = str.length, gap = 1.1, w = n * 10 + (n - 1) * gap;
  let d = '';
  for (let i = 0; i < n; i++) { const p = GLY[str[i]]; if (!p) continue; const ox = i * (10 + gap); d += `<path transform="translate(${ox} 0)" d="${p}"/>`; }
  return `<svg class="gl ${cls || ''}" viewBox="-1 0 ${w + 2} 16" style="width:${((w + 2) / 16).toFixed(3)}em" aria-label="${str}">${d}</svg>`;
}

/* ---------- the board (play and the rules tour) ---------- */
function Board(el, P, o) {
  o = o || {};
  const B = E.model(P), Wc = P.W, Hc = P.H;
  el.innerHTML = '';
  el.style.gridTemplateColumns = Array.from({ length: Wc }, (_, c) => c % 2 ? 'var(--uo)' : 'var(--un)').join(' ');
  el.style.gridTemplateRows = Array.from({ length: Hc }, (_, r) => r % 2 ? 'var(--uo)' : 'var(--un)').join(' ');
  const cellAt = {}, nodeEl = [], eqCells = B.eqs.map(() => []), opEl = P.opb ? {} : null;
  B.eqs.forEach((e, k) => e.cells.forEach(([r, c], tt) => {
    const key = r * Wc + c;
    if (tt % 2 === 0) { eqCells[k].push(key); return; }
    const d = document.createElement('div'); const isEq = tt === e.cells.length - 2, ot = (tt - 1) / 2;
    if (!isEq && P.opb && P.opb.some(([a, b]) => a === k && b === ot)) {   // 「記号もあな」: a blank operator the player chooses
      d.className = 'c op opbl'; d.dataset.ok = k + ':' + ot; d.setAttribute('role', 'button'); d.setAttribute('aria-label', '+ − × ÷'); d.innerHTML = '<span class="opq">?</span>';
      d.style.gridArea = `${r + 1}/${c + 1}`; el.appendChild(d); cellAt[key] = d; eqCells[k].push(key); opEl[k + ':' + ot] = d; return;
    }
    d.className = 'c op' + (isEq ? ' eq' : ''); d.innerHTML = glyph(isEq ? '=' : P.ops[k][(tt - 1) / 2], 'opg'); d.setAttribute('aria-label', isEq ? '=' : OPS[P.ops[k][(tt - 1) / 2]]);
    d.style.gridArea = `${r + 1}/${c + 1}`; el.appendChild(d); cellAt[key] = d; eqCells[k].push(key);
  }));
  B.nodes.forEach(([r, c], v) => {
    const d = document.createElement('div'), g = P.given[v] != null;
    d.className = 'c num' + (g ? '' : ' bl'); d.dataset.v = v; d.style.gridArea = `${r + 1}/${c + 1}`;
    if (g) { d.innerHTML = glyph(P.given[v], 'ink'); if (P.given[v] >= 100) d.classList.add(P.given[v] >= 1000 ? 'v4' : 'v3'); }
    else d.setAttribute('role', 'gridcell');
    el.appendChild(d); nodeEl[v] = d; cellAt[r * Wc + c] = d;
  });
  const nn = (Wc + 1) / 2, no = (Wc - 1) / 2, mn = (Hc + 1) / 2, mo = (Hc - 1) / 2, OR = .62;
  function fit(w, h, mx) {
    const padF = .42, ux = w / (nn + OR * no + 2 * padF), uy = h / (mn + OR * mo + 2 * padF);
    const u = Math.max(16, Math.min(mx || o.max || 88, Math.floor(Math.min(ux, uy))));
    el.style.setProperty('--un', u + 'px'); el.style.setProperty('--uo', Math.round(u * OR) + 'px'); el.style.setProperty('--u', u + 'px');
    el.style.setProperty('--fn', Math.round(u * .54) + 'px'); el.style.setProperty('--fo', Math.round(u * .46) + 'px'); el.style.setProperty('--fm', Math.max(9, Math.round(u * .25)) + 'px'); el.style.setProperty('--bp', Math.round(u * padF) + 'px');
    return u;
  }
  return { B, el, nodeEl, cellAt, eqCells, fit, opEl };
}

/* ---------- puzzle sources ---------- */
let DAILY = null, STAGES = null;
const getJSON = (u, k) => fetch(u + '?v=6').then(r => r.json());
/* 今日の問題の変わり種 (2026-12-11 ユーザー「全てのパズルゲームで、ルールを追加した場合はデイリーのふつう〜難しいに取り入れて欲しい」):
   shared/dailyvar.js picks the days ふつう / むずかしい take a 変わり種 and which (each rule once per turn, some days stay ordinary;
   かんたん never); the puzzle is the j-th of that rule's pool in daily-var.json (tools/mathcross-daily-var.js: the 変わり種 makers on
   that tier's daily boards, kept to its difficulty band). 時間制限 is a play mode and stays out; 同じ答え only in ふつう. New rules join
   with a new plan entry from a later day, so past days keep theirs. */
const DVAR_PLAN = [{ from: '2026-12-12', m: ['muldiv', 'palette', 'sameans', 'opblank', 'prime', 'big3', 'holes'], h: ['muldiv', 'palette', 'opblank', 'prime', 'big3', 'holes'] }];
let DVAR = null;
const dvRule = (ds, lv) => { if (lv === 'e' || !window.DailyVar) return null; const v = DailyVar.pick('mathcross', ds, lv, DVAR_PLAN); return v && V.BY[v.r] ? v : null; };
// the level button's second line: the rule's name in its colour on a 変わり種 day, else the level's usual line
const lvSub = (ds, lv) => { const v = dvRule(ds, lv); return v ? `<small class="dvs" style="--cc:${V.BY[v.r].color}">${esc(t('vn.' + v.r))}</small>` : `<small>${esc(t('lvs.' + lv))}</small>`; };
async function dailyVar(ds, lv) {
  const v = dvRule(ds, lv); if (!v) return null;
  try { DVAR = DVAR || await fetch('daily-var.json?v=' + (window.MX_DVAR_V || 1)).then(r => r.json()); } catch (e) { return null; }
  const a = DVAR[lv] && DVAR[lv][v.r]; if (!a || !a.length) return null;
  const P = V.decode(a[v.j % a.length], v.r); P.dvar = v.r; return P;
}
async function dailyPuzzle(ds, lv) {
  const dv = await dailyVar(ds, lv); if (dv) return dv;
  try { DAILY = DAILY || await getJSON('daily.json'); const k = Math.round((Date.parse(ds + 'T00:00:00Z') - Date.parse(DAILY.from + 'T00:00:00Z')) / 864e5); if (k >= 0 && k < DAILY.days.length) return E.decode(DAILY.days[k][['e', 'm', 'h'].indexOf(lv)]); } catch (e) {}
  // beyond the file: the same recipe as tools/mathcross-build.js
  const [diff, shapes] = PL.DAILY[lv];
  for (let salt = 0; salt < 30; salt++) { const R = E.rngOf(`mx-daily:${ds}:${lv}:s${salt}`), shape = shapes[Math.floor(R() * shapes.length)]; const p = E.generate({ diff, shape, seed: `mx-daily:${ds}:${lv}:${salt}` }); if (p && p.meta.ok) return p; }
  return E.generate({ diff, seed: ds + lv });
}
// stages 1-100 per chapter (2026-12-02): mathcross/stages/<chapter>.json, loaded when the chapter is first needed
const CHS = {};
const loadCh = c => { const id = PL.CHAPTERS[c].id; return CHS[id] ? Promise.resolve(CHS[id]) : fetch('stages/' + id + '.json?v=1').then(r => r.json()).then(j => (CHS[id] = j.list)); };
async function stagePuzzle(c, i) { return E.decode((await loadCh(c))[i]); }
// 変わり種 (2026-12-02): mathcross/variants/<id>.json and the index (counts and a sample board per variant)
const VL = {}; let VIDX = null;
const loadVar = id => VL[id] ? Promise.resolve(VL[id]) : fetch('variants/' + id + '.json?v=1').then(r => r.json()).then(j => (VL[id] = j.list));
let vidxTry = 0;
const loadVIdx = () => VIDX ? Promise.resolve(VIDX) : vidxTry++ > 2 ? Promise.reject() : fetch('variants/index.json?v=1').then(r => r.json()).then(j => (VIDX = j));
const varN = id => VIDX && VIDX[id] ? VIDX[id].n : 60;
const varDone = id => { let n = 0; for (let i = 0; i < varN(id); i++) if (PZ['v:' + id + ':' + i]) n++; return n; };
const varOpen = (id, i) => i === 0 || (PZ['v:' + id + ':' + (i - 1)] || 0) > 0;

/* ---------- progress ---------- */
const chStars = c => { let n = 0, cl = 0; for (let i = 0; i < PL.PER; i++) { const s = PZ[PL.CHAPTERS[c].id + ':' + i] || 0; n += s; if (s) cl++; } return { stars: n, clear: cl }; };
// (2026-12-07 ユーザー「ステージのロックが厳しい。最初からある程度は遊ばせる」: the first chapter of each difficulty is open from the start)
const chHead = c => PL.CHAPTERS.findIndex(ch => ch.diff === PL.CHAPTERS[c].diff) === c;
const chOpen = c => c === 0 || chHead(c) || chStars(c - 1).clear >= PL.NEED;
const stOpen = (c, i) => chOpen(c) && (i === 0 || (PZ[PL.CHAPTERS[c].id + ':' + (i - 1)] || 0) > 0);
const nextStage = () => { for (const lim of [PL.COURSE, PL.PER]) for (let c = 0; c < PL.CHAPTERS.length; c++) { if (!chOpen(c)) break; for (let i = 0; i < lim; i++) if (!PZ[PL.CHAPTERS[c].id + ':' + i]) return [c, i]; } let c = 0; while (c + 1 < PL.CHAPTERS.length && chOpen(c + 1)) c++; return [c, PL.PER - 1]; };
const totalStars = () => Object.values(PZ).reduce((a, v) => a + (+v || 0), 0);
// ★3 target: a focused player's time from the puzzle's chain (engine targetTime). The daily score keeps its own reference (scoreRef) so coins do not change
const parMemo = new WeakMap(), parTime = P => { if (!parMemo.has(P)) { let t; try { t = E.targetTime(P); } catch (e) { t = scoreRef(P); } parMemo.set(P, t); } return parMemo.get(P); };
const scoreRef = P => Math.round((20 + P.meta.blanks * ({ easy: 7, normal: 10, hard: 13, order: 12, expert: 16 }[P.diff] || 10)) / 5) * 5000;
function dailyStreak(ds) {   // the common daily record ('aicoding-mathcross-daily': days, streak, best, last) — today's puzzles only
  const D = J(DLK) || { days: {}, streak: 0, best: 0 }; if (D.days[ds]) return;
  const y = ymd(new Date(Date.parse(ds + 'T00:00:00') - 864e5));
  D.streak = D.last === y ? (D.streak || 0) + 1 : 1; D.best = Math.max(D.best || 0, D.streak); D.days[ds] = 1; D.last = ds; W(DLK, D); schedPush();
}
const streakNow = () => { const D = J(DLK); if (!D || !D.last) return 0; const y = ymd(new Date(Date.now() - 864e5)); return D.last === today() || D.last === y ? D.streak : 0; };
function playerName() {
  if (S.name) return S.name;
  try { const a = J('atlas-v1'); if (a && a.name) return String(a.name).slice(0, 12); } catch (e) {}
  try { const s = J('mainichi-sudoku-v1'); if (s && s.prof && s.prof.name) return s.prof.name; } catch (e) {}
  try { const l = window.SharedChars && SharedChars.ledger(); if (l && l.name) return l.name; } catch (e) {}
  return '';
}

/* ---------- home (tabs like まいにち数独: デイリー｜問題集｜フリー, phones add 記録・マイページ in the bottom bar) ---------- */
let calYM = null, freeSel = null, homeTab = null;
function shapeSvg(shape, size) {
  const B = E.build(shape), w = B.W, h = B.H, m = Math.max(w, h), u = 100 / m, ox = (m - w) * u / 2, oy = (m - h) * u / 2;
  let s = `<svg viewBox="-4 -4 108 108" width="${size || 56}" height="${size || 56}">`;
  B.eqs.forEach(e => e.cells.forEach(([r, c], k) => { const x = ox + c * u, y = oy + r * u; s += k % 2 ? `<rect x="${x + u * .3}" y="${y + u * .3}" width="${u * .4}" height="${u * .4}" rx="${u * .1}" fill="var(--ink3)" opacity=".6"/>` : ''; }));
  B.nodes.forEach(([r, c]) => { s += `<rect x="${ox + c * u + u * .06}" y="${oy + r * u + u * .06}" width="${u * .88}" height="${u * .88}" rx="${u * .18}" fill="var(--accent)"/>`; });
  return s + '</svg>';
}
/* the guide: タスマル, a cream number tile with a "+" sprout, an indigo outline and a yellow pencil; a seasonal touch */
const season = (d => { const m = (d || new Date()).getMonth() + 1; return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; });
/* v6: タスマル is drawn in tools/mathcross-art.js (SVG with watercolour, ink and paper grain, rendered to WebP); six moods × four seasons.
   The blink frame sits on top and flickers; the whole figure breathes (or hops when happy). */
const ART_V = 1;
function mascot(mood, sz) {
  const se = season(), m = ['normal', 'happy', 'think', 'wow', 'cheer'].includes(mood) ? mood : 'normal', hp = m === 'happy' || m === 'cheer';
  const src = k => `art/masc-${k}-${se}.webp?v=${ART_V}`, z = sz || 84;
  return `<span class="masc${hp ? ' hp' : ''}" style="width:${z}px;height:${z}px" aria-hidden="true"><span class="mb"><img src="${src(m)}" alt="" width="${z}" height="${z}" decoding="async" draggable="false">${m === 'normal' ? `<img class="bk" src="${src('blink')}" alt="" width="${z}" height="${z}" decoding="async" draggable="false">` : ''}</span></span>`;
}
/* ---------- drawn art (SVG in code, no outside images, v4 2026-12-01): one small scene per chapter of the puzzle book and a
   seasonal landscape behind the guide on the home card ---------- */
/* v6: the eight chapter pictures are drawn in tools/mathcross-art.js and shipped as WebP (480×288) */
const CH_IDS = ['first', 'rings', 'times', 'links', 'divide', 'big', 'order', 'master'];
const chArt = (id, cls) => `<img class="chart ${cls || ''}" src="art/ch-${CH_IDS.includes(id) ? id : 'first'}.webp?v=${ART_V}" alt="" width="480" height="288" decoding="async" draggable="false">`;
function seasonScene() {
  const se = season();
  const sky = { winter: ['#cddcf0', '#eef3fa'], spring: ['#fde8ef', '#fff6ee'], summer: ['#d8eefb', '#fff8e3'], autumn: ['#fbe5cf', '#fff3e4'] }[se];
  const hills = { winter: ['#bccce3', '#dfe8f4'], spring: ['#cfe8b5', '#e6f4d4'], summer: ['#9fd58a', '#c9ebb2'], autumn: ['#e5b07a', '#f1cf9f'] }[se];
  const deco = se === 'winter' ? Array.from({ length: 22 }, (_, i) => `<circle class="snow" style="--d:${(i * 0.37) % 6}s;--x:${(i * 53) % 400}px" cx="${(i * 53) % 400}" cy="-6" r="${1.4 + (i % 3) * .6}" fill="#fff"/>`).join('')
    : se === 'spring' ? Array.from({ length: 12 }, (_, i) => `<ellipse class="petal" style="--d:${(i * .53) % 7}s" cx="${(i * 71) % 400}" cy="-6" rx="3" ry="2" fill="#f7b6c8"/>`).join('')
    : se === 'summer' ? '<circle cx="340" cy="34" r="20" fill="#f6d36b" opacity=".85"/><path d="M60 30q12-8 24 0q12-8 24 0" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".8"/>'
    : Array.from({ length: 10 }, (_, i) => `<path class="leaf" style="--d:${(i * .61) % 7}s" transform="translate(${(i * 83) % 400} -8)" d="M0-5C4-2 4 2 0 5C-4 2-4-2 0-5z" fill="${i % 2 ? '#e07a3a' : '#d9a23a'}"/>`).join('');
  return `<svg class="scene" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="400" height="120" fill="url(#skyg)"/><path d="M0 92q70-30 140-6t140-8 120 4V120H0z" fill="${hills[0]}"/><path d="M0 104q90-18 200 0t200-6V120H0z" fill="${hills[1]}"/><g transform="translate(214 74)"><rect x="0" y="10" width="26" height="20" fill="#fffaf0" stroke="#5b6abf" stroke-width="1.5"/><path d="M-4 12L13-2 30 12z" fill="#d0543d"/><rect x="10" y="18" width="7" height="12" fill="#5b6abf"/><rect x="3" y="14" width="5" height="5" fill="#f6d36b"/></g><g transform="translate(180 70)"><path d="M10 34V20" stroke="#8a6a4a" stroke-width="3"/><path d="M10 0L0 22h20z" fill="${se === 'autumn' ? '#d9a23a' : '#4f8f4a'}"/></g>${deco}</svg>`;
}

const TAB_ICO = {
  daily: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',   // the first tab is ホーム (2026-12-03)
  book: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M9 8h7M9 12h5"/></svg>',
  var: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.4 5 5.4.6-4 3.7 1.1 5.4L12 14.5l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/><path d="M5 20.5h14"/></svg>',
  free: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M17.5 3.5v6M14.5 6.5h6M3.5 17.5h6"/></svg>',
  rec: '<svg viewBox="0 0 24 24"><rect x="9" y="7" width="6" height="14" rx="1.5"/><rect x="2.5" y="11" width="6" height="10" rx="1.5"/><rect x="15.5" y="13" width="6" height="8" rx="1.5"/><path d="M12 2.2l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 4.3l2-.3z" fill="currentColor" stroke="none"/></svg>',
  me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>',
};
const isPhone = () => matchMedia('(max-width:760px)').matches;
// the stage book mural: 20 × 10 tiles (= 200 stages); every stage cleared colours one tile (a fixed shuffled order, so the picture comes evenly)
const MURAL = ['bbbbbbbbbbbbbbbbbbbb', 'bbiiibbbbbbbbbbdcdbb', 'biiiiibbbbbbbbbcccbb', 'aaaaaaaaaaaaaaadcdaa', 'aaaaaaeeaaaaaaaaaaaa', 'aaaaaeeeeaaaaaeeeaaa', 'aaaeeeeeeeaaaeeeeeea', 'eeeeehheeeeeeeeeeeee', 'ffffeggefffkkkkfffff', 'ffffeggeffkkkkkkffff'];
const MURAL_C = { a: '#a9d1f2', b: '#86b8ea', c: '#f6d36b', d: '#f0a04b', e: '#79b864', f: '#4f8f4a', g: '#d79a63', h: '#c9503a', i: '#fffaf0', k: '#5b8fd6' };
const MURAL_ORDER = (() => { const R = E.rngOf('mx-mural'), a = []; for (let i = 0; i < 200; i++) a.push(i); return E.shuffle(R, a); })();
function muralHtml(big) {
  const done = new Map(); let k = 0;
  PL.CHAPTERS.forEach(ch => { for (let i = 0; i < PL.COURSE; i++) { const s = PZ[ch.id + ':' + i] || 0; done.set(MURAL_ORDER[k++], s); } });   // the course (stages 1-25 of each chapter)
  let cells = '';
  for (let i = 0; i < 200; i++) { const r = i / 20 | 0, c = i % 20, s = done.get(i) || 0; cells += `<i class="${s ? 'on' : ''}${s === 3 ? ' s3' : ''}" style="${s ? `--c:${MURAL_C[MURAL[r][c]]}` : ''}"></i>`; }
  const n = [...done.values()].filter(x => x > 0).length;
  return `<div class="mural${big ? ' big' : ''}" aria-label="${n}/200">${cells}</div><div class="mprog"><div class="prog"><i style="width:${n / 2}%"></i></div><b>${n}<small>/200</small></b></div>`;
}
const STATS = () => {
  const D = J(DLK) || {}, dl = S.dl || {}; let solved = 0, med = { e: 0, m: 0, h: 0 };
  for (const ds in dl) for (const lv of ['e', 'm', 'h']) if (dl[ds][lv]) { solved++; med[lv]++; }
  solved += Object.values(PZ).filter(v => v > 0).length + (S.nFree || 0);
  return { solved, med, days: Object.keys(D.days || {}).length, best: D.best || 0, streak: streakNow(), stars: totalStars() };
};
function heroHtml() {
  const st = STATS(), ds = today(), D = S.dl[ds] || {}, all = ['e', 'm', 'h'].every(l => D[l]);
  const msg = all ? t('g.done') : st.streak >= 2 ? t('g.streak', { n: st.streak }) : t('g.' + season());
  const nm = playerName();
  return `<div class="hero-bg">${seasonScene()}</div><div class="hero-art">${mascot(all ? 'happy' : 'normal', 92)}</div>
    <div class="hero-main"><div class="bubble"><b>${esc(t('masc'))}</b><span>${esc(msg)}</span></div>
      <div class="hero-name"><b>${esc(nm || t('guest'))}</b><button type="button" class="pen" id="hName" aria-label="${esc(t('rankName'))}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/></svg></button></div></div>
    <div class="hstats"><div class="pstat today3"><small>${esc(t('daily'))}</small><span>${['e', 'm', 'h'].map(l => `<i class="${D[l] ? 'on' : ''}">${medal(MED[l], !!D[l]).replace('class="md"', 'class="md" width="26" height="26"')}</i>`).join('')}</span></div><div class="pstat"><small>${esc(t('st.streak'))}</small><b>🔥 ${st.streak}</b></div><div class="pstat"><small>${esc(t('st.stars'))}</small><b>★ ${st.stars}</b></div><div class="pstat"><small>${esc(t('st.solved'))}</small><b>${st.solved}</b></div></div>
    <div class="hbtns"><button type="button" class="hb" id="hRank">${SVG.trophy}<span>${esc(t('ranking'))}</span></button><button type="button" class="hb pcOnly" id="hRec">${TAB_ICO.rec}<span>${esc(t('tab.rec'))}</span></button><button type="button" class="hb" id="hRules2">${TAB_ICO.book}<span>${esc(t('rules'))}</span></button></div>`;
}
function monthBadges(y, m) {
  const days = new Date(y, m + 1, 0).getDate(); let run = 0, best = 0, all = 0;
  for (let d = 1; d <= days; d++) { const ds = y + '-' + pad2(m + 1) + '-' + pad2(d), r = S.dl[ds]; if (r && (r.e || r.m || r.h)) { run++; all++; best = Math.max(best, run); } else run = 0; }
  const B = [[3, 'mb.3', best >= 3], [7, 'mb.7', best >= 7], [days, 'mb.m', all >= days]];
  return `<div class="mbadges">${B.map(([n, k, on]) => `<span class="mbadge${on ? ' on' : ''}"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="${on ? '#e3b043' : 'var(--line)'}"/><circle cx="20" cy="20" r="11.5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/><text x="20" y="25" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="Fredoka">${n}</text></svg><small>${esc(t(k))}</small></span>`).join('')}</div>`;
}
/* 記録 (2026-12-03 ユーザー「変わり種、記録も他のタブレベルの洗練されたUIに」): the four numbers that matter as big tiles across
   the top, the rest as a quiet row under them; then the medals and per-level bests | the mural. 実績 is the cup in the top bar. */
const RIC = {
  streak: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.2 4.6 5.4 4.6 9.6A4.6 4.6 0 0 1 12 17.2a4.6 4.6 0 0 1-4.6-4.6c0-2 1-3.4 2-4.4.2 1.6 1 2.6 2 3 .4-3 0-5.6.6-8.2z"/><path d="M8 21h8"/></svg>',
  stars: '<svg viewBox="0 0 24 24"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
  solved: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/><path d="M13.5 7h7M3.5 17h7M15 6.8l1.6 1.6L19.5 5.5"/></svg>',
  total: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/></svg>',
};
function recHtml() {
  const st = STATS();
  const big = [['streak', '#e8743b', t('st.streak'), st.streak], ['stars', '#e3a51f', t('st.stars'), st.stars], ['solved', '#5b6abf', t('st.solved'), st.solved], ['total', '#4f9fa8', t('prof.total'), M.fmtN(S.sc.tot)]];
  const sub = [[t('rec.days'), st.days], [t('rec.bestStreak'), st.best], [t('coins'), `<span class="cn">${M.COIN}${M.fmtN(M.wallet().pts)}</span>`], [t('zukan'), `${M.ownedN()}<em>/${M.bookN()}</em>`]];
  return `<h2>${TAB_ICO.rec}${esc(t('tab.rec'))}</h2>
    <div class="rbig">${big.map(([k, c, lb, v]) => `<div class="rb" style="--rc:${c}"><span class="ri">${RIC[k]}</span><span class="rv"><small>${esc(lb)}</small><b>${v}</b></span></div>`).join('')}</div>
    <div class="rsub">${sub.map(([lb, v]) => `<div><small>${esc(lb)}</small><b>${v}</b></div>`).join('')}</div>`;
}
const DCOL = { easy: '#6aa84f', normal: '#4f9fa8', hard: '#e3a51f', order: '#5b6abf', expert: '#b468d6' };
function bestHtml() {
  const st = STATS(), b = S.best || {};
  const row = (lbl, v, c, ic) => `<div class="rbr${v ? '' : ' none'}" style="--dc:${c}"><i>${ic || ''}</i><span>${esc(lbl)}</span><b>${v ? esc(fmtT(v)) : '--:--'}</b></div>`;
  return `<h2>${SVG.trophy}${esc(t('rec.medals'))}</h2>
    <div class="rmed">${['e', 'm', 'h'].map(l => `<div class="${st.med[l] ? '' : 'none'}">${medal(MED[l], st.med[l] > 0).replace('class="md"', 'class="md" width="46" height="46"')}<b>×${st.med[l]}</b><small>${esc(t('lv.' + l))}</small></div>`).join('')}</div>
    <h3 class="rh3">${SVG.clock}${esc(t('rec.lv'))}</h3>
    <div class="rbl">${['easy', 'normal', 'hard', 'order', 'expert'].map(d => row(DIFF_NAME(d), b[d], DCOL[d])).join('')}${row(t('ta'), S.ta.best, '#d0543d', SVG.clock)}</div>`;
}
/* v7 home (まいにち数独's layout and fullness, user request 2026-12-01): profile band → tabs → two columns.
   デイリー: today's card (3 medals, today's boards) + ranking / almost there / buttons | the month calendar.
   問題集: next stage + chapters | the mural + stars by chapter. フリー: free play | time attack + records.
   記録: stats + per-level bests | month medals + achievements. Phones stack the columns and put the tabs at the bottom. */
let rkLv = 'e', shapeOpen = false;
const dayBoard = {};   // today's puzzles (meta for the "today's boards" rows), loaded once
function renderHome() {
  const ds = today(), D = S.dl[ds] || {}, st = M.streakInfo().cur;
  const RS = localStorage.getItem(RSK) === '1';
  const tabs = ['daily', 'book', 'var', 'rec', 'me'];   // (2026-12-02: フリー merged into 問題集; 変わり種 where まいにち数独 has it)
  if (!homeTab || homeTab === 'free') homeTab = homeTab === 'free' ? 'book' : 'daily';
  if (!isPhone() && homeTab === 'me') homeTab = 'daily';
  $('#htabs').innerHTML = tabs.map(k => `<button type="button" data-p="${k}" class="${k === homeTab ? 'on' : ''}${k === 'me' ? ' mob' : ''}">${TAB_ICO[k]}<span>${esc(t(k === 'daily' ? 'tab.home' : 'tab.' + k))}</span>${k === 'me' ? '<i class="achn"></i>' : ''}</button>`).join('');
  document.querySelectorAll('.hpanel').forEach(p => p.classList.toggle('on', p.dataset.p === homeTab));
  renderProfile();
  // ---- デイリー: today's card
  const nextLv = ['e', 'm', 'h'].find(l => !D[l]), all = !nextLv;
  $('#dailyCard').innerHTML = `${RS ? '' : `<div class="offer"><span>${esc(t('firstTime'))}</span><button class="btn" id="hRules" type="button">${esc(t('seeRules'))}</button></div>`}
    <div class="dhead"><h2>${SVG.cal}${esc(t('dailyH'))}</h2><button type="button" class="drkb" id="dRkB" aria-label="${esc(t('todayRank'))}" title="${esc(t('todayRank'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="6" width="6" height="15" rx="1.5" fill="#ffcd4d"/><rect x="2.5" y="11" width="6" height="10" rx="1.5" fill="#c9d3e0"/><rect x="15.5" y="13" width="6" height="8" rx="1.5" fill="#e09a62"/></svg><span>${esc(t('ranking'))}</span></button></div>
    <div class="dsub"><b>${esc(dateLabel(ds))}</b><span class="chip fire">🔥 ${st ? esc(t('streak', { n: st })) : esc(t('startToday'))}</span></div>
    <div class="lvrow big">${['e', 'm', 'h'].map(lv => { const r = D[lv]; return `<div class="lvw">${r && window.ShareCard ? `<button type="button" class="dshr" data-d="${ds}" data-lv="${lv}" aria-label="${esc((ShareCard.TX[lang] || ShareCard.TX.en).btn)}" title="${esc((ShareCard.TX[lang] || ShareCard.TX.en).btn)}"><i>${SHARE_SVG}</i></button>` : ''}<button class="lv ${lv}${r ? ' done' : ''}${lv === nextLv ? ' next' : ''}" type="button" data-lv="${lv}">${medal(MED[lv], !!r)}<b>${esc(t('lv.' + lv))}</b>${r ? `<small>${esc(fmtT(r.t))}</small>` : lvSub(ds, lv)}${r && r.sc ? `<em class="lsc">+${M.fmtN(r.sc)}</em>` : ''}${r ? '<span class="tick">✓</span>' : ''}${lv === nextLv ? `<span class="go">${SVG.play}${esc(t('start'))}</span>` : ''}</button></div>`; }).join('')}</div>
    <div class="lbl">${esc(t('boards'))}</div><div class="boards" id="boards">${['e', 'm', 'h'].map(lv => boardRow(ds, lv)).join('')}</div>
    <p class="note dnote">${esc(t('dailyNote'))}</p>`;
  loadBoards(ds);
  // ---- デイリー: ranking + almost there + buttons
  $('#dailyMore').innerHTML = `<div class="dmx"><div class="dmrk"><div class="mhead"><h3>${SVG.trophy}${esc(t('todayRank'))}</h3><div class="seg sm" id="rkSeg">${['e', 'm', 'h'].map(l => `<button type="button" data-l="${l}" class="${l === rkLv ? 'on' : ''}">${esc(t('lv.' + l))}</button>`).join('')}</div></div>
    <div id="rkMini" class="rkmini"><p class="note">${esc(t('loading'))}</p></div></div>
    <div class="dmnr"><div class="mhead"><h3>${M.badge(2, 'star', 'h')}${esc(t('near'))}</h3></div><div id="nearBox">${M.nearHtml(3)}</div></div></div>
    <hr><div class="links"><button type="button" class="btn sm ghost" id="dmRank">${esc(t('ranking'))}</button><button type="button" class="btn sm ghost" id="dmRules">${esc(t('rules'))}</button></div>`;
  M.wireNear($('#dailyMore')); loadRkMini(ds);
  // ---- 問題集 (2026-12-03, user request「問題集もスッキリ」): まいにち数独's コレクション — one wide card: title, overall bar,
  // つづきから (the one main action), then the four groups as coloured bands with picture cards. フリー / タイムアタック sit
  // under it side by side; the mural moved to 記録 (フリーの記録 was the same as 記録's per-level bests, so it is gone).
  const [nc, ni] = nextStage(), CH = PL.CHAPTERS[nc], cs = chStars(nc);
  const chCard = c => { const ch = PL.CHAPTERS[c], o = chOpen(c), x = chStars(c); return `<button class="bkc${o ? '' : ' lock'}${c === nc ? ' cur' : ''}${x.clear >= PL.PER ? ' full' : ''}" type="button" data-ch="${c}"><span class="pic">${chArt(ch.id)}<span class="no">${o ? c + 1 : '🔒'}</span></span><span class="tx"><b>${esc(t('ch.' + ch.id))}</b><span class="meta"><span>★ ${x.stars}<small>/${PL.PER * 3}</small></span><span>${x.clear}<small>/${PL.PER}</small></span></span><span class="bar"><i style="width:${x.clear / PL.PER * 100}%"></i></span></span></button>`; };
  const GRP = [['grpEasy', [0, 1], '#f2a066'], ['grpNormal', [2, 3], '#76a2e2'], ['grpHard', [4, 5], '#e3ad1f'], ['grpTop', [6, 7], '#b468d6']];
  $('#stageCard').innerHTML = `<div class="bkhead"><h2>${SVG.book}${esc(t('stages'))}</h2><span class="bks">${esc(t('stagesSub', { n: PL.CHAPTERS.length * PL.PER }))}</span><span class="chip">★ ${totalStars()}</span></div>${ovProg(PL.CHAPTERS.reduce((a, _, c) => a + chStars(c).clear, 0), PL.CHAPTERS.length * PL.PER)}
    <div class="bkcont">${chArt(CH.id, 'big')}<div class="bci"><small>${esc(t('contH'))}</small><b><i>${nc + 1}</i>${esc(t('ch.' + CH.id))}</b><span>${esc(t('chd.' + CH.id))}</span><div class="prog"><i style="width:${cs.clear / PL.PER * 100}%"></i></div></div><button class="btn pri" id="hCont" type="button">${SVG.play}${esc(t('stageN', { c: nc + 1, n: ni + 1 }))}</button></div>
    <div class="bktiers">${GRP.map(([k, cs2, col]) => { const cl = cs2.reduce((a, c) => a + chStars(c).clear, 0); return `<div class="bktier" style="--tc:${col}"><div class="bth"><b>${esc(t(k))}</b><em>${cl}/${cs2.length * PL.PER}</em></div><div class="bkgrid">${cs2.map(chCard).join('')}</div></div>`; }).join('')}</div>
    <p class="note bknote">${esc(t('morePractice'))}</p>`;
  // ---- ホーム (2026-12-03 ユーザー「今日の問題がスカスカ…ステージの続きをそちらに、ホームという名前に」): the 問題集 continue card on top
  const doneAll = PL.CHAPTERS.reduce((a, _, c) => a + chStars(c).clear, 0), ofAll = PL.CHAPTERS.length * PL.PER;
  $('#homeCont').innerHTML = `<button type="button" class="hcart" id="hmArt" aria-label="${esc(t('stageN', { c: nc + 1, n: ni + 1 }))}">${chArt(CH.id, 'big')}<span class="hcno">${esc(t('stageN', { c: nc + 1, n: ni + 1 }))}</span></button>
    <div class="hci"><small>${SVG.book}${esc(t('contH'))}</small><b><i>${nc + 1}</i>${esc(t('ch.' + CH.id))}</b><span class="hcd">${esc(t('chd.' + CH.id))}</span>
      <div class="hcbtns"><button class="btn pri" id="hmCont" type="button">${SVG.play}${esc(t('stageN', { c: nc + 1, n: ni + 1 }))}</button><button class="btn ghost" id="hmBook" type="button">${esc(t('hcAll'))}</button></div></div>
    <div class="hcst"><div class="hcring" style="--p:${cs.clear / PL.PER * 100}"><b>${cs.clear}</b><small>/${PL.PER}</small></div><em>${esc(t('hcChap'))}</em>
      <dl><div><dt>★</dt><dd>${totalStars()}</dd></div><div><dt>${esc(t('hcClear'))}</dt><dd>${doneAll}<small>/${ofAll}</small></dd></div></dl></div>`;
  $('#muralCard').innerHTML = `<h2>${SVG.book}${esc(t('rec.mosaic'))}</h2><p class="sub">${esc(t('rec.mosaicSub'))}</p>${muralHtml(true)}`;
  // ---- フリー
  const FD = ['easy', 'normal', 'hard', 'order', 'expert'];
  freeSel = freeSel || { diff: S.free.diff || 'easy', shape: S.free.shape || 'auto', size: S.free.size || 'm' };
  const pool = PL.SHAPES[freeSel.diff];
  if (freeSel.shape !== 'auto' && !pool.includes(freeSel.shape)) freeSel.shape = 'auto';
  $('#freeCard').innerHTML = `<h2>${SVG.dice}${esc(t('freeH'))}</h2><p class="sub">${esc(t('freeSub'))}</p>
    <div class="seg" id="fDiff">${FD.map(d => `<button type="button" data-d="${d}" class="${freeSel.diff === d ? 'on' : ''}">${esc(DIFF_NAME(d))}</button>`).join('')}</div>
    <div class="lbl">${esc(t('size'))}</div>
    <div class="seg" id="fSize">${['s', 'm', 'l'].map(z => `<button type="button" data-z="${z}" class="${freeSel.shape === 'auto' && freeSel.size === z ? 'on' : ''}">${esc(t('sz.' + z))}</button>`).join('')}</div>
    <button type="button" class="shtog${shapeOpen ? ' on' : ''}" id="fShTog" aria-expanded="${shapeOpen}"><span>${esc(t('pickShape'))}</span>${freeSel.shape !== 'auto' ? `<i>${shapeSvg(E.SHAPES[freeSel.shape][0])}</i>` : ''}<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="shgrid" id="fShape"${shapeOpen ? '' : ' hidden'}><button type="button" class="shb${freeSel.shape === 'auto' && !freeSel.size ? ' on' : ''}" data-s="auto">${esc(t('auto'))}</button>${pool.map(s => `<button type="button" class="shb${freeSel.shape === s ? ' on' : ''}" data-s="${s}" title="${esc(s)}">${shapeSvg(E.SHAPES[s][0])}</button>`).join('')}</div>
    <div class="row"><button class="btn pri wide" id="fGo" type="button">${SVG.play}${esc(t('start'))}</button></div>`;
  const tb = S.ta.best;
  $('#taCard').innerHTML = `<h2>${SVG.clock}${esc(t('ta'))}</h2><p class="sub">${esc(t('taSub'))}</p>
    <div class="tabig"><span class="stopw">${SVG.clock}</span><small>${esc(t('best'))}</small><b>${tb ? esc(fmtT(tb)) : '--:--'}</b></div>
    <div class="row"><button class="btn pri wide" id="taGo" type="button">${SVG.play}${esc(t('start'))}</button></div>`;
  // ---- 記録
  $('#recCard').innerHTML = recHtml();
  $('#bestCard').innerHTML = bestHtml();
  $('#meCard').innerHTML = `<h2>${TAB_ICO.me}${esc(t('tab.me'))}</h2><div class="megrid">${[['gacha', '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="6"/><path d="M6 9h12M8 21h8l-1-6H9z"/></svg>', t('gacha')], ['zk', '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>', window.SharedCharsI18n ? SharedCharsI18n.t('sk.dress', lang) : t('zukan')], ['ach', '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0zM10 13h4v3h-4zM8 18h8"/></svg>', t('ach')], ['rank', SVG.trophy, t('ranking')], ['title', '<svg viewBox="0 0 24 24"><path d="M4 7h16v10H4z"/><path d="M8 11h8"/></svg>', t('tt.label')], ['rules', TAB_ICO.book, t('rules')], ['set', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>', t('settings')], ['atlas', '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>', t('series')]].map(([k, ic, lb]) => `<button type="button" data-me="${k}">${ic}<span>${esc(lb)}</span>${k === 'ach' ? '<i class="achn"></i>' : ''}${k === 'gacha' && M.freeTen() ? '<i class="gdot"></i>' : ''}</button>`).join('')}</div>${syncBox('me')}`;
  renderCal();
  M.refreshDots();
  // events
  document.querySelectorAll('#htabs button').forEach(b => b.onclick = () => { SFX.tap(); goTab(b.dataset.p); tabNav(); });
  $('#home').dataset.mt = homeTab; placeHome();
  document.querySelectorAll('#dailyCard .lv').forEach(b => b.onclick = () => startDaily(ds, b.dataset.lv));
  // (2026-12-10 ユーザー「スマホ→ホームから今日のランキングを見られるように」) phones: a ランキング button on the title row (today's ranking
  // itself sits in マイページ there); opens on the hardest level solved today, else 初級. PC shows the ranking beside it and hides the button.
  $('#dRkB').onclick = () => { SFX.tap(); openRank(ds, ['h', 'm', 'e'].find(l => D[l]) || 'e'); };
  // the title keeps one line: when the button crowds it (long titles, other languages) the button tightens, then shows the podium alone
  fitRkB();
  const hr = $('#hRules'); if (hr) hr.onclick = openRules;
  document.querySelectorAll('#rkSeg button').forEach(b => b.onclick = () => { rkLv = b.dataset.l; SFX.tap(); document.querySelectorAll('#rkSeg button').forEach(x => x.classList.toggle('on', x === b)); loadRkMini(ds); });
  $('#dmRank').onclick = () => openRank(ds, rkLv); $('#dmRules').onclick = openRules;
  $('#hCont').onclick = () => startStage(nc, ni);
  $('#hmCont').onclick = $('#hmArt').onclick = () => startStage(nc, ni);
  $('#hmBook').onclick = () => { const b = document.querySelector('#htabs button[data-p="book"]'); if (b) b.click(); scrollTo({ top: 0, behavior: 'smooth' }); };
  document.querySelectorAll('#stageCard .bkc').forEach(b => b.onclick = () => { SFX.tap(); openStages(+b.dataset.ch); });
  $('#fShTog').onclick = () => { shapeOpen = !shapeOpen; SFX.tap(); $('#fShape').hidden = !shapeOpen; $('#fShTog').classList.toggle('on', shapeOpen); $('#fShTog').setAttribute('aria-expanded', shapeOpen); };
  document.querySelectorAll('[data-ach]').forEach(b => b.onclick = () => M.openAch(b.dataset.ach));
  document.querySelectorAll('#fDiff button').forEach(b => b.onclick = () => { freeSel.diff = b.dataset.d; SFX.tap(); renderHome(); });
  document.querySelectorAll('#fShape .shb').forEach(b => b.onclick = () => { freeSel.shape = b.dataset.s; freeSel.size = ''; SFX.tap(); renderHome(); });
  document.querySelectorAll('#fSize button').forEach(b => b.onclick = () => { freeSel.size = b.dataset.z; freeSel.shape = 'auto'; SFX.tap(); renderHome(); });
  $('#fGo').onclick = () => { S.free = { diff: freeSel.diff, shape: freeSel.shape, size: freeSel.size }; save(); startFree(); };
  renderVar();
  $('#taGo').onclick = startTA;
  wireSync($('#syncMe'));
  document.querySelectorAll('#meCard [data-me]').forEach(b => b.onclick = () => { const k = b.dataset.me; SFX.tap(); if (k === 'rank') openRank(ds); else if (k === 'rules') openRules(); else if (k === 'set') openSettings(); else if (k === 'gacha') M.openGacha(); else if (k === 'zk') M.openZukan(); else if (k === 'ach') M.openAch(); else if (k === 'title') M.openTitles(); else location.href = $('.top a.home').href; });
}
/* phones (2026-12-02 ユーザー「カレンダーとかをマイページに」, like まいにち数独): the profile band shows only on the マイページ tab, and
   the month's calendar and today's ranking / 「もうすぐ達成」 card live there under the shortcuts; デイリー keeps today's card.
   PC keeps the band on top and the two columns. placeHome() moves the two cards between the panels when the width crosses 760 px. */
let homeNarrow = null;
function placeHome() {
  const n = isPhone(), cal = $('#calCard'), more = $('#dailyMore'), me = $('.hpanel[data-p="me"]'), g = $('.hpanel[data-p="daily"] .dgrid');
  if (!cal || !more || !me || !g) return;
  if (n) { me.append(cal, more); } else g.append(cal, more);   // PC: today | calendar, then the ranking card across both columns
  homeNarrow = n;
}
addEventListener('resize', () => { if (homeNarrow !== null && homeNarrow !== isPhone()) { placeHome(); if (!isPhone() && homeTab === 'me') { homeTab = 'daily'; renderHome(); } } });
function renderProfile() { const h = $('#pfBand'); if (!h) return; h.innerHTML = M.profileHtml(); M.wireProfile(h); M.refreshDots(); }
function boardRow(ds, lv) {
  const P = dayBoard[ds + lv], r = (S.dl[ds] || {})[lv];
  if (!P) return `<div class="brow ${lv}"><span class="bth"></span><span class="bt"><b>${esc(t('lv.' + lv))}</b><small>…</small></span></div>`;
  const ops = [...new Set(P.ops.flat())].sort().map(o => OPS[o] || o).join(' ');
  const dv = P.dvar && V.BY[P.dvar];
  return `<button type="button" class="brow ${lv}${r ? ' done' : ''}${dv ? ' dvar' : ''}" data-lv="${lv}"${dv ? ` style="--cc:${dv.color}"` : ''}><span class="bth">${shapeSvg(P.shape, 40)}${dv ? `<i class="vbg">${esc(VBADGE[P.dvar])}</i>` : ''}</span><span class="bt"><b>${esc(t('lv.' + lv))}${dv ? `<span class="dvn">${esc(t('vn.' + P.dvar))}</span>` : ''}</b><small>${esc(t('blanksN', { n: P.meta.blanks }))} · ${esc(ops)}${P.meta.pairs ? ' · ' + esc(t('pairTag')) : ''}</small></span>${r ? `<em>✓ ${esc(fmtT(r.t))}</em>` : ''}</button>`;
}
async function loadBoards(ds) {
  for (const lv of ['e', 'm', 'h']) if (!dayBoard[ds + lv]) { try { dayBoard[ds + lv] = await dailyPuzzle(ds, lv); } catch (e) { return; } }
  const box = $('#boards'); if (!box) return;
  box.innerHTML = ['e', 'm', 'h'].map(lv => boardRow(ds, lv)).join('');
  box.querySelectorAll('.brow[data-lv]').forEach(b => b.onclick = () => startDaily(ds, b.dataset.lv));
}
async function loadRkMini(ds) {
  const box = $('#rkMini'); if (!box) return; const lv = rkLv;
  if (!ON || !ON.available) { box.innerHTML = `<p class="note">${esc(t('rkOff'))}</p>`; return; }
  const r = await ON.topDaily(ds, lv, 3); if (lv !== rkLv || !$('#rkMini')) return;
  if (r.off) { box.innerHTML = `<p class="note">${esc(t('rkOff'))}</p>`; return; }
  const L = r.list || [], me = (S.dl[ds] || {})[lv] && playerName() ? await ON.myDaily(ds, lv) : null;
  box.innerHTML = (L.length ? `<ol class="rk mini">${L.map((x, k) => `<li class="${x.uid === r.uid ? 'me' : ''}"><span class="no">${medal(['#e3b043', '#a7b3c2', '#c48451'][k], true).replace('class="md"', 'class="md" width="26" height="26"')}</span>${rkAv(x)}<span class="nm">${esc(x.n)}</span><span class="tm">${esc(fmtT(x.t))}</span></li>`).join('')}</ol>` : `<p class="note">${esc(t('rkNone'))}</p>`) +
    `<p class="note rkme">${me && me.me ? `<b>${esc(t('myRankIs', { n: me.rank }))}</b> · ` : ''}<button type="button" class="lk" id="rkMore">${esc(t('seeMore'))}</button></p>`;
  $('#rkMore').onclick = () => openRank(ds, lv);
}
const rkAv = x => `<span class="av">${M.iconFromNum(x.i | 0) || esc(String(x.n || '?').slice(0, 1))}</span>`;
function renderCal() {
  const now = new Date(), first = new Date('2026-12-01T00:00:00');
  if (!calYM) calYM = [now.getFullYear(), now.getMonth()];
  const [y, m] = calYM, d1 = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), lead = d1.getDay();
  let title; try { title = new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long' }).format(d1); } catch (e) { title = y + '-' + pad2(m + 1); }
  const wds = []; for (let k = 0; k < 7; k++) { try { wds.push(new Intl.DateTimeFormat(lang, { weekday: 'narrow' }).format(new Date(2026, 10, 29 + k))); } catch (e) { wds.push('SMTWTFS'[k]); } }
  let cells = wds.map((w, k) => `<span class="wd${k === 0 ? ' su' : k === 6 ? ' sa' : ''}">${esc(w)}</span>`).join('');
  for (let k = 0; k < lead; k++) cells += '<span></span>';
  const td = today();
  for (let d = 1; d <= days; d++) {
    const ds = y + '-' + pad2(m + 1) + '-' + pad2(d), r = S.dl[ds] || {}, ok = ds <= td && new Date(ds + 'T00:00:00') >= first, top = r.h ? 'h' : r.m ? 'm' : r.e ? 'e' : '';
    cells += `<button type="button" data-d="${ds}" class="${ds === td ? 'today' : ''}${top ? ' got ' + top : ''}" ${ok ? '' : 'disabled'}><span class="dn">${d}</span>${top ? `<span class="cm">${medal(MED[top], true)}</span>` : ''}<span class="dots">${['e', 'm', 'h'].map(l => `<i class="${l}${r[l] ? ' on' : ''}"></i>`).join('')}</span></button>`;
  }
  const prevOk = new Date(y, m, 1) > first, nextOk = new Date(y, m + 1, 1) <= now, mb = M.monthMedals(y + '-' + pad2(m + 1));
  $('#calCard').innerHTML = `<div class="calh"><button type="button" id="cPrev" ${prevOk ? '' : 'disabled'} aria-label="prev">${lang === 'ar' ? SVG.r : SVG.l}</button><b>${esc(title)}</b><button type="button" id="cNext" ${nextOk ? '' : 'disabled'} aria-label="next">${lang === 'ar' ? SVG.l : SVG.r}</button></div><div class="calg">${cells}</div>
    <div class="lbl">${esc(t('ach.month'))}</div><div class="mbrow">${[['3', 'm.3'], ['7', 'm.7'], ['all', 'm.all']].map(([k, l]) => `<span class="${mb[k] ? '' : 'lock'}">${M.badge(mb[k] ? mb[k] + (k === 'all' ? 1 : 0) : 1, k === 'all' ? 'cal' : k)}<small>${esc(t(l))}</small></span>`).join('')}</div><p class="note">${esc(t('calSub'))}</p>`;
  $('#cPrev').onclick = () => { if (!prevOk) return; calYM = m ? [y, m - 1] : [y - 1, 11]; renderCal(); };
  $('#cNext').onclick = () => { if (!nextOk) return; calYM = m === 11 ? [y + 1, 0] : [y, m + 1]; renderCal(); };
  document.querySelectorAll('#calCard .calg button[data-d]').forEach(b => b.onclick = () => pickDay(b.dataset.d));
}
function pickDay(ds) {
  const r = S.dl[ds] || {};
  dialog(`<div class="dh"><h3>${esc(dateLabel(ds))}</h3></div><div class="db"><div class="lvrow">${['e', 'm', 'h'].map(lv => `<button class="lv ${lv}${r[lv] ? ' done' : ''}" type="button" data-lv="${lv}">${medal(MED[lv], !!r[lv])}<b>${esc(t('lv.' + lv))}</b>${r[lv] ? `<small>${esc(fmtT(r[lv].t))}</small>` : lvSub(ds, lv)}</button>`).join('')}</div>${ds !== today() ? `<p class="note">${esc(t('pastNote'))}</p>` : ''}</div><div class="df"><button class="btn" type="button" data-x>${esc(t('close'))}</button></div>`);
  document.querySelectorAll('#dlg .lv').forEach(b => b.onclick = () => { closeDlg(); startDaily(ds, b.dataset.lv); });
}

/* ---------- dialogs ---------- */
let dlgClose = null;
/* every dialog: a close button in the top corner (44px, outside the scrolling body), outside tap, Esc, and the back
   button / back swipe (opening pushes one history entry; a dialog replaced by another keeps it) */
let dHist = false, dSkipPop = false, dBackT = 0, dId = '';
const X_SVG = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
function dialog(html, cls, onClose) {
  const ov = $('#ov'), d = $('#dlg'); d.className = 'dlg' + (cls ? ' ' + cls : ''); d.innerHTML = html; ov.hidden = false; dlgClose = onClose || null;
  if (!tourOn) { const xl = window.SharedCharsI18n ? SharedCharsI18n.t('x', lang) : '×'; d.insertAdjacentHTML('beforeend', `<button type="button" class="dx" aria-label="${esc(xl)}" title="${esc(xl)}">${X_SVG}</button>`); d.classList.add('hasx'); }
  d.querySelectorAll('[data-x],.dx').forEach(b => b.onclick = closeDlg);
  ov.onclick = e => { if (e.target === ov) closeDlg(); };
  clearTimeout(dBackT);
  if (!dHist) { try { dId = 'mc' + Date.now(); history.pushState(Object.assign({}, history.state, { mcDlg: dId, mTop: dId }), ''); dHist = true; } catch (e) {} }
  return d;
}
function closeDlg(how) {
  closeLangPick(); if (window.ShareCard && ShareCard.isOpen) ShareCard.close();
  const ov = $('#ov'); if (ov.hidden) return; ov.hidden = true; $('#dlg').innerHTML = ''; const f = dlgClose; dlgClose = null;
  if (how === 'pop') dHist = false;
  else { clearTimeout(dBackT); if (dHist) dBackT = setTimeout(() => { if ($('#ov').hidden && dHist) { dHist = false; if (history.state && history.state.mTop === dId) { dSkipPop = Date.now(); window.__mPend = (window.__mPend || 0) + 1; history.back(); } } }, 90); }
  setTimeout(navSync, 200);   // closed over home with a game's entry under it: that comes off too
  if (f) f();
}
addEventListener('popstate', e => {
  if (dSkipPop && Date.now() - dSkipPop > 1500) dSkipPop = false;   // (our own back that never came: not the user's next one)
  if (dSkipPop) { dSkipPop = false; window.__mPend = Math.max(0, (window.__mPend || 0) - 1); e.stopImmediatePropagation(); return; }
  if (!dHist || (history.state && history.state.mcDlg === dId)) return;
  if ($('#ov').hidden) { dHist = false; return; }
  e.stopImmediatePropagation();
  // (2026-12-04 ユーザー「戻るボタンが効かない」) the rules course too: the browser's back (the iPhone's edge swipe) closes it, as its ✕ does —
  // it used to put its entry back and stay, so the back did nothing at all
  dHist = false; closeDlg('pop');
}, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#lpk')) { closeLangPick(); return; } if (e.key === 'Escape' && !$('#ov').hidden && !tourOn) closeDlg(); });

// the language list (the portal's style): a second layer over the settings, two columns of cards, the native name over "JA · Japanese"
const LANG_EN = { ja: 'Japanese', en: 'English', zh: 'Chinese', 'zh-TW': 'Chinese', ko: 'Korean', es: 'Spanish', fr: 'French', pt: 'Portuguese', de: 'German', ru: 'Russian', tr: 'Turkish', id: 'Indonesian', hi: 'Hindi', ar: 'Arabic' };
function langPick(onPick) {
  closeLangPick();
  const xl = window.SharedCharsI18n ? SharedCharsI18n.t('x', lang) : '×';
  const w = document.createElement('div'); w.className = 'lpk'; w.id = 'lpk';
  w.innerHTML = `<div class="lpkc" role="dialog" aria-modal="true" aria-label="${esc(t('language'))}"><div class="lpkh"><h3>${esc(t('language'))}</h3><button type="button" class="lpkx" aria-label="${esc(xl)}" title="${esc(xl)}">${X_SVG}</button></div>
    <div class="lpkg" role="listbox">${LANGS.map(l => `<button type="button" role="option" data-l="${l}" aria-selected="${l === lang}"><b lang="${l}">${LANG_NAME[l]}</b><small>${l === 'zh-TW' ? 'TW' : l.toUpperCase()} · ${LANG_EN[l]}</small></button>`).join('')}</div></div>`;
  document.body.append(w);
  w.onclick = e => { if (e.target === w) closeLangPick(); };
  w.querySelector('.lpkx').onclick = () => { SFX.tap(); closeLangPick(); };
  w.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { SFX.tap(); closeLangPick(); if (b.dataset.l !== lang) onPick(b.dataset.l); }; });
}
function closeLangPick() { const w = $('#lpk'); if (w) w.remove(); }

function openSettings() {
  const row = (k, lbl) => `<div class="setrow"><span>${esc(t(lbl))}</span><button type="button" class="tog${S.set[k] ? ' on' : ''}" data-k="${k}" aria-pressed="${!!S.set[k]}"></button></div>`;
  dialog(`<div class="dh"><h3>${esc(t('settings'))}</h3></div><div class="db">
    <div class="setrow"><span>${esc(t('input'))}</span><div class="seg" style="margin:0;flex:none"><button type="button" data-in="tile" class="${S.set.input === 'tile' ? 'on' : ''}">${esc(t('tiles'))}</button><button type="button" data-in="key" class="${S.set.input === 'key' ? 'on' : ''}">${esc(t('keypad'))}</button></div></div>
    ${row('slots', 'setSlots')}${row('mist', 'setMist')}${row('eqok', 'setEqok')}${row('same', 'setSame')}${row('snd', 'sound')}${navigator.vibrate ? row('vib', 'vibe') : ''}${BGM.has ? row('bgm', 'bgmL') : ''}
    <div class="setrow"><span>${esc(t('skin'))}</span><div class="seg" style="margin:0;flex:none"><button type="button" data-sk="paper" class="${S.set.skin !== 'night' ? 'on' : ''}">${esc(t('paper'))}</button><button type="button" data-sk="night" class="${S.set.skin === 'night' ? 'on' : ''}">${esc(t('night'))}</button></div></div>
    ${window.SharedSkins ? `<div class="setrow"><span>${esc(SharedCharsI18n.t('sk.tab.sk', lang))}</span><button type="button" class="btn sm" id="sskPick">${esc(SharedCharsI18n.t('sk.picker', lang))}</button></div>` : ''}
    ${syncBox('set')}
    <div class="setrow" style="border:0;padding-bottom:0"><span>${esc(t('rankName'))}</span></div><div class="namein"><input id="nmIn" maxlength="12" value="${esc(playerName())}" placeholder="${esc(t('namePh'))}"><button class="btn" type="button" id="nmOk">${esc(t('ok'))}</button></div><p class="note">${esc(t('nameNote'))}</p>
    <button type="button" class="setrow lrow" id="mLang" aria-haspopup="dialog"><span>${esc(t('language'))}</span><span class="lval"><b lang="${lang}">${LANG_NAME[lang]}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span></button>
  </div><div class="df"><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, '', () => { renderHome(); if (G) { G.redraw(); } });
  const d = $('#dlg');
  d.querySelectorAll('.tog').forEach(b => b.onclick = () => { S.set[b.dataset.k] = !S.set[b.dataset.k]; b.classList.toggle('on', S.set[b.dataset.k]); save(); SFX.tap(); if (b.dataset.k === 'bgm') S.set.bgm ? BGM.play() : BGM.stop(); if (G) G.redraw(); });
  d.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { S.set.input = b.dataset.in; save(); d.querySelectorAll('[data-in]').forEach(x => x.classList.toggle('on', x === b)); if (G) G.redraw(); });
  d.querySelectorAll('[data-sk]').forEach(b => b.onclick = () => { S.set.skin = b.dataset.sk; save(); document.documentElement.dataset.skin = S.set.skin; applyTod(); d.querySelectorAll('[data-sk]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#mLang').onclick = () => { SFX.tap(); langPick(l => { lang = l; S.set.lang = lang; save(); applyLang(); closeDlg(); openSettings(); }); };
  const skp = $('#sskPick'); if (skp) skp.onclick = () => { closeDlg(); setTimeout(M.openSkinPicker, 60); };
  wireSync($('#syncBox'));
  $('#nmOk').onclick = () => { const v = $('#nmIn').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (v) { S.name = v; save(); toast(t('saved')); M.welcomeGift(v); } };
}

function openName() {
  dialog(`<div class="dh"><h3>${esc(t('rankName'))}</h3></div><div class="db"><div class="namein"><input id="nmIn2" maxlength="12" value="${esc(playerName())}" placeholder="${esc(t('namePh'))}"><button class="btn pri" type="button" id="nmOk2">${esc(t('ok'))}</button></div><p class="note">${esc(t('nameNote'))}</p></div><div class="df"><button class="btn" type="button" data-x>${esc(t('close'))}</button></div>`, '', () => renderHomeIf());
  const go = () => { const v = $('#nmIn2').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) return; S.name = v; save(); closeDlg(); toast(t('saved')); M.welcomeGift(v); };
  $('#nmOk2').onclick = go; $('#nmIn2').onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#nmIn2') && $('#nmIn2').focus(), 60);
}
function goTab(k) { homeTab = k; if (k === 'daily') requestAnimationFrame(() => fitRkB()); $('#home').dataset.mt = homeTab; document.querySelectorAll('#htabs button').forEach(x => x.classList.toggle('on', x.dataset.p === k)); document.querySelectorAll('.hpanel').forEach(p => p.classList.toggle('on', p.dataset.p === homeTab)); if (isPhone()) scrollTo({ top: 0 }); }
const renderHomeIf = () => { if (!$('#home').hidden) renderHome(); };
/* ---------- rankings ---------- */
const avColor = n => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 45% 55%)`; };
/* まいにち数独's ranking (2026-12-03, user request「数独みたいにランキングを横長表示に」): a wide, tall sheet with three kinds
   (デイリー / 月間スコア / ★問題集); デイリー steps through the days with the level chips, 月間 through the months; rows are
   rounded bars with a sub-line, and your own row comes after a gap when you are outside the top 50. */
const RK_FIRST = '2026-12-01';
const addDay = (ds, n) => { const d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const addMon = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); };
const monLabel = ym => { try { return new Intl.DateTimeFormat(lang, { year: 'numeric', month: 'long' }).format(new Date(ym + '-01T00:00:00')); } catch (e) { return ym; } };
const NAV_L = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>', NAV_R = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
// 今日の問題の見出しのランキングボタン: keep the title on one line — tighten the button (.cmp), then show the podium alone (.ic)
function fitRkB() {
  const b = document.getElementById('dRkB'); if (!b || !b.offsetWidth) return;
  const h = b.parentNode.querySelector('h2'), over = () => h && (h.scrollWidth > h.clientWidth + 1 || h.offsetHeight > parseFloat(getComputedStyle(h).fontSize) * 1.9);
  // (here the long 今日のさんすうクロス also gets the title 1px smaller and a tighter icon gap before the podium goes alone)
  const d = b.parentNode; d.classList.remove('tight'); b.classList.remove('cmp', 'ic');
  if (over()) { b.classList.add('cmp'); if (over()) { d.classList.add('tight'); if (over()) { b.classList.remove('cmp'); b.classList.add('ic'); } } }
}
addEventListener('resize', () => fitRkB()); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitRkB());
function openRank(ds, lv0) {
  let kind = lv0 === 'mo' ? 'mo' : lv0 === 's' ? 's' : 'd', lv = ['e', 'm', 'h'].includes(lv0) ? lv0 : rkLv || 'e', day = ds || today(), mon = (ds || today()).slice(0, 7), seq = 0;
  if (day < RK_FIRST) day = RK_FIRST;
  dialog(`<div class="dh"><h3>${SVG.trophy}${esc(t('ranking'))}</h3></div><div class="rktabs" id="rkTabs">${[['d', t('tab.daily')], ['mo', t('monthRank')], ['s', '★ ' + t('stages')]].map(([k, l]) => `<button type="button" data-k="${k}">${esc(l)}</button>`).join('')}</div><div class="db rkbody" id="rkBody"></div>`, 'big rkdlg');
  const row = (x, no, me, val, sub) => `<li class="${me ? 'me' : ''}"><span class="no">${no}</span>${rkAv(x)}<span class="nm"><b>${esc(x.n)}${me ? ' · ' + esc(t('you')) : ''}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="tm">${val}</span></li>`;
  const show = async () => {
    const my = ++seq;
    document.querySelectorAll('#rkTabs button').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
    const td = today(), ym = td.slice(0, 7);
    let ctl = '';
    if (kind === 'd') ctl = `<div class="rkctl"><button type="button" class="nav" data-n="-1" ${day <= RK_FIRST ? 'disabled' : ''} aria-label="prev">${NAV_L}</button><b>${esc(dateLabel(day))}</b><button type="button" class="nav" data-n="1" ${day >= td ? 'disabled' : ''} aria-label="next">${NAV_R}</button></div><div class="rkchips">${['e', 'm', 'h'].map(l => `<button type="button" data-l="${l}" class="${l === lv ? 'on' : ''}">${esc(t('lv.' + l))}</button>`).join('')}</div>`;
    if (kind === 'mo') ctl = `<div class="rkctl"><button type="button" class="nav" data-n="-1" ${mon <= RK_FIRST.slice(0, 7) ? 'disabled' : ''} aria-label="prev">${NAV_L}</button><b>${esc(monLabel(mon))}</b><button type="button" class="nav" data-n="1" ${mon >= ym ? 'disabled' : ''} aria-label="next">${NAV_R}</button></div>`;
    const note = kind === 's' ? t('rkStars') : kind === 'mo' ? t('ach.rankNote') : t('rkRule');
    const body = $('#rkBody'); if (!body) return;
    body.innerHTML = ctl + `<p class="note rknote">${esc(note)}</p><div id="rkList"><p class="rkmsg">${esc(t('loading'))}</p></div>`;
    body.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = +b.dataset.n; SFX.tap(); if (kind === 'd') { const nd = addDay(day, n); if (nd >= RK_FIRST && nd <= td) day = nd; } else { const nm = addMon(mon, n); if (nm >= RK_FIRST.slice(0, 7) && nm <= ym) mon = nm; } show(); });
    body.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { lv = b.dataset.l; SFX.tap(); show(); });
    const list = () => $('#rkList');
    if (!ON || !ON.available) { list().innerHTML = `<p class="rkmsg">${esc(t('rkOff'))}</p>`; return; }
    const r = kind === 's' ? await ON.topStars(50) : kind === 'mo' ? await ON.topMonth(mon, 50) : await ON.topDaily(day, lv, 50);
    if (my !== seq || !list()) return;
    if (r.off) { list().innerHTML = `<p class="rkmsg">${esc(t('rkOff'))}</p>`; return; }
    const L = r.list || [], val = x => kind === 's' ? '★ ' + (x.s | 0) : kind === 'mo' ? M.fmtN(x.s | 0) : esc(fmtT(x.t));
    const sub = x => kind === 'd' && x.h ? t('hintsUsed', { n: x.h | 0 }) : '';
    const no = k => k < 3 ? medal(['#e3b043', '#a7b3c2', '#c48451'][k], true).replace('class="md"', 'class="md" width="30" height="30"') : k + 1;
    if (!L.length) { list().innerHTML = `<p class="rkmsg">${esc(t('rkEmpty'))}</p>`; return; }
    let h = `<ol class="rk rkw">${L.map((x, k) => row(x, no(k), x.uid === r.uid, val(x), sub(x))).join('')}`;
    if (kind !== 's' && !L.some(x => x.uid === r.uid)) {
      const m = kind === 'mo' ? await ON.myMonth(mon) : await ON.myDaily(day, lv);
      if (my !== seq || !list()) return;
      if (m && m.me) h += `<li class="gap">⋮</li>` + row(m.me, M.fmtN(m.rank), true, val(m.me), sub(m.me));
    }
    list().innerHTML = h + '</ol>';
  };
  document.querySelectorAll('#rkTabs button').forEach(b => b.onclick = () => { kind = b.dataset.k; SFX.tap(); show(); });
  show();
}

/* ---------- stage map ---------- */
function openStages(c0, page) {
  let c = c0 || 0, pg = page;
  if (!CHS[PL.CHAPTERS[c].id]) { loadCh(c).then(() => openStages(c, page)).catch(() => {}); return; }
  dialog(`<div class="dh"><h3>${esc(t('stages'))}</h3></div><div class="chtabs" id="stTabs"></div><div class="db" id="stBody"></div><div class="df"><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, 'big');
  const show = () => {
    const list = CHS[PL.CHAPTERS[c].id];
    if (!list) { loadCh(c).then(show).catch(() => {}); return; }
    $('#stTabs').innerHTML = PL.CHAPTERS.map((ch, k) => `<button type="button" data-c="${k}" class="${k === c ? 'on' : ''}${chOpen(k) ? '' : ' lock'}"><i style="background:${ch.color}">${chOpen(k) ? k + 1 : '🔒'}</i>${esc(t('ch.' + ch.id))}</button>`).join('');
    const ch = PL.CHAPTERS[c], o = chOpen(c), x = chStars(c);
    const [nc, ni] = nextStage();
    // 100 stages in pages of 25 (the page with the next stage first)
    const PG = 25, np = Math.ceil(PL.PER / PG);
    if (pg == null) { let f = 0; while (f < PL.PER - 1 && PZ[ch.id + ':' + f]) f++; pg = Math.floor(f / PG); }
    $('#stBody').innerHTML = `<div class="chbar banner">${chArt(ch.id, 'big')}<div class="bnr"><span class="ci">${c + 1}</span><div style="flex:1;min-width:0"><b>${esc(t('ch.' + ch.id))}</b><small>${esc(t('chd.' + ch.id))} · ${esc(DIFF_NAME(ch.diff))}</small><div class="prog"><i style="width:${x.clear / PL.PER * 100}%"></i></div></div><span class="chip">★ ${x.stars}</span></div></div>
      ${o ? '' : `<p class="note">🔒 ${esc(t('lockNote', { n: PL.NEED, c }))}</p>`}
      <div class="seg sm pgseg" id="stPg">${Array.from({ length: np }, (_, k) => { let n = 0; for (let i = k * PG; i < (k + 1) * PG; i++) if (PZ[ch.id + ':' + i]) n++; return `<button type="button" data-g="${k}" class="${k === pg ? 'on' : ''}">${esc(t('pageN', { a: k * PG + 1, b: (k + 1) * PG }))}<small>${n}/${PG}</small></button>`; }).join('')}</div>
      <div class="stgrid">${Array.from({ length: PG }, (_, j) => { const i = pg * PG + j, s = PZ[ch.id + ':' + i] || 0, op = stOpen(c, i), sh = list[i] ? E.decode(list[i]).shape : null; return `<button type="button" class="stb${op ? '' : ' lock'}${s ? ' got' : ''}${nc === c && ni === i && !s ? ' next' : ''}" data-i="${i}" ${op ? '' : 'disabled'} style="--cc:${ch.color}">${sh && op ? `<span class="sth">${shapeSvg(sh, 26)}</span>` : ''}<b>${op ? i + 1 : '🔒'}</b><small>${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></small></button>`; }).join('')}</div>
      <p class="note">${esc(t(pg ? 'morePractice' : 'starNote'))}</p>`;
    document.querySelectorAll('#stTabs button').forEach(b => b.onclick = () => { c = +b.dataset.c; pg = null; show(); });
    document.querySelectorAll('#stPg button').forEach(b => b.onclick = () => { pg = +b.dataset.g; SFX.tap(); show(); });
    document.querySelectorAll('#stBody .stb').forEach(b => b.onclick = () => { if (b.disabled) return; closeDlg(); startStage(c, +b.dataset.i); });
    const on = $('#stTabs .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  };
  show();
}

/* ---------- 変わり種 (2026-12-02): cards like まいにち数独's variant collections; the rule is explained the first time ---------- */
const VBADGE = { muldiv: '×÷', palette: '①②', sameans: '=N', opblank: '?', prime: 'p', big3: '999', holes: '◯', timed: '⏱' };
/* the whole book's progress under a card's title (まいにち数独's collections show 「0 / 1000」 with a bar) */
const ovProg = (n, of) => `<div class="ovp"><span class="bar"><i style="width:${of ? n / of * 100 : 0}%"></i></span><b>${n}<small> / ${of}</small></b></div>`;
/* the card picture: the rule's sample puzzle drawn as a real little board (givens, blanks, signs) on the rule's colour;
   the rule's own mark shows on it (×÷ in colour, the result squares, the blank signs, the tiles under the board) */
const OPSY = { '+': '+', '-': '−', '*': '×', '/': '÷' };
function varArt(id) {
  const ix = VIDX && VIDX[id]; if (!ix) return `<span class="vka0">${shapeSvg(E.SHAPES.ring[0], 64)}</span>`;
  let P; try { P = E.decode(ix.s.c); } catch (e) { return ''; }
  const B = E.build(P.shape), U = 10, opb = ix.s.o ? ix.s.o.split(',').map(x => x.split('.').map(Number)) : [];
  const res = new Set(id === 'sameans' ? B.eqs.map(e => e.nodes[e.nodes.length - 1]) : []);
  const tiles = id === 'palette' && P.tiles ? P.tiles.slice().sort((a, b) => a - b) : null;
  const fs = P.given.some(x => x != null && x >= 100) ? 4.3 : 5.6, W = B.W * U;
  /* zoom in (2026-12-03): the picture shows a 9×5.4-cell window (the card's 5:3) over the busiest part of the board, so the numbers stay readable */
  const CW = 9, CH = CW * 3 / 5, BH = tiles ? CH - 1.7 : CH, cnt = (r0, c0) => B.nodes.reduce((a, [r, c], v) => a + (r >= r0 && r < r0 + BH && c >= c0 && c < c0 + CW ? (P.given[v] != null ? 2 : 1) : 0), 0);
  let r0 = 0, c0 = 0, best = -1;
  for (let r = 0; r <= Math.max(0, B.H - Math.floor(BH)); r++) for (let c = 0; c <= Math.max(0, B.W - CW); c++) { const n = cnt(r, c); if (n > best) { best = n; r0 = r; c0 = c; } }
  const vx = B.W < CW ? (B.W - CW) / 2 * U : c0 * U, vy = B.H < BH ? (B.H - BH) / 2 * U : r0 * U;
  let s = `<svg class="vka" viewBox="${vx} ${vy} ${CW * U} ${CH * U}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`;
  B.eqs.forEach((e, k) => e.cells.forEach(([r, c], j) => {
    if (j % 2 === 0) return;
    const x = c * U + U / 2, y = r * U + U / 2, eq = j === e.cells.length - 2, oi = (j - 1) / 2;
    if (!eq && opb.some(([a, q]) => a === k && q === oi)) s += `<circle class="ob" cx="${x}" cy="${y}" r="${U * .33}"/><text class="obt" x="${x}" y="${y}">?</text>`;
    else s += `<text class="op${!eq && id === 'muldiv' ? ' hl' : ''}" x="${x}" y="${y}">${eq ? '=' : OPSY[P.ops[k][oi]] || ''}</text>`;
  }));
  B.nodes.forEach(([r, c], v) => {
    const x = c * U + U * .07, y = r * U + U * .07, g = P.given[v];
    s += `<rect class="${g != null ? 'gv' : 'bl'}${res.has(v) ? ' rs' : ''}" x="${x}" y="${y}" width="${U * .86}" height="${U * .86}" rx="${U * .2}"/>`;
    if (g != null) s += `<text class="nm" x="${c * U + U / 2}" y="${r * U + U / 2}" font-size="${fs}">${g}</text>`;
  });
  if (tiles) { const k0 = Math.min(1, CW * U * .94 / (tiles.length * U * 1.12)), tw = U * .9 * k0, gap = U * .22 * k0, tw0 = tiles.length * tw + (tiles.length - 1) * gap, x0 = vx + (CW * U - tw0) / 2, y0 = vy + BH * U + U * .45;
    s += `<rect class="tlbg" x="${vx}" y="${y0 - U * .3}" width="${CW * U}" height="${CH * U}"/>`;
    tiles.forEach((n, k) => { const x = x0 + k * (tw + gap); s += `<rect class="tl" x="${x}" y="${y0}" width="${tw}" height="${tw}" rx="${U * .2}"/><text class="tlt" x="${x + tw / 2}" y="${y0 + tw / 2}" font-size="${fs}">${n}</text>`; }); }
  return s + '</svg>';
}
function renderVar() {
  const box = $('#varCard'); if (!box) return;
  const tot = V.LIST.reduce((a, v) => a + varN(v.id), 0), done = V.LIST.reduce((a, v) => a + varDone(v.id), 0), seen = S.vseen || {};
  const vStars = id => { let n = 0; for (let i = 0; i < varN(id); i++) n += PZ['v:' + id + ':' + i] || 0; return n; };
  const allStars = V.LIST.reduce((a, v) => a + vStars(v.id), 0);
  box.innerHTML = `<div class="bkhead"><h2>${TAB_ICO.var}${esc(t('varH'))}</h2><span class="bks">${esc(t('varSub', { k: V.LIST.length, n: tot }))}</span><span class="chip">★ ${allStars}</span></div>${ovProg(done, tot)}
    <div class="vkg">${V.LIST.map(v => { const n = varN(v.id), d = varDone(v.id), sn = vStars(v.id); return `<button type="button" class="vk${d >= n ? ' full' : ''}" data-v="${v.id}" style="--cc:${v.color}"><span class="vkp">${varArt(v.id)}<i class="vbg">${esc(VBADGE[v.id])}</i>${seen[v.id] ? '' : `<em class="vnew">${esc(t('varNew'))}</em>`}</span><span class="tx"><b>${esc(t('vn.' + v.id))}</b><small>${esc(t('vd.' + v.id))}</small><span class="meta"><span>★ ${sn}<small>/${n * 3}</small></span><span>${d}<small>/${n}</small></span></span><span class="bar"><i style="width:${d / n * 100}%"></i></span></span></button>`; }).join('')}</div>`;
  box.querySelectorAll('.vk').forEach(b => b.onclick = () => { SFX.tap(); openVariant(b.dataset.v); });
  if (!VIDX) loadVIdx().then(renderVar).catch(() => {});
}
function varRule(id, then) {
  const v = V.BY[id], smp = VIDX && VIDX[id] ? E.decode(VIDX[id].s.c).shape : E.SHAPES.ring[0];
  dialog(`<div class="dh"><h3>${esc(t('vn.' + id))}</h3></div><div class="db"><div class="vrule" style="--cc:${v.color}"><span class="vth">${shapeSvg(smp, 88)}<i class="vbg">${esc(VBADGE[id])}</i></span><div><b>${esc(t('varRule'))}</b><p class="vd">${esc(t('vd.' + id))}</p><p>${esc(t('vr.' + id))}</p></div></div></div><div class="df"><button class="btn pri" type="button" id="vGo">${esc(t('varGo'))}</button></div>`);
  $('#vGo').onclick = () => { S.vseen = S.vseen || {}; S.vseen[id] = 1; save(); closeDlg(); renderVar(); if (then) then(); };
}
function openVariant(id) { if (!(S.vseen || {})[id]) return varRule(id, () => openVarList(id)); openVarList(id); }
function openVarList(id, page) {
  if (!VL[id]) { loadVar(id).then(() => openVarList(id, page)).catch(() => {}); return; }
  const v = V.BY[id], list = VL[id], N = list.length, PG = 25, np = Math.ceil(N / PG);
  let pg = page; if (pg == null) { let f = 0; while (f < N - 1 && PZ['v:' + id + ':' + f]) f++; pg = Math.floor(f / PG); }
  dialog(`<div class="dh"><h3>${esc(t('varH'))}</h3></div><div class="db" id="vBody"></div><div class="df"><button class="btn" type="button" id="vRule">${esc(t('varRule'))}</button><button class="btn pri" type="button" data-x>${esc(t('close'))}</button></div>`, 'big');
  const show = () => {
    const d = varDone(id);
    $('#vBody').innerHTML = `<div class="chbar banner vban" style="--cc:${v.color}"><span class="vth">${shapeSvg(E.decode(list[0].c).shape, 64)}<i class="vbg">${esc(VBADGE[id])}</i></span><div class="bnr"><div style="flex:1;min-width:0"><b>${esc(t('vn.' + id))}</b><small>${esc(t('vd.' + id))}</small><div class="prog"><i style="width:${d / N * 100}%"></i></div></div><span class="chip">${d}/${N}</span></div></div>
      ${np > 1 ? `<div class="seg sm pgseg" id="vPg">${Array.from({ length: np }, (_, k) => { let n = 0; const b = Math.min(N, (k + 1) * PG); for (let i = k * PG; i < b; i++) if (PZ['v:' + id + ':' + i]) n++; return `<button type="button" data-g="${k}" class="${k === pg ? 'on' : ''}">${esc(t('pageN', { a: k * PG + 1, b }))}<small>${n}/${b - k * PG}</small></button>`; }).join('')}</div>` : ''}
      <div class="stgrid">${Array.from({ length: Math.min(PG, N - pg * PG) }, (_, j) => { const i = pg * PG + j, s = PZ['v:' + id + ':' + i] || 0, op = varOpen(id, i), sh = E.decode(list[i].c).shape; return `<button type="button" class="stb${op ? '' : ' lock'}${s ? ' got' : ''}" data-i="${i}" ${op ? '' : 'disabled'} style="--cc:${v.color}">${op ? `<span class="sth">${shapeSvg(sh, 26)}</span>` : ''}<b>${op ? i + 1 : '🔒'}</b><small>${'★'.repeat(s)}<i>${'★'.repeat(3 - s)}</i></small></button>`; }).join('')}</div>
      <p class="note">${esc(t('starNote'))}</p>`;
    document.querySelectorAll('#vPg button').forEach(b => b.onclick = () => { pg = +b.dataset.g; SFX.tap(); show(); });
    document.querySelectorAll('#vBody .stb').forEach(b => b.onclick = () => { if (b.disabled) return; closeDlg(); startVar(id, +b.dataset.i); });
  };
  $('#vRule').onclick = () => varRule(id, () => openVarList(id, pg));
  show();
}
async function startVar(id, i) {
  if (!varOpen(id, i)) return;
  const list = await loadVar(id); let P = V.decode(list[i], id);
  const sv = S.cur['v:' + id + ':' + i]; if (sv && sv.P && sv.P !== E.encode(P)) delete S.cur['v:' + id + ':' + i];
  play({ key: 'v:' + id + ':' + i, mode: 'var', vid: id, i, P, title: t('varN', { v: t('vn.' + id), n: i + 1 }), sub: t('vd.' + id) });
}

/* ---------- play ---------- */
let G = null, M = null;
// ---------------------------------------------------------------- share (2026-12-07 ユーザー「共有ボタンが欲しい」、すうじループと同じ形)
// shared/sharecard.js: the 1200×630 card (the game's picture, the result, the player) and the sheet; the card goes to the share Worker,
// so the link's preview is this card (…/g/mathcross/<id>, opening this page). Today's puzzle shares a line that gives nothing of the
// answer away: 「さんすうクロス 12/8 ふつう ⏱1:23」 and the link. A row under the result (all the clears), a round button on a solved
// card of today's puzzles at home (its ✓ moves to the other corner).
const SHARE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg>';
let lastClear = null;
function shareRow(R0) { lastClear = R0; const db = document.querySelector('#dlg .db'); if (!window.ShareCard || !db) return; db.insertAdjacentHTML('beforeend', `<div class="cshr">${ShareCard.btn(null, 'btn scbtn', lang)}</div>`); }
function shareResult(R0) {
  if (!window.ShareCard || !R0) return;
  const T = t('title'), time = fmtT(R0.ms), S3 = R0.stars ? '★'.repeat(R0.stars) + '☆'.repeat(3 - R0.stars) : '', st = R0.stars ? ' ' + '★'.repeat(R0.stars) : '', md = d => { const [, m, dd] = String(d).split('-'); return (+m) + '/' + (+dd); };
  let tag, sub, line;
  if (R0.mode === 'daily') { tag = `${t('daily')} · ${md(R0.ds)}`; sub = t('lv.' + R0.lv); line = `${T} ${md(R0.ds)} ${t('lv.' + R0.lv)} ⏱${time}`; }
  else if (R0.mode === 'stage') { const nm = t('stageN', { c: R0.c + 1, n: R0.i + 1 }); tag = t('ch.' + PL.CHAPTERS[R0.c].id); sub = `${nm} · ${S3}`; line = `${T} ${nm} ⏱${time}${st}`; }
  else if (R0.mode === 'var') { const nm = t('varN', { v: t('vn.' + R0.vid), n: R0.i + 1 }); tag = t('vn.' + R0.vid); sub = `${nm} · ${S3}`; line = `${T} ${nm} ⏱${time}${st}`; }
  else if (R0.mode === 'free') { tag = t('free'); sub = DIFF_NAME(R0.diff); line = `${T} ${t('free')} ${DIFF_NAME(R0.diff)} ⏱${time}`; }
  else { tag = t('ta'); sub = t('taDone'); line = `${T} ${t('ta')} ⏱${time}`; }
  let av = ''; try { const ic = M.myIcon(); av = ic.startsWith('m:') ? M.iconFromNum(M.iconNum(ic)) : mascot('normal', 64); } catch (e) {}
  ShareCard.open({ id: 'mathcross', lang, color: '#5b6abf', color2: '#f8f0de', brandColor: '#4553a6', pic: '../images/atlas/mathcross.webp', game: T, tag, head: time, sub, name: playerName() || '', avatar: av,
    text: line, url: location.origin + location.pathname.replace(/index\.html$/, ''), file: 'math-crossword.png', brand: 'CALMDUST COLLECTION', toast: s => toast(s) });
}
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('#dlg .cshr .scbtn'); if (c) { shareResult(lastClear); return; }
  const d = e.target.closest && e.target.closest('#dailyCard .dshr'); if (d) { e.stopPropagation(); const ds = d.dataset.d, r = (S.dl[ds] || {})[d.dataset.lv]; if (r) shareResult({ mode: 'daily', ds, lv: d.dataset.lv, ms: r.t }); }
});
function showView(v, fromPop) { $('#home').hidden = v !== 'home'; $('#play').hidden = v !== 'play'; document.body.classList.toggle('playing', v === 'play'); if (v === 'home') { G && G.stop(); G = null; renderHome(); scrollTo(0, 0); } if (!fromPop) navView(v); }
/* back (2026-12-02 ユーザー「左右スワイプで一つ前のページに戻る仕組みを」): a game pushes one entry over home, so the browser's back, the back
   swipe (phones, PC trackpads) and the back button come home from it, never off the site; ← and home buttons take that entry off again.
   Away from デイリー, one spare entry (pushed on the tap, like まいにち数独) brings the back to デイリー first. Dialogs keep their own entries. */
let playEntry = false, navSkip = 0, navSkipT = 0;
function navView(v) {
  const s = history.state || {};
  try {
    if (v === 'play') {
      if (s.mcScr === 'play') history.replaceState(s, '');
      else if (s.mcDlg && $('#ov').hidden) { if (!playEntry) history.replaceState({ mcScr: 'play' }, ''); }   // a dialog just closed: over home its entry becomes the game's; over a game, its own back lands on the game's
      else history.pushState({ mcScr: 'play' }, '');
      playEntry = true;
    } else if (playEntry) {
      if (s.mcScr === 'play') { playEntry = false; navSkip++; navSkipT = Date.now(); history.back(); }
      else setTimeout(navSync, 200);   // a dialog over the game is closing: its back lands on the game's entry first
    }
  } catch (e) {}
}
function navSync() { if ($('#home').hidden || !$('#ov').hidden) return; const s = history.state; if (s && s.mcScr === 'play') { playEntry = false; navSkip++; navSkipT = Date.now(); history.back(); } }
function tabNav() { if ($('#home').hidden || playEntry) return; const s = history.state || {}, spare = !!s.mcTab, away = homeTab !== 'daily'; try { if (away && !spare && !s.mcDlg) history.pushState({ mcTab: 1 }, ''); else if (!away && spare) { navSkip++; navSkipT = Date.now(); history.back(); } } catch (e) {} }
addEventListener('popstate', e => {   // after the dialogs' own (which stop the event when it closed one)
  if (navSkip && Date.now() - navSkipT > 1500) navSkip = 0;   // (our own back that never came must not eat the user's next one)
  if (navSkip) { navSkip--; return; }
  if (!$('#ov').hidden || tourOn) return;
  const s = e.state || {};
  if (s.mcScr === 'play') { playEntry = true; navSync(); return; }   // forward onto a finished game's entry: off it again
  playEntry = false;
  if (!$('#play').hidden) { showView('home', true); return; }
  if (!s.mcTab && homeTab !== 'daily') goTab('daily');
});
async function startDaily(ds, lv) {
  const P = await dailyPuzzle(ds, lv), go = () => play({ key: `d:${ds}:${lv}`, mode: 'daily', ds, lv, P, title: t('daily') + ' · ' + t('lv.' + lv), sub: dateLabel(ds) + (P.dvar ? ' · ' + t('vn.' + P.dvar) : '') });
  if (P.dvar && !(S.vseen || {})[P.dvar]) return varRule(P.dvar, go);   // a 変わり種 seen for the first time: its rule first
  go();
}
async function startStage(c, i) { if (!stOpen(c, i)) return; let P = await stagePuzzle(c, i);
  // stages v2 (2026-12-02): a stage left half-solved before its puzzle was replaced is finished on the old puzzle (kept in the save)
  { const sv = S.cur[`s:${c}:${i}`]; if (sv && sv.P && sv.P !== E.encode(P)) { try { const O = E.decode(sv.P); if (O.ans.length === sv.cur.length) P = O; } catch (e) {} } } const ch = PL.CHAPTERS[c]; play({ key: `s:${c}:${i}`, mode: 'stage', c, i, P, title: t('stageN', { c: c + 1, n: i + 1 }), sub: t('ch.' + ch.id) + ' · ' + t('target', { t: fmtT(parTime(P)) }) }); }
function genFree(diff, shape, size) {
  const pool = PL.SHAPES[diff], sh = shape && shape !== 'auto' ? shape : size ? null : (Math.random() < .25 ? null : pool[Math.floor(Math.random() * pool.length)]);
  let last = null;
  for (let k = 0; k < 6; k++) { const p = E.generate({ diff, shape: sh || undefined, size: sh ? undefined : size }); if (p && p.meta.ok) return p; if (p && E.chain(E.model(p), p.ops, p.given, { pair: !!E.DIFF[diff].pair }).solved) last = p; }
  if (size && last) return last;   // a small board cannot reach the level's chain targets: keep the size the player chose (still one answer)
  return E.generate({ diff, shape: pool[0] });
}
function startFree(resume) {
  const sv = S.cur.f;
  if (resume !== false && sv && sv.P && !sv.done) return play({ key: 'f', mode: 'free', P: E.decode(sv.P), title: t('free') + ' · ' + DIFF_NAME(E.decode(sv.P).diff), sub: t('freeSub2') });
  toast(t('making'), 900);
  setTimeout(() => { const P = genFree(S.free.diff, S.free.shape, S.free.size); delete S.cur.f; play({ key: 'f', mode: 'free', P, title: t('free') + ' · ' + DIFF_NAME(P.diff), sub: t('freeSub2') }); }, 30);
}
function startTA() {
  const list = ['easy', 'easy', 'normal', 'normal', 'normal'].map((d, k) => E.generate({ diff: d, shape: (k < 2 ? ['ibeam', 'hbar', 'cup', 'zig', 'ring'] : ['ring', 'ibeam', 'zig', 'stairs', 'ladder'])[Math.floor(Math.random() * 5)] }));
  const ta = { list, i: 0, total: 0 };
  playTA(ta);
}
function playTA(ta) { play({ key: 'ta', mode: 'ta', ta, P: ta.list[ta.i], title: t('ta') + ' ' + (ta.i + 1) + '/5', sub: t('taSub'), t0: ta.total }); }

/* the game screen's layout (まいにち数独's layout()): wide screens put the board (a square of --bs) on the left with the bar above it
   and the tools + keypad beside it; small screens stack bar / board / tools / keypad */
/* the play area (2026-12-02 「画面に占めるゲーム画面の大きさ」): on PC the stage bar, the board and the tools / keypad panel are one
   block sized from both the window's width and height. gameLayout() finds the room (LAY.aw × LAY.ah for the board, --sw for the
   panel); the Game's fitBoard() then sizes the board's cells from that room (min of the width and height fits) with a cap that
   is lifted (2026-12-02: small boards grow too; the digits, signs and borders are in proportion to the cell), and writes the board's real size to --bw / --bh:
   the bar spans the board's width right above it, the panel is exactly as tall as the board and its keys grow with it. */
const LAY = { aw: 0, ah: 0, cap: 88 };
function gameLayout() {
  const vw = innerWidth, vh = innerHeight, hh = ($('.top') && $('.top').offsetHeight) || 58;
  const kb = matchMedia('(hover:hover)').matches ? 52 : 0;
  let ah = vh - hh - 32 - 46 - 12 - kb, sw = Math.round(Math.max(300, Math.min(420, ah * .46))), aw = vw - 40 - sw - 28;
  const compact = vw < 760 || Math.min(ah, aw) < 380;
  // a tall PC window (taller than ~wide): the panel goes under the board across its width (two rows of keys), not beside it
  const tall = !compact && vh > vw * .9, sh = Math.round(Math.max(210, Math.min(300, vh * .16)));
  if (tall) { ah = vh - hh - 32 - 46 - 12 - 14 - sh - kb; aw = vw - 40; }
  const was = document.body.classList.contains('compact'), wasT = document.body.classList.contains('tallpc'); document.body.classList.toggle('compact', compact); document.body.classList.toggle('tallpc', tall);
  const r = document.documentElement.style;
  LAY.aw = aw; LAY.ah = ah; LAY.cap = 400;   // (2026-12-02 ユーザー「PCの小さい盤は大きく」: no practical cap — a small board grows until the room is full; the type, lines and keys grow with it)
  if (compact) { r.removeProperty('--bs'); r.removeProperty('--bw'); r.removeProperty('--bh'); r.removeProperty('--sw'); r.removeProperty('--sh'); }
  else { r.setProperty('--bs', Math.max(360, Math.floor(Math.min(ah, aw, 760))) + 'px'); r.setProperty('--sw', sw + 'px'); r.setProperty('--sh', sh + 'px'); }
  r.setProperty('--hh', hh + 'px');
  return was !== compact || wasT !== tall;
}
function play(o) {
  if (G) G.stop();
  G = new Game(o); showView('play'); G.start();
}
function Game(o) {
  const P = o.P, self = this, B = E.model(P);
  const blanks = []; for (let v = 0; v < P.given.length; v++) if (P.given[v] == null) blanks.push(v);
  const sv = o.mode !== 'ta' && S.cur[o.key] && S.cur[o.key].P === E.encode(P) ? S.cur[o.key] : null;
  let cur = sv ? sv.cur.slice() : P.given.map(() => null);
  let memo = sv && sv.memo ? sv.memo.map(a => a ? new Set(a) : null) : P.given.map(() => null);
  let el = sv ? sv.t : 0, hints = sv ? sv.h : 0, done = !!(sv && sv.done), paused = false, last = 0, tick = 0, sel = null, armed = null, memoOn = false, hintAt = null;
  let mist = sv ? sv.mi || 0 : 0, buf = null, checkOn = 0;   // buf: the number being typed into a cell { v, s }
  const undo = [], redo = [];
  const LEN = v => String(P.ans[v]).length;
  // 変わり種 (2026-12-02): the tile tray is the rule in 「タイルぴったり」; blank operators (opc: 'k:t' → op) in 「記号もあな」
  const tileMode = () => P.rule === 'palette' || S.set.input === 'tile';
  let opc = sv && sv.opc ? Object.assign({}, sv.opc) : {}, opSel = null;
  const ES = () => P.opb ? V.eqState(P, cur, opc) : E.eqState(P, cur);
  const opAns = key => { const [k, t2] = key.split(':').map(Number); return P.ops[k][t2]; };
  const opsLeft = () => P.opb ? P.opb.filter(([k, t2]) => !opc[k + ':' + t2]).length : 0;
  const slotsOn = () => !tileMode() && S.set.slots !== false;
  const brd = $('#board'); const BD = Board(brd, P);
  $('#pTitle').textContent = o.title; $('#pSub').textContent = o.sub || '';
  // ---- drawing
  function fitBoard() {
    if (!document.body.classList.contains('compact')) {   // PC: the board decides the play area's size (see gameLayout)
      brd.style.minWidth = brd.style.minHeight = ''; BD.fit(LAY.aw, LAY.ah, LAY.cap); const rs = document.documentElement.style;
      // a small board stops at the cell cap; its sheet of paper still fills most of the room (cells centred on it)
      const th = Math.min(LAY.ah, Math.max(brd.offsetHeight, Math.round(LAY.ah * .8))), tw = Math.min(LAY.aw, Math.max(brd.offsetWidth, Math.round(th * .92)));
      brd.style.minHeight = th + 'px'; brd.style.minWidth = tw + 'px';
      rs.setProperty('--bw', brd.offsetWidth + 'px'); rs.setProperty('--bh', brd.offsetHeight + 'px'); return;
    }
    brd.style.minWidth = brd.style.minHeight = ''; const w = $('#bwrap'), r = w.getBoundingClientRect(); BD.fit(Math.max(120, r.width - 4), Math.max(120, r.height - 4));
  }
  function draw() {
    const es = ES(), hlEq = new Set(sel != null ? B.eqOf[sel] : []);
    const sv_ = sel != null ? (cur[sel] != null ? cur[sel] : null) : null, slots = slotsOn();
    B.nodes.forEach((_, v) => { const d = BD.nodeEl[v], x = P.given[v] != null ? P.given[v] : cur[v]; d.classList.toggle('same', S.set.same !== false && sv_ != null && x === sv_ && v !== sel); });
    blanks.forEach(v => {
      const d = BD.nodeEl[v], typing = buf && buf.v === v, x = typing ? null : cur[v];
      d.classList.toggle('sel', v === sel); d.classList.toggle('typing', !!typing);
      d.classList.toggle('bad', (S.set.mist || checkOn) && x != null && x !== P.ans[v]);
      d.classList.remove('v3', 'v4'); const w = typing ? Math.max(buf.s.length, slots ? LEN(v) : 1) : x != null ? String(x).length : slots ? LEN(v) : 1; if (w >= 3) d.classList.add(w >= 4 ? 'v4' : 'v3');
      if (typing) d.innerHTML = `<span class="typ">${buf.s.split('').map(c => `<span class="dg">${glyph(c, 'pen')}</span>`).join('')}${slots ? Array.from({ length: Math.max(0, LEN(v) - buf.s.length) }, (_, i) => `<i class="slot${i ? '' : ' cur'}"></i>`).join('') : '<i class="caret"></i>'}</span>`;
      else if (x != null) d.innerHTML = glyph(x, 'pen');
      else if (memo[v] && memo[v].size) d.innerHTML = `<span class="mm">${[...memo[v]].sort((a, b) => a - b).slice(0, 4).map(m => `<span>${m}</span>`).join('')}</span>`;
      else d.innerHTML = slots ? `<span class="slots">${Array.from({ length: LEN(v) }, () => '<i class="slot"></i>').join('')}</span>` : '';
    });
    if (BD.opEl) Object.keys(BD.opEl).forEach(key => { const d = BD.opEl[key], x = opc[key]; d.innerHTML = x ? glyph(x, 'opg pen') : '<span class="opq">?</span>'; d.classList.toggle('sel', key === opSel); d.classList.toggle('bad', !!((S.set.mist || checkOn) && x && x !== opAns(key))); });
    $('#pMistN').textContent = mist; $('#pMist').classList.toggle('z', !mist);
    Object.values(BD.cellAt).forEach(c => c.classList.remove('hl', 'ok', 'ng', 'hintc'));
    B.eqs.forEach((e, k) => BD.eqCells[k].forEach(key => { const c = BD.cellAt[key]; if (hlEq.has(k)) c.classList.add('hl'); if (c.classList.contains('op') && S.set.eqok) { if (es[k] === true) c.classList.add('ok'); else if (es[k] === false) c.classList.add('ng'); } }));
    if (hintAt) { hintAt.eqs.forEach(k => BD.eqCells[k].forEach(key => BD.cellAt[key].classList.add('hintc'))); }
    const left = blanks.filter(v => cur[v] == null).length + opsLeft();
    $('#pLeft').textContent = t('left', { n: left });
    drawPad();
    $('#tMemo').classList.toggle('on', memoOn); $('#memoBadge').textContent = memoOn ? 'ON' : 'OFF';
    $('#tCheck').classList.toggle('on', !!checkOn);
    if (typeof keepVisible === 'function') requestAnimationFrame(keepVisible);
  }
  function tileCounts() { const m = new Map(); P.tiles.forEach(x => m.set(x, (m.get(x) || 0) + 1)); blanks.forEach(v => { if (cur[v] != null && m.has(cur[v])) m.set(cur[v], m.get(cur[v]) - 1); }); return m; }
  function drawPad() {
    const pad = $('#pad');
    if (tileMode()) {
      const m = tileCounts(), vals = [...m.keys()].sort((a, b) => a - b), n = vals.length;
      pad.className = 'pad tiles' + (memoOn ? ' memo' : ''); pad.style.setProperty('--tc', Math.min(7, Math.max(5, Math.ceil(n / 3))));
      pad.innerHTML = vals.map(x => { const c = m.get(x), tot = P.tiles.filter(y => y === x).length; return `<button type="button" class="tile${c <= 0 && !memoOn ? ' used' : ''}${armed === x ? ' armed' : ''}" data-x="${x}" aria-label="${x}">${glyph(x, 'ink')}${tot > 1 ? `<span class="n">×${Math.max(0, c)}</span>` : ''}</button>`; }).join('');
    } else {
      // v7 keypad (like まいにち数独's number row, but 0-9 and two rows for multi-digit answers): 1-5 ⌫ / 6-9 0 →.
      // With the digit guide on, a cell takes exactly as many digits as its answer has and moves on by itself.
      pad.className = 'pad keys' + (memoOn ? ' memo' : '') + (slotsOn() ? ' slots' : ''); pad.style.removeProperty('--tc');
      // PC (beside the board, like まいにち数独's 3×3): 1 2 3 / 4 5 6 / 7 8 9 / ⌫ 0 →; phones (under the board): 1 2 3 4 5 ⌫ / 6 7 8 9 0 →
      const key = k => `<button type="button" class="tile k key" data-k="${k}" aria-label="${k}"><span class="n">${k}</span></button>`;
      const bs = `<button type="button" class="tile k key fn" data-k="bs" aria-label="${esc(t('erase'))}">${SVG.back}</button>`, nx = `<button type="button" class="tile k key fn" data-k="nx" aria-label="${esc(t('nextCell'))}">${lang === 'ar' ? SVG.l : SVG.next}</button>`;
      pad.innerHTML = document.body.classList.contains('compact') ? [1, 2, 3, 4, 5].map(key).join('') + bs + [6, 7, 8, 9, 0].map(key).join('') + nx : [1, 2, 3, 4, 5, 6, 7, 8, 9].map(key).join('') + bs + key(0) + nx;
    }
  }
  // ---- state
  const store = () => { if (o.mode === 'ta') return; S.cur[o.key] = { P: E.encode(P), cur, memo: memo.map(s => s && s.size ? [...s] : null), t: el, h: hints, mi: mist, done, sl: sel, opc: P.opb ? opc : undefined }; save(); };
  const snap = () => ({ cur: cur.slice(), memo: memo.map(s => s ? new Set(s) : null), opc: Object.assign({}, opc) });
  const push = () => { undo.push(snap()); if (undo.length > 500) undo.shift(); redo.length = 0; };
  function nextBlank(from) {
    // first an empty cell of the equations through this one, then the next empty in reading order
    if (from != null) for (const k of B.eqOf[from]) for (const v of B.eqs[k].nodes) if (P.given[v] == null && cur[v] == null && v !== from) return v;
    const order = blanks.slice().sort((a, b) => B.nodes[a][0] - B.nodes[b][0] || B.nodes[a][1] - B.nodes[b][1]);
    const k0 = from != null ? order.indexOf(from) : -1;
    for (let k = 1; k <= order.length; k++) { const v = order[(k0 + k + order.length) % order.length]; if (cur[v] == null) return v; }
    return null;
  }
  function put(v, x, opts) {
    if (done || paused || v == null || P.given[v] != null) return;
    hintAt = null;
    if (memoOn && !(opts && opts.real)) { if (x == null) return; push(); memo[v] = memo[v] || new Set(); memo[v].has(x) ? memo[v].delete(x) : memo[v].add(x); SFX.tap(); store(); draw(); return; }
    push(); const before = ES();
    cur[v] = x; if (x != null) memo[v] = null; checkOn = 0;
    if (x != null && x !== P.ans[v] && !(opts && opts.partial)) { mist++; if (S.set.mist) { SFX.no(); buzz([10, 30, 10]); } }
    // clear the memo of the same number around (only from the equations of this cell)
    const after = ES();
    const fresh = after.map((st, k) => st === true && before[k] !== true ? k : -1).filter(k => k >= 0);
    const fromEl = opts && opts.from;
    store(); draw();
    if (x != null) {
      const land = () => { const c = BD.nodeEl[v]; c.classList.remove('incoming', 'pop'); void c.offsetWidth; c.classList.add('pop'); SFX.land(); buzz(8); if (fresh.length) eqChain(fresh); };
      if (fromEl && !LITE) fly(fromEl, BD.nodeEl[v], x, land); else land();
    }
    checkDone();
  }
  function checkDone() {
    if (blanks.some(v => cur[v] == null) || opsLeft()) { msg(''); return; }
    const es = ES();
    if (es.every(s => s === true)) { if (P.rule && V.ruleOk(P, cur) === false) { msg(t('ruleNg'), true); SFX.no(); return; } finish(); }
    else { msg(t('notYet'), true); SFX.no(); }
  }
  function msg(s, warn) { const m = $('#pMsg'); m.textContent = s || ''; m.classList.toggle('warn', !!warn); if (!s) hintCard(''); }
  function hintCard(s, sub) { const c = $('#hintCard'); if (!c) return; if (!s) { c.classList.remove('on'); return; } c.innerHTML = `${mascot('think', 52)}<p>${esc(s)}${sub ? `<small>${esc(sub)}</small>` : ''}</p><button type="button" class="x" aria-label="${esc(t('close'))}">×</button>`; c.classList.add('on'); c.querySelector('.x').onclick = () => c.classList.remove('on'); }
  // ---- effects: a tile lifted from the tray and set down in its cell; equations coming true in a chain
  let combo = 0, comboT = 0;
  function fly(fromEl, toEl, x, done_) {
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'flytile'; f.innerHTML = glyph(x, 'ink'); toEl.classList.add('incoming');
    Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', fontSize: getComputedStyle(fromEl).fontSize });
    document.body.appendChild(f);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), sc = Math.max(.55, Math.min(1.2, b.width / a.width));
    const an = f.animate([
      { transform: 'translate(0,0) scale(1)', boxShadow: '0 3px 0 #d8c7a2' },
      { transform: `translate(${dx * .5}px,${dy * .5 - 46}px) scale(1.18) rotate(-4deg)`, boxShadow: '0 18px 26px -10px rgba(40,30,10,.45)', offset: .55 },
      { transform: `translate(${dx}px,${dy}px) scale(${sc})`, boxShadow: '0 1px 0 rgba(0,0,0,.1)', opacity: .9 }], { duration: 270, easing: 'cubic-bezier(.3,.7,.3,1)' });
    an.onfinish = () => { f.remove(); done_(); };
  }
  function eqChain(ks) {
    const now = performance.now(); combo = now - comboT < 6000 ? combo + 1 : 0; comboT = now;
    ks.forEach((k, j) => setTimeout(() => {
      SFX.eqc(combo + j); buzz(14);
      const keys = BD.eqCells[k], cells = keys.map(key => BD.cellAt[key]);
      cells.forEach((c, i) => { c.style.setProperty('--i', i); c.classList.remove('eqfx'); void c.offsetWidth; c.classList.add('eqfx'); setTimeout(() => c.classList.remove('eqfx'), 900 + i * 60); });
      // an ink underline drawn along the equation (the board's own layer, so it zooms with it)
      const f0 = cells[0], f1 = cells[cells.length - 1], L = $('#fxl'), hz = B.eqs[k].dir === 'h', u = document.createElement('i');
      u.className = 'inkline ' + (hz ? 'h' : 'v');
      if (hz) Object.assign(u.style, { left: f0.offsetLeft + 'px', top: (f0.offsetTop + f0.offsetHeight - 3) + 'px', width: (f1.offsetLeft + f1.offsetWidth - f0.offsetLeft) + 'px' });
      else Object.assign(u.style, { top: f0.offsetTop + 'px', left: (f0.offsetLeft + f0.offsetWidth - 3) + 'px', height: (f1.offsetTop + f1.offsetHeight - f0.offsetTop) + 'px' });
      L.appendChild(u); setTimeout(() => u.remove(), 1500);
      if (!LITE) { const eqc = cells[cells.length - 2]; for (let n = 0; n < 5; n++) { const sp = document.createElement('i'); sp.className = 'spark'; sp.textContent = ['✦', '+', '✓', '✦', '·'][n]; Object.assign(sp.style, { left: (eqc.offsetLeft + eqc.offsetWidth / 2) + 'px', top: (eqc.offsetTop + eqc.offsetHeight / 2) + 'px', '--dx': (Math.cos(n * 1.26 + k) * 34) + 'px', '--dy': (Math.sin(n * 1.26 + k) * 34 - 10) + 'px' }); L.appendChild(sp); setTimeout(() => sp.remove(), 900); } }
    }, j * 180));
  }
  // ---- zoom: two fingers (pinch / move), double tap to reset; the wheel and the ＋ − buttons on PC
  const Z = { s: 1, x: 0, y: 0 }, cam = $('#bcam'), wrap = $('#bwrap'), ptr = new Map();
  let pinch = null, pan = null, swallowUntil = 0, lastTap = null, fastTap = null;
  function zApply(anim) {
    const W = wrap.clientWidth, H = wrap.clientHeight, bw = cam.offsetWidth, bh = cam.offsetHeight, ox = (W - bw) / 2, oy = (H - bh) / 2;
    if (Z.s <= 1.001) { Z.s = 1; Z.x = 0; Z.y = 0; }
    else {
      Z.x = bw * Z.s <= W ? (bw - bw * Z.s) / 2 : Math.min(-ox, Math.max(W - ox - bw * Z.s, Z.x));
      Z.y = bh * Z.s <= H ? (bh - bh * Z.s) / 2 : Math.min(-oy, Math.max(H - oy - bh * Z.s, Z.y));
    }
    cam.style.transition = anim ? 'transform .26s cubic-bezier(.3,.7,.3,1)' : 'none';
    cam.style.transform = Z.s === 1 ? '' : `translate(${Z.x}px,${Z.y}px) scale(${Z.s})`;
    wrap.classList.toggle('zoomed', Z.s > 1);
  }
  function zoomAt(s, cx, cy, anim) {   // cx, cy: screen point that stays put
    const r = cam.getBoundingClientRect(), base = { x: r.left - Z.x, y: r.top - Z.y };
    const px = (cx - base.x - Z.x) / Z.s, py = (cy - base.y - Z.y) / Z.s;
    Z.s = Math.max(1, Math.min(3.2, s)); Z.x = cx - base.x - px * Z.s; Z.y = cy - base.y - py * Z.s; zApply(anim);
  }
  function zReset() { Z.s = 1; zApply(true); }
  function keepVisible() {   // the cell being filled stays clear of the tray (and the screen edge) while zoomed
    if (Z.s <= 1 || sel == null) return;
    const c = BD.nodeEl[sel].getBoundingClientRect(), w = wrap.getBoundingClientRect(), m = 14;
    let dx = 0, dy = 0;
    if (c.left < w.left + m) dx = w.left + m - c.left; else if (c.right > w.right - m) dx = w.right - m - c.right;
    if (c.top < w.top + m) dy = w.top + m - c.top; else if (c.bottom > w.bottom - m) dy = w.bottom - m - c.bottom;
    if (dx || dy) { Z.x += dx; Z.y += dy; zApply(true); }
  }
  const pd = e => { if (e.pointerType === 'mouse') return; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: Z.s, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; pan = null; swallowUntil = performance.now() + 400; }
    else if (ptr.size === 1 && Z.s > 1) pan = { x: e.clientX, y: e.clientY, zx: Z.x, zy: Z.y, moved: false }; };
  const pm = e => { const p = ptr.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
    if (pinch && ptr.size >= 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoomAt(pinch.s0 * d / pinch.d0, pinch.mx, pinch.my, false); Z.x += mx - pinch.mx; Z.y += my - pinch.my; pinch.mx = mx; pinch.my = my; pinch.s0 = Z.s; pinch.d0 = d; zApply(false); swallowUntil = performance.now() + 400; }
    else if (pan) { const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (!pan.moved && Math.hypot(dx, dy) < 9) return; pan.moved = true; Z.x = pan.zx + dx; Z.y = pan.zy + dy; zApply(false); swallowUntil = performance.now() + 300; } };
  const pu = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null;
    if (!p) return; const still = Math.hypot(p.x - p.x0, p.y - p.y0) < 10 && performance.now() - p.t < 300 && !(pan && pan.moved);
    if (ptr.size === 0) pan = null;
    // 2026-12-07 ユーザー「箱をタップしてもすぐ切り替わらない」：指が離れた瞬間にマスを選ぶ（click を待たない。動かした・2本指・拡大の移動は除く）。
    // あとから来る click は fastTap で1回だけ読み捨てる。マウスは pd で数えないので従来どおり click で選ぶ。
    if (still && ptr.size === 0 && !done && !paused && performance.now() >= swallowUntil) { const el2 = document.elementFromPoint(p.x, p.y); if (el2 && brd.contains(el2) && el2.closest('.c.num.bl, .c.op.opbl')) { fastTap = { t: performance.now(), el: el2.closest('.c') }; onBoard({ target: el2 }); } }
    if (still) { const now = performance.now(); if (lastTap && now - lastTap.t < 380 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 28 && Z.s > 1) { zReset(); swallowUntil = now + 300; lastTap = null; } else lastTap = { t: now, x: p.x, y: p.y }; } };
  const wh = e => { e.preventDefault(); zoomAt(Z.s * Math.exp(-e.deltaY * .0016), e.clientX, e.clientY, false); };
  const swallow = e => { if (performance.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } };
  const gs = e => e.preventDefault();
  function zBtn(f) { const r = wrap.getBoundingClientRect(); zoomAt(Z.s * f, r.left + r.width / 2, r.top + r.height / 2, true); }

  // ---- input
  function onCell(v) {
    if (done || paused) return;
    if (P.given[v] != null) return;
    if (armed != null && tileMode()) { const x = armed; if (!memoOn) armed = null; sel = v; put(v, x); if (!memoOn && cur[v] != null) { sel = nextBlank(v); } draw(); return; }
    if (buf && buf.v !== v) commitBuf();
    sel = v; hintAt = hintAt && hintAt.v === v ? hintAt : null; if (!hintAt) hintCard(''); SFX.tap(); draw();   // (tapping the selected cell keeps it: a tile pressed next always lands)
  }
  function onTile(x, el) {
    if (done || paused) return;
    if (sel == null) { armed = armed === x ? null : x; SFX.lift(); draw(); return; }
    const v = sel; put(v, x, el && !memoOn ? { from: el } : undefined);
    if (!memoOn && cur[v] === x) { const n = nextBlank(v); sel = n; draw(); }
  }
  // ---- typing numbers (v7). With the digit guide: the cell shows one slot per digit of its answer; the last digit commits and
  // the cursor moves to the next empty cell (no extra key). Without it: digits build the number live, → / Enter / Tab moves on.
  function commitBuf() {   // a half-typed number (guide off, or a cell left early) is kept as it stands
    if (!buf) return; const b = buf; buf = null;
    if (b.s === '' || slotsOn()) return;   // with the guide, a half-typed number is dropped (it was never a guess)
    if (memoOn) { const x = +b.s; push(); memo[b.v] = memo[b.v] || new Set(); memo[b.v].has(x) ? memo[b.v].delete(x) : memo[b.v].add(x); store(); return; }
    if (cur[b.v] !== +b.s) put(b.v, +b.s, { real: true });
  }
  function typeDigit(d) {
    if (sel == null) { sel = nextBlank(null); if (sel == null) return; }
    const v = sel, slots = slotsOn(), n = LEN(v);
    if (!buf || buf.v !== v) buf = { v, s: '' };
    if (buf.s === '' && d === '0' && slots && n > 1) { nudge(v); return; }       // a number does not start with 0
    if (!slots && buf.s === '0') buf.s = '';
    buf.s += d; SFX.tap(); buzz(4);
    if (slots) {
      if (buf.s.length < n) { draw(); return; }
      const x = +buf.s; buf = null;
      if (memoOn) { push(); memo[v] = memo[v] || new Set(); memo[v].has(x) ? memo[v].delete(x) : memo[v].add(x); store(); draw(); return; }
      put(v, x, { real: true });
      if (!done && cur[v] === x) { sel = nextBlank(v); draw(); }
      return;
    }
    if (buf.s.length > 4) buf.s = d;
    if (memoOn) { draw(); return; }
    put(v, +buf.s, { real: true, partial: true }); buf = { v, s: buf.s };
    if (+buf.s !== P.ans[v] && buf.s.length >= n) { mist++; if (S.set.mist) { SFX.no(); buzz([10, 30, 10]); } }
    draw();
  }
  function nudge(v) { const c = BD.nodeEl[v]; c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); SFX.no(); }
  function backspace() {
    if (sel == null) return; const v = sel;
    if (buf && buf.v === v && buf.s) { buf.s = buf.s.slice(0, -1); SFX.tap(); if (!slotsOn() && !memoOn) { put(v, buf.s ? +buf.s : null, { real: true, partial: true }); buf = buf.s ? { v, s: buf.s } : null; } if (buf && !buf.s) buf = null; draw(); return; }
    if (cur[v] != null) { if (slotsOn()) put(v, null, { real: true }); else { const s2 = String(cur[v]).slice(0, -1); put(v, s2 ? +s2 : null, { real: true, partial: true }); buf = s2 ? { v, s: s2 } : null; draw(); } return; }
    if (memo[v] && memo[v].size) { push(); memo[v] = null; store(); draw(); }
  }
  function moveTo(v) { if (v == null) return; commitBuf(); sel = v; SFX.tap(); draw(); }
  function onKey(k) {
    if (done || paused) return;
    if (k === 'nx') { moveTo(nextBlank(sel)); return; }
    if (k === 'pv') { moveTo(prevBlank(sel)); return; }
    if (k === 'bs') { backspace(); return; }
    typeDigit(String(k));
  }
  function prevBlank(from) {
    const order = blanks.slice().sort((a, b) => B.nodes[a][0] - B.nodes[b][0] || B.nodes[a][1] - B.nodes[b][1]);
    const k0 = from != null ? order.indexOf(from) : 0;
    for (let k = 1; k <= order.length; k++) { const v = order[(k0 - k + order.length * 2) % order.length]; if (cur[v] == null) return v; }
    return null;
  }
  function doRedo() { if (done || !redo.length) return; undo.push(snap()); const u = redo.pop(); cur = u.cur; memo = u.memo; if (u.opc) opc = u.opc; buf = null; hintAt = null; SFX.tap(); store(); draw(); }
  function check() { if (done || paused) return; const bad = blanks.filter(v => cur[v] != null && cur[v] !== P.ans[v]); checkOn = 1; SFX.tap(); draw(); msg(bad.length ? t('checkBad', { n: bad.length }) : t('checkOk'), !!bad.length); if (bad.length) bad.forEach(v => nudge(v)); }
  function erase() { if (sel == null || done) return; buf = null; if (cur[sel] != null) put(sel, null, { real: true }); else if (memo[sel] && memo[sel].size) { push(); memo[sel] = null; store(); draw(); } }
  function doUndo() { if (done || !undo.length) return; redo.push(snap()); const u = undo.pop(); buf = null; cur = u.cur; memo = u.memo; if (u.opc) opc = u.opc; hintAt = null; SFX.tap(); store(); draw(); msg(''); }
  function hint() {
    if (done || paused) return;
    buf = null;
    if (P.vid && V.BY[P.vid].noHint) return;
    if (P.opb) { const wrongOp = P.opb.map(([k, t2]) => k + ':' + t2).find(key => !opc[key] || opc[key] !== opAns(key)); if (wrongOp && blanks.every(v => cur[v] != null) || wrongOp && opc[wrongOp]) { push(); opc[wrongOp] = opAns(wrongOp); hints++; opSel = wrongOp; msg(t('hintOp', { x: OPS[opAns(wrongOp)] })); store(); draw(); checkDone(); return; } }
    const h = P.rule ? V.hint(P, cur, sel) : E.hint(P, blanks.reduce((a, v) => (a[v] = cur[v], a), P.given.map(() => null)));
    if (!h) { if (P.opb) { const key = P.opb.map(([k, t2]) => k + ':' + t2).find(x => opc[x] !== opAns(x)); if (key) { push(); opc[key] = opAns(key); hints++; msg(t('hintOp', { x: OPS[opAns(key)] })); store(); draw(); checkDone(); } } return; }
    if (h.rule) { hints++; sel = h.v; const keep = memoOn; memoOn = false; put(h.v, h.x, { real: true }); memoOn = keep; msg(t('hintRule', { x: h.x })); sel = nextBlank(h.v); store(); draw(); return; }
    hints++;
    if (h.wrong != null) { sel = h.wrong; hintAt = null; msg(t('hintWrong')); }
    else if (hintAt && hintAt.v === h.v) { sel = h.v; const keep = memoOn; memoOn = false; put(h.v, h.x, { real: true }); memoOn = keep; hintAt = null; msg(t('hintFill', { x: h.x })); sel = nextBlank(h.v); }
    else { hintAt = h; sel = h.v; const s2 = h.pair ? t('hintPair') : h.depth > 1 ? t('hint2', { n: h.eqs.length }) : t('hint1'); $('#pMsg').textContent = ''; hintCard(s2, t('hintAgain')); }
    store(); draw();
  }
  // ---- clock
  function loop() {
    const now = performance.now();
    if (!paused && !done && !document.hidden && last) el += now - last;
    last = now;
    $('#pTime').textContent = fmtT(P.limit ? Math.max(0, P.limit - el) : (o.t0 || 0) + el);
    if (P.limit && !done && el >= P.limit) { timeUp(); return; }
    if (!done) tick = setTimeout(loop, 250);
  }
  // 「時間との勝負」: the clock counts down; at 0 the round ends (try again or back to the list)
  function timeUp() {
    done = true; sel = null; clearTimeout(tick); delete S.cur[o.key]; save(); draw(); SFX.no(); buzz([20, 40, 20]);
    dialog(`<div class="dh"><h3>${esc(t('timeUp'))}</h3></div><div class="db"><div class="res">${mascot('think', 96)}<div class="big">0:00</div><p>${esc(t('timeUpD'))}</p></div></div><div class="df"><button class="btn" type="button" id="rList">${esc(t('toList'))}</button><button class="btn pri" type="button" id="rAgain">${esc(t('retry'))}</button></div>`);
    $('#rList').onclick = () => { closeDlg(); showView('home'); openVarList(o.vid); };
    $('#rAgain').onclick = () => { closeDlg(); startVar(o.vid, o.i); };
  }
  function setPause(p) { if (done) return; paused = p; $('#pauseCv').hidden = !p; last = performance.now(); store(); }
  // ---- finish
  function finish() {
    done = true; sel = null; hintAt = null; draw(); msg(''); clearTimeout(tick); $('#pTime').textContent = fmtT((o.t0 || 0) + el);
    store();
    blanks.concat().forEach((v, k) => BD.nodeEl[v].style.setProperty('--k', k));
    B.nodes.forEach((_, v) => BD.nodeEl[v].style.setProperty('--k', v % 12));
    if (o.mode !== 'ta') delete S.cur[o.key];
    if (Z.s > 1) zReset();
    if (o.mode === 'ta' && o.ta.i + 1 < o.ta.list.length) { brd.classList.add('solved'); setTimeout(() => result(), 650); return; }
    clearShow(() => result());
  }
  // the clear: every number bounces in a wave, the board leans in like a camera push, a red-pencil hanamaru is drawn round it,
  // then the "well done" stamp lands; the result card follows
  // the clear (v8): the board settles — the numbers bounce once in a wave and the sheet gets a soft gold edge (nothing is drawn over
  // the numbers), a chime and confetti; then the result card, with the 「よくできました」 stamp on the card
  function clearShow(next) {
    brd.classList.add('solved', 'glow'); buzz([12, 40, 12]); SFX.clear();
    if (!LITE) brd.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.02)', offset: .4 }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.3,.7,.3,1)' });
    setTimeout(() => confetti(80), 250);
    setTimeout(next, 1150);
  }
  let coins0 = 0;
  function result() {
    coins0 = M.wallet().pts;
    const T = Math.round(el), tr = T + hints * 30000;
    if (o.mode === 'daily') {
      const r = S.dl[o.ds] = S.dl[o.ds] || {}; const first = !r[o.lv], isToday = o.ds === today();
      let gain = null;
      if (first) { r[o.lv] = { t: T, h: hints, m: mist, late: !isToday, hr: new Date().getHours() }; if (isToday) dailyStreak(o.ds); gain = M.dailyScore(o.lv, r[o.lv], scoreRef(P), M.streakInfo().cur); r[o.lv].sc = gain.total; save(); M.addScore(gain.total); }
      else if (T < r[o.lv].t) { r[o.lv].t = T; save(); }
      M.recordSolve({ mode: 'daily', diff: LV[o.lv], t: T, h: hints, m: mist });
      const nm = playerName();
      const html = `<div class="dh"><h3>${esc(t('clear'))}</h3>${M.coinPill(true)}</div><div class="db"><div class="res">${mascot('cheer', 96)}${medal(MED[o.lv], true).replace('class="md"', 'class="md" style="width:64px;height:64px"')}<div class="big">${esc(fmtT(T))}</div><p>${esc(t('lv.' + o.lv))} · ${esc(dateLabel(o.ds))}</p><p>${esc(t('hintsUsed', { n: hints }))} · ${esc(t('mistakes'))} ${mist}</p>${gainHtml(gain)}${isToday ? `<p>🔥 ${esc(t('streak', { n: M.streakInfo().cur }))}</p>` : `<p class="note">${esc(t('pastNote'))}</p>`}</div><div id="rkMine"></div></div><div class="df"><button class="btn" type="button" id="rHome">${esc(t('toHome'))}</button><button class="btn pri" type="button" id="rRank">${esc(t('ranking'))}</button></div>`;
      dialog(html, '', null); shareRow({ mode: 'daily', ds: o.ds, lv: o.lv, ms: T });
      $('#rHome').onclick = () => { closeDlg(); showView('home'); };
      $('#rRank').onclick = () => { closeDlg(); openRank(o.ds, o.lv); };
      if (isToday && first && ON && ON.available) {
        const send = async name => {
          const box = $('#rkMine'); if (box) box.innerHTML = `<p class="note">${esc(t('sending'))}</p>`;
          const s = await ON.submitDaily(o.ds, o.lv, { n: name, i: M.iconNum(M.myIcon()), t: tr, h: hints });
          const m = s.off ? s : await ON.myDaily(o.ds, o.lv);
          const b2 = $('#rkMine'); if (!b2) return;
          b2.innerHTML = m.off || !m.me ? `<p class="note" style="text-align:center">${esc(t('rkOff'))}</p>` : `<p class="note" style="text-align:center;font-size:16px;font-weight:800;color:var(--ink)">${esc(t('myRank', { n: m.rank }))}</p>`;
        };
        if (nm) send(nm);
        else { $('#rkMine').innerHTML = `<p class="note">${esc(t('askName'))}</p><div class="namein"><input id="rkName" maxlength="12" placeholder="${esc(t('namePh'))}"><button class="btn pri" type="button" id="rkSend">${esc(t('ok'))}</button></div><p class="note">${esc(t('nameNote'))}</p>`;
          $('#rkSend').onclick = () => { const v = $('#rkName').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) return; S.name = v; save(); send(v); }; }
      }
    } else if (o.mode === 'stage') {
      const par = parTime(P), st = 1 + (hints ? 0 : 1) + (!hints && T <= par ? 1 : 0), id = PL.CHAPTERS[o.c].id + ':' + o.i, prev = PZ[id] || 0;
      const st2 = !hints && !mist ? st : Math.min(st, 2);   // ★3 also needs no mistakes (like まいにち数独)
      const sc = M.puzzleScore(P.diff, st2), prevSc = S.psc && S.psc[id] || 0, gain = sc > prevSc ? { score: sc - prevSc, total: sc - prevSc, bonus: 0 } : null;
      S.psc = S.psc || {}; if (gain) { S.psc[id] = sc; M.addScore(gain.total); }
      if (st2 > prev) { PZ[id] = st2; savePz(); }
      M.recordSolve({ mode: 'stage', diff: P.diff, t: T, h: hints, m: mist });
      const nm = playerName(); if (nm && ON && ON.available) ON.putStars({ n: nm, i: M.iconNum(M.myIcon()), s: totalStars() });
      let nx = o.i + 1 < PL.PER ? [o.c, o.i + 1] : o.c + 1 < PL.CHAPTERS.length && chOpen(o.c + 1) ? [o.c + 1, 0] : null;
      if (nx && !stOpen(nx[0], nx[1])) nx = null;
      const unlocked = o.i + 1 === PL.PER || (chStars(o.c).clear === PL.NEED && prev === 0 && o.c + 1 < PL.CHAPTERS.length && !chHead(o.c + 1));   // (a difficulty's first chapter is open already)
      dialog(`<div class="dh"><h3>${esc(t('clear'))}</h3>${M.coinPill(true)}</div><div class="db"><div class="res">${mascot('cheer', 96)}<div class="stars">${'★'.repeat(st2)}<i>${'★'.repeat(3 - st2)}</i></div><div class="big">${esc(fmtT(T))}</div><p>${esc(t('stageN', { c: o.c + 1, n: o.i + 1 }))} · ${esc(t('target', { t: fmtT(par) }))}</p><p>${esc(t('hintsUsed', { n: hints }))} · ${esc(t('mistakes'))} ${mist}</p>${gainHtml(gain)}${unlocked && chStars(o.c).clear >= PL.NEED && o.c + 1 < PL.CHAPTERS.length && !chHead(o.c + 1) ? `<p style="color:var(--accent2)">🔓 ${esc(t('chOpen', { c: t('ch.' + PL.CHAPTERS[o.c + 1].id) }))}</p>` : ''}<p class="note">${esc(t('starNote'))}</p></div></div><div class="df"><button class="btn" type="button" id="rList">${esc(t('toList'))}</button>${nx ? `<button class="btn pri" type="button" id="rNext">${esc(t('nextStage'))}</button>` : `<button class="btn pri" type="button" id="rHome">${esc(t('toHome'))}</button>`}</div>`);
      shareRow({ mode: 'stage', c: o.c, i: o.i, ms: T, stars: st2 });
      $('#rList').onclick = () => { closeDlg(); showView('home'); openStages(o.c); };
      if (nx) $('#rNext').onclick = () => { closeDlg(); startStage(nx[0], nx[1]); }; else $('#rHome').onclick = () => { closeDlg(); showView('home'); };
    } else if (o.mode === 'var') {
      const vd = ['easy', 'normal', 'hard', 'expert'][V.BY[o.vid].lv - 1], par = P.limit || parTime(P), id = 'v:' + o.vid + ':' + o.i, prev = PZ[id] || 0;
      const st = 1 + (hints ? 0 : 1) + (!hints && T <= par ? 1 : 0), st2 = !hints && !mist ? st : Math.min(st, 2);
      const sc = M.puzzleScore(vd, st2), prevSc = S.psc && S.psc[id] || 0, gain = sc > prevSc ? { score: sc - prevSc, total: sc - prevSc, bonus: 0 } : null;
      S.psc = S.psc || {}; if (gain) { S.psc[id] = sc; M.addScore(gain.total); }
      if (st2 > prev) { PZ[id] = st2; savePz(); }
      M.recordSolve({ mode: 'stage', diff: vd, t: T, h: hints, m: mist });
      const nm = playerName(); if (nm && ON && ON.available) ON.putStars({ n: nm, i: M.iconNum(M.myIcon()), s: totalStars() });
      const nx = o.i + 1 < varN(o.vid) ? o.i + 1 : null;
      dialog(`<div class="dh"><h3>${esc(t('clear'))}</h3>${M.coinPill(true)}</div><div class="db"><div class="res">${mascot('cheer', 96)}<div class="stars">${'★'.repeat(st2)}<i>${'★'.repeat(3 - st2)}</i></div><div class="big">${esc(fmtT(T))}</div><p>${esc(t('varN', { v: t('vn.' + o.vid), n: o.i + 1 }))} · ${esc(t('target', { t: fmtT(par) }))}</p><p>${esc(t('hintsUsed', { n: hints }))} · ${esc(t('mistakes'))} ${mist}</p>${gainHtml(gain)}<p class="note">${esc(t('starNote'))}</p></div></div><div class="df"><button class="btn" type="button" id="rList">${esc(t('toList'))}</button>${nx != null ? `<button class="btn pri" type="button" id="rNext">${esc(t('nextStage'))}</button>` : `<button class="btn pri" type="button" id="rHome">${esc(t('toHome'))}</button>`}</div>`);
      shareRow({ mode: 'var', vid: o.vid, i: o.i, ms: T, stars: st2 });
      $('#rList').onclick = () => { closeDlg(); showView('home'); openVarList(o.vid); };
      if (nx != null) $('#rNext').onclick = () => { closeDlg(); startVar(o.vid, nx); }; else $('#rHome').onclick = () => { closeDlg(); showView('home'); };
    } else if (o.mode === 'free') {
      const k = P.diff, b = S.best[k], nb = !b || T < b; S.nFree = (S.nFree || 0) + 1; if (nb) S.best[k] = T; save();
      const fs = Math.round(M.puzzleScore(P.diff, 1) * .3), gain = o.key === 'test' ? null : { score: fs, total: fs, bonus: 0 }; if (gain) M.addScore(fs);
      M.recordSolve({ mode: 'free', diff: P.diff, t: T, h: hints, m: mist });
      dialog(`<div class="dh"><h3>${esc(t('clear'))}</h3>${M.coinPill(true)}</div><div class="db"><div class="res">${mascot('cheer', 96)}<div class="big">${esc(fmtT(T))}</div><p>${esc(DIFF_NAME(P.diff))}${nb ? ' · ' + esc(t('newBest')) : ' · ' + esc(t('best')) + ' ' + esc(fmtT(b))}</p><p>${esc(t('hintsUsed', { n: hints }))}</p>${gainHtml(gain)}</div></div><div class="df"><button class="btn" type="button" id="rHome">${esc(t('toHome'))}</button><button class="btn pri" type="button" id="rAgain">${esc(t('another'))}</button></div>`);
      $('#rHome').onclick = () => { closeDlg(); showView('home'); };
      if (o.key !== 'test') shareRow({ mode: 'free', diff: P.diff, ms: T });
      $('#rAgain').onclick = () => { closeDlg(); startFree(false); };
    } else if (o.mode === 'ta') {
      const ta = o.ta; ta.total += T + hints * 30000;
      if (ta.i + 1 < ta.list.length) { ta.i++; toast(t('taNext', { n: ta.i + 1 }), 1100); setTimeout(() => playTA(ta), 600); return; }
      const b = S.ta.best, nb = !b || ta.total < b; if (nb) { S.ta.best = ta.total; save(); }
      const gain = { score: 150, total: 150, bonus: 0 }; M.addScore(150);
      dialog(`<div class="dh"><h3>${esc(t('taDone'))}</h3>${M.coinPill(true)}</div><div class="db"><div class="res">${mascot('cheer', 96)}<div class="big">${esc(fmtT(ta.total))}</div><p>${nb ? esc(t('newBest')) : esc(t('best')) + ' ' + esc(fmtT(b))}</p>${gainHtml(gain)}<p class="note">${esc(t('taRule'))}</p></div></div><div class="df"><button class="btn" type="button" id="rHome">${esc(t('toHome'))}</button><button class="btn pri" type="button" id="rAgain">${esc(t('again'))}</button></div>`);
      $('#rHome').onclick = () => { closeDlg(); showView('home'); };
      shareRow({ mode: 'ta', ms: ta.total });
      $('#rAgain').onclick = () => { closeDlg(); startTA(); };
    }
    stampCard();
  }
  function stampCard() { const r = $('#dlg .res'); if (r && !r.querySelector('.rstamp')) { r.insertAdjacentHTML('afterbegin', `<span class="rstamp"><b>${esc(t('stamp').replace(/ ([!?！？])/g, '\u00a0$1').replace(/^(\S) /u, '$1\u00a0'))}</b></span>`); const sb = r.querySelector('.rstamp b'); for (let f = 13.5; f > 9 && (sb.scrollWidth > 64 || sb.offsetHeight > 60); f -= .5) sb.style.fontSize = f - .5 + 'px'; setTimeout(() => { SFX.stamp(); buzz(25); }, 380); } }
  function gainHtml(g) {
    if (!g) return '';
    setTimeout(() => document.querySelectorAll('#dlg .coinpill b').forEach(b => { b.dataset.v = coins0; b.textContent = M.fmtN(coins0); }), 0);
    setTimeout(() => { const el = $('#gainBox'); if (el) M.coinFly(el, g.total); M.announce(M.syncAch()); }, 650);
    return `<div class="gain" id="gainBox"><span>${esc(t('scoreGot', { n: M.fmtN(g.total) }))}</span><span class="gc">${M.COIN}+${M.fmtN(g.total)}</span>${g.bonus ? `<small>${esc(t('streakBonus', { n: M.streakInfo().cur, p: g.bonus }))}</small>` : ''}</div>`;
  }
  // ---- wire
  const onBoard = e => { if (e.type === 'click' && fastTap) { const ft = fastTap; fastTap = null; if (performance.now() - ft.t < 800) return; } const ob = e.target.closest('.c.op.opbl'); if (ob) { cycleOp(ob.dataset.ok); return; } const c = e.target.closest('.c.num.bl'); if (c) { opSel = null; onCell(+c.dataset.v); } };
  const OPCYC = [null, '+', '-', '*', '/'];
  function setOp(key, x) { if (done || paused) return; push(); hintAt = null; checkOn = 0; if (x) opc[key] = x; else delete opc[key]; opSel = key; SFX.tap(); buzz(6); store(); draw(); checkDone(); }
  function cycleOp(key) { if (!key) return; commitBuf && commitBuf(); setOp(key, OPCYC[(OPCYC.indexOf(opc[key] || null) + 1) % OPCYC.length]); }
  const onPad = e => { const b = e.target.closest('.tile'); if (!b) return; if (b.dataset.x != null) onTile(+b.dataset.x, b); else onKey(b.dataset.k); };
  const onKeyDown = e => {
    if (!$('#ov').hidden || $('#play').hidden) return;
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    const k = e.key, mod = e.ctrlKey || e.metaKey;
    if (mod && (k === 'z' || k === 'Z')) { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
    if (mod && (k === 'y' || k === 'Y')) { e.preventDefault(); doRedo(); return; }
    if (mod || e.altKey) return;
    if (k === 'p' || k === 'P') { setPause(!paused); return; }
    if (paused || done) return;
    if (opSel && /^[-+*/xX×÷]$/.test(k)) { e.preventDefault(); setOp(opSel, { x: '*', X: '*', '×': '*', '÷': '/' }[k] || k); return; }
    const dm = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
    if (dm || /^[0-9]$/.test(k)) { e.preventDefault(); const d = dm ? dm[1] : k; if (tileMode() && !slotsOn()) onKey(d); else onKey(d); pressKey(d); return; }
    if (k === 'Backspace') { e.preventDefault(); onKey('bs'); pressKey('bs'); return; }
    if (k === 'Delete') { erase(); return; }
    if (k === 'Tab') { e.preventDefault(); onKey(e.shiftKey ? 'pv' : 'nx'); return; }
    if (k === 'Enter') { e.preventDefault(); onKey('nx'); pressKey('nx'); return; }
    if (k === 'Escape') { buf = null; sel = null; hintAt = null; draw(); return; }
    if (k === ' ' || k === 'n' || k === 'N' || k === 'm' || k === 'M') { e.preventDefault(); commitBuf(); memoOn = !memoOn; SFX.tap(); draw(); return; }
    if (k === 'h' || k === 'H') { hint(); return; }
    if (k === 'c' || k === 'C') { check(); return; }
    const dir = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[k];
    if (dir) { e.preventDefault(); const [r0, c0] = sel != null ? B.nodes[sel] : [0, -2]; let best = null, bd = 1e9; blanks.forEach(v => { const [r, c] = B.nodes[v], dr = r - r0, dc = c - c0; if (dir[0] ? Math.sign(dr) !== dir[0] : Math.sign(dc) !== dir[1]) return; const d = dir[0] ? Math.abs(dr) * 4 + Math.abs(dc) * 9 : Math.abs(dc) * 4 + Math.abs(dr) * 9; if (d < bd) { bd = d; best = v; } }); if (best != null) moveTo(best); }
  };
  function pressKey(k) { const b = document.querySelector(`#pad .tile[data-k="${k}"]`); if (!b) return; b.classList.remove('press'); void b.offsetWidth; b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 120); }
  const onVis = () => { if (document.hidden && !done) store(); last = performance.now(); };
  const onResize = () => { const ch = gameLayout(); Z.s = 1; zApply(false); if (ch) drawPad(); fitBoard(); };
  this.start = () => {
    gameLayout(); $('#kbHelp').textContent = t('kbHelp');
    $('#tHint').hidden = !!(P.vid && V.BY[P.vid].noHint);
    brd.classList.remove('solved'); $('#fxl').innerHTML = ''; Z.s = 1; zApply(false); brd.addEventListener('click', onBoard);
    wrap.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu);
    wrap.addEventListener('wheel', wh, { passive: false }); wrap.addEventListener('click', swallow, true); document.addEventListener('gesturestart', gs);
    $('#zIn').onclick = () => zBtn(1.35); $('#zOut').onclick = () => zBtn(1 / 1.35); $('#zFit').onclick = zReset; $('#pad').addEventListener('click', onPad); addEventListener('keydown', onKeyDown); document.addEventListener('visibilitychange', onVis); addEventListener('resize', onResize);
    $('#tUndo').onclick = doUndo; $('#tErase').onclick = erase; $('#tMemo').onclick = () => { commitBuf(); memoOn = !memoOn; armed = null; SFX.tap(); draw(); }; $('#tHint').onclick = hint;
    $('#tCheck').onclick = check;
    $('#pClock').onclick = () => setPause(!paused); $('#pResume').onclick = () => setPause(false);
    $('#pauseCv').hidden = true; msg('');
    draw(); requestAnimationFrame(() => { fitBoard(); requestAnimationFrame(fitBoard); });
    last = performance.now(); loop();
    if (done) { brd.classList.add('solved'); }
    if (!sv && o.mode !== 'ta') store();
    // 初手のフォーカス（2026-12-07 ユーザー「初手のボックスのフォーカスが無い」）：スマホでも、開いた時点で最初に入れるマス（→ キーの順の最初の空き）を選ぶ。
    // 途中から再開したときは最後に選んでいたマス（sv.sl）、なければ最初の空き。クリア済み・時間切れの盤では選ばない。
    if (sel == null && !done) { const sl = sv && sv.sl; sel = sl != null && blanks.includes(sl) && cur[sl] == null ? sl : nextBlank(null); if (sel != null) draw(); }
  };
  this.stop = () => { clearTimeout(tick); if (!done) store(); wrap.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); wrap.removeEventListener('wheel', wh); wrap.removeEventListener('click', swallow, true); document.removeEventListener('gesturestart', gs); document.querySelectorAll('.flytile').forEach(f => f.remove()); brd.removeEventListener('click', onBoard); $('#pad').removeEventListener('click', onPad); removeEventListener('keydown', onKeyDown); document.removeEventListener('visibilitychange', onVis); removeEventListener('resize', onResize); };
  this.redraw = () => { draw(); requestAnimationFrame(fitBoard); };
  this.debug = () => ({ P, cur, blanks, sel, done, hints, el, mist, buf: buf && Object.assign({}, buf), zoom: Object.assign({}, Z) });
  this.solveAll = () => { blanks.forEach(v => { cur[v] = P.ans[v]; }); draw(); checkDone(); };
}

/* ---------- rules course: its own view in rules.js (2026-12-02). app.js lends it the board, the words and the dialog ---------- */
let tourOn = false;
function openRules() { if (window.MathCrossRules) window.MathCrossRules.open(); }
window.MathCrossApp = { E, t, esc, glyph, Board, SFX, buzz, dialog, closeDlg, renderHome, startDaily, startStage, today, RSK, LITE,
  lang: () => lang, setTour: v => { tourOn = !!v; }, tourOn: () => tourOn };

/* ---------- Google sign-in + cloud sync (2026-12-03, like まいにち数独) ----------
   One Google sign-in on this site serves まいにち数独 and this game (the same Firebase project). This game's own save — S, the stage
   stars (PZ), the daily streak and "rules seen" — goes to mx/sync/<uid>; coins and characters live in まいにち数独's save (the
   ledger), which まいにち数独 syncs itself. Merging keeps the best of both sides, so nothing earned on either device is lost
   and a reward claimed on one device is not paid again on the other. */
const GICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
var pushT = 0, syncing = false;
function syncable() { return !!(ON && ON.available && !ON.mock && ON.account); }
function acct() { try { return syncable() ? ON.account() : null; } catch (e) { return null; } }
function schedPush() { if (syncing || !acct()) return; clearTimeout(pushT); pushT = setTimeout(pushNow, 4000); }
function blob() { return JSON.stringify({ v: 1, S, PZ, DL: J(DLK), RS: localStorage.getItem(RSK) === '1' ? 1 : 0 }); }
async function pushNow() { clearTimeout(pushT); if (!acct()) return; try { await ON.push(blob()); } catch (e) {} }
function mergeSave(L, C) {   // L: this device, C: the cloud copy → the merged save
  const mx = (a, b) => Math.max(+a || 0, +b || 0), mn = (a, b) => !a ? b : !b ? a : Math.min(a, b);
  const maxMap = (a, b) => { const o = Object.assign({}, a || {}); for (const k in (b || {})) o[k] = typeof b[k] === 'number' ? mx(o[k], b[k]) : (o[k] ?? b[k]); return o; };
  const newer = (C.S.mt || 0) > (L.S.mt || 0), A = JSON.parse(JSON.stringify(newer ? C.S : L.S)), B = newer ? L.S : C.S;
  A.set = L.S.set;   // settings stay per device (skin, input, sound)
  A.dl = A.dl || {}; for (const d in (B.dl || {})) { const a = A.dl[d] = A.dl[d] || {}; for (const lv in B.dl[d]) { const x = a[lv], y = B.dl[d][lv]; if (!x) a[lv] = y; else if (y && y.t < x.t && !y.late) a[lv] = Object.assign({}, x, { t: y.t }); } }
  for (const k of ['psc', 'claim', 'ach', 'st']) A[k] = maxMap(A[k], B[k]);
  A.st.fast = maxMap((A.st || {}).fast, (B.st || {}).fast);
  A.rk = Object.assign({}, B.rk || {}, A.rk || {});
  A.vseen = Object.assign({}, B.vseen || {}, A.vseen || {});
  A.cur = Object.assign({}, B.cur || {}, A.cur || {});
  A.best = A.best || {}; for (const k in (B.best || {})) A.best[k] = mn(A.best[k], B.best[k]);
  A.ta = A.ta || {}; A.ta.best = mn(A.ta.best, (B.ta || {}).best);
  { const a = A.login || {}, b = B.login || {}; A.login = (b.n || 0) > (a.n || 0) || ((b.n || 0) === (a.n || 0) && (b.last || '') > (a.last || '')) ? b : a; }
  { const a = A.sc || { tot: 0, m: {} }, b = B.sc || { tot: 0, m: {} }; A.sc = { tot: mx(a.tot, b.tot), m: maxMap(a.m, b.m) }; }
  for (const k of ['pulls', 'coinsAll', 'nFree']) A[k] = mx(A[k], B[k]);
  for (const k of ['gift', 'migSeen', 'mxcMoved', 'rkRetired']) if (B[k] && !A[k]) A[k] = B[k];
  if (window.AtlasGachaEcon && AtlasGachaEcon.free10) { const f = AtlasGachaEcon.free10.merge(A, B); if (f) A.f10 = f; } else if (B.f10 && !A.f10) A.f10 = B.f10;
  if (!A.name && B.name) A.name = B.name;
  const P = maxMap(L.PZ, C.PZ);
  const dl = L.DL || null, dc = C.DL || null; let D = dl || dc;
  if (dl && dc) { D = (dc.last || '') > (dl.last || '') || (dc.last === dl.last && (dc.streak || 0) > (dl.streak || 0)) ? Object.assign({}, dc) : Object.assign({}, dl); D.days = Object.assign({}, dl.days || {}, dc.days || {}); D.best = mx(dl.best, dc.best); }
  return { S: A, PZ: P, DL: D, RS: L.RS || C.RS ? 1 : 0 };
}
async function syncNow(quiet) {
  if (!acct() || syncing) return; syncing = true;
  try {
    const c = await ON.pull();
    if (c && c.d) {
      const cloud = JSON.parse(c.d);
      if (cloud && cloud.S) {
        const m = mergeSave({ S, PZ, DL: J(DLK), RS: localStorage.getItem(RSK) === '1' ? 1 : 0 }, Object.assign({ PZ: {}, DL: null, RS: 0 }, cloud));
        for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m.S);
        for (const k of Object.keys(PZ)) delete PZ[k]; Object.assign(PZ, m.PZ);
        W(KEY, S); W(PZK, PZ); if (m.DL) W(DLK, m.DL); if (m.RS) try { localStorage.setItem(RSK, '1'); } catch (e) {}
      }
    }
    syncing = false; await pushNow();
    if (M) { M.syncAch(); M.pushMonth(); }
    const nm = playerName(); if (nm && ON.putStars) ON.putStars({ n: nm, i: M ? M.iconNum(M.myIcon()) : 0, s: totalStars() });
    if (!quiet) toast(t('sync.done'));
    renderHomeIf();
  } catch (e) { if (!quiet) toast(t('sync.err')); }
  syncing = false;
}
function myRankPaths() {   // this player's anonymous ranking entries, removed when signing in to a Google account that already exists
  const p = ['mx/s', ...Object.keys((S.sc || {}).m || {}).map(ym => 'mx/m/' + ym)];
  for (const d in (S.dl || {})) for (const lv of ['e', 'm', 'h']) if (S.dl[d][lv] && !S.dl[d][lv].late) p.push(`mx/d/${d}/${lv}`);
  return p;
}
async function googleLogin() {
  try { await ON.google(myRankPaths()); await syncNow(); if (M) M.loadMyRank(); renderHomeIf(); if ($('#syncBox')) openSettings(); }
  catch (e) { if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return; toast(t('sync.err')); }
}
function syncBox(where) {   // where: 'set' (settings) or 'me' (the phone's マイページ)
  if (!syncable()) return '';
  const a = acct();
  return `<div class="syncbox" id="${where === 'set' ? 'syncBox' : 'syncMe'}"><div class="sbh">${GICON}<b>${esc(t('sync.title'))}</b>${a ? `<span class="sbon">${esc(t('sync.on'))}</span>` : ''}</div>
    <p class="note">${esc(a ? t('sync.on2', { e: a.email || a.name }) : t('sync.desc'))}</p>
    ${a ? (where === 'set' ? `<div class="sbtns"><button type="button" class="btn sm" data-sy="now">${esc(t('sync.now'))}</button><button type="button" class="btn sm ghost" data-sy="out">${esc(t('sync.logout'))}</button></div>` : '')
      : `<button type="button" class="btn googbtn" data-sy="in">${GICON}<span>${esc(t('sync.google'))}</span></button>`}</div>`;
}
function wireSync(host) {
  if (!host) return;
  host.querySelectorAll('[data-sy]').forEach(b => b.onclick = async () => {
    SFX.tap(); const k = b.dataset.sy;
    if (k === 'in') googleLogin();
    else if (k === 'now') syncNow();
    else if (k === 'out') { if (!confirm(t('sync.logout.q'))) return; await pushNow(); await ON.logout(); toast(t('sync.out')); closeDlg(); renderHomeIf(); }
  });
}

/* ---------- boot ---------- */
function applyTod() {   // the home scene follows the time of day on the paper skin (day / evening / night), like まいにち数独
  const h = new Date().getHours(); document.documentElement.dataset.tod = S.set.skin === 'night' || h >= 19 || h < 5 ? 'night' : h >= 16 ? 'eve' : 'day';
}
function boot() {
  applyTod(); setInterval(applyTod, 60000);
  applyLang(); if (LITE) document.documentElement.classList.add('lite'); BGM.load();
  const setTop = () => document.documentElement.style.setProperty('--toph', ($('.top').getBoundingClientRect().height | 0) + 'px'); setTop(); addEventListener('resize', setTop);
  $('#btnRules').onclick = openRules; $('#btnSet').onclick = openSettings; $('#btnAch').onclick = () => { SFX.tap(); M.openAch(); };
  // (2026-12-09 ユーザー「どのタブにいてもタイトル名をクリックするとホームに戻る」) the title: from a game or any tab to the デイリー (ホーム) tab, at the top
  $('#logo').onclick = () => { closeDlg(); if ($('#home').hidden) { homeTab = 'daily'; showView('home'); setTimeout(tabNav, 400); } else { if (homeTab !== 'daily') { goTab('daily'); tabNav(); } scrollTo({ top: 0, behavior: 'smooth' }); } };
  $('#pBack').onclick = () => showView('home');
  // PC: the trackpad's two-finger swipe to the right goes back too (the game slides with it); on the home's other tabs, back to デイリー
  if (window.WheelBack) WheelBack.init({
    skip: '.bwrap, #pad',
    can: () => $('#ov').hidden && !tourOn && !$('#lpk') && !document.querySelector('.ssk-ov, #greveal.on') && (!$('#play').hidden || homeTab !== 'daily'),
    el: () => $('#play').hidden ? null : $('#play'),
    back: () => { if (!$('#play').hidden) showView('home'); else if (history.state && history.state.mcTab) history.back(); else goTab('daily'); },
  });
  M = window.MathCrossMeta({ t, esc, S, save, SFX, buzz, toast, toastHtml, dialog, closeDlg, confetti, lang: () => lang, PL, get PZ() { return PZ; }, chStars, totalStars, playerName, mascot, ON, LITE,
    openName, openRank: () => openRank(today()), refresh: renderHomeIf, refreshProfile: () => { if (!$('#home').hidden) renderProfile(); } });
  M.syncAch();
  renderHome();
  setTimeout(() => { const nm = playerName(); if (nm && !S.gift) M.welcomeGift(nm); if (!M.migNote()) M.loginCheck(); M.loadMyRank(); M.checkMonthAwards(); }, 300);
  if (syncable()) ON.init().then(() => { if (acct()) { syncNow(true); renderHomeIf(); } }).catch(() => {});
  addEventListener('visibilitychange', () => { if (document.hidden) pushNow(); });
  addEventListener('storage', e => { if (e.key === 'mainichi-sudoku-v1' || (window.SharedChars && SharedChars.isLedgerKey(e.key))) { if (!$('#home').hidden && $('#ov').hidden) renderProfile(); } });
  window.MathCross = { get G() { return G; }, S, PZ, M, testPlay: P => play({ key: 'test', mode: 'free', P, title: t('free'), sub: '' }), startDaily, startStage, startFree, startTA, openRules, openRank, openStages, openSettings, showView };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

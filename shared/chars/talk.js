/* shared/chars/talk.js — tap a character and it talks (2026-12-02, the four games: まいにち数独・すぴーど数独・さんすうクロス・ひとふでライン).
   The character pops up big from where it was tapped, bobs and blinks, and says a line in a bubble. Tap it (or the bubble) for
   another line — never the same twice in a row; tap outside, Esc, the back button or 9 s without a tap close it.
   Lines (shared/chars/talk/<lang>.js, built by tools/shared-chars/talk-build.js):
     g  — greetings by the time of day, a call, a sign-off, coins, a streak: copied from the atlas's character talk (atlas/talk/<lang>.js, the
          lines that do not depend on the atlas's world)
     b  — a few lines for some body types (sudoku tile, dice, chess, shogi, go, reversi, mahjong, dominoes, maze, crane, …), copied from the
          atlas creatures of the same game
     t  — four tones (genki 元気 / ottori おっとり / cool クール / kind やさしい) chosen by the character's trait, and rare lines for SSR・UR (new)
     and what it loves (its 'like' from the roster, said in its own words).
   SharedTalk.open(i, { from: element, lang, name: player's name, coins, streak, sound: () => bool, actions: [[label, fn]] }) */
(function () {
  'use strict';
  const SC = () => window.SharedChars;
  const BASE = (() => { try { return new URL('./', document.currentScript.src).href; } catch (e) { return '../shared/chars/'; } })();
  const V = 1;
  const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
  const L = l => (LANGS.includes(l) ? l : 'en');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fill = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (v[k] != null && v[k] !== '' ? v[k] : m));
  const loaded = {};
  const load = lang => loaded[lang] || (loaded[lang] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = `${BASE}talk/${lang}.js?v=${V}`; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  // the character's tone, from its trait (roster field tr)
  const TONE = { genki: 'genki', koegaookii: 'genki', ashigahayai: 'genki', makezugirai: 'genki', chikaramochi: 'genki', ganbariya: 'genki', hayaoki: 'genki', odoroki: 'genki',
    nonbiri: 'ottori', amaenbo: 'ottori', wasurenbo: 'ottori', kuishinbo: 'ottori', yofukashi: 'ottori', kuuso: 'ottori', tereya: 'ottori',
    monoshiri: 'cool', majime: 'cool', keisanhayai: 'cool', kotsukotsu: 'cool', teinei: 'cool', jigakirei: 'cool',
    sewazuki: 'kind', kikubari: 'kind', kireizuki: 'kind', hoko: 'kind', ojiyare: 'kind' };
  const toneOf = i => { const d = SC().list[i] || {}; return TONE[d.tr] || ['genki', 'ottori', 'cool', 'kind'][i % 4]; };
  const timeKey = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'morning' : h < 17 ? 'day' : h < 21 ? 'evening' : 'night'; };
  // the pitch of its voice: a short blip per line (off unless the game's sound is on)
  let AC = null;
  function blip(i) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      let h = 0; for (const ch of SC().id(i)) h = (h * 31 + ch.charCodeAt(0)) | 0; h = Math.abs(h);
      const f0 = 420 + (h % 9) * 50, t = AC.currentTime;
      for (let k = 0; k < 3; k++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = ['triangle', 'sine'][h % 2]; o.frequency.value = f0 * (1 + ((k * 7 + h) % 5) * .06); g.gain.setValueAtTime(0, t + k * .07); g.gain.linearRampToValueAtTime(.06, t + k * .07 + .015); g.gain.exponentialRampToValueAtTime(.001, t + k * .07 + .06); o.connect(g).connect(AC.destination); o.start(t + k * .07); o.stop(t + k * .07 + .07); }
    } catch (e) {}
  }
  let css = false;
  function style() {
    if (css) return; css = true;
    const s = document.createElement('style');
    s.textContent = `
.stalk{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:rgba(30,24,50,.58);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);-webkit-tap-highlight-color:transparent;animation:stkFade .2s;padding:16px;font-family:inherit}
.stalk.out{animation:stkFadeOut .18s forwards}
.stalk .stk-box{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:min(420px,100%);width:100%}
.stalk .stk-bub{position:relative;background:#fffdf6;color:#3a2d4d;border-radius:20px;padding:12px 16px;font-size:clamp(14px,4.1vw,17px);font-weight:700;line-height:1.5;box-shadow:0 6px 18px rgba(30,20,60,.25);max-width:min(360px,100%);min-width:120px;text-align:center;overflow-wrap:anywhere;word-break:normal;cursor:pointer;animation:stkBub .28s cubic-bezier(.2,1.3,.4,1)}
.stalk .stk-bub::after{content:'';position:absolute;left:50%;bottom:-10px;margin-left:-10px;border:10px solid transparent;border-bottom:0;border-top-color:#fffdf6}
.stalk .stk-bub.re{animation:stkBub2 .26s cubic-bezier(.2,1.3,.4,1)}
.stalk .stk-me{width:min(58vw,240px,38vh);aspect-ratio:1;cursor:pointer;position:relative;margin-top:6px;will-change:transform}
.stalk .stk-me .in{position:absolute;inset:0;animation:stkBob 2.4s ease-in-out infinite}
.stalk .stk-me .in>*{width:100%!important;height:100%!important;display:block;animation:stkBlink 3.6s ease-in-out infinite;transform-origin:50% 90%}
.stalk .stk-me .in img{object-fit:contain}
.stalk .stk-me.hop .in{animation:stkHop .42s cubic-bezier(.3,1.6,.5,1)}
.stalk .stk-sh{width:46%;height:12px;margin:-4px auto 0;border-radius:50%;background:rgba(0,0,0,.22);filter:blur(3px)}
.stalk .stk-nm{color:#fff;font-weight:900;font-size:15px;background:rgba(30,24,50,.55);padding:4px 14px;border-radius:99px;display:flex;gap:6px;align-items:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.stalk .stk-hint{color:#fff;opacity:.85;font-size:12px;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.stalk .stk-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px}
.stalk .stk-acts button{border:0;border-radius:99px;padding:9px 16px;min-height:40px;font:800 14px inherit;font-family:inherit;background:#fffdf6;color:#3a2d4d;box-shadow:0 2px 0 rgba(0,0,0,.18);cursor:pointer}
@keyframes stkFade{from{opacity:0}to{opacity:1}}@keyframes stkFadeOut{to{opacity:0}}
@keyframes stkBub{from{transform:scale(.6) translateY(10px);opacity:0}to{transform:none;opacity:1}}
@keyframes stkBub2{0%{transform:scale(.92)}60%{transform:scale(1.04)}100%{transform:none}}
@keyframes stkBob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-8px) rotate(1.5deg)}}
@keyframes stkBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.9) scaleX(1.04)}}
@keyframes stkHop{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-22px) scale(1.06,.95)}70%{transform:translateY(0) scale(.96,1.05)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.stalk .stk-me .in,.stalk .stk-me .in>*{animation:none!important}}
`;
    document.head.appendChild(s);
  }
  let ov = null, timer = 0, last = '', said = [];
  function close() {
    clearTimeout(timer); if (!ov) return; const o = ov; ov = null;
    o.classList.add('out'); setTimeout(() => o.remove(), 180);
    removeEventListener('keydown', onKey, true); removeEventListener('popstate', onPop, true);
  }
  const onKey = e => { if (e.key === 'Escape' && ov) { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const onPop = () => close();
  // the lines it can say, for this character and this moment
  function pool(i, o, lang, first) {
    const D = (window.SharedTalkT || {})[lang] || {}, g = D.g || {}, v = { me: SC().name(i, lang), name: o.name || '', n: o.coins, m: '' };
    const keep = s => s && (!/\{name\}/.test(s) || o.name) && (!/\{n\}/.test(s) || v.n != null);
    if (first) {
      const a = [...(g[timeKey()] || []), ...(o.name ? g.call || [] : [])].filter(keep);
      return a.map(s => fill(s, v));
    }
    const d = SC().list[i] || {}, tone = toneOf(i), R = SC().rarity(i);
    let a = [...((D.t || {})[tone] || [])];
    if (R === 'SSR' || R === 'UR') a.push(...((D.t || {}).rare || []));
    a.push(...((D.b || {})[d.b] || []));
    const TX = window.SharedCharsText || {}, li = Math.max(0, LANGS.indexOf(lang)), lk = ((TX.likes || {})[d.like] || [])[li];
    if (lk && D.like) a.push(fill(D.like, { x: lk }), fill(D.like, { x: lk }));
    if (o.coins >= 1000) a.push(...(g.coins || []));
    if (o.streak >= 2) a.push(...(g.streak || []).map(s => s.replace('{n}', o.streak)));
    a.push(...(g.bye || []).slice(0, 2));
    return a.filter(keep).map(s => fill(s, Object.assign({}, v, { n: s.includes('{n}') ? (o.coins != null ? o.coins.toLocaleString() : '') : v.n })));
  }
  function say(i, o, lang, first) {
    if (!ov) return;
    let a = pool(i, o, lang, first); if (!a.length) a = pool(i, o, lang, false);
    let c = a.filter(x => x !== last && !said.slice(-4).includes(x)); if (!c.length) c = a.filter(x => x !== last); if (!c.length) c = a;
    const s = c[Math.floor(Math.random() * c.length)] || '…'; last = s; said.push(s); said = said.slice(-8);
    const b = ov.querySelector('.stk-bub'); b.textContent = s; b.classList.remove('re'); void b.offsetWidth; if (!first) b.classList.add('re');
    const me = ov.querySelector('.stk-me'); me.classList.remove('hop'); void me.offsetWidth; me.classList.add('hop');
    if (o.sound && o.sound()) blip(i);
    clearTimeout(timer); timer = setTimeout(close, 9000);
  }
  async function open(i, o) {
    o = o || {}; const S = SC(); if (!S || !S.ok(i)) return;
    const lang = L(o.lang || 'ja'); style();
    if (ov) { ov.remove(); ov = null; }
    try { await load(lang); } catch (e) { if (lang !== 'en') try { await load('en'); } catch (er) {} }
    const lg = (window.SharedTalkT || {})[lang] ? lang : 'en';
    ov = document.createElement('div'); ov.className = 'stalk'; ov.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', S.name(i, lang));
    const ui = ((window.SharedTalkT || {})[lg] || {}).ui || {};
    ov.innerHTML = `<div class="stk-box"><div class="stk-bub" aria-live="polite"></div><div class="stk-me"><div class="in">${S.img(i, { cls: 'stk-img', lang, eager: true })}</div></div><div class="stk-sh"></div>
      <div class="stk-nm">${esc(S.name(i, lang))}</div><div class="stk-hint">${esc(ui.tap || '')}</div>${(o.actions || []).length ? `<div class="stk-acts">${o.actions.map(([l], k) => `<button type="button" data-a="${k}">${esc(l)}</button>`).join('')}</div>` : ''}</div>`;
    document.body.appendChild(ov);
    // fly out of the tapped picture
    const from = o.from && o.from.getBoundingClientRect && o.from.getBoundingClientRect(), me = ov.querySelector('.stk-me');
    if (from && from.width && me.animate) { const r = me.getBoundingClientRect(), k = Math.max(.12, from.width / r.width); me.animate([{ transform: `translate(${from.left + from.width / 2 - (r.left + r.width / 2)}px,${from.top + from.height / 2 - (r.top + r.height / 2)}px) scale(${k})` }, { transform: 'translate(0,0) scale(1.08)', offset: .75 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.1)' }); }
    ov.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (a) { close(); const f = o.actions[+a.dataset.a]; f && f[1] && f[1](); return; }
      if (e.target.closest('.stk-me, .stk-bub')) { say(i, o, lg, false); return; }
      close();
    });
    addEventListener('keydown', onKey, true); addEventListener('popstate', onPop, true);
    say(i, o, lg, true);
  }
  window.SharedTalk = { open, close, toneOf, get isOpen() { return !!ov; } };
})();

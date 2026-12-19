/* World Board Game Atlas — portal app */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const I = window.ATLAS_I18N, A_ = window.Atlas, ART = window.AtlasArt;

  /* ---------- language ---------- */
  let lang = 'ja';
  try { lang = localStorage.getItem('aicoding-lang') || (l => /^zh-(tw|hk|mo|hant)/i.test(l) ? 'zh-TW' : String(l).slice(0, 2))(navigator.language || 'ja'); } catch (e) {}   // zh-TW / zh-HK / zh-Hant → zh-TW, other zh → zh
  if (!I[lang]) lang = 'ja';
  const t = (k, v) => { let s = (I[lang] && I[lang][k]) ?? I.en[k] ?? I.ja[k] ?? k; if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
  const gname = g => g.name[lang] || g.name.en;
  const iname = it => it.name[lang] || it.name.en;
  // the place of the 3D table (Table3D.table(): 0 ちゃぶ台 … 5 書斎) names the portal's own 3D play: 「ちゃぶ台へ」→「書斎へ」
  const P3 = () => window.Table3D && Table3D.placeText ? Table3D : null;
  // (2026-12-07 ユーザー：フリックリンクスで「書斎で遊ぶ」はおかしい) a game that brings its own place — a land round the course in place of the room — says just あそぶ
  const ownPlace = () => { try { const m = location.hash.match(/#(?:games|home)\/([a-z0-9]+)/), A = m && window.Atlas3D && Atlas3D[m[1]]; return !!(A && A.ownPlace); } catch (e) { return false; } };
  const goSubOf = m => { try { const h = location.hash.match(/#(?:games|home)\/([a-z0-9]+)/), A = h && window.Atlas3D && Atlas3D[h[1]]; return (A && A.goSub && A.goSub(m, lang)) || ''; } catch (e) { return ''; } };
  const placeT = kind => { if (kind === 'play' && ownPlace()) return t('ps.go'); const X = P3(); if (!X) return t(kind === 'go' ? 'today.go' : 'bv.table'); return X.placeText(kind, lang) || t(kind === 'go' ? 'today.go' : 'bv.table'); };
  const utx = u => window.Atlas && Atlas.updText ? Atlas.updText(u, lang) : (lang === 'ja' ? u[2] : u[3]);   // changelog line in the current language
  const fmtDate = d => { try { return new Date(d + 'T00:00:00').toLocaleDateString(lang, { month: 'short', day: 'numeric' }); } catch (e) { return d; } };

  /* ---------- state ---------- */
  let W = A_.load(), P = A_.allProgress(), ACH = A_.achievements(P, W), C = A_.coins(W, ACH);
  // 遊んだゲーム (2026-12-02 user): the museum's playable exhibits are games too — counted out of 58 (shared/atlas.js MUSEUM / muPlayed)
  const ALL_N = () => A_.GAMES.length + (A_.MUSEUM ? A_.MUSEUM.length : 0);
  const touchedN = () => A_.GAMES.filter(g => P[g.id] && P[g.id].touched).length + (A_.muPlayed ? A_.muPlayed(W) : 0);
  // a game finished on a museum exhibit (atlas/museum/gallery.js) is a play of that exhibit: W.plays['mu-<id>'], kept in the same wallet
  addEventListener('atlas-museum-played', e => { const d = e.detail || {}; if (!d.id || !(A_.MUSEUM || []).includes(d.id)) return;
    W = A_.load(); A_.recordPlay(W, 'mu-' + d.id, Object.assign({}, d.res || {}, { solo: true })); try { refresh(); } catch (x) {} });
  if (W.name && A_.shareName) A_.shareName(W.name, true);   // the portal name is the player name in every game
  let skinOn = null;   // the worn portal skin (きせかえ → スキン): painted again whenever the saved wallet changes (another tab, the account sync)
  // (2026-11-20) skins released: 銀河鉄道 + 雪原 a present to everyone who lacks them (once — skinGot keeps the popup's list); a worn skin not owned goes back to the cream
  let skinGot = [];
  const skinGift = () => { const SK = window.AtlasSkins; if (!SK || !SK.GIFT || !ART.byId(SK.GIFT[0])) return;
    const need = SK.GIFT.filter(id => !W.owned.includes(id)); if (need.length) { need.forEach(id => W.owned.push(id)); skinGot = need; A_.save(W); }
    if (W.av && W.av.skin && !SK.owned(W.av.skin, W)) { delete W.av.skin; A_.save(W); } };
  const skinSync = () => { skinGift(); const id = (W.av && W.av.skin) || ''; if (id !== skinOn && window.AtlasSkins) { skinOn = id; AtlasSkins.apply(id); } };
  skinSync();
  function refresh() { skinSync(); P = A_.allProgress(); ACH = A_.achievements(P, W); C = A_.coins(W, ACH); if (window.AtlasMissions) { try { AtlasMissions.sync(); if (page === 'home' && $('wk') && !$('wk').hidden) renderWK(); } catch (e) {} if (window.Historia && !Historia.__ms) { const o = Historia.open; Historia.open = function () { AtlasMissions.page('historia'); return o.apply(this, arguments); }; Historia.__ms = 1; } } if (window.AtlasStamps) { try { AtlasStamps.sync(); if (page === 'home') renderSB(); } catch (e) {} } if (window.AtlasFirst) { try { AtlasFirst.sync(); if (page === 'games') renderF10(); } catch (e) {} } $('coinN').textContent = C.balance.toLocaleString(); document.querySelectorAll('.coinM').forEach(e => { e.textContent = C.balance.toLocaleString(); }); }

  /* ---------- sound effects: synthesized with WebAudio (no files), one shared AudioContext ---------- */
  const SFX = (() => {
    let on = A_.sfxOn ? A_.sfxOn() : true, nb = null;
    const ac = () => { try { const C = window.__atlasAC || (window.__atlasAC = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); return C; } catch (e) { return null; } };
    addEventListener('pointerdown', () => { if (on) ac(); }, { capture: true, passive: true });
    // only play when audio is running (or is being resumed by this very tap) — never queue sounds for later
    const ready = () => { if (!on) return null; const C = window.__atlasAC || (navigator.userActivation && navigator.userActivation.isActive ? ac() : null); if (!C) return null;
      if (C.state === 'running') return C; if (C.state === 'suspended' && navigator.userActivation && navigator.userActivation.isActive) { C.resume(); return C; } return null; };
    const noise = C => { if (nb) return nb; const n = C.sampleRate; nb = C.createBuffer(1, n, n); const d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return nb; };
    function tone(C, t, f0, f1, dur, type = 'sine', vol = .12, att = .006) {
      const o = C.createOscillator(), g = C.createGain(); o.type = type;
      o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .8);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(C.destination); o.start(t); o.stop(t + dur + .05);
    }
    function hiss(C, t, dur, f0, f1, vol = .08, q = 1.3, type = 'bandpass') {
      const s = C.createBufferSource(), bf = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise(C); bf.type = type; bf.Q.value = q;
      bf.frequency.setValueAtTime(f0, t); bf.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .45); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(bf).connect(g).connect(C.destination); s.start(t); s.stop(t + dur + .05);
    }
    const at = (ms, fn) => { const C = ready(); if (C) try { fn(C, C.currentTime + .01 + ms / 1000); } catch (e) {} };
    return {
      get on() { return on; },
      set(v) { on = !!v; try { localStorage.setItem('atlas-sfx', on ? '1' : '0'); } catch (e) {} if (on) ac(); },
      sync() { if (A_.sfxOn) on = A_.sfxOn(); },
      boing: (ms = 0) => at(ms, (C, t) => { tone(C, t, 150, 520, .26, 'triangle', .16); tone(C, t + .015, 300, 1040, .2, 'sine', .04); }),   // squash → spring up
      whoosh: (ms = 0, d = .2) => at(ms, (C, t) => hiss(C, t, d, 420, 2400, .07)),                                                          // one spin
      tok: (ms = 0) => at(ms, (C, t) => { tone(C, t, 520, 260, .08, 'sine', .1, .002); }),
      clack: (ms = 0) => at(ms, (C, t) => { const f = 420 + Math.random() * 360; tone(C, t, f, f * .55, .06, 'sine', .045, .002); }),   // one of many capsules knocking (random pitch so a burst never phases)                                                  // landing / roulette tick
      pop: (ms = 0) => at(ms, (C, t) => { tone(C, t, 880, 120, .14, 'sine', .24, .002); hiss(C, t, .22, 2600, 300, .14, .7, 'lowpass'); }),   // the icon bursts
      shimmer: (ms = 0) => at(ms, (C, t) => [1568, 2093, 2637, 3136, 2349, 2794, 3520, 4186].forEach((f, i) => tone(C, t + i * .04, f, 0, .38, 'sine', .03, .003))),
      chime: (ms = 0) => at(ms, (C, t) => [[784, 0], [988, .08], [1175, .16], [1568, .26]].forEach(([f, d]) => tone(C, t + d, f, 0, .7, 'sine', .06, .01))),   // the board is here
      coin: (ms = 0) => at(ms, (C, t) => { tone(C, t, 1319, 0, .09, 'square', .025, .002); tone(C, t + .07, 1976, 0, .3, 'square', .025, .002); }),
      // end of a game on the table: a bright victory jingle with a sparkle, a soft falling "aww" for a loss, two even notes for a draw
      win: (ms = 0) => at(ms, (C, t) => {
        [[523, 0, .16], [659, .12, .16], [784, .24, .16], [1047, .36, .5], [988, .62, .14], [1047, .76, .7]].forEach(([f, d, l]) => { tone(C, t + d, f, 0, l + .25, 'triangle', .1); tone(C, t + d, f * 2, 0, l, 'sine', .025); tone(C, t + d, f / 2, 0, l + .2, 'sine', .04); });
        [2093, 2637, 3136, 4186, 3520, 4699].forEach((f, i) => tone(C, t + .9 + i * .05, f, 0, .45, 'sine', .022, .003));
      }),
      lose: (ms = 0) => at(ms, (C, t) => {
        [[392, 0], [370, .26], [349, .52]].forEach(([f, d]) => { tone(C, t + d, f, f * .985, .34, 'triangle', .08); tone(C, t + d, f / 2, 0, .4, 'sine', .035); });
        tone(C, t + .8, 330, 196, 1.0, 'triangle', .08); tone(C, t + .8, 165, 98, 1.1, 'sine', .04);   // the last note sags down
      }),
      draw: (ms = 0) => at(ms, (C, t) => { [[523, 0], [659, .18]].forEach(([f, d]) => tone(C, t + d, f, 0, .5, 'triangle', .08)); tone(C, t + .4, 587, 0, .7, 'sine', .05); }),
      fanfare: (ms = 0) => at(ms, (C, t) => [[523, 0], [659, .1], [784, .2], [1047, .32]].forEach(([f, d]) => { tone(C, t + d, f, 0, .45, 'triangle', .09); tone(C, t + d, f * 2, 0, .3, 'sine', .02); })),
    };
  })();
  const SPK = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="currentColor"/>';
  function sfxIcon() {
    const b = $('sfxBtn'); if (!b) return; SFX.sync();
    b.innerHTML = `<svg viewBox="0 0 24 24">${SPK}${SFX.on ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
    b.setAttribute('aria-pressed', SFX.on); b.classList.toggle('off', !SFX.on); b.setAttribute('aria-label', t(SFX.on ? 'sfx.on' : 'sfx.off')); b.title = t(SFX.on ? 'sfx.on' : 'sfx.off');
  }
  $('sfxBtn').onclick = () => { SFX.set(!SFX.on); sfxIcon(); toast(t(SFX.on ? 'sfx.on' : 'sfx.off')); if (SFX.on) SFX.coin(); };
  // (C9 2026-12-01) Historia's quick quiz: all three right pays ¢50 once per game into W.bonus (W.hq: the games already paid)
  if (window.Historia && Historia.hooks) Historia.hooks({
    paid: id => { const w = A_.load(); return !!(w.hq && w.hq[id]); },
    pay: (id, n) => { W = A_.load(); W.hq = W.hq || {}; if (W.hq[id]) return false; W.hq[id] = 1; W.bonus = (W.bonus || 0) + n; A_.save(W);
      try { SFX.coin(); } catch (e) {} try { confetti(40); } catch (e) {} try { refresh(); } catch (e) {} return true; },
    sfx: ok => { try { ok ? SFX.chime() : SFX.tok(); } catch (e) {} } });
  // 「キャラ会話」 on / off (the AI games' boss and watcher talk, atlas/npc/npc.js — the same switch as the full versions' options)
  function npcIcon() {
    const b = $('npcBtn'), N = window.AtlasNPC; if (!b || !N || !N.on) return;
    const on = N.on(), l = (N.LABEL[lang] || N.LABEL.en) + ' : ' + t(on ? 'npc.on' : 'npc.off');
    b.innerHTML = N.ICON.replace('</svg>', on ? '</svg>' : '<path d="M4 4l16 16" stroke-width="2.2"/></svg>');
    b.setAttribute('aria-pressed', on); b.classList.toggle('off', !on); b.setAttribute('aria-label', l); b.title = l;
  }
  if ($('npcBtn')) $('npcBtn').onclick = () => { const N = window.AtlasNPC; if (!N || !N.on) return; N.setOn(!N.on()); npcIcon(); toast($('npcBtn').title); };

  /* ---------- the settings box (2026-11-17 ユーザー：右上の設定項目を歯車にまとめる・フルスクリーン（F キー）も) ----------
     The gear opens a box: sound, character talk, language and full screen (also the F key). The old buttons stay (hidden):
     the rows press them, so their handlers and the phone menu keep working. */
  const OPT = {
    ja: { t: '設定', snd: 'サウンド', lang: '言語', fs: 'フルスクリーン', key: 'キーでも切り替え' },
    en: { t: 'Settings', snd: 'Sound', lang: 'Language', fs: 'Full screen', key: 'key also toggles it' },
    zh: { t: '设置', snd: '声音', lang: '语言', fs: '全屏', key: '键也可切换' },
    'zh-TW': { t: '設定', snd: '聲音', lang: '語言', fs: '全螢幕', key: '鍵也可切換' },
    ko: { t: '설정', snd: '사운드', lang: '언어', fs: '전체 화면', key: '키로도 전환' },
    es: { t: 'Ajustes', snd: 'Sonido', lang: 'Idioma', fs: 'Pantalla completa', key: 'también con la tecla' },
    fr: { t: 'Réglages', snd: 'Son', lang: 'Langue', fs: 'Plein écran', key: 'aussi avec la touche' },
    pt: { t: 'Configurações', snd: 'Som', lang: 'Idioma', fs: 'Tela cheia', key: 'também com a tecla' },
    de: { t: 'Einstellungen', snd: 'Ton', lang: 'Sprache', fs: 'Vollbild', key: 'auch mit Taste' },
    ru: { t: 'Настройки', snd: 'Звук', lang: 'Язык', fs: 'Полный экран', key: 'также клавишей' },
    tr: { t: 'Ayarlar', snd: 'Ses', lang: 'Dil', fs: 'Tam ekran', key: 'tuşuyla da açılır' },
    id: { t: 'Pengaturan', snd: 'Suara', lang: 'Bahasa', fs: 'Layar penuh', key: 'juga dengan tombol' },
    hi: { t: 'सेटिंग्स', snd: 'ध्वनि', lang: 'भाषा', fs: 'फ़ुल स्क्रीन', key: 'कुंजी से भी' },
    ar: { t: 'الإعدادات', snd: 'الصوت', lang: 'اللغة', fs: 'ملء الشاشة', key: 'أو بمفتاح' },
  };
  const ot = k => (OPT[lang] || OPT.en)[k];
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsOk = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  function fsToggle() {
    const d = document.documentElement;
    try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (d.requestFullscreen || d.webkitRequestFullscreen).call(d); } catch (e) {}
  }
  const OI = {
    lang: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    fs: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    fsOff: '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
  };
  function optPaint() {
    const pop = $('optPop'); if (!pop || pop.hidden) return;
    const N = window.AtlasNPC, npcOk = N && N.on, lname = ($('langSel').selectedOptions[0] || {}).text || lang;
    const row = (k, icon, label, sub, right, chk) => `<button type="button" class="orow" data-o="${k}"${chk == null ? '' : ` role="switch" aria-checked="${chk}"`}><span class="oi">${icon}</span><span class="ot"><b>${esc(label)}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right}</button>`;
    pop.innerHTML = `<h4><i>${$('optBtn').innerHTML}</i>${esc(ot('t'))}</h4>`
      + row('snd', $('sfxBtn').innerHTML, ot('snd'), '', '<span class="osw"></span>', SFX.on)
      + (npcOk ? row('npc', $('npcBtn').innerHTML, N.LABEL[lang] || N.LABEL.en, '', '<span class="osw"></span>', N.on()) : '')
      + (window.AtlasGameOpt || []).map((o, i) => o.val ? row('g' + i, o.icon, o.label(lang), '', `<span class="oval">${esc(o.val(lang))} ›</span>`) : row('g' + i, o.icon, o.label(lang), '', '<span class="osw"></span>', !!o.on())).join('')   // (val: a row that shows its value and turns to the other on a press — カーリングリバーシ's flip sound, パターン1 / 2)   // (a game's own switch while it is open — golf's table / scenery, 2026-12-04)
      + row('lang', OI.lang, ot('lang'), '', `<span class="oval">${esc(lname)} ›</span>`)
      + (fsOk() ? row('fs', fsEl() ? OI.fsOff : OI.fs, ot('fs'), matchMedia('(any-pointer: fine)').matches ? `<kbd>F</kbd>${esc(ot('key'))}` : '', '<span class="osw"></span>', !!fsEl()) : '');
    pop.setAttribute('aria-label', ot('t'));
    pop.querySelectorAll('[data-o]').forEach(b => b.onclick = e => {
      e.stopPropagation(); const k = b.dataset.o;
      if (/^g\d+$/.test(k)) { const o = (window.AtlasGameOpt || [])[+k.slice(1)]; if (o) o.set(!o.on()); optPaint(); return; }
      if (k === 'snd') $('sfxBtn').click(); else if (k === 'npc') $('npcBtn').click(); else if (k === 'fs') fsToggle();
      else if (k === 'lang') { if (langSide()) { const on = $('langPop').hidden; openLang(on); if (on) langCascade(b); return; } optOpen(false); openLang(true); return; }
      optPaint();
    });
  }
  // PC (2026-11-17 ユーザー：言語は設定ボックスから連なるように): the language list opens beside the box, level with its row — a
  // cascading menu; the box stays open. Phones keep the list in place of the box.
  const langSide = () => matchMedia('(min-width: 820px) and (hover: hover) and (pointer: fine)').matches;
  function langCascade(row) {
    const lp = $('langPop'), op = $('optPop'); if (!lp || !op) return;
    lp.classList.add('lcas'); row.classList.add('on'); row.setAttribute('aria-expanded', 'true');
    const o = op.getBoundingClientRect(), r = row.getBoundingClientRect(), w = lp.offsetWidth, h = lp.offsetHeight, rtl = document.documentElement.dir === 'rtl';
    const x = rtl ? Math.min(innerWidth - w - 8, o.right + 10) : Math.max(8, o.left - w - 10), y = Math.max(8, Math.min(innerHeight - h - 8, r.top - 10));
    lp.style.left = x + 'px'; lp.style.top = y + 'px';
  }
  function optOpen(on) {
    const pop = $('optPop'), btn = $('optBtn'); if (!pop) return;
    if (on === undefined) on = pop.hidden;
    pop.hidden = !on; btn.setAttribute('aria-expanded', on); btn.setAttribute('aria-label', ot('t')); btn.title = ot('t');
    if (on) { if (!$('langPop').hidden) openLang(false); optPaint(); }
    else if ($('langPop').classList.contains('lcas')) openLang(false);
  }
  if ($('optBtn')) {
    $('optBtn').onclick = e => { e.stopPropagation(); optOpen(); };
    document.addEventListener('click', e => { const p = $('optPop'); if (e.isTrusted && p && !p.hidden && !p.contains(e.target)) optOpen(false); });   // (isTrusted: the rows press the hidden buttons)
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('optPop').hidden) optOpen(false); });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(k => document.addEventListener(k, optPaint));
    // F: full screen anywhere in the Atlas (a game that uses F itself — carrom's flip — takes it first and stops it here)
    addEventListener('keydown', e => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'f' && e.key !== 'F')) return;
      const tg = e.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return;
      if (!fsOk()) return; e.preventDefault(); fsToggle();
    });
  }

  /* ---------- tabs ---------- */
  const ICO = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
    games: '<rect x="3" y="7" width="18" height="11" rx="5.5"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r="1" fill="currentColor"/><circle cx="17.5" cy="13.8" r="1" fill="currentColor"/>',
    ach: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/>',
    shop: '<path d="M4 9h16l-1.5 11h-13z"/><path d="M8.5 9a3.5 3.5 0 0 1 7 0"/>',
    gacha: '<circle cx="12" cy="9.5" r="6.5"/><path d="M6 15h12v5H6zM5.5 9.5h13"/><circle cx="12" cy="17.5" r="1.2" fill="currentColor"/>',
    dress: '<path d="M9 4l3 2 3-2 5 3-2 4-2-1v10H8V10l-2 1-2-4z"/>',
    map: '<path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
    museum: '<path d="M3.5 9.5 12 4.5l8.5 5"/><path d="M5.5 10.5v7M10 10.5v7M14 10.5v7M18.5 10.5v7M3.5 20h17"/>',
  };
  const TABS = ['home', 'games', 'museum', 'ach', 'gacha', 'dress'];   // ショップはガチャのページの下段（2026-11-06）。#shop はガチャへ。地図は博物館の展示室の1つ（2026-11-21、#map・#tree は博物館のその部屋へ）
  const tabsEl = $('tabs');
  TABS.forEach(k => {
    const b = document.createElement('button'); b.className = 'tab'; b.role = 'tab'; b.dataset.k = k;
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg><span></span>`;
    b.onclick = () => go(k); tabsEl.appendChild(b);
  });
  // PC: one header row — drop the subtitle, then the title, then (very narrow) fall back to two rows, so the tabs never squeeze
  const hdrEl = document.querySelector('header');
  function fitHeader() {
    if (!hdrEl) return;
    const over = () => tabsEl.scrollWidth > tabsEl.clientWidth + 1;
    hdrEl.classList.remove('hd1', 'hd2', 'hd3');
    if (!matchMedia('(min-width:761px)').matches) return;
    for (const c of ['hd1', 'hd2']) { if (!over()) return; hdrEl.classList.add(c); }
    if (over()) { hdrEl.classList.remove('hd1', 'hd2'); hdrEl.classList.add('hd3'); }   // (two rows: the full title again)
  }
  addEventListener('resize', () => { clearTimeout(fitHeader.t); fitHeader.t = setTimeout(fitHeader, 30); }); fitHeader();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeader);
  let page = 'home';
  // phones: the gacha page has two tabs, ガチャ and ショップ (html[data-gs]); PC shows both, the shop below the gacha
  function gsSet(v) { document.documentElement.dataset.gs = v; document.querySelectorAll('#gsSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }
  document.querySelectorAll('#gsSeg button').forEach(b => b.onclick = () => { gsSet(b.dataset.v); if (b.dataset.v === 'gacha' && !busy) renderGacha(); window.scrollTo({ top: 0 }); });
  let muRoom = null, muEx = null;   // (muEx: an exhibit to open in the collection room, #museum/<id>)   // (#map / #tree: open the museum on that room)
  function go(k, push = true) {
    olClose();
    const was = page;
    const toShop = k === 'shop'; if (toShop) k = 'gacha';
    if (k === 'map' || k === 'tree' || k === 'gallery') { muRoom = k; k = 'museum'; }
    if (k === 'gacha') gsSet(toShop ? 'shop' : 'gacha');   // phones: the ガチャ｜ショップ tabs of the page
    if (!TABS.includes(k)) k = 'home';
    page = k; propSync(); document.documentElement.dataset.pg = k; requestAnimationFrame(() => AtlasVis.check());   // (phones: the updates ticker hides on the map and きせかえ)
    tabsEl.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', b.dataset.k === k));
    document.querySelectorAll('section.pg').forEach(s => s.classList.toggle('on', s.id === 'pg-' + k));
    // (2026-11-24 user: the browser's back / forward — its edge swipe — walks back through where you have been) each page a history entry
    if (push) { if (was !== k) history.pushState({ pg: k }, '', '#' + k); else history.replaceState(Object.assign({}, history.state, { pg: k }), '', '#' + k);  dispatchEvent(new Event('atlas-hist')); }
    render(k);
    if (toShop && !isPhone()) requestAnimationFrame(() => $('shopSec').scrollIntoView({ behavior: push ? 'smooth' : 'auto', block: 'start' }));
    else if (push) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- common renderers ---------- */
  const R3 = new Set(['gallery', 'hotaru', 'camp', 'pearl', 'potion', 'sumcross', 'quilt', 'molereversi', 'liarsdice', 'vanished', 'blackhole', 'neonmirror', 'uttt', 'hearts', 'slither', 'bridge', 'chaturaji', 'domino', 'peg', 'reversi', 'shogi', 'chess', 'gomoku', 'dots', 'connect4', 'mancala', 'backgammon', 'morris', 'sudoku', 'speedsudoku', 'checkers', 'samegame', 'go', 'hex', 'tafl', 'xiangqi', 'jailbreak', 'solitaire', 'poker', 'baccarat', 'blackjack', 'guandan', 'fanorona', 'alquerque', 'ur', 'ugolki', 'agon', 'konane', 'senet', 'janggi', 'ludo', 'carrom', 'crokinole', 'hockey', 'botao', 'hitblow', 'amazons', 'shanghai', 'latrunculi', 'foxgeese', 'patolli', 'riichi', 'hanafuda', 'breakthrough', 'gbmj', 'diamond', 'cube4', 'mathcross', 'hitofude', 'golf', 'mines', 'nobiru', 'hashi', 'zeroone', 'icereversi']);   // images/atlas/<id>.webp exists
  const artSrc = g => R3.has(g.id) ? `../images/atlas/${g.id}.webp?v=32`   /* (?v: also in historia.js artOf and table3d.js — bump together) */ : `../${g.icon}`;
  const artImg = (g, extra = '') => `<img src="${artSrc(g)}" alt="" loading="lazy" decoding="async"${R3.has(g.id) ? '' : ' class="flat"'}${extra}>`;
  const g3 = g => `<span class="g3" style="--c:${g.color}">${artImg(g)}</span>`;
  const gno = g => 'No.' + String(A_.GAMES.indexOf(g) + 1).padStart(2, '0');
  function tagHtml(k) { const T = A_.TAGS[k]; return `<span class="tag" style="--c:${T.c}"><svg viewBox="0 0 24 24"><path d="${T.i}"/></svg>${esc(t('tag.' + k))}</span>`; }
  function badgeHtml(b) { return `<span class="badge ${b}">${esc(A_.badgeText ? A_.badgeText(b, lang) : { new: 'NEW', update: 'UPDATE', alpha: 'ALPHA', beta: 'BETA', original: 'ORIGINAL' }[b] || '')}</span>`; }
  function ring(pct, col) {
    const r = 22, c = 2 * Math.PI * r;
    return `<span class="ring"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="${r}" fill="none" style="stroke:var(--ring0,#efe8d6)" stroke-width="6"/><circle cx="26" cy="26" r="${r}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}"/></svg>${pct}%</span>`;
  }
  // the card's ring (2026-11-18 user: 進み具合の数字をやめて実績の達成率に、押すと実績一覧へ): this game's achievements done / all,
  // a gold medal in the middle so it reads as 実績; a button that opens the records sheet on its 実績 tab
  // a game's achievements done, in % (the card's ring, the home grid's bars and the games list — 2026-11-18 user: 実績達成度に)
  const achPct = g => { const L = ACH.filter(a => a.gid === g.id); return L.length ? Math.round(L.filter(a => a.done).length / L.length * 100) : 0; };
  function achRing(g) {
    const L = ACH.filter(a => a.gid === g.id), done = L.filter(a => a.done).length, pct = L.length ? Math.round(done / L.length * 100) : 0, r = 22, c = 2 * Math.PI * r, lab = `${t('tab.ach')} ${done}/${L.length}`;
    return `<button type="button" class="ring achr" id="bvAchR" aria-label="${esc(lab)}" title="${esc(lab)}">${achRingIn(g)}</button>`;
  }
  // the ring's inside (also the phones' corner button: 2026-11-18 user: スマホの実績アイコンも同じスタイルに)
  function achRingIn(g) {
    const L = ACH.filter(a => a.gid === g.id), done = L.filter(a => a.done).length, pct = L.length ? Math.round(done / L.length * 100) : 0, r = 22, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="${r}" fill="none" style="stroke:var(--ring0,#efe8d6)" stroke-width="6"/>${pct ? `<circle cx="26" cy="26" r="${r}" fill="none" stroke="${g.color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}"/>` : ''}</svg><span class="achm">${medalSvg(done && done === L.length ? 3 : 2)}</span><b>${pct}%</b>`;
  }
  function medalSvg(tier) {
    const c = [['#e8a46a', '#b8703a'], ['#e3e8f0', '#9aa6b8'], ['#ffd84d', '#d79a1c'], ['#c9f1ff', '#7f8cff']][tier];
    return `<svg class="medal" viewBox="0 0 46 46"><path d="M14 2h7l4 14h-7zM32 2h-7l-4 14h7z" fill="${tier === 3 ? '#a17cff' : '#ff6b6b'}"/><circle cx="23" cy="28" r="15" fill="${c[1]}"/><circle cx="23" cy="27" r="13" fill="${c[0]}"/><path d="M23 19l2.4 5l5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" fill="#fff" opacity=".85"/></svg>`;
  }
  function achText(a) { return t('a.' + a.key, { n: a.n != null ? a.n.toLocaleString() : '' }); }
  function achHtml(a, plain) {   // plain: inside its own game's group — no game icon before the text
    const g = !plain && a.gid && A_.GAMES.find(x => x.id === a.gid);
    return `<div class="card ach ${a.done ? '' : 'todo'}">${medalSvg(a.tier)}<div class="tx"><div class="t1">${g ? `<img class="gi" src="../${g.icon}" alt="">` : ''}${esc(achText(a))}</div>
      <div class="t2"><span class="bar"><i style="width:${a.have / a.need * 100}%;--c:${a.done ? 'var(--mint)' : 'var(--sun)'}"></i></span>${a.have.toLocaleString()}/${a.need.toLocaleString()}</div></div>
      <span class="rw"><i></i>${A_.TIER_COINS[a.tier]}</span></div>`;
  }
  /* ---------- 戦績 (records): every game's record page, opened from its card ----------
     The full games keep their finished games in localStorage 'atlas-rec-<id>' (shared/record.js GameRecord); the portal's 3D
     table adds to the same list (via: '3d'). The page shows the totals, the win rate, streaks, the record by opponent, the recent
     games, the game's other progress (puzzles, lessons…) and its achievements (2026-11-09). */
  const recLoad = id => { try { const a = JSON.parse(localStorage.getItem('atlas-rec-' + id) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  function recPush(id, r) { try { const a = recLoad(id); a.push(Object.assign({ t: Date.now() }, r)); localStorage.setItem('atlas-rec-' + id, JSON.stringify(a.slice(-500))); } catch (e) {} }
  let recMode = 'all', recTab = 'rec', recVar = 'all', recMore = 0;
  // (2026-12-09 ユーザー「本日のミッションや実績でテコ入れしたデザインのレベルで戦績ボックスも」) the words the new layout adds
  const RECX = {
    ja: { more: 'もっと見る（あと{n}局）', coins: '実績でもらったコイン', best: '最高 R{n}', others: 'そのほかの相手', form: '最近の調子', byLv: 'AIのレベル別', tot: '通算' },
    en: { more: 'Show more ({n} left)', coins: 'Coins from achievements', best: 'Best R{n}', others: 'Other opponents', form: 'Recent form', byLv: 'By AI level', tot: 'Total' },
    zh: { more: '查看更多（还有{n}局）', coins: '成就获得的金币', best: '最高 R{n}', others: '其他对手', form: '最近状态', byLv: '按AI等级', tot: '通算' },
    'zh-TW': { more: '查看更多（還有{n}局）', coins: '成就獲得的金幣', best: '最高 R{n}', others: '其他對手', form: '近期狀態', byLv: '依AI等級', tot: '通算' },
    ko: { more: '더 보기 ({n}국 남음)', coins: '업적으로 받은 코인', best: '최고 R{n}', others: '그 밖의 상대', form: '최근 흐름', byLv: 'AI 레벨별', tot: '통산' },
    es: { more: 'Ver más (quedan {n})', coins: 'Monedas de logros', best: 'Máx. R{n}', others: 'Otros rivales', form: 'Racha reciente', byLv: 'Por nivel de IA', tot: 'Total' },
    fr: { more: 'Voir plus (encore {n})', coins: 'Pièces des succès', best: 'Max R{n}', others: 'Autres adversaires', form: 'Forme récente', byLv: 'Par niveau d’IA', tot: 'Total' },
    pt: { more: 'Ver mais (faltam {n})', coins: 'Moedas das conquistas', best: 'Máx. R{n}', others: 'Outros adversários', form: 'Forma recente', byLv: 'Por nível da IA', tot: 'Total' },
    de: { more: 'Mehr zeigen (noch {n})', coins: 'Münzen aus Erfolgen', best: 'Bestwert R{n}', others: 'Andere Gegner', form: 'Aktuelle Form', byLv: 'Nach KI-Stufe', tot: 'Gesamt' },
    hi: { more: 'और देखें ({n} बाकी)', coins: 'उपलब्धियों से मिले सिक्के', best: 'सर्वश्रेष्ठ R{n}', others: 'अन्य प्रतिद्वंद्वी', form: 'हाल का प्रदर्शन', byLv: 'AI स्तर के अनुसार', tot: 'कुल' },
    ar: { more: 'عرض المزيد (باقي {n})', coins: 'عملات من الإنجازات', best: 'الأعلى R{n}', others: 'خصوم آخرون', form: 'الأداء الأخير', byLv: 'حسب مستوى الذكاء الاصطناعي', tot: 'الإجمالي' },
    ru: { more: 'Показать ещё (осталось {n})', coins: 'Монеты за достижения', best: 'Лучший R{n}', others: 'Другие соперники', form: 'Последние игры', byLv: 'По уровню ИИ', tot: 'Всего' },
    id: { more: 'Lihat lagi ({n} lagi)', coins: 'Koin dari pencapaian', best: 'Tertinggi R{n}', others: 'Lawan lain', form: 'Performa terkini', byLv: 'Per level AI', tot: 'Total' },
    tr: { more: 'Daha fazla ({n} kaldı)', coins: 'Başarılardan jetonlar', best: 'En iyi R{n}', others: 'Diğer rakipler', form: 'Son form', byLv: 'YZ seviyesine göre', tot: 'Toplam' },
  };
  const rx = (k, v) => { let s = (RECX[lang] || RECX.en)[k]; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] != null ? v[x] : ''); return s; };
  const REC_PAGE = 8, REC_STEP = 20;   // the recent games: 8 at first, 「もっと見る」 adds 20 more (2026-12-09 ユーザー「直近の戦績の表示数制限」)
  // 種目 (2026-11-12): records of a game with variants (shogi) carry v (the full game's key: 'hon' · 'mini' · …) and vn (its name) —
  // the page can show one variant at a time. Older records without v: the name after " · " in the opponent, else the standard game
  const ALLV = {"ja":"全ルール","en":"All variants","zh":"全部规则","ko":"모든 규칙","es":"Todas las variantes","fr":"Toutes les variantes","pt":"Todas as variantes","de":"Alle Varianten","hi":"सभी नियम","ar":"كل الأنواع","ru":"Все варианты","zh-TW":"所有變體","id":"Semua varian","tr":"Tüm varyantlar"};
  const recVOf = r => r.v || (r.opp && r.opp.indexOf(' · ') > 0 ? r.opp.split(' · ').pop() : 'hon');
  function openRec(g, mode, tab) {
    let ov = $('recOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'recOv'; ov.className = 'recov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
      ov.addEventListener('click', e => { if (e.target === ov) closeRec(); });
      addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('on')) closeRec(); }); }
    recMode = mode || 'all'; recTab = tab || 'rec'; recVar = 'all'; recMore = 0; recRtVar = $('bvVar') && $('bvVar').dataset.v || ''; renderRec(g, true); requestAnimationFrame(() => ov.classList.add('on'));
  }
  let recRtVar = '';
  const recDt = ts => { const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const recChip = r => `<span class="rres ${r}">${esc(t('rec.' + r))}</span>`;
  // a list cut to the first REC_PAGE (+ REC_STEP per 「もっと見る」) rows, newest first
  function recPaged(rows) {
    const n = Math.min(rows.length, REC_PAGE + recMore * REC_STEP), left = rows.length - n;
    return `<div class="rlist card">${rows.slice(0, n).join('')}</div>${left > 0 ? `<button type="button" class="rmore" data-more="1">${esc(rx('more', { n: left.toLocaleString() }))}<i>▾</i></button>` : ''}`;
  }
  // the ring at the right of a page's band (a % or n / all)
  const recRing = (p, big, small) => `<span class="rring2" style="--p:${Math.max(0, Math.min(100, p))}"><b>${big}</b><small>${esc(small)}</small></span>`;
  // the rating's curve: gridlines with their ratings, the line over a soft area, the best marked, the latest a dot; each game a point with its tooltip
  function rtCurve(H, col) {
    if (H.length < 2) return '';
    const rs = H.map(h => h.r), lo0 = Math.min(...rs), hi0 = Math.max(...rs), st = hi0 - lo0 > 300 ? 100 : hi0 - lo0 > 120 ? 50 : 20,
      lo = Math.floor((lo0 - 5) / st) * st, hi = Math.ceil((hi0 + 5) / st) * st, VW = 640, VH = 200, L = 46, Rr = 14, T = 14, B = 22,
      X = i => L + i * (VW - L - Rr) / (H.length - 1), Y = r => T + (hi - r) / (hi - lo) * (VH - T - B);
    const grid = []; for (let v = lo; v <= hi + .1; v += st) grid.push(v);
    const step = Math.ceil(grid.length / 5), gl = grid.filter((_, i) => i % step === 0 || i === grid.length - 1);
    const pts = H.map((h, i) => [X(i), Y(h.r)]), line = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const bi = rs.lastIndexOf(hi0), li = H.length - 1;
    return `<svg class="rtcurve" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${esc(t('bv.m.rated'))}"><defs><linearGradient id="rtg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
      ${gl.map(v => `<line x1="${L}" x2="${VW - Rr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="gl"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`).join('')}
      <polygon points="${L},${VH - B} ${line} ${X(li).toFixed(1)},${VH - B}" fill="url(#rtg)"/>
      <polyline points="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === li ? 6 : 3.5}" class="pt ${H[i].s === 1 ? 'w' : H[i].s === 0 ? 'l' : 'd'}${i === li ? ' last' : ''}"><title>R ${H[i].r} (${H[i].d >= 0 ? '+' : '−'}${Math.abs(H[i].d)}) · ${recDt(H[i].t)}</title></circle>`).join('')}
      <text x="${pts[bi][0].toFixed(1)}" y="${(pts[bi][1] - 11).toFixed(1)}" text-anchor="middle" class="bst">👑 ${hi0}</text></svg>`;
  }
  function rtHtml(g, S, vsw, rs = '') {   // rs: the reset button — under the curve, at its right (2026-12-10 ユーザー「折れ線右下」), else at the page's end — the レート戦 page: the rating, its curve and the rated games
    const C = RTG[g.id], H = S.hist.filter(h => !h.fo).slice(-40), ol = recRtVar ? [] : recLoad(g.id).filter(r => r && r.res && r.mode === 'online');
    if (!S.n && !ol.length) return vsw + `<div class="rempty card"><span>📈</span><p>${esc(t('rec.none'))}</p></div>`;
    const res = h => h.s === 1 ? 'w' : h.s === 0 ? 'l' : 'd';
    // (one rating for every 種目, 2026-12-10: each game says which 種目 it was — a variant, カーリングリバーシ's 'k<n>', or a rule)
    const AD = window.Atlas3D && Atlas3D[g.id], vnm = v => { if (!v || !AD) return ''; try { if (AD.variants && AD.variants.list.includes(v)) return AD.variants.name(v, lang); const k = /^k(\d+)$/.exec(v); if (k && AD.sizeName) return AD.sizeName(+k[1], lang); if (AD.rule && AD.rule.list && AD.rule.list.includes(v)) return AD.rule.name(v, lang); } catch (e) {} return ''; };
    const rows = S.hist.slice().reverse().map(h => ({ t: h.t, h: `<div class="rr">${recChip(res(h))}<span class="ro2"><b>AI Lv.${h.lv + C.off}</b><small>${esc([vnm(h.v), 'R' + h.or, h.why || ''].filter(Boolean).join(' · '))}</small></span><span class="rm"><b class="rtd ${h.d >= 0 ? 'up' : 'dn'}">${h.d >= 0 ? '+' : '−'}${Math.abs(h.d)}</b><small>${h.via === '3d' ? '🎲 ' : ''}${recDt(h.t)}</small></span></div>` }))
      .concat(ol.slice().reverse().map(r => ({ t: r.t, h: `<div class="rr">${recChip(r.res)}<span class="ro2"><b>${esc(r.opp || '')}</b><small>${esc(t('bv.online'))}</small></span><span class="rm"><small>${recDt(r.t)}</small></span></div>` })))
      .sort((a, b) => (b.t || 0) - (a.t || 0)).map(x => x.h);
    return vsw + `${H.length > 1 ? `<section class="card rchart rtc"><h4>${esc(t('bv.m.rated'))}<em>${H.length > 1 ? esc(t('rec.games', { n: H.length })) : ''}</em></h4>${rtCurve(H, '#3b93ea')}${rs}</section>` : ''}
      <h4>${esc(t('rec.recent'))}</h4>${recPaged(rows)}${H.length > 1 ? '' : rs}`;
  }
  // the AI opponents as a chart (2026-12-09 ユーザー「vs AIなどは相手の数も決まってるのでグラフに」): one column per level, the wins (and
  // draws) above the line, the losses below it, on one scale; a crown over the strongest level beaten; a tooltip per column. The levels are
  // read from the key (ai:5 · rt:5 · ai:5:<variant> are one column) — the old per-key rows split a level in two
  function lvChart(L) {
    const lvs = new Map(), oth = new Map();
    L.forEach(r => { const m = /^(?:ai|rt):([^:]+)/.exec(r.key || '');
      if (m) { const k = m[1], e = lvs.get(k) || { k, n: isFinite(+k) ? +k : NaN, lb: '', w: 0, l: 0, d: 0, i: lvs.size }; e[r.res]++;
        const nm = String(r.opp || '').split(' · ')[0]; if (nm) e.lb = nm; lvs.set(k, e); }
      else { const k = r.key || r.opp || '?', e = oth.get(k) || { opp: r.opp || k, w: 0, l: 0, d: 0, t: 0 }; e[r.res]++; e.opp = r.opp || e.opp; e.t = r.t || 0; oth.set(k, e); } });
    const cols = [...lvs.values()].sort((a, b) => (isNaN(a.n) || isNaN(b.n)) ? a.i - b.i : a.n - b.n);
    let h = '';
    if (cols.length) {
      const up = Math.max(1, ...cols.map(c => c.w + c.d)), dn = Math.max(1, ...cols.map(c => c.l)), crown = cols.reduce((b, c) => c.w ? c : b, null);
      const short = c => { const s = c.lb.replace(/^(AI|CPU)\s*/i, '').replace(/^Lv\.?\s*/i, ''); return s || c.k; };
      const pre = (cols[0] && /Lv\./.test(cols[0].lb)) ? 'Lv.' : '';
      h += `<section class="card rchart"><h4>${esc(rx('byLv'))}<span class="rlg"><i class="w"></i>${esc(t('rec.w'))}<i class="d"></i>${esc(t('rec.d'))}<i class="l"></i>${esc(t('rec.l'))}</span></h4>
        <div class="rcgr" style="--n:${cols.length};--up:${up};--dn:${dn}"><div class="rcxa">${pre ? `<b>${pre}</b>` : ''}</div>${cols.map((c, i) => { const tt = c.w + c.l + c.d, wr = Math.round(c.w / Math.max(1, c.w + c.l) * 100);
          return `<button type="button" class="rcc${i < 2 ? ' s' : i >= cols.length - 2 ? ' e' : ''}${c === crown ? ' cr' : ''}" aria-label="${esc(`${c.lb}: ${c.w}${t('rec.w')} ${c.l}${t('rec.l')}${c.d ? ' ' + c.d + t('rec.d') : ''}`)}">
            <span class="up">${c === crown ? '<s class="crn">👑</s>' : ''}${c.w + c.d ? `<em class="${c.w ? '' : 'dd'}">${c.w || c.d}</em>` : ''}${c.d ? `<i class="d" style="height:${c.d / up * 100}%"></i>` : ''}${c.w ? `<i class="w" style="height:${c.w / up * 100}%"></i>` : ''}</span>
            <span class="dn">${c.l ? `<i class="l" style="height:${c.l / dn * 100}%"></i><em>${c.l}</em>` : ''}</span><b class="lb">${esc(short(c))}</b>
            <span class="tip"><b>${esc(c.lb)}</b><span><i class="w"></i>${c.w}${esc(t('rec.w'))} <i class="l"></i>${c.l}${esc(t('rec.l'))}${c.d ? ` <i class="d"></i>${c.d}${esc(t('rec.d'))}` : ''}</span><small>${esc(t('rec.rate'))} ${wr}% · ${esc(t('rec.games', { n: tt }))}</small></span></button>`; }).join('')}</div></section>`;
    }
    const os = [...oth.values()].sort((a, b) => b.t - a.t).slice(0, 8);
    if (os.length) h += `<h4>${esc(cols.length ? rx('others') : t('rec.byOpp'))}</h4><div class="ropps card">${os.map(e => `<div class="ro"><span class="rn">${esc(e.opp)}</span><span class="rbar"><i class="w" style="flex:${e.w}"></i><i class="d" style="flex:${e.d}"></i><i class="l" style="flex:${e.l}"></i></span><span class="rc"><b>${e.w}</b>-${e.l}${e.d ? '-' + e.d : ''}</span></div>`).join('')}</div>`;
    return h;
  }
  /* ---------- あそびの記録 (2026-12-10 ユーザー「どのゲームでもあそびの記録が全然内容ないので、グラフ・画像などを使ってみて楽しいものに」) ----------
     Everything is read from what the browser already keeps: the finished games (atlas-rec-<id>, with their times), the AI rating's
     history, the days of the daily puzzle (Atlas.progress … dl.ds), the game's own progress (puzzles, lessons, stars, hands …) and the
     play time (shared/playtime.js 'atlas-time', counted from 2026-12-10 on). The page: やりこみ (rings), the play calendar (26 weeks,
     phones 16), when you play (weekdays + a 24-hour clock with your type), how you play (a donut), highlights and milestones. */
  const PLX = {
    ja: { days: '遊んだ日', time: 'プレイ時間', hm: '{h}時間{m}分', m: '{m}分', first: 'はじめて遊んだ日', cal: 'あそびカレンダー', less: '少', more: '多', now: '{n}日連続中', month: '今月 {n}日', weeks: '{n}週間で {d}日', when: 'いつ遊んでる？', dow: '曜日', hour: '時間帯', favDow: 'よく遊ぶのは{d}', morning: '朝型', day: '昼型', eve: '夕方型', night: '夜型', mix: 'あそび方の内訳', total: '合計', yari: 'やりこみ', hl: 'ハイライト', firstWin: 'はじめての勝ち', fastWin: '最短の勝ち', longest: 'いちばん長い対局', topWin: '倒した最強の相手', rival: 'よく遊ぶ相手', busiest: 'いちばん遊んだ日', bestR: '最高レート', miles: 'あそびの足あと', mFirst: 'はじめての対局', mNth: '{n}局目', mDl: '今日の一問デビュー', empty: 'まだ記録がありません。遊ぶと、カレンダーやグラフがここに育っていきます。', none: '遊んでいない日', today: '今日', perfect: 'パーフェクト', plays: '遊んだ回数', escapes: '脱出', bj: 'ブラックジャック', nat: 'ナチュラル', tie: 'タイ的中', won: '勝ったハンド', good: 'いい判断', badges: 'バッジ', types: '勝った種類', medals: 'メダル', layouts: 'クリアした配置', peg1: '残り1本でクリア' },
    en: { days: 'Days played', time: 'Play time', hm: '{h}h {m}m', m: '{m}m', first: 'First played', cal: 'Play calendar', less: 'Less', more: 'More', now: '{n}-day streak', month: 'This month: {n} days', weeks: '{d} days in {n} weeks', when: 'When do you play?', dow: 'Weekdays', hour: 'Time of day', favDow: 'Most often on {d}', morning: 'Early bird', day: 'Daytime player', eve: 'Evening player', night: 'Night owl', mix: 'How you play', total: 'Total', yari: 'Progress', hl: 'Highlights', firstWin: 'First win', fastWin: 'Quickest win', longest: 'Longest game', topWin: 'Strongest beaten', rival: 'Favourite opponent', busiest: 'Busiest day', bestR: 'Best rating', miles: 'Milestones', mFirst: 'First game', mNth: 'Game #{n}', mDl: 'First daily puzzle', empty: 'Nothing here yet. Play, and your calendar and charts will grow here.', none: 'No play', today: 'Today', perfect: 'Perfect games', plays: 'Games played', escapes: 'Escapes', bj: 'Blackjacks', nat: 'Naturals', tie: 'Tie bets won', won: 'Hands won', good: 'Good calls', badges: 'Badges', types: 'Game types won', medals: 'Medals', layouts: 'Layouts cleared', peg1: 'Down to one peg' },
    zh: { days: '游玩天数', time: '游玩时间', hm: '{h}小时{m}分', m: '{m}分钟', first: '第一次玩', cal: '游玩日历', less: '少', more: '多', now: '连续 {n} 天', month: '本月 {n} 天', weeks: '{n} 周内玩了 {d} 天', when: '什么时候玩？', dow: '星期', hour: '时段', favDow: '最常在{d}玩', morning: '早起型', day: '白天型', eve: '傍晚型', night: '夜猫子型', mix: '玩法构成', total: '合计', yari: '进度', hl: '精彩记录', firstWin: '第一次获胜', fastWin: '最快的胜利', longest: '最长的对局', topWin: '击败的最强对手', rival: '最常对战的对手', busiest: '玩得最多的一天', bestR: '最高等级分', miles: '游玩足迹', mFirst: '第一局', mNth: '第 {n} 局', mDl: '第一次每日一题', empty: '还没有记录。开始游玩后，日历和图表会在这里慢慢长出来。', none: '没有游玩', today: '今天', perfect: '完美', plays: '游玩次数', escapes: '逃脱', bj: '黑杰克', nat: '例牌', tie: '押中和局', won: '赢下的手牌', good: '好判断', badges: '徽章', types: '赢过的玩法', medals: '奖牌', layouts: '通关的布局', peg1: '只剩一枚通关' },
    'zh-TW': { days: '遊玩天數', time: '遊玩時間', hm: '{h}小時{m}分', m: '{m}分鐘', first: '第一次玩', cal: '遊玩日曆', less: '少', more: '多', now: '連續 {n} 天', month: '本月 {n} 天', weeks: '{n} 週內玩了 {d} 天', when: '什麼時候玩？', dow: '星期', hour: '時段', favDow: '最常在{d}玩', morning: '早起型', day: '白天型', eve: '傍晚型', night: '夜貓子型', mix: '玩法構成', total: '合計', yari: '進度', hl: '精彩紀錄', firstWin: '第一次獲勝', fastWin: '最快的勝利', longest: '最長的對局', topWin: '擊敗的最強對手', rival: '最常對戰的對手', busiest: '玩得最多的一天', bestR: '最高積分', miles: '遊玩足跡', mFirst: '第一局', mNth: '第 {n} 局', mDl: '第一次每日一題', empty: '還沒有紀錄。開始遊玩後，日曆和圖表會在這裡慢慢長出來。', none: '沒有遊玩', today: '今天', perfect: '完美', plays: '遊玩次數', escapes: '逃脫', bj: '21點', nat: '天生贏家', tie: '押中和局', won: '贏下的手牌', good: '好判斷', badges: '徽章', types: '贏過的玩法', medals: '獎牌', layouts: '過關的布局', peg1: '只剩一枚過關' },
    ko: { days: '플레이한 날', time: '플레이 시간', hm: '{h}시간 {m}분', m: '{m}분', first: '처음 플레이한 날', cal: '플레이 캘린더', less: '적음', more: '많음', now: '{n}일 연속', month: '이번 달 {n}일', weeks: '{n}주 동안 {d}일', when: '언제 플레이하나요?', dow: '요일', hour: '시간대', favDow: '{d}에 가장 많이 플레이', morning: '아침형', day: '낮형', eve: '저녁형', night: '올빼미형', mix: '플레이 방식', total: '합계', yari: '진행도', hl: '하이라이트', firstWin: '첫 승리', fastWin: '최단 승리', longest: '가장 긴 대국', topWin: '이긴 가장 강한 상대', rival: '자주 만나는 상대', busiest: '가장 많이 한 날', bestR: '최고 레이팅', miles: '플레이 발자취', mFirst: '첫 대국', mNth: '{n}번째 대국', mDl: '오늘의 문제 데뷔', empty: '아직 기록이 없습니다. 플레이하면 캘린더와 그래프가 여기서 자라납니다.', none: '플레이하지 않은 날', today: '오늘', perfect: '퍼펙트', plays: '플레이 횟수', escapes: '탈출', bj: '블랙잭', nat: '내추럴', tie: '타이 적중', won: '이긴 핸드', good: '좋은 판단', badges: '배지', types: '이겨 본 종류', medals: '메달', layouts: '클리어한 배치', peg1: '1개 남기고 클리어' },
    es: { days: 'Días jugados', time: 'Tiempo de juego', hm: '{h} h {m} min', m: '{m} min', first: 'Primera vez', cal: 'Calendario de juego', less: 'Menos', more: 'Más', now: 'Racha de {n} días', month: 'Este mes: {n} días', weeks: '{d} días en {n} semanas', when: '¿Cuándo juegas?', dow: 'Días de la semana', hour: 'Hora del día', favDow: 'Sobre todo los {d}', morning: 'Madrugador', day: 'De día', eve: 'De tarde', night: 'Búho nocturno', mix: 'Cómo juegas', total: 'Total', yari: 'Progreso', hl: 'Lo más destacado', firstWin: 'Primera victoria', fastWin: 'Victoria más rápida', longest: 'Partida más larga', topWin: 'Rival más fuerte vencido', rival: 'Rival favorito', busiest: 'Día más activo', bestR: 'Mejor rating', miles: 'Hitos', mFirst: 'Primera partida', mNth: 'Partida n.º {n}', mDl: 'Primer reto diario', empty: 'Aún no hay nada. Juega y aquí crecerán tu calendario y tus gráficos.', none: 'Sin jugar', today: 'Hoy', perfect: 'Partidas perfectas', plays: 'Partidas jugadas', escapes: 'Escapes', bj: 'Blackjacks', nat: 'Naturales', tie: 'Empates acertados', won: 'Manos ganadas', good: 'Buenas decisiones', badges: 'Insignias', types: 'Variantes ganadas', medals: 'Medallas', layouts: 'Tableros superados', peg1: 'Con una sola ficha' },
    fr: { days: 'Jours joués', time: 'Temps de jeu', hm: '{h} h {m} min', m: '{m} min', first: 'Première partie', cal: 'Calendrier de jeu', less: 'Moins', more: 'Plus', now: 'Série de {n} jours', month: 'Ce mois-ci : {n} jours', weeks: '{d} jours en {n} semaines', when: 'Quand jouez-vous ?', dow: 'Jours de la semaine', hour: 'Heure de la journée', favDow: 'Surtout le {d}', morning: 'Lève-tôt', day: 'Joueur de jour', eve: 'Joueur du soir', night: 'Oiseau de nuit', mix: 'Votre façon de jouer', total: 'Total', yari: 'Progression', hl: 'Temps forts', firstWin: 'Première victoire', fastWin: 'Victoire la plus rapide', longest: 'Partie la plus longue', topWin: 'Plus fort adversaire battu', rival: 'Adversaire favori', busiest: 'Journée la plus active', bestR: 'Meilleur classement', miles: 'Étapes', mFirst: 'Première partie', mNth: 'Partie n° {n}', mDl: 'Premier défi du jour', empty: 'Rien pour l’instant. Jouez, et votre calendrier et vos graphiques pousseront ici.', none: 'Pas de jeu', today: 'Aujourd’hui', perfect: 'Parties parfaites', plays: 'Parties jouées', escapes: 'Évasions', bj: 'Blackjacks', nat: 'Naturels', tie: 'Égalités gagnées', won: 'Mains gagnées', good: 'Bons choix', badges: 'Badges', types: 'Variantes gagnées', medals: 'Médailles', layouts: 'Dispositions réussies', peg1: 'Fini avec un pion' },
    pt: { days: 'Dias jogados', time: 'Tempo de jogo', hm: '{h} h {m} min', m: '{m} min', first: 'Primeira vez', cal: 'Calendário de jogo', less: 'Menos', more: 'Mais', now: 'Sequência de {n} dias', month: 'Este mês: {n} dias', weeks: '{d} dias em {n} semanas', when: 'Quando você joga?', dow: 'Dias da semana', hour: 'Hora do dia', favDow: 'Mais aos {d}', morning: 'Madrugador', day: 'Jogador diurno', eve: 'Jogador da tarde', night: 'Coruja noturna', mix: 'Como você joga', total: 'Total', yari: 'Progresso', hl: 'Destaques', firstWin: 'Primeira vitória', fastWin: 'Vitória mais rápida', longest: 'Partida mais longa', topWin: 'Rival mais forte vencido', rival: 'Rival favorito', busiest: 'Dia mais ativo', bestR: 'Melhor rating', miles: 'Marcos', mFirst: 'Primeira partida', mNth: 'Partida nº {n}', mDl: 'Primeiro desafio diário', empty: 'Nada aqui ainda. Jogue, e seu calendário e gráficos vão crescer aqui.', none: 'Sem jogar', today: 'Hoje', perfect: 'Partidas perfeitas', plays: 'Partidas jogadas', escapes: 'Fugas', bj: 'Blackjacks', nat: 'Naturais', tie: 'Empates acertados', won: 'Mãos ganhas', good: 'Boas decisões', badges: 'Insígnias', types: 'Variantes vencidas', medals: 'Medalhas', layouts: 'Layouts concluídos', peg1: 'Com um só pino' },
    de: { days: 'Spieltage', time: 'Spielzeit', hm: '{h} Std. {m} Min.', m: '{m} Min.', first: 'Zuerst gespielt', cal: 'Spielkalender', less: 'Weniger', more: 'Mehr', now: '{n} Tage in Folge', month: 'Diesen Monat: {n} Tage', weeks: '{d} Tage in {n} Wochen', when: 'Wann spielst du?', dow: 'Wochentage', hour: 'Tageszeit', favDow: 'Am liebsten {d}', morning: 'Frühaufsteher', day: 'Tagspieler', eve: 'Abendspieler', night: 'Nachteule', mix: 'So spielst du', total: 'Gesamt', yari: 'Fortschritt', hl: 'Highlights', firstWin: 'Erster Sieg', fastWin: 'Schnellster Sieg', longest: 'Längste Partie', topWin: 'Stärkster besiegter Gegner', rival: 'Lieblingsgegner', busiest: 'Aktivster Tag', bestR: 'Beste Wertung', miles: 'Meilensteine', mFirst: 'Erste Partie', mNth: 'Partie Nr. {n}', mDl: 'Erstes Tagesrätsel', empty: 'Noch nichts da. Spiel los – hier wachsen dann dein Kalender und deine Diagramme.', none: 'Nicht gespielt', today: 'Heute', perfect: 'Perfekte Spiele', plays: 'Gespielte Partien', escapes: 'Ausbrüche', bj: 'Blackjacks', nat: 'Naturals', tie: 'Gewonnene Tie-Wetten', won: 'Gewonnene Hände', good: 'Gute Entscheidungen', badges: 'Abzeichen', types: 'Gewonnene Varianten', medals: 'Medaillen', layouts: 'Gelöste Layouts', peg1: 'Bis auf einen Stift' },
    hi: { days: 'खेले गए दिन', time: 'खेलने का समय', hm: '{h} घं {m} मि', m: '{m} मि', first: 'पहली बार खेला', cal: 'खेल कैलेंडर', less: 'कम', more: 'ज़्यादा', now: 'लगातार {n} दिन', month: 'इस महीने {n} दिन', weeks: '{n} हफ़्तों में {d} दिन', when: 'आप कब खेलते हैं?', dow: 'हफ़्ते के दिन', hour: 'दिन का समय', favDow: 'सबसे ज़्यादा {d} को', morning: 'सुबह वाले', day: 'दिन वाले', eve: 'शाम वाले', night: 'रात के उल्लू', mix: 'आप कैसे खेलते हैं', total: 'कुल', yari: 'प्रगति', hl: 'ख़ास पल', firstWin: 'पहली जीत', fastWin: 'सबसे तेज़ जीत', longest: 'सबसे लंबा खेल', topWin: 'हराया गया सबसे मज़बूत', rival: 'पसंदीदा प्रतिद्वंद्वी', busiest: 'सबसे व्यस्त दिन', bestR: 'सर्वश्रेष्ठ रेटिंग', miles: 'पड़ाव', mFirst: 'पहला खेल', mNth: '{n}वाँ खेल', mDl: 'पहली दैनिक पहेली', empty: 'अभी कुछ नहीं। खेलिए, आपका कैलेंडर और चार्ट यहीं बढ़ेंगे।', none: 'नहीं खेला', today: 'आज', perfect: 'परफ़ेक्ट खेल', plays: 'खेले गए खेल', escapes: 'भागना', bj: 'ब्लैकजैक', nat: 'नैचुरल', tie: 'टाई दाँव जीते', won: 'जीते हाथ', good: 'अच्छे फ़ैसले', badges: 'बैज', types: 'जीते गए प्रकार', medals: 'पदक', layouts: 'पूरे किए लेआउट', peg1: 'एक खूँटी बची' },
    ar: { days: 'أيام اللعب', time: 'وقت اللعب', hm: '{h} س {m} د', m: '{m} د', first: 'أول مرة', cal: 'تقويم اللعب', less: 'أقل', more: 'أكثر', now: '{n} أيام متتالية', month: 'هذا الشهر: {n} أيام', weeks: '{d} أيام في {n} أسبوعًا', when: 'متى تلعب؟', dow: 'أيام الأسبوع', hour: 'وقت اليوم', favDow: 'غالبًا يوم {d}', morning: 'من أهل الصباح', day: 'لاعب نهاري', eve: 'لاعب مسائي', night: 'بومة الليل', mix: 'كيف تلعب', total: 'المجموع', yari: 'التقدم', hl: 'أبرز اللحظات', firstWin: 'أول فوز', fastWin: 'أسرع فوز', longest: 'أطول مباراة', topWin: 'أقوى خصم هزمته', rival: 'الخصم المفضل', busiest: 'أنشط يوم', bestR: 'أفضل تصنيف', miles: 'محطات', mFirst: 'أول مباراة', mNth: 'المباراة رقم {n}', mDl: 'أول لغز يومي', empty: 'لا شيء بعد. العب، وسينمو تقويمك ورسومك البيانية هنا.', none: 'بلا لعب', today: 'اليوم', perfect: 'مباريات مثالية', plays: 'مرات اللعب', escapes: 'هروب', bj: 'بلاك جاك', nat: 'طبيعية', tie: 'رهانات تعادل رابحة', won: 'أيادٍ رابحة', good: 'قرارات جيدة', badges: 'شارات', types: 'أنواع فزت بها', medals: 'ميداليات', layouts: 'ترتيبات منجزة', peg1: 'بقي وتد واحد' },
    ru: { days: 'Дней в игре', time: 'Время в игре', hm: '{h} ч {m} мин', m: '{m} мин', first: 'Впервые', cal: 'Календарь игр', less: 'Меньше', more: 'Больше', now: '{n} дн. подряд', month: 'В этом месяце: {n} дн.', weeks: '{d} дн. за {n} нед.', when: 'Когда вы играете?', dow: 'Дни недели', hour: 'Время суток', favDow: 'Чаще всего — {d}', morning: 'Жаворонок', day: 'Дневной игрок', eve: 'Вечерний игрок', night: 'Сова', mix: 'Как вы играете', total: 'Всего', yari: 'Прогресс', hl: 'Лучшие моменты', firstWin: 'Первая победа', fastWin: 'Самая быстрая победа', longest: 'Самая долгая партия', topWin: 'Сильнейший побеждённый', rival: 'Любимый соперник', busiest: 'Самый активный день', bestR: 'Лучший рейтинг', miles: 'Вехи', mFirst: 'Первая партия', mNth: 'Партия №{n}', mDl: 'Первая задача дня', empty: 'Пока пусто. Играйте — здесь вырастут ваш календарь и графики.', none: 'Без игр', today: 'Сегодня', perfect: 'Идеальные игры', plays: 'Сыграно игр', escapes: 'Побеги', bj: 'Блэкджеки', nat: 'Натуральные', tie: 'Угаданные ничьи', won: 'Выигранные раздачи', good: 'Верные решения', badges: 'Значки', types: 'Покорённые виды', medals: 'Медали', layouts: 'Пройденные раскладки', peg1: 'Остался один колышек' },
    id: { days: 'Hari bermain', time: 'Waktu bermain', hm: '{h} j {m} m', m: '{m} m', first: 'Pertama main', cal: 'Kalender bermain', less: 'Sedikit', more: 'Banyak', now: '{n} hari beruntun', month: 'Bulan ini: {n} hari', weeks: '{d} hari dalam {n} minggu', when: 'Kapan kamu bermain?', dow: 'Hari', hour: 'Waktu', favDow: 'Paling sering hari {d}', morning: 'Si pagi', day: 'Si siang', eve: 'Si sore', night: 'Si burung hantu', mix: 'Cara kamu bermain', total: 'Total', yari: 'Kemajuan', hl: 'Sorotan', firstWin: 'Kemenangan pertama', fastWin: 'Kemenangan tercepat', longest: 'Permainan terpanjang', topWin: 'Lawan terkuat yang dikalahkan', rival: 'Lawan favorit', busiest: 'Hari tersibuk', bestR: 'Rating terbaik', miles: 'Jejak', mFirst: 'Permainan pertama', mNth: 'Permainan ke-{n}', mDl: 'Teka-teki harian pertama', empty: 'Belum ada apa-apa. Bermainlah, kalender dan grafikmu akan tumbuh di sini.', none: 'Tidak bermain', today: 'Hari ini', perfect: 'Permainan sempurna', plays: 'Kali bermain', escapes: 'Kabur', bj: 'Blackjack', nat: 'Natural', tie: 'Taruhan seri menang', won: 'Tangan menang', good: 'Keputusan tepat', badges: 'Lencana', types: 'Jenis yang dimenangkan', medals: 'Medali', layouts: 'Tata letak selesai', peg1: 'Sisa satu pasak' },
    tr: { days: 'Oynanan gün', time: 'Oyun süresi', hm: '{h} sa {m} dk', m: '{m} dk', first: 'İlk oynanış', cal: 'Oyun takvimi', less: 'Az', more: 'Çok', now: '{n} gün üst üste', month: 'Bu ay: {n} gün', weeks: '{n} haftada {d} gün', when: 'Ne zaman oynuyorsun?', dow: 'Haftanın günleri', hour: 'Günün saati', favDow: 'En çok {d}', morning: 'Erkenci', day: 'Gündüzcü', eve: 'Akşamcı', night: 'Gece kuşu', mix: 'Nasıl oynuyorsun', total: 'Toplam', yari: 'İlerleme', hl: 'Öne çıkanlar', firstWin: 'İlk galibiyet', fastWin: 'En hızlı galibiyet', longest: 'En uzun oyun', topWin: 'Yenilen en güçlü rakip', rival: 'Favori rakip', busiest: 'En yoğun gün', bestR: 'En iyi puan', miles: 'Kilometre taşları', mFirst: 'İlk oyun', mNth: '{n}. oyun', mDl: 'İlk günlük bulmaca', empty: 'Henüz bir şey yok. Oynadıkça takvimin ve grafiklerin burada büyüyecek.', none: 'Oynanmadı', today: 'Bugün', perfect: 'Kusursuz oyunlar', plays: 'Oynanan oyun', escapes: 'Kaçışlar', bj: 'Blackjack', nat: 'Natürel', tie: 'Kazanılan beraberlik', won: 'Kazanılan eller', good: 'İyi kararlar', badges: 'Rozetler', types: 'Kazanılan türler', medals: 'Madalyalar', layouts: 'Bitirilen dizilimler', peg1: 'Tek çivi kaldı' },
  };
  const plx = (k, v) => { let s = (PLX[lang] || PLX.en)[k]; if (s == null) s = PLX.en[k] || k; if (v) s = s.replace(/\{(\w+)\}/g, (_, x) => v[x] != null ? v[x] : ''); return s; };
  const pYmd = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const pDate = (k, o) => { try { return new Date(k.length === 10 ? k + 'T12:00:00' : k).toLocaleDateString(lang, o || { month: 'short', day: 'numeric' }); } catch (e) { return k; } };
  const pDateY = k => pDate(k, { year: 'numeric', month: 'short', day: 'numeric' });
  const pHM = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? plx('hm', { h, m: m % 60 }) : plx('m', { m }); };
  // the game's own extra counts (shared/atlas.js READ): [key of the progress, icon, label]
  const PL_SPECIAL = [['shl', '🀄', 'layouts'], ['shn', '🔁', 'plays'], ['sgg', '🔁', 'plays'], ['sgp', '✨', 'perfect'], ['jbe', '🗝️', 'escapes'], ['jbp', '✨', 'perfect'], ['bj', '🂡', 'bj'], ['nat', '🌟', 'nat'], ['tie', '🤝', 'tie'],
    ['won', '💰', 'won'], ['cg', '🧠', 'good'], ['pb', '🎖️', 'badges'], ['vw', '🃏', 'types'], ['sdm', '🥇', 'medals']];
  // every number the page shows, gathered once
  function playData(g) {
    const pr = P[g.id] || {}, recs = recLoad(g.id).filter(r => r && r.res && r.t && r.mode !== 'pvp').sort((a, b) => a.t - b.t);
    const S = RTG[g.id] ? rtLoadG(g.id, '') : null, H = S ? S.hist.filter(h => h && h.t) : [];
    const DY = new Map(), day = k => { let e = DY.get(k); if (!e) DY.set(k, e = { g: 0, w: 0, dl: 0, s: 0 }); return e; };
    const hours = new Array(24).fill(0), dows = new Array(7).fill(0), ev = [];
    recs.forEach(r => ev.push({ t: r.t, w: r.res === 'w' }));
    const rtT = recs.filter(r => r.mode === 'rated').map(r => r.t);
    H.forEach(h => { if (!rtT.some(t => Math.abs(t - h.t) < 8000)) ev.push({ t: h.t, w: h.s === 1 }); });   // (a rated game the record list lacks — the AI rating keeps its own history)
    ev.forEach(e => { const d = new Date(e.t), x = day(pYmd(d)); x.g++; if (e.w) x.w++; hours[d.getHours()]++; dows[d.getDay()]++; });
    const ds = (pr.dl && pr.dl.ds) || [];
    ds.forEach(k => { if (!/^\d{4}-\d\d-\d\d$/.test(k)) return; day(k).dl++; dows[new Date(k + 'T12:00:00').getDay()]++; });
    const T = window.AtlasPlaytime ? AtlasPlaytime.read(g.id) : { d: {}, h: {} }; let secs = 0;
    for (const k in T.d) { const s = +T.d[k] || 0; if (!s || !/^\d{4}-\d\d-\d\d$/.test(k)) continue; secs += s; day(k).s += s; dows[new Date(k + 'T12:00:00').getDay()] += s / 600; }
    for (const h in T.h) if (hours[h] != null) hours[h] += (+T.h[h] || 0) / 600;
    for (const [k, e] of DY) { e.sc = e.g + e.dl + e.s / 600; if (e.sc <= 0) DY.delete(k); }
    const keys = [...DY.keys()].sort(), today = pYmd(Date.now());
    let cur = 0; { let d = new Date(today + 'T12:00:00'); if (!DY.has(today)) d.setDate(d.getDate() - 1); while (DY.has(pYmd(d))) { cur++; d.setDate(d.getDate() - 1); } }
    let best = 0, run = 0, prev = null; keys.forEach(k => { const p = prev && pYmd(new Date(prev + 'T12:00:00').getTime() + 864e5); run = p === k ? run + 1 : 1; best = Math.max(best, run); prev = k; });
    return { pr, recs, S, DY, keys, today, cur, best, hours, dows, secs, ds };
  }
  // the play calendar: one column a week (Sunday on top), 26 weeks (phones: the last 16), the month over its first week; a tap / hover reads the day out
  function playCal(D) {
    const W = 26, end = new Date(D.today + 'T12:00:00'), start = new Date(end); start.setDate(start.getDate() - end.getDay() - (W - 1) * 7);
    const mx = Math.max(1, ...[...D.DY.values()].map(e => e.sc)), lv = sc => !sc ? 0 : sc >= mx * .75 ? 4 : sc >= mx * .45 ? 3 : sc >= mx * .2 ? 2 : 1;
    const wd = i => { try { return new Date(2026, 10, 1 + i).toLocaleDateString(lang, { weekday: 'narrow' }); } catch (e) { return ''; } };   // (2026-11-01 was a Sunday)
    let h = '', n = 0, inW = 0; const d = new Date(start);
    for (let w = 0; w < W; w++) {
      let cells = '', mon = '';
      for (let i = 0; i < 7; i++) {
        const k = pYmd(d), e = D.DY.get(k), fut = d > end;
        if (d.getDate() === 1 || (w === 0 && i === 0)) mon = pDate(k, { month: 'short' });
        if (!fut && e) { inW++; }
        const tip = fut ? '' : `${pDate(k, { month: 'short', day: 'numeric', weekday: 'short' })}${k === D.today ? ' · ' + plx('today') : ''}|${e ? [e.g ? t('rec.games', { n: e.g }) + (e.w ? ` (${e.w}${t('rec.w')})` : '') : '', e.dl ? '📅 ' + t('pg.dl') : '', e.s >= 60 ? '⏱ ' + pHM(e.s) : ''].filter(Boolean).join(' · ') : plx('none')}`;
        cells += fut ? '<i class="fu"></i>' : `<i class="l${lv(e && e.sc)}${k === D.today ? ' td' : ''}" data-tip="${esc(tip)}"></i>`;
        d.setDate(d.getDate() + 1); n++;
      }
      h += `<span class="wk${w < W - 16 ? ' o' : ''}"><b>${esc(mon)}</b>${cells}</span>`;
    }
    const mk = D.today.slice(0, 7), mN = D.keys.filter(k => k.startsWith(mk)).length;
    const first = D.keys[0];
    return `<section class="card pcal"><h4>🗓️ ${esc(plx('cal'))}<em class="prd" aria-live="polite"></em></h4>
      <div class="pcg"><span class="wd">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i>${i % 2 ? esc(wd(i)) : ''}</i>`).join('')}</span><div class="pcw">${h}</div></div>
      <div class="pcf"><span class="pst">${D.cur ? `<span>🔥 <b>${esc(plx('now', { n: D.cur }))}</b></span>` : ''}${D.best > 1 ? `<span>👑 ${esc(t('rec.bestRun', { n: D.best }))}</span>` : ''}<span>📆 ${esc(plx('month', { n: mN }))}</span>${first ? `<span>🌱 ${esc(plx('first'))} ${esc(pDateY(first))}</span>` : ''}</span>
        <span class="plg">${esc(plx('less'))}<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>${esc(plx('more'))}</span></div></section>`;
  }
  // when: the weekdays as columns, and a 24-hour clock of radial bars with the player's type in the middle
  function playWhen(D) {
    const dv = D.dows, dm = Math.max(...dv), tot = dv.reduce((a, b) => a + b, 0); if (!tot) return '';
    const wdS = i => { try { return new Date(2026, 10, 1 + i).toLocaleDateString(lang, { weekday: 'short' }); } catch (e) { return ''; } }, wdL = i => { try { return new Date(2026, 10, 1 + i).toLocaleDateString(lang, { weekday: 'long' }); } catch (e) { return ''; } };
    const top = dv.indexOf(dm);
    const bars = dv.map((v, i) => `<span class="pdb${i === top ? ' top' : ''}${i === 0 ? ' su' : i === 6 ? ' sa' : ''}"><em>${v ? Math.round(v / tot * 100) + '%' : ''}</em><i style="height:${Math.max(v ? 6 : 2, v / dm * 100)}%"></i><b>${esc(wdS(i))}</b></span>`).join('');
    const hv = D.hours, hm = Math.max(...hv), ht = hv.reduce((a, b) => a + b, 0);
    let clock = '';
    if (ht) {
      const band = [[5, 11, 'morning', '🌅'], [11, 17, 'day', '☀️'], [17, 21, 'eve', '🌇'], [21, 29, 'night', '🌙']], bs = band.map(([a, b]) => { let s = 0; for (let x = a; x < b; x++) s += hv[x % 24]; return s; }), bi = bs.indexOf(Math.max(...bs)), B = band[bi];
      const col = hr => hr >= 5 && hr < 11 ? '#ffb347' : hr >= 11 && hr < 17 ? '#ffc928' : hr >= 17 && hr < 21 ? '#ff7f6b' : '#6c7cf0';
      const C = 100, r0 = 40, r1 = 92;
      let wedges = '';
      for (let i = 0; i < 24; i++) {
        const v = hv[i]; const r = r0 + 3 + (r1 - r0 - 3) * (v / (hm || 1)), a0 = (i / 24) * Math.PI * 2 - Math.PI / 2 + .035, a1 = ((i + 1) / 24) * Math.PI * 2 - Math.PI / 2 - .035;
        const P_ = (rr, a) => `${(C + rr * Math.cos(a)).toFixed(1)},${(C + rr * Math.sin(a)).toFixed(1)}`;
        wedges += `<path d="M${P_(r0, a0)} L${P_(v ? r : r0 + 3, a0)} A${v ? r : r0 + 3},${v ? r : r0 + 3} 0 0 1 ${P_(v ? r : r0 + 3, a1)} L${P_(r0, a1)} A${r0},${r0} 0 0 0 ${P_(r0, a0)}z" fill="${v ? col(i) : '#ece6d8'}"><title>${i}:00–${i + 1}:00 · ${Math.round(v / ht * 100)}%</title></path>`;
      }
      const lab = [0, 6, 12, 18].map(hh => { const a = hh / 24 * Math.PI * 2 - Math.PI / 2; return `<text x="${(C + (r1 + 9) * Math.cos(a)).toFixed(1)}" y="${(C + (r1 + 9) * Math.sin(a) + 4).toFixed(1)}" text-anchor="middle">${hh}</text>`; }).join('');
      clock = `<div class="pclk"><svg viewBox="-10 -10 220 220" role="img" aria-label="${esc(plx('hour'))}"><circle cx="${C}" cy="${C}" r="${(r0 + r1) / 2}" fill="none" stroke="#f6f1e6" stroke-width="${r1 - r0}"/>${[0, 6, 12, 18].map(hh => { const a = hh / 24 * Math.PI * 2 - Math.PI / 2; return `<line x1="${(C + r0 * Math.cos(a)).toFixed(1)}" y1="${(C + r0 * Math.sin(a)).toFixed(1)}" x2="${(C + r1 * Math.cos(a)).toFixed(1)}" y2="${(C + r1 * Math.sin(a)).toFixed(1)}" stroke="#e6dfcf" stroke-width="1" stroke-dasharray="2 3"/>`; }).join('')}${wedges}${lab}<circle cx="${C}" cy="${C}" r="${r0 - 4}" fill="#fff"/></svg><span class="pct"><i>${B[3]}</i><b>${esc(plx(B[2]))}</b></span></div>`;
    }
    return `<section class="card pwhen"><h4>⏰ ${esc(plx('when'))}</h4><div class="pwg">
      <div class="pdw"><small>${esc(plx('dow'))}<em>${esc(plx('favDow', { d: wdL(top) }))}</em></small><div class="pdbs">${bars}</div></div>
      ${clock ? `<div class="phr"><small>${esc(plx('hour'))}</small>${clock}</div>` : ''}</div></section>`;
  }
  // how: a donut of the ways the game was played (games, puzzles, lessons …) with its legend
  function playMix(g, D) {
    const R = D.recs, pr = D.pr, c = f => R.filter(f).length;
    const segs = [['ai', '🤖', t('rec.m.ai'), c(r => r.mode === 'ai' && r.via !== '3d'), '#36b4ff'], ['t3d', '🎲', t('rec.m.t3d'), c(r => r.mode === 'ai' && r.via === '3d'), '#20a98b'],
      ['rated', '📈', t('rec.m.rated'), Math.max(c(r => r.mode === 'rated'), (D.S && D.S.n) || 0, (pr.rt && pr.rt.n) || 0), '#3b93ea'], ['online', '🌐', t('rec.m.online'), c(r => r.mode === 'online'), '#8d6bff'],
      ['pz', '🧩', pzLbl(g), pr.pz || 0, '#ff9f1a'], ['ls', '🎓', t('pg.ls'), pr.ls || 0, '#ff7fbe'], ['op', '📖', t('pg.op'), pr.op || 0, '#b07a4f'], ['dl', '📅', t('pg.dl'), (pr.dl && pr.dl.days) || 0, '#ff5d5d'],
      ['hd', '🃏', t('rec.hands'), pr.hd || 0, '#3ccf91'], ['sw', '✅', t('rec.solved'), pr.sw || 0, '#e0b400']].filter(s => s[3] > 0);
    if (segs.length < 2) return '';
    const tot = segs.reduce((a, s) => a + s[3], 0), C = 2 * Math.PI * 42; let off = 0;
    const arcs = segs.map(s => { const L = s[3] / tot * C, gap = segs.length > 1 ? Math.min(2.2, L * .3) : 0, a = `<circle r="42" cx="60" cy="60" fill="none" stroke="${s[4]}" stroke-width="16" stroke-dasharray="${(L - gap).toFixed(2)} ${(C - L + gap).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"><title>${esc(s[2])} ${s[3].toLocaleString()}</title></circle>`; off += L; return a; }).join('');
    return `<section class="card pmix"><h4>🍩 ${esc(plx('mix'))}</h4><div class="pmg"><div class="pdn"><svg viewBox="0 0 120 120" aria-hidden="true"><circle r="42" cx="60" cy="60" fill="none" stroke="#f1ede4" stroke-width="16"/><g transform="rotate(-90 60 60)">${arcs}</g></svg><span><b>${tot.toLocaleString()}</b><small>${esc(plx('total'))}</small></span></div>
      <ul class="plgd">${segs.sort((a, b) => b[3] - a[3]).map(s => `<li><i style="background:${s[4]}"></i><span>${s[1]} ${esc(s[2])}</span><b>${s[3].toLocaleString()}</b><small>${s[3] / tot < .01 ? '<1' : Math.round(s[3] / tot * 100)}%</small></li>`).join('')}</ul></div></section>`;
  }
  // やりこみ: a ring for what has an end (puzzles, lessons), a big number for the rest
  function playYari(g, D) {
    const pr = D.pr, out = [];
    const ring = p => `<span class="pring" style="--p:${Math.max(0, Math.min(100, p)).toFixed(1)}"><b>${Math.floor(p)}<i>%</i></b></span>`;
    const card = (ic, k, v, sub, p, cls = '') => `<div class="card pyc${p != null ? ' hr' : ''} ${cls}">${p != null ? ring(p) : `<span class="ic">${ic}</span>`}<span class="md"><small>${p != null ? ic + ' ' : ''}${esc(k)}</small><b>${v}</b>${sub ? `<span class="sb">${sub}</span>` : ''}</span></div>`;
    const tot = g.total || {};
    if (tot.pz) out.push(card('🧩', pzLbl(g), `${(pr.pz || 0).toLocaleString()}<span>/ ${tot.pz.toLocaleString()}</span>`, pr.st ? `<span class="pstar">★ ${pr.st.toLocaleString()}<em>/ ${(tot.pz * 3).toLocaleString()}</em></span>` : '', (pr.pz || 0) / tot.pz * 100));
    else if (pr.pz) out.push(card('🧩', pzLbl(g), pr.pz.toLocaleString(), pr.st ? `<span class="pstar">★ ${pr.st.toLocaleString()}</span>` : ''));
    if (tot.ls) out.push(card('🎓', t('pg.ls'), `${pr.ls || 0}<span>/ ${tot.ls}</span>`, '', (pr.ls || 0) / tot.ls * 100));
    else if (pr.ls) out.push(card('🎓', t('pg.ls'), pr.ls));
    if (pr.op) out.push(card('📖', t('pg.op'), pr.op));
    if (pr.dl && pr.dl.days) out.push(card('📅', t('pg.dl'), esc(t('pg.days', { n: pr.dl.days })), [pr.dl.streak ? `🔥 ${pr.dl.streak}` : '', pr.dl.best ? esc(t('rec.bestRun', { n: pr.dl.best })) : ''].filter(Boolean).join(' · ')));
    if (pr.p3 && pr.p3.n) out.push(card('🎲', t('rec.m.t3d'), esc(t('rec.wins', { n: pr.p3.w + (pr.p3.sw || 0) })), [esc(t('rec.games', { n: pr.p3.n })), pr.p3.best ? esc(t('rec.bestLv', { n: pr.p3.best })) : ''].filter(Boolean).join(' · ')));
    if (pr.rt && pr.rt.n && !(D.S && D.S.n)) out.push(card('📈', t('pg.rt'), pr.rt.r != null ? 'R ' + pr.rt.r : pr.rt.n, esc(t('rec.games', { n: pr.rt.n }))));
    if (pr.hd) out.push(card('🃏', t('rec.hands'), pr.hd.toLocaleString()));
    if (pr.sw) out.push(card('✅', t('rec.solved'), pr.sw.toLocaleString(), pr.sb ? esc(t('rec.best', { n: pr.sb })) : ''));
    if (pr.pg && pr.pg.g1) out.push(card('📍', plx('peg1'), pr.pg.g1));
    const seen = new Set(); PL_SPECIAL.forEach(([k, ic, lb]) => { const v = pr[k]; if (v > 0 && !seen.has(lb)) { seen.add(lb); out.push(card(ic, plx(lb), v.toLocaleString())); } });
    return out.length ? `<h4>💪 ${esc(plx('yari'))}${pr.pct != null ? `<em>${esc(t('pg.pct'))} ${pr.pct}%</em>` : ''}</h4><div class="pyari">${out.join('')}</div>` : '';
  }
  // highlights: the best moments, each a card with its picture (emoji on a coloured disc) and its day
  function playHl(g, D) {
    const R = D.recs, wins = R.filter(r => r.res === 'w'), out = [];
    const card = (ic, col, k, v, sub) => `<div class="card phl" style="--hc:${col}"><span class="hi">${ic}</span><span class="md"><small>${esc(k)}</small><b>${esc(v)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}</span></div>`;
    const oppOf = r => String(r.opp || '').split(' · ')[0] || '—';
    if (wins.length) out.push(card('🥇', '#ffc928', plx('firstWin'), oppOf(wins[0]), pDateY(pYmd(wins[0].t))));
    const lvOf = r => { const m = /^(?:ai|rt):(\d+)/.exec(r.key || ''); return m ? +m[1] : -1; };
    const top = wins.filter(r => lvOf(r) >= 0).sort((a, b) => lvOf(b) - lvOf(a) || a.t - b.t)[0];
    if (top) out.push(card('👑', '#8d6bff', plx('topWin'), oppOf(top), pDateY(pYmd(top.t))));
    else if (D.pr.p3 && D.pr.p3.best) out.push(card('👑', '#8d6bff', plx('topWin'), 'AI Lv.' + D.pr.p3.best, ''));
    const wn = wins.filter(r => r.n > 0).sort((a, b) => a.n - b.n || a.t - b.t)[0];
    if (wn) out.push(card('⚡', '#36b4ff', plx('fastWin'), t('rec.moves', { n: wn.n }), `${oppOf(wn)} · ${pDate(pYmd(wn.t))}`));
    const ln = R.filter(r => r.n > 0).sort((a, b) => b.n - a.n || a.t - b.t)[0];
    if (ln && (!wn || ln !== wn)) out.push(card('🐢', '#20a98b', plx('longest'), t('rec.moves', { n: ln.n }), `${oppOf(ln)} · ${pDate(pYmd(ln.t))}`));
    let bs = 0, run = 0; R.forEach(r => { if (r.res === 'w') { run++; bs = Math.max(bs, run); } else if (r.res === 'l') run = 0; });
    if (bs >= 2) out.push(card('🔥', '#ff7f3f', t('rec.best', { n: '' }).replace(/[\s:：]+$/, '').trim(), t('rec.wins', { n: bs }), ''));
    const opp = new Map(); R.forEach(r => { const k = oppOf(r); const e = opp.get(k) || { n: 0, w: 0, l: 0 }; e.n++; if (r.res === 'w') e.w++; else if (r.res === 'l') e.l++; opp.set(k, e); });
    const rv = [...opp.entries()].sort((a, b) => b[1].n - a[1].n)[0];
    if (rv && rv[1].n >= 3) out.push(card('🤝', '#ff7fbe', plx('rival'), rv[0], `${t('rec.games', { n: rv[1].n })} · ${rv[1].w}${t('rec.w')} ${rv[1].l}${t('rec.l')}`));
    const bd = [...D.DY.entries()].sort((a, b) => b[1].sc - a[1].sc || (a[0] < b[0] ? 1 : -1))[0];
    if (bd && D.keys.length >= 2) out.push(card('🎉', '#ff5d5d', plx('busiest'), pDateY(bd[0]), [bd[1].g ? t('rec.games', { n: bd[1].g }) : '', bd[1].dl ? t('pg.dl') : '', bd[1].s >= 60 ? pHM(bd[1].s) : ''].filter(Boolean).join(' · ')));
    if (D.S && D.S.n) { const b = Math.max(D.S.r, ...D.S.hist.filter(h => !h.fo).map(h => h.r)); out.push(card('📈', '#3b93ea', plx('bestR'), 'R ' + b, t('rec.games', { n: D.S.n }))); }
    return out.length ? `<h4>✨ ${esc(plx('hl'))}</h4><div class="phls">${out.join('')}</div>` : '';
  }
  // milestones: the first game, the 10th, 50th …, the first win, the first daily puzzle — a line of dots, oldest first
  function playMiles(D) {
    const R = D.recs, M = [];
    if (R.length) M.push([R[0].t, '🌱', plx('mFirst')]);
    [10, 50, 100, 200, 300, 500].forEach(n => { if (R.length >= n) M.push([R[n - 1].t, '🏁', plx('mNth', { n })]); });
    const w = R.find(r => r.res === 'w'); if (w) M.push([w.t, '🥇', plx('firstWin')]);
    const d0 = D.ds.filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort()[0]; if (d0) M.push([new Date(d0 + 'T12:00:00').getTime(), '📅', plx('mDl')]);
    if (M.length < 2) return '';
    M.sort((a, b) => a[0] - b[0]);
    return `<h4>👣 ${esc(plx('miles'))}</h4><div class="card pmil"><ol>${M.map(([tm, ic, lb]) => `<li><span class="mi">${ic}</span><b>${esc(lb)}</b><small>${esc(pDateY(pYmd(tm)))}</small></li>`).join('')}</ol></div>`;
  }
  function playHtml(g, D) {
    if (!D.keys.length) return `<div class="pempty card">${g3(g)}<p>${esc(plx('empty'))}</p></div>${playYari(g, D)}`;   // (nothing played yet: the picture and a word, then what there is to do)
    return `${playYari(g, D)}${playCal(D)}<div class="pduo">${playWhen(D)}${playMix(g, D)}</div>${playHl(g, D)}${playMiles(D)}`;
  }
  // the calendar's readout: the day under the pointer (or tapped); today at first
  function playBind(ov) {
    const c = ov.querySelector('.pcal'); if (!c) return;
    const rd = c.querySelector('.prd'), show = el => { const [a, b] = (el.dataset.tip || '').split('|'); rd.innerHTML = `<b>${esc(a)}</b> ${esc(b || '')}`; c.querySelectorAll('.pcw i.on').forEach(x => x.classList.remove('on')); el.classList.add('on'); };
    const td = c.querySelector('.pcw i.td'); if (td) show(td);
    c.querySelectorAll('.pcw i[data-tip]').forEach(el => { el.onpointerenter = () => show(el); el.onclick = () => show(el); });
    const pw = c.querySelector('.pcw'); if (pw) pw.scrollLeft = pw.scrollWidth;
  }
  function closeRec() { const ov = $('recOv'); if (ov) ov.classList.remove('on'); }
  function renderRec(g, fresh) {
    // レート戦 has a tab of its own (2026-11-10): the rated games (the full game's record — shared with the 3D table) leave 戦績
    const rtOn = !!RTG[g.id], all = recLoad(g.id).filter(r => r && r.res && r.mode !== 'pvp' && !(rtOn && (r.mode === 'rated' || r.mode === 'online'))), ov = $('recOv');
    const versus = all.length || (g.tags || []).some(x => x === 'ai' || x === 'online' || x === 'rated') || !!(window.Atlas3D && Atlas3D[g.id]) || !!(window.AtlasLazy && AtlasLazy.hasPlay(g.id));   // a game with opponents (puzzles / solo games: no empty record box)
    const has = { ai: all.some(r => r.mode === 'ai'), rated: all.some(r => r.mode === 'rated'), online: all.some(r => r.mode === 'online'), t3d: all.some(r => r.via === '3d') };
    const VA = window.Atlas3D && Atlas3D[g.id] && Atlas3D[g.id].variants, vnm = new Map();
    all.forEach(r => { const k = recVOf(r); if (!vnm.has(k) || r.vn) vnm.set(k, r.vn || vnm.get(k) || (VA ? VA.name(k === 'hon' ? '' : k, lang) : k)); });
    const vkeys = [...vnm.keys()]; if (VA) vkeys.sort((a, b) => (VA.list.indexOf(a === 'hon' ? '' : a) + 1 || 99) - (VA.list.indexOf(b === 'hon' ? '' : b) + 1 || 99));
    if (recVar !== 'all' && !vnm.has(recVar)) recVar = 'all';
    const LM = recMode === 'all' ? all : recMode === 't3d' ? all.filter(r => r.via === '3d') : all.filter(r => r.mode === recMode);
    const L = recVar === 'all' ? LM : LM.filter(r => recVOf(r) === recVar);
    const cnt = A => { const n = { w: 0, l: 0, d: 0 }; A.forEach(r => { n[r.res] = (n[r.res] || 0) + 1; }); return n; };
    const n = cnt(L), tot = n.w + n.l + n.d, wr = tot ? Math.round(n.w / Math.max(1, n.w + n.l) * 100) : 0;
    let best = 0, run = 0; L.forEach(r => { if (r.res === 'w') { run++; best = Math.max(best, run); } else if (r.res === 'l') run = 0; }); const cur = run;
    const pr = P[g.id] || {}, tiles = [];   // [icon, label, value, sub, done/all for a bar]
    if (g.total.pz) tiles.push(['🧩', pzLbl(g), (pr.pz || 0).toLocaleString(), '/ ' + g.total.pz.toLocaleString(), [pr.pz || 0, g.total.pz]]);
    if (g.total.ls) tiles.push(['🎓', t('pg.ls'), pr.ls || 0, '/ ' + g.total.ls, [pr.ls || 0, g.total.ls]]);
    if (pr.rt && pr.rt.n) tiles.push(['📈', t('pg.rt'), pr.rt.r != null ? pr.rt.r : pr.rt.n, pr.rt.r != null ? t('rec.games', { n: pr.rt.n }) : '']);
    if (pr.dl && pr.dl.days) tiles.push(['📅', t('pg.dl'), t('pg.days', { n: pr.dl.days }), pr.dl.best ? t('rec.bestRun', { n: pr.dl.best }) : '']);
    if (pr.hd) tiles.push(['🃏', t('rec.hands'), pr.hd.toLocaleString(), '']);
    if (pr.sw) tiles.push(['✅', t('rec.solved'), pr.sw.toLocaleString(), '']);
    if (pr.p3 && pr.p3.n) tiles.push(['🎲', t('rec.m.t3d'), t('rec.wins', { n: pr.p3.w + (pr.p3.sw || 0) }), pr.p3.best ? t('rec.bestLv', { n: pr.p3.best }) : '']);
    const achs = ACH.filter(a => a.gid === g.id).sort((a, b) => (b.done - a.done) || (a.done ? b.tier - a.tier : (b.have / b.need) - (a.have / a.need)));
    const ad = achs.filter(a => a.done).length, coinOf = A => A.reduce((s, a) => s + A_.TIER_COINS[a.tier], 0), cGot = coinOf(achs.filter(a => a.done)), cAll = coinOf(achs);
    // もうすぐ達成 (2026-12-01): the game's three nearest to done among those begun, one per series (3D盤で10勝 — not 10 · 50 · 100 together), above the full list
    const nk = new Set(), near = achs.filter(a => !a.done && a.have > 0).sort((a, b) => (b.have / b.need) - (a.have / a.need)).filter(a => !nk.has(a.key) && nk.add(a.key)).slice(0, 3);
    // the rating (its own page): the variants that have one
    const RV = rtOn && window.Atlas3D && Atlas3D[g.id] && Atlas3D[g.id].variants, rvks = [''];   // (one rating for every 種目, 2026-12-10: no 種目 switch)
    if (rtOn && !rvks.includes(recRtVar)) recRtVar = '';
    const S = rtOn ? rtLoadG(g.id, recRtVar) : null, sBest = S && S.hist.length ? Math.max(S.r, ...S.hist.filter(h => !h.fo).map(h => h.r)) : S ? S.r : 0;   // (fo: an old 種目 rating folded in — not this rating's)
    // the pages, at the side (PC) / along the top (phones): each with its own colour and a line of what it holds
    const PD = playData(g);   // (あそびの記録: the days, hours and highlights)
    const allN = cnt(all), allWr = allN.w + allN.l ? Math.round(allN.w / (allN.w + allN.l) * 100) : 0;
    const tabs = [['rec', '🏆', t('rec.title'), versus, all.length ? `${allN.w}${t('rec.w')} ${allN.l}${t('rec.l')}` : '—', all.length ? allWr : -1],
      ['rt', '📈', t('bv.m.rated'), rtOn, S && S.n ? 'R ' + S.r : '—', -1],
      ['play', '📊', t('rec.play'), tiles.length || PD.keys.length, PD.keys.length ? [t('pg.days', { n: PD.keys.length }), PD.secs >= 60 ? pHM(PD.secs) : ''].filter(Boolean).join(' · ') : tiles.length ? `${tiles[0][1]} ${tiles[0][2]}` : '', -1],
      ['ach', '🏅', t('tab.ach'), achs.length, `${ad} / ${achs.length}`, achs.length ? Math.round(ad / achs.length * 100) : -1]].filter(x => x[3]);
    if (!tabs.some(x => x[0] === recTab)) recTab = tabs.length ? tabs[0][0] : 'rec';
    const modes = [['all', 1], ['ai', has.ai], ['rated', has.rated], ['online', has.online], ['t3d', has.t3d]].filter(x => x[1]).map(x => x[0]);
    const dd = (cls, label, items, attr, cur) => `<div class="rdd ${cls}"><button type="button" class="rddb" aria-haspopup="listbox" aria-expanded="false"><span>${esc(label)}</span><i>▾</i></button><div class="rddl" role="listbox" hidden>${items.map(([k, lb]) => `<button type="button" role="option" ${attr}="${esc(k)}" class="${k === cur ? 'on' : ''}">${esc(lb)}</button>`).join('')}</div></div>`;
    const vdd = vkeys.length > 1 ? dd('rddv', recVar === 'all' ? ALLV[lang] || ALLV.en : vnm.get(recVar), ['all', ...vkeys].map(k => [k, k === 'all' ? ALLV[lang] || ALLV.en : vnm.get(k)]), 'data-vv', recVar) : '';
    const mdd = modes.length > 1 ? dd('', t('rec.m.' + recMode), modes.map(k => [k, t('rec.m.' + k)]), 'data-m', recMode) : '';
    let hero = '', body = '';
    if (recTab === 'rec') {
      hero = `<span class="hic">🏆</span><span class="ht"><small>${esc(rx('tot'))}</small><b>${esc(t('rec.games', { n: tot }))}</b><span class="hk"><span>🔥 ${esc(t('rec.streak', { n: cur }))}</span><span>👑 ${esc(t('rec.best', { n: best }))}</span></span></span>${tot ? recRing(wr, wr + '<i>%</i>', t('rec.rate')) : ''}`;
      body = all.length ? `${vdd || mdd ? `<div class="rdds">${vdd}${mdd}</div>` : ''}
        <section class="card rsum"><div class="rnums"><div class="w"><b>${n.w}</b><span>${esc(t('rec.w'))}</span></div><div class="l"><b>${n.l}</b><span>${esc(t('rec.l'))}</span></div><div class="d"><b>${n.d}</b><span>${esc(t('rec.d'))}</span></div></div>
          ${L.length ? `<div class="rform"><small>${esc(rx('form'))}</small><span>${L.slice(-20).map(r => `<i class="${r.res}" title="${esc(t('rec.' + r.res))}"></i>`).join('')}</span></div>` : ''}</section>
        ${lvChart(L)}
        <h4>${esc(t('rec.recent'))}</h4>${recPaged(L.slice().reverse().map(r => `<div class="rr">${recChip(r.res)}<span class="ro2"><b>${esc(r.opp || '')}</b><small>${esc([r.vn, r.why, r.n ? t('rec.moves', { n: r.n }) : ''].filter(Boolean).join(' · '))}</small></span><span class="rm">${r.via === '3d' ? '🎲 ' : ''}${esc(t('rec.m.' + (r.mode === 'rated' ? 'rated' : r.mode === 'online' ? 'online' : 'ai')))}<small>${recDt(r.t)}</small></span></div>`))}`
        : `<div class="rempty card"><span>🏆</span><p>${esc(t('rec.none'))}</p></div>`;
    } else if (recTab === 'rt') {
      const vsw = rvks.length > 1 ? `<div class="rdds">${dd('rddrt', RV.name(recRtVar, lang), rvks.map(k => [k, RV.name(k, lang)]), 'data-rv', recRtVar)}</div>` : '';
      const rn = (S.w || 0) + (S.l || 0) + (S.d || 0), rwr = (S.w || 0) + (S.l || 0) ? Math.round((S.w || 0) / ((S.w || 0) + (S.l || 0)) * 100) : 0;
      hero = `<span class="hic">📈</span><span class="ht"><small>${esc(t('rec.rtNow'))}</small><b>R ${S.r}</b>${S.n ? `<span class="hk"><span>👑 ${esc(rx('best', { n: sBest }))}</span><span><em class="w">${S.w || 0}${esc(t('rec.w'))}</em> <em class="l">${S.l || 0}${esc(t('rec.l'))}</em>${S.d ? ` <em>${S.d}${esc(t('rec.d'))}</em>` : ''}</span></span>` : ''}</span>${rn ? recRing(rwr, rwr + '<i>%</i>', t('rec.rate')) : ''}`;
      body = rtHtml(g, S, vsw, S.n || S.hist.length ? `<div class="rtrs"><button type="button" class="rtrsb"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 6.2A5 5 0 1 1 3 9.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M2.6 2.6v3.9h3.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(RSL[lang] || RSL.en)}</button></div>` : '');   // (レートのリセット 2026-12-09: the AI's rating of this game / 種目 — the online games stay)
    } else if (recTab === 'play') {
      const pa = PROP_ART[g.id], pc = pa ? `<img class="hpc" src="../images/atlas/p-${pa[0]}.webp?v=6" alt="" decoding="async">` : '';
      hero = `<span class="hic">📊</span><span class="ht"><small>${esc(plx('days'))}</small><b>${esc(t('pg.days', { n: PD.keys.length }))}</b><span class="hk">${PD.secs >= 60 ? `<span>⏱ ${esc(plx('time'))} ${esc(pHM(PD.secs))}</span>` : ''}${PD.cur ? `<span>🔥 ${esc(plx('now', { n: PD.cur }))}</span>` : ''}${PD.keys.length ? `<span>🌱 ${esc(pDateY(PD.keys[0]))}</span>` : ''}</span></span>${pc}${PD.pr.pct != null ? recRing(PD.pr.pct, PD.pr.pct + '<i>%</i>', t('pg.pct')) : ''}`;
      body = playHtml(g, PD);
    } else {
      const card = a => `<div class="rac t${a.tier}${a.done ? ' done' : ''}"><span class="ic">${medalSvg(a.tier)}</span><span class="md"><b>${esc(achText(a))}</b><span class="pg"><span class="bar"><i style="width:${Math.min(100, a.have / a.need * 100)}%"></i></span><small>${Math.min(a.have, a.need).toLocaleString()} / ${a.need.toLocaleString()}</small></span></span><span class="cn">${a.done ? '✓ ' : '<i>¢</i>'}${A_.TIER_COINS[a.tier]}</span></div>`;
      hero = `<span class="hic">🏅</span><span class="ht"><b>${esc(t('tab.ach'))}</b><span class="hk"><span class="pot"><i>¢</i>${cGot.toLocaleString()} <small>/ ${cAll.toLocaleString()}</small></span></span></span>${recRing(achs.length ? ad / achs.length * 100 : 0, ad, '/ ' + achs.length)}`;
      body = `${near.length ? `<h4>${esc(t('ach.near'))}</h4><div class="rach rnear">${near.map(card).join('')}</div><h4>${esc(t('ach.all'))}</h4>` : ''}<div class="rach">${achs.filter(a => !near.includes(a)).map(card).join('')}</div>`;
    }
    const TC = { rec: g.color, rt: '#3b93ea', play: '#20a98b', ach: '#f0a00c' };
    const keep = !fresh && ov.querySelector('.rbd') && ov.dataset.tab === recTab ? ov.querySelector('.rbd').scrollTop : 0;
    ov.dataset.tab = recTab;
    ov.innerHTML = `<div class="recp${tabs.length > 1 ? ' tabbed' : ''}" data-tab="${recTab}" style="--c:${g.color};--tc:${TC[recTab]}">
      <aside class="rside"><div class="rhd">${g3(g)}<div class="rtt"><small>${esc(t('rec.title'))}</small><h3>${esc(gname(g))}</h3></div></div>
        ${tabs.length > 1 ? `<nav class="rtabs" role="tablist" style="--n:${tabs.length}">${tabs.map(([k, ic, lb, , sub, p]) => `<button type="button" role="tab" aria-selected="${k === recTab}" data-tab="${k}" style="--k:${TC[k]}"><span class="ti">${ic}</span><span class="tl"><b>${esc(lb)}</b><span class="tp">${p >= 0 ? `<span class="tb"><i style="width:${p}%"></i></span>` : ''}<small>${esc(sub)}</small></span></span></button>`).join('')}</nav>` : ''}
        ${achs.length ? `<button type="button" class="rcoin" data-tab="ach"><span class="rc">¢</span><span><small>${esc(rx('coins'))}</small><b>${cGot.toLocaleString()}<em> / ${cAll.toLocaleString()}</em></b></span></button>` : ''}</aside>
      <section class="rmain"><div class="rhero">${hero}</div><div class="rbd${fresh || ov.dataset.last !== recTab ? ' in' : ''}">${body}</div></section>
      <button type="button" class="rx" aria-label="${esc(t('bv.close'))}">✕</button>
    </div>`;
    ov.dataset.last = recTab;
    if (recTab === 'play') playBind(ov);
    const bd = ov.querySelector('.rbd'); if (keep) bd.scrollTop = keep;
    ov.querySelector('.rx').onclick = closeRec;
    ov.querySelectorAll('.rtabs [data-tab], .rcoin[data-tab]').forEach(b => b.onclick = () => { if (recTab === b.dataset.tab) return; recTab = b.dataset.tab; recMore = 0; try { SFX.tap && SFX.tap(); } catch (e) {} renderRec(g); });
    { const rb = ov.querySelector('.rtrsb'); if (rb) rb.onclick = () => { const v = recRtVar, k = rtKey(g.id, v);   // (shared/placement.js asks — the same dialog as the full games — and writes the fresh record)
      needPlacement().then(() => { if (window.Placement && Placement.ask) Placement.ask({ key: k, start: RTG[g.id].start, live: () => !!(rtCur && rtCur.gid === g.id && !rtCur.R.done && (rtCur.R.v || '') === v) }, () => { refresh(); renderRec(g); if (rtNowHook) try { rtNowHook(); } catch (e) {} }); }); }; }
    ov.querySelectorAll('.rmore').forEach(b => b.onclick = () => { recMore++; try { SFX.tap && SFX.tap(); } catch (e) {} renderRec(g); });
    ov.querySelectorAll('.rdd').forEach(dd => { const bt = dd.querySelector('.rddb'), ls = dd.querySelector('.rddl');
      bt.onclick = e => { e.stopPropagation(); const op = ls.hidden; ov.querySelectorAll('.rddl').forEach(x => { x.hidden = true; }); ls.hidden = !op; bt.setAttribute('aria-expanded', String(op)); };
      ls.onclick = e => { const b = e.target.closest('[data-m]'), v = e.target.closest('[data-vv]'), rv = e.target.closest('[data-rv]'); recMore = 0; if (b) { recMode = b.dataset.m; renderRec(g); } else if (v) { recVar = v.dataset.vv; renderRec(g); } else if (rv) { recRtVar = rv.dataset.rv; renderRec(g); } };
      ov.querySelector('.recp').addEventListener('click', e => { if (!dd.contains(e.target)) { ls.hidden = true; bt.setAttribute('aria-expanded', 'false'); } }); });
    // a chart's column: a tap shows its tooltip (phones; a mouse shows it on hover)
    ov.querySelectorAll('.rcc').forEach(c => c.onclick = () => { const on = c.classList.contains('on'); ov.querySelectorAll('.rcc.on').forEach(x => x.classList.remove('on')); if (!on) c.classList.add('on'); });
  }
  function itemCard(it, foot, extraCls = '') {
    return `<div class="card item r${it.rar} ${extraCls}" data-kind="${it.kind}" data-id="${it.id}"><span class="rar">${ART.RAR[it.rar]}</span>
      <div class="art">${ART.svg(it.id)}</div><div class="nm">${esc(iname(it))}</div><div class="kd">${t('kind.' + it.kind)}</div>${foot || ''}</div>`;
  }
  function avatar(size) { return ART.avatar(W.av, size); }

  /* ---------- HOME ---------- */
  const GLOGO = '<svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
  function renderAcc() {   // Google sign-in / account state, in every .accw host (home profile card, My Page on きせかえ)
    if (!window.AtlasAccount) return;
    const s = AtlasAccount.state(), when = s.last ? new Date(s.last).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) : '';
    document.querySelectorAll('.accw').forEach(host => {
      let el = host.querySelector('.acc'); if (!el) { el = document.createElement('div'); el.className = 'acc'; host.appendChild(el); }
      el.title = '';
      if (!s.available) { el.innerHTML = `<span>🔒 ${t('acc.soon')}</span>`; el.title = t('acc.note'); return; }
      if (!s.user) { el.dataset.u = ''; el.innerHTML = `<button class="gbtn" title="${esc(t('acc.note'))}">${GLOGO}${t('acc.in')}</button>`; el.querySelector('.gbtn').onclick = () => AtlasAccount.signIn(); return; }
      const st = s.syncing ? t('acc.syncing') : s.err ? t('acc.err') : '✓ ' + t('acc.synced') + ' ' + when, uk = lang + '|' + (s.user.email || s.user.name) + '|' + (s.user.photo || '');
      if (el.dataset.u === uk && el.querySelector('.st')) { const sp = el.querySelector('.st'); if (s.syncing) return; sp.className = 'st' + (s.err ? '' : ' ok'); sp.textContent = st; return; }   // (only the status words change: the photo isn't loaded again, and 「同期中…」 isn't flashed every 2 minutes)
      el.dataset.u = uk;
      el.innerHTML = `${s.user.photo ? `<img src="${esc(s.user.photo)}" alt="" referrerpolicy="no-referrer">` : ''}<span>${esc(s.user.email || s.user.name)}</span>
      <span class="st${s.err ? '' : ' ok'}">${esc(st)}</span><button class="btn sm ghost">${t('acc.out')}</button>`;
      el.querySelector('.btn').onclick = () => AtlasAccount.signOut();
    });
  }
  if (window.AtlasAccount) {
    AtlasAccount.on(() => renderAcc());
    // (the 2-minute cloud sync: the page is drawn again only when what it shows changed — it made the home jump every 2 minutes, 2026-11-11)
    // (a synced name — and the games' name keys the sync may have brought back from another device — go to every game again)
    window.addEventListener('atlas-synced', () => { const w = A_.load(); if (w.name && A_.shareName) A_.shareName(w.name, true); const sg = lsSig(); if (sg === renderSig) return; W = A_.load(); refresh(); if (!session) render(page); });
    // when the name changes, fill it in from Google if empty
    // (ほしぞら takes the portal name only when signed in — shared/atlas.js shareName — so give it once the sign-in is known)
    AtlasAccount.on(st => { if (st.user && W.name && A_.shareName) A_.shareName(W.name, true); });
    AtlasAccount.on(st => { if (st.user && !W.name && st.user.name) { W.name = st.user.name.slice(0, 16); A_.save(W); if (A_.shareName) A_.shareName(W.name, true); ['nameIn', 'dpName'].forEach(id => { const ni = $(id); if (ni) ni.value = W.name; }); } });
  }
  // the pieces floating round the title (2026-12-09 ユーザー「掲載されてないゲームのコマも載るように。全部だとごちゃつくので今くらいの数を上限に、
  // ロードするたびにランダムに入れ替わる」): the 26 places stay as they were laid out ([x%, y%, width px, rotation]; phones show the first 17),
  // and every page load deals them a fresh random pick of the games, one piece each. PROP_ART: each game's piece(s)
  // (images/atlas/p-<name>.webp, made by atlas/tools/icons.html ?kind=piece&id=<name> from atlas/icons3d.js PIECES — a new game gets its own
  // piece there and a line here); a game with several draws one of them.
  const PROP_SLOTS = [[22, 14, 84, 8], [6, 70, 96, 0], [20, 84, 104, -6], [92, 20, 86, 10], [33, 92, 70, 0], [9, 22, 92, -12], [80, 88, 88, -8], [95, 64, 86, 10],
    [61, 8, 74, 0], [66, 92, 80, 6], [3, 45, 80, -14], [45, 10, 66, 0], [78, 10, 58, 0], [97, 40, 72, 0], [50, 95, 66, 0], [33, 9, 50, 0], [89, 82, 58, 10],
    [12, 95, 56, -8], [14, 36, 52, 0], [87, 32, 50, 0], [73, 22, 56, 0], [27, 26, 56, 0], [86, 58, 60, -10], [4, 9, 54, 0], [15, 60, 58, -8], [97, 92, 50, 0]];
  const PROP_ART = { shogi: ['shogi'], chess: ['knightB', 'knight', 'pawn'], reversi: ['disc'], xiangqi: ['xq'], janggi: ['jg'], go: ['stoneB'], gomoku: ['stoneW'],
    backgammon: ['die', 'bgChecker'], checkers: ['king'], solitaire: ['card'], baccarat: ['cardH'], poker: ['chip'], ugolki: ['gzhel', 'gzhelB'], ur: ['urPiece'],
    connect4: ['c4'], agon: ['agonQueen'], fanorona: ['woodBall'], tafl: ['taflKing'], mancala: ['gem', 'gem2'], sudoku: ['tile'], samegame: ['block'],
    alquerque: ['coin'], hex: ['hexRed'], jailbreak: ['key'], dots: ['dotBar'], morris: ['checker'] };
  ['speedsudoku', 'mathcross', 'slither', 'hitofude', 'mines', 'nobiru', 'hashi', 'quilt', 'pearl', 'potion', 'gallery', 'hotaru', 'camp', 'sumcross', 'zeroone', 'cube4', 'blackhole', 'neonmirror', 'vanished', 'hitblow', 'peg', 'diamond',
    'konane', 'patolli', 'senet', 'latrunculi', 'chaturaji', 'amazons', 'breakthrough', 'uttt', 'foxgeese', 'domino', 'golf', 'icereversi', 'molereversi', 'ludo', 'carrom',
    'crokinole', 'hockey', 'botao', 'blackjack', 'guandan', 'hearts', 'liarsdice', 'bridge', 'hanafuda', 'riichi', 'gbmj', 'shanghai'].forEach(id => { PROP_ART[id] = [id]; });
  const PROPS = (() => {   // [piece image, game, x%, y%, width px, rotation] — dealt once per page load (a redraw keeps the same pieces)
    const ids = A_.GAMES.map(g => g.id).filter(id => PROP_ART[id]), pick = a => a[Math.random() * a.length | 0];
    for (let i = ids.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [ids[i], ids[k]] = [ids[k], ids[i]]; }
    return PROP_SLOTS.slice(0, ids.length).map((sl, i) => [pick(PROP_ART[ids[i]]), ids[i], ...sl]);
  })();
  // title emblem: a compass seal (the "atlas") with ring lettering and a swallow-tail ribbon
  const TF = 'RocknRoll One';   // title face: characterful but stays legible (Dela Gothic crushed the dakuten)
  function emblem(main, pre, n) {
    const ring = 'WORLD BOARD GAME ATLAS ✦ 世界のボドゲ大百科 ✦ WORLD BOARD GAME ATLAS ✦ 世界のボドゲ大百科 ✦ ';
    const cjk = /[\u3000-\u9fff\uac00-\ud7af]/.test(main);
    const big = cjk ? (main.length <= 5 ? 76 : Math.max(30, Math.round(380 / (main.length * .92)))) : 56;   // (Latin etc.: start large, fitTitle shrinks it to the ribbon)
    const pts = (len, w) => [0, 90, 180, 270].map(a => `<path d="M320 ${200 - len}L${320 + w} 200H${320 - w}z" transform="rotate(${a} 320 200)"/>`).join('');
    // three layers (2026-11-12, GPU): the black disc, the turning ring of text, and the rest on top. The ring turns as a CSS
    // transform of its own layer (the compositor moves the picture; the old SMIL turn re-drew the whole emblem — and its drop
    // shadow — every frame), and the shadows sit on the two still layers, drawn once
    return `<svg class="ttlBase" viewBox="0 0 640 400" aria-hidden="true"><circle cx="320" cy="200" r="176" fill="#111"/></svg>
      <span class="ttlRing"><svg viewBox="0 0 640 400" aria-hidden="true"><defs><path id="ringP" d="M320 200m-153 0a153 153 0 1 1 306 0a153 153 0 1 1-306 0"/></defs>
      <g><text font-family="Fredoka,'Zen Maru Gothic',sans-serif" font-weight="700" font-size="15.5" letter-spacing="3.2" fill="#fff"><textPath href="#ringP" textLength="955" lengthAdjust="spacing">${ring}</textPath></text></g>
      </svg></span><svg class="ttlTop" viewBox="0 0 640 400" role="img" aria-hidden="true">
      <circle cx="320" cy="200" r="136" fill="#fff"/>
      <circle cx="320" cy="200" r="128" fill="none" stroke="#111" stroke-width="2" stroke-dasharray="3 5"/>
      <g fill="#111" opacity=".16">${pts(118, 22)}</g>
      <g fill="#111" transform="rotate(45 320 200)" opacity=".1">${pts(92, 16)}</g>
      <g fill="#111">${[0, 90, 180, 270].map(a => `<path d="M320 ${200 - 124}L320 200H${320 - 22}z" transform="rotate(${a} 320 200)"/>`).join('')}</g>
      <!-- ribbon -->
      <path d="M40 160H600L580 205L600 250H40L60 205Z" fill="#111" transform="translate(8 8)"/>
      <path d="M40 160H600L580 205L600 250H40L60 205Z" fill="#fff" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
      <path d="M86 172H554M86 238H554" stroke="#111" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>
      ${pre ? `<rect class="ttlPreBox" x="268" y="112" width="104" height="38" rx="6" fill="#111"/><text class="ttlPre" x="320" y="139" text-anchor="middle" font-family="'${TF}',sans-serif" font-size="22" letter-spacing="1" fill="#fff">${esc(pre)}</text>` : ''}
      <text class="ttlMain" x="320" y="${205 + big * .36}" text-anchor="middle" font-family="'${TF}','Zen Maru Gothic',sans-serif" font-size="${big}" fill="#111" letter-spacing="${Math.round(big * .05)}">${esc(main)}</text>
      <g transform="translate(320 286)"><rect x="-66" y="-17" width="132" height="34" rx="17" fill="#111"/><text y="8" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="22" fill="#fff">${n}<tspan font-family="Fredoka,sans-serif" font-weight="700" font-size="13" dx="6" letter-spacing="2">GAMES</tspan></text></g>
      <!-- piece tips on the compass -->
      <g fill="#fff" stroke="#111" stroke-width="4">
        <g transform="translate(320 72) scale(.8)"><circle r="13"/><path d="M-12 30h24l-4-14h-16z"/></g>
        <g class="ttlTip" transform="translate(412 112) rotate(14) scale(.8)"><rect x="-15" y="-15" width="30" height="30" rx="7"/><circle cx="-6" cy="-6" r="2.6" fill="#111" stroke="none"/><circle cx="6" cy="6" r="2.6" fill="#111" stroke="none"/></g>
        <g class="ttlTip" transform="translate(228 112) rotate(-10) scale(.8)"><path d="M0-19l13 6 4 30h-34l4-30z"/></g>
      </g>
    </svg>`;
  }
  // SVG text doesn't always trigger web-font loading (iOS Safari) → load the title face explicitly, then redraw
  let tfReady = false;
  if (document.fonts && document.fonts.load) document.fonts.load(`40px "${TF}"`, 'ボドゲ大百科世界の').then(() => { tfReady = true; if (page === 'home') renderHero(true); }).catch(() => {});
  // the ribbon title must stay inside the ribbon in every language: measure it and shrink the font (never squeeze the glyphs)
  function fitTitle() {
    const pt = $('ttl').querySelector('.ttlPre'), pb = $('ttl').querySelector('.ttlPreBox');
    if (pt && pb && pt.getComputedTextLength) { const w = pt.getComputedTextLength(); if (w > 0) { const bw = Math.max(104, Math.round(w + 32)); pb.setAttribute('width', bw); pb.setAttribute('x', 320 - bw / 2); $('ttl').querySelectorAll('.ttlTip').forEach(g => g.style.display = bw > 150 ? 'none' : ''); } }   // (a wide tag would cover the piece and die tips beside it)
    const tx = $('ttl').querySelector('.ttlMain'); if (!tx || !tx.getComputedTextLength) return;
    const MAX = 430;   // (the ribbon's inner width between the dotted lines is 468)
    let fs = parseFloat(tx.getAttribute('font-size'));
    for (let i = 0; i < 4; i++) {
      const w = tx.getComputedTextLength(); if (!(w > MAX)) break;
      fs = Math.max(18, Math.floor(fs * MAX / w * 10) / 10);
      tx.setAttribute('font-size', fs); tx.setAttribute('letter-spacing', Math.round(fs * .05)); tx.setAttribute('y', (205 + fs * .36).toFixed(1));
    }
  }
  /* (2026-12-09 perf) measuring in the middle of a render (the title's width, the icon labels, the updates row's ends) laid the whole
     page out once per measure, between big innerHTML writes. These measures go to inFrame(key, f): all run together in the next
     frame, before it is drawn, after every write — the page is laid out once for all of them. */
  const inFrame = (() => { const q = new Map(); let r = 0;
    return (k, f) => { q.set(k, f); if (!r) r = requestAnimationFrame(() => { r = 0; const fs = [...q.values()]; q.clear(); fs.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }); }; })();
  const PHONE_HERO = matchMedia('(max-width: 759.98px)');   // (= innerWidth < 760, which lays the page out when read)
  function renderHero(titleOnly) {
    const ja = lang === 'ja', phone = PHONE_HERO.matches;
    // long titles put their first part in the tag above the ribbon (like 世界の in Japanese), so the ribbon keeps big letters
    const SPLIT = { ja: ['世界の', 'ボドゲ大百科'], fr: ['ATLAS MONDIAL', 'Jeux de société'], es: ['ATLAS MUNDIAL', 'Juegos de Mesa'], pt: ['ATLAS MUNDIAL', 'Jogos de Tabuleiro'],
      de: ['WELT', 'Brettspiel-Atlas'], id: ['ATLAS DUNIA', 'Permainan Papan'], tr: ['DÜNYA ATLASI', 'Masa Oyunları'], ru: ['АТЛАС', 'Настольные игры'],
      zh: ['世界', '桌游大全'], 'zh-TW': ['世界', '桌遊大百科'], ko: ['세계의', '보드게임 대전'], hi: ['विश्व', 'बोर्ड गेम एटलस'] }[lang];
    // a redraw (the font arrived, a sync / place change in the background) carries on where the old logo and pieces were:
    // the ring's turn and each piece's bob don't snap back to their start (a jolt), and a logo drawn while the window is
    // not in front / the hero is off screen starts paused (it used to turn on, unfocused, after such a redraw — 2026-11-11)
    const o = $('ttl').querySelector('.ttlRing'), ct = (() => { try { const a = o && o.getAnimations()[0]; return a ? a.currentTime : null; } catch (e) { return null; } })();
    $('ttl').innerHTML = emblem(SPLIT ? SPLIT[1] : t('title'), SPLIT ? SPLIT[0] : '', ALL_N());   // (2026-12-02 user: one number again, the games and the museum's playable exhibits together — 「58 GAMES」; 12-01's 「52 GAMES +6 MUSEUM」 read as too much)
    if (ct != null) { const r = $('ttl').querySelector('.ttlRing'); try { const a = r && r.getAnimations()[0]; if (a) a.currentTime = ct; } catch (e) {} }   // (only on a redraw: getAnimations lays the page out)
    svgSync();
    $('ttl').setAttribute('aria-label', t('title') + ' — World Board Game Atlas');
    inFrame('title', fitTitle);
    if (titleOnly && $('props').childElementCount) return;   // (the font arrived: only the title is redrawn, the pieces keep floating)
    const bob = [...$('props').querySelectorAll('.pp img')].map(i => { try { const a = i.getAnimations()[0]; return a ? a.currentTime : null; } catch (e) { return null; } });
    $('props').innerHTML = PROPS.filter((_, i) => !phone || i < 17).map(([img, gid, x, y, w, r], i) => `<span class="pp" data-g="${gid}" style="--x:${x}%;--y:${y}%;--w:${Math.round(w * (phone ? .44 : 1))}px;--r:${r}deg"><span class="pb"><img src="../images/atlas/p-${img}.webp?v=6" alt="" decoding="async"></span></span>`).join('');
    $('props').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { hop(b, true); SFX.shimmer(60); SFX.chime(290); setTimeout(() => openBoard(b.dataset.g), 380); });   // (the sparkle a game icon ends on when its board appears)
    startProps();
    if (bob.length) $('props').querySelectorAll('.pp img').forEach((i, k) => { try { const a = i.getAnimations()[0]; if (a && bob[k] != null) a.currentTime = bob[k]; } catch (e) {} });
  }
  /* floating pieces: bob + sway (CSS animations: the compositor draws them, no script runs — battery, 2026-11-10), random
     hops / spins (Web Animations, also on the compositor), and a little parallax that follows the pointer / phone tilt (a frame
     loop only while it is still moving). Paused while they cannot be seen (off the home page, scrolled away, the tab hidden or
     the window behind another, the 3D board over them). */
  let propRaf = 0, px = 0, py = 0, tx = 0, ty = 0, propEls = [], propHopT = 0, propVis = true, propObs = false;
  const propOn = () => !document.hidden && page === 'home' && document.hasFocus() && !$('bv').classList.contains('on') && propVis && propEls.length && propEls[0].isConnected;
  function propPar(now) {   // the parallax: eases towards the pointer / tilt, then stops
    propRaf = 0; if (!propOn()) return;
    px += (tx - px) * .08; py += (ty - py) * .08;
    propEls.forEach(el => el.style.setProperty('--pt', `${(-px * 26 * el._z).toFixed(1)}px, ${(-py * 18 * el._z).toFixed(1)}px`));
    if (Math.abs(tx - px) > .002 || Math.abs(ty - py) > .002) propRaf = requestAnimationFrame(propPar);
  }
  const propMove = () => { if (!propRaf && propOn()) propRaf = requestAnimationFrame(propPar); };
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; propMove(); }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma != null) { const a = Math.max(-.5, Math.min(.5, e.gamma / 60)), b = Math.max(-.5, Math.min(.5, (e.beta - 40) / 80)); if (Math.abs(a - tx) > .01 || Math.abs(b - ty) > .01) { tx = a; ty = b; propMove(); } } }, { passive: true });
  function hop(el, big) {   // a jump with a spin (and a squash at take-off / landing) on the piece's middle layer
    const pb = el && el.querySelector('.pb'); if (!pb || !pb.animate) return;
    const dir = big ? 1 : (el._ph % 2 > 1 ? 1 : -1), H = big ? 46 : 34, K = [];
    for (let i = 0; i <= 12; i++) {
      const k = i / 12; let y = -Math.sin(k * Math.PI) * H, r = dir * 360 * (1 - Math.pow(1 - k, 3)), sc = 1, sy = 1;
      if (k < .12) { sy = 1 - k * 2; sc = 1 + k; } else if (k > .88) { sy = 1 - (1 - k) * 1.6; }
      K.push({ offset: k, transform: `translateY(${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${sc.toFixed(3)}, ${(sc * sy).toFixed(3)})` });
    }
    pb.animate(K, { duration: big ? 650 : 900, easing: 'linear' });
  }
  function propSync() {   // pause / resume everything with the visibility
    const on = propOn(), box = $('props'); if (!box) return;
    box.classList.toggle('pz', !on); svgSync();
    clearTimeout(propHopT);
    if (on) { const next = () => { propHopT = setTimeout(() => { if (!propOn()) return; hop(propEls[Math.random() * propEls.length | 0]); next(); }, 900 + Math.random() * 1400); }; next(); propMove(); }
  }
  /* SVG (SMIL) animations — the logo's turning ring and a few icons: CSS animation-play-state doesn't reach them, so they are
     paused here: every one while the window is not in front (svgIdle), the logo's also while the hero can't be seen (as the
     pieces). paused ↔ running only when it changes; the time stands still while paused, so they go on where they stopped. */
  let svgIdle = false;
  function svgSync(list) {
    const hero = $('hero');
    (list || document.querySelectorAll('svg')).forEach(s => { if (!s || !s.pauseAnimations) return;
      const stop = svgIdle || (!!hero && hero.contains(s) && !propOn());
      try { if (stop !== s.animationsPaused()) { if (stop) s.pauseAnimations(); else s.unpauseAnimations(); } } catch (e) {} });
    const tt = $('ttl'); if (tt) tt.classList.toggle('pz', svgIdle || !propOn());   // (the logo's ring: a CSS animation, paused the same way)
  }
  function startProps() {
    cancelAnimationFrame(propRaf); propRaf = 0;
    if (!propObs) { propObs = true;
      try { AtlasVis.observer((el, on) => { propVis = on; propSync(); }).observe($('props')); } catch (e) {}   // (AtlasVis, not IntersectionObserver: atlas/vis.js says why)
      document.addEventListener('visibilitychange', propSync); addEventListener('focus', propSync); addEventListener('blur', () => setTimeout(propSync, 0));
      try { new MutationObserver(propSync).observe($('bv'), { attributes: true, attributeFilter: ['class'] }); } catch (e) {} }
    propEls = [...$('props').querySelectorAll('.pp')];
    propEls.forEach((el, i) => { el._ph = i * 1.7; el._z = .4 + (i % 4) * .2; const sp = .7 + (i % 5) * .12, per = 2 * Math.PI / sp;   // (the bob's speed and phase, as the JS bob had them)
      el.style.setProperty('--bd', per.toFixed(2) + 's'); el.style.setProperty('--bdl', (-(el._ph / sp) % per).toFixed(2) + 's'); });
    propSync();
  }
  // after load, in idle time: start the 3D table, then build every board ahead of time (one per idle slice),
  // so tapping an icon never has to build a board while the fly / smoke / sparkle effects are playing
  const idle = window.requestIdleCallback ? (f => requestIdleCallback(f, { timeout: 2500 })) : (f => setTimeout(f, 300));
  // (none of this runs while a popup / confetti is up: building the table and compiling shaders is long main-thread work
  // that made the login-bonus confetti hitch)
  const fxBusy = () => CF.run || $('ov').classList.contains('on');
  // (2026-12-02, memory) phones and tablets: nothing of this on the home page — the room (its tatami, shelves, cards: ~30–40 MB of
  // pictures) is built when the first board is opened (flyOpen / openBoard call initGL); the 3D core still loads in idle time
  const HOME_GL = !matchMedia('(pointer: coarse)').matches;
  const boot = () => HOME_GL && idle(() => {
    if (!glOK && fxBusy()) return setTimeout(boot, 700);
    if (!window.THREE && window.Atlas3DCore && !Atlas3DCore.ready) return Atlas3DCore().then(boot);   // (three.js and the table come after the page: atlas/index.html, 2026-12-01)
    if (!glOK) initGL(); if (!glOK) return;
    const q = A_.byUpdate().map(g => g.id);
    const next = () => { if (!q.length) return; idle(() => { const id = q.shift(); if ($('bv').classList.contains('on') || flying || fxBusy()) { q.unshift(id); return setTimeout(next, 600); } try { warm(id); } catch (e) {} if (TG) TG.idle([id]).then(next); else next(); }); };
    setTimeout(next, 400);
  });
  boot();
  // (2026-12-10 ユーザー「スマホで盤をすぐ表示する」の続き) phones: the room is made while the list of games is on screen (3 s of it, the
  // page idle) — the board tapped next then has no room to build (≈1.5–2 s on a phone). Only on the ゲーム page: the home stays as light
  // as before (HOME_GL). Not while a board / popup is up or an icon flies; ?noprerm turns it off.
  // (2026-12-10 ユーザー「ホームがガタついたりしない限りはホームでも作って良い」) the home too. Building the room is one long piece of
  // main-thread work (≈0.3–0.6 s on a phone): it waits till nobody has touched / scrolled the page for PRE_QUIET ms, so it never lands
  // in the middle of a scroll or a tap
  var preT = 0, preIn = 0, preCtx = false;
  var PRE_QUIET = 2500, PRE_PG = { games: 1 };   // (2026-12-10 ユーザー「スマホ：トップページのロードが重くなりました」: the home is left out again)
  ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'].forEach(ev => addEventListener(ev, () => { preIn = performance.now(); }, { passive: true, capture: true }));
  function preRoom(ms = 3000) {
    if (HOME_GL || glOK || /[?&]noprerm\b/.test(location.search)) return;
    clearTimeout(preT);
    const ok = () => !glOK && PRE_PG[page];
    const busyNow = () => document.hidden || $('bv').classList.contains('on') || flying || fxBusy() || performance.now() - preIn < PRE_QUIET;
    preT = setTimeout(() => idle(() => {
      if (!ok()) return;
      if (busyNow()) return preRoom(1200);   // (a popup / the welcome up, a finger on the page: later)
      // in two quiet moments: the WebGL context first, then the room (each holds the page about half as long as the whole did)
      const go = () => { if (!ok()) return; if (busyNow()) return preRoom(1200);
        if (Table3D.preContext && !preCtx) { preCtx = true; try { Table3D.preContext(); } catch (e) {} return preRoom(600); }
        try { initGL(true); } catch (e) {} };
      if (!window.THREE && window.Atlas3DCore) Atlas3DCore().then(() => idle(go), () => {}); else go();
    }), ms);
  }


  // ‹ › buttons page the recent-updates row (one card step; hidden at either end)
  function updNav() {
    const row = $('updRow'), pv = $('updPrev'), nx = $('updNext'); if (!row || !pv) return;
    const rtl = document.documentElement.dir === 'rtl';   // (the page's direction: getComputedStyle here re-styled the page mid-render)
    const step = () => { const c = row.querySelector('.ut'); return c ? c.offsetWidth + 16 : row.clientWidth * .8; };
    const sync = () => { const max = row.scrollWidth - row.clientWidth - 2, x = Math.abs(row.scrollLeft); pv.hidden = x < 10; nx.hidden = x >= max - 8; };
    pv.onclick = () => row.scrollBy({ left: (rtl ? 1 : -1) * step(), behavior: 'smooth' });
    nx.onclick = () => row.scrollBy({ left: (rtl ? -1 : 1) * step(), behavior: 'smooth' });
    row.onscroll = () => requestAnimationFrame(sync);
    if (!updNav.ro && window.ResizeObserver) { updNav.ro = new ResizeObserver(() => sync()); updNav.ro.observe(row); }
    inFrame('updNav', sync); setTimeout(sync, 300);
  }
  // portal features that can appear in the recent-updates row (UPDATES lines with the id tab:<page>)
  const FEAT = { ach: { color: '#d79a1c', art: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20120%20100%22%3E%3Cpath%20d%3D%22M48%2014h8l6%2024h-12zM72%2014h-8l-6%2024h12z%22%20fill%3D%22%23ff6b6b%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2260%22%20r%3D%2226%22%20fill%3D%22%23d79a1c%22%2F%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2258%22%20r%3D%2222%22%20fill%3D%22%23ffd84d%22%2F%3E%3Cpath%20d%3D%22M60%2043l4.6%209.4%2010.4%201.5-7.5%207.3%201.8%2010.3L60%2066.6l-9.3%204.9%201.8-10.3-7.5-7.3%2010.4-1.5z%22%20fill%3D%22%23fff%22%20opacity%3D%22.9%22%2F%3E%3C%2Fsvg%3E' }, gacha: { color: '#e0567a', art: '../images/atlas/av/boss-chess-9-3.webp?v=1' }, map: { color: '#2f86d6', art: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20100%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22o%22%20cx%3D%22.38%22%20cy%3D%22.32%22%20r%3D%22.8%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%238fd3ff%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%232f86d6%22/%3E%3C/radialGradient%3E%3CclipPath%20id%3D%22c%22%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2254%22%20r%3D%2238%22/%3E%3C/clipPath%3E%3C/defs%3E%3Cellipse%20cx%3D%2260%22%20cy%3D%2295%22%20rx%3D%2230%22%20ry%3D%224%22%20fill%3D%22%23000%22%20opacity%3D%22.18%22/%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2254%22%20r%3D%2238%22%20fill%3D%22url%28%23o%29%22/%3E%3Cg%20clip-path%3D%22url%28%23c%29%22%20fill%3D%22%23f6e3b0%22%3E%3Cpath%20d%3D%22M20%2030c8-6%2020-8%2026-2%204%204%200%2010%206%2014%205%203%204%2010-2%2012-7%203-8%2012-14%2012-6%200-6-8-12-10-6-2-10-8-8-14%201-5%201-9%204-12z%22/%3E%3Cpath%20d%3D%22M62%2020c10-3%2026%200%2034%208%206%206%204%2014-2%2016-6%202-8%208-14%208s-6-8-12-8-10-4-10-10%200-12%204-14z%22/%3E%3Cpath%20d%3D%22M70%2062c6-2%2014%202%2016%208%202%207-4%2014-10%2016-6%201-8-6-10-12-2-5-1-10%204-12z%22/%3E%3C/g%3E%3Ccircle%20cx%3D%2260%22%20cy%3D%2254%22%20r%3D%2238%22%20fill%3D%22none%22%20stroke%3D%22%231f5fa0%22%20stroke-width%3D%222.4%22/%3E%3Cpath%20d%3D%22M44%2030a26%2026%200%200%201%2012-8%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%20opacity%3D%22.55%22/%3E%3Cg%3E%3Cpath%20d%3D%22M38%2044c0-6%204-10%209-10s9%204%209%2010c0%207-9%2014-9%2014s-9-7-9-14z%22%20fill%3D%22%23ff5d5d%22%20stroke%3D%22%23fff%22%20stroke-width%3D%222.2%22/%3E%3Ccircle%20cx%3D%2247%22%20cy%3D%2244%22%20r%3D%223.2%22%20fill%3D%22%23fff%22/%3E%3C/g%3E%3Cg%3E%3Cpath%20d%3D%22M72%2030c0-5%203.5-8.5%207.5-8.5S87%2025%2087%2030c0%206-7.5%2012-7.5%2012S72%2036%2072%2030z%22%20fill%3D%22%23ffc928%22%20stroke%3D%22%23fff%22%20stroke-width%3D%222%22/%3E%3Ccircle%20cx%3D%2279.5%22%20cy%3D%2230%22%20r%3D%222.6%22%20fill%3D%22%23fff%22/%3E%3C/g%3E%3Cg%3E%3Cpath%20d%3D%22M70%2066c0-4.5%203-7.5%206.5-7.5S83%2061.5%2083%2066c0%205-6.5%2010.5-6.5%2010.5S70%2071%2070%2066z%22%20fill%3D%22%233ccf91%22%20stroke%3D%22%23fff%22%20stroke-width%3D%222%22/%3E%3Ccircle%20cx%3D%2276.5%22%20cy%3D%2266%22%20r%3D%222.3%22%20fill%3D%22%23fff%22/%3E%3C/g%3E%3C/svg%3E' } };
  // 博物館 (2026-11-21): a little museum front — pediment, columns, steps — for its lines in the news
  FEAT.museum = { color: '#9a6a32', art: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><ellipse cx="60" cy="94" rx="40" ry="4" fill="#000" opacity=".16"/><path d="M60 10 102 32H18z" fill="#ffc928" stroke="#d79a1c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="60" cy="25" r="5" fill="#fff6e2"/><rect x="20" y="32" width="80" height="7" rx="2" fill="#fff6e2" stroke="#e3cf9f" stroke-width="2"/>' + [30, 46, 62, 78].map(x => `<rect x="${x}" y="40" width="12" height="38" rx="3" fill="#fffdf7" stroke="#e3cf9f" stroke-width="2"/><path d="M${x + 4} 44v30M${x + 8} 44v30" stroke="#efe3c8" stroke-width="1.6"/>`).join('') + '<rect x="16" y="78" width="88" height="7" rx="2" fill="#fff6e2" stroke="#e3cf9f" stroke-width="2"/><rect x="10" y="85" width="100" height="6" rx="2" fill="#9a6a32"/></svg>') };
  // ミッション (2026-12-09): its lines in the news open the missions popup (not a page); its name is the popup's title
  FEAT.missions = { color: '#f5a00c', open: () => { if (window.AtlasMissions) AtlasMissions.open(); }, nm: () => (window.AtlasMissions && AtlasMissions.title && AtlasMissions.title()) || 'Missions',
    art: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><ellipse cx="60" cy="94" rx="34" ry="4" fill="#000" opacity=".16"/><path d="M60 8l12.6 25.5 28.2 4.1-20.4 19.9 4.8 28.1L60 72.4 34.8 85.6l4.8-28.1L19.2 37.6l28.2-4.1z" fill="#ffd84a" stroke="#e08a00" stroke-width="3" stroke-linejoin="round"/><ellipse cx="51" cy="49" rx="3.6" ry="4.6" fill="#3a2a1a"/><ellipse cx="69" cy="49" rx="3.6" ry="4.6" fill="#3a2a1a"/><path d="M54 58q6 5 12 0" fill="none" stroke="#3a2a1a" stroke-width="2.6" stroke-linecap="round"/><circle cx="45" cy="57" r="3.4" fill="#ff8a7a" opacity=".6"/><circle cx="75" cy="57" r="3.4" fill="#ff8a7a" opacity=".6"/><path d="M72 16q8-6 14 0q-7 2-8 9z" fill="#ff5d5d"/></svg>') };
  // 3D表示 (2026-12-09): the 3D tables shared by every game (a lighter draw, say) — a little checkered board on its block; opens the games tab
  FEAT.games = { color: '#4a7bd1', open: () => go('games'), nm: () => ({ ja: '3D表示', 'zh-TW': '3D 顯示', zh: '3D 显示', ko: '3D 보기', es: 'Vista 3D', fr: 'Vue 3D', pt: 'Visão 3D', de: '3D-Ansicht', hi: '3D दृश्य', ar: 'العرض ثلاثي الأبعاد', ru: '3D-вид', id: 'Tampilan 3D', tr: '3D görünüm' })[lang] || '3D view',
    art: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><ellipse cx="60" cy="90" rx="46" ry="5" fill="#000" opacity=".16"/><path d="M14 46 60 70 106 46v10L60 80 14 56z" fill="#9a6a32"/><path d="M60 70 106 46v10L60 80z" fill="#7a5226"/>' +
      (() => { const P = (u, v) => [60 + (u - v) * 11.5, 22 + (u + v) * 6]; let o = ''; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)].map(c => c.join(' ')).join(' L'); o += `<path d="M${q}z" fill="${(i + j) % 2 ? '#e8c48a' : '#fff6e2'}"/>`; } return o; })() +
      '<path d="M60 22 106 46 60 70 14 46z" fill="none" stroke="#d79a1c" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="48.5" cy="40" rx="5.5" ry="3.2" fill="#2b2b33"/><path d="M43 40v-6a5.5 3.2 0 0 0 11 0v6" fill="#2b2b33"/><ellipse cx="48.5" cy="34" rx="5.5" ry="3.2" fill="#55555f"/><ellipse cx="71.5" cy="52" rx="5.5" ry="3.2" fill="#d9d4c7"/><path d="M66 52v-6a5.5 3.2 0 0 0 11 0v6" fill="#d9d4c7"/><ellipse cx="71.5" cy="46" rx="5.5" ry="3.2" fill="#fffdf7"/></svg>') };
  // オススメ on the home (2026-12-09): its news card opens the home at that box
  FEAT.home = { color: '#1ea58a', open: () => { go('home'); requestAnimationFrame(() => { const r = $('reco'); if (r && !r.hidden && r.offsetParent) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); }); },
    art: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100"><ellipse cx="60" cy="92" rx="40" ry="4.5" fill="#000" opacity=".16"/><rect x="18" y="16" width="84" height="70" rx="14" fill="#fff" stroke="#dccaa6" stroke-width="3"/><rect x="27" y="27" width="31" height="23" rx="6" fill="#2f86c8"/><rect x="62" y="27" width="31" height="23" rx="6" fill="#2f7a5a"/><rect x="27" y="54" width="31" height="23" rx="6" fill="#1f9d2f"/><rect x="62" y="54" width="31" height="23" rx="6" fill="#45b83f"/><circle cx="96" cy="18" r="14" fill="#1ea58a" stroke="#fff" stroke-width="3"/><path d="M96 9.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#fff"/></svg>') };
  const featName = k => FEAT[k] && FEAT[k].nm ? FEAT[k].nm() : t('tab.' + k);
  const featGo = k => { if (FEAT[k] && FEAT[k].open) FEAT[k].open(); else go(k); };
  function renderUpdRow() {
    const ups = A_.news ? A_.news() : A_.UPDATES;
    $('updRow').innerHTML = ups.map(u => { const g = A_.GAMES.find(x => x.id === u[1]);
      if (Array.isArray(u[1])) { const w = updWhat(u); if (!w) return '';   // a group line: one card, opens the updates sheet
        return `<button class="ut" data-ups="1" style="--c:${w.color}"><span class="pan"><span class="new"></span><span class="dt">${fmtDate(u[0])}</span>${w.art}</span>
        <span class="tx"><b>${esc(w.name)}</b><p>${esc(utx(u))}</p></span></button>`; }
      if (!g) { const k = /^tab:(\w+)$/.exec(u[1]); if (!k || !FEAT[k[1]]) return '';   // a portal feature (tab:<page>): the card opens that tab
        const f = FEAT[k[1]], isNew = A_.daysSince(u[0]) <= 14;
        return `<button class="ut" data-tab="${k[1]}" style="--c:${f.color}"><span class="pan"><span class="new">${isNew ? badgeHtml('new') : ''}</span><span class="dt">${fmtDate(u[0])}</span><img src="${f.art}" alt=""></span>
        <span class="tx"><b>${esc(featName(k[1]))}</b><p>${esc(utx(u))}</p></span></button>`; }
      return `<button class="ut" data-g="${g.id}" style="--c:${g.color}"><span class="pan"><span class="new">${A_.badges(g).slice(0, 1).map(badgeHtml).join('')}</span><span class="dt">${fmtDate(u[0])}</span>${artImg(g)}</span>
        <span class="tx"><b>${esc(gname(g))}</b><p>${esc(utx(u))}</p></span></button>`; }).join('');
    updNav();
    document.querySelectorAll('#updRow [data-g]').forEach(b => { b.onclick = () => flyOpen(b.dataset.g, b.querySelector('img')); });
    document.querySelectorAll('#updRow [data-tab]').forEach(b => { b.onclick = () => featGo(b.dataset.tab); });
    document.querySelectorAll('#updRow [data-ups]').forEach(b => { b.onclick = () => openUpdSheet(); });
  }
  function renderHome() {
    renderHero();
    $('hUpd').textContent = t('upd.h'); $('hIcons').textContent = t('upd.games');
    // (2026-12-10 perf) the recent-updates row is hidden on the home by home.css (#pg-home .updwrap — the news are in the ticker and the
    // NEW sheet): it was built every time anyway (~40 cards, ~350 elements) and its ‹ › check laid the whole page out 0.3 s later.
    // Built in the next frame, and only while its box is shown
    inFrame('updRow', () => { const w = $('updRow').parentNode; if (w && getComputedStyle(w).display !== 'none') renderUpdRow(); else if ($('updRow').firstChild) $('updRow').textContent = ''; });
    renderFilter(); renderGrid(); renderRecent();
    renderProfile(); renderToday(); renderReco(); renderDQ(); renderWK(); renderSB();
  }
  /* phones: a one-line updates ticker (#updLine, fixed above the tab bar by CSS ≤760px, on every tab but the map / きせかえ):
     the newest few changelog lines run across it as one CSS transform loop (no JS frames; paused with the page by atlas-idle).
     A tap opens a bottom sheet with every line; a red dot marks an update this viewer hasn't opened yet. */
  const UPD_SEEN = 'atlas-upd-seen';
  const updKey = u => u ? u[0] + '|' + u[1] : '';
  const updSeen = () => { try { return localStorage.getItem(UPD_SEEN) || ''; } catch (e) { return ''; } };
  // a group line (several games, the same news — shared/atlas-updates.js, 2026-12-11): named by the games' shared category
  // (e.g. パズル), its picture a 2×2 cluster of the first four games' pictures; grp = the games (a button for each in the sheet)
  // names of group lines that no category names (2026-12-11: the 3D board sets added to several games on one day)
  const GRP_NAME = { '3d': { ja: '3Dの盤と駒', en: '3D boards & pieces', zh: '3D棋盘与棋子', 'zh-TW': '3D棋盤與棋子', ko: '3D 판과 말', es: 'Tableros y piezas 3D', fr: 'Plateaux et pièces 3D', pt: 'Tabuleiros e peças 3D', de: '3D-Bretter & Figuren', hi: '3D बोर्ड और मोहरे', ar: 'رقع وقطع ثلاثية الأبعاد', ru: '3D-доски и фигуры', id: 'Papan & bidak 3D', tr: '3D tahta ve taşlar' } };
  const updWhat = u => { if (Array.isArray(u[1])) { const gs = A_.updIds(u).map(id => A_.GAMES.find(x => x.id === id)).filter(Boolean); if (!gs.length) return null;
      const c = gs.every(g => g.cat === gs[0].cat) ? gs[0].cat : '', lb = (u[1].find(x => x[0] === '#') || '').slice(1);   // '#3d' → GRP_NAME, '#puzzle' → cat.puzzle
      return { grp: gs, name: lb ? (GRP_NAME[lb] ? (GRP_NAME[lb][lang] || GRP_NAME[lb].en) : t('cat.' + lb)) : c ? t('cat.' + c) : gs.map(gname).join('・'), color: gs[0].color, art: `<span class="ugi${gs.length < 3 ? ' two' : ''}">${gs.slice(0, 4).map(g => artImg(g)).join('')}</span>` }; }
    const g = A_.GAMES.find(x => x.id === u[1]); if (g) return { g, name: gname(g), color: g.color, art: artImg(g) };
    const k = /^tab:(\w+)$/.exec(u[1]); if (!k || !FEAT[k[1]]) return null; return { tab: k[1], name: featName(k[1]), color: FEAT[k[1]].color, art: `<img src="${FEAT[k[1]].art}" alt="">` }; };
  let updSig = '';
  // a news-style headline: the first sentence of the changelog line, cut to ~26 (CJK) / ~52 (others) characters
  const headline = x => { let h = String(x).split(/(?<=[。！？!?])|(?<=\.)\s|[：:—–]\s?/)[0].trim(); const n = /^(ja|zh|ko)$/.test(lang) ? 26 : 52; const c = [...h]; return c.length > n ? c.slice(0, n - 1).join('').replace(/[、,，\s]+$/, '') + '…' : h; };
  function renderUpdLine() {
    const el = $('updLine'); if (!el) return;
    const items = A_.news().map(u => [u, updWhat(u)]).filter(x => x[1]).slice(0, 5);
    if (!items.length) { el.hidden = true; return; }
    const fresh = updKey(A_.UPDATES[0]) !== updSeen(), sig = lang + '|' + items.map(x => updKey(x[0])).join() + '|' + fresh;
    if (sig !== updSig) { updSig = sig; el._w = 0;
      const sep = '<span class="ul-s" aria-hidden="true"></span>';
      const one = items.map(([u, w]) => `<span class="ul-i" style="--c:${w.color}"><span class="ul-a">${w.art}</span><span class="ul-x"><span class="ul-h"><b>${esc(w.name)}</b><span class="ul-d">${esc(fmtDate(u[0]))}</span></span><span class="ul-t">${esc(headline(utx(u)))}</span></span></span>`).join(sep) + sep;   // picture + two lines (name · date / a short headline)
      el.innerHTML = `<span class="ul-k">NEW</span><span class="ul-v"><span class="ul-tr"><span class="ul-g">${one}</span><span class="ul-g" aria-hidden="true">${one}</span></span></span>${fresh ? '<i class="ul-dot" aria-hidden="true"></i>' : ''}<span class="ul-ch" aria-hidden="true">›</span>`;
      el.setAttribute('aria-label', t('upd.more') + ': ' + items.map(([u, w]) => w.name).join(', '));
      el.onclick = () => openUpdSheet();
      el.style.setProperty('--ud', Math.max(16, el.querySelector('.ul-g').textContent.length * .2).toFixed(1) + 's');   // (a guess until it can be measured)
    }
    // one copy runs past at ~40px/s: measured once the ticker is on screen (it is display:none on PC and on the map / きせかえ)
    // (2026-12-09 perf: in the next frame, with the page's other reads — read here, mid-render, it laid the page out an extra time)
    if (!el._w && !el._wq) { el._wq = 1; requestAnimationFrame(() => { el._wq = 0; const g = el._w ? null : el.querySelector('.ul-g'), w = g && g.offsetWidth; if (w) { el._w = w; el.style.setProperty('--ud', Math.max(12, w / 40).toFixed(1) + 's'); } }); }
    updFold(el, items.length && fresh);
  }
  /* (2026-12-01) phones: the ticker folds away once it has been seen — after one full run of its text the band goes and a small
     NEW button (bottom left, opposite the missions button) is left; a newer update brings the band back once. The bottom of the
     screen is then the tab bar alone (it was ticker + tab bar + the missions button over the ticker, ~120px). PC keeps the band. */
  const UPD_SHOWN = 'atlas-upd-shown', PHONE = matchMedia('(max-width:760px)');
  const updShown = () => { try { return localStorage.getItem(UPD_SHOWN) || ''; } catch (e) { return ''; } };
  let ulPill = null;
  function updFold(el, fresh) {
    const de = document.documentElement, newest = updKey(A_.UPDATES[0]);
    if (!ulPill) {
      ulPill = document.createElement('button'); ulPill.type = 'button'; ulPill.className = 'ulpill';
      ulPill.onclick = () => openUpdSheet(); document.body.appendChild(ulPill);
    }
    ulPill.innerHTML = `<span class="ul-k">NEW</span>${fresh ? '<i class="ul-dot" aria-hidden="true"></i>' : ''}`;
    ulPill.setAttribute('aria-label', t('upd.more')); ulPill.hidden = el.hidden;
    if (!PHONE.matches) { de.classList.remove('ul-fold'); return; }
    if (updShown() === newest) { de.classList.add('ul-fold'); return; }
    de.classList.remove('ul-fold');
    if (el._fold) return;
    // seen = the text has run past once (the loop restarts); the animation pauses with the page, so a hidden tab does not count
    el._fold = e => {
      if (e.target !== el.querySelector('.ul-tr') || !PHONE.matches || de.classList.contains('cov-on')) return;
      el.removeEventListener('animationiteration', el._fold); el._fold = null;
      try { localStorage.setItem(UPD_SHOWN, newest); } catch (err) {}
      el.classList.add('ul-out'); setTimeout(() => { de.classList.add('ul-fold'); el.classList.remove('ul-out'); window.dispatchEvent(new Event('resize')); }, 380);
    };
    el.addEventListener('animationiteration', el._fold);
  }
  /* すべての更新: a small newspaper — entries grouped by day under a date masthead (big day number, month, weekday,
     a NEW mark for the last 14 days) with one "what was this day?" line from atlas/updnews.js; the first entry of each
     day is the headline card (bigger picture). Tags come only from clear words in the ja changelog line. */
  const UPD_RULES = /学ぶルール|覚えるルール|ルール(が|は|を|に)(ゲーム紹介|レッスン|チュートリアル)|ルールにゲーム紹介|ルールコース/;
  const updTags = u => { const s = u[2] || '', o = [];
    if (/新登場|新作/.test(s)) o.push('new'); if (/3D/.test(s)) o.push('3d'); if (/オンライン対戦/.test(s)) o.push('online'); if (UPD_RULES.test(s)) o.push('rules'); return o; };
  const NEWS = () => window.AtlasNews || { FACTS: {}, LABEL: {}, TAGS: {} };
  const nl = m => (m && (m[lang] || m.en)) || '';
  const dParts = d => { const dt = new Date(d + 'T00:00:00'); try {
      const day = new Intl.DateTimeFormat(lang, { day: 'numeric' }).formatToParts(dt).find(p => p.type === 'day');
      return { n: day ? day.value : String(dt.getDate()), m: dt.toLocaleDateString(lang, { month: 'long' }), w: dt.toLocaleDateString(lang, { weekday: 'long' }) };
    } catch (e) { return { n: String(dt.getDate()), m: String(dt.getMonth() + 1), w: '' }; } };
  // the "what was this day?" lines: one file per language (atlas/updnews/<lang>.js, ~70 KB; tools/updnews-split.js from
  // atlas/updnews.js), loaded when the sheet is first opened in that language (2026-11-17; it was all 14 at once, 0.9 MB)
  const UPDNEWS_V = 1, newsPL = {};
  const newsLoad = l => newsPL[l] || (newsPL[l] = new Promise(res => { const sc = document.createElement('script'); sc.src = 'updnews/' + l + '.js?v=' + UPDNEWS_V; sc.onload = sc.onerror = res; document.head.appendChild(sc); }));
  // the archive (ユーザー指定 2026-11-17：一定期間を過ぎた更新はアーカイブ、並べ替えできるように): lines older than 14 days live in
  // shared/atlas-updates-archive.js (tools/news-archive.js), loaded only when its button is pressed; sorted newest / oldest / by game
  let arcP = null;
  const arcLoad = () => arcP || (arcP = new Promise(res => { const sc = document.createElement('script'); sc.src = '../shared/atlas-updates-archive.js?v=' + (window.ATLAS_UPD_ARC_V || ARC_V); sc.onload = sc.onerror = () => res(window.ATLAS_UPDATES_ARCHIVE || []); document.head.appendChild(sc); }));
  const ARC_V = 6;   // (fallback; tools/news-archive.js writes ATLAS_UPD_ARC_V into shared/atlas-updates.js, 2026-12-09)
  const ARCT = {
    ja: ['過去の更新を見る', 'アーカイブ', '最近の更新', '新しい順', '古い順', 'ゲーム別'],
    en: ['See older updates', 'Archive', 'Recent updates', 'Newest', 'Oldest', 'By game'],
    zh: ['查看以往的更新', '归档', '最近的更新', '最新', '最早', '按游戏'],
    'zh-TW': ['查看以往的更新', '封存', '最近的更新', '最新', '最早', '依遊戲'],
    ko: ['지난 업데이트 보기', '아카이브', '최근 업데이트', '최신순', '오래된 순', '게임별'],
    es: ['Ver novedades anteriores', 'Archivo', 'Novedades recientes', 'Más recientes', 'Más antiguas', 'Por juego'],
    fr: ['Voir les anciennes nouveautés', 'Archives', 'Nouveautés récentes', 'Plus récentes', 'Plus anciennes', 'Par jeu'],
    pt: ['Ver novidades anteriores', 'Arquivo', 'Novidades recentes', 'Mais recentes', 'Mais antigas', 'Por jogo'],
    de: ['Ältere Neuigkeiten', 'Archiv', 'Neueste Updates', 'Neueste', 'Älteste', 'Nach Spiel'],
    ru: ['Смотреть старые обновления', 'Архив', 'Последние обновления', 'Сначала новые', 'Сначала старые', 'По играм'],
    tr: ['Eski güncellemeleri gör', 'Arşiv', 'Son güncellemeler', 'En yeni', 'En eski', 'Oyuna göre'],
    id: ['Lihat pembaruan lama', 'Arsip', 'Pembaruan terbaru', 'Terbaru', 'Terlama', 'Per game'],
    hi: ['पुराने अपडेट देखें', 'संग्रह', 'हाल के अपडेट', 'नए पहले', 'पुराने पहले', 'खेल के अनुसार'],
    ar: ['عرض التحديثات السابقة', 'الأرشيف', 'آخر التحديثات', 'الأحدث', 'الأقدم', 'حسب اللعبة'],
  };
  const at = i => (ARCT[lang] || ARCT.en)[i];
  let arcSort = 'new'; try { arcSort = localStorage.getItem('atlas-upd-sort') || 'new'; } catch (e) {}
  function openUpdSheet(view) {
    if (window.AtlasMissions && !view) AtlasMissions.page('news');
    Promise.all([newsLoad(lang), view ? arcLoad() : null]).then(([, arc]) => openUpdSheet0(view ? arc : null));
  }
  function openUpdSheet0(arc) {
    if (!arc) { try { localStorage.setItem(UPD_SEEN, updKey(A_.UPDATES[0])); } catch (e) {} document.querySelectorAll('#updLine .ul-dot, .ulpill .ul-dot').forEach(d => d.remove()); }
    const N = NEWS();
    const row = ([u, w], i, dateOnly) => { const tg = updTags(u).map(k => `<i class="utg t-${k}">${esc(nl(N.TAGS[k]))}</i>`).join('');
      const head = dateOnly ? `<b>${esc(new Date(u[0] + 'T00:00:00').toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' }))}</b>` : `<b>${esc(w.name)}</b>`;
      if (w.grp) return `<div class="usr ugr${i ? '' : ' hl'}" style="--c:${w.color}"><span class="usi">${w.art}</span><span class="ust"><span class="ush">${head}</span>${tg ? `<span class="utgs">${tg}</span>` : ''}<span class="usp">${esc(utx(u))}</span>`
        + `<span class="ugl">${w.grp.map(g => `<button type="button" class="ugb" data-g="${g.id}" style="--c:${g.color}">${artImg(g)}<span>${esc(gname(g))}</span></button>`).join('')}</span></span></div>`;   // a group line: a button for each game
      return `<button type="button" class="usr${i || dateOnly ? '' : ' hl'}${dateOnly ? ' usd' : ''}" ${w.g ? `data-g="${w.g.id}"` : `data-tab="${w.tab}"`} style="--c:${w.color}">${dateOnly ? '' : `<span class="usi">${w.art}</span>`}<span class="ust"><span class="ush">${head}</span>${tg ? `<span class="utgs">${tg}</span>` : ''}<span class="usp">${esc(utx(u))}</span></span></button>`; };
    // by day, under a date masthead (a new title released that day takes the headline card — common rule 2026-11-08)
    const byDay = L => { const days = [];
      L.forEach(u => { const w = updWhat(u); if (!w) return; const last = days[days.length - 1]; if (last && last.d === u[0]) last.items.push([u, w]); else days.push({ d: u[0], items: [[u, w]] }); });
      const isRel = ([u, w]) => !!(w.g && w.g.released === u[0]);
      days.forEach(d => { const r = d.items.filter(isRel); if (r.length) d.items = [...r, ...d.items.filter(x => !isRel(x))]; });
      return days.map(({ d, items }) => { const p = dParts(d), f = nl(N.FACTS[d.slice(5)]), fresh = A_.daysSince(d) <= 14;
        return `<section class="udy"><h4 class="udh"><span class="udn">${esc(p.n)}</span><span class="udm"><b>${esc(p.m)}</b><small>${esc(p.w)}</small></span><span class="udr" aria-hidden="true"></span>${fresh ? '<span class="udnew">NEW</span>' : ''}</h4>`
          + (f ? `<p class="udf"><b>${esc(nl(N.LABEL))}</b><span>${esc(f)}</span></p>` : '')
          + `<div class="udg${items.length === 1 ? ' one' : ''}">${items.map((x, i) => row(x, i)).join('')}</div></section>`; }).join(''); };
    // by game: one section a game (its picture and name), its lines newest first; games in the order of their latest line
    const byGame = L => { const G = new Map();
      L.flatMap(u => Array.isArray(u[1]) ? A_.updIds(u).map(id => [u[0], id, ...u.slice(2)]) : [u]).forEach(u => { const w = updWhat(u); if (!w) return; if (!G.has(u[1])) G.set(u[1], { w, items: [] }); G.get(u[1]).items.push([u, w]); });
      return [...G.values()].map(({ w, items }) => `<section class="udy ugm"><h4 class="udh ugh" style="--c:${w.color}"><span class="usi">${w.art}</span><span class="udm"><b>${esc(w.name)}</b></span><span class="udr" aria-hidden="true"></span></h4>`
        + `<div class="udg one">${items.map(x => row(x, 0, true)).join('')}</div></section>`).join(''); };
    let body, head;
    const X = `<button type="button" class="icbtn usx" aria-label="${esc(t('g.close'))}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    if (!arc) {
      head = `<h3>${esc(t('upd.more'))}</h3>${X}`;
      body = byDay(A_.UPDATES) + `<button type="button" class="uarc"><svg viewBox="0 0 24 24"><path d="M4 7h16v3H4zM5.5 10v9h13v-9M10 13.5h4"/></svg><span>${esc(at(0))}</span><i>›</i></button>`;
    } else {
      head = `<button type="button" class="icbtn usb" aria-label="${esc(at(2))}" title="${esc(at(2))}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h3>${esc(at(1))}</h3>${X}`;
      const seg = `<div class="uso" role="radiogroup">${['new', 'old', 'game'].map((k, i) => `<button type="button" role="radio" data-s="${k}" aria-checked="${arcSort === k}">${esc(at(3 + i))}</button>`).join('')}</div>`;
      body = seg + (arcSort === 'game' ? byGame(arc) : byDay(arcSort === 'old' ? [...arc].reverse() : arc));
    }
    openSheet(`<div class="ush">${head}</div><div class="usl">${body}</div>`, 'updsh');
    const sh = $('sheet');
    sh.querySelector('.usx').onclick = closeSheet;
    if (sh.querySelector('.usb')) sh.querySelector('.usb').onclick = () => openUpdSheet0(null);
    if (sh.querySelector('.uarc')) sh.querySelector('.uarc').onclick = () => { try { SFX.tap && SFX.tap(); } catch (x) {} openUpdSheet(true); };
    sh.querySelectorAll('.uso [data-s]').forEach(b => { b.onclick = () => { arcSort = b.dataset.s; try { localStorage.setItem('atlas-upd-sort', arcSort); } catch (x) {} openUpdSheet0(arc); }; });
    sh.querySelectorAll('button.usr, .ugb').forEach(b => { b.onclick = () => { closeSheet(); if (b.dataset.g) flyOpen(b.dataset.g, null); else featGo(b.dataset.tab); }; });
  }

  /* home game list: category chips + search (the chip is remembered per viewer) */
  let gCat = 'all', gQ = '';
  try { gCat = localStorage.getItem('atlas-cat') || 'all'; } catch (e) {}
  // 'classic' is a tag chip (定番) next to the category chips: it filters by g.tags instead of g.cat
  // chips (same as the top page): すべて · ボード (the classic board games, card games excluded) · パズル · カード (tag) · then the board-game families
  const CHIPS = ['all', 'board', 'puzzle', 'deduce', 'card', 'chess', 'line', 'paper', 'race', 'hist'];
  const inCat = (g, k) => k === 'all' || (k === 'board' ? g.tags.includes('classic') && !g.tags.includes('card') : k === 'card' ? g.tags.includes('card') : g.cat === k || (g.also || []).includes(k));
  if (gCat === 'classic') gCat = 'board';
  if (!CHIPS.includes(gCat)) gCat = 'all';
  // what you want to do (2026-12-01): ネット対戦 / レッスン / 今日の一問 — the games' tags, one at a time, over the category ('atlas-use')
  const USES = ['online', 'lessons', 'daily'];
  let gUse = (() => { try { const v = localStorage.getItem('atlas-use'); return USES.includes(v) ? v : ''; } catch (e) { return ''; } })();
  // lower-case, full-width → half-width, katakana → hiragana: 「りばーし」 finds リバーシ
  const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s・·\-_.]/g, '');
  // (2026-12-01) the readings of the names written in kanji, so 「しょうぎ」 「まーじゃん」 「いご」 「すごろく」 find them too
  const YOMI = { 将棋: 'しょうぎ', 数独: 'すうどく', 掼蛋: 'かんだん ぐあんだん', 花札: 'はなふだ', 麻雀: 'まーじゃん まあじゃん まじゃん', 麻将: 'まーじゃん まあじゃん',
    国標: 'こくひょう ちゅうごく', 上海: 'しゃんはい', 立体: 'りったい', 四目: 'よんもく', 並べ: 'ならべ', 中国: 'ちゅうごく', 象棋: 'しょうぎ しゃんちー', 韓国: 'かんこく',
    囲碁: 'いご', 五目: 'ごもく', 連珠: 'れんじゅ', 王朝: 'おうちょう', 双六: 'すごろく', 西洋: 'せいよう' };
  const YOMI_ID = { backgammon: 'すごろく せいようすごろく', ludo: 'すごろく', ur: 'すごろく', senet: 'すごろく', go: 'いご', riichi: 'まーじゃん', gbmj: 'まーじゃん' };
  const yomi = g => { const ja = g.name.ja || ''; return Object.keys(YOMI).filter(k => ja.includes(k)).map(k => YOMI[k]).concat(YOMI_ID[g.id] || []).join('|'); };
  const hay = g => norm([g.id, yomi(g), ...Object.values(g.name), ...g.tags, ...g.tags.map(k => t('tag.' + k)), ...g.tags.map(k => I.en['tag.' + k] || ''), t('cat.' + g.cat)].join('|'));
  function visibleGames() {
    const q = norm(gQ.trim());
    return sortGames(A_.byUpdate().filter(g => inCat(g, gCat) && (!gUse || g.tags.includes(gUse)) && (!q || hay(g).includes(q))));
  }
  /* 並び替え (2026-12-01): 更新順 (the changelog's order, as before) / よく遊ぶ (pinned, then the recently opened, then the most played
     on the table, then the ones played in their full games) / 名前順 (the shown names, in the page's language). ALPHA stays last in
     更新順 and 名前順 (owner, 2026-12-01). The home grid and the ゲーム tab share it ('atlas-sort'); the ‹ › steps keep 更新順. */
  const SORTS = ['upd', 'play', 'name'];
  let gSort = (() => { try { const v = localStorage.getItem('atlas-sort'); return SORTS.includes(v) ? v : 'upd'; } catch (e) { return 'upd'; } })();
  function sortGames(list) {
    if (gSort === 'name') return list.slice().sort((a, b) => (a.alpha ? 1 : 0) - (b.alpha ? 1 : 0) || gname(a).localeCompare(gname(b), lang));
    if (gSort !== 'play') return list;
    const fav = favList(), rc = recentGet();
    const sc = g => { const f = fav.indexOf(g.id); if (f >= 0) return -2e6 + f; const r = rc.indexOf(g.id); if (r >= 0) return -1e6 + r;
      const p = (W.plays || {})[g.id]; return -((p && p.n) || 0) - (P[g.id] && P[g.id].touched ? .5 : 0); };
    return list.map((g, i) => ({ g, i, s: sc(g) })).sort((a, b) => a.s - b.s || a.i - b.i).map(x => x.g);
  }
  const SRCH = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
  // the same chips + search on the home grid and on the games tab (they share one filter state)
  function renderFilter(ids = { chips: 'catChips', q: 'gSearch', ic: 'gSearchIc', sort: 'gSort', sic: 'gSortIc' }, onChange = renderGrid) {
    const cats = CHIPS, C = $(ids.chips);
    C.innerHTML = cats.map(k => { const n = A_.GAMES.filter(g => inCat(g, k)).length + (k === 'all' || k === 'hist' ? MU_GAMES.length : 0);
      const em = n;   // (「すべて」: the games and the museum's exhibits as one number, as on the hero — 2026-12-02)
      return `<button type="button" class="chip cat" data-k="${k}" aria-pressed="${gCat === k}">${esc(t('cat.' + k))} <em>${em}</em></button>`; }).join('')
      + '<span class="chsep" aria-hidden="true"></span>' + USES.map(k => `<button type="button" class="chip use" data-u="${k}" aria-pressed="${gUse === k}">${esc(t('tag.' + k))} <em>${A_.GAMES.filter(g => g.tags.includes(k)).length}</em></button>`).join('');
    C.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { gUse = gUse === b.dataset.u ? '' : b.dataset.u; try { localStorage.setItem('atlas-use', gUse); } catch (e) {}
      document.querySelectorAll('.chips [data-u]').forEach(x => x.setAttribute('aria-pressed', x.dataset.u === gUse)); SFX.tok(); onChange(); });
    C.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { gCat = b.dataset.k; try { localStorage.setItem('atlas-cat', gCat); } catch (e) {}
      C.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === gCat)); SFX.tok(); onChange(); });
    const s = $(ids.q); s.placeholder = t('search.ph'); s.setAttribute('aria-label', t('search.ph')); s.value = gQ;
    s.oninput = () => { gQ = s.value; onChange(); };
    $(ids.ic).innerHTML = SRCH;
    const so = $(ids.sort); if (so) {
      so.innerHTML = SORTS.map(k => `<option value="${k}"${k === gSort ? ' selected' : ''}>${esc(t('sort.' + k))}</option>`).join('');
      so.setAttribute('aria-label', t('sort.h')); so.parentNode.title = t('sort.h'); $(ids.sic).innerHTML = SORT_IC;
      so.onchange = () => { gSort = so.value; try { localStorage.setItem('atlas-sort', gSort); } catch (e) {} SFX.tok(); onChange(); };
    }
  }
  const SORT_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M4.5 15.5 8 19l3.5-3.5M16 19V5M12.5 8.5 16 5l3.5 3.5"/></svg>';
  // the random tile: an isometric die with "?" faces on a thick base, drawn like the 3D game icons
  // the ランダム tile: a 3D icon in two layers like the others (atlas/icons3d.js ICONS.random, ?part=base / top): the die bobs on its own
  const RND_SVG = `<span class="dieic" aria-hidden="true"><img class="rb" src="../images/atlas/random-base.webp?v=2" alt="" decoding="async"><img class="cube" src="../images/atlas/random-die.webp?v=2" alt="" decoding="async"></span>`;
  /* 博物館の所蔵品で遊ぶゲーム (2026-11-23): not games of the portal's own list (no number, no achievements, no board sheet) — an icon on the home
     grid and a card in the game list's ヒストリカル group, each with the MUSEUM badge, that open the exhibit in the museum (#museum/<id>). */
  const MU_COL = { senet: '#8a6a3a', shosoin: '#7a2a22', sugoroku: '#6a3a22', ballinderry: '#5a4630', goose: '#2a2420', liubo: '#6a5a4c' };
  const MU_GAMES = Object.keys(window.ATLAS_MU || {}).map(k => ({ id: 'mu-' + k, mu: k, cat: 'hist', tags: ['ai'], color: MU_COL[k] || '#7a5a36', href: 'atlas/#museum/' + k, name: ATLAS_MU[k].n }));
  const muName = g => g.name[lang] || g.name.en, muDesc = g => { const d = ATLAS_MU[g.mu].d; return d[lang] || d.en; };
  const muArt = g => `<img src="../images/atlas/mu-${g.mu}.webp?v=2" alt="" loading="lazy" decoding="async">`;
  const MU_OF = { senet: 'senet', shosoin: 'go', ballinderry: 'tafl' };   // the game played on it (the card's one-line: 博物館 · セネト)
  const muTl = g => { const o = A_.GAMES.find(x => x.id === MU_OF[g.mu]); return t('tab.museum') + (o ? ' · ' + gname(o) : ''); };
  const MU_BADGE = '<span class="badge museum">MUSEUM</span>';
  function visibleMu() { const q = norm(gQ.trim()); return gUse ? [] : MU_GAMES.filter(g => (gCat === 'all' || gCat === 'hist') && (!q || norm([g.mu, ...Object.values(g.name), 'museum', t('cat.hist')].join('|')).includes(q))); }
  function openMu(k) { if (window.AtlasSfx) try { AtlasSfx.tap(); } catch (x) {} muEx = k; go('gallery'); }
  /* 最近遊んだゲーム (2026-12-01): the boards opened by a tap (not the ‹ › steps), newest first, on top of the home — one tap back to them.
     Seeded once from the games played on the table (W.plays). */
  const RECENT = 'atlas-recent';
  const recentGet = () => { try { const a = JSON.parse(localStorage.getItem(RECENT)); if (Array.isArray(a)) return a.filter(id => A_.GAMES.some(g => g.id === id)); } catch (e) {}
    return Object.entries(W.plays || {}).sort((a, b) => (b[1].n || 0) - (a[1].n || 0)).map(x => x[0]).filter(id => A_.GAMES.some(g => g.id === id)).slice(0, 8); };
  function recentPush(id) { if (!A_.GAMES.some(g => g.id === id)) return; const a = [id, ...recentGet().filter(x => x !== id)].slice(0, 8); try { localStorage.setItem(RECENT, JSON.stringify(a)); } catch (e) {} }
  function renderRecent() { renderRecentIn($('recent')); renderRecentIn($('recentG')); }   // (the home's strip; on a phone it is on the ゲーム tab, #recentG)
  function renderRecentIn(el) {
    if (!el) return;
    const fav = favList(), rs = resumeList().filter(id => !fav.includes(id)), ids = [...fav, ...rs, ...recentGet().filter(id => !fav.includes(id) && !rs.includes(id))];   // the pinned games first, then the games left in the middle (続きから), then the recent ones
    const list = ids.slice(0, isPhone() ? 8 : 6).map(id => A_.GAMES.find(g => g.id === id));   // (a phone: one row that scrolls sideways)
    el.hidden = !list.length; if (!list.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<h3 class="rch" title="${esc(t('rc.h') + ' · ' + t('fav.hint'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span>${esc(t('rc.h'))}</span></h3>
      <div class="rcl">${list.map(g => `<button class="rci${fav.includes(g.id) ? ' fav' : ''}${resumeOn(g) ? ' rs' : ''}" data-g="${g.id}" style="--c:${g.color}" aria-label="${esc(gname(g) + (resumeOn(g) ? ' ' + t('rs.go') : ''))}" title="${esc(resumeOn(g) ? gname(g) + ' · ' + t('rs.t') : gname(g))}"><span class="art">${artImg(g)}</span>${resumeOn(g) ? `<span class="tx"><span class="n">${esc(gname(g))}</span><span class="rsg">${esc(t('rs.go'))}</span></span>` : `<span class="n">${esc(gname(g))}</span>`}<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`).join('')}</div>`;
    el.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { const g = A_.GAMES.find(x => x.id === b.dataset.g); if (g && resumeOn(g)) resumeGo(g); else flyOpen(b.dataset.g, b.querySelector('img')); }; });
    svMark(el);
  }
  /* 続きから (2026-12-01): a game left in the middle on its full page (atlas/skin/common.js resumeMark: localStorage 'atlas-resume',
     { <folder>: ms }, kept 14 days) — its card in the strip says ▶ 続きから and opens the page with no level, which shows the saved
     game. (functions, not consts: boot() above already draws the strip) */
  function resumeOn(g) {
    try { const k = String(g.href || '').replace(/\/$/, '').split('/').pop(), m = JSON.parse(localStorage.getItem('atlas-resume') || '{}') || {};
      return !!(k && m[k] && Date.now() - m[k] < 14 * 864e5); } catch (e) { return false; }
  }
  function resumeList() {   // the games with one to come back to, the latest first
    let m = {}; try { m = JSON.parse(localStorage.getItem('atlas-resume') || '{}') || {}; } catch (e) {}
    return A_.GAMES.filter(g => resumeOn(g)).sort((a, b) => m[String(b.href).replace(/\/$/, '').split('/').pop()] - m[String(a.href).replace(/\/$/, '').split('/').pop()]).map(g => g.id);
  }
  // (2026-12-03) phones / tablets: before going to a game's full page (?skin=atlas), give back what this page's 3D holds on
  // the graphics side. The browser keeps this page behind the next one (for 「戻る」), and on an iPhone 13 mini the full
  // Reversi page was closed for memory the moment its board came up — while its own reload (this page gone) opened.
  // Coming back, the page is loaded again (pageshow below).
  function leave3d() {
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    try { sessionStorage.setItem('atlas-left3d', '1'); } catch (e) {}
    document.querySelectorAll('canvas').forEach(c => { try { const gl = c.getContext('webgl2') || c.getContext('webgl'), x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} });
    try { if (window.Table3D && Table3D.release) Table3D.release(); } catch (e) {}   // (and the pictures, shapes and canvases: table3d.js release)
  }
  // (2026-12-03, later the same day) giving back the 3D was not enough: the page itself (about as large as a game's full page)
  // stayed behind the game. Phones / tablets now leave it for good: a copy of this history entry is pushed and the game's page
  // takes the copy's place (location.replace), so the browser has no entry to keep this page for — 「戻る」 from the game comes
  // back to the first entry and loads the portal anew. A computer goes on as before (location.href, the page kept).
  function goFull(url) {
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) { location.href = url; return; }
    leave3d();
    // (go.html: a small page in between — this page is gone before the game's page starts to load; it takes '<folder>/?skin=atlas…')
    // (&pv=<this file's ?v>: a phone keeps a page it has fetched for about ten minutes under the same address — with the build in
    // the address, a game opened from a new portal is fetched anew)
    try { const pv = (/[?&]v=(\w+)/.exec((document.querySelector('script[src*="app.js?v="]') || {}).src || '') || [])[1]; if (pv && !/[?&]pv=/.test(url)) url += '&pv=' + pv; } catch (e) {}
    const m = /^\.\.\/([a-z0-9-]+\/\?skin=atlas(?:&[a-z0-9]+=[A-Za-z0-9%._:+~-]*)*)$/.exec(url);
    // (if the browser still puts this page away instead of dropping it: its content goes too — it is loaded anew when shown again, pageshow below)
    addEventListener('pagehide', e => { if (e.persisted) { try { document.body.replaceChildren(); } catch (er) {} } });
    try { history.pushState(history.state, '', location.href); } catch (e) { location.href = url; return; }
    location.replace(m ? 'go.html?to=' + encodeURIComponent(m[1]) : url);
  }
  function resumeGo(g) {
    try { SFX.tap && SFX.tap(); } catch (e) {}
    if (window.AtlasLoading && FULL_SKIN[g.id]) AtlasLoading.show(lang);
    setTimeout(() => { if (FULL_SKIN[g.id]) goFull('../' + g.href + '?skin=atlas'); else location.href = '../' + g.href; }, 60);   // (a game with no full 3D skin: its own page as it is)
  }
  /* お気に入り (2026-12-01): a long press (a phone) or a right click (PC) on a game — the home's tiles, the 最近遊んだゲーム strip,
     the ゲーム tab's cards — pins it; the pinned games lead the strip and carry a 📌. Again: unpinned.
     W.fav = { id: { on: ms, off: ms } } — pinned while on > off. Two times rather than a list or a flag, because the account sync
     merges atlas-v1 by keeping the larger numbers and the union of lists (shared/atlas-account.js): an unpin made on one device
     then still wins over the older pin kept on another. */
  function favOn(id) { const v = (W.fav || {})[id]; return !!v && (v.on || 0) > (v.off || 0); }   // (functions, not consts: boot() above already draws the strip)
  function favList() { return Object.keys(W.fav || {}).filter(id => favOn(id) && A_.GAMES.some(g => g.id === id)).sort((a, b) => W.fav[a].on - W.fav[b].on); }
  function favMark() {
    document.querySelectorAll('#iconGrid .ic[data-g]').forEach(b => b.classList.toggle('fav', favOn(b.dataset.g)));
    document.querySelectorAll('#allGames [data-open]').forEach(a => { const c = a.closest('.glc'); if (c) c.classList.toggle('fav', favOn(a.dataset.open)); });
    svMark(document);
  }
  /* (2026-12-10 ユーザー「セーブしたゲームはセーブアイコンみたいなのをゲーム一覧とかゲームアイコン群につけるといいかも」) a game with a
     saved game in progress (途中セーブ, localStorage atlas-save-<id>) carries a small blue floppy on its icon — the home's icons, the
     最近遊んだゲーム strip, the ゲーム tab's list */
  function svHas(id) { try { return !!window.GameSave && ['atlas-save-', 'atlas-auto-'].some(k => { const d = GameSave.get(k + id); return !!(d && d.v === 1 && d.snap); }); } catch (e) { return false; } }   // (an autosave left by a game that was cut off counts too)
  function svMark(scope) {
    if (!window.GameSave) return;
    const tip = GameSave.tx('data', lang);
    const put = (host, on) => { let b = host.querySelector(':scope > .svb'); if (on && !b) { b = document.createElement('span'); b.className = 'svb'; b.innerHTML = GameSave.icon; host.appendChild(b); } if (b) { b.hidden = !on; b.title = tip; } };
    (scope || document).querySelectorAll('.ic[data-g], .rci[data-g]').forEach(e => { const a = e.querySelector('.art'); if (a) put(a, svHas(e.dataset.g)); });
    (scope || document).querySelectorAll('.glc [data-open]').forEach(a => { const c = a.closest('.glc'); if (c && !a.dataset.open.startsWith('mu-')) put(c, svHas(a.dataset.open)); });
  }
  function favToggle(id) {
    const g = A_.GAMES.find(x => x.id === id); if (!g) return;
    const on = !favOn(id); W.fav = W.fav || {};
    const v = W.fav[id] = Object.assign({ on: 0, off: 0 }, W.fav[id]), now = Math.max(Date.now(), (v.on || 0) + 1, (v.off || 0) + 1);
    if (on) v.on = now; else v.off = now;
    A_.save(W); try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    toast(t(on ? 'fav.on' : 'fav.off', { g: gname(g) })); renderRecent(); favMark();
  }
  (() => {   // the long press: ~0.5 s still; a move, a scroll or a lifted finger cancels it, and the tap that ends it opens nothing
    let tm = 0, sx = 0, sy = 0, fired = 0;
    const hit = e => { const el = e.target && e.target.closest && e.target.closest('#recent [data-g],#recentG [data-g],#iconGrid [data-g],#allGames [data-open]');
      const id = el && (el.dataset.g || el.dataset.open); return id && A_.GAMES.some(g => g.id === id) ? id : ''; };
    const stop = () => clearTimeout(tm), late = () => fired && Date.now() - fired < 1200;
    addEventListener('pointerdown', e => { stop(); if (e.pointerType === 'mouse') return; const id = hit(e); if (!id) return; sx = e.clientX; sy = e.clientY;
      tm = setTimeout(() => { fired = Date.now(); favToggle(id); }, 520); }, true);
    addEventListener('pointermove', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) stop(); }, true);
    ['pointerup', 'pointercancel', 'scroll'].forEach(k => addEventListener(k, stop, true));
    addEventListener('click', e => { if (late() && hit(e)) { e.preventDefault(); e.stopImmediatePropagation(); fired = 0; } }, true);
    addEventListener('contextmenu', e => { const id = hit(e); if (!id) return; e.preventDefault(); if (late()) return; stop(); fired = e.pointerType === 'mouse' || !e.pointerType && matchMedia('(hover:hover)').matches ? 0 : Date.now(); favToggle(id); }, true);
  })();
  function renderGrid() {
    const list = visibleGames(), mus = visibleMu();
    const rnd = list.length ? `<button type="button" class="ic rnd" id="rndTile" style="--c:#8d6bff" aria-label="${esc(t('rnd.n'))}"><span class="art">${RND_SVG}<img class="rimg" alt="" decoding="async" hidden></span>
      <span class="lab"><span class="n">${esc(t('rnd.n'))}</span><span class="pr"><i style="width:100%"></i></span></span></button>` : '';
    $('iconGrid').innerHTML = rnd + list.map(g => { const b = A_.badges(g)[0];
      return `<button class="ic" data-g="${g.id}" style="--c:${g.color}"><span class="art"><span class="no">${gno(g)}</span>${artImg(g)}</span>${b ? `<span class="bdg">${badgeHtml(b)}</span>` : ''}
        <span class="lab"><span class="n">${esc(gname(g))}</span>${P[g.id] && P[g.id].touched ? `<span class="pr" title="${esc(t('tab.ach'))} ${achPct(g)}%"><i style="width:${achPct(g)}%"></i></span>` : '<span class="pr off" aria-hidden="true"></span>'}</span></button>`; }).join('')   // (the awards' bar only on games played: on every tile it was a row of empty 0% bars, 2026-12-01; the empty one keeps the tiles' height)
      + mus.map(g => `<button class="ic mu" data-mu="${g.mu}" style="--c:${g.color}" title="${esc(muDesc(g))}"><span class="art">${muArt(g)}</span><span class="bdg">${MU_BADGE}</span><span class="lab"><span class="n">${esc(muName(g))}</span></span></button>`).join('');
    $('iconGrid').querySelectorAll('[data-mu]').forEach(b => { b.onclick = () => openMu(b.dataset.mu); });
    $('gNone').hidden = !!(list.length + mus.length); $('gNone').textContent = t('search.none');
    $('iconGrid').querySelectorAll('[data-g]').forEach(b => { b.onclick = () => flyOpen(b.dataset.g, b.querySelector('img')); });
    if ($('rndTile')) $('rndTile').onclick = () => rollRandom(list);
    if (window.AtlasGameList && AtlasGameList.fitLabels) inFrame('labels', () => AtlasGameList.fitLabels($('iconGrid').querySelectorAll('.ic span.n')));   // long names shrink rather than end in "…"
    favMark();
  }
  // random: the die hops, a quick roulette of the visible games' icons, then the picked one flies to the board
  let rolling = false;
  function rollRandom(list) {
    if (rolling || flying || !list.length) return;
    rolling = true;
    const tile = $('rndTile'), img = tile.querySelector('.rimg'), pick = list[Math.random() * list.length | 0];
    const pi = list.indexOf(pick), seq = [];
    for (let i = 0; i < 9; i++) seq.push(list[(pi + 1 + i) % list.length]);   // cycles round and stops on the pick
    seq.push(pick);
    tile.classList.add('roll'); SFX.boing();
    let k = 0, delay = 300;
    const stepR = () => {
      const g = seq[k];
      img.src = artSrc(g); img.hidden = false; tile.style.setProperty('--c', g.color); tile.classList.add('show');
      img.animate && img.animate([{ transform: 'translateY(-10px) scale(.86)' }, { transform: 'none' }], { duration: 120, easing: 'ease-out' });
      SFX.tok();
      if (++k < seq.length) { delay = 45 + k * k * 2.6; setTimeout(stepR, delay); }
      else { tile.querySelector('.n').textContent = gname(pick); setTimeout(() => { rolling = false; flyOpen(pick.id, img); }, 260); }
    };
    setTimeout(stepR, 280);
  }
  // today's game: one per day (the same for everybody), with a short history; tap → its chabudai view
  // (2026-12-09 こあ「ほんじつのゲームにはアルファ版のタイトルを載せないように」: ALPHA / PRE titles are left out of the rotation)
  function todayGame() { const L = A_.GAMES.filter(g => !g.alpha), d = Math.floor(Date.parse(A_.ymd(Date.now())) / 864e5), n = L.length; return L[((d * 3) % n + n) % n]; }
  function renderToday() {
    const g = todayGame(), el = $('today');
    const hk = 'hist.' + g.id, hs = t(hk) !== hk ? t(hk) : ((window.ATLAS_I18N && ATLAS_I18N.en[hk]) || '');   // a short history or trivia — never the rules (falls back to English, else empty)
    el.style.setProperty('--c', g.color);
    el.innerHTML = `<span class="pan">${artImg(g).replace(' loading="lazy"', '')}</span>
      <span class="tx"><span class="kk"><span class="lbl">☀ ${esc(t('today.h'))}</span><span class="dt">${esc(new Date().toLocaleDateString(lang, { month: 'short', day: 'numeric', weekday: 'short' }))}</span></span>
        <b>${esc(gname(g))}</b><span class="hs">${esc(hs)}</span>
        <span class="ft">${window.Historia && (!Historia.has || Historia.has(g.id)) ? `<span class="hsb" role="button" tabindex="0" data-hist="${g.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20h14M6 20V10M10 20V10M14 20V10M18 20V10M4 10h16M12 3l8 4.5H4z"/></svg><span class="hsl">${esc(t('gl.histSee'))}</span></span>` : ''}<span class="btn sm" role="button" tabindex="0" data-go>${esc(placeT('go'))} ▶</span></span></span>`;
    // the history fills the room above the two buttons; it is cut (…) only where the card truly has no more height
    // the history scrolls inside the card (no cut); only the picture and the ▶ button open the table
    el.setAttribute('aria-label', t('today.h') + ': ' + gname(g));
    const goT = e => { if (e) { e.preventDefault(); e.stopPropagation(); } flyOpen(g.id, el.querySelector('.pan img')); };
    el.onclick = e => { if (e.target.closest('.pan, [data-go]')) goT(e); };
    { const b = el.querySelector('[data-go]'); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') goT(e); }; }
    const hb = el.querySelector('[data-hist]');   // ヒストリアを見る: the history book of today's game (not the table)
    if (hb) { const go = e => { e.preventDefault(); e.stopPropagation(); if (window.AtlasMissions) AtlasMissions.page('historia'); Historia.open(g.id); };
      hb.onclick = go; hb.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') go(e); };
      // when 「ヒストリアを見る」 doesn't fit its button (narrow phones, long languages) it says just 「ヒストリア」
      const lb = hb.querySelector('.hsl'), fitH = () => { if (!hb.isConnected) return; lb.textContent = t('gl.histSee'); if (hb.scrollWidth > hb.clientWidth + 1) lb.textContent = t('gl.historia'); };
      requestAnimationFrame(fitH); if (document.fonts) document.fonts.ready.then(fitH);
      if (!renderToday.rs) { renderToday.rs = 1; let q = 0; addEventListener('resize', () => { clearTimeout(q); q = setTimeout(() => { const f = document.querySelector('#today [data-hist]'); if (f && f.__fit) f.__fit(); }, 150); }); }
      hb.__fit = fitH; }
  }

  /* オススメ (2026-12-09 ユーザー指定): four games chosen by hand, in one box beside 本日のゲーム (PC only — ≤860px it is hidden and the
     phone home stays as it was). The user swaps them from time to time: edit RECO (ids of A_.GAMES, four, in order). */
  const RECO = ['icereversi', 'riichi', 'nobiru', 'golf'];
  /* a one-liner wrapped at natural places (2026-12-09 ユーザー「改行を自然に」): Japanese/Chinese have no spaces, so the words
     (Intl.Segmenter) are grouped into phrases — a new phrase starts after a particle or a mark, and after a word ending in kana
     unless a kanji word follows (打ち|麻雀 stay together) — each one an unbreakable span. Other languages wrap at their spaces. */
  function phraseHtml(s) {
    if (!/^(ja|zh|zh-TW)$/.test(lang) || !window.Intl || !Intl.Segmenter) return esc(s);
    const part = /^(の|を|に|が|は|で|と|へ|も|や|て|から|まで|より|って)$/, cont = /^[\u4e00-\u9fff\u30a0-\u30ff]/, mark = /^[、。，！？!?・\s]+$/;
    const segs = [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(s)].map(x => x.segment), out = [];
    let cur = '', cut = false;
    segs.forEach((w, i) => {
      if (cur && cut && !mark.test(w)) { out.push(cur); cur = ''; }
      cur += w;
      const nx = segs[i + 1] || '';
      cut = mark.test(w) || (lang === 'ja' && !part.test(nx) && !mark.test(nx) && (part.test(w) || (/[のをにがはでとへもて]$/.test(w) && (w.length > 2 || /[^\u3040-\u309f]/.test(w))) || (w.length > 1 && /[うくぐすつぬぶむるい]$/.test(w) && !cont.test(nx))));
    });
    if (cur) out.push(cur);
    return out.map(x => `<span class="ph">${esc(x)}</span>`).join('');
  }
  function renderReco() {
    const el = $('reco'); if (!el) return;
    const L = RECO.map(id => A_.GAMES.find(g => g.id === id)).filter(Boolean).slice(0, 4);
    el.hidden = !L.length; if (!L.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<span class="kk"><span class="lbl">★ ${esc(t('reco.h'))}</span></span>
      <span class="rcw">${L.map(g => { const b = A_.badges(g)[0], tl = t('tl.' + g.id);
        const ss = window.AtlasGameList && AtlasGameList.shotSrc ? AtlasGameList.shotSrc(g.id) : '';   // PC: the play screenshot fills the panel (home.css), phone: the 3D icon
        return `<span class="rc${ss ? ' hss' : ''}" role="button" tabindex="0" data-g="${g.id}" style="--c:${g.color}"><span class="rp">${ss ? `<img class="rss" src="${ss}" width="520" height="390" alt="" loading="lazy" decoding="async">` : ''}${artImg(g)}${b ? `<span class="bdg">${badgeHtml(b)}</span>` : ''}</span><b>${esc(gname(g))}</b><small>${tl !== 'tl.' + g.id ? phraseHtml(tl) : ''}</small></span>`; }).join('')}</span>`;
    el.setAttribute('aria-label', t('reco.h'));
    el.querySelectorAll('.rc[data-g]').forEach(b => { const f = e => { e.preventDefault(); e.stopPropagation(); flyOpen(b.dataset.g, b.querySelector('.rp img:not(.rss)')); };
      b.onclick = f; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') f(e); }; });
    if (window.AtlasGameList && AtlasGameList.fitLabels) inFrame('recoLabels', () => AtlasGameList.fitLabels(el.querySelectorAll('.rc > b')));
  }

  /* 今日の一問 (2026-12-01): one puzzle a day across the games (the same for everybody), on the home under 今日のゲーム. It is that
     game's own puzzle of the day (atlas/puzzles.js → the full game's daily store), played on the 3D table with its guide. Solved →
     ¢50, and every 7th day in a row ¢150 more, claimed here once a day into W.bonus (coins stay derived). Yesterday's is claimed too
     (solved late at night, the home seen next morning). W.dq = { last: 'YYYY-MM-DD' (the last day claimed), s: streak, b: best }. */
  const DQ_COIN = 50, DQ_WEEK = 150;
  const dqPool = () => ((window.AtlasPuzzles && AtlasPuzzles.dailyIds) || []).filter(id => id !== 'gomoku' && pz3dOf(id) && A_.GAMES.some(g => g.id === id)).sort();
  function dqGame(ds) {
    const P = dqPool(), n = P.length; if (!n) return null;
    const d = Math.floor(Date.parse(ds) / 864e5), gcd = (a, b) => b ? gcd(b, a % b) : a, k = [7, 5, 3, 1].find(x => gcd(x, n) === 1);
    return P[((d * k + 3) % n + n) % n];
  }
  const dqDays = () => { const now = Date.now(); return { today: A_.ymd(now), yest: A_.ymd(now - 864e5), y2: A_.ymd(now - 2 * 864e5) }; };
  function dqClaim() {
    const q = W.dq = W.dq || { last: '', s: 0, b: 0 }, D = dqDays(); let amt = 0;
    [[D.yest, D.y2], [D.today, D.yest]].forEach(([ds, prev]) => {
      if ((q.last || '') >= ds) return;
      const id = dqGame(ds); if (!id || !(window.AtlasPuzzles && AtlasPuzzles.done(id, 'd1', ds))) return;
      q.s = q.last === prev ? (q.s || 0) + 1 : 1; q.last = ds; q.b = Math.max(q.b || 0, q.s);
      amt += DQ_COIN + (q.s % 7 === 0 ? DQ_WEEK : 0);
    });
    if (amt) { W.bonus += amt; A_.save(W); }
    return amt;
  }
  function renderDQ() {
    const el = $('dq'); if (!el) return;
    const D = dqDays(), id = dqGame(D.today), g = id && A_.GAMES.find(x => x.id === id);
    el.hidden = !g; if (!g) { el.innerHTML = ''; return; }
    const from = C.balance, amt = dqClaim();
    const GD = (AtlasPuzzles.G || {})[id] || {}, who = GD.name ? (GD.name[lang] || GD.name.en) : '', ok = pzDone(id, 'd1');
    const q = W.dq || {}, st = q.last === D.today || q.last === D.yest ? q.s || 0 : 0;
    el.style.setProperty('--c', g.color);
    el.innerHTML = `<span class="dqi">${GD.guide ? `<img src="${GD.guide}" alt="" decoding="async">` : artImg(g)}</span>
      <span class="dqt"><span class="dqk"><span class="lbl">${esc(t('dq.h'))}</span>${st ? `<span class="dqs">🔥 ${esc(t('dq.st', { n: st }))}</span>` : ''}</span>
        <b>${esc(gname(g))}</b><small>${esc(ok ? t('dq.ok') : who ? t('dq.sub', { n: who, c: DQ_COIN }) : t('dq.sub0', { c: DQ_COIN }))}</small></span>
      <span class="btn sm${ok ? ' ok' : ''}" data-go>${ok ? '✓<span class="bt"> ' + esc(t('dq.again')) + '</span>' : esc(t('dq.go')) + ' ▶'}</span>`;
    el.setAttribute('aria-label', t('dq.h') + ': ' + gname(g));
    el.onclick = () => { try { SFX.tap && SFX.tap(); } catch (e) {} openBoard(id).then(() => startPuzzle({ daily: 'd1' })); };
    if (amt) { refresh(); showCoins(from); requestAnimationFrame(() => { const r = el.querySelector('.dqi').getBoundingClientRect(); flyCoins(r, from, C.balance, () => { if (page === 'home') renderProfile(); }); toast(t('dq.got', { n: amt })); }); }
  }

  /* 今週のゲーム (2026-12-01): the weekly event (atlas/missions.js ウィークリー) on the home under 今日の一問 — the game of the week
     (coins ×2), how many of its three missions are done, and the limited frame they win. Tap → the missions' weekly tab. */
  function renderWK() {
    const el = $('wk'); if (!el) return;
    const w = window.AtlasMissions && AtlasMissions.week ? AtlasMissions.week() : null, g = w && A_.GAMES.find(x => x.id === w.g);
    el.hidden = !g; if (!g) { el.innerHTML = ''; return; }
    el.style.setProperty('--c', g.color);
    el.innerHTML = `<span class="dqi">${artImg(g)}</span>
      <span class="dqt"><span class="dqk"><span class="lbl">${esc(w.tx.h)}</span><span class="x2">${esc(w.tx.b)}</span><span class="dqs wl">⏳ ${esc(w.tx.left)}</span></span>
        <b>${esc(gname(g))}</b><small>${esc(w.tx.sub)}</small></span>
      <span class="wkf${w.got ? ' got' : ''}">${w.frame ? `<img src="../images/atlas/frame/${w.frame.slice(2)}.webp?v=1" alt="">` : ''}${w.can ? `<i>${w.can}</i>` : ''}${w.got ? '<em>✓</em>' : ''}</span>`;
    el.setAttribute('aria-label', w.tx.h + ': ' + gname(g));
    el.onclick = () => { try { SFX.tap && SFX.tap(); } catch (e) {} AtlasMissions.open('wk'); };
  }

  // 旅のパスポート (atlas/stamps.js, 2026-12-01): the card beside 今週のゲーム — the stamps so far and the region nearest to full
  function renderSB() { const el = $('sb'); if (!el) return; if (!window.AtlasStamps) { el.hidden = true; return; } AtlasStamps.card(el); }

  /* ---------- 3D board viewer ---------- */
  let glOK = false, bvGame = null, session = null;
  if (window.AtlasPlaytime) AtlasPlaytime.who(() => session && bvGame ? bvGame.id : '');   // (the play time: while a game, puzzle or lesson is open on the table — shared/playtime.js)
  // card games are 2D only, like the puzzle games (no 3D table): the board card says so and Play opens the game
  const CARD2D = { bridge: true, poker: true, blackjack: true, baccarat: true, guandan: true, solitaire: true, hanafuda: true, hearts: true };
  const pref = (() => { try { return JSON.parse(localStorage.getItem('atlas-play') || '{}'); } catch (e) { return {}; } })();
  // reversi's AI ladder: 2026-11-11 its 25 levels became 28 (Lv.17–27 by depth, the strongest is Lv.28). The saved choice moves to
  // the new level of about the same strength (board/reversi/index.html LV_25TO28); 'reversi:lvV' 2 = the 25-level ladder (also when unset), 3 = 28.
  // (Done here, not in games/reversi.js: that loads after the sheet is drawn, and this object is written back as it is.)
  // カーリングリバーシ 2026-12-08: 10 → 20 levels (Lv.1–10 new weaker ones, Lv.11–20 = the old Lv.1–10): the saved choice keeps its strength
  if ((+pref['icereversi:lvV'] || 0) < 2) {
    const n = Math.round(+pref['icereversi:lv']) || 0; if (n >= 1 && n <= 10) pref['icereversi:lv'] = n + 10;
    pref['icereversi:lvV'] = 2; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  // 2026-12-09 re-spread (the former Lv.11 is now Lv.4, Lv.2 · 5 · 8 are Lv.1 · 2 · 3, Lv.12–20 spread over Lv.5–20: engine.js LEVELS)
  if (pref['icereversi:lvV'] === 2) {
    const n = Math.round(+pref['icereversi:lv']) || 0;
    if (n >= 1) pref['icereversi:lv'] = n <= 3 ? 1 : n <= 6 ? 2 : n <= 9 ? 3 : n <= 11 ? 4 : Math.min(20, 4 + Math.round((n - 11) * 16 / 9));
    pref['icereversi:lvV'] = 3; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  // 2026-12-16 (ユーザー「Lv1〜3が弱すぎなので4〜をLv1に、Lv12くらいまでを程よく慣らして」): Lv1–12 now spread the former Lv4–12 (engine.js LEVELS)
  if (pref['icereversi:lvV'] === 3) {
    const n = Math.round(+pref['icereversi:lv']) || 0;
    if (n >= 1 && n < 12) pref['icereversi:lv'] = Math.max(1, Math.round(1 + (n - 4) * 11 / 8));
    pref['icereversi:lvV'] = 4; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  if (pref['reversi:lvV'] !== 3) {
    const n = Math.round(+pref['reversi:lv']) || 0, M = { 17: 18, 18: 19, 19: 20, 20: 21, 21: 21, 22: 23, 23: 24, 24: 26, 25: 28 };
    if (M[n]) pref['reversi:lv'] = M[n];
    pref['reversi:lvV'] = 3; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  // 2026-11-13: 28 → 36 levels (Lv.1–28 = the old Lv.1–20 and 8 new ones; 天上 Lv.29–36 = the old Lv.21–28: board/reversi/index.html LV_28TO36).
  // (The portal's picker shows the 天上 levels too since the same day: the boss is a gacha-only UR and a win gives nothing.)
  if (pref['reversi:lvV'] !== 4) {
    const n = Math.round(+pref['reversi:lv']) || 0, M = [0, 1, 2, 3, 4, 5, 6, 7, 9, 11, 12, 14, 16, 18, 20, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36];
    if (M[n]) pref['reversi:lv'] = M[n];
    pref['reversi:lvV'] = 4; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  // 2026-11-17 (天上): the games whose top levels became 天上 got steps added below them — the levels were renumbered
  // (each game's LV_MIG: the old level → the new one). The card's saved choice follows once.
  // 2026-11-22: 天上Ⅰ・Ⅱ (the learned evaluation at 四段・五段's time) added below the old 天上 — the card's saved 天上 moves up by two
  if (pref.lvLt22 !== 1) {   // (2026-11-22: ラトルンクロルム renumbered — 天上)
    const MIG = [1, 2, 4, 6, 7, 8, 9, 10, 13, 15, 16, 17, 18, 19, 20, 21, 21, 22, 23, 24];
    ['lv', 'lv2'].forEach(k => { const n = Math.round(+pref['latrunculi:' + k]) || 0; if (n >= 1 && MIG[n - 1]) pref['latrunculi:' + k] = MIG[n - 1]; });
    pref.lvLt22 = 1; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  if (pref.lvV22 !== 1) {
    ['agon', 'ugolki', 'amazons'].forEach(g => ['lv', 'lv2'].forEach(k => { const n = Math.round(+pref[g + ':' + k]) || 0; if (n > 23 && n <= 26) pref[g + ':' + k] = n + 2; }));
    pref.lvV22 = 1; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  if (pref.lvV17 !== 1) {
    const MIG = {"konane":[1,2,3,4,5,6,8,9,10,11,13,14,15,16,17,18,19,20,22,23,24,25,26],"ugolki":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,22,23,24,25,26],"agon":[1,2,3,4,5,6,7,8,10,11,13,14,16,17,18,19,20,21,22,23,24,25,26],"amazons":[1,2,3,4,5,6,7,9,11,12,13,14,15,17,18,19,20,21,22,23,24,25,26],"tafl":[1,2,3,4,6,7,8,9,10,11,12,14,15,16,17,19,21,22,24,25,26,27,28,29,30],"chess":[1,2,3,5,7,9,11,13,15,16,17,18,20,21,22,23,25,26,27,28,29,30,31,32,33],"shogi":[1,3,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,21,23,24,25,26,27,28,29,30],"go":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,20,22,24,26,28,29,30,31,32,33,34,35,36,37],"connect4":[1,3,4,5,6,7,8,9],"mancala":[1,2,3,4,5,6,7,8,10,11],"dots":[1,3,5,6,7,8,9,10,11,12],"morris":[1,2,3,4,5,6,7,9,10,11,12]};
    Object.keys(MIG).forEach(g => ['lv', 'lv2'].forEach(k => { const n = Math.round(+pref[g + ':' + k]) || 0; if (n >= 1 && MIG[g][n - 1]) pref[g + ':' + k] = MIG[g][n - 1]; }));
    pref.lvV17 = 1; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
  }
  // the textures of the room and of each board are drawn in workers (texgen.js): the work is tagged per board,
  // and a board is only shown once its pictures are done (texReady)
  const TG = window.AtlasTexGen;
  const tagged = (name, fn) => TG ? TG.group(name, fn) : fn();
  const texBusy = id => !!TG && TG.busy([id, 'room']);
  const texReady = id => { if (!TG) return Promise.resolve(); TG.prioritize([id, 'room']); return TG.idle([id, 'room']); };
  let glFirst = false;
  function initGL(late) {
    if (glOK || !window.THREE) return glOK;
    try { tagged('room', () => Table3D.mount($('gl'), late ? { lateEnv: true } : undefined)); glOK = true; } catch (e) { glOK = false; }
    // (phones: the room is built here, at the first board — glFirst keeps the view hidden till its pictures are done, as a board's own
    // are waited for: else the half-drawn room — black walls, a bare table — showed for a moment)
    if (glOK && !HOME_GL && TG) { glFirst = true; TG.idle(['room']).then(() => { glFirst = false; }); }
    return glOK;
  }
  /* tap an icon → it flies to the centre spinning, then turns into the 3D board (≈0.8 s) */
  let flying = false;
  // (2026-12-07 ユーザー「アイコンがでっぱなしになる事が多々ある」) the flying icon must never outlive the opening of the board:
  // flyPop = the icon of the flight under way pops now (openBoard0 calls it — the card on screen means the icon goes, whichever way
  // the board was opened); flyDrop = it is taken away at once (the board closed or stepped while it flies, the page hidden / left)
  let flyPop = null, flyDrop = null;
  function warm(id) { if (window.AtlasLazy && !AtlasLazy.loaded(id)) return; if (initGL()) tagged(id, () => Table3D.prepare(id)); }   // (a game whose files are not loaded yet: not built from the bare fallback board)   // (the icon intro isn't used by the portal: no icon model is built / compiled)
  function flyOpen(id, img) {
    if (flying) return;
    if (window.AtlasLazy) AtlasLazy.need(id);   // (its files load while the icon flies)
    if (!img || !img.animate) return openBoard(id);   // (animations run even with the OS 'reduce motion' setting: they're part of the design)
    flying = true; initGL();
    const r = img.getBoundingClientRect(), W = innerWidth, H = innerHeight, wide = W > 900 && W / H > 1.25;
    const cx = W / 2, cy = H / 2;   // the exact centre of the screen
    // wrapper does the travel (translate/scale), the image inside does the 3D spin → both run on the compositor
    const wrap = document.createElement('div'), fly = img.cloneNode();
    fly.removeAttribute('loading'); fly.removeAttribute('class');
    Object.assign(wrap.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 90, pointerEvents: 'none', perspective: '700px' });
    Object.assign(fly.style, { width: '100%', height: '100%', objectFit: 'contain', display: 'block', filter: 'drop-shadow(0 14px 12px rgba(0,0,0,.25))', transformOrigin: '50% 55%', backfaceVisibility: 'visible' });
    wrap.appendChild(fly); document.body.appendChild(wrap); img.style.visibility = 'hidden';
    // the icon goes for good: its animations stopped first, hidden, then taken out (iOS Safari: a layer taken out with its 3D
    // transform still filled could stay painted over the board — the perspective / spin are let go before the pop, see finish)
    let gone = false;
    const drop = () => {
      if (gone) return; gone = true;
      try { wrap.getAnimations({ subtree: true }).forEach(a => a.cancel()); } catch (e) {}
      wrap.style.display = 'none'; wrap.remove(); img.style.visibility = '';
      if (flyDrop === drop) { flyDrop = flyPop = null; flying = false; }
    };
    flyDrop = drop;
    const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2), sc = Math.min(W * .55, 280) / Math.max(r.width, 1);
    const T1 = 560;
    // sounds follow the phases below: squash → leap (boing), two spins (whoosh ×2), landing (tok)
    SFX.boing(40); SFX.whoosh(110, .19); SFX.whoosh(290, .19); SFX.tok(515);
    wrap.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: 'translate(0,8px) scale(1.06)', offset: .14 },
      { transform: `translate(${dx * .45}px, ${dy * .45 - Math.min(140, H * .16)}px) scale(${1 + (sc - 1) * .55})`, offset: .58 },
      { transform: `translate(${dx}px, ${dy}px) scale(${sc * 1.06})`, offset: .86 },
      { transform: `translate(${dx}px, ${dy}px) scale(${sc})` },
    ], { duration: T1, easing: 'cubic-bezier(.35,0,.25,1)', fill: 'forwards' });
    fly.animate([   // squash → stretch while leaping → two full turns (coin flip) → landing squash
      { transform: 'scale(1,1) rotateY(0)' },
      { transform: 'scale(1.18,.78) rotateY(0)', offset: .14 },
      { transform: 'scale(.86,1.2) rotateY(300deg)', offset: .5 },
      { transform: 'scale(1,1) rotateY(640deg)', offset: .84 },
      { transform: 'scale(1.12,.88) rotateY(720deg)', offset: .93 },
      { transform: 'scale(1,1) rotateY(720deg)' },
    ], { duration: T1, easing: 'linear', fill: 'forwards' });
    let done = false;
    const finish = () => {   // pop: the icon bursts and the board lands
      if (done) return; done = true;
      if (flyPop === finish) flyPop = null;
      setTimeout(drop, 1400);   // (set first: whatever happens below, the icon goes — an animation that never reports its end, a hidden tab, a busy phone, 2026-11-16)
      // BANG: the icon swells and pops inside a puff of smoke; the board appears the moment it vanishes
      try {
        fly.getAnimations().forEach(a => a.cancel()); wrap.style.perspective = 'none';   // (the spin is over: no 3D layer left for the pop)
        wrap.animate([{ opacity: 1, transform: `translate(${dx}px, ${dy}px) scale(${sc})` }, { opacity: 1, transform: `translate(${dx}px, ${dy + 6}px) scale(${sc * 1.12},${sc * .86})`, offset: .35 }, { opacity: 1, transform: `translate(${dx}px, ${dy - 6}px) scale(${sc * 1.3})`, offset: .7 }, { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(${sc * .2})` }], { duration: 230, easing: 'ease-in', fill: 'forwards' })
          .onfinish = drop;
      } catch (e) { drop(); }
      try { magic(cx, cy, 0, Math.min(W * .55, 280), -110); SFX.pop(140); SFX.shimmer(190); SFX.chime(420); } catch (e) {}   // swell & pop → smoke / sparkle burst → the board appears (reveal at 400 ms)
      setTimeout(() => window.Table3D && Table3D.reveal(), 400);   // after the icon has gone and the smoke is at its fullest
    };
    flyPop = finish;
    setTimeout(() => {
      // keep it alive (wobble) while the board is being built, so a slow phone never shows a frozen icon
      fly.animate([{ transform: 'rotateY(720deg) translateY(0)' }, { transform: 'rotateY(740deg) translateY(-6px)' }, { transform: 'rotateY(700deg) translateY(0)' }], { duration: 360, iterations: Infinity, easing: 'ease-in-out' });
      // (2026-12-07) the pop no longer waits two frames after the board is built: openBoard0 pops it as the card comes up (flyPop), and
      // finish runs here too even when opening the card throws — before, a card that threw part way (the 2D-only games' kind picker)
      // left the icon over the open board until the 7 s safety net, and slow first frames on a phone kept it there for seconds
      const go = () => requestAnimationFrame(() => setTimeout(() => {
        if (done) return;   // (the 7 s safety net has opened it already: a late go would open it again over another board stepped to)
        try { openBoard(id, true, true); } finally { finish(); }
      }, 0));
      (window.AtlasLazy ? AtlasLazy.need(id) : Promise.resolve()).then(() => {   // (its files first: atlas/lazy.js)
        try { warm(id); } catch (e) {}
        if (texBusy(id)) texReady(id).then(go, go); else go();   // (the icon keeps wobbling meanwhile)
      }).catch(go);   // (its files failed to load: open the card anyway — the icon never stays)
    }, T1);
    setTimeout(() => { if (done) return; try { openBoard(id, true, true); } catch (e) {} finish(); }, T1 + 7000);   // (a step that never answers: after 7 s the icon pops and the card opens all the same)
  }
  // the page put away (another app, the tab left) after the icon has popped: it is taken out now rather than on a timer that resumes later
  addEventListener('pagehide', () => { if (flyDrop) flyDrop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && flyDrop && !flyPop) flyDrop(); });
  // magic: sparkles trail the rising icon, then rain down and twinkle over the board as it appears
  function magic(cx, cy, rise, size, shift = 0) {
    const box = document.createElement('div'); box.className = 'magic'; document.body.appendChild(box);
    const W = innerWidth, H = innerHeight, big = Math.hypot(W, H) / 2, sm = Math.min(W, H);
    const cols = ['#ffd84a', '#fff6b0', '#ff8fd0', '#7fdcff', '#b99bff', '#ffffff', '#7af0b0', '#ff9b5a'];
    const add = (x, y, delay, kf, dur, sz, cls) => {
      const e = document.createElement('i'); if (cls) e.className = cls; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = e.style.height = sz + 'px'; e.style.color = cols[Math.random() * cols.length | 0];
      box.appendChild(e); e.animate(kf, { duration: dur, delay: Math.max(0, delay + shift), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
    };
    const gr = $('gl').getBoundingClientRect(), bx = gr.left + gr.width / 2, by = gr.top + gr.height / 2;   // where the board appears
    // 1) trail behind the icon as it zips up
    for (let i = 0; i < (rise ? 30 : 0); i++) {
      const t = i / 30, x = cx + (Math.random() - .5) * size * .8, y = cy - rise * t + (Math.random() - .5) * 50;
      add(x, y, t * 220, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2) rotate(0)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.2) rotate(90deg)', offset: .3 }, { opacity: 0, transform: `translate(-50%,-50%) translateY(${30 + Math.random() * 50}px) scale(.3) rotate(200deg)` }], 560, 16 + Math.random() * 22);
    }
    // 2) full-screen flash + rotating light rays
    const flash = document.createElement('u'); flash.className = 'flash'; box.appendChild(flash);
    flash.animate([{ opacity: 0 }, { opacity: .85, offset: .25 }, { opacity: 0 }], { duration: 420, delay: shift + 160, easing: 'ease-out', fill: 'both' });
    const rays = document.createElement('u'); rays.className = 'rays'; rays.style.left = bx + 'px'; rays.style.top = by + 'px'; rays.style.width = rays.style.height = big * 2.4 + 'px'; box.appendChild(rays);
    rays.animate([{ opacity: 0, transform: 'translate(-50%,-50%) rotate(0deg) scale(.4)' }, { opacity: .75, transform: 'translate(-50%,-50%) rotate(40deg) scale(1)', offset: .35 }, { opacity: 0, transform: 'translate(-50%,-50%) rotate(90deg) scale(1.15)' }], { duration: 720, delay: shift + 160, easing: 'ease-out', fill: 'both' });
    // 3) "dorone": a big puff of cartoon smoke
    const smoke = document.createElement('div'); smoke.className = 'smoke'; smoke.style.left = bx + 'px'; smoke.style.top = by + 'px'; box.appendChild(smoke);
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2 + Math.random() * .3, d = sm * (.32 + Math.random() * .3), pz = sm * (.22 + Math.random() * .2), p = document.createElement('span');
      p.style.width = p.style.height = pz + 'px'; smoke.appendChild(p);
      p.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' }, { opacity: 1, transform: `translate(calc(-50% + ${Math.cos(a) * d * .5}px), calc(-50% + ${Math.sin(a) * d * .42}px)) scale(1)`, offset: .3 }, { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * d * 1.25}px), calc(-50% + ${Math.sin(a) * d * .9 - 40}px)) scale(1.45)` }], { duration: 700, delay: shift + 150 + Math.random() * 50, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
    }
    const core = document.createElement('span'); core.className = 'core'; core.style.width = core.style.height = sm * .62 + 'px'; smoke.appendChild(core);
    core.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.05)', offset: .25 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' }], { duration: 560, delay: shift + 150, easing: 'ease-out', fill: 'both' });
    // 4) stars shooting out to the edges of the screen
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + Math.random() * .2, d = big * (.6 + Math.random() * .55);
      add(bx, by, 170 + Math.random() * 80, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: `translate(calc(-50% + ${Math.cos(a) * d * .55}px), calc(-50% + ${Math.sin(a) * d * .55}px)) scale(1.4) rotate(140deg)`, offset: .45 }, { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 40}px)) scale(.5) rotate(300deg)` }], 720, 24 + Math.random() * 30);
    }
    // 5) glitter all over the screen, twinkling out
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * W, y = Math.random() * H;
      add(x, y, 240 + Math.random() * 380, [{ opacity: 0, transform: 'translate(-50%,-50%) translateY(-40px) scale(.2)' }, { opacity: 1, transform: 'translate(-50%,-50%) translateY(0) scale(1.2) rotate(45deg)', offset: .45 }, { opacity: 0, transform: 'translate(-50%,-50%) translateY(20px) scale(.2) rotate(150deg)' }], 520, 8 + Math.random() * 18);
    }
    const ring = document.createElement('b'); ring.style.left = bx + 'px'; ring.style.top = by + 'px'; ring.style.width = ring.style.height = sm * .9 + 'px'; box.appendChild(ring);
    ring.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .35 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(2.2)' }], { duration: 600, delay: shift + 140, easing: 'ease-out', fill: 'both' });
    setTimeout(() => box.remove(), 1300);
  }
  let show3dTok = 0, pend3d = null;   // a board waiting for its textures (see openBoard)
  let bvDrawer = 0;   // phones: the board card's drawer state, kept while moving between games on the table
  // a game's 3D board / table play / rules tour load when it is opened (atlas/lazy.js): the board view waits for them (2026-11-10)
  let openTok = 0;
  // a game whose 種目 has a board of its own shows that board in the 3D view too (ルドー・パチーシ: the pachisi cloth, 2026-11-21 —
  // the museum's family tree opens pachisi straight on it); null = the game's usual board
  function ruleModel(id) {
    try { if (id === 'ludo' && pref['ludo:rule'] === 'pachisi' && Table3D.MODELS.ludo) return Table3D.MODELS.ludo(false, 'pachisi'); } catch (e) {}
    // カーリングリバーシ (2026-12-09 ユーザー「種目を選ぶと3Dビューの盤面も変わるようにしたい」): 氷河の壁 = the kerb and the corner holes, PRO = the one-circle house
    try { const z = +pref['icereversi:size'] || 0; if (id === 'icereversi' && z && Table3D.MODELS.icereversi) return Table3D.MODELS.icereversi(false, null, { wall: z === 1, pro: z === 2 }); } catch (e) {}
    return null;
  }
  /* ---------- the loading bar (atlas/progress.js, 2026-12-08 ユーザー「ロード中のバーと進捗がわかるようにしたい」) ----------
     over the board's place (between the top buttons and the card), for every wait of the 3D view that has no show of its own: ‹ › to a
     board whose files are not loaded yet, its pictures still being drawn, a place / board / pieces made anew, lessons, online … The
     icon's flight from the home keeps its own show (no bar). A wait shorter than ~0.2 s shows nothing. */
  const stageRect = () => {
    const bv = $('bv'), card = $('bvi'), top = 70; let r = { left: 0, top, width: innerWidth, height: innerHeight - top };
    if (bv && bv.classList.contains('on') && card) {
      const c = card.getBoundingClientRect();
      if (c.width && c.height && c.top > top + 90 && c.top < innerHeight) r.height = c.top - top;   // (the card below the board)
      else if (c.width && c.left > innerWidth * .42) r.width = c.left;   // (the card beside it: landscape phones, wide layouts)
    }
    return r;
  };
  const loadBar = (g, at) => window.AtlasProgress && !document.documentElement.classList.contains('bvboot') ? AtlasProgress.start({ at: at || stageRect, icon: g ? artSrc(g) : '' }) : null;
  // a part of the bar follows texgen's pictures for these groups until they are all drawn (→ Promise)
  function texBar(part, names) {
    if (!TG || !TG.progress) return TG ? TG.idle(names) : Promise.resolve();
    const tick = () => { const [d, n] = TG.progress(names); if (n) part.set(d / n); };
    tick(); const iv = setInterval(tick, 90);
    TG.prioritize(names);
    return TG.idle(names).then(() => { clearInterval(iv); part.set(1); }, e => { clearInterval(iv); throw e; });
  }
  // a wait with nothing to count (one file): the bar creeps on until it is over
  function barWait(p, g) { const h = loadBar(g || bvGame); if (!h) return p; h.part(1).set(0); Promise.resolve(p).then(() => h.done(), () => h.cancel()); return p; }
  // after a board / pieces / place is made anew: the bar while its pictures are drawn (none when they are done at once)
  function texAfter(g) { if (!g || !TG || !TG.progress || !texBusy(g.id)) return; const h = loadBar(g); if (!h) return; texBar(h.part(1), [g.id, 'room']).then(() => h.done(), () => h.done()); }
  let obBar = null;   // the bar of the board being opened (its files loaded, its pictures still to come: openBoard0 carries it on)
  const frame2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  function openBoard(id, push = true, flown = false) {
    const L = window.AtlasLazy;
    if (L && !L.loaded(id)) {
      const tok = ++openTok; document.body.classList.add('lz-wait');
      const g = A_.GAMES.find(x => x.id === id), h = flown ? null : loadBar(g);
      if (obBar && obBar !== h) obBar.cancel(); obBar = null;
      const fp = h && h.part(.62), bp = h && h.part(.08), tp = h && h.part(.3);
      const np = L.need(id, fp ? f => fp.set(f) : undefined);
      // (2026-12-09 ユーザー「スマホだと盤が出るまでに時間がかかる」) phones build the room only at the first board: it is built as soon as
      // the 3D core is there, while the game's own files are still coming (asked for just above), and its pictures are drawn in the
      // workers meanwhile too — before, all of it started after the last file had come
      if (!glOK && window.Atlas3DCore) Atlas3DCore().then(() => { if (tok === openTok && !glOK) try { initGL(); } catch (e) {} }, () => {});
      return np.then(() => (h && h.shown ? frame2() : null)).then(() => {   // (the bar at its new place before the board is built)
        document.body.classList.remove('lz-wait');
        if (tok !== openTok) { if (h) h.cancel(); return; }
        if (h) obBar = Object.assign(h, { _id: id, _bp: bp, _tp: tp });
        try { openBoard0(id, push, flown); } finally { if (h && obBar === h) { obBar = null; h.done(); } }
      });
    }
    ++openTok; if (obBar) { obBar.cancel(); obBar = null; }
    openBoard0(id, push, flown); return Promise.resolve();
  }
  let stepNav = false;   // (the ‹ › steps don't count as 最近遊んだ)
  function openBoard0(id, push = true, flown = false, relang = false) {
    const g = A_.GAMES.find(x => x.id === id); if (!g) return;
    if (!relang && !stepNav && !$('bv').classList.contains('playing')) recentPush(id);
    if (!$('bv').classList.contains('on')) bvDrawer = 0;   // freshly opened: the default (settings) card
    const back = $('bv').classList.contains('playing');   // coming back from a game / the rules on the table
    if (relang) { renderPlace(); return bvCard(g, id, push, false); }   // the language changed: only the card and the labels are rebuilt (the board stays)
    if (flyPop) flyPop();   // a flying icon pops as its card comes up (2026-12-07: it never stays over the board)
    bvGame = g; stopSession(); renderPlace();   // (the panel's 盤 row follows the game on the table)
    setTimeout(landNudge, 900);
    $('bv').classList.add('on'); $('bv').classList.remove('playing'); $('endc').classList.remove('on');
    // keep the board framed above the card whatever changes its size later (fonts, the phone drawer, coming back from a game);
    // scheduled first so it also runs if anything below fails
    [60, 600, 1000].forEach(ms => setTimeout(fitStage, ms));   // (the camera glides back by itself: no snapping)
    if (window.ResizeObserver && !window.__bvRO) { window.__bvRO = new ResizeObserver(() => fitStage()); window.__bvRO.observe($('bvi')); }
    // table play: やめる and the action bar's buttons take the HUD pill's height (--hudh), so the three read as one set (2026-11-09)
    if (window.ResizeObserver && !window.__hudRO) { window.__hudRO = new ResizeObserver(() => { const h = $('hud').offsetHeight; if (h >= 36) $('bv').style.setProperty('--hudh', h + 'px'); const q = $('bvQuit') && $('bvQuit').offsetWidth, sv = $('bvSave') && $('bvSave').offsetWidth; if (q) { $('bv').style.setProperty('--qw', q + (sv ? sv + 8 : 0) + 'px'); $('bv').style.setProperty('--qw0', q + 'px'); $('bv').style.setProperty('--qh', $('bvQuit').offsetHeight + 'px'); } }); window.__hudRO.observe($('hud')); if ($('bvQuit')) window.__hudRO.observe($('bvQuit')); if ($('bvSave')) window.__hudRO.observe($('bvSave')); }   // (--qw: やめる's width — the centred HUD keeps clear of it, 2026-12-05)
    document.body.style.overflow = 'hidden';
    if (push) history.replaceState(history.state, '', '#' + page + '/' + id);
    if (initGL()) {
      // back from a game on the table: the board settles in softly and the camera glides back (ease-in-out) to the showcase view
      const show3d = () => {
        const rm = ruleModel(id);
        if (back) { Table3D.show(id, rm, { soft: true }); Table3D.play(false, { glide: 400 }); }
        else { Table3D.show(id, rm, flown && !rm ? { magic: true, hold: true } : {}); Table3D.play(false); }
        if (document.documentElement.classList.contains('bvboot')) { document.documentElement.classList.remove('bvboot'); if (window.AtlasLoading) requestAnimationFrame(() => requestAnimationFrame(() => AtlasLoading.hide())); }   // (opened from #<page>/<game> — a game page's way back: the pages and the curtain wait for this — atlas/index.html)
      };
      if (TG && !back) try { warm(id); } catch (e) {}   // (built now, so its textures are under way)
      if (!back && texBusy(id)) {   // its textures are still being drawn (opened right after the page loaded): show it when they are done
        const tok = ++show3dTok, gl = $('gl');
        // the loading bar: the one openBoard started (its files were loaded), or one for the pictures alone (not after the icon's flight)
        let h = obBar && obBar._id === id ? obBar : null; obBar = null;
        if (!h && !flown) { h = loadBar(g); if (h) h._tp = h.part(1); }
        if (h) { if (h._bp) h._bp.set(1); texBar(h._tp, [id, 'room']).then(() => (pend3d || null)).then(() => h.done(), () => h.done()); }
        if (Table3D.swap && !glFirst) {   // (2026-11-12) the picture of the moment stays over the view meanwhile (it was hidden: the page's one colour showed)
          gl.style.visibility = '';
          pend3d = new Promise(res => Table3D.swap(() => { if (tok === show3dTok) { pend3d = null; if (bvGame === g && $('bv').classList.contains('on')) show3d(); } res(); }, texReady(id), true));   // (no fade: the new board simply appears)
        } else {
          gl.style.visibility = 'hidden';
          pend3d = texReady(id).then(() => { if (tok !== show3dTok) return; pend3d = null; gl.style.visibility = ''; if (bvGame === g && $('bv').classList.contains('on')) show3d(); });
        }
      } else { ++show3dTok; pend3d = null; $('gl').style.visibility = ''; if (Table3D.swapCancel) Table3D.swapCancel(); show3d(); }
    }
    else $('gl').innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center"><img src="${artSrc(g)}" alt="" style="width:min(70vw,420px)"></div>`;
    bvCard(g, id, push, flown);
    if (glOK && !back) prefetchAround(id);
    // a game with lessons: lessons3d.js comes in idle time while its board is on show, so the レッスン tab opens at once (2026-12-01)
    if (window.AtlasLessons && AtlasLessons.lite && AtlasLessons.has(id)) setTimeout(() => idle(() => AtlasLessons.lite && AtlasLessons.load().catch(() => {})), 2500);
    // …and a game with puzzles: the puzzles (atlas/puzzles.js; the home has only atlas/puzzles-core.js) the same way (2026-12-09)
    if (window.AtlasPuzzles && AtlasPuzzles.lite && AtlasPuzzles.has(id)) setTimeout(() => idle(() => AtlasPuzzles.lite && AtlasPuzzles.load().catch(() => {})), 2500);
  }
  /* ---------- the boards either side (‹ ›) are got ready behind the one on show (2026-11-13) ----------
     Once this board and its pictures are done and the view has settled: the neighbours' files load, their textures are drawn in the
     texgen workers, their models are built and their shaders compiled in idle time (Table3D.prefetch, in stages), then their pictures
     are uploaded one per idle slot. Stepping to one then shows it at once. Only the two neighbours stay built (unprepare).
     Stops as soon as another board is opened or a game / the rules start. Off on lite devices (memory) and with ?noprefetch. */
  let pfTok = 0;
  const PF_OFF = /[?&]noprefetch\b/.test(location.search);
  function prefetchAround(id) {
    const tok = ++pfTok; if (PF_OFF || !window.Table3D || !Table3D.prefetch || Table3D.lite) return;
    const list = A_.byUpdate(), i = list.findIndex(x => x.id === id); if (i < 0 || list.length < 2) return;
    const nbs = [...new Set([list[(i + 1) % list.length].id, list[(i - 1 + list.length) % list.length].id])].filter(n => n !== id);
    const still = () => tok === pfTok && bvGame && bvGame.id === id && $('bv').classList.contains('on') && !$('bv').classList.contains('playing') && !$('bv').classList.contains('rules');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      await texReady(id); await (pend3d || Promise.resolve()); await wait(1500); if (!still()) return;
      try { Table3D.unprepare(nbs); } catch (e) {}
      for (const n of nbs) {
        if (!still()) return;
        if (window.AtlasLazy && !AtlasLazy.loaded(n)) { await AtlasLazy.need(n); await wait(300); if (!still()) return; }
        await Table3D.prefetch(n, still, f => tagged(n, f));   // (its textures go to the workers under its own name)
        if (!still()) return;
        if (TG) await TG.idle([n]); await wait(200);
        if (still()) await Table3D.preUpload(n, still);
      }
    })().catch(() => {});
  }
  /* ---------- 種目 (shogi, 2026-11-12): the variants as cards with their starting position drawn — like the encyclopedia's own pages;
     every one plays on the 3D table (games/shogi-play.js), the full version opens with it chosen (?variant=) ---------- */
  const VCH = { p: '歩', l: '香', n: '桂', s: '銀', b: '角', r: '飛', g: '金', k: '玉', '+p': 'と' };
  function vSvg(ad, v, cls) {
    const V = ad.variants, [W, H] = V.dims(v), cw = 10, ch = 11, pd = 4, w = W * cw + pd * 2, h = H * ch + pd * 2;
    let o = `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="2.5" fill="#e9c88f" stroke="#b5874a" stroke-width="1.2"/>`;
    for (let i = 0; i <= W; i++) o += `<path d="M${pd + i * cw} ${pd}v${H * ch}" stroke="#7a5428" stroke-width="${i % W ? .35 : .6}"/>`;
    for (let j = 0; j <= H; j++) o += `<path d="M${pd} ${pd + j * ch}h${W * cw}" stroke="#7a5428" stroke-width="${j % H ? .35 : .6}"/>`;
    V.sfen(v).split('/').forEach((row, r) => { let c = 0;
      for (let i = 0; i < row.length; i++) { let x = row[i]; if (/\d/.test(x)) { c += +x; continue; } if (x === '+') x += row[++i];
        const gote = x === x.toLowerCase(), key = x.toLowerCase(), q = v === 'random' && (r < 2 || r > H - 3) ? '?' : key === 'k' && !gote ? '王' : VCH[key] || '?';
        const cx = pd + (c + .5) * cw, cy = pd + (r + .5) * ch;
        o += `<g transform="translate(${cx} ${cy})${gote ? ' rotate(180)' : ''}"><path d="M0 -4.6L3.3 -3.1L4 4.4H-4L-3.3 -3.1Z" fill="${q === '?' ? '#fff3d8' : '#fbe7c2'}" stroke="#a8763a" stroke-width=".45"/><text y="2.4" text-anchor="middle" font-size="5.2" font-weight="700" fill="${key === '+p' ? '#c0281c' : '#2a1a0e'}" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP',serif">${q}</text></g>`; c++; } });
    return o + '</svg>';
  }
  // 種目's button of the game's own card (null for a game without variants — another card's may still be in the page while it slides)
  const bvVarEl = g => { const A = g && window.Atlas3D && Atlas3D[g.id]; return A && A.variants ? $('bvVar') : null; };
  let rtNowHook = null;   // (the rated panel's current rating: follows the chosen variant)
  function varBind(g, ad) {
    const bt = $('bvVar'), V = ad.variants;
    const paint = () => { const v = bt.dataset.v || ''; bt.innerHTML = `${vSvg(ad, v, 'vico')}<span>${esc(V.name(v, lang))}</span><i>▾</i>`; if (rtNowHook) rtNowHook(); };
    paint();
    bt.onclick = () => {
      try { SFX.tap && SFX.tap(); } catch (x) {}
      const cur = bt.dataset.v || '', sh = document.createElement('div'); sh.className = 'lvsheet vsheet';
      const rtTab = false;   // (レート戦: each variant's rating on its card — gone 2026-12-10, one rating for every 種目)
      sh.innerHTML = `<div class="lvs-in" role="listbox"><div class="lvs-h">${esc(V.label(lang))}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div><div class="vgrps">${(V.groups ? V.groups(lang) : [['', V.list]]).map(([gn, vs]) => `${gn ? `<div class="vgh">${esc(gn)}</div>` : ''}<div class="lvs-l vgrid">${vs.map(v => { const [W, H] = V.dims(v);
        return `<button type="button" role="option" data-v="${esc(v)}" class="vcard${v === cur ? ' on' : ''}">${vSvg(ad, v, 'vsvg')}<span class="vtx"><span class="vnm">${esc(V.name(v, lang))}</span><em>${W}×${H}</em></span>${rtTab ? `<span class="vrt">${esc(rtNowTxt(g.id, v))}</span>` : ''}<small>${esc(V.desc(v, lang))}</small></button>`; }).join('')}</div>`).join('')}</div></div>`;   // (grouped as in the full game: 本将棋系 · マイクロ系 · 異種遊戯)
      document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
      const on = sh.querySelector('.vcard.on'); if (on) setTimeout(() => on.scrollIntoView({ block: 'nearest' }), 60);
      const close = () => { if (sh.classList.contains('out')) return; sh.classList.add('out'); sh.classList.remove('on'); setTimeout(() => sh.remove(), 240); };
      sh.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { bt.dataset.v = b.dataset.v; pref[g.id + ':var'] = b.dataset.v; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} paint(); try { SFX.tap && SFX.tap(); } catch (x) {} close(); return; } if (e.target === sh || e.target.closest('.lvs-x')) close(); };
    };
  }
  // 種目 as shogi's cards for every game (2026-11-16): a button (picture + name) that opens a sheet of cards — a picture of the rule
  // (adapter.kindArt(value) → svg, else the game's icon) with its name and description (adapter.optInfo(...).sub)
  // pictures of a few games' rules (the starting position on a small board)
  const kBoard = (W, H, diag, cell) => { const u = 10, pd = 7, w = (W - 1) * u + pd * 2, h = (H - 1) * u + pd * 2; let o = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="4" fill="#d9b27a" stroke="#8a5a2a" stroke-width="1"/><g stroke="#6a4422" stroke-width=".6">`;
    for (let x = 0; x < W; x++) o += `<path d="M${pd + x * u} ${pd}v${(H - 1) * u}"/>`; for (let y = 0; y < H; y++) o += `<path d="M${pd} ${pd + y * u}h${(W - 1) * u}"/>`;
    if (diag) for (let x = 0; x < W - 1; x++) for (let y = 0; y < H - 1; y++) if ((x + y) % 2 === 0) o += `<path d="M${pd + x * u} ${pd + y * u}l${u} ${u}M${pd + (x + 1) * u} ${pd + y * u}l${-u} ${u}"/>`;
    o += '</g>'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = cell(x, y); if (c) o += `<circle cx="${pd + x * u}" cy="${pd + y * u}" r="3.6" fill="${c === 1 ? '#2a1d14' : '#f4ead6'}" stroke="${c === 1 ? '#000' : '#8a7550'}" stroke-width=".5"/>`; }
    return o + '</svg>'; };
  const KART = {
    morris: (sid, v) => window.AtlasMini && AtlasMini.morris ? AtlasMini.morris({ v: { 12: 'twelve', 6: 'six' }[v] || 'nine', b: '' }) : '',
    konane: (sid, v) => { const n = +v || 8, u = 8, w = n * u + 6; let o = `<svg viewBox="0 0 ${w} ${w}" aria-hidden="true"><rect width="${w}" height="${w}" rx="4" fill="#b98a55"/>`; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o += `<circle cx="${3 + (x + .5) * u}" cy="${3 + (y + .5) * u}" r="${u * .38}" fill="${(x + y) % 2 ? '#f2ead8' : '#222'}"/>`; return o + '</svg>'; },
    fanorona: (sid, v) => { const W = +v === 2 ? 5 : 9, H = 5, m = (H - 1) / 2; return kBoard(W, H, true, (x, y) => y < m ? 1 : y > m ? 2 : x === (W - 1) / 2 ? 0 : (x % 2 === 0) === (x < (W - 1) / 2) ? 1 : 2); },
    alquerque: (sid, v) => kBoard(5, 5, true, (x, y) => y < 2 || (y === 2 && x > 2) ? 1 : y > 2 || (y === 2 && x < 2) ? 2 : 0),
  };
  // the 2D games' own rule cards (2026-11-16): atlas/kindart.js (made by tools/kindart.py from each 2D page's ゲーム tab) — the picture,
  // the name, the level tags, the description and the groups (mancala: ストアにまくルール · 世界の伝統ルール), every language
  const KMAP = { morris: { 9: 'nine', 12: 'twelve', 6: 'six' }, fanorona: { 1: 'sivy', 2: 'dimy', 3: 'telo' }, agon: { 1: 'std', 2: 'place' }, konane: { 8: 's8', 6: 's6', 10: 's10' },
    ugolki: { 1: 'c33', 2: 'c34', 3: 'c44', 4: 'diag' }, tafl: { 11: 'copenhagen', 111: 'fetlar', 112: 'tawlbwrdd', 9: 'tablut', 7: 'brandubh', 71: 'ardri' },
    ur: { 1: 'finkel', 2: 'blitz', 3: 'masters' }, senet: { 1: 'std', 2: 'long' }, janggi: { 1: '0', 2: '1', 3: '2', 4: '3' } };
  const kKey = (id, v) => KMAP[id] ? KMAP[id][v] : v;
  let kindsP = null;
  const kindsLoad = () => kindsP || (kindsP = new Promise(res => { if (window.AtlasKinds) return res(); const sc = document.createElement('script'); sc.src = 'kindart.js?v=3'; sc.onload = sc.onerror = () => res(); document.head.appendChild(sc); }));
  const HOWL = { ja: 'あそびかた', en: 'How to play', zh: '玩法', 'zh-TW': '玩法', ko: '하는 법', es: 'Cómo jugar', fr: 'Comment jouer', pt: 'Como jogar', de: 'So spielst du', ru: 'Как играть', tr: 'Nasıl oynanır', id: 'Cara bermain', hi: 'कैसे खेलें', ar: 'طريقة اللعب' };   // (the 「あそびかた」 chip, ad.howTo)
  const KDICE = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="5" width="22" height="22" rx="6" fill="#fff" stroke="#b9ab92" stroke-width="2"/><g fill="#9a8c74"><circle cx="11" cy="11" r="2.3"/><circle cx="21" cy="11" r="2.3"/><circle cx="16" cy="16" r="2.3"/><circle cx="11" cy="21" r="2.3"/><circle cx="21" cy="21" r="2.3"/></g></svg>';   // (a 種目 drawn at random: online レート戦, ad.olKind)
  // the card follows a length / rule the game's own picker chose (CTX.setSize): the selects take the value (a new rule: its own 長さ
  // choices first) and their dressing repaints — the toggle row by hand, the pickers by their change listener
  let cardQuiet = false;
  // (adapter.kindBoard) a board chosen in the 3D view's own panel: the card's 種目 follows
  addEventListener('atlas-board', e => { try { const d = e.detail || {}, ad = (window.Atlas3D || {})[d.id], sz = $('bvSize'); if (!ad || !ad.kindBoard || !sz) return;
    const o = [...sz.options].find(x => ad.kindBoard(+x.value) === d.look); if (!o || sz.value === o.value) return; cardQuiet = true; try { cardSize(d.id, +o.value); } finally { cardQuiet = false; } } catch (x) {} });
  function cardSize(id, z, rv) {
    const ad = (window.Atlas3D || {})[id], rs = $('bvRuleSel'), sz = $('bvSize'), tgl = sel => { const nx = sel.nextElementSibling; if (nx && nx.classList.contains('sidetg')) { nx.innerHTML = [...sel.options].map(o => `<button type="button" data-v="${o.value}" class="${o.value === sel.value ? 'on' : ''}"${o.disabled ? ' disabled' : ''}>${esc(o.textContent)}</button>`).join(''); return true; } return false; };
    try {
      if (rv && rs && ad && ad.rule && rs.value !== rv && [...rs.options].some(o => o.value === rv)) {
        rs.value = rv; cardQuiet = true; try { rs.dispatchEvent(new Event('change')); } finally { cardQuiet = false; } tgl(rs);
        if (sz) { const L = ad.rule.sizes(rv); sz.innerHTML = L.map(q => `<option value="${q}">${esc(ad.sizeName ? ad.sizeName(q, lang) : String(q))}</option>`).join(''); }
      }
      if (sz && [...sz.options].some(o => +o.value === z)) { sz.value = String(z); if (!tgl(sz)) sz.dispatchEvent(new Event('change')); }
    } catch (e) {}
  }
  function kindPick(g, ad, sid, head) {
    const sel = $(sid), bt = document.createElement('button'); bt.type = 'button'; bt.className = 'lvpick vpick kpick'; sel.hidden = true; sel.after(bt);
    const K = () => window.AtlasKinds && AtlasKinds[g.id], KT = v => { const k = K(); if (!k) return null; const L = k.tx[lang] || k.tx.en || k.tx.ja; return L && L[kKey(g.id, v)]; };
    const art = (v, cls) => { const k = K(), a = (k && k.art[kKey(g.id, v)]) || (ad.kindArt ? ad.kindArt(sid, v) : KART[g.id] ? KART[g.id](sid, v) : ''); return a ? `<span class="${cls} kart">${a}</span>` : `<span class="${cls} kart kic">${g3(g)}</span>`; };
    const nm = o => { const x = KT(o.value); if (x && x.n) return x.n; const inf = ad.optInfo ? ad.optInfo(sid, o.value, lang) || {} : {}; return inf.name || o.textContent; };
    // the game's choices that live in this sheet (adapter.cardOpts sheet: true — モグラ's 盤の大きさ): their selects stay hidden on the card
    const SO0 = sid === 'bvSize' && ad.cardOpts ? ad.cardOpts.filter(o => o.sheet && $('bvCo_' + o.id)) : [];
    const soOn = () => !($('bvMode') && $('bvMode').dataset.v === 'rated');   // (レート戦: the sheet's own choices are the game's fixed ones — モグラ 8×8)
    let SO = SO0;
    const soTxt = () => (soOn() ? SO0 : []).map(o => { const s = $('bvCo_' + o.id), x = s && s.options[s.selectedIndex]; return x ? x.textContent : ''; }).filter(Boolean).join(' · ');
    const paint = () => { const o = sel.options[sel.selectedIndex], st = soTxt(); bt.innerHTML = `${art(sel.value, 'vico')}<span>${esc(o ? nm(o) : '')}${st ? `<small class="kso">${esc(st)}</small>` : ''}</span><i>▾</i>`; };
    bt._paint = paint;
    sel.addEventListener('change', paint); SO.forEach(o => $('bvCo_' + o.id).addEventListener('change', paint)); paint(); kindsLoad().then(() => { if (bt.isConnected) paint(); });
    const card = o => { const x = KT(o.value), inf = ad.optInfo ? ad.optInfo(sid, o.value, lang) || {} : {}, tg = x ? x.t || [] : inf.tag ? [inf.tag] : [], d = x && x.d ? x.d : inf.sub;
      return `<button type="button" role="option" data-v="${esc(o.value)}" class="vcard${o.value === sel.value ? ' on' : ''}">${art(o.value, 'vsvg')}<span class="vtx"><span class="vnm">${esc(nm(o))}</span></span>${tg.length ? `<span class="vtgs">${tg.map(z => `<em class="vtg">${esc(z)}</em>`).join('')}</span>` : ''}${d ? `<small>${esc(d)}</small>` : ''}</button>`; };
    bt.onclick = async () => {
      try { SFX.tap && SFX.tap(); } catch (x) {}
      await kindsLoad(); SO = soOn() ? SO0 : [];
      const k = K(), G = k && (k.grp[lang] || k.grp.en || k.grp.ja), opts = [...sel.options], byKey = new Map(opts.map(o => [String(kKey(g.id, o.value)), o]));
      const groups = G && G.length > 1 ? G.map(([h, d, keys]) => [h, d, keys.map(x => byKey.get(String(x))).filter(Boolean)]).filter(x => x[2].length) : [['', '', opts]];
      const used = new Set(groups.flatMap(x => x[2])); const rest = opts.filter(o => !used.has(o)); if (rest.length) groups.push(['', '', rest]);
      const sh = document.createElement('div'); sh.className = 'lvsheet vsheet';
      sh.innerHTML = `<div class="lvs-in" role="listbox"><div class="lvs-h">${esc(head)}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div><div class="vgrps">${groups.map(([h, d, os]) => `${h ? `<div class="vgh">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>` : ''}<div class="lvs-l vgrid${os.length === 6 ? ' n3' : os.length === 8 ? ' n4' : ''}">${os.map(card).join('')}</div>`).join('')}</div>${SO.length ? '<div class="vsof">' : ''}${SO.map(o => { const s = $('bvCo_' + o.id); return `<div class="vso"><span class="vsol">${esc(o.label(lang))}</span><div class="sidetg" data-so="${esc(o.id)}">${[...s.options].map(x => `<button type="button" data-sv="${esc(x.value)}" class="${x.value === s.value ? 'on' : ''}">${esc(x.textContent)}</button>`).join('')}</div>${ad.optInfo ? `<small class="vsod">${esc((ad.optInfo('bvCo_' + o.id, s.value, lang) || {}).sub || '')}</small>` : ''}</div>`; }).join('')}${SO.length ? '</div>' : ''}</div>`;
      document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
      const close = () => { if (sh.classList.contains('out')) return; sh.classList.add('out'); sh.classList.remove('on'); setTimeout(() => sh.remove(), 240); };
      sh.onclick = e => {
        const sb = e.target.closest('[data-sv]');
        if (sb) { const row = sb.closest('[data-so]'), s = $('bvCo_' + row.dataset.so); if (s) { s.value = sb.dataset.sv; s.dispatchEvent(new Event('change')); }
          row.querySelectorAll('[data-sv]').forEach(x => x.classList.toggle('on', x === sb)); const d = row.parentNode.querySelector('.vsod'); if (d && ad.optInfo) d.textContent = (ad.optInfo('bvCo_' + row.dataset.so, sb.dataset.sv, lang) || {}).sub || '';
          try { SFX.tap && SFX.tap(); } catch (x) {} return; }
        const b = e.target.closest('[data-v]'); if (b) { sel.value = b.dataset.v; sel.dispatchEvent(new Event('change')); try { SFX.tap && SFX.tap(); } catch (x) {} close(); return; } if (e.target === sh || e.target.closest('.lvs-x')) close(); };
    };
  }
  // phones (2026-11-16): the 専用ページ box in one short line
  const EXT_PH = { ja: '専用のページで遊ぶよ。ボドゲ大百科の実績ももらえるよ♪', en: 'Plays on its own page — your Atlas achievements still count♪', zh: '在专用页面里玩，也能获得大百科成就哦♪', 'zh-TW': '在專用頁面裡玩，也能獲得大百科成就喔♪', ko: '전용 페이지에서 플레이해요. 대백과 업적도 받을 수 있어요♪', es: 'Se juega en su propia página, y los logros del Atlas cuentan♪', fr: 'Se joue sur sa propre page — vos succès de l’Atlas comptent♪', pt: 'Joga-se na própria página — as conquistas do Atlas contam♪', de: 'Wird auf einer eigenen Seite gespielt – Atlas-Erfolge zählen trotzdem♪', hi: 'अपने अलग पेज पर खेलें — एटलस की उपलब्धियाँ भी मिलेंगी♪', ar: 'تُلعب في صفحتها الخاصة، وتُحتسب إنجازات الأطلس♪', ru: 'Играется на своей странице — достижения Атласа засчитываются♪', id: 'Dimainkan di halamannya sendiri — pencapaian Atlas tetap dihitung♪', tr: 'Kendi sayfasında oynanır — Atlas başarıları yine sayılır♪' };
  function bvCard(g, id, push, flown) {
    const ad = glOK && window.Atlas3D && Atlas3D[id], r = P[id];
    // (2026-12-07) the phone's あそびかた / menu sheets of the game before go now: their choices (#bvSize, #bvRtOpp …) stayed in the page
    // until playSheet / menuSheet ran at the end, and the pickers below took them for this game's — a game without a 3D adapter then threw
    // (ad.kindArt, ad.house) part way through its card, after ‹ › from a game with a sheet (ドミノ → はちみつスイーパー …)
    ['bvPS', 'bvMS'].forEach(k => { const o = $(k); if (o) o.remove(); });
    const rows = [];
    if (g.total.pz) rows.push([pzLbl(g), r.pz || 0, g.total.pz]);
    if (g.total.ls) rows.push([t('pg.ls'), r.ls || 0, g.total.ls]);
    // shogi / chess on PC (2026-11-10): the tabs are 対戦 · レート戦 · パズル · レッスン — 二人で対戦 is the first choice of the 相手 list
    const MX = !!(ad && ad.table && (FULL_SKIN[id] || ad.mx) && !ad.stages && id !== 'peg');   // (adapter.mx, 2026-11-16: a 3D-only game laid out the same way — フチボウ)
    const MXR = MX && !!(ad && ad.mx && ad.rule);   // (its rule = 種目 on top; the length row (時間 / 得点) last, changed in place when the rule changes)   // (2026-11-16: every game with a full 3D version — 対戦 (二人で対戦 in 相手) · レート戦 · パズル · レッスン, as shogi)   // (phones too, 2026-11-13: レート戦 vs AI or online, パズル, レッスン)
    const OL3 = !MX && !!(ad && ad.online && window.Online3D);   // (3D-only games with online play on the table — carrom, crokinole 2026-11-16: 相手 AI / オンライン in the レート戦 tab)
    const lv = MX && pref[id + ':mode'] === 'pvp' ? 0 : pref[id + ':lv'] || 1, side = pref[id + ':side'] || 1;
    const vcur = ad && ad.variants && ad.variants.list.includes(pref[id + ':var']) ? pref[id + ':var'] : '';   // 種目 (shogi: its variants, 2026-11-12)
    // a game's rule (adapter.rule — フチボウ・ジ・ボタン 2026-11-15: 手数制 · 点数制 · PK戦): a pulldown whose choice decides the
    // 長さ options (the size values say both, so the game reads only the size). rule = { label(lang), list, name(v, lang),
    // sizes(v), size0(v), of(size) → its rule, info(v, lang) → { sub } }
    const RU = ad && ad.rule, RLK = RU && RU.lock && RU.lock(), rcur = RLK ? RLK.v : RU ? (RU.list.includes(pref[id + ':rule']) ? pref[id + ':rule'] : RU.of(+pref[id + ':size']) || RU.list[0]) : '';
    const SZS = RU ? RU.sizes(rcur) : ad && ad.sizes, SZ0 = RU ? RU.size0(rcur) : ad && ad.size0;
    const bsz = SZS ? (SZS.includes(+pref[id + ':size']) ? +pref[id + ':size'] : SZS.includes(SZ0) ? SZ0 : SZS[0]) : 0;   // board size (go, hex, tafl); adapter.size0 = the default
    // ペグソリテール (2026-11-13: 3D only): フリー · パズル — the puzzles (today's two, the list) on this 3D table
    const PZX = !MX && id === 'peg' && !!(ad && window.AtlasPuzzles && AtlasPuzzles.has(id));
    // a game with its own stages (上海, 2026-11-13): フリー · ステージ — the adapter draws the stage panel and its map (adapter.stages)
    const STX = !MX && !PZX && !!(ad && ad.stages);
    const modes = MX ? mxModes(id, g, ad) : PZX ? ['ai', 'puzzle'] : STX ? ['ai', 'stage'] : ad && ad.modes && RTG[id] && !ad.modes.includes('rated') ? [ad.modes[0], 'rated'].concat(ad.modes.slice(1)) : ad && ad.modes, mode = modes && modes.includes(pref[id + ':mode']) ? pref[id + ':mode'] : 'ai';
    // board size (go): on the same row as the time control when there is one
    // 種目 first (mancala · morris, 2026-11-15, as shogi): 種目 (+ its own setting: 種の数) → 相手 → 時間
    const KF = !!(ad && (ad.kindFirst || (KF_IDS[id] && ad.sizes && !ad.rule))), KL = KIND[lang] || KIND.en;
    // (adapter.rule.lock() → { v, name(lang) }: one choice only on this device, shown greyed out — ホッケーの操作はスマホならスライド, 2026-11-18)
    const ruleHtml = RU ? `<label>${esc((KF || MXR) && !(RU.ownLabel && OWN_LBL[id]) ? KL : RU.label(lang))}<select id="bvRuleSel" data-pick="drop"${RLK ? ' disabled' : ''}>${RLK ? `<option value="${esc(RLK.v)}" selected>${esc(RLK.name(lang))}</option>` : RU.list.map(v => `<option value="${esc(v)}" ${v === rcur ? 'selected' : ''}>${esc(RU.name(v, lang))}</option>`).join('')}</select></label>` : '';
    const sizeOnly = ad && ad.sizes ? `<label>${esc(KF && !RU ? KL : ad.sizeLabel ? ad.sizeLabel(lang) : '')}<select id="bvSize">${SZS.map(z => `<option value="${z}" ${z === bsz ? 'selected' : ''}>${ad.sizeName ? esc(ad.sizeName(z, lang)) : z + '×' + z}</option>`).join('')}</select></label>` : ''
    const sizeHtml = sizeOnly ? ruleHtml + sizeOnly : '';
    headIcons(false);   // (ヒストリア / 戦績 back out of the old card before it is rebuilt)
    $('bvi').classList.toggle('ext', !!(ad && ad.ext));   // (麻雀 riichi, 2026-11-28 ユーザー「タブは上部に配置」: its tabs keep to the top whatever the tab holds — atlas/index.html .bvi.ext)
    { const rc = $('bvRec'); if (rc && $('bvi').contains(rc)) { rc.classList.remove('inact'); $('bv').appendChild(rc); } }   // (the cup rides on the card: keep it out of the rebuild)
    $('bvi').innerHTML = `<div class="cols"><div class="L"><div class="row">${g3(g)}<div style="min-width:0;flex:1"><h3>${esc(gname(g))}</h3><div class="bd">${A_.badges(g).map(badgeHtml).join('')}</div></div>${glOK && ((window.AtlasRules && AtlasRules[id]) || (ad && ad.ext)) ? `<button type="button" class="rulesb" id="bvRules"><span>📖</span><b>${t('bv.rules')}</b></button>` : ''}${achRing(g)}</div>
      <div class="tags">${g.tags.filter(k => k !== 'mobile').map(tagHtml).join('')}</div>
      <p class="bvab">${esc(t('about.' + id))}</p>
      ${rows.length ? `<div class="pgl">${rows.map(([l, a, b]) => `<span>${l}</span><span class="bar" style="--c:${g.color}"><i style="width:${Math.min(100, a / b * 100)}%"></i></span><b>${Math.min(a, b)}/${b}</b>`).join('')}</div>` : ''}
      </div><div class="R">${modes ? `<div class="mtab3${MX ? ' mtab4' : ''}" id="bvMode">${modes.map(m => `<button type="button" data-m="${m}" class="${m === mode ? 'on' : ''}">${MX ? (ad && ad.tabName && ad.tabName(m, lang)) || (m === 'puzzle' ? pzLbl(g) : t(MX_LBL[m])) : STX ? esc(ad.modeName(m, lang)) : PZX ? (m === 'puzzle' ? t('pg.pz') : PEG_FREE[lang] || PEG_FREE.en) : (ad && ad.modeName && typeof ad.modeName(m, lang) === 'string' && ad.modeName(m, lang)) || t('bv.m.' + m)}</button>`).join('')}</div>` : ''}${ad ? `<div class="mbody" id="bvMBody">${OL3 ? `<div class="olrows" id="bvOlRow" hidden><div class="opts vopts rtonly"><span class="rtnow2" id="bvOl3Now"></span><button type="button" class="mxb mxic rtrec" id="bvOl3Rec" aria-label="${esc(t('bv.rtRec'))}" title="${esc(t('bv.rtRec'))}"><span class="hb-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 3 3.6M16 6h2.5a2.5 2.5 0 0 1-3 3.6"/><path d="M12 13v3.5M8.5 20h7M10 16.5h4l.5 3.5h-5z"/></svg></span></button></div><div class="opts olopp"><label>${t('bv.opp')}<select id="bvRtOpp"><option value="ai" ${rtOpp(id) === 'ai' ? 'selected' : ''}>AI</option><option value="online" ${rtOpp(id) === 'online' ? 'selected' : ''}${ol3Soon(id) ? ' disabled' : ''}>${esc(ol3Soon(id) ? SOON[lang] || SOON.en : t('bv.online'))}</option></select></label></div></div>` : ''}${modes ? `<div class="mnote" id="bvMNote"></div>` : ''}${ad.variants ? `<div class="opts vopts" id="bvVarRow"><label class="vrow">${esc(ad.variants.label(lang))}<button type="button" class="lvpick vpick" id="bvVar" data-v="${esc(vcur)}"></button></label><span class="rtnow2" id="bvRtNow" hidden></span></div>` : ''}${KF ? `<div class="opts rulerow kindrow">${ruleHtml}${sizeOnly}${coHtml(id, ad, true)}${ad.olOpt ? `<span class="olopt" hidden><select id="bvOlOpt" data-pick="drop" data-note="${esc(ad.olKind ? ad.olKind(lang) : '')}">${ad.olOpt.items(lang).map(([v, nm]) => `<option value="${esc(v)}" ${v === olOptV(id, ad) ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select></span>` : ''}</div>` : MXR ? `<div class="opts vopts rulerow kindrow mxkind">${ruleHtml}${ad.aiOnly ? '' : '<span class="rtnow2" id="bvRtNow" hidden></span>'}</div>` : ''}<div class="opts" id="bvOpts">${ad.levels ? `<label>${t('bv.opp')}<select id="bvLv">${MX && !ad.noPvp ? `<option value="0" ${lv === 0 ? 'selected' : ''}>${esc(t('bv.m.pvp'))}</option>` : ''}${Array.from({ length: ad.levels }, (_, i) => `<option value="${i + 1}" ${i + 1 === lv ? 'selected' : ''}>Lv.${i + 1}${ad.levelInfo && lvNm(lvInfo(ad, id, i + 1, lang), i + 1, lang, ad.levels) ? ' ' + esc(lvNm(lvInfo(ad, id, i + 1, lang), i + 1, lang, ad.levels)) : ''}</option>`).join('')}</select></label>` : ''}${coHtml(id, ad, false)}
        ${ad.sides ? `<label>${t('bv.side')}<select id="bvSide"${ad.sideOpts ? ' data-pick="drop"' : ''}>${(ad.sideOpts ? ad.sideOpts(lang) : [[1, t('bv.first')], [2, t('bv.second')]]).map(([v, n]) => `<option value="${v}" ${side === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
        ${ad.sizes && !(ad.table && TCS[ad.clock]) && !ad.house && !RU && !KF ? sizeHtml : ''}${ad.house ? `<button type="button" class="hrb" id="bvHouse"><span>${esc(ad.house.label(lang))}</span><b></b><i aria-hidden="true">⚙</i></button>` : ''}</div>
        ${RU && !KF && !MXR ? `<div class="opts rulerow">${ruleHtml}</div>${!(ad.table && TCS[ad.clock]) ? `<div class="opts szrow">${sizeOnly}</div>` : ''}` : ''}
        ${ad.table && TCS[ad.clock] ? `<div class="opts tcrow" id="bvTcRow"><label>${t('tc.h')}<button type="button" class="lvpick" id="bvTc" data-v="${esc(tcOf(ad, pref[id + ':tc']).id)}"></button></label>${ad.sizes && !KF ? (RU ? sizeOnly : sizeHtml) : ''}</div>` : ''}${MX ? mxPanels(g, ad) + (MXR ? `<div class="opts szrow" id="bvSzRow">${sizeOnly}</div>` : '') : PZX ? `<div class="opts mxp" id="bvPz" hidden>${[['d1', ''], ['d2', '<em class="ez">EASY</em>']].map(([k, ez]) => `<button type="button" class="mxb pzd${pzDone(g.id, k) ? ' pzok' : ''}" data-pz="${k}"><span>${esc(t('bv.pz.dc'))}</span>${ez}</button>`).join('')}<button type="button" class="mxb" data-pz="list"><i>▦</i>${esc(t('bv.pzList'))}</button></div>` : STX ? `<div class="opts shstg" id="bvStg" hidden>${ad.stagePanel(lang)}</div>` : ''}${ad.dailyHtml ? `<div class="opts mxp hbdy" id="bvDaily" hidden>${ad.dailyHtml(lang)}</div>` : ''}</div>${ad.house && ad.sizes && !KF ? `<div class="opts szrow" id="bvSzRow">${sizeHtml}</div>` : ''}` : (g.id === 'sudoku' || g.id === 'speedsudoku' || g.id === 'samegame' || g.id === 'jailbreak' || g.id === 'hitofude' || g.id === 'amazons' || g.id === 'peg' || g.id === 'riichi' || g.id === 'gbmj' || g.id === 'mathcross' || g.id === 'hashi' || g.id === 'nobiru' || g.id === 'mines' || (!CARD2D[g.id] && g.href && !/#games\//.test(g.href)) ? `<div class="soon ext"><b>${t('bv.ext')}</b><span>${t('bv.extSub', { name: esc(gname(g)) })}</span><em class="extph">${esc(EXT_PH[lang] || EXT_PH.en)}</em></div>` : CARD2D[g.id] ? `<div class="soon ext"><b>${t('bv.card2d')}</b><span>${t('bv.card2dSub', { name: esc(gname(g)) })}</span><em class="extph">${esc(EXT_PH[lang] || EXT_PH.en)}</em></div>` : `<div class="soon">${t('bv.soon')}</div>`)}
      <div class="act${ad ? ' act3' : ''}${MX && !FULL_SKIN[g.id] ? ' mx3d' : ''}${ad && !FULL_SKIN[g.id] ? ' a2w' : ''}">${!ad ? `<a class="btn big" href="../${g.href}">${t('play')} ▶</a>`
        : MX && !FULL_SKIN[g.id] ? `<button class="btn big pk" id="bvFull"></button><button class="btn big2 pk" id="bvTable" hidden></button>${g.only3d || ad.ext ? '' : `<a class="btn ghost big2 pk" href="../${g.href}"><b>${t('bv.classic')}</b><small>${t('bv.classicSub')}</small></a>`}`   /* (2026-12-05 ユーザー：3D → 2D → フル を固定の並びで — a 2D page without a full version: 2Dで遊ぶ across the row under あそぶ) */
        : ad.table && FULL_SKIN[g.id] ? `<button class="btn big pk" id="bvFull"><b>${t('bv.full')} ▶</b><small>${t('bv.fullSub')}</small></button><a class="btn ghost big2 pk" href="../${g.href}"><b>${t('bv.classic')}</b><small>${t('bv.classicSub')}</small></a><button class="btn big2 pk" id="bvTable"><b>${esc(placeT('play'))}</b><small>${t('bv.tableSub')}</small></button>`   /* (2026-11-21 the user: 2Dで遊ぶ on the left, フル機能 on the right) */
        : `<button class="btn big pk" id="bvStart"><b>${t('bv.start')} ▶</b><small>${esc(START_SUB[lang] || START_SUB.en)}</small></button>${g.only3d ? '' : `<a class="btn ghost big2 pk" href="../${g.href}"><b>${t('bv.classic')}</b><small>${t('bv.classicSub')}</small></a>`}`}</div></div></div>`;   // (only3d: a game made for the 3D table alone — carrom — has no 2D page)
    try {
    svCard(g, ad);   // 続きから (途中セーブ)
    if (window.AtlasGameList && AtlasGameList.fitTitle) AtlasGameList.fitTitle($('bvi').querySelector('.row h3'));   // the whole name, never "…"
    // three ways to play: on the chabudai (the portal's own 3D play), the full game in the 3D skin, or the 2D game
    if ($('bvStart')) $('bvStart').onclick = () => { if (PZX && $('bvMode') && $('bvMode').dataset.v === 'puzzle') startPuzzle(); else { if (STX && $('bvMode') && $('bvMode').dataset.v === 'stage' && ad.nextStage) ad.pending = ad.nextStage(); startPlay(); } };
    if (STX && $('bvStg')) ad.stageBind($('bvStg'), lang, s => { ad.pending = s; startPlay(); });   // (the star map's スタート)
    if (STX && $('bvOpts') && ad.freeBind) ad.freeBind($('bvOpts'), lang);   // (peg's パズル: 続きから on the table)
    if (PZX && $('bvOpts')) {   // ペグ: the chosen board's best (the 2D page's record: fewest left from its classic start, 👑 = on the ◎ hole)
      const IDS = ['english', 'french', 'triangle', 'diamond', 'german'], el = document.createElement('div'); el.className = 'pgbest'; el.id = 'bvPegBest'; $('bvOpts').appendChild(el);
      const PT = (k, v) => { const D = window.PEG_I18N && PEG_I18N[k]; let x = D ? D[lang] || D.en || '' : ''; if (v) for (const q in v) x = x.split('{' + q + '}').join(v[q]); return x; };
      const paint = () => { const z = $('bvSize') ? +$('bvSize').value : 1, b = IDS[z - 1] || 'english'; let R = {}; try { R = (JSON.parse(localStorage.getItem('aicoding-peg') || '{}') || {}).recs || {}; } catch (e) {}
        const E = window.PegEngine, r = E ? R[b + ':' + E.startHole(b)] : Object.keys(R).filter(k => k.startsWith(b + ':')).map(k => R[k])[0];
        el.innerHTML = `<span>${esc(PEG_BEST[lang] || PEG_BEST.en)}</span><b>${r ? esc(PT('res.left', { n: r.best }) || String(r.best)) : '—'}</b>${r && r.perfect ? `<em>👑 ${esc(PT('rec.perfect'))}</em>` : ''}${r && r.date ? `<small class="pgd">${esc(new Date(r.date + 'T12:00:00').toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' }))}</small>` : ''}`; };
      paint(); if ($('bvSize')) $('bvSize').addEventListener('change', paint);
    }
    if (PZX && $('bvPz')) $('bvPz').onclick = e => { const b = e.target.closest('[data-pz]'); if (!b) return; try { SFX.tap && SFX.tap(); } catch (x) {} if (b.dataset.pz === 'list') puzzleSheet(g); else startPuzzle({ daily: b.dataset.pz }); };
    if ($('bvDaily')) $('bvDaily').onclick = e => { const b = e.target.closest('[data-daily]'); if (!b) return; try { SFX.tap && SFX.tap(); } catch (x) {} ad.pending = b.dataset.daily; startPlay(); };
    if ($('bvTable')) $('bvTable').onclick = () => startPlay('table');
    if ($('bvFull')) $('bvFull').onclick = () => startPlay('full');
    if ($('bvMode')) {   // AI / rated / two players: only the AI game has a level and a side to pick
      // the card keeps the AI-game height: the note of the other modes fills the space the level / side rows take
      // one fixed height for the settings area in every mode (the tallest mode's): the note of a mode without a level fills the space
      const body = $('bvMBody');
      const layout = m => {
        if ($('bvVarRow')) $('bvVarRow').hidden = !(m === 'ai' || m === 'pvp' || m === 'rated');
        if (ad && ad.cardOpts) document.querySelectorAll('#bvMBody .coopt:not(.cosh)').forEach(el => { el.hidden = m !== 'ai'; });
        // (a cardOpts choice with rt: its value is fixed in レート戦 — shown greyed with that value, モグラ 2026-12-16 ユーザー「速さもグレーアウト」)
        if (ad && ad.cardOpts) ad.cardOpts.forEach(o => { const s = o.rt != null && $('bvCo_' + o.id), lb = s && s.closest('.coopt'); if (!lb) return;
          const fx = m === 'rated'; if (fx) lb.hidden = false; lb.classList.toggle('cofix', fx);
          // (bvOpts — 相手 and the AI-only choices — is hidden in レート戦: the fixed row stands under 相手 meanwhile, then goes home)
          if (!lb._home) lb._home = [lb.parentNode, lb.nextSibling];
          if (fx) { let fr = $('bvCoFix'); if (!fr) { fr = document.createElement('div'); fr.id = 'bvCoFix'; fr.className = 'opts cofixrow'; ($('bvOlRow') || $('bvMNote')).after(fr); } if (lb.parentNode !== fr) fr.appendChild(lb); }
          else if (lb.parentNode !== lb._home[0]) lb._home[0].insertBefore(lb, lb._home[1] && lb._home[1].parentNode === lb._home[0] ? lb._home[1] : null); if ((s.dataset.fix || '') !== (fx ? String(o.rt) : '')) { if (fx) s.dataset.fix = String(o.rt); else delete s.dataset.fix; s.dispatchEvent(new Event('co-fix')); } });
        { const kr = $('bvMBody') && $('bvMBody').querySelector('.kindrow'); if (kr) { kr.hidden = m === 'puzzle' || m === 'lesson' || m === 'stage' || (m === 'rated' && !MXR && !(ad && ad.rtKinds)) || m === 'daily';
          // (online レート戦 of an ad.olKind game — カーリングリバーシ 2026-12-09 ユーザー「オンラインは種目のところをグレーアウトして『ランダムです』」: the 種目 is drawn per game)
          // (ad.rtKinds: 種目 the top row in レート戦 too, above the rating and 相手 — モグラ 2026-12-16 ユーザー「ゲームカード一番上は種目」)
          if (ad && ad.rtKinds && ad.rtKindTop && $('bvOlRow')) { const ol = $('bvOlRow'); if (m === 'rated') { if (kr.nextElementSibling !== ol) ol.before(kr); } else if ($('bvMNote') && $('bvMNote').nextElementSibling !== kr) $('bvMNote').after(kr); }
          const olk = !!(ad && ad.olKind && m === 'rated' && $('bvRtOpp') && $('bvRtOpp').value === 'online'), kp = kr.querySelector('.kpick');
          kr.classList.toggle('kolr', olk);
          // (an ad.olOpt game — カーリングリバーシ 2026-12-10 ユーザー「種目はランダムで、種目のところをガードレールあり、なしの二択（デフォはあり）」: the 種目
          // stays random — the drop-down's note says so (2026-12-16 ユーザー「ガードレール有無はプルダウンで・謎のサイコロはなくして・ルールはランダムという内容を一番下に」) — and the row picks the game's own online choice instead, carried to the lobby: Online3D lob)
          const oo = kr.querySelector('.olopt'); if (oo) { oo.hidden = !olk; if (kp) kp.hidden = olk; kr.classList.toggle('kolo', olk); }
          if (kp && !oo) { kp.disabled = olk; if (olk) kp.innerHTML = `<span class="vico kart kdice">${KDICE}</span><span>${esc(ad.olKind(lang))}</span><i>▾</i>`; else if (kp._paint) kp._paint(); } } }   // (ad.rtKinds — カーリングリバーシ 2026-12-09 user 「レート戦でも種目を選べるように」: the 種目 row in レート戦 against the AI too; one rating for every 種目 since 2026-12-10)   // (種目 first: not for puzzles / lessons, nor rated games — their rule set is fixed: tafl Copenhagen, ur Finkel …)   // (online games too: every variant, 2026-11-12)
        if (rtNowHook) rtNowHook();   // (種目: AI games, two players, rated games against the AI)
        requestAnimationFrame(lblAlign);   // (the names' column, after the rows of this mode show)
        if (MX) { $('bvOpts').hidden = m !== 'ai'; $('bvMNote').hidden = true; if ($('bvTcRow')) $('bvTcRow').hidden = m !== 'ai'; mxLayout(m); return; }
        if (PZX) { $('bvOpts').hidden = m !== 'ai'; $('bvMNote').hidden = true; if ($('bvPz')) $('bvPz').hidden = m !== 'puzzle'; return; }
        if (STX) { $('bvOpts').hidden = m !== 'ai'; $('bvMNote').hidden = true; if ($('bvStg')) $('bvStg').hidden = m !== 'stage'; return; }
        $('bvOpts').hidden = m !== 'ai'; $('bvMNote').hidden = m === 'ai' || (OL3 && m === 'rated');   // (online games' レート戦: laid out as shogi's — 相手, then the rating and 戦績; no note, 2026-11-17)
        if ($('bvDaily')) { $('bvDaily').hidden = m !== 'daily'; if ($('bvStart')) $('bvStart').style.display = m === 'daily' ? 'none' : ''; }   // (ヒット＆ブロー 今日の一問: EASY / HARD start from their own buttons, 2026-11-16)
        if ($('bvTcRow')) $('bvTcRow').hidden = !(ad.tableModes || ['ai']).includes(m);   // the time control is for table play only
        const ol3 = OL3 && m === 'rated' && $('bvRtOpp') && $('bvRtOpp').value === 'online';
        if ($('bvOlRow')) $('bvOlRow').hidden = m !== 'rated';
        $('bvMNote').textContent = m === 'ai' ? '' : ol3 ? Online3D.tr(lang, 'ngDesc') : (ad.modeNote && ad.modeNote(m, lang)) || t('bv.m.' + m + 'Note');
        if (m === 'rated' && RTG[id] && !OL3) $('bvMNote').innerHTML += `<span class="rtnow3"><small>${esc(t('rec.rtNow'))}</small><b>${esc(rtNowTxt(id, ''))}</b></span>`;   // (3D-only games, 2026-11-16: the current rating under the note)
        if (OL3 && $('bvOl3Now')) $('bvOl3Now').innerHTML = `<small>${esc(t('rec.rtNow'))}</small><b>${esc(ol3 ? olNowTxt(id) || UNPL[lang] || UNPL.en : rtNowTxt(id, ''))}</b>`;   // (online games: the rating beside 相手 — the AI's or the online one)
        if (OL3 && m === 'rated' && $('bvMode').dataset.v === 'rated') ol3Probe(g);   // (only once the tab is open: it signs in to the game's database)
      };
      let bodyH = 0;
      if (ad && ad.rtKinds) {   // (the 種目 row in レート戦 follows 相手 — AI: shown, online: the standard 種目 only — the rating is one for every 種目 since 2026-12-10)
        if ($('bvRtOpp')) $('bvRtOpp').addEventListener('change', () => layout($('bvMode').dataset.v));
        if ($('bvSize')) $('bvSize').addEventListener('change', () => { if (rtNowHook) rtNowHook(); });
      }
      const measure = () => { body.style.height = 'auto'; bodyH = 0; modes.forEach(m => { layout(m); $('bvMNote').style.flex = 'none'; bodyH = Math.max(bodyH, body.offsetHeight); }); $('bvMNote').style.flex = ''; body.style.height = bodyH + 'px'; };
      const setMode = m => { $('bvMode').dataset.v = m; $('bvMode').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
        if (!bodyH) measure();
        layout(m);
        if ($('bvTable')) $('bvTable').disabled = MX ? false : !((ad.tableModes || ['ai']).includes(m) || (m === 'rated' && RTG[g.id]));   // online games need the full game; rated vs the AI also on the table (shogi / chess, RTG — 2026-11-11)
        fitStage(); };
      if (window.__bvModeRz) removeEventListener('resize', window.__bvModeRz);
      window.__bvModeRz = () => { if (!$('bvOpts') || !$('bvMode') || !$('bvMode').getClientRects().length) return; bodyH = 0; setMode($('bvMode').dataset.v); }; addEventListener('resize', window.__bvModeRz);
      $('bvMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; setMode(b.dataset.m);
        if (MX) { pref[id + ':mode'] = b.dataset.m; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} } };   // (the tab is kept: back from a lesson / puzzle — or the next visit — opens on it, 2026-11-14)
      setMode(mode);
      // measure again once the custom pickers below are in place and the web fonts have loaded
      setTimeout(() => window.__bvModeRz && window.__bvModeRz(), 0); if (document.fonts) document.fonts.ready.then(() => window.__bvModeRz && window.__bvModeRz());
    }
    // a game's own how-to card (adapter.howTo — モグラ 2026-12-16 ユーザー「最初に出る説明を再度出すには」「書斎とか選べるところの右側にでも」):
    // a chip beside the place chip while its card is up
    // (2026-12-16 ユーザー「あそびかた：他のゲームで開始時に表示が出るものは付けてください」: every game whose first turn shows a how-to card — the label is the common one unless the game names it)
    { const hb = $('bvHowBtn'); if (hb) { const on = !!(ad && ad.howTo); hb.hidden = !on; if (on) { $('bvHowLb').textContent = ad.howTo.label ? ad.howTo.label(lang) : HOWL[lang] || HOWL.en; hb.onclick = () => { try { SFX.tap && SFX.tap(); } catch (x) {} ad.howTo.open(lang, t); }; } } }
    if ($('bvRules')) $('bvRules').onclick = ad && ad.ext ? () => (ad.lsList ? lessonSheet(g, 'rules') : ad.ext('rules', { lang })) : startRules;   // (a game played on its own page — 麻雀 riichi, adapter.ext: its rules course there)
    if ($('bvVar') && ad && ad.variants) varBind(g, ad);   // (a game without variants: a #bvVar still in the page is the card sliding out — 2026-11-13, phones: shogi → its neighbour broke the card)
    // (テーブルホッケー's rating row stays above 点数: 種目 → 相手 → 時間 in every tab, 2026-12-05 — it was moved under the size row)
    if (MX) mxBind(g, ad);
    if (OL3 && ol3Soon(id)) ol3Paint();
    if (OL3 && $('bvOl3Rec')) $('bvOl3Rec').onclick = () => { try { SFX.tap && SFX.tap(); } catch (x) {} openRec(g, 'all', 'rt'); };
    if (OL3 && $('bvRtOpp')) $('bvRtOpp').addEventListener('change', () => { pref[id + ':rtOpp'] = $('bvRtOpp').value; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} if (window.__bvModeRz) window.__bvModeRz(); });
    if ((OL3 || (MX && ad && ad.online && (window.Online3D || ad.online.lazy))) && !ol3Linked && (QS0.get('room') || QS0.get('olgo') === id)) { ol3Linked = true; const code = QS0.get('room'); setTimeout(() => { if (bvGame === g) openOnline3D(g, code || undefined); }, 400); }   // (?olgo=<id>: the page reloaded into this game's lobby — atlas/olboard.js, another Firebase project's game was open)   // (a room link: ?room=CODE#games/<id>; MX too, 2026-11-18: carrom · crokinole on the shogi-style card)
    { const ar = $('bvAchR'); if (ar) ar.onclick = () => { try { SFX.tap && SFX.tap(); } catch (e) {} openRec(g, null, 'ach'); }; }
    { const rb = $('bvRec'), L = ACH.filter(a => a.gid === g.id), lab = `${t('tab.ach')} ${L.filter(a => a.done).length}/${L.length}`; rb.classList.add('achc'); rb.innerHTML = `<span class="ring achr">${achRingIn(g)}</span>`; rb.setAttribute('aria-label', lab); rb.title = lab; rb.onclick = () => { try { SFX.tap && SFX.tap(); } catch (e) {} openRec(g, null, 'ach'); }; }   // (the cup: phones right of the ヒストリア pill, PC beside the place chip)
    placeRec();
    } catch (e) { console.error(e); }   // (2026-11-16: whatever fails above, the phone drawer below is still set up — a card left half-built showed everything open)
    // phones: a grab handle on the card — swipe down (or tap) folds away the tags and progress, leaving the game settings; swipe up opens it again
    if (matchMedia('(max-width: 819px)').matches) {
      // phones: tags + progress live in a drawer above the settings; it follows the finger (swipe up opens, down closes)
      const card = $('bvi'), L = card.querySelector('.L'), grab = document.createElement('div'); grab.className = 'grab'; grab.innerHTML = '<i></i>'; card.prepend(grab);
      const more = document.createElement('div'); more.className = 'more';
      [...L.querySelectorAll(':scope > .tags, :scope > .bvab, :scope > .pgl')].forEach(n => more.appendChild(n)); L.appendChild(more);
      { const tg = more.querySelector('.tags');   // (2026-11-16: one row of tags — the rest behind a +N chip that opens them all — so the game's text has room)
        const fitTags = () => {
          if (!tg) return; const ch = [...tg.children].filter(x => !x.classList.contains('tagmore')); ch.forEach(x => { x.hidden = false; }); const o = tg.querySelector('.tagmore'); if (o) o.remove();
          if (tg.classList.contains('all') || ch.length < 2) return;
          const top = ch[0].offsetTop; let k = ch.findIndex(x => x.offsetTop > top + 2); if (k < 0) return;
          const m = document.createElement('button'); m.type = 'button'; m.className = 'tag tagmore'; tg.appendChild(m);
          const cut = n => { ch.forEach((x, i) => { x.hidden = i >= n; }); m.textContent = '+' + (ch.length - n); };
          cut(k); while (k > 1 && m.offsetTop > top + 2) cut(--k);
          m.onclick = e => { e.stopPropagation(); tg.classList.add('all'); fitTags(); const d = tg.closest('.more'); if (d && d.style.height && d.style.height !== 'auto') d.style.height = 'auto'; fitStage(); };
        };
        fitTags(); }   // (puzzle / card games, 2026-11-16: 「このゲームは専用のページで遊ぶよ」 goes up into the drawer too — the card shows just the name and あそぶ)
      { const pg = more.querySelector('.pgl'), rg = L.querySelector('.row .ring');   // the % ring sits right of the progress bars
        if (pg && rg) { const pr = document.createElement('div'); pr.className = 'pgrow'; pg.before(pr); pr.append(pg, rg); }
        else if (rg) { const pr = document.createElement('div'); pr.className = 'pgrow solo'; more.appendChild(pr); pr.append(rg); } }   // (no progress bars — e.g. Ur: the ring alone, still only in the open drawer)
      // the level hint folds away with them (wrapped so its height can animate)
      const lvi = $('bvLvInfo'), D = [more];
      if (lvi) { const w = document.createElement('div'); w.className = 'more lvw'; lvi.before(w); w.appendChild(lvi); D.push(w); }
      // three states: 1 = open (tags + progress shown), 0 = settings (default), -1 = mini (only the name row: the board can be seen)
      const RC = card.querySelector('.R');
      let st = 0, fold = true, toTok = 0;
      const fullOf = el => { const h = el.style.height; el.style.height = 'auto'; const v = el.scrollHeight; el.style.height = h; return v; };
      let Hs = [], Hr = 1;
      const apply = k => {   // k in [-1, 1] (a little beyond while rubber-banding)
        const ku = Math.max(0, k), kd = Math.max(0, Math.min(1, 1 + Math.min(0, k)));
        D.forEach((el, i) => { el.style.height = Math.max(0, Hs[i] * ku) + 'px'; el.style.opacity = Math.max(0, Math.min(1, ku * 1.4)); });
        if (RC) { RC.style.height = Math.max(0, Hr * kd) + 'px'; RC.style.opacity = Math.max(0, Math.min(1, kd * 1.6 - .4)); RC.style.overflow = 'hidden'; }
      };
      // (2026-11-16) the opened drawer never pushes the buttons off the screen: it is capped to the room above the card (its own scroll inside)
      const capOf = () => { const r = card.getBoundingClientRect(), now = more.offsetHeight, cs = getComputedStyle(card), mh = parseFloat(cs.maxHeight) || innerHeight - 150, rest = card.scrollHeight - now + 2;   // (the card's own max-height: past it the card scrolled and the buttons went off the bottom)
        return Math.max(90, Math.min(mh, innerHeight - 76 - 16) - rest); };
      const measure = () => { Hs = D.map(fullOf); Hr = RC ? fullOf(RC) : 1; const c = capOf(); more.classList.toggle('mcap', Hs[0] > c); if (Hs[0] > c) Hs[0] = c; };
      const to = (s, anim = true) => {
        st = s; bvDrawer = s; fold = s < 1; measure();
        const els = [...D, RC].filter(Boolean);
        els.forEach(el => { el.style.transition = anim ? 'height .32s cubic-bezier(.3,1.15,.5,1), opacity .25s' : 'none'; });
        apply(s);
        card.classList.toggle('fold', s < 1); card.classList.toggle('mini', s < 0);
        const tok = ++toTok;
        setTimeout(() => {
          if (tok !== toTok) return;   // (a newer move started meanwhile — a tap's touchend and its click: the drawer opened again, empty)
          els.forEach(el => { el.style.transition = 'none'; });
          if (s === 1) D.forEach((el, i) => { el.style.height = i === 0 && more.classList.contains('mcap') ? Hs[0] + 'px' : 'auto'; });
          if (RC && s >= 0) { RC.style.height = 'auto'; RC.style.overflow = ''; }
          fitStage();
        }, anim ? 340 : 0);
      };
      to(bvDrawer, false);   // moving to the next / previous game keeps the card as it was (lowered stays lowered)
      let y0 = null, s0 = 0, p0 = 0, last = 0, lt = 0, vy = 0, kNow = 0, Hup = 1;
      card.addEventListener('touchstart', e => { const r = card.getBoundingClientRect(), y = e.touches[0].clientY; if (y - r.top > 110) { y0 = null; return; }
        y0 = y; measure(); Hup = Hs.reduce((a, b) => a + b, 0) || 1; s0 = st; p0 = st === 1 ? Hup : st === 0 ? 0 : -Hr; kNow = st; last = y; lt = performance.now(); vy = 0;
        [...D, RC].filter(Boolean).forEach(el => { el.style.transition = 'none'; }); apply(st); }, { passive: true });
      card.addEventListener('touchmove', e => { if (y0 === null) return; const y = e.touches[0].clientY, now = performance.now();
        vy = (y - last) / Math.max(1, now - lt); last = y; lt = now;
        const p = p0 + (y0 - y); let k = p >= 0 ? p / Hup : p / Hr;
        if (k > 1) k = 1 + (k - 1) * .25; if (k < -1) k = -1 + (k + 1) * .25;   // rubber band past the ends
        kNow = k; apply(k); if (Math.abs(y - y0) > 6) e.preventDefault(); }, { passive: false });
      card.addEventListener('touchend', () => { if (y0 === null) return; const y0s = y0; y0 = null;
        if (Math.abs(last - (y0s || last)) < 6 && Math.abs(kNow - s0) < .05) { apply(st); return; }   // a tap, not a swipe: the click (the handle) decides
        const t = vy < -.3 ? Math.min(1, s0 + 1) : vy > .3 ? Math.max(-1, s0 - 1) : Math.max(-1, Math.min(1, Math.round(kNow)));
        to(t); }, { passive: true });
      grab.onclick = () => to(st === 0 ? 1 : 0);   // tap the handle: settings ↔ open, and from mini back to settings
    }
    // phones: the title needs the width — the rules button joins the end of the feature tags as a small pill
    if ($('bvRules') && matchMedia('(max-width: 819px)').matches) { const rw = $('bvi').querySelector('.row'); if (rw) { $('bvRules').classList.add('ph'); rw.appendChild($('bvRules')); } }   // phones
    // the board card's choices as our own UI (no system pickers): the side as a two-button toggle,
    // the level as a button that opens a list sheet with each level's name, meter and who it suits
    // the rule pulldown: a new rule rebuilds the card with its own 長さ choices
    if ($('bvRuleSel') && RU) $('bvRuleSel').addEventListener('change', () => { pref[id + ':rule'] = $('bvRuleSel').value; const z = RU.size0($('bvRuleSel').value); if (z) pref[id + ':size'] = z; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
      if (cardQuiet) return;   // (cardSize: the game's picker changed the rule — the card follows without being rebuilt)
      if (id === 'ludo' && !session) try { Table3D.show(id, ruleModel(id), { soft: true }); Table3D.play(false); } catch (e) {}   // (the board follows the 種目)
      if (!MXR) { bvCard(g, id, false, false); return; }
      // (MXR, 2026-11-16: only the length row changes — its choices and its picker; the card is not rebuilt)
      const sz = $('bvSize'); if (!sz) return; const v = $('bvRuleSel').value, L = RU.sizes(v);
      sz.innerHTML = L.map(q => `<option value="${q}">${esc(ad.sizeName ? ad.sizeName(q, lang) : String(q))}</option>`).join(''); sz.value = String(z && L.includes(z) ? z : L[0]);
      const nx = sz.nextElementSibling; if (nx && nx.classList.contains('sidetg')) nx.innerHTML = [...sz.options].map(o => `<button type="button" data-v="${o.value}" class="${o.value === sz.value ? 'on' : ''}">${esc(o.textContent)}</button>`).join(''); else sz.dispatchEvent(new Event('change'));
      if (rtNowHook) rtNowHook(); });
    // the board follows the 種目 (カーリングリバーシ: 標準 · 氷河の壁 · PRO, 2026-12-09) — the choice is kept at once, so the view and the card agree
    if ($('bvSize') && id === 'icereversi') $('bvSize').addEventListener('change', () => { pref[id + ':size'] = +$('bvSize').value || 0; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
      if (!session && glOK && $('bv').classList.contains('on') && !$('bv').classList.contains('playing')) try { Table3D.show(id, ruleModel(id), { soft: true }); Table3D.play(false); } catch (e) {} });
    if ($('bvOlOpt')) $('bvOlOpt').addEventListener('change', () => { pref[id + ':olo'] = $('bvOlOpt').value; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {} });
    if (ad && ad.cardOpts) ad.cardOpts.forEach(o => { const el = $('bvCo_' + o.id); if (el) el.addEventListener('change', () => { pref[id + ':co:' + o.id] = el.value; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {} }); });
    // the board follows the 種目 when the 種目 is the board (adapter.kindBoard(size) → its look — モグラたたきリバーシ): the 3D view changes with it
    if ($('bvSize') && ad && ad.kindBoard) $('bvSize').addEventListener('change', () => { const k = ad.kindBoard(+$('bvSize').value); pref[id + ':size'] = +$('bvSize').value; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
      if (cardQuiet || !k || !Table3D.setBoard || !Table3D.BOARDS || !Table3D.BOARDS[id] || Table3D.BOARDS[id].get() === k) return; Table3D.setBoard(id, k); rebuildTable(g, id + '|bd|' + k); });
    ['bvRuleSel', 'bvSide', 'bvSize', 'bvRtOpp', 'bvOlOpt', 'bvLsK', 'bvShM', 'bvShD'].concat(ad && ad.cardOpts ? ad.cardOpts.filter(o => !o.sheet).map(o => 'bvCo_' + o.id) : []).forEach(sid => { if (!ad || !$(sid) || (sid === 'bvRtOpp' && ad.aiOnly)) return;   // (no 3D adapter: no choices of its own to dress — never another game's)
      { const lb = $(sid).closest('label'), lt = lb ? ((lb.querySelector('.lbt') || {}).textContent || [...lb.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('')).trim() : '';
        if (((lt && lt === KL && !(MXR && sid === 'bvRuleSel')) || (KF && sid === 'bvSize')) && $(sid).options.length > 1) { kindPick(g, ad, sid, lt); return; } }   // (種目, 2026-11-16: every game as shogi — big cards with a picture and the rule's description)
      // (2026-11-14) data-pick="drop": a small list that drops down right under the button (a few choices: 上海's 難易度)
      if ($(sid).dataset.pick === 'drop') {
        const sel = $(sid), bt = document.createElement('button'); bt.type = 'button'; bt.className = 'lvpick'; sel.hidden = true; sel.after(bt); bt.disabled = sel.disabled;
        const ico = v => { const inf = ad.optInfo ? ad.optInfo(sid, v, lang) || {} : {}; return inf.icon || ''; };   // (adapter.optInfo(…).icon: a small picture before the name — foxgeese's fox / goose)
        const paint = () => { const o = sel.options[sel.selectedIndex]; bt.innerHTML = `<span>${o ? ico(o.value) : ''}${esc(o ? o.textContent : '')}</span><i>▾</i>`; };
        sel.addEventListener('change', paint); paint();
        bt.onclick = e => { e.stopPropagation(); if (document.querySelector('.lvdrop')) { document.querySelector('.lvdrop').remove(); return; }
          const r = bt.getBoundingClientRect(), dd = document.createElement('div'); dd.className = 'lvdrop'; dd.setAttribute('role', 'listbox');
          dd.innerHTML = [...sel.options].map(o => { const inf = ad.optInfo ? ad.optInfo(sid, o.value, lang) || {} : {}; return `<button type="button" role="option" data-v="${esc(o.value)}" class="${o.value === sel.value ? 'on' : ''}"><b>${inf.icon || ''}${esc(o.textContent)}</b>${inf.sub ? `<small>${esc(inf.sub)}</small>` : ''}</button>`; }).join('') + (sel.dataset.note ? `<p class="lvnote">${esc(sel.dataset.note)}</p>` : '');   // (data-note: a line under the choices — カーリングリバーシ 2026-12-16 ユーザー「プルダウンを開いたときにルールはランダムという内容を一番下に」)
          document.body.appendChild(dd); const w = Math.max(r.width, 240), h = dd.offsetHeight, below = innerHeight - r.bottom - 10;
          dd.style.minWidth = w + 'px'; if (sel.dataset.note) dd.style.width = w + 'px'; dd.style.left = Math.max(8, Math.min(innerWidth - dd.offsetWidth - 8, r.left)) + 'px'; dd.style.top = (h <= below || r.top < h ? r.bottom + 6 : r.top - h - 6) + 'px';
          const off = ev => { if (!dd.contains(ev.target)) { dd.remove(); document.removeEventListener('pointerdown', off, true); } };
          document.addEventListener('pointerdown', off, true);
          dd.onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; sel.value = b.dataset.v; sel.dispatchEvent(new Event('change')); dd.remove(); document.removeEventListener('pointerdown', off, true); };
          if (window.AtlasSfx) try { AtlasSfx.tap(); } catch (x) {} };
        return;
      }   // (bvShM / bvShD: 上海's free モード and 難易度, data-pick="sheet")
      // many choices (ludo: rule × players): a picker button + a list sheet instead of a wrapping toggle — phones (2026-11-09),
      // and on every screen for a game with house rules (its own row under the level: the same pulldown as the level)
      if ((sid === 'bvSize' && $(sid).options.length > 3 && (ad.house || ad.sizePick || matchMedia('(max-width: 819px)').matches)) || $(sid).dataset.pick === 'sheet') {   // (adapter.sizePick: the board as a pulldown on every screen — 上海)
        const sel = $(sid), bt = document.createElement('button'); bt.type = 'button'; bt.className = 'lvpick'; sel.hidden = true; sel.after(bt);
        const paint = () => { const o = sel.options[sel.selectedIndex]; bt.innerHTML = `<span>${esc(o ? o.textContent : '')}</span><i>▾</i>`; };
        sel.addEventListener('change', paint); paint();
        bt.onclick = () => {
          if (ad.pickSheet && ad.pickSheet(sid, sel, lang)) return;   // (a game's own list for this choice: 上海's 盤の種類)
          const lab = sel.closest('label'), hd = lab ? [...lab.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '';
          const sh = document.createElement('div'); sh.className = 'lvsheet tcsheet'; sh.innerHTML = `<div class="lvs-in" role="listbox"><div class="lvs-h">${esc(hd)}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div><div class="lvs-l">` +
            [...sel.options].map(o => { const inf = ad.optInfo ? ad.optInfo(sid, o.value, lang) || {} : {}; if (inf.art) sh.classList.add('artsh'); if (inf.sub) sh.classList.add('subsh');   // (adapter.optInfo(select id, value, lang) → { art: svg, sub: a line }: a picture and a short description per choice)
              return `<button type="button" role="option" data-v="${esc(o.value)}" class="${o.value === sel.value ? 'on' : ''}">${inf.art ? `<span class="oa">${inf.art}</span>` : ''}<span class="nm">${esc(inf.name || o.textContent)}</span>${inf.sub ? `<small class="os">${esc(inf.sub)}</small>` : ''}</button>`; }).join('') + `</div></div>`;
          document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
          const close = () => { if (sh.classList.contains('out')) return; sh.classList.add('out'); sh.classList.remove('on'); setTimeout(() => sh.remove(), 240); };
          sh.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { sel.value = b.dataset.v; sel.dispatchEvent(new Event('change')); close(); return; } if (e.target === sh || e.target.closest('.lvs-x')) close(); };
          if (window.AtlasSfx) try { AtlasSfx.tap(); } catch (x) {}
        };
        return;
      }
      const sel = $(sid), tg = document.createElement('div'); tg.className = 'sidetg'; sel.hidden = true; sel.after(tg);
      const paint = () => { const fx = sel.dataset.fix; tg.innerHTML = [...sel.options].map(o => `<button type="button" data-v="${o.value}" class="${o.value === (fx || sel.value) ? 'on' : ''}"${o.disabled || fx ? ' disabled' : ''}>${esc(o.textContent)}</button>`).join(''); };
      sel.addEventListener('co-fix', paint);   // (cardOpts rt: fixed in レート戦)
      tg.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; sel.value = b.dataset.v; sel.dispatchEvent(new Event('change')); paint(); if (window.AtlasSfx) try { AtlasSfx.tap(); } catch (x) {} };
      paint();
    });
    // house rules (adapter.house — ludo): a button that opens the game's own house-rules popup; disabled for sizes it does not apply to
    if ($('bvHouse') && ad && ad.house) {
      // (2026-11-09) the house-rules button sits in the level row; the rule / players choice is a row of its own (the card's 14px rhythm)
      const hp = () => { const z = $('bvSize') ? +$('bvSize').value : 0, on = ad.house.show(z); $('bvHouse').disabled = !on; const sm = on ? ad.house.summary(lang) : ''; $('bvHouse').querySelector('b').textContent = sm.replace(/\D+/g, ''); $('bvHouse').title = sm; };   // (the card: just the count — the level picker keeps its room)   // (pachisi: shown but off — the row keeps its shape)
      hp(); if ($('bvSize')) $('bvSize').addEventListener('change', hp);
      $('bvHouse').onclick = () => { if (window.AtlasSfx) try { AtlasSfx.tap(); } catch (x) {} ad.house.open(lang, hp, 'atlas'); };
    }
    if ($('bvLv')) {
      const sel = $('bvLv'), bt = document.createElement('button'); bt.type = 'button'; bt.className = 'lvpick'; sel.hidden = true; sel.after(bt);
      const paint = () => { const o = sel.options[sel.selectedIndex]; bt.innerHTML = `<span>${esc(sel.value === '0' ? t('bv.m.pvp') : matchMedia('(max-width: 819px)').matches || bt.dataset.short ? 'Lv.' + sel.value : o ? o.textContent : '')}</span>${+sel.value && bossOwn(id, +sel.value) ? '<i class="lvck" aria-label="cleared">✓</i>' : ''}${bossImg(id, +sel.value)}<i>▾</i>`; };   // (a cleared level: the ✓ on the closed picker too, 2026-11-11)   // (phones: just Lv.N + the opponent's face)
      bt._paint = paint; sel.addEventListener('change', paint); paint();
      bt.onclick = () => {
        const max = ad.levels, cur = +sel.value;
        const sh = document.createElement('div'); sh.className = 'lvsheet'; sh.innerHTML = `<div class="lvs-in" role="listbox"><div class="lvs-h">${esc(t(MX ? 'bv.opp' : 'bv.level'))}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div>${ad.shortSize && $('bvSize') && ad.shortSize(+$('bvSize').value) && (window.AtlasNPC && (AtlasNPC.BOSSES || {})[id]) ? `<div class="lvs-note">${esc(t('bv.shortNote'))}</div>` : ''}<div class="lvs-l">${[...sel.options].map(o => {
          const n = +o.value, x = ad.levelInfo && n ? lvInfo(ad, id, n, lang) : null;
          if (!n) return `<div class="lvs-sec first" aria-hidden="true"><span>${esc(t('bv.friends'))}</span></div><button type="button" role="option" data-v="0" class="lvs-boss lvpvp${n === cur ? ' on' : ''}">${PVP_SVG}<div><b>${esc(t('bv.m.pvp'))}</b><small>${esc(t('bv.pvpSub'))}</small></div></button><div class="lvs-sec" aria-hidden="true"><span>${esc(t('bv.atlamo'))}</span></div>`;   // (the characters' name, アトラモ, heads the AI opponents, 2026-11-11)   // (a colour box like the bosses' heads, two friends hand in hand — 2026-11-10)   // (shogi / chess: 二人で対戦 heads the 相手 list)
          return bossHead(id, n, cur) + `<button type="button" role="option" data-v="${n}" class="${n === cur ? 'on' : ''}"><b>Lv.${n}</b><span class="nm nmk">${bossRw(id, n)}<span class="nt">${esc(lvNm(x, n, lang, max))}</span>${bossOwn(id, n) ? '<i class="lvck" aria-label="cleared">✓</i>' : ''}</span><span class="meter">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}" style="height:${Math.round(4 + 12 * (i + 1) / max)}px"></i>`).join('')}</span>${x ? `<small>${[x.who ? `<em>${esc(x.who)}</em>` : '', x.desc ? esc(x.desc) : '', x.rating ? `${t('bv.rating')} ${x.rating}` : ''].filter(Boolean).join(' · ')}</small>` : ''}</button>`; }).join('')}</div></div>`;
        sh.classList.add('lvopp'); lvBands(sh.querySelector('.lvs-l'));   // (2026-12-09 ユーザー「アトラモ選択…ブラウザ幅を活かしてより大きく」: wide screens lay each boss beside its levels)
        document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
        const close = () => { if (sh.classList.contains('out')) return; sh.classList.add('out'); sh.classList.remove('on'); setTimeout(() => sh.remove(), 240); };
        sh.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { sel.value = b.dataset.v; sel.dispatchEvent(new Event('change')); close(); return; } if (e.target === sh || e.target.closest('.lvs-x')) close(); };
        const onB = sh.querySelector('.on'); if (onB) onB.scrollIntoView({ block: 'center' });
        bossTitles(sh, id);
      };
    }
    if ($('bvTc')) {   // time control for table play: a picker button + a list sheet (same UI as the level)
      const bt = $('bvTc');
      const paint = () => { bt.innerHTML = `<span>${esc(tcName(tcOf(ad, bt.dataset.v)))}</span><i>▾</i>`; };
      paint();
      bt.onclick = () => {
        const cur = bt.dataset.v, L = TCS[ad.clock];
        const sh = document.createElement('div'); sh.className = 'lvsheet tcsheet'; sh.innerHTML = `<div class="lvs-in" role="listbox"><div class="lvs-h">${esc(t('tc.h'))}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div><div class="lvs-l">${L.map(c =>
          `<button type="button" role="option" data-v="${c.id}" class="${c.id === cur ? 'on' : ''}"><b>${c.id === 'none' ? '—' : '⏱'}</b><span class="nm">${esc(tcName(c))}</span><small>${esc(tcDesc(c))}</small></button>`).join('')}</div><div class="tcnote">${esc(t('tc.note'))}</div></div>`;
        document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
        const close = () => { if (sh.classList.contains('out')) return; sh.classList.add('out'); sh.classList.remove('on'); setTimeout(() => sh.remove(), 240); };
        sh.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { bt.dataset.v = b.dataset.v; pref[id + ':tc'] = b.dataset.v; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} paint(); close(); return; } if (e.target === sh || e.target.closest('.lvs-x')) close(); };
      };
    }
    if (ad && ad.levelInfo && $('bvLvInfo')) {   // how strong is this level?
      const show = () => { const n = +$('bvLv').value; if (!n) { $('bvLvInfo').innerHTML = `<b>${esc(t('bv.m.pvp'))}</b><small>${esc(t('bv.pvpSub'))}</small>`; return; } const x = lvInfo(ad, id, n, lang), max = ad.levels;
        $('bvLvInfo').innerHTML = `<span class="meter">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}" style="height:${Math.round(6 + 20 * (i + 1) / max)}px;width:${max > 12 ? 3 : 5}px"></i>`).join('')}</span><b>${esc(x.who)}</b><small>${esc(x.desc)}${x.rating ? ` · ${t('bv.rating')} ${x.rating}` : ''}</small>`; };
      $('bvLv').addEventListener('change', show); show();
      if ($('bvi').classList.contains('fold')) { const w = $('bvLvInfo').parentNode; if (w.classList.contains('lvw')) w.style.height = '0px'; }
    }
    fitStage();
    if ($('bvi').animate) $('bvi').animate([{ opacity: 0, translate: '0 36px' }, { opacity: 1, translate: '0 0' }], { duration: 380, delay: flown ? 260 : 0, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
    $('bvQuit').textContent = t('bv.quit'); $('bvClose').setAttribute('aria-label', t('bv.close')); renderTod(); renderPlace();
    const hsy = window.Historia && Historia.sync(g, lang, { art: artSrc, name: gname, fit: fitStage });   // the ヒストリア button (atlas/historia.js) opens this game's history
    if (window.AtlasGameList && AtlasGameList.sheetActions) { AtlasGameList.sheetActions($('bvi'), t); fitStage(); }   // PC: ヒストリア under ルール + ring; tags on one quiet line
    if (hsy && hsy.then) hsy.then(ok => { if (ok && bvGame === g && window.AtlasGameList && AtlasGameList.sheetActions) { AtlasGameList.sheetActions($('bvi'), t); fitStage(); } });   // (historia.js was still on its way: index.html's light Historia, 2026-12-09)
    playSheet(g, ad, r);
    if (!ad) menuSheet(g);
    if (!ad && matchMedia('(max-width: 819px)').matches) {   // (2026-11-18 ユーザー：カードゲーム・パズルも実績アイコンをカードの中に) the ring beside あそぶ
      const act = $('bvi').querySelector('.R .act'), rc = $('bvRec');
      if (act && rc) { act.classList.add('pach', 'noad'); rc.classList.add('inact'); rc.classList.remove('bvrecf'); rc.style.removeProperty('bottom'); const a = act.querySelector(':scope > a.btn.big'); if (a) a.after(rc); else act.append(rc); }
    }
  }
  // in view mode the canvas only covers the area not taken by the info card (below it on phones, beside it on wide screens)
  // a level's name: kyu / dan for the Japanese games (shogi, go, gomoku); the games numbered Lv.1 … Lv.N (their name is 'Lv.N')
  // get a tier word instead (5 tiers over the levels)
  const LV_TIER = { ja: ['入門', '初級', '中級', '上級', '最上級'], en: ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Expert'],
    zh: ['入门', '初级', '中级', '高级', '专家'], ko: ['입문', '초급', '중급', '상급', '전문가'],
    es: ['Iniciación', 'Principiante', 'Intermedio', 'Avanzado', 'Experto'], fr: ['Initiation', 'Débutant', 'Intermédiaire', 'Avancé', 'Expert'],
    pt: ['Iniciação', 'Iniciante', 'Intermediário', 'Avançado', 'Especialista'], de: ['Einstieg', 'Anfänger', 'Mittelstufe', 'Fortgeschritten', 'Experte'],
    hi: ['परिचय', 'शुरुआती', 'मध्यम', 'उन्नत', 'विशेषज्ञ'], ar: ['تمهيدي', 'مبتدئ', 'متوسط', 'متقدم', 'خبير'], ru: ['Начальный', 'Новичок', 'Средний', 'Продвинутый', 'Эксперт'], 'zh-TW': ['入門', '初級', '中級', '高級', '最高級'], id: ['Pemula', 'Dasar', 'Menengah', 'Mahir', 'Ahli'], tr: ['Başlangıç', 'Acemi', 'Orta', 'İleri', 'Uzman'] };
  // the AI boss of a level band (npc/roster.js): a header above the band's first level in the level sheet
  function bossHead(g, n, cur) {
    const N = window.AtlasNPC, L = N && N.BOSSES && N.BOSSES[g];
    if (!L || !(N.head ? N.head(g, n) : (N.isCel(g, n) ? n === N.CEL[g] + 1 : (n - 1) % 3 === 0))) return '';   // (the celestial levels: one head, above the first of them)
    const i = N.band(g, n), b = L[i], top = N.top(g, i), on = N.band(g, cur) === i;
    return `<div class="lvs-boss${top ? ' ur' : ''}${b.cel ? ' cel' : ''}${on ? ' on' : ''}" data-bi="${i}"><img src="../images/atlas/av/${N.bossId(g, i)}-${top ? 3 : 2}.webp?v=${(N.avv && N.avv(g)) || 1}" alt="" loading="lazy"><div><span>${esc(N.range(g, i))}${top ? ' <i>UR</i>' : ''}</span><b>${esc(b.n[lang] || b.n.en)}</b><small></small></div></div>`;
  }
  // the 相手 list's levels grouped under their boss (.lvs-band = the boss head + .lvs-bl, its levels): on phones both are display:contents
  // (the list as before); on wide screens the head stands on the left and its levels side by side on the right (home.css)
  function lvBands(l) {
    if (!l || !l.querySelector('.lvs-boss:not(.lvpvp)')) return;
    let bl = null;
    [...l.children].forEach(c => {
      if (c.classList.contains('lvs-boss') && !c.classList.contains('lvpvp')) { const band = document.createElement('div'); band.className = 'lvs-band'; bl = document.createElement('div'); bl.className = 'lvs-bl'; c.before(band); band.append(c, bl); }
      else if (bl && c.matches('button[data-v]:not(.lvpvp)')) bl.append(c);
      else bl = null;
    });
    l.classList.add('banded');
  }
  function bossImg(g, n) {   // the level's boss, small, in the level button (the N / R / SR a win there gives)
    const N = window.AtlasNPC; if (!N || !N.tier || !(N.BOSSES || {})[g] || !n) return '';
    return `<img class="lvb" src="../images/atlas/av/${N.bossId(g, N.band(g, n))}-${N.tier(g, n) < 0 ? 3 : N.tier(g, n)}.webp?v=${(N.avv && N.avv(g)) || 1}" alt="">`;
  }
  function bossOwn(g, n) { const N = window.AtlasNPC; if (!N || !N.tier || !(N.BOSSES || {})[g] || N.tier(g, n) < 0) return false; return (W.owned || []).includes(`av-${N.bossId(g, N.band(g, n))}-${N.tier(g, n)}`); }
  function bossRw(g, n) {   // what a win at this level gives: the boss's N / R / SR (dimmed once owned; the ✓ sits after the name — 2026-11-10)
    const N = window.AtlasNPC; if (!N || !N.tier || !(N.BOSSES || {})[g]) return '';
    const t = N.tier(g, n); if (t < 0) return '';   // (celestial levels: a win gives nothing)
    { const a = (window.Atlas3D || {})[g], z = document.getElementById('bvSize'); if (a && a.shortSize && z && a.shortSize(+z.value)) return ''; }   // (a mode too short to count: no reward mark either)
    return `<i class="rw r${t}${bossOwn(g, n) ? ' got' : ''}">${['N', 'R', 'SR'][t]}</i>`;
  }
  function bossTitles(sh, g) {   // the bosses' titles live in the talk's language files (npc/t/<lang>.js), loaded on demand
    const N = window.AtlasNPC; if (!N || !N.ensure || !sh.querySelector('.lvs-boss')) return;
    N.ensure(N.lang()).then(() => { const T = N.T && (N.T[N.lang()] || N.T.en), L = T && T.bosses && T.bosses[g]; if (!L) return;
      sh.querySelectorAll('.lvs-boss:not(.lvpvp)').forEach(h => {   // (not 二人で対戦: its subtitle was blanked here)
      const s = h.querySelector('small'); if (s) s.textContent = L[+h.dataset.bi] || ''; }); }).catch(() => {});
  }
  // 天上 (2026-11-17, ユーザー：人間が明らかに勝てないレベルは天上): the levels above TENJO[id] are beyond what people beat — named
  // 天上 Ⅰ, Ⅱ … like reversi's (which names its own). The rating shown is the rated games' ladder (RTG), on the common scale.
  const TENJO = new Proxy({}, { get: (_, id) => id !== 'reversi' && window.AtlasNPC && AtlasNPC.CEL ? AtlasNPC.CEL[id] : undefined });   // (2026-11-17: the last level people play, AtlasNPC.CEL)
  const TJ_H = { ja: '天上', en: 'Celestial', zh: '天上', 'zh-TW': '天上', ko: '천상', es: 'Celestial', fr: 'Céleste', pt: 'Celestial', de: 'Himmlisch', hi: 'दिव्य', ar: 'سماوي', ru: 'Небесный', id: 'Surgawi', tr: 'Semavi' };
  const TJ_RF = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ'], TJ_RA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  function lvInfo(ad, id, n, lang) {
    const x = ad.levelInfo(n, lang); if (!x) return x;
    const y = Object.assign({}, x), c = TENJO[id], R = RTG[id];
    if (c && n > c) { const k = n - c - 1, cjk = /^(ja|zh|zh-TW)$/.test(lang); y.name = (TJ_H[lang] || TJ_H.en) + (cjk ? TJ_RF[k] : ' ' + TJ_RA[k]); }
    if (R && 'rating' in x) { const r = R.lv[n - (R.off || 0)]; if (r != null) y.rating = r; }
    return y;
  }
  function lvNm(x, n, lang, max) {
    if (!x || !x.name) return '';
    if (x.name !== 'Lv.' + n) return x.name;
    const T = LV_TIER[lang] || LV_TIER.en; return T[Math.min(4, Math.floor((n - 1) * 5 / (max || 20)))];
  }
  function fitStage() {   // the board is framed above the info card (the canvas itself stays full-screen: no seams)
    if (!glOK) return;
    if (window.Historia && Historia.on) return Historia.fit();   // ヒストリア open: it frames the board itself
    const card = $('bvi'), playing = $('bv').classList.contains('playing');
    if ($('bv').classList.contains('rules')) {
      const p = $('bv').querySelector('.rgd');
      // phones: the board below やめる and the 詰将棋 hand chips at the top (they covered its top row, 2026-11-11)
      let tp = 0; if (matchMedia('(max-width: 819px)').matches) [$('bvQuit'), document.querySelector('.sghs')].forEach(e => { if (!e || !e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.height && r.bottom < innerHeight * .35) tp = Math.max(tp, Math.round(r.bottom + 6)); });
      // phones (2026-11-15): the framing doesn't follow the bubble's text — the text box is counted as 4 lines whatever it holds
      // (a longer text may cover the board's edge: it is read, not played on), so the board stays put and as large as it can be
      let bt = p ? $('bv').clientHeight - p.offsetTop + 4 : 0;
      const tx = p && !p.dataset.fitWhole && matchMedia('(max-width: 819px)').matches && p.querySelector('.tx');   // (data-fit-whole: a course whose panel keeps one height on every page and scrolls its text — patolli: the board is framed above all of it)
      if (tx) { const lh = parseFloat(getComputedStyle(tx).lineHeight) || 25; bt += Math.round(3 * lh - tx.offsetHeight); }   // (3 lines, 2026-11-24 ユーザー：スマホでは盤面を左右いっぱいに — a longer text pages or covers the board's near edge a moment)
      Table3D.setInset(bt, tp); return; }
    // the card's resting top (layout only: its slide-in animation must not move the framing — that made the camera return in two steps)
    let top = 0; for (let e = card; e; e = e.offsetParent) top += e.offsetTop;
    if (!card.offsetParent) top = card.getBoundingClientRect().top;
    Table3D.setInset(playing ? Math.max((window.__tbar ? __tbar.band : 0) + (innerWidth >= 820 ? Math.round(innerHeight * .035) : 0), session && session.inset ? session.inset() : 0) : !$('bv').classList.contains('on') ? 0 : innerHeight - top + 4, playing ? Math.max((window.__land && __land.top()) || (window.__hudTop ? __hudTop() : 0), session && session.insetTop ? session.insetTop() : 0) : 0);   // (session.insetTop: room the game keeps at the top — ヒット＆ブロー's Atlamo talk on phones)   // playing: the board is framed above the action bar
    $('bv').style.setProperty('--bvcard', Math.max(0, innerHeight - top) + 'px');
    // PC (2026-11-18): ‹ › at the middle of the window when the card leaves them room at its sides (else above the card, as on phones)
    const cr = card.getBoundingClientRect();
    $('bv').classList.toggle('navmid', cr.width > 0 && cr.left >= 76 && innerWidth - cr.right >= 76);
  }
  addEventListener('resize', () => fitStage());
  // back to this tab / app (2026-11-15, iOS): the viewport's size settles a moment later — the canvas and the framing are measured again
  const refit = () => [80, 400, 1000].forEach(ms => setTimeout(() => { if (document.hidden) return; try { Table3D.refit && Table3D.refit(); } catch (e) {} fitStage(); }, ms));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refit(); });
  addEventListener('pageshow', refit); addEventListener('orientationchange', refit);
  window.__fitStage = () => fitStage();
  // the SSR / UR name card's running light (index.html .prof > .rfx / .dprev > .rfx): its angle turned here, ~30 fps, only while one is on screen
  // (2026-11-11, battery) frames only while such a card can be seen: none on the page, scrolled off (IntersectionObserver),
  // another tab (the section hidden), the 3D view up, or the window not in front → no frame is asked for at all. The angle is
  // kept per kind (s / u), so it goes on where it stopped and a redrawn card starts at the same angle (no jump).
  let rfxIO = null, rfxRaf = 0, rfxLast = 0; const rfxSeen = new Set(), rfxA = { s: 0, u: 0 };
  const rfxK = e => e.classList.contains('u') ? 'u' : 's';
  const rfxOn = () => { if (document.hidden || !document.hasFocus() || $('bv').classList.contains('on') || (AtlasVis.held && AtlasVis.held())) return false;   // (held: covered by the character's talk)
    for (const e of rfxSeen) { if (!e.isConnected) { rfxSeen.delete(e); if (rfxIO) rfxIO.unobserve(e); } } return rfxSeen.size > 0; };
  function rfxStep(now) {
    rfxRaf = 0; if (!rfxOn()) { rfxLast = 0; return; }
    rfxRaf = requestAnimationFrame(rfxStep);
    if (now - rfxLast < 33) return; const dt = rfxLast ? Math.min(100, now - rfxLast) : 0; rfxLast = now;
    rfxA.s = (rfxA.s + dt * 360 / 2600) % 360; rfxA.u = (rfxA.u + dt * 360 / 3200) % 360;
    rfxSeen.forEach(e => { if (e.getClientRects().length) e.style.setProperty('--ra', rfxA[rfxK(e)].toFixed(1) + 'deg'); });
  }
  function rfxWake() { if (!rfxRaf && rfxOn()) rfxRaf = requestAnimationFrame(rfxStep); }
  function rfxTrack() {   // after a .rfx is drawn (the home profile card, the きせかえ name card)
    if (!rfxIO) {
      rfxIO = AtlasVis.observer((el, on) => { if (on) rfxSeen.add(el); else rfxSeen.delete(el); rfxWake(); });
      document.addEventListener('visibilitychange', rfxWake); addEventListener('focus', rfxWake); addEventListener('pageshow', rfxWake);
      try { new MutationObserver(rfxWake).observe($('bv'), { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    }
    document.querySelectorAll('.prof > .rfx, .dprev > .rfx').forEach(e => { if (e.__rfx) return; e.__rfx = 1; e.style.setProperty('--ra', rfxA[rfxK(e)].toFixed(1) + 'deg'); rfxIO.observe(e); });
  }   // (the 詰将棋 hand chips appear / change: atlas/games/shogi-play.js)
  // games opened from here (cards, puzzles …) send their home button back here instead of the top page (shared/homeback.js)
  const homeMark = () => { try { sessionStorage.setItem('aicoding-home', location.pathname + '#' + page); } catch (e) {} };
  homeMark(); addEventListener('pagehide', homeMark);
  // games that have the full portal skin open the complete game (lessons, puzzles, online …) on the 3D table
  // 戦績 (the cup): on phones under the ヒストリア pill (top left); on PC beside the place chip
  // (2026-11-17 user: 戦績アイコンは見えてる画面の右下に、カードの動き・大きさと即連動して) the cup sits in the view (not inside the card:
  // the card scrolls on phones and would clip it) just above the card's top edge. It is set from the card's layout box in a
  // ResizeObserver callback — that runs after layout and before paint, so the cup moves in the very frame the card does (no rAF,
  // no transition)
  // PC keeps the cup where it was, beside the place chip (2026-11-17 ユーザー：PCは元のまま、右下はスマホの対応)
  function placeRec() { const r = $('bvRec'), bv = $('bv'); if (!r || !bv) return;
    if (!matchMedia('(max-width: 819px)').matches) { const pb = $('bvPlBtn'); r.classList.add('pcoff'); r.classList.remove('bvrecf', 'inhd');   /* (PC: the cup is gone — the card's 実績 ring opens the sheet, 2026-11-18 user) */ r.style.removeProperty('bottom'); if (pb && r.previousElementSibling !== pb) pb.after(r); return; }
    if (r.classList.contains('inact')) { r.classList.remove('pcoff'); return; }   // (on the card beside あそぶ)
    r.classList.remove('inhd', 'pcoff'); r.classList.add('bvrecf'); if (r.parentNode !== bv) bv.appendChild(r); posRec(); }
  function posRec() { const r = $('bvRec'), bv = $('bv'), bi = $('bvi'); if (!r || !bv || !bi || r.parentNode !== bv) return;
    let top = bi.offsetTop; for (let e = bi.offsetParent; e && e !== bv; e = e.offsetParent) top += e.offsetTop;
    r.style.setProperty('bottom', Math.round(bv.clientHeight - top + 12) + 'px', 'important'); }
  addEventListener('resize', placeRec);   // (crossing 819px moves the cup between the PC and the phone places)
  try { const ro = new ResizeObserver(posRec); ro.observe($('bvi')); ro.observe($('bv')); } catch (e) {}
  /* ---------- phones: the 「あそぶ」 sheet (2026-11-09) ----------
     A game whose full version has puzzles / lessons playable on the 3D table (PS_GAMES) keeps the card short: one 「あそぶ ▶」
     button (+ 2D). It opens a sheet from the bottom with three ways to play: 対局 (the mode tabs, level, side and time control —
     the card's own nodes, moved in, so startPlay reads them as before — and the full / chabudai buttons), パズル and レッスン
     (the full game in the 3D skin, opened straight at its puzzle / lesson list). Analysis and the other deep features stay in
     the full version only. PC keeps the card as it is (its layout is on hold). */
  // with the sheet the card's title row has room: ルール on top, 戦績 and ヒストリア under it (2026-11-10)
  function headIcons(on) {
    const hb = $('bvHist'), rb = $('bvRec'), hw = $('bvHistW');
    if (!on) { if (hb && hw && hb.parentNode !== hw) hw.prepend(hb); [hb, rb].forEach(b => b && b.classList.remove('inhd')); placeRec(); return; }
    const row = $('bvi').querySelector('.L .row'), ru = row && row.querySelector('.rulesb'); if (!row || !ru) return;
    // two rows on the right: ルール, then 戦績 → ヒストリア (with its label) under it (2026-11-10)
    const col = document.createElement('div'); col.className = 'hdcol'; ru.before(col);
    const sub = document.createElement('div'); sub.className = 'hdsub'; col.append(ru, sub);
    [hb].forEach(b => { if (b) { b.classList.add('inhd'); sub.appendChild(b); } }); placeRec();   // (戦績 stays at the view's bottom right)
  }
  const PS_GAMES = new Proxy({}, { get: (_, id) => !!FULL_SKIN[id] });   // (2026-11-16: every game with a full 3D version — the same あそぶ sheet as shogi)
  const pzDone = (id, k) => { try { return !!(window.AtlasPuzzles && AtlasPuzzles.done && AtlasPuzzles.done(id, k)); } catch (e) { return false; } };   // (today's puzzle solved: a ✓ on its button, 2026-11-13)
  const PEG_BEST = { ja: 'ベスト記録', en: 'Best', zh: '最佳纪录', 'zh-TW': '最佳紀錄', ko: '베스트 기록', es: 'Mejor marca', fr: 'Record', pt: 'Melhor marca', de: 'Bestwert', ru: 'Лучший результат', tr: 'En iyi', id: 'Rekor terbaik', hi: 'सर्वश्रेष्ठ', ar: 'أفضل نتيجة' };
  const PEG_FREE = { ja: 'フリー', en: 'Free play', zh: '自由', 'zh-TW': '自由', ko: '자유', es: 'Libre', fr: 'Libre', pt: 'Livre', de: 'Frei', ru: 'Свободно', tr: 'Serbest', id: 'Bebas', hi: 'खुला', ar: 'حر' };
  /* ---------- shogi / chess, PC: the card's tabs 対戦 · レート戦 · パズル · レッスン (2026-11-10) ----------
     対戦: the usual settings, 相手 (the level list) headed by 二人で対戦. レート戦: 相手 AI / オンライン and the time control (the online
     ones — the AI's rated games of shogi take the local clocks, chess's have none), and the rated games' record. パズル: the daily
     problem(s) and the list, 続きから解く on this 3D board (atlas/puzzles.js), the full / 2D versions at the puzzles. レッスン: lessons or
     openings, opened in the full / 2D version. The full / 2D pages are opened with ?mode=…&sub=…&tc=… (their window.AtlasDeep). */
  const PVP_SVG = '<svg viewBox="0 0 96 80" aria-hidden="true"><ellipse cx="48" cy="74" rx="38" ry="5" fill="rgba(80,60,30,.13)"/><path d="M14 72c0-15 6-25 16-25s16 10 16 25z" fill="#ff8f7a"/><path d="M50 72c0-15 6-25 16-25s16 10 16 25z" fill="#5fb8f0"/><path d="M40 55q8 7 16 0" fill="none" stroke="#f3c79a" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="31" r="15" fill="#ffe2c4"/><circle cx="66" cy="31" r="15" fill="#ffe2c4"/><path d="M15 29a15 15 0 0 1 30 0q-8-6-15-4q-8 1-15 4z" fill="#5a3a22"/><path d="M51 27a15 15 0 0 1 30 2q-4-8-12-8q-10 0-18 6z" fill="#2f2a3a"/><circle cx="25" cy="33" r="2" fill="#2b2b33"/><circle cx="35" cy="33" r="2" fill="#2b2b33"/><circle cx="61" cy="33" r="2" fill="#2b2b33"/><circle cx="71" cy="33" r="2" fill="#2b2b33"/><path d="M27 39q3 2.4 6 0M63 39q3 2.4 6 0" fill="none" stroke="#c4553f" stroke-width="1.6" stroke-linecap="round"/><circle cx="21.5" cy="37.5" r="2.6" fill="#ffaaa0" opacity=".7"/><circle cx="38.5" cy="37.5" r="2.6" fill="#ffaaa0" opacity=".7"/><circle cx="57.5" cy="37.5" r="2.6" fill="#ffaaa0" opacity=".7"/><circle cx="74.5" cy="37.5" r="2.6" fill="#ffaaa0" opacity=".7"/></svg>';
  const NO_OPEN3D = { mancala: true, janggi: true, riichi: true, gbmj: true };   // (games whose openings are not on the 3D table yet: レッスン only — their 定跡 are in the full game)
  const MXG = { liarsdice: true, uttt: true, breakthrough: true, chaturaji: true, diamond: true, ur: true, senet: true, patolli: true, foxgeese: true, konane: true, ugolki: true, fanorona: true, agon: true, latrunculi: true, shogi: true, chess: true, reversi: true, gomoku: true, go: true, checkers: true, xiangqi: true, janggi: true, backgammon: true, hex: true, amazons: true, connect4: true, tafl: true, mancala: true, morris: true, dots: true }, MX_MODES = ['ai', 'rated', 'puzzle', 'lesson'];
  const pz3dOf = id => !!(MXG[id] && window.AtlasPuzzles && AtlasPuzzles.has(id)), ls3dOf = id => !!(window.AtlasLessons && AtlasLessons.has && AtlasLessons.has(id));
  // the tabs (2026-11-16, every 3D game): レート戦 when the game has one (on the table: RTG; online only: the adapter's 'rated'), パズル / レッスン
  // on the table when atlas/puzzles.js · lessons3d.js have them, otherwise when the full game has them (the tab opens the full game)
  const mxModes = (id, g, ad) => MX_MODES.filter(m => m === 'ai' || (m === 'rated' ? !!RTG[id] || !!(ad && ad.modes && ad.modes.includes('rated')) : m === 'puzzle' ? pz3dOf(id) || !!(g && g.total.pz) || !!(ad && ad.dailyHtml) : ls3dOf(id) || !!(g && g.total.ls) || !!(ad && ad.lessonHtml)));   // (ad.lessonHtml: a 3D-only game's own lessons — 立体四目並べ 2026-11-30)   // (each game gets レッスン on the table when atlas/lessons3d.js has it)
  // (2026-12-05 ユーザー「種目・相手・時間表記」) the board size / rule picker of these games is their 種目: named 種目 and on top
  // (as konane's boards), whatever the adapter calls it; a rule row keeps its own name only where it is not a 種目 (hockey's 操作)
  // a game's own extra choices on the card (adapter.cardOpts — モグラたたきリバーシ 2026-12-16 ユーザー「種目で盤一覧＋大きさ、相手、速さ、を
  // ゲームカードに入れましょう」): [{ id, label(lang), items(lang) → [[value, name]], def, kind (true: on the 種目 row, else after 相手) }];
  // kept as pref[id + ':co:' + opt id], handed to the game as ctx.copts, hidden in レート戦
  const coVal = (id, o) => { const v = pref[id + ':co:' + o.id]; return o.items(lang).some(([x]) => x === v) ? v : o.def; };
  // (sheet: true — 2026-12-16 ユーザー「ゲームカード内では種目だけで、盤の大きさは種目ボックスの下の方に出すように」: not on the card's
  // row; a row of buttons at the foot of the 種目 sheet instead, its value shown small on the 種目 button)
  const coHtml = (id, ad, kind) => ad && ad.cardOpts ? ad.cardOpts.filter(o => !!o.kind === kind).map(o => `<label class="coopt${o.sheet ? ' cosh' : ''}"${o.sheet ? ' hidden' : ''}>${esc(o.label(lang))}<select id="bvCo_${o.id}">${o.items(lang).map(([v, n]) => `<option value="${esc(v)}" ${v === coVal(id, o) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`).join('') : '';
  const coOf = (id, ad) => { const o = {}; if (ad && ad.cardOpts) for (const c of ad.cardOpts) o[c.id] = coVal(id, c); return o; };
  const KF_IDS = { go: 1, dots: 1, hex: 1, breakthrough: 1, gomoku: 1, chaturaji: 1, diamond: 1 }, OWN_LBL = { hockey: 1 };
  const KIND = { ja: '種目', en: 'Game', zh: '棋种', 'zh-TW': '遊戲', ko: '종목', es: 'Variante', fr: 'Variante', pt: 'Variante', de: 'Variante', hi: 'खेल', ar: 'النوع', ru: 'Игра', id: 'Permainan', tr: 'Oyun' };   // (the 種目 row's name: shogi's own word)
  // a game's own word for its puzzles (golf: コース — its holes played against par are not puzzles; shared/atlas.js pzName)
  function pzLbl(g) { return (g && g.pzName && (g.pzName[lang] || g.pzName.en)) || t('pg.pz'); }
  const MX_LBL = { ai: 'bv.m.vs', rated: 'bv.m.rated', puzzle: 'pg.pz', lesson: 'pg.ls' };
  const OTC = { shogi: [{ id: 'fast', main: 300, byo: 30 }, { id: 'long', main: 600, byo: 30 }, { id: 'blitz', byo: 30 }, { id: 'fis', main: 300, inc: 10 }],
    reversi: [{ id: 'fast', main: 300, byo: 30 }, { id: 'long', main: 600, byo: 30 }, { id: 'blitz', byo: 30 }, { id: 'fis', main: 300, inc: 10 }],   // (board/reversi/online.js TC — the same four as shogi, 2026-11-13)
    chess: [{ id: 'blitz', main: 180, inc: 2 }, { id: 'rapid', main: 600, inc: 5 }, { id: 'classical', main: 900, inc: 10 }],
    go: [{ id: '9', size: 9, main: 300, inc: 5 }, { id: '13', size: 13, main: 600, inc: 10 }, { id: '19', size: 19, main: 1200, inc: 15 }],   // (board/go/online.js: the board size decides the clock)
    gomoku: [{ id: 'blitz', main: 180, inc: 2 }, { id: 'rapid', main: 600, inc: 5 }, { id: 'classical', main: 900, inc: 10 }],   // (board/gomoku/online.js TC, 2026-11-13)
    checkers: [{ id: 'english', main: 300, inc: 5 }],
    xiangqi: [{ id: 'standard', main: 600, inc: 5 }],
    hex: [{ id: 's9', size: 9, main: 180, inc: 3 }, { id: 's11', size: 11, main: 300, inc: 5 }, { id: 's13', size: 13, main: 420, inc: 5 }],   // (board/hex/online.js TC: the board size decides the clock, 2026-11-15)
    backgammon: [{ id: 'g1', main: 180, dly: 12 }] };   // (board/backgammon/online.js FORMATS.g1: the rated single game without the cube — 12 s free per action, then a 3-minute reserve. Rated games against the AI as well since 2026-11-15: RTG.backgammon)   // (board/xiangqi/online.js TC: one clock, 2026-11-14)   // (board/checkers/online.js TC: one clock, 2026-11-14)
  const rtList = (id, opp) => opp === 'online' ? OTC[id] : RTG[id] ? [RTG[id].tc] : null;   // (the AI's rated games: the full game's fixed clock)
  const rtOpp = id => pref[id + ':rtOpp'] === 'online' && !RT_NO_ONLINE[id] && !ol3Soon(id) ? 'online' : 'ai';
  const olNowTxt = id => { let o = null; try { o = JSON.parse(localStorage.getItem(id + '-online-rt') || 'null'); } catch (e) {} if (!o && id !== 'shogi' && !(window.Atlas3D && Atlas3D[id] && Atlas3D[id].online)) return null; return o && o.n > 0 && typeof o.r === 'number' ? 'R ' + o.r : UNPL[lang] || UNPL.en; };   // (null: a game whose full page does not save its online rating yet — no box)
  /* ---------- online play on the table (3D-only games: atlas/online3d.js, 2026-11-16). The card asks the game's database once
     whether its rules are published (Online3D.probe): until then the option reads オンライン（準備中） and cannot be chosen. ---------- */
  const QS0 = new URLSearchParams(location.search), OL3S = {};
  let ol3Linked = false, olMatch = null, olPanel = null;
  // (2026-12-09 ユーザー「ホームに戻っても画面が残ったまま」) the online lobby closes when the page or the board is left
  const olClose = () => { const p = olPanel; olPanel = null; if (p) try { p.close(); } catch (e) {} };
  const ol3Soon = id => OL3S[id] === 'soon';
  // the online files are on the page: Online3D (the lobby), and for a board game with a full version its bridge to the full game's
  // own online (atlas/olboard.js, 2026-12-09 ユーザー「3D版がある場合は3Dで」)
  const olOn = ad => !!(window.Online3D && (!(ad && ad.online && ad.online.board) || window.OLBoard));
  function ol3Probe(g) {
    const id = g.id; if (OL3S[id]) return;
    if (!olOn(Atlas3D[id])) { const ol = Atlas3D[id] && Atlas3D[id].online; if (ol && ol.lazy && window.AtlasLazy) { OL3S[id] = 'loading'; AtlasLazy.need(ol.lazy).then(() => { delete OL3S[id]; if (olOn(Atlas3D[id])) ol3Probe(g); }); } return; }   // (domino 2026-12-01: the online files load with the レート戦 tab — Atlas3D.domino.online.lazy)
    OL3S[id] = 'asking';
    Online3D.probe(id).then(r => {
      OL3S[id] = r; if (r !== 'soon' || bvGame !== g) return;
      const sel = $('bvRtOpp'); if (!sel) return;
      const o = sel.querySelector('option[value="online"]'); o.disabled = true; o.textContent = SOON[lang] || SOON.en;
      if (sel.value === 'online') { sel.value = 'ai'; pref[id + ':rtOpp'] = 'ai'; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} }
      ol3Paint();
      if (window.__bvModeRz) window.__bvModeRz();
    });
  }
  // the toggle's オンライン while the rules are not published: the word, with 準備中 small beside it (the row keeps room for the rating)
  function ol3Paint() {
    const sel = $('bvRtOpp'), tg = sel && sel.nextElementSibling; if (!tg || !tg.classList.contains('sidetg')) return;
    tg.innerHTML = [...sel.options].map(x => `<button type="button" data-v="${x.value}" class="${x.value === sel.value ? 'on' : ''}"${x.disabled ? ' disabled' : ''}>${x.value === 'online' && x.disabled ? `${esc(t('bv.online'))}<small class="olsoon">${esc(Online3D.tr(lang, 'soon'))}</small>` : esc(x.textContent)}</button>`).join('');
  }
  // a board game's variants online (atlas/olboard.js: the full game's record v): the 種目 as the card names it, with its clock
  const olbSz = (id, v) => window.OLBoard ? OLBoard.size(id, v) : null;
  function olbLens(g, ad) {
    const V = OLBoard.V(g.id), one = V.length < 2;
    const dly = (OLBoard.games[g.id] || {}).dly, R = ad.rule && ad.rule.name && ad.rule.sizes ? ad.rule : null;   // (dly: free seconds per move — mancala; rule: the size code says the rule too)
    return V.map(v => { const z = olbSz(g.id, v), c = OLBoard.tc(g.id, v) || {}, tc = tcName(dly ? { main: (c.main || 0) / 1000, dly: dly / 1000 } : { main: (c.main || 0) / 1000, inc: (c.inc || 0) / 1000, byo: (c.byo || 0) / 1000 });
      const rl = R && z != null ? R.list.find(r => R.sizes(r).includes(z)) : null;
      const nm = one || z == null ? '' : (rl ? R.name(rl, lang) + ' · ' : '') + (ad.sizeName ? ad.sizeName(z, lang) : z + '×' + z); return nm ? [v, nm, tc] : [v, tc]; });
  }
  const olbLabel = (g, ad) => OLBoard.V(g.id).length < 2 || !ad.sizes ? t('tc.h') : (KF_IDS[g.id] || ad.kindFirst ? KIND[lang] || KIND.en : ad.sizeLabel ? ad.sizeLabel(lang) : KIND[lang] || KIND.en);
  // the lobby (atlas/online3d.js) over the card; a matched game starts on the table (startPlay with olMatch)
  // a game's own choice for its rated online games (adapter.olOpt: { key, items(lang) → [[v, name]], first = the default }), kept per game
  function olOptV(id, ad) { const it = ad.olOpt.items(lang).map(x => x[0]), v = pref[id + ':olo']; return it.includes(v) ? v : it[0]; }
  function openOnline3D(g, join) {
    const ad = Atlas3D[g.id]; if (!ad) return;
    if (!olOn(ad)) { if (ad.online && ad.online.lazy && window.AtlasLazy) { const h = loadBar(g), pt = h && h.part(1); const pr = AtlasLazy.need(ad.online.lazy, pt ? f => pt.set(f) : undefined); if (h) pr.then(() => h.done(), () => h.cancel()); pr.then(() => { if (olOn(ad)) openOnline3D(g, join); }); } return; }
    if (window.AtlasSfx) try { AtlasSfx.tap(); } catch (x) {}
    olClose();
    olPanel = Online3D.open({ game: g.id, lang, title: gname(g), color: g.color, lenLabel: ad.sizeLabel ? ad.sizeLabel(lang) : '', lens: ad.online.board ? olbLens(g, ad) : ad.online.lens(lang), vLabel: ad.online.board ? olbLabel(g, ad) : '', room: ad.online.room ? ad.online.room(lang, window.Table3D) : null, join,
      lob: ad.olOpt ? () => ad.olOpt.key + '=' + olOptV(g.id, ad) : null,   // (the card's own online choice: カーリングリバーシ's guard rail)
      onClose: () => { olPanel = null; },
      onStart: m => { olPanel = null; if (bvGame !== g) openBoard(g.id); olMatch = m; setTimeout(() => startPlay('table'), bvGame === g ? 0 : 500); } });
  }
  /* ---------- rated games against the AI on the 3D table (2026-11-10): the same record as the full game (its localStorage store,
     its ladder of level ratings, its placement — shared/placement.js — and Elo K), so a rated game here counts there too ---------- */
  const RTG = {
    chaturaji: { key: 'aicoding-chaturaji-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 1, tc: { id: 'rt' },   // (board/chaturaji/app.js RT_LV: the partnership game with stick dice, you + an AI partner against two AIs, no clock)
      lv: [0, 600, 675, 740, 800, 845, 885, 920, 960, 1005, 1045, 1085, 1125, 1160, 1195, 1225] },
    uttt: { key: 'aicoding-uttt-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 9, tc: { id: 'rt', main: 300, inc: 3 },   // (board/uttt/app.js RT_STORE / RT_LV / RT_CLOCK 5 min + 3 s, 2026-12-05; Lv.1–20 of the 23)
      lv: [0, 100, 246, 551, 709, 831, 953, 1075, 1172, 1294, 1428, 1562, 1684, 1781, 1879, 1976, 2074, 2171, 2305, 2403, 2500] },
    breakthrough: { key: 'aicoding-breakthrough-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 8, tc: { id: 'rt', main: 300, inc: 3 },   // (board/breakthrough/app.js RT_STORE / RT_LV / RT_CLOCK 5 min + 3 s, 2026-12-05; Lv.1–20 of the 23)
      lv: [0, 100, 256, 395, 534, 681, 858, 1009, 1101, 1236, 1340, 1448, 1493, 1571, 1638, 1742, 1820, 1880, 1972, 2042, 2107] },
    diamond: { key: 'aicoding-diamond-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 2, tc: { id: 'rt' },   // (board/diamond/app.js RT_LV: two players, the standard rules, no clock — as the 2D page's rated game)
      lv: [0, 520, 610, 700, 780, 860, 930, 1000, 1070, 1140, 1210, 1280, 1350, 1420, 1490, 1560, 1630, 1700, 1770, 1840, 1910] },
    shogi: { key: 'shogi-rated-v1', start: 900, flag: 'k', off: 1, from: 0, tc: { id: 'rt', main: 600, byo: 30 },
      lv: [100, 180, 255, 330, 405, 510, 610, 715, 815, 915, 1020, 1120, 1225, 1325, 1430, 1530, 1630, 1735, 1835, 1910, 1990, 2090, 2195, 2295, 2400, 2500, 2700, 2800, 2900, 3000] },
    reversi: { key: 'reversi-rated-v1', start: 1000, flag: 'lvV', off: 0, from: 1, tc: { id: 'rt', main: 600, byo: 30 },   // (board/reversi/index.html RT_LV / RT_CLOCK)
      lv: (window.Atlas3D && Atlas3D.reversi && Atlas3D.reversi.ratings) || [0, 100, 150, 225, 300, 390, 515, 630, 705, 780, 860, 945, 1070, 1165, 1260, 1360, 1460, 1585, 1710, 1805, 1900, 1990, 2080, 2145, 2210, 2270, 2310, 2400, 2500, 2700, 2800, 2900, 3000, 3100, 3200, 3300, 3400], flagV: 4 },   // (= RT_LV, Lv.1–28 since #1692)
    go: { key: 'aicoding-go-rated', start: 1000, flag: 'k3', off: 0, from: 1, size: 9, tc: { id: 'rt', main: 300, byo: 20 },   // (board/go/app.js RT_STORE / RT_LV (EGF) / RT_SIZE 9 / RT_CLOCK, 2026-11-13)
      lv: [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1850, 1900, 1950, 2000, 2050, 2100, 2150, 2200, 2250, 2300, 2350, 2400, 2450, 2500, 2700, 2800, 2900, 3000, 3100] },
    xiangqi: { key: 'aicoding-xiangqi-rated', start: 1000, flag: 'k', off: 0, from: 1, tc: { id: 'rt', main: 600, inc: 5 },   // (board/xiangqi/app.js RT_STORE / RT_LV / RT_CLOCK, 2026-11-14)
      lv: [0, 100, 195, 355, 485, 625, 820, 985, 1155, 1280, 1530, 1635, 1695, 1805, 1925, 2065, 2165, 2205, 2230, 2430, 2500] },
    checkers: { key: 'aicoding-checkers-rated', start: 1000, flag: 'k', off: 0, from: 1, tc: { id: 'rt', main: 300, inc: 3 },   // (board/checkers/app.js RT_STORE / RT_LV / RT_CLOCK, 2026-11-14)
      lv: [0, 100, 255, 410, 570, 725, 880, 1040, 1195, 1350, 1505, 1660, 1820, 1975, 2075, 2150, 2225, 2290, 2350, 2440, 2500] },
    gomoku: { key: 'aicoding-gomoku-rated', start: 1000, flag: 'k', off: 0, from: 1, size: 1, tc: { id: 'rt', main: 600, inc: 5 },   // (board/gomoku/app.js RT_STORE / RT_LV / RT_CLOCK, 2026-11-13)
      lv: [0, 100, 200, 305, 405, 510, 610, 715, 815, 915, 1020, 1120, 1225, 1325, 1430, 1530, 1685, 1885, 2090, 2295, 2500] },
    hex: { key: 'aicoding-hex-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 11, tc: { id: 'rt', main: 300, inc: 3 },   // (board/hex/app.js RT_STORE / RT_LV / rtClock: 11×11 with the swap rule, 5 min + 3 s, 2026-11-15)
      lv: [0, 100, 270, 440, 695, 950, 1205, 1510, 1705, 1805, 1950, 2015, 2075, 2130, 2160, 2190, 2220, 2285, 2345, 2405, 2500] },
    tafl: { key: 'aicoding-tafl-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 11, randSide: true, tc: { id: 'rt', main: 420, inc: 4 },   // (board/tafl/app.js RT_STORE / RT_LV / RT_CLOCK: Copenhagen, sides at random, 7 min + 4 s, 2026-11-15)
      lv: [0, 100, 230, 340, 470, 560, 655, 735, 810, 920, 1050, 1135, 1255, 1330, 1400, 1505, 1620, 1735, 1850, 1965, 2035, 2105, 2240, 2320, 2400, 2500, 2700, 2800, 2900, 3000, 3100],
      adj: (lv, side) => { const A = [0, 30, 30, 30, 30, 70, 70, 70, 70, 70, 200, 350]; const a = A[Math.max(1, Math.min(11, lv || 1))]; return side === 2 ? a : -a; } },   // (RT_SIDE: the defenders are expected to score more)
    morris: { key: 'aicoding-morris-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 9, tc: { id: 'rt', main: 300, inc: 3 },   // (board/morris/index.html RT_STORE / RT_LV / RT_CLOCK: Nine Men's Morris, 5 min + 3 s, 2026-11-16)
      lv: [0, 100, 325, 825, 1270, 1550, 1665, 1830, 2080, 2335, 2500, 2700] },
    connect4: { key: 'c4-rated-v1', start: 1000, flag: 'f', off: 0, from: 1, tc: { id: 'rt' },   // (board/connect4/rated.js RT_STORE / RT_LV, no clock, 2026-11-15)
      lv: [0, 100, 610, 1115, 1435, 1995, 2100, 2205, 2500, 2700] },
    amazons: { key: 'aicoding-amazons-rated', start: 1000, flag: 'f', off: 0, from: 1, tc: { id: 'rt', main: 300, inc: 3 },   // (board/amazons/app.js RT_STORE / RT_LV / RT_CLOCK 5 min + 3 s, 2026-11-15)
      lv: [0, 100, 165, 280, 395, 435, 470, 560, 695, 830, 970, 1110, 1200, 1250, 1290, 1445, 1590, 1740, 1920, 2155, 2295, 2385, 2450, 2500, 2565, 2615, 2815, 2915, 3015] },
    backgammon: { key: 'aicoding-backgammon-v2-rated', start: 1000, flag: 'v', flagV: 1, off: 0, from: 1, tc: { id: 'rt' },   // (board/backgammon/app.js RT_STORE / rt-levels.js, 2026-11-15: one game without the cube, no clock — as the full game's rated game against the AI)
      lv: [0, 400, 1035, 1350, 1600, 1730, 1800, 1840, 1850, 1890, 1900] },
    chess: { key: 'aicoding-chess-rated', start: 1000, flag: 'lvv', off: 0, from: 1, tc: { id: 'rt', main: 600, inc: 5 },
      lv: [0, 100, 245, 385, 460, 530, 600, 675, 770, 865, 985, 1105, 1180, 1250, 1345, 1440, 1535, 1635, 1730, 1850, 1970, 2105, 2195, 2300, 2400, 2500, 2700, 2800, 2900, 3000, 3100, 3200, 3300, 3400] },
  };
  /* the other games against the AI (2026-11-16 ユーザー：レート戦でvs CPU戦がないゲームに全部追加): their full games keep no rated record
     against the AI, so the 3D table keeps its own ('atlas-rated-<id>'), no clock, one rating per game whatever the 種目. Each level's
     rating is an estimate along a curve from the weakest to the strongest level (not measured yet); games with dice or real-time
     shots have a narrower spread, since luck and the hand take a part in every result */
  // (2026-11-17) every ladder on one common scale: ルール覚えたて ≈ 100 (Lv.1: someone who just learned the rules wins), the highest
  // level people play = プロ 2500, and the 天上 levels (AtlasNPC.CEL: beyond what people can beat) 2700, 2800 … Games of luck or of the
  // hand (dice, shots) have no 天上 and a narrower spread. claude/game-conventions-addendum.md「AIレートの共通の目盛り」
  const OWN_LV = {
    "janggi": [0, 100, 195, 350, 475, 610, 805, 965, 1130, 1255, 1495, 1600, 1660, 1765, 1885, 2020, 2120, 2155, 2185, 2430, 2500, 2730, 2800, 2850],
    "ugolki": [0, 100, 240, 380, 525, 665, 805, 945, 1085, 1225, 1370, 1510, 1650, 1790, 1880, 1950, 2015, 2070, 2130, 2210, 2290, 2365, 2445, 2500, 2745, 2800, 3000, 3100, 3200],
    "fanorona": [0, 100, 260, 415, 575, 730, 890, 1045, 1205, 1365, 1520, 1680, 1835, 1995, 2095, 2170, 2245, 2310, 2375, 2435, 2500],
    "konane": [0, 100, 245, 395, 540, 685, 830, 905, 980, 1125, 1270, 1415, 1490, 1565, 1710, 1855, 1950, 2020, 2090, 2150, 2205, 2320, 2440, 2500, 2860, 2960, 3060],
    "agon": [0, 100, 260, 415, 575, 730, 890, 1045, 1205, 1285, 1365, 1520, 1600, 1680, 1835, 1915, 1995, 2095, 2170, 2245, 2310, 2375, 2435, 2500, 2735, 2800, 3000, 3100, 3200],
    "ur": [0, 500, 675, 715, 780, 835, 900, 1005, 1070, 1150, 1225, 1285, 1375, 1455, 1505, 1565, 1620, 1670, 1680, 1690, 1700],
    "ludo": [0, 500, 590, 710, 825, 915, 1010, 1100, 1190, 1260, 1330, 1400, 1470, 1525, 1575, 1610, 1630, 1655, 1675, 1690, 1700],
    "senet": [0, 500, 605, 720, 810, 905, 975, 1075, 1160, 1230, 1310, 1360, 1410, 1480, 1530, 1565, 1615, 1645, 1665, 1685, 1700],
    "mancala": [0, 100, 320, 585, 875, 1180, 1500, 1825, 2160, 2330, 2500, 2700],
    "dots": [0, 100, 390, 680, 925, 1170, 1430, 1950, 2140, 2270, 2500, 2700, 2800],
    "alquerque": [0, 100, 180, 280, 385, 500, 615, 740, 860, 990, 1115, 1245, 1380, 1515, 1650, 1790, 1930, 2070, 2210, 2390, 2535],
    "carrom": [0, 300, 360, 435, 515, 600, 690, 780, 870, 965, 1060, 1160, 1260, 1360, 1465, 1565, 1670, 1775, 1885, 1990, 2100],
    "crokinole": [0, 300, 360, 435, 515, 600, 690, 780, 870, 965, 1060, 1160, 1260, 1360, 1465, 1565, 1670, 1775, 1885, 1990, 2100],
    "hockey": [0, 300, 360, 435, 515, 600, 690, 780, 870, 965, 1060, 1160, 1260, 1360, 1465, 1565, 1670, 1775, 1885, 1990, 2100],
    "botao": [0, 300, 360, 435, 515, 600, 690, 780, 870, 965, 1060, 1160, 1260, 1360, 1465, 1565, 1670, 1775, 1885, 1990, 2100],
    "hitblow": [0, 400, 450, 515, 580, 650, 725, 800, 875, 955, 1035, 1115, 1200, 1285, 1370, 1455, 1545, 1630, 1720, 1810, 1900],
    "cube4": [0, 100, 250, 400, 560, 730, 900, 1100, 1350, 1650, 1950, 2250, 2500],
    "icereversi": [0, 775, 815, 855, 905, 975, 1050, 1115, 1170, 1230, 1300, 1375, 1450, 1495, 1540, 1580, 1615, 1725, 1830, 1915, 2000],   // (2026-12-09: from the levels' win rates, CPU vs CPU — claude/icereversi-spec.md; 2026-12-16: Lv1–12 re-spread over the former Lv4–12, their points eased between the former ones)
    "golf": [0, 300, 360, 435, 515, 600, 690, 780, 870, 965, 1060, 1160, 1260, 1360, 1465, 1565, 1670, 1775, 1885, 1990, 2100],
    "molereversi": [0, 300, 360, 435, 515, 600, 690, 780, 870, 965, 1060, 1160, 1260, 1360, 1465, 1565, 1670, 1775, 1885, 1990, 2100]   // (2026-12-10: the levels were set to equal steps by AI-vs-AI ratings — board/molereversi/tools/ladder.js)
  };
  Object.keys(OWN_LV).forEach(id => { if (!RTG[id]) RTG[id] = { key: 'atlas-rated-' + id, start: 1000, flag: 'f', off: 0, from: 1, tc: { id: 'rt' }, lv: OWN_LV[id], own: true }; });
  // (online rated games exist only where the full game or the adapter has them: the rest offer the AI alone)
  const SOON = { ja: 'オンライン（準備中）', en: 'Online (soon)', zh: '在线（准备中）', 'zh-TW': '線上（準備中）', ko: '온라인 (준비 중)', es: 'En línea (pronto)', fr: 'En ligne (bientôt)', pt: 'Online (em breve)', de: 'Online (bald)', hi: 'ऑनलाइन (जल्द)', ar: 'عبر الإنترنت (قريبًا)', ru: 'Онлайн (скоро)', id: 'Online (segera)', tr: 'Çevrim içi (yakında)' };
  // dominoes (2026-11-30): the rated game is 2 players, Block to 100 — the 2D page (card/domino/) keeps the same record; the levels' ratings
  // from card/domino/tools/arena.js (matches, Bradley–Terry), on the common scale (a game of luck: no 天上, 400 → 1900)
  RTG.domino = { key: 'aicoding-domino-rated', start: 1000, flag: 'f', off: 0, from: 1, size: 22, tc: { id: 'rt' }, own: true,
    lv: [0, 400, 720, 1030, 1130, 1230, 1330, 1410, 1490, 1580, 1600, 1630, 1650, 1680, 1700, 1730, 1760, 1800, 1830, 1870, 1900] };
  RTG.hitblow.randSide = true; RTG.cube4.randSide = true;   // (立体四目並べ: the first player has the edge — sides at random, 2026-11-30)   // (ヒット＆ブロー: the second guesser has one more row of clues — sides at random, 2026-11-16)
  const FULL_AI_RT = { latrunculi: 1, foxgeese: 1, riichi: 1, gbmj: 1 };   // rated games against the AI in the full game, and online play (2026-11-19): 相手 = AI / オンライン
  const RT_NO_ONLINE = { hockey: 1, hitblow: 1, cube4: 1, diamond: 1, chaturaji: 1 };   // (diamond・chaturaji: no online on their pages (body.no-online) — 2026-12-09 sweep: あそぶ said フル機能 but opened the AI table)   // (carrom, crokinole, botao (2026-11-17): online on the table since 2026-11-16 — Atlas3D[id].online)
  // 種目 (2026-11-12): each variant has a rating of its own — the standard game keeps the full game's store, a variant 'mini'
  // is stored under '<key>:mini' (the 3D table only; the same ladder of levels, which the variants map onto their own AI steps)
  // (2026-12-10 ユーザー「vsAIのレートは種目問わず共通にしてほしい」: one rating per game whatever the 種目 — v no longer picks the store;
  // the old '<key>:<v>' records are folded into '<key>' once by shared/atlas.js mergeRated, and each game keeps its 種目 in hist v)
  const rtKey = (id, v) => RTG[id].key;
  const rtMergedG = new Set();
  // (adapter.mx with a rule — フチボウ: one rating per rule (the first rule: the plain key), as shogi's per 種目)
  const rtRuleV = id => { const a = window.Atlas3D && Atlas3D[id], el = $('bvRuleSel'); if (a && a.rtKinds) { const z = $('bvSize') ? +$('bvSize').value || 0 : 0; return z ? 'k' + z : ''; } return a && a.mx && a.rule && el && el.value !== a.rule.list[0] ? el.value : ''; };
  const RSL = { ja: 'レートをリセット', en: 'Reset rating', zh: '重置等级分', ko: '레이팅 초기화', es: 'Reiniciar puntuación', fr: 'Réinitialiser le classement', pt: 'Redefinir rating', de: 'Wertung zurücksetzen', hi: 'रेटिंग रीसेट करें', ar: 'إعادة ضبط التصنيف', ru: 'Сбросить рейтинг', 'zh-TW': '重設積分', id: 'Atur ulang peringkat', tr: 'Puanı sıfırla' };   // (the rated page's reset button; the dialog's words are shared/placement.js's)
  const UNPL = { ja: '未プレイ', en: 'Not played yet', zh: '尚未对局', ko: '아직 플레이 안 함', es: 'Sin partidas', fr: 'Pas encore joué', pt: 'Ainda não jogado', de: 'Noch nicht gespielt', hi: 'अभी तक नहीं खेला', ar: 'لم تُلعب بعد', ru: 'Ещё не играли', 'zh-TW': '尚未對局', id: 'Belum dimainkan', tr: 'Henüz oynanmadı' };
  const rtNowTxt = (id, v) => { if (!RTG[id]) return ''; let raw = null; try { raw = localStorage.getItem(rtKey(id, v)); } catch (e) {} const S = rtLoadG(id, v); return raw && S.n ? 'R ' + S.r : UNPL[lang] || UNPL.en; };
  function rtLoadG(id, v) { const C = RTG[id]; if (!rtMergedG.has(id)) { rtMergedG.add(id); try { A_.mergeRated && A_.mergeRated(C.key); } catch (e) {} } let s = null; try { s = JSON.parse(localStorage.getItem(rtKey(id, v)) || 'null'); } catch (e) {} if (!s || typeof s.r !== 'number' || !isFinite(s.r)) s = { r: C.start, n: 0, w: 0, l: 0, d: 0, hist: [] }; if (!Array.isArray(s.hist)) s.hist = []; if (!s.hist.length) s[C.flag] = C.flagV || 2; return s; }
  function rtSaveG(id, s, v) { try { localStorage.setItem(rtKey(id, v), JSON.stringify(s)); } catch (e) {} }
  function rtPickG(id, S) {   // (the full games' rtPick: mostly within ±100, sometimes clearly stronger / weaker)
    const C = RTG[id], idx = C.lv.map((x, i) => [i, x]).slice(C.from);
    if (window.Placement && Placement.on(S)) { const r = Placement.pick(S, idx); if (r) return { lv: r.lv, or: r.or }; }
    const u = Math.random(), v = Math.random(), off = u < .1 ? 150 + v * 150 : u < .2 ? -(150 + v * 150) : (v * 2 - 1) * 100, target = S.r + off;
    let b = idx[0]; idx.forEach(x => { if (Math.abs(x[1] - target) < Math.abs(b[1] - target)) b = x; }); return { lv: b[0], or: b[1] };
  }
  function rtSettleG(id, R, sc, why) {   // once per game
    if (!R || R.done) return R && R.done;
    const adj = RTG[id].adj && R.side ? RTG[id].adj(R.lv, R.side) : 0;   // (tafl: the side played shifts the expected score)
    const S = rtLoadG(id, R.v), old = S.r, pl = window.Placement && Placement.on(S) ? Placement.record(S, R.or - adj, sc) : null;
    const K = S.n < 10 ? 48 : 24, Ex = 1 / (1 + Math.pow(10, (R.or - old - adj) / 400)), now = pl ? pl.r : Math.max(0, Math.round(old + K * (sc - Ex)));
    S.r = now; S.n++; if (sc === 1) S.w++; else if (sc === 0) S.l++; else S.d++;
    S.hist.push({ id: R.id, t: Date.now(), lv: R.lv, or: R.or, s: sc, d: now - old, r: now, why, side: RTG[id].adj ? R.side : undefined, pl: pl ? pl.k : undefined, via: '3d', v: R.v || undefined });
    if (S.hist.length > 100) S.hist = S.hist.slice(-100);
    rtSaveG(id, S, R.v); R.done = { old, now, d: now - old };
    if (pl && pl.final && window.Placement) try { Placement.reveal(S); } catch (e) {}
    return R.done;
  }
  const PLACE_JS = '../shared/placement.js?v=3rs';
  const needPlacement = () => window.Placement ? Promise.resolve() : new Promise(res => { const sc = document.createElement('script'); sc.src = PLACE_JS; sc.onload = sc.onerror = () => res(); document.head.appendChild(sc); });
  let rtCur = null;   // the rated game being played on the table: { gid, R } (leaving it before the end = a loss, as in the full games)
  // (2026-12-10 ユーザー「もう一局を選んで一手も指してない状況で退出してもスコア引かれる…点数が下がる、それでも退出するか、をポップアップで」)
  // leaving a rated game before its end asks first, with the rating it will drop to (in the placement games: one of them is lost)
  const RTLQ = {
    ja: ['レート戦を退出しますか？', 'ここで退出すると、この対局は負けとして記録され、レートが下がります。', '予備選のこの1局が負けとして記録されます。'],
    en: ['Leave this rated game?', 'Leaving now counts this game as a loss, and your rating goes down.', 'This placement game will count as a loss.'],
    zh: ['要退出等级分对局吗？', '现在退出，本局将记为负，等级分会下降。', '本场定级赛将记为负。'],
    'zh-TW': ['要退出積分對局嗎？', '現在退出，本局將記為落敗，積分會下降。', '本場定級賽將記為落敗。'],
    ko: ['레이팅전을 나가시겠습니까?', '지금 나가면 이 대국은 패배로 기록되고 레이팅이 내려갑니다.', '이 배치전 1국이 패배로 기록됩니다.'],
    es: ['¿Salir de la partida puntuada?', 'Si sales ahora, la partida cuenta como derrota y tu puntuación baja.', 'Esta partida de clasificación contará como derrota.'],
    fr: ['Quitter la partie classée ?', 'Si vous quittez maintenant, la partie compte comme une défaite et votre classement baisse.', 'Cette partie de placement comptera comme une défaite.'],
    pt: ['Sair da partida ranqueada?', 'Se sair agora, a partida conta como derrota e sua pontuação cai.', 'Esta partida de classificação contará como derrota.'],
    de: ['Gewertete Partie verlassen?', 'Wenn du jetzt gehst, zählt die Partie als Niederlage und deine Wertung sinkt.', 'Diese Einstufungspartie zählt als Niederlage.'],
    hi: ['रेटेड खेल छोड़ें?', 'अभी छोड़ने पर यह खेल हार गिना जाएगा और आपकी रेटिंग घटेगी।', 'यह प्लेसमेंट खेल हार गिना जाएगा।'],
    ar: ['هل تغادر المباراة المصنفة؟', 'إذا غادرت الآن فستُحتسب المباراة خسارة وينخفض تصنيفك.', 'ستُحتسب مباراة التصنيف هذه خسارة.'],
    ru: ['Покинуть рейтинговую партию?', 'Если уйти сейчас, партия засчитается как поражение и рейтинг снизится.', 'Эта отборочная партия засчитается как поражение.'],
    id: ['Keluar dari permainan berperingkat?', 'Jika keluar sekarang, permainan ini dihitung kalah dan ratingmu turun.', 'Permainan penempatan ini akan dihitung kalah.'],
    tr: ['Dereceli oyundan çıkılsın mı?', 'Şimdi çıkarsan bu oyun yenilgi sayılır ve puanın düşer.', 'Bu yerleştirme oyunu yenilgi sayılacak.'],
  };
  function rtLeaveAsk(go) {   // go: what leaving does — run at once when no rated game is on, else after はい
    const c = rtCur; if (!c || c.R.done || !RTG[c.gid] || !window.Resign) { go(); return; }
    const L = RTLQ[lang] || RTLQ.en, S = rtLoadG(c.gid, c.R.v), pl = window.Placement && Placement.on(S);
    let note = pl ? L[2] : L[1];
    if (!pl) { const adj = RTG[c.gid].adj && c.R.side ? RTG[c.gid].adj(c.R.lv, c.R.side) : 0, K = S.n < 10 ? 48 : 24, Ex = 1 / (1 + Math.pow(10, (c.R.or - S.r - adj) / 400)), now = Math.max(0, Math.round(S.r - K * Ex));
      const fw = /^(ja|zh)/.test(lang); note += `\nR ${S.r} → ${now}${fw ? '（' : ' ('}−${S.r - now}${fw ? '）' : ')'}`; }   // (the same sum as rtSettleG with a loss)
    Resign.confirm({ lang, question: L[0], note }).then(ok => { if (ok) go(); });
  }
  /* ---------- 途中セーブ (2026-12-10 ユーザー「途中でやめる時にこのまま止めるか、セーブするか出るようにして、プレー中でもセーブできるようにしたい」)
     A game on the table against the AI or two players on one device — not rated, online, puzzles or lessons — whose adapter says where
     it stands (session.snap() → a plain object; session.canSave() optional) can be saved: the bar's セーブ, and やめる asks
     ［セーブせずにやめる］［セーブしてやめる］［キャンセル］. One save per game (localStorage atlas-save-<id>); the card offers 続きから,
     which starts the game with ctx.resume = the snap and the saved settings. A game resumed from the save that comes to its end takes
     the save away (same sid). shared/gamesave.js: the dialog, the words. ---------- */
  const SVK = id => 'atlas-save-' + id, SV_NO = { rated: 1, online: 1, puzzle: 1, daily: 1, lesson: 1 };
  document.documentElement.classList.add('gsv-light');   // (the dialog in the portal's light look)
  let svCur = null, resumeNext = null;   // svCur: the table game that can be saved { id, sid, opts, sess, ended } · resumeNext: 続きから's save, read by startPlay
  const svOn = S => !!(window.GameSave && svCur && S && svCur.sess === S && typeof S.snap === 'function');
  function svSnap() { if (!svOn(session) || svCur.ended) return null; let x = null; try { x = svCur.sess.snap(); } catch (e) { console.warn('save', e); } return x && typeof x === 'object' ? x : null; }
  function svWrite(snap) { const c = svCur, ok = GameSave.put(SVK(c.id), Object.assign({ v: 1, sid: c.sid, snap, clk: TB.clk() }, c.opts)); svMark(document); return ok; }
  /* オートセーブ (2026-12-10 ユーザー「スマホで万が一があった時のためにオートセーブもしておいて、何かあったときに復旧できるようにしてほしい」):
     the game being played is also kept, apart from the player's own save, in atlas-auto-<id> — after every turn and when the page goes
     to the background or away (a phone that drops the tab, a crash, the battery). やめる (either choice) and the game's end take it
     away, so it is there only when a game was cut off: the card then offers 中断したところから ▶ (自動保存) before the player's save. */
  const SVA = id => 'atlas-auto-' + id;
  let svAT = 0, svAL = '';   // svAL: the last snap written (the HUD's updates come often: a position that did not change is not written again)
  function svAutoNow(force) { clearTimeout(svAT); svAT = 0; const c = svCur; if (!c || c.ended || session !== c.sess) return; const snap = svSnap(); if (!snap || snap.ply === 0) return;
    const j = JSON.stringify(snap); if (!force && j === svAL && GameSave.get(SVA(c.id))) return; svAL = j;
    const had = !!GameSave.get(SVA(c.id)); GameSave.put(SVA(c.id), Object.assign({ v: 1, sid: c.sid, snap, clk: TB.clk(), auto: 1 }, c.opts)); if (!had) svMark(document); }
  const svAutoSoon = () => { if (!svCur || svCur.ended || svAT) return; svAT = setTimeout(() => svAutoNow(), 400); };   // (at most one write in 0.4 s, after every turn and every change of the HUD)
  function svAutoClear(id) { clearTimeout(svAT); svAT = 0; svAL = ''; if (window.GameSave && GameSave.get(SVA(id))) { GameSave.clear(SVA(id)); svMark(document); } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') svAutoNow(true); });   // (the clocks as they are when the page goes away)
  addEventListener('pagehide', () => svAutoNow(true));
  function svOther() { const o = svCur && GameSave.get(SVK(svCur.id)); return !!(o && o.sid !== svCur.sid); }   // (a save of another game is there: it would be replaced)
  function svSaveNow() {
    const snap = svSnap(); if (!snap) { toast(GameSave.tx('none', lang)); return; }
    const c = svCur, go = () => { if (svCur !== c || c.ended) return; if (svWrite(snap)) { try { SFX.chime ? SFX.chime() : SFX.tok(); } catch (e) {} toast(GameSave.tx('saved', lang)); } };
    if (svOther()) GameSave.confirmOver({ lang }).then(ok => { if (ok) go(); }); else go();
  }
  // the card's 続きから: a pill over the card's top edge — the saved game (AI Lv. / 二人で対戦 · how far · when) and × to delete it
  function svCard(g, ad) {
    const old = $('bvSv'); if (old) old.remove();
    if (!window.GameSave) return;
    const ok = d => !!(d && d.v === 1 && d.snap && (d.full || (ad && typeof ad.start === 'function' && !ad.ext)));   // (a save of the game's own page — a card game with no 3D table too — needs no adapter)
    const au = GameSave.get(SVA(g.id)), AU = ok(au), key = AU ? SVA(g.id) : SVK(g.id), d = AU ? au : GameSave.get(SVK(g.id));
    if (!ok(d)) return;   // (a save of the game's own page — a card game with no 3D table too — needs no adapter)
    const A = ad || {};
    const lvT = n => { const x = A.levelInfo ? lvInfo(A, g.id, n, lang) : null, nm = lvNm(x, n, lang, A.levels) || lvNm({ name: 'Lv.' + n }, n, lang, A.levels); return 'AI Lv.' + n + (nm ? ' ' + nm : ''); };   // (a level with no name of its own: its tier 入門…最上級)
    const own = A.saveInfo && !d.full ? A.saveInfo(d, lang) : null;   // (an adapter's own words for its save: 上海 · ペグ … have no AI level)
    const info = [AU ? GameSave.tx('auto', lang) : '', own != null ? own : d.mode === 'pvp' ? t('bv.m.pvp') : A.levels || (d.full && d.level > 0) ? lvT(d.level || 1) : '', d.snap.ply > 0 ? GameSave.tx('ply', lang, { n: d.snap.ply }) : '', GameSave.when(d.at, lang)].filter(Boolean).join(' · ');
    const el = document.createElement('div'); el.className = 'bvsv'; el.id = 'bvSv';
    el.innerHTML = `<button type="button" class="bvsv-go"><span class="bvsv-ic">${GameSave.icon}</span><span class="bvsv-t"><b>${esc(GameSave.tx(AU ? 'autoGo' : 'resume', lang))} ▶</b><small>${esc(info)}</small></span></button><button type="button" class="bvsv-x" aria-label="${esc(GameSave.tx('del', lang))}" title="${esc(GameSave.tx('del', lang))}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    $('bvi').prepend(el);
    el.querySelector('.bvsv-go').onclick = () => { try { SFX.tap && SFX.tap(); } catch (e) {} const x = GameSave.get(key); if (!x || !x.snap) { el.remove(); return; }
      if (x.full) { svFull(g, x); return; }
      resumeNext = Object.assign({ id: g.id }, x); startPlay('table'); };
    el.querySelector('.bvsv-x').onclick = () => { try { SFX.tap && SFX.tap(); } catch (e) {} GameSave.confirmDel({ lang }).then(y => { if (!y) return; GameSave.clear(key); el.remove(); svMark(document); if (AU) svCard(g, ad); }); };   // (the autosave gone: the player's own save, if any, comes next)
  }
  // a save made on the game's full page (GameSave.page): its own keys go back as they were saved, and the page opens with no level —
  // it shows the game it finds there. The look the player has chosen since (sound, board design …) stays: only the game is the save's.
  const SV_KEEP = ['lang', 'sound', 'anim', 'bd', 'board', 'design', 'pieces', 'piece', 'stone', 'theme', 'coord', 'coords', 'last', 'hint', 'eval', 'num', 'coach', 'send', 'sfx', 'bgm', 'vol', 'zoom', 'speed', 'flip', 'arrows', 'legal', 'notation'];
  function svFull(g, x) {
    for (const k in x.keys || {}) {
      let v = x.keys[k];
      try { const now = JSON.parse(localStorage.getItem(k) || 'null'), sv = JSON.parse(v);
        if (now && sv && typeof now.settings === 'object' && typeof sv.settings === 'object' && now.settings && sv.settings) { SV_KEEP.forEach(q => { if (q in now.settings) sv.settings[q] = now.settings[q]; }); v = JSON.stringify(sv); } } catch (e) {}
      try { localStorage.setItem(k, v); } catch (e) {}
    }
    for (const k in x.parts || {}) { try { const d = JSON.parse(localStorage.getItem(k) || '{}') || {}; d[x.parts[k].p] = JSON.parse(x.parts[k].v); localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} }
    try { sessionStorage.setItem('gsv-run:' + g.id, x.sid || ''); } catch (e) {}
    if (window.AtlasLoading && (FULL_SKIN[g.id] || x.url)) AtlasLoading.show(lang);
    setTimeout(() => { if (FULL_SKIN[g.id]) goFull('../' + g.href + '?skin=atlas'); else location.href = '../' + g.href + (x.url || ''); }, 60);   // (a game with no full 3D skin: its own page as it is · x.url: the page's own way back in — 麻雀 ?go=free&resume=1)
  }
  function svLeaveAsk(go) {   // やめる: a game with something to keep asks first
    const snap = svSnap(); if (!snap) { go(); return; }
    GameSave.ask({ lang, over: svOther() }).then(k => { if (k === 'save') { if (svWrite(snap)) toast(GameSave.tx('saved', lang)); go(); } else if (k === 'quit') go(); });
  }
  const rtTc = (id, opp) => { const L = rtList(id, opp); if (!L) return null; return L.find(c => c.id === pref[id + ':rtTc:' + opp]) || L[0]; };
  // (2026-12-05 ユーザー「スタートボタンが小さい」) スタート ▶ carries a second line as あそぶ ▶ does, so the big buttons are one size in every title
  const START_SUB = { ja: 'このまま3Dで遊ぶ', en: 'right here in 3D', zh: '直接在3D中游玩', 'zh-TW': '直接在3D中遊玩', ko: '바로 3D로 플레이', es: 'aquí mismo en 3D', fr: 'ici même en 3D', pt: 'aqui mesmo em 3D', de: 'direkt hier in 3D', hi: 'यहीं 3D में खेलें', ar: 'هنا مباشرة بتقنية 3D', ru: 'прямо здесь в 3D', id: 'langsung di sini dalam 3D', tr: 'doğrudan burada 3D olarak' };
  const FULL_ONLY = { ja: 'このタブはフル機能で遊べます', en: 'This tab plays in the full game', zh: '此模式请在完整版中游玩', 'zh-TW': '此模式請在完整版中遊玩', ko: '이 탭은 풀 기능 버전에서 플레이', es: 'Esta pestaña se juega en la versión completa', fr: 'Cet onglet se joue dans la version complète', pt: 'Esta aba é jogada na versão completa', de: 'Dieser Tab läuft in der Vollversion', hi: 'यह टैब पूर्ण संस्करण में खेलें', ar: 'يُلعب هذا التبويب في النسخة الكاملة', ru: 'Эта вкладка — в полной версии', id: 'Tab ini dimainkan di versi lengkap', tr: 'Bu sekme tam sürümde oynanır' };
  const TWO_D_ONLY = { ja: 'このタブは2Dで遊べます', en: 'This tab plays in 2D', zh: '此模式请在2D版中游玩', 'zh-TW': '此模式請在2D版中遊玩', ko: '이 탭은 2D에서 플레이', es: 'Esta pestaña se juega en 2D', fr: 'Cet onglet se joue en 2D', pt: 'Esta aba é jogada em 2D', de: 'Dieser Tab läuft in 2D', hi: 'यह टैब 2D में खेलें', ar: 'يُلعب هذا التبويب في نسخة 2D', ru: 'Эта вкладка — в 2D-версии', id: 'Tab ini dimainkan di 2D', tr: 'Bu sekme 2D sürümde oynanır' };
  function mxPanels(g) {
    const fullRt = !RTG[g.id] && !(g.tags || []).includes('online');   // レート戦が AI 相手だけで、フル機能版で打つゲーム（オンライン未対応のゲーム）
    const aiRt = !!RTG[g.id] || fullRt || !!FULL_AI_RT[g.id];   // (AI の相手を選べる：ラトルンクロルム・狐とガチョウはオンライン対応後も AI のレート戦をフル機能版で、2026-11-19)
    const id = g.id, opp = RTG[id] || FULL_AI_RT[id] ? rtOpp(id) : fullRt ? 'ai' : 'online', lsk = pref[id + ':lsk'] === 'open' && !NO_OPEN3D[id] ? 'open' : 'list';
    const daily = id === 'shogi' ? [['d1', '★', t('bv.pz.d1')], ['d2', '☆', t('bv.pz.d2')]] : id === 'gomoku' ? [] : [['d1', '★', t('bv.pz.dc')]];   // (gomoku: no puzzle of the day in the full game)
    const MXR3 = !!(window.Atlas3D && Atlas3D[id] && Atlas3D[id].mx && Atlas3D[id].rule), rtOnly = !(window.Atlas3D && Atlas3D[id] && Atlas3D[id].variants) && (!!RTG[id] || !!(window.Atlas3D && Atlas3D[id] && Atlas3D[id].ext)) && !MXR3;   // (MXR3: the rating sits in the 種目 row, as shogi's)   // (games without 種目: 相手 → 時間 → 現在のレート (+ 戦績, the cup, on its right) — 2026-11-15; games with 種目 keep shogi's 種目｜レート｜cup row)
    // a game rated against the AI only (adapter.aiOnly — テーブルホッケー 2026-11-17: no online play planned): 相手 shows the
    // rating and the cup, no AI / online choice; the row goes under the size row (操作 · 点数 · 相手)
    const rtA = Atlas3D[id] && Atlas3D[id].aiOnly ? `<div class="opts mxp" id="bvRt" hidden><div class="mxrow aionly"><label>${t('bv.opp')}<select id="bvRtOpp" hidden><option value="ai" selected>AI</option></select></label><span class="rtnow2" id="bvRtNow" hidden></span><button type="button" class="mxb mxic" id="bvRtRec" aria-label="${esc(t('bv.rtRec'))}" title="${esc(t('bv.rtRec'))}"><span class="hb-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 3 3.6M16 6h2.5a2.5 2.5 0 0 1-3 3.6"/><path d="M12 13v3.5M8.5 20h7M10 16.5h4l.5 3.5h-5z"/></svg></span></button></div>`
      + `<label id="bvRtTcL" hidden>${t('tc.h')}<button type="button" class="lvpick" id="bvRtTc"></button></label><div class="mxnote" id="bvRtNote" hidden>${esc(t('bv.rtNoTc'))}</div></div>` : '';
    return (rtA || `<div class="opts mxp" id="bvRt" hidden><div class="mxrow"><label>${t('bv.opp')}<select id="bvRtOpp">${aiRt ? `<option value="ai" ${opp === 'ai' ? 'selected' : ''}>AI</option>` : ''}${MXR3 && !Atlas3D[id].online ? `<option value="online" disabled>${esc(SOON[lang] || SOON.en)}</option>` : ''}${fullRt || RT_NO_ONLINE[id] ? '' : `<option value="online" ${opp === 'online' || (!RTG[id] && !FULL_AI_RT[id]) ? 'selected' : ''}>${esc(t('bv.online'))}</option>`}</select></label><button type="button" class="mxb mxic" id="bvRtRec" aria-label="${esc(t('bv.rtRec'))}" title="${esc(t('bv.rtRec'))}"><span class="hb-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 3 3.6M16 6h2.5a2.5 2.5 0 0 1-3 3.6"/><path d="M12 13v3.5M8.5 20h7M10 16.5h4l.5 3.5h-5z"/></svg></span></button></div>`
      + `<label id="bvRtTcL">${t('tc.h')}<button type="button" class="lvpick" id="bvRtTc"></button></label>${rtOnly ? '<div class="opts vopts rtonly"><span class="rtnow2" id="bvRtNow" hidden></span></div>' : ''}<div class="mxnote" id="bvRtNote" hidden>${esc(t('bv.rtNoTc'))}</div></div>`)
      + (Atlas3D[id] && Atlas3D[id].dailyHtml ? `<div class="opts mxp hbdy" id="bvPz" hidden>${Atlas3D[id].dailyHtml(lang)}</div>` : `<div class="opts mxp${pz3dOf(id) ? '' : ' mxoff'}" id="bvPz" hidden>${daily.map(([k, ic, lb]) => `<button type="button" class="mxb${pzDone(g.id, k) ? ' pzok' : ''}" data-pz="${k}"><i>${ic}</i>${esc(lb)}</button>`).join('')}<button type="button" class="mxb" data-pz="list"><i>▦</i>${esc(t('bv.pzList'))}</button></div>`)
      + (Atlas3D[id] && Atlas3D[id].lessonHtml ? `<div class="opts mxp hbdy" id="bvLs" hidden>${Atlas3D[id].lessonHtml(lang)}<select id="bvLsK" hidden><option value="list" selected></option></select><button type="button" id="bvLsList" hidden></button></div>` : `<div class="opts mxp${ls3dOf(id) || (Atlas3D[id] && Atlas3D[id].ext) ? '' : ' mxoff'}" id="bvLs" hidden><label${Atlas3D[id] && Atlas3D[id].ext ? ' style="display:none"' : ''}><select id="bvLsK"><option value="list" ${lsk === 'list' ? 'selected' : ''}>${esc(t('bv.ls'))}</option>${NO_OPEN3D[id] ? '' : `<option value="open" ${lsk === 'open' ? 'selected' : ''}>${esc(t('bv.lsOp'))}</option>`}</select></label><button type="button" class="mxb mxwide" id="bvLsList"><i>▦</i>${esc(t('bv.pzList'))}</button></div>`)
      + '<div class="ps-prog mxprog" id="bvMxProg" hidden></div>';   // (phones, 2026-11-16: how far the パズル / レッスン tab has gone, just above あそぶ · フル機能で遊ぶ — the sheet's own rows for them are gone)
  }
  const MXI = { puzzle: '<svg viewBox="0 0 24 24"><path d="M10 3h4v2.2a1.8 1.8 0 1 0 3.6 0V3H21v6h-2.2a1.8 1.8 0 1 0 0 3.6H21V21h-6v-2.2a1.8 1.8 0 1 0-3.6 0V21H3v-6h2.2a1.8 1.8 0 1 0 0-3.6H3V3h7z"/></svg>', lesson: '<svg viewBox="0 0 24 24"><path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 11.6V16c0 1.4 2.2 2.6 5 2.6s5-1.2 5-2.6v-4.4M21 9.5V15"/></svg>' };
  function mxProg(m) {
    const el = $('bvMxProg'), g = bvGame; if (!el || !g) return;
    const pz = m === 'puzzle', b = pz ? g.total.pz : m === 'lesson' ? g.total.ls : 0, r = P[g.id] || {}, a = Math.min(b, (pz ? r.pz : r.ls) || 0);
    el.hidden = !b || !matchMedia('(max-width: 819px)').matches; if (el.hidden) return;
    el.innerHTML = `<span class="ps-ic" style="--c:${g.color}">${MXI[m]}</span><span class="mxpt"><b>${esc(pz ? pzLbl(g) : t('pg.ls'))}</b><span class="bar" style="--c:${g.color}"><i style="width:${Math.min(100, a / b * 100)}%"></i></span></span><em>${a.toLocaleString()}/${b.toLocaleString()}</em>`;
  }
  const mx2d = (g, m) => '../' + g.href + (m === 'puzzle' ? '?mode=puzzle&sub=cont' : m === 'lesson' ? '?mode=lesson&sub=' + ($('bvLsK') ? $('bvLsK').value : 'list') : '');
  // the setting rows' names (種目 · 相手 · 時間 …) in one column as wide as the longest of them, the settings lined up on their right —
  // so a long word in another language does not push the rows out of line (2026-11-15)
  function lblAlign() {
    const mb = $('bvMBody'); if (!mb) return;
    mb.querySelectorAll('label').forEach(l => { const n = l.firstChild; if (n && n.nodeType === 3 && n.textContent.trim()) { const sp = document.createElement('span'); sp.className = 'lbt'; sp.textContent = n.textContent.trim(); l.replaceChild(sp, n); } });
    // (2026-11-18 ユーザー：どの言語でも右側のボックスの位置をそろえる) a row's first name — and also a name that starts a line of its own
    // after the row wrapped (ludo's 人数 under 種目) — takes the column's width; a second name inside a line (手番) stays as it is
    const all = [...mb.querySelectorAll('.lbt')];
    all.forEach(x => x.classList.remove('lbt1')); mb.querySelectorAll('label.ln1').forEach(l => l.classList.remove('ln1')); mb.style.removeProperty('--lbw');
    const rl = l => Math.round(l.getBoundingClientRect().left), rr = el => el.getBoundingClientRect();
    const firstOf = x => { const l = x.parentElement, row = l && l.parentElement; if (!row) return false;
      const f = [...row.children].find(c => !c.hidden); if (f === l) return true;
      if (!x.offsetParent) return false; const ltr = getComputedStyle(row).direction !== 'rtl';
      return ltr ? Math.abs(rl(l) - Math.round(rr(row).left)) < 3 : Math.abs(Math.round(rr(l).right) - Math.round(rr(row).right)) < 3; };
    const mark = () => { all.forEach(x => x.classList.remove('lbt1')); const L = all.filter(firstOf); L.forEach(x => x.classList.add('lbt1'));
      const w = Math.max(0, ...L.filter(x => x.offsetParent).map(x => Math.ceil(x.getBoundingClientRect().width))); if (w) mb.style.setProperty('--lbw', w + 'px'); return L; };
    // ludo's ハウスルール: beside the 種目 picker when there is one (2026-11-18 ユーザー)
    { const hb = $('bvHouse'), kr = mb.querySelector('.kindrow'), kl = kr && kr.querySelector(':scope > label'); if (hb && kl && hb.parentElement !== kr) { kl.after(hb); kr.classList.add('hashb'); } }
    let L = mark();
    // a picker that cannot show what it holds (Lv. · ✓ · its Atlamo · ▾, a clock's name …) beside a second setting — a long word in
    // another language, a narrow panel: the rest of that row goes to lines of its own, the names in the names' column (2026-11-18)
    const need = pk => { const cs = getComputedStyle(pk), gap = parseFloat(cs.columnGap) || 6, kids = [...pk.children].filter(c => c.offsetParent || c.tagName === 'I');
      return kids.reduce((n, c) => n + Math.max(c.scrollWidth, c.getBoundingClientRect().width), 0) + gap * Math.max(0, kids.length - 1) + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + 6; };
    let re = false;
    // (2026-12-09 ユーザー「相手と手番を一列に」) the second picker of a row (手番: 🦊 狐・先手 …) gives the first the room it does not need
    const share = (l2, on) => { const p2 = l2 && l2.querySelector(':scope > .lvpick'); if (!p2) return false;
      if (on) { l2.style.setProperty('flex', 'none', 'important'); p2.style.flex = 'none'; p2.style.width = Math.ceil(need(p2)) + 'px'; } else { l2.style.removeProperty('flex'); p2.style.flex = ''; p2.style.width = ''; } return true; };
    mb.querySelectorAll('.opts').forEach(o => { if (o.hidden || !o.offsetParent) return; o.classList.remove('wrap2', 'cmp1', 'cmp2'); [...o.children].forEach(c => share(c, false)); o.querySelectorAll('.lvpick[data-short]').forEach(pk => { delete pk.dataset.short; if (pk._paint) pk._paint(); }); });
    mb.querySelectorAll('.opts').forEach(o => { if (o.hidden || !o.offsetParent) return;
      const vis = [...o.children].filter(c => !c.hidden && c.offsetParent); if (vis.length < 2) return;
      const pk = [...vis[0].querySelectorAll('.lvpick')].find(x => x.offsetParent); if (!pk) return;
      // (two pickers side by side — 相手 · 手番: the row also counts as too tight when the second has dropped to a line of its own by itself)
      const two = vis.length === 2 && !!vis[1].querySelector(':scope > .lvpick'), broke = () => two && Math.abs(vis[1].getBoundingClientRect().top - vis[0].getBoundingClientRect().top) > 4;
      const tight = () => broke() || pk.getBoundingClientRect().width < Math.max(o.id === 'bvOpts' ? 110 : 64, need(pk));
      // (2026-12-07 ユーザー：先手・後手を相手の横に置いてカードを圧縮) before giving the second setting a line of its own, the level picker drops the level's name (Lv.N · ✓ · the boss — as on phones)
      // one step at a time until both fit on the line: the second picker shrinks to what it shows (the level keeps its name) →
      // the level drops its name → narrower padding and a size smaller → the level's boss figure goes — and only then two lines
      const steps = [() => {}, () => { if (pk._paint) { pk.dataset.short = '1'; pk._paint(); } }, () => o.classList.add('cmp1'), () => o.classList.add('cmp2')];
      for (const st of steps) { if (!tight()) break; st(); if (!tight()) break; if (two && share(vis[1], true) && tight()) share(vis[1], false); }
      if (tight()) { if (pk.dataset.short) { delete pk.dataset.short; pk._paint(); } o.classList.remove('cmp1', 'cmp2'); o.classList.add('wrap2'); re = true; } });
    if (re) L = mark();
    { const f = L.find(x => x.offsetParent), c = f && f.parentElement && [...f.parentElement.children].find(e => e !== f && e.tagName !== 'SELECT' && e.offsetParent);   // (where the settings start: a row without a name, such as carrom's 先手/後手, lines up there)
      if (c) mb.style.setProperty('--lbx', Math.round(Math.abs(c.getBoundingClientRect()[getComputedStyle(mb).direction === 'rtl' ? 'right' : 'left'] - f.parentElement.getBoundingClientRect()[getComputedStyle(mb).direction === 'rtl' ? 'right' : 'left'])) + 'px'); }
    // toggles whose words do not fit (German 80 Schnipser …): tighter, then a size smaller
    mb.querySelectorAll('.sidetg').forEach(tg => { tg.classList.remove('tg1', 'tg2'); if (!tg.offsetParent) return;
      const over = () => [...tg.children].some(b => b.scrollWidth > b.clientWidth + 1) || tg.scrollWidth > tg.clientWidth + 1;
      if (over()) { tg.classList.add('tg1'); if (over()) tg.classList.add('tg2'); } });
    // a name alone on its line: its choices run to the right edge as the others (人数 · 試合 …)
    L.forEach(x => { const l = x.parentElement, row = l.parentElement; if (!x.offsetParent || !row) return; const r = rr(l);
      const alone = ![...row.children].some(c => c !== l && !c.hidden && c.offsetParent && (() => { const q = rr(c); return q.bottom > r.top + 2 && q.top < r.bottom - 2; })());
      if (alone && l.querySelector(':scope > .sidetg')) l.classList.add('ln1'); });
    if (!mb._chg) { mb._chg = 1; mb.addEventListener('change', () => requestAnimationFrame(() => { if (mb.isConnected) lblAlign(); }), true); }   // (capture: the pickers' change events do not bubble)   // (another level / side: its words are longer or shorter — the 相手 · 手番 line fitted again)
    if (!mb._ro && window.ResizeObserver) {   // (the panel's width changes — a resized window, a web font arriving: laid out again)
      let lw = mb.clientWidth, q = 0; mb._ro = new ResizeObserver(() => { const cw = mb.clientWidth; if (cw === lw || q) return; lw = cw; q = requestAnimationFrame(() => { q = 0; lblAlign(); }); }); mb._ro.observe(mb);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (mb.isConnected) lblAlign(); });
    }
  }
  function mxLayout(m) {
    const g = bvGame; if (!g) return;
    ['bvRt', 'bvPz', 'bvLs'].forEach((k, i) => { if ($(k)) $(k).hidden = m !== ['rated', 'puzzle', 'lesson'][i]; });
    if (m === 'rated' && !olOn(Atlas3D[g.id]) && Atlas3D[g.id] && Atlas3D[g.id].online && Atlas3D[g.id].online.lazy) setTimeout(() => { if (bvGame === g && $('bvMode') && $('bvMode').dataset.v === 'rated') ol3Probe(g); }, 0);   // (its online files: only once the レート戦 tab is really open — not while the card measures its modes)
    if (m === 'rated' && olOn(Atlas3D[g.id]) && Atlas3D[g.id] && Atlas3D[g.id].online) { ol3Probe(g); if (ol3Soon(g.id)) ol3Paint(); }   // (a 3D-only game laid out as shogi's with online play — フチボウ 2026-11-17: the rules' probe, as the other online games)
    mxProg(m);
    lblAlign();
    const f = $('bvFull'), tb = $('bvTable'), cl = $('bv2d') || $('bvi').querySelector('.R .act > a.btn'), act = $('bvi').querySelector('.R .act'); if (!f || !tb) return;
    const set = (el, a, b) => { el.innerHTML = `<b>${a}</b>${b ? `<small>${b}</small>` : ''}`; };
    // every tab the same (2026-11-10): red あそぶ = here on the 3D table · brown フル機能で遊ぶ · white 2Dで遊ぶ
    const online = m === 'rated' && $('bvRtOpp') && ($('bvRtOpp').value === 'online' || !RTG[bvGame.id]);
    set(f, esc(f.classList.contains('ps3d') && !online ? placeT('play') : t('ps.go')) + ' ▶', esc(online && !(Atlas3D[g.id] && Atlas3D[g.id].online) ? t('bv.lsSub') : online ? t('bv.tableSub') : goSubOf(m) || t(m === 'puzzle' ? 'bv.pzContSub' : m === 'lesson' ? 'bv.lsSub3d' : 'bv.tableSub')));   // (the phone sheet: the place's name, 2026-11-18)   // (online on this 3D table — Online3D games: このまま3Dで, not フル機能の3D盤 — 2026-12-09 user 「レート戦も3Dで行う形だと思うのですが」)
    f.classList.toggle('psonl', online);
    const off = (m === 'puzzle' && !pz3dOf(g.id)) || (m === 'lesson' && !ls3dOf(g.id) && !(Atlas3D[g.id] && Atlas3D[g.id].lessonHtml)) || (online && !RTG[g.id] && !(Atlas3D[g.id] && Atlas3D[g.id].online));   // (only in the full game: one フル機能で遊ぶ — online on the table when the game has it)
    // (2026-12-05 ユーザー：下のボタンは 3D → 2D・フル の順で固定) a tab played only in the full game keeps あそぶ in its place, greyed out
    const only2d = off && !FULL_SKIN[g.id] && !!(cl || $('bv2d')), offF = off && (FULL_SKIN[g.id] || only2d), OL = only2d ? TWO_D_ONLY : FULL_ONLY;   // (no full version: a tab of the 2D page alone — チャトラジのパズル)
    f.classList.toggle('mxgone', offF); f.disabled = offF; if (offF) set(f, esc(f.classList.contains('ps3d') ? placeT('play') : t('ps.go')) + ' ▶', esc(OL[lang] || OL.en));
    set(tb, esc(t('bv.full')), esc(t('bv.fullSub2'))); tb.classList.add('mxfull'); tb.style.display = ''; tb.disabled = false;
    if (!FULL_SKIN[g.id]) tb.style.display = 'none';   // (a 3D-only game: あそぶ alone)
    { const ad = Atlas3D[g.id]; if (ad && ad.ext) set(f, esc(ad.extLabel ? ad.extLabel(m, lang, $('bvRtOpp') ? $('bvRtOpp').value : 'ai') : t('play')) + ' ▶', ''); }   // (麻雀 riichi, 2026-11-28: played on its own page — the button opens it there)
    if (act) act.classList.remove('act1');
    if (cl) cl.href = mx2d(g, m);
  }
  function mxBind(g, ad) {
    const EXT = !!(ad && ad.ext), id = g.id, M = () => $('bvMode') ? $('bvMode').dataset.v : 'ai';
    const ownPz = !!(ad && ad.dailyHtml), ownGo = k => { ad.pending = k || (ad.dailyNext ? ad.dailyNext() : null); startPlay('table'); };   // (ヒット＆ブロー's 今日の一問, 2026-11-16: played by the adapter itself, mode 'puzzle')
    const ownLs = !!(ad && ad.lessonHtml), lsGo = k => { ad.pending = { ls: k }; startPlay('table'); };   // (立体四目並べ's lessons, 2026-11-30: played by the adapter itself)
    if (ownLs && $('bvLs')) $('bvLs').addEventListener('click', e => { if (e.target.closest('[data-c4ls]')) { try { SFX.tap && SFX.tap(); } catch (x) {} ad.lessonSheet(lang, k => lsGo(k)); } });
    const extGo = (m, o) => ad.ext(m, Object.assign({ lv: $('bvLv') ? +$('bvLv').value : 0, size: $('bvSize') ? +$('bvSize').value : 0, opp: $('bvRtOpp') ? $('bvRtOpp').value : 'ai', lsk: $('bvLsK') ? $('bvLsK').value : 'list' }, o || {}));   // (麻雀 riichi: its own page, adapter.ext(tab, settings))
    $('bvFull').onclick = () => { const m = M(); if (ad && ad.ext) { extGo(m); return; } if (m === 'puzzle' && ownPz) ownGo(); else if (m === 'puzzle') startPuzzle(); else if (m === 'lesson' && ownLs) lsGo(ad.lessonNext ? ad.lessonNext() : null); else if (m === 'lesson') startLesson3D($('bvLsK').value); else if (m === 'rated' && $('bvRtOpp').value === 'online' && ad && ad.online) startPlay('table'); else if (m === 'rated' && ($('bvRtOpp').value === 'online' || !RTG[id])) startPlay('full'); else startPlay('table'); };   // あそぶ (here)   // (online on this 3D table: the game's own online, atlas/olboard.js)
    $('bvTable').onclick = () => { const m = M(); if (m === 'puzzle') startPlay('full', 'puzzle', 'cont'); else if (m === 'lesson') startPlay('full', 'lesson', $('bvLsK').value); else startPlay('full'); };   // フル機能で遊ぶ
    $('bvLsList').onclick = () => { try { SFX.tap && SFX.tap(); } catch (x) {} if (ad && ad.ext && !ad.lsList) { extGo('lesson'); return; } lessonSheet(g, $('bvLsK').value); };
    $('bvPz').onclick = e => { if (ownPz && ad.bookSheet && e.target.closest('[data-hbbook]')) { try { SFX.tap && SFX.tap(); } catch (x) {} ad.bookSheet(lang, k => ownGo(k)); return; } const d = e.target.closest('[data-daily]'); if (d) { try { SFX.tap && SFX.tap(); } catch (x) {} ownGo(d.dataset.daily); return; } const b = e.target.closest('[data-pz]'); if (b) { try { SFX.tap && SFX.tap(); } catch (x) {} const k = b.dataset.pz; if (k === 'list') puzzleSheet(g); else startPuzzle({ daily: k }); } };   // (on the 3D table, 2026-11-11)
    $('bvRtRec').onclick = () => { try { SFX.tap && SFX.tap(); } catch (x) {} openRec(g, 'all', ad && ad.ext ? 'rec' : 'rt');   /* (麻雀 riichi, 2026-11-28 ユーザー「戦績も3Dビューで見られるように」: the Atlas's own record sheet — card/riichi/ writes GameRecord 'riichi') */ };
    $('bvLsK').addEventListener('change', () => { pref[id + ':lsk'] = $('bvLsK').value; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} const cl = $('bv2d') || $('bvi').querySelector('.R .act > a.btn'); if (cl && M() === 'lesson') cl.href = mx2d(g, 'lesson'); });
    // レート戦's time control: a picker button + list sheet (the same UI as the level); its list follows 相手
    const bt = $('bvRtTc'), paint = () => { const opp = $('bvRtOpp').value, c = rtTc(id, opp); $('bvRtTcL').hidden = !c || !!(Atlas3D[id] && Atlas3D[id].mx); $('bvRtNote').hidden = !!c || opp === 'online' || !!(Atlas3D[id] && Atlas3D[id].mx) || !RTG[id]; /* (a rated game that opens the full game keeps that game's own clock — patolli: 30 s a move — so no "no clock" note) */ if (c) { bt.dataset.v = c.id; bt.innerHTML = `<span>${esc(tcName(c))}</span><i>▾</i>`; } };
    const rtNow = () => { const el = $('bvRtNow'); if (!el) return; const rec = $('bvRtRec'); if (rec) { if (rec.previousElementSibling !== el) { el.after(rec); rec.classList.add('rtrec'); } rec.hidden = !(RTG[id] || EXT) || M() !== 'rated'; }   /* (戦績 (the cup) sits right of the current rating, 2026-11-14) */ const ol = $('bvRtOpp').value === 'online'; const solo = !!el.closest('.rtonly'); el.hidden = !(RTG[id] || EXT) || M() !== 'rated' || (ol && olNowTxt(id) === null && !solo && !EXT); /* (beside 種目: the right half, rated games only) */ if (!el.hidden && EXT && ad.rtNow) { const x = ad.rtNow(ol ? 'online' : 'ai', lang); if (!x) { el.hidden = true; return; } el.innerHTML = `<small>${esc(x[0])}</small><b>${esc(x[1])}</b>`; return; } if (!el.hidden) { const tx = ol ? olNowTxt(id) || UNPL[lang] || UNPL.en : rtNowTxt(id, $('bvVar') ? $('bvVar').dataset.v || '' : rtRuleV(id)); el.classList.toggle('unpl', !/^R\s*\d/.test(tx));   /* (2026-12-07 ユーザー：「未プレイ」は「R 595」より幅をとり、種目の行が2段に崩れた → 文字を小さく) */ el.innerHTML = `<small>${esc(t('rec.rtNow'))}</small><b>${esc(tx)}</b>`; } };   // (online: the account's one online rating, as the full page last saw it — board/shogi/online.js cacheRt)
    rtNowHook = rtNow; rtNow();
    $('bvRtOpp').addEventListener('change', () => { rtNow(); pref[id + ':rtOpp'] = $('bvRtOpp').value; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} paint(); mxLayout(M()); });
    paint();
    bt.onclick = () => {
      const opp = $('bvRtOpp').value, L = rtList(id, opp), cur = bt.dataset.v; if (!L) return;
      const sh = document.createElement('div'); sh.className = 'lvsheet tcsheet'; sh.innerHTML = `<div class="lvs-in" role="listbox"><div class="lvs-h">${esc(t('tc.h'))}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div><div class="lvs-l">${L.map(c =>
        `<button type="button" role="option" data-v="${c.id}" class="${c.id === cur ? 'on' : ''}"><b>${c.id === 'none' ? '—' : '⏱'}</b><span class="nm">${esc(tcName(c))}</span><small>${esc(tcDesc(c))}</small></button>`).join('')}</div></div>`;
      document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
      const close = () => { if (sh.classList.contains('out')) return; sh.classList.add('out'); sh.classList.remove('on'); setTimeout(() => sh.remove(), 240); };
      sh.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { pref[id + ':rtTc:' + opp] = b.dataset.v; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} paint(); close(); return; } if (e.target === sh || e.target.closest('.lvs-x')) close(); };
    };
  }
  // a game played on its own page (ソリティア, 2026-11-16): on phones あそぶ opens a sheet of the page's own menus — each game type,
  // today's deal of it — that open the page straight there (puzzle/solitaire/app.js ?v= · ?daily=). Names: the page's own i18n (a sandbox).
  const MENU_SHEET = { solitaire: { list: ['klondike', 'spider', 'freecell', 'golf', 'tripeaks', 'pyramid'], i18n: '../puzzle/solitaire/i18n.js?v=31' } };
  let menuI18n = {};
  function menuSheet(g) {
    const M = MENU_SHEET[g.id], old = $('bvMS'); if (old) old.remove();
    if (!M || !matchMedia('(max-width: 819px)').matches) return;
    const a = $('bvi').querySelector('.R .act > a.btn.big'); if (!a) return;
    const ps = document.createElement('div'); ps.className = 'psheet'; ps.id = 'bvMS'; $('bv').appendChild(ps);
    const T = (k, d) => { const I = menuI18n[g.id] || {}; return (I[lang] && I[lang][k]) || (I.en && I.en[k]) || d || ''; };
    const draw = () => {
      ps.innerHTML = `<div class="ps-in bvi" role="dialog" aria-label="${esc(t('ps.h'))}"><div class="ps-main"><div class="ps-h">${esc(t('ps.h'))}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div>
        <div class="ps-sec"><div class="ps-t">${esc(gname(g))}</div><div class="msl">${M.list.map(v => `<div class="msi"><div class="mst"><b>${esc(T('v.' + v, v))}</b><small>${esc(T('vg.' + v))}</small></div><div class="msb"><a class="btn big2 pk" href="../${g.href}?v=${v}">${esc(t('ps.go'))} ▶</a><a class="btn ghost big2 pk" href="../${g.href}?daily=${v}">${esc(T('side.daily', '★'))}</a></div></div>`).join('')}</div></div></div></div>`;
    };
    draw();
    if (!menuI18n[g.id]) fetch(M.i18n).then(r => r.text()).then(x => { try { menuI18n[g.id] = new Function(x + '\n;return I18N;')(); } catch (e) { menuI18n[g.id] = {}; } if ($('bvMS') === ps) draw(); }).catch(() => {});
    a.addEventListener('click', e => { e.preventDefault(); ps.classList.add('on'); try { SFX.tap && SFX.tap(); } catch (x) {} });
    ps.addEventListener('click', e => { if (e.target === ps || e.target.closest('.lvs-x')) ps.classList.remove('on'); });
  }
  function playSheet(g, ad, r) {
    const old = $('bvPS'); if (old) old.remove();
    const ST = !!(ad && !FULL_SKIN[g.id] && $('bvStart') && $('bvMode'));   // (2026-11-16: 上海 · ペグ … — a game with its own modes on the card: the same あそぶ sheet, its スタート inside)
    // (2026-11-18 ユーザー：最初から情報たくさんのカードも あそぶ・ルール・実績 の形に揃える) every 3D game on phones: the 3D-only
    // ones too (ホッケー · キャロム … · a game with a plain スタート) — SB: the game's own スタート button plays (no full version)
    if (!ad || !matchMedia('(max-width: 819px)').matches) return;
    const SB = !FULL_SKIN[g.id] && !!$('bvStart');
    const act = $('bvi').querySelector('.R .act'); if (!act || !(SB || $('bvFull'))) return;
    // headIcons(true);   // (ヒストリア / 戦績 in the card: tried, back to the top left for now — 2026-11-10)
    const row = (k, ic, lb, a, b) => `<button type="button" class="ps-row" data-k="${k}"><span class="ps-ic" style="--c:${g.color}">${ic}</span><span class="ps-tx"><b>${esc(lb)}</b><small>${esc(t(k === 'puzzle' && window.AtlasPuzzles && AtlasPuzzles.has(g.id) && ad.table ? 'ps.here' : 'ps.full'))}</small></span>${b ? `<span class="ps-pg"><span class="bar" style="--c:${g.color}"><i style="width:${Math.min(100, a / b * 100)}%"></i></span><em>${Math.min(a, b).toLocaleString()}/${b.toLocaleString()}</em></span>` : ''}<i class="ps-cv"></i></button>`;
    const PZI = '<svg viewBox="0 0 24 24"><path d="M10 3h4v2.2a1.8 1.8 0 1 0 3.6 0V3H21v6h-2.2a1.8 1.8 0 1 0 0 3.6H21V21h-6v-2.2a1.8 1.8 0 1 0-3.6 0V21H3v-6h2.2a1.8 1.8 0 1 0 0-3.6H3V3h7z"/></svg>';
    const LSI = '<svg viewBox="0 0 24 24"><path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 11.6V16c0 1.4 2.2 2.6 5 2.6s5-1.2 5-2.6v-4.4M21 9.5V15"/></svg>';
    const ps = document.createElement('div'); ps.className = 'psheet'; ps.id = 'bvPS';
    ps.innerHTML = `<div class="ps-in bvi" role="dialog" aria-label="${esc(t('ps.h'))}"><div class="ps-main"><div class="ps-h">${esc(t('ps.h'))}<button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div>
      <div class="ps-sec"><div class="ps-body"></div><div class="ps-act"></div></div>
      ${$('bvMxProg') || SB || !FULL_SKIN[g.id] ? '' : g.total.pz ? row('puzzle', PZI, pzLbl(g), r.pz || 0, g.total.pz) : ''}${$('bvMxProg') || SB || !FULL_SKIN[g.id] ? '' : g.total.ls ? row('lesson', LSI, t('pg.ls'), r.ls || 0, g.total.ls) : ''}</div><div class="ps-subv" hidden></div></div>`;
    $('bv').appendChild(ps);
    const body = ps.querySelector('.ps-body'), pa = ps.querySelector('.ps-act');
    ['bvMode', 'bvMBody', 'bvSzRow'].forEach(i => { if ($(i)) body.appendChild($(i)); });
    if (SB) { pa.append($('bvStart')); $('bvStart').classList.add('pk', 'psone'); }
    else pa.append($('bvFull')); if ($('bvTable')) pa.append($('bvTable'));
    if (!SB && FULL_SKIN[g.id] && !$('bvMxProg') && $('bvTable')) {   // (games without the パズル / レッスン tabs, 2026-11-16: the same pair as shogi — gold あそぶ ▶ (this 3D table) · red フル機能で遊ぶ)
      const tb = $('bvTable'), f = $('bvFull'); pa.prepend(tb); tb.classList.add('psgo'); f.classList.add('psfull');
      tb.innerHTML = `<b>${esc(t('ps.go'))} ▶</b><small>${esc(t('bv.tableSub'))}</small>`; f.innerHTML = `<b>${esc(t('bv.full'))}</b><small>${esc(t('bv.fullSub2'))}</small>`;
    }
    const cls = $('bvi').querySelector('.R .act > a.btn');
    act.className = 'act act2';
    const go = document.createElement('button'); go.className = 'btn big'; go.id = 'bvGo'; go.textContent = t('ps.go') + ' ▶'; act.prepend(go);
    if (!cls) act.classList.add('psolo');   // (a 3D-only game, no 2D page — carrom, crokinole …: あそぶ across the whole row, 2026-11-16)
    // (2026-11-18 ユーザー：スマホのカードの大改修) 2Dで遊ぶ moves into the あそびかた sheet: on top the place's own button in the
    // pink (ちゃぶ台で遊ぶ …), under it 2D on the left and フル機能で遊ぶ in the coffee colour on the right. The card keeps ルール and
    // あそぶ, and the 実績 ring (the cup that floated over the 3D view) sits beside あそぶ.
    {
      act.classList.add('psolo', 'pach');
      const rc = $('bvRec'); if (rc) { rc.classList.add('inact'); rc.classList.remove('bvrecf'); rc.style.removeProperty('bottom'); act.append(rc); }
      const MXg = !!$('bvMxProg'), F = !!FULL_SKIN[g.id], here = SB ? $('bvStart') : !F || MXg ? $('bvFull') : $('bvTable'), full = SB || !F ? null : MXg ? $('bvTable') : $('bvFull');
      if (!F && !SB && $('bvTable')) $('bvTable').hidden = true;   // (a 3D-only game: no full version)
      if (here) { here.classList.add('ps3d'); here.classList.remove('psone'); if (!MXg && (!SB || !(ad.stagePanel || ad.freeBind))) here.innerHTML = `<b>${esc(placeT('play'))} ▶</b><small>${esc(t('bv.tableSub'))}</small>`; pa.append(here); }
      if (cls) { cls.id = 'bv2d'; cls.classList.add('ps2d'); if (!cls.querySelector('b')) cls.innerHTML = `<b>${cls.innerHTML}</b>`; pa.append(cls); }
      if (full) { full.classList.add('psfx'); pa.append(full); } else if (cls) cls.classList.add('psw');
      pa.classList.add('ps3row');
    }
    // パズル / レッスン (2026-11-11): the sheet keeps its size and turns into that part's page (← back), with the PC card's three buttons:
    // red あそぶ (here on the 3D table) · brown フル機能で遊ぶ · white 2Dで遊ぶ
    const inn = ps.querySelector('.ps-in'), main = ps.querySelector('.ps-main'), sv = ps.querySelector('.ps-subv');
    const pz3d = !!(window.AtlasPuzzles && AtlasPuzzles.has(g.id) && ad.table), ls3d = !!(window.AtlasLessons && AtlasLessons.has && AtlasLessons.has(g.id) && ad.table);
    let subK = null, lsk = pref[g.id + ':lsk'] === 'open' && !NO_OPEN3D[g.id] ? 'open' : 'list';
    const subHtml = k => {
      const pz = k === 'puzzle', a = pz ? r.pz || 0 : r.ls || 0, b = pz ? g.total.pz : g.total.ls, here = pz ? pz3d : ls3d;
      const daily = g.id === 'shogi' ? [['d1', '★', t('bv.pz.d1')], ['d2', '☆', t('bv.pz.d2')]] : g.id === 'gomoku' ? [] : [['d1', '★', t('bv.pz.dc')]];
      const ch = pz ? `<div class="ps-ch pz">${daily.map(([x, ic, lb]) => `<button type="button" class="mxb${pzDone(g.id, x) ? ' pzok' : ''}" data-pz="${x}"><i>${ic}</i>${esc(lb)}</button>`).join('')}<button type="button" class="mxb" data-pz="list"><i>▦</i>${esc(t('bv.pzList'))}</button></div>`
        : `<div class="ps-ch ls"><div class="mtab3 ps-lsk">${[['list', t('bv.ls')], ...(NO_OPEN3D[g.id] ? [] : [['open', t('bv.lsOp')]])].map(([x, lb]) => `<button type="button" data-lk="${x}" class="${x === lsk ? 'on' : ''}">${esc(lb)}</button>`).join('')}</div><button type="button" class="mxb" data-ll="1"><i>▦</i>${esc(t('bv.list'))}</button></div>`;
      return `<div class="ps-h"><button type="button" class="ps-back" aria-label="${esc(t('bv.back'))}"><i class="ps-cv"></i><span>${esc(t('bv.back'))}</span></button><span class="ps-ttl">${esc(pz ? pzLbl(g) : t('pg.ls'))}</span><button type="button" class="lvs-x" aria-label="${esc(t('bv.close'))}">✕</button></div>
        <div class="ps-sec ps-sx"><div class="ps-prog"><span class="ps-ic" style="--c:${g.color}">${pz ? PZI : LSI}</span><span class="bar" style="--c:${g.color}"><i style="width:${Math.min(100, a / b * 100)}%"></i></span><em>${Math.min(a, b).toLocaleString()}/${b.toLocaleString()}</em></div>${ch}
        <div class="ps-act ps-act3">${here ? `<button type="button" class="btn big pk ps-go"><b>${esc(t('ps.go'))} ▶</b><small>${esc(t(pz ? 'bv.pzContSub' : 'bv.lsSub3d'))}</small></button>` : ''}<a class="btn ghost big2 pk ps-2d" href="${'../' + g.href + (pz ? '?mode=puzzle&sub=cont' : '?mode=lesson&sub=' + lsk)}"><b>${esc(t('bv.classic'))}</b><small>${esc(t('bv.classicSub'))}</small></a><button type="button" class="btn big2 pk ps-full"><b>${esc(t('bv.full'))}</b><small>${esc(t('bv.fullSub'))}</small></button></div></div>`;
    };
    const openSub = k => { subK = k; inn.style.height = inn.offsetHeight + 'px'; inn.classList.add('sub'); sv.innerHTML = subHtml(k); main.hidden = true; sv.hidden = false; sv.classList.remove('bk'); void sv.offsetWidth; sv.classList.add('in'); inn.scrollTop = 0; };
    const backSub = () => { subK = null; sv.hidden = true; sv.classList.remove('in'); main.hidden = false; inn.classList.remove('sub'); inn.style.height = ''; main.classList.remove('in'); void main.offsetWidth; main.classList.add('in'); if (window.__bvModeRz) window.__bvModeRz(); };   // (the settings area was measured while hidden: measure again)
    const close = () => { ps.classList.remove('on'); if (subK) setTimeout(() => { if (!ps.classList.contains('on')) { backSub(); main.classList.remove('in'); } }, 280); };
    go.onclick = () => { ps.classList.add('on'); if (window.__bvModeRz) window.__bvModeRz(); try { SFX.tap && SFX.tap(); } catch (e) {} };
    ps.onclick = e => {
      const tap = () => { try { SFX.tap && SFX.tap(); } catch (x) {} };
      if (e.target === ps || e.target.closest('.lvs-x')) return close();
      const b = e.target.closest('.ps-row'); if (b) { tap(); openSub(b.dataset.k); return; }
      if (!subK) return;
      if (e.target.closest('.ps-back')) { tap(); backSub(); return; }
      const pzb = e.target.closest('[data-pz]'); if (pzb) { tap(); const k = pzb.dataset.pz; if (!pz3d) startPlay('full', 'puzzle', k); else if (k === 'list') puzzleSheet(g); else startPuzzle({ daily: k }); return; }
      const lk = e.target.closest('[data-lk]'); if (lk) { tap(); lsk = lk.dataset.lk; pref[g.id + ':lsk'] = lsk; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} sv.querySelectorAll('[data-lk]').forEach(x => x.classList.toggle('on', x === lk)); sv.querySelector('.ps-2d').href = '../' + g.href + '?mode=lesson&sub=' + lsk; return; }
      if (e.target.closest('[data-ll]')) { tap(); lessonSheet(g, lsk); return; }
      if (e.target.closest('.ps-go')) { tap(); if (subK === 'puzzle') startPuzzle(); else { ps.classList.remove('on'); startLesson3D(lsk); } return; }
      if (e.target.closest('.ps-full')) { tap(); if (subK === 'puzzle') startPlay('full', 'puzzle', 'cont'); else startPlay('full', 'lesson', lsk); }
    };
    if (window.__bvModeRz) setTimeout(window.__bvModeRz, 0);
  }
  const FULL_SKIN = { liarsdice: true, uttt: true, breakthrough: true, ludo: true, reversi: true, shogi: true, chess: true, backgammon: true, gomoku: true, go: true, morris: true, connect4: true, checkers: true, mancala: true, dots: true, xiangqi: true, janggi: true, hex: true, tafl: true, ur: true, senet: true, fanorona: true, ugolki: true, agon: true, alquerque: true, konane: true, amazons: true, latrunculi: true, foxgeese: true, patolli: true };
  let lastKind;
  function startPlay(kind, over, sub) {   // over: 'puzzle' | 'lesson' — the 「あそぶ」 sheet opens the full game straight at its puzzles / lessons; sub: which part (the card's tabs, mxBind)
    if (renderPlace.close) renderPlace.close();
    if ($('bvPS')) $('bvPS').classList.remove('on');
    const g = bvGame, ad = Atlas3D[g.id];
    const RS = resumeNext && resumeNext.id === g.id ? resumeNext : null; resumeNext = null;   // 続きから: the saved game, its own settings
    if (RS) kind = 'table';
    if (FULL_SKIN[g.id] && !(kind === 'table' && ad.table)) {
      let lv = $('bvLv') ? +$('bvLv').value : 0, mode = over || ($('bvMode') ? $('bvMode').dataset.v : 'ai'), tc = '';
      const side = $('bvSide') ? +$('bvSide').value : 1, size = $('bvSize') ? +$('bvSize').value : 0;
      if (mode === 'ai' && $('bvLv') && lv === 0) { mode = 'pvp'; lv = pref[g.id + ':lv'] || 1; }   // (相手: 二人で対戦)
      if (mode === 'rated' && $('bvRtOpp')) { const opp = $('bvRtOpp').value, c = rtTc(g.id, opp); if (opp === 'online') mode = 'online'; if (c) tc = c.id; }
      if (!over) pref[g.id + ':mode'] = mode === 'online' ? 'rated' : mode; pref[g.id + ':lv'] = lv; pref[g.id + ':side'] = side; if (size) pref[g.id + ':size'] = size; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {}
      if (window.AtlasLoading) AtlasLoading.show(lang);   // straight to the loading screen (no camera move behind it)
      const vq = bvVarEl(g) && bvVarEl(g).dataset.v && (mode === 'ai' || mode === 'pvp' || mode === 'rated' || mode === 'online') ? '&variant=' + encodeURIComponent(bvVarEl(g).dataset.v) : '';   // (種目: the full game's dialog opens with it chosen)
      setTimeout(() => { goFull('../' + g.href + '?skin=atlas' + vq + (mode !== 'ai' ? '&mode=' + mode + (sub ? '&sub=' + sub : '') + (tc ? '&tc=' + tc : '') + (mode === 'pvp' && ad.sideOpts ? '&side=' + side : '') : (lv ? '&lv=' + lv : '') + '&side=' + side + (size ? '&size=' + size : ''))); }, 420);
      return;
    }
    if (pend3d) { if (RS) resumeNext = RS; pend3d.then(() => startPlay(kind)); return; }   // the board isn't on the table yet
    const olM = olMatch; olMatch = null;   // (a matched online game: atlas/online3d.js)
    if (!olM && ad.online && (olOn(ad) || ad.online.lazy) && $('bvMode') && $('bvMode').dataset.v === 'rated' && $('bvRtOpp') && $('bvRtOpp').value === 'online') { openOnline3D(g); return; }   // (レート戦 · オンライン: the lobby first)
    let level = $('bvLv') ? +$('bvLv').value : 0, pmode = olM ? 'online' : $('bvMode') ? $('bvMode').dataset.v : 'ai';
    if (pmode === 'ai' && level === 0) { pmode = 'pvp'; level = pref[g.id + ':lv'] || 1; }   // (shogi / chess: 相手 二人で対戦)
    if (RS) { pmode = RS.mode || 'ai'; level = RS.level || 1; }
    let rtR = null;
    if (pmode === 'rated') {   // レート戦 on the table: the opponent from the player's rating (the full game's ladder and record)
      if (!RTG[g.id]) pmode = 'ai';
      else {
        if (!window.Placement) { barWait(needPlacement(), g).then(() => startPlay(kind)); return; }
        const rv = bvVarEl(g) && kind === 'table' ? bvVarEl(g).dataset.v || '' : rtRuleV(g.id), S = rtLoadG(g.id, rv);   // (rv: the 種目 played — kept in the game's history; one rating for all, 2026-12-10)
        if (Placement.gate(S, x => rtSaveG(g.id, x, rv), () => startPlay(kind))) return;   // (a player with games, before placement existed: asked once)
        const pk = rtPickG(g.id, S); rtR = { id: 'p3' + Date.now().toString(36), lv: pk.lv, or: pk.or, r: S.r, v: rv || undefined }; level = pk.lv + RTG[g.id].off;
      }
    }
    const OLB = olM && olM.board ? olM : null;   // (a board game online: the full game's record — atlas/olboard.js)
    let side = RS ? RS.side || 1 : OLB ? OLB.side : rtR && RTG[g.id].randSide ? (Math.random() < .5 ? 1 : 2) : $('bvSide') ? +$('bvSide').value : 1, size = RS ? RS.size || 0 : OLB ? (olbSz(g.id, OLB.v) != null ? olbSz(g.id, OLB.v) : ad.size0 || 0) : rtR && ad.rtKinds && $('bvSize') ? +$('bvSize').value || 0 : rtR && (RTG[g.id].size || RTG[g.id].own && !ad.rule && ad.size0 != null) ? RTG[g.id].size || ad.size0 : $('bvSize') ? +$('bvSize').value : 0;   // (the rated games added 2026-11-16: the standard 種目, ad.size0)   // (go's rated games: 9×9, as the full game; tafl: the side at random)
    if (rtR) rtR.side = side;
    if (!olM && !RS) { if (!rtR) pref[g.id + ':lv'] = level; if (!(rtR && RTG[g.id].randSide)) pref[g.id + ':side'] = side; pref[g.id + ':mode'] = pmode; if (size) pref[g.id + ':size'] = size; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {} }
    lastKind = kind;
    const tc = tcOf(ad, RS ? RS.tc : $('bvTc') ? $('bvTc').dataset.v : pref[g.id + ':tc']), tcT = new URLSearchParams(location.search).get('tcTest');
    const clock = olM ? null : tcT ? { id: 'test', byo: +tcT } : rtR ? RTG[g.id].tc : tc;   // (online: the shot's clock is the record's, in the adapter's HUD)   // (tests: ?tcTest=5 → 5 s per move; rated: the full game's rated clock)
    if ($('bvTc') && !RS) { pref[g.id + ':tc'] = $('bvTc').dataset.v; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {} }
    $('bv').classList.add('playing'); $('endc').classList.remove('on');
    LAND.game(ad.land || ''); fitStage();
    let sess = null, tbOn = false;
    rtCur = rtR ? { gid: g.id, R: rtR } : null;
    // AI games: the level's boss and a watching creature talk now and then (atlas/npc/npc.js); beating the boss gives its SR avatar
    if (npcT) npcT.kill();
    npcT = pmode === 'ai' && !ad.solo && window.AtlasNPC && AtlasNPC.portal ? AtlasNPC.portal({ game: g.id, level }) : null;
  // phones: a HUD message too long for its slot moves to a popup just above the HUD (the slot is left empty) — 2026-11-07
  let hudPopT = 0, hudPopTxt = '';
  // the game's own bar along the top (the players / whose turn): the board is framed below it as well (2026-11-09: boards sat low)
  let hudTopV = 0;
  const hudTop = window.__hudTop = function () { const h = $('hud'); if (!h || !h.childElementCount) return 0; const r = h.getBoundingClientRect(); return r.height && r.bottom < innerHeight * .3 ? Math.round(r.bottom + 6) : 0; };
  function hudFit() {
    { const hd0 = $('hud'); if (hd0) { hd0.style.zoom = ''; hd0.style.removeProperty('max-width'); const A = hd0.clientWidth, Wn = hd0.scrollWidth; if (matchMedia('(max-width: 560px)').matches && !$('bv').classList.contains('land') && A && Wn > A + 2) { const z = Math.max(.72, A / Wn); hd0.style.zoom = z.toFixed(3); hd0.style.setProperty('max-width', Math.floor(A / z) + 'px', 'important'); } } }   // (phones: the HUD at the top left, beside やめる — a long one is scaled down to fit)
    if ($('bv').classList.contains('playing') && hudTop() !== hudTopV) { hudTopV = hudTop(); fitStage(); }
    const hm = $('hud') && $('hud').querySelector('.hm, .hmsg'), old = document.getElementById('hudPop');
    const txt = hm ? hm.textContent.trim() : '';
    const hd = $('hud'); if (!hm || !txt || !matchMedia('(max-width: 600px)').matches || (hm.scrollWidth <= hm.clientWidth + 2 && hd.scrollWidth <= hd.clientWidth + 2)) { if (old && txt !== hudPopTxt) { old.remove(); hudPopTxt = ''; } return; }
    hm.textContent = '';
    if (old && txt === hudPopTxt) return;
    if (old) old.remove();
    const el = document.createElement('div'); el.id = 'hudPop'; el.className = 'hudpop'; el.textContent = txt; el.setAttribute('role', 'status');
    const r = $('hud').getBoundingClientRect(); if (r.top < innerHeight * .3) { el.style.top = Math.round(r.bottom + 8) + 'px'; el.style.bottom = 'auto'; } else el.style.bottom = Math.round(innerHeight - r.top + 10) + 'px';   // (below a HUD at the top)
    el.onclick = () => el.remove(); document.body.appendChild(el); hudPopTxt = txt;
    clearTimeout(hudPopT); hudPopT = setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); if (hudPopTxt === txt) hudPopTxt = ''; }, 300); }, Math.max(3500, txt.length * 120));
  }

    const variant = RS ? RS.variant || '' : bvVarEl(g) ? bvVarEl(g).dataset.v || '' : '';   // (rated games too — the variant is kept in the game; the rating is one for every 種目, 2026-12-10)
    // (2026-12-10 ユーザー「レート戦中はプロフのところにRいくつ、みたいな表示を（小さめで良い）」) the rated game's ratings, small, in the
    // HUD's two player chips: the player's own and the AI's (hSide: which chip is the player's — learned from the first ctx.onTurn; the R goes right after the name, before the chip's <b>)
    let hSide = null;
    const hudRt = () => {
      if (!rtR || hSide == null || session && session !== sess && sess) return;
      const hs = $('hud').querySelectorAll('.hs'); if (hs.length !== 2) return;
      hs.forEach((e, i) => { let m = e.querySelector('.hrt'); if (!m) { m = document.createElement('small'); m.className = 'hrt'; const b = e.querySelector(':scope > b'); b ? e.insertBefore(m, b) : e.appendChild(m); } m.textContent = 'R' + (i === hSide ? (rtR.done ? rtR.done.now : rtR.r) : rtR.or); });
    };
    // the game's own picker may change the length / rule before the first move (2026-12-11 ユーザー「フリックリンクスではオプションでアイテムの有無や
    // ホール数を選べるように…マップを選べる3Dおはじき系ゲームで同様の仕様を」: the board picker's オプション tab, atlas/games/boardpick.js):
    // the game says what it now plays; the record, the save, the remembered choice and the card (もう一度 reads it) follow
    const setSize = (z, rv) => { z = +z; if (!z || session !== sess || olM || rtR || RS) return; size = z; if (svCur && svCur.sess === sess) svCur.opts.size = z;
      cardSize(g.id, z, rv); if (rv && ad.rule) pref[g.id + ':rule'] = rv; pref[g.id + ':size'] = z; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {} };   // (the card first: a new rule's own handler saves its default length)
    const CTX = { el: $('gl'), Table3D, lang, t, level, side, size, copts: coOf(g.id, ad), variant, mode: pmode, online: olM, resume: RS ? RS.snap : null, bar: true, setSize, hud: h => { $('hud').innerHTML = h; hudRt(); hudFit(); if (tbOn && session === sess) TB.sync(); if (svCur && svCur.sess === sess) svAutoSoon(); },   // (the bar's buttons follow every state change at once)
      onTurn: (s, info) => { if (rtR && info && s >= 0 && s < 2 && hSide == null) { hSide = info.human ? s : 1 - s; hudRt(); } if (tbOn && session === sess) TB.turn(s, info); if (npcT && session === sess && info) npcT.turn(info.ply); if (svCur && svCur.sess === sess) svAutoSoon(); },
      onEnd: res => {
        if (session === sess) TB.end();
        if (svCur && svCur.sess === sess && !svCur.ended) { svCur.ended = true; svAutoClear(g.id); const o = GameSave.get(SVK(g.id)); if (o && o.sid === svCur.sid) { GameSave.clear(SVK(g.id)); svMark(document); } }   // (the saved game came to its end: its save goes)
        const rtX = rtR && rtCur && rtCur.R === rtR ? rtSettleG(g.id, rtR, res.draw ? .5 : res.win ? 1 : 0, String(res.score || '').replace(/<[^>]*>/g, '').slice(0, 40)) : null;
        if (res.online) { A_.recordPlay(W, g.id, Object.assign({}, res, { solo: true }));   /* (a win over a person is not a win over the AI: kept with the solo wins — shared/atlas.js recordPlay) */ recPush(g.id, { mode: 'online', res: res.draw ? 'd' : res.win ? 'w' : 'l', side: res.side ? 1 : 0, opp: res.opp || '?', key: 'ol', why: String(res.why || res.score || '').slice(0, 60), via: '3d' }); }   // (online, atlas/online3d.js)
        else if (!res.pvp) { A_.recordPlay(W, g.id, res); recPush(g.id, { mode: pmode === 'rated' ? 'rated' : 'ai', res: res.draw ? 'd' : res.win ? 'w' : 'l', side: side % 2 === 0 ? 1 : 0, opp: res.solo ? res.opp : 'AI Lv.' + (res.level || level) + (variant && ad.variants ? ' · ' + ad.variants.name(variant, lang) : ''), key: res.solo ? res.key : (pmode === 'rated' ? 'rt:' : 'ai:') + (res.level || level) + (variant ? ':' + variant : ''), ...(ad.variants ? { v: variant || 'hon', vn: ad.variants.name(variant, lang) } : {}), why: res.solo ? res.why : String(res.score || '').replace(/<[^>]*>/g, '').slice(0, 60), via: '3d' }); }
        if (res.grant && res.grant.length) { W = A_.load(); res.grant.forEach(id => { if (!W.owned.includes(id)) W.owned.push(id); }); A_.save(W); }   // (a solo game's goals: Atlamo — peg solitaire, 2026-11-14)
        refresh();   // two players on one device: no win / loss for the player's record
        if (ad.shortSize && ad.shortSize(size)) res.short = true;   // (2026-12-07 ユーザー：1R制など短すぎるモードではアトラモがもらえない — the adapter's shortSize(size))
        if (npcT && session === sess && !res.pvp) { npcT.end(res); W = A_.load(); refresh(); }   // (a boss beaten: its N / R / SR was added to the saved wallet)
        setTimeout(() => {
          if (session !== sess) return;
          TB.hide();
          const head = res.solo ? (res.win ? '🎉 ' : '') + res.title : res.pvp ? (res.draw ? t('res.draw') : '🎉 ' + (res.winnerText || res.score || '')) : (res.win ? '🎉 ' : '') + t(res.draw ? 'res.draw' : res.win ? 'res.win' : 'res.lose');
          $('endc').innerHTML = `<h3>${esc(head)}</h3>${res.online && olM && olM.av ? `<div class="eopp"><span class="eav">${olM.av(olM.me, 40)}</span><em>VS</em><span class="eav">${olM.av(1 - olM.me, 40)}</span><b>${esc(olM.names[1 - olM.me] || '')}</b></div>` : ''}${res.score && !(res.pvp && !res.winnerText && !res.draw) ? `<div class="sc">${esc(res.score)}</div>` : ''}${res.best ? `<div class="gnote gbest">${esc(res.best).replace(/\n/g, '<br>')}</div>` : ''}${res.goal ? `<div class="gnote ggoal">${esc(res.goal).replace(/\n/g, '<br>')}</div>` : ''}${res.online && res.why ? `<div class="gnote">${esc(res.why)}</div>` : ''}${res.pvp || res.solo || res.online ? '' : `<div class="gnote">Lv.${res.level}</div>`}${res.online && res.rated ? '<div class="rtres" id="olRt"><b>…</b></div>' : ''}${rtX ? `<div class="rtres"><b>R ${rtX.old} → ${rtX.now}</b><i class="${rtX.d >= 0 ? 'up' : 'dn'}">${rtX.d >= 0 ? '+' : '−'}${Math.abs(rtX.d)}</i></div>` : ''}
            <div class="eacts${res.next ? ' e3' : ''}" style="display:flex;gap:10px;flex-wrap:nowrap;justify-content:center"><button class="btn ghost" id="eBack">${t('bv.quit')}</button><button class="btn${res.again && res.again.cls ? ' ' + res.again.cls : ''}" id="eAgain">${res.again ? esc(res.again.label) : t('bv.again')}</button>${res.next ? `<button class="btn" id="eNext">${esc(res.next.label)} ▶</button>` : ''}</div>${window.AtlasShare ? `<div class="eshr">${AtlasShare.btn()}</div>` : ''}`;
          $('endc').classList.add('on'); if (res.win || (res.pvp && !res.draw)) confetti(120);
          if (res.online && res.rated && res.rt) res.rt.then(x => { const el = $('olRt'); if (!el || session !== sess) return; if (x && x.rated && typeof x.now === 'number') { const d = x.now - x.old; el.innerHTML = `<b>R ${x.old} → ${x.now}</b><i class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : '−'}${Math.abs(d)}</i>`; } else el.innerHTML = `<small>${esc(window.OnlineSec ? OnlineSec.msg(x && x.note || 'void') : '')}</small>`; }).catch(() => {});   // (the settlement: shared/onlinesec.js — both reports, then the rating)
          try { SFX[res.draw ? 'draw' : res.win || res.pvp ? 'win' : res.solo ? 'draw' : 'lose'](); } catch (e) {}   // (respects the sound setting)
          const restart = pre => { stopSession(); Table3D.show(g.id); if (pre) pre(); setTimeout(() => startPlay(lastKind), 50); };
          if (res.online) res.again = { label: Online3D.tr(lang, 'toLobby'), go: () => { stopSession(); openBoard(g.id); setTimeout(() => openOnline3D(g), 450); } };   // (online: ロビーに戻る)
          if (res.online) $('eAgain').textContent = res.again.label;
          $('eAgain').onclick = () => { if (res.again) res.again.go(restart); else restart(); };   // (res.again: the adapter's own second button — 上海's stages: マップへ opens the star map, which restarts with the stage picked there)
          if (res.next && $('eNext')) $('eNext').onclick = () => { stopSession(); Table3D.show(g.id); res.next.go(); setTimeout(() => startPlay(lastKind), 50); };   // (上海's stages: 次のステージ)
          $('eBack').onclick = () => openBoard(g.id);
          { const sb = $('endc').querySelector('.shbtn'); if (sb) sb.onclick = () => {   // 結果のシェア: the card's line under the result — the opponent, then the score
            const plain = v => String(v || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(), nm = !res.solo && !res.pvp && !res.online && ad.levelInfo ? lvNm(lvInfo(ad, g.id, res.level || level, lang), res.level || level, lang, ad.levels) : '';
            const opp = res.online ? (res.opp ? 'vs ' + res.opp : '') : res.pvp || res.solo ? '' : 'AI Lv.' + (res.level || level) + (nm ? ' ' + nm : '');
            AtlasShare.open({ color: g.color, pic: artSrc(g), game: gname(g), head: head.replace(/^🎉\s*/, '') + (res.win || (res.pvp && !res.draw) ? ' 🎉' : ''),
              sub: [opp, plain(res.score)].filter(Boolean).join(' · ').slice(0, 60), tag: res.online ? t('bv.online') : res.pvp ? t('bv.m.pvp') : res.solo ? '' : pmode === 'rated' ? t('bv.m.rated') : t('bv.m.vs'), path: '#games/' + g.id }); }; }
          welcome();
        }, 900);
      } };
    if (OLB) { const end0 = CTX.onEnd; CTX.onEnd = res => { if (res && res._olb) end0(res); else olbBoardEnd(res); }; olbEnd = end0; }   // (online: the end comes from the record)
    svCur = null;
    session = sess = ad.start(CTX);
    if (OLB) olbWire(g, sess, OLB);
    if (window.GameSave && sess && typeof sess.snap === 'function' && !olM && !rtR && !SV_NO[pmode] && !ad.noSave) svCur = { id: g.id, sid: RS ? RS.sid : GameSave.sid(), sess, ended: false, opts: { mode: pmode, level, side, size, variant, tc: tc ? tc.id : '' } };
    TB.on(sess, clock, pmode === 'pvp' ? -1 : sess.human != null ? sess.human : side === 2 ? 1 : 0); tbOn = true;   // the human's HUD pill (left when playing first, unless the adapter says)
    if (RS && RS.clk) TB.setClk(RS.clk);   // (続きから: the clocks as they were saved)
    LAND.sync();
    Table3D.play(true, ad.ortho ? { ortho: true } : undefined);   // after start(): the adapter puts its own board on the table (ad.ortho: straight down, no perspective — ヒット＆ブロー)
  }
  let npcT = null;
  /* ---------- a board game online on the table (atlas/olboard.js): the record decides the end (a mate on the board, a resignation,
     time, an abandonment), the bar's clocks are the record's, 投了 writes the resignation; 待った / ヒント are off. A move the record
     refused (the clock fell, a race) starts the table again from the record. ---------- */
  let olbCur = null, olbEnd = null, olbBoard = null;
  function olbBoardEnd(res) { olbBoard = res || {}; const m = olbCur; if (m && m.over) m.over(olbBoard.draw ? 0 : olbBoard.win ? m.me + 1 : 2 - m.me, olbBoard.olWhy); if (m) olbCheck(m); }   // (fam B — shogi, chess, reversi, gomoku: the table's board ends the record (markOver))   // (the board says it is over: the record says so with the last move)
  function olbWire(g, sess, m) {
    olbCur = m; olbBoard = null;
    sess.noUndo = true; sess.noHint = true; sess.canUndo = () => false; sess.canHint = () => false; sess.offerDraw = null;
    sess.resign = () => m.resign(); sess.canResign = () => m.toMove() >= 0;
    sess.timeout = () => {};
    sess.olClock = () => { const ms = m.clocks(), s = m.toMove(); return sess.olFlip ? { ms: [ms[1], ms[0]], side: s < 0 ? s : 1 - s } : { ms, side: s }; };   // (olFlip: the table puts the player left whichever side of the record — ur, senet, patolli)
    m.onResync = () => { if (olbCur !== m || session !== sess) return; toast(Online3D.tr(lang, 'moveFail')); stopSession(true); olMatch = m; setTimeout(() => startPlay('table'), 300); };
    m.on(() => { if (olbCur === m) olbCheck(m); });
    olbCheck(m);
  }
  function olbCheck(m) {
    const g = m.g; if (!g || g.status === 'play' || !olbEnd) return;
    const R = m.result(); if (!R) return;
    if (g.status === 'over' && !olbBoard && !m.bWait) { m.bWait = setTimeout(() => { if (olbCur !== m) return; olbBoard = olbBoard || {}; olbCheck(m); }, 3500); return; }   // (ended on the board: the table's own result text (go: the count) comes a moment later)
    if (g.status === 'over' && !olbBoard) return;
    const f = olbEnd; olbEnd = null;
    const why = R.why, k = why === 'resign' ? (R.mine ? 'youResigned' : 'oppResigned') : why === 'timeout' ? (R.mine ? 'youTimeout' : 'oppTimeout') : why === 'abandon' ? (R.mine ? 'youAbandon' : 'oppAbandon') : why === 'idle' ? (R.s === 0 ? 'youIdle' : 'oppIdle') : why === 'bad' ? 'illegal' : '';   // (idle: ludo's three penalties in a row)
    const b = olbBoard || {}, rt = m.finish();
    if (g.status !== 'over' && session && session.stopInput) try { session.stopInput(); } catch (e) {}   // (ended on the board: the table has shown it already)
    TB.end();
    setTimeout(() => f({ _olb: true, online: true, win: R.s === 1, draw: R.s === .5, level: 0, score: b.score || '', why: k ? Online3D.tr(lang, k) : '', rt, rated: m.rated, opp: m.names[1 - m.me], side: m.me }), olbBoard ? 300 : 600);
  }
  function stopSession(keepOl) { if (svCur) svAutoClear(svCur.id); svCur = null; if (olbCur && !keepOl) { const m = olbCur; olbCur = null; olbEnd = null; m.stop(); } if (rtCur && !rtCur.R.done) { const c = rtCur; rtCur = null; rtSettleG(c.gid, c.R, 0, 'abandon'); } rtCur = null; if (npcT) { npcT.kill(); npcT = null; } TB.off(); if (session) { session.stop(); session = null; } LAND.game(''); $('hud').innerHTML = ''; $('bv').classList.remove('rules'); }

  /* ---------- table play: time controls, clocks and the action bar (待った · 投了 · ヒント), one implementation for every game ----------
     Adapter session API (atlas/games/*.js): undo() canUndo() · hint() → Promise canHint() · resign() canResign() · timeout(side).
     The adapter calls ctx.onTurn(side, { human, ply }) whenever the side to move changes (side 0 = the left pill of its HUD,
     1 = the right one; side -1 = nobody, e.g. the game just ended) — the clock here runs the time and flags a loss on time. */
  const TCS = {   // per game (adapter.clock): the time controls its full version offers
    byo: [{ id: 'none' }, { id: 'b30', byo: 30 }, { id: 'm10', main: 600, byo: 30 }, { id: 'm30', main: 1800, byo: 60 }],      // reversi, shogi
    fis: [{ id: 'none' }],   // chess, gomoku … (Fischer only)
    bg: [{ id: 'none' }, { id: 'b30', byo: 30 }, { id: 'm5', main: 300, byo: 30 }, { id: 'm10', main: 600, byo: 30 }],           // backgammon
    ir: [{ id: 'none' }, { id: 'b10', byo: 10 }, { id: 'b20', byo: 20 }, { id: 'b30', byo: 30 }],   // カーリングリバーシ (2026-12-09 ユーザー「なし、1手10秒、フィッシャーなどを選択」)
  };
  // every game also offers the Fischer presets (common rule 持ち時間のフィッシャー, shared/fischer.js: 1+1 3+2 5+3 10+5 15+10 30+20;
  // ids f3 / f10 / f15 kept from before 2026-11-08)
  const FIS_TC = [[1, 1], [3, 2], [5, 3], [10, 5], [15, 10], [30, 20]].map(([m, s]) => ({ id: 'f' + m, main: m * 60, inc: s }));
  for (const k in TCS) TCS[k].push(...FIS_TC);
  const tcOf = (ad, id) => { const L = ad && TCS[ad.clock]; if (!L) return null; return L.find(c => c.id === id) || L[0]; };
  const DLY = { ja: ['{m}分＋1手{s}秒', '1手ごとに{s}秒の猶予、使い切ると持ち時間{m}分が減る'], en: ['{m} min + {s} s delay', '{s} s free per action, then a {m}-minute reserve'], zh: ['{m}分＋每步{s}秒', '每步先有{s}秒，用完再扣{m}分钟的保留时间'], 'zh-TW': ['{m}分＋每步{s}秒', '每步先有{s}秒，用完再扣{m}分鐘的保留時間'], ko: ['{m}분 + 수당 {s}초', '수마다 {s}초는 무료, 넘기면 {m}분 예비 시간이 줄어듦'], es: ['{m} min + {s} s de margen', '{s} s libres por acción, luego una reserva de {m} min'], fr: ['{m} min + {s} s de délai', '{s} s offertes par action, puis une réserve de {m} min'], pt: ['{m} min + {s} s de folga', '{s} s livres por ação, depois uma reserva de {m} min'], de: ['{m} Min. + {s} s Verzögerung', '{s} s frei pro Aktion, danach {m} Minuten Reserve'], hi: ['{m} मिनट + {s} सेकंड', 'हर चाल पर {s} सेकंड मुफ़्त, फिर {m} मिनट का रिज़र्व'], ar: ['{m} د + {s} ث', '{s} ثانية مجانية لكل إجراء ثم احتياطي {m} دقائق'], ru: ['{m} мин + {s} с задержки', '{s} с бесплатно на действие, затем резерв {m} мин'], id: ['{m} mnt + {s} dtk', '{s} dtk gratis per aksi, lalu cadangan {m} menit'], tr: ['{m} dk + {s} sn gecikme', 'Her hamlede {s} sn ücretsiz, sonra {m} dakikalık yedek'] };
  const dlyT = (c, k) => (DLY[lang] || DLY.en)[k].replace('{m}', c.main / 60).replace('{s}', c.dly);
  const tcName = c => c && c.dly ? dlyT(c, 0) : c && c.size ? `${c.size}×${c.size} · ` + tcName({ main: c.main, inc: c.inc, byo: c.byo }) : !c || (!c.main && !c.byo) ? t('tc.none') : c.inc ? t('tc.fis', { m: c.main / 60, s: c.inc }) : !c.main ? t('tc.byo', { s: c.byo }) : t('tc.mb', { m: c.main / 60, s: c.byo });
  const tcDesc = c => c && c.dly ? dlyT(c, 1) : !c || (!c.main && !c.byo) ? t('tc.noneD') : c.inc ? t('tc.fisD', { m: c.main / 60, s: c.inc }) : !c.main ? t('tc.byoD', { s: c.byo }) : t('tc.mbD', { m: c.main / 60, s: c.byo });
  const TB = (() => {
    const IC = {
      undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
      hint: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
    };
    const bar = document.createElement('div'); bar.className = 'tbar'; bar.id = 'tbar';
    bar.innerHTML = '<span class="tclk" data-s="0" hidden></span><span class="tbtns"><button type="button" data-a="undo"></button><button type="button" data-a="view" hidden></button><button type="button" data-a="resign"></button><button type="button" data-a="hint"></button><button type="button" data-a="draw" hidden></button><button type="button" data-a="save" hidden></button></span><span class="tclk" data-s="1" hidden></span>';
    $('bv').appendChild(bar);
    const ck = [...bar.querySelectorAll('.tclk')], btn = k => bar.querySelector(`[data-a="${k}"]`);
    let S = null, ended = false, hinting = false, drawing = false, iv = 0, ro = null;
    // the clock: tc = { main, byo, inc } (s) · left[s] = main time left (ms) · the side to move's turn started at t0
    const C = { tc: null, left: [0, 0], side: -1, key: '', human: false, t0: 0, show: [false, false], pvp: false, flagged: false };
    const now = () => performance.now();
    function used() { return C.side >= 0 && C.human ? now() - C.t0 : 0; }
    function remain(s) {   // { ms: what is shown, byo: in the byoyomi, flag: ms until a loss on time (Infinity: never) }
      const tc = C.tc, u = s === C.side ? used() : 0, m = C.left[s] - u;
      if (m > 0) return { ms: m, byo: false, flag: tc.byo ? Infinity : m, main: true };
      if (tc.byo) { const b = tc.byo * 1000 + m; return { ms: Math.max(0, b), byo: true, flag: b }; }
      return { ms: 0, byo: false, flag: m };
    }
    function settle() {   // the side to move's turn ends: charge its time (Fischer: + increment)
      if (C.side < 0 || !C.tc || !C.human) return;
      const s = C.side, m = C.left[s] - used();
      C.left[s] = m > 0 ? m + (C.tc.inc || 0) * 1000 : C.tc.byo ? 0 : 0;
      if (window.CountTick) CountTick.reset('tb' + s);
    }
    function turn(side, info) {
      if (!S || ended) return;
      info = info || {};
      const key = side + ':' + (info.ply == null ? '' : info.ply);
      if (side === C.side && key === C.key) return;   // the same turn reported again
      settle();
      C.side = side; C.key = key; C.human = side >= 0 && (C.pvp || !!info.human); C.t0 = now();
      sync();
    }
    const fmt = ms => { const s = Math.ceil(ms / 1000 - 1e-6), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };
    function sync() {
      if (!S) return;
      // clocks
      if (C.ext) { const x = C.ext(); for (const s of [0, 1]) {   // (online: the record's clocks — atlas/olboard.js)
        const el = ck[s], ms = x.ms[s], on = s === x.side && !ended, low = on && ms <= 10000; el.hidden = false;
        const txt = fmt(ms); if (el._t !== txt) { el.innerHTML = txt; el._t = txt; }
        el.classList.toggle('on', on); el.classList.toggle('low', low); el.classList.remove('byo');
        if (on && s === C.me && window.CountTick) CountTick.feed(ms, 'tb' + s);
      } }
      else if (C.tc) for (const s of [0, 1]) {
        const el = ck[s]; el.hidden = !C.show[s]; if (!C.show[s]) continue;
        const r = remain(s), on = s === C.side && !ended, low = on && (r.byo ? r.ms <= 10000 : !C.tc.byo && r.ms <= 10000);
        const txt = r.byo ? `<small>${esc(t('tc.byoS'))}</small>${Math.ceil(r.ms / 1000 - 1e-6)}` : fmt(r.ms);
        if (el._t !== txt) { el.innerHTML = txt; el._t = txt; }
        el.classList.toggle('on', on); el.classList.toggle('low', low); el.classList.toggle('byo', r.byo);
        if (on && C.human && window.CountTick) CountTick.feed(r.flag, 'tb' + s);
        if (on && C.human && r.flag <= 0 && !C.flagged) { C.flagged = true; const sd = s; setTimeout(() => { if (S && !ended && S.timeout) { turn(-1); S.timeout(sd); } }, 0); }
      }
      // buttons
      const can = k => !!(S && !ended && S[k] && S[k]());
      btn('undo').disabled = !can('canUndo'); btn('undo').hidden = !!S.noUndo; btn('hint').hidden = !!S.noHint;   // (online games: no 待った / ヒント)
      { const vb = btn('view'), V = S.view; vb.hidden = !V; if (V) { vb.disabled = ended; vb.classList.toggle('on', !!V.on()); const h = `${V.icon}<span>${esc(V.label())}</span>`; if (vb._h !== h) { vb.innerHTML = h; vb._h = h; vb.setAttribute('aria-label', vb.textContent); vb.title = vb.textContent; } } }   // (session.view = { icon, label(), on(), toggle() }: the adapter's own button right of 待った — 上海: 真上から見る)
      btn('hint').disabled = hinting || !can('canHint'); btn('hint').classList.toggle('busy', hinting);
      btn('resign').disabled = ended || (S.canResign ? !S.canResign() : false); btn('resign').hidden = !!S.noResign;
      btn('draw').hidden = !S.offerDraw; btn('draw').disabled = drawing || !can('canDraw');   // 引き分け: games with draws (adapter offerDraw / draw)
      btn('save').hidden = !svOn(S) || GameSave.phone();   // (phones: やめる only — it asks)
      btn('save').disabled = ended || (S.canSave ? !S.canSave() : false);   // 途中セーブ (shared/gamesave.js): a game that can be saved
      { const top = svOn(S) && !$('bv').classList.contains('tbon') && !GameSave.phone(), sb = $('bvSave'); $('bv').classList.toggle('svtop', top); if (sb) { if (sb.hidden === top) sb.hidden = !top; sb.disabled = btn('save').disabled; } }   // (a game with no bar — ヒット＆ブロー, キャロム…: the save button sits beside やめる)
    }
    function paint() {
      btn('undo').innerHTML = `${IC.undo}<span>${esc(t('act.undo'))}</span>`;
      btn('resign').innerHTML = `${window.Resign ? Resign.icon : ''}<span>${esc(window.Resign ? Resign.label(lang) : t('act.resigned'))}</span>`;
      btn('hint').innerHTML = `${IC.hint}<span>${esc(t('act.hint'))}</span>`;
      btn('draw').innerHTML = `${window.DrawOffer ? DrawOffer.icon : ''}<span>${esc(window.DrawOffer ? DrawOffer.tx('btn', lang) : t('res.draw'))}</span>`;
      btn('save').innerHTML = window.GameSave ? `${GameSave.icon}<span>${esc(GameSave.tx('btn', lang))}</span>` : '';
      if ($('bvSave') && window.GameSave) { const sb = $('bvSave'); sb.innerHTML = GameSave.icon; sb.setAttribute('aria-label', GameSave.tx('btn', lang)); sb.title = GameSave.tx('btn', lang); }
      ['undo', 'resign', 'hint', 'draw', 'save'].forEach(k => { const b = btn(k); b.setAttribute('aria-label', b.textContent); b.title = b.textContent; });
    }
    // where the bar sits: the bottom centre (the board is framed above it); the backgammon landscape views: a slim column
    // at the landscape left, mirroring the HUD column on the right
    function place() {
      const bv = $('bv'), pl = bv.classList.contains('pland'), col = !pl && (bv.classList.contains('land') || bv.classList.contains('bgwide'));
      bar.classList.toggle('col', col);
      const band = bv.classList.contains('tbon') && !col && !pl ? bar.offsetHeight + 14 + 8 : 0;   // (phone landscape: the bar is in the game bar at the top)
      bv.style.setProperty('--tbh', band + 'px');
      const hudR = $('hud').getBoundingClientRect(), phoneHud = !col && !pl && innerWidth <= 560;
      document.documentElement.style.setProperty('--tbclear', (col || pl ? 18 : phoneHud ? innerHeight - hudR.top + 4 : band + 4) + 'px');   // toasts stay clear of the bar (and the HUD below on phones)
      fitStage();
    }
    bar.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b || b.disabled || !S || ended) return;
      e.stopPropagation();
      const a = b.dataset.a, s = S;
      if (a === 'undo') { if (s.canUndo()) { s.undo(); SFX.tok(); } }
      else if (a === 'view') { if (s.view) { s.view.toggle(); SFX.tok(); sync(); } }
      else if (a === 'hint') {
        if (!s.canHint()) return; hinting = true; sync(); SFX.tok();
        Promise.resolve(s.hint()).then(ok => { if (ok === false && S === s) toast(t('act.noHint')); }).catch(() => {}).then(() => { hinting = false; if (S === s) sync(); });
      }
      else if (a === 'draw') {   // 2人対局：合意の確認 → 引き分け。AI 対局：AI に提案（形勢を見て同意 / 断る）
        if (!s.canDraw || !s.canDraw()) return;
        const D = k => window.DrawOffer ? DrawOffer.tx(k, lang) : k;
        if (C.pvp) {
          const go = () => { if (S === s && !ended && s.canDraw()) { turn(-1); s.draw(); } };
          if (window.Resign) Resign.confirm({ lang, kind: 'draw', icon: window.DrawOffer && DrawOffer.icon, question: D('q'), note: D('sub') }).then(ok => { if (ok) go(); }); else go();
        } else {
          drawing = true; sync(); SFX.tok();
          Promise.resolve(s.offerDraw()).then(r => {
            drawing = false;
            if (S !== s || ended) return;
            if (r === 'yes') { toast(D('aiYes')); turn(-1); s.draw(); } else toast(D(r === 'wait' ? 'wait' : 'aiNo'));
            sync();
          }).catch(() => { drawing = false; if (S === s) sync(); });
        }
      }
      else if (a === 'save') { svSaveNow(); }
      else if (a === 'resign') {
        const go = () => { if (S === s && !ended && (!s.canResign || s.canResign())) { turn(-1); s.resign(); } };
        if (window.Resign) Resign.confirm({ lang }).then(ok => { if (ok) go(); }); else go();
      }
      sync();
    });
    return {
      // a table game starts: tc = the chosen time control (null: none), human = the player's side (-1: two players)
      on(sess, tc, human) {
        S = sess; ended = false; hinting = false; drawing = false; C.tc = tc && (tc.main || tc.byo) ? tc : null; C.ext = sess.olClock || null; C.me = human; C.side = -1; C.key = ''; C.flagged = false; C.pvp = human < 0;
        C.left = [0, 1].map(() => C.tc ? (C.tc.main || 0) * 1000 : 0); C.show = [0, 1].map(s => !!C.tc && (C.pvp || s === human));
        if (window.CountTick) { CountTick.reset(); CountTick.setMuted(() => !SFX.on); }
        paint(); ck.forEach(el => { el.hidden = true; el._t = ''; });
        $('bv').classList.toggle('tbon', !sess.noBar || !!C.tc || !!C.ext); sync(); place(); setTimeout(place, 60);   // (a game without the bar that has a clock — カーリングリバーシ 2026-12-09: the bar shows the clock alone)   // (session.noBar: a game with no 待った / 投了 / ヒント — the bar is not shown and the board takes its room; ヒット＆ブロー 2026-11-17)
        clearInterval(iv); iv = setInterval(() => { if (S) sync(); }, 200);
        if (!ro && window.ResizeObserver) { ro = new ResizeObserver(() => { if (S) place(); }); ro.observe(bar); ro.observe($('hud')); }
      },
      turn, sync,
      clk() { return C.tc ? [0, 1].map(s => Math.max(0, Math.round(C.left[s] - (s === C.side && C.human ? used() : 0)))) : null; },   // (途中セーブ: each side's main time left, ms)
      setClk(L) { if (!C.tc || !Array.isArray(L) || L.length !== 2) return; C.left = L.map(v => Math.max(0, +v || 0)); sync(); },
      end() { if (!S) return; turn(-1); ended = true; sync(); },   // the game is over: buttons off, the clock stops
      hide() { $('bv').classList.remove('tbon'); },                 // the end card is up
      off() { clearInterval(iv); iv = 0; if (S) turn(-1); S = null; ended = true; C.tc = null; C.ext = null; $('bv').classList.remove('tbon', 'svtop'); if ($('bvSave')) $('bvSave').hidden = true; $('bv').style.setProperty('--tbh', '0px'); document.documentElement.style.removeProperty('--tbclear'); if (window.CountTick) CountTick.reset(); },
      place,
      get band() { return $('bv').classList.contains('tbon') && !bar.classList.contains('col') && !$('bv').classList.contains('pland') ? parseFloat($('bv').style.getPropertyValue('--tbh')) || 0 : 0; },
      _dbg: () => ({ side: C.side, human: C.human, left: C.left.slice(), tc: C.tc, show: C.show.slice(), ended, r: C.tc ? [remain(0), remain(1)] : null, undo: !btn('undo').disabled, hint: !btn('hint').disabled, resign: !btn('resign').disabled }),
    };
  })();
  window.__tbar = TB;   // (tests)

  /* ---------- table play on a phone held sideways: the full game's landscape layout (atlas/skin, html.atlas-land) ----------
     The adapter names its game's look (Atlas3D[id].land):
       'pill' (backgammon)  row 1 = a slim pill (logo · portal title · game name · sound · やめる) + the player chips,
                            row 2 = the status line + the action bar as small icon pills; the board fills the rest
       'bar'  (mancala)     one full-width bar (logo | 待った · 投了 · ヒント | sound · やめる); names, counts and the turn
                            message are on the board itself (the adapter draws them)
       'side' (ur)          row 1 = the slim pill + the action bar as icon pills; the player cards (the adapter's HUD) in a
                            column at the left; the board is framed in the room right of it (Table3D.setShift)
     #hud and #tbar move into the bar (#hud as display:contents, so its pills and message become grid cells); the camera keeps
     the bar's band free (Table3D.setInset(0, top)). The adapter reads #bv.pland and listens to the 'atlasland' event. */
  const LAND = (() => {
    const Q = matchMedia('(min-aspect-ratio: 1/1) and (pointer: coarse) and (max-height: 560px), (min-aspect-ratio: 1/1) and (pointer: coarse) and (max-width: 900px)');
    const HOME = '<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/></svg>';
    const KW = { en: 'Board Game Atlas', es: 'Juegos de Mesa', fr: 'Jeux de société', pt: 'Jogos de Tabuleiro', de: 'Brettspiel-Atlas' };   // (the kicker-style titles: the main line, as the 2D page's landscape pill)
    const wrap = document.createElement('div'); wrap.className = 'pl'; wrap.id = 'pl';
    wrap.innerHTML = '<div class="plb"><img src="logo.svg" alt="" width="26" height="26"><span class="plt"><b></b><em></em></span><span class="sp"></span>'
      + (window.PhoneSnd && PhoneSnd.phone ? '' : '<button type="button" class="plic" data-pl="snd"></button>') + '<button type="button" class="plic" data-pl="quit">' + HOME + '</button></div>';
    wrap.addEventListener('click', e => {
      const b = e.target.closest('[data-pl]'); if (!b) return;
      e.stopPropagation();
      if (b.dataset.pl === 'snd') { $('sfxBtn').click(); paint(); } else $('bvQuit').click();
    });
    let want = '', style = '';
    function paint() {
      if (!style) return;
      wrap.querySelector('.plt b').textContent = KW[lang] || t('title');
      wrap.querySelector('.plt em').textContent = bvGame ? gname(bvGame).replace(/\s*V\d+$/, '') : '';   // (the game's own name, as its page shows it)
      const sb = wrap.querySelector('[data-pl=snd]'), q = wrap.querySelector('[data-pl=quit]');
      if (sb) { sb.innerHTML = $('sfxBtn').innerHTML; sb.classList.toggle('off', $('sfxBtn').classList.contains('off'));
      sb.setAttribute('aria-label', $('sfxBtn').getAttribute('aria-label') || ''); sb.title = sb.getAttribute('aria-label'); }
      q.setAttribute('aria-label', t('bv.quit')); q.title = t('bv.quit');
    }
    function sync() {
      const bv = $('bv'), st = want && Q.matches && bv.classList.contains('playing') && !bv.classList.contains('rules') ? want : '';
      if (st === style) { paint(); return; }
      style = st;
      bv.classList.toggle('pland', !!st); bv.classList.toggle('pl-pill', st === 'pill'); bv.classList.toggle('pl-bar', st === 'bar'); bv.classList.toggle('pl-side', st === 'side');
      document.documentElement.classList.toggle('bv-pland', !!st);
      if (st) { bv.appendChild(wrap); wrap.appendChild($('hud')); wrap.appendChild($('tbar')); paint(); }
      else if (wrap.parentNode) { bv.insertBefore($('hud'), $('bvi')); bv.appendChild($('tbar')); wrap.remove(); }
      try { TB.place(); } catch (e) {}
      shift(); fitStage();
      dispatchEvent(new Event('atlasland'));   // (the adapter re-frames its board)
    }
    // 'side': the board is framed in the room right of the player column (a shift lens, as Historia's page beside the board)
    let shifted = false;
    function shift() {
      if (style === 'side') { const r = $('hud').getBoundingClientRect(), b = $('bv').getBoundingClientRect(); if (r.width) { Table3D.setShift(Math.round((r.right - b.left + 4) / 2)); shifted = true; } }
      else if (shifted) { Table3D.setShift(0); shifted = false; }
    }
    const onQ = () => { sync(); setTimeout(() => { try { TB.place(); } catch (e) {} shift(); fitStage(); }, 120); };
    if (Q.addEventListener) Q.addEventListener('change', onQ); else Q.addListener(onQ);
    if (window.ResizeObserver) new ResizeObserver(() => { if (style) { shift(); fitStage(); } }).observe(wrap);
    return {
      game(st) { want = st || ''; sync(); },   // the table game's landscape look ('' = none / the game ended)
      sync,
      get on() { return !!style; },
      top() { return style && wrap.parentNode ? Math.round((style === 'side' ? wrap.querySelector('.plb') : wrap).getBoundingClientRect().bottom - $('bv').getBoundingClientRect().top + 6) : 0; },   // px kept free above the board ('side': the top row only)
      query: Q,
    };
  })();
  window.__land = LAND;   // (the adapters: __land.on / __land.top())
  // back from a game (page restored from the back-forward cache): drop the loading screen and the "playing" state,
  // so the board viewer shows its info card again instead of a bare board with only the × button
  try { sessionStorage.removeItem('atlas-left3d'); } catch (e) {}   // (a fresh load: nothing to restore)
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    let left = false; try { left = sessionStorage.getItem('atlas-left3d') === '1'; sessionStorage.removeItem('atlas-left3d'); } catch (e) {}
    if (left) { location.reload(); return; }   // (leave3d: this page's 3D was given back when it was left)
    if (window.AtlasLoading) AtlasLoading.hide();
    if (bvGame && $('bv').classList.contains('on')) { stopSession(); openBoard(bvGame.id); }
  });
  // puzzles on the 3D table with the guide character (atlas/puzzles.js; chess, shogi — 2026-11-10)
  function startPuzzle(o = {}) {   // o: { daily: 'd1' | 'd2' } (today's puzzle) or { pick: { i, j } } (one from 問題一覧); none = continue
    if (renderPlace.close) renderPlace.close();
    if ($('bvPS')) $('bvPS').classList.remove('on');
    if (pend3d) { pend3d.then(() => startPuzzle(o)); return; }   // the board isn't on the table yet
    if (AtlasPuzzles.lite) { const g0 = bvGame; document.body.classList.add('lz-wait'); barWait(AtlasPuzzles.load()).then(() => { if (bvGame === g0) startPuzzle(o); }, () => { if (bvGame === g0) startPlay('full', 'puzzle', 'cont'); }).finally(() => document.body.classList.remove('lz-wait')); return; }   // (atlas/puzzles.js loads on first use, 2026-12-09)
    const g = bvGame; stopSession();
    if (MXG[g.id]) { pref[g.id + ':mode'] = 'puzzle'; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {} }   // (back from it: the card opens on this tab)
    $('bv').classList.add('playing', 'rules'); $('endc').classList.remove('on');
    session = AtlasPuzzles.start({ id: g.id, el: $('gl'), Table3D, lang, t, panel: $('bv'), adapter: Atlas3D[g.id], onExit: () => openBoard(g.id),
      daily: o.daily, pick: o.pick, onList: () => puzzleSheet(g), shareLabel: window.AtlasShare && (AtlasShare.TX[lang] || AtlasShare.TX.en).share, share: window.AtlasShare && (x => AtlasShare.open({ color: g.color, pic: artSrc(g), game: gname(g), head: (AtlasShare.TX[lang] || AtlasShare.TX.en).pzOk + ' ' + '★'.repeat(x.stars || 0), sub: x.title, tag: t('pg.pz'), path: '#games/' + g.id })), dailyTitle: w => g.id === 'peg' ? t('bv.pz.dc') + (w === 'd2' ? ' EASY' : '') : t(g.id !== 'shogi' ? 'bv.pz.dc' : w === 'd2' ? 'bv.pz.d2' : 'bv.pz.d1') });
    if (session.panel && window.ResizeObserver) new ResizeObserver(fitStage).observe(session.panel);
    fitStage(); Table3D.play(true);
  }
  // lessons / openings on the 3D table (atlas/lessons3d.js, 2026-11-10): kind 'list' (lessons) | 'open' (定跡); key: which one (else the next one)
  function startLesson3D(kind, key) {
    if (!window.AtlasLessons) return startPlay('full', 'lesson', kind);
    if (AtlasLessons.lite) { document.body.classList.add('lz-wait'); return barWait(AtlasLessons.load()).then(() => startLesson3D(kind, key), () => startPlay('full', 'lesson', kind)).finally(() => document.body.classList.remove('lz-wait')); }   // (lessons3d.js loads on first use, 2026-12-01)
    if (renderPlace.close) renderPlace.close();
    if (pend3d) { pend3d.then(() => startLesson3D(kind, key)); return; }
    const g = bvGame; stopSession();
    if (MXG[g.id]) { pref[g.id + ':mode'] = 'lesson'; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (e) {} }   // (back from it: the card opens on this tab)
    $('bv').classList.add('playing', 'rules'); $('endc').classList.remove('on');
    session = AtlasLessons.start({ id: g.id, kind: kind === 'open' ? 'open' : 'lesson', key, el: $('gl'), Table3D, lang, t, panel: $('bv'), adapter: Atlas3D[g.id], onExit: () => openBoard(g.id),
      onFull: k => startPlay('full', 'lesson', k === 'open' ? 'open' : 'list'), onList: k => lessonSheet(g, k === 'open' ? 'open' : 'list'), onDone: () => { try { refresh(); } catch (e) {} } });
    if (session.panel && window.ResizeObserver) new ResizeObserver(fitStage).observe(session.panel);
    fitStage(); Table3D.play(true);
  }
  // the list of lessons / openings (the card's レッスン tab → 一覧): a sheet like the level list; a row starts it on the 3D table
  /* ---------- 将棋: the illustrated lists of the full game (shared/pzbook.js + board/shogi/lists-ui.js), in a dark sheet like the shogi page (2026-11-11) ----------
     詰将棋: hero · today's two · tabs (手数別 / テーマ別 / 実戦) · set cards with a position → a set's stage grid with thumbnails → that problem on the 3D table.
     レッスン: tabs by band (入門 / 初級 / 中級 / 有段) · lesson cards with a position → that lesson on the 3D table. */
  const loadJs = (src, ok) => ok() ? Promise.resolve() : new Promise(res => { const sc = document.createElement('script'); sc.src = src; sc.onload = sc.onerror = () => res(); document.head.appendChild(sc); });
  const needBooks = () => loadJs('../shared/pzbook.js?v=10sk', () => window.PZBook).then(() => loadJs('../board/shogi/lists-ui.js?v=20261107l14', () => window.ShogiLX));
  const TS_TIER = { p1: 0, p3: 1, p5: 2, p7: 3, p9: 4, art: 5, c3: 0, c5: 1, c7: 2, c9: 3, c13: 5, t_sac: 1, t_funari: 2, t_touchi: 2, t_uchifu: 3, t_aigoma: 3, t_aki: 2, t_kwalk: 4 };   // (= board/shogi/index.html)
  const TS_ICON = { t_sac: '捨', t_funari: '不', t_touchi: '遠', t_uchifu: '歩', t_aigoma: '合', t_aki: '開', t_kwalk: '追' };
  const TS_CDESC = { ja: { comp: '3手詰から長手数まで、手数で分けた基本コース。短い詰みから少しずつ読みを長くしよう。', theme: '捨て駒・不成・遠打など、詰将棋の手筋をテーマごとに練習。', prac: '実戦に現れた詰みの局面。玉の逃げ道を読み切ろう。' },
    en: { comp: 'The core course by length, from mate-in-3 to long problems. Read a little further each time.', theme: 'Practise the classic tsume techniques one theme at a time: sacrifices, non-promotion, long-range drops…', prac: 'Mates from real games. Read every escape of the king.' },
    zh: { comp: '按手数分的基础课程，从3手诘到长手数，一点点加深计算。', theme: '按主题练习弃子、不成、远打等诘将棋手筋。', prac: '实战中出现的将死局面，算清玉的每条退路。' },
    'zh-TW': { comp: '按手數分的基礎課程，從3手詰到長手數，一點點加深計算。', theme: '按主題練習棄子、不成、遠打等詰將棋手筋。', prac: '實戰中出現的將死局面，算清玉的每條退路。' },
    ko: { comp: '3수 외통부터 긴 수까지, 수별로 나눈 기본 코스. 조금씩 길게 읽어 봐요.', theme: '버림 말, 불성, 원타 등 츠메쇼기의 수법을 테마별로 연습.', prac: '실전에 나온 외통 국면. 왕의 도망길을 끝까지 읽어요.' },
    "es": { comp: "El curso básico por longitud, del mate en 3 a problemas largos. Lee un poco más cada vez.", theme: "Practica las técnicas clásicas del tsume tema a tema: sacrificios, no promoción, lanzamientos lejanos…", prac: "Mates de partidas reales. Calcula cada huida del rey." },
    "fr": { comp: "Le parcours de base par longueur, du mat en 3 aux longs problèmes. Lis un peu plus loin à chaque fois.", theme: "Travaille les techniques classiques du tsume, thème par thème : sacrifices, non-promotion, parachutages à distance…", prac: "Des mats tirés de vraies parties. Calcule chaque fuite du roi." },
    "pt": { comp: "O curso básico por comprimento, do mate em 3 a problemas longos. Leia um pouco mais a cada vez.", theme: "Pratique as técnicas clássicas de tsume tema a tema: sacrifícios, não promoção, drops à distância…", prac: "Mates de partidas reais. Calcule cada fuga do rei." },
    "de": { comp: "Der Grundkurs nach Zuglänge, vom Matt in 3 bis zu langen Aufgaben. Rechne jedes Mal ein Stück weiter.", theme: "Übe die klassischen Tsume-Techniken Thema für Thema: Opfer, Nichtumwandlung, Fern-Einsetzen…", prac: "Matts aus echten Partien. Rechne jede Flucht des Königs durch." },
    "hi": { comp: "चालों की संख्या के हिसाब से मूल कोर्स, 3 चाल की मात से लंबी पहेलियों तक। हर बार थोड़ा आगे पढ़ें।", theme: "त्सुमे की क्लासिक तरकीबें विषय के अनुसार: बलिदान, बिना प्रमोशन, दूर से ड्रॉप…", prac: "असली खेलों से निकली मात। राजा के हर बचने के रास्ते को पढ़ें।" },
    "ar": { comp: "الدورة الأساسية حسب عدد النقلات، من مات في 3 إلى المسائل الطويلة. اقرأ أبعد قليلًا في كل مرة.", theme: "تدرّب على تقنيات التسومي الكلاسيكية موضوعًا بعد موضوع: التضحية، عدم الترقية، الإسقاط البعيد…", prac: "مات من مباريات حقيقية. احسب كل مهرب للملك." },
    "ru": { comp: "Базовый курс по длине: от мата в 3 хода до длинных задач. С каждым разом считайте чуть дальше.", theme: "Классические приёмы цумэ по темам: жертвы, отказ от превращения, сброс издалека…", prac: "Маты из реальных партий. Просчитайте каждый уход короля." },
    "id": { comp: "Kursus dasar menurut panjang langkah, dari mat dalam 3 sampai soal panjang. Baca sedikit lebih jauh setiap kali.", theme: "Latih teknik tsume klasik per tema: pengorbanan, tanpa promosi, drop jarak jauh…", prac: "Mat dari permainan sungguhan. Hitung setiap jalan lari raja." },
    "tr": { comp: "Hamle sayısına göre temel kurs: 3 hamlede mattan uzun problemlere. Her seferinde biraz daha ileriyi oku.", theme: "Klasik tsume tekniklerini konu konu çalış: fedalar, terfi etmeme, uzaktan bırakma…", prac: "Gerçek oyunlardan matlar. Şahın her kaçışını hesapla." } };
  const TS_CAT = { ja: { comp: '手数別', theme: 'テーマ別', prac: '実戦' }, en: { comp: 'By length', theme: 'By theme', prac: 'Practical' }, zh: { comp: '按手数', theme: '按主题', prac: '实战' }, 'zh-TW': { comp: '按手數', theme: '按主題', prac: '實戰' }, ko: { comp: '수별', theme: '테마별', prac: '실전' }, "es": { comp: "Por longitud", theme: "Por tema", prac: "Partidas reales" }, "fr": { comp: "Par longueur", theme: "Par thème", prac: "Parties réelles" }, "pt": { comp: "Por comprimento", theme: "Por tema", prac: "Partidas reais" }, "de": { comp: "Nach Länge", theme: "Nach Thema", prac: "Aus Partien" }, "hi": { comp: "चालों के अनुसार", theme: "विषय के अनुसार", prac: "असली खेल" }, "ar": { comp: "حسب الطول", theme: "حسب الموضوع", prac: "مباريات حقيقية" }, "ru": { comp: "По длине", theme: "По темам", prac: "Из партий" }, "id": { comp: "Menurut panjang", theme: "Menurut tema", prac: "Permainan nyata" }, "tr": { comp: "Uzunluğa göre", theme: "Konuya göre", prac: "Gerçek oyunlar" } };
  const LSX = { ja: { clear: 'クリア', best: '最高 {p}点', nw: 'NEW', dg: '今日の詰将棋', de: 'やさしい詰将棋', go: '解く', ttl: '詰将棋', lsT: 'レッスン' }, en: { clear: 'Cleared', best: 'Best {p} pts', nw: 'NEW', dg: 'Daily tsume', de: 'Easy tsume', go: 'Solve', ttl: 'Tsume', lsT: 'Lessons' },
    "zh": { clear: "合格", best: "最高 {p}分", nw: "NEW", dg: "今日诘将棋", de: "简单诘将棋", go: "解题", ttl: "诘将棋", lsT: "课程" },
    "zh-TW": { clear: "合格", best: "最高 {p}分", nw: "NEW", dg: "每日詰將棋", de: "簡單詰將棋", go: "解題", ttl: "詰將棋", lsT: "課程" },
    "ko": { clear: "합격", best: "최고 {p}점", nw: "NEW", dg: "오늘의 츠메쇼기", de: "쉬운 츠메쇼기", go: "풀기", ttl: "츠메쇼기", lsT: "레슨" },
    "es": { clear: "Aprobado", best: "Mejor: {p} pts", nw: "NEW", dg: "Tsume del día", de: "Tsume fácil", go: "Resolver", ttl: "Tsume", lsT: "Lecciones" },
    "fr": { clear: "Réussi", best: "Meilleur : {p} pts", nw: "NEW", dg: "Tsume du jour", de: "Tsume facile", go: "Résoudre", ttl: "Tsume", lsT: "Leçons" },
    "pt": { clear: "Aprovado", best: "Melhor: {p} pts", nw: "NEW", dg: "Tsume do dia", de: "Tsume fácil", go: "Resolver", ttl: "Tsume", lsT: "Lições" },
    "de": { clear: "Bestanden", best: "Bestwert {p} P.", nw: "NEW", dg: "Tages-Tsume", de: "Leichtes Tsume", go: "Lösen", ttl: "Tsume", lsT: "Lektionen" },
    "hi": { clear: "पास", best: "सर्वश्रेष्ठ {p} अंक", nw: "NEW", dg: "आज का त्सुमे", de: "आसान त्सुमे", go: "हल करें", ttl: "त्सुमे", lsT: "पाठ" },
    "ar": { clear: "ناجح", best: "الأفضل {p} نقطة", nw: "NEW", dg: "تسومي اليوم", de: "تسومي سهل", go: "حلّ", ttl: "تسومي", lsT: "الدروس" },
    "ru": { clear: "Пройдено", best: "Лучшее: {p} очк.", nw: "NEW", dg: "Цумэ дня", de: "Лёгкое цумэ", go: "Решить", ttl: "Цумэ", lsT: "Уроки" },
    "id": { clear: "Lulus", best: "Terbaik {p} poin", nw: "NEW", dg: "Tsume harian", de: "Tsume mudah", go: "Pecahkan", ttl: "Tsume", lsT: "Pelajaran" },
    "tr": { clear: "Geçti", best: "En iyi {p} puan", nw: "NEW", dg: "Günlük tsume", de: "Kolay tsume", go: "Çöz", ttl: "Tsume", lsT: "Dersler" } };
  const lsx = k => (LSX[lang] || LSX.en)[k];
  function bookSheet(title) {
    const sh = document.createElement('div'); sh.className = 'bksheet';
    sh.innerHTML = `<div class="bk-in" id="lessonOverlay"><div class="bk-h"><button type="button" class="bk-bk" hidden aria-label="${esc(t('bv.back'))}">‹</button><b class="bk-t">${esc(title)}</b><button type="button" class="bk-x" aria-label="${esc(t('bv.close'))}">✕</button></div><div class="bk-body"><div id="lessonList" class="lesson-list"><p class="bk-wait">…</p></div></div></div>`;
    document.body.appendChild(sh); requestAnimationFrame(() => sh.classList.add('on'));
    // Esc closes the sheet only (back to the game's 3D view), before the page's own Esc (which went back to the top and left the sheet up)
    const onEsc = e => { if (e.key !== 'Escape' || !sh.isConnected) return; e.preventDefault(); e.stopImmediatePropagation(); close(); };   // (not `esc`: that is the page's HTML escaper, used above — a sheet failed to open)
    const close = () => { if (sh.classList.contains('out')) return; removeEventListener('keydown', onEsc, true); sh.classList.add('out'); sh.classList.remove('on'); setTimeout(() => sh.remove(), 260); };
    addEventListener('keydown', onEsc, true);
    sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('.bk-x')) close(); });
    return { sh, close, body: sh.querySelector('#lessonList'), back: sh.querySelector('.bk-bk'), title: sh.querySelector('.bk-t') };
  }  window.AtlasUI = Object.assign(window.AtlasUI || {}, { bookSheet });   // (2026-11-14) the list sheet for a game's own lists (上海's コース一覧・盤の種類)

  // レッスン・定跡の一覧 (2026-11-13, every game): the same header as 詰将棋 / 問題一覧 — the guide, the title, the progress over all the
  // chapters and 続きから (the first card not yet passed), with the chapter tabs along its bottom. Kept up as the list re-renders.
  function lxHead(S0, g, title) {
    const GD = (window.AtlasPuzzles && AtlasPuzzles.G || {})[g.id] || (window.Atlas3D && Atlas3D[g.id] && Atlas3D[g.id].lsHead) || {}, nm = (GD.name && (GD.name[lang] || GD.name.en)) || '';
    const CONT = { ja: '続きから', en: 'Continue', zh: '继续', 'zh-TW': '繼續', ko: '이어서', es: 'Continuar', fr: 'Continuer', pt: 'Continuar', de: 'Weiter', ru: 'Продолжить', tr: 'Devam', id: 'Lanjut', hi: 'जारी रखें', ar: 'متابعة' };
    let busy = false;
    const apply = () => {
      if (busy) return; const body = S0.body, tabs = body.querySelector('.lx-tabs');
      if (body.querySelector('.pzh-box, .pzs-head, .pbh')) return;   // (already done / another page of the sheet)
      busy = true;
      let n = 0, m = 0;
      (tabs ? [...tabs.children] : []).forEach(b => { const x = (b.textContent || '').match(/(\d+)\s*\/\s*(\d+)/); if (x) { n += +x[1]; m += +x[2]; } });
      const cards = [...body.querySelectorAll('.lx-grid .lx-card, .lx-grid .lesson-item')];
      if (!m) { m = cards.length; n = cards.filter(c => c.classList.contains('done')).length; }
      const nx = cards.find(c => !c.classList.contains('done') && !c.disabled), tt = nx && nx.querySelector('.lx-t'), no = nx && nx.querySelector('.lx-no');
      const box = document.createElement('div'); box.className = 'pzh-box';
      box.innerHTML = `<div class="pzh-hero">${GD.guide ? `<img class="pzh-ch" src="${GD.guide}" alt="">` : ''}<div class="pzh-tx"><small>${esc(nm)}</small><b>${esc(title)}</b><span class="pzh-bar"><i style="width:${m ? Math.round(n * 100 / m) : 0}%"></i></span><span class="pzh-n">${n} / ${m}</span></div>${nx ? `<button type="button" class="pzh-go"><b>${esc(CONT[lang] || CONT.en)} ▶${no ? ' ' + esc(no.textContent.trim()) : ''}</b><small>${esc(tt ? ((tt.firstChild && tt.firstChild.textContent) || tt.textContent).trim() : '')}</small></button>` : ''}</div>`;
      if (nx) box.querySelector('.pzh-go').onclick = e => { e.stopPropagation(); nx.click(); };
      const first = body.querySelector('.lx') || body; first.prepend(box);
      if (tabs) box.appendChild(tabs);
      body.querySelectorAll('.ls-head, .lx-head').forEach(h => h.remove());
      busy = false;
    };
    new MutationObserver(() => apply()).observe(S0.body, { childList: true, subtree: true });
    apply();
  }
  function tsumeBook(g) {
    const S0 = bookSheet(lsx('ttl'));
    Promise.all([needBooks(), AtlasPuzzles.book('shogi')]).then(([, B]) => {
      if (!window.PZBook || !window.ShogiLX) return S0.body.textContent = '⚠';
      PZBook.setLang(lang); ShogiLX.style();
      const SETS = B.data.sets, CJ = /^(ja|zh|zh-TW)$/.test(lang);
      const L = o => !o ? '' : typeof o === 'string' ? o : o[lang] || o.en || o.ja || '';
      const grp = s => s.group || 'prac', no = s => s.id === 'art' ? (CJ ? '創' : '✦') : TS_ICON[s.id] ? (CJ ? TS_ICON[s.id] : '✦') : s.id.replace(/^[pc]/, '') + (s.id === 'p9' || s.id === 'c13' ? '+' : '');
      const badge = s => `<b class="gl">${no(s)}</b>`, tier = (s, i) => TS_TIER[s.id] !== undefined ? TS_TIER[s.id] : Math.min(5, i);
      const thumb = P => P && P.sfen ? ShogiLX.board(P.sfen, { crop: ShogiLX.cropFor('tsume:' + P.id, P, 'tsume'), move: P.sol, hands: 'b' }) : '';
      const recsOf = i => B.sets.find(x => String(x.key) === String(i)).recs;
      const shown = i => { const r = recsOf(i), j = PZBook.nextIndex(r); return B.problems(i)[j >= 0 ? j : r.length - 1]; };
      let cur = 'comp';
      // the home in the portal's look like リバーシの問題一覧 (2026-11-12): ショウギツネ over the total, 続きから, the two dailies,
      // the chapter tabs, the chapter's banner, a card per set (its board, its mark, its record)
      const home = () => {
        S0.back.hidden = true; S0.title.textContent = lsx('ttl'); S0.body.className = 'lesson-list lx-on';
        const cats = ['comp', 'theme', 'prac'].filter(k => SETS.some(s => grp(s) === k)); if (!cats.includes(cur)) cur = cats[0];
        const GD = (AtlasPuzzles.G || {}).shogi || {}, nm = (GD.name && (GD.name[lang] || GD.name.en)) || '';
        const allR = SETS.map((s, i) => recsOf(i)).flat(), got = allR.filter(x => x > 0).length, stars = allR.reduce((a, v) => a + v, 0);
        const cont = PZBook.resume(SETS.map((s, i) => ({ key: i, recs: recsOf(i), cat: grp(s) })), B.LAST);
        const ICN = { comp: PZBook.icon('level'), theme: PZBook.icon('theme'), prac: PZBook.icon('real') }, CN = TS_CAT[lang] || TS_CAT.en, CD = TS_CDESC[lang] || TS_CDESC.en;
        const hero = `<div class="pzh-hero">${GD.guide ? `<img class="pzh-ch" src="${GD.guide}" alt="">` : ''}<div class="pzh-tx"><small>${esc(nm)}</small><b>${esc(lsx('ttl'))}</b><span class="pzh-bar"><i style="width:${allR.length ? Math.round(got * 100 / allR.length) : 0}%"></i></span><span class="pzh-n">${got} / ${allR.length}<span class="pzh-sn">★ ${stars}/${allR.length * 3}</span></span></div>${cont ? `<button type="button" class="pzh-go" data-cont="${cont.key}:${cont.j}"><b>${esc(PZBook.t('cont'))} ▶ No.${cont.j + 1}</b><small>${esc(L(SETS[cont.key].title))}</small></button>` : ''}</div>`;
        const daily = ['d1', 'd2'].map(w => { const d = B.daily(w); if (!d) return ''; const sd = SETS[d.i], P = (sd.base || sd.problems)[d.j]; let rec = {}; try { rec = JSON.parse(localStorage.getItem(B.DAILY[w]) || '{}') || {}; } catch (e) {}
          const ok = !!(rec.days && rec.days[d.date]);
          return `<button type="button" class="lx-card pzh-day${ok ? ' done' : ''}" data-daily="${w}"><span class="lx-th">${thumb(P)}</span><span class="lx-tx"><span class="lx-top"><span class="lx-no">${d.date.slice(5).replace('-', '/')}</span><span class="lx-st${ok ? ' ok' : ' new'}">${ok ? '✓' : esc(lsx('go'))}</span></span><span class="lx-t">${(w === 'd2' ? '☆ ' : '★ ') + esc(lsx(w === 'd2' ? 'de' : 'dg'))}</span><span class="lx-desc">${esc(L(sd.title))}</span></span></button>`; }).join('');
        const tabs = `<div class="lx-tabs" data-n="${cats.length}">${cats.map(k => { const r = SETS.map((x, i) => grp(x) === k ? recsOf(i) : []).flat(), d = r.filter(x => x > 0).length; return `<button type="button" data-cat="${k}" class="${k === cur ? 'sel' : ''}"><span class="ic pzh-ic">${ICN[k]}</span><span class="nm">${esc(CN[k])}</span><span class="ct${d >= r.length ? ' ok' : ''}">${d}/${r.length}</span><span class="cb"><i style="width:${r.length ? Math.round(d * 100 / r.length) : 0}%"></i></span></button>`; }).join('')}</div>`;
        const ban = `<div class="lx-banner"><span class="ic pzh-ic">${ICN[cur]}</span><div class="tx"><b>${esc(CN[cur])}</b><small>${esc(CD[cur])}</small></div></div>`;
        const card = i => { const sx = SETS[i], r = recsOf(i), d = r.filter(v => v > 0).length, n = r.length, full = d >= n, st = r.reduce((a, v) => a + v, 0), tr = tier(sx, i);
          return `<button type="button" class="lx-card${full ? ' done' : ''}" data-set="${i}"><span class="lx-th sg">${thumb(shown(i))}</span><span class="lx-tx"><span class="lx-top"><span class="pzh-ic sm gl t${tr}">${no(sx)}</span><span class="pzh-dif">${'<i></i>'.repeat(tr + 1)}</span><span class="lx-st${full ? ' ok' : d ? ' so' : ' new'}">${full ? '✓' : d ? d + '/' + n : 'NEW'}</span></span><span class="lx-t">${esc(L(sx.title))}</span>${sx.short ? `<span class="lx-desc">${esc(L(sx.short))}</span>` : ''}<span class="pzh-row"><span class="pzh-bar"><i style="width:${Math.round(d * 100 / n)}%"></i></span><span class="pzh-st">★ ${st}/${n * 3}</span></span></span></button>`; };
        S0.body.innerHTML = `<div class="pzh-box">${hero}${tabs}</div>` + (daily ? `<div class="lx-grid pzh-days">${daily}</div>` : '') + ban + `<div class="lx-grid">${SETS.map((x, i) => grp(x) === cur ? card(i) : '').join('')}</div>`;
        S0.body.onclick = e => {
          const tb = e.target.closest('[data-cat]'); if (tb) { cur = tb.dataset.cat; try { SFX.tap && SFX.tap(); } catch (x) {} home(); return; }
          const c = e.target.closest('[data-cont]'); if (c) { const [i, j] = c.dataset.cont.split(':').map(Number); S0.close(); startPuzzle({ pick: { i, j } }); return; }
          const dy = e.target.closest('[data-daily]'); if (dy) { S0.close(); startPuzzle({ daily: dy.dataset.daily }); return; }
          const st = e.target.closest('[data-set]'); if (st) { try { SFX.tap && SFX.tap(); } catch (x) {} gridOf(+st.dataset.set); }
        };
      };
      const gridOf = i => {
        const s = SETS[i]; S0.back.hidden = false; S0.title.textContent = L(s.title); S0.body.className = 'lesson-list';
        S0.body.innerHTML = PZBook.ghead({ badge: badge(s), name: L(s.title), desc: L(s.short), chips: [(TS_CAT[lang] || TS_CAT.en)[grp(s)], PZBook.t('count', { n: s.problems.length })], tier: tier(s, i) }) + `<div id="tsGrid" class="pb-grid">${PZBook.grid({ recs: recsOf(i) })}</div>`;
        ShogiLX.tsThumbs(S0.body.querySelector('#tsGrid'), B.problems(i));
        S0.body.parentNode.scrollTop = 0;
        S0.body.onclick = e => { const b = e.target.closest('#tsGrid button[data-j]'); if (!b) return; if (b.getAttribute('aria-disabled')) { toast(PZBook.t('locked')); return; } S0.close(); startPuzzle({ pick: { i, j: +b.dataset.j } }); };
      };
      S0.back.onclick = () => home();
      home();
    }).catch(() => { S0.body.textContent = '⚠'; });
  }
  function lessonBook(g) {
    const S0 = bookSheet(lsx('lsT')); lxHead(S0, g, lsx('lsT'));
    Promise.all([needBooks(), AtlasLessons.data('shogi')]).then(([, D]) => {
      if (!window.ShogiLX) return S0.body.textContent = '⚠';
      let pr = {}; try { pr = JSON.parse(localStorage.getItem('shogi-kaya-lessons-v1') || '{}') || {}; } catch (e) {}
      const L = o => !o ? '' : typeof o === 'string' ? o : o[lang] || o.en || o.ja || '';
      const T = (k, v) => k === 'ls.clear' ? lsx('clear') : k === 'ls.bestPts' ? lsx('best').replace('{p}', v && v.p) : k === 'ls.new' ? lsx('nw') : k;
      const go = () => ShogiLX.lessons({ lang: () => lang, L, t: T, grades: D.ls.grades, rules: [], prog: id => pr[id] });
      go();
      S0.body.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || e.target.closest('[data-lx]')) return; const i = +b.dataset.i; if (i < 0) return; S0.close(); startLesson3D('list', String(i)); };
    }).catch(() => { S0.body.textContent = '⚠'; });
  }
  // 問題一覧 on the 3D table (2026-11-11): in the lesson list's look (.bksheet) — the guide character over the total, the
  // chapter tabs (the game's own: リバーシ レベル別・テーマ別・特選), each set a card (its icon, a small board of its first
  // problem, its aim, the progress) → the set's problems (stars; stages still locked greyed) → that problem here
  const pzMini = cells => { const c = String(cells || ''); if (c.length < 64) return ''; let o = '<svg viewBox="0 0 84 84" aria-hidden="true"><rect width="84" height="84" rx="6" fill="#2f8f5b"/>';
    for (let k = 1; k < 8; k++) o += `<path d="M${2 + k * 10} 2V82M2 ${2 + k * 10}H82" stroke="#1f6b42" stroke-width=".8"/>`;
    for (let q = 0; q < 64; q++) if (c[q] === '1' || c[q] === '2') o += `<circle cx="${7 + (q & 7) * 10}" cy="${7 + (q >> 3) * 10}" r="4.1" fill="${c[q] === '1' ? '#17181c' : '#f6f2e6'}"${c[q] === '2' ? ' stroke="#bdb6a2" stroke-width=".6"' : ''}/>`;
    return o + '</svg>'; };
  function puzzleSheet(g) {
    if (g.id === 'shogi' && AtlasPuzzles.book) return tsumeBook(g);
    if (!window.AtlasPuzzles || !AtlasPuzzles.sets) return startPlay('full', 'puzzle', 'list');
    const S0 = bookSheet(t('bv.pzList')), TK = 'atlas-pztab-' + g.id, GD = (AtlasPuzzles.G || {})[g.id] || {};
    let sets = null, cats = null, cur = null;
    const STAR = n => '★★★'.slice(0, n) + '☆☆☆'.slice(n);
    const showSets = () => {
      S0.back.hidden = true; S0.title.textContent = t('bv.pzList');
      const done = x => x.recs.filter(v => v > 0).length, all = sets.reduce((a, x) => a + x.recs.length, 0), got = sets.reduce((a, x) => a + done(x), 0);
      const C = cats ? cats.cats.filter(c => sets.some(x => x.cat === c.k)) : [];
      if (C.length && !C.some(c => c.k === cur)) { try { cur = localStorage.getItem(TK); } catch (e) {} if (!C.some(c => c.k === cur)) cur = C[0].k; }
      const cc = C.find(c => c.k === cur), list = cc ? sets.filter(x => x.cat === cur) : sets;
      const nm = (GD.name && (GD.name[lang] || GD.name.en)) || '';
      const hero = `<div class="pzh-hero">${GD.guide ? `<img class="pzh-ch" src="${GD.guide}" alt="">` : ''}<div class="pzh-tx"><small>${esc(nm)}</small><b>${esc(t('bv.pzList'))}</b><span class="pzh-bar"><i style="width:${all ? Math.round(got * 100 / all) : 0}%"></i></span><span class="pzh-n">${got} / ${all}</span></div></div>`;
      const tabs = C.length > 1 ? `<div class="lx-tabs" data-n="${C.length}">${C.map(c => { const xs = sets.filter(x => x.cat === c.k), d = xs.reduce((a, x) => a + done(x), 0), n = xs.reduce((a, x) => a + x.recs.length, 0); return `<button type="button" data-cat="${c.k}" class="${c.k === cur ? 'sel' : ''}"><span class="ic pzh-ic">${c.icon}</span><span class="nm">${esc(c.name)}</span><span class="ct${d >= n ? ' ok' : ''}">${d}/${n}</span><span class="cb"><i style="width:${n ? Math.round(d * 100 / n) : 0}%"></i></span></button>`; }).join('')}</div>` : '';
      const ban = cc ? `<div class="lx-banner"><span class="ic pzh-ic">${cc.icon}</span><div class="tx"><b>${esc(cc.name)}</b><small>${esc(cc.desc || '')}</small></div></div>` : '';
      const card = x => { const d = done(x), n = x.recs.length, full = d >= n, st = x.recs.reduce((a, v) => a + v, 0); const th = /^fen:/.test(x.board || '') ? (window.AtlasMini ? AtlasMini.chess(x.board.slice(4)) : '') : /^peg:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.peg ? AtlasMini.peg(x.board.slice(4)) : '') : /^dm:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.diamond ? AtlasMini.diamond(x.board.slice(3)) : '') : /^gm:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.gomoku ? AtlasMini.gomoku(...x.board.slice(3).split('|')) : '') : /^go:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.go ? (o => AtlasMini.go(o.s, o.v))(JSON.parse(x.board.slice(3))) : '') : /^hx:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.hex ? AtlasMini.hex(JSON.parse(x.board.slice(3))) : '') : /^c4:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.connect4 ? AtlasMini.connect4(x.board.slice(3)) : '') : /^am:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.amazons ? AtlasMini.amazons(JSON.parse(x.board.slice(3))) : '') : /^dt:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.dots ? AtlasMini.dots(JSON.parse(x.board.slice(3))) : '') : /^mm:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.morris ? AtlasMini.morris(JSON.parse(x.board.slice(3))) : '') : /^fg:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.foxgeese ? AtlasMini.foxgeese(JSON.parse(x.board.slice(3))) : '') : /^kn:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.konane ? AtlasMini.konane(JSON.parse(x.board.slice(3))) : '') : /^fa:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.fanorona ? AtlasMini.fanorona(JSON.parse(x.board.slice(3))) : '') : /^ag:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.agon ? AtlasMini.agon(JSON.parse(x.board.slice(3))) : '') : /^lt:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.latrunculi ? AtlasMini.latrunculi(JSON.parse(x.board.slice(3))) : '') : /^ug:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.ugolki ? AtlasMini.ugolki(JSON.parse(x.board.slice(3))) : '') : /^tf:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.tafl ? AtlasMini.tafl(JSON.parse(x.board.slice(3))) : '') : /^mc:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.mancala ? AtlasMini.mancala(JSON.parse(x.board.slice(3))) : '') : /^ck:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.checkers ? AtlasMini.checkers(JSON.parse(x.board.slice(3))) : '') : /^xq:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.xiangqi ? AtlasMini.xiangqi(x.board.slice(3)) : '') : /^bg:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.backgammon ? AtlasMini.backgammon(x.board.slice(3)) : '') : /^ut:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.uttt ? AtlasMini.uttt(JSON.parse(x.board.slice(3))) : '') : /^bt:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.breakthrough ? AtlasMini.breakthrough(JSON.parse(x.board.slice(3))) : '') : pzMini(x.board);
        return `<button type="button" class="lx-card${full ? ' done' : ''}" data-set="${x.key}">${th ? `<span class="lx-th">${th}</span>` : ''}<span class="lx-tx"><span class="lx-top">${x.icon ? `<span class="pzh-ic sm">${x.icon}</span>` : ''}<span class="lx-st${full ? ' ok' : d ? ' so' : ' new'}">${full ? '✓' : d ? d + '/' + n : 'NEW'}</span></span><span class="lx-t">${esc(x.title)}</span>${x.desc ? `<span class="lx-desc">${esc(x.desc)}</span>` : ''}<span class="pzh-row"><span class="pzh-bar"><i style="width:${Math.round(d * 100 / n)}%"></i></span><span class="pzh-st">★ ${st}/${n * 3}</span></span></span></button>`; };
      S0.body.className = 'lesson-list lx-on';
      S0.body.innerHTML = `<div class="pzh-box">${hero}${tabs}</div>` + ban + `<div class="lx-grid">${list.map(card).join('')}</div>`;
    };
    // a set's problems (2026-11-13): a header like the list's (the set's picture, its aim, the progress), then a tile per problem with
    // its own small board, the number and the stars (stages still locked greyed)
    let PB = null; if (AtlasPuzzles.book) AtlasPuzzles.book(g.id).then(b => { PB = b; }).catch(() => {});
    const thumbOf = P => !P ? '' : P.s && typeof P.s.b === 'string' && P.s.b.length === 81 && /^[.xo]+$/.test(P.s.b) ? (window.AtlasMini && AtlasMini.uttt ? AtlasMini.uttt(P.s) : '') : P.s && typeof P.s.b === 'string' && Array.isArray(P.look) && P.f != null && /^[.wb]+$/.test(P.s.b) ? (window.AtlasMini && AtlasMini.breakthrough ? AtlasMini.breakthrough(P.s) : '') : P.lk && P.e != null ? (window.AtlasMini && AtlasMini.dots ? AtlasMini.dots({ n: P.n, e: P.e, o: P.o }) : '') : P.mv && P.s ? (window.AtlasMini && AtlasMini.morris ? AtlasMini.morris({ v: P.mv, b: P.s.b }) : '') : P.fen ? (window.AtlasMini ? AtlasMini.chess(P.fen) : '') : P.p && P.b ? (window.AtlasMini && AtlasMini.peg ? AtlasMini.peg(P.b + ':' + P.p + ':' + P.t) : '') : typeof P.b === 'string' && P.b.length === 121 && Array.isArray(P.t) ? (window.AtlasMini && AtlasMini.diamond ? AtlasMini.diamond(P.b + ':' + P.t.join(',')) : '') : P.b != null && P.w != null && P.side ? (window.AtlasMini && AtlasMini.gomoku ? AtlasMini.gomoku(P.b, P.w) : '') : P.s && P.goal ? (window.AtlasMini && AtlasMini.go ? AtlasMini.go(P.s, P.view || null) : '') : P.s && P.s.b && P.s.n ? (window.AtlasMini && AtlasMini.hex ? AtlasMini.hex(P.s) : '') : typeof P.moves === 'string' && /^[1-7]*$/.test(P.moves) ? (window.AtlasMini && AtlasMini.connect4 ? AtlasMini.connect4(P.moves) : ''): !P.s && Array.isArray(P.b) && P.b.length === 14 ? (window.AtlasMini && AtlasMini.mancala ? AtlasMini.mancala(P) : '') : P.s && P.s.b && P.s.v ? (window.AtlasMini && AtlasMini.tafl ? AtlasMini.tafl(P.s) : '') : P.s && P.s.b && String(P.s.b).length === 100 ? (window.AtlasMini && AtlasMini.amazons ? AtlasMini.amazons(P.s) : ''): P.s && P.s.b && P.g && String(P.s.b).length === 49 ? (window.AtlasMini && AtlasMini.foxgeese ? AtlasMini.foxgeese(P.s) : '') : P.s && typeof P.s.b === 'string' && P.s.b.length === 64 && P.s.hand && P.s.rule ? (window.AtlasMini && AtlasMini.latrunculi ? AtlasMini.latrunculi(P.s) : '') : P.s && typeof P.s.b === 'string' && P.s.b.length === 91 && /^[.wWbBxXyY]+$/.test(P.s.b) ? (window.AtlasMini && AtlasMini.agon ? AtlasMini.agon(P.s) : '') : P.s && typeof P.s.b === 'string' && P.a != null && P.s.n != null && P.s.b.length === 64 && /^[.bw]+$/.test(P.s.b) ? (window.AtlasMini && AtlasMini.ugolki ? AtlasMini.ugolki(P.s) : '') : P.s && typeof P.s.b === 'string' && P.a != null && /^[.bw]+$/.test(P.s.b) ? (window.AtlasMini && AtlasMini.konane ? AtlasMini.konane(P.s) : '') : P.s && typeof P.s.b === 'string' && P.s.b.length === 45 && P.answer ? (window.AtlasMini && AtlasMini.fanorona ? AtlasMini.fanorona(P.s) : ''): P.s && P.s.b && P.n ? (window.AtlasMini && AtlasMini.checkers ? AtlasMini.checkers(P.s) : '') : typeof P.s === 'string' && P.n && / [wb]$/.test(P.s) ? (window.AtlasMini && AtlasMini.xiangqi ? AtlasMini.xiangqi(P.s) : '') : typeof P.pos === 'string' && P.pos.length === 52 ? (window.AtlasMini && AtlasMini.backgammon ? AtlasMini.backgammon({ pos: P.side === 1 ? P.pos.slice(26) + P.pos.slice(0, 26) : P.pos, dice: P.kind === 'cube' ? null : P.dice }) : '') : P.cells ? pzMini(P.cells) : '';
    const showSet = k => { const x = sets.find(y => String(y.key) === String(k)); if (!x) return; S0.back.hidden = false; S0.title.textContent = x.title;
      const list = PB ? PB.problems(x.key) : [], done = x.recs.filter(v => v > 0).length, st = x.recs.reduce((a, v) => a + v, 0), th0 = /^fen:/.test(x.board || '') ? (window.AtlasMini ? AtlasMini.chess(x.board.slice(4)) : '') : /^peg:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.peg ? AtlasMini.peg(x.board.slice(4)) : '') : /^dm:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.diamond ? AtlasMini.diamond(x.board.slice(3)) : '') : /^gm:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.gomoku ? AtlasMini.gomoku(...x.board.slice(3).split('|')) : '') : /^go:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.go ? (o => AtlasMini.go(o.s, o.v))(JSON.parse(x.board.slice(3))) : '') : /^hx:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.hex ? AtlasMini.hex(JSON.parse(x.board.slice(3))) : '') : /^c4:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.connect4 ? AtlasMini.connect4(x.board.slice(3)) : '') : /^am:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.amazons ? AtlasMini.amazons(JSON.parse(x.board.slice(3))) : '') : /^dt:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.dots ? AtlasMini.dots(JSON.parse(x.board.slice(3))) : '') : /^mm:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.morris ? AtlasMini.morris(JSON.parse(x.board.slice(3))) : '') : /^fg:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.foxgeese ? AtlasMini.foxgeese(JSON.parse(x.board.slice(3))) : '') : /^kn:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.konane ? AtlasMini.konane(JSON.parse(x.board.slice(3))) : '') : /^fa:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.fanorona ? AtlasMini.fanorona(JSON.parse(x.board.slice(3))) : '') : /^ag:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.agon ? AtlasMini.agon(JSON.parse(x.board.slice(3))) : '') : /^lt:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.latrunculi ? AtlasMini.latrunculi(JSON.parse(x.board.slice(3))) : '') : /^ug:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.ugolki ? AtlasMini.ugolki(JSON.parse(x.board.slice(3))) : '') : /^tf:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.tafl ? AtlasMini.tafl(JSON.parse(x.board.slice(3))) : '') : /^mc:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.mancala ? AtlasMini.mancala(JSON.parse(x.board.slice(3))) : '') : /^ck:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.checkers ? AtlasMini.checkers(JSON.parse(x.board.slice(3))) : '') : /^xq:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.xiangqi ? AtlasMini.xiangqi(x.board.slice(3)) : '') : /^bg:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.backgammon ? AtlasMini.backgammon(x.board.slice(3)) : '') : /^ut:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.uttt ? AtlasMini.uttt(JSON.parse(x.board.slice(3))) : '') : /^bt:/.test(x.board || '') ? (window.AtlasMini && AtlasMini.breakthrough ? AtlasMini.breakthrough(JSON.parse(x.board.slice(3))) : '') : pzMini(x.board);
      S0.body.className = 'lesson-list lx-on lvs-l';
      S0.body.innerHTML = `<div class="pzs-head">${th0 ? `<span class="pzs-hth">${th0}</span>` : ''}<span class="pzs-htx"><b>${esc(x.title)}</b>${x.desc ? `<small>${esc(x.desc)}</small>` : ''}<span class="pzh-row"><span class="pzh-bar"><i style="width:${x.recs.length ? Math.round(done * 100 / x.recs.length) : 0}%"></i></span><span class="pzh-n">${done}/${x.recs.length} · ★${st}/${x.recs.length * 3}</span></span></span></div>`
        + `<div class="pzs-grid pzh-grid pzs-img">${x.recs.map((v, j) => `<button type="button" data-i="${x.key}" data-j="${j}" class="pzs-c${v ? ' ok' : ''}" ${x.open[j] ? '' : 'disabled'}>${x.open[j] && list[j] ? `<span class="pzs-th">${thumbOf(list[j])}</span>` : ''}<b>${j + 1}</b><small>${x.open[j] ? STAR(v) : '🔒'}</small></button>`).join('')}</div>`;
      const nx = S0.body.querySelector('.pzs-c:not(.ok):not(:disabled)'); if (nx) nx.scrollIntoView({ block: 'center' }); };
    Promise.all([AtlasPuzzles.sets(g.id, lang), AtlasPuzzles.cats ? AtlasPuzzles.cats(g.id, lang).catch(() => null) : null]).then(([S, C]) => { sets = S; cats = C; showSets(); }).catch(() => { S0.body.textContent = '⚠'; });
    S0.back.onclick = () => { try { SFX.tap && SFX.tap(); } catch (x) {} showSets(); };
    S0.body.onclick = e => {
      const tb = e.target.closest('[data-cat]'); if (tb) { cur = tb.dataset.cat; try { localStorage.setItem(TK, cur); SFX.tap && SFX.tap(); } catch (x) {} return showSets(); }
      const st = e.target.closest('[data-set]'); if (st) { try { SFX.tap && SFX.tap(); } catch (x) {} return showSet(st.dataset.set); }
      const c = e.target.closest('[data-j]'); if (c && !c.disabled) { S0.close(); startPuzzle({ pick: { i: +c.dataset.i, j: +c.dataset.j } }); }
    };
  }
  // レッスン・定跡の一覧 on the 3D table (2026-11-11): one look for every game, in the portal's fonts and colours — a tab per
  // chapter (done / all), the chapter's banner, then cards (a small board when the game gives one, the step, the title, its
  // aim, the record). 将棋のレッスン keeps the full game's own cards (their boards) under the same styles (index.html .bksheet).
  function lessonSheet(g, kind) {
    if (g.id === 'shogi' && kind !== 'open' && window.AtlasLessons && AtlasLessons.data) return lessonBook(g);
    const XA = window.Atlas3D && Atlas3D[g.id] && Atlas3D[g.id].lsList ? Atlas3D[g.id] : null;   // (a game on its own page — 麻雀 riichi, 2026-11-28: its rules course / lessons listed here, opened there: adapter.lsList · lsTitle · ext)
    if (!window.AtlasLessons && !XA) return startPlay('full', 'lesson', kind);
    const TTL = XA && XA.lsTitle ? XA.lsTitle(kind, lang) : t(kind === 'open' ? 'bv.lsOp' : 'bv.ls');
    const S0 = bookSheet(TTL); lxHead(S0, g, TTL); const TK = 'atlas-lxtab-' + g.id + '-' + (kind === 'open' ? 'o' : 'l');
    (XA ? XA.lsList(kind, lang) : AtlasLessons.lite ? barWait(AtlasLessons.list(g.id, kind === 'open' ? 'open' : 'lesson', lang), g) : AtlasLessons.list(g.id, kind === 'open' ? 'open' : 'lesson', lang)).then(items => {
      const cats = []; items.forEach((x, i) => { x.i = i; const k = x.cat || ''; let c = cats.find(y => y.k === k); if (!c) cats.push(c = { k, name: x.catName || '', items: [] }); c.items.push(x); });
      let cur = null; try { cur = localStorage.getItem(TK); } catch (e) {}
      if (!cats.some(c => c.k === cur)) { const c = cats.find(c => c.items.some(x => x.st !== 'pass')) || cats[0]; cur = c ? c.k : ''; }
      const draw = () => {
        const c = cats.find(y => y.k === cur) || cats[0]; if (!c) { S0.body.textContent = '—'; return; }
        const pass = x => x.st === 'pass', dn = y => y.items.filter(pass).length;
        const tabs = cats.length > 1 ? `<div class="lx-tabs${cats.length > 4 ? ' many' : ''}" data-n="${cats.length}">${cats.map(y => `<button type="button" data-cat="${esc(y.k)}" class="${y.k === c.k ? 'sel' : ''}"><span class="nm">${esc(y.name || '—')}</span><span class="ct${dn(y) >= y.items.length ? ' ok' : ''}">${dn(y)}/${y.items.length}</span><span class="cb"><i style="width:${y.items.length ? Math.round(dn(y) * 100 / y.items.length) : 0}%"></i></span></button>`).join('')}</div>` : '';
        const ban = `<div class="lx-banner"><div class="tx"><b>${esc(c.name || TTL)}</b></div><div class="pg"><small>${dn(c)} / ${c.items.length} ✓</small></div></div>`;
        const card = x => `<button type="button" class="lx-card${pass(x) ? ' done' : ''}${x.svg ? '' : ' nth'}" data-k="${esc(x.key)}" data-full="${x.full ? 1 : ''}">${x.svg ? `<span class="lx-th">${x.svg}</span>` : ''}<span class="lx-tx"><span class="lx-top"><span class="lx-no">${esc(x.tag || String(c.items.indexOf(x) + 1))}</span><span class="lx-st${pass(x) ? ' ok' : x.st === 'try' ? ' so' : ' new'}">${pass(x) ? '✓' : x.st === 'try' ? '…' : 'NEW'}</span></span><span class="lx-t">${esc(x.title)}</span>${x.sub ? `<span class="lx-sub">${esc(x.sub)}</span>` : ''}${x.desc ? `<span class="lx-desc">${esc(x.desc)}</span>` : ''}</span></button>`;
        S0.body.className = 'lesson-list lx-on';
        S0.body.innerHTML = tabs + ban + `<div class="lx-grid">${c.items.map(card).join('')}</div>`;
        const sb = S0.body.querySelector('.lx-tabs .sel'); if (sb) { const tb = sb.parentNode; if (tb.scrollWidth > tb.clientWidth) tb.scrollLeft = Math.max(0, sb.offsetLeft - (tb.clientWidth - sb.offsetWidth) / 2); }
      };
      draw();
      S0.body.onclick = e => {
        const tb = e.target.closest('[data-cat]'); if (tb) { cur = tb.dataset.cat; try { localStorage.setItem(TK, cur); SFX.tap && SFX.tap(); } catch (x) {} draw(); S0.body.parentNode.scrollTop = 0; return; }
        const b = e.target.closest('[data-k]'); if (!b) return; S0.close();
        if (XA) { XA.ext('lesson', { id: b.dataset.k }); return; }
        if (b.dataset.full) startPlay('full', 'lesson', kind); else startLesson3D(kind, b.dataset.k);
      };
    }).catch(() => { S0.body.textContent = '⚠'; });
  }
  // character-guided rules on the 3D table (atlas/rules/<id>.js)
  let rulesFromList = false;
  function startRules(fromList) {
    if (window.AtlasMissions) AtlasMissions.page('rules');
    if (renderPlace.close) renderPlace.close();
    rulesFromList = fromList === true;
    if (pend3d) { pend3d.then(() => startRules(fromList)); return; }   // the board isn't on the table yet
    const g = bvGame; stopSession();
    try { localStorage.setItem('aicoding-' + g.id + '-rules-seen', '1'); } catch (e) {}   // (2026-11-17: opening the 3D rules course counts as 学んだ for every game — some courses never set it)
    $('bv').classList.add('playing', 'rules'); $('endc').classList.remove('on');
    session = AtlasRules[g.id].start({ el: $('gl'), Table3D, lang, panel: $('bv'),
      onStart: () => { stopSession(); if (!FULL_SKIN[g.id] && !(window.Atlas3D && Atlas3D[g.id])) { location.href = '../' + g.href; return; } startPlay(Atlas3D[g.id] && Atlas3D[g.id].table ? 'table' : undefined); },   // (a game without a table or a full skin: its own page)
      onExit: () => { if (rulesFromList) { rulesFromList = false; closeBoard(); } else openBoard(g.id); } });   // back: to the game list when started from there, else to the chabudai (settings card)
    if (session.panel && window.ResizeObserver) new ResizeObserver(fitStage).observe(session.panel);
    fitStage();
  }
  // phones turned sideways on the table of a game with the 2D landscape spec: offer the full game (once per game per visit)
  const LANDFULL = new Set(['backgammon', 'mancala', 'ur', 'senet', 'fanorona', 'alquerque']), landMQ = matchMedia('(orientation: landscape) and (pointer: coarse) and (max-height: 520px)');
  function landNudge() {
    const g = bvGame; if (!g || !LANDFULL.has(g.id) || !FULL_SKIN[g.id] || !landMQ.matches || !$('bv').classList.contains('on') || $('ov').classList.contains('on')) return;
    try { if (sessionStorage.getItem('atlas-landq-' + g.id)) return; sessionStorage.setItem('atlas-landq-' + g.id, '1'); } catch (e) {}
    openSheet(`<p style="font-size:15px;line-height:1.6;margin:0 0 14px">${esc(t('bv.landQ'))}</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn ghost" data-k>${esc(t('bv.landKeep'))}</button><button class="btn" data-f>${esc(t('bv.full'))} ▶</button></div>`);
    $('sheet').querySelector('[data-k]').onclick = closeSheet;
    $('sheet').querySelector('[data-f]').onclick = () => { closeSheet(); goFull('../' + g.href + '?skin=atlas'); };
  }
  landMQ.addEventListener('change', () => setTimeout(landNudge, 400));
  function closeBoard() { olClose(); if (flyDrop) flyDrop(); if (renderPlace.close) renderPlace.close(); stopSession(); $('bv').classList.remove('on', 'playing'); document.body.style.overflow = ''; history.replaceState(history.state, '', '#' + page); render(page); }
  $('bvClose').onclick = () => rtLeaveAsk(closeBoard);
  // PC: the header's icons go into the 3D view while it is open (the same buttons, moved: their handlers come along) and back
  // when it closes; the × closes the view, or quits the game / rules tour being played (2026-11-10)
  { const bv = $('bv'), top = $('bvTop'), X = $('bvX'), MQ = matchMedia('(hover:hover) and (pointer:fine) and (min-width:900px)');
    const ids = ['coinPill', 'optBtn', 'optPop', 'langPop'];
    let home = null;
    const sync = () => {
      const on = bv.classList.contains('on') && MQ.matches;
      if (on === bv.classList.contains('bvt')) return;
      bv.classList.toggle('bvt', on);
      if (on) { if (!home) home = $('homeBtn'); ids.forEach(id => { const e = $(id); if (e) top.insertBefore(e, X); }); }
      else if (home) ids.forEach(id => { const e = $(id); if (e) home.before(e); });
      const sv = $('bvSave'); if (sv) { if (on) top.insertBefore(sv, top.firstChild); else $('bvQuit').after(sv); }   // (途中セーブ, a game with no bar: セーブ at the left of the icon row)
    };
    X.onclick = () => { if (bv.classList.contains('playing')) $('bvQuit').click(); else closeBoard(); };
    new MutationObserver(sync).observe(bv, { attributes: true, attributeFilter: ['class'] });
    MQ.addEventListener ? MQ.addEventListener('change', sync) : MQ.addListener(sync); sync(); }
  window.AtlasBoard = { open: id => openBoard(id), close: closeBoard, ready: id => !window.AtlasLazy || AtlasLazy.loaded(id) };   // ヒストリア (opened from the game list) puts that game's board on the table first
  // the room's time of day (auto = by the clock)
  const TOD = { ja: ['自動', '朝', '昼', '夕方', '夜'], en: ['Auto', 'Morning', 'Day', 'Evening', 'Night'], zh: ['自动', '早晨', '白天', '傍晚', '夜晚'], ko: ['자동', '아침', '낮', '저녁', '밤'], es: ['Auto', 'Mañana', 'Día', 'Tarde', 'Noche'], fr: ['Auto', 'Matin', 'Jour', 'Soir', 'Nuit'], pt: ['Auto', 'Manhã', 'Dia', 'Tarde', 'Noite'], de: ['Auto', 'Morgen', 'Tag', 'Abend', 'Nacht'], hi: ['ऑटो', 'सुबह', 'दिन', 'शाम', 'रात'], ar: ['تلقائي', 'صباح', 'نهار', 'مساء', 'ليل'], ru: ['Авто', 'Утро', 'День', 'Вечер', 'Ночь'], 'zh-TW': ['自動', '早晨', '白天', '傍晚', '夜晚'], id: ['Otomatis', 'Pagi', 'Siang', 'Sore', 'Malam'], tr: ['Otomatik', 'Sabah', 'Gündüz', 'Akşam', 'Gece'] };
  function renderTod() {
    const btn = $('bvTodBtn'), menu = $('bvTodMenu'); if (!btn) return;
    const L = TOD[lang] || TOD.en, K = ['auto', 'morning', 'day', 'evening', 'night'], cur = (window.Table3D && Table3D.timeOfDayPick) ? Table3D.timeOfDayPick() : 'auto';
    const SW = { auto: 'conic-gradient(#ffd36b 0 25%,#ffe9a8 0 50%,#ff9d6b 0 75%,#3b4a8a 0)', morning: 'linear-gradient(#ffe7b0,#ffc9a0)', day: 'linear-gradient(#bfe6ff,#7fc8ff)', evening: 'linear-gradient(#ffb36b,#e0607a)', night: 'linear-gradient(#3b4a8a,#151a3a)' };
    $('bvTodLb').textContent = L[K.indexOf(cur)];
    menu.innerHTML = K.map((v, i) => `<button type="button" role="option" data-v="${v}" class="${v === cur ? 'on' : ''}" aria-selected="${v === cur}"><span class="sw" style="background:${SW[v]}"></span>${L[i]}</button>`).join('');
    const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.onclick = e => { e.stopPropagation(); const open = menu.hidden; menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); const pm = $('bvPlMenu'); if (open && pm && !pm.hidden) { if (renderPlace.close) renderPlace.close(); else pm.hidden = true; } };   // (closing the place panel through its own close() also slides the board back: hiding it alone left the camera aside)
    menu.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); close(); if (window.Table3D && Table3D.setTimeOfDay) Table3D.setTimeOfDay(b.dataset.v); renderTod(); });
    if (!renderTod.bound) { renderTod.bound = 1; document.addEventListener('click', () => { const m = $('bvTodMenu'); if (m && !m.hidden) { m.hidden = true; $('bvTodBtn').setAttribute('aria-expanded', 'false'); } }); document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $('bvTodMenu'); if (m && !m.hidden) { m.hidden = true; $('bvTodBtn').setAttribute('aria-expanded', 'false'); } } }); }
  }
  renderTod();
  /* ---------- the place (table design) and 明るさ: the board view's chip + panel, and the きせかえ tab's テーブル ---------- */
  function placeHtml(big) {
    const X = P3(); if (!X) return '';
    const k = X.table(), b = X.bright(), names = X.PLACES.name[lang] || X.PLACES.name.en, B = X.placeUi('b', lang);
    return `<div class="plp${big ? ' big' : ''}"><div class="plh">${esc(X.placeUi('place', lang))}<small>${esc(names[k])}</small></div>
      <div class="plrow" role="group">${names.map((n, i) => (X.placeOff || []).includes(i) ? '' : `<button type="button" class="plcb" data-k="${i}" aria-pressed="${i === k}"><img src="${X.placeThumb(i)}" alt="" loading="lazy" width="160" height="107"><span>${esc(n)}</span></button>`).join('')}</div>
      ${boardRowHtml(big)}${pieceRowHtml(big)}
      <div class="plh">${esc(X.placeUi('bright', lang))}</div>
      <div class="plbr" role="group">${B.map((n, i) => `<button type="button" data-b="${i}" aria-pressed="${i === b}"><i></i>${esc(n)}</button>`).join('')}</div>${big || k === 1 ? '' : todRowHtml()}</div>`;
  }
  // 時間帯 (the room's time of day): in the same panel as the place, under 明るさ (the board view's one chip opens both; 2D準拠 has none)
  const TODH = { ja: '時間帯', en: 'Time of day', zh: '时间段', 'zh-TW': '時段', ko: '시간대', es: 'Hora del día', fr: 'Moment de la journée', pt: 'Hora do dia', de: 'Tageszeit', hi: 'दिन का समय', ar: 'وقت اليوم', ru: 'Время суток', id: 'Waktu', tr: 'Günün saati' };
  const TODK = ['auto', 'morning', 'day', 'evening', 'night'], TODSW = { auto: 'conic-gradient(#ffd36b 0 25%,#ffe9a8 0 50%,#ff9d6b 0 75%,#3b4a8a 0)', morning: 'linear-gradient(#ffe7b0,#ffc9a0)', day: 'linear-gradient(#bfe6ff,#7fc8ff)', evening: 'linear-gradient(#ffb36b,#e0607a)', night: 'linear-gradient(#3b4a8a,#151a3a)' };
  function todRowHtml() {
    const L = TOD[lang] || TOD.en, cur = (window.Table3D && Table3D.timeOfDayPick) ? Table3D.timeOfDayPick() : 'auto';
    return `<div class="plh pltodh">${esc(TODH[lang] || TODH.en)}<small>${esc(L[TODK.indexOf(cur)])}</small></div>
      <div class="plbr pltod" role="group">${TODK.map((v, i) => `<button type="button" data-t="${v}" aria-pressed="${v === cur}"><i style="background:${TODSW[v]}"></i>${esc(L[i])}</button>`).join('')}</div>`;
  }
  // 盤: the game on the table has more than one 3D board (Table3D.BOARDS: chess, go, gomoku, backgammon, agon) → its boards
  // as a row of their own, under the places (the board view's panel only; the きせかえ tab has no game)
  function boardRowHtml(big) {
    const X = P3(), B = !big && bvGame && X && X.BOARDS && X.BOARDS[bvGame.id]; if (!B || B.list.length < 2 || B.inGame) return '';   // (inGame: the board is picked as the game starts — カーリングリバーシ 2026-12-09) (a single board: no row — フリックリンクス picks its course in the game, 2026-12-05)
    const k = B.get();
    return `<div class="plh">${esc(X.placeUi('board', lang))}<small>${esc(X.boardName(k, lang, bvGame.id))}</small></div>
      <div class="plrow plbd" role="group">${B.list.map(v => `<button type="button" class="plcb" data-bd="${v}" aria-pressed="${v === k}"><img src="${X.boardThumb(bvGame.id, v)}" alt="" loading="lazy" width="160" height="107"><span>${esc(X.boardName(v, lang, bvGame.id))}</span></button>`).join('')}</div>`;
  }
  // 駒: the game's 3D figures come in sets (Table3D.PIECES: amazons) → a row under 盤, the same tiles (a figure on a dark plate)
  function pieceRowHtml(big) {
    const X = P3(), P = !big && bvGame && X && X.PIECES && X.PIECES[bvGame.id];
    // 駒の色 (backgammon, 2026-11-11): each player's colour, two rows of swatches
    const CC = !big && bvGame && X && X.CKCOL && X.CKCOL[bvGame.id];
    if (!P && CC) {
      const cur = CC.get();
      return `<div class="plh">${esc(CC.ui('head', lang))}<small>${esc(CC.name(cur[0], lang))} / ${esc(CC.name(cur[1], lang))}</small></div>` +
        [0, 1].map(s => `<div class="plckr"><b>${esc(CC.ui(s ? 'opp' : 'you', lang))}</b><div class="plck" role="group">${CC.list.map(v => `<button type="button" data-cs="${s}" data-cc="${v}" aria-pressed="${cur[s] === v}" title="${esc(CC.name(v, lang))}"><i style="background:${CC.sw(v)}"></i><span>${esc(CC.name(v, lang))}</span></button>`).join('')}</div></div>`).join('');
    }
    if (!P) return '';
    const k = P.get();
    return `<div class="plh">${esc(X.placeUi('pieces', lang))}<small>${esc(X.pieceName(bvGame.id, k, lang))}</small></div>
      <div class="plrow plpc" role="group">${P.list.map(v => `<button type="button" class="plcb" data-pc="${v}" aria-pressed="${v === k}"><img src="${X.pieceThumb(bvGame.id, v)}" alt="" loading="lazy" width="160" height="107"><span>${esc(X.pieceName(bvGame.id, v, lang))}</span></button>`).join('')}</div>`;
  }
  function setPieces(v) {
    const X = P3(), g = bvGame; if (!X || !g || !X.PIECES || !X.PIECES[g.id] || X.PIECES[g.id].get() === v) return;
    seenLook.add(g.id + '|pc|' + X.PIECES[g.id].get());
    X.setPieces(g.id, v); rebuildTable(g, g.id + '|pc|' + v);
  }
  // a board / pieces / place shown for the first time is made then and there (its pictures drawn, its shapes built — a second or two
  // on a slow machine, the screen frozen): the loading bar in the middle of the screen first (2026-12-09 ユーザー「盤を切り替えるときに
  // 読み込みが必要な際も読み込み中のバーを出すように（画面中央に）」), painted before the work starts, then on through the pictures
  // texgen still draws after it. One seen before this visit is quick: no bar (texAfter as before, if pictures are still coming).
  const seenLook = new Set();
  function buildWithBar(g, key, build, fadeIn) {
    const first = !!key && !seenLook.has(key); if (key) seenLook.add(key);
    const h = first && window.AtlasProgress && !document.documentElement.classList.contains('bvboot') ? AtlasProgress.start({ icon: g ? artSrc(g) : '', delay: 0 }) : null;
    const bp = h && h.part(.55);
    const run = () => {
      try { build(); } catch (e) { console.warn(e); }
      if (!h) texAfter(g);
      else if (h.alive) { bp.set(1); const tp = h.part(.45); if (g && TG && TG.progress && texBusy(g.id)) texBar(tp, [g.id, 'room']).then(() => h.done(), () => h.done()); else h.done(); }
      fadeIn();
    };
    if (h) { bp.set(0); frame2().then(run); } else run();
  }
  // a game that swaps its board itself (the board picker at the start, atlas/games/icereversi.js) builds it under the same bar
  window.AtlasLookBar = (key, build) => buildWithBar(bvGame, key, build, () => {});
  // another 3D board: the shared key is written (the full game shows it too) and the board on the table is rebuilt at once
  function setBoard(v) {
    const X = P3(), g = bvGame; if (!X || !g || !X.BOARDS[g.id] || X.BOARDS[g.id].get() === v) return;
    seenLook.add(g.id + '|bd|' + X.BOARDS[g.id].get());
    X.setBoard(g.id, v); rebuildTable(g, g.id + '|bd|' + v);
  }
  function rebuildTable(g, key) {
    const m = $('bvPlMenu'); if (m && !m.hidden) placeInto(m);
    if (!glOK || !$('bv').classList.contains('on') || $('bv').classList.contains('playing')) return;
    const gl = $('gl'); clearTimeout(plFade); gl.style.transition = 'opacity .12s ease-out'; gl.style.opacity = '0';
    plFade = setTimeout(() => buildWithBar(g, key, () => { Table3D.show(g.id, ruleModel(g.id), { still: true }); Table3D.play(false); },
      () => requestAnimationFrame(() => requestAnimationFrame(() => { gl.style.transition = 'opacity .24s ease-in'; gl.style.opacity = ''; }))), 130);
  }
  // switching: a quick fade of the 3D room while it is rebuilt (no reload; the board on the table stays)
  let plFade = 0;
  function setPlace(k) {
    const X = P3(); if (!X || k === X.table()) return;
    const gl = $('gl'), vis = glOK && $('bv').classList.contains('on');
    if (!vis) { X.setTable(k); return; }
    seenLook.add('place|' + X.table());
    clearTimeout(plFade); gl.style.transition = 'opacity .16s ease-out'; gl.style.opacity = '0';
    plFade = setTimeout(() => buildWithBar(bvGame, 'place|' + k, () => X.setTable(k),
      () => requestAnimationFrame(() => requestAnimationFrame(() => { gl.style.transition = 'opacity .28s ease-in'; gl.style.opacity = ''; }))), 170);
  }
  // re-draws a place panel without losing where its rows were scrolled to (picking a place used to jump the row back to its start)
  function placeInto(root, big) {
    const rows = [...root.querySelectorAll('.plrow')].map(r => r.scrollLeft), top = root.scrollTop;
    root.innerHTML = placeHtml(big); bindPlace(root);
    root.querySelectorAll('.plrow').forEach((r, i) => { if (rows[i]) { r.scrollLeft = rows[i]; r._x0 = rows[i]; } }); if (top) root.scrollTop = top;   // (_x0: scrollGuide keeps it without reading it back)
    if (!rows.length) revealSel(root);
  }
  // opening a panel brings the chosen place (and board) into view: the rows used to open at their start (2026-11-09)
  function revealSel(root) {
    if (!root || root.hidden || !root.offsetParent) return;
    root.querySelectorAll('.plrow').forEach((r, i) => { const b = r.querySelector('[aria-pressed="true"]'); if (!b) return; const rr = r.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (r.scrollWidth > r.clientWidth + 1) r.scrollLeft += (br.left + br.width / 2) - (rr.left + rr.width / 2);
      if (!i && root.scrollHeight > root.clientHeight + 1) { const qr = root.getBoundingClientRect(), b2 = b.getBoundingClientRect(); if (b2.top < qr.top || b2.bottom > qr.bottom) root.scrollTop += (b2.top + b2.height / 2) - (qr.top + qr.height / 2); } });
  }
  function bindPlace(root) {
    root.querySelectorAll('.plcb').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.bd) setBoard(b.dataset.bd); else if (b.dataset.pc) setPieces(b.dataset.pc); else setPlace(+b.dataset.k); });
    root.querySelectorAll('.plck button[data-cc]').forEach(b => b.onclick = e => { e.stopPropagation(); const X = P3(), g = bvGame, CC = X && g && X.CKCOL && X.CKCOL[g.id]; if (!CC) return; CC.set(+b.dataset.cs, b.dataset.cc); rebuildTable(g); });
    root.querySelectorAll('.plbr button[data-b]').forEach(b => b.onclick = e => { e.stopPropagation(); P3().setBright(+b.dataset.b); });
    root.querySelectorAll('.plbr button[data-t]').forEach(b => b.onclick = e => { e.stopPropagation(); if (window.Table3D && Table3D.setTimeOfDay) Table3D.setTimeOfDay(b.dataset.t); renderTod(); const m = $('bvPlMenu'); if (m && !m.hidden) placeInto(m); });
  }
  // PC: while the panel is open the board slides aside (a shift lens, like ヒストリア), so the new place is seen at once
  let plShift = false;
  function aside(on) {
    if (!on && !plShift) return; plShift = on;
    if (!on && window.Historia && Historia.on) return;   // (ヒストリア has taken the lens over)
    if (!glOK || !window.Table3D || !Table3D.setShift || matchMedia('(max-width:760px)').matches) return;
    const w = on ? $('bvPlMenu').offsetWidth + 28 : 0, rtl = document.documentElement.dir === 'rtl'; const left = $('bv').classList.contains('bvt');   // PC: the panel opens on the left (top-left buttons), so the board moves right
    Table3D.setShift(on ? ((rtl !== left) ? w / 2 : -w / 2) : 0);
  }
  // the places (tables3d.js) arrive after the page (index.html AtlasPlaces): the chip, the labels and the open page follow
  addEventListener('atlas-places', () => { try { renderPlace(); } catch (e) {} try { const go = document.querySelector('#today [data-go]'); if (go) go.textContent = placeT('go') + ' ▶'; } catch (e) {} try { if (page === 'dress') renderDress(); } catch (e) {} try { relabelSizes(); } catch (e) {} });
  // 種目 names that come from the places (モグラ's boards: Table3D.boardName) read 'lawn' until tables3d.js arrives — Safari opened the card first (2026-12-16 ユーザー「safari: 種目が英語になってる？」)
  function relabelSizes() {
    const sz = $('bvSize'), ad = bvGame && window.Atlas3D && Atlas3D[bvGame.id]; if (!sz || !ad || !ad.sizeName) return;
    [...sz.options].forEach(o => { const n = ad.sizeName(+o.value, lang); if (n && n !== o.textContent) o.textContent = n; });
    const bt = sz.nextElementSibling; if (bt && bt._paint) bt._paint();
  }   // (only きせかえ (its 台 tab) shows the places: re-rendering the open page here made the home jump a few seconds after load with nothing touched, 2026-11-11)
  function renderPlace() {
    const X = P3(), btn = $('bvPlBtn'); if (!btn) return;
    if (!X) { btn.hidden = true; return; }
    if (btn.hidden) btn.hidden = false;   // (the places arrived after the page: atlas-places)
    const k = X.table(), names = X.PLACES.name[lang] || X.PLACES.name.en;
    $('bvPlIm').src = X.placeThumb(k); $('bvPlLb').textContent = names[k];
    btn.setAttribute('aria-label', X.placeUi('place', lang) + ': ' + names[k]);
    $('bvTodW').classList.toggle('notod', k === 1);   // the time of day: every place but 「2D準拠」 (which follows the 2D page)
    const m = $('bvPlMenu'); if (!m.hidden) placeInto(m);
    // 明るさ while playing at the table (the place panel is hidden then): 暗い · 標準 · 明るい at the top left
    { let pb = $('bvBrPlay'); if (!pb) { pb = document.createElement('div'); pb.id = 'bvBrPlay'; pb.className = 'bvbrp'; pb.setAttribute('role', 'group'); $('bv').appendChild(pb);
        pb.addEventListener('click', e => { const q = e.target.closest('[data-b]'); if (!q) return; e.stopPropagation(); P3().setBright(+q.dataset.b); }); }
      const B = X.placeUi('b', lang), b = X.bright();
      pb.setAttribute('aria-label', X.placeUi('bright', lang));
      pb.innerHTML = '<i aria-hidden="true"></i>' + B.map((n, i) => `<button type="button" data-b="${i}" aria-pressed="${i === b}">${esc(n)}</button>`).join(''); }
    btn.onclick = e => { e.stopPropagation(); const open = m.hidden; if (open) { m.innerHTML = placeHtml(); bindPlace(m); const tm = $('bvTodMenu'); if (tm) tm.hidden = true; } m.hidden = !open; btn.setAttribute('aria-expanded', String(open)); aside(open); if (open) revealSel(m); };
    if (!renderPlace.bound) { renderPlace.bound = 1;
      const close = () => { if (!m.hidden) { m.hidden = true; btn.setAttribute('aria-expanded', 'false'); aside(false); } };
      renderPlace.close = close;
      m.addEventListener('click', e => e.stopPropagation());
      document.addEventListener('click', close); document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
      // a new place or brightness (here, the きせかえ tab, or a full game's デザイン tab in another tab of the browser): every label follows
      addEventListener('atlas-table', () => {
        renderPlace();
        const tb = $('bvTable'), b = tb && !tb.classList.contains('psgo') && !tb.classList.contains('ps3d') && tb.querySelector('b'); if (b) b.textContent = placeT('play');
        const h3 = document.querySelector('.ps-act .ps3d:not(.psonl) b'); if (h3) h3.textContent = placeT('play') + ' ▶';
        const go = document.querySelector('#today [data-go]'); if (go) go.textContent = placeT('go') + ' ▶';
        if (page === 'dress' && dKind === 'table') renderDress();
        else if (!$('bv').classList.contains('on')) render(page);   // (the updates list names the place too; under the board view it is redrawn on close)
      });
      addEventListener('storage', e => { if (e.key === 'atlas-table' && P3()) P3().setTable(+e.newValue || 0); else if (e.key === 'atlas-bright2' && P3()) P3().setBright(+e.newValue); });
    }
  }
  renderPlace();
  if ($('bvSave')) $('bvSave').onclick = e => { e.stopPropagation(); if (!$('bvSave').disabled) svSaveNow(); };   // (a game with no bar: セーブ beside やめる)
  $('bvQuit').onclick = () => rtLeaveAsk(() => svLeaveAsk(() => { if (rulesFromList && $('bv').classList.contains('rules')) { rulesFromList = false; closeBoard(); } else openBoard(bvGame.id); }));   // rules opened from the game list: back to the list
  // (2026-11-14) Esc with a picker / panel open over the board (the card's level, size, mode … list sheets, 上海's 星座マップ, the
  // records overlay): close just that one and stay on the game's 3D view — before the board's own Esc (back to the page you came
  // from) or anything else runs. Capture phase on window: the first listener of all. One rule for every game.
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const top = [...document.querySelectorAll('.lvsheet:not(.out), .shmap.on, #recOv.on, .lvdrop')].pop(); if (!top) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const x = top.querySelector(':scope .lvs-x, :scope > .hd .x, :scope .recx, :scope [aria-label][class$="x"]');
    if (top.id === 'recOv') { top.classList.remove('on'); return; }
    if (x) x.click(); else top.remove();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('bv').classList.contains('on') && !$('ov').classList.contains('on')) { if ($('bv').classList.contains('playing')) { const q = $('bvQuit'); if (q) q.click(); } else closeBoard(); } });   // in a game (or the rules on the table): back to the 3D view, like the × (2026-11-10)
  // ‹ › / ← → / swipe: the previous / next game on the chabudai (same order as the game grid)
  // the board view (2026-11-16): a pinch on the card, the sheets or the buttons must not zoom the page itself (iOS Safari: the whole UI
  // then sat bigger than the screen) — the 3D view has its own pinch zoom
  ['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => { if ($('bv') && $('bv').classList.contains('on')) e.preventDefault(); }, { passive: false }));
  // (2026-12-07 ユーザー「つぎへ、のボタンはみ出し」) the guide's bar of the 3D puzzles / lessons (.rgd-act, built by atlas/puzzles.js and
  // lessons3d.js into #bv): a bar or a label too wide — a long word in some language, a narrow phone — has its labels made smaller together (to
  // about 3/4: 9 px at least on the icon buttons, 12 px on つぎの問題 / つぎへ, which may also take two lines), never cut with …; again whenever the bar's size or its buttons change
  function fitRgd(bar) {
    const L = [...bar.querySelectorAll('.btn.ic small, .btn.big')].filter(el => el.offsetWidth);
    L.forEach(el => { el.style.fontSize = ''; el.__f = parseFloat(getComputedStyle(el).fontSize); });
    const cs = getComputedStyle(bar), btns = [...bar.querySelectorAll('button')].filter(b => b.offsetWidth);
    const out = () => { const B = bar.getBoundingClientRect(), l = B.left + parseFloat(cs.borderLeftWidth), r = B.right - parseFloat(cs.borderRightWidth); return btns.some(b => { const R = b.getBoundingClientRect(); return R.left < l - .5 || R.right > r + .5; }); };
    const over = () => bar.scrollWidth > bar.clientWidth || out() || L.some(el => { const big = el.tagName !== 'SMALL', box = big ? el : el.parentNode;
      if (el.scrollWidth > el.clientWidth + 1) return true;
      const r = document.createRange(); r.selectNodeContents(el); const R = r.getBoundingClientRect(), B = box.getBoundingClientRect(), lh = parseFloat(getComputedStyle(el).lineHeight) || el.__f * 1.2;
      return R.left < B.left - .5 || R.right > B.right + .5 || R.height > lh * 2.3; });
    for (let k = .96; k >= .7 && over(); k -= .03) L.forEach(el => { el.style.fontSize = Math.max(el.tagName === 'SMALL' ? 9 : 12, el.__f * k).toFixed(1) + 'px'; });   // (all the labels together: one size across the bar)
  }
  if (window.MutationObserver && window.ResizeObserver) new MutationObserver(rs => rs.forEach(r => r.addedNodes.forEach(n => {
    const bar = n.nodeType === 1 && n.classList.contains('rgd') && n.querySelector('.rgd-act'); if (!bar) return;
    const go = () => fitRgd(bar); requestAnimationFrame(go); if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    new ResizeObserver(go).observe(bar);
    new MutationObserver(ms => { if (ms.some(m => !(m.type === 'attributes' && m.attributeName === 'style' && (m.target.tagName === 'SMALL' || m.target.classList.contains('big'))))) go(); })
      .observe(bar, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
  }))).observe($('bv'), { childList: true });
  function stepBoard(d) {
    const bv = $('bv'); if (!bv.classList.contains('on') || bv.classList.contains('playing') || bv.classList.contains('rules') || !bvGame) return;
    const list = A_.byUpdate(), i = list.findIndex(g => g.id === bvGame.id); if (i < 0) return;
    const g = list[(i + d + list.length) % list.length];
    if (flyDrop) flyDrop();   // (‹ › while the icon still pops: it goes at once)
    stepNav = true; openBoard(g.id, true).finally(() => { stepNav = false; });
  }
  $('bvPrev').onclick = () => stepBoard(-1); $('bvNext').onclick = () => stepBoard(1);
  document.addEventListener('keydown', e => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || $('ov').classList.contains('on')) return;
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    const rtl = document.documentElement.dir === 'rtl', d = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
    if ($('bv').classList.contains('on') && !$('bv').classList.contains('playing')) { e.preventDefault(); stepBoard(d); }
  });
  (function swipe() {   // a quick horizontal flick with a finger (a slow drag still spins the board); a mouse drag never steps (PC, 2026-11-09)
    let s0 = null;
    $('bv').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || e.target.closest('select,button,a,input')) return; s0 = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; }, true);
    $('bv').addEventListener('pointerup', e => {
      if (!s0 || e.pointerId !== s0.id) return; const dx = e.clientX - s0.x, dy = e.clientY - s0.y, dt = performance.now() - s0.t; s0 = null;
      if (dt < 650 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) { const rtl = document.documentElement.dir === 'rtl'; stepBoard((dx < 0) !== rtl ? 1 : -1); }
    }, true);
    $('bv').addEventListener('pointercancel', () => { s0 = null; }, true);
  })();

  let pfOpen = false;
  // the numbers the home profile card and My Page (きせかえ) share
  function profStats() {
    const touched = touchedN(), done = ACH.filter(a => a.done).length;
    const s = Math.max(1, W.login.streak || 1);
    return { touched, done, s, pos: ((s - 1) % 7) + 1, lv: 1 + Math.floor(done / 3) };
  }
  const pTile = (ic, v, of, lbl, cls = '') => `<div class="pt ${cls}"><span class="ic">${ic}</span><b>${v}${of != null ? `<small>/${of}</small>` : ''}</b><em>${esc(lbl)}</em></div>`;
  // the login week as a row of coin stamps
  const weekHtml = (head, pos) => `<div class="lgw"><div class="lgh"><b>${head}</b><small>${esc(t('login.week'))}</small></div>
      <div class="lgd">${[1, 2, 3, 4, 5, 6, 7].map(d => `<span class="d ${d < pos ? 'got' : d === pos ? 'got now' : ''} ${d === 7 ? 'big' : ''}"><i>${d === 7 ? '🎁' : '¢'}</i><small>+${d === 7 ? 180 : 30}</small></span>`).join('')}</div></div>`;
  // the same name in every game (home card and My Page edit the same one)
  function setName(v) {
    W.name = v.trim(); A_.save(W); if (A_.shareName) A_.shareName(W.name, true);
    ['nameIn', 'dpName'].forEach(id => { const ni = $(id); if (ni && ni.value !== W.name) ni.value = W.name; });
    const mn = document.querySelector('#dmini .mnm'); if (mn) mn.textContent = W.name || t('pf.player');
  }
  // a rename in the portal's own online panel (atlas/online3d.js) is the portal name too
  addEventListener('atlas-name', e => { const v = String((e.detail && e.detail.name) || '').replace(/[＠@]PORTAL$/i, '').trim(); if (v && v !== W.name) setName(v); });
  // the character flies up big and talks (atlas/avtalk.js); without it, straight to dress-up (the home card) / nothing (きせかえ)
  function talk(from, onDress) {
    if (!window.AvTalk) return onDress && onDress();
    // (counted for the 「おしゃべり」 awards) — the save and the page's refresh (awards, coins, missions: a long task on phones) wait
    // until the talk has closed, so the tap → the character flying up isn't held up by them (2026-12-02 perf)
    W.talks = (W.talks || 0) + 1;
    const st = profStats(), tg = todayGame(), un = A_.GAMES.filter(g => !P[g.id].touched), fg = un.length ? un[Math.floor(Math.random() * un.length)] : null;
    let saved = false; const commit = () => { if (saved) return; saved = true; removeEventListener('pagehide', commit); A_.save(W); refresh(); };
    AvTalk.open({ from, av: W.av, name: W.name || t('pf.player'), lang, lv: st.lv, streak: st.s, coins: C.balance, done: st.done, achTotal: ACH.length,
      touched: st.touched, gamesTotal: ALL_N(), today: { id: tg.id, name: gname(tg) }, fresh: fg ? { id: fg.id, name: gname(fg) } : null,
      gameName: id => { const g = A_.GAMES.find(x => x.id === id); return g ? gname(g) : id; }, onDress, onPlay: id => openBoard(id), onClose: () => { commit(); rfxWake(); } });
    if (!AvTalk.preload) commit();   // (an old avtalk.js without onClose)
    else setTimeout(() => { if (!(AvTalk.isOpen && AvTalk.isOpen())) commit(); }, 3000);   // (the talk didn't open: no lines)
    addEventListener('pagehide', commit);
  }
  // the talk's lines are fetched ahead while the page is idle (the first tap on the character doesn't wait for the network)
  let talkPre = '';
  const talkPreload = () => { if (talkPre === lang || !window.AvTalk || !AvTalk.preload) return; talkPre = lang; AvTalk.preload(lang); };
  /* PC (≥861px, 2026-12-09 ユーザー「プロフをホバーにして左下に」): the profile card leaves the top row and floats bottom left, the
     missions button's mirror — a narrow card (アトラモ・Lv, then coins · streak · awards); the mouse over it (a tap on a touch
     screen) opens the full card in place. It lives in <body> there (the page's enter animation would move a fixed child), and
     goes back to the top row on a narrower window. Only on the home; hidden over a board, Historia and the covers. */
  const PROF_FL = matchMedia('(min-width:861px)');
  function profDock() {
    const el = $('prof'), row = document.querySelector('#pg-home .toprow'); if (!el || !row) return;
    const fl = PROF_FL.matches;
    if (fl && el.parentNode !== document.body) document.body.appendChild(el);
    else if (!fl && el.parentNode !== row) row.insertBefore(el, row.firstChild);
    el.classList.toggle('fl', fl); if (!fl) el.classList.remove('fo');
    if (profDock.on) return; profDock.on = 1;
    PROF_FL.addEventListener('change', profDock);
    // touch: the first tap opens the card (the character's talk waits for the next one); a tap elsewhere closes it
    el.addEventListener('click', e => { if (!el.classList.contains('fl') || el.classList.contains('fo') || matchMedia('(hover:hover)').matches) return;
      e.preventDefault(); e.stopPropagation(); el.classList.add('fo'); }, true);
    document.addEventListener('pointerdown', e => { if (el.classList.contains('fo') && !el.contains(e.target)) el.classList.remove('fo'); }, true);
  }
  function renderProfile() {
    const { touched, done, s, pos, lv } = profStats();
    // profile card: big avatar on its own backdrop · name · three stat tiles · the login week as a row of coin stamps
    $('prof').innerHTML = `<div class="pfbg${ART.isDark && ART.isDark(W.av.bg) ? ' dk' : ''}" style="background:${ART.bgDataUri(W.av.bg)}" aria-hidden="true"></div><div class="pf-l"><div class="bgfill" style="background:${ART.bgDataUri(W.av.bg)}"></div><span class="nc-av"><button class="av${W.av.frame && W.av.frame !== 'f-none' ? ' framed' : ''}" id="avBtn" aria-label="${t('pf.edit')}">${ART.avatar(W.av, 104, { clear: true })}<span class="lv">Lv.${lv}</span></button><button type="button" class="nc-talk pf-talk" tabindex="-1">${esc(t('dress.talk'))}</button></span></div>
      <div class="pf-r"><input id="nameIn" maxlength="16" value="${esc(W.name)}" placeholder="${esc(t('pf.name'))}" aria-label="${esc(t('pf.name'))}">
      <button type="button" class="pf-sum" id="pfMore" aria-expanded="${pfOpen}" aria-controls="pfDet" aria-label="${esc(t('pf.more'))}"><span class="pfc"><i>¢</i><span class="coinM">${C.balance.toLocaleString()}</span></span><span class="pfs">🔥${s}</span><svg class="pfv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="pf-det" id="pfDet"><div class="ptiles">${pTile('<i class="cn">¢</i>', `<span class="coinM">${C.balance.toLocaleString()}</span>`, null, t('pf.coins'), 'coin')}${pTile('🏆', done, ACH.length, t('pf.ach'))}${pTile('🎲', touched, ALL_N(), t('pf.games'))}</div>
      ${weekHtml('🔥 ' + esc(t('login.day', { n: s })), pos)}
      <div class="accw"></div></div>
      <div class="pf-mini" aria-hidden="true"><span class="m1" title="${esc(t('pf.coins'))}"><i>¢</i><span class="coinM">${C.balance.toLocaleString()}</span></span><span class="m2" title="${esc(t('login.day', { n: s }))}">🔥${s}</span><span class="m3" title="${esc(t('pf.ach'))}">🏆${done}</span></div></div>`;
    $('prof').classList.toggle('open', pfOpen);
    profDock();
    { // wearing an SSR / UR (icon, background or frame): the home profile card gets the same running light, glow and twinkle as the dress-up name card (2026-11-10)
      const el = $('prof'), top = Math.max(-1, ...['icon', 'bg', 'frame'].map(k => { const it = ART.byId(W.av[k]); return it ? it.rar : -1; }));
      el.classList.toggle('nr3', top === 3); el.classList.toggle('nr4', top === 4);
      el.querySelectorAll(':scope > .rfx, :scope > .ntw').forEach(x => x.remove());
      if (top >= 3) { el.insertAdjacentHTML('beforeend', `<i class="rfx ${top === 4 ? 'u' : 's'}"></i><i class="ntw"></i>`); rfxTrack(); } }
    $('pfMore').onclick = () => { pfOpen = !pfOpen; $('prof').classList.toggle('open', pfOpen); $('pfMore').setAttribute('aria-expanded', pfOpen); };   // phones: the one-line profile opens its stats · login week · Google sign-in
    $('avBtn').onclick = () => talk($('avBtn'), () => go('dress'));
    $('prof').querySelector('.pf-talk').onclick = () => talk($('avBtn'), () => go('dress')); talkPreload();
    renderAcc();
    $('nameIn').onchange = e => setName(e.target.value);
  }
  /* ---------- GAMES ---------- */
  // a game's rules tour: on the 3D table where it has one (back → the list when fromList, else its board), otherwise its own page
  const hasRulesTour = id => !!((window.AtlasRules && AtlasRules[id]) || (window.AtlasLazy && AtlasLazy.hasRules(id)));
  function rulesGo(id, fromList) { if (hasRulesTour(id)) { openBoard(id).then(() => { if (glOK && window.AtlasRules && AtlasRules[id]) startRules(fromList); }); return; } const g = A_.GAMES.find(x => x.id === id); if (g) location.href = '../' + g.href + '?rules=1'; }
  function renderGames() {
    $('hAll').textContent = t('games.h');
    renderFilter({ chips: 'catChips2', q: 'gSearch2', ic: 'gSearchIc2', sort: 'gSort2', sic: 'gSortIc2' }, renderGamesList);
    gQBind();
    renderGamesList(); renderRecentIn($('recentG')); renderF10();
  }
  /* ゲーム一覧の上の整理 (2026-12-10 ユーザー「スマホ版のゲーム一覧トップがゴチャついてる」): the search and the sort sit in the heading's
     row (#gHd); on a phone the search is a 🔍 button there that opens the field on its own line under the heading (open while it holds
     text; an empty field closes again when it loses the focus, and the button closes it and clears it). A wide screen shows the field. */
  function gQBind() {
    const hd = $('gHd'), b = $('gQBtn'), q = $('gSearch2'); if (!hd || !b || !q) return;
    b.innerHTML = SRCH; b.setAttribute('aria-label', t('search.ph')); b.title = t('search.ph');
    const set = on => { hd.classList.toggle('qopen', on); b.setAttribute('aria-expanded', on); b.setAttribute('aria-pressed', on); };
    set(!!gQ || hd.classList.contains('qopen'));
    if (b._qb) return; b._qb = 1;
    b.addEventListener('pointerdown', e => e.preventDefault());   // (keeps the focus in the field: its blur would close it before this click)
    b.onclick = () => { const on = !hd.classList.contains('qopen'); SFX.tok();
      if (on) { set(true); q.focus(); } else { set(false); if (q.value) { q.value = ''; gQ = ''; renderGamesList(); } q.blur(); } };
    q.addEventListener('blur', () => { if (!q.value && isPhone()) set(false); });
    q.addEventListener('keydown', e => { if (e.key === 'Escape' && isPhone()) { q.value = ''; gQ = ''; renderGamesList(); set(false); q.blur(); } });
  }
  // はじめての10ゲーム (atlas/first10.js, 2026-12-01): the beginners' course on top of the ゲーム tab, until it is finished
  function renderF10() { const el = $('f10'); if (!el) return; if (!window.AtlasFirst) { el.hidden = true; return; } AtlasFirst.card(el); }
  function renderGamesList() {
    const mus = visibleMu(), isMu = g => !!g.mu, list = visibleGames().concat(mus);
    // screenshot cards grouped by category (atlas/gamelist.js); the long description is in the board sheet a tap opens
    AtlasGameList.render($('allGames'), list, { t, esc, gname: g => isMu(g) ? muName(g) : gname(g), about: g => isMu(g) ? muDesc(g) : t('about.' + g.id), tl: g => isMu(g) ? muTl(g) : t('tl.' + g.id),
      hasRules: g => !isMu(g), shot: g => isMu(g) ? `../images/atlas/ex/${g.mu}.webp?v=3` : '', hasHist: g => !isMu(g),
      // the 3D rules tour on the table where the game has one; otherwise the 2D game opens straight on its own rules (shared/rulelink.js)
      onRules: id => rulesGo(id, true), onHistoria: id => Historia.open(id), art: g => isMu(g) ? muArt(g) : artImg(g), badge: g => isMu(g) ? MU_BADGE : A_.badges(g).slice(0, 1).map(badgeHtml).join(''),
      pct: g => isMu(g) ? 0 : achPct(g), tags: A_.TAGS, cats: A_.CATS,
      // each part of the list as it goes in (gamelist.js puts the first screens in at once, the rest group by group after the first frame)
      onChunk: el => { el.querySelectorAll('[data-open]').forEach(a => { a.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (a.dataset.open.startsWith('mu-')) openMu(a.dataset.open.slice(3)); else openBoard(a.dataset.open); };
        const c = a.closest('.glc'); if (c) c.classList.toggle('fav', favOn(a.dataset.open)); }); svMark(el); } });
    $('gNone2').hidden = !!list.length; $('gNone2').textContent = t('search.none');
    favMark();
  }

  /* ---------- ACHIEVEMENTS ---------- */
  /* horizontal chip rows: translucent ‹ › buttons for people without a trackpad / shift-wheel */
  function hscroll(w) {
    if (!w) return; const row = w.querySelector('.chips'), [l, r] = w.querySelectorAll('.hsn');
    const rtl = getComputedStyle(row).direction === 'rtl';
    const upd = () => { const x = Math.abs(row.scrollLeft), m = row.scrollWidth - row.clientWidth - 2;
      (rtl ? r : l).classList.toggle('on', x > 2); (rtl ? l : r).classList.toggle('on', x < m); };
    if (!w._hs) {
      w._hs = 1;
      const go = d => row.scrollBy({ left: d * Math.max(160, row.clientWidth * .7), behavior: 'smooth' });
      l.onclick = () => go(-1); r.onclick = () => go(1);
      row.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
    }
    requestAnimationFrame(upd);
  }
  /* every other row that scrolls sideways (the place / board pickers on phones, the category chips): a translucent ‹ › guide on the side
     that has more, and a soft fade there. Rows are found as they appear (pickers are rebuilt each time they open). Not for rows that
     already have their own buttons (.hsc, the updates row). */
  const SG_SEL = '.plrow, .chips';
  function scrollGuide(row) {
    if (row._sg || row.closest('.hsc') || !row.parentNode) return; row._sg = 1;
    // (moving a node resets its scroll: keep where the row was — a picker rebuilt on each choice restores its rows' scroll just before this runs,
    // and marks it in _x0. 2026-12-10 perf: not read back from the row — scrollLeft on a row just put in the page laid the whole page out
    // mid-render, for every new row of chips; a new row is at 0)
    const x0 = row._x0 || 0, w = document.createElement('div'); w.className = 'sgw'; row.parentNode.insertBefore(w, row); w.appendChild(row);
    if (x0) { row.scrollLeft = x0; requestAnimationFrame(() => { if (Math.abs(row.scrollLeft - x0) > 1) row.scrollLeft = x0; }); }
    const mk = (side, d) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sgn ' + side; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true');
      b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${side === 'l' ? 'M15 5 8 12l7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
      b.onclick = e => { e.stopPropagation(); row.scrollBy({ left: d * Math.max(140, row.clientWidth * .7), behavior: 'smooth' }); }; w.appendChild(b); return b; };
    const L = mk('l', -1), Rb = mk('r', 1);
    // read() measures and returns the writes: sgLater runs every row's reads first, then all the writes (2026-12-09 perf: a read
    // after another row's class change laid the whole page out again — one layout per row at the start and on each resize)
    const read = () => { if (!row.isConnected) return null; const rtl = getComputedStyle(row).direction === 'rtl', x = Math.abs(row.scrollLeft), m = row.scrollWidth - row.clientWidth;
      const scr = m > 8 && getComputedStyle(row).overflowX !== 'visible', a = scr && x > 8, b = scr && x < m - 8;   // (8: snap padding is not 'more')   // a: hidden at the start, b: at the end
      const left = rtl ? b : a, right = rtl ? a : b;
      return () => { L.classList.toggle('on', left); Rb.classList.toggle('on', right); row.classList.toggle('sgL', left); row.classList.toggle('sgR', right); }; };
    const upd = () => { const w = read(); if (w) w(); }, later = () => sgLater(read);
    row.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', later);
    try { new ResizeObserver(later).observe(row); } catch (e) {}
    try { new MutationObserver(later).observe(row, { childList: true }); } catch (e) {}
    later(); setTimeout(later, 400);
  }
  const sgQ = new Set(); let sgRaf = 0;
  function sgLater(read) {
    sgQ.add(read); if (sgRaf) return;
    sgRaf = requestAnimationFrame(() => { sgRaf = 0; const rs = [...sgQ]; sgQ.clear(); rs.map(r => r()).forEach(w => { if (w) w(); }); });
  }
  const sgScan = root => { if (root.matches && root.matches(SG_SEL)) scrollGuide(root); if (root.querySelectorAll) root.querySelectorAll(SG_SEL).forEach(scrollGuide); };
  sgScan(document.body);
  try { new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.classList.contains('sgw')) sgScan(n); }))).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  /* ---------- 実績 (2026-11-21 ユーザー：全部を一度に出さず、ゲームごとに区分してクリックで開く) ----------
     The page: the totals, 「もうすぐ達成」(the nearest to done, one per group, three at most), then one tile per group (共通 + each game: icon,
     name, progress), the games under the ゲーム list's category headings. A tile opens its awards right under its own row (one group open at a time; the tile again closes it).
     Only the open group's cards are in the page — it used to build all 1,400 cards at once (20,000 elements, 1,700 pictures). */
  let achC = '', achF = '', achS = 'all';   // achC: the category shown;   // achF: the open group ('' none · 'common' · a game's id); achS: done / to-do filter
  const achGrp = a => a.gid || 'common';
  const achSort = (a, b) => (b.done - a.done) || (a.done ? 0 : (b.have / b.need) - (a.have / a.need));
  function renderAch(keep) {
    $('hAch').textContent = t('ach.h');
    const done = ACH.filter(a => a.done).length, coins = ACH.filter(a => a.done).reduce((s, a) => s + A_.TIER_COINS[a.tier], 0);
    $('achSum').innerHTML = `<span class="coin"><i>¢</i>${coins.toLocaleString()}</span><b style="font-family:var(--round);font-size:18px">${done} / ${ACH.length}</b>
      <span class="bar" style="flex:1;min-width:120px;--c:var(--mint)"><i style="width:${done / ACH.length * 100}%"></i></span>
      <div class="aseg" role="group">${['all', 'done', 'todo'].map(k => `<button type="button" aria-pressed="${achS === k}" data-s="${k}">${t('ach.' + k)}</button>`).join('')}</div>`;
    $('achSum').querySelectorAll('.aseg button').forEach(b => b.onclick = () => { achS = b.dataset.s; renderAch(); });
    const show = a => achS === 'all' || (achS === 'done') === !!a.done;
    const by = {}; ACH.forEach(a => (by[achGrp(a)] = by[achGrp(a)] || []).push(a));
    // もうすぐ達成: the nearest to done among those begun (none while only the earned ones are shown)
    const seen = new Set(), near = achS === 'done' ? [] : ACH.filter(a => !a.done && a.have > 0).sort((a, b) => (b.have / b.need) - (a.have / a.need))
      .filter(a => !seen.has(achGrp(a)) && seen.add(achGrp(a))).slice(0, 3);   // (one per group: a series such as 10 / 30 / 60 items would fill the row alone)
    // (2026-11-21 ユーザー：ごちゃごちゃしている → Luxury 路線で) one sheet of paper per section — a hairline frame, a centred heading
    // between thin gold rules, and inside it plain rows (icon · name · a thin gold line of progress · n / all) parted by hairlines
    const head = (label, n, all) => `<div class="lxa-h" role="heading" aria-level="3"><span>${esc(label)}</span>${all ? `<em><b>${n}</b> / ${all}</em>` : ''}</div>`;   // (not <header>: the page's bar styles that tag)
    $('achNear').hidden = !near.length;
    $('achNear').innerHTML = near.length ? `${head(t('ach.near'))}<div class="alist">${near.map(a => achHtml(a)).join('')}</div>` : '';
    const groups = [['common', t('ach.common'), null], ...A_.GAMES.map(g => [g.id, gname(g), g])].filter(([k]) => by[k] && by[k].some(show));
    if (achF && !groups.some(([k]) => k === achF)) achF = '';
    const tile = ([k, l, g]) => {
      const all = by[k], n = all.filter(a => a.done).length, full = n === all.length, open = achF === k;
      const pic = g ? `<img src="${artSrc(g)}" alt="" loading="lazy" decoding="async"${R3.has(g.id) ? '' : ' class="flat"'}>` : `<img src="logo.svg" alt="" class="flat">`;
      return `<button type="button" class="agt${full ? ' full' : ''}${open ? ' open' : ''}" data-k="${k}" aria-expanded="${open}"><span class="pic">${pic}</span>
        <b class="nm">${esc(l)}</b><span class="bar"><i style="width:${n / all.length * 100}%"></i></span><em><b>${n}</b> / ${all.length}</em><i class="cv" aria-hidden="true"></i></button>`
        + (open ? `<div class="agp" data-for="${k}"><div class="alist">${all.filter(show).sort(achSort).map(a => achHtml(a, true)).join('')}</div></div>` : '');
    };
    // (2026-11-21 ユーザー：共通は合計のシートに、スクロールをあまりしないで済む形に) two sheets only. The first: the totals, もうすぐ達成 and
    // the 共通 row. The second: the games — the ゲーム list's categories as a row of tabs (name + n / all), and under it only the
    // chosen category's rows. The whole page fits a screen on PC; a phone scrolls a category's rows at most.
    const com = groups.filter(x => !x[2]);
    $('achCom').hidden = !com.length; $('achCom').innerHTML = com.map(tile).join('');
    const catOf = g => { const c = g.tags.includes('card') ? 'card' : g.cat; return A_.CATS.includes(c) ? c : A_.CATS[A_.CATS.length - 1]; };
    const cats = A_.CATS.map(c => [c, groups.filter(x => x[2] && catOf(x[2]) === c)]).filter(([, a]) => a.length);
    if (achF && achF !== 'common') { const g = A_.GAMES.find(x => x.id === achF); if (g) achC = catOf(g); }   // (the open game's category is the one shown)
    if (!cats.some(([c]) => c === achC)) achC = cats.length ? cats[0][0] : '';
    const cur = cats.find(([c]) => c === achC);
    $('achList').hidden = !cats.length;
    $('achList').innerHTML = cats.length ? `<div class="lxtabs" role="tablist" style="--n:${cats.length}">${cats.map(([c, a]) => { const all = a.flatMap(([k]) => by[k]), n = all.filter(x => x.done).length;
      return `<button type="button" class="lxtab" role="tab" aria-selected="${c === achC}" data-c="${c}"><span>${esc(t('cat.' + c))}</span><em><b>${n}</b> / ${all.length}</em></button>`; }).join('')}</div>
      <div class="agl${cur[1].length === 1 ? ' one' : ''}" role="tabpanel">${cur[1].map(tile).join('')}</div>` : '';
    $('achList').querySelectorAll('.lxtab').forEach(b => b.onclick = () => { if (achC === b.dataset.c) return; achC = b.dataset.c; if (achF !== 'common') achF = ''; SFX.tap && SFX.tap(); renderAch(); });
    $('pg-ach').querySelectorAll('.agt').forEach(b => b.onclick = () => { const k = b.dataset.k; achF = achF === k ? '' : k; SFX.tap && SFX.tap(); renderAch(k); });
    // a tile just opened / closed: keep it in view (the page's height changed above or below it)
    if (keep) { const tile = $('pg-ach').querySelector(`.agt[data-k="${keep}"]`); if (tile) { const hd = document.querySelector('header'), top = (hd && getComputedStyle(hd).position !== 'static' ? hd.getBoundingClientRect().bottom : 0) + 10, r = tile.getBoundingClientRect();
      if (r.top < top || r.top > innerHeight * .6) scrollBy({ top: r.top - top, behavior: 'smooth' }); } }
  }

  /* ---------- SHOP ---------- */
  // phones get their own shop / gacha / achievements layout (CSS under max-width:760px); PC keeps the plain one
  const isPhone = () => matchMedia('(max-width:760px)').matches;
  { const mq = matchMedia('(max-width:760px)'), re = () => { if (page === 'gacha') { if (!busy) renderGacha(); renderShop(); } else if (page === 'ach') renderAch(); };
    mq.addEventListener ? mq.addEventListener('change', re) : mq.addListener(re); }
  const wearing = id => { const it = ART.byId(id); return !!it && W.av[it.kind] === id; };
  function wear(id) { const it = ART.byId(id); if (!it || !W.owned.includes(id)) return; W.av[it.kind] = id; A_.save(W); SFX.boing && SFX.boing(); }
  function renderShop() {
    $('hShop').textContent = t('shop.h'); $('shopNote').textContent = t('shop.note'); $('how1').textContent = t('how');
    const ph = isPhone();
    $('shopItems').innerHTML = A_.shop(W).map(({ id, price }) => {
      const it = ART.byId(id), own = W.owned.includes(id), on = own && wearing(id);
      // phone: owned items can be worn right here (and show when they are worn)
      const foot = own ? (ph ? (on ? `<span class="btn sm ghost won" aria-disabled="true">✓ ${t('dress.on')}</span>` : `<button class="btn sm sky" data-eq="${id}">${t('dress.wear')}</button>`)
        : `<span class="btn sm ghost" aria-disabled="true">${t('shop.owned')}</span>`)
        : `<button class="btn sm sun" data-buy="${id}" data-p="${price}" ${C.balance < price ? 'disabled' : ''}><span class="price"><i></i>${price}</span></button>`;
      return itemCard(it, foot, ph ? (own ? 'own' : '') + (on ? ' on' : '') : '');
    }).join('');
    const buyNow = (id, p, quiet) => {
      if (C.balance < p) return toast(t('shop.short'));
      if (A_.buy(W, id, p)) { refresh(); bumpCoins(); if (!quiet) toast(t('shop.bought', { name: iname(ART.byId(id)) })); confetti(60); renderShop(); if (page === 'gacha' && !busy) renderGacha(); return true; }
    };
    $('shopItems').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
      const id = b.dataset.buy, p = +b.dataset.p;
      if (isPhone()) return shopSheet(id, p, buyNow);
      buyNow(id, p);
    });
    $('shopItems').querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { wear(b.dataset.eq); renderShop(); });
    // phone: tapping the picture of an unbought item opens the same purchase sheet
    if (ph) $('shopItems').querySelectorAll('.item').forEach(c => { const b = c.querySelector('[data-buy]'); if (b) c.querySelector('.art').onclick = () => b.click(); });
  }
  // phone purchase confirm: a bottom sheet with the item, its price and the balance after; once bought it offers to wear it
  function shopSheet(id, p, buyNow) {
    const it = ART.byId(id);
    const body = bought => `<div class="bgrab" aria-hidden="true"></div><div class="bsi"><div class="card item r${it.rar}" data-kind="${it.kind}"><span class="rar">${ART.RAR[it.rar]}</span><div class="art">${ART.svg(it.id)}</div></div>
      <div class="bst"><b>${esc(iname(it))}</b><span class="gnote">${t('kind.' + it.kind)}</span>
      ${bought ? `<span class="bsok">${esc(t('shop.bought', { name: iname(it) }))}</span>` : `<span class="bsp"><span class="price"><i></i>${p.toLocaleString()}</span><small>→ <span class="price"><i></i>${(C.balance - p).toLocaleString()}</span></small></span>`}</div></div>
      <div class="bsb">${bought ? (wearing(id) ? `<span class="btn ghost" aria-disabled="true">✓ ${t('dress.on')}</span>` : `<button class="btn sky" data-eq="${id}">${t('dress.wear')}</button>`)
        : `<button class="btn sun" data-cbuy="${id}" ${C.balance < p ? 'disabled' : ''}>${t('shop.buy')} <span class="price"><i></i>${p.toLocaleString()}</span></button>`}<button class="btn ghost" data-x>${t('g.close')}</button></div>`;
    const wire = () => { const sh = $('sheet');
      sh.querySelector('[data-x]').onclick = closeSheet;
      const cb = sh.querySelector('[data-cbuy]'); if (cb) cb.onclick = () => { if (buyNow(id, p, true)) { sh.innerHTML = body(true); wire(); } };
      const eb = sh.querySelector('[data-eq]'); if (eb) eb.onclick = () => { wear(id); renderShop(); sh.innerHTML = body(true); wire(); }; };
    openSheet(body(false), 'bsh'); wire();
  }

  /* ---------- GACHA ---------- */
  const MACHINE = `<svg viewBox="0 0 320 400" aria-hidden="true">
    <ellipse cx="160" cy="388" rx="120" ry="10" fill="#000" opacity=".12"/>
    <path d="M60 230h200l18 150H42z" fill="#ff5d5d"/><path d="M60 230h200l4 30H56z" fill="#d93c3c"/>
    <rect x="118" y="318" width="84" height="48" rx="14" fill="#2b3044"/><rect x="128" y="326" width="64" height="32" rx="10" fill="#1a1e2c"/>
    <circle cx="160" cy="132" r="112" fill="#e9f7ff" stroke="#fff" stroke-width="8"/>
    <g id="caps">${[[110, 160, '#ffc928'], [160, 180, '#36b4ff'], [210, 165, '#ff7fbe'], [130, 205, '#3ccf91'], [190, 210, '#8d6bff'], [90, 205, '#ff5d5d'], [232, 205, '#ffc928'], [160, 225, '#ff7fbe'], [120, 120, '#36b4ff'], [200, 118, '#3ccf91'], [160, 140, '#ffb21e']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><circle r="22" fill="#fff"/><path d="M-22 0a22 22 0 0 0 44 0z" fill="${c}"/><circle r="22" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="2"/></g>`).join('')}</g>
    <ellipse cx="118" cy="70" rx="34" ry="16" fill="#fff" opacity=".7" transform="rotate(-30 118 70)"/>
    <rect x="96" y="232" width="128" height="40" rx="20" fill="#fff6e2"/><text x="160" y="259" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="20" fill="#d93c3c">ATLAS</text>
    <g id="knob"><circle cx="160" cy="300" r="26" fill="#ffc928" stroke="#e09a00" stroke-width="4"/><rect x="152" y="280" width="16" height="40" rx="8" fill="#fff6e2"/></g>
  </svg>`;
  // the 3D capsule machine (gacha3d.js); the flat SVG above is only the fallback without WebGL
  let G3 = null;
  function gacha3() {
    if (G3 || !window.Gacha3D) return G3;
    try { $('machine').innerHTML = ''; $('machine').classList.add('m3'); G3 = Gacha3D.mount($('machine'), { sfx: SFX }); } catch (e) { G3 = null; $('machine').classList.remove('m3'); }
    return G3;
  }
  function renderGacha() {
    if (!window.Gacha3D && window.Atlas3DCore && !Atlas3DCore.ready) Atlas3DCore().then(() => { if (page === 'gacha' && !busy && !G3) renderGacha(); });   // (the 3D machine comes with the 3D core, after the page: the flat one meanwhile)
    dsegPos();   // --tabsH: the phone layout sizes the machine to end right above the pull buttons + tab bar
    if (!gacha3()) $('machine').innerHTML = MACHINE;
    const R = A_.GACHA, own = W.owned.length, all = ART.items.length, pct = Math.round(own / all * 100);
    const capIco = '<svg class="gico" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#fff"/><path d="M3 16a13 13 0 0 0 26 0z" fill="#ff6b6b"/><path d="M3 16h26" stroke="#d93c3c" stroke-width="2.4"/><ellipse cx="11" cy="9.5" rx="4" ry="2.2" fill="#fff" opacity=".9" transform="rotate(-25 11 9.5)"/><circle cx="16" cy="16" r="13" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="1.5"/></svg>';
    const pb = (id, cls, label, cost, badge) => { const short = C.balance < cost;
      return `<button class="btn gbig ${cls}${short ? ' short' : ''}" id="${id}" ${short || busy ? 'disabled' : ''}>${badge ? `<em class="gbadge">${t('g.badge')}</em>` : ''}<span class="gl">${t(label)}</span><span class="price"><i></i>${cost.toLocaleString()}</span>${short ? `<span class="gneed">${t('g.need', { n: (cost - C.balance).toLocaleString() })}</span>` : ''}</button>`; };
    $('gpanel').innerHTML = `<div class="ghead">${capIco}<h3>${t('g.h')}</h3></div>
      <div class="gwallet"><span>${t('g.have')}</span><b class="price"><i></i><span class="coinM">${C.balance.toLocaleString()}</span></b></div>
      <div class="gbtns">${pb('g1', 'sky', 'g.one', R.one)}${pb('g10', '', 'g.ten', R.ten, true)}</div>
      <div class="gsec"><div class="gst">${t('g.rates')}</div><div class="rates">${R.rates.map((p, i) => `<span class="r${i}"><i></i><b>${ART.RAR[i]}</b>${(p * 100).toFixed(1)}%</span>`).join('')}</div></div>
      <div class="gsec"><div class="gst">${t('g.coll')}<span class="gcnt">${own} / ${all}</span></div><div class="gbar"><i style="width:${Math.max(2, pct)}%"></i></div>
        <button type="button" class="glink" id="gDress">${t('g.toDress')} <span aria-hidden="true">›</span></button></div>
      <p class="gfoot">★ ${t('g.dup')}</p>
      <div class="gmini"><span class="coin"><i>¢</i><span class="coinM">${C.balance.toLocaleString()}</span></span><button type="button" class="gml" id="gmInfo">${t('g.rates')} <span aria-hidden="true">›</span></button><button type="button" class="gml" id="gmColl">${t('g.coll')} <b>${own}/${all}</b> <span aria-hidden="true">›</span></button></div>`;
    $('gDress').onclick = () => go('dress');
    // phone: the rates + collection live in a bottom sheet behind the two small links (the panel shows only the coins and the pull buttons)
    const info = () => { openSheet(`<div class="bgrab" aria-hidden="true"></div><h3>${t('g.h')}</h3>${[...$('gpanel').querySelectorAll('.gsec,.gfoot')].map(e => e.outerHTML).join('').replace('id="gDress"', 'id="gDressS"')}<div class="bsb"><button class="btn ghost" data-x>${t('g.close')}</button></div>`, 'bsh ginfo');
      $('sheet').querySelector('[data-x]').onclick = closeSheet; $('sheet').querySelector('#gDressS').onclick = () => { closeSheet(); go('dress'); }; };
    $('gmInfo').onclick = info; $('gmColl').onclick = info;
    $('g1').onclick = () => doPull(1); $('g10').onclick = () => doPull(10);
  }
  let busy = false;
  const capHtml = (r, i) => { const it = ART.byId(r.id);
    return `<button class="cap c${r.rar}" data-i="${i}" aria-label="${t('g.tap')}"><span class="in"><span class="f"></span><span class="b">${r.dup ? `<span class="dp">¢${t('g.refund', { n: r.refund })}</span>` : `<span class="nw">${t('g.new')}</span>`}${ART.svg(r.id, 80)}<span class="rr">${ART.RAR[r.rar]}</span><span class="n">${esc(iname(it))}</span></span></span></button>`; };
  function resultSheet(res, n, cost, opened, onClose) {
    openSheet(`<h3>${t('g.h')}</h3><div class="res ${n === 1 ? 'one' : ''}">${res.map(capHtml).join('')}</div>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn ghost" id="gClose">${t('g.close')}</button><button class="btn sky" id="gAgain" ${C.balance < cost ? 'disabled' : ''}>${t('g.again')}</button></div>${window.AtlasShare ? `<div class="eshr">${AtlasShare.btn()}</div>` : ''}`, opened ? 'gres' : '', onClose);
    { const sb = $('sheet').querySelector('.shbtn'); if (sb) sb.onclick = () => AtlasShare.open({ color: '#8a5cf0', head: (AtlasShare.TX[lang] || AtlasShare.TX.en).gacha, items: res.slice().sort((a, b) => b.rar - a.rar).map(r => [ART.svg(r.id, 160), ART.RAR[r.rar]]), path: '' }); }
    const caps = [...document.querySelectorAll('.cap')];
    const openCap = c => { if (c.classList.contains('open')) return; c.classList.add('open'); const r = res[+c.dataset.i]; if (r.rar >= 3) confetti(r.rar === 4 ? 160 : 70); };
    if (opened) { caps.forEach((c, i) => { c.classList.add('open'); c.style.animationDelay = i * 40 + 'ms'; }); const top = Math.max(...res.map(r => r.rar)); if (top >= 3) confetti(top === 4 ? 160 : 90); }   // the machine already played the pop + shimmer
    else { caps.forEach(c => c.onclick = () => openCap(c)); caps.forEach((c, i) => setTimeout(() => openCap(c), 350 + i * 170)); }
    $('gClose').onclick = closeSheet;
    $('gAgain').onclick = () => { closeSheet(); doPull(n); };
  }
  async function doPull(n) {
    const cost = n === 10 ? A_.GACHA.ten : A_.GACHA.one;
    if (busy || C.balance < cost) return toast(t('shop.short'));
    busy = true;
    const res = A_.pull(W, n); refresh(); bumpCoins();
    const g = gacha3();
    renderGacha();
    if (!g) {   // fallback: shake the flat machine, then the flip cards
      const m = $('machine'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake');
      const k = $('knob'); if (k) k.style.transform = 'rotate(360deg)';
      setTimeout(() => { busy = false; resultSheet(res, n, cost, false); renderGacha(); }, 700);
      return;
    }
    const mr = $('machine').getBoundingClientRect();
    if (mr.top < 60 || mr.bottom > innerHeight) $('machine').scrollIntoView({ behavior: 'smooth', block: 'center' });
    const info = r => { const it = ART.byId(r.id);
      return { art: ART.svg(r.id, 160), rar: ART.RAR[r.rar], name: esc(iname(it)), tag: r.dup ? '¢' + t('g.refund', { n: r.refund }) : t('g.new') }; };
    let done = false;
    try { done = await g.play(res, { info, skip: t('g.skip'), onOpen: r => { if (r.rar >= 3) confetti(r.rar === 4 ? 160 : 70); } }); }
    catch (e) { console.error(e); done = true; }
    busy = false; renderGacha(); renderShop();
    if (!done) return;
    if (n === 1) {
      const a = g.actions(`<button class="btn ghost" id="gClose1">${t('g.close')}</button><button class="btn sky" id="gAgain1" ${C.balance < cost ? 'disabled' : ''}>${t('g.again')}</button>`);
      a.querySelector('#gClose1').onclick = () => g.reset();
      a.querySelector('#gAgain1').onclick = () => doPull(1);
    } else if (page === 'gacha') resultSheet(res, n, cost, true, () => g.reset());
    else g.reset();
  }

  /* ---------- DRESS ---------- */
  let dKind = 'icon', dSort = (() => { try { return localStorage.getItem('atlas-dsort') || 'own'; } catch (e) { return 'own'; } })();
  let dRar = (() => { try { const v = localStorage.getItem('atlas-drar'); return v == null ? -1 : +v; } catch (e) { return -1; } })();   // −1 = every rarity
  // the dress-up character as an HTML image over the SVG frame: CSS animations on SVG <image> don't run on iOS Safari.
  // The wrapper keeps the same clip as the SVG's pop clip (the frame's circle + everything above its middle).
  function popChar(av, S) {
    const it = ART.byId(av.icon) || ART.byId(ART.DEFAULT_ICON); if (!it) return '';
    const k = S / 100, f = v => (v * k).toFixed(1);
    const clip = `M${f(-46)} ${f(-89)}H${f(134)}V${f(41)}H${f(85)}A${f(41)} ${f(41)} 0 0 1 ${f(3)} ${f(41)}H${f(-46)}Z`;
    return `<span class="av-cw" style="position:absolute;left:${f(6)}px;top:${f(9)}px;width:${f(88)}px;height:${f(88)}px;clip-path:path('${clip}');-webkit-clip-path:path('${clip}');pointer-events:none"><img class="av-ch" src="${ART.avUrl(it.id)}" alt="" draggable="false" style="display:block;width:100%;height:100%"></span>`;
  }
  // the player card (きせかえ's preview, doubling as My Page): the dressed-up character on its background · name · Lv · coins ·
  // stat tiles (実績 → the achievements tab, games played, login streak, collection) · what is worn · the login week · Google.
  // PC: a tall narrow column sticky beside the items (character + worn items · name/coins/Lv · 2×2 tiles · login week · Google);
  // phones: a compact block
  // (the worn items beside the character; the login week and Google open from the 🔥 tile)
  let ncWk = false;
  function renderCard() {
    const el = $('dprev'), phone = matchMedia('(max-width:760px)').matches, PS = phone ? 92 : 128;
    const { touched, done, s, pos, lv } = profStats(), got = done % 3, nx = esc(t('mp.next', { n: 3 - got }));
    const worn = ['icon', 'bg', 'frame'].map(k => { const it = ART.byId(W.av[k]) || (k === 'icon' ? ART.byId(ART.DEFAULT_ICON) : null);
      return `<div class="dw${k === dKind ? ' on' : ''}"><div class="dwh"><span class="dwk">${t('kind.' + k)}</span>${it ? `<span class="rar r${it.rar}">${ART.RAR[it.rar]}</span>` : ''}</div><b>${it ? esc(iname(it)) : '—'}</b></div>`; }).join('');
    const tile = (ic, v, lbl, attr = '', end = '') => `<${attr ? 'button type="button"' : 'div'} class="nct"${attr}><span class="ic">${ic}</span><b>${v}</b><em>${esc(lbl)}</em>${end}</${attr ? 'button' : 'div'}>`;
    el.classList.toggle('dark', ART.isDark(W.av.bg));
    el.classList.toggle('wk', ncWk);
    el.innerHTML = `<div class="pfbg${ART.isDark(W.av.bg) ? ' dk' : ''}" style="background:${ART.bgDataUri(W.av.bg)}" aria-hidden="true"></div><div class="nc-l"><div class="bgfill" style="background:${ART.bgDataUri(W.av.bg)}"></div>
        <span class="nc-av"><button class="av poke" aria-label="${esc(iname(ART.byId(W.av.icon) || ART.byId(ART.DEFAULT_ICON)))}" style="background:none;box-shadow:none">${ART.avatar(W.av, PS, { pop: true, clear: true, noChar: true })}${popChar(W.av, PS)}</button><button type="button" class="nc-talk">${esc(t('dress.talk'))}</button></span>
        ${phone ? '' : `<div class="dname">${worn}</div>`}</div>
      <div class="nc-side"><div class="nc-top"><input id="dpName" maxlength="16" value="${esc(W.name)}" placeholder="${esc(t('pf.name'))}" aria-label="${esc(t('pf.name'))}"><span class="coin nc-coin"><i>¢</i><span class="coinM">${C.balance.toLocaleString()}</span></span></div>
        <div class="nc-lv"><b>Lv.${lv}</b><span class="nc-lvb" role="img" aria-label="${nx}">${[0, 1, 2].map(i => `<i class="${i < got ? 'on' : ''}"></i>`).join('')}</span><small>${nx}</small></div>
        ${phone ? `<div class="dname">${worn}</div>` : ''}</div>
      <div class="nc-tiles">${tile('🏆', `${done}<small>/${ACH.length}</small>`, t('pf.ach'), ' data-go="ach"', '<span class="nc-ar" aria-hidden="true">›</span>')}${tile('🎲', `${touched}<small>/${ALL_N()}</small>`, t('pf.games'))}${tile('🔥', `${s}<small> ${esc(t('mp.d'))}</small>`, t('mp.streak'), ` data-wk aria-expanded="${ncWk}" aria-controls="ncWk"`, '<svg class="nc-v" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>')}${tile('🎀', `${W.owned.length}<small>/${ART.items.length}</small>`, t('g.coll'))}</div>
      <div class="nc-wk" id="ncWk">${weekHtml(esc(t('login.h')), pos)}<div class="accw"></div></div>`;
    el.querySelector('.poke').onclick = () => pokeAvatar();
    el.querySelector('.nc-talk').onclick = () => talk(el.querySelector('.poke'), null); talkPreload();   // (talking from きせかえ: its 「きせかえ」 button just closes)
    el.querySelector('[data-go=ach]').onclick = () => go('ach');
    el.querySelector('[data-wk]').onclick = e => { ncWk = !ncWk; el.classList.toggle('wk', ncWk); e.currentTarget.setAttribute('aria-expanded', ncWk); };
    $('dpName').onchange = e => setName(e.target.value);
    // wearing an SSR / UR (icon, background or frame): the name card gets the same running light and glow
    const top = Math.max(-1, ...['icon', 'bg', 'frame'].map(k => { const it = ART.byId(W.av[k]); return it ? it.rar : -1; }));
    el.classList.toggle('nr3', top === 3); el.classList.toggle('nr4', top === 4);
    if (top >= 3) { el.insertAdjacentHTML('beforeend', `<i class="rfx ${top === 4 ? 'u' : 's'}"></i><i class="ntw"></i>`); rfxTrack(); }
    renderAcc();
    renderMini();
  }
  // phones: once the name card has scrolled away, a mini card (character on its background + frame · name · what is worn)
  // stays pinned under the header, with the sort chips under it, so every change of clothes stays in sight
  function renderMini() {
    const el = $('dmini'); if (!el) return;
    const worn = ['icon', 'bg', 'frame'].map(k => { const it = ART.byId(W.av[k]) || (k === 'icon' ? ART.byId(ART.DEFAULT_ICON) : null);
      return `<span class="mw${k === dKind ? ' on' : ''}"><i>${t('kind.' + k)}</i>${it ? `<span class="rar r${it.rar}">${ART.RAR[it.rar]}</span>` : ''}<b>${it ? esc(iname(it)) : '—'}</b></span>`; }).join('');
    el.innerHTML = `<span class="mav"><span class="bgfill" style="background:${ART.bgDataUri(W.av.bg)}"></span>${ART.avatar(W.av, 54, { clear: true })}</span>
      <span class="mtx"><b class="mnm">${esc(W.name || t('pf.player'))}</b>${worn}</span>`;
    inFrame('miniPos', miniPos);   // (2026-12-10 perf: in the next frame — read here, mid-render, it laid the page out before the rest of きせかえ was in)
  }
  function miniPos() {
    const el = $('dmini'); if (!el) return;
    const on = page === 'dress' && matchMedia('(max-width:760px)').matches && (() => {
      const hd = document.querySelector('header'), c = $('dprev').getBoundingClientRect();
      return c.height > 0 && c.bottom < (hd ? hd.offsetHeight : 62) + el.offsetHeight + 30; })();
    if (el.classList.contains('on') !== on) { el.classList.toggle('on', on); el.setAttribute('aria-hidden', !on); }
  }
  if ($('dmini')) $('dmini').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  addEventListener('scroll', miniPos, { passive: true });
  addEventListener('resize', miniPos);
  matchMedia('(max-width:760px)').addEventListener('change', () => { if (page === 'dress') renderCard(); });   // the character's size follows the layout
  function renderDress() {
    $('hDress').textContent = t('dress.h');
    renderCard();
    // (2026-11-20) the table moved out (it can be changed during a game); its place is the portal skin
    const SK = window.AtlasSkins, kinds = ['icon', 'bg', 'frame'].concat(SK ? ['skin'] : []); if (!kinds.includes(dKind)) dKind = 'icon';
    $('dseg').innerHTML = kinds.map(k => `<button aria-pressed="${dKind === k}" data-k="${k}">${k === 'skin' ? esc(SK.t('kind', lang)) : t('kind.' + k)}</button>`).join('');
    $('dseg').querySelectorAll('button').forEach(b => b.onclick = () => { dKind = b.dataset.k; renderDress(); });
    dsegPos();
    $('dsort').parentNode.style.display = dKind === 'table' ? 'none' : '';
    $('dItems').classList.toggle('skins', dKind === 'skin');
    const slot = dKind;
    // 'own': only the owned items, the rarest first (2026-11-20) · 'rarD' / 'rarA': every item in sections by rarity (owned first in each section)
    $('dsort').innerHTML = ['own', 'rarD', 'rarA'].map(k => `<button type="button" aria-pressed="${dSort === k}" data-s="${k}">${t('dress.sort.' + k)}</button>`).join('');
    $('dsort').querySelectorAll('button').forEach(b => b.onclick = () => { dSort = b.dataset.s; try { localStorage.setItem('atlas-dsort', dSort); } catch (e) {} renderDress(); });
    const SKS = dKind === 'skin', ownd = it => (SKS ? SK.owned(it.id, W) : W.owned.includes(it.id)) ? 1 : 0, idx = new Map((SKS ? SK.list : ART.items).map((it, i) => [it.id, i]));
    const all = SKS ? SK.list : ART.items.filter(it => it.kind === dKind);
    // the rarity pulldown (left of the sort): only one rarity, or every one
    const rars = [...new Set(all.map(it => it.rar))].sort((a, b) => a - b); if (dRar >= 0 && !rars.includes(dRar)) dRar = -1;
    const rName = r => r < 0 ? esc(t('dress.rar.all')) : ART.RAR[r], btn = $('drar'), pop = $('drarPop');
    btn.setAttribute('aria-label', t('dress.rar.h')); btn.title = t('dress.rar.h');
    btn.innerHTML = rName(dRar); btn.className = dRar < 0 ? '' : 'r' + dRar;
    const openRar = on => { pop.hidden = !on; btn.setAttribute('aria-expanded', on);
      if (on) { pop.innerHTML = [-1].concat(rars).map(r => `<button type="button" role="option" data-r="${r}" aria-selected="${dRar === r}"><i>${dRar === r ? '✓' : ''}</i><b class="${r < 0 ? 'all' : 'r' + r}">${rName(r)}</b></button>`).join('');
        pop.querySelectorAll('[data-r]').forEach(b => b.onclick = e => { e.stopPropagation(); openRar(false); const v = +b.dataset.r; if (v !== dRar) { dRar = v; try { localStorage.setItem('atlas-drar', dRar); } catch (x) {} renderDress(); } }); } };
    btn.onclick = e => { e.stopPropagation(); openRar(pop.hidden); };
    if (!renderDress.rarDoc) { renderDress.rarDoc = 1;   // close on a tap elsewhere / Esc
      document.addEventListener('click', e => { const p = $('drarPop'); if (p && !p.hidden && !p.contains(e.target)) { p.hidden = true; $('drar').setAttribute('aria-expanded', false); } });
      document.addEventListener('keydown', e => { const p = $('drarPop'); if (e.key === 'Escape' && p && !p.hidden) { p.hidden = true; $('drar').setAttribute('aria-expanded', false); } }); }
    openRar(false);
    const list = (dSort === 'own' ? all.filter(ownd) : all).filter(it => dRar < 0 || it.rar === dRar).sort((a, b) => (dSort === 'rarA' ? a.rar - b.rar : b.rar - a.rar) || (ownd(b) - ownd(a)) || idx.get(a.id) - idx.get(b.id));
    const sec = r => { const of = all.filter(it => it.rar === r); return `<div class="dsec r${r}"><span class="rar r${r}">${ART.RAR[r]}</span><span class="dsn">${of.filter(ownd).length} / ${of.length}</span></div>`; };
    // a skin: a little picture of the page in that skin (its background, the header in its colour, a few white cards)
    const skCell = it => { const own = !!ownd(it), on = (W.av.skin || 'base') === it.id, nm = SK.name(it, lang);
      return `<button type="button" class="skc r${it.rar}${it.dark ? ' skdk' : ''}${own ? '' : ' locked'}${on ? ' sel' : ''}" data-id="${it.id}" title="${esc(nm)}" aria-label="${esc(nm)} (${ART.RAR[it.rar]})" aria-pressed="${on}">${own && it.rar >= 3 ? `<i class="rfx ${it.rar === 4 ? 'u' : 's'}"></i>` : ''}<span class="skp${it.def ? ' def' : ''}" style="--hd:${it.hd};--nv:${it.nav}${it.def ? '' : `;background:${it.bg} center/cover`}"${it.def ? '' : ` data-bg="${SK.thumb(it.id)}"`}><i class="skh"><i></i></i></span><span class="skn"><span class="rar r${it.rar}">${ART.RAR[it.rar]}</span><b>${esc(nm)}</b></span>${own ? '' : '<span class="lk" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></span>'}</button>`; };
    const cell = it => { if (SKS) return skCell(it); const own = W.owned.includes(it.id), on = W.av[slot] === it.id;
      return `<button type="button" class="dic r${it.rar}${own ? '' : ' locked'}${on ? ' sel' : ''}" data-kind="${it.kind}" data-id="${it.id}" title="${esc(iname(it))}" aria-label="${esc(iname(it))} (${ART.RAR[it.rar]})" aria-pressed="${on}">${own && it.rar >= 3 ? `<i class="rfx ${it.rar === 4 ? 'u' : 's'}"></i>` : ''}<span class="art">${ART.svg(it.id).replace(/<image href=/g, '<image data-href=')}</span><span class="rl">${ART.RAR[it.rar]}</span>${own ? '' : '<span class="lk" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></span>'}</button>`; };
    // rarity sorts: one rounded box per rarity, tinted in its colour, its heading (badge · owned / all) on the box's top edge
    const groups = []; if (dSort !== 'own') list.forEach(it => { const g = groups[groups.length - 1]; if (g && g.r === it.rar) g.items.push(it); else groups.push({ r: it.rar, items: [it] }); });
    $('dItems').classList.toggle('grouped', dSort !== 'own' && !!list.length);
    $('dItems').innerHTML = (SKS && SK.DEV_ALL ? `<div class="sknote">${esc(SK.t('dev', lang))}</div>` : '') + (!list.length ? `<div class="dempty gnote">${t('dress.none')}</div>`
      : dSort === 'own' ? list.map(cell).join('')
      : groups.map(g => `<section class="dgrp r${g.r}" aria-label="${ART.RAR[g.r]}">${sec(g.r)}<div class="dgg">${g.items.map(cell).join('')}</div></section>`).join(''));
    // (2026-12-11 iPhone fix) the pictures are in the page only near the screen: every cell's picture decoded at once (a few hundred
    // 256px webp, up to 1,600 in the rarity sorts) made iOS Safari drop images and paint the cells and the name card empty.
    // A cell coming within 700px gets its picture; one going further away lets it go (the file stays in the browser's cache).
    if (renderDress.lz) renderDress.lz.disconnect();
    renderDress.lz = AtlasVis.observer((el, on) => {
      if (el.dataset.bg) { el.style.backgroundImage = on ? `url('${el.dataset.bg}')` : 'none'; return; }
      el.querySelectorAll('image[data-href]').forEach(im => { if (on) im.setAttribute('href', im.getAttribute('data-href')); else im.removeAttribute('href'); });
    }, { margin: 700 });
    // (the picture's box is watched, not the cell: AtlasVis keeps one watcher per element, and the cell's is the SSR / UR light's below)
    $('dItems').querySelectorAll('.dic .art,.skc .skp[data-bg]').forEach(c => renderDress.lz.observe(c));
    if (SKS) {   // wear a skin: the whole page changes at once
      $('dItems').querySelectorAll('.skc').forEach(c => { const id = c.dataset.id;
        c.onclick = () => { if (id && !SK.owned(id, W)) return dressInfo(ART.byId(id)); if ((W.av.skin || 'base') === id) { pokeAvatar(); return; } if (id !== 'base') W.av.skin = id; else delete W.av.skin; A_.save(W); skinSync(); renderDress(); pokeAvatar(true); }; });
      if (renderDress.io) renderDress.io.disconnect();
      const fx = $('dItems').querySelectorAll('.skc.r3,.skc.r4');
      if (fx.length) { renderDress.io = AtlasVis.observer((el, on) => el.classList.toggle('vis', on), { margin: 80 }); fx.forEach(c => renderDress.io.observe(c)); }
      return;
    }
    // tap an owned icon to wear it; an unowned one shows its name, rarity and how to get it
    $('dItems').querySelectorAll('.dic').forEach(c => { const id = c.dataset.id;
      if (!W.owned.includes(id)) c.onclick = () => dressInfo(ART.byId(id));
      else if (W.av[slot] === id) c.onclick = () => pokeAvatar();
      else c.onclick = () => { W.av[slot] = id; A_.save(W); renderDress(); pokeAvatar(true); }; });
    // SSR / UR cells animate only while on screen (hundreds of them otherwise run at once)
    if (renderDress.io) renderDress.io.disconnect();
    const fx = $('dItems').querySelectorAll('.dic.r3:not(.locked),.dic.r4:not(.locked)');
    if (fx.length) { renderDress.io = AtlasVis.observer((el, on) => el.classList.toggle('vis', on), { margin: 80 }); fx.forEach(c => renderDress.io.observe(c)); }
  }
  // phone: keep the fixed kind tabs (#dseg) sitting right on top of the bottom tab bar, whatever its height
  function dsegPos() {
    const st = document.documentElement.style, tb = document.querySelector('.tabs'), hd = document.querySelector('header'), dt = document.querySelector('#pg-dress .dtop');
    // (2026-12-09 perf) all three read first, then only a changed one written: a variable set on <html> re-styles the whole page, and a
    // read after it waited for that — it was up to three whole-page re-styles each time, mostly for the same numbers
    const v = [['--tabsH', tb && tb.offsetHeight], ['--hdrH', hd && hd.offsetHeight],   // PC きせかえ: the sticky title/tabs row sits under the header,
      ['--dtopH', dt && dt.offsetHeight ? Math.min(dt.offsetHeight, 140) : null]];   // (capped: a row wrapped while the page was narrow never pushes the card far down)   //  and the name card under that row
    v.forEach(([k, n]) => { if (n == null || n === false) return; const x = n + 'px'; if (st.getPropertyValue(k) !== x) st.setProperty(k, x); });
  }
  addEventListener('resize', dsegPos);   // (also places the updates ticker above the tab bar on every tab;
  if (window.ResizeObserver) { const ro = new ResizeObserver(dsegPos); ro.observe(tabsEl); const dt = document.querySelector('#pg-dress .dtop'), hd = document.querySelector('header'); if (dt) ro.observe(dt); if (hd) ro.observe(hd); }   // (the header too: a banner coming and going changed its height and left the name card too low, 2026-11-10)
  addEventListener('hashchange', () => setTimeout(dsegPos, 0)); if (document.fonts && document.fonts.ready) document.fonts.ready.then(dsegPos);   //  the bar grows when its labels' web font arrives, e.g. Arabic)
  function dressInfo(it) {
    openSheet(`<div class="dinfo"><div class="card item r${it.rar} locked" data-kind="${it.kind}"><span class="rar">${ART.RAR[it.rar]}</span><div class="art">${ART.svg(it.id)}</div></div>
      <h3>${esc(iname(it))}</h3><div class="gnote">${it.kind === 'skin' && window.AtlasSkins ? esc(AtlasSkins.t('kind', lang)) : t('kind.' + it.kind)} · ${t('dress.notyet')}</div><p class="dget">${it.earn ? '🎁 ' + esc(it.earn.how[lang] || it.earn.how.en) : t('dress.get')}</p>
      <div class="dbtns">${it.earn ? '' : `<button class="btn sun" id="diG">${t('tab.gacha')}</button><button class="btn sky" id="diS">${t('tab.shop')}</button>`}<button class="btn ghost" id="diX">${t('g.close')}</button></div></div>`, 'dsh');
    // (2026-11-14) a game's own guide (it.earn: クジャクパイ in 上海) is won by playing that game — no gacha / shop buttons
    if (!it.earn) { $('diG').onclick = () => { closeSheet(); go('gacha'); }; $('diS').onclick = () => { closeSheet(); go('shop'); }; }
    $('diX').onclick = closeSheet;
  }
  // tap the character in the dress-up preview: it reacts with a random little animation (+ hearts / stars / notes popping out)
  const POSES = ['hop', 'spin', 'wiggle', 'squish', 'dance', 'flip'];
  const PUFF = {
    heart: c => `<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.4 4.4 0 0 1 8-2.6A4.4 4.4 0 0 1 20 10c0 5.8-8 11-8 11z" fill="${c}"/></svg>`,
    star: c => `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.7 6.2 20l1.4-6.4L2.7 9.2l6.5-.7z" fill="${c}"/></svg>`,
    note: c => `<svg viewBox="0 0 24 24"><path d="M9 17.5V5l11-2v12" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><circle cx="6.5" cy="17.5" r="3.2" fill="${c}"/><circle cx="17.5" cy="15" r="3.2" fill="${c}"/></svg>`,
  };
  let lastPose = '';
  function pokeAvatar(wear) {
    const av = document.querySelector('#dprev .poke'); if (!av) return;
    let pose = wear ? 'hop' : POSES[Math.floor(Math.random() * POSES.length)];
    if (!wear && pose === lastPose) pose = POSES[(POSES.indexOf(pose) + 1) % POSES.length];
    lastPose = pose;
    POSES.forEach(p => av.classList.remove('p-' + p)); void av.offsetWidth; av.classList.add('p-' + pose);
    clearTimeout(av._t); av._t = setTimeout(() => av.classList.remove('p-' + pose), 1100);
    const it = ART.byId(W.av.icon), rar = it ? it.rar : 0;
    const kinds = pose === 'dance' ? ['note'] : pose === 'spin' || rar >= 3 ? ['star', 'heart'] : ['heart'];
    const cols = rar >= 4 ? ['#ffc928', '#ff8fc7', '#7fd3ff', '#a17cff'] : rar >= 3 ? ['#b08cff', '#ffd34f', '#ff8fc7'] : ['#ff7fa0', '#ffb3c8', '#ffd34f'];
    const n = 4 + Math.min(rar, 3) * 2;
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('i'), k = kinds[i % kinds.length], a = (-90 + (i / (n - 1 || 1) - .5) * 150) * Math.PI / 180, d = 60 + Math.random() * 40;
      sp.className = 'puff'; sp.innerHTML = PUFF[k](cols[i % cols.length]);
      sp.style.cssText = `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--r:${(Math.random() - .5) * 60}deg;--s:${.7 + Math.random() * .6};animation-delay:${i * 35}ms`;
      av.appendChild(sp); setTimeout(() => sp.remove(), 1400);
    }
    ({ hop: () => SFX.boing(), spin: () => SFX.whoosh(0, .35), wiggle: () => { SFX.tok(); SFX.tok(160); SFX.tok(320); }, squish: () => SFX.boing(), dance: () => SFX.chime(), flip: () => { SFX.whoosh(0, .3); SFX.tok(420); } })[pose]();
    if (rar >= 3) SFX.shimmer(150);
  }

  /* ---------- overlay / toast / confetti ---------- */
  let sheetClose = null;
  function openSheet(html, cls = '', onClose = null) { $('sheet').className = 'sheet' + (cls ? ' ' + cls : ''); $('sheet').innerHTML = html; $('ov').classList.add('on'); sheetClose = onClose; }
  function closeSheet() { $('ov').classList.remove('on'); const f = sheetClose; sheetClose = null; if (f) f(); }
  $('ov').addEventListener('click', e => { if (e.target === $('ov')) closeSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('ov').classList.contains('on')) closeSheet(); });
  let toastT = 0;
  function toast(s) { const el = $('toast'); el.textContent = s; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }
  function bumpCoins(el) { const p = el || $('coinPill'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
  // confetti: light on the GPU — a half-resolution canvas (scaled up by CSS), no save/restore per piece,
  // time-based motion (same speed at any frame rate), fewer pieces on phones; a new burst joins the running one
  const CF = { ps: [], run: false };
  window.AtlasConfetti = n => confetti(n);
  function confetti(n) {
    const cv = $('confetti'), g = cv.getContext('2d'), K = .5, W0 = Math.round(innerWidth * K), H0 = Math.round(innerHeight * K);
    if (cv.width !== W0 || cv.height !== H0) { cv.width = W0; cv.height = H0; }
    const cols = ['#ff5d5d', '#ffc928', '#3ccf91', '#36b4ff', '#8d6bff', '#ff7fbe'];
    n = Math.round(n * (matchMedia('(pointer: coarse)').matches ? .5 : .8));
    for (let i = 0; i < n; i++) CF.ps.push({ x: W0 / 2 + (Math.random() - .5) * 100, y: H0 * .45, vx: (Math.random() - .5) * 7 * 60, vy: (-Math.random() * 7 - 2) * 60, r: Math.random() * 6.28, vr: (Math.random() - .5) * 14, s: 3 + Math.random() * 3.5, c: cols[i % cols.length], life: 1.9 + Math.random() * .5 });
    if (CF.run) return; CF.run = true; cv.style.display = 'block';
    let last = performance.now();
    (function step(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W0, H0);
      CF.ps = CF.ps.filter(p => (p.life -= dt) > 0 && p.y < H0 + 20);
      for (const p of CF.ps) {
        p.vy += 13.5 * 60 * dt; p.vx *= Math.pow(.99, dt * 60); p.x += p.vx * dt; p.y += p.vy * dt * .5; p.r += p.vr * dt;
        const c = Math.cos(p.r), sn = Math.sin(p.r); g.setTransform(c, sn, -sn, c, p.x, p.y); g.globalAlpha = Math.min(1, p.life * 2); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      }
      g.globalAlpha = 1;
      if (CF.ps.length) requestAnimationFrame(step); else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W0, H0); CF.run = false; cv.style.display = 'none'; }
    })(last);
  }

  /* ---------- welcome: login bonus (character popup) + new achievements ---------- */
  function welcome() {
    const lb = A_.claimLogin(W);
    const fresh = ACH.filter(a => a.done && !W.seen[a.id]);
    refresh();
    // (2026-12-01) two or more presents at once, or the very first visit: one popup for all of them (it was a chain of popups);
    // the first visit also asks the name here, once for every game (the games' own profile popup is then skipped: atlas-profile-asked)
    if (W.name && !profAsked()) try { localStorage.setItem('atlas-profile-asked', 'portal'); } catch (e) {}   // (a name is already set here: the games don't ask for one again)
    const first = !W.name && !profAsked(), n = (skinGot.length ? 1 : 0) + (lb ? 1 : 0) + (fresh.length ? 1 : 0);
    if (first || n >= 2) { const got = skinGot; skinGot = []; welcomePop(first, got, lb, fresh); return keepSafe(); }
    const rest = () => { if (lb) return loginPop(lb, () => { if (fresh.length) achSheet(fresh); }); if (fresh.length) achSheet(fresh); };
    if (skinGot.length) { const got = skinGot; skinGot = []; giftPop(got, rest); return keepSafe(); }
    rest(); keepSafe();
  }
  /* ---------- keeping the record safe (2026-12-01) ----------
     · storage.persist(): asks the browser not to clear this site's saves when space runs low (Chrome / Safari decide by
       themselves, no question; Firefox would ask with a bar of its own, so it isn't asked there)
     · once some progress exists (3 games touched or 5 awards) and nobody is signed in: one banner, 「Googleでログイン」,
       in the missions' queue (it waits for the day's popup); a tap signs in. Shown once per device ('atlas-acc-nudge'). */
  function keepSafe() {
    try { const S = navigator.storage; if (S && S.persist && !/firefox/i.test(navigator.userAgent)) S.persisted().then(p => p || S.persist()).catch(() => {}); } catch (e) {}
    if (keepSafe.t) return;   // (10 s later: the sign-in kept from last time is restored by then, so a signed-in player isn't asked)
    keepSafe.t = setTimeout(() => { keepSafe.t = 0; nudge(); }, 10000);
  }
  function nudge() {
    try {
      const AC = window.AtlasAccount, st = AC && AC.state(); if (session || document.hidden || !st || !st.available || !st.ready || st.user || !window.AtlasMissions || !AtlasMissions.toast) return;
      if (localStorage.getItem('atlas-acc-nudge')) return;
      const touched = touchedN(), done = ACH.filter(a => a.done).length;
      if (touched < 3 && done < 5) return;
      localStorage.setItem('atlas-acc-nudge', String(Date.now()));
      AtlasMissions.toast({ pic: GLOGO, k: t('acc.in'), n: t('acc.nudge'), cls: 'acc', go: () => AtlasAccount.signIn() });
    } catch (e) {}
  }
  const profAsked = () => { try { return !!localStorage.getItem('atlas-profile-asked'); } catch (e) { return true; } };
  function welcomePop(first, gifts, lb, fresh) {
    const SK = window.AtlasSkins, day = Math.floor(Date.parse(A_.ymd(Date.now())) / 864e5), gid = GUIDES[day % GUIDES.length], who = guideWho(gid);
    const achAmt = fresh.reduce((s, a) => s + A_.TIER_COINS[a.tier], 0), amt = (lb ? lb.amt : 0) + achAmt, from = C.balance - amt;
    const pos = lb ? ((lb.streak - 1) % 7) + 1 : 0, sk = gifts.length && SK;
    if (amt) showCoins(from);   // the counter rises as the coins land
    const say = first ? t('wl.say') : lb ? t('lb.say') : sk ? SK.t('giftSay', lang) : t('ach.got');
    let done = false;
    const fin = wear => {
      if (done) return; done = true;
      if (first) { const v = ($('wlName') && $('wlName').value || '').replace(/[\u0000-\u001f\u007f<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 16); if (v) setName(v); try { localStorage.setItem('atlas-profile-asked', String(Date.now())); } catch (e) {} }
      if (fresh.length) { fresh.forEach(a => { W.seen[a.id] = 1; }); A_.save(W); }
      const src = $('lbAmt') ? $('lbAmt').querySelector('i').getBoundingClientRect() : null;
      $('ov').classList.remove('on'); sheetClose = null;
      const after = () => { refresh(); render(page); if (wear) { dKind = 'skin'; go('dress'); } };
      if (amt) { flyCoins(src, from, C.balance, after); confetti(90); } else { after(); if (gifts.length || first) confetti(60); }
    };
    openSheet(`<div class="lbp wl">
        <div class="lb-sky"><span class="rays"></span><img class="lb-ch" src="../images/atlas/g-${gid}.webp?v=1" alt="">
          <div class="lb-bub">${who ? `<b>${esc(who)}</b>` : ''}<span>${esc(say)}</span></div></div>
        <h3>${esc(t(first ? 'wl.h' : 'wl.h2'))}</h3>
        ${first ? `<label class="wl-nm"><span>${esc(t('wl.name'))}</span><input id="wlName" type="text" maxlength="16" autocomplete="nickname" enterkeyhint="done" placeholder="${esc(t('pf.name'))}"></label>` : ''}
        <div class="wl-ls">
          ${sk ? `<section class="wl-it"><h4>${esc(SK.t('giftH', lang))}</h4><div class="gift-sk">${gifts.map(id => { const s = SK.byId(id); return `<figure class="r${s.rar}"><img src="${SK.thumb(id)}" alt=""><span class="rar r${s.rar}">${ART.RAR[s.rar]}</span><figcaption>${esc(SK.name(s, lang))}</figcaption></figure>`; }).join('')}</div></section>` : ''}
          ${lb ? `<section class="wl-it"><h4>${esc(t('login.h'))}<small>🔥 ${esc(t('login.day', { n: lb.streak }))}</small></h4><div class="lb-week">${[1, 2, 3, 4, 5, 6, 7].map(d => `<span class="${d < pos ? 'on' : d === pos ? 'on now' : ''}${d === 7 ? ' big' : ''}">${d === 7 ? '★' : d}</span>`).join('')}</div></section>` : ''}
          ${fresh.length ? `<section class="wl-it"><h4>${esc(t('ach.got'))}<small>${esc(t('wl.ach', { n: fresh.length }))}</small></h4></section>` : ''}
        </div>
        ${amt ? `<div class="total" id="lbAmt"><i></i>+${amt.toLocaleString()}</div>` : ''}
        <div class="gift-b">${sk ? `<button class="btn ghost" id="wlWear">${esc(SK.t('giftGo', lang))}</button>` : ''}<button class="btn sun big" id="wlTake">${esc(t(amt || gifts.length ? 'ach.take' : 'wl.go'))}</button></div></div>`, 'lbs wls', () => fin(0));
    $('wlTake').onclick = () => fin(0); if ($('wlWear')) $('wlWear').onclick = () => fin(2);
    if ($('wlName')) $('wlName').addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); $('wlName').blur(); } });
    SFX.fanfare(250);
    const burst = () => setTimeout(() => { if (!done) confetti(50); }, 420);
    if (document.readyState === 'complete') burst(); else addEventListener('load', burst, { once: true });
  }
  // the skins' present (2026-11-20): an Atlamo hands over the two skins
  function giftPop(ids, after) {
    const SK = window.AtlasSkins, T = k => esc(SK.t(k, lang)), day = Math.floor(Date.now() / 864e5), gid = GUIDES[day % GUIDES.length];
    const who = guideWho(gid);
    let done = false; const fin = wear => { if (done) return; done = true; $('ov').classList.remove('on'); sheetClose = null; if (wear) { dKind = 'skin'; go('dress'); } after && after(); };
    openSheet(`<div class="lbp gift">
        <div class="lb-sky"><span class="rays"></span><img class="lb-ch" src="../images/atlas/g-${gid}.webp?v=1" alt="">
          <div class="lb-bub">${who ? `<b>${esc(who)}</b>` : ''}<span>${T('giftSay')}</span></div></div>
        <h3>${T('giftH')}</h3>
        <div class="gift-sk">${ids.map(id => { const s = SK.byId(id); return `<figure class="r${s.rar}"><img src="${SK.thumb(id)}" alt=""><span class="rar r${s.rar}">${ART.RAR[s.rar]}</span><figcaption>${esc(SK.name(s, lang))}</figcaption></figure>`; }).join('')}</div>
        <div class="gift-b"><button class="btn ghost" id="gfOk">${T('giftOk')}</button><button class="btn sun" id="gfGo">${T('giftGo')}</button></div></div>`, 'lbs', () => fin(0));
    $('gfOk').onclick = () => fin(0); $('gfGo').onclick = () => fin(2);
    SFX.fanfare(250);
    const burst = () => setTimeout(() => { if (!done) confetti(60); }, 420);
    if (document.readyState === 'complete') burst(); else addEventListener('load', burst, { once: true });
  }
  function achSheet(fresh) {
    const total = fresh.reduce((s, a) => s + A_.TIER_COINS[a.tier], 0), show = fresh.slice(0, 6);
    openSheet(`<h3>${t('ach.got')}</h3><div class="newach">${show.map(achHtml).join('')}${fresh.length > show.length ? `<div class="gnote" style="text-align:center">+${fresh.length - show.length}</div>` : ''}</div>
      <div class="total"><i></i>+${total.toLocaleString()}</div><button class="btn sun" id="take">${t('ach.take')}</button>`);
    $('take').onclick = () => { fresh.forEach(a => { W.seen[a.id] = 1; }); A_.save(W); closeSheet(); bumpCoins(); confetti(90); render(page); };
    confetti(70);
  }
  // the guide characters take turns (one per day) handing over the bonus
  const GUIDES = ['shogi', 'knight', 'disc', 'tile', 'stone', 'dot', 'plop', 'gem', 'dice', 'owl', 'crab', 'gold'];
  // the guide's name before icons3d.js has come in (it loads after the page: the first popup of the day can come sooner, 2026-12-01)
  const GUIDE_NAME = { shogi: ['ショウギツネ', 'Shogitsune'], knight: ['ナイトン', 'Knighton'], disc: ['リバガメ', 'Flipturtle'], tile: ['スウボ', 'Numbot'], stone: ['ゴイシペン', 'Stoneguin'], dot: ['ハコピヨ', 'Boxchick'], plop: ['ポトンウサ', 'Plopbun'], gem: ['マンカラビ', 'Gembeetle'], dice: ['ダイスン', 'Dicepup'], owl: ['モリフク', 'Millowl'], crab: ['チェッカニ', 'Checkrab'], gold: ['キンダイスン', 'Goldpup'] };
  const guideWho = gid => { const info = window.Icons3D && Icons3D.MON_INFO && Icons3D.MON_INFO[gid]; if (info) return lang === 'ja' ? info.ja : info.en; const n = GUIDE_NAME[gid]; return n ? n[lang === 'ja' ? 0 : 1] : ''; };
  const showCoins = n => { $('coinN').textContent = n.toLocaleString(); document.querySelectorAll('.coinM').forEach(e => { e.textContent = n.toLocaleString(); }); };
  function loginPop(lb, after) {
    const day = Math.floor(Date.parse(A_.ymd(Date.now())) / 864e5), gid = GUIDES[day % GUIDES.length];
    const who = guideWho(gid);
    const pos = ((lb.streak - 1) % 7) + 1, from = C.balance - lb.amt;
    showCoins(from);   // the counter rises as the coins land
    let taken = false;
    const take = () => {
      if (taken) return; taken = true;
      const src = $('lbAmt') ? $('lbAmt').querySelector('i').getBoundingClientRect() : null;
      $('ov').classList.remove('on'); sheetClose = null;
      flyCoins(src, from, C.balance, () => { refresh(); if (page === 'home') renderProfile(); else if (page === 'dress') renderCard(); after && after(); });
      confetti(90);
    };
    openSheet(`<div class="lbp">
        <div class="lb-sky"><span class="rays"></span><img class="lb-ch" src="../images/atlas/g-${gid}.webp?v=1" alt="">
          <div class="lb-bub">${who ? `<b>${esc(who)}</b>` : ''}<span>${esc(t('lb.say'))}</span></div></div>
        <h3>${esc(t('login.h'))}</h3>
        <div class="lb-week">${[1, 2, 3, 4, 5, 6, 7].map(d => `<span class="${d < pos ? 'on' : d === pos ? 'on now' : ''}${d === 7 ? ' big' : ''}">${d === 7 ? '★' : d}</span>`).join('')}</div>
        <div class="lb-st">🔥 ${esc(t('login.day', { n: lb.streak }))} · ${esc(t('lb.week'))}</div>
        <div class="total" id="lbAmt"><i></i>+${lb.amt.toLocaleString()}</div>
        <button class="btn sun big" id="lbTake">${esc(t('ach.take'))}</button></div>`, 'lbs', take);
    $('lbTake').onclick = take;
    SFX.fanfare(250);
    // the first burst waits for the page to have loaded (images decoding, fonts) so it isn't drawn over a busy main thread
    const burst = () => setTimeout(() => { if (!taken) confetti(40); }, 420);
    if (document.readyState === 'complete') burst(); else addEventListener('load', burst, { once: true });
  }
  // coins burst out of the popup and fly into the coin counter (header pill, or the hero's pill on phones)
  function flyCoins(src, from, to, done) {
    const vis = e => e && e.getClientRects().length && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().bottom > 0;
    const tgtEl = [$('coinPill'), document.querySelector('.heroCoin'), document.querySelector('#prof .coin')].find(vis);
    const tr = tgtEl ? tgtEl.querySelector('i').getBoundingClientRect() : { left: innerWidth - 60, top: 20, width: 24, height: 24 };
    const sx = src ? src.left + src.width / 2 : innerWidth / 2, sy = src ? src.top + src.height / 2 : innerHeight / 2;
    const tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2, N = 12;
    let landed = 0;
    for (let i = 0; i < N; i++) {
      const c = document.createElement('i'); c.className = 'flycoin'; c.style.left = sx + 'px'; c.style.top = sy + 'px'; document.body.appendChild(c);
      const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 70, bx = Math.cos(a) * r, by = Math.sin(a) * r - 30;
      const an = c.animate([
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { transform: `translate(calc(-50% + ${bx}px), calc(-50% + ${by}px)) scale(1.15) rotateY(180deg)`, opacity: 1, offset: .3 },
        { transform: `translate(calc(-50% + ${(bx + tx - sx) * .5}px), calc(-50% + ${Math.min(by, ty - sy) - 60}px)) scale(1) rotateY(360deg)`, offset: .65 },
        { transform: `translate(calc(-50% + ${tx - sx}px), calc(-50% + ${ty - sy}px)) scale(.6) rotateY(540deg)`, opacity: 1 },
      ], { duration: 820, delay: i * 55, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'both' });
      an.onfinish = () => { c.remove(); landed++; showCoins(Math.round(from + (to - from) * landed / N)); SFX.coin(); bumpCoins(tgtEl);
        if (landed === N) { showCoins(to); done && done(); } };
    }
  }

  /* ---------- language apply ---------- */
  // the sub line under a kicker-style title never grows wider than the main title
  function fitWM(b, sm) { if (!b || !sm) return; sm.style.fontSize = ''; const k = b.querySelector('.wk'); if (!k || sm.hidden) return; const r = document.createRange(); r.setStartAfter(k); r.setEnd(b, b.childNodes.length); const mw = r.getBoundingClientRect().width, sw = sm.scrollWidth; if (mw > 0 && sw > mw) sm.style.fontSize = Math.max(7, parseFloat(getComputedStyle(sm).fontSize) * mw / sw * .98) + 'px'; }
  // narrow phones: when the title (or its subtitle) would be cut off with "…", the compass emblem steps aside to give it room;
  // if even that is not enough (very small screens), the title shrinks just enough to fit (2026-11-14)
  const fitBrand = () => {
    const b = $('wm'), sm = $('wmSub'), br = b && b.closest('.brand'); if (!b) return;
    const over = () => b.scrollWidth > b.clientWidth || (sm && !sm.hidden && sm.scrollWidth > sm.clientWidth);
    if (br) br.classList.remove('noem'); b.style.fontSize = ''; fitWM(b, sm);
    if (!over() || !br) return;
    br.classList.add('noem'); fitWM(b, sm);
    for (let i = 0; i < 12 && over(); i++) { b.style.fontSize = parseFloat(getComputedStyle(b).fontSize) * .96 + 'px'; if (sm && sm.scrollWidth > sm.clientWidth) sm.style.fontSize = parseFloat(getComputedStyle(sm).fontSize) * .96 + 'px'; }
  };
  let fbRaf = 0; const fitBrandSoon = () => { cancelAnimationFrame(fbRaf); fbRaf = requestAnimationFrame(() => { fbRaf = 0; fitBrand(); }); };
  if (document.fonts) document.fonts.ready.then(() => fitBrand()); addEventListener('resize', () => fitBrand());
  // Chinese face (see index.html html[lang^=zh]): the stylesheet is added the first time Chinese is picked (Google Fonts slices it by unicode-range)
  // (2026-12-01) Hindi and Arabic the same way (index.html adds theirs at once when the page opens in that language)
  function zhFont() {
    const f = lang === 'zh' ? 'SC' : lang === 'zh-TW' ? 'TC' : lang === 'hi' ? 'Devanagari' : lang === 'ar' ? 'Arabic' : ''; if (!f || document.getElementById('zhf' + f)) return;
    const l = document.createElement('link'); l.id = 'zhf' + f; l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=Noto+Sans+${f}:wght@${f.length > 2 ? '500;700' : '500;700;900'}&display=swap`; document.head.appendChild(l);
    l.onload = () => { if (document.fonts) document.fonts.ready.then(() => { try { fitBrand(); if (page === 'home') renderHero(true); } catch (e) {} }); };
  }
  function applyLang() {
    if ($('optBtn')) { $('optBtn').setAttribute('aria-label', ot('t')); $('optBtn').title = ot('t'); }
    zhFont();
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const title = t('title');
    $('wm').innerHTML = lang === 'en' || /[^\x00-\x7f]/.test(title) === false ? [...title].map(c => `<span>${esc(c)}</span>`).join('') : esc(title);
    if (lang === 'ja') $('wm').innerHTML = [...title].map(c => `<span>${esc(c)}</span>`).join('');
    { const KW = {"en": ["WORLD", "Board Game Atlas"], "es": ["ATLAS MUNDIAL", "Juegos de Mesa"], "fr": ["ATLAS MONDIAL", "Jeux de société"], "pt": ["ATLAS MUNDIAL", "Jogos de Tabuleiro"], "de": ["WELT", "Brettspiel-Atlas"], "id": ["ATLAS DUNIA", "Permainan Papan"], "tr": ["DÜNYA ATLASI", "Masa Oyunları"]}[lang]; if (KW) $('wm').innerHTML = `<i class="wk">${esc(KW[0])}</i>` + [...KW[1]].map(c => `<span>${esc(c)}</span>`).join(''); }   // Latin languages: a small ruled kicker over the shorter main title
    $('wmSub').textContent = t('sub');
    fitBrandSoon();   // (2026-12-03 perf: measured in the next frame, after the page is redrawn in the new language — one layout, not one per measurer)
    document.title = title + ' — ' + (lang === 'en' ? '世界のボドゲ大百科' : 'World Board Game Atlas');
    $('langSel').value = lang; $('langCode').textContent = lang === 'zh-TW' ? 'TW' : lang.toUpperCase();
    $('homeBtn').setAttribute('aria-label', t('tab.home')); $('footBack').textContent = t('back'); $('footPriv').textContent = t('privacy');
    tabsEl.querySelectorAll('.tab').forEach(b => { b.querySelector('span').textContent = t('tab.' + b.dataset.k); });
    requestAnimationFrame(fitHeader);
    document.querySelectorAll('#gsSeg button').forEach(b => { b.textContent = t('tab.' + b.dataset.v); });
    if (window.AtlasMissions) try { AtlasMissions.sync(); } catch (e) {}   // (the missions' button / panel follow the language, 2026-11-12)
  }
  // game-styled language picker (the native <select> stays as the source of the options)
  const LNAME = { ja: 'Japanese', en: 'English', zh: 'Chinese', ko: 'Korean', es: 'Spanish', fr: 'French', pt: 'Portuguese', de: 'German', hi: 'Hindi', ar: 'Arabic', ru: 'Russian', 'zh-TW': 'Chinese', id: 'Indonesian', tr: 'Turkish' };
  function openLang(on) {
    const pop = $('langPop'), btn = $('langBtn');
    if (on === undefined) on = pop.hidden;
    if (on) pop.innerHTML = [...$('langSel').options].map(o => `<button type="button" role="option" data-l="${o.value}" aria-selected="${o.value === lang}"><b>${esc(o.text)}</b><small>${o.value === 'zh-TW' ? 'TW' : o.value.toUpperCase()} · ${LNAME[o.value]}</small></button>`).join('');
    pop.hidden = !on; btn.setAttribute('aria-expanded', on);
    if (!on && pop.classList.contains('lcas')) { pop.classList.remove('lcas'); pop.style.left = pop.style.top = ''; const r = document.querySelector('#optPop .orow[data-o="lang"]'); if (r) { r.classList.remove('on'); r.removeAttribute('aria-expanded'); } }
    pop.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { openLang(false); if (b.dataset.l !== lang) { $('langSel').value = b.dataset.l; $('langSel').dispatchEvent(new Event('change')); } });
  }
  $('langBtn').onclick = e => { e.stopPropagation(); openLang(); };
  document.addEventListener('click', e => { if (!$('langPop').hidden && !$('langPop').contains(e.target)) openLang(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('langPop').hidden) openLang(false); });
  $('langSel').onchange = e => { const lg = e.target.value; (window.ATLAS_I18N_LOAD ? ATLAS_I18N_LOAD(lg) : Promise.resolve()).then(() => { lang = I[lg] ? lg : 'ja'; try { localStorage.setItem('aicoding-lang', lang); } catch (x) {} applyLang(); render(page); const bv = $('bv'); if (bv.classList.contains('on') && !bv.classList.contains('playing') && bvGame) openBoard0(bvGame.id, false, false, true); else if (bv.classList.contains('on')) try { renderPlace(); } catch (x) {} }); };   // (only the page's language is loaded: atlas/i18n/<lang>.js)

  // 博物館 (atlas/museum.js, 2026-11-21): its rooms — 地図 (atlas/worldmap.js), 系統樹 (atlas/museum/tree.js) …; a pin's / a node's ▶
  // flies its icon into the board view like the home icons
  function renderMuseum() {
    // (2026-12-01) museum.js / museum.css and the map come in after the page (index.html AtlasMuseumLoad): fetched now if not here yet
    if (!window.AtlasMuseum) { if (window.AtlasMuseumLoad) AtlasMuseumLoad().then(() => { if (page === 'museum' && window.AtlasMuseum) renderMuseum(); }); return; }
    const room = muRoom; muRoom = null;
    if (muEx) { const id = muEx; muEx = null; let n = 0; const tryOpen = () => { if (window.AtlasGallery && document.querySelector('#pg-museum .gxgrid .gxc')) AtlasGallery.open(id); else if (++n < 150) setTimeout(tryOpen, 100); }; setTimeout(tryOpen, 0); }
    AtlasMuseum.render($('pg-museum'), { games: A_.GAMES, lang, gname, no: gno, art: g => artImg(g), open: (id, img, o) => { if (o && o.rule) { pref[id + ':rule'] = o.rule; if (o.size) pref[id + ':size'] = o.size; try { localStorage.setItem('atlas-play', JSON.stringify(pref)); } catch (x) {} }
        if (o && o.board) try { if (window.Table3D && Table3D.setBoard && Table3D.BOARDS && Table3D.BOARDS[id]) Table3D.setBoard(id, o.board); else localStorage.setItem('atlas-' + id + '-look', o.board); } catch (x) {}   // (a board of the game — air hockey: table hockey's エアホッケー台; tables3d.js may not be in yet: its own key)
        flyOpen(id, img); }, room,
      page: r => { if (window.AtlasMissions) AtlasMissions.page(r); }, achDone: gid => ACH.filter(a => a.gid === gid && a.done).length,
      // (所蔵品: the museum's own Atlamo, ミュゼフク) give the items not owned yet; returns them as { id, name, img }
      // (館内スタンプ帳: the stamps' coins — added to the wallet's bonus like the missions' rewards)
      coins: n => { W = A_.load(); W.bonus = (W.bonus || 0) + n; A_.save(W); try { (SFX.coin || SFX.tap)(); } catch (e) {} try { confetti(n >= 1000 ? 90 : 40); } catch (e) {} try { refresh(); } catch (e) {} },
      grant: ids => { W = A_.load(); const nw = ids.filter(id => !W.owned.includes(id)); if (!nw.length) return []; nw.forEach(id => W.owned.push(id)); A_.save(W); try { refresh(); } catch (e) {}
        return nw.map(id => { const it = ART.items.find(x => x.id === id); return { id, name: it ? iname(it) : id, img: it && it.d ? `../images/atlas/av/${it.d.sp}-${it.d.t}.webp` : '' }; }); } });
  }
  // the header's house: the Atlas's own home tab (not the CALMDUST top page); over a board it reloads the portal's home
  { const hb = $('homeBtn'); if (hb) hb.addEventListener('click', e => { if (document.querySelector('#bv.on,#hist.on') || document.documentElement.classList.contains('hs-open')) return;
    e.preventDefault(); if (page !== 'home') go('home'); scrollTo({ top: 0, behavior: 'smooth' }); }); }
  let renderSig = '';
  function render(k) {
    try { renderSig = lsSig(); } catch (e) {}
    sfxIcon(); npcIcon();
    if (window.AtlasMissions) AtlasMissions.page(k);   // (ミッション: the pages opened)
    renderUpdLine();
    if (PRE_PG && PRE_PG[k]) preRoom();
    if (k === 'home') renderHome(); else if (k === 'games') renderGames(); else if (k === 'museum') renderMuseum(); else if (k === 'ach') renderAch();
    else if (k === 'gacha') { renderGacha(); renderShop(); } else if (k === 'dress') renderDress();
  }
  // progress may change in another tab (a game) — re-read when coming back
  // (only when something was saved meanwhile or the day changed: re-rendering the same page restarted its animations and
  // the updates row, a jolt on every return to the tab, 2026-11-11)
  const lsSig = () => { let h = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === 'atlas-avtalk-recent' || k === 'atlas-sync-meta') continue; const v = k + '=' + localStorage.getItem(k); for (let j = 0; j < v.length; j++) h = (h * 31 + v.charCodeAt(j)) | 0; } } catch (e) { return Math.random(); } return A_.ymd(Date.now()) + ':' + h; };
  let visSig = '';
  document.addEventListener('visibilitychange', () => { if (document.hidden) { visSig = lsSig(); return; } if (!session) { const sg = lsSig(); if (sg !== visSig) { W = A_.load(); refresh(); render(page); } welcome(); } });
  /* ---------- idle: pause CSS/SVG animations while the tab is hidden or the window isn't focused ---------- */
  (function idle() {
    const st = document.createElement('style'); st.textContent = 'html.atlas-idle *,html.atlas-idle *::before,html.atlas-idle *::after{animation-play-state:paused!important}'; document.head.appendChild(st);
    // an SVG added while idle (the home redrawn by a sync, a place change … in the background) is paused as it arrives: it
    // used to start turning on its own while the window was still behind (the logo's ring, 2026-11-11)
    const mo = window.MutationObserver ? new MutationObserver(rs => { const l = []; rs.forEach(r => r.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.tagName.toLowerCase() === 'svg') l.push(n); else if (n.querySelector) n.querySelectorAll('svg').forEach(x => l.push(x)); })); if (l.length) svgSync(l); }) : null;
    const set = () => { const on = document.hidden || (!document.hasFocus() && !(window.Table3D && Table3D.isLive && Table3D.isLive())); document.documentElement.classList.toggle('atlas-idle', on);   // (an online game in progress keeps its animations while the window is behind: Table3D.live)
      if (on !== svgIdle) { svgIdle = on; if (mo) { if (on) mo.observe(document.body, { childList: true, subtree: true }); else mo.disconnect(); } }
      svgSync(); };
    document.addEventListener('visibilitychange', set); addEventListener('blur', set); addEventListener('blur', () => setTimeout(set, 0)); addEventListener('focus', set); addEventListener('pageshow', set); addEventListener('t3live', set);
    set();
  })();

  // ミッション (atlas/missions.js, 2026-11-11): the button at the bottom right and its popup
  const msCtx = { t, lang: () => lang, W: () => W, P: () => P, ACH: () => ACH, save: d => A_.save(d), refresh: () => refresh(), games: A_.GAMES, gname, esc,
    sfx: k => { try { (SFX[k] || SFX.tap)(); } catch (e) {} }, confetti: n => confetti(n),
    playable: () => A_.GAMES.filter(g => (window.Atlas3D && Atlas3D[g.id] && Atlas3D[g.id].table) || (window.AtlasLazy && AtlasLazy.hasPlay(g.id))).map(g => g.id),
    levels: id => (window.Atlas3D && Atlas3D[id] && Atlas3D[id].levels) || (window.AtlasNPC && AtlasNPC.LEVELS && AtlasNPC.LEVELS[id]) || 0,
    play: id => openBoard(id), art: id => { const g = A_.GAMES.find(x => x.id === id); return g ? artImg(g) : ''; }, color: id => { const g = A_.GAMES.find(x => x.id === id); return g ? g.color : ''; } };
  if (window.AtlasMissions) AtlasMissions.init(msCtx);
  // 旅のパスポート (atlas/stamps.js): the same ctx, and a way to the map (on the book's region)
  if (window.AtlasStamps) AtlasStamps.init(Object.assign({}, msCtx, { go: (k, r) => { const f = () => { if (r && window.AtlasMap && AtlasMap.region) AtlasMap.region(r); go(k); }; if (window.AtlasMap || !window.AtlasMuseumLoad) f(); else AtlasMuseumLoad().then(f); } }));
  // はじめての10ゲーム (atlas/first10.js): the same ctx, and a game's rules tour
  if (window.AtlasFirst) AtlasFirst.init(Object.assign({}, msCtx, { rules: id => rulesGo(id, false), hasRules: hasRulesTour }));
  // 結果のシェア (atlas/share.js, 2026-12-01): the share card's player (avatar · name) and the site's address (the page's og:url)
  if (window.AtlasShare) { const og = document.querySelector('meta[property="og:url"]'), base = og && og.content || location.origin + location.pathname;
    AtlasShare.init({ lang: () => lang, t, toast, avatar: sz => ART.avatar(W.av, sz), name: () => W.name, url: p => { const m = /^#games\/([\w-]+)$/.exec(p || ''); return m && Atlas.GAMES.some(g => g.id === m[1]) ? base.replace(/[^/]*$/, '') + 's/' + m[1] + '.html' : base + (p || ''); } }); }   // a game's result: its own link page, atlas/s/<id>.html (its preview card — atlas/tools/og-pages.js, 2026-12-01)
  { const dt = document.querySelector('#pg-dress .dtop');   // きせかえの上の段: a backing only while it is stuck under the header
    if (dt) { const chk = () => { if (page !== 'dress') { if (dt.classList.contains('stuck')) dt.classList.remove('stuck'); return; }   // (2026-12-03 perf: only きせかえ reads it — every page's scroll read the layout here)
      const top = parseFloat(getComputedStyle(dt).top) || 0; dt.classList.toggle('stuck', dt.offsetParent !== null && dt.getBoundingClientRect().top <= top + .5 && scrollY > 4); };
      addEventListener('scroll', chk, { passive: true }); addEventListener('resize', chk); } }
  applyLang(); refresh(); requestAnimationFrame(dsegPos);   // (2026-12-09 perf: after the first render, before it is drawn — not one extra layout of the empty page first)
  // the address's # → the page (and a game's board, #games/<id>); at the start, and again when only the # changes while the portal
  // is open (a link to #games/chess, the address edited by hand: 2026-12-01 — it used to be read at the start only)
  function route(hash = location.hash) {
    const [h0, h1] = (hash || '#home').slice(1).split('/');
    if (h0 === 'museum' && h1) { muEx = h1; go('gallery', false); }   // #museum/<exhibit>: the collection room with that exhibit open (the top page's museum games, 2026-11-23)
    else go(h0, false);
    history.replaceState({ pg: page }, '', '#' + page);
    if (h1 && h0 !== 'museum') openBoard(h1);
  }
  route();
  /* ---------- the browser's back / forward (2026-11-24 user): its edge swipes walk back and forth through the pages, museum rooms and stories
     in the order visited. (The sideways flick between pages that was here is gone: the user asked for the browser's own gesture only.) */
  (function pageSwipe() {
    // (2026-11-24 user: フリックは外す) no sideways flick between pages any more; only the browser's own back / forward below
    // the browser's back / forward (its edge swipes) — 2026-11-24 user: 「ブラウザの端からスワイプした時の挙動と同じやり方で前に戻る」.
    // Every page (go), museum room and story is a history entry ({ pg, mu }), so back returns to where you were, step by step, and forward
    // goes again. Overlays with their own entries (an exhibit, a painting) close themselves; a board or sheet without one closes on back
    // and the place is kept (the entry is put back).
    let cur = history.state, lySkip = 0;
    addEventListener('popstate', () => { const s = history.state;
      // (2026-12-05 ユーザー「難易度を選ぶとゲーム一覧に戻ってしまう」) the back that lySync itself makes to take off the entry of a layer
      // closed another way (a level picked in the sheet, ✕, Esc) only removes that entry: before, its popstate saw the board still open and
      // closed it too (Escape), so picking a level dropped the card back to the list
      if (lySkip) { lySkip--; cur = s; return; }
      if (s && (s.exv || s.ptv)) { cur = s; return; }
      // (2026-12-04) a layer of ours (board, sheet, talk …) whose entry the back took off: it closes, nothing else moves
      { const top = lyTop(); if (top && !(s && s.ly === top)) { lyClose(top); cur = s; return; } }
      const sheet = $('bv').classList.contains('on') || $('ov').classList.contains('on') || document.querySelector('.lvsheet:not(.out), #recOv.on');
      // (2026-12-01) an entry with no state of ours: the # was changed by a link or by hand — read it (an open sheet closes first;
      // the # is read before, as closing a board rewrites it)
      if (!s) { if (session || document.querySelector('.exv, .ptv.on')) return; const h = location.hash, r = () => { route(h); cur = history.state; }; if (sheet) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); setTimeout(r, 120); } else r(); return; }
      if (sheet && !document.querySelector('.exv, .ptv.on')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); try { history.pushState(cur, '', location.hash); } catch (e) {} return; }
      cur = s; if (!s.pg) return;
      if (s.pg !== page) go(s.pg, false);
      if (s.pg === 'museum' && s.mu && window.AtlasMuseum && AtlasMuseum.restore) AtlasMuseum.restore(s.mu); });
    addEventListener('atlas-hist', () => { cur = history.state; });
    /* (2026-12-04 ユーザー「戻るボタンが効かない」) the layers over a page — a game's board (#bv), the panels (#ov), the pick sheets
       (.lvsheet), the record (#recOv), the character's talk — each get one history entry ({ …, ly }) when they open, so the back (the
       iPhone's edge swipe) closes the one on top even when the page is the first entry (before, the portal was left with it open: the
       board's # was only replaced, and "put the entry back" needs an entry to come back from). Closed any other way (✕, Esc, a tap
       outside), the entry is taken off with a back — its popstate then finds the page as it is and changes nothing. */
    const LY = [['bv', () => $('bv').classList.contains('on')], ['ov', () => $('ov').classList.contains('on')], ['rec', () => !!document.querySelector('#recOv.on')],
      ['lv', () => !!document.querySelector('.lvsheet:not(.out)')], ['at', () => !!(window.AvTalk && AvTalk.isOpen())], ['opt', () => !!$('optPop') && !$('optPop').hidden]];
    const lyOn = [];   // open layers, oldest first
    function lyTop() { return lyOn.length ? lyOn[lyOn.length - 1] : null; }
    function lyClose(k) {
      const i = lyOn.indexOf(k); if (i >= 0) lyOn.splice(i, 1);
      if (k === 'at') { try { AvTalk.close(); } catch (e) {} return; }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    }
    function lySync() {
      const st = history.state || {};
      for (const [k, on] of LY) {
        const o = on(), i = lyOn.indexOf(k);
        // (2026-12-05) a layer that opened without a tap (the address at load, a welcome panel): an entry pushed now would be skipped
        // by the browser's back (no user activation — iOS / Chrome), so the back left the portal; its entry waits for the next tap / key
        if (o && i < 0 && !(st.ly && !(LY.find(x => x[0] === st.ly) || [0, () => false])[1]()) && navigator.userActivation && !navigator.userActivation.isActive) continue;
        if (o && i < 0) { lyOn.push(k); try { if (st.ly && !(LY.find(x => x[0] === st.ly) || [0, () => false])[1]()) history.replaceState(Object.assign({}, history.state, { ly: k }), '', location.href); else history.pushState(Object.assign({}, history.state, { ly: k }), '', location.href); } catch (e) {} }
        else if (!o && i >= 0) { lyOn.splice(i, 1); if (history.state && history.state.ly === k) { try { lySkip++; history.back(); } catch (e) { lySkip = Math.max(0, lySkip - 1); } } }
      }
    }
    let lyT = 0; const lyLater = () => { if (!lyT) lyT = setTimeout(() => { lyT = 0; lySync(); }, 0); };
    const lyNode = n => n.nodeType === 1 && (n.id === 'avTalk' || n.id === 'recOv' || (n.classList && n.classList.contains('lvsheet')));
    new MutationObserver(recs => { for (const r of recs) { const t = r.target; if ((r.type === 'childList' && ([...r.addedNodes].some(lyNode) || [...r.removedNodes].some(lyNode))) || t.id === 'bv' || t.id === 'ov' || t.id === 'recOv' || t.id === 'avTalk' || t.id === 'optPop' || (t.classList && t.classList.contains('lvsheet'))) { lyLater(); return; } } })
      .observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'hidden'], subtree: true, childList: true });
    lySync();   // (a board opened by the address at load)
    ['pointerup', 'keydown'].forEach(t => addEventListener(t, () => { if (LY.some(([k, on]) => !lyOn.includes(k) && on())) lyLater(); }, true));   // (the waiting entries above, after a real tap)
  })();
  welcome();
})();

// 国標麻将（gbmj/）の画面：ホーム・対局（3D全自動卓＋手牌）・和了の内訳・対局設定・レート戦・戦績・番種図鑑。
// ルールと進行は game.js（GBRound / GBMatch）、番は fan.js、思考は ai.js、卓は ../mahjong/table3d.js（144枚・花牌・赤なし）。
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = GB.T;
const ME = 0;
const AUTO = /[?&]auto\b/.test(location.search);
const FAST = AUTO && !/[?&]slow\b/.test(location.search);   // 自動対局の確認：slow なら普段の速さで

// ---------------------------------------------------------------- スマホはいつも横向きの配置（縦に持つと #root を90°回す。リーチ麻雀と同じ）
const PHONE = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
function fitRoot() {
  const w = innerWidth, h = innerHeight, de = document.documentElement, rot = PHONE && h > w;
  de.classList.toggle('lp', PHONE); de.classList.toggle('rot', rot);
  de.style.setProperty('--W', (rot ? h : w) + 'px'); de.style.setProperty('--H', (rot ? w : h) + 'px');
  // PC：riichi/（card/mahjong/app.js fitRoot）と同じ目盛り。対局の HUD は大きな窓で --hz 倍に育つ
  de.classList.toggle('ds', !PHONE);
  if (!PHONE) {
    const GW = Math.min(w, h * 2.4), GH = Math.min(h, w / 1.36);
    de.style.setProperty('--hz', Math.max(1, Math.min(2, Math.min(h, w / 1.36) / 860)).toFixed(3));
    de.style.setProperty('--SW', GW + 'px'); de.style.setProperty('--SH', GH + 'px'); de.style.setProperty('--Z', Math.max(.5, Math.min(GW / 1280, GH / 760, 1.6)));
    de.style.setProperty('--MZ', Math.max(1, Math.min((w - 40) / 1100, (h - 40) / 700, 1.6)).toFixed(3));
    de.style.setProperty('--SX', ((w - GW) / 2) + 'px'); de.style.setProperty('--SY', ((h - GH) / 2) + 'px');
  }
}
fitRoot(); addEventListener('resize', fitRoot);
// 画面の長方形を、回した #root の中の座標で（PC はそのまま）
function uiRect(el) { const r = el.getBoundingClientRect(); if (!document.documentElement.classList.contains('rot')) return { l: r.left, t: r.top, r: r.right, b: r.bottom };
  return { l: r.top, t: innerWidth - r.right, r: r.bottom, b: innerWidth - r.left }; }

// ---------------------------------------------------------------- 保存
const KEY = 'gbmj-v1';
const DB = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {} return d; })();
DB.set = Object.assign({ lv: 6, len: 16, coach: true, tianjin: false, snd: true, lang: null }, DB.set || {});
DB.rate = Object.assign({ r: 1000, n: 0, w: 0, l: 0, d: 0, hist: [] }, DB.rate || {});
DB.tut = DB.tut || {}; DB.ls = DB.ls || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };

// ---------------------------------------------------------------- 言語
I18N.init(DB.set.lang);
const t = I18N.t, L = () => I18N.lang;
const fanName = id => I18N.fan(id);
const fanZh = id => GBFan.FANS[id][2];

// ---------------------------------------------------------------- レベルとレート（目盛り：Lv.1 300 → Lv.20 2100、運の要素が大きいゲームの幅）
const RT = lv => Math.round(300 + (lv - 1) * 1800 / 19);
const LEVELS = Array.from({ length: 20 }, (_, i) => [i + 1, RT(i + 1)]);

// ---------------------------------------------------------------- 音：大百科のリーチ麻雀と同じ録音・BGM・音量（snd.js、mahjong/app.js の SND を写したもの）
const SND = GBSnd(() => DB.set);
addEventListener('load', () => setTimeout(() => SND.preload(), 400));
// 窓が前にないときは音も止める（shared/focusgate.js が止めた時：リーチ麻雀と同じ）
{ let fz = false; setInterval(() => { const f = !!(window.__focusGate && window.__focusGate.frozen); if (f === fz) return; fz = f; SND.gate(f); }, 200); }
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, () => { SND.unlock(); SND.revive(); }, true);
// ボタンの音（リーチ麻雀の pick と同じ短い音）
document.addEventListener('click', e => { if (e.target.closest('.btn, .hm-b, .ib, .ng-tabs button, .seg button, .dx-tabs button, .lg, .sw')) SND.pick(); }, true);

// ---------------------------------------------------------------- アイコン
const IC = {
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  exit: '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>',
  cup: '<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h7"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  tut: '<svg viewBox="0 0 24 24"><path d="M12 3L2 8l10 5 10-5z"/><path d="M6 10.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5"/></svg>',
  ls: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  net: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>',
  snd: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
};

// ---------------------------------------------------------------- 牌の絵（HTML）
const tileImg = (id, cls) => `<img class="gt ${cls || ''}" src="${MJTiles.urlId(id)}" alt="${GB.NAMES[T(id)]}" draggable="false">`;
const backImg = cls => `<span class="gt gtb ${cls || ''}"></span>`;
const typeImg = (t, cls) => /\bback\b/.test(cls || '') ? backImg(cls) : tileImg(t >= 34 ? 136 + t - 34 : t * 4 + 1, cls);
const parseTiles = s => { const out = []; let buf = []; for (const ch of String(s).replace(/\s+/g, '')) { if (/\d/.test(ch)) buf.push(+ch); else if ('mps'.includes(ch)) { const b = { m: 0, p: 9, s: 18 }[ch]; for (const n of buf) out.push(b + n - 1); buf = []; } else { const h = { E: 27, S: 28, W: 29, N: 30, P: 31, F: 32, C: 33 }[ch]; if (h != null) out.push(h); } } return out; };

// ---------------------------------------------------------------- モーダル
// 結果の表が出ているときに設定や「やめる」の確認を開いても、閉じたら結果の表に戻る（ユーザー 2026-11-30：ルールコースの解説の上に出す）
let MSTK = null;
function modal(html, cls, bind) {
  const m0 = $('#modal'); if (!m0.hidden && /\bresm\b/.test(m0.className) && !/\bresm\b/.test(cls || '')) MSTK = { cls: m0.className, kids: [...m0.childNodes] }; else if (/\bresm\b/.test(cls || '')) MSTK = null;
  const m = $('#modal'); m.className = 'modal show ' + (cls || ''); m.hidden = false;
  m.innerHTML = `<div class="mbox">${html}</div>`;
  if (TB) TB.quiet = true;
  if (bind) bind(m.firstChild);
  return m.firstChild;
}
function closeModal() { const m = $('#modal'); if (MSTK) { const k = MSTK; MSTK = null; m.className = k.cls; m.innerHTML = ''; m.append(...k.kids); m.hidden = false; if (TB) TB.quiet = true; return; } m.hidden = true; m.className = 'modal'; m.innerHTML = ''; if (TB) TB.quiet = false; if (window.GBApp && GBApp.backSoon) GBApp.backSoon(); }
function toast(s, ms) { const el = $('#toast'); el.textContent = s; el.classList.add('show'); clearTimeout(toast.tm); toast.tm = setTimeout(() => el.classList.remove('show'), ms || 1600); }
function confirmBox(title, body, yes, no) {
  return new Promise(res => modal(`<h3>${esc(title)}</h3><p class="mb-p">${body}</p><div class="btns"><button class="btn" data-a="0">${esc(no || t('no'))}</button><button class="btn pri gold" data-a="1">${esc(yes || t('yes'))}</button></div>`, 'small', box => {
    box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { if (b.dataset.a === '1') MSTK = null; closeModal(); res(b.dataset.a === '1'); });
  }));
}

// ---------------------------------------------------------------- ホーム
function renderHome() {
  document.documentElement.lang = L(); document.documentElement.dir = L() === 'ar' ? 'rtl' : 'ltr';
  document.title = t('title') + '｜CALMDUST COLLECTION';
  $('#hmH1').textContent = t('title'); $('#hmSub').textContent = t('sub');
  $('#hmTiles').innerHTML = ['C', 'F', 'P'].map(x => typeImg(parseTiles(x)[0])).join('') + typeImg(34) + typeImg(38);
  $('#hmLang').innerHTML = IC.globe; $('#hmStats').innerHTML = IC.cup; $('#hmSet').innerHTML = IC.gear;
  const B = (id, ic, k, sub, dis) => `<button class="hm-b${dis ? ' dis' : ''}" id="${id}"${dis ? ' aria-disabled="true"' : ''}><i>${ic}</i><b>${esc(t(k))}</b><small>${esc(sub)}</small></button>`;
  const R = DB.rate, pl = window.Placement && Placement.on(R);
  $('#hmMenu').innerHTML = B('hbFree', IC.play, 'mFree', t('mFreeS', { lv: DB.set.lv })) + B('hbRated', IC.star, 'mRated', pl ? t('mRatedPl') : 'R ' + R.r)
    + B('hbTut', IC.tut, 'mTut', DB.tut.done ? t('done') : t('mTutS')) + B('hbDex', IC.book, 'mDex', t('mDexS'))
    + B('hbLs', IC.ls, 'mLs', window.GBLessons ? t('mLsS') : t('soon'), !window.GBLessons) + B('hbOn', IC.net, 'mOnline', t('soon'), true);
  $('#hmNote').textContent = t('homeNote');
  $('#hbFree').onclick = () => newGameDialog(false);
  $('#hbRated').onclick = () => newGameDialog(true);
  $('#hbTut').onclick = () => window.GBTutorial ? GBTutorial.open() : toast(t('soon'));
  $('#hbDex').onclick = () => openDex();
  $('#hbLs').onclick = () => window.GBLessons ? GBLessons.room() : toast(t('soon'));   // (ルール・レッスンの部屋：一覧から選ぶ — lessons.js room)
  $('#hbOn').onclick = () => toast(t('onlineSoon'), 2400);
  $('#hmStats').onclick = () => GameRecord.open();
  $('#hmSet').onclick = () => settingsDialog();
  $('#hmLang').onclick = () => langDialog();
}
function langDialog() {
  modal(`<h3>${esc(t('lang'))}</h3><div class="langs">${I18N.LANGS.map(([k, n]) => `<button class="lg${k === L() ? ' on' : ''}" data-l="${k}">${esc(n)}</button>`).join('')}</div><div class="btns"><button class="btn" data-x>${esc(t('close'))}</button></div>`, 'small', box => {
    box.querySelectorAll('[data-l]').forEach(b => b.onclick = async () => { const l = b.dataset.l; await I18N.load(l); DB.set.lang = l; save(); I18N.set(l, true); closeModal(); renderHome(); if (G) renderAll(); if (window.GBTutorial && GBTutorial.relang) GBTutorial.relang(); if (window.GBLessons && GBLessons.relang) GBLessons.relang(); });
    box.querySelector('[data-x]').onclick = closeModal;
  });
}
// フルスクリーン（ユーザー 2026-11-29「中麻も F キーでフルスクの切り替え、設定画面からも」— リーチ麻雀と同じ：対局中の F、設定のスイッチ）
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsOK = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);   // (iPhone Safari：なし)
function toggleFs() { const d = document.documentElement;
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else { const r = d.requestFullscreen || d.webkitRequestFullscreen; if (r) { const p = r.call(d); if (p && p.catch) p.catch(() => {}); } } }
const fsSync = () => document.querySelectorAll('.sw[data-k="sFull"]').forEach(b => { const on = !!fsEl(); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
document.addEventListener('fullscreenchange', fsSync); document.addEventListener('webkitfullscreenchange', fsSync);
addEventListener('keydown', e => {   // F：対局中（ダイアログが出ていないとき）
  if ((e.key || '').toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('#game').hidden || !$('#modal').hidden || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return;
  e.preventDefault(); toggleFs();
});
function settingsDialog() {
  // 音：効果音と BGM それぞれの音量（0〜100、既定 80）とミュート（リーチ麻雀と同じ扱い・同じ保存の名前）
  const sw = (k, on) => `<label class="row"><span>${esc(t(k))}</span><button class="sw${on ? ' on' : ''}" data-k="${k}" role="switch" aria-checked="${on}"><i></i></button></label>`;
  const vrow = k => { const off = DB.set[k + 'On'] === false || DB.set.snd === false, v = SND.volP(k);
    return `<div class="row st-vol${off ? ' off' : ''}"><span>${esc(t(k === 'se' ? 'sSound' : 'sMusic'))}</span><div class="st-v"><button class="st-m" data-m="${k}" aria-label="${esc(t('sMute'))}" title="${esc(t('sMute'))}">${off ? IC.mute : IC.snd}</button><input type="range" min="0" max="100" step="5" value="${v}" data-k="${k}" style="--p:${v}%"><b>${off ? esc(t('sMute')) : v}</b></div></div>`; };
  const draw = () => `<h3>${esc(t('settings'))}</h3>${vrow('se')}${vrow('bg')}${sw('sCoach', DB.set.coach)}${fsOK() ? sw('sFull', !!fsEl()) : ''}<div class="row st-tap"><span>${esc(t('tapMode'))}</span><div class="seg">${[[0, 'tapSingle'], [1, 'tapDouble']].map(([v, k]) => `<button data-tap="${v}" class="${!!DB.set.tap2 === !!v ? 'on' : ''}">${esc(t(k))}</button>`).join('')}</div></div><label class="row"><span>${esc(t('lang'))}</span><button class="btn sm" data-lang>${esc(I18N.LANGS.find(x => x[0] === L())[1])}</button></label><div class="btns"><button class="btn" data-x>${esc(t('close'))}</button></div>`;
  modal(draw(), 'small setm', box => {
    const bind = () => {
      box.querySelectorAll('.sw').forEach(b => b.onclick = () => { if (b.dataset.k === 'sFull') { toggleFs(); return; } const on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); DB.set.coach = on; renderCoach(); save(); });
      box.querySelectorAll('[data-tap]').forEach(b => b.onclick = () => { DB.set.tap2 = b.dataset.tap === '1'; UI && (UI.picked = null); save(); box.querySelectorAll('[data-tap]').forEach(x => x.classList.toggle('on', x === b)); });
      box.querySelector('[data-lang]').onclick = langDialog;
      box.querySelector('[data-x]').onclick = closeModal;
      box.querySelectorAll('.st-m').forEach(m => m.onclick = () => { const k = m.dataset.m, off = DB.set[k + 'On'] === false || DB.set.snd === false; DB.set[k + 'On'] = off; DB.set.snd = true; save(); SND.unlock(); SND.levels(); SND.resume(); box.innerHTML = draw(); bind(); if (off && k === 'se') SND.tile(); });
      box.querySelectorAll('input[type=range]').forEach(r => {
        r.oninput = () => { const k = r.dataset.k; DB.set[k === 'bg' ? 'bgQ' : k + 'P'] = +r.value; DB.set[k + 'On'] = true; DB.set.snd = true; save(); r.style.setProperty('--p', r.value + '%');
          const row = r.closest('.st-vol'); row.classList.remove('off'); row.querySelector('.st-v b').textContent = r.value; row.querySelector('.st-m').innerHTML = IC.snd; SND.unlock(); SND.levels(); SND.resume(); };
        r.onchange = () => { if (r.dataset.k === 'se') SND.tile(); };
      });
    };
    bind();
  });
}

// ---------------------------------------------------------------- 対局設定（ゲーム｜ルール）
function newGameDialog(rated) {
  let tab = 'game', lv = DB.set.lv, len = DB.set.len, tj = DB.set.tianjin;
  const R = DB.rate;
  const box = modal(`<div class="ng"><h3>${esc(t(rated ? 'mRated' : 'mFree'))}</h3>
    <div class="ng-tabs"><button data-tab="game">${esc(t('tGame'))}</button><button data-tab="rule">${esc(t('tRule'))}</button></div>
    <div class="ng-body">
      <div class="ng-pane" data-pane="game"></div>
      <div class="ng-pane" data-pane="rule"></div>
    </div>
    <div class="btns"><button class="btn" data-x>${esc(t('close'))}</button><button class="btn pri gold" data-go>${esc(t('start'))}</button></div></div>`, 'ngm');
  const paint = () => {
    box.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    box.querySelectorAll('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== tab);
    const G1 = box.querySelector('[data-pane=game]');
    if (rated) {
      const R = DB.rate, pl = window.Placement && Placement.on(R);   // (read again: the reset below replaces DB.rate)
      G1.innerHTML = `<div class="ng-card"><b class="big">R ${R.r}</b>${pl ? Placement.badge(R) + Placement.note(R) : ''}<p>${esc(t('ratedNote'))}</p>${window.Placement ? Placement.resetBtn({ get: () => DB.rate, set: S => { DB.rate = S; save(); }, start: 1000, after: () => { paint(); renderHome(); }, live: () => { try { const x = JSON.parse(localStorage.getItem(RES_KEY) || 'null'); return !!(x && x.mode === 'rated'); } catch (e) { return false; } } }) : ''}</div>
        <div class="ng-card"><span class="lab">${esc(t('length'))}</span><div class="seg"><button class="on">${esc(t('hands', { n: 8 }))}</button></div><p class="dim">${esc(t('ratedFixed'))}</p></div>`;
    } else {
      G1.innerHTML = `<div class="ng-card"><span class="lab">${esc(t('opp'))}</span>
        <div class="lv"><button class="btn sm" data-d="-1">−</button><input type="range" min="1" max="20" value="${lv}" id="ngLv"><button class="btn sm" data-d="1">＋</button></div>
        <div class="lv-n"><b id="ngLvN">Lv.${lv}</b><small id="ngLvR">${esc(t('rating'))} ${RT(lv)}</small><span id="ngLvD">${esc(t('lvDesc' + Math.min(5, Math.ceil(lv / 4))))}</span></div></div>
        <div class="ng-card"><span class="lab">${esc(t('length'))}</span><div class="seg">${[4, 8, 16].map(n => `<button data-len="${n}" class="${n === len ? 'on' : ''}">${esc(t('hands', { n }))}</button>`).join('')}</div><p class="dim">${esc(t('lenNote'))}</p></div>
        <div class="ng-card wide"><span class="lab">${esc(t('tiersT'))}</span><ul class="tiers">${[1, 2, 3, 4, 5].map(k => `<li data-tier="${k}"><b>Lv.${(k - 1) * 4 + 1}〜${k * 4}</b>${esc(t('lvDesc' + k))}</li>`).join('')}<li><b>${esc(t('rating'))}</b>${esc(t('rateScale'))}</li></ul></div>`;
      const inp = G1.querySelector('#ngLv');
      const upd = () => { G1.querySelector('#ngLvN').textContent = 'Lv.' + lv; G1.querySelector('#ngLvR').textContent = t('rating') + ' ' + RT(lv); G1.querySelector('#ngLvD').textContent = t('lvDesc' + Math.min(5, Math.ceil(lv / 4))); inp.value = lv; G1.querySelectorAll('[data-tier]').forEach(li => li.classList.toggle('on', +li.dataset.tier === Math.min(5, Math.ceil(lv / 4)))); };
      inp.oninput = () => { lv = +inp.value; upd(); };
      upd();
      G1.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { lv = Math.max(1, Math.min(20, lv + +b.dataset.d)); upd(); });
      G1.querySelectorAll('[data-len]').forEach(b => b.onclick = () => { len = +b.dataset.len; G1.querySelectorAll('[data-len]').forEach(x => x.classList.toggle('on', x === b)); });
    }
    const R1 = box.querySelector('[data-pane=rule]');
    R1.innerHTML = `<div class="ng-card"><label class="row"><span><b>${esc(t('tjName'))}</b></span><button class="sw${tj && !rated ? ' on' : ''}${rated ? ' dis' : ''}" id="ngTj" role="switch"><i></i></button></label><p>${esc(t('tjDesc'))}</p>${rated ? `<p class="dim">${esc(t('tjRated'))}</p>` : ''}</div>
      <div class="ng-card"><b>${esc(t('ruleBase'))}</b><p>${esc(t('ruleBaseDesc'))}</p></div>`;
    const sw = R1.querySelector('#ngTj'); if (!rated) sw.onclick = () => { tj = !tj; sw.classList.toggle('on', tj); };
  };
  box.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; paint(); });
  box.querySelector('[data-x]').onclick = closeModal;
  box.querySelector('[data-go]').onclick = () => {
    if (!rated) { DB.set.lv = lv; DB.set.len = len; DB.set.tianjin = tj; save(); }
    closeModal();
    if (rated && window.Placement && Placement.needAsk(DB.rate)) Placement.gate(DB.rate, save, () => startMatch({ rated: true }));
    else startMatch({ rated });
  };
  paint();
}

// ---------------------------------------------------------------- 対局
let TB = null, G = null, M = null, R0 = null, UI = null;
function ensureTable() {
  if (TB) { TB.resume && TB.resume(); return; }
  TB = new Table3D($('#stage'), { tiles: 144, red: false, ankanDown: 4, meldX0: 5.6 });   // 副露は少し内側から（自分の名札の右の花牌に左の席の副露が来ないように）
  TB.doraFn = () => false;
  TB.conLabel = I => [t('roundName', { w: t('wind' + I.round), n: I.kyoku + 1 }), t('leftShort')];
  TB.onTileLand = () => SND.tile();
  TB.setQuality && TB.setQuality('high');
  TB.warm && TB.warm();
  const faces = () => { MJTiles.reset(); if (TB.shots) TB.shots.clear(); TB.refaces && TB.refaces(); TB.dirty = true; renderHand(); };
  MJTiles.ready().then(faces); addEventListener('mjtiles-late', faces);   // (a tile sheet that came in after ready()'s wait — card/mahjong/tiles.js)
}
async function startMatch(o) {
  const RS = o.resume || null;   // （レジューム：ページが閉じられた・読み直された対局をその局の頭から。gbResumeAsk）
  const rated = RS ? RS.mode === 'rated' : !!o.rated;
  let lv = DB.set.lv, len = DB.set.len, plPick = null;
  if (RS) { lv = RS.lv; len = RS.hands; plPick = RS.plPick || null; }
  else if (rated) {
    len = 8;
    if (window.Placement && Placement.on(DB.rate)) { plPick = Placement.pick(DB.rate, LEVELS); lv = plPick.lv; }
    else { let b = LEVELS[0]; for (const x of LEVELS) if (Math.abs(x[1] - DB.rate.r) < Math.abs(b[1] - DB.rate.r)) b = x; lv = b[0]; }
  }
  $('#home').hidden = true; $('#game').hidden = false;
  ensureTable();
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
  TB.hideAll();
  GBFan.OPTS.tianjin = RS ? !!RS.tianjin : rated ? false : !!DB.set.tianjin;
  M = new GBMatch({ hands: len, dealer0: Math.floor(Math.random() * 4) });
  if (RS) Object.assign(M, { scores: RS.scores.slice(), no: RS.no, history: RS.history || [], dealer0: RS.dealer0 });
  UI = { rated, lv, plPick, bots: [null, 1, 2, 3].map((x, i) => i ? GBAI.create({ level: lv }) : null), coachBot: GBAI.create({ level: 16 }), autoBot: GBAI.create({ level: 10 }), stop: false, wait: null, sel: null, chars: RS ? RS.chars : seatChars(lv) };
  let rsd = RS ? RS.seedR : null;
  G = M;
  SND.newGame();
  renderAll();
  while (!M.over && !UI.stop) {
    // （各局の山は局ごとの種から：その種を局の頭で保存しておけば、読み直しても同じ配牌・同じ山で続けられる）
    const sd = rsd != null ? rsd : (Math.random() * 2 ** 32) >>> 0; rsd = null; M.rand = GB.rng(sd); gbResumeSave(sd);
    const r = M.nextRound(); R0 = r;
    TB.hideAll();
    dealFlowersHidden(r);
    await evHook({ ev: 'round' }, 'pre');
    renderAll(true);
    SND.handStart();
    await sleep(500);
    await evHook({ ev: 'round' }, 'post');
    await playRound(r);
    if (UI.stop) return;
    M.finishRound(r);
    renderAll();
    await showResult(r);
    if (UI.stop) return;
  }
  if (!UI.stop) { gbResumeClear(); svEnd(); await showFinal(); }
}
// ---- レジューム（2026-11-29 ユーザー「スマホ向けにレジューム機能」「中国麻雀も併せて」。riichi/ と同じ）：スマホは裏に回したページを閉じたり
// 読み直したりするので、各局の頭で対局を端末に保存（点数・局・親・記録・席・相手の強さ・その局の山の種）。同じモードを開くと続きからを聞く。
// 終局・退出で消す。7日たったものは聞かない。チュートリアル・レッスンは対象外。
const RES_KEY = 'gbmj-resume-v1';
function gbResumeSave(seedR) {
  if (AUTO || !UI || UI.tut) return;
  try { localStorage.setItem(RES_KEY, JSON.stringify({ v: 1, t: Date.now(), mode: UI.rated ? 'rated' : 'free', hands: M.hands, lv: UI.lv, plPick: UI.plPick, tianjin: !!GBFan.OPTS.tianjin, chars: UI.chars,
    scores: M.scores, no: M.no, history: M.history, dealer0: M.dealer0, seedR })); } catch (e) {}
}
function gbResumeClear() { try { localStorage.removeItem(RES_KEY); } catch (e) {} }
function gbResumeAsk(mode) {
  let R = null; try { R = JSON.parse(localStorage.getItem(RES_KEY) || 'null'); } catch (e) {}
  if (!R || R.v !== 1 || R.mode !== mode || !(Date.now() - R.t < 7 * 864e5) || !(R.no < R.hands) || !Array.isArray(R.chars)) return Promise.resolve(null);
  const r = t('roundName', { w: t('wind' + (Math.floor(R.no / 4) % 4)), n: R.no % 4 + 1 });
  $('#game').classList.add('gb-pre');   // （聞いているあいだは、まだ中身のない左上の箱・右上のボタンを出さない — 2026-12-05）
  return confirmBox(t('resumeTitle'), esc(t('resumeBody', { r })), t('resumeYes'), t('resumeNo')).then(ok => { $('#game').classList.remove('gb-pre'); if (!ok) gbResumeClear(); return ok ? R : null; });
}
// ---- 途中セーブ（2026-12-10 ユーザー「全てのゲーム（レート戦以外）…セーブ」、shared/gamesave.js）：フリー対局だけ（レート戦・チュートリアル・
// レッスンは対象外）。対局は各局の頭を自分で gbmj-resume-v1 に書いている（スマホの命綱）ので、右上の［セーブ］はそれを大百科のセーブ
// （atlas-save-gbmj）に写す。退出は［セーブせずにやめる］［セーブしてやめる］。カードの続きからは書き戻して ?go=free&resume=1 を開き、
// 聞かずにその局の頭から続ける。セーブした対局を最後まで打つとセーブは消える（同じ sid）。
const SV_K = 'atlas-save-gbmj';
function svOn() { return !!(window.GameSave && $('#gSave') && UI && G && !AUTO && !UI.rated && !UI.tut && !UI.lesson && !UI.stop); }
function svRes() { try { const R = JSON.parse(localStorage.getItem(RES_KEY) || 'null'); return R && R.v === 1 && R.mode === 'free' && R.no < R.hands && Array.isArray(R.chars) ? R : null; } catch (e) { return null; } }
function svSid() { if (!UI.svSid) UI.svSid = GameSave.sid(); return UI.svSid; }
function svWrite() { const R = svRes(); if (!R) return false;
  return GameSave.put(SV_K, { v: 1, full: 1, sid: svSid(), mode: 'ai', level: R.lv || 0, keys: { [RES_KEY]: JSON.stringify(R) }, parts: {}, snap: { ply: 0 }, url: '?go=free&resume=1' }); }
const svOther = () => { const d = GameSave.get(SV_K); return !!(d && d.sid !== svSid()); };
function svEnd() { if (window.GameSave && UI && UI.svSid) { const d = GameSave.get(SV_K); if (d && d.sid === UI.svSid) GameSave.clear(SV_K); } }   // （セーブした対局が終局まで行った）
function svSaveNow() {
  const l = L();
  if (!svOn() || !svRes()) { GameSave.toast(GameSave.tx('none', l), l); return; }
  const go = () => { if (svOn() && svWrite()) GameSave.toast(GameSave.tx('saved', l), l); };
  if (svOther()) GameSave.confirmOver({ lang: l }).then(ok => { if (ok) go(); }); else go();
}
// 確認用（tools の検査スクリプトが GBApp.evHook を置いたときだけ）：出来事の前後で止めて撮る
async function evHook(e, when) { const h = window.GBApp && GBApp.evHook; if (h) await h(e, when); }
async function until(f) { while (!f()) await sleep(120); }
async function botWait(ms) { await sleep(FAST ? 30 : ms); await until(() => !document.hidden); }

async function playRound(r) {
  let seen = 0;
  for (;;) {
    // 起きた出来事を画面へ
    while (seen < r.events.length) { const e = r.events[seen++]; UI.ahead = r.events.slice(seen); await evHook(e, 'pre'); await showEvent(r, e); await evHook(e, 'post'); if (UI.stop) return; }
    if (r.phase === 'end') return;
    if (UI.tut && UI.tut.halted && UI.tut.halted()) return;   // (レッスン：ステージの最後の手順で止める — lessons.js)
    const ws = r.waiting();
    // CPU を先に（ロンがあれば人の鳴きは不要になることがある）
    for (const p of ws.filter(x => x !== ME)) {
      if (r.phase === 'end' || !r.waiting().includes(p)) continue;
      if (UI.tut) { await UI.tut.gate(r, p); if (UI.stop) return; }
      if (r.phase === 'turn') await botWait(UI.tut ? 700 : 160 + Math.random() * 220);   // (2026-11-29 ユーザー「AIがもっとサクサク」: 420〜800ms → 160〜380ms)
      const a = (UI.tut && UI.tut.botAct(r, p)) || UI.bots[p].decide(r, p, r.options(p));
      r.act(p, a);
    }
    if (seen < r.events.length) continue;   // (CPU の打牌のあとに起きたこと — 自分のツモの花牌の補充など — を、自分の番の前に画面へ。2026-11-30)
    if (r.phase !== 'end' && r.waiting().includes(ME)) {
      if (UI.tut) { await UI.tut.gate(r, ME); if (UI.stop) return; }
      const a = AUTO && !UI.tut ? UI.autoBot.decide(r, ME, r.options(ME)) : await humanAct(r);
      if (UI.stop) return;
      if (UI.tut && !UI.tut.allow(r, a)) continue;
      if (a.type === 'hu' && a.low) { const ok = AUTO ? false : await confirmBox(t('lowTitle'), esc(t('lowBody', { n: a.pts })), t('lowYes'), t('cancel')); if (!ok) continue; }
      r.act(ME, a);
      if (UI.tut && UI.tut.halted && UI.tut.halted()) return;
    }
  }
}
// レッスン（lessons.js）：ステージごとに決めた局面の1局を打つ。和了まで打つステージは結果の画面も見せる
async function startLesson(X) {
  if (UI) UI.stop = true;
  $('#home').hidden = true; $('#game').hidden = false;
  ensureTable();
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
  GBFan.OPTS.tianjin = false;
  M = new GBMatch({ hands: 1, dealer0: 0 });
  const me = UI = { rated: false, lv: 6, tut: X, lesson: true, bots: [null, 1, 2, 3].map((x, i) => i ? GBAI.create({ level: 6, seed: i }) : null), coachBot: GBAI.create({ level: 16 }), autoBot: GBAI.create({ level: 10 }), stop: false, wait: null, chars: seatChars() };
  G = M;
  const coach0 = DB.set.coach; DB.set.coach = !!X.coach;
  SND.newGame();   // (ルールコース・レッスンも対局と同じ BGM — ユーザー 2026-11-30。問題ごとに handStart)
  const live = () => UI === me && !UI.stop;
  try {
    while (live() && X.hasStage()) {
      TB.hideAll();
      const r = X.makeRound(); R0 = r; M.round = r; M.scores = [0, 0, 0, 0]; SND.handStart();
      renderAll(true);
      await sleep(450); if (!live()) return;
      X.begin();
      await playRound(r); if (!live()) return;
      if (r.phase === 'end' && r.result && !X.halted()) { M.finishRound(r); renderAll(); await new Promise(res => { X.onResult(res); showResult(r); }); }
      if (!live()) return;
      if (!X.nextStage()) break;
    }
    if (live()) { X.finish(); }
  } finally { DB.set.coach = coach0; }
}
async function showEvent(r, e) {
  switch (e.ev) {
    case 'deal': renderAll(true); await flyDealFlowers(r); break;
    case 'draw': renderAll(); break;
    // 花牌：抜いた花が席の顔（自分はツモの位置）から名札の横の列へ飛んで収まる。補充のツモは次の draw で
    case 'flower': if (e.deal) break; SND.flower(); await flyFlower(r, e.p, e.id); break;
    case 'discard': renderAll(false, e.p); await sleep(UI.tut ? 1000 : FAST ? 10 : 260); break;
    case 'chi': case 'pon': case 'kan': case 'kong': case 'kakan': SND.call(); SND.voice(e.ev === 'chi' ? 'chi' : e.ev === 'pon' ? 'pon' : 'kan'); shout(e.p, t('call_' + (e.ev === 'kong' ? 'kan' : e.ev === 'kakan' ? 'kan' : e.ev))); renderAll(); await sleep(FAST ? 10 : 420); break;
    case 'falsehu': SND.warn(); shout(e.p, t('falseHu')); toast(t('falseHuToast', { who: name(e.p), n: e.pts }), 2600); renderAll(); await sleep(900); break;
    case 'win': SND.stop(); SND.ok(); SND.voice(e.how === 'tsumo' ? 'tsumo' : 'ron'); shout(e.p, e.how === 'tsumo' ? t('tsumo') : t('ron')); renderAll(); setTimeout(() => SND.win(), 350); await sleep(FAST ? 50 : 1100); break;
    case 'exhaust': SND.stop(); SND.exhaust(); shout(-1, t('exhaust')); await sleep(FAST ? 50 : 900); break;
  }
}
// ---------------------------------------------------------------- 花牌の動き
// 局の状態は画面より先に進んでいる（出来事を順に見せる）。まだ見せていない花牌は名札の列に出さず、まだ見せていないツモ牌は手牌の行に出さない
const pendFlower = id => !!(UI && UI.ahead && UI.ahead.some(e => e.ev === 'flower' && !e.deal && e.id === id));
const pendDraw = id => !!(UI && UI.ahead && UI.ahead.some(e => e.ev === 'draw' && e.p === ME && e.id === id));
// 配牌の花は、局の始まりに名札の横へ（親から順に）飛ばす。それまで名札の列では隠しておく（UI.flyIds）
function dealFlowersHidden(r) { UI.flyIds = new Set(); for (const e of r.events) if (e.ev === 'flower' && e.deal) UI.flyIds.add(e.id); }
async function flyDealFlowers(r) {
  const list = r.events.filter(e => e.ev === 'flower' && e.deal);
  if (!list.length) return;
  if (FAST || UI.tut) { for (const e of list) UI.flyIds.delete(e.id); renderSeats(); return; }
  await sleep(350);
  for (let i = 0; i < list.length; i++) { if (UI.stop) return; if (i % 2 === 0) SND.flower(); const pr = flyFlower(r, list[i].p, list[i].id, true); await (i === list.length - 1 ? pr : sleep(170)); }
}
function seatFace(p) { return (p === ME ? $('#mePanel') : $('#opp' + p)).querySelector('.bf'); }
// 1枚：席の顔（自分は手牌の行のツモの位置）の上に大きく現れ、名札の横の花牌の列のその位置へ縮みながら移る（0.6秒）。列の牌は着いてから見せる
function flyFlower(r, p, id, quick) {
  UI.flyIds = UI.flyIds || new Set(); UI.flyIds.add(id); (UI.flying = UI.flying || new Set()).add(id);   // 飛んでいる1枚は場所だけ取って見せない（fly）、まだの花は場所も取らない（pend）
  renderSeats(); if (p === ME) renderHand();
  const dst = document.querySelector(`${p === ME ? '#mePanel' : '#opp' + p} .gb-fl img[data-id="${id}"]`);
  const land = () => { UI.flyIds.delete(id); UI.flying.delete(id); const el = document.querySelector(`.gb-fl img[data-id="${id}"]`); if (el) { el.classList.remove('fly', 'pend'); el.classList.add('nw'); } /* 着いて列が伸びたら右に当たらないか見直す */ placeFlowers(); UI.flNew = { id, t: performance.now() }; };
  if (FAST || !dst || document.hidden) { land(); return Promise.resolve(); }
  const g = $('#game');
  const ph = p === ME ? document.querySelector('#hand .hrow .tl.ph, #hand .hrow .tl.drawn') : null;
  // 回した画面（スマホ縦持ち）でも #root の中の座標で（uiRect）
  const loc = el => { const q = uiRect(el); return { x: q.l, y: q.t, w: q.r - q.l, h: q.b - q.t }; };
  const S = loc(ph || seatFace(p)), D = loc(dst);
  const fly = document.createElement('div'); fly.className = 'gb-flfly';
  fly.innerHTML = `<img src="${MJTiles.urlId(id)}" alt="" draggable="false">`;
  const h0 = Math.min(S.h * .9, 96 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hz')) || 1)), w0 = h0 * D.w / D.h;
  Object.assign(fly.style, { left: D.x + 'px', top: D.y + 'px', width: D.w + 'px', height: D.h + 'px' });
  g.appendChild(fly);
  const k = h0 / D.h, sx = S.x + S.w / 2 - (D.x + D.w / 2), sy = S.y + S.h / 2 - (D.y + D.h / 2);
  const dur = quick ? 480 : 640;
  const an = fly.animate([
    { transform: `translate(${sx}px,${sy}px) scale(${k * .6})`, opacity: 0 },
    { transform: `translate(${sx}px,${sy - 18}px) scale(${k})`, opacity: 1, offset: .28 },
    { transform: `translate(${sx}px,${sy - 18}px) scale(${k})`, opacity: 1, offset: .5 },
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
  ], { duration: dur, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
  return new Promise(res => { const end = () => { fly.remove(); land(); res(); }; an.onfinish = end; an.oncancel = end; setTimeout(() => { if (fly.isConnected) end(); }, dur + 400); });
}
function shout(p, s) {
  const el = document.createElement('div'); el.className = 'shout s' + (p < 0 ? 'c' : p); el.textContent = s;
  $('#game').appendChild(el); setTimeout(() => el.remove(), 1200);
}

// ---------------------------------------------------------------- 描画
function tbMeld(m) {
  return { type: m.k === 'minkan' ? 'minkan' : m.k, tiles: m.ids.slice(), from: m.from, called: m.k === 'ankan' ? null : (m.got != null ? m.got : null), added: m.k === 'kakan' ? m.ids[m.ids.length - 1] : null };
}
// 席の顔：自分は大百科で選んだアバター（atlas-v1 の av.icon）、CPU は大百科のアトラモから毎回ちがう3体（card/riichi/atlamo.js。リーチ麻雀と同じ）
const AV_DIR = '../../images/atlas/av/';
const SEAT_C = ['#a3283a', '#1f7a60', '#2f6fb0', '#8a5a2b'];
function myAv() { try { const d = window.Atlas && Atlas.load ? Atlas.load() : JSON.parse(localStorage.getItem('atlas-v1') || 'null') || { av: { icon: 'av-dice-0' } }, m = /^av-([a-z0-9-]+)-(\d)$/.exec((d && d.av && d.av.icon) || 'av-dice-0'); return m ? AV_DIR + m[1] + '-' + m[2] + '.webp' : AV_DIR + 'dice-0.webp'; } catch (e) { return AV_DIR + 'dice-0.webp'; } }
// (2026-11-29 ユーザー「ボスのアトラモ」) 向かいの席（2）はその強さのボス（atlas/npc/roster.js の gbmj：3レベルごとに1体、7体）。
// 1位で勝つとそのボスのアトラモ（Lv で N / R / SR）が大百科の持ち物に入る。lv を渡さない（チュートリアル）ときは出さない
const BOSS_IMG = '../../images/atlas/av/';
function gbBoss(lv) {
  const N = window.AtlasNPC, L = N && N.BOSSES && N.BOSSES.gbmj; if (!L || !lv) return null;
  const i = N.band('gbmj', lv), b = L[i]; if (!b) return null;
  return { i, tier: N.tier('gbmj', lv), name: b.n, img: `${BOSS_IMG}boss-gbmj-${i + 1}-${N.top('gbmj', i) ? 3 : 2}.webp${N.avv ? '?v=' + N.avv('gbmj') : ''}` };
}
function atlasGift(id) { try { const A = window.Atlas; if (!A || !A.load) return false; const W = A.load(); if (!W || W.owned.includes(id)) return false; W.owned.push(id); A.save(W); return true; } catch (e) { return false; } }
function seatChars(lv) {
  const L0 = window.RIICHI_ATLAMO || [], used = new Set(), out = [{ img: myAv(), name: null }], B = gbBoss(lv);
  for (let i = 1; i < 4; i++) {
    if (i === 2 && B) { out.push({ img: B.img, name: B.name, boss: B }); continue; }
    if (!L0.length) { out.push({ img: AV_DIR + 'dice-' + (i % 3) + '.webp', name: null }); continue; }
    let k = Math.floor(Math.random() * L0.length); for (let n = 0; used.has(k) && n < L0.length; n++) k = (k + 1) % L0.length; used.add(k);
    const [sp, ja, en] = L0[k]; out.push({ img: AV_DIR + sp + '-' + Math.floor(Math.random() * 3) + '.webp', name: { ja, en } });
  }
  return out;
}
// 名前：自分は「あなた」、CPU はアトラモの名前（日本語以外は英語名）
const name = p => p === ME ? t('you') : UI && UI.chars && UI.chars[p] && UI.chars[p].name ? (UI.chars[p].boss ? UI.chars[p].name[L()] || UI.chars[p].name.en : L() === 'ja' ? UI.chars[p].name.ja : UI.chars[p].name.en) : t('cpu', { n: p });

// ---------------------------------------------------------------- 描画
// 牌（手牌の行・副露・鳴きの候補）：riichi/ と同じ span.tl（大きさは CSS の --tw / --th）
const lpNow = () => document.documentElement.classList.contains('lp');
const hTile = (id, cls, extra) => `<span class="tl ${cls || ''}" data-id="${id}" ${extra || ''}><img src="${MJTiles.urlId(id)}" alt="" draggable="false"></span>`;
const hBack = cls => `<span class="tl back ${cls || ''}"></span>`;
const hType = (tt, cls) => `<span class="tl ${cls || ''}"><img src="${MJTiles.urlId(tt >= 34 ? 136 + tt - 34 : tt * 4 + 1)}" alt="" draggable="false"></span>`;
function renderAll(fresh, discarder) {
  if (!R0 || !TB) { renderHand(); return; }
  const r = R0;
  for (let s = 0; s < 4; s++) {
    const P = r.P[s];
    const end = r.phase === 'end';
    if (s !== ME) TB.layoutHand(s, P.hand.slice().sort((a, b) => a - b), null, end && r.result && r.result.type === 'win' && r.result.p === s);
    TB.layoutRiver(s, P.discards.map(d => ({ id: d.id, taken: d.claimed })), discarder === s, null);
    // 卓の上は手牌・河・副露・山だけ。自分の副露は手牌の行の右（card/riichi/ と同じ）、花牌は名札の横に（卓には置かない）
    if (s !== ME) TB.layoutMelds(s, P.melds.map(tbMeld));
  }
  if (r.robTile != null && r.phase === 'rob') { const g = TB.tile(r.robTile); TB.place(g, r.robber, 0, 6.2, 'flat'); g.visible = true; }
  TB.setInfo({ round: r.wind, kyoku: r.no % 4, honba: 0, kyotaku: 0, left: r.left(), scores: M.scores.slice(), dealer: r.dealer, turn: r.phase === 'end' ? -1 : r.cur });
  TB.dirty = true;
  renderSeats(); renderHand(); renderCoach(); renderInfo(); layoutHud();
}
// 左上の箱：局・何局目・8点縛り（レート戦・天津裁定の印）
function renderInfo() {
  const r = R0; if (!r) return;
  $('#rbox').innerHTML = `<div class="rk"><b>${esc(t('roundName', { w: t('wind' + r.wind), n: r.no % 4 + 1 }))}</b><span>${esc(t('handNo', { n: r.no + 1, of: M.hands }))}</span></div>
    <div class="gb-rule"><span class="gb-min">${esc(t('minRule'))}</span>${UI.rated ? `<em class="gb-tag">${esc(t('mRated'))}</em>` : ''}${GBFan.OPTS.tianjin ? `<em class="gb-tag">${esc(t('tjShort'))}</em>` : ''}</div>`
    // スマホ：コーチの要点は左上の箱の中に1行（触れると下に開く）。名札と重ならないように
    + (lpNow() && UI.ckSum != null && !$('#coach').hidden ? `<button class="gb-ckb" type="button"><b>${esc(t('coach'))}</b><span>${UI.ckSum}</span><i>${$('#coach').classList.contains('open') ? '▴' : '▾'}</i></button>` : '');
  const ckb = $('#rbox .gb-ckb'); if (ckb) ckb.onclick = () => { const c = $('#coach'); c.classList.toggle('open'); UI.ckOpen = c.classList.contains('open'); renderInfo(); };
  $('#gFan').innerHTML = IC.book; $('#gStats').innerHTML = IC.cup; $('#gSet').innerHTML = IC.gear; $('#gExit').innerHTML = IC.exit;
  for (const [k, id] of [['mDex', 'gFan'], ['stats', 'gStats'], ['settings', 'gSet'], ['exitTitle', 'gExit']]) { const b = $('#' + id); b.title = t(k); b.setAttribute('aria-label', t(k)); }
}
// 名札：顔・席の風（親は珊瑚色）。その下に名前・点数・Lv・和了不可を1枚のプレートに。花牌（どの花か分かる小さな絵を枚数ぶん）はプレートの横に並べる
function badge(s) {
  const r = R0, P = r.P[s], w = r.seatWind(s), c = UI.chars[s];
  const fl = P.flowers.length ? `<span class="gb-fl${P.flowers.length > 4 ? ' r2' : ''}" title="${esc(t('flowersN', { n: P.flowers.length }))}">${P.flowers.slice().sort((a, b) => a - b).map(id => `<img src="${MJTiles.urlId(id)}" alt="" draggable="false" data-id="${id}" class="${UI.flying && UI.flying.has(id) ? 'fly' : (UI.flyIds && UI.flyIds.has(id)) || pendFlower(id) ? 'pend' : UI.flNew && UI.flNew.id === id && performance.now() - UI.flNew.t < 900 ? 'nw' : ''}"${UI.flNew && UI.flNew.id === id ? ` style="animation-delay:${-Math.round(performance.now() - UI.flNew.t)}ms"` : ''}>`).join('')}</span>` : '';
  return `<div class="bf ${w === 0 ? 'dealer' : ''}" style="--c:${SEAT_C[s]}"><span class="frame fr-N" style="--c:${SEAT_C[s]}"><img src="${c.img}" alt="" draggable="false"></span><em>${esc(t('windS' + w))}</em></div>
    <div class="bt"><span class="gb-np"><b>${esc(name(s))}</b><span class="gb-pl"><span class="gb-sc">${M.scores[s]}</span>${s !== ME ? `<small class="gb-lv">Lv.${UI.lv}</small>` : ''}${P.dead ? `<span class="gb-dead">${esc(t('dead'))}</span>` : ''}</span>${fl}</span></div>`;
}
function renderSeats() {
  const r = R0; if (!r) return;
  for (let s = 1; s < 4; s++) { const el = $('#opp' + s); el.innerHTML = badge(s); el.classList.toggle('gb-turn', r.cur === s && r.phase !== 'end'); }
  const me = $('#mePanel'); me.innerHTML = `<div class="mb${r.cur === ME && r.phase !== 'end' ? ' gb-turn' : ''}">${badge(ME)}</div>`;
  placeFlowers();
}
// 花牌の列：全席同じ規則。名札のプレートの右隣に、プレートと上端・高さを揃えて横1列（5枚以上は4枚ずつ2段）。
// 右が画面の端・右上のアイコン列・コーチ欄・左上の箱・ほかの席に当たる席だけ左側へ反転（左がその席の顔なら顔の左へ）
function placeFlowers() {
  const ui = q => { const r = uiRect(q); return r; };
  const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0;
  const root = $('#root'), RW = document.documentElement.classList.contains('rot') ? innerHeight : innerWidth;
  const others = [...document.querySelectorAll('#game .tbtns, #rbox')].concat($('#coach').hidden ? [] : [$('#coach')]);
  for (let s = 0; s < 4; s++) {
    const host = s === ME ? $('#mePanel') : $('#opp' + s), np = host.querySelector('.gb-np'), fl = host.querySelector('.gb-fl');
    if (!np) continue;
    np.style.setProperty('--plh', np.offsetHeight + 'px');
    if (!fl) continue;
    fl.classList.remove('lf'); fl.style.removeProperty('--lx');
    if (s === 1 || s === 3) continue;   // （左右の席は名札の下：2026-11-29 ユーザー「秋とか冬とかの牌の表示、左右は名前の下でOK」— app.css）
    const blockers = others.concat([...document.querySelectorAll('#game .opp, #mePanel .mb')].filter(x => !host.contains(x) && x !== host));
    const bad = () => { const f0 = ui(fl), f = { l: f0.l - 6, t: f0.t, r: f0.r + 6, b: f0.b };   // （隣と 6px は空ける）
      return f.l < 4 || f.r > RW - 4 || blockers.some(b => b.offsetWidth && hit(f, ui(b))); };
    if (!bad()) continue;
    // 左へ：プレートの左に同じ席の顔があれば、その左まで
    const p = ui(np), face = host.querySelector('.bf'); let lx = 0;
    if (face) { const f = ui(face); if (f.r <= p.l + 4 && f.b > p.t && f.t < p.b) lx = p.l - f.l; }
    fl.classList.add('lf'); fl.style.setProperty('--lx', lx + 'px');
  }
}
// 自分の手牌（card/riichi/ と同じ行：キー 1〜0 - ^ ¥、ツモ牌は Space。副露は行の右に小さく）
const HAND_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '^', '¥'];
const HAND_CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'IntlYen'];
function renderHand() {
  const el = $('#hand'), acts = $('#acts');
  if (!R0) { el.innerHTML = ''; acts.innerHTML = ''; return; }
  const r = R0, P = r.P[ME];
  const drawn0 = r.phase === 'turn' && r.cur === ME && r.drawn != null && P.hand.includes(r.drawn) ? r.drawn : null;
  const drawn = drawn0 != null && pendDraw(drawn0) ? null : drawn0;   // （花の補充を見せている間は、補充のツモ牌をまだ出さない）
  const ids = P.hand.filter(id => id !== drawn0).sort((a, b) => a - b);
  const myTurn = r.phase === 'turn' && r.cur === ME && UI.wait;
  const rec = myTurn && DB.set.coach && !UI.rated && !UI.tut && UI.coach && UI.coach.discards[0] ? UI.coach.discards[0].t : null;
  const cls = id => (myTurn ? 'can' : '') + (T(id) === rec ? ' rec' : '');
  const melds = P.melds.map(m => {
    const rel = (m.from - ME + 4) % 4;
    let order = m.ids.slice(); const got = m.k === 'ankan' ? null : m.got;
    if (got != null && m.k !== 'kakan') { order = order.filter(x => x !== got); order.splice(rel === 3 ? 0 : rel === 2 ? 1 : order.length, 0, got); }
    return `<span class="meld">${order.map((id, i) => m.k === 'ankan' ? hBack('sm') : hTile(id, 'sm' + (id === got ? ' side' : ''))).join('')}</span>`;
  }).join('');
  el.innerHTML = `<div class="hrow">${ids.map((id, i) => hTile(id, cls(id)).replace('</span>', `<kbd class="tk">${HAND_LABELS[i] || ''}</kbd></span>`)).join('')}<span class="gap"></span>${drawn != null ? hTile(drawn, cls(drawn) + ' drawn').replace('</span>', '<kbd class="tk">Space</kbd></span>') : '<span class="tl ph"></span>'}</div>${melds ? `<div class="melds">${melds}</div>` : ''}`;
  el.classList.toggle('active', !!myTurn);
  el.querySelectorAll('.tl[data-id]').forEach(b => {
    // (2026-11-29 ユーザー「中麻の方にも捨て牌のタップが設定に欲しい」) ダブル：1回目で選んで持ち上げ、同じ牌をもう1回で捨てる（card/riichi/ と同じ）
    if (UI.picked != null && +b.dataset.id === UI.picked && myTurn) b.classList.add('up');
    b.onclick = () => { if (!UI.wait || UI.wait.kind !== 'turn' || !b.closest('.hrow')) return; const id = +b.dataset.id;
      if (DB.set.tap2 && UI.picked !== id) { UI.picked = id; el.querySelectorAll('.tl.up').forEach(x => x.classList.remove('up')); b.classList.add('up'); SND.pick && SND.pick(); if (TB) TB.highlightType(T(id)); return; }
      UI.picked = null; UI.wait.done({ type: 'discard', id }); };
    b.onmouseenter = () => { if (TB) TB.highlightType(T(+b.dataset.id)); };
    b.onmouseleave = () => { if (TB) TB.highlightType(null); };
  });
  renderActs();
}
// 鳴き・和了のボタン（card/riichi/ と同じ丸いボタン：和了は珊瑚色、8点未満の和了は橙、鳴きは空色、パスは白。キー：Enter・C・V・B・Space）
function renderActs() {
  const acts = $('#acts'), pk = $('#chiPick'); const w = UI && UI.wait;
  pk.hidden = true;
  if (!w) { acts.innerHTML = ''; return; }
  const B = (role, label, cls, sub, key) => `<button class="ab ${cls}" data-role="${role}"${key ? ` data-key="${key}"` : ''}><span class="gb-ab"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>${key ? `<kbd>${key === 'Escape' ? 'Space' : key === 'Enter' ? 'Enter' : key.toUpperCase()}</kbd>` : ''}</button>`;
  let h = '';
  const chis = w.opts.filter(o => o.type === 'chi');
  w.opts.forEach((o, i) => {
    if (o.type === 'hu') h += B('hu', esc(w.kind === 'turn' ? t('tsumo') : t('ron')), o.low ? 'win gb-low' : 'win', esc(o.low ? t('lowShort', { n: o.pts }) : t('ptsN', { n: o.pts })), 'Enter');
    else if (o.type === 'pon') h += B('pon', esc(t('call_pon')), 'call', '', 'v');
    else if (o.type === 'kan') h += B('kan', esc(t('call_kan')), 'call', '', 'b');
    else if (o.type === 'ankan' || o.type === 'kakan') h += B(o.type + ':' + o.t, esc(t(o.type === 'ankan' ? 'ankan' : 'kakan')) + hType(o.t, 'xs'), 'call', '', null);
  });
  if (chis.length) h += B('chi', esc(t('call_chi')) + (chis.length === 1 ? ' ' + [0, 1, 2].map(k => hType(chis[0].t + k, 'xs')).join('') : ''), 'call', '', 'c');
  if (w.kind === 'claim') h += B('pass', esc(t('pass')), 'skip', '', 'Escape');
  acts.innerHTML = h;
  const pick = role => {
    if (role === 'pass') return w.done({ type: 'pass' });
    if (role === 'chi') {
      if (chis.length === 1) return w.done(chis[0]);
      pk.innerHTML = chis.map((o, i) => `<button data-i="${i}">${[0, 1, 2].map(k => hType(o.t + k, 'xs' + (o.t + k === T(R0.discard) ? ' hl' : ''))).join('')}<kbd>${i + 1}</kbd></button>`).join('');
      pk.hidden = false; pk.onclick = e => { const b = e.target.closest('[data-i]'); if (b) w.done(chis[+b.dataset.i]); }; return;
    }
    if (role.includes(':')) { const [k, tt] = role.split(':'); return w.done(w.opts.find(o => o.type === k && o.t === +tt)); }
    const o = w.opts.find(x => x.type === role); if (o) w.done(o);
  };
  acts.querySelectorAll('.ab').forEach(b => b.onclick = () => pick(b.dataset.role));
  acts._pick = pick;
}
// キーボード：手牌 1〜0 - ^ ¥・ツモ牌 Space、和了 Enter・チー C・ポン V・カン B・パス Space（Esc）、チーの選び 1〜3
addEventListener('keydown', e => {
  if (!UI || !UI.wait || $('#game').hidden || !$('#modal').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  const w = UI.wait, acts = $('#acts');
  const pk = $('#chiPick');
  if (!pk.hidden && /^Digit[1-3]$/.test(e.code)) { const b = pk.querySelector(`[data-i="${+e.code.slice(5) - 1}"]`); if (b) { b.click(); e.preventDefault(); } return; }
  const k = e.key === 'Enter' ? 'Enter' : e.key === 'Escape' ? 'Escape' : e.key.toLowerCase();
  const b = acts.querySelector(`.ab[data-key="${k}"]`) || (e.code === 'Space' && w.kind === 'claim' ? acts.querySelector('.ab[data-key="Escape"]') : null);
  if (b) { b.click(); e.preventDefault(); return; }
  if (w.kind !== 'turn') return;
  const row = [...document.querySelectorAll('#hand .hrow .tl[data-id]')];
  let el = null;
  if (e.code === 'Space') el = row.find(x => x.classList.contains('drawn')) || row[row.length - 1];
  else { const i = HAND_CODES.indexOf(e.code); if (i >= 0) el = row.filter(x => !x.classList.contains('drawn'))[i]; }
  if (el) { el.click(); e.preventDefault(); }
});
function humanAct(r) {
  return new Promise(res => {
    const opts = r.options(ME);
    const kind = r.phase === 'turn' ? 'turn' : 'claim';
    UI.wait = { kind, opts: opts.filter(o => o.type !== 'discard'), done: a => { UI.wait = null; renderHand(); res(a); } };
    if (kind === 'claim' && UI.wait.opts.length) SND.callAsk();
    if (kind === 'claim') { const tl = TB.tile(r.phase === 'rob' ? r.robTile : r.discard); TB.setTileLook(tl, 'hi'); TB.dirty = true; }
    UI.coach = DB.set.coach && !UI.rated ? UI.coachBot.analyze(r, ME) : null;
    renderHand(); renderCoach(); renderSeats();
    if (UI.tut) UI.tut.waiting(r);
  });
}

// ---------------------------------------------------------------- コーチ（目標の番・向聴数・聴牌の待ちと点）：riichi/ の情報の箱（.intel）の場所に
function renderCoach() {
  const el = $('#coach');
  if (!R0 || !UI || !DB.set.coach || UI.rated) { el.hidden = true; return; }
  const r = R0, P = r.P[ME];
  el.hidden = false;
  const melds = r.meldsOf(ME);
  const types = P.hand.map(T);
  let sum = '', sumW = '';
  let h = `<h4><span class="ckt">${esc(t('coach'))}</span><small data-sum></small></h4>`;
  const calcW = (w, fl) => GBFan.calc({ melds, hand: types, win: w, tsumo: false, flowers: fl, seat: r.seatWind(ME), round: r.wind });
  if (P.hand.length % 3 === 1) {
    const sh = GB.shanten(GB.counts(types), melds.length);
    if (sh === 0) {
      const ws = GBFan.waits(types, melds.length);
      const xs = ws.map(w => [w, calcW(w, P.flowers.length), calcW(w, 0)]);
      h += `<p class="ck-l"><b>${esc(t('tenpai'))}</b></p><div class="ck-w">` + xs.map(([w, res, r0]) => `<span class="wt${r0.ok && r0.pts >= 8 ? '' : ' low'}">${typeImg(w, 'mini')}<b>${res.ok ? res.pts : 0}</b></span>`).join('') + `</div>`
        + (xs.some(([, , r0]) => !r0.ok || r0.pts < 8) ? `<p class="ck-warn">${esc(t('lowWaitWarn'))}</p>` : '');
      sumW = xs.map(([w, res, r0]) => `<span class="sw-w${r0.ok && r0.pts >= 8 ? '' : ' low'}">${typeImg(w, 'mini')}${res.ok ? res.pts : 0}</span>`).join('');
    } else h += `<p class="ck-l">${esc(t('shantenN', { n: sh }))}</p>`;
    sum = sh === 0 ? t('ready') : t('shantenN', { n: sh });
  } else if (UI.coach) {
    const c = UI.coach;
    h += `<p class="ck-l">${esc(t('shantenN', { n: Math.max(0, c.shanten) }))}</p>`;
    sum = t('shantenN', { n: Math.max(0, c.shanten) });
    if (c.discards[0] && !UI.tut) h += `<p class="ck-rec">${esc(t('recDiscard'))} ${typeImg(c.discards[0].t, 'mini')}</p>`;
  }
  const key = P.hand.join() + '|' + P.melds.length;
  if (!UI.coach && UI.ckKey !== key) { UI.ckKey = key; UI.ckPlans = UI.coachBot.analyze(r, ME); }
  const a = UI.coach || UI.ckPlans;
  if (a && a.plans.length) h += `<p class="ck-h">${esc(t('targets'))}</p><ul class="ck-p">${a.plans.map(p => `<li><b>${esc(fanName(p.fan))}</b><span>${p.pts}${esc(t('ptsUnit'))}</span><em>${esc(p.d <= 0 ? t('ready') : t('awayN', { n: p.d }))}</em></li>`).join('')}</ul>`;
  el.innerHTML = h;
  el.querySelector('[data-sum]').innerHTML = UI.ckSum = esc(sum) + (sumW ? ' ' + sumW : '');
  if (lpNow()) renderInfo();
  el.querySelector('h4').onclick = () => { el.classList.toggle('open'); UI.ckOpen = el.classList.contains('open'); layoutHud(); };
  if (UI.ckOpen) el.classList.add('open');
  layoutHud();
}

// ---------------------------------------------------------------- コーチ欄の置き場（PC）：卓の右の枠より右に入れる。入らないときは要点だけの1行（触れると開く）
function scr(v3) { const h = TB.host, v = v3.clone().project(TB.camera); return [(v.x + 1) / 2 * h.clientWidth, (1 - v.y) / 2 * h.clientHeight]; }
function layoutHud() {
  const ck = $('#coach');
  if (!TB || !TB.camera || !R0 || $('#game').hidden) return;
  const lp = document.documentElement.classList.contains('lp');
  if (lp || ck.hidden) { ck.classList.toggle('cmp', lp); ck.style.width = ''; return; }
  const W = TB.host.clientWidth, H = TB.host.clientHeight, V = THREE.Vector3, top = ck.offsetTop || 72;
  const freeAt = b => { let mx = 0; for (let z = -12.3; z <= 12.31; z += .3) { const [x, y] = scr(new V(12.3, .92, z)); if (y >= top - 10 && y <= b + 10) mx = Math.max(mx, x); } return W - mx - 14 - 12; };
  const free = freeAt(Math.min(H, top + Math.max(ck.classList.contains('cmp') ? 0 : ck.offsetHeight, 220)));
  const fit = free >= 220 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hz')) || 1);
  ck.classList.toggle('cmp', !fit);
  const f1 = fit ? free : freeAt(top + 48);
  const hz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hz')) || 1;   // 文字は --hz 倍なので幅も
  ck.style.width = fit ? Math.min(250 * hz, free) + 'px' : ck.classList.contains('open') ? 240 * hz + 'px' : Math.max(150 * hz, Math.min(240 * hz, f1)) + 'px';   // (2026-11-29「もう一回り小さく」：320/300/170 → 250/240/150)
  // （たたんだ1行が折れるとき：まず見出しの「コーチ」を外し、それでも折れるなら幅を 240 まで広げる。ロシア語などで「コーチ／あと N 枚」が2行になっていた — 2026-12-05）
  ck.classList.remove('nt');
  if (!fit && !ck.classList.contains('open')) {
    const h4 = ck.querySelector('h4'), one = () => h4.offsetHeight <= parseFloat(getComputedStyle(h4).fontSize) * 1.75;
    if (h4 && !one()) { ck.classList.add('nt'); if (!one()) ck.style.width = 240 * hz + 'px'; }
  }
}
addEventListener('resize', () => requestAnimationFrame(() => { layoutHud(); if (R0 && !$('#game').hidden) placeFlowers(); }));
if (window.ResizeObserver) new ResizeObserver(() => { const r = $('#rbox'); if (r.offsetHeight) $('#game').style.setProperty('--rbh', r.offsetHeight + 'px'); }).observe($('#rbox'));

// ---------------------------------------------------------------- 和了・流局の結果
// （2026-12-10 ユーザー「スコア表示などをリッチでスマートに」）：漆の帯の見出し（顔・席の風・和了の仕方）→ 臙脂の羅紗の上に和了形（和了牌は浮かせて金の縁）
// → 番の一覧（点の札は高さで色分け、順に入る）と合計のメダル（数え上げ、番と花の内訳、大きい手ほど光る）→ 4人の点の移動（顔・前→後、和了者と放銃者に印）。
// スマホ（横向きの配置）は左に和了形と番、右にメダルと点の移動の2列で、スクロールなしに収める（fitRes）。
// チュートリアル・レッスンが光の枠で指す .fans・.rhand・.pays と、ボタンの .btns はそのまま
const FAN_TIER = p => p >= 64 ? 't4' : p >= 24 ? 't3' : p >= 8 ? 't2' : p >= 4 ? 't1' : 't0';
function fanTable(fr) {
  const sub = L() !== 'zh' && L() !== 'zh-TW' && L() !== 'ja';
  const rows = fr.fans.filter(f => f.id !== 81).map(f => [fanName(f.id), sub ? fanZh(f.id) : '', f.n, f.p * f.n, FAN_TIER(f.p)]);
  if (fr.flowers) rows.push([fanName(81), sub ? fanZh(81) : '', fr.flowers, fr.flowers, 'tf']);
  return `<div class="fans${rows.length > 6 ? ' many' : ''}" style="--n:${rows.length}">${rows.map(([nm, zh, n, pt, tr], i) =>
    `<div class="gr-fan ${tr}" style="--i:${i}"><b class="fp">${pt}</b><span class="fn">${esc(nm)}${zh ? `<small>${esc(zh)}</small>` : ''}</span>${n > 1 ? `<i class="fx">×${n}</i>` : ''}</div>`).join('')}</div>`;
}
function handRowHtml(r, p, winId, how) {
  const P = r.P[p];
  const hand = P.hand.filter(id => id !== winId).sort((a, b) => a - b);
  const melds = P.melds.map(m => `<span class="ml">${m.ids.map(id => m.k === 'ankan' ? backImg() : tileImg(id)).join('')}</span>`).join('');
  return `<div class="rhand"><span class="gr-hs">${hand.map(id => tileImg(id)).join('')}</span><span class="gr-wn"><em>${esc(how === 'tsumo' ? t('tsumo') : t('ron'))}</em>${tileImg(winId, 'win')}</span>${melds}${P.flowers.length ? `<span class="ml fl">${P.flowers.map(id => tileImg(id)).join('')}</span>` : ''}</div>`;
}
// 名札の小さな顔（席の風つき、親は珊瑚色）
function resFace(r, s) { const w = r.seatWind(s), c = UI.chars && UI.chars[s]; return `<span class="gr-f${w === 0 ? ' dealer' : ''}" style="--c:${SEAT_C[s]}"><img src="${c ? c.img : ''}" alt="" draggable="false"><em>${esc(t('windS' + w))}</em></span>`; }
function payChips(r, x) {
  return `<div class="pays">${[0, 1, 2, 3].map(s => { const d = x.pay[s], aft = M.scores[s], bef = aft - d;
    const tag = x.type === 'win' && s === x.p ? `<i class="gr-tg win">${esc(x.how === 'tsumo' ? t('tsumo') : t('ron'))}</i>` : x.type === 'win' && x.how !== 'tsumo' && s === x.from ? `<i class="gr-tg din">${esc(t('dealIn'))}</i>` : '';
    return `<div class="pay${d > 0 ? ' up' : d < 0 ? ' dn' : ''}${s === ME ? ' mine' : ''}${x.type === 'win' && s === x.p ? ' wnr' : ''}" style="--i:${s}">${resFace(r, s)}<span class="gr-pn">${esc(name(s))}</span>${tag}<b>${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}</b><small><s>${bef}</s><span>${aft}</span></small></div>`; }).join('')}</div>`;
}
// スマホ・低い画面：スクロールが出るなら段を詰める（fit1→fit2→fit3）。チュートリアルで左に寄せた細い箱はスクロールのまま
function fitRes(box) {
  const res = box.querySelector('.res'); if (!res) return;
  res.classList.remove('fit1', 'fit2', 'fit3');
  const fitHand = () => { const h = res.querySelector('.rhand'); if (!h) return; h.style.removeProperty('--th'); const th0 = parseFloat(getComputedStyle(h).getPropertyValue('--th')) || 52;
    let th = th0; for (let k = 0; k < 24 && h.scrollWidth > h.clientWidth + 1; k++) { th -= 2; h.style.setProperty('--th', th + 'px'); } };
  fitHand();
  if ($('#modal').classList.contains('tu-side')) return;
  for (const c of ['fit1', 'fit2', 'fit3']) { if (box.scrollHeight <= box.clientHeight + 1) break; res.classList.add(c); fitHand(); }
}
function showResult(r) {
  if (!UI.tut) SND.score();
  return new Promise(res => {
    const x = r.result;
    let h;
    if (x.type === 'win') {
      const how = x.how === 'tsumo' ? t('byTsumo') : x.how === 'rob' ? t('byRob', { from: name(x.from) }) : t('byRon', { from: name(x.from) });
      const tot = x.fan.total, fl = x.fan.flowers || 0, lv = tot >= 88 ? 4 : tot >= 48 ? 3 : tot >= 24 ? 2 : tot >= 12 ? 1 : 0;
      const nRow = x.fan.fans.filter(f => f.id !== 81).length + (fl ? 1 : 0);
      const spark = lv >= 2 ? `<span class="gr-spk">${Array.from({ length: lv * 5 }, (_, i) => `<i style="--a:${(i * 137.5) % 360}deg;--r:${(56 + (i * 37) % 14)};--d:${((i * .23) % 1.6).toFixed(2)}s"></i>`).join('')}</span>` : '';
      h = `<div class="res win lv${lv}${x.p === ME ? ' mine' : ''}" style="--rows:${nRow}">
        <div class="gr-h">${resFace(r, x.p)}<div class="gr-t"><h3>${esc(t('winTitle', { who: name(x.p) }))}</h3><p class="how">${esc(how)}</p></div></div>
        ${handRowHtml(r, x.p, x.winId, x.how)}
        <div class="gr-b">${fanTable(x.fan)}
          <div class="gr-medal"><div class="gr-md">${spark}<small>${esc(t('total'))}</small><b data-to="${tot}">${tot}</b><span>${esc(t('ptsUnit').trim())}</span></div>
            <p class="gr-brk"><span>${esc(t('fanSum', { n: tot - fl }))}</span>${fl ? `<span>${esc(t('flowersN', { n: fl }))}</span>` : ''}</p></div></div>
        <div class="gr-p">${payChips(r, x)}<p class="dim">${esc(x.how === 'tsumo' ? t('payTsumo', { n: tot }) : t('payRon', { n: tot }))}</p></div>`;
    } else h = `<div class="res draw"><div class="gr-h"><div class="gr-t"><h3>${esc(t('exhaust'))}</h3><p class="how">${esc(t('exhaustNote'))}</p></div></div><div class="gr-p">${payChips(r, x)}</div>`;
    h += UI.tut ? `<div class="btns"><button class="btn pri gold" data-ok>${esc(t('next'))}</button></div></div>` : `<div class="btns"><button class="btn pri gold" data-ok>${esc(M.over ? t('seeFinal') : t('nextHand'))}</button></div></div>`;
    modal(h, 'resm', box => {
      box.querySelector('[data-ok]').onclick = () => { if (UI.tut) { UI.tut.next(); return; } closeModal(); res(); };
      fitRes(box); requestAnimationFrame(() => fitRes(box));
      // 合計の数え上げ（番が並び終わるころに 0 → 合計）
      const b = box.querySelector('.gr-medal b[data-to]');
      if (b && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const to = +b.dataset.to, t0 = performance.now() + 260 + Math.min(10, +getComputedStyle(box.querySelector('.res')).getPropertyValue('--rows') || 0) * 70, dur = 520;
        b.textContent = '0'; const step = now => { if (!b.isConnected) return; const k = Math.max(0, Math.min(1, (now - t0) / dur)); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); else b.parentNode.classList.add('done'); }; requestAnimationFrame(step); }
      if (AUTO && !/[?&]hold/.test(location.search)) setTimeout(() => { if (!$('#modal').hidden) { closeModal(); res(); } }, 400); });
  });
}
addEventListener('resize', () => { const m = $('#modal'); if (m && !m.hidden && m.classList.contains('resm')) requestAnimationFrame(() => fitRes(m.firstChild)); });
function showFinal() {
  SND.ok();
  return new Promise(res => {
    const ranks = M.ranks(), tp = M.tablePoints();
    const order = [0, 1, 2, 3].sort((a, b) => ranks[a] - ranks[b]);
    const myRank = ranks[ME];
    let rateHtml = '';
    const resCode = myRank === 1 ? 'w' : myRank === 4 ? 'l' : 'd';
    if (UI.rated) {
      const S = DB.rate, or = RT(UI.lv), s = [1, .67, .33, 0][myRank - 1];
      if (UI.plPick) { const x = Placement.record(S, or, s >= .5 ? 1 : 0); S.r = x.r; rateHtml = Placement.resHtml(x); if (x.final) Placement.reveal(S, null, 1200); }
      else { const E = 1 / (1 + Math.pow(10, (or - S.r) / 400)); const d = Math.round(32 * (s - E)); S.r += d; rateHtml = `<span class="rt-res">R <b>${S.r}</b> (${d >= 0 ? '+' : ''}${d})</span>`; }
      S.n++; if (resCode === 'w') S.w++; else if (resCode === 'l') S.l++; else S.d++;
      S.hist.push(S.r); if (S.hist.length > 100) S.hist.shift();
      save();
    }
    try { GameRecord.add({ mode: UI.rated ? 'rated' : 'ai', res: resCode, side: 0, opp: 'AI Lv.' + UI.lv, key: 'ai:' + UI.lv, n: M.hands, why: t('rankN', { n: myRank }) }); } catch (e) {}
    let gift = '';   // (the boss's Atlamo for a 1st place — card/riichi/ と同じ)
    { const c = UI.chars && UI.chars[2], B = c && c.boss; if (B && !AUTO && myRank === 1 && B.tier >= 0 && atlasGift(`av-boss-gbmj-${B.i + 1}-${B.tier}`)) gift = `<p class="gb-gift"><img src="${BOSS_IMG}boss-gbmj-${B.i + 1}-${B.tier}.webp" alt=""><b>${esc(t('bossGift', { name: B.name[L()] || B.name.en, r: ['N', 'R', 'SR'][B.tier] }))}</b></p>`; }
    const hi = Math.max(...M.scores), lo = Math.min(...M.scores);
    const h = `<div class="res fin"><div class="gr-h"><div class="gr-t"><h3>${esc(t('finalTitle'))}</h3><p class="how">${esc(name(ME))} ・ ${esc(t('rankN', { n: myRank }))}</p></div></div><div class="final">${order.map((s, i) => `<div class="gr-fr r${ranks[s]}${s === ME ? ' mine' : ''}" style="--i:${i}"><b class="gr-rk">${ranks[s]}</b><span class="gr-f" style="--c:${SEAT_C[s]}"><img src="${UI.chars && UI.chars[s] ? UI.chars[s].img : ''}" alt="" draggable="false"></span><span class="gr-nm">${esc(name(s))}</span><span class="gr-bar"><i style="width:${hi > lo ? 6 + (M.scores[s] - lo) / (hi - lo) * 94 : 100}%"></i></span><em>${M.scores[s]}</em><small>${esc(t('tableP', { n: tp[s] }))}</small></div>`).join('')}</div>${rateHtml ? `<p class="rate">${rateHtml}</p>` : ''}${gift}
      <div class="btns"><button class="btn" data-home>${esc(t('toHome'))}</button><button class="btn pri gold" data-again>${esc(t('again'))}</button></div></div>`;
    modal(h, 'resm', box => {
      box.querySelector('[data-home]').onclick = () => { closeModal(); exitGame(); res(); };
      box.querySelector('[data-again]').onclick = () => { closeModal(); res(); startMatch({ rated: UI.rated }); };
    });
  });
}
// チュートリアル（tutorial.js）：決まった配牌の1局を、台本どおりの CPU と打つ
async function startTutorial(T) {
  if (UI) UI.stop = true;
  $('#home').hidden = true; $('#game').hidden = false;
  ensureTable();
  requestAnimationFrame(() => dispatchEvent(new Event('resize')));
  TB.hideAll();
  GBFan.OPTS.tianjin = false;
  M = new GBMatch({ hands: 1, dealer0: 0 });
  SND.newGame(); SND.handStart();   // (対局と同じ BGM)
  UI = { rated: false, lv: 6, tut: T, bots: [null, 1, 2, 3].map((x, i) => i ? GBAI.create({ level: 6, seed: i }) : null), coachBot: GBAI.create({ level: 16 }), autoBot: GBAI.create({ level: 10 }), stop: false, wait: null, chars: seatChars() };
  G = M;
  const r = T.makeRound(); R0 = r; M.round = r;
  const coach0 = DB.set.coach; DB.set.coach = true;
  renderAll(true);
  await sleep(600);
  T.begin();
  await playRound(r);
  DB.set.coach = coach0;
  if (UI.stop) return;
  M.finishRound(r); renderAll();
  await new Promise(res => { showResult(r).then(res); T.result(); });
}
function exitGame() {
  if (UI && UI.tut) UI.tut.stop();
  else if (UI) gbResumeClear();   // （やめた対局は続きから聞かない）
  if (UI) { UI.stop = true; if (UI.wait) { const w = UI.wait; UI.wait = null; w.done({ type: 'pass' }); } }
  R0 = null; G = null; SND.stop();
  if (TB) { TB.hideAll(); TB.pause && TB.pause(); }
  $('#game').hidden = true; $('#home').hidden = false; renderHome();
  // （大百科から開いたとき：ホームは出さずに空の卓のまま。次に開くもの（チュートリアルの「対局してみる」・図鑑）がなければ大百科の3Dビューへ）
  if (window.GBApp && GBApp.fromAtlas) { $('#home').hidden = true; $('#game').hidden = false; if (TB) { TB.resume && TB.resume(); TB.hideAll(); } GBApp.backSoon(); }
}

// ---------------------------------------------------------------- 番種図鑑（81番、例の手牌つき）
function dexHand(e) {
  const melds = (e.melds || []).map(([k, s]) => { const tt = parseTiles(s)[0]; const ts = k === 'chi' ? [tt, tt + 1, tt + 2] : k === 'pon' ? [tt, tt, tt] : [tt, tt, tt, tt]; return `<span class="ml">${ts.map(x => typeImg(x, 'mini' + (k === 'ankan' ? ' back' : ''))).join('')}</span>`; }).join('');
  return `<div class="dx-hand">${parseTiles(e.hand).map(x => typeImg(x, 'mini')).join('')}<span class="gap"></span>${typeImg(parseTiles(e.win)[0], 'mini win')}${melds}${e.flowers ? `<span class="ml">${[34, 35].slice(0, e.flowers).map(x => typeImg(x, 'mini')).join('')}</span>` : ''}</div>`;
}
const DEX_TABS = [[88, 64], [48, 32, 24], [16, 12, 8], [6, 4, 2], [1]];
function openDex(sel) {
  let tab = 0;
  if (sel) tab = DEX_TABS.findIndex(g => g.includes(GBFan.FANS[sel][1]));
  const box = modal(`<div class="dex"><h3>${esc(t('mDex'))}</h3><p class="dim">${esc(t('dexNote'))}</p><div class="dx-tabs">${DEX_TABS.map((g, i) => `<button data-i="${i}">${g.map(x => x + t('ptsUnit')).join(' · ')}</button>`).join('')}</div><div class="dx-list"></div><div class="btns"><button class="btn" data-x>${esc(t('close'))}</button></div></div>`, 'dexm');
  const paint = () => {
    box.querySelectorAll('[data-i]').forEach(b => b.classList.toggle('on', +b.dataset.i === tab));
    const ids = []; for (let id = 1; id <= 81; id++) if (DEX_TABS[tab].includes(GBFan.FANS[id][1])) ids.push(id);
    const list = box.querySelector('.dx-list');
    list.innerHTML = ids.map(id => { const e = GBFandex[id]; return `<div class="dx-c" id="dx${id}"><div class="dx-h"><b class="no">${id}</b><b class="nm">${esc(fanName(id))}</b><small class="zh">${esc(fanZh(id))}</small><span class="pt">${GBFan.FANS[id][1]}${esc(t('ptsUnit'))}</span></div><p>${esc(I18N.fanDesc(id))}</p>${dexHand(e)}</div>`; }).join('');
    list.scrollTop = 0;
    if (sel) { const c = box.querySelector('#dx' + sel); if (c) { c.classList.add('hi'); c.scrollIntoView({ block: 'center' }); } sel = null; }
  };
  box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { tab = +b.dataset.i; paint(); });
  box.querySelector('[data-x]').onclick = closeModal;
  paint();
}
window.GBDBG = () => R0 ? `${R0.phase} cur=${R0.cur} left=${R0.left()} ev=${R0.events.length} wait=${R0.waiting()} uiwait=${UI && UI.wait ? UI.wait.kind : ''}` : 'none';
window.GBApp = { SND, uiRect, startTutorial, startLesson, exitGame, get R() { return R0; }, get UI() { return UI; }, renderAll, openDex, modal, closeModal, toast, tileImg, typeImg, parseTiles, t: (...a) => t(...a), esc, save, DB, ensureTable, get TB() { return TB; }, renderHome };

// ---------------------------------------------------------------- ボタン・起動
$('#gExit').onclick = async () => {
  if (svOn() && svRes()) { const k = await GameSave.ask({ lang: L(), over: svOther() }); if (!k) return; if (k === 'save') svWrite(); exitGame(); return; }   // （途中セーブ：フリー対局は、どのゲームとも同じ聞き方）
  if (await confirmBox(t('exitTitle'), esc(t('exitBody')), t('exitYes'), t('cancel'))) exitGame(); };
if ($('#gSave') && window.GameSave) {
  const b = $('#gSave'); b.innerHTML = GameSave.icon; b.onclick = svSaveNow;
  const lab = () => { const x = GameSave.tx('btn', L()); b.title = x; b.setAttribute('aria-label', x); };
  lab(); setInterval(() => { const h = !svOn() || GameSave.phone(); if (b.hidden !== h) { b.hidden = h; lab(); } }, 700);
}
$('#gFan').onclick = () => openDex();
$('#gStats').onclick = () => GameRecord.open();
$('#gSet').onclick = () => settingsDialog();
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && $('#modal .btns [data-x]')) closeModal(); });
GameRecord.init({ game: 'gbmj', lang: () => L() });
if (window.Placement) Placement.setLang(() => L());
renderHome();
MJTiles.ready().then(() => { MJTiles.reset(); if ($('#home').hidden === false) renderHome(); });
// 大百科のカード（atlas/games/gbmj-card.js）から ?go=free|rated|tut|dex|stats|settings|lessons（&len=4|8|16 &lv=1..20）で開く。
// card/riichi/ と同じく、大百科の幕（AtlasLoading）は卓か一覧が出てから上げ、対局をやめた・一覧を閉じたら大百科の国標麻将の3Dビューへ戻る
const q = new URLSearchParams(location.search), GO = q.get('go');
if ([4, 8, 16].includes(+q.get('len'))) DB.set.len = +q.get('len');
if (+q.get('lv') >= 1 && +q.get('lv') <= 20) DB.set.lv = +q.get('lv');
if (GO) save();
const ATLAS_CARD = '../../atlas/#home/gbmj';
function toAtlas() { if (window.AtlasLoading && !toAtlas.on) { toAtlas.on = 1; AtlasLoading.show(); } setTimeout(() => { location.href = ATLAS_CARD; }, 60); }
function clReady() { if (!window.AtlasLoading) return; (Table3D.baked || Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => AtlasLoading.hide(), 350)))); }   // （卓の焼き込み画像がそろってから：riichi/ と同じ）
GBApp.fromAtlas = !!GO && !AUTO;
// 一覧（図鑑・戦績・設定）を閉じて何も残っていなければ大百科へ
GBApp.backSoon = () => { if (!GBApp.fromAtlas) return; setTimeout(() => { if ($('#modal').hidden && !R0 && !document.querySelector('.grc-ov.show') && !(UI && UI.tut && !UI.stop)) toAtlas(); }, 150); };
if (GO) {
  const idle = () => { $('#home').hidden = true; $('#game').hidden = false; ensureTable(); TB.hideAll(); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); };
  clReady();
  // （対局は焼き込み画像がそろってから始める：途中で卓の絵が差し替わる描き直しがない。途中の対局があれば先に続きからを聞く）
  // （?resume：大百科のカードの続きから。書き戻した局の頭から聞かずに始め、セーブの sid を引き継ぐ。URL からは外すので、読み直せばいつもどおり聞く）
  const svGo = () => { if (!q.has('resume')) return null; q.delete('resume'); history.replaceState(null, '', location.pathname + '?' + q.toString());
    let sid = null; try { sid = sessionStorage.getItem('gsv-run:gbmj'); sessionStorage.removeItem('gsv-run:gbmj'); } catch (e) {} const R = svRes(); return R ? { R, sid } : null; };
  const play = mode => (Table3D.baked || Promise.resolve()).then(async () => {
    const S = mode === 'free' ? svGo() : null; if (S) { idle(); const p = startMatch({ resume: S.R }); if (UI && S.sid) UI.svSid = S.sid; return p; }
    const R = await (idle(), gbResumeAsk(mode)); if (R) return startMatch({ resume: R });
    if (mode === 'rated' && window.Placement && Placement.needAsk(DB.rate)) { Placement.gate(DB.rate, save, () => startMatch({ rated: true })); return; }
    startMatch({ rated: mode === 'rated' }); });
  if (GO === 'free') play('free');
  else if (GO === 'rated') play('rated');
  else if (GO === 'tut') addEventListener('load', () => window.GBTutorial && GBTutorial.open());
  else if (GO === 'dex') { idle(); openDex(); }
  else if (GO === 'stats') { idle(); GameRecord.open(); const iv = setInterval(() => { if (!document.querySelector('.grc-ov.show')) { clearInterval(iv); GBApp.backSoon(); } }, 300); }
  else if (GO === 'settings') { idle(); settingsDialog(); }
  else if (GO === 'lessons' || GO === 'lesson') { idle(); addEventListener('load', () => (Table3D.baked || Promise.resolve()).then(() => { if (window.GBLessons) { if (q.get('id')) GBLessons.open(q.get('id')); else GBLessons.room(); } else { toast(t('soon'), 1800); setTimeout(toAtlas, 1900); } })); }   // (lessons.js は app.js のあとに読む)
}
})();

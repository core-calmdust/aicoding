/* SCRAWL — the page: screens, the sheet, the dice tray, cards, the tutorial. Rules live in engine.js; this file only shows them.
   Saves: scrawl-run-v1 (the run in progress), scrawl-meta-v1 (records, unlocks, achievements), scrawl-pref-v1 (skin, sound, speed).
   Language: aicoding-lang (site-wide). */
(function () {
'use strict';
const E = window.ScrawlEngine, AI = window.ScrawlAI, A = window.ScrawlArt, SND = window.ScrawlSound, D = E.D, I = window.ScrawlI18n;
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const PC = () => matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1040px) and (min-aspect-ratio: 3/4)').matches;
const touch = () => !matchMedia('(hover: hover) and (pointer: fine)').matches;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms * (pref.speed === 'fast' ? .55 : 1)));

/* ---------- preferences, meta, language ---------- */
const PREF_K = 'scrawl-pref-v1', META_K = 'scrawl-meta-v1', RUN_K = 'scrawl-run-v1';
const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return d; } };
const pref = load(PREF_K, { skin: 'paper', sfx: .8, speed: 'normal' });
const meta = load(META_K, { runs: 0, wins: 0, best: {}, bestWin: {}, kills: 0, bosses: 0, gems: 0, floors: 0, maxLv: 0, dreadMax: 0, ach: [], seenMon: [], seenRelic: [], chapters: {}, daily: {}, tutorial: 0, rulesSeen: 0, last: null });
const savePref = () => { try { localStorage.setItem(PREF_K, JSON.stringify(pref)); } catch (e) {} };
const saveMeta = () => { try { localStorage.setItem(META_K, JSON.stringify(meta)); } catch (e) {} };
let LANG = (() => { let l = null; try { l = localStorage.getItem('aicoding-lang'); } catch (e) {} if (!l) { const n = (navigator.language || 'ja'); l = /^zh-(TW|HK|Hant)/i.test(n) ? 'zh-TW' : n.slice(0, 2); } return LANGS.includes(l) ? l : 'en'; })();
const T = (k, v) => I.t(LANG, k, v);
const TT = k => I.t(LANG, k + (touch() ? '.tap' : '.click'), null, k);  // touch / click variants
SND.vol(pref.sfx);

/* ---------- run state ---------- */
let S = null, busy = false, sel = [], mode = null /* null | 'move' | 'reroll' | 'potion' */, moveAct = null, pathSel = [], tut = null, hintPlan = null;
const saveRun = () => { if (!S || S.over || S.tutorial) { try { localStorage.removeItem(RUN_K); } catch (e) {} return; } try { const c = Object.assign({}, S, { fx: [] }); localStorage.setItem(RUN_K, JSON.stringify(c)); } catch (e) {} };
const loadRun = () => { try { const s = JSON.parse(localStorage.getItem(RUN_K) || 'null'); return s && s.v === 1 && !s.over ? s : null; } catch (e) { return null; } };

/* ---------- names and texts ---------- */
const nmMon = M => M.boss ? T('boss.' + M.id) : T('mon.' + M.id);
const artOf = M => (M.boss ? D.BOSSES[M.id] : D.MONSTERS[M.id]).art;
const CLS_ICON = { knight: 'shield', mage: 'flame', cleric: 'sun', rogue: 'dagger', ranger: 'arrow', alchemist: 'flask' };
const ACT_ICON = { strike: 'sword', guard: 'shield', move: 'boot', cleave: 'sword', bulwark: 'shield', firebolt: 'flame', chain: 'bolt', mend: 'heart', smite: 'sun', backstab: 'dagger', pick: 'key', volley: 'arrow', track: 'track', brew: 'flask', bomb: 'bomb' };
const ROOM_ICON = { mon: 'fang', elite: 'skull', event: 'question', loot: 'chest', chest: 'lock', trap: 'spikes', shrine: 'candle', shop: 'shop', gem: 'gem', lair: 'crown', start: 'door', empty: null };
const RELIC_ICON = { clover: 'clover', whetstone: 'sword', breastplate: 'armor', sparecandle: 'candle', chalk: 'boot', fang: 'fang', goldtooth: 'coin', hourglass: 'hourglass', medkit: 'potion', grimoire: 'book', holysymbol: 'sun', eraser: 'blot', boots: 'boot', purse: 'coin', thorns: 'spikes', drum: 'star', inkwell: 'scroll', mask: 'thief', phoenix: 'flame', quill: 'dagger', starchart: 'star', gempolish: 'gem', herbs: 'heart', wardstone: 'shield', tome: 'book', bonedice: 'dice', silverbell: 'ghost', loadeddie: 'dice', compass: 'map', crown: 'crown' };
const TRAITS = [['armor', 'shield'], ['regen', 'regen'], ['swift', 'swift'], ['venom', 'poison'], ['ethereal', 'ghost'], ['undead', 'undead'], ['swarm', 'swarm'], ['thief', 'thief'], ['curse', 'curse'], ['brute', 'brute']];
function needText(a, h) {
  const n = S ? E.needFor(S, a, h) : D.ACTIONS[a].need;
  if (n.pair) return T('need.pair'); if (n.run) return T('need.run'); if (n.sum) return T('need.sum', { n: n.sum }); if (n.near) return T('need.near'); if (n.parity) return T('need.parity');
  if (n.odd && n.n === 2) return T('need.odd2');
  if (n.even) return T('need.even'); if (n.min === 6) return T('need.six');
  if (n.min) return T('need.min', { n: n.min }); if (n.max) return T('need.max', { n: n.max });
  return T('need.any');
}
function patFig(a) { // a small picture of dice that fit the pattern (rules and tooltips)
  const ex = { strike: [5], guard: [3], move: [4], cleave: [4, 4], bulwark: [5], firebolt: [6], chain: [2, 3, 4], mend: [3], smite: [4], backstab: [1], pick: [4], volley: [3, 5], track: [2], brew: [3], bomb: [4, 6] }[a] || [1];
  return `<span class="pat">${ex.map(v => `<span class="mini">${A.face(v)}</span>`).join('')}</span>`;
}
// effect → short lines with icons
function effLines(e, out) {
  out = out || [];
  const P = (cls, ic, txt) => out.push({ cls, ic, txt });
  if (e.test) { P('', 'dice', T('eff.test', { n: e.test })); return out; }
  if (e.hp != null) P(e.hp < 0 ? 'neg' : 'pos', 'heart', T(e.hp < 0 ? 'eff.dmg' : 'eff.heal1', { n: Math.abs(e.hp) }));
  if (e.hpall != null) P('neg', 'heart', T('eff.dmgall', { n: -e.hpall }));
  if (e.heal != null) P('pos', 'heart', e.heal >= 99 ? T('eff.healfull') : T('eff.heal', { n: e.heal }));
  if (e.gold != null) P(e.gold < 0 ? 'neg' : 'pos', 'coin', e.half ? T('eff.goldhalf') : T(e.gold < 0 ? 'eff.pay' : 'eff.gold', { n: Math.abs(e.gold) }));
  if (e.potion != null) P(e.potion < 0 ? 'neg' : 'pos', 'potion', T(e.potion < 0 ? 'eff.potionlose' : 'eff.potion', { n: Math.abs(e.potion) }));
  if (e.luck != null) P(e.luck < 0 ? 'neg' : 'pos', 'clover', T(e.luck < 0 ? 'eff.lucklose' : 'eff.luck', { n: Math.abs(e.luck) }));
  if (e.dread != null) P(e.dread > 0 ? 'neg' : 'pos', 'blot', T(e.dread > 0 ? 'eff.dread' : 'eff.dreadless', { n: Math.abs(e.dread) }));
  if (e.torch != null) P(e.torch < 0 ? 'neg' : 'pos', 'torch', T(e.torch < 0 ? 'eff.torchlose' : 'eff.torch', { n: Math.abs(e.torch) }));
  if (e.xp != null) P('pos', 'xp', T('eff.xp', { n: e.xp }));
  if (e.loot != null) P('pos', 'chest', T('eff.loot', { n: e.loot }));
  if (e.relic != null) P('pos', 'relic', T('eff.relic'));
  if (e.gem != null) P('pos', 'gem', T('eff.gem', { n: e.gem }));
  if (e.maxhp != null) P(e.maxhp < 0 ? 'neg' : 'pos', 'heart', T(e.maxhp < 0 ? 'eff.maxhplose' : 'eff.maxhp', { n: Math.abs(e.maxhp) }));
  if (e.poison != null) P('neg', 'poison', T('eff.poison'));
  if (e.cure != null) P('pos', 'poison', T('eff.cure'));
  if (e.weapon != null) P('pos', 'sword', T('eff.weapon', { n: e.weapon }));
  if (e.armor != null) P('pos', 'armor', T('eff.armor', { n: e.armor }));
  if (e.key != null) P('pos', 'key', T('eff.key'));
  if (e.reveal != null) P('pos', 'map', T('eff.reveal', { n: e.reveal }));
  if (e.monster != null) P('neg', 'fang', T(e.monster > 0 ? 'eff.elite' : 'eff.monster'));
  if (e.bosshp != null) P('neg', 'crown', T('eff.bosshp', { n: e.bosshp }));
  if (e.monatk != null) P('neg', 'sword', T('eff.monatk', { n: e.monatk }));
  if (e.fewerdice != null) P('neg', 'dice', T('eff.fewer'));
  return out;
}
const effHTML = list => `<div class="effs">${list.map(x => `<span class="${x.cls}">${A.icon(x.ic)}${esc(x.txt)}</span>`).join('')}</div>`;

/* ---------- boot ---------- */
function applyLang() {
  document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  if ((LANG === 'hi' || LANG === 'ar') && !document.getElementById('xfont')) {}
  ['hi', 'ar'].forEach(l => { if (LANG === l && !document.getElementById('xf-' + l)) { const k = document.createElement('link'); k.id = 'xf-' + l; k.rel = 'stylesheet'; k.href = l === 'hi' ? '../shared/fonts/gf-noto-sans-devanagari-wght-400-600.css?v=1' : '../shared/fonts/gf-noto-sans-arabic-wght-400-600.css?v=1'; document.head.appendChild(k); } });
  $$('[data-t]').forEach(e => e.textContent = T(e.dataset.t));
  document.title = T('doc.title');
  $('#bRules').setAttribute('aria-label', T('ui.rules')); $('#bOpt').setAttribute('aria-label', T('ui.settings')); $('#bHome').setAttribute('aria-label', T('ui.home'));
  $('#tLang').innerHTML = A.icon('globe') + esc(I.name(LANG));
}
function deskProps() {
  // a sharpened pencil, an eraser and two dice lying on the desk (static picture, drawn once)
  const pencil = `<svg class="prop pencil" viewBox="0 0 420 40" aria-hidden="true"><defs><linearGradient id="pw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2b866"/><stop offset=".45" stop-color="#c9963f"/><stop offset=".55" stop-color="#b78431"/><stop offset="1" stop-color="#8a5f22"/></linearGradient><linearGradient id="pm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e6df"/><stop offset=".5" stop-color="#a7a39b"/><stop offset="1" stop-color="#6e6a63"/></linearGradient><linearGradient id="pc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1dcb2"/><stop offset="1" stop-color="#c9a77a"/></linearGradient></defs>
    <path d="M60 8H352V32H60Z" fill="url(#pw)"/><path d="M60 19.5H352" stroke="#7a5420" stroke-opacity=".35"/><path d="M60 8L12 20L60 32Z" fill="url(#pc)"/><path d="M12 20L28 16L28 24Z" fill="#2f3136"/><path d="M352 6H382V34H352Z" fill="url(#pm)"/><path d="M360 6V34M368 6V34M376 6V34" stroke="#5f5b55" stroke-opacity=".5"/><path d="M382 7H404Q410 7 410 13V27Q410 33 404 33H382Z" fill="#d79a92"/><path d="M60 8Q50 12 46 11M60 32Q50 28 46 29" stroke="#a88456" stroke-opacity=".5" fill="none"/></svg>`;
  const eraser = `<svg class="prop eraser" viewBox="0 0 120 60" aria-hidden="true"><path d="M8 14L92 6L104 44L20 52Z" fill="#efe9e0"/><path d="M8 14L52 10L62 48L20 52Z" fill="#3f5f92" opacity=".85"/><path d="M20 52L104 44L106 50L22 58Z" fill="#c9c1b4"/><path d="M84 16L96 40" stroke="#c9bfb0" stroke-width="2"/></svg>`;
  const die = (x, y, r, pips) => `<div class="prop dz" style="left:${x};top:${y};transform:rotate(${r}deg)">${A.face(pips)}</div>`;
  const d = $('#desk'); d.insertAdjacentHTML('beforeend', pencil + eraser + die('6%', '72%', -14, 5) + die('9.5%', '79%', 22, 3));
}
function boot() {
  deskProps();
  document.body.dataset.skin = pref.skin;
  $('#lgMark').innerHTML = `<svg viewBox="0 0 24 24">${A.stroke('M5 19L17 5L19 7L7 21L4 21Z', { w: 1.8, seed: 3 })}${A.stroke('M15 7L17 9', { w: 1.4, seed: 4 })}</svg>`;
  $('#bRules').innerHTML = A.icon('book'); $('#bOpt').innerHTML = A.icon('gear'); $('#bHome').innerHTML = A.icon('home');
  // the header stays usable over any card (logo and home always work); rules and settings wait until the card is answered
  const cardOpen = () => { if ($('#modal').hidden) return false; SND.play('deny'); const m = $('#mbox'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); return true; };
  $('#bRules').onclick = () => { if (cardOpen()) return; SND.play('page'); openRules(0); };
  $('#bOpt').onclick = () => { if (cardOpen()) return; SND.play('ui'); openSettings(); };
  $('#bLogo').onclick = () => { if (document.body.dataset.screen === 'play') { saveRun(); } showTitle(); };
  $('#tLang').onclick = () => openLang();
  document.addEventListener('pointerdown', () => SND.unlock(), { once: false, passive: true });
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => { if (document.body.dataset.screen === 'play') { placeFoe(); drawMap(); placeCoach(); } });
  applyLang();
  showTitle();
  document.body.classList.add('ready');
}

/* ---------- title ---------- */
function coverArt() {
  return `<svg viewBox="0 0 190 150">${A.stroke('M20 120L60 120L60 80L100 80L100 40L150 40', { w: 2.4, seed: 11 })}${[[20, 120], [60, 80], [100, 40], [150, 40]].map(([x, y], k) => A.stroke(A.circ(x, y, 9), { seed: 20 + k, w: 1.6 })).join('')}<g transform="translate(138 18) scale(1.6)">${A.ICONS.crown.split(/(?=M)/).map((p, k) => A.stroke(p, { seed: 40 + k, w: 1.4, amp: .3 })).join('')}</g><g transform="translate(8 104) scale(1.3)">${A.ICONS.door.split(/(?=M)/).map((p, k) => A.stroke(p, { seed: 50 + k, w: 1.4, amp: .3 })).join('')}</g>${A.hatch('M70 100L90 100L90 120L70 120Z', { gap: 3 })}${A.stroke('M70 100L90 100L90 120L70 120Z', { seed: 61 })}</svg>`;
}
function showTitle() {
  stopCoach(); closeModal();
  document.body.dataset.screen = 'title'; $('#barMid').innerHTML = '';
  $('#coverArt').innerHTML = coverArt();
  const saved = loadRun(), m = $('#tMenu');
  const item = (id, ic, go, wide) => `<button class="mi${go ? ' go' : ''}${wide ? ' wide' : ''}" data-m="${id}" type="button">${A.icon(ic)}<span><b>${esc(T('m.' + id))}</b><small>${esc(T('m.' + id + '.d'))}</small></span></button>`;
  let h = '';
  if (saved) h += item('continue', 'play', true, true);
  if (!meta.tutorial) h += item('tutorial', 'hint', !saved, true);
  h += item('new', 'map', !!meta.tutorial && !saved) + item('daily', 'calendar') + item('chapters', 'book') + item('records', 'trophy');
  if (meta.tutorial) h += item('tutorial', 'hint');
  h += item('howto', 'info');
  m.innerHTML = h;
  m.querySelectorAll('.mi').forEach(b => b.onclick = () => { SND.play('page'); const id = b.dataset.m; if (id === 'continue') resume(saved); else if (id === 'tutorial') startTutorial(); else if (id === 'new') openSetup('quick'); else if (id === 'daily') openSetup('daily'); else if (id === 'chapters') openList('chapters'); else if (id === 'records') openList('records'); else if (id === 'howto') openRules(0); });
  applyLang();
}

/* ---------- setup ---------- */
let SU = null;
const unlocked = id => !id || meta.ach.includes(id);
function openSetup(kind, chapter) {
  const today = dateStr();
  SU = SU && SU.keep ? SU : { party: ['knight'], solo: true, diff: 1, custom: null, seed: rndSeed() };
  SU.kind = kind; SU.chapter = chapter || null; SU.tab = 'p';
  if (kind === 'daily') { SU.seed = E.dailySeed(today); SU.diff = 1; }
  document.body.dataset.screen = 'setup';
  $('#suTitle').textContent = kind === 'daily' ? T('m.daily') + ' — ' + today : kind === 'chapter' ? T('ch.' + chapter) : T('m.new');
  $('#suBack').innerHTML = A.icon('back'); $('#suBack').onclick = () => { SND.play('page'); kind === 'chapter' ? openList('chapters') : showTitle(); };
  $('#suCancel').textContent = T('ui.back'); $('#suCancel').onclick = $('#suBack').onclick;
  $('#suGo').innerHTML = A.icon('play') + esc(T('su.start')); $('#suGo').onclick = () => { SND.play('card'); startRun(); };
  renderSetup();
}
const rndSeed = () => 1 + Math.floor(Math.random() * 999999);
function dateStr(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function setupBosses() {
  if (SU.kind === 'chapter') return D.CHAPTERS.find(c => c.id === SU.chapter).bosses;
  const S0 = E.newRun({ seed: SU.seed, diff: SU.diff, party: ['knight'] }); return S0.bosses;
}
function bossCard(id, f) {
  const B = D.BOSSES[id];
  return `<div class="bc">${A.creature(B.art)}<div><span class="fl">${esc(T('ui.floorN', { n: f + 1 }))}</span><b>${esc(T('boss.' + id))}</b><small><span class="weak">${A.icon('star')}${esc(T('ui.weak'))}: ${esc(T('act.' + B.weak))}</span></small></div></div>`;
}
function classCard(c) {
  const C = D.CLASSES[c], lk = !unlocked(C.unlock), k = SU.party.indexOf(c);
  return `<button class="cc${k >= 0 ? ' on' : ''}${lk ? ' lock' : ''}" data-c="${c}" type="button" ${lk ? 'aria-disabled="true"' : ''}><span class="pt">${A.icon(CLS_ICON[c], { w: 1.5 })}</span><span><b>${esc(T('cls.' + c))}</b><small class="cd">${lk ? A.icon('lockc') + esc(T('ach.' + C.unlock + '.d')) : esc(T('clsd.' + c))}</small><small>${A.icon('heart')} ${C.hp + (SU.solo ? 5 : 0)} · ${C.skills.map(s => esc(T('act.' + s))).join(' · ')}</small></span>${k >= 0 && !SU.solo ? `<span class="ord">${k + 1}</span>` : ''}</button>`;
}
function renderSetup() {
  const b = $('#suBody'), daily = SU.kind === 'daily', ch = SU.kind === 'chapter';
  let h = '';
  // phones: the sheet is split into tabs (party · difficulty · bosses) so nothing needs a long scroll
  SU.tab = SU.tab || 'p';
  const tabs = [['p', 'su.party', 'party'], daily || ch ? null : ['d', 'su.diff', 'skull'], ['b', 'su.bosses', 'crown']].filter(Boolean);
  if (!tabs.some(t => t[0] === SU.tab)) SU.tab = 'p';
  b.dataset.tab = SU.tab;
  h += `<div class="sutabs seg" role="tablist">${tabs.map(t => `<button type="button" role="tab" data-tab="${t[0]}" class="${SU.tab === t[0] ? 'on' : ''}" aria-selected="${SU.tab === t[0]}">${A.icon(t[2])}<span>${esc(T(t[1]))}</span></button>`).join('')}</div>`;
  // party
  h += `<div class="sec" data-tab="p"><h3>${A.icon('party')}${esc(T('su.party'))}<small>${esc(T(SU.solo ? 'su.solo.d' : 'su.party.d'))}</small></h3>
    <div class="seg" id="suPm"><button class="${SU.solo ? 'on' : ''}" data-v="1" type="button">${esc(T('su.solo'))}</button><button class="${SU.solo ? '' : 'on'}" data-v="0" type="button">${esc(T('su.partyMode'))}</button></div>
    <div class="grid g3 ccg" style="margin-top:10px">${D.CLASS_ORDER.map(classCard).join('')}</div><div class="ccd">${SU.party.map(c => `<p class="note"><b>${esc(T('cls.' + c))}</b> — ${esc(T('clsd.' + c))}</p>`).join('')}</div><p class="note" id="suLock" hidden></p>${meta.tutorial && !meta.partyTip ? `<div class="sutip" id="suTip">${A.icon('hint')}<p>${esc(T('tu.party'))}</p><button class="btn sm" id="suTipOk" type="button">OK</button></div>` : ''}</div>`;
  if (!daily && !ch) {
    h += `<div class="sec" data-tab="d"><h3>${A.icon('skull')}${esc(T('su.diff'))}</h3><div class="grid g5">${D.DIFFS.map((d, i) => `<button class="dc${SU.diff === i && !SU.custom ? ' on' : ''}" data-d="${i}" type="button"><b>${esc(T('diff.' + d.id))}</b><span class="skulls">${Array.from({ length: i + 1 }, () => A.icon('skull')).join('')}</span><small>${esc(T('diffd.' + d.id))}</small></button>`).join('')}</div>`;
    h += `<p class="note"><button class="lnk" id="suCust" type="button">${A.icon('gear')}${esc(T('su.custom'))}</button></p>`;
    if (SU.custom) {
      const c = SU.custom, seg = (k, vals, lab) => `<div class="seg" data-k="${k}">${vals.map(v => `<button type="button" data-v="${v}" class="${String(c[k]) === String(v) ? 'on' : ''}">${esc(lab(v))}</button>`).join('')}</div>`;
      h += `<div class="custom"><span>${esc(T('su.map'))}</span>${seg('map', ['S', 'M', 'L'], v => T('map.' + v))}<span>${esc(T('su.deck'))}</span>${seg('deck', ['mild', 'normal', 'harsh', 'cruel'], v => T('deck.' + v))}<span>${esc(T('su.boss'))}</span>${seg('boss', [.8, 1, 1.25, 1.5], v => '×' + v)}<span>${esc(T('su.torch'))}</span>${seg('torch', [11, 13, 15, 17], v => String(v))}</div>`;
    }
    h += `</div>`;
    h += `<div class="sec" data-tab="d"><h3>${A.icon('dice')}${esc(T('su.seed'))}</h3><div class="seedrow"><input id="suSeed" inputmode="numeric" value="${SU.seed}" aria-label="seed"><button class="btn sm" id="suRnd" type="button">${A.icon('reroll')}${esc(T('su.random'))}</button></div></div>`;
  } else if (ch) {
    const C = D.CHAPTERS.find(c => c.id === SU.chapter);
    h += `<div class="sec" data-tab="b"><p class="note">${esc(T('chd.' + C.id))}</p><p class="note">${esc(T('diff.' + D.DIFFS[C.diff].id))} · ${C.twist.map(t => esc(T('twist.' + t))).join(' · ') || esc(T('twist.none'))}</p></div>`;
  } else {
    h += `<div class="sec" data-tab="b"><p class="note">${esc(T('su.daily.d'))}</p>${meta.daily[dateStr()] ? `<p class="note">${esc(T('su.daily.done', { n: meta.daily[dateStr()].g }))} ${esc(T('su.daily.practice'))}</p>` : ''}</div>`;
  }
  h += `<div class="sec" data-tab="b"><h3>${A.icon('crown')}${esc(T('su.bosses'))}<small>${esc(T('su.bosses.d'))}</small></h3><div class="bossrow">${setupBosses().map(bossCard).join('')}</div></div>`;
  b.innerHTML = h;
  const tk = $('#suTipOk'); if (tk) tk.onclick = () => { SND.play('page'); meta.partyTip = 1; saveMeta(); renderSetup(); };
  b.querySelectorAll('.sutabs button').forEach(x => x.onclick = () => { SND.play('page'); SU.tab = x.dataset.tab; renderSetup(); b.scrollTop = 0; });
  b.querySelectorAll('#suPm button').forEach(x => x.onclick = () => { SND.play('tick'); SU.solo = x.dataset.v === '1'; if (SU.solo) SU.party = SU.party.slice(0, 1); else if (SU.party.length < 2) { const o = D.CLASS_ORDER.find(c => !SU.party.includes(c) && unlocked(D.CLASSES[c].unlock)); SU.party.push(o); } renderSetup(); });
  b.querySelectorAll('.cc').forEach(x => x.onclick = () => {
    const c = x.dataset.c; if (!unlocked(D.CLASSES[c].unlock)) { SND.play('deny'); x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); const n = $('#suLock'); if (n) { n.hidden = false; n.textContent = T('cls.' + c) + ' — ' + T('ach.' + D.CLASSES[c].unlock + '.d'); } return; }
    SND.play('tick');
    if (SU.solo) SU.party = [c];
    else { const k = SU.party.indexOf(c); if (k >= 0) { if (SU.party.length > 2) SU.party.splice(k, 1); } else { if (SU.party.length >= 3) SU.party.pop(); SU.party.push(c); } }
    renderSetup();
  });
  b.querySelectorAll('.dc').forEach(x => x.onclick = () => { SND.play('tick'); SU.diff = +x.dataset.d; SU.custom = null; renderSetup(); });
  const cu = $('#suCust'); if (cu) cu.onclick = () => { const d = D.DIFFS[SU.diff]; SU.custom = SU.custom ? null : { map: d.map, deck: d.deck, boss: d.boss >= 1.4 ? 1.5 : d.boss >= 1.2 ? 1.25 : d.boss >= .95 ? 1 : .8, torch: d.torch <= 12 ? 11 : d.torch <= 14 ? 13 : d.torch <= 16 ? 15 : 17 }; renderSetup(); };
  b.querySelectorAll('.custom .seg button').forEach(x => x.onclick = () => { const k = x.parentNode.dataset.k; SU.custom[k] = k === 'map' || k === 'deck' ? x.dataset.v : +x.dataset.v; SND.play('tick'); renderSetup(); });
  const sd = $('#suSeed'); if (sd) sd.onchange = () => { SU.seed = Math.max(1, parseInt(sd.value, 10) || 1); renderSetup(); };
  const rn = $('#suRnd'); if (rn) rn.onclick = () => { SND.play('die'); SU.seed = rndSeed(); renderSetup(); };
}
function startRun() {
  const o = { party: SU.party.slice(), seed: SU.seed, unlocked: meta.ach.slice() };
  if (SU.kind === 'chapter') { o.chapter = SU.chapter; delete o.seed; }
  else if (SU.custom) { const base = D.DIFFS[SU.diff]; o.diff = Object.assign({}, base, { id: base.id, map: SU.custom.map, deck: SU.custom.deck, boss: SU.custom.boss, torch: SU.custom.torch, custom: 1 }); }
  else o.diff = SU.diff;
  if (SU.kind === 'daily') { o.mode = 'daily'; o.diff = 1; o.bossUnl = []; }
  S = E.newRun(o); S.mode = SU.kind === 'daily' ? 'daily' : S.mode; S.date = SU.kind === 'daily' ? dateStr() : null;
  meta.runs++; saveMeta(); enterPlay(true);
}
function resume(s) { S = s; S.fx = []; enterPlay(false); }

/* ---------- lists: chapters, records ---------- */
let LS = { tab: 'stats' };
function openList(kind) {
  document.body.dataset.screen = 'list'; LS.kind = kind;
  $('#lsBack').innerHTML = A.icon('back'); $('#lsBack').onclick = () => { SND.play('page'); showTitle(); };
  $('#lsTitle').textContent = T(kind === 'chapters' ? 'm.chapters' : 'm.records');
  const tabs = $('#lsTabs');
  if (kind === 'records') {
    tabs.hidden = false;
    tabs.innerHTML = ['stats', 'ach', 'bestiary', 'relics'].map(t => `<button type="button" data-t="${t}" class="${LS.tab === t ? 'on' : ''}">${esc(T('rc.' + t))}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b => b.onclick = () => { LS.tab = b.dataset.t; SND.play('tick'); openList('records'); });
  } else tabs.hidden = true;
  const B = $('#lsBody');
  if (kind === 'chapters') {
    B.innerHTML = `<p class="note">${esc(T('ch.lead'))}</p><div class="chg">${D.CHAPTERS.map((c, k) => { const open = k < 2 || meta.chapters[D.CHAPTERS[k - 1].id]; const r = meta.chapters[c.id]; return `<button class="chc" data-c="${c.id}" type="button" ${open ? '' : 'disabled'}><span class="no">${k + 1}</span><span><b>${esc(T('ch.' + c.id))}</b><small>${open ? esc(T('chd.' + c.id)) : A.icon('lockc') + esc(T('ch.locked'))}</small><span class="tw">${c.twist.map(t => `<span class="trait">${esc(T('twist.' + t))}</span>`).join('')}<span class="trait">${esc(T('diff.' + D.DIFFS[c.diff].id))}</span></span></span>${r ? `<span class="badge">${esc(r.rank)}</span>` : ''}</button>`; }).join('')}</div>`;
    B.querySelectorAll('.chc').forEach(b => b.onclick = () => { SND.play('page'); SU = SU || null; openSetup('chapter', b.dataset.c); });
    return;
  }
  if (LS.tab === 'stats') {
    B.innerHTML = `<div class="rec" style="margin-top:10px">${[['rc.runs', meta.runs], ['rc.wins', meta.wins], ['rc.kills', meta.kills], ['rc.bossK', meta.bosses], ['rc.gems', meta.gems]].map(([k, v]) => `<div><span>${esc(T(k))}</span><span class="big">${v}</span></div>`).join('')}</div>
      <div class="sec"><h3>${esc(T('rc.best'))}</h3><div class="rec">${D.DIFFS.map(d => `<div><b>${esc(T('diff.' + d.id))}</b><span class="big">${meta.best[d.id] || '—'}</span><small>${meta.bestWin[d.id] ? esc(T('rc.cleared')) : ''}</small></div>`).join('')}</div></div>
      <div class="sec"><h3>${esc(T('m.daily'))}</h3><p class="note">${Object.keys(meta.daily).sort().slice(-7).reverse().map(k => `${k}: ${meta.daily[k].g} (${meta.daily[k].w ? T('rc.cleared') : T('rc.fallen')})`).map(esc).join('<br>') || '—'}</p></div>`;
  } else if (LS.tab === 'ach') {
    B.innerHTML = `<div class="ach" style="margin-top:10px">${D.ACHIEVE.map(a => { const got = meta.ach.includes(a), rel = Object.keys(D.RELICS).find(r => D.RELICS[r].lock === a); return `<div class="${got ? '' : 'no'}">${A.icon(got ? 'trophy' : 'lockc')}<span><b>${esc(T('ach.' + a))}</b><small>${esc(T('ach.' + a + '.d'))}</small><small>${A.icon(rel ? RELIC_ICON[rel] : 'party')} ${esc(rel ? T('relic.' + rel) : T('cls.' + a))}</small></span></div>`; }).join('')}</div>`;
  } else if (LS.tab === 'bestiary') {
    const all = Object.keys(D.MONSTERS).concat(Object.keys(D.BOSSES));
    B.innerHTML = `<p class="note">${esc(T('rc.bestiary.d', { n: meta.seenMon.length, m: all.length }))}</p><div class="bes">${all.map(id => { const seen = meta.seenMon.includes(id), boss = !!D.BOSSES[id], M = boss ? D.BOSSES[id] : D.MONSTERS[id]; return `<div class="${seen ? '' : 'no'}">${A.creature(M.art)}<b>${seen ? esc(T((boss ? 'boss.' : 'mon.') + id)) : '？'}</b>${seen ? `<small>${A.icon('heart')}${M.hp} ${A.icon('sword')}${M.atk}</small>` : ''}</div>`; }).join('')}</div>`;
  } else {
    B.innerHTML = `<p class="note">${esc(T('rc.relics.d', { n: meta.seenRelic.length, m: Object.keys(D.RELICS).length }))}</p><div class="ach">${Object.keys(D.RELICS).map(r => { const seen = meta.seenRelic.includes(r), lk = D.RELICS[r].lock && !meta.ach.includes(D.RELICS[r].lock); return `<div class="${seen ? '' : 'no'}">${A.icon(lk ? 'lockc' : RELIC_ICON[r])}<span><b>${esc(T('relic.' + r))}</b><small>${esc(T('relicd.' + r))}</small>${lk ? `<small>${esc(T('ach.' + D.RELICS[r].lock + '.d'))}</small>` : ''}</span></div>`; }).join('')}</div>`;
  }
}

/* ---------- play ---------- */
function enterPlay(fresh) {
  document.body.dataset.screen = 'play'; sel = []; mode = null; pathSel = []; hintPlan = null;
  S.fx = []; busy = false; actHero = 0; placeFoe(); drawAll();
  if (fresh) { banner(T('ui.floorN', { n: S.floor + 1 }) + ' — ' + T('boss.' + S.bosses[S.floor])); SND.play('page'); }
  if (S.pending) showPending();
}
function placeFoe() { const fo = $('#foe'), want = $('#sideScroll'); if (fo.parentNode !== want) want.insertBefore(fo, $('#heroes')); }
function drawAll() { drawHead(); drawMap(); drawSide(); drawTray(); drawLog(); saveRun(); }
function openKit() {
  const wk = f => (S.bossOv && S.bossOv.weak) || D.BOSSES[S.bosses[f]].weak;
  const b = openModal(`<div class="mh"><h3>${esc(T('ui.kit'))}</h3></div><div class="mbd"><div class="bossrow">${S.bosses.slice(0, S.floors).map((id, f) => `<div class="bc">${A.creature(D.BOSSES[id].art)}<div><span class="fl">${esc(T('ui.floorN', { n: f + 1 }))}${f < S.floor ? ' ✓' : ''}</span><b>${esc(T('boss.' + id))}</b><small><span class="weak">${A.icon('star')}${esc(T('ui.weak'))}: ${esc(T('act.' + wk(f)))}</span></small><small>${esc(T('bossd.' + id))}</small></div></div>`).join('')}</div>
    <div class="sec"><h3>${A.icon('relic')}${esc(T('rc.relics'))}</h3>${S.relics.length ? `<div class="ach">${S.relics.map(r => `<div>${A.icon(RELIC_ICON[r])}<span><b>${esc(T('relic.' + r))}</b><small>${esc(T('relicd.' + r))}</small></span></div>`).join('')}</div>` : `<p class="note">${esc(T('ui.noRelic'))}</p>`}</div>
    <div class="sec"><h3>${A.icon('party')}${esc(T('su.party'))}</h3>${S.heroes.map(H => `<p class="note"><b>${esc(T('cls.' + H.cls))} ${esc(T('ui.lv', { n: H.lvl }))}</b> — XP ${H.xp}${D.XP_LV[H.lvl] ? ' / ' + D.XP_LV[H.lvl] : ''}${H.perks.map(p => ' · ' + esc(T('perk.' + p)) + '：' + esc(T('perkd.' + p))).join('')}</p>`).join('')}</div>
    </div><div class="mf"><button class="btn go" id="kitX" type="button">${esc(T('ui.close'))}</button></div>`, '', closeModal);
  b.querySelector('#kitX').onclick = closeModal;
}
function drawHead() {
  const d = S.tutorial ? T('m.tutorial') : S.chapter ? T('ch.' + S.chapter) : S.mode === 'daily' ? T('m.daily') : T('diff.' + S.diff.id) + (S.diff.custom ? '*' : '');
  $('#barMid').innerHTML = PC() ? `<span>${esc(d)}</span>` : '';
  $('#pgHead').innerHTML = `<span class="fl">${esc(T('ui.floorN', { n: S.floor + 1 }))}<small style="font-size:14px;color:var(--mute)"> / ${S.floors}</small></span><button class="chip" id="pgBoss" type="button" title="${esc(T('boss.' + S.bosses[S.floor]))}">${A.icon('crown')}<span class="nm">${esc(T('boss.' + S.bosses[S.floor]))}</span></button><span class="chip" style="margin-inline-start:auto">${esc(T('ui.round', { n: S.round }))}</span>`;
  $('#pgBoss').onclick = () => { SND.play('page'); openKit(); };
}

/* --- the map: graph paper, rooms pencilled as boxes, corridors as double lines, the trail drawn over them --- */
let CELL = 100, MAR = 30;
let geo = null;
function roomXY(n) { return [MAR + n.x * CELL + CELL / 2 + (n.jx - .5) * 12, MAR + n.y * CELL + CELL / 2 + (n.jy - .5) * 12]; }
function roomR(n) { return n.type === 'lair' ? 30 : n.type === 'start' ? 22 : 21 + n.sz * 5; }
function drawMap() {
  { const sw = $('#map').getBoundingClientRect().width || innerWidth, tight = sw < 460 && S.map.W >= 5; CELL = tight ? 80 : 100; MAR = tight ? 22 : 30; } // small screens: rooms closer together so each room is drawn bigger
  const m = S.map, svg = $('#map'), W = MAR * 2 + m.W * CELL, H = MAR * 2 + m.H * CELL;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  geo = { W, H };
  let h = '';
  const sd = S.seed + S.floor * 977;
  // corridors (only between rooms you can see one end of)
  const c0 = h.length;
  const seen = n => !m.fog || n.seen;
  for (let a = 0; a < m.nodes.length; a++) for (const b of m.adj[a]) {
    if (b < a) continue; const A1 = m.nodes[a], B1 = m.nodes[b]; if (!seen(A1) && !seen(B1)) continue;
    const [x1, y1] = roomXY(A1), [x2, y2] = roomXY(B1), k = a + '-' + b, cost = m.cost[k] || 1, portal = m.portals.includes(k);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, r1 = roomR(A1), r2 = roomR(B1);
    const sx = x1 + ux * r1, sy = y1 + uy * r1, ex = x2 - ux * r2, ey = y2 - uy * r2, nx = -uy * 4.5, ny = ux * 4.5;
    if (portal) { h += A.stroke(`M${sx} ${sy}L${ex} ${ey}`, { seed: sd + a * 7 + b, w: 1.4, op: .5 }) + `<g transform="translate(${(sx + ex) / 2 - 12} ${(sy + ey) / 2 - 12})">${A.ICONS.portal.split(/(?=M)/).map((p, i) => A.stroke(p, { seed: sd + i, w: 1.5, c: 'var(--magic)' })).join('')}</g>`; continue; }
    h += A.stroke(`M${sx + nx} ${sy + ny}L${ex + nx} ${ey + ny}`, { seed: sd + a * 13 + b, w: 1.3, op: .75 }) + A.stroke(`M${sx - nx} ${sy - ny}L${ex - nx} ${ey - ny}`, { seed: sd + a * 17 + b * 3, w: 1.3, op: .75 });
    if (cost > 1) { const mx = (sx + ex) / 2, my = (sy + ey) / 2; h += `<g transform="translate(${mx - 11} ${my - 11}) scale(.9)">${A.ICONS.wave.split(/(?=M)/).map((p, i) => A.stroke(p, { seed: sd + a + i, w: 1.5, c: 'var(--magic)' })).join('')}</g>`; }
  }
  h = h.slice(0, c0) + '<g filter="url(#pgrain)">' + h.slice(c0) + '</g>';
  // trail of the pencil (this floor)
  S.trail.forEach(([a, b], k) => { const [x1, y1] = roomXY(m.nodes[a]), [x2, y2] = roomXY(m.nodes[b]); h += `<g class="tr" data-k="${k}">` + A.stroke(`M${x1} ${y1}L${x2} ${y2}`, { seed: sd + 900 + k * 31, w: 3.2, amp: 1.6 }) + `</g>`; });
  // reachable rooms (move mode)
  const R = mode === 'move' ? reachNow() : null;
  // rooms
  m.nodes.forEach(n => {
    const [x, y] = roomXY(n), r = roomR(n), vis = seen(n), here = n.i === S.pos;
    const d = n.type === 'lair' ? `M${x - r} ${y - r * .8}L${x + r} ${y - r * .8}L${x + r} ${y + r * .8}L${x - r} ${y + r * .8}Z` : `M${x - r} ${y - r}L${x + r} ${y - r}L${x + r} ${y + r}L${x - r} ${y + r}Z`;
    const can = R && R[n.i];
    h += `<g class="room${can ? ' can' : ''}" data-i="${n.i}"${can ? '' : ' filter="url(#pgrain)"'}>`;
    if (can) h += `<rect class="reach" x="${x - r - 6}" y="${y - r - 6}" width="${2 * r + 12}" height="${2 * r + 12}" rx="10"/><rect class="reach2" x="${x - r - 6}" y="${y - r - 6}" width="${2 * r + 12}" height="${2 * r + 12}" rx="10"/>`;
    if (!vis) { h += `<g class="fogr">${A.stroke(d, { seed: sd + n.i * 5, w: 1, op: .5 })}</g>`; h += `<rect x="${x - r - 8}" y="${y - r - 8}" width="${2 * r + 16}" height="${2 * r + 16}" fill="transparent"/></g>`; return; }
    if (n.type === 'lair') h += A.hatch(d, { gap: 5, op: .22, seed: sd + 3 });
    h += A.stroke(d, { seed: sd + n.i * 5, w: n.type === 'lair' ? 2.4 : 1.7 });
    if (n.type === 'lair') h += A.stroke(`M${x - r - 4} ${y - r * .8 - 4}L${x + r + 4} ${y - r * .8 - 4}L${x + r + 4} ${y + r * .8 + 4}L${x - r - 4} ${y + r * .8 + 4}Z`, { seed: sd + 77, w: 1.1, op: .6 });
    let ic = ROOM_ICON[n.type];
    if (n.mon) ic = n.mon.boss ? 'crown' : 'fang';
    if (n.type === 'shop') ic = 'shop';
    if (ic && !(n.done && !n.mon && n.type !== 'shop' && n.type !== 'start')) {
      const s = n.type === 'lair' ? 1.5 : 1.15, col = n.type === 'mon' || n.type === 'elite' || n.mon ? 'var(--blood)' : n.type === 'gem' ? 'var(--magic)' : n.type === 'loot' || n.type === 'chest' || n.type === 'shop' ? 'var(--gold)' : n.type === 'shrine' ? 'var(--heal)' : null;
      // colour only as a pale coloured-pencil wash hatched inside the box; the icon itself stays graphite
      if (col) { const ir = r - 3, dd = `M${x - ir} ${y - ir}L${x + ir} ${y - ir}L${x + ir} ${y + ir}L${x - ir} ${y + ir}Z`; h += A.hatch(n.type === 'lair' ? d : dd, { gap: 3.2, ang: 52 + (n.i % 3) * 9, op: .34, w: 1.4, c: col, seed: sd + n.i * 3 }); }
      h += `<g transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})">${A.ICONS[ic].split(/(?=M)/).map((p, i) => A.stroke(p, { seed: sd + n.i * 11 + i, w: 1.7, amp: .35 })).join('')}</g>`;
      if (n.mon && !n.mon.boss && n.mon.hp < n.mon.max) h += `<text class="lbl" x="${x}" y="${y + r + 16}" text-anchor="middle">${n.mon.hp}/${n.mon.max}</text>`;
    } else if (n.done && n.type !== 'empty' && n.type !== 'start') {
      const ic2 = ROOM_ICON[n.type]; if (ic2) h += `<g class="donex" transform="translate(${x - 10} ${y - 10}) scale(.84)">${A.ICONS[ic2].split(/(?=M)/).map((p, i) => A.stroke(p, { seed: sd + n.i * 11 + i, w: 1.4, amp: .35, op: .45 })).join('')}</g>` + A.stroke(`M${x - r + 6} ${y + r - 6}L${x + r - 6} ${y - r + 6}`, { seed: sd + n.i, w: 1.8, op: .7 });
    }
    if (n.type === 'elite' && !n.done && !n.mon) h += `<text class="lbl" x="${x + r - 2}" y="${y - r + 14}" text-anchor="end" style="fill:var(--blood);font-weight:600">+</text>`;
    h += `<rect x="${x - r - 8}" y="${y - r - 8}" width="${2 * r + 16}" height="${2 * r + 16}" fill="transparent"/></g>`;
  });
  // planned path (move mode)
  if (mode === 'move' && pathSel.length) { let pts = [roomXY(m.nodes[S.pos])].concat(pathSel.map(i => roomXY(m.nodes[i]))); h += `<path class="ghost" d="M${pts.map(p => p.join(' ')).join('L')}"/>`; }
  // the party token
  const [tx, ty] = roomXY(m.nodes[S.pos]);
  h += `<g class="tok" id="tok" style="transform:translate(${tx}px,${ty}px)"><circle r="17" fill="var(--paper)" opacity=".9"/>${A.stroke(A.circ(0, 0, 16), { seed: 7, w: 2.2 })}<g transform="translate(-11 -12) scale(.92)">${A.ICONS.pawn.split(/(?=M)/).map((p, i) => A.stroke(p, { seed: 8 + i, w: 2, amp: .25 })).join('')}</g></g>`;
  svg.innerHTML = h;
  svg.querySelectorAll('.room').forEach(g => g.onclick = () => onRoom(+g.dataset.i));
  if (tut) requestAnimationFrame(placeCoach);
}
function reachNow() { if (!moveAct) return {}; return E.reach(S, moveSteps()); }
function moveSteps() { const v = S.dice[moveAct.idx[0]]; return moveAct.a === 'track' ? E.rawPower(S, 'track', moveAct.h, [v]) + (S.relics.includes('chalk') ? 1 : 0) + (S.relics.includes('compass') ? 1 : 0) : E.moveSteps(S, 'move', null, v); }
function pathCost(p) { let c = 0, at = S.pos; for (const b of p) { c += E.ecost(S, at, b); at = b; } return c; }
function onRoom(i) {
  if (busy) return;
  if (mode !== 'move') { roomTip(i); return; }
  if (tut && !tutAllow('room', i)) return;
  const R = reachNow(), steps = moveSteps();
  const last = pathSel.length ? pathSel[pathSel.length - 1] : S.pos;
  if (pathSel.length && i === last) { goPath(); return; }
  const k = pathSel.indexOf(i);
  if (k >= 0) pathSel = pathSel.slice(0, k + 1);
  else if (S.map.adj[last].includes(i) && (last === S.pos || !E.stops(S, last)) && pathCost(pathSel.concat([i])) <= steps) pathSel = pathSel.concat([i]);
  else if (R[i]) pathSel = R[i].slice();
  else { SND.play('deny'); say(T('msg.far')); return; }
  SND.play('tick'); drawMap(); showPathBar(); if (tut) requestAnimationFrame(placeCoach);
  if (touch() === false && R[i] && pathSel[pathSel.length - 1] === i && tut) {}
}
function showPathBar() {
  const pb = $('#pathBar'); pb.hidden = mode !== 'move'; $('#paper').classList.toggle('moving', mode === 'move');
  if (mode !== 'move') return;
  const steps = moveSteps(), c = pathCost(pathSel);
  $('#pathTxt').textContent = pathSel.length ? T('ui.steps', { n: c, m: steps }) : T(touch() ? 'msg.pickRoom.tap' : 'msg.pickRoom.click', { n: steps });
  $('#pathNo').textContent = T('ui.cancel'); $('#pathNo').onclick = () => { SND.play('ui'); cancelMode(); };
  $('#pathGo').innerHTML = A.icon('boot') + esc(T('ui.go')); $('#pathGo').disabled = !pathSel.length; $('#pathGo').onclick = goPath;
}
function cancelMode() { mode = null; moveAct = null; pathSel = []; $('#pathBar').hidden = true; $('#paper').classList.remove('moving'); drawMap(); drawTray(); }
async function goPath() {
  if (!pathSel.length || busy) return;
  if (tut && !tutAllow('go')) return;
  const a = moveAct, p = pathSel.slice(); mode = null; moveAct = null; pathSel = []; $('#pathBar').hidden = true; $('#paper').classList.remove('moving');
  await doAct(a.a, a.h, a.idx, { path: p });
}
function roomTip(i) {
  const n = S.map.nodes[i]; if (S.map.fog && !n.seen) return;
  let t = T('room.' + (n.mon ? (n.mon.boss ? 'lair' : 'mon') : n.type));
  if (n.mon) t += ' — ' + nmMon(n.mon) + ` (${n.mon.hp}/${n.mon.max})`;
  if (n.done && !n.mon && n.type !== 'shop') t += ' ' + T('room.done');
  say(t);
}

/* --- side: status, foe, heroes, kit --- */
function boxes(n, filled, o) {
  o = o || {}; let h = '';
  for (let k = 0; k < n; k++) { const f = filled(k); h += `<i class="bx${f === 'x' ? ' x' : ''}${f === 'f' ? ' f' : ''}${f === 'dk' ? ' dk' : ''}${o.omen && o.omen(k) ? ' omen' : ''}">${f === 'slash' || f === 'x' ? `<svg viewBox="0 0 16 16">${A.stroke(A.slash((o.seed || 1) + k * 7, 16, 16), { w: 1.6, seed: k + (o.seed || 1), c: o.c })}</svg>` : ''}</i>`; }
  return h;
}
function drawSide() {
  // status
  const st = $('#stat'), step = D.DIFFS[0] && (S.diff.omen + (S.relics.includes('hourglass') ? 1 : 0));
  const dmax = Math.max(S.omenNext + step, 12), tor = S.torchMax;
  st.innerHTML = `<div class="trk" data-tip="torch"><span>${A.icon('torch')}${esc(T('ui.torch'))}</span><span class="boxes">${boxes(Math.max(tor, S.torch), k => k < S.torch ? '' : 'slash', { seed: 31 })}</span></div>
    <div class="trk" data-tip="dread"><span>${A.icon('blot')}${esc(T('ui.dread'))}</span><span class="boxes">${boxes(Math.min(dmax, 24), k => k < S.dread ? 'dk' : '', { omen: k => (k + 1) % step === 0 })}</span></div>
    <span class="res" data-tip="gold">${A.icon('coin')}<b>${S.gold}</b></span><span class="res" data-tip="gem">${A.icon('gem')}<b>${S.gems}</b></span>
    <span class="res tap${mode === 'potion' ? ' armed' : ''}" id="rPot" data-tip="potion">${A.icon('potion')}<b>${S.potions}</b></span><span class="res tap${mode === 'reroll' ? ' armed' : ''}" id="rLuck" data-tip="luck">${A.icon('clover')}<b>${S.luck}</b></span>
    <span class="res ph" data-tip="torch">${A.icon('torch')}<b>${S.torch}</b></span><span class="res ph" data-tip="dread">${A.icon('blot')}<b>${S.dread}</b><small>/${S.omenNext}</small></span>
    ${S.weapon ? `<span class="res" data-tip="weapon">${A.icon('sword')}<b>+${S.weapon}</b></span>` : ''}${S.armor ? `<span class="res" data-tip="armor">${A.icon('armor')}<b>${S.armor}</b></span>` : ''}${S.keys ? `<span class="res" data-tip="key">${A.icon('key')}<b>${S.keys}</b></span>` : ''}`;
  $('#rPot').onclick = () => clickPotion(); $('#rLuck').onclick = () => clickLuck();
  // foe
  const fo = $('#foe');
  if (S.combat) {
    const M = S.combat.m; fo.hidden = false; fo.className = 'foe' + (M.boss ? ' boss' : ''); document.body.classList.add('fight');
    const traits = TRAITS.filter(([k]) => M[k]).map(([k, ic]) => `<span class="trait" data-tr="${k}">${A.icon(ic)}${esc(T('trait.' + k, { n: M[k] }))}</span>`).join('');
    const boxesRow = M.max <= 30 ? `<div class="row hpbx"><span class="boxes hp">${boxes(M.max, k => k < M.max - M.hp ? 'slash' : '', { seed: 5, c: 'var(--blood)' })}</span></div>` : '';
    const atk = M.atk + S.monatk + (M.summons || 0) + (M.brute && M.hp < M.max / 2 ? 2 : 0);
    fo.innerHTML = `<div class="art">${A.creature(artOf(M))}</div><div class="nm">${esc(nmMon(M))}<small>${M.boss ? 'BOSS' : 'T' + Math.min(3, M.tier) + (M.tier > 3 ? '+' : '')}</small></div><div class="row"><span class="atk">${A.icon('sword')}${atk}</span><span class="hpbig${M.max <= 30 ? ' ph' : ''}">${A.icon('heart')} ${M.hp}/${M.max}</span>${M.boss ? `<span class="weak">${A.icon('star')}${esc(T('ui.weak'))}: ${esc(T('act.' + M.weak))}</span>` : ''}</div>${boxesRow}<div class="row trs">${traits}${forecastHTML()}</div>`;
    fo.querySelectorAll('.trait').forEach(t => t.onclick = () => say(T('traitd.' + t.dataset.tr, { n: M[t.dataset.tr] })));
  } else { fo.hidden = true; document.body.classList.remove('fight'); }
  // heroes
  $('#heroes').innerHTML = S.heroes.map((H, i) => {
    const nx = D.XP_LV[H.lvl] || D.XP_LV[D.XP_LV.length - 1], pv = D.XP_LV[H.lvl - 1] || 0, span = Math.max(1, nx - pv), got = Math.min(span, H.xp - pv);
    const hpb = H.max <= 26 ? `<span class="boxes hp">${boxes(H.max, k => k >= H.hp ? 'x' : '', { seed: 40 + i * 50, c: 'var(--faint)' })}</span>` : `<span class="boxes hp">${boxes(26, k => k >= Math.round(H.hp / H.max * 26) ? 'x' : '', { seed: 40 + i * 50, c: 'var(--faint)' })}</span>`;
    return `<div class="hero${H.dead ? ' dead' : ''}" data-h="${i}"><span class="pt">${A.icon(CLS_ICON[H.cls], { w: 1.5 })}</span><div class="hn">${esc(T('cls.' + H.cls))}<small>${esc(T('ui.lv', { n: H.lvl }))}</small>${H.poison ? `<span class="poison">${A.icon('poison')}${esc(T('ui.poison'))}</span>` : ''}${S.solo ? '' : `<small class="ix">#${i + 1}</small>`}</div><div class="hpline">${hpb}<span class="hpbar"><i style="width:${Math.round(100 * H.hp / H.max)}%"></i></span><span class="num">${H.hp}/${H.max}</span></div><div class="hpline"><span class="boxes xp">${boxes(Math.min(span, 15), k => k < Math.round(got / span * Math.min(span, 15)) ? 'f' : '')}</span>${H.perks.map(p => `<span class="perkb" data-p="${p}">${esc(T('perk.' + p))}</span>`).join('')}</div></div>`;
  }).join('');
  $('#heroes').classList.toggle('party', !S.solo);
  $('#heroes').querySelectorAll('.hero').forEach(el => { const h = +el.dataset.h; el.classList.toggle('act-on', !S.solo && S.phase === 'act' && h === actHero); el.classList.toggle('acted', !S.solo && S.phase === 'act' && !!S.acted[h]); el.onclick = () => { if (mode === 'potion') { if (!S.heroes[h].dead) usePotion(h); return; } if (!S.solo && S.phase === 'act' && !S.heroes[h].dead) { actHero = h; SND.play('tick'); drawSide(); drawActs(); } }; });
  $('#heroes').querySelectorAll('.perkb').forEach(el => el.onclick = e => { e.stopPropagation(); say(T('perk.' + el.dataset.p) + ': ' + T('perkd.' + el.dataset.p)); });
  // kit: relics + the three bosses
  $('#kit').innerHTML = S.bosses.slice(0, S.floors).map((b, f) => `<span class="bsm${f === S.floor ? ' cur' : ''}${f < S.floor ? ' done' : ''}" data-b="${b}">${A.creature(D.BOSSES[b].art)}${esc(T('ui.floorN', { n: f + 1 }))} ${A.icon('star')}${esc(T('act.' + ((S.bossOv && S.bossOv.weak) || D.BOSSES[b].weak)))}</span>`).join('') + S.relics.map(r => `<span class="rl" data-r="${r}" title="${esc(T('relic.' + r))}">${A.icon(RELIC_ICON[r])}</span>`).join('');
  $('#kit').querySelectorAll('.rl').forEach(el => el.onclick = () => say(T('relic.' + el.dataset.r) + ': ' + T('relicd.' + el.dataset.r)));
  $('#kit').querySelectorAll('.bsm').forEach(el => el.onclick = () => say(T('boss.' + el.dataset.b) + ' — ' + T('bossd.' + el.dataset.b)));
  bindTips(st);
}
function forecast() {
  if (!S.combat || S.phase !== 'act') return null;
  const M = S.combat.m; let atk = M.atk + S.monatk + (M.brute && M.hp < M.max / 2 ? 2 : 0) + (M.summons || 0);
  if (S.fullBlock) return { atk, dmg: 0 };
  const T0 = E.front(S); let d = atk - S.block - S.armor; if (T0 && T0.cls === 'rogue' && T0.perks.includes('evasion')) d -= 2; if (!S.combat.firstBlocked && S.relics.includes('wardstone')) d = 0;
  return { atk, dmg: Math.max(0, d) };
}
function forecastHTML() { const f = forecast(); if (!f) return ''; return `<span class="fc">${A.icon('sword')}${esc(T('ui.next'))} <b>${f.dmg}</b>${S.block || S.armor || S.fullBlock ? `<span>(${esc(T('ui.blockN', { n: S.fullBlock ? '∞' : S.block + S.armor }))})</span>` : ''}</span>`; }

/* --- the tray: dice, actions, roll / end --- */
function cubeHTML(v) {
  const faces = [[1, ''], [6, 'rotateY(180deg)'], [3, 'rotateY(90deg)'], [4, 'rotateY(-90deg)'], [5, 'rotateX(90deg)'], [2, 'rotateX(-90deg)']];
  return `<div class="cube" style="transform:${ORI[v]}">${faces.map(([f, tr]) => `<div class="fc6" style="transform:${tr} translateZ(calc(var(--ds) / 2))">${A.face(f)}</div>`).join('')}</div>`;
}
const ORI = { 1: 'rotateX(0deg) rotateY(0deg)', 6: 'rotateX(0deg) rotateY(180deg)', 3: 'rotateX(0deg) rotateY(-90deg)', 4: 'rotateX(0deg) rotateY(90deg)', 5: 'rotateX(-90deg) rotateY(0deg)', 2: 'rotateX(90deg) rotateY(0deg)' };
function drawTray(rolling) {
  const dz = $('#dice');
  if (S.phase === 'act' && S.dice.length) {
    { const w = dz.clientWidth || innerWidth - 30, n = S.dice.length, base = PC() ? 56 : innerHeight < 520 ? 42 : 48; dz.style.setProperty('--ds', Math.max(34, Math.min(base, Math.floor((w - 8) / n) - 8)) + 'px'); dz.style.gap = n > 5 ? '6px' : ''; }
    if (rolling || dz.children.length !== S.dice.length || dz.querySelector('.die-empty')) dz.innerHTML = S.dice.map((v, i) => `<div class="die" data-i="${i}" role="button" aria-label="${v}" tabindex="0">${cubeHTML(v)}</div>`).join('');
    dz.querySelectorAll('.die').forEach(el => {
      const i = +el.dataset.i; el.classList.toggle('used', !!S.used[i]); el.classList.toggle('sel', sel.includes(i));
      el.setAttribute('aria-label', String(S.dice[i]));
      const cb = el.querySelector('.cube'); if (!rolling && el.dataset.v !== String(S.dice[i])) { cb.style.transform = ORI[S.dice[i]]; el.dataset.v = S.dice[i]; }
      el.onclick = () => onDie(i);
    });
  } else dz.innerHTML = `<div class="die-empty">${esc(S.over ? '' : T('msg.tray'))}</div>`;
  drawActs(); drawFoot();
}
function heroesActing() { return S.heroes.map((h, i) => i).filter(i => !S.heroes[i].dead); }
let actHero = 0;
function actList() {
  const list = [];
  if (S.solo) E.heroActs(S, 0).forEach(a => list.push({ a, h: 0 }));
  else { if (!S.heroes[actHero] || S.heroes[actHero].dead) actHero = heroesActing()[0] || 0; E.heroActs(S, actHero).forEach(a => list.push({ a, h: actHero })); }
  if (!(S.combat && !PC())) list.push({ a: 'move', h: null });
  return list;
}
function heroTabs() {
  if (S.solo || S.phase !== 'act') return '';
  return `<div class="htabs">${S.heroes.map((H, i) => `<button type="button" class="${i === actHero ? 'on' : ''}${S.acted[i] ? ' done' : ''}" data-h="${i}" ${H.dead ? 'disabled' : ''}>${A.icon(CLS_ICON[H.cls])}<span>${esc(T('cls.' + H.cls))}</span>${S.acted[i] ? A.icon('check') : ''}</button>`).join('')}</div>`;
}
function bestOption(a, h) {
  const opts = E.diceOptions(S, a, h); if (!opts.length) return null;
  const score = idx => { const vals = idx.map(i => S.dice[i]); if (D.ACTIONS[a].kind === 'dmg' && S.combat) return E.hitDamage(S, a, h, vals); if (a === 'move' || a === 'track') return -Math.abs(vals[0] - 4) + (vals[0] === 1 ? 3 : 0); if (a === 'guard') return vals[0]; if (a === 'mend') return vals[0]; return -vals.reduce((x, y) => x + y, 0); };
  return opts.slice().sort((x, y) => score(y) - score(x))[0];
}
function preview(a, h, idx) {
  const vals = idx.map(i => S.dice[i]), K = D.ACTIONS[a].kind;
  if (K === 'dmg' && S.combat) return E.hitDamage(S, a, h, vals);
  if (a === 'strike' && !S.combat) return '';
  if (a === 'guard') return '+' + E.rawPower(S, a, h, vals);
  if (a === 'bulwark') return '∞';
  if (a === 'mend') return '+' + E.rawPower(S, a, h, vals);
  if (a === 'move') return E.moveSteps(S, 'move', null, vals[0]);
  if (a === 'track') return E.rawPower(S, a, h, vals);
  return '';
}
function drawActs() {
  const box = $('#acts'); if (S.phase !== 'act' || S.over) { box.innerHTML = ''; return; }
  const list = actList(), selVals = sel.map(i => S.dice[i]);
  box.innerHTML = heroTabs() + list.map(({ a, h }, k) => {
    const can = E.canUse(S, a, h);
    let ok = false, pv = '';
    if (can) {
      if (sel.length) { ok = E.fits(E.needFor(S, a, h), selVals); if (ok) pv = preview(a, h, sel); }
      else { const o = bestOption(a, h); ok = !!o; if (o) pv = preview(a, h, o); }
    }
    const wk = S.combat && S.combat.m.weak === a;
    const who = '';
    const vis = can || (D.ACTIONS[a].kind !== 'dmg' && a !== 'guard' && a !== 'bulwark') || S.combat;
    if (!vis) return '';
    return `<button class="act${ok && sel.length ? ' ok' : ''}${wk ? ' wk' : ''}" data-k="${k}" type="button" ${ok ? '' : 'disabled'}>${A.icon(ACT_ICON[a])}<b>${who}${esc(T('act.' + a))}</b><span class="pv">${pv}</span><small>${esc(needText(a, h))}</small></button>`;
  }).join('');
  box.querySelectorAll('.htabs button').forEach(b => b.onclick = () => { actHero = +b.dataset.h; SND.play('tick'); drawActs(); drawSide(); });
  box.querySelectorAll('.act').forEach(b => { const { a, h } = list[+b.dataset.k]; b.onclick = () => onAct(a, h); b.onmouseenter = () => showTip(b, `<b>${esc(T('act.' + a))}</b><br>${esc(T('actd.' + a))}`); b.onmouseleave = hideTip; });
}
function drawFoot() {
  const f = $('#trayFoot');
  if (S.over) { f.innerHTML = `<button class="btn go" id="tfRes" type="button">${esc(T('ui.results'))}</button>`; $('#tfRes').onclick = () => showResults(); return; }
  if (S.phase === 'roll') {
    f.innerHTML = `<button class="btn go" id="tfRoll" type="button">${A.icon('dice')}${esc(T('ui.roll'))}</button>`;
    $('#tfRoll').onclick = onRoll; return;
  }
  const left = S.solo ? 3 - S.acts : heroesActing().filter(h => !S.acted[h]).length + (S.moved ? 0 : 1), ones = S.dice.filter((v, i) => v === 1 && !S.used[i]).length;
  const fc = forecast();
  const fleeBtn = S.combat && !PC() ? `<button class="btn ic2" id="tfMove" type="button" aria-label="${esc(T('act.move'))}" ${E.canUse(S, 'move', null) && bestOption('move', null) ? '' : 'disabled'}>${A.icon('boot')}</button>` : '';
  f.innerHTML = `<button class="btn ic2" id="tfHint" type="button" aria-label="${esc(T('ui.hint'))}" ${S.hintsLeft === 0 && !tut ? 'disabled' : ''}>${A.icon('hint')}<small>${S.hintsLeft == null ? 3 : S.hintsLeft}</small></button>${fleeBtn}<button class="btn go" id="tfEnd" type="button"><span>${esc(T('ui.end'))}</span><small>${esc(T('ui.left', { n: left }))}</small></button>`;
  $('#tfEnd').onclick = onEnd; $('#tfHint').onclick = onHint; if ($('#tfMove')) $('#tfMove').onclick = () => onAct('move', null);
  let fx = '';
  if (ones) fx += `${A.icon('blot')} ${esc(T('ui.blots', { n: ones }))}　`;
  if (fc) fx += `${A.icon('sword')} ${esc(T('ui.next'))} <b>${fc.dmg}</b>`;
  if (!S.combat && S.torch === 0) fx += ' ' + esc(T('ui.darkWarn'));
  const fcEl = document.createElement('div'); fcEl.className = 'fcst'; fcEl.innerHTML = fx; f.appendChild(fcEl);
  f.style.flexWrap = 'wrap'; fcEl.style.flexBasis = '100%';
}

/* --- input --- */
function onDie(i) {
  if (busy || S.phase !== 'act' || S.used[i]) return;
  if (tut && !tutAllow('die', i)) return;
  if (mode === 'move') cancelMode();
  const k = sel.indexOf(i); if (k >= 0) sel.splice(k, 1); else sel.push(i);
  SND.play('pick'); hintPlan = null;
  if (mode === 'reroll') { drawTray(); say(T('msg.rerollPick', { n: sel.length })); drawFoot2(); return; }
  drawTray();
}
function drawFoot2() { // reroll mode footer
  const f = $('#trayFoot');
  f.innerHTML = `<button class="btn" id="rrNo" type="button">${esc(T('ui.cancel'))}</button><button class="btn go" id="rrGo" type="button" ${sel.length ? '' : 'disabled'}>${A.icon('reroll')}${esc(T('ui.rerollN', { n: sel.length }))}</button>`;
  $('#rrNo').onclick = () => { mode = null; sel = []; drawSide(); drawTray(); say(''); };
  $('#rrGo').onclick = async () => { if (!sel.length) return; const idx = sel.slice(); mode = null; sel = []; E.reroll(S, idx); await runFx(); drawAll(); };
}
async function onAct(a, h) {
  if (busy || S.phase !== 'act') return;
  if (mode === 'reroll') return;
  if (tut && !tutAllow('act', a)) return;
  let idx = sel.length ? sel.slice() : bestOption(a, h);
  if (!idx || !E.fits(E.needFor(S, a, h), idx.map(i => S.dice[i]))) { SND.play('deny'); say(T('msg.nofit', { a: T('act.' + a), r: needText(a, h) })); return; }
  sel = [];
  if ((a === 'move' || a === 'track') && !S.combat) {
    mode = 'move'; moveAct = { a, h, idx }; pathSel = [];
    $$('#dice .die').forEach(el => el.classList.toggle('sel', idx.includes(+el.dataset.i)));
    drawMap(); showPathBar(); say(T(touch() ? 'msg.pickRoom.tap' : 'msg.pickRoom.click', { n: moveSteps() })); SND.play('tick'); tutEvent('moveMode');
    return;
  }
  if ((a === 'move') && S.combat) { if (!(await confirmBox(T('ui.flee'), T('ui.flee.d')))) return; }
  let target;
  if (a === 'mend' && !S.solo && !S.heroes[h].perks.includes('sanctuary')) target = await pickHero(T('ui.mendWho'));
  if (target === null) return;
  await doAct(a, h, idx, { target });
}
async function doAct(a, h, idx, extra) {
  busy = true;
  const r = E.act(S, a, h, idx, extra);
  if (!r.ok) { busy = false; SND.play('deny'); say(T('msg.cannot')); drawAll(); return; }
  hintPlan = null;
  if (!S.solo && h != null && S.acted[h]) { const nx = heroesActing().find(i => !S.acted[i]); if (nx != null) actHero = nx; }
  await runFx();
  busy = false; drawAll();
  tutEvent('act:' + a);
  if (S.pending) showPending(); else if (S.over) showResults();
}
async function onRoll() {
  if (busy || S.phase !== 'roll') return;
  if (tut && !tutAllow('roll')) return;
  busy = true; sel = [];
  E.roll(S); S.fx = S.fx.filter(e => e.t !== 'roll'); actHero = heroesActing()[0] || 0;
  drawSide(); drawTray(true);
  SND.play('dice', { n: S.dice.length });
  const dz = $$('#dice .die');
  dz.forEach((el, k) => {
    const cb = el.querySelector('.cube'), v = S.dice[k], tx = (Math.random() - .5) * 120;
    el.style.setProperty('--rx', tx + 'px'); el.classList.remove('roll'); void el.offsetWidth; el.classList.add('roll');
    const spins = `rotateX(${(2 + k % 2) * 360}deg) rotateY(${(2 + (k + 1) % 2) * 360}deg) rotateZ(${(Math.random() - .5) * 40}deg)`;
    cb.style.transition = 'none'; cb.style.transform = `rotateX(${Math.random() * 360}deg) rotateY(${Math.random() * 360}deg)`; void cb.offsetWidth;
    cb.style.transition = ''; cb.style.transform = spins + ' ' + ORI[v]; el.dataset.v = v;
  });
  await wait(680);
  dz.forEach(el => el.classList.remove('roll'));
  const ones = S.dice.filter(v => v === 1).length;
  if (ones) { SND.play('blot', { delay: 0 }); }
  busy = false; drawAll();
  say(S.combat ? T('msg.fightAct') : T(S.solo ? 'msg.act' : 'msg.actP'));
  tutEvent('roll');
}
async function onEnd() {
  if (busy || S.phase !== 'act') return;
  if (tut && !tutAllow('end')) return;
  const left = S.solo ? 3 - S.acts : 1, ones = S.dice.filter((v, i) => v === 1 && !S.used[i]).length;
  busy = true; sel = []; mode = null;
  E.endRound(S); await runFx(); busy = false; drawAll();
  tutEvent('end');
  if (S.pending) showPending(); else if (S.over) showResults();
}
function onHint() {
  if (busy || S.phase !== 'act') return;
  if (!tut) { if (S.hintsLeft == null) S.hintsLeft = 3; if (S.hintsLeft <= 0) { SND.play('deny'); say(T('hint.none')); return; } S.hintsLeft--; S.hintsUsed = (S.hintsUsed || 0) + 1; drawFoot(); }
  const d = AI.decide(E.clone(Object.assign({}, S, { fx: [] })), 'smart');
  if (!d) return;
  SND.play('ui');
  if (d.type === 'end') { say(T('hint.end')); $('#tfEnd').classList.add('pick'); return; }
  if (d.type === 'potion') { say(T('hint.potion')); return; }
  if (d.type === 'reroll') { say(T('hint.reroll')); sel = []; $$('#dice .die').forEach(el => { if (d.idx.includes(+el.dataset.i)) el.classList.add('pick'); }); setTimeout(() => $$('#dice .die').forEach(el => el.classList.remove('pick')), 1100); return; }
  if (d.type === 'act') {
    if (!S.solo && d.h != null) actHero = d.h;
    sel = d.idx.slice(); drawTray();
    let s = T('hint.act', { a: T('act.' + d.a) });
    if (d.path) s += ' → ' + T('room.' + S.map.nodes[d.path[d.path.length - 1]].type);
    say(s);
  }
}
function clickPotion() {
  if (busy || S.over || S.pending) return;
  if (S.potions < 1) { SND.play('deny'); say(T('msg.noPotion')); return; }
  if (S.solo) { usePotion(0); return; }
  mode = mode === 'potion' ? null : 'potion'; drawSide(); say(mode ? T(touch() ? 'msg.potionWho.tap' : 'msg.potionWho.click') : '');
}
async function usePotion(h) { mode = null; busy = true; if (E.drinkPotion(S, h)) { await runFx(); } busy = false; drawAll(); }
function clickLuck() {
  if (busy || S.over || S.pending) return;
  if (S.phase !== 'act') { SND.play('deny'); say(T('msg.luckWhen')); return; }
  if (S.luck < 1) { SND.play('deny'); say(T('msg.noLuck')); return; }
  if (mode === 'reroll') { mode = null; sel = []; drawSide(); drawTray(); say(''); return; }
  if (mode === 'move') cancelMode();
  mode = 'reroll'; sel = []; drawSide(); drawTray(); drawFoot2(); say(T(touch() ? 'msg.reroll.tap' : 'msg.reroll.click'));
}
function onKey(e) {
  if (e.key === 'Escape') { if (!$('#modal').hidden && modalEsc) { modalEsc(); return; } if (mode) { cancelMode(); return; } }
  if (document.body.dataset.screen !== 'play' || busy || !$('#modal').hidden) return;
  if (e.key === ' ' || e.key === 'Enter') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); if (S.phase === 'roll') onRoll(); else if (mode === 'move' && pathSel.length) goPath(); }
  else if (/^[1-7]$/.test(e.key) && S.phase === 'act') { const i = +e.key - 1; if (i < S.dice.length) onDie(i); }
  else if (e.key === 'e' || e.key === 'E') { if (S.phase === 'act') onEnd(); }
  else if (e.key === 'h' || e.key === 'H') onHint();
}

/* --- effects: walk the fx list with animation and sound --- */
function anchor(sel2) { const el = typeof sel2 === 'string' ? $(sel2) : sel2; if (!el) return [innerWidth / 2, innerHeight / 2]; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
function pop(txt, at, cls) { const [x, y] = at, p = document.createElement('div'); p.className = 'pop ' + (cls || ''); p.textContent = txt; p.style.left = x + 'px'; p.style.top = y + 'px'; $('#fly').appendChild(p); setTimeout(() => p.remove(), 1200); }
function banner(txt, red) { const b = document.createElement('div'); b.className = 'banner' + (red ? ' red' : ''); b.textContent = txt; $('#fly').appendChild(b); setTimeout(() => b.remove(), 1600); }
function tokPos(i) { const svg = $('#map'); if (!svg || !geo) return [innerWidth / 2, innerHeight / 2]; const r = svg.getBoundingClientRect(), [x, y] = roomXY(S.map.nodes[i]), s = Math.min(r.width / geo.W, r.height / geo.H), ox = r.left + (r.width - geo.W * s) / 2, oy = r.top + (r.height - geo.H * s) / 2; return [ox + x * s, oy + y * s]; }
async function runFx() {
  const q = S.fx.splice(0); let hadFight = false;
  for (const e of q) {
    switch (e.t) {
      case 'walk': {
        const svg = $('#map'), [x1, y1] = roomXY(S.map.nodes[e.a]), [x2, y2] = roomXY(S.map.nodes[e.b]);
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = A.stroke(`M${x1} ${y1}L${x2} ${y2}`, { seed: S.seed + 999, w: 3.2, amp: 1.6 });
        g.querySelectorAll('path').forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.transition = 'stroke-dashoffset .3s ease-out'; });
        svg.insertBefore(g, svg.querySelector('.room')); void g.getBoundingClientRect(); g.querySelectorAll('path').forEach(p => p.style.strokeDashoffset = 0);
        const tk = $('#tok'); if (tk) tk.style.transform = `translate(${x2}px,${y2}px)`;
        SND.play('pencil', { dur: .3 }); await wait(330); break;
      }
      case 'flee': { const tk = $('#tok'), [x2, y2] = roomXY(S.map.nodes[e.b]); if (tk) tk.style.transform = `translate(${x2}px,${y2}px)`; SND.play('pencil', { dur: .25 }); say(T('msg.fled')); await wait(350); break; }
      case 'fight': {
        hadFight = true; drawSide(); const fo = $('#foe'); fo.classList.remove('shake');
        SND.play('card'); SND.play('growl', { boss: e.boss, delay: .25 }); if (!meta.seenMon.includes(e.id)) { meta.seenMon.push(e.id); saveMeta(); }
        if (e.boss) banner(T('boss.' + e.id), true);
        say(T(e.boss ? 'msg.boss' : 'msg.fight', { m: T((e.boss ? 'boss.' : 'mon.') + e.id) })); log(T(e.boss ? 'msg.boss' : 'msg.fight', { m: T((e.boss ? 'boss.' : 'mon.') + e.id) }));
        if (!PC()) $('#sideScroll').scrollTo({ top: 0, behavior: 'smooth' });
        await wait(e.boss ? 1000 : 450); break;
      }
      case 'reroll': {
        const els = $$('#dice .die'); SND.play('dice', { n: e.idx.length });
        e.idx.forEach(i => { const el = els[i]; if (!el) return; const cb = el.querySelector('.cube'), v = e.dice[i]; el.style.setProperty('--rx', ((Math.random() - .5) * 80) + 'px'); el.classList.remove('roll'); void el.offsetWidth; el.classList.add('roll'); cb.style.transform = `rotateX(${720 + (el.dataset.v * 90 % 360)}deg) rotateY(720deg) ` + ORI[v]; el.dataset.v = v; });
        await wait(680); els.forEach(el => el.classList.remove('roll')); break;
      }
      case 'act': {
        const els = $$('#dice .die'); e.idx.forEach(i => els[i] && els[i].classList.add('used')); break;
      }
      case 'hit': {
        log(T('log.hit', { a: T('act.' + e.a), n: e.dmg }));
        const at = anchor('#foe .art'); pop((e.weak ? '★' : '') + '−' + e.dmg, at, 'dmg' + (e.dmg >= 10 ? ' big' : ''));
        SND.play('hit', { n: e.dmg }); if (e.weak) SND.play('weak', { delay: .05 });
        const fo = $('#foe'); if (fo) { fo.classList.remove('shake'); void fo.offsetWidth; fo.classList.add('shake'); }
        drawSide(); await wait(330); break;
      }
      case 'block': { pop(e.b >= 99 ? '∞' : '+' + e.b, anchor('#foe .atk'), 'blk'); SND.play('block'); drawSide(); await wait(260); break; }
      case 'blocked': { pop(e.ward ? '✦0' : '0', anchor('.hero'), 'blk'); SND.play('block'); await wait(240); break; }
      case 'hurt': {
        if (e.why === 'mon' || e.why === 'dark') log(T('log.hurt', { c: T('cls.' + S.heroes[e.h].cls), n: e.n }));
        const el = $$('.hero')[e.h]; pop('−' + e.n, anchor(el), 'dmg'); SND.play('hurt');
        if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
        drawSide(); await wait(e.why === 'poison' ? 200 : 300); break;
      }
      case 'heal': { if (e.n > 0) { pop('+' + e.n, anchor($$('.hero')[e.h]), 'heal'); SND.play('heal'); drawSide(); await wait(320); } break; }
      case 'slain': {
        SND.play('slain'); const fo = $('#foe'); if (fo) { fo.style.transition = 'transform .5s, opacity .5s'; fo.style.transform = 'rotate(6deg) translateY(10px)'; fo.style.opacity = '.0'; }
        say(T('msg.slain', { m: T((e.boss ? 'boss.' : 'mon.') + e.id) })); log(T('msg.slain', { m: T((e.boss ? 'boss.' : 'mon.') + e.id) })); await wait(e.boss ? 800 : 420); if (fo) { fo.style.transition = ''; fo.style.transform = ''; fo.style.opacity = ''; }
        if (e.boss) banner(T('msg.bossDown'));
        drawMap(); drawSide(); break;
      }
      case 'phase': { banner(T('msg.phase'), true); SND.play('growl', { boss: true }); drawSide(); await wait(900); break; }
      case 'xp': { pop('+' + e.n + ' XP', anchor('.hero'), 'heal'); await wait(160); break; }
      case 'level': { log(T('msg.level', { c: T('cls.' + S.heroes[e.h].cls), n: e.lvl })); banner(T('msg.level', { c: T('cls.' + S.heroes[e.h].cls), n: e.lvl })); SND.play('level'); drawSide(); await wait(680); break; }
      case 'gold': if (e.d) { pop((e.d > 0 ? '+' : '') + e.d, anchor('[data-tip=gold]'), e.d > 0 ? '' : 'dmg'); if (e.d > 0) SND.play('coin'); drawSide(); await wait(220); } break;
      case 'gem': { pop('+' + e.d, anchor('[data-tip=gem]'), 'blk'); SND.play('gem'); drawSide(); await wait(300); break; }
      case 'potion': if (e.d) { pop((e.d > 0 ? '+' : '') + e.d, anchor('#rPot'), e.d > 0 ? 'heal' : ''); SND.play('potion'); drawSide(); await wait(240); } break;
      case 'luck': { pop((e.d > 0 ? '+' : '') + e.d, anchor('#rLuck'), e.d > 0 ? 'heal' : 'dmg'); drawSide(); await wait(200); break; }
      case 'dread': if (e.d > 0) { await inkDrops(e.d); SND.play('erase', {}); drawSide(); } else if (e.d < 0) { SND.play('erase'); pop(String(e.d), anchor('[data-tip=dread]'), 'heal'); drawSide(); await wait(260); } break;
      case 'omen': { log(T('ui.omen') + ': ' + T('omen.' + e.id)); drawSide(); SND.play('dread'); await cardShow('omen', e.id); break; }
      case 'event': SND.play('card'); log(T('ui.event') + ': ' + T('ev.' + e.id)); break;
      case 'loot': { SND.play('card'); const L = effLines(e.eff); say(T('msg.loot') + ' ' + L.map(x => x.txt).join(' · ')); log(T('msg.loot') + ' ' + L.map(x => x.txt).join(' · ')); await wait(380); break; }
      case 'relic': { if (!meta.seenRelic.includes(e.id)) { meta.seenRelic.push(e.id); saveMeta(); } banner(T('relic.' + e.id)); SND.play('gem'); drawSide(); await wait(800); say(T('relic.' + e.id) + ': ' + T('relicd.' + e.id)); break; }
      case 'trap': { log(e.dmg ? T('msg.trap', { n: e.dmg }) : T('msg.trapSafe')); SND.play('trap'); say(e.dmg ? T('msg.trap', { n: e.dmg }) : T('msg.trapSafe')); pop(e.dmg ? '−' + e.dmg : '0', tokPos(e.i), e.dmg ? 'dmg' : 'blk'); await wait(450); break; }
      case 'chest': { SND.play('coin'); say(T(e.smash ? 'msg.smash' : e.key ? 'msg.keyOpen' : 'msg.pick')); await wait(300); break; }
      case 'torch': { SND.play('torch'); drawSide(); if (e.left === 3) say(T('msg.torchLow')); break; } // overlaps whatever comes next
      case 'torchd': { pop((e.d > 0 ? '+' : '') + e.d, anchor('[data-tip=torch]'), e.d > 0 ? 'heal' : 'dmg'); SND.play('torch'); drawSide(); await wait(260); break; }
      case 'dark': { say(T('msg.dark')); await wait(300); break; }
      case 'steal': { pop('−' + e.g, anchor('[data-tip=gold]'), 'dmg'); say(T('msg.steal')); await wait(300); break; }
      case 'regen': { pop('+' + e.n, anchor('#foe .art'), 'heal'); drawSide(); await wait(300); break; }
      case 'test': await testShow(e); break;
      case 'poison': { say(T('msg.poisoned')); drawSide(); await wait(200); break; }
      case 'weapon': case 'armor': case 'key': case 'maxhp': case 'reveal': case 'bosshp': case 'monatk': drawSide(); drawMap(); await wait(160); break;
      case 'phoenix': { banner(T('relic.phoenix')); SND.play('level'); await wait(900); break; }
      case 'fall': { banner(T('msg.fall', { c: T('cls.' + S.heroes[e.h].cls) }), true); SND.play('lose'); await wait(900); break; }
      case 'floor': { if (e.f > 0) { drawAll(); banner(T('ui.floorN', { n: e.f + 1 }) + ' — ' + T('boss.' + S.bosses[e.f])); SND.play('page'); await wait(1200); } break; }
      case 'win': case 'lose': break;
      case 'buy': SND.play('coin'); break;
      case 'perk': SND.play('level'); break;
    }
  }
  return hadFight;
}
async function inkDrops(n) {
  const from = $$('#dice .die').filter((el, i) => S.dice[i] === 1 && !S.used[i]);
  const to = anchor('[data-tip=dread] .boxes');
  const src = from.length ? from : [$('#tray')];
  for (let k = 0; k < Math.min(n, 4); k++) {
    const [x, y] = anchor(src[k % src.length]), d = document.createElement('div'); d.className = 'drop'; d.style.left = (x - 8) + 'px'; d.style.top = (y - 8) + 'px'; $('#fly').appendChild(d);
    void d.offsetWidth; d.style.transform = `translate(${to[0] - x}px,${to[1] - y}px) scale(.7)`; d.style.opacity = '.2'; setTimeout(() => d.remove(), 650);
    SND.play('blot', { delay: k * .08 });
  }
  await wait(420);
}

/* ---------- modals ---------- */
let modalEsc = null, modalResolve = null;
function openModal(html, cls, onEsc) { setTimeout(guard, 0); const m = $('#modal'), b = $('#mbox'); b.className = 'mbox ' + (cls || ''); b.innerHTML = html; m.hidden = false; modalEsc = onEsc || null; if (tut) setTimeout(placeCoach, 650); const f = b.querySelector('.btn.go, .opt:not(:disabled), .btn'); if (f && !touch()) setTimeout(() => f.focus({ preventScroll: true }), 50); return b; }
function closeModal() { $('#modal').hidden = true; $('#mbox').innerHTML = ''; modalEsc = null; if (tut) requestAnimationFrame(placeCoach); setTimeout(guard, 0); }
function confirmBox(title, body) {
  return new Promise(res => {
    const b = openModal(`<div class="mh"><h3>${esc(title)}</h3></div><div class="mbd"><p>${esc(body)}</p></div><div class="mf"><button class="btn" id="cfN" type="button">${esc(T('ui.no'))}</button><button class="btn go" id="cfY" type="button">${esc(T('ui.yes'))}</button></div>`, '', () => { closeModal(); res(false); });
    b.querySelector('#cfN').onclick = () => { closeModal(); res(false); }; b.querySelector('#cfY').onclick = () => { closeModal(); res(true); };
  });
}
function pickHero(title) {
  return new Promise(res => {
    const b = openModal(`<div class="mh"><h3>${esc(title)}</h3></div><div class="mbd"><div class="opts">${S.heroes.map((H, i) => `<button class="opt" data-h="${i}" type="button" ${H.dead ? 'disabled' : ''}><b>${A.icon(CLS_ICON[H.cls])} ${esc(T('cls.' + H.cls))}　${H.hp}/${H.max}</b></button>`).join('')}</div></div><div class="mf"><button class="btn" id="phN" type="button">${esc(T('ui.cancel'))}</button></div>`, '', () => { closeModal(); res(null); });
    b.querySelectorAll('.opt').forEach(o => o.onclick = () => { closeModal(); res(+o.dataset.h); }); b.querySelector('#phN').onclick = () => { closeModal(); res(null); };
  });
}
// an informational card (omen) — resolves when dismissed
function cardShow(kind, id) {
  return new Promise(res => {
    const effs = kind === 'omen' ? D.OMENS[id].e.reduce((a, e) => effLines(e, a), []) : [];
    const b = openModal(`<div class="mh"><h3>${esc(T('omen.' + id))}</h3><span class="kind">${esc(T('ui.omen'))}</span></div><div class="mbd"><div class="cart"><div class="big">${A.icon('blot', { w: 1.2, c: 'var(--blot)' })}</div></div><p>${esc(T('omend.' + id))}</p>${effHTML(effs)}</div><div class="mf"><button class="btn go" id="ocOk" type="button">${esc(T('ui.ok'))}</button></div>`, 'card', () => { closeModal(); res(); });
    b.querySelector('#ocOk').onclick = () => { SND.play('page'); closeModal(); res(); };
  });
}
async function testShow(e) {
  const b = $('#mbox'); if ($('#modal').hidden) return;
  const area = b.querySelector('.mbd'); const t = document.createElement('div'); t.className = 'test';
  t.innerHTML = `<span>${esc(T('ui.testNeed', { n: e.need }))}</span><div class="die" style="--ds:64px">${cubeHTML(e.v)}</div>`;
  area.appendChild(t); const cb = t.querySelector('.cube'); cb.style.transition = 'none'; cb.style.transform = 'rotateX(200deg) rotateY(300deg)'; void cb.offsetWidth; cb.style.transition = ''; cb.style.transform = 'rotateX(720deg) rotateY(720deg) ' + ORI[e.v];
  t.querySelector('.die').classList.add('roll'); t.querySelector('.die').style.setProperty('--rx', '30px');
  SND.play('die'); await wait(750);
  const r = document.createElement('span'); r.className = e.pass ? 'res-ok' : 'res-ng'; r.textContent = (e.bonus ? `(+${e.bonus}) ` : '') + T(e.pass ? 'ui.pass' : 'ui.fail'); t.appendChild(r);
  SND.play(e.pass ? 'check' : 'deny'); await wait(500);
}
function showPending() {
  const P = S.pending; if (!P) return;
  if (tut) tutEvent('pending:' + P.type);
  if (P.type === 'event') {
    const EV = D.EVENTS[P.id];
    const opts = EV.o.map((o, k) => { const ok = E.optionOk(S, o), lines = o.reduce((a, e) => effLines(e, a), []); return `<button class="opt" data-k="${k}" type="button" ${ok ? '' : 'disabled'}><b>${esc(T('evo.' + P.id + '.' + k))}</b>${lines.length ? effHTML(lines) : ''}</button>`; }).join('');
    const b = openModal(`<div class="mh"><h3>${esc(T('ev.' + P.id))}</h3><span class="kind">${esc(T('ui.event'))}</span></div><div class="mbd"><div class="cart wide">${A.scene(P.id)}</div><p>${esc(T('evt.' + P.id))}</p><div class="opts">${opts}</div></div>`, 'card');
    b.querySelectorAll('.opt').forEach(o => o.onclick = async () => {
      if (busy) return; busy = true; b.querySelectorAll('.opt').forEach(x => x.disabled = true); SND.play('pencil', { dur: .15 });
      E.choose(S, +o.dataset.k); await runFx(); busy = false; closeModal(); drawAll(); tutEvent('eventDone'); if (S.pending) showPending(); else if (S.over) showResults();
    });
    return;
  }
  if (P.type === 'shrine') {
    const ch = [['heart', 'shr.0', [{ heal: 6 }, { cure: 1 }]], ['blot', 'shr.1', [{ dread: -3 }]], ['clover', 'shr.2', [{ luck: 1 }, { cure: 1 }]]];
    const b = openModal(`<div class="mh"><h3>${esc(T('room.shrine'))}</h3><span class="kind">${esc(T('ui.rest'))}</span></div><div class="mbd"><div class="cart"><div class="big">${A.icon('candle', { w: 1.1, c: 'var(--heal)' })}</div></div><p>${esc(T('shr.d'))}</p><div class="opts">${ch.map(([ic, k, ef], i) => `<button class="opt" data-k="${i}" type="button"><b>${esc(T(k))}</b>${effHTML(ef.reduce((a, e) => effLines(e, a), []))}</button>`).join('')}</div></div>`, 'card');
    b.querySelectorAll('.opt').forEach(o => o.onclick = async () => { if (busy) return; busy = true; E.choose(S, +o.dataset.k); closeModal(); await runFx(); busy = false; drawAll(); tutEvent('shrineDone'); if (S.pending) showPending(); });
    return;
  }
  if (P.type === 'perk') {
    const H = S.heroes[P.h];
    const b = openModal(`<div class="mh"><h3>${esc(T('ui.perkT', { c: T('cls.' + H.cls), n: H.lvl }))}</h3><span class="kind">LEVEL UP</span></div><div class="mbd"><p>${esc(T('ui.perkD'))}</p><div class="opts">${P.offer.map((p, k) => `<button class="opt" data-k="${k}" type="button"><b>${A.icon(CLS_ICON[H.cls])} ${esc(T('perk.' + p))}</b><span class="effs">${esc(T('perkd.' + p))}</span></button>`).join('')}</div></div>`, 'card');
    b.querySelectorAll('.opt').forEach(o => o.onclick = async () => { if (busy) return; busy = true; E.choose(S, +o.dataset.k); closeModal(); await runFx(); busy = false; drawAll(); if (S.pending) showPending(); });
    return;
  }
  if (P.type === 'reward') {
    const b = openModal(`<div class="mh"><h3>${esc(T('ui.rewardT'))}</h3><span class="kind">${esc(T('ui.floorN', { n: S.floor + 1 }))}</span></div><div class="mbd"><p>${esc(T('ui.rewardD', { b: T('boss.' + S.bosses[S.floor + 1]), w: T('act.' + D.BOSSES[S.bosses[S.floor + 1]].weak) }))}</p><div class="opts">${P.offer.length ? P.offer.map((r, k) => `<button class="opt" data-k="${k}" type="button"><b>${A.icon(RELIC_ICON[r])} ${esc(T('relic.' + r))}</b><span class="effs">${esc(T('relicd.' + r))}</span></button>`).join('') : `<button class="opt" data-k="0" type="button"><b>${A.icon('coin')} ${esc(T('eff.gold', { n: 10 }))}</b></button>`}</div></div>`, 'card');
    b.querySelectorAll('.opt').forEach(o => o.onclick = async () => { if (busy) return; busy = true; closeModal(); E.choose(S, +o.dataset.k); S.trail = S.trail || []; await runFx(); busy = false; drawAll(); if (S.pending) showPending(); });
    return;
  }
  if (P.type === 'shop') {
    const render = () => {
      const b = openModal(`<div class="mh"><h3>${esc(T('room.shop'))}</h3><span class="kind">${A.icon('coin')} ${S.gold}</span></div><div class="mbd"><p>${esc(T('shop.d'))}</p><div class="shopg">${P.stock.map((it, k) => { const dis = S.gold < it.cost || (it.id === 'relic' && P.bought.includes('relic')) || (it.id === 'potion' && S.potions >= E.potionCap(S)) || (it.id === 'armor' && S.armor >= 3); return `<button class="shopi" data-k="${k}" type="button" ${dis ? 'disabled' : ''}>${A.icon(SHOP_ICON[it.id])}<span><b>${esc(T('shop.' + it.id))}</b><small>${esc(effLines(it.eff).map(x => x.txt).join(' '))}</small></span><span class="pr">${A.icon('coin')}${it.cost}</span></button>`; }).join('')}</div></div><div class="mf"><button class="btn go" id="shLeave" type="button">${esc(T('ui.leave'))}</button></div>`, '', () => { E.leave(S); closeModal(); drawAll(); });
      b.querySelectorAll('.shopi').forEach(x => x.onclick = async () => { if (E.buy(S, +x.dataset.k)) { await runFx(); drawSide(); render(); } });
      b.querySelector('#shLeave').onclick = () => { SND.play('page'); E.leave(S); closeModal(); drawAll(); if (S.pending) showPending(); };
    };
    render(); return;
  }
}
const SHOP_ICON = { potion: 'potion', luck: 'clover', weapon: 'sword', armor: 'armor', torch: 'torch', relic: 'relic' };
const EVENT_ICON = { fountain: 'wave', bridge: 'boot', merchant: 'shop', library: 'book', idol: 'star', ambush: 'fang', lostsoul: 'ghost', collapse: 'spikes', campsite: 'flame', gamble: 'dice', shrine2: 'candle', gas: 'poison', oldmap: 'map', echoes: 'curse', armory: 'sword', well: 'coin', rift: 'portal', hermit: 'heart', pit: 'spikes', statue: 'relic', stash: 'chest', mirror: 'eye', thieves: 'thief', spring: 'wave', bones2: 'skull', candle: 'candle', whisper: 'curse', forge: 'armor', chasm: 'blot', bard: 'star', rot: 'poison', altar: 'crown' };

/* ---------- results, records, achievements ---------- */
function showResults() {
  if (!S.over) return;
  const G = E.glory(S), rk = E.rank(S), win = S.over === 'win', newly = [];
  if (!S.recorded && !S.tutorial) {
    S.recorded = true;
    const did = S.diff.custom ? null : S.diff.id;
    if (win) meta.wins++;
    meta.kills += S.stats.kills; meta.bosses += S.stats.bosses; meta.gems += S.stats.gems; meta.floors += S.stats.floorsDone;
    meta.maxLv = Math.max(meta.maxLv, ...S.heroes.map(h => h.lvl)); meta.dreadMax = Math.max(meta.dreadMax, S.dread);
    if (did) { meta.best[did] = Math.max(meta.best[did] || 0, G.total); if (win) meta.bestWin[did] = 1; }
    if (S.mode === 'daily' && S.date) { if (!meta.daily[S.date]) meta.daily[S.date] = { g: G.total, w: win ? 1 : 0 }; else S.practice = true; }
    if (S.chapter && win) { const p = meta.chapters[S.chapter]; const order = 'DCBAS'; if (!p || order.indexOf(rk) > order.indexOf(p.rank)) meta.chapters[S.chapter] = { rank: rk, g: G.total }; }
    const chk = (id, ok) => { if (ok && !meta.ach.includes(id)) { meta.ach.push(id); newly.push(id); } };
    chk('win1', meta.wins >= 1); chk('win3', meta.wins >= 3); chk('kills50', meta.kills >= 50); chk('boss3', meta.bosses >= 3); chk('gems20', meta.gems >= 20); chk('floors10', meta.floors >= 10);
    chk('party1', win && !S.solo); chk('lv5', meta.maxLv >= 5); chk('dread30', meta.dreadMax >= 30 || S.stats.dreadTotal >= 30); chk('daily1', S.mode === 'daily'); chk('chapter4', Object.keys(meta.chapters).length >= 4);
    chk('nightmare', win && S.diff.id === 'nightmare' && !S.diff.custom); chk('ranger', meta.bosses >= 2 || S.stats.floorsDone >= 2); chk('alchemist', meta.wins >= 1);
    meta.last = { g: G.total, w: win }; saveMeta();
    try { localStorage.removeItem(RUN_K); } catch (e) {}
  }
  if (S.tutorial && win) { meta.tutorial = 1; saveMeta(); }
  SND.play(win ? 'win' : 'lose');
  const parts = Object.entries(G.parts).filter(([k, v]) => v).map(([k, v]) => `<span>${esc(T('gl.' + k))}</span><span>${v > 0 ? '+' : ''}${v}</span>`).join('');
  const ring = `<svg viewBox="0 0 120 120">${A.stroke(A.circ(60, 60, 50), { seed: 99, w: 2.6, c: win ? 'var(--blood)' : 'var(--graphite)' })}</svg>`;
  const b = openModal(`<div class="mh"><h3>${esc(T(win ? 'r.win' : 'r.lose'))}</h3><span class="kind">${esc(S.tutorial ? T('m.tutorial') : T('diff.' + S.diff.id))}</span></div><div class="mbd">
    ${S.tutorial ? `<p>${esc(T('tu.done'))}</p>` : `<div class="rank">${ring}${rk}</div><p style="text-align:center">${esc(T(win ? 'r.win.d' : 'r.lose.d', { f: S.floor + 1 }))}</p><div class="gl">${parts}<span class="t">${esc(T('gl.total'))}${G.mult !== 1 ? ` ×${G.mult}` : ''}</span><span class="t">${G.total}</span></div>`}
    ${newly.length ? `<div class="unl"><b>${esc(T('r.unlocked'))}</b><br>${newly.map(a => { const rel = Object.keys(D.RELICS).find(r => D.RELICS[r].lock === a); return esc(T('ach.' + a)) + ' → ' + esc(rel ? T('relic.' + rel) : T('cls.' + a)); }).join('<br>')}</div>` : ''}
    </div><div class="mf"><button class="btn" id="rsT" type="button">${esc(T('r.title'))}</button><button class="btn go" id="rsA" type="button">${esc(T(S.tutorial ? 'r.first' : 'r.again'))}</button></div>`, '', () => { S = null; closeModal(); showTitle(); });
  b.querySelector('#rsT').onclick = () => { S = null; showTitle(); };
  b.querySelector('#rsA').onclick = () => { if (S.tutorial) { SU = { party: ['knight'], solo: true, diff: 0, seed: rndSeed() }; S = null; closeModal(); openSetup('quick'); return; } const was = S; closeModal(); if (was.mode === 'daily') openSetup('daily'); else if (was.chapter) openSetup('chapter', was.chapter); else { SU = SU || { party: was.heroes.map(h => h.cls), solo: was.solo, diff: 1 }; SU.seed = rndSeed(); openSetup('quick'); } };
}

/* ---------- settings, language, rules ---------- */
function openSettings() {
  const b = openModal(`<div class="mh"><h3>${esc(T('ui.settings'))}</h3></div><div class="mbd">
    <div class="setrow"><span>${esc(T('set.skin'))}</span><div class="seg" id="stSkin">${['paper', 'night'].map(s => `<button type="button" data-v="${s}" class="${pref.skin === s ? 'on' : ''}">${esc(T('skin.' + s))}</button>`).join('')}</div></div>
    <div class="setrow"><span>${esc(T('set.sfx'))}</span><input type="range" id="stSfx" min="0" max="1" step=".05" value="${pref.sfx}"></div>
    <div class="setrow"><span>${esc(T('set.speed'))}</span><div class="seg" id="stSpd">${['normal', 'fast'].map(s => `<button type="button" data-v="${s}" class="${pref.speed === s ? 'on' : ''}">${esc(T('speed.' + s))}</button>`).join('')}</div></div>
    <div class="setrow"><span>${esc(T('set.lang'))}</span><button class="btn sm" id="stLang" type="button">${A.icon('globe')}${esc(I.name(LANG))}</button></div>
    ${document.body.dataset.screen === 'play' && S && !S.over ? `<div class="setrow"><span>${esc(T('set.abandon'))}</span><button class="btn sm" id="stAb" type="button">${esc(T('set.abandonB'))}</button></div>` : ''}
    </div><div class="mf"><button class="btn go" id="stOk" type="button">${esc(T('ui.close'))}</button></div>`, '', closeModal);
  b.querySelectorAll('#stSkin button').forEach(x => x.onclick = () => { pref.skin = x.dataset.v; savePref(); document.body.dataset.skin = pref.skin; SND.play('page'); openSettings(); });
  b.querySelectorAll('#stSpd button').forEach(x => x.onclick = () => { pref.speed = x.dataset.v; savePref(); openSettings(); });
  b.querySelector('#stSfx').oninput = e => { pref.sfx = +e.target.value; SND.vol(pref.sfx); savePref(); };
  b.querySelector('#stSfx').onchange = () => SND.play('dice', { n: 2 });
  b.querySelector('#stLang').onclick = () => openLang(openSettings);
  const ab = b.querySelector('#stAb'); if (ab) ab.onclick = async () => { closeModal(); if (await confirmBox(T('set.abandon'), T('set.abandon.d'))) { S.over = 'lose'; E.glory(S); showResults(); } };
  b.querySelector('#stOk').onclick = closeModal;
}
function openLang(back) {
  const b = openModal(`<div class="mh"><h3>${A.icon('globe')} Language</h3></div><div class="mbd"><div class="opts" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">${LANGS.map(l => `<button class="opt" data-l="${l}" type="button" style="min-height:44px"><b>${esc(I.name(l))}</b></button>`).join('')}</div></div><div class="mf"><button class="btn" id="lgX" type="button">${esc(T('ui.close'))}</button></div>`, '', closeModal);
  b.querySelectorAll('.opt').forEach(o => o.onclick = async () => { LANG = o.dataset.l; try { localStorage.setItem('aicoding-lang', LANG); } catch (e) {} await I.load(LANG); applyLang(); closeModal(); refreshScreen(); if (back) back(); });
  b.querySelector('#lgX').onclick = () => { closeModal(); if (back) back(); };
}
function refreshScreen() { const s = document.body.dataset.screen; if (s === 'title') showTitle(); else if (s === 'setup') { openSetup(SU.kind, SU.chapter); } else if (s === 'list') openList(LS.kind); else if (s === 'play') { drawAll(); if (tut) showCoach(); } }
const RULE_PAGES = ['goal', 'round', 'dice', 'actions', 'map', 'fight', 'dread', 'grow', 'party', 'score'];
function openRules(k) {
  k = Math.max(0, Math.min(RULE_PAGES.length - 1, k)); meta.rulesSeen = 1; saveMeta();
  const id = RULE_PAGES[k];
  let fig = '';
  if (id === 'dice') fig = `<div class="fig">${[2, 4, 1, 6, 6].map(v => `<span class="die" style="--ds:52px;cursor:default">${cubeHTML(v)}</span>`).join('')}</div>`;
  if (id === 'actions') fig = `<div class="leg">${['strike', 'guard', 'move', 'cleave', 'firebolt', 'chain', 'mend', 'smite', 'backstab', 'pick', 'volley', 'track', 'brew', 'bomb'].map(a => `<span>${A.icon(ACT_ICON[a])}<span><b>${esc(T('act.' + a))}</b> ${patFig(a)}<br><small>${esc(T('actd.' + a))}</small></span></span>`).join('')}</div>`;
  if (id === 'map') fig = `<div class="leg">${['start', 'mon', 'elite', 'event', 'loot', 'chest', 'trap', 'shrine', 'shop', 'gem', 'lair'].map(t => `<span>${A.icon(ROOM_ICON[t])}${esc(T('room.' + t))}</span>`).join('')}</div>`;
  if (id === 'fight') fig = `<div class="leg">${TRAITS.map(([t, ic]) => `<span>${A.icon(ic)}<span><b>${esc(T('trait.' + t, { n: 'N' }))}</b><br><small>${esc(T('traitd.' + t, { n: 'N' }))}</small></span></span>`).join('')}</div>`;
  const body = T('ru.' + id + (T('ru.' + id + '.tap') !== 'ru.' + id + '.tap' ? (touch() ? '.tap' : '.click') : ''));
  const b = openModal(`<div class="mh"><h3>${esc(T('ui.rules'))}</h3><span class="kind">${k + 1} / ${RULE_PAGES.length}</span></div><div class="mbd rules-pg"><h4>${esc(T('ru.' + id + '.t'))}</h4>${body.split('\n').map(p => `<p>${esc(p)}</p>`).join('')}${fig}</div><div class="mf"><button class="btn" id="ruP" type="button" ${k ? '' : 'disabled'}>${A.icon('back')}${esc(T('ui.prev'))}</button><button class="btn" id="ruX" type="button">${esc(T('ui.close'))}</button><button class="btn go" id="ruN" type="button" ${k < RULE_PAGES.length - 1 ? '' : 'disabled'}>${esc(T('ui.next2'))}${A.icon('next')}</button></div>`, 'wide', closeModal);
  b.querySelector('#ruP').onclick = () => { SND.play('page'); openRules(k - 1); };
  b.querySelector('#ruN').onclick = () => { SND.play('page'); openRules(k + 1); };
  b.querySelector('#ruX').onclick = closeModal;
  // swipe on phones
  let sx = null; const bd = b.querySelector('.mbd');
  bd.addEventListener('touchstart', e => { sx = [e.touches[0].clientX, e.touches[0].clientY, Date.now()]; }, { passive: true });
  bd.addEventListener('touchend', e => { if (!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - sx[2] < 900) { const fwd = (dx < 0) !== (LANG === 'ar'); if (fwd && k < RULE_PAGES.length - 1) { SND.play('page'); openRules(k + 1); } else if (!fwd && k > 0) { SND.play('page'); openRules(k - 1); } } sx = null; }, { passive: true });
}

/* ---------- tips (hover on PC, tap → message line on phones) ---------- */
function showTip(el, html) { if (touch()) return; const t = $('#tip'); t.innerHTML = html; t.hidden = false; const r = el.getBoundingClientRect(); const w = 280; let x = r.left + r.width / 2 - w / 2; x = Math.max(8, Math.min(innerWidth - w - 8, x)); t.style.left = x + 'px'; t.style.top = Math.max(8, r.top - t.offsetHeight - 8) + 'px'; }
function hideTip() { $('#tip').hidden = true; }
function bindTips(root) { root.querySelectorAll('[data-tip]').forEach(el => { const k = el.dataset.tip; el.onmouseenter = () => showTip(el, `<b>${esc(T('tip.' + k))}</b><br>${esc(T('tip.' + k + '.d'))}`); el.onmouseleave = hideTip; if (!el.onclick) el.onclick = () => say(T('tip.' + k) + ': ' + T('tip.' + k + '.d')); }); }
let sayT = 0;
function say(s) { const m = $('#msg'); if (m) m.textContent = s || ''; }
function log(s) { if (!S) return; S.log = S.log || []; S.log.push(s); if (S.log.length > 14) S.log.shift(); drawLog(); }
function drawLog() { const L = $('#log'); if (!L || !S) return; L.innerHTML = (S.log || []).map(x => `<div>${esc(x)}</div>`).join(''); }

/* ---------- tutorial: a guided 3×3 dungeon with set dice ---------- */
const TUT_MAP = { w: 3, h: 3, types: ['gem', 'lair', 'shrine', 'event', 'empty', 'loot', 'trap', 'start', 'mon'], edges: [[7, 8], [7, 4], [6, 7], [8, 5], [5, 2], [2, 1], [4, 3], [3, 0], [0, 1]] };
const TUT_STEPS = [
  { k: 'tu.1', next: 'btn' },
  { k: 'tu.2', hl: '#tfRoll', allow: ['roll'], on: 'roll' },
  { k: 'tu.3', hl: '#dice', next: 'btn' },
  { k: 'tu.4', hl: '#dice .die[data-i="1"]', allow: ['die:1', 'act:move'], on: 'moveMode', sel: 1 },
  { k: 'tu.5', hl: '#map', rooms: [8], allow: ['room:8', 'go'], on: 'act:move' },
  { k: 'tu.6', hl: '#foe', next: 'btn' },
  { k: 'tu.7', hl: '#dice .die[data-i="2"]', allow: ['die:2', 'act:strike'], on: 'act:strike' },
  { k: 'tu.8', hl: '[data-tip=dread]', next: 'btn' },
  { k: 'tu.9', hl: '#tfEnd', allow: ['end'], on: 'end' },
  { k: 'tu.10', hl: '[data-tip=torch]', next: 'btn' },
  { k: 'tu.11', hl: '#tfRoll', allow: ['roll'], on: 'roll' },
  { k: 'tu.12', hl: '#dice .die[data-i="1"]', rooms: [3, 4, 7], allow: ['die:1', 'act:move', 'room:3', 'room:4', 'room:7', 'go'], on: 'pending:event' },
  { k: 'tu.13', on: 'eventDone' },
  { k: 'tu.14', hl: '#tfEnd', allow: ['end'], on: 'end' },
  { k: 'tu.15', hl: '#tfRoll', allow: ['roll'], on: 'roll' },
  { k: 'tu.16', hl: '#dice .die[data-i="2"]', rooms: [0, 1], allow: ['die:2', 'act:move', 'room:0', 'room:1', 'go'], on: 'act:move' },
  { k: 'tu.17', hl: '#foe', next: 'btn' },
  { k: 'tu.18', hl: '#acts', allow: ['die:0', 'die:1', 'act:cleave'], on: 'act:cleave' },
  { k: 'tu.19', hl: '#acts', allow: ['die', 'act', 'end', 'roll', 'room', 'go'], on: 'win' },
];
function startTutorial() {
  S = E.newRun({ seed: 4242, diff: 0, party: ['knight'], tutorial: true, floors: 1, fixedMap: TUT_MAP, script: [[2, 1, 6, 4, 1], [5, 3, 2, 6, 3], [6, 6, 2, 1, 5], [5, 4, 3, 2, 6], [6, 5, 4, 3, 2]], events: ['library', 'campsite', 'stash'], bosses: ['ratking'], bossOverride: { hp: 32, atk: 2, weak: 'cleave', swarm: 0, phase: {} }, monOverride: { 8: 'rat' } });
  S.mode = 'tutorial';
  tut = { i: 0 }; enterPlay(true); showCoach();
}
function stopCoach() { tut = null; $('#coach').hidden = true; $$('.hl').forEach(e => e.classList.remove('hl')); }
function showCoach() {
  if (!tut) return; const st = TUT_STEPS[tut.i]; if (!st) { stopCoach(); return; }
  $$('.hl').forEach(e => e.classList.remove('hl'));
  const body = I.has(LANG, st.k + (touch() ? '.tap' : '.click')) ? TT(st.k) : T(st.k);
  $('#coachB').innerHTML = `${body.split('\n').map((p, i) => i ? `<div>${esc(p)}</div>` : `<b>${esc(p)}</b>`).join('')}<div class="cf"><small>${tut.i + 1} / ${TUT_STEPS.length}</small>${st.next === 'btn' ? `<button class="btn sm" id="coNext" type="button">${esc(T('ui.next2'))}</button>` : `<button class="btn sm" id="coSkip" type="button" style="background:transparent;color:#33363c">${esc(T('tu.skip'))}</button>`}</div>`;
  $('#coach').hidden = false;
  const nb = $('#coNext'); if (nb) nb.onclick = () => { SND.play('page'); tut.i++; showCoach(); };
  const sk = $('#coSkip'); if (sk) sk.onclick = async () => { if (await confirmBox(T('tu.skip'), T('tu.skip.d'))) { meta.tutorial = 1; saveMeta(); stopCoach(); S = null; showTitle(); } };
  if (st.sel != null && S.phase === 'act') { sel = []; drawTray(); }
  requestAnimationFrame(placeCoach);
  if (st.next === 'auto') setTimeout(() => { if (tut && TUT_STEPS[tut.i] === st) { tut.i++; showCoach(); } }, 2600);
}
function placeCoach() {
  if (!tut || $('#coach').hidden) return; const st = TUT_STEPS[tut.i]; if (!st) return;
  const b = $('#coachB'), el = st.hl ? $(st.hl) : null;
  if (el) el.classList.add('hl');
  const bw = Math.min(360, innerWidth - 24); b.style.width = bw + 'px'; const bh = b.offsetHeight, M = 10, top0 = PC() ? 64 : 54;
  // try spots around the target and the screen edges; keep clear of the target, the path bar and the tray's main buttons
  // while the player picks a room, the tray is not needed: the note may sit on it, but never on the rooms it asks for
  const moving = mode === 'move', svgR = $('#map').getBoundingClientRect(), sc = geo ? Math.min(svgR.width / geo.W, svgR.height / geo.H) : 1;
  const roomRects = (st.rooms || []).filter(() => S && S.map).map(i => { const [x, y] = tokPos(i), rr = (roomR(S.map.nodes[i]) + 12) * sc; return { left: x - rr, right: x + rr, top: y - rr, bottom: y + rr, width: 2 * rr, height: 2 * rr }; });
  const vis = x => x && !x.hidden && x.offsetParent !== null;
  const avoid = [el && st.hl !== '#map' && !moving ? el : null, $('#pathBar'), moving ? null : $('#tfEnd'), moving ? null : $('#tfRoll'), moving ? null : $('#dice'), moving ? null : $('#acts'), moving ? null : $('#foe'), $('#modal').hidden ? null : $('#mbox')].filter(vis).map(x => x.getBoundingClientRect()).filter(q => q.width > 0);
  let r = el && !moving ? el.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2, width: 0, height: 0 };
  if (moving && roomRects.length) { const u = roomRects.reduce((a, q) => ({ left: Math.min(a.left, q.left), right: Math.max(a.right, q.right), top: Math.min(a.top, q.top), bottom: Math.max(a.bottom, q.bottom) }), { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 }); r = Object.assign(u, { width: u.right - u.left, height: u.bottom - u.top }); }
  const cx = Math.max(M, Math.min(innerWidth - bw - M, r.left + r.width / 2 - bw / 2)), cy = Math.max(top0, Math.min(innerHeight - bh - M, r.top + r.height / 2 - bh / 2));
  const cand = [[r.left - bw - 16, cy], [r.right + 16, cy], [cx, r.top - bh - 12], [cx, r.bottom + 12], [cx, top0], [cx, innerHeight - bh - M], [M, top0], [innerWidth - bw - M, top0], [M, innerHeight - bh - M], [innerWidth - bw - M, innerHeight - bh - M]];
  for (let k = 1; k < 8; k++) cand.push([cx, top0 + (innerHeight - bh - M - top0) * k / 8]);
  const ov = (x, y, q) => Math.max(0, Math.min(x + bw, q.right) - Math.max(x, q.left)) * Math.max(0, Math.min(y + bh, q.bottom) - Math.max(y, q.top));
  const hit = (x, y) => avoid.reduce((a, q) => a + ov(x, y, q), 0);
  const hitRooms = (x, y) => roomRects.reduce((a, q) => a + ov(x, y, q), 0);
  const hit2 = (x, y, q) => ov(x, y, q) > q.width * q.height * .25;
  let best = null, bv = 1e18;
  for (const [x0, y0] of cand) { const x = Math.max(M, Math.min(innerWidth - bw - M, x0)), y = Math.max(top0, Math.min(innerHeight - bh - M, y0)); const v = hit(x, y) * 10 + hitRooms(x, y) * (moving ? 1e6 : 20) + (el && !moving && hit2(x, y, r) ? 1e9 : 0) + Math.hypot(x + bw / 2 - (r.left + r.width / 2), y + bh / 2 - (r.top + r.height / 2)); if (v < bv) { bv = v; best = [x, y]; } }
  b.style.left = best[0] + 'px'; b.style.top = best[1] + 'px';
  // a sheet the player must answer wins: if the note would sit on it, step aside until the sheet closes
  const mb = $('#modal').hidden ? null : $('#mbox').getBoundingClientRect();
  b.style.visibility = mb && Math.max(0, Math.min(best[0] + bw, mb.right) - Math.max(best[0], mb.left)) * Math.max(0, Math.min(best[1] + bh, mb.bottom) - Math.max(best[1], mb.top)) > 0 ? 'hidden' : '';
}
function tutAllow(kind, v) {
  const st = TUT_STEPS[tut.i]; if (!st) return true;
  const key = kind + (v != null ? ':' + v : '');
  const ok = st.allow && (st.allow.includes(key) || st.allow.includes(kind));
  if (!ok) { SND.play('deny'); const c = $('#coachB'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
  return ok;
}
function tutEvent(ev) {
  if (!tut) return; const st = TUT_STEPS[tut.i]; if (!st) return;
  if (ev === 'win' || (S && S.over === 'win' && st.on === 'win')) { stopCoach(); return; }
  if (st.on === ev || (st.on && ev.startsWith(st.on))) { tut.i++; setTimeout(showCoach, 250); }
  else if (st.on === 'win' && S.over) stopCoach();
  else requestAnimationFrame(placeCoach);
}

/* ---------- automation (tests): one bot step through the same paths as a player ---------- */
async function autoStep(pol) {
  if (!S || busy) return 'busy';
  if (!$('#modal').hidden) {
    const mb = $('#mbox');
    if (S.over) return 'over';
    if (S.pending) {
      const d = AI.decide(S, pol || 'smart');
      if (d.type === 'choose') { const o = mb.querySelector(`.opt[data-k="${d.k}"]`); if (o && !o.disabled) { o.click(); await new Promise(r => setTimeout(r, 50)); while (busy) await new Promise(r => setTimeout(r, 50)); return 'choose'; } }
      if (d.type === 'buy') { const o = mb.querySelector(`.shopi[data-k="${d.k}"]`); if (o && !o.disabled) { o.click(); await new Promise(r => setTimeout(r, 300)); return 'buy'; } }
      const lv = mb.querySelector('#shLeave'); if (lv) { lv.click(); return 'leave'; }
      const any = mb.querySelector('.opt:not(:disabled), .btn.go'); if (any) { any.click(); await new Promise(r => setTimeout(r, 300)); return 'modal'; }
    }
    const ok = mb.querySelector('#ocOk, .btn.go'); if (ok) { ok.click(); return 'ok'; }
    return 'modal?';
  }
  if (S.over) return 'over';
  if (S.pending) { showPending(); return 'pending'; }
  const d = AI.decide(E.clone(Object.assign({}, S, { fx: [] })), pol || 'smart');
  if (!d) return 'none';
  if (d.type === 'roll') { await onRoll(); return 'roll'; }
  if (d.type === 'end') { await onEnd(); return 'end'; }
  if (d.type === 'potion') { await usePotion(d.h); return 'potion'; }
  if (d.type === 'reroll') { E.reroll(S, d.idx); await runFx(); drawAll(); return 'reroll'; }
  if (d.type === 'act') { await doAct(d.a, d.h, d.idx, { path: d.path, target: d.target }); return 'act'; }
  return '?';
}

/* ---------- browser back (iPhone edge swipe, Android back, PC back button) ----------
   While away from the title one extra history entry is kept. Going back closes a closable sheet first, then goes up one screen:
   play → title (the run is saved), setup → title (or the chapter list), lists → title. Choice cards that must be answered stay. */
let guarded = false, ignorePop = 0;
function guard() {
  const away = document.body.dataset.screen !== 'title' || !$('#modal').hidden;
  if (away && !guarded) { try { history.pushState({ scrawl: 1 }, ''); guarded = true; } catch (e) {} }
  // back on the title by the page's own buttons (×, ‹, the logo): drop the extra entry so the next browser back leaves at once
  else if (!away && guarded) { guarded = false; ignorePop++; try { history.back(); } catch (e) { ignorePop = 0; } }
}
function goBack() {
  if (!$('#modal').hidden) { if (modalEsc) { modalEsc(); return true; } return false; }
  if (busy) return false;
  const sc = document.body.dataset.screen;
  if (sc === 'play') { if (mode) { cancelMode(); return true; } saveRun(); stopCoach(); showTitle(); return true; }
  if (sc === 'setup') { SND.play('page'); SU && SU.kind === 'chapter' ? openList('chapters') : showTitle(); return true; }
  if (sc === 'list') { SND.play('page'); showTitle(); return true; }
  return false;
}
window.addEventListener('popstate', () => { if (ignorePop) { ignorePop--; return; } guarded = false; goBack(); guard(); });
new MutationObserver(() => guard()).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });

/* ---------- start ---------- */
I.load(LANG).then(boot);
window.ScrawlApp = { autoStep, goBack, get S() { return S; }, set S(v) { S = v; }, drawAll, showTitle, openSetup, openList, openRules, openSettings, startTutorial, showResults, showPending, enterPlay, onRoll, onEnd, doAct, setLang: async l => { LANG = l; await I.load(l); applyLang(); refreshScreen(); }, meta, pref, get tut() { return tut; } };
})();

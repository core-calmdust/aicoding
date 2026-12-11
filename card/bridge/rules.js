/* コントラクトブリッジ — hands-on rules tour (bridge/rules.js)
   RuleTour pages: an intro (history / how to win / culture), then one idea per page with a small table: tap a seat, tap a
   card, or pick an answer. Card answers are checked with the real engine (engine.js: legal plays, the trick winner, the
   scoring). Tabs above the tour: Rules · Glossary; and the top tabs Rules | Lessons | ▶ Tutorial. Texts: I18N 'r.*', 'g.*'. */
(function () {
'use strict';
const A = window.BrApp, BR = window.BR, $ = s => document.querySelector(s);
const esc = s => A.esc(s), t = (k, v) => A.t(k, v);
const C = BR.C, CS = BR.CS;
// m: seat (tap a seat) · tap (tap a legal card of the hand) · win (tap the winning card of a trick) · opt (pick an answer)
const PAGES = [
  { id: 'team', m: 'seat', a: 2 },
  { id: 'follow', m: 'tap', trick: '7D', hand: '4D KD 3C 9S 5H 10C' },
  { id: 'win', m: 'win', trick: '6C KC 9C AD', tr: 4 },
  { id: 'trump', m: 'win', trick: 'AH KH 2S 4H', tr: 3 },
  { id: 'rank', m: 'opt', opts: ['1H', '1NT', '2C', '1C'], a: 1 },
  { id: 'tricks', m: 'opt', opts: ['3', '6', '9', '10'], a: 2 },
  { id: 'lead', m: 'seat', a: 3, decl: 2 },
  { id: 'dummy', m: 'opt', optKeys: ['o0', 'o1', 'o2'], a: 1 },
  { id: 'hcp', m: 'opt', cards: 'AS KS 4S QH 9H 7H JD 8D 3D 6C 5C 2C 10S', opts: ['9', '10', '11', '12'], a: 1 },
  { id: 'game', m: 'opt', opts: ['2S', '3NT', '4D', '3H'], a: 1 },
  { id: 'down', m: 'opt', optKeys: ['o0', 'o1', 'o2'], a: 2 },
];
const IMG = '../../images/icons/bridge.svg?v=1';
let tour = null, view = 'rules';
const R = (id, k, v) => t('r.' + id + '.' + k, v);
function sizeCards(box, cols, rows) {
  const W = box.clientWidth || 600, H = box.clientHeight || 420;
  const cw = Math.max(W < 520 ? 44 : 30, Math.min(84, W / (cols * 1.08 + .6), H / (rows * 1.4 * 1.32 + 1.4)));
  box.style.setProperty('--cw', cw.toFixed(1) + 'px'); box.style.setProperty('--chh', (cw * 1.4).toFixed(1) + 'px');
}
const card = (id, cls) => Cards.html(id, { cls: 'rc' + (cls ? ' ' + cls : ''), k: 'r' + id });
const row = (ids, cls) => `<span class="pkr-row">${ids.map(id => card(id, cls)).join('')}</span>`;
function trickBox(tr, labels) {
  return `<div class="pkr-board htr-rt"><small>${esc(t('r.ui.trick'))}</small><span class="pkr-row">${tr.map((c, i) => `<span class="rt-tc">${card(c)}<em>${esc(labels[i])}</em></span>`).join('')}</span></div>`;
}
const optLabel = (P, i) => P.optKeys ? R(P.id, P.optKeys[i]) : /^\d$/.test(P.opts[i]) ? P.opts[i] : A.callTxt(BR.parseCall(P.opts[i]));
function setupPage(P, api) {
  const b = api.board, S = n => A.SEATN(n);
  b.classList.add('felt-bg'); b.innerHTML = '';
  const host = document.createElement('div'); host.className = 'pkr htrules brrules'; b.appendChild(host);
  let done = false;
  const good = () => { done = true; A.sfx('ok'); api.ok(esc(R(P.id, 'ok'))); };
  const bad = msg => { A.sfx('bad'); api.ng(esc(msg || R(P.id, 'ng'))); };
  if (P.m === 'seat') {
    const pos = [[50, 84], [13, 50], [50, 16], [87, 50]];
    host.innerHTML = `<div class="pkr-tbl gdr-tbl"><div class="pkr-oval ht-oval"></div>${pos.map(([x, y], s) => `<button type="button" class="pkr-seat gdr-seat" data-s="${s}" style="left:${x}%;top:${y}%"><span class="av">${BR.SEATL[s]}</span><em>${esc(s === 0 ? t('you') : S(s))}${P.decl === s ? ` · ${esc(t('declS'))}` : ''}</em></button>`).join('')}</div>`;
    host.querySelectorAll('[data-s]').forEach(el => el.onclick = () => {
      if (done) return;
      if (+el.dataset.s === P.a) { el.classList.add('right'); good(); } else { el.classList.add('wrong'); setTimeout(() => el.classList.remove('wrong'), 500); bad(); }
    });
    return;
  }
  if (P.m === 'win') {
    const tr = CS(P.trick), labels = [S(1), S(2), S(3), t('you')];
    sizeCards(b, 6, 2);
    const w = BR.winnerOf(tr.map((c, i) => ({ s: i, c })), P.tr < 4 ? P.tr : -1);
    host.innerHTML = trickBox(tr, labels) + (P.tr < 4 ? `<p class="pkr-info">${esc(t('r.ui.trump', { s: BR.SYM[P.tr] }))}</p>` : `<p class="pkr-info">${esc(t('r.ui.nt'))}</p>`);
    host.querySelectorAll('.cd').forEach((el, i) => { el.classList.add('pick-me'); el.onclick = () => {
      if (done) return;
      if (i === w) { el.classList.add('pick'); good(); } else { el.classList.add('wrongc'); setTimeout(() => el.classList.remove('wrongc'), 500); bad(); }
    }; });
    return;
  }
  if (P.m === 'tap') {
    const hand = CS(P.hand), tr = CS(P.trick || '');
    sizeCards(b, Math.max(5.5, hand.length + 1), 3.2);
    const ls = BR.suit(tr[0]), L = hand.filter(c => BR.suit(c) === ls);
    host.innerHTML = trickBox(tr, [S(1)]) + `<div class="pkr-me"><small>${esc(t('r.ui.hand'))}</small>${row(hand, 'pick-me')}</div>`;
    host.querySelectorAll('.pkr-me .cd').forEach(el => el.onclick = () => {
      if (done) return;
      const c = +el.dataset.c;
      if (L.includes(c)) { el.classList.add('pick'); good(); } else { el.classList.add('wrongc'); setTimeout(() => el.classList.remove('wrongc'), 500); bad(); }
    });
    return;
  }
  // opt: (cards) + the question + answer buttons
  const cs = P.cards ? CS(P.cards) : [];
  if (cs.length) sizeCards(b, 8, 2.6);
  host.innerHTML = (cs.length ? `<div class="pkr-me brr-hand"><small>${esc(t('r.ui.hand'))}</small><span class="pkr-row htr-wrap">${cs.map(c => card(c)).join('')}</span></div>` : '') +
    `<p class="pkr-info htr-q">${esc(R(P.id, 'q'))}</p><div class="pkr-opts h gdr-opts">${(P.optKeys || P.opts).map((k, i) => `<button type="button" class="pkr-opt" data-o="${i}"><b>${esc(optLabel(P, i))}</b></button>`).join('')}</div>`;
  host.querySelectorAll('[data-o]').forEach(el => el.onclick = () => {
    if (done) return;
    if (+el.dataset.o === P.a) { el.classList.add('right'); good(); } else { el.classList.add('wrong'); setTimeout(() => el.classList.remove('wrong'), 500); bad(); }
  });
}
function overview() {
  const f = String(t('r.facts')).split('|').filter(Boolean);
  return `<div class="rt-ov"><span class="rt-ov-art">${A.gArt('rubber')}</span><div class="rt-ov-t"><p>${esc(t('r.about'))}</p><ul>${f.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
}
function build() {
  if (tour) return tour;
  const m = document.createElement('div'); m.className = 'rt-mount'; $('#rulesBody').appendChild(m);
  const pages = [{ id: 'intro', title: () => esc(t('title')), body: () => '', html: () => overview() + RuleTour.intro({ img: IMG, origin: esc(t('r.origin')), players: esc(t('r.players')), time: esc(t('r.time')), history: esc(t('r.hist')), win: esc(t('r.howwin')), culture: esc(t('r.cult')), lang: A.LANG }) }];
  PAGES.forEach(P => pages.push({ id: P.id, title: () => esc(R(P.id, 't')), body: () => esc(R(P.id, 'b')), task: () => esc(R(P.id, 'task')), setup: api => setupPage(P, api), teardown() {} }));
  tour = RuleTour.create({ mount: m, store: 'aicoding-bridge-rules', lang: () => A.LANG, aspect: 1.45, grow: true, sound: k => A.sfx(k),
    close: () => A.closeOv('#rulesOverlay'),
    lessons: () => { A.closeOv('#rulesOverlay'); window.BrLessons && BrLessons.open(); },
    play: () => { A.closeOv('#rulesOverlay'); },
    pages });
  tour.mount = m;
  return tour;
}
/* the glossary */
const GLOSS = ['trick', 'follow', 'trump', 'ruff', 'contract', 'declarer', 'dummy', 'lead', 'hcp', 'fit', 'game', 'part', 'slam', 'vul', 'dbl', 'finesse', 'entry', 'stayman', 'transfer', 'blackwood', 'imp', 'rubber'];
function glossHtml() {
  return `<div class="gl-list ht-gl"><p class="lc-lead">${esc(t('gl.lead'))}</p>` + GLOSS.map(k => `<div class="gl-item"><b>${esc(t('g.' + k + '.n'))}</b><p>${esc(t('g.' + k))}</p></div>`).join('') + `</div>`;
}
function tabs() {
  $('#rulesTabs').innerHTML = `<button type="button" data-v="rules" class="${view === 'rules' ? 'sel' : ''}">${esc(t('btn.rules'))}</button><button type="button" data-v="gloss" class="${view === 'gloss' ? 'sel' : ''}">${esc(t('gl.tab'))}</button>`;
  document.querySelectorAll('#rulesTabs [data-v]').forEach(b => b.onclick = () => show(b.dataset.v));
  $('#rulesTop').innerHTML = `<button type="button" class="sel" data-top="rules">${esc(t('btn.rules'))}</button><button type="button" data-top="lessons">${esc(t('btn.lesson'))}</button>` +
    (window.BrTut ? `<button type="button" class="lt-tut" data-tut="1">▶ ${esc(t('tu.tab'))}</button>` : '');
  const tu = document.querySelector('#rulesTop [data-tut]'); if (tu) tu.onclick = () => { if (tour) tour.stop(); A.closeOv('#rulesOverlay'); BrTut.start(); };
  document.querySelector('#rulesTop [data-top="lessons"]').onclick = () => { if (tour) tour.stop(); window.BrLessons && BrLessons.open(); };
}
let glossEl = null;
function show(v, page) {
  view = v || 'rules'; tabs();
  const tr = build();
  if (!glossEl) { glossEl = document.createElement('div'); glossEl.className = 'gl-mount'; $('#rulesBody').appendChild(glossEl); }
  if (view === 'gloss') { tr.stop(); tr.mount.style.display = 'none'; glossEl.style.display = ''; glossEl.innerHTML = glossHtml(); }
  else { glossEl.style.display = 'none'; tr.mount.style.display = ''; tr.open(page || 0); }
}
function open(page, v) {
  try { localStorage.setItem('aicoding-bridge-rules-seen', '1'); } catch (e) {}
  A.openOv('#rulesOverlay');
  requestAnimationFrame(() => show(v || 'rules', page || 0));
}
document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('img,.cd,svg')) e.preventDefault(); });
document.getElementById('btnRules').onclick = () => open();
document.getElementById('rulesOverlay').addEventListener('pointerdown', e => { if (e.target.id === 'rulesOverlay') { if (tour) tour.stop(); A.closeOv('#rulesOverlay'); } });
window.BrRules = { open, PAGES, relang() { if (document.getElementById('rulesOverlay').classList.contains('show')) { tabs(); if (view === 'gloss') glossEl.innerHTML = glossHtml(); else tour.render(); } } };
})();

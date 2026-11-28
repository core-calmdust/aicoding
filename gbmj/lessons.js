/* 国標麻将 — レッスンの画面（gbmj/lessons.js）。中身は ls-data.js、12言語の文は ls-text/<lang>.js。
   大百科のリーチ麻雀のレッスン（mahjong/app.js の lessonGuide・LessonHuman）と同じ作り：決めた局面から本物の卓で1局を打ち、
   手牌の上の案内（顔・名前・レッスン名・得点・やめる・文・ヒント／次へ）で案内役のチュンパイが進める。見た目は riichi/ の .ls-guide。
   違う操作は受け付けず、理由を言ってもう一度。ヒントを見た・1度でも間違えた判断は減点（100点から）、75点以上で合格。
   卓の進行は app.js の startTutorial（チュートリアルと同じ口：gate・botAct・allow・waiting・result・next・stop）。コーチは出さない。 */
(function () {
'use strict';
const A = window.GBApp, D = window.GBLsData, $ = s => document.querySelector(s);
const esc = s => A.esc(s), T = id => GB.T(id);
const FACE = '../images/atlas/av/chun-0.webp';
const lang = () => I18N.lang;
const X = () => D.TX[lang()] || D.TX.en;
const U = (k, v) => { let s = (X().ui && X().ui[k]) || D.TX.en.ui[k] || k; if (v) for (const x in v) s = s.replace('{' + x + '}', v[x]); return s; };
const LT = id => (X().ls && X().ls[id]) || D.TX.en.ls[id];
const CAT = c => (X().cats && X().cats[c]) || D.TX.en.cats[c];
// 選んだ言語の文（ls-text/<lang>.js）を読む
const loaded = { ja: true, en: true };
function loadLang(l) {
  if (loaded[l]) return Promise.resolve();
  return new Promise(res => { const sc = document.createElement('script'); sc.src = 'ls-text/' + l + '.js?v=1'; sc.onload = sc.onerror = () => { loaded[l] = true; res(); }; document.head.appendChild(sc); });
}
// 文の中の {x} は牌の絵（言語によらない）か番の名前
const fill = (s, x) => esc(s).replace('{x}', x == null ? '' : x);
const tileH = t => A.typeImg(t, 'mini');
const choiceH = c => typeof c === 'object' && c.fan ? esc(I18N.fan(c.fan)) : esc(String(c));

// ---------------------------------------------------------------- 1つのレッスン
let L = null;   // { ls, beats, k, n, miss:Set, introDone, introP, quiz, bad, lastGood, done }
function start(ls) {
  loadLang(lang()).then(() => {
    if (L && L.api) L.api.stop();
    const api = { makeRound, begin, gate, botAct, allow, waiting, result, next, stop, noCoach: true };
    L = { ls, api, beats: ls.beats.slice(), n: ls.beats.length, miss: new Set(), introDone: false, introRes: [], bad: null, lastGood: '', done: false, k: 0 };
    A.closeModal();
    A.startTutorial(api);
  });
}
const seedOf = ls => [...ls.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
function makeRound() { return D.makeRound(L.ls, seedOf(L.ls)); }
async function begin() {
  const me = L;
  const pages = LT(me.ls.id).i;
  for (let i = 0; i < pages.length; i++) { await guideWait(pages[i], i === pages.length - 1 ? U('start') : U('next')); if (L !== me) return; }
  me.introDone = true; const rs = me.introRes; me.introRes = []; rs.forEach(f => f());
}
function gate(r, p) {
  const me = L;
  return new Promise(async res => {
    if (!me.introDone) await new Promise(ok => me.introRes.push(ok));
    if (L !== me || me.done) return;   // （最後の判断のあとは卓を進めない）
    if (p === 0 && me.beats[0] && me.beats[0].on === 'quiz') {
      // 問いの前に、捨て牌が河に着いたところを見せて光らせる（ボタンが出る前なので、ここで）
      A.renderAll(); await new Promise(ok => setTimeout(ok, 700)); if (L !== me) return;
      if (r.phase === 'claim' && A.TB) { A.TB.setTileLook(A.TB.tile(r.discard), 'hi'); A.TB.dirty = true; }
      while (me.beats[0] && me.beats[0].on === 'quiz') { await quiz(me.beats[0], r); if (L !== me) return; }
    }
    res();
  });
}
function botAct(r, p) { return D.botAct(r, p); }
const phaseOf = r => r.phase === 'turn' ? 'turn' : 'claim';
function waiting(r) {
  const b = L.beats[0];
  if (!b || b.on !== phaseOf(r) || L.done) {   // 判断のない手番・鳴きは自動（ツモ切り・パス）
    setTimeout(() => { const w = A.UI && A.UI.wait; if (!w) return; w.done(phaseOf(r) === 'claim' ? { type: 'pass' } : { type: 'discard', id: r.drawn != null ? r.drawn : r.P[0].hand[r.P[0].hand.length - 1] }); }, 350);
    return;
  }
  const say = LT(L.ls.id).b[L.ls.beats.length - L.beats.length][0];
  if (L.bad) guide({ text: L.bad, bad: true, hint: true, again: say }); else guide({ text: say, hint: true });
}
function correct(b, a) {
  const ok = b.ok;
  if (ok.d) return a.type === 'discard' && D.P(ok.d).includes(T(a.id));
  if (ok.act === 'hu') return a.type === 'hu';
  return a.type === ok.act;
}
function allow(r, a) {
  const b = L.beats[0];
  if (!b || b.on !== phaseOf(r) || L.done) return true;
  const i = L.ls.beats.length - L.beats.length, txt = LT(L.ls.id).b[i];
  if (correct(b, a)) {
    L.beats.shift(); L.bad = null; clearHint(); A.SND.ok();
    L.lastGood = txt[1];
    if (!L.beats.length && L.ls.end === 'beats') { L.done = true; guideWait(txt[1], U('next'), true).then(() => finish()); }
    else guide({ text: txt[1], good: true });
    return true;
  }
  L.miss.add(b); clearHint(); A.SND.warn && A.SND.warn();
  const x = a.type === 'discard' ? tileH(T(a.id)) : '';
  L.bad = { html: fill(txt[2], x) };
  guide({ text: L.bad, bad: true, hint: true, again: txt[0] });
  return false;
}
// 点の問い：ボタンが出る前に吹き出しで聞く（選択肢はボタン。キー 1〜3）
function quiz(b, r) {
  const me = L, i = me.ls.beats.length - me.beats.length, txt = LT(me.ls.id).b[i];
  return new Promise(res => {
    let bad = null;
    const draw = () => {
      guide({ text: bad || txt[0], bad: !!bad, again: bad ? txt[0] : null, hint: true, choices: b.choices.map(choiceH) });
      document.querySelectorAll('#lsGuide .lg-q button').forEach(btn => btn.onclick = () => pick(+btn.dataset.i));
    };
    const key = e => { if (!document.querySelector('#lsGuide .lg-q') || L !== me) { removeEventListener('keydown', key, true); return; } const n = +e.key; if (n >= 1 && n <= b.choices.length) { e.preventDefault(); e.stopPropagation(); pick(n - 1); } };
    addEventListener('keydown', key, true);
    const pick = async j => {
      if (L !== me) return;
      if (j === b.ans) {
        removeEventListener('keydown', key, true);
        me.beats.shift(); A.SND.ok(); clearHint();
        await guideWait(txt[1], U('next'), true);
        res(); return;
      }
      me.miss.add(b); A.SND.warn && A.SND.warn();
      bad = { html: fill(txt[2], choiceH(b.choices[j])) }; draw();
    };
    draw();
  });
}
function result() { if (!L) return; guide(null); }
// 和了の結果の「次へ」：案内の最後の言葉を読んでから、レッスンの結果
async function next() {
  const me = L; if (!me || me.done) return;
  me.done = true;
  A.closeModal();
  if (me.lastGood) await guideWait(me.lastGood, U('next'), true);
  if (L === me) finish();
}
function stop() { guide(null); clearHint(); }

// ---------------------------------------------------------------- 手牌の上の案内（riichi/ の #lsGuide と同じ作り）
const score = () => Math.round(100 * (L.n - L.miss.size) / L.n);
function guide(o) {
  let el = $('#lsGuide');
  if (!o || !L) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'lsGuide'; $('#game .hud').appendChild(el); }
  el.className = 'ls-guide' + (o.good ? ' good' : '') + (o.bad ? ' bad' : '');
  const body = typeof o.text === 'object' && o.text ? o.text.html : esc(o.text || '');
  const step = L.introDone ? ` ・ ${Math.min(L.n, L.ls.beats.length - L.beats.length + (o.good ? 0 : 1))} / ${L.n}` : '';
  el.innerHTML = `<img class="lg-face" src="${FACE}" alt="">
    <div class="lg-bub"><div class="lg-top"><b>${esc(X().guide || D.TX.en.guide)}</b><small>${esc(LT(L.ls.id).t)}${esc(step)}</small><em class="lg-sc">${esc(U('now', { n: score() }))}</em><button class="lg-quit" id="lgQuit">${esc(U('quit'))}</button></div>
      <p>${body}${o.again ? `<span class="lg-again">${esc(o.again)}</span>` : ''}</p>
      ${o.choices ? `<div class="lg-q">${o.choices.map((c, i) => `<button class="btn" data-i="${i}"><kbd>${i + 1}</kbd>${c}</button>`).join('')}</div>` : ''}
      ${o.hint || o.next ? `<div class="lg-btns">${o.hint ? `<button class="btn" id="lgHint">${esc(U('hint'))}</button>` : ''}${o.next ? `<button class="btn gold" id="lgNext">${esc(o.next)}<kbd>Enter</kbd></button>` : ''}</div>` : ''}</div>`;
  $('#lgQuit').onclick = () => { const ls = L.ls; leave(); };
  const h = $('#lgHint'); if (h) h.onclick = showHint;
  dodge();
}
// 鳴き・和了のボタンが案内の下に出たら、案内を上へ（riichi/ の guideDodge と同じ）
// 案内は鳴き・和了のボタンと、説明している物（鳴ける捨て牌・読む相手の副露）を隠さない：重なるときは、それらを避けた横の空きに
// 幅を詰めて置く（上へ動かすと卓の真ん中を隠すので）。空きが狭すぎるときだけ、ボタンの上へ持ち上げる
function seeRects() {
  const TB = A.TB, r = A.R, out = []; if (!TB || !TB.camera || !r || !L) return out;
  const ids = [];
  if (r.phase === 'claim' && r.discard != null) ids.push(r.discard);
  const b = L.beats[0]; if (b && b.safe) for (const m of r.P[b.safe.seat].melds) ids.push(...m.ids);
  const W = TB.host.clientWidth, H = TB.host.clientHeight;
  for (const id of ids) {
    const g = TB.tiles.get(id); if (!g || !g.visible) continue; let q = null;
    for (const [dx, dz] of [[-.55, -.7], [.55, .7], [-.55, .7], [.55, -.7]]) {
      const v = new THREE.Vector3(g.position.x + dx, g.position.y, g.position.z + dz).project(TB.camera), x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      q = q ? { l: Math.min(q.l, x), t: Math.min(q.t, y), r: Math.max(q.r, x), b: Math.max(q.b, y) } : { l: x, t: y, r: x, b: y };
    }
    if (q) out.push(q);
  }
  return out;
}
function dodge() {
  const g = $('#lsGuide'), a = $('#acts'); if (!g) return;
  for (const k of ['width', 'left', 'transform', 'top', 'bottom']) g.style.removeProperty(k);
  g.style.setProperty('--lgLift', '0px');
  const gr = A.uiRect(g), hit = q => !(q.l >= gr.r || q.r <= gr.l || q.t >= gr.b || q.b <= gr.t);
  const acts = a && a.children.length ? [A.uiRect(a)] : [];
  const sees = seeRects(), avoid = acts.concat(sees).filter(hit);
  if (!avoid.length) return;
  // 名札・顔・右上のアイコン・左上の箱にもかからないように（案内と同じ高さにあるもの）
  const band = q => !(q.t >= gr.b || q.b <= gr.t);
  for (const e of document.querySelectorAll('#game .opp .bf, #game .opp .bt, #mePanel .bf, #mePanel .bt, #game .tbtns, #rbox')) if (e.offsetWidth) { const q = A.uiRect(e); if (band(q)) avoid.push(q); }
  const lp = document.documentElement.classList.contains('lp'), hz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hz')) || 1;
  const me = $('#mePanel .bf'), x0 = me ? A.uiRect(me).r + 10 : 12, x1 = (document.documentElement.classList.contains('rot') ? innerHeight : innerWidth) - 12;
  // 横の空き（避ける物の左右）でいちばん広い所
  const cuts = avoid.map(q => [q.l - 12, q.r + 12]).sort((p, q) => p[0] - q[0]);
  let best = null, x = x0;
  for (const [l, r] of cuts.concat([[x1, x1]])) { if (l - x > (best ? best[1] - best[0] : 0)) best = [x, Math.min(l, x1)]; x = Math.max(x, r); }
  const need = lp ? 300 : 480 * hz;
  if (best && best[1] - best[0] >= need) {
    const w = Math.min(best[1] - best[0], gr.r - gr.l);
    g.style.transform = 'none'; g.style.left = (best[0] + (best[1] - best[0] - w) / 2) + 'px'; g.style.width = w + 'px';
    // 詰めると上へ伸びる：伸びた先で名札・ボタン・説明している物に当たるなら、元の置き場に戻す
    const g1 = A.uiRect(g), f1 = g.querySelector('.lg-face') ? A.uiRect(g.querySelector('.lg-face')) : g1;
    const g2 = { l: Math.min(g1.l, f1.l), t: Math.min(g1.t, f1.t), r: Math.max(g1.r, f1.r), b: Math.max(g1.b, f1.b) }, hit2 = q => !(q.l >= g2.r || q.r <= g2.l || q.t >= g2.b || q.b <= g2.t);
    const obst = acts.concat(sees, [...document.querySelectorAll('#game .opp .bf, #game .opp .bt, #mePanel .bf, #mePanel .bt, #game .tbtns, #rbox')].filter(e => e.offsetWidth).map(e => A.uiRect(e)));
    if (!obst.some(hit2)) return;
    for (const k of ['width', 'left', 'transform']) g.style.removeProperty(k);
  }
  // 次の手：卓の上の方（左上の箱の下）へ。そこで何にも当たらなければ
  if (sees.some(hit)) {
    const rb = A.uiRect($('#rbox')), obst = acts.concat(sees, [...document.querySelectorAll('#game .opp .bf, #game .opp .bt, #mePanel .bf, #mePanel .bt, #game .tbtns, #rbox')].filter(e => e.offsetWidth).map(e => A.uiRect(e)));
    g.style.top = (rb.b + 8) + 'px'; g.style.bottom = 'auto';
    const g1 = A.uiRect(g), f1 = g.querySelector('.lg-face') ? A.uiRect(g.querySelector('.lg-face')) : g1;
    const g2 = { l: Math.min(g1.l, f1.l), t: Math.min(g1.t, f1.t), r: Math.max(g1.r, f1.r), b: Math.max(g1.b, f1.b) };
    if (!obst.some(q => !(q.l >= g2.r || q.r <= g2.l || q.t >= g2.b || q.b <= g2.t))) return;
    g.style.removeProperty('top'); g.style.removeProperty('bottom');
  }
  if (acts.length && hit(acts[0])) g.style.setProperty('--lgLift', Math.ceil(gr.b - acts[0].t + 12) + 'px');
}
new MutationObserver(() => requestAnimationFrame(() => { dodge(); applyHint(); })).observe($('#acts'), { childList: true });
new MutationObserver(() => applyHint()).observe($('#hand'), { childList: true });
function guideWait(text, label, good) {
  return new Promise(res => {
    guide({ text, next: label, good });
    const go = () => { removeEventListener('keydown', key, true); A.SND.pick && A.SND.pick(); res(); };
    const key = e => { if (!document.getElementById('lgNext')) { removeEventListener('keydown', key, true); return; }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(); } };
    addEventListener('keydown', key, true);
    const b = $('#lgNext'); if (b) b.onclick = go;
  });
}
// ヒント：答えの牌・ボタン・選択肢を光らせる（ヒントを見た判断は減点）
let hintOn = null;
function clearHint() { hintOn = null; document.querySelectorAll('.lhint').forEach(e => e.classList.remove('lhint')); }
function showHint() {
  const b = L && L.beats[0]; if (!b) return;
  L.miss.add(b); hintOn = b;
  const sc = document.querySelector('#lsGuide .lg-sc'); if (sc) sc.textContent = U('now', { n: score() });
  applyHint();
}
function applyHint() {
  const b = hintOn; if (!b || !L || L.beats[0] !== b) return;
  if (b.on === 'quiz') { const q = document.querySelector(`#lsGuide .lg-q button[data-i="${b.ans}"]`); if (q) q.classList.add('lhint'); return; }
  if (b.ok.d) { const ts = D.P(b.ok.d); document.querySelectorAll('#hand .hrow .tl[data-id]').forEach(e => { if (ts.includes(T(+e.dataset.id))) e.classList.add('lhint'); }); return; }
  document.querySelectorAll('#acts .ab').forEach(e => { if (e.dataset.role === b.ok.act) e.classList.add('lhint'); });
}

// ---------------------------------------------------------------- 結果
function finish() {
  const me = L; if (!me) return;
  const ls = me.ls, sc = score(), pass = sc >= 75;
  const rec = A.DB.ls = A.DB.ls || {}, old = rec[ls.id] || {};
  rec[ls.id] = { best: Math.max(old.best || 0, sc), pass: !!(old.pass || pass) }; A.save();
  guide(null);
  const i = D.LESSONS.indexOf(ls), nx = D.LESSONS[i + 1];
  const t = LT(ls.id);
  A.modal(`<div class="ls-res ${pass ? 'ok' : ''}"><img class="lr-face" src="${FACE}" alt=""><h3>${esc(pass ? U('pass') : U('fail'))}</h3>
    <div class="lr-sc"><b>${sc}</b><small>/100</small></div><p class="lr-say">${esc(U(sc >= 100 ? 'say100' : pass ? 'sayPass' : 'sayFail'))}</p><p class="lr-t">${esc(t.t)}</p><p class="lr-p">${esc(t.p)}</p><small class="lr-line">${esc(U('line'))}</small>
    <div class="cbtns"><button class="btn" data-a="list">${esc(U('list'))}</button><button class="btn" data-a="again">${esc(U('again'))}</button>${nx ? `<button class="btn gold" data-a="next">${esc(U('nextL'))}</button>` : ''}</div></div>`, 'small lsres', box => {
    box.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'again') return start(ls);
      if (a.dataset.a === 'next') return start(nx);
      leave(true); });
  });
}
// レッスンを出る：大百科から開いたときは大百科（国標麻将の3Dビュー）へ、そうでなければ一覧
function leave(toList) {
  const me = L; L = null; if (me) me.api.stop();
  A.closeModal();
  if (A.fromAtlas) { A.exitGame(); return; }
  A.exitGame(); if (toList !== false) open();
}

// ---------------------------------------------------------------- 一覧（単体ページ：大きさ固定・分類のタブ・カード）
let tab = null;
const fanTiles = ls => { const ts = D.P(ls.pos.me).concat(ls.pos.drawn ? D.P(ls.pos.drawn) : []), pick = ts.filter((x, i) => i % 2 === 0).slice(0, 6), m = (pick.length - 1) / 2;
  return `<span class="gl-fan">${pick.map((x, i) => `<span style="--r:${((i - m) * 7).toFixed(1)}deg;--y:${(Math.abs(i - m) * 3).toFixed(1)}px">${A.typeImg(x, 'mini')}</span>`).join('')}</span>`; };
function open(id) {
  loadLang(lang()).then(() => {
    if (id) { const ls = D.LESSONS.find(x => x.id === id); if (ls) return start(ls); }
    const rec = A.DB.ls || {};
    if (!tab) { const nx = D.LESSONS.find(x => !(rec[x.id] && rec[x.id].pass)); tab = nx ? nx.cat : D.CATS[0]; }
    const draw = box => {
      const list = D.LESSONS.filter(x => x.cat === tab), c = CAT(tab);
      box.querySelector('.gl-tabs').innerHTML = D.CATS.map(k => { const l = D.LESSONS.filter(x => x.cat === k), dn = l.filter(x => rec[x.id] && rec[x.id].pass).length;
        return `<button data-cat="${k}" class="${k === tab ? 'on' : ''}"><b>${esc(CAT(k)[0])}</b><small>${dn}/${l.length}</small></button>`; }).join('');
      box.querySelector('.gl-body').innerHTML = `<p class="gl-desc">${esc(c[1])}</p><div class="gl-cards">${list.map((ls, i) => { const r = rec[ls.id], t = LT(ls.id);
        return `<button class="gl-card${r && r.pass ? ' done' : ''}" data-id="${ls.id}"><span class="gl-no">${i + 1}</span>${fanTiles(ls)}<b>${esc(t.t)}</b><small>${esc(t.p)}</small><em>${r && r.pass ? '✓ ' : ''}${r ? esc(U('best', { n: r.best })) : esc(U('new'))}</em></button>`; }).join('')}</div>`;
    };
    A.modal(`<div class="gl"><div class="gl-h"><img src="${FACE}" alt=""><h3>${esc(U('title'))}</h3><button class="btn" data-x>${esc(A.t('close'))}</button></div><div class="gl-tabs"></div><div class="gl-body"></div></div>`, 'glm', box => {
      draw(box);
      box.addEventListener('click', e => {
        const tb = e.target.closest('[data-cat]'); if (tb) { tab = tb.dataset.cat; draw(box); return; }
        const c = e.target.closest('[data-id]'); if (c) { start(D.LESSONS.find(x => x.id === c.dataset.id)); return; }
        if (e.target.closest('[data-x]')) A.closeModal();
      });
    });
  });
}
function relang() { loadLang(lang()).then(() => { if (L && $('#lsGuide')) { const g = $('#lsGuide'); g.querySelector('.lg-top b').textContent = X().guide; } }); }
window.GBLessons = { open, start, relang, get L() { return L; } };
if (A.renderHome) A.renderHome();
})();

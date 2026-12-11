/* 国標麻将 — ルールコースとレッスンの進め方（gbmj/lessons.js、2026-11-29 ユーザー「国標麻将は日本では知らない人が多いので、ルールとレッスンを拡充」）
   チュートリアル（tutorial.js）と同じ「光の枠＋吹き出し」で、決めた局面の1局を本物の卓で打つ。中身は lesson-data.js（ルールコース）と
   lesson-drills.js（レッスンと練習問題、gbmj/tools/gen-lessons.js が作って検査する）。
   レッスン：{ id, kind:'rule'|'lesson', cat, title, point, stages:[ステージ…] }。ステージ＝1つの局面：
     { pos, steps:[手順…], end:'stop'（最後の手順で止める）|'hand'（和了まで打って結果を見る） }
   pos：me（自分の手。自分の番から始めるなら14枚、最後の1枚がツモ牌）, fl（自分の花牌の数）, dealer（親の席、既定0）, wind（圏風）,
        first（最初に動く席。既定0。1〜3なら、その席が script の最初の牌を捨てて始まる）, melds（自分の副露 [{k:'chi'|'pon', t:'7s'}]）,
        script（{席: ['E','4s',…]} CPU が順に捨てる牌）, draws（{席: ['5s',…]} 順に引く牌。'fl' は花牌）, avoid（CPU の手に入れない牌）,
        kong（['9s',…] 槓・花牌の補充で順に引く牌。'fl' は花牌）, left（山の残りの枚数。0 なら最後のツモのあと）, noHand（手牌を隠す）
   手順：{ k:'info', say, at } | { k:'task', on:'turn'|'claim', say, ok:{ d:'N' } | { act:'hu'|'pass'|'chi'|'pon'|'ankan' }, good, bad, why:{ '牌': 文 }, at }
        | { k:'quiz', say, opts:[…], ans, good, bad } | { k:'result', say }。文は { ja, en }（ほかの12言語は lesson-l10n/ の重ね書きを l10n(lang) で足す。ないものは en）。
   採点：課題とクイズを1回目で正解した数。7割以上で合格（DB.ls[id] = { pass, best }）。 */
(function () {
'use strict';
const A = window.GBApp, $ = s => document.querySelector(s);
const t = (k, v) => I18N.t(k, v), esc = s => A.esc(s);
const P = s => A.parseTiles(s);
const TX = o => !o ? '' : typeof o === 'string' ? o : (o[I18N.lang] || (I18N.lang === 'zh-TW' && o.zh) || o.en || o.ja || '');
const S = (ja, en) => ({ ja, en });
// 画面の言葉は I18N（gbmj/i18n.js・i18n/<lang>.js の ls… キー、14言語）。レッスンの文は lesson-data.js の l10n(lang) で言語ごとの訳を重ねる
const UI_K = { rules: 'lsRules', lesson: 'lsLesson', next: 'next', q: 'lsQ', ex: 'lsEx', done: 'lsDone', pass: 'lsPass', fail: 'lsFail', score: 'lsScore', again: 'lsAgain',
  nextL: 'lsNextL', list: 'lsList', passNote: 'lsPassNote', stayPass: 'lsStay', wrongTurn: 'lsWrong', right: 'lsRight', breakdown: 'lsBreak', none: 'lsNone' };
const U = (k, v) => t(UI_K[k], v);
const l10n = () => window.GBLessonData && GBLessonData.l10n ? GBLessonData.l10n(I18N.lang) : Promise.resolve();
// ---------------------------------------------------------------- 局面
function mkIds() { const used = new Set(); const take = ty => { for (let k = 0; k < 4; k++) if (!used.has(ty * 4 + k)) { used.add(ty * 4 + k); return ty * 4 + k; } throw new Error('lesson: 5th ' + ty); }; take.used = used; return take; }
let LS = null, si = 0, idx = 0, layer = null, on = false, gateRes = null, autoT = 0, okShown = false, wrong = '', hintOn = false, halted = false, resRes = null;
let tries = {}, got = 0, total = 0, botTurns = [0, 0, 0, 0], drawQ = [[], [], [], []], quizPick = -1;
const stage = () => LS && LS.stages[si];
const cur = () => stage() && stage().steps[idx];
function makeRound() {
  const st = stage(), ps = st.pos, take = mkIds(), seed = [...(LS.id + ':' + si)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const first = ps.first || 0;
  document.documentElement.classList.toggle('ls-nohand', !!ps.noHand);   // (払いのクイズなど、手牌と関係のない問題は手を隠す)
  const me = P(ps.me).map(take);
  const melds = (ps.melds || []).map(m => { const b = P(m.t)[0], ts = m.k === 'chi' ? [b, b + 1, b + 2] : [b, b, b]; const ids = ts.map(take); return { k: m.k, t: b, ids, from: m.from ?? 3, got: ids[m.k === 'chi' ? 0 : 2] }; });
  const scr = [0, 1, 2, 3].map(s => (ps.script && ps.script[s] || []).map(x => take(P(x)[0])));
  let flN = 136 + (ps.fl || 0);   // (draws の 'fl'：花牌を引く。補充は山のうしろ＝kong の牌から)
  const dq = [0, 1, 2, 3].map(s => (ps.draws && ps.draws[s] || []).map(x => x === 'fl' ? flN++ : take(P(x)[0])));
  const kq = (ps.kong || []).map(x => x === 'fl' ? flN++ : take(P(x)[0]));   // (槓の補充：山のうしろから引く牌を順に)
  const avoid = new Set(P(ps.avoid || ''));
  const rest = []; for (let x = 0; x < 136; x++) if (!take.used.has(x)) rest.push(x);
  const rnd = GB.rng(seed); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const pick = n => { const out = []; for (let i = 0; i < rest.length && out.length < n; i++) if (!avoid.has(rest[i] >> 2)) out.push(rest.splice(i--, 1)[0]); return out; };
  const r = new GBRound({ rand: GB.rng(seed + 1), dealer: ps.dealer || 0, wind: ps.wind || 0 });
  for (let s = 0; s < 4; s++) { const Q = r.P[s]; Q.melds = []; Q.discards = []; Q.flowers = []; Q.dead = false; Q.penalty = 0; }
  r.P[0].hand = me; r.P[0].melds = melds;
  for (let s = 1; s < 4; s++) { const n = 13 + (s === first ? 1 : 0) - scr[s].length; r.P[s].hand = scr[s].concat(pick(Math.max(0, n))); }
  for (const Q of r.P) Q.hand.sort((a, b) => a - b);
  // 花牌：自分は fl 枚、ほかの席はなし（山にも入れない：思わぬ花の補充で局面が変わらないように）
  for (let k = 0; k < (ps.fl || 0); k++) r.P[0].flowers.push(136 + k);
  // 山：引く順に並べる。並べた牌のうち「その席が引く」ものは、その席の番に前へ回す（draw を包む）
  const front = rest.slice(), queued = dq.flat();
  r.wall = front.concat(queued, kq.slice().reverse()); r.front = 0; r.back = r.wall.length;
  if (ps.left != null) r.front = Math.max(0, r.back - ps.left - kq.length);   // (山の残り：海底・妙手回春の局面)
  drawQ = dq.map(q => q.slice());
  const draw0 = r.draw.bind(r);
  r.draw = (p, fromBack) => {
    if (!fromBack && drawQ[p].length) { const id = drawQ[p].shift(), i = r.wall.indexOf(id, r.front); if (i >= 0 && i < r.back) [r.wall[i], r.wall[r.front]] = [r.wall[r.front], r.wall[i]]; }
    return draw0(p, fromBack);
  };
  r.cur = first; r.phase = 'turn'; r.claimedTurn = false; r.events = []; r.log = []; r.firstTurn = false; r.afterKong = false;
  r.drawn = first === 0 ? me[me.length - 1] : null;
  r.P[0].hand.sort((a, b) => a - b);
  botTurns = [0, 0, 0, 0]; LS._scr = scr;
  return r;
}
function botAct(r, p) {
  if (r.phase !== 'turn') return { type: 'pass' };
  const q = LS._scr[p], k = botTurns[p]++;
  if (q && q[k] != null && r.P[p].hand.includes(q[k])) return { type: 'discard', id: q[k] };
  // 台本のない捨て牌：あなたが鳴けない・上がれない牌から（同じ牌を持っている・同じ色で2つ以内の牌は捨てない）。なければツモ切り
  const h = r.P[p].hand, mine = r.P[0].hand.map(GB.T), near = ty => mine.some(m => m === ty || (ty < 27 && m < 27 && (m / 9 | 0) === (ty / 9 | 0) && Math.abs(m - ty) <= 2));
  const safe = h.filter(id => !near(GB.T(id)));
  const pickId = safe.includes(r.drawn) ? r.drawn : safe.length ? safe[safe.length - 1] : (r.drawn != null && h.includes(r.drawn) ? r.drawn : h[h.length - 1]);
  return { type: 'discard', id: pickId };
}
// ---------------------------------------------------------------- 進み方
const R = () => A.R;
const myTurn = () => R() && R().phase === 'turn' && R().cur === 0 && A.UI && A.UI.wait;
const myClaim = () => R() && R().phase === 'claim' && A.UI && A.UI.wait && A.UI.wait.kind === 'claim';
const live = st => !st ? false : st.k === 'task' ? (okShown || (st.on === 'claim' ? myClaim() : myTurn())) : st.k === 'result' ? !!$('.modal .res') : true;
const blocking = st => st && (st.k === 'info' || st.k === 'quiz' || (st.k === 'task' && okShown));   // (正解の説明を読んでいるあいだは卓を止める)
const lastStop = () => { const S0 = stage(); return S0 && S0.end === 'stop' && idx === S0.steps.length - 1; };
function open(id) { return l10n().then(() => open0(id)); }   // (言語の訳を読んでから)
function open0(id) {
  if (!id && window.GBLessonData) id = GBLessonData.nextOpen(A.DB.ls || {});
  const L = window.GBLessonData && GBLessonData.find(id);
  if (!L) { A.toast(U('none')); return; }
  LS = L; si = 0; idx = 0; on = true; tries = {}; got = 0; total = 0; okShown = false; wrong = ''; hintOn = false; halted = false;
  document.body.classList.add('tu-on');
  A.closeModal();
  A.startLesson(api);
}
function begin() { halted = false; draw(); }
function gate(r, p) {
  return new Promise(res => {
    const st = cur();
    if (!on || !blocking(st)) return res();
    gateRes = res; draw();
  });
}
function release() { const g = gateRes; gateRes = null; if (g) g(); }
function waiting() { draw(); }
const key = () => si + ':' + idx;
function mark(ok) { const k = key(); if (tries[k] == null) { tries[k] = ok ? 1 : 0; total++; if (ok) got++; } }
function allow(r, a) {
  const st = cur();
  if (!st || st.k !== 'task') { if (a.type === 'pass') return true; wrong = U('stayPass'); draw(); return false; }
  if (st.on === 'turn' && r.phase === 'claim') { if (a.type === 'pass') return true; wrong = U('stayPass'); draw(); return false; }
  if (judge(st, a)) {
    mark(true); okShown = true; wrong = ''; hintOn = false; draw(); if (A.SND) A.SND.ok();
    clearTimeout(autoT); if (!lastStop()) autoT = setTimeout(advance, 1900);   // (練習問題の最後の課題は、説明を読んで「次へ」)
    // 最後の手順で止めるステージ：打牌はそのまま通し、止めるのは次へ進むとき
    return true;
  }
  mark(false);
  const ty = a.id != null ? GB.T(a.id) : null;
  const w = st.why && ty != null && (st.why[nameOf(ty)] || st.why[ty]);
  wrong = TX(w || st.bad) || U('wrongTurn'); hintOn = tries[key()] === 0; draw(); if (A.SND && A.SND.warn) A.SND.warn();
  return false;
}
function judge(st, a) {
  const ok = st.ok || {};
  if (ok.act) return a.type === ok.act;
  if (a.type !== 'discard') return false;
  if (ok.d) return P(ok.d).includes(GB.T(a.id));
  return true;
}
const NAMES = (() => { const o = {}; 'mps'.split('').forEach((s, k) => { for (let n = 1; n <= 9; n++) o[k * 9 + n - 1] = n + s; }); ['E', 'S', 'W', 'N', 'P', 'F', 'C'].forEach((h, i) => { o[27 + i] = h; }); return o; })();
const nameOf = ty => NAMES[ty];
function advance() {
  clearTimeout(autoT); okShown = false; wrong = ''; hintOn = false; quizPick = -1;
  const st = stage();
  if (idx + 1 < st.steps.length) { idx++; draw(); const n = cur(); if (!blocking(n)) release(); return; }
  // ステージの終わり
  if (st.end === 'hand' && !(R() && R().phase === 'end')) { idx++; draw(); release(); return; }
  halted = true; release(); if (resRes) { const f = resRes; resRes = null; A.closeModal(); f(); }
}
function next() {   // 吹き出しの「次へ」（info・結果）
  const st = cur();
  if (st && ((st.k === 'task' || st.k === 'quiz') && !okShown)) return;   // (前の問題の「次へ」が残っていても、答える前の問題は飛ばさない)
  if (st && st.k === 'result') { if (resRes) { const f = resRes; resRes = null; A.closeModal(); idx = st ? idx + 1 : idx; f(); } return; }
  advance();
}
function onResult(res) {   // 和了の結果の画面：手順に result があればそれを出し、なければ「次へ」で閉じる
  resRes = res; const st = stage();
  clearTimeout(autoT); okShown = false; wrong = ''; hintOn = false;   // (和了の課題の「正解」からの自動の次へが、結果の吹き出しを飛ばさないように)
  while (idx < st.steps.length && st.steps[idx].k !== 'result') idx++;
  if (idx >= st.steps.length) { st.steps.push({ k: 'result', say: U('breakdown') }); }
  setTimeout(draw, 400);
}
function isHalted() { return halted; }
function nextStage() { si++; idx = 0; halted = false; okShown = false; wrong = ''; quizPick = -1; if (layer) { layer.innerHTML = ''; layer.className = 'tu-layer idle'; } return si < LS.stages.length; }
function hasStage() { return on && LS && si < LS.stages.length; }
function finish() {
  on = false; release(); clearTimeout(autoT);
  const pass = total === 0 || got / total >= .7;
  const D = A.DB; D.ls = D.ls || {}; const o = D.ls[LS.id] || {}; o.best = Math.max(o.best || 0, total ? Math.round(got / total * 100) : 100); if (pass) o.pass = 1; o.t = Date.now(); D.ls[LS.id] = o; A.save();
  summary(pass);
}
/* 次のコース・レッスンへ移るとき、卓を暗くして小さな表題（「ルールコース 3 / 9」「番の狙い方 2 / 11」＋題名）を出し、その下で次を用意してから明ける
   （ユーザー 2026-11-30「ルールコースの切り替え時、他のゲーム同様に暗転して表題」— 大百科の 3D レッスン lessons3d.js の dim と同じ作り・同じ時間） */
let veil = null, veilT = 0;
function veilCard(id) {
  const D = window.GBLessonData, L = D && D.find(id); if (!L) return null;
  if (L.kind === 'rule') { const i = D.RULES.indexOf(L); return { n: U('rules') + ' ' + (i + 1) + ' / ' + D.RULES.length, t: TX(L.title) }; }
  const c = D.CATS.find(x => x.id === L.cat), list = D.lessons().filter(x => x.cat === L.cat);
  return { n: (c ? TX(c.name) : '') + ' ' + (list.indexOf(L) + 1) + ' / ' + list.length, t: TX(L.title) };
}
function veilTo(id) {
  const host = document.getElementById('root'), card = veilCard(id);   // (解説の吹き出し .tu-layer と同じ #root に、その上の重なりで)
  if (!host || !card || matchMedia('(prefers-reduced-motion: reduce)').matches) { open(id); return; }
  clearTimeout(veilT); if (veil) veil.remove();
  veil = document.createElement('div'); veil.className = 'ls-veil';
  const W = host.clientWidth, PC = W >= 700, fT = PC ? Math.round(Math.min(60, Math.max(34, W * .042))) : Math.round(Math.min(34, Math.max(28, W * .08))), fN = Math.round(fT * .5);
  veil.innerHTML = `<div class="lv-c" style="max-width:${PC ? 80 : 92}%"><div class="lv-n" style="font-size:${fN}px">${esc(card.n)}</div><div class="lv-t" style="font-size:${fT}px">${esc(card.t)}</div></div>`;
  host.appendChild(veil); void veil.offsetWidth; veil.classList.add('on');
  setTimeout(() => {
    open(id);
    veilT = setTimeout(() => { const v = veil; if (!v) return; v.classList.remove('on'); v.classList.add('off'); veil = null; setTimeout(() => v.remove(), 450); }, 1600 + 300);   // (次の局面の用意を待って、表題を 1.6 秒見せる)
  }, 280);
}

function summary(pass) {
  if (layer) layer.remove(); layer = null;
  const nx = window.GBLessonData && GBLessonData.after(LS.id);
  const h = `<div class="ls-sum"><h3>${esc(total ? (pass ? U('pass') : U('fail')) : U('done'))}</h3><p class="ls-t">${esc(TX(LS.title))}</p>${total ? `<p class="ls-s">${esc(U('score', { n: got, m: total }))}</p><p class="dim">${esc(U('passNote'))}</p>` : ''}
    <div class="btns ls-sbtn"><button class="btn" data-list>${esc(U('list'))}</button><button class="btn" data-again>${esc(U('again'))}</button>${nx ? `<button class="btn pri gold" data-next>${esc(U('nextL'))}</button>` : ''}</div></div>`;
  A.modal(h, 'small', box => {
    box.querySelector('[data-again]').onclick = () => { A.closeModal(); open(LS.id); };
    const n = box.querySelector('[data-next]'); if (n) n.onclick = () => { A.closeModal(); veilTo(nx); };
    const l = box.querySelector('[data-list]'); if (l) l.onclick = () => { const L0 = LS; A.closeModal(); stop(); A.exitGame(); room(L0 && L0.kind === 'lesson' ? 'l' : 'r', L0 && L0.cat); };   // (一覧へ：ルール・レッスンの部屋へ戻る)
  });
}
function stop() { document.documentElement.classList.remove('ls-nohand'); document.body.classList.remove('tu-on'); on = false; clearTimeout(autoT); release(); if (layer) layer.remove(); layer = null; const md = $('#modal'); if (md) md.classList.remove('tu-side'); }
// ---------------------------------------------------------------- 光の枠と吹き出し（tutorial.js と同じ作り）
function rectOf(x) {
  if (typeof x === 'function') x = x();
  if (!x) return null;
  if (x === 'hand') x = '#hand .hrow';
  if (typeof x === 'string' && x[0] !== '#' && x[0] !== '.') {   // 牌の名前：自分の手のその牌
    const tys = P(x), els = [...document.querySelectorAll('#hand .tl[data-id]')].filter(e => tys.includes(+e.dataset.id >> 2));
    if (!els.length) return null; const rs = els.map(e => A.uiRect(e)); return { l: Math.min(...rs.map(r => r.l)), t: Math.min(...rs.map(r => r.t)), r: Math.max(...rs.map(r => r.r)), b: Math.max(...rs.map(r => r.b)) };
  }
  if (typeof x === 'string') { const el = $(x); if (!el || !el.offsetWidth) return null; return A.uiRect(el); }
  return null;
}
function tileRow(s) { return `<span class="ls-row">${P(s).map(x => A.typeImg(x, 'mini')).join('')}</span>`; }
function rich(s) {   // 文の中の［123m 456p］（英語などは [123m 456p] も）を牌の絵に。牌の書き方でないもの（［567］など）はそのまま
  let h = esc(s);
  // アラビア語（右から左）：英語の番の名前（＋点）を <bdi> で区切り、「名前 点、名前 点」の並びとかっこが右から左に正しく並ぶように（2026-11-30）
  if (document.documentElement.dir === 'rtl') h = h.replace(/[［\[][^］\]]*[］\]]|([A-Za-z][A-Za-z'’\-\/ ]*[A-Za-z](?: \d+)?)/g, (m, w) => w ? '<bdi>' + w + '</bdi>' : m);
  return h.replace(/[［\[]([^］\]]+)[］\]]/g, (m, g) => /^\s*(?:(?:\d+[mps]|[ESWNPFC]+)\s*)+$/.test(g) ? tileRow(g) : m);
}
function draw() {
  if (!on) { if (layer) layer.remove(); layer = null; return; }
  const st = cur(); if (!st) { if (layer) { layer.innerHTML = ''; layer.className = 'tu-layer idle'; } return; }
  if (!layer) { layer = document.createElement('div'); layer.className = 'tu-layer'; $('#root').appendChild(layer); }
  if (!live(st)) { layer.innerHTML = ''; layer.className = 'tu-layer idle'; return; }
  layer.className = 'tu-layer';
  const side = st.k === 'result' && (document.documentElement.classList.contains('lp') || innerWidth >= 1200);   // (PC の広い画面も、結果の表は左・吹き出しは右に並べて重ねない)
  const md = $('#modal'); if (md) md.classList.toggle('tu-side', side);
  const W = $('#root').offsetWidth, H = $('#root').offsetHeight, pad = 8;
  let at = (st.at || []).slice();
  if (st.k === 'task' && hintOn && st.ok && st.ok.d) at = at.concat([st.ok.d]);
  if (st.k === 'task' && st.on === 'claim') at.push('#acts');
  if (st.k === 'result') at.push('.modal .fans');
  const rings = at.map(rectOf).filter(Boolean).map(r => ({ l: r.l - pad, t: r.t - pad, r: r.r + pad, b: r.b + pad }));
  const sees = (st.k === 'task' ? ['#hand'] : st.k === 'result' ? ['.modal .rhand'] : []).map(rectOf).filter(Boolean);
  const holes = rings.map(r => `<rect x="${r.l}" y="${r.t}" width="${r.r - r.l}" height="${r.b - r.t}" rx="14" fill="black"/>`).join('');
  const nSt = LS.stages.length, head = LS.kind === 'rule' ? U('rules') : U('lesson');
  const prog = LS.kind === 'lesson' ? `${U('q')} ${si + 1} / ${nSt}` : nSt > 1 ? `${si === 0 ? '' : U('q') + ' '}${si === 0 ? U('ex') : si + ' / ' + (nSt - 1)}` : `${idx + 1} / ${stage().steps.length}`;   // (練習問題のレッスンは全部が問題。お手本はルールコースだけ)
  const okLine = okShown ? `<p class="tu-ok">${rich(TX(st.good) || U('right'))}</p>` : '';
  const wrongLine = wrong ? `<p class="tu-no">${rich(wrong)}</p>` : '';
  let body = `<p>${rich(TX(st.say))}</p>`;
  if (st.k === 'quiz') body += `<div class="ls-opts">${st.opts.map((o, i) => `<button class="btn${quizPick === i ? (i === st.ans ? ' ok' : ' no') : ''}" data-opt="${i}"${okShown ? ' disabled' : ''}>${rich(TX(o))}</button>`).join('')}</div>`;
  const btn = (st.k === 'info' || st.k === 'result' || (st.k === 'quiz' && okShown) || (st.k === 'task' && okShown && lastStop())) ? `<div class="btns"><button class="btn pri" data-next>${esc(U('next'))}</button></div>` : '';
  layer.innerHTML = `<svg class="tu-veil" width="${W}" height="${H}"><defs><mask id="lsM"><rect width="${W}" height="${H}" fill="white"/>${holes}</mask></defs><rect width="${W}" height="${H}" fill="rgba(20,6,10,${st.k === 'info' || st.k === 'quiz' ? .45 : .28})" mask="url(#lsM)"/></svg>`
    + rings.map(r => `<i class="tu-ring" style="left:${r.l}px;top:${r.t}px;width:${r.r - r.l}px;height:${r.b - r.t}px"></i>`).join('')
    + `<div class="tu-bub ls-bub${st.center || (st.k === 'info' && !rings.length) || st.k === 'quiz' ? ' center' : ''}"><div class="tu-top"><img class="ls-g" src="../../images/atlas/av/chun-0.webp" alt=""><b>${esc(head)}</b><em class="ls-n">${esc(TX(LS.title))}</em><span>${esc(prog)}</span><button class="tu-x" data-x aria-label="close">×</button></div>${body}${wrongLine}${okLine}${btn}</div>`;
  const b = layer.querySelector('.tu-bub');
  if (side) { b.classList.add('side'); b.style.left = (document.documentElement.dir === 'rtl' ? 10 : W - b.offsetWidth - 10) + 'px'; b.style.top = Math.max(8, (H - b.offsetHeight) / 2) + 'px'; }   // (右から左の言語は結果の表が右、吹き出しは左)
  if (!b.classList.contains('center') && !side) {
    const bw = b.offsetWidth, bh = b.offsetHeight, avoid = rings.concat(sees);
    const box0 = rings[0] || { l: W / 2, t: H / 2, r: W / 2, b: H / 2 };
    const cand = [[box0.l, box0.t - bh - 18], [W / 2 - bw / 2, 70], [box0.r + 18, box0.t], [box0.l - bw - 18, box0.t], [W - bw - 16, 80], [16, 80], [W - bw - 16, H / 2 - bh / 2], [16, H / 2 - bh / 2]];
    const hit = (x, y) => avoid.some(a => x < a.r && x + bw > a.l && y < a.b && y + bh > a.t);
    let pos = null;
    for (const [x0, y0] of cand) { const x = Math.max(12, Math.min(W - bw - 12, x0)), y = Math.max(64, Math.min(H - bh - 12, y0)); if (!hit(x, y)) { pos = [x, y]; break; } }
    if (!pos) { b.classList.add('wide'); const bw2 = b.offsetWidth, bh2 = b.offsetHeight; pos = [Math.max(12, W / 2 - bw2 / 2), Math.max(64, Math.min(H - bh2 - 12, (rings[0] ? rings[0].t : H) - bh2 - 18))]; }
    b.style.left = pos[0] + 'px'; b.style.top = pos[1] + 'px';
  }
  const nx = layer.querySelector('[data-next]'); if (nx) nx.onclick = next;
  layer.querySelector('[data-x]').onclick = () => { const L0 = LS; stop(); A.exitGame(); room(L0 && L0.kind === 'lesson' ? 'l' : 'r', L0 && L0.cat); };   // (やめたら部屋へ戻る)
  layer.querySelectorAll('[data-opt]').forEach(o => o.onclick = () => {
    if (okShown) return; const i = +o.dataset.opt; quizPick = i;
    if (i === st.ans) { mark(true); okShown = true; wrong = ''; if (A.SND) A.SND.ok(); }
    else { mark(false); const w = st.why && st.why[i]; wrong = TX(w || st.bad) || U('wrongTurn'); if (A.SND && A.SND.warn) A.SND.warn(); }
    draw();
  });
}
addEventListener('resize', () => { if (on) draw(); });
addEventListener('keydown', e => { if (!on || !layer) return; if ((e.key === 'Enter' || e.key === 'ArrowRight') && layer.querySelector('[data-next]')) { e.preventDefault(); next(); } });
setInterval(() => { if (on && layer && !layer.classList.contains('idle')) { const st = cur(); if (st && st.k === 'task') draw(); } }, 900);
const api = { makeRound, begin, gate, botAct, allow, waiting, next, stop, onResult, halted: isHalted, nextStage, hasStage, finish, get coach() { return !!(LS && LS.coach); } };

/* ---------------------------------------------------------------- ルール・レッスンの部屋（ユーザー 2026-11-30：ホームから一覧を見て選べるように。
   リーチ麻雀の openLessons（card/mahjong/app.js、lx-）と同じ組み立て：左に案内役（チュン）と一言・全体の進み具合の輪、右に大きな2つのタブ。
   ルール＝金の線でつないだメダルの道（g1 → チュートリアル → g2〜g9 → 番種図鑑。合格は金に✓、次の1つが光る）。
   レッスン＝カテゴリのタブ（色・合格数）、説明、手牌の扇・題名・要点・星（合格★、最高90以上★★、100★★★）の漆のカード。見た目は app.css の gx-） */
let rmTab = null, rmCat = 'plan';
const CAT_COL = { plan: '#b3283c', eff: '#1f7a60', count: '#2f6fb0', wait: '#c27a12', call: '#7a4bb0', pay: '#c0407a' };
const IC_R = '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/></svg>';
const IC_L = '<svg viewBox="0 0 24 24"><path d="M12 4L2 9l10 5 10-5z"/><path d="M6 11.5V17c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5"/></svg>';
const IC_TUT = '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>';
const IC_DEX = '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h7"/></svg>';
const stars = r => !r ? 0 : r.best >= 100 && r.pass ? 3 : r.best >= 90 && r.pass ? 2 : r.pass ? 1 : 0;
const starRow = n => `<span class="gx-st">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
function fanOf(ls) {
  const st = ls.stages && ls.stages[0], ty = st && st.pos && st.pos.me ? P(st.pos.me) : [];
  const pick = (ty.length ? ty : [0, 1, 2, 12, 13, 14, 24]).filter((x, i) => i % 2 === 0).slice(0, 7), m = (pick.length - 1) / 2;
  return `<span class="gx-fan">${pick.map((x, i) => `<span class="gx-ft" style="--r:${((i - m) * 7).toFixed(1)}deg;--y:${(Math.abs(i - m) * 3).toFixed(1)}px">${A.typeImg(x)}</span>`).join('')}</span>`;
}
function room(tab, cat) { return l10n().then(() => room0(tab, cat)); }   // (言語の訳を読んでから一覧を描く)
function room0(tab, cat) {
  const D = window.GBLessonData; if (!D) { A.toast(t('soon')); return; }
  const DB = A.DB, rec = DB.ls || {}, R = D.RULES, LL = D.lessons(), tutDone = !!(DB.tut && DB.tut.done);
  const passN = l => l.filter(x => rec[x.id] && rec[x.id].pass).length;
  const rDone = passN(R) + (tutDone ? 1 : 0), rAll = R.length + 1, done = rDone + passN(LL), all = rAll + LL.length;
  if (tab) rmTab = tab; if (!rmTab) rmTab = rDone < rAll ? 'r' : 'l';
  if (cat && D.CATS.some(c => c.id === cat)) rmCat = cat;
  const say = t(rDone === 0 ? 'lxSay0' : rDone < rAll ? 'lxSay1' : done < all ? 'lxSay2' : 'lxSay3');
  const C = 2 * Math.PI * 34, ring = `<svg viewBox="0 0 80 80" class="gx-ring"><circle cx="40" cy="40" r="34" class="bg"/><circle cx="40" cy="40" r="34" class="fg" stroke-dasharray="${(C * (all ? done / all : 0)).toFixed(1)} ${C.toFixed(1)}"/></svg>`;
  // ルールの道：g1・チュートリアル・g2〜g9・番種図鑑
  const road0 = [{ id: R[0].id, n: 1, title: TX(R[0].title), point: TX(R[0].point), done: !!(rec[R[0].id] && rec[R[0].id].pass), r: rec[R[0].id] },
    { id: 'tut', ic: IC_TUT, title: t('mTut'), point: t('mTutS'), done: tutDone }]
    .concat(R.slice(1).map((x, i) => ({ id: x.id, n: i + 2, title: TX(x.title), point: TX(x.point), done: !!(rec[x.id] && rec[x.id].pass), r: rec[x.id] })))
    .concat([{ id: 'dex', ic: IC_DEX, title: t('mDex'), point: t('mDexS'), dex: true }]);
  const nx = road0.find(x => !x.dex && !x.done);
  const half = Math.ceil(road0.length / 2);
  const road = `<ol class="gx-road" style="--rows:${half}">${road0.map((x, i) => `<li class="gx-node${x.done ? ' done' : ''}${x === nx ? ' next' : ''}${x.dex ? ' gx-dex' : ''}${i === half - 1 || i === road0.length - 1 ? ' end' : ''}" data-id="${x.id}" tabindex="0">
    <span class="gx-med">${x.ic ? `<i class="ic">${x.ic}</i>` : `<b>${x.n}</b>`}${x.done ? '<i class="ck">✓</i>' : ''}</span>
    <span class="gx-nt"><span class="gx-nh"><b dir="auto">${esc(x.title)}</b>${x.r !== undefined ? starRow(stars(x.r)) : ''}</span><small dir="auto">${esc(x.point)}</small></span></li>`).join('')}</ol>`;
  const list = LL.filter(x => x.cat === rmCat), C0 = D.CATS.find(c => c.id === rmCat) || D.CATS[0];
  const cats = `<div class="gx-cats">${D.CATS.map(c => { const l = LL.filter(x => x.cat === c.id);
    return `<button class="${c.id === rmCat ? 'on' : ''}" data-cat="${c.id}" style="--cc:${CAT_COL[c.id] || '#a3283a'}"><i></i>${esc(TX(c.name))}<small>${passN(l)}/${l.length}</small></button>`; }).join('')}</div>`;
  const cards = `<p class="gx-cdesc" style="--cc:${CAT_COL[rmCat]}">${esc(TX(C0.desc))}</p><div class="gx-cards${list.length > 6 ? ' c4' : ''}">${list.map((ls, i) => { const r = rec[ls.id];
    return `<button class="gx-card${r && r.pass ? ' done' : ''}" data-id="${ls.id}" style="--cc:${CAT_COL[ls.cat] || '#a3283a'}"><span class="gx-no">${String(i + 1).padStart(2, '0')}</span><i class="gx-qn">${esc(t('lxQn', { n: ls.stages.length }))}</i>${fanOf(ls)}
      <b dir="auto">${esc(TX(ls.title))}</b><small dir="auto">${esc(TX(ls.point))}</small><span class="gx-ft2">${starRow(stars(r))}<em>${r ? esc(t('lxBest', { n: r.best || 0 })) : esc(t('lxNew'))}</em></span></button>`; }).join('')}</div>`;
  const html = `<div class="gx">
    <aside class="gx-side"><div class="gx-say"><b>${esc(t('lxGuide'))}</b>${esc(say)}</div><img class="gx-art" src="../../images/atlas/av/chun-0.webp" alt="" draggable="false">
      <div class="gx-prog">${ring}<span><b>${done}</b><small>/ ${all}</small></span><em>${esc(t('lxPassed'))}</em></div></aside>
    <div class="gx-main"><header class="gx-h"><img class="gx-mini" src="../../images/atlas/av/chun-0.webp" alt=""><b class="gx-tt">${esc(t('lxT'))}</b><span class="gx-pm"><b>${done}</b>/${all}</span><button class="gx-x" data-a="close" aria-label="${esc(t('close'))}">✕</button></header>
      <nav class="gx-tabs"><button class="${rmTab === 'r' ? 'on' : ''}" data-tab="r">${IC_R}<span><b>${esc(t('lxRules'))}</b><small>${rDone} / ${rAll}</small></span></button>
        <button class="${rmTab === 'l' ? 'on' : ''}" data-tab="l">${IC_L}<span><b>${esc(t('lxLessons'))}</b><small>${passN(LL)} / ${LL.length}</small></span></button></nav>
      <div class="gx-body">${rmTab === 'r' ? `<p class="gx-cdesc">${esc(t('lxCourseD'))}</p>${road}` : cats + cards}</div></div></div>`;
  // タブ・カテゴリの切り替えは箱の中身だけ（箱の出る動きは最初だけ：リーチ麻雀と同じ）
  const m = $('#modal'), cur = !m.hidden && m.classList.contains('gxm') && m.querySelector('.mbox');
  if (cur) { cur.innerHTML = html; return; }
  const b = A.modal(html, 'gxm');
  b.addEventListener('click', e => {
    const tb = e.target.closest('[data-tab]'), ct = e.target.closest('[data-cat]'), c = e.target.closest('.gx-card, .gx-node'), x = e.target.closest('[data-a=close]');
    if (tb) { A.SND && A.SND.pick && A.SND.pick(); room(tb.dataset.tab); }
    else if (ct) { A.SND && A.SND.pick && A.SND.pick(); room('l', ct.dataset.cat); }
    else if (c) { const id = c.dataset.id; A.SND && A.SND.pick && A.SND.pick();
      if (id === 'tut') { A.closeModal(); if (window.GBTutorial) GBTutorial.open(); }
      else if (id === 'dex') { A.closeModal(); A.openDex(); }
      else open(id); }
    else if (x) { A.closeModal(); }
  });
  b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('gx-node')) { e.preventDefault(); e.target.click(); } });
}
function relang() { return l10n().then(() => { if (on) draw(); const m = $('#modal'); if (m && !m.hidden && m.classList.contains('gxm')) room0(); }); }   // (言語を切り替えたとき)
window.GBLessons = { open, room, relang, l10n: lang => window.GBLessonData ? GBLessonData.l10n(lang || I18N.lang) : Promise.resolve(), _api: api, S, _state: () => ({ id: LS && LS.id, si, idx, on, st: cur(), got, total }) };
})();

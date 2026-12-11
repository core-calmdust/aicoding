/* 消えた所蔵品 — hands-on rules tour (vanished/rules.js)
   RuleTour pages: an intro, then one idea per page with a small task — cross your own cards off the notebook, walk (and use
   a secret passage) on the museum map, ask a question, find who answers, choose the card you show, read a card shown to
   someone else, and accuse. Texts: I18N keys 'r.*'. */
(function () {
'use strict';
const A = window.VnApp, VN = window.VN, $ = s => document.querySelector(s);
const esc = s => A.esc(s), t = (k, v) => A.t(k, v);
const R = (id, k, v) => t('r.' + id + '.' + k, v);
const C = id => VN.CID[id], N = p => A.nameOf(p), CN = c => A.cardName(c);
const CSS = `
.vr{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px;background:radial-gradient(120% 100% at 50% 0%,#24304a,#10141d);border-radius:12px;color:#efe7d6;overflow:hidden}
.vr-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.vr .vc{--cw:clamp(46px,min(calc(var(--rt-bw,400px) * .15),calc(var(--rt-bh,400px) * .24)),96px)}
.vr .vc.sm{--cw:clamp(40px,min(calc(var(--rt-bw,400px) * .135),calc(var(--rt-bh,400px) * .21)),74px)}
.vr .vc.xs{--cw:clamp(32px,min(calc(var(--rt-bw,400px) * .1),calc(var(--rt-bh,400px) * .16)),58px)}
.vr-in{display:flex;flex-direction:column;align-items:center;gap:inherit;transform-origin:50% 50%;width:100%}
.vr-in > *{flex:none}
.vr-g{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0}
.vr.duo .vr-in{flex-direction:row;justify-content:center;gap:14px}
.vr.duo .vr-g{flex:0 1 auto;max-width:62%}
.vr.duo .vr-seats{width:auto}
.vr.duo .vr-g.seats{max-width:none;flex:1 1 auto}
.vr.duo .vr-hand{flex-wrap:nowrap}
.vr.duo .vr-seat .vc > b{display:none}
.vr.duo .vr-seat .vc{--cw:clamp(30px,calc(var(--rt-bh,400px) * .17),46px)}
.vr.tiles .vr-row{gap:6px}
.vr.duo .vr-q{font-size:12.5px}
.vr.duo .vr-note{font-size:11.5px}
.vr.duo .vr-g.trio .vr-row{flex-direction:column;flex-wrap:nowrap;gap:5px}
.vr.tiles .vr-pick .vc > b{display:none}
.vr.tiles .vr-pick .vc{--cw:clamp(34px,min(calc(var(--rt-bw,400px) * .125),calc(var(--rt-bh,400px) * .25)),64px)}
.vr.tiles .vr-pick .vc .vc-art{margin:4px}
.vr-pick{padding:0;border:0;background:none;cursor:pointer;border-radius:9px;position:relative;transition:transform .12s}
.vr-pick:hover{transform:translateY(-2px)}
.vr-pick.sel .vc{box-shadow:0 0 0 3px #dcb468,0 0 16px rgba(220,180,104,.6)}
.vr-pick.x .vc{filter:saturate(.2) brightness(.55)}
.vr-pick.x::after{content:'✕';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 34px sans-serif;color:#ff8f80;text-shadow:0 2px 6px #000}
.vr-pick.bad{animation:vrshake .4s}
@keyframes vrshake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.vr-lab{font-size:12px;letter-spacing:.1em;color:#dcb468;font-weight:700}
.vr-q{font:600 14px 'Shippori Mincho B1',serif;color:#f3dfae;text-align:center;line-height:1.6;margin:0}
.vr-map{position:relative;width:min(100%,calc(var(--rt-bh,400px) - 20px));aspect-ratio:1;border-radius:8px;overflow:hidden;box-shadow:0 0 0 1px rgba(220,180,104,.35)}
.vr-map img{position:absolute;inset:0;width:100%;height:100%}
.vr-room{position:absolute;border:0;background:none;padding:0;cursor:pointer;border-radius:3px}
.vr-room:hover{box-shadow:inset 0 0 0 3px rgba(246,215,140,.7)}
.vr-room.ok{box-shadow:inset 0 0 0 4px #8fe3b8,inset 0 0 40px rgba(143,227,184,.5)}
.vr-room.ng{box-shadow:inset 0 0 0 4px #ff8f80}
.vr-map{container-type:inline-size}
.vr-map.small .vr-room span:not(.on){display:none}
.vr-room span{position:absolute;left:50%;top:5%;transform:translateX(-50%);font:700 max(8px,3.4cqw) sans-serif;color:#f6ecd4;background:rgba(18,20,30,.8);padding:2px 7px;border-radius:99px;white-space:nowrap}
.vr-pawn{position:absolute;width:8%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 50% 35%,#f8e1a6,#c0913f);box-shadow:0 0 0 2px #fff3cf,0 3px 8px rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font:800 9px sans-serif;color:#2a1e0c;transition:left .5s,top .5s}
.vr-seats{display:flex;flex-direction:column;gap:6px;width:min(100%,460px)}
.vr-seat{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;background:rgba(0,0,0,.25);border:1px solid rgba(220,180,104,.15);color:inherit;font:inherit;cursor:default;text-align:start}
button.vr-seat{cursor:pointer}button.vr-seat:hover{border-color:#dcb468}
.vr-seat.ok{border-color:#8fe3b8;background:rgba(143,227,184,.12)}
.vr-seat.ng{border-color:#ff8f80;animation:vrshake .4s}
.vr-seat > b{font-size:clamp(12px,calc(var(--rt-bw,400px) * .03),16px);min-width:5.5em}
.vr-seat .vr-hand{display:flex;gap:4px;flex-wrap:wrap}
.vr-seat .vc{--cw:clamp(34px,calc(var(--rt-bw,400px) * .11),62px)}
.vr-seat .vc > b{font-size:9.5px;min-height:2.2em}
.vr-nb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;width:min(100%,520px)}
.vr .vc.dim{opacity:.4}
.vr-note{font-size:12.5px;color:#c9c2b2;text-align:center;line-height:1.6;margin:0;max-width:520px}
`;
function css() { if ($('#vr-css')) return; const s = document.createElement('style'); s.id = 'vr-css'; s.textContent = CSS; document.head.appendChild(s); }
const small = host => host.clientHeight < 300, wide = host => small(host) && host.clientWidth > host.clientHeight * 1.35;
const pick = (c, cls) => `<button type="button" class="vr-pick ${cls || ''}" data-c="${c}">${A.cardHtml(c, { cls: 'sm' })}</button>`;
const ava = p => A.avaHtml(p, 'sm');

const PAGES = [
  // your own cards are not in the case file: cross them off
  { id: 'cross', setup(api, host) {
    const hand = [C('guard'), C('donor'), C('senet')], need = new Set(hand.filter(c => c < 6)), done = new Set();
    const draw = () => {
      host.innerHTML = `<div class="vr"><span class="vr-lab">${esc(t('hand'))}</span><div class="vr-row">${hand.map(c => A.cardHtml(c, { cls: 'sm' })).join('')}</div>` +
        `<span class="vr-lab">${esc(t('kind.0'))}</span><div class="vr-row">${VN.OF[0].map(c => pick(c, done.has(c) ? 'x' : '')).join('')}</div></div>`;
      host.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
        const c = +b.dataset.c; if (done.has(c)) return;
        if (!need.has(c)) { b.classList.add('bad'); A.sfx('bad'); api.ng(esc(R('cross', 'ng', { c: CN(c) })), { reset: false }); return; }
        done.add(c); A.sfx('sel'); draw();
        if (done.size === need.size) api.ok(esc(R('cross', 'ok')));
      });
    };
    draw();
  } },
  // walking: one step to a neighbouring room, or a secret passage between opposite corners
  { id: 'walk', setup(api, host) {
    let at = 2, ok = false;
    const draw = () => {
      const zones = [...Array(9).keys()].map(r => { const [x, y] = A.roomXY(r); return `<button type="button" class="vr-room" data-r="${r}" style="left:${(x - .1425) * 100}%;top:${(y - .1425) * 100}%;width:28.5%;height:28.5%"><span${r === at || r === 6 ? ' class="on"' : ''}>${esc(CN(VN.roomCard(r)))}</span></button>`; }).join('');
      const [px, py] = A.roomXY(at);
      host.innerHTML = `<div class="vr"><div class="vr-map${Math.min(host.clientWidth, host.clientHeight - 20) < 280 ? ' small' : ''}"><img src="img/board-s.webp" alt="">${zones}<span class="vr-pawn" style="left:${px * 100}%;top:${(py + .05) * 100}%">${esc(t('you.s'))}</span></div></div>`;
      host.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
        if (ok) return; const r = +b.dataset.r;
        if (r === 6) { ok = true; at = 6; A.sfx('step'); draw(); host.querySelector('[data-r="6"]').classList.add('ok'); api.ok(esc(R('walk', 'ok'))); return; }
        b.classList.add('ng'); A.sfx('bad'); setTimeout(() => b.classList.remove('ng'), 600);
        api.ng(esc(VN.ADJ[at].includes(r) ? R('walk', 'near', { r: CN(VN.roomCard(r)) }) : R('walk', 'far')), { reset: false });
      });
    };
    draw();
  } },
  // a question: the room is where you stand; choose a culprit and an exhibit still open in your notebook
  { id: 'ask', setup(api, host) {
    const out = new Set([C('curator'), C('guard'), C('janitor'), C('ur'), C('senet'), C('goose'), C('ottoman')]);
    let s = -1, i = -1;
    const draw = () => {
      host.innerHTML = `<div class="vr${small(host) ? ' tiles' : ''}"><span class="vr-lab">${esc(CN(VN.roomCard(0)))}</span>` +
        `<div class="vr-row">${VN.OF[0].map(c => pick(c, (out.has(c) ? 'x ' : '') + (s === c ? 'sel' : ''))).join('')}</div>` +
        `<div class="vr-row">${VN.OF[1].map(c => pick(c, (out.has(c) ? 'x ' : '') + (i === c ? 'sel' : ''))).join('')}</div>` +
        `<p class="vr-q">${s >= 0 && i >= 0 ? esc(t('ask.say', { s: CN(s), i: CN(i), r: CN(VN.roomCard(0)) })) : '&nbsp;'}</p></div>`;
      host.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
        const c = +b.dataset.c;
        if (out.has(c)) { b.classList.add('bad'); A.sfx('bad'); api.ng(esc(R('ask', 'ng', { c: CN(c) })), { reset: false }); return; }
        if (c < 6) s = c; else i = c; A.sfx('sel'); draw();
        if (s >= 0 && i >= 0) api.ok(esc(R('ask', 'ok')));
      });
    };
    draw();
  } },
  // who answers: the first detective to your left who holds one of the three
  { id: 'order', setup(api, host) {
    const trio = [C('restorer'), C('lewis'), VN.roomCard(5)];
    const hands = { 1: [C('curator'), C('ur'), VN.roomCard(0)], 2: [C('goose'), VN.roomCard(5), C('director')], 3: [C('restorer'), C('senet'), VN.roomCard(7)] };
    host.innerHTML = `<div class="vr${wide(host) ? ' duo' : ''}"><div class="vr-g trio"><div class="vr-row">${trio.map(c => A.cardHtml(c, { cls: small(host) ? 'xs' : 'sm' })).join('')}</div></div><div class="vr-g seats"><div class="vr-seats">` +
      [1, 2, 3].map(p => `<button type="button" class="vr-seat" data-p="${p}">${ava(p)}<b>${esc(N(p))}</b><span class="vr-hand">${hands[p].map(c => A.cardHtml(c, { cls: trio.includes(c) ? '' : 'dim' })).join('')}</span></button>`).join('') + `</div></div></div>`;
    host.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      const p = +b.dataset.p;
      if (p === 2) { b.classList.add('ok'); A.sfx('show'); api.ok(esc(R('order', 'ok', { n: N(2), m: N(3) }))); }
      else { b.classList.add('ng'); A.sfx('bad'); setTimeout(() => b.classList.remove('ng'), 500); api.ng(esc(R('order', p === 1 ? 'ng1' : 'ng3', { n: N(p) })), { reset: false }); }
    });
  } },
  // showing: you hold two of the three; one you already showed to this detective
  { id: 'show', setup(api, host) {
    const trio = [C('donor'), C('shosoin'), VN.roomCard(1)], mine = [C('donor'), VN.roomCard(1)];
    host.innerHTML = `<div class="vr${wide(host) ? ' duo' : ''}"><div class="vr-g"><div class="vr-row">${ava(1)}<p class="vr-q">${esc(R('show', 'q', { n: N(1) }))}</p></div><div class="vr-row">${trio.map(c => A.cardHtml(c, { cls: small(host) ? 'xs' : 'sm' })).join('')}</div></div>` +
      `<div class="vr-g"><span class="vr-lab">${esc(t('hand'))}</span><div class="vr-row">${mine.map(c => pick(c)).join('')}</div><p class="vr-note">${esc(R('show', 'note', { n: N(1), c: CN(mine[1]) }))}</p></div></div>`;
    host.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const c = +b.dataset.c;
      if (c === mine[1]) { b.classList.add('sel'); A.sfx('show'); api.ok(esc(R('show', 'ok'))); }
      else { b.classList.add('bad'); A.sfx('bad'); api.ng(esc(R('show', 'ng', { c: CN(c) })), { reset: false }); }
    });
  } },
  // reading a card shown to someone else: the shower holds at least one of the three
  { id: 'read', tv: () => ({ b: N(2) }), setup(api, host) {
    const trio = [C('janitor'), C('lewis'), VN.roomCard(8)];
    host.innerHTML = `<div class="vr"><p class="vr-q">${esc(R('read', 'q', { a: N(3), b: N(2) }))}</p><div class="vr-row">${trio.map(c => pick(c)).join('')}</div><p class="vr-note">${esc(R('read', 'note', { b: N(2), s: CN(trio[0]), i: CN(trio[1]) }))}</p></div>`;
    host.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const c = +b.dataset.c;
      if (c === trio[2]) { b.classList.add('sel'); A.sfx('show'); api.ok(esc(R('read', 'ok', { b: N(2), r: CN(c) }))); }
      else { b.classList.add('bad'); A.sfx('bad'); api.ng(esc(R('read', 'ng', { b: N(2), c: CN(c) })), { reset: false }); }
    });
  } },
  // the accusation: one of each kind is left in the notebook
  { id: 'accuse', setup(api, host) {
    const ans = [C('restorer'), C('ottoman'), VN.roomCard(6)], sel = [-1, -1, -1];
    const left = [new Set([C('restorer')]), new Set([C('ottoman')]), new Set([VN.roomCard(6)])];
    const draw = () => {
      host.innerHTML = `<div class="vr${small(host) ? ' tiles' : ''}">` + [0, 1, 2].map(k => `<div class="vr-row">${(k === 2 ? [0, 2, 3, 6, 8].map(VN.roomCard) : VN.OF[k]).map(c => pick(c, (left[k].has(c) ? '' : 'x ') + (sel[k] === c ? 'sel' : ''))).join('')}</div>`).join('') +
        `<p class="vr-q">${sel.every(x => x >= 0) ? esc(t('acc.say', { s: CN(sel[0]), i: CN(sel[1]), r: CN(sel[2]) })) : '&nbsp;'}</p></div>`;
      host.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
        const c = +b.dataset.c, k = VN.kindOf(c);
        if (!left[k].has(c)) { b.classList.add('bad'); A.sfx('bad'); api.ng(esc(R('accuse', 'ng', { c: CN(c) })), { reset: false }); return; }
        sel[k] = c; A.sfx('sel'); draw();
        if (sel.every((x, j) => x === ans[j])) { A.sfx('win'); api.ok(esc(R('accuse', 'ok'))); }
      });
    };
    draw();
  } },
];
/* a page's scene always fits its box whole: the parts go in .vr-in, which shrinks a little when a small phone box is too short */
function fitVr(host) {
  const v = host.querySelector('.vr'); if (!v) return;
  let w = v.querySelector(':scope > .vr-in');
  if (!w) { w = document.createElement('div'); w.className = 'vr-in'; while (v.firstChild) w.appendChild(v.firstChild); v.appendChild(w); }
  w.style.transform = '';
  const s = Math.min(1, (v.clientHeight - 16) / w.scrollHeight, (v.clientWidth - 12) / w.scrollWidth);
  if (s < 1 && s > 0) w.style.transform = `scale(${s.toFixed(3)})`;
}
addEventListener('resize', () => document.querySelectorAll('.vr').forEach(v => fitVr(v.parentNode)));
let tour = null;
function overview() {
  const f = String(t('r.facts')).split('|').filter(Boolean);
  return `<div class="rt-ov"><p>${esc(t('r.about'))}</p><ul>${f.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}
function build() {
  if (tour) return tour;
  css();
  const m = document.createElement('div'); m.className = 'rt-mount'; $('#rulesBody').appendChild(m);
  const pages = [{ id: 'intro', title: () => esc(t('title')), body: () => '', html: () => overview() + RuleTour.intro({ img: 'img/board-s.webp', origin: esc(t('r.origin')), players: esc(t('r.players')), time: esc(t('r.time')), history: esc(t('r.hist')), win: esc(t('r.howwin')), culture: esc(t('r.cult')), lang: A.LANG }) }];
  PAGES.forEach(P => pages.push({ id: P.id, title: () => esc(R(P.id, 't')), body: () => esc(R(P.id, 'b')), task: () => esc(R(P.id, 'task', P.tv && P.tv())),
    setup: api => { const b = api.board; b.innerHTML = ''; const host = document.createElement('div'); host.style.cssText = 'position:absolute;inset:0'; b.style.position = 'relative'; b.appendChild(host);
      new MutationObserver(() => fitVr(host)).observe(host, { childList: true }); P.setup(api, host); fitVr(host); } }));
  tour = RuleTour.create({ mount: m, store: 'aicoding-vanished-rules', lang: () => A.LANG, aspect: () => matchMedia('(hover: hover) and (pointer: fine) and (min-width: 820px)').matches ? 1.1 : 'fill', grow: true,
    sound: k => A.sfx(k),
    close: () => A.closeOv('#rulesOverlay'),
    play: () => { A.closeOv('#rulesOverlay'); },
    pages });
  return tour;
}
function open(page) {
  try { localStorage.setItem('aicoding-vanished-rules-seen', '1'); } catch (e) {}
  A.openOv('#rulesOverlay');
  requestAnimationFrame(() => build().open(page || 0));
}
document.getElementById('rulesOverlay').addEventListener('pointerdown', e => { if (e.target.id === 'rulesOverlay') { if (tour) tour.stop(); A.closeOv('#rulesOverlay'); } });
window.VnRules = { open, PAGES, relang() { if (tour && document.getElementById('rulesOverlay').classList.contains('show')) tour.render(); } };
})();

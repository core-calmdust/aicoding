/* BIT8YTE — the instrument as a plugin window ([12-19 こあ「右の音色エディタはこのまま、プラグインスタイルで音色編集
   できる画面も（全音源）。サンプラー形式はそちらでサンプルエディットまで。右側にボタン、ミキサーにインストプラグインを
   入れたようにそこをクリックすると出る（DAW のミキサーにインストを挿した時と同じスタイル）」]).
   One window, on the instrument being edited (the side panel's): the same editor (inst.js Panel.renderEditor, every
   chip's modules) laid out wide — the voice on the left, the articulation map and the macros on the right — and, for
   the sample players (S-DSP, SPU, Paula), the SAMPLER (sampler.js) under them, its library and waveform in the window.
   Opened by the ⧉ on the side panel's instrument header and by a channel strip's INST slot in the mixer (which picks
   that channel first). It follows the channel and instrument picked; edits in either editor show in the other. */
(function () {
'use strict';
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const SMP = { brr: 1, vag: 1, paula: 1 };
let app = null, W = null, view = null, smp = null;

// the editor in the window: a Panel that has only its editor (the side panel's samples for ▶)
function makeView(A) {
  const V = Object.create(window.StudioPanel.prototype);
  V.app = A; V.isWin = true; V.edBox = h('div', 'box insted iwed');
  Object.defineProperty(V, 'samples', { get: () => A.panel.samples });
  // the sample module's buttons: ▶ as in the side panel, サンプル… picks the sample in the window's own sampler
  V.smpBtns = function (S, lib) {
    const k = () => Math.min(S.smp, Math.max(0, lib.length - 1));
    const ap = h('button', 'tb sm ico smpaud', '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>'); ap.title = T('smpAud'); ap.disabled = !lib.length; ap.onclick = () => A.panel.samples.audition(k());
    const lb = h('button', 'tb sm', T('spcLib')); lb.title = T('spcLibH'); lb.onclick = () => { if (!smp) return; smp.sel = k(); smp.render(); smp.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    return [ap, lb];
  };
  return V;
}
// the editor's modules in two columns: the voice (the chip's own) on the left; the map and the macros on the right
function render() {
  if (!W || !view) return;
  const A = app, ch = A.chan(), I = view.inst(), body = W.body; body.innerHTML = '';
  if (!ch || !I || ch.kind === 'dpcm' || !CS.instFits(I, ch.kind)) { body.append(h('div', 'iwnone', T('iwNone'))); look(); return; }
  view.renderEditor();
  const E = view.edBox, hd = E.querySelector('.devhd'), mods = [...E.querySelectorAll(':scope > .mod')];
  const grid = h('div', 'iwgrid'), L = h('div', 'iwL'), R = h('div', 'iwR');
  const voice = mods.slice(1, -1), side = [mods[0], mods[mods.length - 1]].filter((m, i, a) => m && a.indexOf(m) === i && !voice.includes(m));
  if (voice.length) { L.append(...voice); grid.append(L, R); } else { grid.classList.add('one'); grid.append(R); }
  R.append(...side);
  E.innerHTML = ''; if (hd) E.append(hd); E.append(grid);
  body.append(E);
  // the sampler (the sample players): the library and the sample, in the window
  if (SMP[ch.kind]) {
    const box = h('div', 'iwsmp smpw'); body.append(box);
    if (!smp || smp.kind !== ch.kind) { const s0 = smp ? smp.sel : null; smp = new window.StudioSampler.Sampler(A, box, ch.kind); if (s0 != null) smp.sel = s0; } else smp.el = box;
    const L0 = I.layers[Math.min(A.S.layer, I.layers.length - 1)]; if (smp.selFor !== I) { smp.selFor = I; if (L0 && L0.spc) smp.sel = L0.spc.smp || 0; }
    smp.render();
  } else smp = null;
  look(); if (ch.kind !== lastKind) { lastKind = ch.kind; fitH(); }
  requestAnimationFrame(() => { if (view.zones) view.drawZones(); if (view.graphs) for (const G of view.graphs) view.drawGraph(G); });
}
// the title: the channel (its part name) and the instrument, in the chip's colour
/* [12-19 こあ「プラグイン窓はデザイン性をすごく高く、編集してて楽しい感じに。各音源のテーマに沿ったデザインで、共通した
   感じじゃなくて良い」] the window dressed as the machine the channel's chip sits in (css/instthemes.css, data-th): its
   plastic or metal, its knobs, the glass its graphs are drawn on, and a faceplate across the top with the chip's name.
   The Famicom's cartridge chips (VRC6, VRC7, N163, 5B) wear a cartridge, the FDS its disk; the rest their machine's. */
const TH_CHIP = { VRC6: 'cart', VRC7: 'cart', N163: 'cart', '5B': 'cart', FDS: 'fds' };
const TH_HW = { fc: 'fc', gb: 'gb', pce: 'pce', msx: 'msx', md: 'md', sms: 'sms', pc88: 'pc88', pc98: 'pc98', aes: 'aes', x68k: 'x68k', c64: 'c64', sfc: 'sfc', bubble: 'pcb', amiga: 'amiga', ps1: 'ps1' };
const themeOf = ch => (ch && (TH_CHIP[ch.chip] || TH_HW[ch.hw])) || '';
function plate(ch) {
  let P = W.body.querySelector('.ithp');
  if (!P) { P = h('div', 'ithp', '<i class="ithd"></i><span class="ithn"><b></b><small></small></span><span class="ithx"><i></i><i></i><i></i><i></i></span>'); W.body.prepend(P); }
  P.querySelector('b').textContent = ch ? ch.chip : '';
  P.querySelector('small').textContent = ch ? CS.kindLabel(ch) + ' · ' + CS.trackName(app.song(), ch) : '';
}
function look() {
  if (!W) return; const A = app, ch = A.chan(), I = view && view.inst(), acc = ch ? A.chipColor(ch.chip) : '#5ee0c0', th = themeOf(ch);
  W.el.style.setProperty('--pa', acc);
  W.el.classList.toggle('ith', !!th); if (th) W.el.dataset.th = th; else delete W.el.dataset.th;
  if (ch) W.el.dataset.chip = ch.chip; else delete W.el.dataset.chip;
  if (th) plate(ch); else { const P = W.body.querySelector('.ithp'); if (P) P.remove(); }
  const b = W.el.querySelector('.pwnm b'), s = W.el.querySelector('.pwnm small');
  if (b) b.textContent = I ? I.name : 'INSTRUMENT';
  if (s) s.textContent = 'BIT8YTE · ' + (ch ? CS.trackName(A.song(), ch) + ' · ' + CS.kindLabel(ch) : '');
}
function open(A, chId) {
  app = A || app; if (!app) return;
  if (chId && chId !== app.S.ch) app.pickChannel(chId);
  const P = window.Plugs;
  if (W && P.isOpen('inst')) { const w = P.wins.inst; w.raise(); w.flash(); render(); return w; }
  view = makeView(app);
  const body = h('div', 'iwb');
  const w = P.win({ id: 'inst', name: 'INSTRUMENT', kind: 'BIT8YTE', acc: '#5ee0c0', w: 1080, body, help: T('iwH'),
    free: { w: 1080, h: 640, minW: 720, minH: 380 },
    sync: () => render(), resized: () => { if (!view) return; if (view.zones) view.drawZones(); if (view.graphs) for (const G of view.graphs) view.drawGraph(G); if (smp) smp.drawWave(); },
    onClose: () => { W = null; view = null; smp = null; lastKind = null; upd(); } });
  W = { el: w.el, body, w };
  render(); upd(); fitH();
  return w;
}
// the window's height to its contents when they are shorter (on opening and when the channel's kind changes: a pulse's
// editor is short, an FM's or a sampler's tall); the corner still sets it after
function fitH() {
  if (!W) return; const w = W.w, b = W.body;
  requestAnimationFrame(() => { if (!W || W.w !== w) return; const z = w.z || 1, top = b.getBoundingClientRect().top, kids = [...b.children]; if (!kids.length) return; const need = Math.ceil((Math.max(...kids.map(k => k.getBoundingClientRect().bottom)) - top) / z) + 30, t = need < w.fh ? need : Math.min(need, Math.max(w.fh, 640)); if (Math.abs(t - w.fh) > 4) { w.fsize(w.fw, t); w.fit(); } });
}
let lastKind = null;
// the slots and the side panel's button show whether the window is open
function upd() { for (const b of document.querySelectorAll('.mxis[data-ch], .iwbtn')) b.classList.toggle('open', !!W && (!b.dataset.ch || b.dataset.ch === (app && app.S.ch))); }
// a change in the side panel (or a pick): the window again; one made in the window: the side panel's editor again
function sync() { if (W) render(); }
window.StudioInstWin = { open, sync, upd, isOpen: () => !!W, view: () => view };
})();

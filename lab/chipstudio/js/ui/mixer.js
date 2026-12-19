/* The mixer view: a strip for every channel of the chips that are on — its level meter, a fader (the channel's
   track.mix, % of the volume its notes are written at: 100 as written, 0 silent, up to CS.MIX_MAX), mute and solo.
   The fader works where the notes become the chip's volume (CS.mixOf in the engine), so the balance heard here is
   the one the NSF, the ROM and the other exports play. The triangle and DPCM have no volume register: their fader
   is on or off. Double-click a fader (or its number) for 100; the wheel moves it by 5. */
(function (G) {
'use strict';
const CS = G.CS, h = (t, c, html) => { const e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; return e; };
const T = (k, o) => G.T(k, o);
const UNITY = 100;
/* [12-17 こあ「ミキサーの移動とかが重い」] a meter's level is written only when it changes (to 1/200): every style
   write while playing makes the browser lay the whole page out in layers again, so still meters cost nothing */
const setV = (e, v) => { const s = (+v).toFixed(3).slice(0, -1); if (e._v !== s) { e._v = s; e.style.setProperty('--v', s); } };
// the fader's travel: 0 at the bottom, 100 at two thirds, MIX_MAX at the top (more room below 100, where it is used)
const toY = v => (v <= UNITY ? (v / UNITY) * (2 / 3) : 2 / 3 + ((v - UNITY) / (CS.MIX_MAX - UNITY)) * (1 / 3));
const fromY = y => (y <= 2 / 3 ? (y / (2 / 3)) * UNITY : UNITY + ((y - 2 / 3) / (1 / 3)) * (CS.MIX_MAX - UNITY));

/* the faders' knobs (pictures, see Mixer.kpos): the look of the knobs that were elements (studio.css until 12-19):
   22 px tall, 4 px in from the track's sides, a 1 px dark rim, rounded 4 px, a soft shadow below and a darker bottom
   edge inside, and across the middle a line in the chip's colour with its glow (the master's: dark, no glow; the bus's:
   3 px). A volume line (auto) and an on/off channel (oo) have their own two-colour faces. */
const KNOB_PAD = 12;
const KNOB_LOOK = {
  strip: { face: [['#f1f4f8', 0], ['#c4ccd7', .45], ['#8d98a7', .55], ['#b9c2ce', 1]] },
  bus: { face: [['#f6f8fb', 0], ['#d5dbe3', .45], ['#9aa5b3', .55], ['#c8d0da', 1]], line: { top: 8.5, h: 3 } },
  master: { face: [['#fff4dc', 0], ['#ffd98a', .45], ['#c9973c', .55], ['#f0c46a', 1]], line: { col: '#5a3b00', glow: false } },
  auto: { face: [['#bfeaff', 0], ['#4fb6e8', 1]] },
  oo: { face: [['#c9d1dc', 0], ['#7e8a99', 1]] },
};
const KNOB_PICS = new Map();
function knobSprite(look, off, c, W, d) {
  const k = [look, off, c, W, d].join('|'); let u = KNOB_PICS.get(k); if (!u) { u = knobDraw(look, off, c, W, d).toDataURL(); KNOB_PICS.set(k, u); } return u;
}
function knobDraw(look, off, c, W, d) {
  const L = KNOB_LOOK[look], P = KNOB_PAD, kh = 22, kw = W - 8, sp = document.createElement('canvas');
  sp.width = Math.round(W * d); sp.height = Math.round((kh + 2 * P) * d);
  const one = document.createElement('canvas'); one.width = sp.width; one.height = sp.height;   // the knob at full strength (dimmed as one, as CSS opacity)
  const g = one.getContext('2d'); g.scale(d, d);
  const x = 4, y = P, rr = (x0, y0, w, h, r) => { g.beginPath(); g.roundRect(x0, y0, w, h, r); };
  const face = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); for (const [col, t] of L.face) gr.addColorStop(t, col); return gr; };
  // the shadow below (0 2px 4px rgba(0,0,0,.5)) with the face
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 4 * d; g.shadowOffsetY = 2 * d; rr(x, y, kw, kh, 4); g.fillStyle = face(y + 1, y + kh - 1); g.fill(); g.restore();
  g.save(); rr(x, y, kw, kh, 4); g.clip();
  // (the face is laid over the inside and repeats into the rim: its last colour at the top row, its first at the bottom)
  g.fillStyle = L.face[L.face.length - 1][0]; g.fillRect(x, y, kw, 1); g.fillStyle = L.face[0][0]; g.fillRect(x, y + kh - 1, kw, 1);
  // the darker bottom edge inside (inset 0 -2px 0 rgba(0,0,0,.25)), round with the inside's corners
  g.save(); rr(x + 1, y + 1, kw - 2, kh - 2, 3); g.clip(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.rect(x, y, kw, kh); g.roundRect(x + 1, y - 1, kw - 2, kh - 2, 3); g.fill('evenodd'); g.restore();
  // the rim
  rr(x + .5, y + .5, kw - 1, kh - 1, 3.5); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke();
  g.restore();
  // the line across, in the chip's colour with its glow
  const ln = Object.assign({ top: 9, h: 2, col: c, glow: true }, L.line);
  g.save(); if (ln.glow) { g.shadowColor = ln.col; g.shadowBlur = 6 * d; } g.fillStyle = ln.col; g.fillRect(x + 4, y + 1 + ln.top, kw - 8, ln.h); g.restore();
  const o = sp.getContext('2d'); o.globalAlpha = off ? .4 : 1; o.drawImage(one, 0, 0); return sp;
}
class Mixer {
  constructor(app) {
    this.app = app; this.el = document.querySelector('.mixw'); this.lv = {}; this.strips = {};
    /* [12-16 こあ「ミキサーが多くなった場合左右スワイプなどで移動できるように」] more strips than fit: a sideways swipe
       (trackpad) or the wheel moves along them, and a drag on the desk itself (not a fader, knob or button) pulls it */
    const el = this.el;
    /* [12-16 こあ「ホイールで回すのが Magic Mouse だと誤爆しやすい…左右スワイプ＝ミキサー移動を軸の動きに」] a sideways
       swipe always moves the desk, over a fader or knob too; the wheel turns faders and knobs only with S.mixWheel
       (off by default, Mixer.wheel), and with it off a vertical wheel on a control does nothing */
    // the strips scroll in .mxsc; the master stands beside it, outside, so it never moves
    const sc = () => this.sc || el;
    el.addEventListener('wheel', e => {
      if (e.ctrlKey) return;
      const side = Math.abs(e.deltaX) > Math.abs(e.deltaY), on = e.target.closest('.mxf,.mxpn');
      if (on && !side) { if (!this.app.S.mixWheel) e.preventDefault(); return; }
      if (sc().scrollWidth <= sc().clientWidth + 1) { if (on) e.preventDefault(); return; }
      if (side) { e.preventDefault(); sc().scrollLeft += e.deltaX * (e.deltaMode === 1 ? 32 : 1); }
      else if (sc().scrollHeight <= sc().clientHeight + 1) { e.preventDefault(); sc().scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1); }
    }, { passive: false });
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.pointerType === 'touch' || sc().scrollWidth <= sc().clientWidth + 1 || e.target.closest('.mxf,.mxpn,button,.mxv,.mxn,.mxpk,.hq')) return;
      const x0 = e.clientX, s0 = sc().scrollLeft; let moved = false; el.setPointerCapture(e.pointerId);
      const mv = ev => { const d = ev.clientX - x0; if (!moved && Math.abs(d) < 4) return; moved = true; el.classList.add('pan'); sc().scrollLeft = s0 - d; };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('pan'); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }
  // may the wheel turn this control: only with the option on, and only a vertical wheel (a sideways swipe moves the desk)
  wheel(e) { return !!this.app.S.mixWheel && Math.abs(e.deltaY) > Math.abs(e.deltaX); }
  onOff(c) { return c.kind === 'tri' || c.kind === 'dpcm'; }
  // the fader's value: where the channel has a volume line, the line at the play position (the fader follows it)
  val(id) { const A = this.app, s = A.song(); if (CS.autoPts(s, id, 'vol')) { const p = A.playPos(); return CS.faderAt(s, id, p != null ? p : A.S.pos || 0); } const tr = s.tracks[id]; return tr && tr.mix != null ? tr.mix : UNITY; }
  auto(id) { return !!CS.autoPts(this.app.song(), id, 'vol'); }
  /* a fader taken and let go: one undo step; while automation is being recorded (autorec.js) the move writes the
     volume line at the play position instead, and letting go ends the touch */
  grab() { this.rec = !!(this.app.autoRec && this.app.autoRec.on()); if (!this.rec) this.app.begin('song'); }
  drop(id) { this.dropK(id, 'vol'); }
  dropK(id, k) { if (this.rec) this.app.autoRec.release(id, k); else this.app.commit(); this.rec = false; }
  // a fader moved: track.mix; with a volume line, the whole line moves up or down by as much (a trim)
  put(id, v) {
    const A = this.app; if (this.rec && A.autoRec.write(id, 'vol', v, 'fader')) return;
    const tr = A.track(id), P = CS.autoPts(A.song(), id, 'vol');
    if (P) { const d = v - this.val(id); if (d) { for (const q of P) q[1] = Math.max(0, Math.min(CS.MIX_MAX, Math.round((q[1] + d) * 10) / 10)); } return; }
    if (v === UNITY) delete tr.mix; else tr.mix = v;
  }
  build() {
    // [12-19 こあ「インストプラグインをミキサーから選択するとミキサーが頭に戻ってしまう」] a rebuild (a channel picked, a
    // strip's slot) keeps the desk where it was scrolled
    const keepX = this.sc && this.sc.isConnected ? this.sc.scrollLeft : 0, keepY = this.el.scrollTop;
    const A = this.app, S = A.S, P = A.P, el = this.el; el.innerHTML = ''; this.strips = {}; this.fv = {}; for (const k in this.pans || {}) if (!/[mi]$/.test(k)) delete this.pans[k];
    const box = h('div', 'mxs');
    let grp = null, chip = null; const multi = CS.isMulti(P); this.buses = {};
    const close = () => { if (grp) grp.row.append(this.busStrip(grp.bk, grp.ids, grp.pn)); };
    /* [12-19 こあ「選んだ音源だけボタン：ミキサー部でも独立したスイッチに、フォーカスが当たっているトラックの音源セットだけ
       ミキサーに表示」] S.mixSame: only the strips of the edited channel's chip (its bus; a stacked 2nd chip apart) */
    const fc = A.chan(), only = S.mixSame && fc ? CS.busKey(fc) : null;
    for (const c of CS.channels(P)) {
      if (only && CS.busKey(c) !== only) continue;
      const key = c.hw + c.copy + c.chip;
      if (key !== chip) { close(); chip = key; grp = h('div', 'mxg'); grp.style.setProperty('--c', A.chipColor(c.chip)); const hd = h('div', 'mxh', (T('chipName')[c.chip] || c.chip) + (c.copy > 1 ? '\u00B2' : '')); if (multi) hd.title = T('hwName')[c.hw]; grp.append(hd); const row = h('div', 'mxr'); grp.append(row); grp.row = row; grp.bk = CS.busKey(c); grp.ids = []; grp.pn = false; box.append(grp); }
      grp.row.append(this.strip(c)); grp.ids.push(c.id); if (CS.panKind(c) || multi || CS.hwPans(c.hw)) grp.pn = true;
    }
    close();
    /* [12-17 こあ「左右スライドするとマスターフェーダーの位置がちょっと変わる」] the master is not in the scrolling row
       (a sticky strip shifted at the row's ends): the strips scroll in .mxsc, the master stands still at its right */
    const sc = this.sc = h('div', 'mxsc'); sc.append(box);
    el.append(sc, this.masterStrip());
    if (keepX) sc.scrollLeft = keepX; if (keepY) el.scrollTop = keepY;
    // the names at the strips' feet: a name of two lines (or more) gives every strip that much room, so the faders line up
    requestAnimationFrame(() => { let mx = 0; for (const n of box.querySelectorAll('.mxn')) mx = Math.max(mx, n.scrollHeight); if (mx) box.style.setProperty('--mxnh', mx + 'px'); });
    // ([12-18 こあ「MASTER 上の？は不要」] the mixer's help mark is gone: it sat on the MASTER strip's head)
  }
  strip(c) {
    const A = this.app, S = A.S, st = h('div', 'mxc' + (c.id === S.ch ? ' on' : '') + (this.onOff(c) ? ' oo' : ''));
    const nm = h('b', 'mxn'), tn = CS.trackName(A.song(), c); nm.append(h('span', 'mxnt', '')); nm.lastChild.textContent = tn; nm.title = tn + '\n' + c.short + ' · ' + CS.kindLabel(c); { const g = document.createElement('i'); g.className = 'kg'; g.dataset.k = CS.glyphOf(c.kind); nm.prepend(g); }
    if (CS.regColor) { nm.classList.add('rc'); nm.style.setProperty('--rc', CS.regColor(c)); }   // the name plate in the channel's region colour (こあ 12-18)
    nm.onclick = () => A.pickChannel(c.id);
    const body = h('div', 'mxb'), meter = h('i', 'mxm'), fd = h('div', 'mxf'), rail = h('i', 'mxt'), uni = h('i', 'mxu'), knob = h('i', 'mxkc');
    fd.append(rail, uni, knob); body.append(meter, fd); st.dataset.ch = c.id; fd.dataset.lk = 'vol';   // (learn: the fader picks the channel's volume line)
    const num = h('em', 'mxv'); num.title = T('mixReset');
    const btns = h('div', 'mxbt');
    const m = h('button', 'ms' + (S.mute.has(c.id) ? ' on' : ''), 'M'); m.title = T('mute');
    const so = h('button', 'ms so' + (S.solo.has(c.id) ? ' on' : ''), 'S'); so.title = T('solo');
    m.onclick = () => { S.mute.has(c.id) ? S.mute.delete(c.id) : S.mute.add(c.id); A.sendMute(); A.refreshTracks(); this.build(); };
    so.onclick = e => { if (e.altKey) { const only = S.solo.size === 1 && S.solo.has(c.id); S.solo.clear(); if (!only) S.solo.add(c.id); } else S.solo.has(c.id) ? S.solo.delete(c.id) : S.solo.add(c.id); A.sendMute(); A.refreshTracks(); this.build(); };
    btns.append(m, so);
    st.append(this.instSlot(c));   // [12-19] the instrument slot (instwin.js), as a DAW's instrument plugin on its channel
    if (window.DACUI && DACUI.has(CS.busKey(c))) st.append(DACUI.gap(CS.busKey(c), A));   // (under the bus's DAC slot: the faders line up)
    if (CS.panKind(c)) st.append(this.pan(c)); else if (CS.isMulti(A.P) || CS.hwPans(c.hw)) st.append(this.monoPan(c));   // a stack's mono machine, a stereo machine's mono chip (the MD's PSG …): the knob's place kept, so the faders line up   // the panner above the fader, as on a desk
    st.append(body, num, btns, nm);   // [12-16 こあ] the name at the foot, as a desk's scribble strip
    const show = v => { st.classList.toggle('auto', this.auto(c.id)); const b = toY(v), t = this.onOff(c) ? (v > 0 ? 'ON' : 'OFF') : Math.round(v) + '%'; if (num.textContent !== t) num.textContent = t; st.classList.toggle('off', v <= 0); this.kpos(knob, fd, b); };
    show(this.val(c.id));
    this.strips[c.id] = { st, meter, show }; if (!this.minis) this.minis = {};
    // dragging: one undo step for the whole move, the sound follows as it goes
    const at = e => { const r = fd.getBoundingClientRect(); let v = fromY(Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height))); if (this.onOff(c)) v = v >= UNITY / 2 ? UNITY : 0; else { v = Math.round(v); if (Math.abs(v - UNITY) <= 2) v = UNITY; } return v; };
    const set = (v, live) => { this.put(c.id, v); show(this.val(c.id)); A.sendSong(); A.roll.dirty = true; if (!live) A.save(); };
    fd.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); fd.setPointerCapture(e.pointerId); this.grab(); set(at(e), true);
      fd.onpointermove = ev => set(at(ev), true);
      fd.onpointerup = fd.onpointercancel = () => { fd.onpointermove = fd.onpointerup = fd.onpointercancel = null; this.drop(c.id); A.refreshTracks(); };
    };
    const reset = () => { this.grab(); set(UNITY); this.drop(c.id); A.refreshTracks(); };
    fd.ondblclick = reset; num.ondblclick = reset; num.onclick = e => { if (e.detail === 1 && this.onOff(c)) { this.grab(); set(this.val(c.id) > 0 ? 0 : UNITY); this.drop(c.id); A.refreshTracks(); } };
    fd.onwheel = e => { if (!this.wheel(e)) return; e.preventDefault(); const v0 = this.val(c.id), d = e.deltaY < 0 ? 1 : -1; const v = this.onOff(c) ? (d > 0 ? UNITY : 0) : Math.max(0, Math.min(CS.MIX_MAX, Math.round((v0 + 5 * d) / 5) * 5)); if (v === v0) return; this.grab(); set(v); this.drop(c.id); A.refreshTracks(); };
    return st;
  }
  /* [12-19 こあ「ミキサーにインストプラグインを入れてるような感じで、そこをクリックすると出る」] a channel's instrument slot:
     its instrument (the one being edited on the picked channel, else the one its notes use most) with its colour; a click
     picks the channel and opens the instrument's plugin window (instwin.js) */
  instOf(c) {
    const A = this.app, P = A.P; if (c.kind === 'dpcm') return null;
    if (c.id === A.S.ch) { const I = P.insts[A.S.inst]; if (I && CS.instFits(I, c.kind)) return I; }
    const tr = A.song().tracks[c.id], n = {}; if (tr) for (const x of tr.notes) if (CS.instFits(P.insts[x.i], c.kind)) n[x.i] = (n[x.i] || 0) + 1;
    const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return k != null ? P.insts[+k] : null;
  }
  instSlot(c) {
    const A = this.app, I = this.instOf(c), b = h('button', 'mxfs mxis' + (I ? ' ins' : '')), sw = h('i', 'sw'), nm = h('span', '', '');
    b.dataset.ch = c.id; b.style.setProperty('--fc', A.chipColor(c.chip));
    if (I) { sw.style.background = I.color; nm.textContent = I.name; b.title = T('iwSlotH') + '\n' + I.name; } else { nm.textContent = c.kind === 'dpcm' ? 'DPCM' : '—'; b.title = T('iwSlotH'); b.disabled = c.kind === 'dpcm'; }
    b.append(sw, nm);
    if (window.StudioInstWin && window.StudioInstWin.isOpen(c.id)) b.classList.add('open');
    b.onclick = () => { if (window.StudioInstWin) window.StudioInstWin.open(A, c.id); };
    return b;
  }
  /* a chip's bus (12-16 こあ「音源ごとにバストラック」): at the right of its channels, the chip's whole output — a fader
     in dB (song.bus, CS.busVal: 0 … CS.BUS_MAX %, 100 = 0 dB, double-click for 0 dB, the wheel by 5 %), its meter
     (the loudest of its channels, times the fader) and M / S for the whole chip (S.busMute / busSolo, as the channels'
     are: not saved). It sets the chip's output level (Renderer.setBus), so the playback, the WAV and the video follow;
     the NSF, VGM and ROM keep the chip's own level. */
  busStrip(k, ids, pn) {
    const A = this.app, S = A.S, st = h('div', 'mxc mxbus'), nm = h('b', 'mxn', 'BUS'), body = h('div', 'mxb'), meter = h('i', 'mxm');
    const fd = h('div', 'mxf'), knob = h('i', 'mxkc'), num = h('em', 'mxv'), btns = h('div', 'mxbt');
    fd.append(h('i', 'mxt'), h('i', 'mxu'), knob); body.append(meter, fd); st.title = T('busH'); num.title = T('mixReset');
    /* (12-18) the bus's DAC model (dacui.js): a fixed slot, off by default, at the top where the channels have their
       instrument slots ([12-19 こあ「バスのプラグイン位置が下がってる」]: first, not under a gap of that height); the gap
       (the channels' second slot's place) after it, so the faders and their scales line up with the channels' */
    st.append(window.DACUI && DACUI.has(k) ? DACUI.slot(k, A) : h('div', 'mxisp'), h('div', 'mxisp'));
    if (pn) st.append(h('div', 'mxpn mono bsig', '<svg viewBox="0 0 40 40" width="40" height="40"><text x="20" y="28" text-anchor="middle">\u03A3</text></svg><em>SUM</em>'));   // (the panners' place: the faders line up)
    const bm = S.busMute || (S.busMute = new Set()), bs = S.busSolo || (S.busSolo = new Set());
    const m = h('button', 'ms' + (bm.has(k) ? ' on' : ''), 'M'), so = h('button', 'ms so' + (bs.has(k) ? ' on' : ''), 'S'); m.title = T('busMute'); so.title = T('busSolo');
    m.onclick = () => { bm.has(k) ? bm.delete(k) : bm.add(k); A.sendMute(); this.build(); };
    so.onclick = e => { if (e.altKey) { const only = bs.size === 1 && bs.has(k); bs.clear(); if (!only) bs.add(k); } else bs.has(k) ? bs.delete(k) : bs.add(k); A.sendMute(); this.build(); };
    btns.append(m, so); st.append(body, num, btns, nm);
    nm.title = T('busTrkShow'); nm.style.cursor = 'pointer'; nm.onclick = () => A.busSet(k, !A.busShown(k));   // (the bus track in the arrangement)
    const MX = CS.BUS_MAX, toYb = v => (v <= 100 ? v / 100 * (2 / 3) : 2 / 3 + (v - 100) / (MX - 100) / 3), fromYb = y => (y <= 2 / 3 ? y / (2 / 3) * 100 : 100 + (y - 2 / 3) * 3 * (MX - 100));
    fd.dataset.lk = 'bus'; fd.dataset.bus = k;   // (learn: the fader picks the bus track's line)
    const val = () => this.busV(k);
    const show = v => { st.classList.toggle('auto', !!CS.busPts(A.song(), k)); num.textContent = CS.masterDb(v); st.classList.toggle('off', v <= 0 || this.busSilent(k)); this.kpos(knob, fd, toYb(v)); };
    show(val());
    const set = (v, live) => { const sg = A.song(); if (this.busTrim(k, v)) { show(val()); A.sendSong(); if (!live) A.save(); return; } if (v === 100) { if (sg.bus) { delete sg.bus[k]; if (!Object.keys(sg.bus).length) delete sg.bus; } } else (sg.bus || (sg.bus = {}))[k] = v; show(v); A.sendSong(); if (!live) A.save(); };
    const at = e => { const r = fd.getBoundingClientRect(); let v = Math.round(fromYb(Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height)))); if (Math.abs(v - 100) <= 2) v = 100; return v; };
    const once = v => { if (v === val()) return; A.begin('song'); set(v); A.commit(); };
    fd.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); fd.setPointerCapture(e.pointerId); A.begin('song'); set(at(e), true);
      fd.onpointermove = ev => set(at(ev), true);
      fd.onpointerup = fd.onpointercancel = () => { fd.onpointermove = fd.onpointerup = fd.onpointercancel = null; A.commit(); A.save(); };
    };
    fd.ondblclick = num.ondblclick = () => once(100);
    fd.onwheel = e => { if (!this.wheel(e)) return; e.preventDefault(); const v0 = val(), d = e.deltaY < 0 ? 1 : -1; once(Math.max(0, Math.min(MX, Math.round((v0 + 5 * d) / 5) * 5))); };
    this.buses[k] = { meter, ids, show, val, lv: 0 };
    return st;
  }
  /* the bus tracks' lines (song.busAuto, 12-17): with a line the fader shows the line at the play position, and a move
     shifts the whole line (as a channel's fader trims its volume line) */
  busV(k) { const A = this.app, p = A.playPos(); return CS.busAt(A.song(), k, p != null ? p : A.S.pos || 0, A.P); }
  busTrim(k, v) { const P = CS.busPts(this.app.song(), k); if (!P) return false; const d = v - this.busV(k), MX = CS.busMax(k); if (d) for (const q of P) q[1] = Math.max(0, Math.min(MX, Math.round((q[1] + d) * 10) / 10)); return true; }
  // a bus kept silent: muted, or another bus soloed
  busSilent(k) { const S = this.app.S, bs = S.busSolo; return bs && bs.size ? !bs.has(k) : !!(S.busMute && S.busMute.has(k)); }
  /* the master fader: the whole mix (proj.master, CS.masterOf), at the right end on its own. Its meters are the
     mix's peaks, left and right, in dB (−48 … 0), taken before the output's soft knee; above them the highest peak
     so far in dB (red above 0: the knee is bending it, the CLIP light comes on) holds until clicked or played again. The WAV and the video
     exports and the VGM's volume follow it; the NSF and the ROM are the chip itself and keep their level. */
  masterStrip() {
    const A = this.app, grp = h('div', 'mxg mxmg'), row = h('div', 'mxr');
    grp.style.setProperty('--c', '#ffffff'); grp.append(h('div', 'mxh', 'MASTER'), row);
    const st = h('div', 'mxc mxmst'), nm = h('b', 'mxn', 'L · R'), body = h('div', 'mxb'), mL = h('i', 'mxm'), mR = h('i', 'mxm');
    const fd = h('div', 'mxf'), knob = h('i', 'mxkc'), num = h('em', 'mxv'), pkb = h('div', 'mxpk'), clip = h('i', 'mxcl', 'CLIP'), pkn = h('b', '', '−∞');
    pkb.append(clip, pkn); pkb.title = T('masterPkH');
    fd.append(h('i', 'mxt'), h('i', 'mxu'), knob); body.append(mL, fd, mR); st.append(this.outSlot()); if (window.MFXUI) { st.append(window.MFXUI.slots()); this.fxSlots = window.MFXUI.slotsUpd; } st.append(pkb, body, num, nm);
    st.title = T('masterH'); num.title = T('mixReset'); row.append(st);
    nm.title = T('busTrkShow'); nm.style.cursor = 'pointer'; nm.onclick = () => A.busSet(CS.BUS_M, !A.busShown(CS.BUS_M));
    const MX = CS.MASTER_MAX, toYm = v => (v <= 100 ? v / 100 * (2 / 3) : 2 / 3 + (v - 100) / (MX - 100) / 3), fromYm = y => (y <= 2 / 3 ? y / (2 / 3) * 100 : 100 + (y - 2 / 3) * 3 * (MX - 100));
    fd.dataset.lk = 'bus'; fd.dataset.bus = CS.BUS_M;
    const val = () => this.busV(CS.BUS_M);
    const show = v => { st.classList.toggle('auto', !!CS.busPts(A.song(), CS.BUS_M)); num.textContent = CS.masterDb(v); st.classList.toggle('off', v <= 0); this.kpos(knob, fd, toYm(v)); };
    show(val());
    const set = (v, live) => { if (this.busTrim(CS.BUS_M, v)) { show(val()); A.sendSong(); if (!live) A.save(); return; } if (v === 100) delete A.P.master; else A.P.master = v; A.audio.post({ type: 'master', v }); show(v); if (!live) A.save(); };
    const at = e => { const r = fd.getBoundingClientRect(); let v = Math.round(fromYm(Math.max(0, Math.min(1, (r.bottom - e.clientY) / r.height)))); if (Math.abs(v - 100) <= 2) v = 100; return v; };
    const once = v => { if (v === val()) return; A.begin('all'); set(v); A.commit(); };
    fd.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); fd.setPointerCapture(e.pointerId); A.begin('all'); set(at(e), true);
      fd.onpointermove = ev => set(at(ev), true);
      fd.onpointerup = fd.onpointercancel = () => { fd.onpointermove = fd.onpointerup = fd.onpointercancel = null; A.commit(); A.save(); };
    };
    fd.ondblclick = num.ondblclick = () => once(100);
    fd.onwheel = e => { if (!this.wheel(e)) return; e.preventDefault(); const v0 = val(), d = e.deltaY < 0 ? 1 : -1; once(Math.max(0, Math.min(MX, Math.round((v0 + 5 * d) / 5) * 5))); };
    const M = this.master = { mL, mR, clip, pkb, pkn, show, val, lv: [0, 0], top: 0 };
    pkb.onclick = () => this.peakReset();
    this.peakShow();
    return grp;
  }
  /* [12-19 こあ「出力はマスターでかかる DAC みたいなもの、マスター向けのプラグインに、デフォルトはフラット」] the master's
     fixed OUTPUT slot, as the buses' DAC slots: the machine's line out (render.js STAGES: its high-pass, low-pass) on the
     whole mix, off (flat) by default. The dot switches it, a click or a right-click lists the hardware's stages. */
  outSlot() {
    const A = this.app, b = h('button', 'mxfs mxdac mxout'), led = h('i', 'l'), nm = h('em', '', ''), U = window.OUTUI;
    U.bind(A); b.append(led, h('span', '', 'OUT'), nm); b.title = T('outSlotH'); b.style.setProperty('--fc', '#5ee0c0');
    const P = window.Plugs, hit = P && P.ledZone ? P.ledZone(b) : () => false;
    b.upd = () => { const v = U.cur(); b.classList.toggle('ins', true); b.classList.toggle('on', v.on); b.classList.toggle('open', !!(P && P.isOpen('out')));
      const t = v.on ? U.name(v.k) + (v.a < 1 ? ' ' + Math.round(v.a * 100) + '%' : '') : 'FLAT'; if (nm.textContent !== t) nm.textContent = t; b.title = T('outSlotH') + '\n' + (v.on ? t : T('st_flat')); };
    // [12-19 こあ「DAC のようにウインドウを開いて、かかり具合を調整」] the dot: on / off; a click: the OUT window; a right-click: the menu
    const menu = () => {
      const m = h('div', 'pwmenu'); m.style.setProperty('--pa', '#5ee0c0'); const v = U.cur();
      const it = (lab, fn, cls) => { const x = h('button', cls || '', ''); x.textContent = lab; x.onclick = () => { m.remove(); fn(); }; m.append(x); return x; };
      it(T('mfxOpen'), () => U.open(A));
      it(T('st_flat'), () => U.change(o => { o.on = false; }), !v.on ? 'on' : '');
      m.append(h('hr'));
      for (const x of CS.HW[CS.hwOf(A.P)].stages.filter(k => k !== 'flat')) it(U.name(x), () => U.change(o => { o.on = true; o.k = x; }), v.on && v.k === x ? 'on' : '');
      P.menu(m, b);
    };
    b.onclick = e => { if (hit(e)) { U.change(o => { o.on = !o.on; }); return; } U.open(A); b.upd(); };
    b.oncontextmenu = e => { e.preventDefault(); menu(); };
    this.outUpd = () => { if (b.isConnected) b.upd(); };
    b.upd(); return b;
  }
  /* stereo hardware: the panner, a knob for where the channel sounds (-100 left … 100 right). The GB's NR51 has
     left, both and right only, so there it clicks to those three. Drag up / right for the right (Ctrl: finer), the
     wheel moves it by 5 (the GB: a third), double-click for the middle. With a pan line (automation) the knob follows
     the line at the play position and a turn moves the whole line (as the fader trims a volume line); while
     automation is being recorded (autorec.js) the turn writes the line. */
  panVal(id) { const A = this.app, p = A.playPos(); return CS.panAt(A.song(), id, p != null ? p : A.S.pos || 0); }
  lcr(c) { return CS.panKind(c) === 'lcr'; }
  putPan(id, v) {
    const A = this.app; if (this.rec && A.autoRec.write(id, 'pan', v, 'fader')) return;
    const tr = A.track(id), P = CS.autoPts(A.song(), id, 'pan');
    if (P) { const d = v - this.panVal(id); if (d) for (const q of P) q[1] = Math.max(-100, Math.min(100, Math.round(q[1] + d))); return; }
    if (v) tr.pan = v; else delete tr.pan;
  }
  monoPan(c) {
    const box = h('div', 'mxpn mono'); box.title = (CS.hwPans(c.hw) ? T('chipName')[c.chip] || c.chip : T('hwName')[c.hw]) + ' · MONO';
    box.innerHTML = '<svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="13.5" class="pb"/><circle cx="20" cy="20" r="3" class="pm"/></svg><em>MONO</em>';
    return box;
  }
  pan(c, small, tag) {
    const A = this.app, lcr = this.lcr(c), R = tag === 'i' ? 9 : small ? 9 : 21, K = c.id + (tag || (small ? 'm' : '')), S2 = R * 2 + 8, ns = 'http://www.w3.org/2000/svg';
    const box = h('div', small ? 'tpn' : 'mxpn'); box.dataset.lk = 'pan'; box.dataset.ch = c.id; const sv = document.createElementNS(ns, 'svg'), lab = h('em', '', '');
    sv.setAttribute('viewBox', `0 0 ${S2} ${S2}`); sv.setAttribute('width', S2); sv.setAttribute('height', S2);
    const cx = S2 / 2, cy = S2 / 2, A0 = -135, pt = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const arc = (d0, d1, r) => { const [x0, y0] = pt(d0, r), [x1, y1] = pt(d1, r); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${Math.abs(d1 - d0) > 180 ? 1 : 0} ${d1 > d0 ? 1 : 0} ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
    const el = (t, a) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); sv.append(e); return e; };
    el('path', { d: arc(A0, -A0, R + 1.5), class: 'pt' });
    if (lcr) for (const d of [A0, 0, -A0]) { const [x0, y0] = pt(d, R + 0.5), [x1, y1] = pt(d, R + 3.5); el('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'pk' }); }
    const val = el('path', { d: '', class: 'pv' });
    el('circle', { cx, cy, r: R - 2.5, class: 'pb' });
    const ptr = el('line', { x1: cx, y1: cy, x2: cx, y2: cy, class: 'pp' });
    box.append(sv, lab); box.title = T(lcr ? 'panH' : 'panFH') + '\n' + T('panKnobH');
    const show = v => {
      const d = v / 100 * -A0, [x, y] = pt(d, R - 4.5); ptr.setAttribute('x2', x.toFixed(2)); ptr.setAttribute('y2', y.toFixed(2));
      val.setAttribute('d', Math.abs(d) < 0.5 ? '' : arc(Math.min(0, d), Math.max(0, d), R + 1.5));
      { const t = lcr ? (v < 0 ? 'L' : v > 0 ? 'R' : 'C') : CS.panLabel(v); if (lab.textContent !== t) lab.textContent = t; } box.classList.toggle('auto', !!CS.autoPts(A.song(), c.id, 'pan'));
    };
    show(this.panVal(c.id)); (this.pans || (this.pans = {}))[K] = show; if (this.fv) delete this.fv['p' + K];
    const snap = v => { v = Math.max(-100, Math.min(100, v)); return lcr ? (v < -33 ? -100 : v > 33 ? 100 : 0) : Math.abs(v) <= 2 ? 0 : Math.round(v); };
    const set = (v, live) => { this.putPan(c.id, v); const w = this.panVal(c.id); for (const k of [c.id, c.id + 'm', c.id + 'i']) if (this.pans[k]) this.pans[k](w); A.sendSong(); A.roll.dirty = true; if (!live) A.save(); };
    box.onclick = e => e.stopPropagation();
    sv.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); sv.setPointerCapture(e.pointerId); this.grab();
      let raw = this.panVal(c.id), lx = e.clientX, ly = e.clientY; box.classList.add('held');
      sv.onpointermove = ev => { const f = ev.ctrlKey || ev.metaKey ? 0.25 : 1; raw = Math.max(-100, Math.min(100, raw + ((ev.clientX - lx) - (ev.clientY - ly)) * 1.6 * f)); lx = ev.clientX; ly = ev.clientY; const v = snap(raw); if (v !== this.panVal(c.id)) set(v, true); };
      sv.onpointerup = sv.onpointercancel = () => { sv.onpointermove = sv.onpointerup = sv.onpointercancel = null; box.classList.remove('held'); this.dropK(c.id, 'pan'); };
    };
    sv.ondblclick = lab.ondblclick = e => { e.stopPropagation(); if (!this.panVal(c.id)) return; this.grab(); set(0); this.dropK(c.id, 'pan'); };
    box.onwheel = e => { if (!this.wheel(e)) return; e.preventDefault(); e.stopPropagation(); const v0 = this.panVal(c.id), d = e.deltaY < 0 ? 1 : -1; const v = lcr ? snap(v0 + 100 * d) : Math.max(-100, Math.min(100, Math.round((v0 + 5 * d) / 5) * 5)); if (v === v0) return; this.grab(); set(v); this.dropK(c.id, 'pan'); };
    return box;
  }
  /* the compact fader in the channel list (shown when its rows are tall and wide enough): the same fader, lying down,
     with its number; double-click for 100, the wheel moves it by 5 */
  mini(c, noPan) {
    const A = this.app, box = h('div', 'tmx' + (this.onOff(c) ? ' oo' : '')), fd = h('div', 'tmf'), knob = h('i', 'tmk'), num = h('em', 'tmv');
    fd.append(h('i', 'tmt'), h('i', 'tmu'), knob); box.append(fd, num); box.title = T('mixHelp');
    if (CS.panKind(c) && !noPan) box.append(this.pan(c, true));
    const show = v => { box.classList.toggle('auto', this.auto(c.id)); const b = (toY(v) * 100).toFixed(2) + '%', t = this.onOff(c) ? (v > 0 ? 'ON' : 'OFF') : Math.round(v) + '%'; if (knob.style.left !== b) { knob.style.left = b; fd.style.setProperty('--pct', b); } if (num.textContent !== t) num.textContent = t; box.classList.toggle('off', v <= 0); };
    show(this.val(c.id)); show.el = box;
    // (one channel can show its fader twice: its row in the track list and the inspector) the ones still on the page
    const M = this.minis || (this.minis = {}), all = ((M[c.id] && M[c.id].all) || []).filter(f => f.el.isConnected).concat(show);
    const each = v => { for (const f of all) f(v); }; each.all = all; M[c.id] = each; if (this.fv) delete this.fv['m' + c.id];
    const at = e => { const r = fd.getBoundingClientRect(); let v = fromY(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); if (this.onOff(c)) v = v >= UNITY / 2 ? UNITY : 0; else { v = Math.round(v); if (Math.abs(v - UNITY) <= 2) v = UNITY; } return v; };
    const set = (v, live) => { this.put(c.id, v); const w = this.val(c.id); M[c.id](w); A.sendSong(); A.roll.dirty = true; if (this.strips[c.id]) this.strips[c.id].show(w); if (!live) A.save(); };
    box.onclick = e => e.stopPropagation();
    fd.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); fd.setPointerCapture(e.pointerId); this.grab(); set(at(e), true);
      fd.onpointermove = ev => set(at(ev), true);
      fd.onpointerup = fd.onpointercancel = () => { fd.onpointermove = fd.onpointerup = fd.onpointercancel = null; this.drop(c.id); };
    };
    const reset = e => { e.stopPropagation(); this.grab(); set(UNITY); this.drop(c.id); };
    fd.ondblclick = reset; num.ondblclick = reset;
    box.onwheel = e => { if (!this.wheel(e)) return; e.preventDefault(); const v0 = this.val(c.id), d = e.deltaY < 0 ? 1 : -1; const v = this.onOff(c) ? (d > 0 ? UNITY : 0) : Math.max(0, Math.min(CS.MIX_MAX, Math.round((v0 + 5 * d) / 5) * 5)); if (v === v0) return; this.grab(); set(v); this.drop(c.id); };
    return box;
  }
  /* a bus's (or the master's) compact fader, on its bus track's row: dB, 0 … 200 %, double-click for 0 dB; with a line it
     shows the line here and a move shifts the whole line (as the strip's fader) */
  busMini(k) {
    const A = this.app, M = k === CS.BUS_M, MX = CS.busMax(k), box = h('div', 'tmx bmx'), fd = h('div', 'tmf'), knob = h('i', 'tmk'), num = h('em', 'tmv');
    fd.append(h('i', 'tmt'), h('i', 'tmu'), knob); box.append(fd, num); box.title = M ? T('masterH') : T('busH');
    const toX = v => (v <= 100 ? v / 100 * (2 / 3) : 2 / 3 + (v - 100) / (MX - 100) / 3), fromX = x => (x <= 2 / 3 ? x / (2 / 3) * 100 : 100 + (x - 2 / 3) * 3 * (MX - 100));
    const show = v => { box.classList.toggle('auto', !!CS.busPts(A.song(), k)); const b = (toX(v) * 100).toFixed(2) + '%', t = v <= 0 ? '−∞' : (Math.round(20 * Math.log10(v / 100) * 10) / 10).toFixed(1); if (knob.style.left !== b) { knob.style.left = b; fd.style.setProperty('--pct', b); } if (num.textContent !== t) num.textContent = t; };
    show(this.busV(k)); (this.busMinis || (this.busMinis = {}))[k] = show; if (this.fv) delete this.fv['x' + k];
    const put = (v, live) => {
      if (!this.busTrim(k, v)) { if (M) { if (v === 100) delete A.P.master; else A.P.master = v; A.audio.post({ type: 'master', v }); } else { const sg = A.song(); if (v === 100) { if (sg.bus) { delete sg.bus[k]; if (!Object.keys(sg.bus).length) delete sg.bus; } } else (sg.bus || (sg.bus = {}))[k] = v; } }
      const w = this.busV(k); show(w); if (this.buses && this.buses[k]) this.buses[k].show(w); if (M && this.master) this.master.show(w); A.sendSong(); if (!live) A.save();
    };
    const at = e => { const r = fd.getBoundingClientRect(); let v = Math.round(fromX(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)))); if (Math.abs(v - 100) <= 2) v = 100; return v; };
    box.onclick = e => e.stopPropagation();
    fd.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); fd.setPointerCapture(e.pointerId); A.begin('all'); put(at(e), true);
      fd.onpointermove = ev => put(at(ev), true);
      fd.onpointerup = fd.onpointercancel = () => { fd.onpointermove = fd.onpointerup = fd.onpointercancel = null; A.commit(); A.save(); };
    };
    const reset = e => { e.stopPropagation(); A.begin('all'); put(100); A.commit(); };
    fd.ondblclick = reset; num.ondblclick = reset;
    box.onwheel = e => { if (!this.wheel(e)) return; e.preventDefault(); const v0 = this.busV(k), d = e.deltaY < 0 ? 1 : -1, v = Math.max(0, Math.min(MX, Math.round((v0 + 5 * d) / 5) * 5)); if (v === v0) return; A.begin('all'); put(v); A.commit(); };
    return box;
  }
  refresh() { for (const id in this.strips) this.strips[id].show(this.val(id)); for (const k in this.buses || {}) this.buses[k].show(this.buses[k].val()); }
  /* [12-19 こあ「B8 の負荷、削れるところがあるか」] a fader's knob at y (0 … 1 up its track). A knob that is an element and
     moves (bottom, top or a transform), or grows, makes the page work out its layers again in that frame (~15 ms with the
     mixer's strips, a dozen times a second under a volume line), and a canvas would be a layer of its own for every
     fader. So the knob is a picture (knobSprite: drawn once per look, the strip's, the bus's, the master's, a line's, an
     on/off channel's, dimmed when off) on a box that never moves (the track and the knob's margin above and below), and
     only the picture's place in it changes (background-position, as the meters' fill), on a device pixel. */
  kpos(el, fd, y) {
    if (!this.fro && window.ResizeObserver) this.fro = new ResizeObserver(es => { for (const e of es) { const f = e.target; f._fw = e.contentRect.width; f._fh = e.contentRect.height; f._tk = null; if (f._kc) this.kdraw(f._kc, f); } });
    if (!this.dprW) { const arm = () => { const q = matchMedia(`(resolution: ${devicePixelRatio || 1}dppx)`); q.addEventListener('change', () => { arm(); this.refresh(); }, { once: true }); }; this.dprW = true; arm(); }   // (another screen: the pictures at its pixels)
    fd._ky = Math.max(0, Math.min(1, y)); fd._kc = el; if (this.fro && !fd._fo) { fd._fo = true; this.fro.observe(fd); }
    if (fd._fh > 0) this.kdraw(el, fd);
  }
  kdraw(el, fd) {
    const W = fd._fw, H = fd._fh, d = devicePixelRatio || 1, st = fd.closest('.mxc'); if (!(W > 0 && H > 0) || !st) return;
    const look = st.classList.contains('auto') ? 'auto' : st.classList.contains('oo') ? 'oo' : st.classList.contains('mxmst') ? 'master' : st.classList.contains('mxbus') ? 'bus' : 'strip';
    const off = st.classList.contains('off'), c = fd._c || (fd._c = getComputedStyle(fd).getPropertyValue('--c').trim() || '#5ee0c0');   // (the chip's colour: a strip is built again when it changes)
    const key = [look, off, c, W, d].join('|');
    if (el._key !== key) { el._key = key; el.style.backgroundImage = 'url(' + knobSprite(look, off, c, W, d) + ')'; el.style.backgroundSize = W + 'px ' + (22 + 2 * KNOB_PAD) + 'px'; el._at = null; }
    // the picture's top in device px, on the pixel the element knob was put on: the page places the knob and this box
    // each from where it lies on the page (the track's top T), so a track at a fraction of a pixel moves the two apart
    if (fd._tk !== key) { fd._tk = key; fd._ft = fd.getBoundingClientRect().top + scrollY; }
    const T = fd._ft || 0, at = Math.floor((T + H - fd._ky * H - 11) * d + 1e-3) - Math.floor((T - KNOB_PAD) * d + 1e-3) - Math.round(KNOB_PAD * d);   // (the page put the knob on the pixel below its edge, not the nearest)
    if (el._at === at) return; el._at = at; el.style.backgroundPosition = '0 ' + at / d + 'px';
  }
  // the faders of channels with a volume line follow it (to the play position, playing or not); a channel whose line
  // was just taken away goes back to its own level. Only a changed value touches the page.
  follow() {
    const s = this.app.song(), seen = this.fv || (this.fv = {});
    const go = (id, fn, key) => { const a = !!CS.autoPts(s, id, 'vol'), v = this.val(id), k = (a ? 'a' : 'm') + Math.round(v * 10); if (seen[key] === k) return; seen[key] = k; fn(v); };
    for (const id in this.strips) go(id, this.strips[id].show, 's' + id);
    for (const id in this.minis || {}) go(id, this.minis[id], 'm' + id);
    // the bus and master faders with a line (song.busAuto)
    const gb = (k, B) => { const a = !!CS.busPts(s, k), v = B.val(), kk = (a ? 'a' : 'm') + Math.round(v * 10); if (seen['b' + k] === kk) return; seen['b' + k] = kk; B.show(v); };
    for (const k in this.buses || {}) gb(k, this.buses[k]);
    for (const k in this.busMinis || {}) { const f = this.busMinis[k], v = this.busV(k), kk = (CS.busPts(s, k) ? 'a' : 'm') + Math.round(v * 10); if (seen['x' + k] !== kk) { seen['x' + k] = kk; f(v); } }
    if (this.master) gb(CS.BUS_M, this.master);
    // the panners of channels with a pan line, the same way
    for (const k in this.pans || {}) { const id = /[mi]$/.test(k) ? k.slice(0, -1) : k, a = !!CS.autoPts(s, id, 'pan'), v = this.panVal(id), key = 'p' + k, kk = (a ? 'a' : 'm') + Math.round(v); if (seen[key] === kk) continue; seen[key] = kk; this.pans[k](v); }
  }
  // the meters, from the state the worklet sends: what the channel plays now (its 0-15 level), falling back slowly
  meters(st, pk) {
    const M = this.master;
    if (M && M.mL.isConnected) {
      const db = x => (x > 1e-5 ? Math.max(0, 1 + 20 * Math.log10(x) / 48) : 0), p = pk || [0, 0];
      [M.mL, M.mR].forEach((e, k) => { const v = M.lv[k] = Math.max(Math.min(1, db(p[k])), M.lv[k] * 0.86); setV(e, v); });
      if (this.app.playing && !this.wasPlaying) this.peakReset(); this.wasPlaying = this.app.playing;
      const top = Math.max(p[0], p[1]); if (top > M.top) { M.top = top; this.peakShow(); }
    }
    for (const id in this.strips) {
      const s = st && st[id], c = CS.chan(id);
      let v = 0; if (s) v = c.kind === 'tri' ? (s[0] > 0 && s[2] ? 0.8 : 0) : c.kind === 'dpcm' ? (s[2] && s[6] >= 0 && s[7] < 30 ? 0.85 * (1 - s[7] / 40) : 0) : s[0] / 15;
      const L = this.lv[id] = Math.max(v, (this.lv[id] || 0) * 0.82);
      setV(this.strips[id].meter, L);
    }
    for (const k in this.buses || {}) {   // a bus: its loudest channel, times its fader (silent when muted)
      const B = this.buses[k]; let v = 0; if (!this.busSilent(k)) { for (const id of B.ids) v = Math.max(v, this.lv[id] || 0); v = Math.min(1, v * B.val() / 100); }
      B.lv = v; setV(B.meter, v);
    }
  }
  // the highest peak since the last reset, in dB (one decimal), red with the CLIP light above 0 dB
  peakShow() { const M = this.master; if (!M) return; const t = M.top, d = t > 1e-5 ? 20 * Math.log10(t) : -Infinity; M.pkn.textContent = d === -Infinity ? '−∞' : (d >= 0.05 ? '+' : d <= -0.05 ? '−' : '') + Math.abs(d).toFixed(1); const over = d >= 0; M.pkb.classList.toggle('over', over); M.clip.classList.toggle('on', over); }
  peakReset() { const M = this.master; if (!M) return; M.top = 0; this.peakShow(); }
  quiet() { for (const id in this.strips) { this.lv[id] = 0; setV(this.strips[id].meter, 0); } for (const k in this.buses || {}) setV(this.buses[k].meter, 0); const M = this.master; if (M) { M.lv = [0, 0]; setV(M.mL, 0); setV(M.mR, 0); } }
}
CS.Mixer = Mixer;
})(typeof globalThis !== 'undefined' ? globalThis : this);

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
// the fader's travel: 0 at the bottom, 100 at two thirds, MIX_MAX at the top (more room below 100, where it is used)
const toY = v => (v <= UNITY ? (v / UNITY) * (2 / 3) : 2 / 3 + ((v - UNITY) / (CS.MIX_MAX - UNITY)) * (1 / 3));
const fromY = y => (y <= 2 / 3 ? (y / (2 / 3)) * UNITY : UNITY + ((y - 2 / 3) / (1 / 3)) * (CS.MIX_MAX - UNITY));

class Mixer {
  constructor(app) { this.app = app; this.el = document.querySelector('.mixw'); this.lv = {}; this.strips = {}; }
  onOff(c) { return c.kind === 'tri' || c.kind === 'dpcm'; }
  // the fader's value: where the channel has a volume line, the line at the play position (the fader follows it)
  val(id) { const A = this.app, s = A.song(); if (CS.autoPts(s, id, 'vol')) { const p = A.playPos(); return CS.faderAt(s, id, p != null ? p : A.S.pos || 0); } const tr = s.tracks[id]; return tr && tr.mix != null ? tr.mix : UNITY; }
  auto(id) { return !!CS.autoPts(this.app.song(), id, 'vol'); }
  /* a fader taken and let go: one undo step; while automation is being recorded (autorec.js) the move writes the
     volume line at the play position instead, and letting go ends the touch */
  grab() { this.rec = !!(this.app.autoRec && this.app.autoRec.on()); if (!this.rec) this.app.begin('song'); }
  drop(id) { if (this.rec) this.app.autoRec.release(id, 'vol'); else this.app.commit(); this.rec = false; }
  // a fader moved: track.mix; with a volume line, the whole line moves up or down by as much (a trim)
  put(id, v) {
    const A = this.app; if (this.rec && A.autoRec.write(id, 'vol', v, 'fader')) return;
    const tr = A.track(id), P = CS.autoPts(A.song(), id, 'vol');
    if (P) { const d = v - this.val(id); if (d) { for (const q of P) q[1] = Math.max(0, Math.min(CS.MIX_MAX, Math.round((q[1] + d) * 10) / 10)); } return; }
    if (v === UNITY) delete tr.mix; else tr.mix = v;
  }
  build() {
    const A = this.app, S = A.S, P = A.P, el = this.el; el.innerHTML = ''; this.strips = {}; this.fv = {};
    const box = h('div', 'mxs');
    let grp = null, chip = null;
    for (const c of CS.CH) {
      if (!CS.chipOn(P, c.chip) || (c.chip === 'N163' && c.idx >= CS.n163Count(P.chips))) continue;
      if (c.chip !== chip) { chip = c.chip; grp = h('div', 'mxg'); grp.style.setProperty('--c', A.chipColor(chip)); const hd = h('div', 'mxh', T('chipName')[chip] || chip); grp.append(hd); const row = h('div', 'mxr'); grp.append(row); grp.row = row; box.append(grp); }
      grp.row.append(this.strip(c));
    }
    el.append(box);
    const help = h('i', 'hq mxq', '?'); help.title = T('mixHelp'); el.append(help);
  }
  strip(c) {
    const A = this.app, S = A.S, st = h('div', 'mxc' + (c.id === S.ch ? ' on' : '') + (this.onOff(c) ? ' oo' : ''));
    const nm = h('b', 'mxn'); nm.textContent = CS.trackName(A.song(), c); nm.title = c.short + ' · ' + CS.KIND[c.kind].label; { const g = document.createElement('i'); g.className = 'kg'; g.dataset.k = CS.glyphOf(c.kind); nm.prepend(g); }
    nm.onclick = () => A.pickChannel(c.id);
    const body = h('div', 'mxb'), meter = h('i', 'mxm'), fd = h('div', 'mxf'), rail = h('i', 'mxt'), uni = h('i', 'mxu'), knob = h('i', 'mxk');
    fd.append(rail, uni, knob); body.append(meter, fd);
    const num = h('em', 'mxv'); num.title = T('mixReset');
    const btns = h('div', 'mxbt');
    const m = h('button', 'ms' + (S.mute.has(c.id) ? ' on' : ''), 'M'); m.title = T('mute');
    const so = h('button', 'ms so' + (S.solo.has(c.id) ? ' on' : ''), 'S'); so.title = T('solo');
    m.onclick = () => { S.mute.has(c.id) ? S.mute.delete(c.id) : S.mute.add(c.id); A.sendMute(); A.refreshTracks(); this.build(); };
    so.onclick = e => { if (e.altKey) { const only = S.solo.size === 1 && S.solo.has(c.id); S.solo.clear(); if (!only) S.solo.add(c.id); } else S.solo.has(c.id) ? S.solo.delete(c.id) : S.solo.add(c.id); A.sendMute(); A.refreshTracks(); this.build(); };
    btns.append(m, so);
    st.append(nm, body, num);
    if (CS.HW[CS.hwOf(A.P)].stereo) st.append(this.pan(c));
    st.append(btns);
    const show = v => { st.classList.toggle('auto', this.auto(c.id)); knob.style.bottom = (toY(v) * 100).toFixed(2) + '%'; num.textContent = this.onOff(c) ? (v > 0 ? 'ON' : 'OFF') : Math.round(v) + '%'; st.classList.toggle('off', v <= 0); };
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
    fd.onwheel = e => { e.preventDefault(); const v0 = this.val(c.id), d = e.deltaY < 0 ? 1 : -1; const v = this.onOff(c) ? (d > 0 ? UNITY : 0) : Math.max(0, Math.min(CS.MIX_MAX, Math.round((v0 + 5 * d) / 5) * 5)); if (v === v0) return; this.grab(); set(v); this.drop(c.id); A.refreshTracks(); };
    return st;
  }
  /* stereo hardware: where the channel sounds, left, both or right (the GB's NR51 has just those three) */
  pan(c) {
    const A = this.app, v = CS.panOf(A.song(), c.id);
    if (CS.HW[CS.hwOf(A.P)].pan === 'fine') {   // a pan in fine steps (PC Engine): a slider, double-click for the middle
      const box = h('div', 'mxpf'), r = h('input'), lab = h('em', '', ''); r.type = 'range'; r.min = -100; r.max = 100; r.step = 5; r.value = v; box.title = T('panFH');
      const show = x => { lab.textContent = x === 0 ? 'C' : (x < 0 ? 'L' : 'R') + Math.abs(x); };
      const put = x => { const tr = A.track(c.id); if (x) tr.pan = x; else delete tr.pan; A.sendSong(); show(x); };
      let held = false;
      r.oninput = () => { if (!held) { A.begin('song'); held = true; } put(+r.value); };
      r.onchange = () => { if (held) { A.commit(); held = false; A.save(); } };
      box.ondblclick = () => { if (!CS.panOf(A.song(), c.id)) return; A.begin('song'); put(0); r.value = 0; A.commit(); A.save(); };
      show(v); box.append(r, lab); return box;
    }
    const box = h('div', 'mxp'), at = v < -33 ? -100 : v > 33 ? 100 : 0;
    box.title = T('panH');
    for (const [k, lab] of [[-100, 'L'], [0, 'C'], [100, 'R']]) {
      const b = h('button', at === k ? 'on' : '', lab); b.title = T('pan_' + lab);
      b.onclick = () => { if (k === at) return; A.begin('song'); const tr = A.track(c.id); if (k) tr.pan = k; else delete tr.pan; A.commit(); A.sendSong(); A.save(); this.build(); };
      box.append(b);
    }
    return box;
  }
  /* the compact fader in the channel list (shown when its rows are tall and wide enough): the same fader, lying down,
     with its number; double-click for 100, the wheel moves it by 5 */
  mini(c) {
    const A = this.app, box = h('div', 'tmx' + (this.onOff(c) ? ' oo' : '')), fd = h('div', 'tmf'), knob = h('i', 'tmk'), num = h('em', 'tmv');
    fd.append(h('i', 'tmt'), h('i', 'tmu'), knob); box.append(fd, num); box.title = T('mixHelp');
    const show = v => { box.classList.toggle('auto', this.auto(c.id)); knob.style.left = (toY(v) * 100).toFixed(2) + '%'; num.textContent = this.onOff(c) ? (v > 0 ? 'ON' : 'OFF') : Math.round(v) + '%'; box.classList.toggle('off', v <= 0); };
    show(this.val(c.id)); (this.minis || (this.minis = {}))[c.id] = show; if (this.fv) delete this.fv['m' + c.id];
    const at = e => { const r = fd.getBoundingClientRect(); let v = fromY(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); if (this.onOff(c)) v = v >= UNITY / 2 ? UNITY : 0; else { v = Math.round(v); if (Math.abs(v - UNITY) <= 2) v = UNITY; } return v; };
    const set = (v, live) => { this.put(c.id, v); const w = this.val(c.id); show(w); A.sendSong(); A.roll.dirty = true; if (this.strips[c.id]) this.strips[c.id].show(w); if (!live) A.save(); };
    box.onclick = e => e.stopPropagation();
    fd.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); fd.setPointerCapture(e.pointerId); this.grab(); set(at(e), true);
      fd.onpointermove = ev => set(at(ev), true);
      fd.onpointerup = fd.onpointercancel = () => { fd.onpointermove = fd.onpointerup = fd.onpointercancel = null; this.drop(c.id); };
    };
    const reset = e => { e.stopPropagation(); this.grab(); set(UNITY); this.drop(c.id); };
    fd.ondblclick = reset; num.ondblclick = reset;
    box.onwheel = e => { e.preventDefault(); const v0 = this.val(c.id), d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : -e.deltaY) > 0 ? 1 : -1; const v = this.onOff(c) ? (d > 0 ? UNITY : 0) : Math.max(0, Math.min(CS.MIX_MAX, Math.round((v0 + 5 * d) / 5) * 5)); if (v === v0) return; this.grab(); set(v); this.drop(c.id); };
    return box;
  }
  refresh() { for (const id in this.strips) this.strips[id].show(this.val(id)); }
  // the faders of channels with a volume line follow it (to the play position, playing or not); a channel whose line
  // was just taken away goes back to its own level. Only a changed value touches the page.
  follow() {
    const s = this.app.song(), seen = this.fv || (this.fv = {});
    const go = (id, fn, key) => { const a = !!CS.autoPts(s, id, 'vol'), v = this.val(id), k = (a ? 'a' : 'm') + Math.round(v * 10); if (seen[key] === k) return; seen[key] = k; fn(v); };
    for (const id in this.strips) go(id, this.strips[id].show, 's' + id);
    for (const id in this.minis || {}) go(id, this.minis[id], 'm' + id);
  }
  // the meters, from the state the worklet sends: what the channel plays now (its 0-15 level), falling back slowly
  meters(st) {
    for (const id in this.strips) {
      const s = st && st[id], c = CS.CH.find(x => x.id === id);
      let v = 0; if (s) v = c.kind === 'tri' ? (s[0] > 0 && s[2] ? 0.8 : 0) : c.kind === 'dpcm' ? (s[2] && s[6] >= 0 && s[7] < 30 ? 0.85 * (1 - s[7] / 40) : 0) : s[0] / 15;
      const L = this.lv[id] = Math.max(v, (this.lv[id] || 0) * 0.82);
      this.strips[id].meter.style.setProperty('--v', L.toFixed(3));
    }
  }
  quiet() { for (const id in this.strips) { this.lv[id] = 0; this.strips[id].meter.style.setProperty('--v', 0); } }
}
CS.Mixer = Mixer;
})(typeof globalThis !== 'undefined' ? globalThis : this);

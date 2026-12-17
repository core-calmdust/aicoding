/* BIT8YTE — the quantize's controls (js/core/quant.js). [12-17 こあ「Q キーでノートやリージョンを選択した状態で反映、
   クオンタイズの詳細はピアノロール上に」]
   [12-17 こあ「クオンタイズのボックスは常に出ている方が作業しやすい」] A box at the top of the inspector (the left
   column, #qbox), always there: the grid, the strength, swing and range, the ends, a picture of the grid it makes
   (swing, the stretch each point takes, how far a note moves), what Q takes now and the button. While the pointer is
   on the box the roll draws where each note would go (Roll.drawQuant). */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
class Quant {
  constructor(app) {
    this.app = app; this.hot = false; this.box = $('#qbox');
    // the roll shows where the notes would go while the pointer is on the box
    this.box.addEventListener('pointerenter', () => { this.hot = true; app.roll.dirty = true; });
    this.box.addEventListener('pointerleave', () => { this.hot = false; app.roll.dirty = true; });
    this.build();
  }
  live() { return this.hot; }
  valName(k) { return { 2: '1/2', 4: '1/4', 8: '1/8', '8t': '1/8T', 16: '1/16', '16t': '1/16T', 32: '1/32' }[k] || k; }
  gridName() { const A = this.app, s = A.S.snap; return s === 'f' ? T('qFrames') : s === 'bar' ? T('qBar') : this.valName(s); }
  build() {
    const A = this.app, o = A.S.q, P = this.box; P.innerHTML = '';
    const hd = h('div', 'qhd'); hd.append(h('b', '', T('qTitle')), h('kbd', '', window.StudioKeys ? (window.StudioKeys.keysOf('quant').map(k => window.StudioKeys.label(k))[0] || '') : 'Q')); P.append(hd);
    // the grid, as buttons
    const gr = h('div', 'qrow qg'); gr.append(h('span', 'ql', T('qVal')));
    const sg = h('div', 'sg qsg');
    for (const [k] of CS.QVALS) { const b = h('button', o.q === k ? 'on' : '', k === 'grid' ? '<small>' + T('qGridS') + '</small>' : '<small>' + this.valName(k) + '</small>'); b.title = k === 'grid' ? T('qGridF', { g: this.gridName() }) : this.valName(k); b.onclick = () => A.qSet({ q: k }); sg.append(b); }
    gr.append(sg); P.append(gr);
    // the sliders: strength, swing, range
    const sl = (key, lo, hi, lab, help, fmt) => {
      const r = h('div', 'qrow'); const l = h('span', 'ql', lab); l.title = help; r.append(l);
      const inp = h('input'); inp.type = 'range'; inp.min = lo; inp.max = hi; inp.value = o[key]; inp.title = help;
      const out = h('b', 'qv', fmt(o[key]));
      inp.oninput = () => { out.textContent = fmt(+inp.value); A.qSet({ [key]: +inp.value }); };
      inp.ondblclick = () => { inp.value = CS.QDEF[key]; inp.oninput(); };
      r.append(inp, out); P.append(r); return inp;
    };
    sl('str', 0, 100, T('qStr'), T('qStrH'), v => v + '%');
    sl('sw', 50, 75, T('qSw'), T('qSwH'), v => v <= 50 ? T('qOff') : v + '%');
    sl('rng', 0, 100, T('qRng'), T('qRngH'), v => v >= 100 ? T('qAll') : v + '%');
    const ck = h('label', 'ck qck'); const ci = h('input'); ci.type = 'checkbox'; ci.checked = !!o.end; ci.onchange = () => A.qSet({ end: ci.checked ? 1 : 0 });
    ck.append(ci, h('span', '', T('qEnd'))); ck.title = T('qEndH'); P.append(ck);
    // the picture of the grid
    const cv = this.cv = h('canvas', 'qpic'); P.append(cv);
    if (!this.ro && window.ResizeObserver) this.ro = new ResizeObserver(() => this.draw()); if (this.ro) { this.ro.disconnect(); this.ro.observe(cv); }
    const ft = h('div', 'qft'); this.cnt = h('span', 'qcnt'); const go = this.go = h('button', 'tb qgo', T('qApply')); go.onclick = () => A.quantize(); ft.append(this.cnt, go); P.append(ft);
    this.draw(); this.count();
  }
  // the box follows the settings (a slider being dragged is left alone; the rest drawn again)
  ui() {
    const A = this.app, o = A.S.q, ae = document.activeElement;
    if (ae && this.box.contains(ae) && ae.type === 'range') { this.box.querySelectorAll('.qsg button').forEach((b, i) => b.classList.toggle('on', CS.QVALS[i][0] === o.q)); this.draw(); this.count(); return; }
    this.build();
  }
  // what Q would take now (the roll calls this as it draws the preview)
  count(plan) {
    if (!this.cnt) return; const A = this.app, Q = A.qTargets();
    const n = Q ? Q.notes.length : 0, m = plan ? plan.length : A.qPreview().length;
    const t = !Q ? T('qNone') : !n ? T('qEmpty') : T(Q.how === 'regions' ? 'qWhatR' : 'qWhat', { n, m });
    if (this.cnt.textContent !== t) this.cnt.textContent = t; this.cnt.classList.toggle('mu', !n); if (this.go) this.go.disabled = !n;
  }
  // two beats of the grid: its points (the swung ones lit), the stretch each takes (range), and three notes pulled
  // as far as the strength says
  draw() {
    const cv = this.cv; if (!cv) return; const A = this.app, o = A.S.q, d = devicePixelRatio || 1;
    const W = cv.clientWidth || 320, H = 70; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.height = H + 'px';
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const step = A.qGrid(), x0 = 10, x1 = W - 10;
    if (!(step > 0)) { g.fillStyle = '#8b97a8'; g.font = '500 13px Outfit, "Zen Kaku Gothic New", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T('qFrame'), W / 2, H / 2); return; }
    const span = Math.max(8, step * 4), px = x => x0 + (x / span) * (x1 - x0), pt = k => (k & 1) ? (k - 1) * step + 2 * step * o.sw / 100 : k * step;
    const yb = H - 14;
    // beats and the straight grid
    for (let b = 0; b <= span; b += 4) { g.fillStyle = 'rgba(160,190,255,.25)'; g.fillRect(Math.round(px(b)), 6, 1, yb - 6); }
    const K = Math.round(span / step);
    for (let k = 0; k <= K; k++) { const x = Math.round(px(k * step)) + .5; g.strokeStyle = 'rgba(255,255,255,.12)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(x, 10); g.lineTo(x, yb); g.stroke(); g.setLineDash([]); }
    // the range each point takes
    const half = o.rng >= 100 ? null : o.rng / 100 * step / 2;
    for (let k = 0; k <= K; k++) {
      const p = pt(k); if (p > span + 1e-9) break; const a = half == null ? (k ? (pt(k - 1) + p) / 2 : 0) : p - half, e = half == null ? (k < K ? (p + pt(k + 1)) / 2 : span) : p + half;
      g.fillStyle = (k & 1) && o.sw > 50 ? 'rgba(255,205,80,.22)' : 'rgba(94,224,192,.2)'; g.fillRect(px(Math.max(0, a)) + 1, yb - 6, Math.max(0, px(Math.min(span, e)) - px(Math.max(0, a)) - 2), 6);
    }
    // the points
    for (let k = 0; k <= K; k++) { const p = pt(k); if (p > span + 1e-9) break; const sw = (k & 1) && o.sw > 50; g.fillStyle = sw ? '#ffcd50' : '#5ee0c0'; g.beginPath(); g.arc(px(p), yb - 3, 3.2, 0, Math.PI * 2); g.fill(); }
    // three sample notes (late, early, far off): where they are (dashed) and where they land
    [[0.3, 0], [-0.3, 2], [0.46, 3]].forEach(([off, k], i) => {
      const at = pt(k) + off * step; if (at < 0 || at > span) return; const y = 9 + i * 13, w = Math.max(10, px(step * 0.7) - px(0));
      const P = CS.qPlan([{ t: at * 1000, d: 1 }], { step: t => t / 1000, at: x => Math.round(x * 1000) }, step, Object.assign({}, o, { end: 0 }));
      const to = P.length ? P[0].t / 1000 : at, xa = px(at), xb = px(to);
      g.strokeStyle = 'rgba(200,210,225,.45)'; g.setLineDash([3, 2]); g.strokeRect(xa + .5, y + .5, w - 1, 8); g.setLineDash([]);
      if (Math.abs(xb - xa) > 2) { const dir = xb > xa ? 1 : -1; g.strokeStyle = 'rgba(94,224,192,.85)'; g.beginPath(); g.moveTo(xa, y + 4); g.lineTo(xb - dir * 3, y + 4); g.stroke(); }
      g.fillStyle = Math.abs(xb - xa) > .5 ? '#e6ebf2' : 'rgba(230,235,242,.5)'; g.fillRect(xb, y, w, 9); g.fillStyle = '#5ee0c0'; g.fillRect(xb - 1, y - 1, 2, 11);
    });
  }
}
window.StudioQuant = Quant;
})();

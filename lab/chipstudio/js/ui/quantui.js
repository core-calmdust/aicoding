/* BIT8YTE — the quantize's controls (js/core/quant.js). [12-17 こあ「Q キーでノートやリージョンを選択した状態で反映、
   クオンタイズの詳細はピアノロール上に」]
   [12-17 こあ「Logic スタイル：クオンタイズ（プルダウン）・スイング、強度と範囲はピアノロール上に配置」] The grid and
   the swing are in the inspector's region section (insp.js); the strength, the range and the ends are on the edit bar
   above the roll (#qbar). While the pointer is on any of them the roll draws where each note would go
   (Roll.drawQuant). */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
class Quant {
  constructor(app) {
    this.app = app; this.hot = 0; this.bar = $('#qbar'); this.go = null;
    this.watch(this.bar); this.build();
  }
  // the roll shows where the notes would go while the pointer is on el
  watch(el) {
    if (!el || el._qw) return; el._qw = 1;
    el.addEventListener('pointerenter', () => { this.hot++; this.app.roll.dirty = true; });
    el.addEventListener('pointerleave', () => { this.hot = Math.max(0, this.hot - 1); this.app.roll.dirty = true; });
  }
  live() { return this.hot > 0; }
  valName(k) { return { 2: '1/2', 4: '1/4', 8: '1/8', '8t': '1/8T', 16: '1/16', '16t': '1/16T', 32: '1/32' }[k] || k; }
  gridName() { const A = this.app, s = A.S.snap; return s === 'f' ? T('qFrames') : s === 'bar' ? T('qBar') : this.valName(s); }
  // the edit bar's part: Q, the strength, the range, the ends
  build() {
    const A = this.app, o = A.S.q, P = this.bar; if (!P) return; P.innerHTML = '';
    const q = h('b', 'qbl', 'Q'); q.title = T('qTitle'); P.append(q);
    const sl = (key, lo, hi, lab, help, fmt) => {
      const w = h('label', 'mini qsl'); w.title = help; const l = h('span', '', lab);
      const inp = h('input'); inp.type = 'range'; inp.min = lo; inp.max = hi; inp.value = o[key];
      const out = h('b', 'qv', fmt(o[key]));
      inp.oninput = () => { out.textContent = fmt(+inp.value); A.qSet({ [key]: +inp.value }); };
      inp.ondblclick = () => { inp.value = CS.QDEF[key]; inp.oninput(); };
      w.append(l, inp, out); P.append(w); return inp;
    };
    sl('str', 0, 100, T('qStr'), T('qStrH'), v => v + '%');
    sl('rng', 0, 100, T('qRng'), T('qRngH'), v => (v >= 100 ? T('qAll') : v + '%'));
    const ck = h('label', 'ck qck'); const ci = h('input'); ci.type = 'checkbox'; ci.checked = !!o.end; ci.onchange = () => A.qSet({ end: ci.checked ? 1 : 0 });
    ck.append(ci, h('span', '', T('qEndS'))); ck.title = T('qEndH'); P.append(ck);
    this.count();
  }
  // the controls follow the settings (a slider being dragged is left alone)
  ui() {
    const ae = document.activeElement;
    if (!(ae && this.bar && this.bar.contains(ae) && ae.type === 'range')) this.build();
    if (this.app.insp) this.app.insp.qUI();
  }
  // what Q would take now (the roll calls this as it draws): the region section's button says it
  count(plan) {
    const b = this.go; if (!b || !b.isConnected) return; const A = this.app, Q = A.qTargets();
    const n = Q ? Q.notes.length : 0, m = plan ? plan.length : n ? A.qPreview().length : 0;
    const t = !Q ? T('qNone') : !n ? T('qEmpty') : T(Q.how === 'regions' ? 'qWhatR' : 'qWhat', { n, m });
    if (b.title !== t) b.title = t; if (b.disabled !== !n) b.disabled = !n;
  }
}
window.StudioQuant = Quant;
})();

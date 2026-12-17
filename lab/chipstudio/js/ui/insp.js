/* BIT8YTE — the inspector (the left column, #insp). [12-17 こあ「Logic スタイル：上側が現在選択しているリージョン、
   その下にトラック情報、その下にノート情報（簡略化）。それぞれ折りたためるように、デザインは音源情報に寄せる」]
   Four folding sections, each a card as the instrument panel's (a header strip: a lit dot, the title, what it is on):
   - Region: the regions picked in the arrangement. Mute | Loop, the quantize (grid pulldown, swing, Q), transpose,
     fine tune, delay. Transpose / fine tune / delay / loop are the region's own parameters (song.regions[].tr ft dl lp,
     CS.regApply): the notes stay where they are written and play moved. Mute is the notes' own (note.mu, as M).
   - Track: the channel being edited, its chip, M / S, the fader lying down, the pan (stereo hardware).
   - Note: the notes picked, in short: pitch, velocity, length, where, the instrument. (The full editor is on the right.)
   - Settings (at the bottom): the view, recording and output options.
   The folds are kept (localStorage chipstudio-insp). */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const FOLD_KEY = 'chipstudio-insp';
const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
let NID = 1; const IDS = new WeakMap(); const nid = n => { let k = IDS.get(n); if (!k) { k = NID++; IDS.set(n, k); } return k; };
class Insp {
  constructor(app) {
    this.app = app; this.el = $('#insp'); this.held = 0; this.key = '';
    try { this.fold = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}') || {}; } catch (e) { this.fold = {}; }
    this.el.innerHTML = '';
    this.rg = this.sec('rg', 'inspRegion'); this.tk = this.sec('tk', 'inspTrack'); this.nt = this.sec('nt', 'inspNote');
    this.el.append(h('div', 'isp')); this.op = this.sec('op', 'inspOpts');
    // (a drag on a control holds the sections as they are; they follow once it is let go)
    this.el.addEventListener('pointerdown', () => { this.held++; const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); setTimeout(() => { this.held = Math.max(0, this.held - 1); this.sync(); }, 0); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); }, true);
  }
  /* ---------- the parts ---------- */
  sec(k, title) {
    const box = h('section', 'box isec' + (this.fold[k] ? ' fold' : '')), hd = h('div', 'mhd ishd'), b = h('b', '', T(title)), sub = h('em', 'isub', ''), cv = h('i', 'icv');
    cv.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>';
    hd.append(b, sub, cv); hd.title = T('inspFold');
    hd.onclick = () => { box.classList.toggle('fold'); this.fold[k] = box.classList.contains('fold') ? 1 : 0; try { localStorage.setItem(FOLD_KEY, JSON.stringify(this.fold)); } catch (e) {} };
    const body = h('div', 'ibd'); box.append(hd, body); this.el.append(box);
    (this.secs || (this.secs = [])).push([b, hd, title]);
    return { box, sub, body, set: (s, acc) => { sub.textContent = s || ''; if (acc) box.style.setProperty('--acc', acc); } };
  }
  // a row: the label on the left, the control on the right
  row(B, lab, ...el) { const r = h('div', 'irow'), l = h('span', 'il', lab); l.title = lab; r.append(l, ...el); B.append(r); return r; }
  /* a value to drag (up / right: more), with − and + either side; the wheel steps it, a double-click puts it back.
     o: { val (null: mixed), min, max, def, fmt, title, start(), set(v), end(), off } */
  num(o) {
    const w = h('div', 'inum' + (o.off ? ' off' : '')), dn = h('button', 'inb', '−'), v = h('b', 'inv', ''), up = h('button', 'inb', '+');
    w.append(dn, v, up); if (o.title) w.title = o.title;
    let cur = o.val; const show = () => { v.textContent = cur == null ? '＊' : o.fmt(cur); v.classList.toggle('z', cur === o.def); };
    show(); if (o.off) { dn.disabled = up.disabled = true; return w; }
    const clamp = x => Math.max(o.min, Math.min(o.max, Math.round(x)));
    const once = x => { o.start(); cur = clamp(x); o.set(cur); o.end(); show(); };
    dn.onclick = () => once((cur == null ? o.def : cur) - 1); up.onclick = () => once((cur == null ? o.def : cur) + 1);
    v.ondblclick = () => once(o.def);
    w.onwheel = e => { e.preventDefault(); once((cur == null ? o.def : cur) + (e.deltaY < 0 ? 1 : -1)); };
    v.onpointerdown = e => {
      if (e.button !== 0) return; e.preventDefault(); v.setPointerCapture(e.pointerId); o.start();
      const x0 = e.clientX, y0 = e.clientY, base = cur == null ? o.def : cur, px = o.px || 6; v.classList.add('held');
      v.onpointermove = ev => { const d = ((ev.clientX - x0) - (ev.clientY - y0)) / (ev.ctrlKey || ev.metaKey ? px * 3 : px), nv = clamp(base + d); if (nv !== cur) { cur = nv; o.set(cur, true); show(); } };
      v.onpointerup = v.onpointercancel = () => { v.onpointermove = v.onpointerup = v.onpointercancel = null; v.classList.remove('held'); o.end(); };
    };
    return w;
  }
  ck(lab, on, set, title, mixed) {
    const l = h('label', 'ck ick'), i = h('input'); i.type = 'checkbox'; i.checked = !!on; i.indeterminate = !!mixed; i.onchange = () => set(i.checked);
    l.append(i, h('span', '', lab)); if (title) l.title = title; return l;
  }
  /* ---------- what the sections show ---------- */
  // the regions picked in the arrangement (echo rows left out): [{ ch, Rg }]
  regs() {
    const A = this.app, arr = A.arr; if (!arr || !arr.sel || arr.mini) return [];
    const B = arr.block(); if (!B) return []; const R = arr.rows(), song = A.song(), cuts = new Set(arr.secs().map(q => q.at)), nb = Math.max(arr.nBars(), B.b1) + 1, out = [];
    for (let r = B.r0; r <= B.r1; r++) {
      const ch = R[r]; if (!ch) continue; const tr = song.tracks[ch.id]; if (tr && tr.echo && tr.echo.src) continue;
      for (const Rg of arr.regions(song, ch.id, nb, cuts).list) if (Rg.a < B.b1 && Rg.e > B.b0) out.push({ ch, Rg });
    }
    return out.sort((p, q) => p.Rg.a - q.Rg.a);
  }
  // redrawn when what they show has changed (the roll asks as it draws)
  sync(force) {
    if (this.held && !force) return; const A = this.app, S = A.S, q = A.arr && A.arr.sel;
    let ss = 0; for (const n of S.sel) ss += nid(n) * 7 + n.t + n.p * 3 + n.d + n.v;
    const key = [S.ch, S.song, A.undoS.length, A.redoS.length, S.sel.size, ss, q ? [q.r0, q.r1, q.b0, q.b1].join('.') : '-', A.arr && A.arr.mini ? 1 : 0, S.q.q, S.q.sw, S.snap].join();
    if (key === this.key && !force) return; this.key = key;
    this.region(); this.note();
  }
  qUI() { this.key = ''; this.sync(true); }
  lang() { for (const [b, hd, k] of this.secs) { b.textContent = T(k); hd.title = T('inspFold'); } this.qUI(); }
  /* ---------- the region ---------- */
  region() {
    const A = this.app, B = this.rg.body, song = A.song(), list = this.regs(); B.innerHTML = '';
    const one = list.length === 1 ? list[0] : null, cols = A.arr ? ch => A.arr.rowCol(ch) : null;
    this.rg.set(!list.length ? T('inspNone') : one ? CS.trackName(song, one.ch) + ' · ' + (one.Rg.a + 1) + (one.Rg.e - one.Rg.a > 1 ? '–' + one.Rg.e : '') : T('inspRegN', { n: list.length }), list.length && cols ? cols(list[0].ch) : 'var(--ac)');
    const off = !list.length;
    // mute | loop
    const N = []; for (const { ch, Rg } of list) { const tr = song.tracks[ch.id]; if (!tr) continue; const a = A.arr.barAt(Rg.a), e = A.arr.barAt(Rg.e); for (const n of tr.notes) if (n.t >= a && n.t < e) N.push(n); }
    const nMu = N.filter(n => n.mu).length, lpN = list.filter(x => x.Rg.R && x.Rg.R.lp).length;
    const ml = h('div', 'irow ipair');
    const mu = this.ck(T('rMute'), N.length && nMu === N.length, () => A.muteNotes(N), T('rMuteH'), nMu > 0 && nMu < N.length);
    const lp = this.ck(T('rLoop'), lpN && lpN === list.length, v => this.put('lp', v ? 1 : 0), T('rLoopH'), lpN > 0 && lpN < list.length);
    if (off || !N.length) mu.classList.add('off'); if (off) lp.classList.add('off');
    ml.append(mu, lp); B.append(ml);
    // the quantize: the grid, Q, the swing (the strength and the range are over the roll)
    const o = A.S.q, qs = h('select', 'isel'), qz = A.qz;
    for (const [k] of CS.QVALS) { const op = h('option', '', k === 'grid' ? T('qGridF', { g: qz ? qz.gridName() : '' }) : qz ? qz.valName(k) : k); op.value = k; qs.append(op); }
    qs.value = o.q; qs.onchange = () => { A.qSet({ q: qs.value }); qs.blur(); };
    const go = h('button', 'tb iq', 'Q'); go.onclick = () => A.quantize(); if (qz) { qz.go = go; qz.count(); }
    const qr = this.row(B, T('qTitle'), qs, go); qr.classList.add('iqr');
    const sw = h('input'); sw.type = 'range'; sw.min = 50; sw.max = 75; sw.value = o.sw; sw.className = 'irng';
    const swv = h('b', 'irv', o.sw <= 50 ? T('qOff') : o.sw + '%');
    sw.oninput = () => { swv.textContent = +sw.value <= 50 ? T('qOff') : sw.value + '%'; A.qSet({ sw: +sw.value }); };
    sw.ondblclick = () => { sw.value = 50; sw.oninput(); };
    const sr = this.row(B, T('qSw'), sw, swv); sr.title = T('qSwH');
    if (qz) { qz.watch(qr); qz.watch(sr); }
    // the region's own parameters
    const all = k => { if (!list.length) return 0; const v = list.map(x => (x.Rg.R && x.Rg.R[k]) || 0); return v.every(x => x === v[0]) ? v[0] : null; };
    const can = k => list.length && list.some(x => CS.rpCan(x.ch, k));
    const L = CS.RP_LIM;
    this.row(B, T('rTr'), this.num({ val: all('tr'), min: -L.tr, max: L.tr, def: 0, px: 8, fmt: v => (v ? sg(v) : '0'), title: T('rTrH'), off: !can('tr'), ...this.gest('tr') }));
    this.row(B, T('rFt'), this.num({ val: all('ft'), min: -L.ft, max: L.ft, def: 0, px: 6, fmt: v => (v ? sg(Math.round(v * 6.25)) : '0') + ' ¢', title: T('rFtH'), off: !can('ft'), ...this.gest('ft') }));
    const ms = v => Math.round(v * 1000 / (CS.FPS || 60));
    this.row(B, T('rDl'), this.num({ val: all('dl'), min: -L.dl, max: L.dl, def: 0, px: 6, fmt: v => (v ? sg(v) : '0') + ' f', title: T('rDlH') + (all('dl') ? '\n' + sg(ms(all('dl'))) + ' ms' : ''), off: off, ...this.gest('dl') }));
    if (off) B.append(h('p', 'ihint', T('inspRegPick')));
  }
  // a parameter's drag / click on every region picked: one undo step (a region made only to hold the parameters goes
  // again when they are all back to 0: CS.arr.rpSet)
  gest(k) {
    const A = this.app; let list = null;
    return {
      start: () => { list = this.regs(); A.begin(); },
      set: v => { const s = A.song(); for (const { ch, Rg } of list) if (CS.rpCan(ch, k) || k === 'dl' || k === 'lp') CS.arr.rpSet(s, ch.id, Rg.a, Rg.e - Rg.a, { [k]: v }); A.touched(); A.arr.draw(); },
      end: () => { list = null; A.commit(); A.roll.dirty = true; }
    };
  }
  put(k, v) { const g = this.gest(k); g.start(); g.set(v); g.end(); }
  /* ---------- the track ---------- */
  track() {
    const A = this.app, B = this.tk.body, S = A.S, c = A.chan(), song = A.song(); B.innerHTML = ''; if (!c) return;
    const tr = song.tracks[c.id], n = tr ? tr.notes.length : 0, col = A.chipColor(c.chip);
    this.tk.set(T('chipName')[c.chip] || c.chip, col);
    // every channel: a list to jump to (also while the arrangement is folded away)
    const sel = h('select', 'ich'); sel.title = T('inspPick');
    for (const x of A.channels()) { const o = h('option', '', CS.trackName(song, x) + (CS.trackName(song, x) !== x.short ? ' (' + x.short + ')' : '')); o.value = x.id; sel.append(o); }
    sel.value = c.id; sel.onchange = () => { A.pickChannel(sel.value); sel.blur(); };
    const nm = h('div', 'itn'); const kg = h('i', 'kg', ''); kg.dataset.k = CS.glyphOf(c.kind); nm.append(kg, sel); B.append(nm);
    B.append(h('div', 'its', CS.kindLabel(c) + (n ? ' · ' + T('inspNotes', { n }) : '')));
    const ms = h('div', 'itm');
    const m = h('button', 'ms' + (S.mute.has(c.id) ? ' on' : ''), 'M'); m.title = T('mute'); m.onclick = () => { S.mute.has(c.id) ? S.mute.delete(c.id) : S.mute.add(c.id); A.sendMute(); A.refreshTracks(); };
    const so = h('button', 'ms so' + (S.solo.has(c.id) ? ' on' : ''), 'S'); so.title = T('solo'); so.onclick = e => { if (e.altKey) { const only = S.solo.size === 1 && S.solo.has(c.id); S.solo.clear(); if (!only) S.solo.add(c.id); } else S.solo.has(c.id) ? S.solo.delete(c.id) : S.solo.add(c.id); A.sendMute(); A.refreshTracks(); };
    const mx = A.mix.mini(c, true); mx.classList.add('imx');
    ms.append(m, so, mx); B.append(ms);
    if (CS.panKind(c)) { const pr = this.row(B, T('inspPan'), A.mix.pan(c, true, 'i')); pr.classList.add('ipan'); }
  }
  /* ---------- the notes picked ---------- */
  note() {
    const A = this.app, B = this.nt.body, S = A.S, sel = [...S.sel], c = A.chan(); B.innerHTML = '';
    this.nt.set(!sel.length ? T('inspNone') : sel.length === 1 ? A.rowName(sel[0].p) : T('inspNotes', { n: sel.length }), c ? A.chipColor(c.chip) : null);
    if (!sel.length) { B.append(h('p', 'ihint', T('inspNotePick'))); return; }
    const same = f => { const a = f(sel[0]); return sel.every(n => f(n) === a) ? a : null; };
    const k = c.kind, lim = k === 'noise' ? 15 : CS.isDrumK(k) ? CS.drumN(k) - 1 : k === 'dpcm' ? CS.smpOf(A.P, c).length - 1 : 127;
    // pitch: moved together (drag, wheel, − +)
    let lo = 127, hi = 0; for (const n of sel) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
    let base = null;
    this.row(B, T('nPitch'), this.num({ val: 0, min: -lo, max: lim - hi, def: 0, px: 9, fmt: v => (lo === hi ? A.rowName(lo + v) : A.rowName(lo + v) + '–' + A.rowName(hi + v)),
      start: () => { base = sel.map(n => n.p); A.begin(); }, set: v => { sel.forEach((n, i) => { n.p = base[i] + v; }); A.touched(); },
      end: () => { A.commit(); A.panel.refresh(['note']); A.roll.dirty = true; } }));
    // velocity
    const vv = same(n => n.v), vr = h('input'); vr.type = 'range'; vr.min = 1; vr.max = 127; vr.className = 'irng'; vr.value = vv != null ? vv : Math.round(sel.reduce((a, n) => a + n.v, 0) / sel.length);
    const vo = h('b', 'irv', vv != null ? String(vv) : '＊');
    vr.onpointerdown = () => A.begin(); vr.oninput = () => { vo.textContent = vr.value; sel.forEach(n => { n.v = +vr.value; }); A.touched(); };
    vr.onchange = () => { A.commit(); A.panel.refresh(['note']); };
    this.row(B, T('vel'), vr, vo);
    // length (frames)
    const dv = same(n => n.d);
    this.row(B, T('nLen'), this.num({ val: dv, min: 1, max: 9999, def: dv != null ? dv : sel[0].d, px: 4, fmt: v => v + ' f',
      start: () => A.begin(), set: v => { sel.forEach(n => { n.d = v; }); A.touched(); }, end: () => { A.commit(); A.panel.refresh(['note']); A.roll.dirty = true; } }));
    // where, and the instrument
    let t0 = Infinity, t1 = 0; for (const n of sel) { t0 = Math.min(t0, n.t); t1 = Math.max(t1, n.t); }
    this.row(B, T('nPos'), h('span', 'itx', A.fmtPos(t0) + (t1 > t0 ? ' – ' + A.fmtPos(t1) : '')));
    if (k !== 'dpcm') { const ii = same(n => n.i), I = ii != null ? A.P.insts[ii] : null, sp = h('span', 'itx iin'); if (I) { const sw = h('i', 'sw'); sw.style.background = I.color; sp.append(sw, document.createTextNode(I.name)); } else sp.textContent = '＊'; this.row(B, T('inst'), sp); }
  }
  /* ---------- the settings ---------- */
  opts(fill) { const B = this.op.body; B.innerHTML = ''; fill(B); }
}
window.StudioInsp = Insp;
})();

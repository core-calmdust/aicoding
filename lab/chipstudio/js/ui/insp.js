/* BIT8YTE — the inspector (the left column, #insp). [12-17 こあ「Logic スタイル：上側が現在選択しているリージョン、
   その下にトラック情報、その下にノート情報（簡略化）。それぞれ折りたためるように、デザインは音源情報に寄せる」]
   Four folding sections, each a card as the instrument panel's (a header strip: a lit dot, the title, what it is on):
   - Region: the regions picked in the arrangement. Mute | Loop, the quantize (grid pulldown, swing, Q), transpose,
     fine tune, delay. Transpose / fine tune / delay / loop are the region's own parameters (song.regions[].tr ft dl lp,
     CS.regApply): the notes stay where they are written and play moved. Mute is the notes' own (note.mu, as M).
   - Track: the channel being edited, its chip, M / S, the fader lying down, the pan (stereo hardware).
   - Note: the notes picked: pitch, where, then every setting (inst.js renderNote: velocity, instrument, length,
     vibrato, portamento, slides, …) [こあ「設定項目は減らさない」].
   - Settings (at the bottom): the view, recording and output options.
   The folds are kept (localStorage chipstudio-insp). */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const FOLD_KEY = 'chipstudio-insp';
const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
// a typed value: the first number in it (a typographic minus as '-'), or null
const numIn = s => { const m = String(s).replace(/[−–]/g, '-').replace(/,/g, '.').match(/[-+]?\d*\.?\d+/); return m ? parseFloat(m[0]) : null; };
// a value as shown, for the box: its unit and the typographic minus taken away
const unitless = s => String(s).replace(/[−–]/g, '-').replace(/\s*[^\d.+\-#A-Za-z]+$/, '').replace(/\s+[a-zA-Z%¢]+$/, '').trim();
let NID = 1; const IDS = new WeakMap(); const nid = n => { let k = IDS.get(n); if (!k) { k = NID++; IDS.set(n, k); } return k; };
class Insp {
  constructor(app) {
    this.app = app; this.el = $('#insp'); this.held = 0; this.key = '';
    try { this.fold = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}') || {}; } catch (e) { this.fold = {}; }
    this.el.innerHTML = '';
    // [12-17 こあ「トラックは音源略称｜パート名を折りたたみ一番上にする」]
    this.tk = this.sec('tk', null); this.tk.box.classList.add('itk'); this.rg = this.sec('rg', 'inspRegion'); this.rg.box.classList.add('irg'); this.nt = this.sec('nt', 'inspNote');
    this.el.append(h('div', 'isp')); this.op = this.sec('op', 'inspOpts');
    // (a drag on a control holds the sections as they are; they follow once it is let go)
    this.el.addEventListener('pointerdown', () => { this.held++; const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); setTimeout(() => { this.held = Math.max(0, this.held - 1); this.sync(); }, 0); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); }, true);
  }
  /* ---------- the parts ---------- */
  sec(k, title) {
    const box = h('section', 'box isec' + (this.fold[k] ? ' fold' : '')), hd = h('div', 'mhd ishd'), b = h('b', '', title ? T(title) : ''), sub = h('em', 'isub', ''), cv = h('i', 'icv');
    cv.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>';
    hd.append(b, sub, cv); hd.title = T('inspFold');
    // (a click folds; a double-click is left to what it is on, e.g. the track's name: the fold waits a moment)
    let ft = 0; hd.onclick = e => { if (e.target.closest('input')) return; clearTimeout(ft); if (e.detail > 1) return; ft = setTimeout(() => { box.classList.toggle('fold'); this.fold[k] = box.classList.contains('fold') ? 1 : 0; try { localStorage.setItem(FOLD_KEY, JSON.stringify(this.fold)); } catch (e2) {} }, e.target.closest('.isub') ? 240 : 0); };
    const body = h('div', 'ibd'); box.append(hd, body); this.el.append(box);
    (this.secs || (this.secs = [])).push([b, hd, title]);
    return { box, b, sub, body, set: (s, acc, idle) => { sub.textContent = s || ''; if (acc) box.style.setProperty('--acc', acc); box.classList.toggle('idle', !!idle); } };
  }
  // a row: the label on the left, the control on the right
  row(B, lab, ...el) { const r = h('div', 'ir'), l = h('span', 'il', lab); l.title = lab; r.append(l, ...el); B.append(r); return r; }
  /* [12-17 こあ「Logic の設定ボックスのように、設定なしは右側に何も出さない、上下ドラッグで数値、右端に上下マーク」]
     a value field: the value at the right (blank while it is the default), the up / down mark at the right end (a click
     on its top half: one more, its bottom half: one less); a drag up or down sets it (Ctrl / ⌘: finer), the wheel steps
     it, Alt (⌥)+click puts the default back. [12-18 こあ「ダブルクリックしたら数値入力」] a double-click opens a box
     to type the value in (Enter / Tab / a click elsewhere: set it, Esc: leave it; ↑ ↓ in the box: one more / less).
     o: { val (null: mixed), min, max, def, fmt, blank (false: show the default too), title, start(), set(v, live), end(),
     off, px, text(v) (what the box starts with; else fmt without its unit), parse(s, now) (the value typed: a number,
     or null when it means nothing; else the first number in it) } */
  num(o) {
    const w = h('div', 'inum' + (o.off ? ' off' : '')), v = h('b', 'inv', ''), ud = h('i', 'iud', '<svg viewBox="0 0 8 12"><path d="M1 4.5L4 1.5 7 4.5M1 7.5L4 10.5 7 7.5"/></svg>');
    w.append(v, ud); if (o.title) w.title = o.title;
    let cur = o.val; w.val = () => (cur == null ? o.def : cur); const show = () => { v.textContent = cur == null ? '＊' : cur === o.def && o.blank !== false ? '' : o.fmt(cur); };
    show(); if (o.off) return w;
    const clamp = x => Math.max(o.min, Math.min(o.max, Math.round(x)));
    const once = x => { const nv = clamp(x); if (nv === cur) return; o.start(); cur = nv; o.set(cur); o.end(); show(); };
    const from = () => (cur == null ? o.def : cur);
    // the box to type in (over the value, the up / down mark left where it is)
    let box = null;
    const edit = () => {
      if (box || w.classList.contains('off')) return;
      if (o.click) { const mm = document.querySelector('#menu'); if (mm) mm.hidden = true; }   // (the list a click opened)
      const inp = box = h('input', 'inin'); inp.type = 'text'; inp.spellcheck = false; inp.autocomplete = 'off';
      inp.value = cur == null ? '' : o.text ? o.text(cur) : unitless(o.fmt(cur));
      w.classList.add('ed'); v.hidden = true; w.insertBefore(inp, ud); inp.focus(); inp.select(); this.held++;
      let done = false;
      const fin = ok => {
        if (done) return; done = true; box = null; this.held = Math.max(0, this.held - 1);
        const s = inp.value.trim(); inp.remove(); v.hidden = false; w.classList.remove('ed');
        if (ok && s) { const x = o.parse ? o.parse(s, from()) : numIn(s); if (x != null && isFinite(x)) once(x); }
        show();
      };
      inp.onkeydown = ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter') { ev.preventDefault(); fin(true); }
        else if (ev.key === 'Escape') { ev.preventDefault(); fin(false); }
        else if (ev.key === 'Tab') { ev.preventDefault(); const all = [...this.el.querySelectorAll('.inum:not(.off)')], i = all.indexOf(w), nx = all[i + (ev.shiftKey ? -1 : 1)]; fin(true); if (nx && nx.isConnected && nx.edit) nx.edit(); }
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
          ev.preventDefault(); const x0 = inp.value.trim() ? (o.parse ? o.parse(inp.value, from()) : numIn(inp.value)) : from();
          const nv = clamp((x0 != null && isFinite(x0) ? x0 : from()) + (ev.key === 'ArrowUp' ? 1 : -1)); inp.value = o.text ? o.text(nv) : unitless(o.fmt(nv)); inp.select();
        }
      };
      inp.onkeyup = inp.onkeypress = ev => ev.stopPropagation();
      inp.onblur = () => fin(true);
      inp.onpointerdown = ev => ev.stopPropagation(); inp.onclick = inp.ondblclick = ev => ev.stopPropagation();
      inp.onwheel = ev => ev.stopPropagation();
    };
    w.edit = edit;
    w.ondblclick = e => { if (ud.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); edit(); };
    w.onwheel = e => { if (box) return; e.preventDefault(); once(from() + (e.deltaY < 0 ? 1 : -1)); };
    w.onpointerdown = e => {
      if (e.button !== 0 || box) return; e.preventDefault();
      if (e.altKey && !ud.contains(e.target)) { once(o.def); return; }   // (Alt+click: the default, as Logic's ⌥-click)
      w.setPointerCapture(e.pointerId);
      const x0 = e.clientX, y0 = e.clientY, base = from(), px = o.px || 6, onUd = ud.contains(e.target), r = ud.getBoundingClientRect(); let moved = false, began = false;
      w.onpointermove = ev => {
        const dy = y0 - ev.clientY + (ev.clientX - x0) * 0.25; if (!moved && Math.abs(dy) < 3) return; moved = true; w.classList.add('held');
        const nv = clamp(base + dy / (ev.ctrlKey || ev.metaKey ? px * 3 : px)); if (nv !== cur) { if (!began) { o.start(); began = true; } cur = nv; o.set(cur, true); show(); }
      };
      w.onpointerup = w.onpointercancel = ev => {
        w.onpointermove = w.onpointerup = w.onpointercancel = null; w.classList.remove('held');
        if (began) o.end(); else if (!moved && onUd && ev.type === 'pointerup') once(from() + (e.clientY < r.top + r.height / 2 ? 1 : -1)); else if (!moved && o.click && ev.type === 'pointerup') o.click(w);   // (o.click: a click, not a drag, opens a list)
      };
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
    const key = [S.ch, S.song, A.undoS.length, A.redoS.length, S.sel.size, ss, q ? [q.r0, q.r1, q.b0, q.b1].join('.') : '-', A.arr && A.arr.mini ? 1 : 0, S.q && S.q.q, S.q && S.q.sw, S.snap].join();
    if (key === this.key && !force) return; this.key = key;
    // [12-18] each card on its own: one that fails (a script kept from loading) no longer leaves the next one blank
    for (const f of ['region', 'note']) try { this[f](); } catch (e) { console.error('BIT8YTE insp.' + f + ':', e); }
  }
  qUI() { this.key = ''; this.sync(true); }
  lang() { for (const [b, hd, k] of this.secs) { if (k) b.textContent = T(k); hd.title = T('inspFold'); } this.qUI(); }
  /* ---------- the region ---------- */
  region() {
    const A = this.app, B = this.rg.body, song = A.song(), list = this.regs(); B.innerHTML = '';
    const one = list.length === 1 ? list[0] : null, cols = A.arr ? ch => A.arr.rowCol(ch) : null;
    // [12-17 こあ「リージョン名：左側もトラックネームと同じ扱いで」] one region: its name (a double-click renames it, as the
    // track's), then its bars
    const rn = one ? CS.arr.regName(song, one.ch, one.Rg.R) : '';
    this.rg.set(!list.length ? T('inspNone') : one ? rn : T('inspRegN', { n: list.length }), list.length && cols ? cols(list[0].ch) : 'var(--ac)', !list.length);
    const sp = this.rg.sub; sp.title = one ? T('inspRename') : ''; sp.ondblclick = null; sp.classList.toggle('nm', !!one);
    if (one) {
      sp.append(h('small', 'irb', (one.Rg.a + 1) + (one.Rg.e - one.Rg.a > 1 ? '–' + one.Rg.e : '')));
      sp.ondblclick = e => {
        e.stopPropagation(); const cur = (one.Rg.R && one.Rg.R.nm) || '', inp = h('input', 'iren'); inp.value = cur; inp.placeholder = CS.trackName(song, one.ch); inp.maxLength = 40; inp.spellcheck = false;
        sp.textContent = ''; sp.append(inp); inp.focus(); inp.select(); this.held++;
        let done = false; const fin = ok => {
          if (done) return; done = true; this.held = Math.max(0, this.held - 1); const v = inp.value.trim();
          if (ok && v !== cur) { A.begin(); CS.arr.rpSet(A.song(), one.ch.id, one.Rg.a, one.Rg.e - one.Rg.a, { nm: v }); A.commit(); A.touched(); A.arr.draw(); }
          this.sync(true);
        };
        inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); };
        inp.onblur = () => fin(true); inp.onclick = ev => ev.stopPropagation();
      };
    }
    const off = !list.length;
    // mute | loop
    const N = []; for (const { ch, Rg } of list) { const tr = song.tracks[ch.id]; if (!tr) continue; const a = A.arr.barAt(Rg.a), e = A.arr.barAt(Rg.e); for (const n of tr.notes) if (n.t >= a && n.t < e) N.push(n); }
    const nMu = N.filter(n => n.mu).length, lpN = list.filter(x => x.Rg.R && x.Rg.R.lp).length;
    const ml = h('div', 'ir ipair');
    const mu = this.ck(T('rMute'), N.length && nMu === N.length, () => A.muteNotes(N), T('rMuteH'), nMu > 0 && nMu < N.length);
    const lp = this.ck(T('rLoop'), lpN && lpN === list.length, v => this.put('lp', v ? 1 : 0), T('rLoopH'), lpN > 0 && lpN < list.length);
    if (off || !N.length) mu.classList.add('off'); if (off) lp.classList.add('off');
    ml.append(mu, lp); B.append(ml);
    // the quantize: the grid, Q, the swing (the strength and the range are over the roll)
    if (A.S.q && CS.QVALS) {
      const o = A.S.q, qs = h('select', 'isel'), qz = A.qz;
      for (const [k] of CS.QVALS) { const op = h('option', '', k === 'grid' ? T('qGridF', { g: qz ? qz.gridName() : '' }) : qz ? qz.valName(k) : k); op.value = k; qs.append(op); }
      qs.value = o.q; qs.onchange = () => { A.qSet({ q: qs.value }); qs.blur(); };
      const go = h('button', 'tb iq', 'Q'); go.onclick = () => A.quantize(); if (qz) { qz.go = go; qz.count(); }
      const qr = this.row(B, T('qTitle'), qs, go); qr.classList.add('iqr');
      const sw = h('input'); sw.type = 'range'; sw.min = 50; sw.max = 75; sw.value = o.sw; sw.className = 'irng';
      const swv = h('b', 'irv', o.sw <= 50 ? T('qOff') : o.sw + '%');
      sw.oninput = () => { swv.textContent = +sw.value <= 50 ? T('qOff') : sw.value + '%'; A.qSet({ sw: +sw.value }); };
      // a double-click (on the slider or its number): type the value in (50 or "off": none); Alt+click: none
      const swEd = () => this.slEdit(swv, { get: () => +sw.value, min: 50, max: 75, text: v => String(v), parse: t => (/^(off|なし|-|0)$/i.test(t.trim()) || t.trim() === T('qOff') ? 50 : numIn(t)), set: v => { sw.value = v; sw.oninput(); } });
      sw.ondblclick = swv.ondblclick = e => { e.preventDefault(); swEd(); };
      sw.addEventListener('pointerdown', e => { if (e.altKey && e.button === 0) { e.preventDefault(); sw.value = 50; sw.oninput(); } });
      const sr = this.row(B, T('qSw'), sw, swv); sr.title = T('qSwH');
      if (qz) { qz.watch(qr); qz.watch(sr); }
    }
    // the region's own parameters
    const all = k => { if (!list.length) return 0; const v = list.map(x => (x.Rg.R && x.Rg.R[k]) || 0); return v.every(x => x === v[0]) ? v[0] : null; };
    const can = k => list.length && list.some(x => CS.rpCan(x.ch, k));
    const L = CS.RP_LIM;
    this.row(B, T('rTr'), this.num({ val: all('tr'), min: -L.tr, max: L.tr, def: 0, px: 8, fmt: v => (v ? sg(v) : '0'), title: T('rTrH'), off: !can('tr'), ...this.gest('tr') }));
    this.row(B, T('rFt'), this.num({ val: all('ft'), min: -L.ft, max: L.ft, def: 0, px: 6, fmt: v => (v ? sg(Math.round(v * 6.25)) : '0') + ' ¢', text: v => String(Math.round(v * 6.25)), parse: t => { const c = numIn(t); return c == null ? null : Math.round(c / 6.25); }, title: T('rFtH'), off: !can('ft'), ...this.gest('ft') }));
    const ms = v => Math.round(v * 1000 / (CS.FPS || 60));
    this.row(B, T('rDl'), this.num({ val: all('dl'), min: -L.dl, max: L.dl, def: 0, px: 6, fmt: v => (v ? sg(v) : '0') + ' f', text: v => String(v), parse: t => { const x = numIn(t); return x == null ? null : /ms\s*$/i.test(t) ? Math.round(x * (CS.FPS || 60) / 1000) : Math.round(x); }, title: T('rDlH') + (all('dl') ? '\n' + sg(ms(all('dl'))) + ' ms' : ''), off: off, ...this.gest('dl') }));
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
    const col = A.chipColor(c.chip), tn = CS.trackName(song, c);
    // the header: the chip's short name | the part's name (a double-click renames it, as the track list's)
    this.tk.set(tn, col); this.tk.b.textContent = c.chip; this.tk.sub.title = T('inspRename') + '\n' + c.short + ' · ' + CS.kindLabel(c);
    // [12-17 こあ] the channel's own wave mark before the part's name (as the track list's), in place of a kind line
    { const g = h('i', 'kg'); g.dataset.k = CS.glyphOf(c.kind); g.style.setProperty('--c', col); this.tk.sub.prepend(g); }
    // [12-17 こあ「左のトラックのところから現在のトラックをプルダウンで選べるように」] a click on the name (or its ▾):
    // the channels as a list, the one picked becomes the current track (a double-click still renames)
    { const cv = h('i', 'itkc'); cv.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>'; this.tk.sub.append(cv); }
    let pt = 0; this.tk.sub.onclick = e => { e.stopPropagation(); if (e.target.closest('input')) return; clearTimeout(pt); if (e.detail > 1) return; const mm = document.querySelector('#menu'); if (!mm.hidden && mm.dataset.k === 'trk') { mm.hidden = true; return; } const now = e.target.closest('.itkc'); pt = setTimeout(() => this.trackMenu(this.tk.sub), now ? 0 : 230); };
    this.tk.sub.ondblclick = e => {
      e.stopPropagation(); const sp = this.tk.sub, inp = h('input', 'iren'); inp.value = tn; inp.maxLength = CS.NAME_MAX || 24; sp.textContent = ''; sp.append(inp); inp.focus(); inp.select();
      let done = false; const fin = ok => { if (done) return; done = true; const v = inp.value.trim(); if (ok && v !== tn) { A.begin(); CS.setTrackName(A.track(c.id), v); A.commit(); A.refreshTracks(); } else this.track(); };
      inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); };
      inp.onblur = () => fin(true); inp.onclick = ev => ev.stopPropagation();
    };
    const ms = h('div', 'itm');
    const m = h('button', 'ms' + (S.mute.has(c.id) ? ' on' : ''), 'M'); m.title = T('mute'); m.onclick = () => { S.mute.has(c.id) ? S.mute.delete(c.id) : S.mute.add(c.id); A.sendMute(); A.refreshTracks(); };
    const so = h('button', 'ms so' + (S.solo.has(c.id) ? ' on' : ''), 'S'); so.title = T('solo'); so.onclick = e => { if (e.altKey) { const only = S.solo.size === 1 && S.solo.has(c.id); S.solo.clear(); if (!only) S.solo.add(c.id); } else S.solo.has(c.id) ? S.solo.delete(c.id) : S.solo.add(c.id); A.sendMute(); A.refreshTracks(); };
    const mx = A.mix.mini(c, true); mx.classList.add('imx');
    // [12-17 こあ「スライダーとパンは一列に（横並び）」] M, S, the fader and the pan on one line
    ms.append(m, so, mx); if (CS.panKind(c)) { const pn = A.mix.pan(c, true, 'i'); pn.classList.add('ipn'); pn.title = T('inspPan'); ms.append(pn); } B.append(ms);
  }
  // the channels to pick from, by chip (the stack's units apart), the current one lit
  trackMenu(at) {
    const A = this.app, m = document.querySelector('#menu'), song = A.song(), cur = A.S.ch; m.innerHTML = ''; m.classList.remove('secm'); m.dataset.k = 'trk';
    let grp = null;
    for (const c of A.channels()) {
      const g = c.chip + '|' + (c.hw || '') + '|' + (/_\d+$/.test(c.id) ? c.id.replace(/^.*_/, '') : '');
      if (g !== grp) { if (grp !== null) m.append(h('hr')); grp = g; const mh = h('div', 'mh'); mh.textContent = (c.hw && CS.unitsOf(A.P) ? T('hwName')[c.hw] + ' · ' : '') + c.chip; m.append(mh); }
      const tr = song.tracks[c.id], n = tr ? tr.notes.length : 0, col = A.chipColor(c.chip);
      const row = h('button', 'row itkr' + (c.id === cur ? ' on' : '')), kg = h('i', 'kg'); kg.dataset.k = CS.glyphOf(c.kind); kg.style.setProperty('--c', col);
      const nm = h('span', 'tkn'); nm.textContent = CS.trackName(song, c); row.append(kg, nm);
      if (tr && tr.name) { const sm = h('small', '', c.short); row.append(sm); }
      const ct = h('em', '', n ? String(n) : ''); row.append(ct);
      row.onclick = () => { m.hidden = true; A.pickChannel(c.id); };
      m.append(row);
    }
    m.hidden = false; const r = at.getBoundingClientRect(), mr = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - mr.width - 4, r.left)) + 'px';
    m.style.top = Math.max(4, Math.min(innerHeight - mr.height - 4, r.bottom + 4)) + 'px';
    const on = m.querySelector('.itkr.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  /* ---------- the notes picked ---------- */
  note() {
    const A = this.app, B = this.nt.body, S = A.S, sel = [...S.sel], c = A.chan(); B.innerHTML = '';
    // [12-17 こあ「ノートのカラーはその音源のカラーに」] the card in the colour of the notes' instrument (as in the roll)
    const I0 = sel.length ? A.P.insts[sel[0].i] : null;
    this.nt.set(!sel.length ? T('inspNone') : sel.length === 1 ? A.rowName(sel[0].p) : T('inspNotes', { n: sel.length }), I0 && I0.color ? I0.color : c ? A.chipColor(c.chip) : null, !sel.length);
    if (!sel.length) return;   // [12-17 こあ「この説明書きは不要」]
    const k = c.kind, lim = k === 'noise' ? 15 : CS.isDrumK(k) ? CS.drumN(k) - 1 : k === 'dpcm' ? CS.smpOf(A.P, c).length - 1 : 127;
    // pitch: moved together (drag, wheel, − +)
    let lo = 127, hi = 0; for (const n of sel) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
    let base = null;
    // [12-19 こあ] the pitch and where, as a readout at the top of the card (the settings below it)
    const ro = h('div', 'irdo'); B.append(ro);
    this.row(ro, T('nPitch'), this.num({ val: 0, min: -lo, max: lim - hi, def: 0, px: 9, blank: false, fmt: v => (lo === hi ? A.rowName(lo + v) : A.rowName(lo + v) + '–' + A.rowName(hi + v)),
      // typed: a name as shown (C#4, Db4, a drum's, a noise's #A or A), ±n semitones from where they are, or a number
      text: v => A.rowName(lo + v), parse: (t, now) => { const p = this.pitchIn(t, lim); return p.rel != null ? now + p.rel : p.abs != null ? p.abs - lo : null; },
      start: () => { base = sel.map(n => n.p); A.begin(); }, set: v => { sel.forEach((n, i) => { n.p = base[i] + v; }); A.touched(); },
      end: () => { A.commit(); A.panel.refresh(['note']); A.roll.dirty = true; } }));
    // where
    let t0 = Infinity, t1 = 0; for (const n of sel) { t0 = Math.min(t0, n.t); t1 = Math.max(t1, n.t); }
    this.row(ro, T('nPos'), h('span', 'itx', A.fmtPos(t0) + (t1 > t0 ? ' – ' + A.fmtPos(t1) : '')));
    // and every setting of the notes (the side panel's note editor, here: inst.js renderNote)
    const nb = h('div', 'inote'); B.append(nb); A.panel.renderNote(nb);
    nb.querySelectorAll('.nf>span:first-child, .nvel>span').forEach(x => { x.title = x.textContent; });
  }
  // a pitch typed in the note card: { abs } (a row) or { rel } (semitones from where the notes are) or {}
  pitchIn(t, lim) {
    const A = this.app, s = String(t).trim().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/[−–]/g, '-'), U = x => x.toUpperCase().replace(/\s+/g, '');
    if (/^[+-]\d+$/.test(s)) return { rel: parseInt(s, 10) };
    const want = U(s), names = []; for (let p = 0; p <= lim; p++) names.push(U(A.rowName(p)));
    let i = names.indexOf(want); if (i >= 0) return { abs: i };
    i = names.findIndex(n => n.replace(/^#/, '') === want.replace(/^#/, '')); if (i >= 0) return { abs: i };
    const fl = /^([A-G])B(-?\d+)$/.exec(want);   // a flat: the natural one below
    if (fl) { i = names.indexOf(fl[1] + fl[2]); if (i > 0) return { abs: i - 1 }; }
    if (/^\d+$/.test(s)) return { abs: +s };
    return {};
  }
  /* [12-18 こあ「スライダーもダブルクリックで数値入力」] a slider's number (lab) becomes a box to type in: Enter / a click
     elsewhere sets it, Esc leaves it. o: { get(), min, max, set(v), text(v), parse(s) } */
  slEdit(lab, o) {
    if (lab.querySelector('input')) return;
    const inp = h('input', 'inin slin'); inp.type = 'text'; inp.spellcheck = false; inp.autocomplete = 'off';
    inp.value = o.text ? o.text(o.get()) : String(o.get()); const was = lab.textContent; lab.textContent = ''; lab.append(inp); lab.classList.add('ed'); inp.focus(); inp.select(); this.held++;
    let done = false;
    const fin = ok => {
      if (done) return; done = true; this.held = Math.max(0, this.held - 1); const s = inp.value.trim(); inp.remove(); lab.classList.remove('ed'); lab.textContent = was;
      if (ok && s) { const x = o.parse ? o.parse(s) : numIn(s); if (x != null && isFinite(x)) { const nv = Math.max(o.min, Math.min(o.max, Math.round(x))); if (nv !== o.get()) o.set(nv); } }
    };
    inp.onkeydown = ev => {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); fin(true); } else if (ev.key === 'Escape') { ev.preventDefault(); fin(false); }
      else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); const x = (o.parse ? o.parse(inp.value) : numIn(inp.value)); const nv = Math.max(o.min, Math.min(o.max, Math.round((x != null && isFinite(x) ? x : o.get()) + (ev.key === 'ArrowUp' ? 1 : -1)))); inp.value = String(nv); inp.select(); }
    };
    inp.onkeyup = inp.onkeypress = ev => ev.stopPropagation();
    inp.onblur = () => fin(true); inp.onpointerdown = inp.onclick = inp.ondblclick = ev => ev.stopPropagation();
  }
  /* ---------- the settings ---------- */
  opts(fill) { const B = this.op.body; B.innerHTML = ''; fill(B); }
}
/* the sliders' lit part (studio.css input[type=range], --pct): on every move, and now and then for values set by code */
const pct = r => { const lo = +r.min || 0, hi = r.max === '' ? 100 : +r.max, v = (+r.value - lo) / ((hi - lo) || 1) * 100, t = Math.max(0, Math.min(100, v)).toFixed(1) + '%'; if (r.style.getPropertyValue('--pct') !== t) r.style.setProperty('--pct', t); };
const paint = () => { for (const r of document.querySelectorAll('input[type=range]')) pct(r); };
document.addEventListener('input', e => { if (e.target && e.target.type === 'range') pct(e.target); }, true);
setInterval(paint, 250); requestAnimationFrame(paint);
window.StudioInsp = Insp;
})();

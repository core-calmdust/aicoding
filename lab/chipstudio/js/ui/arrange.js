/* BIT8YTE — the arrangement (the canvas above the editor): the sections (named spans of bars: intro, verse, chorus…)
   on a strip of their own, every channel a row under them, the song's bars across. What a channel plays is shown as
   regions (blocks of bars, cut at the sections, at the linked places and at rests of two bars or more), in the row's
   colour with its notes small inside; linked places (CS.links) carry their letter; the band is what the editor below
   shows. A section is dragged to another bar to move it there (the song opens for it, Ctrl / Alt: a copy), renamed
   with a double-click, and its menu names, colours, duplicates or deletes it. Blocks of channels × bars are picked with a drag (Shift: grow it) and then copied, cut, pasted
   (also as linked copies), duplicated, moved (drag; Ctrl / Alt: a copy) or cleared, and bars put in or taken out of
   the whole song; the edits themselves are CS.arr (js/core/arrange.js), through the App (undo). A click picks the
   channel and brings its bar into the editor; the ruler moves the play position. Folded (the toolbar button) it is a
   thin overview of the song.
   Under the ruler two timelines: the markers (the sections, with the loop point and the end as flags dragged to
   another bar; Alt: a beat) and the tempo (song.tempo as a stepped line: a change's handle dragged along moves it, a
   step dragged up or down makes it faster or slower half a frame a 16th at a time (Ctrl: a quarter; as a groove), a double-click puts a change in or takes
   one out; the notes keep their place in the beat, App.retimeKeep). The tempo strip's lower edge is dragged to make it
   taller or lower (double-click: back to its first height). */
(function () {
'use strict';
let HEAD = 200; const RULER = 20, SECT = 23, TEMPO0 = 24, TEMPO_MIN = 18, TEMPO_MAX = 160;
// the horizontal zoom: in to ZMAX pixels a frame, out to 1/ZOUT of the whole song across (the song fitting is a step on
// the way, where it settles)
const ZMAX = 16, ZOUT = 4;
const BIGF = 3;   // (the picked track's height when "enlarge the picked track" is on, × the shared height, till dragged)
const RMIN = 24, RMAX = 480, LANE_H = 46, AKMIN = 84, AKFIT = 112, HMIN = 140, HMAX = 420;   // the rows' least height (the list's rows hold their controls), the list's width
// a colour for each row (the channels told apart, as an arrangement's tracks) and for each section
const ROWC = ['#e8604c', '#f0983c', '#e3c043', '#82c55a', '#3fbba3', '#4ba5e2', '#7f78ea', '#c06bd9', '#e3679f', '#b9895a', '#5cc7d8', '#a3b84b'];
CS.regColor = c => { const i = CS.CHX.findIndex(x => x.id === c.id); return ROWC[Math.max(0, i) % ROWC.length]; };   // a channel's region colour (the mixer's name plate wears it too)
const SECC = ['#d9503c', '#ea8a32', '#d9b23a', '#56b247', '#2fae9c', '#3c8fd6', '#6a63dc', '#a958c8', '#d4558f', '#7d8796'];
const LINKC = ['#ffd166', '#7ad7ff', '#ff9ad5', '#9be37a', '#c3a6ff', '#ffab76'];
const MONO = '"JetBrains Mono", ui-monospace, monospace';
// the marks of a region's parameters on its header: transpose, fine tune (cents), delay (frames)
const rpTag = R => { if (!R) return ''; const sg = v => (v > 0 ? '+' : '−') + Math.abs(v), o = []; if (R.tr) o.push(sg(R.tr)); if (R.ft) o.push(sg(Math.round(R.ft * 6.25)) + '¢'); if (R.dl) o.push(sg(R.dl) + 'f'); return o.join(' '); };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, Math.max(0, w), Math.max(0, h), Array.isArray(r) ? r.map(v => Math.max(0, Math.min(v, w / 2, h / 2))) : Math.max(0, Math.min(r, w / 2, h / 2))); else g.rect(x, y, Math.max(0, w), Math.max(0, h)); }
function fitText(g, t, w) { t = String(t || ''); if (g.measureText(t).width <= w) return t; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }

class Arrange {
  constructor(app, cv) {
    this.app = app; this.cv = cv; this.g = cv.getContext('2d');
    this.fit = true; this.zx = 1; this.sx = 0; this.sy = 0; this.sel = null; this.drag = null;
    // the tempo timeline's height (its lower edge is dragged), kept between visits
    this.tH = TEMPO0; try { const v = +localStorage.getItem('chipstudio-tempoh'); if (v >= TEMPO_MIN && v <= TEMPO_MAX) this.tH = v; } catch (e) {}
    // a row's height set by the vertical zoom (null: the rows share the height there is), kept between visits
    this.zrh = null; try { const z = JSON.parse(localStorage.getItem('chipstudio-zoom') || '{}'); if (z.arr > 0) this.zrh = z.arr; } catch (e) {}
    this.bind(); this.hw = HEAD = Arrange.headW(); document.documentElement.style.setProperty('--trk', HEAD + 'px'); this.headBind();
    new ResizeObserver(() => this.resize()).observe(cv.parentElement);
    // the automation shown on the tracks (null: none; else a key of CS.AUTO_KEYS), picked at the top left
    /* [12-17 こあ「オートメーションは各トラックで幅を出した時に表示できるように、各トラックは幅を自由に変えられるように
       （一括でサイズを変える時は相対的に）。上のオートメーション選択は廃止」] each row its own height (the shared height
       × its factor, fk: { id: factor }) and its automation lanes (akr: { id: [keys] }, akx: closed) */
    this.ae = new window.StudioAutoEdit(app); this.fk = {}; this.lnh = {}; this.akr = {}; this.akx = {}; this.akAct = {};
    try { this.lnh = JSON.parse(localStorage.getItem('chipstudio-lnh') || '{}') || {}; } catch (e) {}
    try { this.fk = JSON.parse(localStorage.getItem('chipstudio-trh') || '{}') || {}; const o = JSON.parse(localStorage.getItem('chipstudio-trak') || '{}') || {}; if (o.l) { this.akr = o.l; this.akx = o.x || {}; } else this.akr = o; } catch (e) {}
    // [12-17 こあ「追従ボタンはアレンジ、ピアノロール側にそれぞれ」] the arrangement's own follow (App S.followA)
    { const b = this.folBtn = document.createElement('button'); b.className = 'ib tog arrfol'; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 12h12M12 6l6 6-6 6M20 4v16"/></svg>'; b.setAttribute('aria-label', T('k_follow'));   // icon only (こあ 12-18「言葉は不要」), the tooltip names it
      b.onpointerdown = e => e.stopPropagation(); b.onclick = () => { app.setFollow('a', !app.S.followA); }; cv.parentElement.append(b); }
    /* [12-19 こあ「追従ボタンの横に、選択したトラックだけ縦幅を大きくするボタン」] on: the picked track's row is shown at
       its own height (bigF × the shared height), every other at its usual; picking another track moves the height to it.
       The picked row's foot, dragged, sets that height (for whichever track is picked); a double-click, back to 3× */
    try { this.big = localStorage.getItem('chipstudio-arrbig') === '1'; this.bigF = +localStorage.getItem('chipstudio-arrbigf') || BIGF; } catch (e) { this.big = false; this.bigF = BIGF; }
    { const b = this.bigBtn = document.createElement('button'); b.className = 'ib tog arrbig'; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 5h16M4 19h16"/><rect x="4" y="8.5" width="16" height="7" rx="1.5"/><path d="M12 10v4M10.5 11.2L12 10l1.5 1.2M10.5 12.8L12 14l1.5-1.2"/></svg>';
      b.onpointerdown = e => e.stopPropagation(); b.onclick = () => { this.setBig(!this.big); }; cv.parentElement.append(b); }
    this.zoom = window.StudioZoom.attach(cv.parentElement, {
      h: { get: () => this.zx, min: () => this.fitZ() / ZOUT, max: () => ZMAX, reset: () => { this.fit = true; this.draw(); },
        set: v => { const w = this.cv._w - HEAD, c = this.sx + w / 2 / this.zx; this.fit = false; this.zx = v; this.clamp(); if (!this.fit) { this.sx = c - w / 2 / this.zx; this.clamp(); } this.draw(); } },
      v: { get: () => this.rh(), min: () => RMIN, max: () => 96, reset: () => this.setRh(null), set: v => this.setRh(v) }
    });
    this.resize();
  }
  get S() { return this.app.S; }
  // the play line where a whole drawing put it: 1.5 px from the rounded x, in the rows' area (right of the list, under the ruler, sections and tempo)
  placePh() {
    const P = this.pl || (this.pl = new window.CSPlayLine(this.cv, 'a')), R = this.app.roll, pos = R.linePos(), c = this.cv, top = this.top();
    P.set(pos != null && pos >= 0 && c._w > HEAD && c._h > top, [HEAD, top, c._w, c._h], pos == null ? 0 : R.lineX(this.tx(pos)), top, c._h, R.lineV(this.zx));
  }
  get mini() { return this.cv.parentElement.classList.contains('mini') || this.cv._h < 56; }
  renew() { const n = this.cv.cloneNode(false); this.cv.replaceWith(n); this.cv = n; this.g = n.getContext('2d'); this.bind(); this.resize(); }
  resize() {
    const c = this.cv, d = devicePixelRatio || 1, r = c.parentElement.getBoundingClientRect();
    const w = Math.max(10, Math.floor(r.width)), h = Math.max(10, Math.floor(r.height));
    HEAD = c.parentElement.classList.contains('mini') || h < 56 ? 80 : this.hw;   // (folded: a thin overview, no list beside it)
    if (!(c._w === w && c._h === h && c.width === Math.round(w * d) && c.height === Math.round(h * d))) { c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * d); c.height = Math.round(h * d); c._w = w; c._h = h; }
    try { this.draw(); } catch (e) { console.error('BIT8YTE arrange:', e); }
  }
  /* ---------- automation on the tracks ----------
     [12-17 こあ「オートメーションボタンは下につけて、＋ボタンで複数のオートメーションを表示」] each track can open lanes
     under its own row (Logic's way): akr[id] = the lanes' lines in order, akx[id] = lanes closed (kept to open again).
     The track header's toggle (.tak) opens / closes them; each lane has a header of its own in the list (.alane: its
     line, + for one more under it, − to close it). The lanes are part of the row's height (rhOf), the regions keep the
     track's own (trkH). */
  akButton(c) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tak';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 17l5-6 4 3 5-8 4 4"/><circle cx="8" cy="11" r="1.6"/><circle cx="12" cy="14" r="1.6"/><circle cx="17" cy="6" r="1.6"/></svg>';
    b.onclick = e => { e.stopPropagation(); this.laneToggle(c.id); };
    b.onpointerdown = e => e.stopPropagation(); b.dataset.ch = c.id; this.akLook(b, c.id); return b;
  }
  akLook(b, id) { const on = this.lanes(id).length > 0; b.classList.toggle('on', on); b.title = T('arrAutoH'); b.setAttribute('aria-pressed', on); }
  // the parameter lines on the rows shown
  parKeys() { const o = []; for (const c of this.rows()) for (const k of this.app.parLines(c.id)) if (!o.includes(k)) o.push(k); return o; }
  // the lines a lane of channel id can show (a parameter only once the channel has its line)
  laneKeys(id) { if (CS.isBusId(id)) return id === '@' + CS.BUS_M ? ['vol', ...this.app.parLines(id)] : ['vol']; const A = this.app, st = CS.hwPans(CS.hwOf(A.P)); return [...CS.AUTO_KEYS.filter(k => CS.autoFits(k, id) && (k !== 'pan' || st)), ...A.parLines(id)]; }
  okKey(id, k) { if (CS.isBusId(id)) return k === 'vol' || (CS.isPar(k) && this.app.parLines(id).includes(k)); if (!k || !CS.autoR(k) || !CS.autoFits(k, id)) return false; if (CS.isPar(k)) return this.app.parLines(id).includes(k); return k !== 'pan' || CS.hwPans(CS.hwOf(this.app.P)); }
  akList(id) { const v = this.akr[id]; if (v === undefined && CS.isBusId(id)) return this.app.hasLine(id, 'vol') ? ['vol'] : [];   /* (a bus track with a line: its lane open until closed by hand) */ return Array.isArray(v) ? v : v ? [v] : []; }
  // the lanes open under channel id's row (its lines that still fit; none while closed)
  lanes(id) {
    const C = this._lc || (this._lc = {}); if (C[id]) return C[id].slice();   // (remembered for one drawing: the rows' heights ask often)
    const o = []; if (!this.akx[id]) for (const k of this.akList(id)) if (this.okKey(id, k) && !o.includes(k)) o.push(k); C[id] = o; return o.slice();
  }
  lanesOf(r) { const ch = this.rows()[r]; return ch && !this.mini ? this.lanes(ch.id) : []; }
  akSave() { try { localStorage.setItem('chipstudio-trak', JSON.stringify({ l: this.akr, x: this.akx })); } catch (e) {} }
  akDone(id) { this._lc = null; this.akSave(); this.ae.sel.clear(); this.ae.hover = null; this.ae.V = null; this.trow = null; this.clamp(); this.pickerUI(); this.draw(); this.app.roll.dirty = true; }
  // the header's toggle: closed lanes open again; none yet: one with the first line the channel has (else volume)
  /* [12-19 こあ「幅が狭い時、オートメーションボタンをクリックした場合は適切な幅にする」] opened on a low row: the row grows to
     hold its header (name, fader) and a lane's worth under it (AKFIT); closed again: back to the height it had */
  laneToggle(id) {
    const r = this.rows().findIndex(c => c.id === id), bh = this.rh(), was = this.lanes(id).length;
    if (was) this.akx[id] = 1;
    else { delete this.akx[id]; if (!this.lanes(id).length) { const has = this.laneKeys(id).find(k => this.app.hasLine(id, k)); this.akr[id] = [has || this.laneKeys(id)[0]].filter(Boolean); } }
    const G = this.akGrow || (this.akGrow = {});
    if (!was && r >= 0 && !this.mini && Math.round(bh * (this.fk[id] || 1)) < AKFIT) { G[id] = this.fk[id] || 0; this.fk[id] = Math.round(AKFIT / bh * 1000 + 1) / 1000; }
    else if (was && id in G) { const f = this.fk[id]; if (f && Math.abs(f * bh - AKFIT) < 3) { if (G[id]) this.fk[id] = G[id]; else delete this.fk[id]; } delete G[id]; }
    try { localStorage.setItem('chipstudio-trh', JSON.stringify(this.fk)); } catch (e) {}
    this.akDone(id);
    if (!was && r >= 0 && !this.mini) { this.showRow(r); this.draw(); }
  }
  // + on lane i: one more under it, with the next line not shown yet
  laneAdd(id, i) {
    const L = this.lanes(id), k = this.laneKeys(id).find(q => !L.includes(q) && this.app.hasLine(id, q)) || this.laneKeys(id).find(q => !L.includes(q)); if (!k) return;
    L.splice(i + 1, 0, k); this.akr[id] = L; delete this.akx[id]; this.akAct[id] = k; this.akDone(id);
  }
  laneDel(id, i) { const L = this.lanes(id); L.splice(i, 1); if (L.length) this.akr[id] = L; else if (CS.isBusId(id)) { this.akr[id] = []; delete this.akx[id]; } else { delete this.akr[id]; delete this.akx[id]; } this.akDone(id); }
  laneSet(id, i, k) {
    const L = this.lanes(id); if (!k) { this.laneDel(id, i); return; }
    const j = L.indexOf(k); if (j >= 0 && j !== i) L.splice(j, 1, L[i]); L[i] = k; this.akr[id] = L; this.akAct[id] = k; this.akDone(id);
  }
  laneMenu(id, i, btn) {
    const A = this.app, L = this.lanes(id);
    A.autoMenu(btn, { list: [null, ...this.laneKeys(id)], cur: L[i], has: k => A.hasLine(id, k), pick: k => { if (id !== A.S.ch) A.pickChannel(id); this.laneSet(id, i, k); },
      del: k => A.autoDelLine(k, [id]), learn: CS.isBusId(id) && id !== '@' + CS.BUS_M ? null : () => { this.akAct[id] = L[i]; A.learnStart('arr', id); } });
  }
  // the line of the channel being edited (the clipboard, the keys, F3 and the menu work on it): its last lane worked
  get ak() { const V = this.ae.V; if (V && CS.isBusId(V.id) && this.ae.sel.size) return V.k && this.okKey(V.id, V.k) ? V.k : 'vol';   // (points picked on a bus row: the keys and the menu work there)
    const id = this.S.ch, L = this.lanesOf(this.rows().findIndex(c => c.id === id)); return L.includes(this.akAct[id]) ? this.akAct[id] : L[0] || null; }
  // that line changed (F3, a knob learnt, a paste of another line): the lane in place; none: one opened; null: closed
  setAkOf(id, k) {
    const L = this.lanes(id), cur = L.includes(this.akAct[id]) ? this.akAct[id] : L[0], i = L.indexOf(cur);
    if (!k) { if (i >= 0) this.laneDel(id, i); return; }
    if (!CS.autoR(k)) return;
    if (i < 0) { this.akr[id] = [k]; delete this.akx[id]; this.akAct[id] = k; this.akDone(id); } else this.laneSet(id, i, k);
  }
  setAk(k) { this.setAkOf(this.S.ch, k); }
  pickerUI() {
    for (const b of document.querySelectorAll('#tracks .tak')) this.akLook(b, b.dataset.ch);
    if (this.folBtn) { this.folBtn.hidden = this.mini; this.folBtn.setAttribute('aria-pressed', !!this.app.S.followA); this.folBtn.title = T('followA'); }
    if (this.bigBtn) { this.bigBtn.hidden = this.mini; this.bigBtn.setAttribute('aria-pressed', !!this.big); this.bigBtn.title = T('arrBig'); }
  }
  // lane i of row r as a view for the editor (StudioAutoEdit): its band under the track, the arrangement's time
  /* [12-17 こあ「トラック上に（ボリュームの下）オートメーション1を出して、2以降は＋／−で増減、Vol・パンなしの通常トラックと
     同じような扱いで大きさも変えられて、フォールディングはオートメーションマークで」] lane 0 is drawn on the track's own row
     (its picker in the track's header, under the fader; the regions are worked by their name strip), lanes 1… are rows of
     their own under it, each with its own height (lnh: { 'id|line': px }, its header's foot dragged) */
  // (a factor on the shared height, as a track's: the whole arrangement's zoom keeps the proportions)
  laneH(id, k) { const f = this.lnh[id + '|' + k] || LANE_H / 40; return Math.max(RMIN, Math.min(RMAX, Math.round(this.rh() * f))); }
  setLaneH(id, k, v) { const q = id + '|' + k; if (v == null) delete this.lnh[q]; else this.lnh[q] = Math.round(v / this.rh() * 1000) / 1000; try { localStorage.setItem('chipstudio-lnh', JSON.stringify(this.lnh)); } catch (e) {} this.trow = null; this.clamp(); this.draw(); }
  // lane i of row r: its top and height
  laneBox(r, i) {
    const ch = this.rows()[r], L = this.lanesOf(r); if (!ch || i < 0 || i >= L.length) return null;
    if (i === 0) return { y: this.ry(r), h: this.trkH(r), on: true };
    let y = this.ry(r) + this.trkH(r); for (let j = 1; j < i; j++) y += this.laneH(ch.id, L[j]); return { y, h: this.laneH(ch.id, L[i]) };
  }
  laneV(r, i) {
    const ch = this.rows()[r], k = this.lanesOf(r)[i], B = this.laneBox(r, i); if (!ch || !k || !B) return null; const A = this.app, song = A.song(), y0 = B.y, t0 = B.on ? Math.min(14, B.h / 4) : 6;
    return Object.assign({ id: ch.id, k, r, lane: i, track: () => A.track(ch.id), tx: t => this.tx(t), xt: x => this.xt(x), x0: HEAD, x1: this.cv._w, len: song.len, snap: t => A.snapT(t, true) }, window.StudioAutoEdit.geom(k, y0 + t0, y0 + B.h - 5, ch.id));
  }
  // the view of the edited channel's line (ak)
  rowV(r) { const L = this.lanesOf(r), i = L.indexOf(this.ak); return i >= 0 ? this.laneV(r, i) : null; }
  // the automation clipboard put on the picked channel's row, in the line shown (at: a tick; else the play position)
  autoPaste(at) {
    const A = this.app; if (!A.autoClip || this.mini) return false;
    const r = this.rows().findIndex(c => c.id === A.S.ch); if (r < 0) return false;
    if (!this.ak) this.setAk(A.autoClip.k);   // (no line shown: the clipboard's own, as the lane under the roll does)
    if (!this.ak || !CS.autoFits(this.ak, A.S.ch)) { A.toast(T('autoNoPan'), 2400); return true; }
    const done = A.autoPaste(this.ae, this.rowV(r), at != null ? at : A.autoPos(this.sx)); this.ae.V = this.rowV(r); A.roll.dirty = true; return done;
  }
  // the lane under (x, y): [view, near its line]
  autoAt(x, y) {
    if (this.mini || x < HEAD || y < this.top()) return null;
    const r = this.yr(y), L = this.lanesOf(r); if (!L.length) return null; let i = 0;
    if (y < this.ry(r) + this.trkH(r)) { if (this.headAt(x, y)) return null; }   // (the row itself: lane 0, save the regions' name strips)
    else for (i = 1; i < L.length; i++) { const B = this.laneBox(r, i); if (y < B.y + B.h) break; }
    const V = this.laneV(r, Math.min(i, L.length - 1)); if (!V) return null;
    return { V, near: !!(this.ae.hit(V, x, y) || this.ae.seg(V, x, y) || this.ae.edge(V, x, y)) };
  }
  // the lanes' headers in the list, under each track's header (made again when the lanes change)
  laneRows() {
    const B = document.getElementById('tracks'); if (!B) return;
    for (const e of B.querySelectorAll('.alane')) e.remove();
    if (this.mini) return; const A = this.app;
    for (const t of B.querySelectorAll('.trk[data-ch]')) {
      const id = t.dataset.ch, L = this.lanes(id); let after = t;
      t.classList.toggle('akon', L.length > 0);
      L.forEach((k, i) => {
        const look = window.StudioAutoEdit.look(k, id) || {}, el = document.createElement('div'); el.className = 'alane' + (i ? '' : ' a0'); el.dataset.ch = id; el.dataset.k = k; el.style.setProperty('--lc', look.c || '#888');
        if (i) el.style.height = this.laneH(id, k) + 'px';
        const pk = document.createElement('button'); pk.type = 'button'; pk.className = 'alk'; pk.innerHTML = '<i></i><span></span><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>'; pk.children[1].textContent = A.autoName(k, id);
        pk.title = (CS.isPar(k) ? A.autoLong(k) + '\n' + T('laneParH') : T('lane' + k[0].toUpperCase() + k.slice(1) + 'H')) + '\n' + T('laneEditH');
        pk.onclick = e => { e.stopPropagation(); const m = document.querySelector('#menu'); if (!m.hidden && m.dataset.k === 'auto') { m.hidden = true; return; } this.laneMenu(id, i, pk); };
        const add = document.createElement('button'); add.type = 'button'; add.className = 'ala'; add.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>'; add.title = T('laneAdd'); add.disabled = CS.isBusId(id); add.onclick = e => { e.stopPropagation(); this.laneAdd(id, i); };
        const del = document.createElement('button'); del.type = 'button'; del.className = 'ala'; del.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>'; del.title = T('laneClose'); del.onclick = e => { e.stopPropagation(); this.laneDel(id, i); };
        for (const b of [pk, add, del]) b.onpointerdown = e => e.stopPropagation();
        el.onclick = e => { if (i === 0) e.stopPropagation(); if (A.S.ch !== id) A.pickChannel(id); this.akAct[id] = k; this.draw(); };
        el.append(pk, add, del); if (i === 0) t.append(el); else { after.after(el); after = el; }
      });
    }
  }
  /* ---------- geometry ---------- */
  /* [12-17 こあ「アレンジウインドウと左側の音源を完全に融合」] the rows are the track list's (App.refreshTracks: its
     order, its folds) and the list itself is the column on the left (#tracks, DOM, the headers of the rows); between
     rows sit its chip and unit headers (App.tgap). HEAD is that column's width (--trk, dragged at its edge). */
  rowCol(ch) { return ROWC[CS.CHX.indexOf(ch) % ROWC.length]; }
  rows() { return this.app.tRows || this.app.channels(); }
  gb(r) { const G = this.app.tgap; return this.mini || !G ? 0 : G[Math.max(0, Math.min(G.length - 1, r))] || 0; }
  gAll() { return this.mini ? 0 : this.app.tgapAll || 0; }
  // row r's height: the shared one × the channel's factor (a whole-arrangement zoom keeps the rows' proportions)
  trkH(r) { const b = this.rh(); if (this.mini) return b; const ch = this.rows()[r], f = ch ? (this.isBig(ch.id) ? this.bigF : this.fk[ch.id] || 1) : 1; return Math.max(ch && this.lanes(ch.id).length ? AKMIN : RMIN, Math.min(RMAX, Math.round(b * f)));   /* (automation shown: room for its picker in the header) */ }
  // the whole row: the track's own height and its open automation lanes under it
  rhOf(r) { if (this.mini) return this.rh(); const ch = this.rows()[r], L = this.lanesOf(r); let h = this.trkH(r); for (let j = 1; j < L.length; j++) h += this.laneH(ch.id, L[j]); return h; }
  roff(r) { let y = this.gb(r); for (let i = 0; i < r; i++) y += this.rhOf(i); return y; }
  rowsH() { let y = this.gAll(); for (let i = 0, n = this.rows().length; i < n; i++) y += this.rhOf(i); return y; }
  // a channel's factor (pinned: kept even when it comes out at 1)
  isBig(id) { return this.big && !this.mini && id === this.app.S.ch; }
  setBig(on) { this.big = !!on; try { localStorage.setItem('chipstudio-arrbig', this.big ? '1' : '0'); } catch (e) {} this.pickerUI(); this.trow = null; this.clamp(); this.draw(); const r = this.rows().findIndex(c => c.id === this.app.S.ch); if (on && r >= 0) { this.showRow(r); this.draw(); } }
  setBigF(f) { this.bigF = Math.max(0.3, Math.min(12, f)); try { localStorage.setItem('chipstudio-arrbigf', String(Math.round(this.bigF * 1000) / 1000)); } catch (e) {} this.clamp(); this.draw(); }
  setFk(id, f, keep) { f = Math.max(0.3, Math.min(12, f)); if (Math.abs(f - 1) < 0.02 && !keep) delete this.fk[id]; else this.fk[id] = Math.round(f * 1000) / 1000; try { localStorage.setItem('chipstudio-trh', JSON.stringify(this.fk)); } catch (e) {} this.clamp(); this.draw(); }
  top() { return this.mini ? 0 : RULER + SECT + this.tH; }
  rh() { const n = Math.max(1, this.rows().length), av = this.cv._h - this.top() - 1; return this.mini ? av / n : this.zrh ? Math.max(RMIN, Math.min(96, this.zrh)) : Math.max(RMIN, Math.min(40, (av - this.gAll()) / n)); }
  // the channel list on the left takes the rows' height (one line when they are low, the compact fader when tall)
  trackRows(rh) {
    const B = document.getElementById('tracks'); if (!B) return;
    if (rh == null) { this.trow = null; B.classList.remove('sync'); for (const t of B.querySelectorAll('.trk[data-ch]')) { t.style.removeProperty('--trow'); t.classList.remove('one', 'tall', 'akon'); } for (const e of B.querySelectorAll('.alane')) e.remove(); return; }
    const R = this.rows(), H = R.map((c, r) => this.trkH(r)), key = R.map(c => c.id + ':' + this.lanes(c.id).map(k => k + '=' + this.laneH(c.id, k)).join('/')).join() + '|' + H.join() + '|' + B.querySelectorAll('.trk').length + '|' + CS.lang;
    if (key === this.trow) return; this.trow = key; B.classList.add('sync');
    const at = {}; R.forEach((c, r) => { at[c.id] = H[r]; });
    for (const t of B.querySelectorAll('.trk[data-ch]')) { const v = at[t.dataset.ch]; if (v == null) continue; t.style.setProperty('--trow', v + 'px'); t.classList.toggle('one', v < 42); t.classList.toggle('tall', v >= 56); }
    this.laneRows();
  }
  setRh(v) {
    const top = this.top(), h = this.cv._h - top, c = (this.sy + h / 2) / this.rh(); this.zrh = v;
    this.sy = c * this.rh() - h / 2; this.clamp(); this.draw();
    try { const z = JSON.parse(localStorage.getItem('chipstudio-zoom') || '{}'); if (v) z.arr = Math.round(v * 10) / 10; else delete z.arr; localStorage.setItem('chipstudio-zoom', JSON.stringify(z)); } catch (e) {}
  }
  // the song's sections (guessed from the notes the first time a song is shown without any)
  secs() {
    const song = this.app.song();
    if (!Array.isArray(song.sections)) { song.sections = CS.arr.autoSections(song, null, T('secNames')[0]); this.app.save(); }
    return CS.arr.secs(song, this.nBars());
  }
  // the section whose start is under x (a few pixels either side), for the edge drag
  secEdge(x, y) { if (y < RULER || y >= RULER + SECT) return null; let best = null, bd = 5; for (const q of this.secs()) { const d = Math.abs(this.tx(this.barAt(q.at)) - x); if (d <= bd) { bd = d; best = q; } } return best; }
  secOf(x) { const b = this.barOf(this.xt(x)); return this.secs().find(q => b >= q.at && b < q.end) || null; }
  // the bar line nearest x (where a dragged section goes)
  barNear(x) { const s = this.app.song(), st = this.app.tm().step(Math.max(0, this.xt(x))) / s.bar; return Math.max(0, Math.round(st)); }
  /* a channel's regions: [{ a, e (bars), L (a link, or null) }]. Linked places first (as they are); the rest are runs of
     bars with notes, cut at the sections and at two empty bars or more. */
  // the region picked alone on the channel being edited (the block is exactly that region): the editor below shows only
  // its notes. { a, e } frames, or null
  regionFocus() {
    const q = this.sel; if (!q || q.r0 !== q.r1 || this.mini) return null; const ch = this.rows()[q.r0]; if (!ch || ch.id !== this.S.ch) return null;
    // (asked many times a frame: kept while the pick, the song and its edits are the same)
    const A = this.app, s = A.song(), key = [q.r0, q.b0, q.b1, ch.id, A.S.song, A.undoS.length, A.redoS.length, (s.tracks[ch.id] || { notes: [] }).notes.length, s.len, s.bar].join();
    if (this.rfK === key && this.rfQ === q) return this.rfV;
    const Rg = this.regionAt(q.r0, q.b0), v = Rg && Rg.a === q.b0 && Rg.e === q.b1 ? { a: this.barAt(Rg.a), e: this.barAt(Rg.e) } : null;
    this.rfK = key; this.rfQ = q; this.rfV = v; return v;
  }
  // the region under bar b of row r (or null)
  /* [12-17 こあ「リージョンを選んだ状態で上下左右キーで上下左右のリージョンを選択」] from the picked block (its first row):
     ← → the region before / after on that row; ↑ ↓ the row above / below that has regions, the one under the block's
     start (else the nearest). Nothing that way: false (the block steps by a bar or a row as before) */
  regStep(dx, dy) {
    const q = this.sel, R = this.rows(), song = this.app.song(), cuts = new Set(this.secs().map(x => x.at)), nb = Math.max(this.nBars(), q.b1) + 1;
    const regs = r => { const ch = R[r]; if (!ch) return []; return this.regions(song, ch.id, nb, cuts).list.slice().sort((p, o) => p.a - o.a); };
    let r = q.r0, Rg = null;
    if (dx) {
      const L = regs(r); Rg = dx < 0 ? L.filter(x => x.a < q.b0).pop() : L.find(x => x.a >= q.b1 || (x.a > q.b0 && x.e > q.b1));
    } else {
      for (r = q.r0 + dy; r >= 0 && r < R.length; r += dy) {
        const L = regs(r); if (!L.length) continue;
        Rg = L.find(x => q.b0 >= x.a && q.b0 < x.e) || L.reduce((p, o) => (Math.min(Math.abs(o.a - q.b0), Math.abs(o.e - 1 - q.b0)) < Math.min(Math.abs(p.a - q.b0), Math.abs(p.e - 1 - q.b0)) ? o : p));
        break;
      }
    }
    if (!Rg) { const cur = this.regionAt(q.r0, q.b0); return !!(cur && cur.a === q.b0 && cur.e === q.b1 && q.r0 === q.r1); }   // (on a region with none that way: it stays)
    this.setSel({ r0: r, r1: r, b0: Rg.a, b1: Rg.e, ar: r, ab: Rg.a });
    const A = this.app; if (R[r] && R[r].id !== A.S.ch) A.pickChannel(R[r].id); else this.showRow(r);
    // (zoomed in: the arrangement scrolls to show it)
    if (!this.fit) { const vis = (this.cv._w - HEAD) / this.zx, t0 = this.barAt(Rg.a), t1 = this.barAt(Rg.e); if (t0 < this.sx || t1 > this.sx + vis) { this.sx = Math.max(0, t0 - vis * 0.05); this.clamp(); } }
    this.go(this.barAt(Rg.a)); A.roll.dirty = true; return true;
  }
  regionAt(r, b) {
    const ch = this.rows()[r]; if (!ch) return null; const song = this.app.song(), SS = this.secs();
    return this.regions(song, ch.id, Math.max(this.nBars(), b + 1), new Set(SS.map(q => q.at))).list.find(q => b >= q.a && b < q.e) || null;
  }
  /* the edge of a region near (x, y) on the rows, dragged to make the region longer or shorter (not on an echo row):
     { r, Rg, side: 'a' | 'e', lo, hi } with lo..hi the bars it may go to (up to the regions beside it) */
  regEdge(x, y) {
    if (this.mini || x < HEAD || y < this.top()) return null;
    const R = this.rows(), r = this.yr(y), ch = R[r]; if (!ch || y >= this.ry(r) + this.trkH(r)) return null;
    const song = this.app.song(), tr = song.tracks[ch.id]; if (tr && tr.echo && tr.echo.src) return null;
    const list = this.regions(song, ch.id, this.nBars() + 1, new Set(this.secs().map(q => q.at))).list.slice().sort((p, q) => p.a - q.a);
    let best = null, bd = 7;
    for (let i = 0; i < list.length; i++) {
      const Rg = list[i], xa = this.tx(this.barAt(Rg.a)), xe = this.tx(this.barAt(Rg.e)), m = Math.min(6, (xe - xa) / 4);
      // on a line two regions share, the side the pointer is on picks the region
      const da = Math.abs(x - xa) + (x < xa ? 1 : 0), de = Math.abs(x - xe) + (x > xe ? 1 : 0);
      if (x >= xa - 3 && x <= xa + m && da < bd) { bd = da; best = { r, Rg, side: 'a', lo: i ? list[i - 1].e : 0, hi: Rg.e - 1 }; }
      if (x <= xe + 3 && x >= xe - m && de < bd) { bd = de; best = { r, Rg, side: 'e', lo: Rg.a + 1, hi: i < list.length - 1 ? list[i + 1].a : Infinity }; }
    }
    return best;
  }
  // a region edge drag: to bar b (the bar line nearest the pointer), kept within its room
  edgeTo(D, b) { b = Math.max(D.lo, Math.min(D.hi, b)); if (b !== D.to) { D.to = b; D.moved = true; } }
  // the bar line nearest frame t
  barNearT(t) { const s = this.app.song(); return Math.max(0, Math.round(this.app.tm().step(Math.max(0, t)) / s.bar)); }
  /* the region the roll shows alone (regionFocus): its edge `side` as regEdge gives it, for a drag in the roll */
  focusEdge(side) {
    if (!this.regionFocus()) return null; const q = this.sel, R = this.rows(), ch = R[q.r0], song = this.app.song(), tr = song.tracks[ch.id];
    if (tr && tr.echo && tr.echo.src) return null;
    const list = this.regions(song, ch.id, Math.max(this.nBars(), q.b1) + 1, new Set(this.secs().map(s => s.at))).list.slice().sort((p, o) => p.a - o.a), i = list.findIndex(o => o.a === q.b0 && o.e === q.b1); if (i < 0) return null;
    const Rg = list[i];
    return side === 'a' ? { r: q.r0, Rg, side, lo: i ? list[i - 1].e : 0, hi: Rg.e - 1 } : { r: q.r0, Rg, side, lo: Rg.a + 1, hi: i < list.length - 1 ? list[i + 1].a : Infinity };
  }
  // the edge under the pointer, lit
  setHedge(RE) {
    const q = RE ? { r: RE.r, x: this.tx(this.barAt(RE.side === 'a' ? RE.Rg.a : RE.Rg.e)) } : null, o = this.hedge;
    if ((q && o && q.r === o.r && q.x === o.x) || (!q && !o)) return; this.hedge = q; this.app.roll.dirty = true;
  }
  // the tag beside a region edge drag (the arrangement's or the roll's)
  edgeTag(D, a2, e2, cv, x, y) {
    const A = this.app, R = this.rows(), d = D.side === 'a' ? D.to - D.Rg.a : D.to - D.Rg.e, bars = n => n + '.0.0';
    A.tag({ title: T('dtRegion'), color: R[D.r] ? ROWC[CS.CHX.indexOf(R[D.r]) % ROWC.length] : '#5ee0c0', cv, x, y, rows: [
      [T('dtPos'), A.fmtPos(this.barAt(a2))], [T('dtEndPos'), A.fmtPos(this.barAt(e2))], [T('dtLenL'), bars(e2 - a2)], [T('dtDelta'), (d > 0 ? '+' : d < 0 ? '−' : '±') + bars(Math.abs(d)), true]] });
  }
  edgeSpan(D) { return D.side === 'a' ? [D.to, D.Rg.e] : [D.Rg.a, D.to]; }
  regions(song, id, nb, cuts) {
    const tr = song.tracks[id] || { notes: [] }, echo = !!(tr.echo && tr.echo.src), N = echo ? CS.trackNotes(song, id) : tr.notes, out = [];
    const has = new Uint8Array(nb + 2), took = new Uint8Array(nb + 2);
    for (const n of N) { const b = this.barOf(n.t); if (b <= nb) has[b] = 1; }
    for (const R of song.regions || []) if (R.ch === id) { out.push({ a: R.at, e: R.at + R.n, L: null, hand: true, R }); for (let b = R.at; b < R.at + R.n && b <= nb; b++) took[b] = 1; }
    if (!echo) for (const L of song.links || []) if (L.ch === id) for (const t of L.at) {
      const a = this.barOf(t), e = Math.max(a + 1, Math.ceil(this.app.tm().step(t + L.len) / song.bar - 1e-6));
      // (a linked place given region parameters has a hand region of its own bars: one region, linked)
      const same = out.find(q => q.hand && q.a === a && q.e === e); if (same) { same.L = L; continue; }
      out.push({ a, e, L }); for (let b = a; b < e && b <= nb; b++) took[b] = 1;
    }
    for (let b = 0; b <= nb; b++) {
      if (!has[b] || took[b]) continue;
      let e = b + 1;
      while (e <= nb && !took[e] && !cuts.has(e) && (has[e] || (has[e + 1] && !cuts.has(e + 1) && !took[e + 1]))) e++;
      out.push({ a: b, e, L: null }); b = e - 1;
    }
    return { list: out, N, echo };
  }
  over() { return Math.max(0, (this.mini ? this.rows().length * this.rh() : this.rowsH()) - (this.cv._h - this.top() - 1)); }
  barF() { const s = this.app.song(), tm = this.app.tm(); return tm.at(s.bar) - tm.at(0); }
  // the frames shown when the whole song fits (one bar more: room to paste after the end)
  span() { const s = this.app.song(); return Math.max(1, s.len) + (this.mini ? 0 : this.barF()); }
  fitZ() { return (this.cv._w - HEAD - 6) / this.span(); }
  clamp() {
    if (this.fit || !(this.zx > 0) || !isFinite(this.zx)) { this.zx = this.fitZ(); this.sx = 0; this.fit = true; }
    const z0 = this.fitZ(); if (Math.abs(this.zx / z0 - 1) < 0.02) { this.zx = z0; this.fit = true; }
    this.zx = Math.max(z0 / ZOUT, Math.min(this.zx, ZMAX));
    const vis = (this.cv._w - HEAD) / this.zx, lim = this.span() + this.barF() * 16;
    this.sx = Math.max(0, Math.min(Math.max(0, lim - vis), this.sx || 0));
    this.sy = Math.max(0, Math.min(this.over(), this.sy || 0));
  }
  tx(t) { return HEAD + (t - this.sx) * this.zx; }
  xt(x) { return (x - HEAD) / this.zx + this.sx; }
  barAt(b) { return this.app.tm().at(b * this.app.song().bar); }
  barOf(t) { return Math.max(0, Math.floor(this.app.tm().step(Math.max(0, t)) / this.app.song().bar + 1e-9)); }
  nBars() { const s = this.app.song(); return Math.max(1, Math.ceil(this.app.tm().step(s.len) / s.bar - 1e-9)); }
  ry(r) { return this.top() + this.roff(r) - this.sy; }
  yr(y) { const yy = y - this.top() + this.sy, rh = this.rh(); if (yy < 0 || this.mini) return Math.floor(yy / rh); const n = this.rows().length; let r0 = 0; for (let r = 1; r < n; r++) { if (this.gb(r) + this.roffH(r) <= yy) r0 = r; else break; } return r0; }
  roffH(r) { let y = 0; for (let i = 0; i < r; i++) y += this.rhOf(i); return y; }
  cell(x, y) { const n = this.rows().length; return { r: Math.max(0, Math.min(n - 1, this.yr(y))), b: this.barOf(this.xt(Math.max(HEAD, x))) }; }
  inSel(r, b) { const q = this.sel; return !!q && r >= q.r0 && r <= q.r1 && b >= q.b0 && b < q.b1; }
  // the selection, clipped to the rows there are now (the chips on and off change them)
  block() {
    const q = this.sel, R = this.rows(); if (!q) return null;
    const r0 = Math.max(0, Math.min(R.length - 1, q.r0)), r1 = Math.max(r0, Math.min(R.length - 1, q.r1));
    // (the bus rows hold no notes or regions: left out; rs: each id's row)
    const rs = []; for (let r = r0; r <= r1; r++) if (R[r] && !R[r].bus) rs.push(r);
    return { r0, r1, b0: q.b0, b1: Math.max(q.b0 + 1, q.b1), ids: rs.map(r => R[r].id), rs, a: this.barAt(q.b0), e: this.barAt(Math.max(q.b0 + 1, q.b1)) };
  }
  // the channel of row r (none for a bus row or past the ends)
  rowId(r) { const c = this.rows()[r]; return c && !c.bus ? c.id : undefined;
  }
  setSel(q) { this.sel = q; this.app.roll.dirty = true; }
  // the rows scrolled so that row r is in sight
  showRow(r) { const rh = this.rhOf(r), av = this.cv._h - this.top() - 1, y = this.roff(r); if (y < this.sy) this.sy = y; else if (y + rh > this.sy + av) this.sy = y + rh - av; this.clamp(); this.app.roll.dirty = true; }
  /* ---------- drawing ---------- */
  draw() {
    const g = this.g, c = this.cv, d = devicePixelRatio || 1, W = c._w, H = c._h; g.setTransform(d, 0, 0, d, 0, 0);
    this._lc = null; HEAD = this.mini ? 80 : this.hw; this.clamp(); if (this.zoom) this.zoom.sync();
    const A = this.app, S = this.S, song = A.song(), tm = A.tm(), R = this.rows(), rh = this.rh(), top = this.top(), mini = this.mini;
    // (a play line frame, roll.js drawPos, redraws strips of an unchanged view: the track list, its header and the
    // pickers beside the rows are as the last whole drawing left them)
    const strip = this.strip;
    if (!strip) { this.trackRows(mini ? null : rh); this.headPlace(top); if (this.folBtn) this.folBtn.hidden = mini; if (this.bigBtn) this.bigBtn.hidden = mini; }
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, W, H);
    const tA = this.xt(HEAD), tB = this.xt(W), bA = this.barOf(tA), bB = this.barOf(tB) + 1, nb = this.nBars();
    g.save(); g.beginPath(); g.rect(HEAD, top, W - HEAD, H - top); g.clip();
    // past the end: darker
    const xe = this.tx(song.len); if (xe < W) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(Math.max(HEAD, xe), top, W - Math.max(HEAD, xe), H - top); }
    // rows: the current channel lit, every other one a shade apart
    R.forEach((ch, k) => {
      const y = this.ry(k), rh = this.rhOf(k); if (y > H || y + rh < top) return;
      if (ch.bus) { const bc = ch.bus === CS.BUS_M ? '#ffffff' : A.chipColor(ch.chip); g.fillStyle = rgba(bc, .045); g.fillRect(HEAD, y, W - HEAD, rh); g.fillStyle = rgba(bc, .2); g.fillRect(HEAD, y, W - HEAD, 1); }   // a bus track: its chip's tint
      else if (ch.id === S.ch) { g.fillStyle = 'rgba(255,255,255,.055)'; g.fillRect(HEAD, y, W - HEAD, rh); }
      else if (k % 2) { g.fillStyle = 'rgba(255,255,255,.018)'; g.fillRect(HEAD, y, W - HEAD, rh); }
    });
    // bar lines (each 4th brighter); skipped when bars get too thin
    const pxBar = this.barF() * this.zx, every = pxBar >= 5 ? 1 : pxBar * 4 >= 5 ? 4 : 16;
    for (let b = bA; b <= bB; b++) {
      if (b % every) continue; const x = Math.round(this.tx(this.barAt(b))) + .5; if (x < HEAD) continue;
      g.fillStyle = b % 4 === 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)'; g.fillRect(x - .5, top, 1, H - top);
    }
    // section boundaries across the rows
    const SS = mini ? [] : this.secs(), cuts = new Set(SS.map(q => q.at));
    for (const q of SS) { const x = Math.round(this.tx(this.barAt(q.at))); if (x >= HEAD && x <= W) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, top, 1, H - top); } }
    // what each channel plays: regions in the row's colour, its notes inside
    g.textBaseline = 'top';
    const SB = this.block(), SM = this.drag && this.drag.type === 'move' && this.drag.moved && (this.drag.dr || this.drag.db);
    for (let k = 0; k < R.length; k++) {
      const ch = R[k], y = this.ry(k), rh = this.trkH(k); if (y > H || y + rh < top) continue;
      const { list, N, echo } = this.regions(song, ch.id, Math.max(nb, bB), cuts); if (!list.length) continue;
      const col = ROWC[CS.CHX.indexOf(ch) % ROWC.length], muted = S.solo.size ? !S.solo.has(ch.id) : S.mute.has(ch.id);
      let lo = 127, hi = 0; for (const n of N) { if (n.p < lo) lo = n.p; if (n.p > hi) hi = n.p; }
      const span = Math.max(1, hi - lo), head = !mini && rh >= 22 ? 10 : 0, y0 = y + (mini ? 0 : 1), h0 = rh - (mini ? 0 : 2);
      const ny0 = y0 + head + 2, ih = h0 - head - 4, nh = Math.max(1, Math.min(3, ih / (span + 1) * 1.6));
      g.globalAlpha = muted ? .45 : 1;
      for (const Rg of list) {
        const xa = this.tx(this.barAt(Rg.a)), xb = this.tx(this.barAt(Rg.e)); if (xb < HEAD || xa > W) continue;
        const x0 = xa + (mini ? 0 : 1), w = Math.max(1, xb - xa - (mini ? 0 : 2));
        // a region wholly inside the selection is lit (brighter, a white frame); one cut by an Alt pick only has the block
        const on = !mini && SB && k >= SB.r0 && k <= SB.r1 && Rg.a >= SB.b0 && Rg.e <= SB.b1;
        // [12-17 こあ] a region whose notes are all muted (M): grey, its name struck through
        const ta0 = this.barAt(Rg.a), tb0 = this.barAt(Rg.e); let nIn = 0, nMu = 0; if (!echo) for (const n of N) { if (n.t < ta0) continue; if (n.t >= tb0) break; nIn++; if (n.mu) nMu++; }
        const rmu = nIn > 0 && nMu === nIn;
        if (rmu) {
          if (mini) { g.fillStyle = 'rgba(120,128,140,.25)'; g.fillRect(x0, y0, w, h0); }
          else {
            g.fillStyle = on ? 'rgba(150,158,170,.42)' : 'rgba(110,118,130,.24)'; rr(g, x0, y0, w, h0, 3); g.fill();
            if (head) { g.fillStyle = on ? 'rgba(170,178,190,.75)' : 'rgba(120,128,140,.5)'; rr(g, x0, y0, w, head, [3, 3, 0, 0]); g.fill(); }
            g.strokeStyle = on && !SM ? '#fff' : rgba(col, .5); g.lineWidth = on && !SM ? 2 : 1; g.setLineDash([4, 3]);
            rr(g, x0 + (on && !SM ? 1 : .5), y0 + (on && !SM ? 1 : .5), w - (on && !SM ? 2 : 1), h0 - (on && !SM ? 2 : 1), 3); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
            if (head && w > 16) {
              g.font = '700 10.5px Outfit, system-ui'; g.fillStyle = 'rgba(10,13,18,.85)';
              const t = fitText(g, 'M  ' + (Rg.L ? '∞' + CS.links.name(Rg.L) + ' ' : '') + CS.arr.regName(song, ch, Rg.R), w - 6); g.fillText(t, x0 + 3, y0 + 1);
            }
          }
          g.fillStyle = 'rgba(200,206,215,.35)';
          for (const n of N) {
            if (n.t < ta0) continue; if (n.t >= tb0) break; if (n.t > tB) break; if (n.t + n.d < tA) continue;
            const x = this.tx(n.t), py = mini ? y0 + h0 * .2 : ny0 + (hi - n.p) / span * Math.max(0, ih - nh);
            g.fillRect(x, py, Math.max(1, Math.min(n.d, tb0 - n.t) * this.zx - .5), mini ? Math.max(1, h0 * .6) : nh);
          }
          continue;
        }
        if (mini) { g.fillStyle = rgba(col, .35); g.fillRect(x0, y0, w, h0); }
        else {
          g.fillStyle = rgba(col, on ? (echo ? .42 : .7) : echo ? .22 : .42); rr(g, x0, y0, w, h0, 3); g.fill();
          if (on) { g.fillStyle = 'rgba(255,255,255,.1)'; rr(g, x0, y0, w, h0, 3); g.fill(); }
          if (head) { g.fillStyle = on ? rgba(col, 1) : rgba(col, echo ? .4 : .8); rr(g, x0, y0, w, head, [3, 3, 0, 0]); g.fill(); }
          g.strokeStyle = on && !SM ? '#fff' : Rg.L ? LINKC[Rg.L.id % LINKC.length] : rgba(col, .95); g.lineWidth = on && !SM ? 2 : Rg.L ? 1.5 : 1;
          if (echo) g.setLineDash([3, 3]); rr(g, x0 + (on && !SM ? 1 : .5), y0 + (on && !SM ? 1 : .5), w - (on && !SM ? 2 : 1), h0 - (on && !SM ? 2 : 1), 3); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
          if (head && w > 16) {
            g.font = '700 10.5px Outfit, system-ui'; g.fillStyle = 'rgba(10,13,18,.9)';
            const tg = rpTag(Rg.R), nm = (Rg.L ? '∞' + CS.links.name(Rg.L) + ' ' : '') + CS.arr.regName(song, ch, Rg.R);
            if (tg) { g.font = '700 10px ' + MONO; const tw = g.measureText(tg).width; if (w > tw + 28) { g.fillText(tg, x0 + w - tw - 4, y0 + 1); g.font = '700 10.5px Outfit, system-ui'; g.fillText(fitText(g, nm, w - tw - 14), x0 + 3, y0 + 1); } else { g.font = '700 10.5px Outfit, system-ui'; g.fillText(fitText(g, nm, w - 6), x0 + 3, y0 + 1); } }
            else g.fillText(fitText(g, nm, w - 6), x0 + 3, y0 + 1);
          }
        }
        // the notes
        g.fillStyle = mini ? rgba(col, .95) : 'rgba(255,255,255,.82)';
        const ta = this.barAt(Rg.a), tb = this.barAt(Rg.e);
        for (const n of N) {
          if (n.t < ta) continue; if (n.t >= tb) break; if (n.t > tB) break; if (n.t + n.d < tA) continue;
          const x = this.tx(n.t), py = mini ? y0 + h0 * .2 : ny0 + (hi - n.p) / span * Math.max(0, ih - nh);
          if (n.mu) { g.globalAlpha = (muted ? .45 : 1) * .3; g.fillRect(x, py, Math.max(1, Math.min(n.d, tb - n.t) * this.zx - .5), mini ? Math.max(1, h0 * .6) : nh); g.globalAlpha = muted ? .45 : 1; continue; }
          g.fillRect(x, py, Math.max(1, Math.min(n.d, tb - n.t) * this.zx - .5), mini ? Math.max(1, h0 * .6) : nh);
        }
        // [12-17 こあ] a looped region (its Loop on, the inspector): its repeats, faint, up to the row's next region
        if (Rg.R && Rg.R.lp && !echo) {
          const eb = CS.regLoopEnd(song, ch.id, Rg.R, tm), wb = Rg.e - Rg.a, al = muted ? .45 : 1;
          for (let k = 1; wb > 0 && Rg.a + k * wb < eb; k++) {
            const ra = Rg.a + k * wb, re = Math.min(eb, ra + wb), qa = this.tx(this.barAt(ra)), qb = this.tx(this.barAt(re)); if (qa > W) break; if (qb < HEAD) continue;
            const qx = qa + (mini ? 0 : 1), qw = Math.max(1, qb - qa - (mini ? 0 : 2));
            g.globalAlpha = al; g.fillStyle = rgba(col, mini ? .16 : .16); if (mini) g.fillRect(qx, y0, qw, h0); else { rr(g, qx, y0, qw, h0, 3); g.fill(); g.strokeStyle = rgba(col, .55); g.setLineDash([3, 3]); rr(g, qx + .5, y0 + .5, qw - 1, h0 - 1, 3); g.stroke(); g.setLineDash([]); }
            if (head && qw > 14) { g.font = '700 10.5px Outfit, system-ui'; g.fillStyle = rgba(col, .9); g.fillText('↻', qx + 3, y0 + 1); }
            const off = this.barAt(ra) - ta, cut = this.barAt(re); g.fillStyle = mini ? rgba(col, .5) : 'rgba(255,255,255,.34)';
            for (const n of N) {
              if (n.t < ta) continue; if (n.t >= tb) break; if (n.mu) continue; const t = n.t + off; if (t >= cut) break; if (t > tB) break; if (t + n.d < tA) continue;
              const x = this.tx(t), py = mini ? y0 + h0 * .2 : ny0 + (hi - n.p) / span * Math.max(0, ih - nh);
              g.fillRect(x, py, Math.max(1, Math.min(n.d, tb - n.t, cut - t) * this.zx - .5), mini ? Math.max(1, h0 * .6) : nh);
            }
          }
          g.globalAlpha = muted ? .45 : 1;
        }
      }
      g.globalAlpha = 1;
    }
    // each track's automation lanes, under its regions: a band of their own, the line with its points
    if (!mini) {
      for (let k = 0; k < R.length; k++) {
        const L = this.lanesOf(k); if (!L.length) continue; const y1 = this.ry(k);
        if (y1 > H || y1 + this.rhOf(k) < top) continue;
        for (let i = 0; i < L.length; i++) {
          const V = this.laneV(k, i), B = this.laneBox(k, i); if (!V) continue; const yl = B.y;
          if (B.on) { g.fillStyle = 'rgba(5,7,11,.42)'; g.fillRect(HEAD, yl + 12, W - HEAD, B.h - 12); }   // (lane 0 on the track: its regions dimmed under the line)
          else { g.fillStyle = 'rgba(5,7,11,.55)'; g.fillRect(HEAD, yl, W - HEAD, B.h); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(HEAD, yl, W - HEAD, 1); }
          this.ae.draw(V, { g, x0: HEAD, x1: W, top: V.top, bot: V.bot, fill: true, points: true, scale: false, dim: false });
        }
      }
    }
    // what the editor shows
    const TK = S.view === 'tracker' && A.trk, RL = A.roll;
    if (S.view !== 'mixer') {
      const v0 = TK ? TK.rt(TK.top) : RL.sx, v1 = TK ? TK.rt(TK.top + TK.visRows()) : RL.xt(RL.cv._w);
      const x0 = this.tx(Math.max(0, v0)), x1 = this.tx(v1), k = R.findIndex(c => c.id === S.ch);
      g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x0, top, Math.max(2, x1 - x0), H - top);
      // (on the channel being edited: a bar along the row's foot, not a frame, so it is not taken for the selection)
      if (k >= 0 && !mini) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(Math.round(x0), Math.round(this.ry(k) + this.trkH(k)) - 3, Math.max(3, x1 - x0), 2); }
      else if (mini) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.strokeRect(Math.round(x0) + .5, .5, Math.max(3, x1 - x0), H - 1); }
    }
    // the scissors' cut, the zoom tool's box
    if (this.hcut && !this.drag && !mini) { const x = Math.round(this.tx(this.barAt(this.hcut.c))) + .5, y = this.ry(this.hcut.r); g.strokeStyle = '#fff'; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + this.trkH(this.hcut.r)); g.stroke(); g.setLineDash([]); }
    if (this.drag && this.drag.type === 'zoom') { const D = this.drag; g.strokeStyle = '#ffd166'; g.setLineDash([5, 4]); g.strokeRect(Math.min(D.x0, D.x1) + .5, Math.min(D.y0, D.y1) + .5, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); g.setLineDash([]); }
    // a region being drawn
    const DN = this.drag; if (DN && DN.type === 'newreg' && !mini) { const b0 = Math.min(DN.b0, DN.b), b1 = Math.max(DN.b0, DN.b) + 1, x0 = this.tx(this.barAt(b0)), x1 = this.tx(this.barAt(b1)), y = this.ry(DN.r), col = ROWC[CS.CHX.indexOf(R[DN.r]) % ROWC.length]; g.fillStyle = rgba(col, .3); rr(g, x0 + 1, y + 1, x1 - x0 - 2, this.trkH(DN.r) - 2, 3); g.fill(); g.strokeStyle = col; g.setLineDash([4, 3]); rr(g, x0 + 1.5, y + 1.5, x1 - x0 - 3, this.trkH(DN.r) - 3, 3); g.stroke(); g.setLineDash([]); }
    // a region edge being dragged: the region's new size, and the tag
    if (DN && DN.type === 'edge' && !mini && R[DN.r]) {
      const [a2, e2] = this.edgeSpan(DN), x0 = this.tx(this.barAt(a2)), x1 = this.tx(this.barAt(e2)), y = this.ry(DN.r), col = ROWC[CS.CHX.indexOf(R[DN.r]) % ROWC.length];
      g.fillStyle = rgba(col, .22); rr(g, x0 + 1, y + 1, x1 - x0 - 2, this.trkH(DN.r) - 2, 3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.setLineDash([5, 3]); rr(g, x0 + 1.5, y + 1.5, x1 - x0 - 3, this.trkH(DN.r) - 3, 3); g.stroke(); g.setLineDash([]);
      const xe = DN.side === 'a' ? x0 : x1; g.fillStyle = '#fff'; g.fillRect(Math.round(xe) - 1, y, 2, this.trkH(DN.r)); g.lineWidth = 1;
      this.edgeTag(DN, a2, e2, this.cv, xe, y + this.trkH(DN.r));
    } else if (!this.drag && !mini && this.hedge) { const q = this.hedge; g.fillStyle = '#fff'; g.fillRect(Math.round(q.x) - 1, this.ry(q.r) + 1, 2, this.trkH(q.r) - 2); }
    // the selection, and where a drag would put it
    const B = this.block();
    if (B && !mini) {
      const x0 = this.tx(B.a), x1 = this.tx(B.e), y0 = this.ry(B.r0), y1 = this.ry(B.r1 + 1);
      g.fillStyle = 'rgba(94,224,192,.08)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = '#5ee0c0'; g.lineWidth = 1.5; g.strokeRect(Math.round(x0) + .75, Math.round(y0) + .75, x1 - x0 - 1.5, y1 - y0 - 1.5); g.lineWidth = 1;
      const D = this.drag;
      if (D && D.type === 'move' && D.moved && (D.dr || D.db)) {
        const a = this.barAt(B.b0 + D.db), e = this.barAt(B.b1 + D.db), q0 = this.ry(B.r0 + D.dr), q1 = this.ry(B.r1 + 1 + D.dr);
        g.fillStyle = D.copy ? 'rgba(255,209,102,.12)' : 'rgba(94,224,192,.10)'; g.fillRect(this.tx(a), q0, this.tx(e) - this.tx(a), q1 - q0);
        g.strokeStyle = D.copy ? '#ffd166' : '#5ee0c0'; g.setLineDash([5, 4]); g.strokeRect(Math.round(this.tx(a)) + .5, Math.round(q0) + .5, this.tx(e) - this.tx(a) - 1, q1 - q0 - 1); g.setLineDash([]);
      }
    }
    // the loop playback's range (while it is on), the loop point and the play position
    { const C = A.cycF(); if (C && !mini) { const xa = this.tx(C[0]), xb = this.tx(C[1]); g.fillStyle = 'rgba(255,205,80,.04)'; g.fillRect(xa, top, xb - xa, H - top); g.fillStyle = 'rgba(255,205,80,.42)'; g.fillRect(Math.round(xa), top, 1, H - top); g.fillRect(Math.round(xb) - 1, top, 1, H - top); } }
    if (song.loop >= 0) { const x = this.tx(song.loop); g.fillStyle = 'rgba(94,224,192,.45)'; g.fillRect(Math.round(x), top, 1.5, H - top); }
    this.placePh();   // (the play line: an element over the canvas, roll.js PlayLine)
    g.restore();
    if (!mini) { this.drawSecs(g, W, SS, xe); this.drawFlags(g, W); this.drawTempo(g, W); }
    if (DN && DN.type === 'cyc' && !mini) { const C = A.cycF(true); if (C) A.cycTag(this.cv, Math.max(HEAD, Math.min(W, this.tx(C[DN.k === 'a' ? 0 : 1]))), RULER - 4); }
    // the ruler: bar numbers (counted from 1), the end and the loop marks
    if (!mini) {
      g.fillStyle = '#0d1117'; g.fillRect(HEAD, 0, W - HEAD, RULER); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(HEAD, RULER - 1, W - HEAD, 1);
      A.cycBand(g, t => this.tx(t), HEAD, W, 0, RULER);
      g.font = '600 12px Outfit, system-ui'; g.textBaseline = 'middle';
      const step = [1, 2, 4, 8, 16, 32, 64, 128].find(k => pxBar * k >= 26) || 256;
      g.save(); g.beginPath(); g.rect(HEAD, 0, W - HEAD, RULER); g.clip();
      for (let b = Math.floor(bA / step) * step; b <= bB; b += step) {
        const x = this.tx(this.barAt(b)); g.fillStyle = b < nb ? '#8d99aa' : '#4b5563'; g.fillRect(Math.round(x), RULER - 6, 1, 5); g.fillText(String(b + 1), x + 3, RULER / 2 - 1);
      }
      g.fillStyle = '#ff8f80'; const xe2 = this.tx(song.len); g.fillRect(Math.round(xe2) - 1, 0, 2, RULER);
      if (song.loop >= 0) { const xl = this.tx(song.loop); g.fillStyle = '#5ee0c0'; g.beginPath(); g.moveTo(xl, 2); g.lineTo(xl + 7, 2); g.lineTo(xl, 10); g.closePath(); g.fill(); }
      g.restore();
    }
    // the names
    g.fillStyle = '#0a0d12'; g.fillRect(0, 0, HEAD, H); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(HEAD - 1, 0, 1, H);
    if (mini) { g.fillStyle = '#6f7b8c'; g.font = '600 12px Outfit, system-ui'; g.textBaseline = 'middle'; g.fillText(A.fmtTime(song.len), 6, H / 2); return; }
    if (!strip) this.pickerUI();
    g.fillStyle = '#0b0f14'; g.fillRect(0, RULER + SECT, HEAD - 1, this.tH); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, RULER + SECT + this.tH - 1, HEAD - 1, 1);
    g.fillStyle = '#c9a54a'; g.font = '700 11px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle'; g.fillText(T('tempoTL'), 8, RULER + SECT + this.tH / 2 + .5);
    // (the rows' names: the track list over this column, #tracks)
    if (this.over() > 0) { const av = H - top, k = av / (av + this.over()); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(W - 3, top + this.sy * k, 2, av * k); }
  }
  /* ---------- the track list as the rows' headers ---------- */
  // the list's column: under the rulers, its width, scrolled with the rows
  headPlace(top) {
    const L = document.getElementById('tracks'), box = L && L.parentElement; if (!box) return;
    if (box.scrollTop) box.scrollTop = 0;   // (a focused button in the list can scroll its box: the rows place it themselves)
    const m = this.mini, k = [m, top, Math.round(this.sy * 100)].join();
    if (this.hpK === k) return; this.hpK = k;
    box.hidden = m; if (m) return;
    box.style.top = top + 'px'; L.style.transform = 'translateY(' + (-this.sy) + 'px)';
  }
  // the column's width (its right edge dragged), kept between visits
  static headW() { let w = 200; try { const v = +localStorage.getItem('chipstudio-trkw'); if (v >= HMIN && v <= HMAX) w = v; } catch (e) {} return w; }
  setHead(w, keep) {
    w = Math.round(Math.max(HMIN, Math.min(HMAX, w))); this.hw = w; HEAD = this.mini ? 80 : w; document.documentElement.style.setProperty('--trk', w + 'px');
    if (keep) try { localStorage.setItem('chipstudio-trkw', w); } catch (e) {}
    this.hpK = null; this.clamp(); this.draw();
  }
  headBind() {
    const box = this.cv.parentElement, sp = box.querySelector('.arrhs'), L = document.getElementById('tracks');
    if (sp) sp.addEventListener('pointerdown', e => {
      if (e.button !== 0) return; e.preventDefault(); sp.setPointerCapture(e.pointerId); sp.classList.add('on'); document.body.classList.add('resizing-v');
      const x0 = e.clientX, w0 = HEAD, mv = ev => this.setHead(w0 + ev.clientX - x0);
      const up = () => { sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); sp.removeEventListener('pointercancel', up); sp.classList.remove('on'); document.body.classList.remove('resizing-v'); this.setHead(HEAD, true); };
      sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up); sp.addEventListener('pointercancel', up);
    });
    if (sp) sp.addEventListener('dblclick', () => { try { localStorage.removeItem('chipstudio-trkw'); } catch (e) {} this.setHead(200); });
    // [12-17 こあ「各トラックは幅を自由に変えられるように」] a row header's foot dragged up or down: that row's height (its
    // factor on the shared height); a double-click there: back to the shared height
    if (L) {
      const foot = e => { const t = e.target.closest && (e.target.closest('.alane:not(.a0)') || e.target.closest('.trk[data-ch]')); if (!t || this.mini) return null; const r = t.getBoundingClientRect(); return e.clientY >= r.bottom - 5 && e.clientY <= r.bottom + 1 ? t : null; };
      L.addEventListener('pointermove', e => { if (this.rdrag) return; L.classList.toggle('rsz', !!foot(e)); });
      L.addEventListener('pointerleave', () => { if (!this.rdrag) L.classList.remove('rsz'); });
      L.addEventListener('pointerdown', e => {
        const t = e.button === 0 ? foot(e) : null; if (!t) return; e.preventDefault(); e.stopPropagation();
        const id = t.dataset.ch, r = this.rows().findIndex(c => c.id === id); if (r < 0) return; const lk = t.classList.contains('alane') ? t.dataset.k : null;
        const y0 = e.clientY, h0 = lk ? this.laneH(id, lk) : this.trkH(r), base = this.rh(); this.rdrag = true; L.setPointerCapture(e.pointerId); document.body.classList.add('resizing-h');
        const mv = ev => { const hh = Math.max(RMIN, Math.min(RMAX, h0 + ev.clientY - y0)); if (lk) this.setLaneH(id, lk, hh); else if (this.isBig(id)) this.setBigF(hh / base); else this.setFk(id, hh / base, true); };
        const up = () => { L.removeEventListener('pointermove', mv); L.removeEventListener('pointerup', up); L.removeEventListener('pointercancel', up); this.rdrag = false; this.rjust = true; setTimeout(() => { this.rjust = false; }, 0); L.classList.remove('rsz'); document.body.classList.remove('resizing-h'); };
        L.addEventListener('pointermove', mv); L.addEventListener('pointerup', up); L.addEventListener('pointercancel', up);
      }, true);
      L.addEventListener('click', e => { if (this.rjust || L.classList.contains('rsz')) e.stopPropagation(); }, true);
      L.addEventListener('dblclick', e => { const t = foot(e); if (!t) return; e.stopPropagation(); if (t.classList.contains('alane')) { this.setLaneH(t.dataset.ch, t.dataset.k, null); return; } if (this.isBig(t.dataset.ch)) { this.setBigF(BIGF); return; } delete this.fk[t.dataset.ch]; this.setFk(t.dataset.ch, 1); }, true);
    }
    // the wheel over the list scrolls the rows (Ctrl / ⌘: their height, as the zoom does)
    if (L) L.parentElement.addEventListener('wheel', e => {
      if (e.target.closest('select')) return; e.preventDefault();
      if (e.ctrlKey || e.metaKey) { this.setRh(Math.max(RMIN, Math.min(96, this.rh() * Math.exp(-e.deltaY * 0.004)))); return; }
      this.sy += e.deltaY * 0.5; this.clamp(); this.app.roll.dirty = true;
    }, { passive: false });
  }
  /* a click on a row's header: the channel picked and its whole row (Shift: the rows between added); the right button
     also opens the regions' menu */
  headDown(id, e) {
    if (CS.isBusId(id)) return;
    const A = this.app, r = this.rows().findIndex(c => c.id === id); if (r < 0) { A.pickChannel(id); return; }
    A.pickChannel(id);
    if (e.shiftKey && this.sel) this.setSel(Object.assign({}, this.sel, { r0: Math.min(this.sel.r0, r), r1: Math.max(this.sel.r1, r) }));
    else this.setSel({ r0: r, r1: r, b0: 0, b1: this.nBars(), ar: r, ab: 0 });
    this.cv.focus({ preventScroll: true });
    if (e.button === 2) this.menu(e.clientX, e.clientY);
  }
  // the section strip: a block for each section, its name; the place a dragged one would go
  drawSecs(g, W, SS, xe) {
    const y = RULER, h = SECT - 2, D = this.drag;
    if (D && D.type === 'secEdge') SS = SS.map(q => q.k === D.k ? Object.assign({}, q, { at: D.to }) : q.k === D.k - 1 ? Object.assign({}, q, { end: D.to }) : q);
    g.save(); g.beginPath(); g.rect(HEAD, y, W - HEAD, SECT); g.clip();
    g.fillStyle = '#0d1117'; g.fillRect(HEAD, y, W - HEAD, SECT);
    g.font = '700 12.5px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle';
    for (const q of SS) {
      const x0 = this.tx(this.barAt(q.at)), x1 = this.tx(this.barAt(q.end)); if (x1 < HEAD || x0 > W) continue;
      const col = SECC[q.color % SECC.length], drag = D && D.type === 'sec' && D.k === q.k && D.moved;
      g.globalAlpha = drag && !D.copy ? .45 : 1; g.fillStyle = col; rr(g, x0 + 1, y + 1, Math.max(2, x1 - x0 - 2), h, 3); g.fill();
      if (this.hsec === q.k) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; rr(g, x0 + 1.75, y + 1.75, Math.max(2, x1 - x0 - 3.5), h - 1.5, 3); g.stroke(); g.lineWidth = 1; }
      g.globalAlpha = 1;
      if (x1 - x0 > 14) { g.fillStyle = '#fff'; const t = fitText(g, q.name || '—', x1 - x0 - 8), tw = g.measureText(t).width; g.fillText(t, Math.max(x0 + 4, Math.min((x0 + x1) / 2, x1 - 4 - tw / 2) - tw / 2 + 0), y + h / 2 + 1.5); }
    }
    if (!SS.length) { g.fillStyle = '#5b6676'; g.font = '600 12px Outfit, "Zen Kaku Gothic New", system-ui'; g.fillText(T('secHint'), HEAD + 8, y + h / 2 + 1); }
    if (D && D.type === 'sec' && D.moved && D.to != null) {
      const x = Math.round(this.tx(this.barAt(D.to))); g.fillStyle = D.copy ? '#ffd166' : '#5ee0c0'; g.fillRect(x - 1, y, 3, SECT);
      g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 6, y); g.lineTo(x + .5, y + 6); g.closePath(); g.fill();
    }
    g.restore();
    if (D && D.type === 'sec' && D.moved && D.to != null) { const x = Math.round(this.tx(this.barAt(D.to))); g.fillStyle = D.copy ? 'rgba(255,209,102,.8)' : 'rgba(94,224,192,.8)'; g.fillRect(x - 1, y + SECT, 2, this.cv._h - y - SECT); }
  }
  /* ---------- the marker timeline's flags: the loop point and the end ---------- */
  // [{ k: 'loop' | 'end', t, x }] where they are drawn (the loop only when the song loops)
  flags() {
    const s = this.app.song(), F = [{ k: 'end', t: s.len, x: this.tx(s.len) }];
    if (s.loop >= 0) F.unshift({ k: 'loop', t: s.loop, x: this.tx(s.loop) });
    return F;
  }
  // the flag under (x, y) in the marker strip (or the loop's mark on the ruler)
  flagAt(x, y) {
    if (this.mini || x < HEAD) return null;
    const inStrip = y >= RULER && y < RULER + SECT, onRuler = y < RULER && y < 12;
    if (!inStrip && !onRuler) return null;
    let best = null, bd = 1e9;
    for (const f of this.flags()) {
      if (onRuler && f.k !== 'loop') continue;
      const w = this.flagW(f), a = f.k === 'end' ? f.x - w - 2 : f.x - 3, b = f.k === 'end' ? f.x + 3 : f.x + w + 2;
      const inTab = x >= a && x <= b && (onRuler || y < RULER + 13), near = Math.abs(x - f.x) <= 4;
      if (!inTab && !near) continue; const d = Math.abs(x - f.x); if (d < bd) { bd = d; best = f; }
    }
    return best;
  }
  flagW(f) { const g = this.g; g.font = '700 10px Outfit, system-ui'; return g.measureText(f.k === 'loop' ? 'LOOP' : 'END').width + 13; }
  drawFlags(g, W) {
    const y = RULER, D = this.drag;
    g.save(); g.beginPath(); g.rect(HEAD, y, W - HEAD, SECT); g.clip();
    for (const f of this.flags()) {
      const x = Math.round(f.x), col = f.k === 'loop' ? '#5ee0c0' : '#ff8f80', w = this.flagW(f), hot = (this.hflag === f.k) || (D && D.type === 'flag' && D.k === f.k);
      if (x < HEAD - w || x > W + w) continue;
      g.fillStyle = col; g.fillRect(x - (f.k === 'end' ? 1 : 0), y, 2, SECT);
      const tx0 = f.k === 'end' ? x - w : x; g.fillStyle = hot ? '#fff' : col; rr(g, tx0, y + 1, w, 12, f.k === 'end' ? [3, 0, 0, 3] : [0, 3, 3, 0]); g.fill(); g.strokeStyle = 'rgba(10,13,18,.85)'; rr(g, tx0 - .5, y + .5, w + 1, 13, f.k === 'end' ? [3, 0, 0, 3] : [0, 3, 3, 0]); g.stroke();
      g.fillStyle = '#10141a'; g.font = '700 10px Outfit, system-ui'; g.textBaseline = 'middle';
      if (f.k === 'loop') { g.beginPath(); g.arc(tx0 + 6, y + 7, 2.6, Math.PI * 0.25, Math.PI * 1.9); g.strokeStyle = '#10141a'; g.lineWidth = 1.3; g.stroke(); g.lineWidth = 1; g.fillText('LOOP', tx0 + 11, y + 7.5); }
      else { g.fillRect(tx0 + 4, y + 4, 4, 6); g.fillText('END', tx0 + 10, y + 7.5); }
    }
    g.restore();
    // the flag being dragged: where it is (bar.beat)
    if (D && D.type === 'flag') { const f = this.flags().find(q => q.k === D.k), A = this.app; if (f) A.tag({ title: T(f.k === 'loop' ? 'dtLoop' : 'dtEnd'), color: f.k === 'loop' ? '#5ee0c0' : '#ff8f80', rows: [[T('dtPos'), A.fmtPos(f.t)], [T('dtTime'), A.fmtTime(f.t)]], cv: this.cv, x: f.x, y: y + SECT }); }
  }
  // a flag dragged: to the nearest bar (Alt: beat); the loop stays before the end, the end a bar at least
  flagTo(D, x, alt) {
    const A = this.app, s = A.song(), tm = A.tm(), q = alt ? 4 : s.bar, st = Math.max(0, Math.round(tm.step(Math.max(0, this.xt(x))) / q) * q);
    if (D.k === 'loop') { const t = tm.at(st); s.loop = Math.max(0, Math.min(t, tm.at(Math.ceil(tm.step(s.len) / q - 1e-9) * q - q), s.len - 1)); }
    else { const lo = Math.max(q, s.loop >= 0 ? Math.floor(tm.step(s.loop) / q + 1e-9) * q + q : q); s.len = Math.max(tm.at(lo), tm.at(Math.max(st, lo))); }
    A.touched(); A.roll.dirty = true; A.posUI();
  }
  /* ---------- the tempo timeline ---------- */
  // the strip's lower edge (±3 px, the whole width): dragged up or down for its height
  tEdge(x, y) { if (this.mini) return false; const yb = RULER + SECT + this.tH; return Math.abs(y - yb) <= 3 && x >= 0; }
  setTH(v) { const n = Math.round(Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, v))); if (n === this.tH) return; this.tH = n; this.clamp(); this.app.roll.dirty = true; }
  // the tempo's steps: { k (0: the song's own, then song.tempo's), at (16th), t (frame), bpm, groove }
  tSegs() {
    const A = this.app, s = A.song(), tm = A.tm();
    return CS.tempoSegs(s).map((c, k) => { const f = c.groove ? c.groove.reduce((a, b) => a + b, 0) / c.groove.length : c.t16; return { k, at: c.at, t: tm.at(c.at), bpm: CS.FPS * 60 / (4 * f), groove: c.groove, t16: c.t16 }; });
  }
  tY(bpm, L) {
    const y0 = RULER + SECT + 6, y1 = RULER + SECT + this.tH - 6; let lo = Infinity, hi = -Infinity; for (const c of L) { lo = Math.min(lo, c.bpm); hi = Math.max(hi, c.bpm); }
    if (hi - lo < 1e-6) return (y0 + y1) / 2; const a = Math.log(lo), b = Math.log(hi); return y1 - (Math.log(bpm) - a) / (b - a) * (y1 - y0);
  }
  // what is under (x, y) in the tempo strip: a change's handle (not the song's own start) or a step
  tempoAt(x, y) {
    if (this.mini || x < HEAD || y < RULER + SECT || y >= RULER + SECT + this.tH) return null;
    const L = this.tSegs(); let h = null, bd = 6;
    for (const c of L) { if (!c.k) continue; const d = Math.abs(this.tx(c.t) - x); if (d <= bd) { bd = d; h = c; } }
    if (h) return { kind: 'at', c: h, L };
    const t = this.xt(x); let c = L[0]; for (const q of L) if (q.t <= t) c = q;
    return { kind: 'val', c, L };
  }
  drawTempo(g, W) {
    const A = this.app, s = A.song(), y = RULER + SECT, L = this.tSegs(), D = this.drag, xe = this.tx(s.len);
    g.save(); g.beginPath(); g.rect(HEAD, y, W - HEAD, this.tH); g.clip();
    g.fillStyle = '#0b0f14'; g.fillRect(HEAD, y, W - HEAD, this.tH); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(HEAD, y + this.tH - 1, W - HEAD, 1); g.fillRect(HEAD, y, W - HEAD, 1);
    if (xe < W) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(Math.max(HEAD, xe), y, W - Math.max(HEAD, xe), this.tH); }
    const AC = '#f2c14e', hk = this.htempo, act = D && D.type === 'tempo' ? D.k : null;
    // the area under the line, then the line
    const xs = L.map(c => this.tx(c.t)), ys = L.map(c => this.tY(c.bpm, L));
    g.beginPath(); g.moveTo(HEAD, y + this.tH); L.forEach((c, i) => { const x0 = Math.max(HEAD, xs[i]), x1 = i + 1 < L.length ? xs[i + 1] : W; g.lineTo(x0, ys[i]); g.lineTo(x1, ys[i]); }); g.lineTo(W, y + this.tH); g.closePath(); g.fillStyle = 'rgba(242,193,78,.10)'; g.fill();
    g.strokeStyle = AC; g.lineWidth = 1.5; g.beginPath();
    L.forEach((c, i) => { const x0 = Math.max(HEAD - 2, xs[i]), x1 = i + 1 < L.length ? xs[i + 1] : W; if (i) g.lineTo(x0, ys[i]); else g.moveTo(x0, ys[i]); g.lineTo(x1, ys[i]); }); g.stroke(); g.lineWidth = 1;
    // a label on each step that has room, a handle on each change
    g.font = '600 11px "JetBrains Mono", monospace'; g.textBaseline = 'middle';
    L.forEach((c, i) => {
      const x0 = Math.max(HEAD, xs[i]), x1 = i + 1 < L.length ? xs[i + 1] : W, on = hk === c.k || act === c.k;
      const txt = (c.groove ? '≈' : '') + (c.bpm >= 100 ? c.bpm.toFixed(1) : c.bpm.toFixed(2)), tw = g.measureText(txt).width;
      if (x1 - x0 > tw + 12 || on) { const ly = Math.max(y + 8, Math.min(y + this.tH - 8, ys[i] + (ys[i] > y + this.tH / 2 ? -7 : 7))); g.fillStyle = 'rgba(11,15,20,.8)'; g.fillRect(x0 + 5, ly - 6, tw + 4, 12); g.fillStyle = on ? '#fff' : '#e9d9a8'; g.fillText(txt, x0 + 7, ly + .5); }
      if (act === c.k && D.moved) A.tag({ title: T('dtTempo'), color: AC, rows: [[T('dtPos'), A.fmtPos(c.t)], ['BPM', (c.groove ? '≈' : '') + c.bpm.toFixed(c.bpm >= 100 ? 1 : 2)], [T('dtFrames'), (c.groove ? c.groove.join(' ') : c.t16) + ' F/16']], cv: this.cv, x: Math.max(HEAD, xs[i]), y: y + this.tH });
      if (c.k) { const x = Math.round(xs[i]); g.fillStyle = on ? '#fff' : AC; g.beginPath(); g.moveTo(x, ys[i] - 4.5); g.lineTo(x + 4.5, ys[i]); g.lineTo(x, ys[i] + 4.5); g.lineTo(x - 4.5, ys[i]); g.closePath(); g.fill(); }
    });
    g.restore();
  }
  /* ---------- input ---------- */
  bind() {
    const cv = this.cv;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    // a right press on the rows opens the ring of tools; its middle is the region menu
    if (this.app.ring) this.app.ring.attach(cv, e => this.ringHere(e), e => this.ctxMenu(e));
    cv.addEventListener('contextrestored', () => { this.app.roll.dirty = true; });
    cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e));
    cv.addEventListener('pointerup', e => this.up(e)); cv.addEventListener('pointerleave', () => this.setHedge(null)); cv.addEventListener('pointercancel', e => this.up(e));
    cv.addEventListener('dblclick', e => this.dbl(e));
    cv.addEventListener('wheel', e => {
      e.preventDefault(); const x = e.offsetX;
      if (e.ctrlKey || e.metaKey) { const t = this.xt(Math.max(HEAD, x)); this.fit = false; this.zx = this.zx * Math.exp(-e.deltaY * 0.0022); this.clamp(); this.sx = t - (Math.max(HEAD, x) - HEAD) / this.zx; }
      else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || this.over() <= 0) { if (this.fit) return; this.sx += (e.deltaX || e.deltaY) / this.zx; }
      else this.sy += e.deltaY * 0.5;
      this.clamp(); this.app.roll.dirty = true;
    }, { passive: false });
  }
  // the editor below brought to frame t (the roll: t near the left; the tracker: its row in the middle)
  go(t, centre) {
    const A = this.app, R = A.roll;
    if (A.S.view === 'tracker' && A.trk) { A.trk.scrollToT(Math.max(0, t)); return; }
    const vis = (R.cv._w - 72) / R.zx; R.sx = centre ? t - vis / 2 : t - Math.min(vis * 0.04, R.zx > 0 ? 12 / R.zx : 0); R.clampScroll(); R.dirty = true;
  }
  down(e) {
    const x = e.offsetX, y = e.offsetY, A = this.app; A.ensureAudio(); this.cv.focus({ preventScroll: true });
    this.cv.setPointerCapture(e.pointerId);
    if (this.mini) { this.drag = { type: 'nav' }; this.go(this.xt(x), true); return; }
    if (e.button === 0 && this.tEdge(x, y)) { this.drag = { type: 'tempoH', y0: y, h0: this.tH }; return; }
    const FL = e.button === 0 ? this.flagAt(x, y) : null;
    if (FL) { A.begin(); this.drag = { type: 'flag', k: FL.k }; this.hflag = FL.k; this.cv.style.cursor = 'ew-resize'; A.roll.dirty = true; return; }
    if (y >= RULER + SECT && y < RULER + SECT + this.tH) {
      const TP = this.tempoAt(x, y); if (!TP || e.button !== 0) return;
      const s = A.song(), c = TP.c; A.begin();
      this.drag = { type: 'tempo', kind: TP.kind, k: c.k, x0: x, y0: y, moved: false, put: A.retimeKeep(), at0: c.at, t160: Math.max(1, Math.min(30, c.groove ? c.groove.reduce((a, b) => a + b, 0) / c.groove.length : c.t16)), g0: c.groove ? c.groove.slice() : null, tempo0: CS.clone(s.tempo || []), base0: { t16: s.t16, groove: s.groove ? s.groove.slice() : null } };
      this.htempo = c.k; A.roll.dirty = true; return;
    }
    if (y < RULER && x >= HEAD) {
      if (e.button !== 0) return; const k = A.cycHit(x, t => this.tx(t));
      if (k) { this.drag = { type: 'cyc', k }; return; }
      this.drag = { type: 'seek', x0: x }; A.seek(Math.max(0, A.snapT(this.xt(x), true))); return;
    }
    if (y < RULER + SECT) {
      // [12-17 こあ「上のマーカー部分を編集できるように（左右ドラッグ）」] a section's start dragged left or right: only the
      // mark moves (the notes stay), between the one before and its own end
      const SE = e.button === 0 && x >= HEAD ? this.secEdge(x, y) : null;
      if (SE) { this.hsec = SE.k; this.drag = { type: 'secEdge', k: SE.k, to: SE.at, at0: SE.at }; this.cv.style.cursor = 'ew-resize'; A.roll.dirty = true; return; }
      if (x < HEAD) { if (e.button === 2) this.secMenu(null, this.barOf(this.xt(HEAD)), e.clientX, e.clientY); return; }
      const q = this.secOf(x), b = this.barOf(this.xt(x));
      if (e.button === 2) { this.hsec = q ? q.k : null; this.secMenu(q, b, e.clientX, e.clientY); A.roll.dirty = true; return; }
      if (e.button !== 0 || !q) return;
      this.hsec = q.k; this.drag = { type: 'sec', k: q.k, x0: x, moved: false, to: null, copy: e.ctrlKey || e.metaKey || e.altKey }; A.roll.dirty = true; return;
    }
    if (this.hsec != null) { this.hsec = null; A.roll.dirty = true; }   // (a section picked: let go)
    const R = this.rows(), { r, b } = this.cell(x, y);
    if (x < HEAD) {   // a name: the channel, and its whole row picked
      if (e.button !== 0 && e.button !== 2) return;
      if (R[r] && R[r].bus) return;
      A.pickChannel(R[r].id);
      if (e.shiftKey && this.sel) this.setSel(Object.assign({}, this.sel, { r0: Math.min(this.sel.r0, r), r1: Math.max(this.sel.r1, r) }));
      else this.setSel({ r0: r, r1: r, b0: 0, b1: this.nBars(), ar: r, ab: 0 });
      if (e.button === 2) this.menu(e.clientX, e.clientY);
      return;
    }
    // automation on the tracks: the pen, eraser and curve work the line; the select tool takes a point or a segment
    // near the pointer (elsewhere it works the regions as usual); a point is dragged with any tool
    // (a lane under a track: every press works its line, never the regions)
    const AT = this.autoAt(x, y);
    if (AT) {
      const tool = A.S.toolL; if (R[r] && R[r].id !== A.S.ch) A.pickChannel(R[r].id); this.akAct[AT.V.id] = AT.V.k;
      if (e.button === 2) { this.menu(e.clientX, e.clientY); return; }
      if (e.button === 0 || (window.StudioKeys.ctrlClick(e) && this.ae.hit(AT.V, x, y))) { if (['draw', 'erase', 'curve', 'select'].includes(tool) || this.ae.hit(AT.V, x, y)) { this.ae.down(AT.V, e, tool, x, y); this.drag = { type: 'auto' }; } }
      A.roll.dirty = true; return;
    }
    if (R[r] && R[r].bus) { if (this.ae.sel.size) { this.ae.sel.clear(); A.roll.dirty = true; } return; }   // (a bus row: its line only, no regions)
    if (e.button === 0 && this.ae.sel.size) { this.ae.sel.clear(); A.roll.dirty = true; }   // (the regions worked: the picked points let go, so a copy takes the regions)
    // each mouse button has its tool (as in the roll): the pen draws a new region on an empty place, the eraser takes
    // a region away (with its notes); a press on a region picks it whole and drags it
    // (the right button opens the ring of tools, toolring.js; its middle is this place's menu, ctxMenu)
    const tool = e.button === 0 ? A.S.toolL : null, Rg = this.regionAt(r, b), inS = this.inSel(r, b);
    // a region's left or right edge (select tool or pen): drag to lengthen or shorten it
    const RE = (tool === 'select' || tool === 'draw') && !e.shiftKey ? this.regEdge(x, y) : null;
    if (RE) { this.setSel({ r0: RE.r, r1: RE.r, b0: RE.Rg.a, b1: RE.Rg.e, ar: RE.r, ab: RE.Rg.a }); A.pickChannel(R[RE.r].id); this.drag = Object.assign({ type: 'edge', to: RE.side === 'a' ? RE.Rg.a : RE.Rg.e, moved: false }, RE); this.cv.style.cursor = 'ew-resize'; A.roll.dirty = true; return; }
    if (tool === 'zoom') { this.drag = { type: 'zoom', x0: x, y0: y, x1: x, y1: y, out: e.altKey }; return; }
    if (tool === 'scissors') { const c = this.barNear(x); if (Rg && c > Rg.a && c < Rg.e && R[r]) A.regSplit(R[r].id, Rg, c); return; }
    if (tool === 'glue') { if (Rg && R[r]) A.regGlue(R[r].id, Rg); return; }
    if (tool === 'draw' && !Rg && !inS && R[r]) { this.drag = { type: 'newreg', r, b0: b, b: b }; A.roll.dirty = true; return; }
    if (tool === 'erase' && e.button === 0) { if (Rg) A.regErase(R[r].id, Rg.a, Rg.e); return; }
    if (e.button === 2) { if (!inS) this.setSel(Rg ? { r0: r, r1: r, b0: Rg.a, b1: Rg.e, ar: r, ab: Rg.a } : { r0: r, r1: r, b0: b, b1: b + 1, ar: r, ab: b }); this.menu(e.clientX, e.clientY); return; }
    if (e.button !== 0) return;
    if (Rg && !inS && !e.shiftKey) { this.setSel({ r0: r, r1: r, b0: Rg.a, b1: Rg.e, ar: r, ab: Rg.a }); A.pickChannel(R[r].id); this.drag = { type: 'move', r, b, dr: 0, db: 0, moved: false, copy: e.ctrlKey || e.metaKey || e.altKey, keep: true }; return; }
    if (this.inSel(r, b) && !e.shiftKey) { this.drag = { type: 'move', r, b, dr: 0, db: 0, moved: false, copy: e.ctrlKey || e.metaKey || e.altKey }; return; }
    if (e.shiftKey && this.sel) { const q = this.sel; this.drag = { type: 'sel', ar: q.ar != null ? q.ar : q.r0, ab: q.ab != null ? q.ab : q.b0, r, b, moved: true, free: e.altKey }; this.pick(r, b); return; }
    this.drag = { type: 'sel', ar: r, ab: b, r, b, moved: false, free: e.altKey }; this.pick(r, b);
  }
  /* a drag pick: the block from the anchor to (r, b), widened to take in whole every region it touches (Alt held:
     the bars as they are, for a part of a region or empty bars) */
  pick(r, b) {
    const D = this.drag, q = { r0: Math.min(D.ar, r), r1: Math.max(D.ar, r), b0: Math.min(D.ab, b), b1: Math.max(D.ab, b) + 1, ar: D.ar, ab: D.ab };
    this.setSel(D.free ? q : this.snapSel(q));
  }
  // a block widened (to the left and right) until no region on its rows is cut by its ends
  snapSel(q) {
    const R = this.rows(), song = this.app.song(), cuts = new Set(this.secs().map(o => o.at)), L = [];
    for (let k = q.r0; k <= q.r1; k++) if (R[k]) L.push(...this.regions(song, R[k].id, Math.max(this.nBars(), q.b1) + 1, cuts).list);
    let a = q.b0, e = q.b1, grew = true;
    while (grew) { grew = false; for (const Rg of L) if (Rg.a < e && Rg.e > a && (Rg.a < a || Rg.e > e)) { a = Math.min(a, Rg.a); e = Math.max(e, Rg.e); grew = true; } }
    return Object.assign({}, q, { b0: a, b1: e });
  }
  move(e) {
    const D = this.drag, x = e.offsetX, y = e.offsetY;
    if (D && D.type === 'tempoH') { this.setTH(D.h0 + y - D.y0); return; }
    if (!D && this.hedge && (x < HEAD || y < this.top() || this.mini)) this.setHedge(null);
    if (!D && this.tEdge(x, y)) { if (this.hflag || this.htempo != null) { this.hflag = null; this.htempo = null; this.app.roll.dirty = true; } this.cv.style.cursor = 'row-resize'; return; }
    if (!D && !this.mini && y < this.top()) {
      const f = this.flagAt(x, y), TP = !f && this.tempoAt(x, y), hf = f ? f.k : null, ht = TP ? TP.c.k : null;
      if (hf !== this.hflag || ht !== this.htempo) { this.hflag = hf; this.htempo = ht; this.app.roll.dirty = true; }
      this.cv.style.cursor = f || (TP && TP.kind === 'at') || (y < RULER && x >= HEAD && this.app.cycHit(x, t => this.tx(t))) ? 'ew-resize' : TP ? 'ns-resize' : y < RULER && x >= HEAD ? 'pointer' : 'default'; this.hcut = null; return;
    }
    if (!D && (this.hflag || this.htempo != null)) { this.hflag = null; this.htempo = null; this.app.roll.dirty = true; }
    if (D && D.type === 'flag') { this.flagTo(D, x, e.altKey); return; }
    if (D && D.type === 'tempo') { this.tempoDrag(D, x, y, e.altKey, e.ctrlKey || e.metaKey); return; }
    if (!D && !this.mini && x >= HEAD && y >= RULER && y < RULER + SECT && !this.flagAt(x, y)) { this.cv.style.cursor = this.secEdge(x, y) ? 'ew-resize' : 'default'; return; }
    if (!D) { this.hcut = null; const tl = this.app.S.toolL, AT0 = this.autoAt(x, y);
      if (!AT0 && x >= HEAD && y >= this.top() && !this.mini && ['scissors', 'glue', 'zoom', 'velocity'].includes(tl)) {
        this.setHedge(null); if (tl === 'scissors') { const { r, b } = this.cell(x, y), Rg = this.regionAt(r, b), c = this.barNear(x); this.hcut = Rg && c > Rg.a && c < Rg.e ? { r, c } : null; }
        this.cv.style.cursor = tl === 'velocity' ? 'default' : window.StudioRing.cursor(tl); this.app.roll.dirty = true; return;
      }
      const AT = AT0; if (AT) { const o = this.ae.over(AT.V, x, y, this.app.S.toolL); const tl2 = this.app.S.toolL, onPt = !!this.ae.hover; this.cv.style.cursor = onPt || ['draw', 'erase', 'curve', 'select'].includes(tl2) ? o.cursor : 'default'; this.setHedge(null); if (o.changed) this.app.roll.dirty = true; } else { if (this.ae.hover) { this.ae.hover = null; this.app.roll.dirty = true; } const RE = (tl === 'select' || tl === 'draw') && !AT ? this.regEdge(x, y) : null; this.setHedge(RE); this.cv.style.cursor = RE ? 'ew-resize' : x >= HEAD && y >= this.top() && ['draw', 'erase'].includes(tl) ? window.StudioRing.cursor(tl) : 'default'; } return; }
    if (D.type === 'auto') { if (this.ae.move(null, e, x, y)) this.app.roll.dirty = true; return; }
    if (D.type === 'edge') { this.edgeTo(D, this.barNear(x)); this.app.roll.dirty = true; return; }
    if (D.type === 'zoom') { D.x1 = x; D.y1 = y; this.app.roll.dirty = true; return; }
    if (D.type === 'nav') { this.go(this.xt(x), true); return; }
    if (D.type === 'seek' && Math.abs(x - D.x0) > 5) { D.type = 'cyc'; D.k = 'new'; D.t0 = this.xt(D.x0); }   // a drag on the ruler: the loop range
    if (D.type === 'cyc') { this.app.cycDrag(D, this.xt(x), e.ctrlKey || e.metaKey); this.app.roll.dirty = true; return; }
    if (D.type === 'seek') return;
    if (D.type === 'secEdge') { const SS = this.secs(), q = SS[D.k], pv = SS[D.k - 1]; if (q) { D.to = Math.max(pv ? pv.at + 1 : 0, Math.min(q.end - 1, this.barNear(x))); this.app.roll.dirty = true; } return; }
    if (D.type === 'sec') { if (Math.abs(x - D.x0) > 4) D.moved = true; D.to = this.barNear(x); D.copy = e.ctrlKey || e.metaKey || e.altKey; this.app.roll.dirty = true; return; }
    const { r, b } = this.cell(x, y);
    if (D.type === 'newreg') { D.b = Math.max(0, b); this.app.roll.dirty = true; return; }
    if (D.type === 'sel') { if (r !== D.r || b !== D.b || D.free !== e.altKey) { D.moved = true; D.r = r; D.b = b; D.free = e.altKey; } this.pick(r, b); return; }
    if (D.type === 'move') {
      const q = this.block(), n = this.rows().length; if (!q) return;
      const dr = Math.max(-q.r0, Math.min(n - 1 - q.r1, r - D.r)), db = Math.max(-q.b0, b - D.b);
      if (dr !== D.dr || db !== D.db) { D.dr = dr; D.db = db; D.moved = true; }
      D.copy = e.ctrlKey || e.metaKey || e.altKey; this.app.roll.dirty = true;
    }
  }
  up(e) {
    const D = this.drag; this.drag = null; if (!D) return;
    const A = this.app, R = this.rows();
    if (D.type === 'auto') { this.ae.up(); A.roll.dirty = true; return; }
    if (D.type === 'flag') { A.commit(); A.touched(); A.refreshAll(); return; }
    if (D.type === 'cyc') { A.cycUp(); return; }
    if (D.type === 'tempoH') { try { localStorage.setItem('chipstudio-tempoh', String(this.tH)); } catch (e) {} return; }
    if (D.type === 'tempo') { A.commit(); if (D.moved) { A.touched(); A.refreshAll(); } A.roll.dirty = true; return; }
    if (D.type === 'zoom') { this.zoomTo(D); A.roll.dirty = true; return; }
    if (D.type === 'edge') { this.edgeUp(D); return; }
    if (D.type === 'secEdge') { this.cv.style.cursor = 'default'; if (D.to !== D.at0) A.secSet(D.k, { at: D.to }); A.roll.dirty = true; return; }
    if (D.type === 'sec') {
      const q = this.secs()[D.k]; if (!q) return;
      if (!D.moved) { this.setSel({ r0: 0, r1: R.length - 1, b0: q.at, b1: q.end, ar: 0, ab: q.at }); this.go(this.barAt(q.at)); }
      else if (D.to != null) A.secMove(D.k, D.to, D.copy);
      A.roll.dirty = true; return;
    }
    if (D.type === 'newreg') { const b0 = Math.min(D.b0, D.b), b1 = Math.max(D.b0, D.b) + 1; A.regAdd(R[D.r].id, b0, b1 - b0); this.setSel({ r0: D.r, r1: D.r, b0, b1, ar: D.r, ab: b0 }); A.pickChannel(R[D.r].id); this.go(this.barAt(b0)); A.roll.dirty = true; return; }
    if ((D.type === 'sel' && !D.moved) || (D.type === 'move' && !D.moved)) {
      // a click: the channel, its bar in the editor (and the block made that region, or that one cell)
      const r = D.r, b = D.b, Rg = this.regionAt(r, b);
      if (D.keep) { /* the region was picked on the press */ } else if (Rg) this.setSel({ r0: r, r1: r, b0: Rg.a, b1: Rg.e, ar: r, ab: Rg.a }); else this.setSel({ r0: r, r1: r, b0: b, b1: b + 1, ar: r, ab: b });
      if (R[r]) A.pickChannel(R[r].id); this.go(this.barAt(b));
    } else if (D.type === 'move' && (D.dr || D.db)) A.arrMove(D.dr, D.db, D.copy);
    A.roll.dirty = true;
  }
  // the edge let go: the region made that long, and picked (the roll then shows it alone)
  edgeUp(D, roll) {
    const A = this.app, R = this.rows(), [a2, e2] = this.edgeSpan(D);
    if (D.moved && R[D.r]) { A.regResize(R[D.r].id, D.Rg, a2, e2); this.setSel({ r0: D.r, r1: D.r, b0: a2, b1: e2, ar: D.r, ab: a2 }); }
    else if (!roll) this.go(this.barAt(D.Rg.a));
    A.roll.dirty = true;
  }
  // a tempo drag: a change's handle along (to the beat, Alt: the 16th), between its neighbours; a step up or down
  // (8 px a frame a 16th; a groove becomes its average first)
  tempoDrag(D, x, y, alt, ctrl) {
    const A = this.app, s = A.song();
    if (!D.moved && Math.abs(x - D.x0) < 3 && Math.abs(y - D.y0) < 3) return; D.moved = true;
    s.tempo = CS.clone(D.tempo0); if (!s.tempo.length) delete s.tempo; s.t16 = D.base0.t16; if (D.base0.groove) s.groove = D.base0.groove.slice(); else delete s.groove;
    const tm0 = CS.TM(s);
    if (D.kind === 'at') {
      const q = alt ? 1 : 4, L = CS.tempoSegs(s), ch = s.tempo.find(c => Math.round(c.at) === D.at0);
      const prev = L.filter(c => c.at < D.at0).pop(), next = L.find(c => c.at > D.at0);
      let at = Math.round(tm0.step(Math.max(0, this.xt(x))) / q) * q; at = Math.max(prev ? prev.at + 1 : 1, Math.min(next ? next.at - 1 : Infinity, at));
      if (ch) ch.at = at;
    } else {
      /* [12-17 こあ「テンポの編集：大きく変わりすぎる、調整しづらい」] half a frame a 16th a step (a groove of two, e.g. 7·6),
         Ctrl / ⌘ a quarter (a groove of four), 12px a step; a groove moved by whole frames keeps its swing */
      const fine = ctrl ? 4 : 2, n = Math.round((y - D.y0) / 12), v = Math.max(1, Math.min(30, Math.round(D.t160 * fine) / fine + n / fine));
      const shape = { t16: v, groove: null };
      if (D.g0 && Math.abs(v - D.t160 - Math.round(v - D.t160)) < 1e-9) { const dv = Math.round(v - D.t160); shape.groove = D.g0.map(f => Math.max(1, f + dv)); if (!dv) shape.groove = D.g0.slice(); }
      else if (v !== Math.floor(v)) { const lo = Math.floor(v), k = Math.round((v - lo) * fine), G = []; for (let i = 0; i < fine; i++) G.push(i < k ? lo + 1 : lo); shape.groove = fine === 4 && k === 2 ? [lo + 1, lo] : G; }
      const put = o => { if (shape.groove) { o.groove = shape.groove; delete o.t16; } else { o.t16 = shape.t16; delete o.groove; } };
      if (D.k === 0) { if (shape.groove) { s.groove = shape.groove; s.t16 = Math.round(v); } else { s.t16 = v; delete s.groove; } }
      else { const ch = s.tempo.find(c => Math.round(c.at) === D.at0); if (ch) put(ch); }
    }
    D.put(); A.touched(); A.posUI(); A.roll.dirty = true;
  }
  // a double-click on the tempo strip: on a change's handle it goes, elsewhere a change comes in at the beat (Alt: the
  // 16th) with the tempo there
  tempoDbl(x, y, alt) {
    const A = this.app, s = A.song(), TP = this.tempoAt(x, y); if (!TP) return;
    const put = A.retimeKeep(); A.begin();
    if (TP.kind === 'at') s.tempo = (s.tempo || []).filter(c => Math.round(c.at) !== TP.c.at);
    else {
      const tm = A.tm(), q = alt ? 1 : 4, at = Math.round(tm.step(Math.max(0, this.xt(x))) / q) * q; if (at <= 0 || CS.tempoSegs(s).some(c => c.at === at)) { A.commit(); return; }
      const c = TP.c; (s.tempo || (s.tempo = [])).push(c.groove ? { at, groove: c.groove.slice() } : { at, t16: c.t16 }); s.tempo.sort((a, b) => a.at - b.at);
    }
    if (s.tempo && !s.tempo.length) delete s.tempo;
    put(); A.commit(); A.touched(); A.refreshAll();
  }
  // the zoom tool: a box shows its bars (and rows) across the window; a click zooms in on the place (Alt: out)
  zoomTo(D) {
    const w = Math.abs(D.x1 - D.x0), h = Math.abs(D.y1 - D.y0), W = this.cv._w;
    if (w < 6 && h < 6) { const t = this.xt(Math.max(HEAD, D.x0)); this.fit = false; this.zx = this.zx * (D.out ? 1 / 1.6 : 1.6); this.clamp(); this.sx = t - (Math.max(HEAD, D.x0) - HEAD) / this.zx; this.clamp(); return; }
    if (w >= 6) { const ta = this.xt(Math.max(HEAD, Math.min(D.x0, D.x1))), tb = this.xt(Math.max(D.x0, D.x1)); this.fit = false; this.zx = (W - HEAD) / Math.max(1, tb - ta); this.clamp(); this.sx = ta; this.clamp(); }
    if (h >= 12) { const r0 = this.yr(Math.min(D.y0, D.y1)), r1 = this.yr(Math.max(D.y0, D.y1)), n = Math.max(1, r1 - r0 + 1), av = this.cv._h - this.top() - 1; this.setRh(Math.max(12, Math.min(96, av / n))); this.sy = r0 * this.rh(); this.clamp(); }
  }
  // the ring's middle: the menu of the block under the pointer (the region there picked first, as a right click did)
  ctxMenu(e) {
    const x = e.offsetX, y = e.offsetY, R = this.rows(), { r, b } = this.cell(x, y), Rg = this.regionAt(r, b);
    if (!this.inSel(r, b)) this.setSel(Rg ? { r0: r, r1: r, b0: Rg.a, b1: Rg.e, ar: r, ab: Rg.a } : { r0: r, r1: r, b0: b, b1: b + 1, ar: r, ab: b });
    if (R[r]) this.app.pickChannel(R[r].id); this.menu(e.clientX, e.clientY);
  }
  // where the ring opens on a right press: the rows (not the names, the ruler or the section strip)
  // [12-17 こあ「リージョン選択して右クリは直接右クリメニューが出るように」] on a picked region: its menu at once (no ring)
  ringHere(e) {
    if (this.mini || e.offsetX < HEAD || e.offsetY < this.top()) return false;
    const { r, b } = this.cell(e.offsetX, e.offsetY); return !(this.inSel(r, b) && this.regionAt(r, b));
  }
  // a double-click: the cell's notes selected in the editor (the mixer gives way to it)
  dbl(e) {
    if (this.tEdge(e.offsetX, e.offsetY)) { this.setTH(TEMPO0); try { localStorage.removeItem('chipstudio-tempoh'); } catch (er) {} return; }
    if (!this.mini && e.offsetY >= RULER + SECT && e.offsetY < RULER + SECT + this.tH && e.offsetX >= HEAD) { this.tempoDbl(e.offsetX, e.offsetY, e.altKey); return; }
    if (!this.mini && e.offsetY >= RULER && e.offsetY < RULER + SECT && e.offsetX >= HEAD) { const q = this.secOf(e.offsetX); if (q) this.rename(q.k); else this.app.secAdd(this.barOf(this.xt(e.offsetX))); return; }
    if (!this.mini && e.offsetY < RULER && e.offsetX >= HEAD && this.app.cycDbl(e.offsetX, t => this.tx(t))) return;
    if (this.mini || e.offsetX < HEAD || e.offsetY < RULER) { if (e.offsetY < RULER && !this.mini) { this.fit = true; this.app.roll.dirty = true; } return; }
    { const H0 = this.headAt(e.offsetX, e.offsetY); if (H0) { this.regRename(H0.ch, H0.Rg, H0.r); return; } }   // [12-17 こあ] a region's name strip: its name
    const AT = this.autoAt(e.offsetX, e.offsetY); if (AT) { this.ae.dbl(AT.V, e.offsetX, e.offsetY, e); this.app.roll.dirty = true; return; }
    const A = this.app, { r, b } = this.cell(e.offsetX, e.offsetY), ch = this.rows()[r]; if (!ch) return;
    if (A.S.view === 'mixer') A.setView(A.editView || 'roll');
    A.pickChannel(ch.id); const a = this.barAt(b), z = this.barAt(b + 1);
    A.S.sel = new Set(A.track().notes.filter(n => n.t >= a && n.t < z)); A.onSel(); this.go(a); A.roll.dirty = true;
  }
  menu(cx, cy) {
    const A = this.app, m = document.querySelector('#menu'); m.innerHTML = '';
    const item = (k, fn, key, off) => { const b = document.createElement('button'); b.className = 'row'; b.innerHTML = '<span>' + T(k) + '</span>' + (key ? '<kbd>' + key + '</kbd>' : ''); if (off) b.disabled = true; b.onclick = () => { m.hidden = true; fn(); this.cv.focus({ preventScroll: true }); }; m.append(b); };
    const item2 = (label, fn, key, off) => { item('', fn, key, off); m.lastChild.firstChild.textContent = label; };
    const hr = () => m.append(document.createElement('hr')), clip = !A.aclip;
    item('arrCopy', () => A.arrCopy(false), 'Ctrl+C'); item('arrCut', () => A.arrCopy(true), 'Ctrl+X');
    item('arrPaste', () => A.arrPaste(false), 'Ctrl+V', clip); item('arrPasteLink', () => A.arrPaste(true), 'Ctrl+Shift+V', clip);
    hr(); item('arrDup', () => A.arrDup(false), 'Ctrl+D'); item('arrDupLink', () => A.arrDup(true), 'Ctrl+L'); item('arrDel', () => A.arrClear(), 'Delete');
    hr(); item('arrIns', () => A.arrBars(1)); item('arrRem', () => A.arrBars(-1));
    if (this.ak) {   // the automation shown: its picked points, and the clipboard's put in where the menu opened
      const nm = A.autoName(this.ak, A.S.ch), V = this.ae.sel.size && this.ae.V, x = cx - this.cv.getBoundingClientRect().left, at = x >= HEAD ? Math.max(0, A.snapT(this.xt(x), true)) : null;
      hr(); item2(T('mAutoCopy', { k: nm }), () => A.autoCopy(this.ae, V, false), 'Ctrl+C', !V); item2(T('mAutoCut', { k: nm }), () => A.autoCopy(this.ae, V, true), 'Ctrl+X', !V);
      item2(T('mAutoPaste', { k: nm }), () => this.autoPaste(at), 'Ctrl+V', !A.autoClip);
    }
    hr(); item('regNew', () => A.regFromSel()); item('secFromSel', () => { const B = this.block(); if (B) A.secAdd(B.b0, B.b1); }); item('arrAll', () => this.selAll(), 'Ctrl+A');
    m.hidden = false; const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, cx)) + 'px'; m.style.top = Math.max(4, Math.min(innerHeight - r.height - 4, cy)) + 'px';
  }
  // a section's menu (q null: the strip where none is): its name from the usual ones or typed, colour, copy, delete
  secMenu(q, b, cx, cy) {
    const A = this.app, m = document.querySelector('#menu'); m.innerHTML = ''; m.classList.add('secm');
    const item = (txt, fn, cls) => { const e = document.createElement('button'); e.className = 'row' + (cls ? ' ' + cls : ''); e.innerHTML = '<span>' + txt + '</span>'; e.onclick = () => { m.hidden = true; m.classList.remove('secm'); this.hsec = null; fn(); this.cv.focus({ preventScroll: true }); A.roll.dirty = true; }; m.append(e); return e; };
    const hr = () => m.append(document.createElement('hr'));
    if (q) {
      const names = document.createElement('div'); names.className = 'secnames';
      for (const nm of T('secNames')) { const e = document.createElement('button'); e.textContent = nm; if (nm === q.name) e.className = 'on'; e.onclick = () => { m.hidden = true; A.secSet(q.k, { name: nm }); }; names.append(e); }
      m.append(names);
      item(T('secRename'), () => this.rename(q.k));
      const sw = document.createElement('div'); sw.className = 'secsw';
      SECC.forEach((c, i) => { const e = document.createElement('button'); e.style.background = c; if (i === q.color % SECC.length) e.className = 'on'; e.title = T('secColor'); e.onclick = () => { m.hidden = true; A.secSet(q.k, { color: i }); }; sw.append(e); });
      m.append(sw); hr();
      item(T('secDup'), () => A.secMove(q.k, q.end, true)); item(T('secSelect'), () => { this.setSel({ r0: 0, r1: this.rows().length - 1, b0: q.at, b1: q.end, ar: 0, ab: q.at }); });
      hr(); item(T('secDelMark'), () => A.secDel(q.k, false)); item(T('secDelBars'), () => A.secDel(q.k, true), 'warn');
      hr();
    } else item(T('secAdd'), () => A.secAdd(b));
    item(T('secAuto'), () => A.secAuto());
    // the loop point: here (at the bar pressed), or none
    { const s = A.song(), loopSet = v => { A.begin(); s.loop = v; A.commit(); A.touched(); A.refreshAll(); }; hr();
      if (this.barAt(b) < s.len) item(T('loopHere'), () => loopSet(this.barAt(b)));
      if (s.loop >= 0) item(T('loopOff'), () => loopSet(-1)); }
    m.hidden = false; const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - r.width - 4, cx)) + 'px'; m.style.top = Math.max(4, Math.min(innerHeight - r.height - 4, cy)) + 'px';
  }
  // the name typed on the section itself
  // the region whose name strip (its top 10px) is at (x, y): { r, ch, Rg } (echo rows: none)
  headAt(x, y) {
    if (this.mini || x < HEAD || y < this.top()) return null;
    const r = this.yr(y), ch = this.rows()[r]; if (!ch || this.trkH(r) < 22) return null;
    const y0 = this.ry(r) + 1; if (y < y0 || y > y0 + 11) return null;
    const song = this.app.song(), tr = song.tracks[ch.id]; if (tr && tr.echo && tr.echo.src) return null;
    const t = this.xt(x), b = this.barOf(t), nb = Math.max(this.nBars(), b) + 1, cuts = new Set(this.secs().map(q => q.at));
    const Rg = this.regions(song, ch.id, nb, cuts).list.find(q => b >= q.a && b < q.e); return Rg ? { r, ch, Rg } : null;
  }
  /* [12-17 こあ「リージョン名をダブルクリックすると名前を変えれるように」] a box over the region's name strip; empty: the
     track's name again (the name is the region's own: song.regions[].nm, carried as its parameters are) */
  regRename(ch, Rg, r) {
    const A = this.app, song = A.song(), box = this.cv.parentElement, old = box.querySelector('.secin'); if (old) old.remove();
    const x0 = Math.max(HEAD, this.tx(this.barAt(Rg.a))), x1 = Math.min(this.cv._w, this.tx(this.barAt(Rg.e))), cur = (Rg.R && Rg.R.nm) || '';
    const inp = document.createElement('input'); inp.className = 'secin regin'; inp.value = cur; inp.placeholder = CS.trackName(song, ch); inp.maxLength = 40; inp.spellcheck = false;
    Object.assign(inp.style, { left: x0 + 1 + 'px', top: this.ry(r) + 1 + 'px', width: Math.max(110, x1 - x0 - 2) + 'px', height: '18px' });
    let done = false; const fin = ok => {
      if (done) return; done = true; const v = inp.value.trim(); inp.remove();
      if (ok && v !== cur) { A.begin(); CS.arr.rpSet(A.song(), ch.id, Rg.a, Rg.e - Rg.a, { nm: v }); A.commit(); A.touched(); this.draw(); if (A.insp) A.insp.sync(true); }
      this.cv.focus({ preventScroll: true });
    };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); });
    inp.addEventListener('blur', () => fin(true)); inp.addEventListener('pointerdown', e => e.stopPropagation());
    box.append(inp); inp.focus(); inp.select();
  }
  rename(k) {
    const q = this.secs()[k]; if (!q) return;
    const box = this.cv.parentElement, old = box.querySelector('.secin'); if (old) old.remove();
    const x0 = Math.max(HEAD, this.tx(this.barAt(q.at))), x1 = Math.min(this.cv._w, this.tx(this.barAt(q.end)));
    const inp = document.createElement('input'); inp.className = 'secin'; inp.value = q.name || ''; inp.maxLength = 40;
    Object.assign(inp.style, { left: x0 + 1 + 'px', top: RULER + 'px', width: Math.max(90, x1 - x0 - 2) + 'px', height: SECT + 'px' });
    let done = false; const fin = ok => { if (done) return; done = true; const v = inp.value.trim(); inp.remove(); if (ok && v !== q.name) this.app.secSet(k, { name: v }); this.cv.focus({ preventScroll: true }); };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); });
    inp.addEventListener('blur', () => fin(true));
    box.append(inp); inp.focus(); inp.select();
  }
  selAll() { const n = this.rows().length; this.setSel({ r0: 0, r1: n - 1, b0: 0, b1: this.nBars(), ar: 0, ab: 0 }); }
  focused() { return document.activeElement === this.cv; }
  // the keys while the arrangement has the focus (true: taken)
  // a key press while the arrangement has the focus: the key map's action (keys.js) done on the regions
  key(e) {
    if (!this.focused()) return false;
    const A = this.app, a = window.StudioKeys.find(e);
    if (!a) return false;
    const go = f => { e.preventDefault(); f(); return true; };
    // automation points picked on the tracks: they are what is copied; a paste after copying points puts them in
    if ((a === 'copy' || a === 'cut') && this.ak && this.ae.sel.size && this.ae.V) return go(() => A.autoCopy(this.ae, this.ae.V, a === 'cut'));
    if ((a === 'paste' || a === 'pasteLink') && A.clipLast === 'auto' && this.autoPaste()) { e.preventDefault(); return true; }
    if (a === 'autoView') return go(() => A.autoToggle(true));
    if (a === 'del' && this.hsec != null) return go(() => { const k = this.hsec; this.hsec = null; A.secDel(k, false); });   // [12-17] a picked section: its mark goes   // [12-17] F3: the tracks' line only
    if (a === 'mute' && this.sel) return go(() => A.arrMute());
    if (a === 'quant' && this.sel) return go(() => A.quantize(true));   // [12-17] the picked regions' notes quantized   // the picked regions' notes muted (or back on)
    if (a === 'copy') return go(() => A.arrCopy(false));
    if (a === 'cut') return go(() => A.arrCopy(true));
    if (a === 'paste' || a === 'pasteLink') return go(() => A.arrPaste(a === 'pasteLink'));
    if (a === 'dup') return go(() => A.arrDup(false));
    if (a === 'link') return go(() => A.arrDup(true));
    if (a === 'selAll') return go(() => this.selAll());
    if (a === 'del' && this.ak && this.ae.sel.size && this.ae.V) return go(() => { this.ae.del(this.ae.V); A.roll.dirty = true; });
    if (a === 'del') return go(() => A.arrClear());
    if (a === 'desel') { this.setSel(null); return false; }
    const dir = { left: [-1, 0, 0], right: [1, 0, 0], up: [0, -1, 0], down: [0, 1, 0], leftX: [-1, 0, 1], rightX: [1, 0, 1], upX: [0, -1, 1], downX: [0, 1, 1] }[a];
    if (dir && this.sel && !dir[2] && this.regStep(dir[0], dir[1])) { e.preventDefault(); return true; }
    if (dir && this.sel) {
      e.preventDefault(); const q = Object.assign({}, this.sel), n = this.rows().length, [dx, dy, wide] = dir;
      if (wide) { q.b1 = Math.max(q.b0 + 1, q.b1 + dx); q.r1 = Math.max(q.r0, Math.min(n - 1, q.r1 + dy)); }
      else { const w = q.b1 - q.b0, hgt = q.r1 - q.r0; q.b0 = Math.max(0, q.b0 + dx); q.b1 = q.b0 + w; q.r0 = Math.max(0, Math.min(n - 1 - hgt, q.r0 + dy)); q.r1 = q.r0 + hgt; }
      q.ar = q.r0; q.ab = q.b0; this.setSel(q); const R = this.rows(); if (dy && !wide && R[q.r0]) A.pickChannel(R[q.r0].id); if (dx) this.go(this.barAt(q.b0));
      return true;
    }
    return false;
  }
  // while playing with follow on, a zoomed-in arrangement keeps the play position in sight
  follow(t) { if (this.fit || this.mini) return; const vis = (this.cv._w - HEAD) / this.zx; if (t < this.sx || t > this.sx + vis * 0.95) { this.sx = Math.max(0, t - vis * 0.05); this.clamp(); } }
}
window.StudioArrange = Arrange;
})();

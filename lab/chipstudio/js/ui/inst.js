/* BIT8YTE — the side panel: the instrument list, the instrument editor (the velocity zones and each zone's macros
   drawn as bars), and the note inspector for the selection.
   A macro is FamiTracker's: a row of values, a loop point (|) and a release point (/). Volume 0-15; arpeggio in
   semitones (relative); pitch in 1/16 semitone a frame (it adds up); duty as the channel has it (2A03 / MMC5 0-3,
   VRC6 0-7, noise 0-1 = long / short, VRC7 the instrument number, FDS / N163 which of the zone's waves, 5B the mixer).
   The expansion chips add their own settings to a zone: the VRC7 instrument (or the user instrument's two operators),
   FDS / N163 waves drawn by hand and the FDS modulator, the 5B's tone / noise / envelope. */
(function () {
'use strict';
/* [12-19 こあ「プラグイン窓は各音源のテーマに沿ったデザインに」] the colours a canvas draws in (its "screen"), read from
   the CSS around it, so a themed window (css/instthemes.css: a green LCD, a phosphor CRT, a blue BASIC screen) draws
   its graphs in its own glass: --scr (the ground), --scr-ink (the r,g,b of the grid and hairlines, drawn with alpha),
   --scr-fg / --scr-fg2 (the trace; else --acc / --acc2), --scr-tx / --scr-mu (the labels), --scr-row, --scr-hi, --scr-bar (the data's colour in place of the instrument's, on a one-ink glass). Unset:
   the editor's own dark glass, as before. */
function scrPal(el) {
  const cs = getComputedStyle(el), v = (k, d) => cs.getPropertyValue(k).trim() || d, ink = v('--scr-ink', '255,255,255');
  return { bg: v('--scr', '#0b0f15'), a: x => 'rgba(' + ink + ',' + x + ')', fg: v('--scr-fg', '') || v('--acc', ''), fg2: v('--scr-fg2', '') || v('--acc2', ''),
    tx: v('--scr-tx', '#e6edf5'), mu: v('--scr-mu', '#6f7b8c'), row: v('--scr-row', '#121822'), hi: v('--scr-hi', '#fff'), bar: v('--scr-bar', '') };
}
const { shade, rgba } = window.CSColor;
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const MACROS = [['vol', 'm_vol', 64], ['arp', 'm_arp', 72], ['pit', 'm_pit', 60], ['duty', 'm_duty', 44]];

// "15 14 | 12 11 / 5 0" ⇄ { v, loop, rel }
function toText(m) { if (!m) return ''; return m.v.map((x, i) => (i === m.loop ? '| ' : '') + (i === m.rel ? '/ ' : '') + x).join(' '); }
function fromText(s) {
  const v = []; let loop = -1, rel = -1;
  for (const tok of s.replace(/([|/])/g, ' $1 ').split(/\s+/).filter(Boolean)) {
    if (tok === '|') loop = v.length; else if (tok === '/') rel = v.length;
    else { const n = parseInt(tok, 10); if (!isNaN(n)) v.push(n); }
  }
  if (!v.length) return null;
  if (loop >= v.length) loop = -1; if (rel >= v.length) rel = -1;
  return { v, loop, rel };
}

class Panel {
  constructor(app, el) {
    this.app = app; this.el = el;
    el.innerHTML = '';
    this.listBox = h('div', 'box instlist'); this.edBox = h('div', 'box insted'); this.noteBox = h('div', 'box noteed'); this.fxBox = h('div', 'box insted fxbox');
    this.smpBox = h('div', 'box smpbox'); this.samples = new window.StudioSamples(app, this.smpBox);
    el.append(this.listBox, this.edBox, this.smpBox, this.fxBox, this.noteBox);
    this.renderList(); this.renderEditor(); this.renderFx(); this.renderNote(); this.dpcmView();
  }
  get S() { return this.app.S; }
  // the channel the editor is on (the app's; a plugin window's own: instwin.js), and a note heard on it
  chan() { return this.app.chan(); }
  hear(p, on) { if (on) this.app.preview(p, true, this.app.S.vel); else this.app.preview(null); }
  proj() { return this.app.proj(); }
  inst() { return this.proj().insts[this.S.inst]; }
  layer() { const I = this.inst(); return I ? I.layers[Math.min(this.S.layer, I.layers.length - 1)] : null; }
  /* ---------- the preset library ---------- */
  /* the presets for the channel's family, by genre first (12-16 こあ): js/ui/presetlib.js (cards with a picture of each
     sound, 12-17 こあ「グラフィカルにカッコよく」). A click hears it, a double-click or + adds a copy (the dialog stays open). */
  presetDialog(fam) { window.StudioPresetLib.open(this, fam); }
  /* ---------- the list ---------- */
  renderList() {
    const B = this.listBox, P = this.proj(); B.innerHTML = '';
    // only the instruments made for the channel's family (CS.IFAM): a pulse instrument is not offered on the triangle
    const kind = this.chan().kind, fam = CS.famOf(kind);
    const hd = h('div', 'bh'); hd.append(h('b', '', T('instLibHd')));   // [12-19 こあ「音色じゃなくてライブラリ表記に」]
    if (fam) { const f = h('span', 'ifam', CS.famName(fam)); f.title = T('famHelp'); hd.append(f); }
    const add = h('button', 'ib', '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'); add.title = T('addInst');
    add.onclick = () => { if (!fam) return; this.app.editProj(() => { P.insts.push(CS.newInst(P, fam, CS.famName(fam) + ' ' + (P.insts.filter(x => x.kind === fam).length + 1))); this.S.inst = P.insts.length - 1; this.S.layer = 0; }); };
    const dup = h('button', 'ib', '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>'); dup.title = T('dupInst');
    dup.onclick = () => { const I = this.inst(); if (!I) return; this.app.editProj(() => { const c = CS.clone(I); c.name = I.name + ' 2'; P.insts.splice(this.S.inst + 1, 0, c); this.app.shiftInst(this.S.inst + 1, 1); this.S.inst++; }); };
    const del = h('button', 'ib', '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>'); del.title = T('delInst');
    del.onclick = () => { if (P.insts.length <= 1 || !CS.instFits(this.inst(), kind)) return; const k = this.S.inst, I = this.inst(); (this.app.instUsed(k) ? this.app.ask(T('delInstQ', { s: I.name }), { danger: true, ok: T('delOk') }) : Promise.resolve(true)).then(ok => { if (!ok || P.insts[k] !== I) return; this.app.editProj(() => { P.insts.splice(k, 1); this.app.shiftInst(k, -1); this.S.inst = Math.max(0, k - 1); this.S.layer = 0; }); }); };
    // FamiTracker instrument files (.fti): read one in as an instrument of this channel's family, write the zone being edited
    const fin = h('button', 'ib', '<svg viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4"/></svg>'); fin.title = T('ftiIn');
    fin.onclick = () => { if (!fam) return; const f = document.createElement('input'); f.type = 'file'; f.accept = '.fti'; f.onchange = () => { const file = f.files[0]; if (file) file.arrayBuffer().then(b => this.ftiIn(new Uint8Array(b), file.name)); }; f.click(); };
    const fout = h('button', 'ib', '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 15v4h14v-4"/></svg>'); fout.title = T('ftiOut');
    fout.onclick = () => this.ftiOut();
    // the preset library (js/core/presets.js): categories, search, audition, added as a copy
    const lib = h('button', 'ib', '<svg viewBox="0 0 24 24"><path d="M4 5h4v14H4zM10 5h4v14h-4z"/><path d="M16.5 5.6l3.8-1 3.2 13.6-3.8 1z" transform="translate(-2 0)"/></svg>'); lib.title = T('presetLib');
    lib.onclick = () => { if (fam) this.presetDialog(fam); };
    // [12-19 こあ「サウンドライブラリのデザイン性を高めて使いやすく」] the tools in three groups: the library (lit, the way
    // in to new sounds), make / copy / remove, the .fti files in and out
    lib.classList.add('ilib'); const grp = (...bs) => { const g = h('span', 'ibg'); g.append(...bs); return g; };
    const sp = h('span', 'sp'); hd.append(sp, grp(lib), grp(add, dup, del), grp(fin, fout)); B.append(hd);
    // which instruments the song plays (a lit mark on their rows)
    const used = new Set(); for (const s of P.songs) for (const id in s.tracks) for (const n of s.tracks[id].notes) used.add(n.i);
    const fits = []; P.insts.forEach((I, k) => { if (CS.instFits(I, kind)) fits.push(k); });
    // a search over the names, once the list is long (kept while the panel is redrawn)
    const q = (this.ifind || '').trim().toLowerCase();
    if (fits.length > 6 || q) {
      const fb = h('label', 'ifind'); fb.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
      const fi = h('input'); fi.type = 'search'; fi.placeholder = T('instLibFind'); fi.value = this.ifind || ''; fi.spellcheck = false;
      fi.oninput = () => { this.ifind = fi.value; const v = fi.value.trim().toLowerCase(); let n = 0; for (const r of B.querySelectorAll('.irow')) { const hit = !v || r.dataset.nm.includes(v); r.hidden = !hit; n += hit; } const e = B.querySelector('.iempty.nohit'); if (e) e.hidden = n > 0; };
      fi.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { fi.value = ''; fi.oninput(); fi.blur(); } };
      fi.onkeyup = fi.onkeypress = e => e.stopPropagation();
      const ct = h('em', 'ifc', String(fits.length)); fb.append(fi, ct); B.append(fb);
    }
    const ul = h('div', 'ilist');
    let shown = 0;
    P.insts.forEach((I, k) => {
      if (!CS.instFits(I, kind)) return; shown++;
      const row = h('div', 'irow' + (k === this.S.inst ? ' on' : '') + (used.has(k) ? ' used' : ''));
      row.style.setProperty('--ic', I.color); row.dataset.nm = String(I.name).toLowerCase(); if (q && !row.dataset.nm.includes(q)) row.hidden = true;
      const sw = h('i', 'sw'); sw.style.background = I.color; sw.title = 'color';
      sw.onclick = e => { e.stopPropagation(); this.app.editProj(() => { const j = CS.COLORS.indexOf(I.color); I.color = CS.COLORS[(j + 1) % CS.COLORS.length]; }); };
      const nm = h('span', 'nm'); nm.textContent = I.name; nm.title = T('inspRename');
      // a double-click on the name renames it in place
      nm.ondblclick = e => {
        e.stopPropagation(); const inp = h('input', 'irn'); inp.value = I.name; inp.maxLength = 24; inp.spellcheck = false; nm.textContent = ''; nm.append(inp); inp.focus(); inp.select();
        let done = false; const fin2 = ok => { if (done) return; done = true; const v = inp.value.trim(); if (ok && v && v !== I.name) this.app.editProj(() => { I.name = v; }); else nm.textContent = I.name; };
        inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin2(true); else if (ev.key === 'Escape') fin2(false); };
        inp.onkeyup = inp.onkeypress = ev => ev.stopPropagation(); inp.onblur = () => fin2(true); inp.onclick = inp.ondblclick = ev => ev.stopPropagation();
      };
      // the shape of its sound: the first zone's volume macro as a small envelope
      const sv = this.instSpark(I);
      const lc = h('em', 'ilc' + (I.layers.length > 1 ? '' : ' one'), I.layers.length > 1 ? String(I.layers.length) : ''); lc.title = T('layers') + ' ' + I.layers.length;
      const um = h('i', 'ium'); if (used.has(k)) um.title = T('instUsedH');
      const pl = h('button', 'ipl', '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'); pl.title = T('instHear');
      pl.onclick = e => { e.stopPropagation(); this.app.auditionLayer(k, this.app.velLayer(k)); };
      row.append(sw, nm, sv, lc, um, pl);
      row.onclick = () => { this.S.inst = k; this.S.layer = this.app.velLayer(k); this.app.instPicked(); };
      // dragged onto the articulation map: its sound goes into a zone of the instrument being edited (dropOnZones)
      row.draggable = true; row.title = T('layDragHint');
      row.ondragstart = e => { this.dragInst = k; e.dataTransfer.setData('text/x-b8-inst', String(k)); e.dataTransfer.effectAllowed = 'copy'; row.classList.add('dragging'); };
      row.ondragend = () => { this.dragInst = null; this.dropV = null; row.classList.remove('dragging'); this.drawZones(); };
      ul.append(row);
    });
    if (!shown) ul.append(h('div', 'iempty', T('noInstFam')));
    else { const nh = h('div', 'iempty nohit', T('instNoHit')); nh.hidden = !q || [...ul.querySelectorAll('.irow')].some(r => !r.hidden); ul.append(nh); }
    B.append(ul);
    const grip = h('div', 'split h'); Object.assign(grip.dataset, { var: '--ilist', dir: '1', min: '60', max: '720', def: '190' }); B.append(grip); if (window.StudioSplit) window.StudioSplit.hook(grip);
    const cur = ul.querySelector('.on'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  // an instrument's volume macro (its first zone, up to the release) as a small envelope: a filled line in its colour
  instSpark(I) {
    const L = I.layers && I.layers[0], m = L && L.vol, sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sv.setAttribute('class', 'isp'); sv.setAttribute('viewBox', '0 0 48 16'); sv.setAttribute('preserveAspectRatio', 'none');
    let v = m && m.v && m.v.length ? m.v.slice(0, 24) : [15]; if (v.length === 1) v = [v[0], v[0]];
    const lp = m && m.loop >= 0 && m.loop < v.length ? m.loop : -1, mx = 15, n = v.length;
    // a macro that holds (no loop, ends above 0) or loops: drawn on to the right edge as it keeps sounding
    const pts = v.map((y, i) => [i / (n - 1) * (lp >= 0 || y > 0 && i === n - 1 ? 40 : 48), 15 - Math.max(0, Math.min(mx, y)) / mx * 13]);
    if (lp >= 0 || v[n - 1] > 0) pts.push([48, pts[pts.length - 1][1]]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    sv.innerHTML = '<path class="isa" d="' + d + ' L48 16 L0 16 Z"/><path class="isl" d="' + d + '"/>';
    return sv;
  }
  ftiIn(bytes, fname) {
    const kind = this.chan().kind, P = this.proj(); let r;
    try { r = CS.fti.read(bytes, kind); } catch (e) { this.app.toast(T('ftiBad') + (/^FTI:/.test(e.message) ? '' : ' ' + e.message), 4000); return; }
    // a file of another chip (an N163 .fti on a pulse part) goes to that chip's instruments: it is not offered here
    const here = CS.instFits(r.inst, kind);
    this.app.editProj(() => {
      if (!r.inst.name || r.inst.name === 'FTI') r.inst.name = fname.replace(/\.fti$/i, '');
      r.inst.color = CS.COLORS[P.insts.length % CS.COLORS.length]; P.insts.push(r.inst); if (here) { this.S.inst = P.insts.length - 1; this.S.layer = 0; }
      if (r.samples.length) { P.samples = P.samples || []; P.samples.push(...r.samples); }
    });
    const w = r.warn.map(k => T('ftw_' + k)); if (r.samples.length) w.push(T('ftiDpcm', { n: r.samples.length }));
    this.app.toast(T(here ? 'ftiLoaded' : 'ftiElse', { s: r.inst.name, f: CS.famName(r.inst.kind) }) + (w.length ? '　' + w.join(' / ') : ''), w.length ? 5000 : 2200);
  }
  ftiOut() {
    const I = this.inst(), ch = this.chan(); if (!I || !CS.instFits(I, ch.kind)) return;
    const li = Math.min(this.S.layer, I.layers.length - 1), r = CS.fti.write(I, li, ch);
    this.app.download(this.app.safeName(I.name + (I.layers.length > 1 ? ' ' + (I.layers[li].name || li + 1) : '')) + '.fti', r.file);
    const w = r.warn.map(k => k === 'ftiZone' ? T('ftiZone') : T('ftw_' + k));
    this.app.toast(T('exported') + (w.length ? '　' + w.join(' / ') : ''), w.length ? 5000 : 2200);
  }
  /* the knobs the channel has a line for (track.auto['p:' + pk]): marked, and standing at the line's value at the play
     position (the instrument's own value where it has none); App.posUI calls this as the song plays */
  follow() {
    const A = this.app, id = this.S.ch, tr = A.song().tracks[id], has = tr && tr.auto && Object.keys(tr.auto).some(CS.isPar);
    if (!has && !this.autoShown) return; this.autoShown = false;
    const t = A.playPos();
    for (const el of this.edBox.querySelectorAll('[data-pk]')) {
      const k = 'p:' + el.dataset.pk, P = has && tr.auto[k] && tr.auto[k].length ? tr.auto[k] : null, D = P && CS.parDef(k, id);
      const was = el.classList.contains('auto'); el.classList.toggle('auto', !!D);
      if (D) { this.autoShown = true; el._show(Math.max(D.lo, Math.min(D.hi, Math.round(CS.autoAt(P, t) / D.st) * D.st))); } else if (was) el._show(el._own());   // (its line gone: the instrument's value again)
    }
  }
  /* ---------- the editor: a device panel ---------- */
  // controls shared by every module: a knob (drag up / down, wheel, double-click for the default), a segmented
  // switch, an LED button. A drag is one undo step (begin on press, commit on release).
  knob(o) {
    const w = h('div', 'knob'), S = 34, R = 13, a0 = -135, a1 = 135;
    w.innerHTML = `<svg viewBox="0 0 ${S} ${S}"><circle class="kb" cx="17" cy="17" r="${R}"/><path class="kt"/><path class="ka"/><circle class="kc" cx="17" cy="17" r="8.5"/><line class="kp" x1="17" y1="17" x2="17" y2="6"/></svg>`;
    const val = h('span', 'kv'), lab = h('span', 'kl', o.label), tx = h('span', 'ktx'); tx.append(val, lab); w.append(tx); w.title = o.title || o.label;
    let v = o.val;
    const arc = (from, to) => { const p = a => [17 + R * Math.sin(a * Math.PI / 180), 17 - R * Math.cos(a * Math.PI / 180)], [x0, y0] = p(from), [x1, y1] = p(to); return `M${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${to - from > 180 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`; };
    const show = () => {
      const k = (v - o.min) / (o.max - o.min), a = a0 + (a1 - a0) * k, z = o.min < 0 ? a0 + (a1 - a0) * (-o.min / (o.max - o.min)) : a0;
      w.querySelector('.kt').setAttribute('d', arc(a0, a1)); w.querySelector('.ka').setAttribute('d', a > z ? arc(z, a) : arc(a, z));
      const pl = w.querySelector('.kp'); pl.setAttribute('transform', `rotate(${a} 17 17)`);
      val.textContent = o.fmt ? o.fmt(v) : String(v); if (o.pk) w.dataset.v = v;
    };
    /* a knob that can be automated (o.pk: its path in the zone, CS.PARAMS): while the channel has its line, the knob shows
       the line's value at the play position and turning it moves the whole line (as the fader trims its volume line);
       the instrument stays as it is */
    let trim = null;
    const set = nv => {
      nv = Math.max(o.min, Math.min(o.max, Math.round(nv / (o.step || 1)) * (o.step || 1))); if (nv === v) return; v = nv; show();
      if (trim) { this.app.parTrimSet(trim, v); return; }
      o.set(v); this.app.instTouched();
    };
    const begin = () => { trim = o.pk && this.chan().id === this.app.S.ch ? this.app.parTrimBegin('p:' + o.pk, v) : null; if (trim) v = trim.v0; else this.app.begin(o.scope || 'insts'); };
    const end = () => { if (trim) { this.app.parTrimEnd(trim); trim = null; } else this.app.commitInst(this); };
    const svg = w.querySelector('svg');
    svg.addEventListener('pointerdown', e => {
      e.preventDefault(); svg.setPointerCapture(e.pointerId); begin(); const y0 = e.clientY, v0 = v, span = o.max - o.min;
      const mv = ev => set(v0 + (y0 - ev.clientY) * span / (ev.shiftKey ? 600 : 140));
      const up = () => { svg.removeEventListener('pointermove', mv); svg.removeEventListener('pointerup', up); end(); if (o.after) o.after(); };
      svg.addEventListener('pointermove', mv); svg.addEventListener('pointerup', up);
    });
    svg.addEventListener('wheel', e => { e.preventDefault(); begin(); set(v + (e.deltaY < 0 ? 1 : -1) * (o.step || 1) * (e.shiftKey ? 1 : Math.max(1, Math.round((o.max - o.min) / 40)))); end(); }, { passive: false });
    svg.addEventListener('dblclick', () => { if (o.def == null) return; begin(); set(o.def); end(); if (o.after) o.after(); });
    if (o.cls) w.classList.add(o.cls);
    // (the plugin window's own controls drive a knob's value through this: the envelope pads, instpro.js)
    w.api = { o, get: () => v, begin, set, end: () => { end(); if (o.after) o.after(); } };
    if (o.pk) { w.dataset.pk = o.pk; w._show = nv => { if (nv === v) return; v = nv; show(); }; w._own = () => o.val; }
    show(); return w;
  }
  seg(o) {
    const w = h('div', 'seg' + (o.cls ? ' ' + o.cls : '')); if (o.label) w.append(h('span', 'sl', o.label));
    const g = h('div', 'sg');
    // (an automated one, o.pk: a click moves the channel's line so it stands at that value here, the instrument stays)
    const mark = cur => { for (const b of g.children) b.classList.toggle('on', +b.dataset.v === cur); };
    for (const it of o.items) { const b = h('button', it.v === o.val ? 'on' : '', it.html); b.title = it.title || ''; b.dataset.v = it.v; b.onclick = () => { const t = o.pk && this.app.parTrimBegin('p:' + o.pk, +w.dataset.v); if (t) { this.app.parTrimSet(t, it.v); this.app.parTrimEnd(t); mark(it.v); return; } this.app.editProj(() => o.set(it.v)); }; g.append(b); }
    if (o.pk) { w.dataset.pk = o.pk; w.dataset.v = o.val; w._show = v => { w.dataset.v = v; mark(v); }; w._own = () => o.val; }
    w.append(g); return w;
  }
  led(label, on, set, title) { const b = h('button', 'led' + (on ? ' on' : ''), '<i></i><span>' + label + '</span>'); if (title) b.title = title; b.onclick = () => this.app.editProj(() => set(!on)); return b; }
  // a module: a header strip (title, its own controls on the right, a "?" whose tooltip is the only explanation)
  mod(B, title, extra, help) {
    const m = h('section', 'mod'); const hd = h('div', 'mhd'); hd.append(h('b', '', title));
    if (extra) { const ex = h('span', 'mx'); ex.append(...[].concat(extra)); hd.append(ex); }
    if (help) { const q = h('i', 'hq', '?'); q.title = help; hd.append(q); }
    m.append(hd); B.append(m); return m;
  }
  ib(svg, title, on) { const b = h('button', 'ib s', '<svg viewBox="0 0 24 24">' + svg + '</svg>'); b.title = title; b.onclick = on; return b; }
  renderEditor() {
    const B = this.edBox; B.innerHTML = ''; const I = this.inst(); if (!I) return;
    const ch = this.chan(), kind = ch.kind, L = this.layer(), acc = this.app.chipColor(ch.chip);
    if (kind !== 'dpcm' && !CS.instFits(I, kind)) return;   // none for this family yet: the list says so
    B.style.setProperty('--acc', acc); B.style.setProperty('--ic', I.color);
    // the device's face: name, the channel kind it is shown for, audition
    const top = h('div', 'devhd');
    const sw = h('i', 'sw big'); sw.style.background = I.color;
    const nm = h('input', 'nmIn'); nm.value = I.name; nm.setAttribute('aria-label', T('instName'));
    nm.onchange = () => this.app.editProj(() => { I.name = nm.value.slice(0, 24) || I.name; });
    const badge = h('span', 'kind', CS.kindLabel(this.chan()));
    const pv = h('button', 'ib play', '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'); pv.title = T('play'); pv.onclick = () => this.app.auditionLayer(this.S.inst, this.S.layer);
    top.append(sw, nm, badge, pv);
    // [12-19 こあ「プラグインスタイルで音色編集できる画面も、右側にボタン」] the instrument in its plugin window (instwin.js)
    if (!this.isWin && window.StudioInstWin) { const ow = h('button', 'ib iwbtn' + (window.StudioInstWin.isOpen(this.app.S.ch) ? ' open' : ''), '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9h17M7 7h.01M9.5 7h.01"/></svg>'); ow.title = T('iwOpen'); ow.onclick = () => window.StudioInstWin.open(this.app); top.append(ow); }
    B.append(top);
    // velocity zones (articulation): the zone strip, then one row of name, split / remove, velocity → volume and its curve
    const zm = this.mod(B, T('layers'), null, T('zonesHelp'));
    const zc = h('canvas', 'zones'); zm.append(zc); this.zones = zc; this.drawZones(); this.bindZones(zc);
    const zrow = h('div', 'zrow');
    const ln = h('input', 'lnIn'); ln.value = L.name || ''; ln.placeholder = T('layerName'); ln.title = T('layerName'); ln.onchange = () => this.app.editProj(() => { L.name = ln.value.slice(0, 16); });
    const split = this.ib('<path d="M12 4v16M5 9l-3 3 3 3M19 9l3 3-3 3"/>', T('addLayer'), () => this.splitLayer());
    const rm = this.ib('<path d="M5 12h14"/>', T('delLayer'), () => this.removeLayer()); rm.disabled = I.layers.length <= 1;
    const vv = this.led('VEL', L.velVol !== false, v => { L.velVol = v; }, T('velVol'));
    zrow.append(ln, split, rm, vv);
    if (L.velVol !== false) zrow.append(this.knob({ cls: 'h', label: T('curve'), min: 40, max: 250, step: 5, val: Math.round((L.curve || 1) * 100), def: 100, fmt: v => (v / 100).toFixed(2), set: v => { L.curve = v / 100; this.drawZones(); } }));
    zm.append(zrow);
    if (kind === 'dpcm') return;
    // the voice: what this channel kind has; the chord arpeggio shares its module as a second row
    const vm = this.voiceModule(B, kind, L);
    if (kind !== 'noise' && !CS.isDrumK(kind)) {
      const r = h('div', 'krow arp'); r.append(h('span', 'rl', T('chordArp')));
      r.append(this.knob({ pk: 'cspd', cls: 'h', label: T('chordSpd'), title: T('chordSpd') + ' (' + T('frames') + ')', min: 1, max: 8, val: L.cspd || 1, def: 1, fmt: v => v + 'f', set: v => { L.cspd = v; } }));
      const dirs = [[0, 'M5 18L9 13L13 9L17 5', 'up'], [1, 'M5 5L9 9L13 13L17 18', 'down'], [2, 'M3 18L8 11L12 5L16 11L21 18', 'updown'], [3, 'M3 5L8 12L12 18L16 12L21 5', 'downup']];
      r.append(this.seg({ cls: 'icons', val: L.cdir || 0, set: v => { L.cdir = v; }, items: dirs.map(([v, d, k]) => ({ v, title: T('chordDir') + ': ' + T('cd_' + k), html: `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>` })) }));
      const q = h('i', 'hq', '?'); q.title = T('chordHelp'); r.append(q);
      (vm || this.mod(B, T('chordArp'))).append(r);
    }
    // macros: tabs (each with its macro in miniature) and one display; length and clear sit in the header
    // the OPLL's drums have a volume only (their pitch and tone are fixed in the chip)
    const keys = MACROS.filter(([key]) => CS.isDrumK(kind) ? key === 'vol' : !(key === 'duty' && (kind === 'tri' || kind === 'saw' || kind === 'sn')));   // (the SN76489's squares have no width)
    if (!keys.find(k => k[0] === this.S.mac)) this.S.mac = 'vol';
    const key = this.S.mac, m = L[key];
    const len = h('span', 'len'); len.textContent = m ? m.v.length : '—'; len.title = T('steps');
    const minus = h('button', 'ib s', '−'), plus = h('button', 'ib s', '+');
    const clr = this.ib('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', T('clear'), () => this.app.editProj(() => { L[key] = null; })); clr.disabled = !m;
    minus.onclick = () => this.app.editProj(() => { const mm2 = L[key]; if (!mm2) return; mm2.v.pop(); if (!mm2.v.length) L[key] = null; else { if (mm2.loop >= mm2.v.length) mm2.loop = -1; if (mm2.rel >= mm2.v.length) mm2.rel = -1; } });
    plus.onclick = () => this.app.editProj(() => { const mm2 = L[key]; if (!mm2) L[key] = CS.mac([key === 'vol' ? 15 : key === 'duty' ? this.dutyDefault(kind, L) : 0]); else mm2.v.push(mm2.v[mm2.v.length - 1]); });
    const mm = this.mod(B, T('macros'), [clr, minus, len, plus], T('macroHelp'));
    const tabs = h('div', 'mtabs');
    for (const [k2, lab] of keys) {
      const title = k2 !== 'duty' ? T(lab) : kind === 'noise' ? T('m_mode') : kind === 'fm' ? T('m_patch') : kind === 'fm4' ? T('m_bright') : kind === 'sid' ? T('m_wave') : kind === 'fds' || kind === 'n163' || kind === 'gbwave' || kind === 'pcewave' || kind === 'sccwave' || kind === 'kwave' ? T('m_wave') : kind === 'ay' ? T('m_mix') : T(lab);
      const b = h('button', 'mtab' + (k2 === key ? ' on' : '') + (L[k2] ? ' has' : '')); const sp = h('canvas', 'spark'); b.append(h('span', '', title), sp); b.title = title;
      b.onclick = () => { this.S.mac = k2; this.renderEditor(); };
      tabs.append(b); requestAnimationFrame(() => this.drawSpark(sp, L[k2], k2, kind));
    }
    mm.append(tabs);
    const box = h('div', 'mac');
    const cv = h('canvas', 'graph'); cv.style.height = '112px'; box.append(cv);
    const tx = h('input', 'mtx'); tx.value = toText(m); tx.placeholder = T('none'); tx.spellcheck = false; tx.title = T('macroHelp');
    tx.onchange = () => this.app.editProj(() => { L[key] = fromText(tx.value); });
    box.append(tx); mm.append(box);
    const G = { key, cv, kind, tx, len }; this.graphs = [G]; this.bindGraph(G);
    if (!this.isWin && window.StudioInstPro) window.StudioInstPro.sideHeads(this, B);   // (the map's and the macros' heads as the window's)
    requestAnimationFrame(() => { this.drawZones(); this.drawGraph(G); });
  }
  drawSpark(cv, m, key, kind) {
    const g = this.fit(cv, () => this.drawSpark(cv, m, key, kind)), W = cv._w, H = cv._h, I = this.inst(); g.clearRect(0, 0, W, H);
    if (!I) return;   // (a canvas left from an instrument since gone: redrawn by a resize before the panel is)
    if (!m) { g.fillStyle = this.Q.a(.12); g.fillRect(2, H / 2, W - 4, 1); return; }
    const [lo, hi] = this.range(key, kind, m), n = m.v.length, sw = Math.min(4, (W - 2) / Math.max(n, 1));
    g.fillStyle = I.color;
    for (let i = 0; i < n && i * sw < W; i++) { const y = 1 + (hi - m.v[i]) / (hi - lo || 1) * (H - 2), y0 = lo < 0 ? 1 + hi / (hi - lo) * (H - 2) : H - 1; g.fillRect(1 + i * sw, Math.min(y, y0), Math.max(1, sw - 0.5), Math.max(1, Math.abs(y0 - y))); }
  }
  range(key, kind, m) {
    if (key === 'vol') return [0, 15];
    if (key === 'duty') {
      const L = this.layer();
      if (kind === 'fds') return [0, Math.max(1, ((L && L.fdsw) || [0]).length - 1)];
      if (kind === 'n163' || kind === 'gbwave' || kind === 'pcewave' || kind === 'sccwave') return [0, Math.max(1, ((L && L.nw) || [0]).length - 1)];
      if (kind === 'kwave') return [0, Math.max(1, Math.min(8, ((L && L.nw) || [0]).length) - 1)];   // (the K005289's PROM: eight banks)
      const d = CS.KIND[kind] && CS.KIND[kind].duty; return d ? d.slice() : [0, 3];
    }
    let a = 0; if (m) for (const x of m.v) a = Math.max(a, Math.abs(x));
    const lim = key === 'arp' ? Math.max(12, Math.ceil(a / 12) * 12) : Math.max(16, Math.ceil(a / 16) * 16);
    return [-lim, lim];
  }
  /* a canvas's backing store at its size on screen × the device pixel ratio. [12-16 こあ「拡大縮小とかしてたらバグりました」]
     `re` redraws it: a canvas drawn while its box was still laid out small (or before a browser zoom, which changes the
     ratio) is drawn again whenever its size on screen or the ratio changes (one ResizeObserver, a resolution query) */
  fit(cv, re) {
    const d = devicePixelRatio || 1, r = cv.getBoundingClientRect(); const mw = Math.round(r.width), mh = Math.round(r.height), w = Math.max(8, mw), hh = Math.max(4, mh);
    if (cv.width !== w * d || cv.height !== hh * d) { cv.width = w * d; cv.height = hh * d; } cv._w = w; cv._h = hh; cv._d = d; cv._m = mw + 'x' + mh;
    if (re) { cv._re = re; if (!cv._ro) { cv._ro = true; this.watch(cv); } }
    this.Q = scrPal(cv);
    const g = cv.getContext('2d'); if (cv.width !== cv._lw) { cv._lw = cv.width; cv._cr = null; }
    if (window.PlugH && PlugH.rclip) PlugH.rclip(cv, g, d, d, w, hh); else g.setTransform(d, 0, 0, d, 0, 0);   // (rounded in the drawing where the CSS asks: --cr)
    return g;
  }
  watch(cv) {
    const stale = c => { if (!c.isConnected || !c._re) return false; const r = c.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) !== c._m || (devicePixelRatio || 1) !== c._d; };
    const again = list => requestAnimationFrame(() => { for (const c of list) if (stale(c)) c._re(); });
    if (!this.ro) {
      this.ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => { const l = []; for (const e of es) { if (e.target.isConnected) l.push(e.target); else this.ro.unobserve(e.target); } again(l); }) : null;
      this.cvs = new Set();
      const dpr = () => { const q = matchMedia('(resolution: ' + (devicePixelRatio || 1) + 'dppx)'); q.addEventListener('change', () => { for (const c of this.cvs) if (!c.isConnected) this.cvs.delete(c); again([...this.cvs]); dpr(); }, { once: true }); };
      if (window.matchMedia) dpr();
      addEventListener('resize', () => again([...this.cvs]));   // a browser zoom: the page's size in CSS pixels changes too
    }
    if (this.cvs.size > 64) for (const c of this.cvs) if (!c.isConnected) { this.cvs.delete(c); if (this.ro) this.ro.unobserve(c); }
    this.cvs.add(cv); if (this.ro) { try { this.ro.observe(cv, { box: 'device-pixel-content-box' }); } catch (e) { this.ro.observe(cv); } }   // device pixels: a change of the ratio alone is a change too
  }
  geo(G) {
    const L = this.layer(), m = L[G.key], n = m ? m.v.length : 0, W = G.cv._w, H = G.cv._h;
    const marks = 28, gh = H - marks, slots = Math.max(n + 1, 8), sw = Math.max(3, Math.min(16, (W - 4) / slots));
    return { m, n, W, H, gh, sw, marks, rng: this.range(G.key, G.kind, m) };
  }
  drawGraph(G) {
    if (!this.inst() || !this.layer()) return;   // (likewise)
    const g = this.fit(G.cv, () => this.drawGraph(G)), I = this.inst(), gm = this.geo(G), { m, n, W, H, gh, sw, rng } = gm;
    g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const [lo, hi] = rng, vy = v => 2 + (hi - v) / (hi - lo) * (gh - 4);
    // zero line / grid
    g.fillStyle = this.Q.a(.06); for (let v = lo; v <= hi; v += (hi - lo) / 4) g.fillRect(0, Math.round(vy(v)), W, 1);
    if (lo < 0) { g.fillStyle = this.Q.a(.18); g.fillRect(0, Math.round(vy(0)), W, 1); }
    if (!m) { g.fillStyle = this.Q.mu; g.font = '600 14.5px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle'; g.fillText(T('none') + ' — ' + T('drawHint'), 8, gh / 2); }
    const col = this.Q.bar || I.color;
    for (let i = 0; i < n; i++) {
      const v = m.v[i], x = 2 + i * sw, y = vy(v), y0 = lo < 0 ? vy(0) : gh - 2;
      const inLoop = m.loop >= 0 && i >= m.loop && (m.rel < 0 || i < m.rel || m.loop >= m.rel), rel = m.rel >= 0 && i >= m.rel;
      g.fillStyle = rel ? shade(col, -0.45) : inLoop ? shade(col, 0.25) : col;
      g.fillRect(x, Math.min(y, y0), Math.max(1, sw - 1), Math.max(1.5, Math.abs(y0 - y)));
      if (sw >= 11 && G.key !== 'vol') { g.fillStyle = this.Q.a(.6); g.font = '600 9px JetBrains Mono, monospace'; g.textBaseline = 'alphabetic'; }
    }
    // loop / release lanes under the bars: upper = loop, lower = release (a flag at the step, the span after it)
    const lh = (H - gh) / 2, lane = (y, set, at, end, c, name, hint) => {
      g.fillStyle = this.Q.row; g.fillRect(0, y, W, lh - 1);
      g.font = '700 9.5px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle';
      if (!set) { g.fillStyle = this.Q.a(.28); g.fillText(hint, 6, y + lh / 2); return; }
      const x = 2 + at * sw, w = Math.max(sw, (end - at) * sw - 1);
      g.fillStyle = c + '38'; g.fillRect(x, y + 1, w, lh - 3);
      g.fillStyle = c; g.fillRect(x, y + 1, 3, lh - 3); g.fillRect(x, 0, 1, gh);
      g.beginPath(); g.moveTo(x + 3, y + 1); g.lineTo(x + 9, y + 1 + (lh - 3) / 2); g.lineTo(x + 3, y + lh - 2); g.fill();
      if (w > 40) { g.fillText(name, x + 12, y + lh / 2); }
    };
    lane(gh, m && m.loop >= 0, m ? m.loop : 0, m && m.rel > m.loop ? m.rel : n, '#5ee0c0', T('macLoop'), T('macLoopH'));
    lane(gh + lh, m && m.rel >= 0, m ? m.rel : 0, n, '#ff9d6b', T('macRel'), T('macRelH'));
    g.fillStyle = this.Q.a(.05); g.fillRect(2 + n * sw, 0, sw - 1, gh);
  }
  bindGraph(G) {
    const cv = G.cv; let drag = null;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const at = e => {
      if (!cv._w) this.fit(cv);   // a click before the first frame has drawn it
      const gm = this.geo(G), x = e.offsetX, y = e.offsetY, i = Math.max(0, Math.floor((x - 2) / gm.sw));
      const [lo, hi] = gm.rng, v = Math.round(hi - (y - 2) / (gm.gh - 4) * (hi - lo));
      return { i, y, v: Math.max(lo, Math.min(hi, v)), mark: y > gm.gh, gm };
    };
    const lane = p => p.mark ? (p.y < p.gm.gh + (p.gm.H - p.gm.gh) / 2 ? 'loop' : 'rel') : null;
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); const p = at(e), L = this.layer(), m = L[G.key];
      const which = lane(p);
      if (which) {   // a lane: click sets the mark, drag moves it, a click on the mark or a right-click clears it
        if (!m || !m.v.length) return;
        this.app.beginInst();
        const i = Math.min(p.i, m.v.length - 1);
        if (e.button === 2) { m[which] = -1; drag = { mark: which, done: true }; }
        else { drag = { mark: which, was: m[which], moved: false }; m[which] = i; }
        this.markMoved(G); return;
      }
      this.app.beginInst(); drag = { last: null, zero: e.button === 2 }; this.paint(G, p, drag);
    });
    cv.addEventListener('pointermove', e => {
      const p = at(e);
      if (!drag) { cv.style.cursor = p.mark ? 'ew-resize' : 'crosshair'; cv.title = p.mark ? T('macroHelp') : ''; return; }
      if (drag.mark) {
        if (drag.done) return;
        const m = this.layer()[G.key]; if (!m) return;
        const i = Math.max(0, Math.min(m.v.length - 1, p.i));
        if (i !== m[drag.mark]) { m[drag.mark] = i; drag.moved = true; this.markMoved(G); }
        return;
      }
      this.paint(G, p, drag);
    });
    cv.addEventListener('pointerup', () => {
      if (!drag) return;
      if (drag.mark && !drag.done && !drag.moved && drag.was === this.layer()[G.key][drag.mark]) { this.layer()[G.key][drag.mark] = -1; this.markMoved(G); }
      drag = null; this.app.commitInst(this); this.renderEditor();
    });
  }
  markMoved(G) { const m = this.layer()[G.key]; G.tx.value = toText(m); this.drawGraph(G); this.app.instTouched(); }
  paint(G, p, drag) {
    const L = this.layer(); let m = L[G.key];
    const v = drag.zero ? (G.key === 'vol' ? 0 : G.key === 'duty' ? this.dutyDefault(G.kind, L) : 0) : p.v;
    if (!m) { m = L[G.key] = CS.mac([]); }
    const i = Math.min(p.i, m.v.length);   // drawing past the end makes the macro longer, one step at a time
    const from = drag.last != null ? Math.min(drag.last, i) : i, to = drag.last != null ? Math.max(drag.last, i) : i;
    for (let k = from; k <= to; k++) { if (k > m.v.length) break; m.v[k] = v; }
    if (m.v.length > 255) m.v.length = 255;
    drag.last = i;
    G.tx.value = toText(m); G.len.textContent = m.v.length;
    this.drawGraph(G); this.app.instTouched();
  }
  // what the duty macro holds when nothing is drawn: the zone's own setting for that channel kind
  dutyDefault(kind, L) { return kind === 'fm' ? (L.patch != null ? L.patch : 1) : kind === 'fm4' ? 0 : kind === 'sid' ? CS.sidNorm(L.sid).w : kind === 'fds' || kind === 'n163' || kind === 'gbwave' || kind === 'pcewave' || kind === 'sccwave' || kind === 'kwave' ? 0 : kind === 'ay' ? (L.ay != null ? L.ay : 1) : (L.d != null ? L.d : 2); }
  /* ---------- the voice module: each channel kind's own settings ---------- */
  voiceModule(B, kind, L) {
    const pulseGlyph = f => { const x = 3 + 18 * f; return `<svg viewBox="0 0 24 24"><path d="M2 17H3V7H${x.toFixed(1)}V17H22"/></svg>`; };
    if (kind === 'pulse' || kind === 'mpulse' || kind === 'vpulse') {
      const m = this.mod(B, T('voice')), vp = kind === 'vpulse', mx = vp ? 7 : 3;
      const items = []; for (let i = 0; i <= mx; i++) { const lab = vp ? (i + 1) + '/16' : ['12.5', '25', '50', '75'][i] + '%'; items.push({ v: i, title: T('defDuty') + ' ' + lab, html: pulseGlyph(vp ? (i + 1) / 16 : [0.125, 0.25, 0.5, 0.75][i]) + (vp ? '' : '<small>' + lab + '</small>') }); }
      const r = h('div', 'krow'); r.append(h('span', 'rl', T('defDuty')), this.seg({ pk: 'd', cls: 'icons grow', val: Math.min(mx, L.d != null ? L.d : 2), set: v => { L.d = v; }, items })); m.append(r);
      return m;
    }
    if (kind === 'noise') {
      const m = this.mod(B, T('voice')), r = h('div', 'krow');
      r.append(h('span', 'rl', T('m_mode')), this.seg({ pk: 'mode', cls: 'icons grow', val: L.mode ? 1 : 0, set: v => { L.mode = v; }, items: [
        { v: 0, title: T('noiseLong'), html: '<svg viewBox="0 0 24 24"><path d="M2 12L4 6L5 16L7 9L8 18L10 5L11 14L13 8L14 17L16 7L17 15L19 6L20 13L22 10"/></svg><small>' + T('noiseLong') + '</small>' },
        { v: 1, title: T('noiseShort'), html: '<svg viewBox="0 0 24 24"><path d="M2 12L5 6L8 18L11 6L14 18L17 6L20 18L22 12"/></svg><small>' + T('noiseShort') + '</small>' }] }));
      m.append(r); return m;
    }
    if (kind === 'fm') return this.fmModule(B, L);
    if (kind === 'fm4') return this.fm4Module(B, L);
    if (kind === 'sid') return this.sidModule(B, L);
    if (kind === 'brr') return this.spcModule(B, L);
    if (kind === 'paula') return this.paulaModule(B, L);
    if (kind === 'vag') return this.psxModule(B, L);
    if (kind === 'fds' || kind === 'n163' || kind === 'gbwave' || kind === 'pcewave' || kind === 'sccwave' || kind === 'kwave') return this.waveModule(B, kind, L);
    if (CS.isDrumK(kind)) {   // the drums as pads: a click plays that drum with this instrument
      const m = this.mod(B, CS.famName(kind), null, T(kind === 'opnar' ? 'rhy6H' : 'rhyH')), r = h('div', 'rhy');
      const ic = { HH: 'M4 9h16M7 9l5 9 5-9', CYM: 'M3 10c3-3 15-3 18 0M12 10v9', TOP: 'M3 10c3-3 15-3 18 0M12 10v9', TOM: 'M5 8h14v8H5zM5 8c0 2 14 2 14 0', SD: 'M5 9h14v7H5zM5 12h14', RIM: 'M5 9h14v7H5zM4 9l16-4', BD: 'M12 4a8 8 0 1 0 0.01 0M12 8a4 4 0 1 0 0.01 0' }, keys = CS.drumKeys(kind);
      for (let k = keys.length - 1; k >= 0; k--) {
        const b = h('button', 'pad', `<svg viewBox="0 0 24 24"><path d="${ic[keys[k]]}"/></svg><b>${keys[k]}</b><small>${CS.drumName(kind, k)}</small>`); b.title = CS.drumName(kind, k);
        b.onpointerdown = () => { this.hear(k, true); clearTimeout(this.app.audT); this.app.audT = setTimeout(() => this.hear(null), 400); };
        r.append(b);
      }
      m.append(r); return m;
    }
    if (kind === 'ay') {
      const hf = CS.hwFor(this.proj(), 'ay', this.chan()), ssg = /^(pc88|pc98|aes)$/.test(hf), aym = hf === 'msx' || hf === 'bubble' || ssg, m = this.mod(B, ssg ? 'SSG' : aym ? 'PSG' : '5B', null, T(aym ? 'ayHelpM' : 'ayHelp')), r = h('div', 'krow'), mode = L.ay != null ? L.ay : 1;
      const bit = (b, v) => { L.ay = ((L.ay != null ? L.ay : 1) & ~b) | (v ? b : 0); if (b === 4 && v && !L.env) L.env = 8; };
      r.append(this.led('TONE', mode & 1, v => bit(1, v), T('ayTone')), this.led('NOISE', mode & 2, v => bit(2, v), T('ayNoise')), this.led('ENV', mode & 4, v => bit(4, v), T('ayEnv')));
      r.append(this.knob({ pk: 'np', cls: 'h', label: 'N', title: T('ayNp'), min: 0, max: 31, val: L.np != null ? L.np : 8, def: 8, set: v => { L.np = v; } }));
      r.append(this.knob({ pk: 'envX', cls: 'h', label: 'E', title: T('ayEnvX'), min: -2, max: 4, val: L.envX || 0, def: 0, fmt: v => (v > 0 ? '+' : '') + v, set: v => { L.envX = v; } }));
      m.append(r);
      const shp = { 8: 'M2 6L7 18L7 6L12 18L12 6L17 18L17 6L22 18', 9: 'M2 6L7 18L22 18', 10: 'M2 6L7 18L12 6L17 18L22 6', 11: 'M2 6L7 18L7 6L22 6', 12: 'M2 18L7 6L7 18L12 6L12 18L17 6L17 18L22 6', 13: 'M2 18L7 6L22 6', 14: 'M2 18L7 6L12 18L17 6L22 18', 15: 'M2 18L7 6L7 18L22 18' };
      const items = [{ v: 0, title: T('ayShape') + ': ' + T('none'), html: '<svg viewBox="0 0 24 24"><path d="M2 18H22"/></svg>' }];
      for (const k of [8, 10, 12, 14, 9, 11, 13, 15]) items.push({ v: k, title: T('ayShape'), html: `<svg viewBox="0 0 24 24"><path d="${shp[k]}"/></svg>` });
      m.append(this.seg({ cls: 'icons', val: L.env || 0, set: v => { L.env = v; }, items }));
      return m;
    }
    return null;
  }
  // VRC7: the built-in instrument as a preset strip, or the custom one as two operators with knobs and their envelopes
  fmModule(B, L) {
    const sus = this.led('SUS', L.sus, v => { L.sus = v; }, T('fmSus'));
    const hw = CS.hwFor(this.proj(), 'fm', this.chan()), om = hw === 'msx', ROM = CS.fmRom(hw), nms = T(om ? 'opll' : 'vrc7');
    const m = this.mod(B, T(om ? 'opllPatch' : 'vrc7Patch'), [sus], T(om ? 'fmSharedO' : 'fmShared')), pt = L.patch != null ? L.patch : 1;
    // the instrument as a pull-down (one row), with copy-to-custom beside it for the built-in ones
    const row = h('div', 'fmsel'), sel = h('select');
    (Array.isArray(nms) ? nms : CS.fmNames(hw)).forEach((nm, i) => { const o = h('option', '', i + '  ' + nm); o.value = i; sel.append(o); });
    sel.value = pt; sel.title = T(om ? 'opllPatch' : 'vrc7Patch');
    sel.onchange = () => this.app.editProj(() => { const i = +sel.value; L.patch = i; if (i === 0 && !L.custom) L.custom = ROM[Math.max(0, pt - 1)].slice(); });
    row.append(sel);
    if (pt !== 0) { const cp = h('button', 'tb s', T('fmCopy')); cp.onclick = () => this.app.editProj(() => { L.custom = ROM[pt - 1].slice(); L.patch = 0; }); row.append(cp); }
    m.append(row);
    if (pt !== 0) return m;
    const d = L.custom = (L.custom && L.custom.length === 8 ? L.custom : ROM[0].slice());
    const F = (byte, sh, bits) => ({ get: () => (d[byte] >> sh) & ((1 << bits) - 1), put: v => { const mx = (1 << bits) - 1; d[byte] = (d[byte] & ~(mx << sh)) | ((v & mx) << sh); }, mx: (1 << bits) - 1 });
    const ops = [
      { name: T('fmMod'), ml: F(0, 0, 4), ar: F(4, 4, 4), dr: F(4, 0, 4), sl: F(6, 4, 4), rr: F(6, 0, 4), ksl: F(2, 6, 2), tl: F(2, 0, 6), fb: F(3, 0, 3), wv: F(3, 3, 1), am: F(0, 7, 1), vib: F(0, 6, 1), eg: F(0, 5, 1), ksr: F(0, 4, 1) },
      { name: T('fmCar'), ml: F(1, 0, 4), ar: F(5, 4, 4), dr: F(5, 0, 4), sl: F(7, 4, 4), rr: F(7, 0, 4), ksl: F(3, 6, 2), wv: F(3, 4, 1), am: F(1, 7, 1), vib: F(1, 6, 1), eg: F(1, 5, 1), ksr: F(1, 4, 1) },
    ];
    const wrap = h('div', 'ops');
    for (const op of ops) {
      const o = h('div', 'op'); o.append(h('b', 'opn', op.name));
      const env = h('canvas', 'adsr'); o.append(env);
      const redraw = () => this.drawAdsr(env, op);
      const kn = (lab, f, title) => this.knob({ cls: 'xs', label: lab, title, min: 0, max: f.mx, val: f.get(), set: v => { f.put(v); redraw(); } });
      const r1 = h('div', 'krow tight'); r1.append(kn('AR', op.ar, T('fm_AR')), kn('DR', op.dr, T('fm_DR')), kn('SL', op.sl, T('fm_SL')), kn('RR', op.rr, T('fm_RR')));
      const r2 = h('div', 'krow tight'); r2.append(kn('MUL', op.ml, T('fm_ML')), kn('KSL', op.ksl, T('fm_KSL')));
      if (op.tl) r2.append(kn('TL', op.tl, T('fm_TL')), kn('FB', op.fb, T('fm_FB')));
      const r3 = h('div', 'krow tight leds xs');
      for (const [k, lab, code] of [['wv', 'fm_WAVE', 'HALF'], ['am', 'fm_AM', 'AM'], ['vib', 'fm_VIB', 'VIB'], ['eg', 'fm_EG', 'EG'], ['ksr', 'fm_KSR', 'KSR']]) r3.append(this.led(code, op[k].get(), v => { op[k].put(v ? 1 : 0); }, T(lab)));
      o.append(r1, r2, r3); wrap.append(o);
      requestAnimationFrame(redraw);
    }
    m.append(wrap); return m;
  }
  /* the four-operator patch (fm4: the YM2612 and its family): the algorithm as eight pictures (the carriers, the ones
     heard, filled), feedback and the LFO; then the four operators side by side, each with its envelope drawn (attack,
     decay to the sustain level, the slope while held, release) and its knobs. A carrier's level is the note's
     loudness; a modulator's is the tone's brightness. */
  fm4Module(B, L) {
    if (!L.fm || L.fm === CS.FM4_DEF) L.fm = CS.clone(CS.FM4_DEF); else { const n = CS.fm4Norm(L.fm); Object.assign(L.fm, n); }
    const F = L.fm, opm = (this.chan() || {}).chip === 'YM2151', car = () => CS.FM4_CARRIERS[F.alg & 7];
    const m = this.mod(B, T('fm4'), null, T('fm4H'));
    // the algorithms: where each operator's output goes (1 is the top-left; a ring on 1 is its feedback)
    const POS = [[[3, 12], [13, 12], [23, 12], [33, 12]], [[5, 6], [5, 18], [17, 12], [29, 12]], [[17, 5], [5, 18], [17, 18], [29, 12]], [[5, 6], [17, 6], [17, 18], [29, 12]],
      [[8, 6], [24, 6], [8, 18], [24, 18]], [[7, 12], [25, 4], [25, 12], [25, 20]], [[7, 4], [23, 4], [23, 12], [23, 20]], [[5, 12], [14, 12], [23, 12], [32, 12]]];
    const LINK = [[[0, 1], [1, 2], [2, 3]], [[0, 2], [1, 2], [2, 3]], [[0, 3], [1, 2], [2, 3]], [[0, 1], [1, 3], [2, 3]], [[0, 1], [2, 3]], [[0, 1], [0, 2], [0, 3]], [[0, 1]], []];
    const algSvg = a => {
      const P = POS[a], C = CS.FM4_CARRIERS[a]; let g = '';
      for (const [i, j] of LINK[a]) g += `<path d="M${P[i][0] + 3} ${P[i][1]}L${P[j][0] - 3} ${P[j][1]}" class="al"/>`;
      g += `<circle cx="${P[0][0]}" cy="${P[0][1] - 4.5}" r="2" class="fb"/>`;
      P.forEach(([x, y], k) => { g += `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" rx="1.2" class="${C[k] ? 'cr' : 'md'}"/>`; });
      return `<svg viewBox="0 0 38 24" class="alg">${g}</svg>`;
    };
    const items = []; for (let a = 0; a < 8; a++) items.push({ v: a, title: T('fm4Alg') + ' ' + a, html: algSvg(a) + '<small>' + a + '</small>' });
    m.append(this.seg({ pk: 'fm.alg', cls: 'icons algs', val: F.alg, set: v => { F.alg = v; }, items }));
    const LFO = ['OFF', '3.98', '5.56', '6.02', '6.37', '6.88', '9.63', '48.1', '72.2'];
    const r0 = h('div', 'krow');
    r0.append(this.knob({ pk: 'fm.fb', cls: 'h', label: 'FB', title: T('fm_FB'), min: 0, max: 7, val: F.fb, def: 0, set: v => { F.fb = v; } }));
    r0.append(this.knob({ pk: 'fm.lfo', cls: 'h', label: 'LFO', title: T('fm4Lfo'), min: 0, max: 8, val: F.lfo, def: 0, fmt: v => (v ? LFO[v] + 'Hz' : 'OFF'), set: v => { F.lfo = v; } }));
    r0.append(this.knob({ pk: 'fm.pms', cls: 'h', label: 'PMS', title: T('fm4Pms'), min: 0, max: 7, val: F.pms, def: 0, set: v => { F.pms = v; } }));
    r0.append(this.knob({ pk: 'fm.ams', cls: 'h', label: 'AMS', title: T('fm4Ams'), min: 0, max: 3, val: F.ams, def: 0, set: v => { F.ams = v; } }));
    // the OPM's noise (the X68K): channel 8's OP4 as noise, 0 off, 1-32 its rate
    if (CS.hwOf(this.proj()) === 'x68k' || (CS.isMulti(this.proj()) && CS.unitsOf(this.proj()).some(u => u.hw === 'x68k'))) r0.append(this.knob({ pk: 'fm.ne', cls: 'h', label: 'NOISE', title: T('fm4Noise'), min: 0, max: 32, val: F.ne || 0, def: 0, fmt: v => (v ? String(v) : 'OFF'), set: v => { if (v) F.ne = v; else delete F.ne; } }));
    m.append(r0);
    const wrap = h('div', 'ops ops4');
    F.ops.forEach((o, k) => {
      const isC = car()[k], box = h('div', 'op' + (isC ? ' car' : ''));
      const hd = h('div', 'oph'); hd.append(h('b', 'opn', 'OP' + (k + 1)), h('em', 'opr', T(isC ? 'fm4Car' : 'fm4Mod'))); box.append(hd);
      const env = h('canvas', 'adsr'); box.append(env);
      const redraw = () => this.drawEnv4(env, o, isC);
      const kn = (lab, key, mx, title, x) => this.knob(Object.assign({ pk: 'fm.ops.' + k + '.' + key, cls: 'xs', label: lab, title, min: 0, max: mx, val: o[key], set: v => { o[key] = v; redraw(); } }, x || {}));
      const r1 = h('div', 'krow tight'); r1.append(kn('AR', 'ar', 31, T('fm_AR')), kn('DR', 'dr', 31, T('fm4D1')), kn('SR', 'sr', 31, T('fm4D2')), kn('RR', 'rr', 15, T('fm_RR')));
      const r2 = h('div', 'krow tight'); r2.append(kn('SL', 'sl', 15, T('fm_SL')), kn('TL', 'tl', 127, T(isC ? 'fm4TlC' : 'fm_TL')), kn('MUL', 'ml', 15, T('fm_ML'), { fmt: v => (v ? '×' + v : '×½') }), this.knob({ pk: 'fm.ops.' + k + '.dt', cls: 'xs', label: 'DT', title: T('fm4Dt'), min: -3, max: 3, val: o.dt, def: 0, fmt: v => (v > 0 ? '+' + v : String(v)), set: v => { o.dt = v; } }));
      const r3 = h('div', 'krow tight leds xs'); r3.append(kn('KS', 'ks', 3, T('fm_KSR')));
      if (opm) r3.append(kn('DT2', 'dt2', 3, T('fm4Dt2')));
      r3.append(this.led('AM', !!o.am, v => { o.am = v ? 1 : 0; }, T('fm_AM')));
      if (!opm) {   // SSG-EG: the envelope repeating (the OPN family's)
        const sg = h('select', 'ssg'); sg.title = T('fm4Ssg'); const lab = ['OFF', '╲╲╲╲', '╲___', '╲╱╲╱', '╲‾‾‾', '╱╱╱╱', '╱‾‾‾', '╱╲╱╲', '╱___'];
        lab.forEach((t, i) => { const op_ = h('option', '', t); op_.value = i ? 7 + i : 0; sg.append(op_); }); sg.value = o.ssg || 0;
        sg.onchange = () => this.app.editProj(() => { o.ssg = +sg.value; }); r3.append(sg);
      }
      box.append(r1, r2, r3); wrap.append(box);
      requestAnimationFrame(redraw);
    });
    m.append(wrap); return m;
  }
  /* the SID voice (sid.js): its waves (ANDed when several), ring and sync from the voice before, the hard restart; the
     chip's envelope (the data sheet's times); the pulse width and a sweep about it; the filter (shared by the three
     voices: a note that asks for it brings its cutoff, resonance and mode) */
  sidModule(B, L) {
    if (!L.sid || L.sid === CS.SID_DEF) L.sid = Object.assign({}, CS.SID_DEF); else Object.assign(L.sid, CS.sidNorm(L.sid));
    const S = L.sid, AT = ['2ms', '8ms', '16ms', '24ms', '38ms', '56ms', '68ms', '80ms', '.1s', '.25s', '.5s', '.8s', '1s', '3s', '5s', '8s'], DR = ['6ms', '24ms', '48ms', '72ms', '.11s', '.17s', '.2s', '.24s', '.3s', '.75s', '1.5s', '2.4s', '3s', '9s', '15s', '24s'];
    const m = this.mod(B, 'SID', null, T('sidH'));
    const r0 = h('div', 'krow'), bit = (b, v) => { S.w = (S.w & ~b) | (v ? b : 0); };
    r0.append(this.led('TRI', S.w & 1, v => bit(1, v), T('sidTri')), this.led('SAW', S.w & 2, v => bit(2, v), T('sidSaw')), this.led('PUL', S.w & 4, v => bit(4, v), T('sidPul')), this.led('NOI', S.w & 8, v => bit(8, v), T('sidNoi')));
    r0.append(this.led('RING', S.ring, v => { S.ring = v ? 1 : 0; if (v && !(S.w & 1)) S.w = 1; }, T('sidRing')), this.led('SYNC', S.sync, v => { S.sync = v ? 1 : 0; }, T('sidSync')), this.led('HR', S.hr, v => { S.hr = v ? 1 : 0; }, T('sidHr')));
    m.append(r0);
    const env = h('canvas', 'adsr'); m.append(env); const redraw = () => this.drawSidEnv(env, S); requestAnimationFrame(redraw);
    const r1 = h('div', 'krow');
    r1.append(this.knob({ pk: 'sid.a', cls: 'h', label: 'A', title: T('sidA'), min: 0, max: 15, val: S.a, def: 0, fmt: v => AT[v], set: v => { S.a = v; redraw(); } }));
    r1.append(this.knob({ pk: 'sid.d', cls: 'h', label: 'D', title: T('sidD'), min: 0, max: 15, val: S.d, def: 9, fmt: v => DR[v], set: v => { S.d = v; redraw(); } }));
    r1.append(this.knob({ pk: 'sid.s', cls: 'h', label: 'S', title: T('sidS'), min: 0, max: 15, val: S.s, def: 0, set: v => { S.s = v; redraw(); } }));
    r1.append(this.knob({ pk: 'sid.r', cls: 'h', label: 'R', title: T('sidR'), min: 0, max: 15, val: S.r, def: 4, fmt: v => DR[v], set: v => { S.r = v; redraw(); } }));
    m.append(r1);
    const r2 = h('div', 'krow');
    r2.append(this.knob({ pk: 'sid.pw', cls: 'h', label: 'PW', title: T('sidPw'), min: 0, max: 4095, step: 16, val: S.pw, def: 2048, fmt: v => Math.round(v / 40.95) + '%', set: v => { S.pw = v; } }));
    r2.append(this.knob({ pk: 'sid.pwd', cls: 'h', label: 'PWM', title: T('sidPwd'), min: 0, max: 2047, step: 16, val: S.pwd, def: 0, fmt: v => (v ? Math.round(v / 40.95) + '%' : 'OFF'), set: v => { S.pwd = v; } }));
    r2.append(this.knob({ pk: 'sid.pws', cls: 'h', label: 'RATE', title: T('sidPws'), min: 0, max: 255, val: S.pws, def: 0, fmt: v => (v ? v + 'f' : 'OFF'), set: v => { S.pws = v; } }));
    m.append(r2);
    // the filter
    const f = this.mod(B, T('sidFlt'), [this.led('ON', S.flt, v => { S.flt = v ? 1 : 0; }, T('sidFltOn'))], T('sidFltH'));
    const r3 = h('div', 'krow'), mb = (b, v) => { S.fmode = (S.fmode & ~b) | (v ? b : 0); if (!S.fmode) S.fmode = b; };
    r3.append(this.led('LP', S.fmode & 1, v => mb(1, v), T('sidLp')), this.led('BP', S.fmode & 2, v => mb(2, v), T('sidBp')), this.led('HP', S.fmode & 4, v => mb(4, v), T('sidHp')));
    f.append(r3);
    const r4 = h('div', 'krow');
    r4.append(this.knob({ pk: 'sid.fc', cls: 'h', label: 'CUT', title: T('sidCut'), min: 0, max: 2047, step: 8, val: S.fc, def: 1024, set: v => { S.fc = v; } }));
    r4.append(this.knob({ pk: 'sid.fcs', cls: 'h', label: 'SWEEP', title: T('sidSweep'), min: -64, max: 64, val: S.fcs, def: 0, fmt: v => (v > 0 ? '+' : '') + v, set: v => { S.fcs = v; } }));
    r4.append(this.knob({ pk: 'sid.res', cls: 'h', label: 'RES', title: T('sidRes'), min: 0, max: 15, val: S.res, def: 0, set: v => { S.res = v; } }));
    f.append(r4);
    const r5 = h('div', 'krow');   // the cutoff's LFO (the wobble): its height and its round
    r5.append(this.knob({ pk: 'sid.fld', cls: 'h', label: 'LFO', title: T('sidFld'), min: 0, max: 2047, step: 8, val: S.fld || 0, def: 0, fmt: v => (v ? '+' + v : 'OFF'), set: v => { S.fld = v; } }));
    r5.append(this.knob({ pk: 'sid.flr', cls: 'h', label: 'RATE', title: T('sidFlr'), min: 0, max: 255, val: S.flr || 0, def: 0, fmt: v => (v ? v + 'f' : 'OFF'), set: v => { S.flr = v; } }));
    f.append(r5);
    if (!S.flt) f.classList.add('dim');
    return m;
  }
  /* the S-DSP voice (spc.js): its sample from the PCM library (a kit: the note picks it; or the chip's noise), the
     chip's envelope (ADSR, or a fixed GAIN level), the release (the chip's 8 ms, or a GAIN fade), the echo, the pitch
     modulation from the voice before, the surround (the right side inverted) */
  spcModule(B, L) {
    if (!L.spc || L.spc === CS.SPC_DEF) L.spc = Object.assign({}, CS.SPC_DEF); else Object.assign(L.spc, CS.spcNorm(L.spc));
    const S = L.spc, lib = CS.pcmOf(this.app.proj()), hx = k => k.toString(16).toUpperCase().padStart(2, '0');
    const lb = this.smpBtns(S, lib);
    const m = this.mod(B, T('spcSmp'), lb, T('spcH'));
    const r0 = h('div', 'krow'), sel = h('select', 'spsel'); sel.title = T(S.kit ? 'spcKitBase' : 'spcSmp');
    lib.forEach((e, k) => { const o = h('option', '', hx(k) + '  ' + (e.name || 'pcm' + k) + (e.loop != null && e.loop >= 0 ? '  ⟲' : '')); o.value = k; sel.append(o); });
    if (!lib.length) { const o = h('option', '', T('pcmNone')); o.value = 0; sel.append(o); }
    sel.value = Math.min(S.smp, Math.max(0, lib.length - 1)); sel.disabled = !!S.noi || !lib.length; sel.onchange = () => this.app.editProj(() => { S.smp = +sel.value; });
    r0.append(sel, this.led('KIT', S.kit, v => { S.kit = v ? 1 : 0; if (v) S.noi = 0; }, T('spcKit')), this.led('NOISE', S.noi, v => { S.noi = v ? 1 : 0; if (v) S.kit = 0; }, T('spcNoi')));
    m.append(r0);
    const e0 = !S.noi ? lib[S.smp] : null, B0 = e0 && CS.brrOf ? CS.brrOf(e0) : null;
    if (B0) {
      const cv = h('canvas', 'spwave'); m.append(cv); requestAnimationFrame(() => this.drawBrr(cv, B0));
      const top = CS.noteName(Math.min(127, Math.floor(B0.root + 12 * Math.log2(0x3FFF * 32000 / 4096 / B0.sr))));
      m.append(h('em', 'note spinf', T(S.kit ? 'spcInfoKit' : 'spcInfo', { kb: (B0.bytes / 1024).toFixed(1), sr: (B0.sr / 1000).toFixed(1), root: CS.noteName(Math.round(B0.root)), top })));
    } else if (S.noi) m.append(h('em', 'note spinf', T('spcNoiInfo')));
    // the envelope
    const AT = a => { const r = a * 2 + 1; return r === 31 ? '0ms' : fmtS(64 * CS.SDSP_ENV_RATE[r] / 32000); };
    const fmtS = t => (t < 0.0995 ? Math.round(t * 1000) + 'ms' : t < 9.95 ? t.toFixed(t < 1 ? 2 : 1) + 's' : Math.round(t) + 's');
    const expT = (rate, from, to) => { const p = CS.SDSP_ENV_RATE[rate]; if (!p) return Infinity; let e = from, n = 0; while (e > to && n < 5000) { e -= ((e - 1) >> 8) + 1; n++; } return n * p / 32000; };
    const em = this.mod(B, T('spcEnv'), [this.led('ADSR', S.adsr, v => { S.adsr = v ? 1 : 0; }, T('spcAdsr'))], T('spcEnvH'));
    const env = h('canvas', 'adsr'); em.append(env); const redraw = () => this.drawSpcEnv(env, S); requestAnimationFrame(redraw);
    const r1 = h('div', 'krow');
    if (S.adsr) {
      r1.append(this.knob({ pk: 'spc.a', cls: 'h', label: 'A', title: T('sidA'), min: 0, max: 15, val: S.a, def: 15, fmt: AT, set: v => { S.a = v; redraw(); } }));
      r1.append(this.knob({ pk: 'spc.d', cls: 'h', label: 'D', title: T('sidD'), min: 0, max: 7, val: S.d, def: 7, fmt: v => fmtS(expT(v * 2 + 16, 0x7FF, (S.sl + 1) * 256)), set: v => { S.d = v; redraw(); } }));
      r1.append(this.knob({ pk: 'spc.sl', cls: 'h', label: 'SL', title: T('spcSl'), min: 0, max: 7, val: S.sl, def: 7, fmt: v => Math.round((v + 1) / 8 * 100) + '%', set: v => { S.sl = v; redraw(); } }));
      r1.append(this.knob({ pk: 'spc.sr', cls: 'h', label: 'SR', title: T('spcSr'), min: 0, max: 31, val: S.sr, def: 0, fmt: v => (v ? fmtS(expT(v, (S.sl + 1) * 256, 16)) : T('spcHold')), set: v => { S.sr = v; redraw(); } }));
    } else r1.append(this.knob({ pk: 'spc.gain', cls: 'h', label: 'GAIN', title: T('spcGain'), min: 0, max: 127, val: S.gain, def: 127, fmt: v => Math.round(v / 127 * 100) + '%', set: v => { S.gain = v; redraw(); } }));
    r1.append(this.knob({ pk: 'spc.rel', cls: 'h', label: 'REL', title: T('spcRel'), min: 0, max: 31, val: S.rel, def: 0, fmt: v => (v ? fmtS(expT(v, 0x7FF, 16)) : '8ms'), set: v => { S.rel = v; redraw(); } }));
    em.append(r1);
    const r2 = h('div', 'krow');
    r2.append(this.led('ECHO', S.echo, v => { S.echo = v ? 1 : 0; }, T('spcEcho')), this.led('PMOD', S.pmod, v => { S.pmod = v ? 1 : 0; }, T('spcPmod')), this.led('SURR', S.sur, v => { S.sur = v ? 1 : 0; }, T('spcSur')));
    const eb = h('button', 'tb sm', T('spcEchoSet')); eb.title = T('spcEchoSetH'); eb.onclick = () => this.app.echoDialog(); r2.append(h('span', 'sp'), eb);
    em.append(r2);
    return m;
  }
  /* the SPU's voice (psx.js): the sample (a kit: the note picks it; or the noise), as the chip holds it (SPU-ADPCM), where
     it reaches on the keyboard (its copies at a lower rate reach two octaves more); the chip's ADSR (the attack linear or
     exponential, the decay to its level, the sustain falling or rising or held, the release), each with its time; the
     reverb send, the pitch modulation from the voice before, the surround */
  psxModule(B, L) {
    if (!L.spc || L.spc === CS.SPC_DEF) L.spc = Object.assign({}, CS.SPC_DEF); else Object.assign(L.spc, CS.spcNorm(L.spc));
    if (!L.psx || L.psx === CS.PSX_DEF) L.psx = Object.assign({}, CS.PSX_DEF); else Object.assign(L.psx, CS.psxNorm(L.psx));
    const S = L.spc, P = L.psx, lib = CS.pcmOf(this.app.proj()), hx = k => k.toString(16).toUpperCase().padStart(2, '0');
    const lb = this.smpBtns(S, lib);
    const m = this.mod(B, T('spcSmp'), lb, T('psxH'));
    const r0 = h('div', 'krow'), sel = h('select', 'spsel'); sel.title = T(S.kit ? 'spcKitBase' : 'spcSmp');
    lib.forEach((e, k) => { const o = h('option', '', hx(k) + '  ' + (e.name || 'pcm' + k) + (e.loop != null && e.loop >= 0 ? '  ⟲' : '')); o.value = k; sel.append(o); });
    if (!lib.length) { const o = h('option', '', T('pcmNone')); o.value = 0; sel.append(o); }
    sel.value = Math.min(S.smp, Math.max(0, lib.length - 1)); sel.disabled = !!S.noi || !lib.length; sel.onchange = () => this.app.editProj(() => { S.smp = +sel.value; });
    r0.append(sel, this.led('KIT', S.kit, v => { S.kit = v ? 1 : 0; if (v) S.noi = 0; }, T('spcKit')), this.led('NOISE', S.noi, v => { S.noi = v ? 1 : 0; if (v) S.kit = 0; }, T('psxNoi')));
    m.append(r0);
    const e0 = !S.noi ? lib[S.smp] : null, V0 = e0 && CS.vagOf ? CS.vagOf(e0) : null;
    if (V0) {
      const cv = h('canvas', 'spwave'); m.append(cv); requestAnimationFrame(() => this.drawVag(cv, V0));
      const top = CS.noteName(Math.min(127, Math.floor(S.kit ? CS.psxTop(V0) : CS.psxTopNote(e0))));
      m.append(h('em', 'note spinf', T(S.kit ? 'spcInfoKit' : 'spcInfo', { kb: (V0.bytes / 1024).toFixed(1), sr: (V0.sr / 1000).toFixed(1), root: CS.noteName(Math.round(V0.root)), top })));
    } else if (S.noi) m.append(h('em', 'note spinf', T('psxNoiInfo')));
    // the envelope
    const fmtS = t => (!isFinite(t) ? '∞' : t < 99.5 ? Math.round(t) + 'ms' : t < 9950 ? (t / 1000).toFixed(t < 1000 ? 2 : 1) + 's' : Math.round(t / 1000) + 's');
    const em = this.mod(B, T('spcEnv'), null, T('psxEnvH'));
    const env = h('canvas', 'adsr'); em.append(env); const redraw = () => this.drawPsxEnv(env, P); requestAnimationFrame(redraw);
    const r1 = h('div', 'krow'), r2 = h('div', 'krow');
    const kn = (row, label, tip, k, min, max, fmt) => row.append(this.knob({ pk: 'psx.' + k, cls: 'h', label, title: tip, min, max, val: P[k], def: CS.PSX_DEF[k], fmt, set: v => { P[k] = v; redraw(); } }));
    kn(r1, 'AR', T('psxAr'), 'ar', 0, 127, v => (v === 127 ? '∞' : fmtS(CS.psxMs(Object.assign({}, P, { ar: v })).a)));
    kn(r1, 'DR', T('psxDr'), 'dr', 0, 15, v => fmtS(CS.psxMs(Object.assign({}, P, { dr: v })).d));
    kn(r1, 'SL', T('psxSl'), 'sl', 0, 15, v => Math.round((v + 1) / 16 * 100) + '%');
    kn(r1, 'SR', T('psxSr'), 'sr', 0, 127, v => (v === 127 ? T('spcHold') : P.sd ? fmtS(CS.psxMs(Object.assign({}, P, { sr: v })).s) : '↑' + v));
    kn(r1, 'RR', T('psxRr'), 'rr', 0, 31, v => fmtS(CS.psxMs(Object.assign({}, P, { rr: v })).r));
    em.append(r1);
    const lc = (lab, k, tip) => this.led(lab, P[k], v => { P[k] = v ? 1 : 0; redraw(); }, tip);
    r2.append(lc('A·EXP', 'am', T('psxAm')), lc('S·EXP', 'sm', T('psxSm')), lc('S↓', 'sd', T('psxSd')), lc('R·EXP', 'rm', T('psxRm')));
    em.append(r2);
    const r3 = h('div', 'krow');
    r3.append(this.led('REV', S.echo, v => { S.echo = v ? 1 : 0; }, T('psxRev')), this.led('PMOD', S.pmod, v => { S.pmod = v ? 1 : 0; }, T('psxPmod')), this.led('SURR', S.sur, v => { S.sur = v ? 1 : 0; }, T('spcSur')));
    const eb = h('button', 'tb sm', T('psxRevSet')); eb.title = T('psxRevSetH'); eb.onclick = () => this.app.reverbDialog(); r3.append(h('span', 'sp'), eb);
    em.append(r3);
    return m;
  }
  // a sample as the chip holds it (SPU-ADPCM decoded): the whole sound, its loop shaded
  drawVag(cv, Vk) {
    const g = this.fit(cv, () => this.drawVag(cv, Vk)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const n = Vk.blocks * 28, x = CS.vag.decode(Vk, n), col = this.Q.fg || '#7fd7ff';
    if (Vk.loopB >= 0) { g.fillStyle = this.Q.a(.06); const a = Vk.loopB * 28 / n * W; g.fillRect(a, 0, W - a, H); g.fillStyle = this.Q.a(.3); g.fillRect(a, 0, 1, H); }
    g.strokeStyle = col; g.beginPath();
    for (let px = 0; px < W; px++) { const i0 = Math.floor(px / W * n), i1 = Math.max(i0 + 1, Math.floor((px + 1) / W * n)); let lo = 0, hi = 0; for (let i = i0; i < i1; i++) { const v = x[i] / 32768; if (v < lo) lo = v; if (v > hi) hi = v; } g.moveTo(px + 0.5, H / 2 - hi * H * 0.46); g.lineTo(px + 0.5, H / 2 - lo * H * 0.46 + 1); }
    g.stroke();
  }
  // the SPU's envelope as a picture (the chip's own steps): held for the attack and decay and a while, then let go
  drawPsxEnv(cv, P) {
    const g = this.fit(cv, () => this.drawPsxEnv(cv, P)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const t = CS.psxMs(P), lim = 4000, hold = Math.min(lim, (isFinite(t.a) ? t.a : lim) + (isFinite(t.d) ? t.d : 0) + 350), rel = Math.min(lim, isFinite(t.r) ? t.r + 60 : lim);
    const every = Math.max(1, Math.round((hold + rel) * 44.1 / 400)), pts = CS.psxCurve(P, Math.round(hold * 44.1), Math.round(rel * 44.1), every), kx = Math.round(hold * 44.1 / every);
    const sx = (W - 8) / pts.length, y = v => H - 4 - (H - 9) * v / 0x7FFF;
    const col = this.Q.fg || '#9db4ff';
    g.beginPath(); g.moveTo(4, H - 4); pts.forEach((v, i) => g.lineTo(4 + i * sx, y(v))); g.lineTo(4 + pts.length * sx, H - 4); g.closePath();
    const gr = g.createLinearGradient(0, 5, 0, H - 4); gr.addColorStop(0, col + '66'); gr.addColorStop(1, col + '08'); g.fillStyle = gr; g.fill();
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); pts.forEach((v, i) => (i ? g.lineTo(4 + i * sx, y(v)) : g.moveTo(4, y(v)))); g.stroke(); g.lineWidth = 1;
    g.fillStyle = this.Q.a(.18); g.fillRect(4 + kx * sx, 5, 1, H - 9);
  }
  /* Paula's channel (paula.js): the sample (or a kit: the note picks it), as the chip holds it (signed bytes), where it
     reaches on the keyboard; no envelope of its own (the volume macro is one) */
  paulaModule(B, L) {
    if (!L.spc || L.spc === CS.SPC_DEF) L.spc = Object.assign({}, CS.SPC_DEF); else Object.assign(L.spc, CS.spcNorm(L.spc));
    const S = L.spc, lib = CS.pcmOf(this.app.proj()), hx = k => k.toString(16).toUpperCase().padStart(2, '0');
    const lb = this.smpBtns(S, lib);
    const m = this.mod(B, T('spcSmp'), lb, T('amgH'));
    const r0 = h('div', 'krow'), sel = h('select', 'spsel'); sel.title = T(S.kit ? 'spcKitBase' : 'spcSmp');
    lib.forEach((e, k) => { const o = h('option', '', hx(k) + '  ' + (e.name || 'pcm' + k) + (e.loop != null && e.loop >= 0 ? '  ⟲' : '')); o.value = k; sel.append(o); });
    if (!lib.length) { const o = h('option', '', T('pcmNone')); o.value = 0; sel.append(o); }
    sel.value = Math.min(S.smp, Math.max(0, lib.length - 1)); sel.disabled = !lib.length; sel.onchange = () => this.app.editProj(() => { S.smp = +sel.value; });
    r0.append(sel, this.led('KIT', S.kit, v => { S.kit = v ? 1 : 0; }, T('spcKit')));
    m.append(r0);
    const e0 = lib[S.smp], P0 = e0 && CS.paulaOf ? CS.paulaOf(e0) : null;
    if (P0) {
      const cv = h('canvas', 'spwave'); m.append(cv); requestAnimationFrame(() => this.drawPaula(cv, P0));
      const top = CS.noteName(Math.min(127, Math.floor(CS.paulaTop(e0))));
      m.append(h('em', 'note spinf', T(S.kit ? 'spcInfoKit' : 'spcInfo', { kb: (P0.bytes / 1024).toFixed(1), sr: (P0.sr / 1000).toFixed(1), root: CS.noteName(Math.round(P0.root)), top })));
    }
    m.append(h('em', 'note spinf', T('amgEnv')));
    return m;
  }
  drawPaula(cv, P) {
    const g = this.fit(cv, () => this.drawPaula(cv, P)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const n = P.len, x = P.d, col = this.Q.fg || '#7fd7ff';
    if (P.ls >= 0) { g.fillStyle = this.Q.a(.06); const a = P.ls / n * W; g.fillRect(a, 0, W - a, H); g.fillStyle = this.Q.a(.3); g.fillRect(a, 0, 1, H); }
    g.strokeStyle = col; g.beginPath();
    for (let px = 0; px < W; px++) { const i0 = Math.floor(px / W * n), i1 = Math.max(i0 + 1, Math.floor((px + 1) / W * n)); let lo = 0, hi = 0; for (let i = i0; i < i1 && i < n; i++) { const v = x[i] / 128; if (v < lo) lo = v; if (v > hi) hi = v; } g.moveTo(px + 0.5, H / 2 - hi * H * 0.46); g.lineTo(px + 0.5, H / 2 - lo * H * 0.46 + 1); }
    g.stroke();
  }
  // a sample as the chip holds it (BRR decoded): the whole sound, its loop shaded
  drawBrr(cv, Bk) {
    const g = this.fit(cv, () => this.drawBrr(cv, Bk)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const n = Bk.blocks * 16, x = CS.brr.decode(Bk, n), col = this.Q.fg || '#7fd7ff';
    if (Bk.loopB >= 0) { g.fillStyle = this.Q.a(.06); const a = Bk.loopB * 16 / n * W; g.fillRect(a, 0, W - a, H); g.fillStyle = this.Q.a(.3); g.fillRect(a, 0, 1, H); }
    g.strokeStyle = col; g.beginPath();
    for (let px = 0; px < W; px++) { const i0 = Math.floor(px / W * n), i1 = Math.max(i0 + 1, Math.floor((px + 1) / W * n)); let lo = 0, hi = 0; for (let i = i0; i < i1; i++) { const v = x[i] / 32768; if (v < lo) lo = v; if (v > hi) hi = v; } g.moveTo(px + 0.5, H / 2 - hi * H * 0.46); g.lineTo(px + 0.5, H / 2 - lo * H * 0.46 + 1); }
    g.stroke();
  }
  // the S-DSP's envelope as the chip runs it (its steps and rates), held for a while, then the release
  drawSpcEnv(cv, S) {
    const g = this.fit(cv, () => this.drawSpcEnv(cv, S)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const R = CS.SDSP_ENV_RATE, pts = []; let e = 0, t = 0, mode = 0; const dt = 32;   // (32 samples a point: 1 ms)
    const run = (until, rel) => {
      while (t < until) {
        for (let k = 0; k < dt; k++) {
          if (rel) { if (S.rel) { const p = R[S.rel]; if ((t + k) % p === 0) e -= ((e - 1) >> 8) + 1; } else e -= 8; }
          else if (!S.adsr) e = S.gain << 4;
          else if (mode === 0) { const r = S.a * 2 + 1; if ((t + k) % R[r] === 0) e += r === 31 ? 1024 : 32; if (e >= 0x7E0) { e = Math.min(e, 0x7FF); mode = 1; } }
          else if (mode === 1) { if ((t + k) % R[S.d * 2 + 16] === 0) e -= ((e - 1) >> 8) + 1; if ((e >> 8) <= S.sl) mode = 2; }
          else if (S.sr && (t + k) % R[S.sr] === 0) e -= ((e - 1) >> 8) + 1;
          e = Math.max(0, Math.min(0x7FF, e));
        }
        t += dt; pts.push(e);
      }
    };
    const hold = 32000 * Math.min(3, Math.max(0.35, S.adsr ? 64 * (R[S.a * 2 + 1] || 0) / 32000 + 0.5 : 0.4)); run(hold, false); const kx = pts.length; run(hold + 32000 * (S.rel ? 1.6 : 0.05), true);
    const sx = (W - 8) / pts.length, y = v => H - 4 - (H - 9) * v / 0x7FF;
    const col = this.Q.fg || '#b68cff';
    g.beginPath(); g.moveTo(4, H - 4); pts.forEach((v, i) => g.lineTo(4 + i * sx, y(v))); g.lineTo(4 + pts.length * sx, H - 4); g.closePath();
    const gr = g.createLinearGradient(0, 5, 0, H - 4); gr.addColorStop(0, col + '66'); gr.addColorStop(1, col + '08'); g.fillStyle = gr; g.fill();
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); pts.forEach((v, i) => (i ? g.lineTo(4 + i * sx, y(v)) : g.moveTo(4, y(v)))); g.stroke(); g.lineWidth = 1;
    g.fillStyle = this.Q.a(.18); g.fillRect(4 + kx * sx, 5, 1, H - 9);
  }
  // the SID's envelope as a picture: the attack (straight), the decay to the sustain level and the release (both curved)
  drawSidEnv(cv, S) {
    const g = this.fit(cv, () => this.drawSidEnv(cv, S)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const R = CS.SID_RATE, sec = r => R[r] * 256 / CS.SID_CLOCK, ta = sec(S.a), td = sec(S.d) * 3, tr = sec(S.r) * 3, hold = 0.25 * Math.max(0.15, ta + td);
    const tot = ta + Math.min(td, 4) + hold + Math.min(tr, 4), sx = (W - 8) / tot, yTop = 5, yBot = H - 4, ys = yTop + (yBot - yTop) * (1 - S.s / 15);
    const pts = [[4, yBot], [4 + ta * sx, yTop]]; let x = 4 + ta * sx;
    for (let k = 1; k <= 16; k++) { const u = k / 16; pts.push([x + Math.min(td, 4) * u * sx, ys + (yTop - ys) * Math.exp(-4 * u)]); }
    x += Math.min(td, 4) * sx; pts.push([x + hold * sx, ys]); x += hold * sx; const kx = x;
    for (let k = 1; k <= 16; k++) { const u = k / 16; pts.push([x + Math.min(tr, 4) * u * sx, yBot + (ys - yBot) * Math.exp(-4 * u)]); }
    const col = this.Q.fg || '#b68cff';
    g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.lineTo(pts[pts.length - 1][0], yBot); g.closePath();
    const gr = g.createLinearGradient(0, yTop, 0, yBot); gr.addColorStop(0, col + '66'); gr.addColorStop(1, col + '08'); g.fillStyle = gr; g.fill();
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); g.lineWidth = 1;
    g.fillStyle = this.Q.a(.18); g.fillRect(kx, yTop, 1, yBot - yTop);   // the gate let go
  }
  // a four-operator envelope: attack (AR), decay to SL (DR), the slope while held (SR), release (RR); a modulator's at
  // its depth (TL), a carrier's at full height
  drawEnv4(cv, o, isC) {
    const g = this.fit(cv, () => this.drawEnv4(cv, o, isC)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const t = (r, k) => (r <= 0 ? 1.6 : Math.min(1.6, k * Math.pow(2, -r / 4)));   // seconds-ish, longer for slower rates
    const yTop = 5, yBot = H - 4, top = yTop + (isC ? 0 : (yBot - yTop) * Math.min(1, o.tl / 64)), ys = top + (yBot - top) * Math.min(1, o.sl / 15);
    const parts = [t(o.ar, 6) * 0.6, t(o.dr, 8), 0.7, t(o.rr * 2 + 1, 8)], tot = parts.reduce((a, b) => a + b, 0), sx = (W - 8) / tot;
    const fallSus = o.sr ? Math.min(1, 0.7 / t(o.sr, 8)) : 0;
    let x = 4; const pts = [[x, yBot]];
    x += parts[0] * sx; pts.push([x, o.ar ? top : yBot]);
    x += parts[1] * sx; pts.push([x, o.ar ? (o.dr ? ys : top) : yBot]);
    x += parts[2] * sx; const y3 = o.ar ? pts[2][1] + (yBot - pts[2][1]) * fallSus : yBot; pts.push([x, y3]);
    x += parts[3] * sx; pts.push([x, yBot]);
    const col = (isC ? this.Q.fg : this.Q.fg2) || (isC ? '#b68cff' : '#4fd6ff');
    g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath();
    const gr = g.createLinearGradient(0, yTop, 0, yBot); gr.addColorStop(0, col + '66'); gr.addColorStop(1, col + '08'); g.fillStyle = gr; g.fill();
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); g.lineWidth = 1;
    g.fillStyle = this.Q.a(.18); g.fillRect(pts[3][0], yTop, 1, yBot - yTop);   // the key-off point
  }
  // an operator's envelope as a picture: attack up, decay to the sustain level, a held stretch (if sustained), release
  drawAdsr(cv, op) {
    const g = this.fit(cv, () => this.drawAdsr(cv, op)), W = cv._w, H = cv._h; g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const tm = r => r === 0 ? 1 : 0.06 + (15 - r) / 15;   // longer for slower rates (0 = never)
    const ar = op.ar.get(), dr = op.dr.get(), sl = op.sl.get(), rr = op.rr.get(), sus = op.eg.get();
    const parts = [tm(ar) * (ar === 0 ? 1.2 : 1), tm(dr), sus ? 0.6 : 0.25, tm(rr)], tot = parts.reduce((a, b) => a + b, 0), sx = (W - 8) / tot;
    const yTop = 5, yBot = H - 4, ys = yTop + (yBot - yTop) * sl / 15;
    let x = 4; const pts = [[x, yBot]];
    x += parts[0] * sx; pts.push([x, ar === 0 ? yBot : yTop]);
    x += parts[1] * sx; pts.push([x, ar === 0 ? yBot : dr === 0 ? yTop : ys]);
    x += parts[2] * sx; pts.push([x, ar === 0 ? yBot : sus ? pts[2][1] : Math.min(yBot, pts[2][1] + (yBot - pts[2][1]) * 0.35)]);
    x += parts[3] * sx; pts.push([x, rr === 0 && sus ? pts[3][1] : yBot]);
    const col = this.Q.fg || '#b68cff';
    g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.lineTo(pts[pts.length - 1][0], yBot); g.closePath();
    const gr = g.createLinearGradient(0, yTop, 0, yBot); gr.addColorStop(0, col + '66'); gr.addColorStop(1, col + '08'); g.fillStyle = gr; g.fill();
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); g.lineWidth = 1;
    g.fillStyle = this.Q.a(.18); g.fillRect(pts[3][0], yTop, 1, yBot - yTop);   // the key-off point
  }
  // FDS / N163: the wave as an LCD you draw on, the zone's waves as tabs, shapes to start from; the FDS modulator
  waveModule(B, kind, L) {
    const ed = f => this.app.editProj(f);
    // GB / PC Engine / SCC: always 32 steps (0-15 / 0-31 / a signed byte, kept as 0-255)
    const fds = kind === 'fds', pc = kind === 'pcewave', sc = kind === 'sccwave', kw = kind === 'kwave', gb = kind === 'gbwave' || kw || pc || sc, key = fds ? 'fdsw' : 'nw', top = fds ? 63 : pc ? 31 : sc ? 255 : 15;
    if (!L[key] || !L[key].length) L[key] = [(fds ? CS.FDS_WAVE : pc ? CS.PCE_WAVE : sc ? CS.SCC_WAVE : gb ? CS.GB_WAVE : CS.N163_WAVE).slice()];
    const W = L[key]; this.S.wave = Math.min(this.S.wave || 0, W.length - 1); const wi = this.S.wave;
    const tabs = h('div', 'wl');
    W.forEach((_, k) => { const b = h('button', 'wt' + (k === wi ? ' on' : ''), String(k)); b.onclick = () => { this.S.wave = k; this.renderEditor(); }; tabs.append(b); });
    const add = h('button', 'wt', '+'); add.title = T('addWave'); if (kw && W.length >= 8) add.disabled = true; add.onclick = () => ed(() => { W.push(W[wi].slice()); this.S.wave = W.length - 1; });
    const rm = h('button', 'wt', '−'); rm.title = T('delWave'); rm.disabled = W.length <= 1; rm.onclick = () => ed(() => { W.splice(wi, 1); this.S.wave = Math.max(0, wi - 1); });
    tabs.append(add, rm);
    const m = this.mod(B, T('waves'), [tabs], pc ? T('pceWaveH') : sc ? T('sccWaveH') : kw ? T('kwWaveH') : gb ? T('gbWaveH') : null);
    if (sc && this.chan().nid === 'K5') m.append(h('small', 'warn', T('sccK5')));   // the SCC's fifth voice reads the fourth's wave
    if (pc) {   // the PC Engine's CH5-6 play noise instead of the wave (the note sets its rate)
      const r = h('div', 'krow'); r.append(this.led('NOISE', !!L.noi, v => { L.noi = v; }, T('pceNoi')));
      const ch = this.chan(); if (L.noi && ch.idx < 4) r.append(h('small', 'warn', T('pceNoiCh')));
      m.append(r);
    }
    const cv = h('canvas', 'wave'); m.append(cv); const G = { cv, arr: () => L[key][this.S.wave], top, signed: sc }; this.waveG = G; this.bindWave(G);
    const pr = h('div', 'wpre');
    const shapes = [['sine', i => Math.sin(2 * Math.PI * i), 'M2 12C5 2 8 2 12 12S19 22 22 12'], ['tri', i => 1 - 4 * Math.abs(Math.round(i - 0.25) - (i - 0.25)), 'M2 12L7 4L17 20L22 12'], ['saw', i => 2 * i - 1, 'M2 20L22 4V20'], ['square', i => i < 0.5 ? 1 : -1, 'M2 5H12V19H22'], ['pulse', i => i < 0.25 ? 1 : -1, 'M2 5H7V19H22']];
    for (const [nm, fn, d] of shapes) {
      const b = h('button', 'shp', `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`); b.title = T('w_' + nm);
      b.onclick = () => ed(() => { const a = L[key][this.S.wave], n = a.length; for (let i = 0; i < n; i++) a[i] = Math.max(0, Math.min(top, Math.round(top / 2 + top / 2 * fn(i / n)))); }); pr.append(b);
    }
    const inv = h('button', 'shp', '<svg viewBox="0 0 24 24"><path d="M12 3V21M5 8L12 3L19 8M5 16L12 21L19 16"/></svg>'); inv.title = T('w_flip');
    inv.onclick = () => ed(() => { const a = L[key][this.S.wave]; for (let i = 0; i < a.length; i++) a[i] = top - a[i]; }); pr.append(inv);
    const sm = h('button', 'shp', '<svg viewBox="0 0 24 24"><path d="M2 14C6 14 6 8 10 8S14 16 18 16S22 12 22 12"/></svg>'); sm.title = T('w_smooth');
    sm.onclick = () => ed(() => { const a = L[key][this.S.wave], n = a.length, o = a.slice(); for (let i = 0; i < n; i++) a[i] = Math.round((o[(i + n - 1) % n] + 2 * o[i] + o[(i + 1) % n]) / 4); }); pr.append(sm);
    if (!fds && !gb) {   // the GB's wave is always 32 steps
      const n = W[wi].length, nc = CS.n163Count(this.proj().chips) || 4, room = Math.floor((128 - 8 * nc) / nc) * 2 & ~3;
      const lens = []; for (let k = 4; k <= 64; k += 4) lens.push(k);
      const s = h('select'); lens.forEach(k => { const o = h('option', '', k + (k > room ? ' ' + T('tooLong') : '')); o.value = k; s.append(o); }); s.value = n;
      s.onchange = () => ed(() => { const v = +s.value; for (const a of W) { const o = a.slice(); a.length = v; for (let i = 0; i < v; i++) a[i] = o[Math.floor(i * o.length / v)]; } });
      s.title = T('waveLen'); s.className = 'wlen'; pr.append(h('span', 'sp'), s);
    }
    m.append(pr);
    requestAnimationFrame(() => this.drawWave(G));
    if (!fds) return m;
    const mo = L.fmod || { tab: CS.FDS_MOD.slice(), depth: 0, rate: 16, rel: true, delay: 0 };
    const set = f => { if (!L.fmod) L.fmod = mo; f(); };
    const mm = this.mod(B, T('fdsMod'), null, T('modHelp')), r = h('div', 'krow');
    r.append(this.knob({ pk: 'fmod.depth', cls: 'h', label: T('modDepth'), min: 0, max: 63, val: mo.depth | 0, def: 0, set: v => set(() => { mo.depth = v; }) }));
    r.append(mo.rel ? this.knob({ cls: 'h', label: T('modRate'), title: T('modRatio'), min: 1, max: 64, val: mo.rate || 16, def: 16, fmt: v => '×' + +(v / 16).toFixed(3), set: v => set(() => { mo.rate = v; }) })
      : this.knob({ pk: 'fmod.rate', cls: 'h', label: T('modRate'), min: 0, max: 4095, val: mo.rate | 0, def: 200, set: v => set(() => { mo.rate = v; }) }));
    r.append(this.knob({ pk: 'fmod.delay', cls: 'h', label: T('modDelay'), min: 0, max: 60, val: mo.delay | 0, def: 0, fmt: v => v + 'f', set: v => set(() => { mo.delay = v; }) }));
    r.append(this.led('REL', mo.rel, v => set(() => { mo.rel = v; mo.rate = v ? 16 : 200; }), T('modRel')));
    mm.append(r);
    const mc = h('canvas', 'wave mod'); mm.append(mc);
    const MG = { cv: mc, arr: () => mo.tab, top: 7, mod: true, set }; this.modG = MG; this.bindWave(MG);
    requestAnimationFrame(() => this.drawWave(MG));
    return m;
  }
  drawWave(G) {
    const g = this.fit(G.cv, () => this.drawWave(G)), W = G.cv._w, H = G.cv._h, a = G.arr(), n = a.length, I = this.inst();
    g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const sw = (W - 4) / n;
    if (G.mod) {   // the modulator's steps: 0 +1 +2 +4 reset -4 -2 -1, drawn as bars from the middle, and the counter they walk
      const D = [0, 1, 2, 4, 0, -4, -2, -1], mid = H / 2;
      g.fillStyle = this.Q.a(.14); g.fillRect(0, Math.round(mid), W, 1);
      let c = 0; const path = [];
      for (let i = 0; i < n; i++) {
        const v = a[i] & 7, x = 2 + i * sw, y = mid - D[v] * (H / 2 - 4) / 4;
        g.fillStyle = v === 4 ? '#ff9d6b' : this.Q.bar || I.color; g.fillRect(x, Math.min(y, mid), Math.max(1, sw - 1), Math.max(1.5, Math.abs(mid - y)));
        c = v === 4 ? 0 : c + D[v]; path.push([x + sw / 2, c]);
      }
      const mx = Math.max(4, ...path.map(p => Math.abs(p[1])));
      g.strokeStyle = this.Q.a(.7); g.lineWidth = 1.2; g.beginPath(); path.forEach(([x, c2], i) => { const y = mid - c2 / mx * (H / 2 - 3); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.lineWidth = 1;
      return;
    }
    g.fillStyle = this.Q.a(.06); for (let k = 1; k < 4; k++) g.fillRect(0, Math.round(k * H / 4), W, 1);
    // a signed wave (the SCC's) stands on its zero line, the others on the floor
    const y0 = G.signed ? 2 + (1 - 128 / G.top) * (H - 4) : H - 2;
    if (G.signed) { g.fillStyle = this.Q.a(.22); g.fillRect(0, Math.round(y0), W, 1); }
    for (let i = 0; i < n; i++) { const v = a[i], x = 2 + i * sw, y = 2 + (1 - v / G.top) * (H - 4); g.fillStyle = this.Q.bar || I.color; g.fillRect(x, Math.min(y, y0), Math.max(1, sw - (sw > 4 ? 1 : 0)), Math.max(1, Math.abs(y0 - y))); }
  }
  bindWave(G) {
    const cv = G.cv; let last = null;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const at = e => { const a = G.arr(), n = a.length, i = Math.max(0, Math.min(n - 1, Math.floor((e.offsetX - 2) / ((cv._w - 4) / n))));
      if (G.mod) { const D = [0, 1, 2, 4, 0, -4, -2, -1], mid = cv._h / 2, d = (mid - e.offsetY) / ((cv._h / 2 - 4) / 4); let best = 0, bd = 1e9; D.forEach((x, k) => { if (k === 4) return; const dd = Math.abs(x - d); if (dd < bd) { bd = dd; best = k; } }); return { i, v: e.button === 2 ? 4 : best }; }
      return { i, v: e.button === 2 ? Math.round(G.top / 2) : Math.max(0, Math.min(G.top, Math.round((1 - (e.offsetY - 2) / (cv._h - 4)) * G.top))) }; };
    const put = p => { const a = G.arr(); if (G.set) G.set(() => {}); const f = last ? Math.min(last.i, p.i) : p.i, t = last ? Math.max(last.i, p.i) : p.i;
      for (let k = f; k <= t; k++) a[k] = last && !G.mod && t > f ? Math.round(last.v + (p.v - last.v) * (k - last.i) / (p.i - last.i || 1)) : p.v; last = p; this.drawWave(G); this.app.instTouched(); };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); this.app.beginInst(); last = null; this.btn = e.button; put(at(e)); });
    cv.addEventListener('pointermove', e => { if (last) { const p = at(Object.assign({}, { offsetX: e.offsetX, offsetY: e.offsetY, button: this.btn })); put(p); } });
    cv.addEventListener('pointerup', () => { if (!last) return; last = null; this.app.commitInst(this); });
  }
  /* ---------- velocity zones ---------- */
  drawZones() {
    const cv = this.zones; if (!cv) return; const g = this.fit(cv, () => { if (this.zones === cv) this.drawZones(); }), I = this.inst(), W = cv._w, H = cv._h;
    g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const xv = v => 6 + v / 127 * (W - 12);
    const Ls = I.layers, nl = Ls.length;
    Ls.forEach((L, k) => {
      const a = L.from, b = k + 1 < nl ? Ls[k + 1].from : 128, sh = nl > 1 ? -0.35 + 0.7 * k / (nl - 1) : 0;
      const x0 = xv(a), x1 = xv(b);
      const zc = this.Q.bar || I.color; g.fillStyle = k === this.S.layer ? shade(zc, sh) : rgba(zc, 0.28 + 0.15 * k / Math.max(1, nl - 1));
      g.fillRect(x0, 6, x1 - x0 - 1, H - 22);
      g.fillStyle = k === this.S.layer ? (this.Q.bar ? this.Q.bg : '#0b0f15') : this.Q.tx; g.font = '700 14px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle';
      if (x1 - x0 > 26) g.fillText((L.name || '#' + (k + 1)).slice(0, Math.floor((x1 - x0) / 7)), x0 + 5, 6 + (H - 22) / 2);
      if (k > 0) { g.fillStyle = this.Q.hi; g.fillRect(x0 - 1.5, 2, 3, H - 14); }
    });
    // an instrument being dragged over the map: the zone it would land in, and the velocity it would split at
    if (this.dropV != null) {
      let k = 0; for (let i = 0; i < nl; i++) if (this.dropV >= Ls[i].from) k = i;
      const x0 = xv(Ls[k].from), x1 = xv(k + 1 < nl ? Ls[k + 1].from : 128), x = xv(this.dropV);
      g.strokeStyle = this.Q.hi; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(x0 + 1, 7, x1 - x0 - 3, H - 24); g.setLineDash([]);
      g.fillStyle = '#5ee0c0'; g.fillRect(x - 1, 2, 2, H - 14); g.lineWidth = 1;
    }
    // the velocity → volume curve of the selected zone
    this.drawCurve(g);
    g.fillStyle = this.Q.mu; g.font = '600 10.5px JetBrains Mono, monospace'; g.textBaseline = 'alphabetic';
    for (const v of [0, 32, 64, 96, 127]) { if (Ls.some((L, k) => k > 0 && Math.abs(L.from - v) < 12)) continue; g.fillText(String(v), Math.min(W - 18, xv(v) - 4), H - 3); }
    for (let k = 1; k < nl; k++) { g.fillStyle = this.Q.tx; g.fillText(String(Ls[k].from), xv(Ls[k].from) - 6, H - 3); }
  }
  drawCurve(g) {
    const cv = this.zones; if (!cv) return; g = g || this.fit(cv); const I = this.inst(), L = this.layer(); if (L.velVol === false) return;
    const W = cv._w, H = cv._h, xv = v => 6 + v / 127 * (W - 12);
    g.strokeStyle = this.Q.a(.55); g.lineWidth = 1.2; g.beginPath();
    for (let v = 0; v <= 127; v += 3) { const y = 6 + (H - 22) * (1 - CS.velVol(v, L.curve || 1) / 15); if (v) g.lineTo(xv(v), y); else g.moveTo(xv(v), y); }
    g.stroke(); g.lineWidth = 1;
    if (!g._full) {}
  }
  bindZones(cv) {
    let drag = null;
    const vAt = e => Math.max(0, Math.min(127, Math.round((e.offsetX - 6) / (cv._w - 12) * 127)));
    cv.addEventListener('pointerdown', e => {
      const I = this.inst(), v = vAt(e), Ls = I.layers;
      for (let k = 1; k < Ls.length; k++) { const x = 6 + Ls[k].from / 127 * (cv._w - 12); if (Math.abs(e.offsetX - x) < 6) { cv.setPointerCapture(e.pointerId); this.app.beginInst(); drag = k; return; } }
      let k = 0; for (let i = 0; i < Ls.length; i++) if (v >= Ls[i].from) k = i;
      this.S.layer = k; this.renderEditor(); this.app.layerPicked();
    });
    cv.addEventListener('pointermove', e => {
      const I = this.inst(); if (drag == null) { let near = false; for (let k = 1; k < I.layers.length; k++) { const x = 6 + I.layers[k].from / 127 * (cv._w - 12); if (Math.abs(e.offsetX - x) < 6) near = true; } cv.style.cursor = near ? 'ew-resize' : 'pointer'; return; }
      const Ls = I.layers, lo = Ls[drag - 1].from + 1, hi = drag + 1 < Ls.length ? Ls[drag + 1].from - 1 : 127;
      Ls[drag].from = Math.max(lo, Math.min(hi, vAt(e))); this.drawZones(); this.app.instTouched();
    });
    cv.addEventListener('pointerup', () => { if (drag != null) { drag = null; this.app.commitInst(this); } });
    // an instrument from the list dropped here: a zone takes its sound (replaced, or a new zone split off at the velocity)
    cv.addEventListener('dragover', e => { if (this.dragInst == null) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; const v = vAt(e); if (v !== this.dropV) { this.dropV = v; this.drawZones(); } });
    cv.addEventListener('dragleave', () => { if (this.dropV != null) { this.dropV = null; this.drawZones(); } });
    cv.addEventListener('drop', e => { if (this.dragInst == null) return; e.preventDefault(); e.stopPropagation(); const src = this.dragInst, v = vAt(e); this.dragInst = null; this.dropV = null; this.drawZones(); this.dropOnZones(src, v, e.clientX, e.clientY); });
  }
  // the choices for an instrument dropped on the map at velocity v: replace the zone there, or split it at v and put
  // the sound above or below
  dropOnZones(src, v, cx, cy) {
    const P = this.app.proj(), I = this.inst(), J = P.insts[src]; if (!I || !J) return;
    const Ls = I.layers; let k = 0; for (let i = 0; i < Ls.length; i++) if (v >= Ls[i].from) k = i;
    const a = Ls[k].from, b = k + 1 < Ls.length ? Ls[k + 1].from : 128, cut = Math.max(a + 1, Math.min(b - 1, v));
    const JL = J.layers[CS.layerOf(J, v)], name = (J.name + (J.layers.length > 1 && JL.name ? ' ' + JL.name : '')).slice(0, 16);
    const zone = Ls[k].name || '#' + (k + 1);
    const take = from => { const c = CS.clone(JL); c.from = from; c.name = name; return c; };
    const m = document.getElementById('menu'); m.innerHTML = '';
    const item = (label, fn, off) => { const btn = h('button', 'row', '<span>' + label + '</span>'); btn.disabled = !!off; btn.onclick = () => { m.hidden = true; fn(); }; m.append(btn); };
    const esc = x => String(x).replace(/[<&]/g, c => (c === '<' ? '&lt;' : '&amp;'));
    m.append(h('div', 'mh', esc(J.name) + ' → ' + esc(I.name)));
    item(T('layReplace', { z: esc(zone) }), () => this.app.editProj(() => { Ls[k] = take(a); this.S.layer = k; }));
    item(T('layAbove', { v: cut }), () => this.app.editProj(() => { Ls.splice(k + 1, 0, take(cut)); this.S.layer = k + 1; }), b - a < 2);
    item(T('layBelow', { v: cut }), () => this.app.editProj(() => { const c = take(a); Ls[k].from = cut; Ls.splice(k, 0, c); this.S.layer = k; }), b - a < 2);
    m.style.left = m.style.top = '0px'; m.hidden = false; const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(innerWidth - r.width - 8, cx - 20)) + 'px'; m.style.top = Math.max(4, Math.min(innerHeight - r.height - 8, cy + 8)) + 'px';
  }
  splitLayer() {
    const I = this.inst(), k = this.S.layer, Ls = I.layers, a = Ls[k].from, b = k + 1 < Ls.length ? Ls[k + 1].from : 128;
    if (b - a < 2) return;
    this.app.editProj(() => { const c = CS.clone(Ls[k]); c.from = Math.round((a + b) / 2); c.name = (Ls[k].name || 'Zone') + ' +'; Ls.splice(k + 1, 0, c); this.S.layer = k + 1; });
  }
  removeLayer() {
    const I = this.inst(), k = this.S.layer; if (I.layers.length <= 1) return;
    this.app.editProj(() => { const f = I.layers[k].from; I.layers.splice(k, 1); if (k === 0) I.layers[0].from = 0; else if (k < I.layers.length && k > 0) { /* the zone above takes the room */ } this.S.layer = Math.max(0, k - 1); if (k === 0) I.layers[0].from = 0; void f; });
  }
  /* ---------- the note inspector ---------- */
  /* the notes picked: every setting (velocity, instrument, length, vibrato, portamento, slides, fine pitch, sweep,
     DPCM start, retrigger, pan, duty, slur and the actions). [12-17 こあ「ノート情報はポルタメントなどをよく使うので
     設定項目は減らさない」] It lives in the inspector's note section (insp.js calls this with its box, B0); the side
     panel's own box stays hidden. */
  renderNote(B0) {
    if (!B0) { this.noteBox.hidden = true; if (this.app.insp) this.app.insp.note(); return; }
    const B = B0; const S = this.S, sel = [...S.sel], P = this.proj();
    if (!sel.length) return;
    const one = sel.length === 1 ? sel[0] : null, ch = this.chan();
    const grid = h('div', 'ngrid');
    const field = (lab, el) => { const w = h('label', 'nf'); w.append(h('span', '', lab), el); grid.append(w); return el; };
    // [12-17 こあ「ノート情報もクオンタイズの指針に合わせる」] values as the inspector's fields (blank while unset, dragged
    // up and down, the up / down mark at the right end): insp.js num
    const num = (v, min, max, f, o2) => this.app.insp.num(Object.assign({ val: v === '' ? null : v, min, max, def: 0, px: 6, fmt: x => String(x),
      start: () => this.app.begin(), set: x => { sel.forEach(n => f(n, x)); this.app.touched(); }, end: () => { this.app.commit(); this.app.roll.dirty = true; } }, o2 || {}));
    const same = f => { const a = f(sel[0]); return sel.every(n => f(n) === a) ? a : ''; };
    // velocity: a slider that shows the zone it falls in
    const vw = h('div', 'nvel'); const vr = h('input'); vr.type = 'range'; vr.min = 0; vr.max = 127; vr.value = same(n => n.v) === '' ? 100 : sel[0].v;
    const vl = h('b', '', String(vr.value)); const vz = h('em', '', '');
    const zoneName = v => { const I = P.insts[sel[0].i]; if (!I) return ''; const L = I.layers[CS.layerOf(I, v)]; return L.name || ''; };
    vz.textContent = zoneName(+vr.value);
    vr.oninput = () => { vl.textContent = vr.value; vz.textContent = zoneName(+vr.value); sel.forEach(n => { n.v = +vr.value; }); this.app.touched(); };
    vr.onpointerdown = e => { this.app.begin(); if (e.altKey && e.button === 0) { e.preventDefault(); vr.value = 100; vr.oninput(); this.app.commit(); } }; vr.onchange = () => this.app.commit();
    // [12-18 こあ] a double-click (on the slider or its number): type the velocity in (0–127)
    if (this.app.insp) { const ed = e => { e.preventDefault(); this.app.insp.slEdit(vl, { get: () => +vr.value, min: 0, max: 127, set: v => { this.app.begin(); vr.value = v; vr.oninput(); this.app.commit(); } }); }; vr.ondblclick = ed; vl.ondblclick = ed; vl.title = T('numEdH'); }
    vw.append(h('span', '', T('vel')), vr, vl, vz); B.append(vw);
    const isel = h('select'), cur = same(n => n.i); P.insts.forEach((I, k) => { if (!CS.instFits(I, ch.kind) && k !== cur) return; const o = h('option', '', I.name); o.value = k; o.dataset.c = I.color; isel.append(o); });
    isel.value = cur; isel.onchange = () => this.app.editNotes(() => sel.forEach(n => { n.i = +isel.value; }));
    if (ch.kind !== 'dpcm') field(T('inst'), isel);
    if (one) { field(T('dur') + ' (' + T('frames') + ')', num(one.d, 1, 9999, (n, v) => { n.d = v; }, { def: one.d, blank: false, px: 4 })); }
    const fx = k => same(n => (n.fx || {})[k] || 0);
    const setFx = (n, k, v) => { n.fx = n.fx || {}; if (v) n.fx[k] = v; else delete n.fx[k]; if (!Object.keys(n.fx).length) delete n.fx; };
    const k0 = ch.kind, fits = k => CS.fxFits(k, k0, ch.id), tone = k0 !== 'dpcm';
    if (tone) {
      const vd = num(fx('vd'), 0, 64, (n, v) => setFx(n, 'vd', v)), vs = num(fx('vs'), 0, 64, (n, v) => setFx(n, 'vs', v));
      const vb = h('span', 'pair'); vb.append(vd, vs); field(T('vib'), vb);
      field(T('port'), num(fx('port'), 0, 64, (n, v) => setFx(n, 'port', v)));
      field(T('fxVsl'), num(fx('vsl'), -15, 15, (n, v) => setFx(n, 'vsl', v))).title = T('fxVslH');
      if (fits('fine')) field(T('fxFine'), num(fx('fine'), -64, 63, (n, v) => setFx(n, 'fine', v))).title = T('fxFineH');
      // a slide from the note: semitones (− down) and speed
      const nt = num(fx('ns'), -24, 24, (n, v) => { setFx(n, 'ns', v); if (v && !(n.fx || {}).nss) setFx(n, 'nss', 16); if (!v) setFx(n, 'nss', 0); });
      const nsp = num(fx('nss') || 16, 1, 128, (n, v) => { if ((n.fx || {}).ns) setFx(n, 'nss', v); }, { def: 16, blank: false, off: !fx('ns') });
      const nb = h('span', 'pair'); nb.append(nt, nsp); nb.title = T('fxNsH'); field(T('fxNs'), nb);
    }
    if (fits('sw')) {   // the pulse's hardware sweep: off / up / down, its period and shift
      const cur = same(n => (n.fx || {}).sw || 0);
      const dir = h('select'); [['0', T('none')], ['up', '▲'], ['dn', '▼']].forEach(([v, l]) => { const o = h('option', '', l); o.value = v; dir.append(o); });
      dir.value = cur === '' || !cur ? '0' : cur & 8 ? 'up' : 'dn';
      const sp = num(cur ? (cur >> 4) & 7 : 0, 0, 7, (n, v) => { const w = (n.fx || {}).sw; if (w) setFx(n, 'sw', (w & ~0x70) | (v << 4)); }, { blank: false, off: !cur });
      const sh = num(cur ? cur & 7 : 1, 0, 7, (n, v) => { const w = (n.fx || {}).sw; if (w) setFx(n, 'sw', (w & ~7) | v); }, { def: 1, blank: false, off: !cur });
      dir.onchange = () => this.app.editNotes(() => sel.forEach(n => { if (dir.value === '0') setFx(n, 'sw', 0); else setFx(n, 'sw', (dir.value === 'up' ? 0x88 : 0x80) | ((sp.val() & 7) << 4) | (sh.val() & 7 || 1)); }));
      const sb = h('span', 'trio'); sb.append(dir, sp, sh); sb.title = T('fxSwH'); field(T('fxSw'), sb);
    }
    if (fits('doff')) {
      field(T('fxDoff'), num(fx('doff'), 0, 63, (n, v) => setFx(n, 'doff', v))).title = T('fxDoffH');
      const dz = same(n => (n.fx || {}).dz != null ? n.fx.dz : -1);
      const di = num(dz === '' ? null : dz, -1, 127, (n, v) => { n.fx = n.fx || {}; if (v >= 0) n.fx.dz = v; else delete n.fx.dz; if (!Object.keys(n.fx).length) delete n.fx; }, { def: -1 });
      field(T('fxDz'), di).title = T('fxDzH');
      const ck = h('label', 'ck'); const cki = h('input'); cki.type = 'checkbox'; cki.checked = !!fx('dcut'); ck.append(cki, h('span', '', T('fxDcut'))); ck.title = T('fxDcutH');
      cki.onchange = () => this.app.editNotes(() => sel.forEach(n => setFx(n, 'dcut', cki.checked ? 1 : 0)));
      field('', ck);
    }
    field(T('fxRtg'), num(fx('rtg'), 0, 255, (n, v) => setFx(n, 'rtg', v))).title = T('fxRtgH');
    if (fits('pan')) {   // the note's own pan (stereo hardware): as the track, or left / both / right (the PC Engine also between)
      const ps = h('select'), fine = CS.panKind(this.chan()) === 'fine', opts = [['', T('notePanTrk')], ['-100', T('pan_L')]].concat(fine ? [['-50', T('pan_L') + ' 50']] : [], [['0', T('pan_C')]], fine ? [['50', T('pan_R') + ' 50']] : [], [['100', T('pan_R')]]);
      const cur = same(n => (n.fx && n.fx.pan != null ? String(n.fx.pan) : ''));
      for (const [v, l] of opts) { const o = h('option', '', l); o.value = v; ps.append(o); }
      if (cur !== '' && !opts.some(o => o[0] === cur)) { const o = h('option', '', cur); o.value = cur; ps.append(o); }
      ps.value = cur;
      ps.onchange = () => this.app.editNotes(() => sel.forEach(n => { n.fx = n.fx || {}; if (ps.value === '') delete n.fx.pan; else n.fx.pan = +ps.value; if (!Object.keys(n.fx).length) delete n.fx; }));
      field(T('notePan'), ps).title = T('notePanH');
    }
    if (ch.kind === 'pulse' || ch.kind === 'vpulse' || ch.kind === 'noise' || ch.kind === 'mpulse') {
      const ds = h('select'); const mx = ch.kind === 'vpulse' ? 7 : ch.kind === 'noise' ? 1 : 3; const o0 = h('option', '', T('none')); o0.value = -1; ds.append(o0);
      for (let i = 0; i <= mx; i++) { const o = h('option', '', String(i)); o.value = i; ds.append(o); }
      const cur = same(n => n.fx && n.fx.duty != null ? n.fx.duty : -1); ds.value = cur === '' ? -1 : cur;
      ds.onchange = () => this.app.editNotes(() => sel.forEach(n => { const v = +ds.value; n.fx = n.fx || {}; if (v >= 0) n.fx.duty = v; else delete n.fx.duty; if (!Object.keys(n.fx).length) delete n.fx; }));
      field(T('dutyO'), ds);
    }
    const sl = h('label', 'ck'); const sli = h('input'); sli.type = 'checkbox'; sli.checked = !!fx('slur'); sl.append(sli, h('span', '', T('slur')));
    sli.onchange = () => this.app.editNotes(() => sel.forEach(n => setFx(n, 'slur', sli.checked ? 1 : 0)));
    B.append(grid); if (tone) B.append(sl);
    const acts = h('div', 'nacts');
    // linked patterns: a linked copy after it (Ctrl+L), or this place made its own again (Ctrl+Shift+L)
    const lf = this.app.linkOfSel(), lb = h('button', 'tb', T('linkDup')); lb.title = T('linkDupH'); lb.onclick = () => this.app.linkDup();
    acts.append(lb);
    if (lf) { const ub = h('button', 'tb', T('unlink', { n: CS.links.name(lf.L) })); ub.title = T('unlinkH'); ub.onclick = () => this.app.unlink(); acts.append(ub); }
    B.append(acts);
  }
  // the DPCM channel plays samples, not instruments: its panel is the sample list
  /* the sample module's head (the S-DSP, the SPU, Paula): [12-19 こあ] ▶ plays the sample (at its root, a kit's first),
     サンプル… opens the SAMPLER window on it (sampler.js) */
  smpBtns(S, lib) {
    const k = () => Math.min(S.smp, Math.max(0, lib.length - 1)), kind = this.chan().kind;
    const ap = h('button', 'tb sm ico smpaud', '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>'); ap.title = T('smpAud'); ap.disabled = !lib.length;
    ap.onclick = () => this.samples.audition(k());
    const lb = h('button', 'tb sm', T('spcLib')); lb.title = T('spcLibH'); lb.onclick = () => window.StudioSampler.open(this.app, kind, k());
    return [ap, lb];
  }
  dpcmView() { const k = this.chan().kind, on = k === 'dpcm'; this.listBox.hidden = on; this.edBox.hidden = on; this.smpBox.hidden = !on; if (on) this.samples.render(); return on; }
  refresh(what) {
    if (this === this.app.panel && window.StudioInstWin && (!what || what.includes('ed') || what.includes('list'))) setTimeout(() => window.StudioInstWin.sync(), 0);   // (the plugin window follows)
    if (this.dpcmView() && !what) { this.renderFx(); this.renderNote(); return; }
    if (!what || what.includes('list')) this.renderList();
    if (!what || what.includes('ed')) { this.renderEditor(); this.follow(); }
    if (!what || what.includes('ed')) this.renderFx();
    if (!what || what.includes('note')) this.renderNote();
  }
  /* ---------- the channel's effect: echo (delay / reverb-like tail from another part) ---------- */
  renderFx() {
    const B = this.fxBox; B.innerHTML = ''; const A = this.app, ch = A.chan(), song = A.song();
    B.style.setProperty('--acc', A.chipColor(ch.chip));
    const tr = song.tracks[ch.id], E = tr && tr.echo, on = !!(E && E.src);
    const srcs = A.channels().filter(c => c.id !== ch.id && CS.echoOK(c.kind, ch.kind));
    const top = h('div', 'devhd');
    const q = h('i', 'hq', '?'); q.title = T('echoHelp') + '\n' + T('echoNote');
    top.append(h('b', 'fxn', '<svg viewBox="0 0 24 24"><path d="M3 12h3M9 8v8M13 6v12M17 9v6M21 11v2"/></svg>' + T('echo')), h('span', 'kind', CS.trackName(song, ch)), h('span', 'sp'), q);
    const pw = this.led(on ? 'ON' : 'OFF', on, v => {
      const t = A.track();
      if (v) { const s0 = srcs.find(c => (song.tracks[c.id] || { notes: [] }).notes.length) || srcs[0]; if (!s0) return; t.echo = Object.assign({ delay: song.t16 * 3, taps: 1, fade: 45, tr: 0, inst: -1 }, t.echo || {}, { src: s0.id }); }
      else if (t.echo) t.echo.src = null;
      this.S.sel.clear();
    }, T('echoHelp'));
    pw.classList.add('pwr'); pw.disabled = !srcs.length; top.append(pw); B.append(top);
    if (!on) return;
    const ed = f => A.editProj(f), t16 = song.t16 || 6;
    const m = h('section', 'mod'), r0 = h('div', 'krow'), cv = h('canvas', 'taps'), redraw = () => this.drawTaps(cv, E, t16);
    const ss = h('select'); for (const c of srcs) { const n = (song.tracks[c.id] || { notes: [] }).notes.length; const o = h('option', '', CS.trackName(song, c) + (n ? '' : ' · ' + T('empty'))); o.value = c.id; ss.append(o); }
    ss.value = E.src; ss.onchange = () => ed(() => { E.src = ss.value; });
    const ls = h('label', 'nf'); ls.append(h('span', '', T('echoSrc')), ss);
    const is = h('select'); { const o = h('option', '', T('echoSame')); o.value = -1; is.append(o); } this.proj().insts.forEach((I, k) => { if (!CS.instFits(I, ch.kind) && k !== E.inst) return; const o = h('option', '', I.name); o.dataset.c = I.color; o.value = k; is.append(o); });
    is.value = E.inst != null ? E.inst : -1; is.onchange = () => ed(() => { E.inst = +is.value; });
    const li = h('label', 'nf'); li.append(h('span', '', T('inst')), is);
    const g2 = h('div', 'ngrid'); g2.append(ls, li); m.append(g2);
    const fmtD = v => { const q = v / t16; return Math.abs(q - Math.round(q)) < 1e-9 ? Math.round(q) + '/16' : v + 'f'; };
    r0.append(this.knob({ scope: 'song', cls: 'xs', label: T('echoDelay'), title: T('echoDelay') + ' (' + T('frames') + ')', min: 1, max: t16 * 16, val: E.delay || t16 * 3, def: t16 * 3, fmt: fmtD, set: v => { E.delay = v; redraw(); }, after: () => this.app.refreshTracks() }));
    r0.append(this.knob({ scope: 'song', cls: 'xs', label: T('echoTaps'), min: 1, max: 4, val: E.taps || 1, def: 1, fmt: v => '×' + v, set: v => { E.taps = v; redraw(); } }));
    r0.append(this.knob({ scope: 'song', cls: 'xs', label: T('echoFade'), min: 5, max: 100, step: 5, val: E.fade != null ? E.fade : 45, def: 45, fmt: v => v + '%', set: v => { E.fade = v; redraw(); } }));
    if (ch.kind !== 'noise' && ch.kind !== 'dpcm') r0.append(this.knob({ scope: 'song', cls: 'xs', label: T('echoTr'), min: -24, max: 24, val: E.tr || 0, def: 0, fmt: v => (v > 0 ? '+' : '') + v, set: v => { E.tr = v; } }));
    m.append(r0);
    // presets: one repeat a dotted eighth later; two repeats; a short, many-repeat tail that blurs like a room
    const pre = [['echoP_delay', { delay: t16 * 3, taps: 1, fade: 45 }], ['echoP_double', { delay: t16 * 2, taps: 2, fade: 50 }], ['echoP_reverb', { delay: Math.max(2, Math.round(t16 / 2)), taps: 4, fade: 70 }]];
    const pr = h('div', 'wpre'); pr.append(h('span', 'sl', T('presets')));
    for (const [k, v] of pre) { const b = h('button', 'tb s', T(k)); b.onclick = () => ed(() => Object.assign(E, v)); pr.append(b); }
    m.append(pr);
    // the repeats as a picture: each tap's time and level
    m.append(cv); requestAnimationFrame(redraw);
    B.append(m);
  }
  drawTaps(cv, E, t16) {
    const g = this.fit(cv, () => this.drawTaps(cv, E, t16)), W = cv._w, H = cv._h, acc = this.Q.fg || '#5ee0c0';
    g.fillStyle = this.Q.bg; g.fillRect(0, 0, W, H);
    const span = Math.max((E.delay || 1) * ((E.taps || 1) + 1), t16 * 8), x = t => 6 + t / span * (W - 12), fade = (E.fade != null ? E.fade : 45) / 100;
    g.fillStyle = this.Q.a(.07); for (let t = 0; t <= span; t += t16 * 4) g.fillRect(Math.round(x(t)), 0, 1, H);
    const bar = (t, lv, c) => { const hh = (H - 8) * lv; g.fillStyle = c; g.fillRect(Math.round(x(t)) - 2, H - 4 - hh, 4, hh); };
    bar(0, 1, this.Q.a(.55));
    for (let k = 1; k <= (E.taps || 1); k++) bar((E.delay || 1) * k, Math.pow(fade, k), acc);
  }
}
window.StudioPanel = Panel; window.StudioMacroText = { toText, fromText };
})();

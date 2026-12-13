/* CHIP STUDIO — the side panel: the instrument list, the instrument editor (the velocity zones and each zone's macros
   drawn as bars), and the note inspector for the selection.
   A macro is FamiTracker's: a row of values, a loop point (|) and a release point (/). Volume 0-15; arpeggio in
   semitones (relative); pitch in 1/16 semitone a frame (it adds up); duty as the channel has it (2A03 / MMC5 0-3,
   VRC6 0-7, noise 0-1 = long / short, VRC7 the instrument number, FDS / N163 which of the zone's waves, 5B the mixer).
   The expansion chips add their own settings to a zone: the VRC7 instrument (or the user instrument's two operators),
   FDS / N163 waves drawn by hand and the FDS modulator, the 5B's tone / noise / envelope. */
(function () {
'use strict';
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
    this.listBox = h('div', 'box instlist'); this.edBox = h('div', 'box insted'); this.noteBox = h('div', 'box noteed');
    el.append(this.listBox, this.edBox, this.noteBox);
    this.renderList(); this.renderEditor(); this.renderNote();
  }
  get S() { return this.app.S; }
  proj() { return this.app.proj(); }
  inst() { return this.proj().insts[this.S.inst]; }
  layer() { const I = this.inst(); return I ? I.layers[Math.min(this.S.layer, I.layers.length - 1)] : null; }
  /* ---------- the list ---------- */
  renderList() {
    const B = this.listBox, P = this.proj(); B.innerHTML = '';
    const hd = h('div', 'bh'); hd.append(h('b', '', T('insts')));
    const add = h('button', 'ib', '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'); add.title = T('addInst');
    add.onclick = () => this.app.editProj(() => { P.insts.push({ name: 'Inst ' + (P.insts.length + 1), color: CS.COLORS[P.insts.length % CS.COLORS.length], layers: [CS.layer({ vol: CS.mac([15, 14, 13, 12, 11, 10, 9, 9, 8], -1, -1) })] }); this.S.inst = P.insts.length - 1; this.S.layer = 0; });
    const dup = h('button', 'ib', '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>'); dup.title = T('dupInst');
    dup.onclick = () => { const I = this.inst(); if (!I) return; this.app.editProj(() => { const c = CS.clone(I); c.name = I.name + ' 2'; P.insts.splice(this.S.inst + 1, 0, c); this.app.shiftInst(this.S.inst + 1, 1); this.S.inst++; }); };
    const del = h('button', 'ib', '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>'); del.title = T('delInst');
    del.onclick = () => { if (P.insts.length <= 1) return; const k = this.S.inst; if (this.app.instUsed(k) && !confirm(T('confirmDel'))) return; this.app.editProj(() => { P.insts.splice(k, 1); this.app.shiftInst(k, -1); this.S.inst = Math.max(0, k - 1); this.S.layer = 0; }); };
    const sp = h('span', 'sp'); hd.append(sp, add, dup, del); B.append(hd);
    const ul = h('div', 'ilist');
    P.insts.forEach((I, k) => {
      const row = h('div', 'irow' + (k === this.S.inst ? ' on' : ''));
      const sw = h('i', 'sw'); sw.style.background = I.color; sw.title = 'color';
      sw.onclick = e => { e.stopPropagation(); this.app.editProj(() => { const j = CS.COLORS.indexOf(I.color); I.color = CS.COLORS[(j + 1) % CS.COLORS.length]; }); };
      const nm = h('span', 'nm'); nm.textContent = I.name;
      const lc = h('em', '', String(I.layers.length)); lc.title = T('layers');
      row.append(sw, nm, lc);
      row.onclick = () => { this.S.inst = k; this.S.layer = 0; this.app.instPicked(); };
      ul.append(row);
    });
    B.append(ul);
    const cur = ul.querySelector('.on'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  /* ---------- the editor ---------- */
  renderEditor() {
    const B = this.edBox; B.innerHTML = ''; const I = this.inst(); if (!I) return;
    const kind = this.app.chan().kind;
    const nm = h('input', 'nmIn'); nm.value = I.name; nm.setAttribute('aria-label', T('instName'));
    nm.onchange = () => this.app.editProj(() => { I.name = nm.value.slice(0, 24) || I.name; });
    const top = h('div', 'bh'); top.append(h('i', 'sw big')); top.firstChild.style.background = I.color; top.append(nm); B.append(top);
    // velocity zones
    B.append(h('div', 'lab', T('layers')));
    const zc = h('canvas', 'zones'); B.append(zc); this.zones = zc; this.drawZones(); this.bindZones(zc);
    const zrow = h('div', 'zrow');
    const L = this.layer();
    const ln = h('input', 'lnIn'); ln.value = L.name || ''; ln.placeholder = T('layerName'); ln.onchange = () => this.app.editProj(() => { L.name = ln.value.slice(0, 16); });
    const split = h('button', 'tb', T('addLayer')); split.onclick = () => this.splitLayer();
    const rm = h('button', 'tb', T('delLayer')); rm.disabled = I.layers.length <= 1; rm.onclick = () => this.removeLayer();
    const pv = h('button', 'tb play', '▶'); pv.title = T('play'); pv.onclick = () => this.app.auditionLayer(this.S.inst, this.S.layer);
    zrow.append(ln, pv, split, rm); B.append(zrow);
    // options
    const opt = h('div', 'opts');
    const vv = h('label', 'ck'); const vvi = h('input'); vvi.type = 'checkbox'; vvi.checked = L.velVol !== false; vv.append(vvi, h('span', '', T('velVol')));
    vvi.onchange = () => this.app.editProj(() => { L.velVol = vvi.checked; });
    const cu = h('label', 'rng'); const cui = h('input'); cui.type = 'range'; cui.min = 0.4; cui.max = 2.5; cui.step = 0.05; cui.value = L.curve || 1; cu.append(h('span', '', T('curve')), cui);
    cui.oninput = () => { L.curve = +cui.value; this.app.instTouched(); this.drawCurve(); }; cui.onchange = () => this.app.editProj(() => {});
    cu.hidden = L.velVol === false;
    opt.append(vv, cu);
    if (kind === 'pulse' || kind === 'vpulse' || kind === 'mpulse') {
      const dd = h('label', 'sel'); const s = h('select'); const mx = kind === 'vpulse' ? 7 : 3;
      for (let i = 0; i <= mx; i++) { const o = h('option', '', kind === 'vpulse' ? ((i + 1) + '/16') : ['12.5%', '25%', '50%', '75%'][i]); o.value = i; s.append(o); }
      s.value = Math.min(mx, L.d != null ? L.d : 2); s.onchange = () => this.app.editProj(() => { L.d = +s.value; });
      dd.append(h('span', '', T('defDuty')), s); opt.append(dd);
    }
    if (kind === 'noise') { const nm2 = h('label', 'ck'); const c = h('input'); c.type = 'checkbox'; c.checked = !!L.mode; nm2.append(c, h('span', '', T('noiseMode'))); c.onchange = () => this.app.editProj(() => { L.mode = c.checked ? 1 : 0; }); opt.append(nm2); }
    B.append(opt);
    this.chipSection(B, kind, L);
    // macros
    if (kind === 'dpcm') { B.append(h('p', 'hint', 'DPCM: ' + T('none'))); return; }
    this.graphs = [];
    for (const [key, lab, H] of MACROS) {
      if (key === 'duty' && (kind === 'tri' || kind === 'saw')) continue;
      const box = h('div', 'mac'); const head = h('div', 'mh');
      const title = key !== 'duty' ? T(lab) : kind === 'noise' ? T('m_mode') : kind === 'fm' ? T('m_patch') : kind === 'fds' || kind === 'n163' ? T('m_wave') : kind === 'ay' ? T('m_mix') : T(lab);
      head.append(h('b', '', title));
      const m = L[key];
      const len = h('span', 'len'); len.textContent = m ? m.v.length : '—';
      const minus = h('button', 'ib s', '−'), plus = h('button', 'ib s', '+');
      minus.onclick = () => this.app.editProj(() => { const mm = L[key]; if (!mm) return; mm.v.pop(); if (!mm.v.length) L[key] = null; else { if (mm.loop >= mm.v.length) mm.loop = -1; if (mm.rel >= mm.v.length) mm.rel = -1; } });
      plus.onclick = () => this.app.editProj(() => { const mm = L[key]; if (!mm) L[key] = CS.mac([key === 'vol' ? 15 : key === 'duty' ? this.dutyDefault(kind, L) : 0]); else mm.v.push(mm.v[mm.v.length - 1]); });
      head.append(h('span', 'sp'), minus, len, plus); box.append(head);
      const cv = h('canvas', 'graph'); cv.style.height = H + 'px'; box.append(cv);
      const tx = h('input', 'mtx'); tx.value = toText(m); tx.placeholder = T('none'); tx.spellcheck = false;
      tx.onchange = () => this.app.editProj(() => { L[key] = fromText(tx.value); });
      box.append(tx); B.append(box);
      const G = { key, cv, kind, tx, len }; this.graphs.push(G); this.bindGraph(G);
    }
    B.append(h('p', 'hint', T('macroHelp')));
    requestAnimationFrame(() => { this.drawZones(); for (const G of this.graphs) this.drawGraph(G); });
  }
  range(key, kind, m) {
    if (key === 'vol') return [0, 15];
    if (key === 'duty') {
      const L = this.layer();
      if (kind === 'fds') return [0, Math.max(1, ((L && L.fdsw) || [0]).length - 1)];
      if (kind === 'n163') return [0, Math.max(1, ((L && L.nw) || [0]).length - 1)];
      const d = CS.KIND[kind] && CS.KIND[kind].duty; return d ? d.slice() : [0, 3];
    }
    let a = 0; if (m) for (const x of m.v) a = Math.max(a, Math.abs(x));
    const lim = key === 'arp' ? Math.max(12, Math.ceil(a / 12) * 12) : Math.max(16, Math.ceil(a / 16) * 16);
    return [-lim, lim];
  }
  fit(cv) { const d = devicePixelRatio || 1, r = cv.getBoundingClientRect(); const w = Math.max(50, Math.round(r.width)), hh = Math.max(20, Math.round(r.height)); if (cv.width !== w * d || cv.height !== hh * d) { cv.width = w * d; cv.height = hh * d; } cv._w = w; cv._h = hh; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g; }
  geo(G) {
    const L = this.layer(), m = L[G.key], n = m ? m.v.length : 0, W = G.cv._w, H = G.cv._h;
    const marks = 12, gh = H - marks, slots = Math.max(n + 1, 8), sw = Math.max(3, Math.min(16, (W - 4) / slots));
    return { m, n, W, H, gh, sw, marks, rng: this.range(G.key, G.kind, m) };
  }
  drawGraph(G) {
    const g = this.fit(G.cv), I = this.inst(), gm = this.geo(G), { m, n, W, H, gh, sw, rng } = gm;
    g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    const [lo, hi] = rng, vy = v => 2 + (hi - v) / (hi - lo) * (gh - 4);
    // zero line / grid
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let v = lo; v <= hi; v += (hi - lo) / 4) g.fillRect(0, Math.round(vy(v)), W, 1);
    if (lo < 0) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, Math.round(vy(0)), W, 1); }
    if (!m) { g.fillStyle = '#5c6878'; g.font = '600 11px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle'; g.fillText(T('none') + ' — ' + T('drawHint'), 8, gh / 2); }
    const col = I.color;
    for (let i = 0; i < n; i++) {
      const v = m.v[i], x = 2 + i * sw, y = vy(v), y0 = lo < 0 ? vy(0) : gh - 2;
      const inLoop = m.loop >= 0 && i >= m.loop && (m.rel < 0 || i < m.rel || m.loop >= m.rel), rel = m.rel >= 0 && i >= m.rel;
      g.fillStyle = rel ? shade(col, -0.45) : inLoop ? shade(col, 0.25) : col;
      g.fillRect(x, Math.min(y, y0), Math.max(1, sw - 1), Math.max(1.5, Math.abs(y0 - y)));
      if (sw >= 11 && G.key !== 'vol') { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '600 8px JetBrains Mono, monospace'; g.textBaseline = 'alphabetic'; }
    }
    // loop / release marks
    const my = gh + 1;
    g.fillStyle = '#121822'; g.fillRect(0, gh, W, H - gh);
    if (m && m.loop >= 0) { const x = 2 + m.loop * sw; g.fillStyle = '#5ee0c0'; g.fillRect(x, my, Math.max(2, (m.rel >= 0 && m.rel > m.loop ? m.rel - m.loop : n - m.loop) * sw - 1), 4); g.fillRect(x, 0, 1, gh); }
    if (m && m.rel >= 0) { const x = 2 + m.rel * sw; g.fillStyle = '#ff9d6b'; g.fillRect(x, my + 5, Math.max(2, (n - m.rel) * sw - 1), 4); g.fillRect(x, 0, 1, gh); }
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(2 + n * sw, 0, sw - 1, gh);
  }
  bindGraph(G) {
    const cv = G.cv; let drag = null;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const at = e => {
      const gm = this.geo(G), x = e.offsetX, y = e.offsetY, i = Math.max(0, Math.floor((x - 2) / gm.sw));
      const [lo, hi] = gm.rng, v = Math.round(hi - (y - 2) / (gm.gh - 4) * (hi - lo));
      return { i, v: Math.max(lo, Math.min(hi, v)), mark: y > gm.gh, gm };
    };
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); const p = at(e), L = this.layer();
      if (p.mark) {   // the strip under the bars: upper half loop, lower half release (click again to clear)
        this.app.editProj(() => { let m = L[G.key]; if (!m) return; const which = e.offsetY < p.gm.gh + 6 ? 'loop' : 'rel'; if (p.i >= m.v.length) return; m[which] = m[which] === p.i ? -1 : p.i; });
        return;
      }
      this.app.beginInst(); drag = { last: null, zero: e.button === 2 }; this.paint(G, p, drag);
    });
    cv.addEventListener('pointermove', e => { if (!drag) return; this.paint(G, at(e), drag); });
    cv.addEventListener('pointerup', () => { if (!drag) return; drag = null; this.app.commitInst(); this.renderEditor(); });
  }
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
  dutyDefault(kind, L) { return kind === 'fm' ? (L.patch != null ? L.patch : 1) : kind === 'fds' || kind === 'n163' ? 0 : kind === 'ay' ? (L.ay != null ? L.ay : 1) : (L.d != null ? L.d : 2); }
  /* ---------- the expansion chips' own settings ---------- */
  chipSection(B, kind, L) {
    const ed = f => this.app.editProj(f), row = cls => { const r = h('div', 'opts ' + (cls || '')); B.append(r); return r; };
    const sel = (lab, opts, val, f) => { const w = h('label', 'sel'), s = h('select'); opts.forEach(([v, t]) => { const o = h('option', '', t); o.value = v; s.append(o); }); s.value = val; s.onchange = () => ed(() => f(+s.value)); w.append(h('span', '', lab), s); return w; };
    const rng = (lab, min, max, val, f, fmt) => { const w = h('label', 'rng num'), i = h('input'), b = h('b', '', fmt ? fmt(val) : String(val)); i.type = 'range'; i.min = min; i.max = max; i.step = 1; i.value = val; i.oninput = () => { b.textContent = fmt ? fmt(+i.value) : i.value; f(+i.value); this.app.instTouched(); }; i.onchange = () => ed(() => {}); w.append(h('span', '', lab), i, b); return w; };
    const ck = (lab, val, f) => { const w = h('label', 'ck'), c = h('input'); c.type = 'checkbox'; c.checked = !!val; c.onchange = () => ed(() => f(c.checked)); w.append(c, h('span', '', lab)); return w; };
    if (kind === 'fm') {
      B.append(h('div', 'lab', T('vrc7Patch')));
      const r = row();
      r.append(sel(T('patch'), CS.VRC7_NAMES.map((n, i) => [i, i + ' ' + T('vrc7')[i]]), L.patch != null ? L.patch : 1, v => { L.patch = v; if (v === 0 && !L.custom) L.custom = CS.VRC7_ROM[0].slice(); }));
      r.append(ck(T('fmSus'), L.sus, v => { L.sus = v; }));
      if ((L.patch != null ? L.patch : 1) === 0) this.fmEditor(B, L);
      else { const cp = h('button', 'tb', T('fmCopy')); cp.onclick = () => ed(() => { L.custom = CS.VRC7_ROM[(L.patch || 1) - 1].slice(); L.patch = 0; }); row().append(cp, h('span', 'hint', T('fmShared'))); }
    }
    if (kind === 'fds' || kind === 'n163') {
      const fds = kind === 'fds', key = fds ? 'fdsw' : 'nw', top = fds ? 63 : 15;
      if (!L[key] || !L[key].length) L[key] = [(fds ? CS.FDS_WAVE : CS.N163_WAVE).slice()];
      const W = L[key]; this.S.wave = Math.min(this.S.wave || 0, W.length - 1); const wi = this.S.wave;
      const hd = h('div', 'lab wl'); hd.append(h('span', '', T('waves')));
      W.forEach((_, k) => { const b = h('button', 'wt' + (k === wi ? ' on' : ''), String(k)); b.onclick = () => { this.S.wave = k; this.renderEditor(); }; hd.append(b); });
      const add = h('button', 'wt', '+'); add.title = T('addWave'); add.onclick = () => ed(() => { W.push(W[wi].slice()); this.S.wave = W.length - 1; });
      const rm = h('button', 'wt', '−'); rm.title = T('delWave'); rm.disabled = W.length <= 1; rm.onclick = () => ed(() => { W.splice(wi, 1); this.S.wave = Math.max(0, wi - 1); });
      hd.append(add, rm); B.append(hd);
      const cv = h('canvas', 'wave'); B.append(cv); const G = { cv, arr: () => L[key][this.S.wave], top }; this.waveG = G; this.bindWave(G);
      const pr = row('wpre');
      for (const [nm, fn] of [['sine', i => Math.sin(2 * Math.PI * i)], ['tri', i => 1 - 4 * Math.abs(Math.round(i - 0.25) - (i - 0.25))], ['saw', i => 2 * i - 1], ['square', i => i < 0.5 ? 1 : -1], ['pulse', i => i < 0.25 ? 1 : -1]]) {
        const b = h('button', 'tb', T('w_' + nm)); b.onclick = () => ed(() => { const a = L[key][this.S.wave], n = a.length; for (let i = 0; i < n; i++) a[i] = Math.max(0, Math.min(top, Math.round(top / 2 + top / 2 * fn(i / n)))); }); pr.append(b);
      }
      if (!fds) {
        const n = W[wi].length, room = CS.n163Count(this.proj().chips) ? Math.floor((128 - 8 * CS.n163Count(this.proj().chips)) / CS.n163Count(this.proj().chips)) * 2 & ~3 : 64;
        const lens = []; for (let k = 4; k <= 64; k += 4) lens.push([k, k + (k > room ? ' ' + T('tooLong') : '')]);
        pr.append(sel(T('waveLen'), lens, n, v => { for (const a of W) { const o = a.slice(); a.length = v; for (let i = 0; i < v; i++) a[i] = o[Math.floor(i * o.length / v)]; } }));
      }
      requestAnimationFrame(() => this.drawWave(G));
      if (fds) this.fdsMod(B, L, row, rng, ck);
    }
    if (kind === 'ay') {
      B.append(h('div', 'lab', '5B'));
      const r = row(), m = L.ay != null ? L.ay : 1;
      r.append(ck(T('ayTone'), m & 1, v => { L.ay = (L.ay != null ? L.ay : 1) & ~1 | (v ? 1 : 0); }), ck(T('ayNoise'), m & 2, v => { L.ay = (L.ay != null ? L.ay : 1) & ~2 | (v ? 2 : 0); }), ck(T('ayEnv'), m & 4, v => { L.ay = (L.ay != null ? L.ay : 1) & ~4 | (v ? 4 : 0); if (v && !L.env) L.env = 8; }));
      const r2 = row();
      r2.append(rng(T('ayNp'), 0, 31, L.np != null ? L.np : 8, v => { L.np = v; }));
      const shapes = [[0, T('none')], [8, '＼＼＼＼'], [9, '＼＿＿＿'], [10, '＼／＼／'], [11, '＼￣￣￣'], [12, '／／／／'], [13, '／￣￣￣'], [14, '／＼／＼'], [15, '／＿＿＿']];
      r2.append(sel(T('ayShape'), shapes, L.env || 0, v => { L.env = v; }));
      r2.append(rng(T('ayEnvX'), -2, 4, L.envX || 0, v => { L.envX = v; }, v => (v > 0 ? '+' : '') + v + ' oct'));
      B.append(h('p', 'hint', T('ayHelp')));
    }
  }
  // the VRC7 user instrument: both operators' settings, written into the 8 bytes the chip takes
  fmEditor(B, L) {
    const d = L.custom = (L.custom && L.custom.length === 8 ? L.custom : CS.VRC7_ROM[0].slice());
    const F = [ // [label, operator (0 mod, 1 car), byte, shift, bits]
      ['ML', 0, 0, 0, 4], ['ML', 1, 1, 0, 4], ['AR', 0, 4, 4, 4], ['AR', 1, 5, 4, 4], ['DR', 0, 4, 0, 4], ['DR', 1, 5, 0, 4],
      ['SL', 0, 6, 4, 4], ['SL', 1, 7, 4, 4], ['RR', 0, 6, 0, 4], ['RR', 1, 7, 0, 4], ['KSL', 0, 2, 6, 2], ['KSL', 1, 3, 6, 2],
      ['TL', 0, 2, 0, 6], ['FB', 0, 3, 0, 3], ['WAVE', 0, 3, 3, 1], ['WAVE', 1, 3, 4, 1], ['AM', 0, 0, 7, 1], ['AM', 1, 1, 7, 1],
      ['VIB', 0, 0, 6, 1], ['VIB', 1, 1, 6, 1], ['EG', 0, 0, 5, 1], ['EG', 1, 1, 5, 1], ['KSR', 0, 0, 4, 1], ['KSR', 1, 1, 4, 1]];
    const g = h('div', 'fmg'); g.append(h('span', ''), h('b', '', T('fmMod')), h('b', '', T('fmCar')));
    const rows = []; for (const f of F) if (!rows.includes(f[0])) rows.push(f[0]);
    for (const name of rows) {
      g.append(h('span', 'fl', T('fm_' + name)));
      for (const op of [0, 1]) {
        const f = F.find(x => x[0] === name && x[1] === op);
        if (!f) { g.append(h('span', '')); continue; }
        const [, , byte, sh, bits] = f, mx = (1 << bits) - 1, cur = (d[byte] >> sh) & mx;
        if (bits === 1) { const c = h('input'); c.type = 'checkbox'; c.checked = !!cur; c.onchange = () => this.app.editProj(() => { d[byte] = (d[byte] & ~(1 << sh)) | (c.checked ? 1 << sh : 0); }); const w = h('label', 'fc'); w.append(c); g.append(w); }
        else { const w = h('label', 'fr2'), i = h('input'), b = h('b', '', String(cur)); i.type = 'range'; i.min = 0; i.max = mx; i.value = cur;
          i.oninput = () => { b.textContent = i.value; d[byte] = (d[byte] & ~(mx << sh)) | (+i.value << sh); this.app.instTouched(); }; i.onchange = () => this.app.editProj(() => {}); w.append(i, b); g.append(w); }
      }
    }
    B.append(g, h('p', 'hint', T('fmShared')));
  }
  fdsMod(B, L, row, rng, ck) {
    B.append(h('div', 'lab', T('fdsMod')));
    const m = L.fmod || { tab: CS.FDS_MOD.slice(), depth: 0, rate: 16, rel: true, delay: 0 };
    const set = f => { if (!L.fmod) L.fmod = m; f(); };
    const r = row();
    r.append(rng(T('modDepth'), 0, 63, m.depth | 0, v => set(() => { m.depth = v; })));
    r.append(ck(T('modRel'), m.rel, v => set(() => { m.rel = v; m.rate = v ? 16 : 200; })));
    r.append(m.rel ? rng(T('modRatio'), 1, 64, m.rate || 16, v => set(() => { m.rate = v; }), v => '×' + (v / 16).toFixed(v % 16 ? 3 : 0).replace(/0+$/, '').replace(/\.$/, ''))
      : rng(T('modRate'), 0, 4095, m.rate | 0, v => set(() => { m.rate = v; })));
    r.append(rng(T('modDelay'), 0, 60, m.delay | 0, v => set(() => { m.delay = v; }), v => v + 'f'));
    const cv = h('canvas', 'wave mod'); B.append(cv);
    const G = { cv, arr: () => m.tab, top: 7, mod: true, set }; this.modG = G; this.bindWave(G);
    requestAnimationFrame(() => this.drawWave(G));
    B.append(h('p', 'hint', T('modHelp')));
  }
  drawWave(G) {
    const g = this.fit(G.cv), W = G.cv._w, H = G.cv._h, a = G.arr(), n = a.length, I = this.inst();
    g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    const sw = (W - 4) / n;
    if (G.mod) {   // the modulator's steps: 0 +1 +2 +4 reset -4 -2 -1, drawn as bars from the middle, and the counter they walk
      const D = [0, 1, 2, 4, 0, -4, -2, -1], mid = H / 2;
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, Math.round(mid), W, 1);
      let c = 0; const path = [];
      for (let i = 0; i < n; i++) {
        const v = a[i] & 7, x = 2 + i * sw, y = mid - D[v] * (H / 2 - 4) / 4;
        g.fillStyle = v === 4 ? '#ff9d6b' : I.color; g.fillRect(x, Math.min(y, mid), Math.max(1, sw - 1), Math.max(1.5, Math.abs(mid - y)));
        c = v === 4 ? 0 : c + D[v]; path.push([x + sw / 2, c]);
      }
      const mx = Math.max(4, ...path.map(p => Math.abs(p[1])));
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2; g.beginPath(); path.forEach(([x, c2], i) => { const y = mid - c2 / mx * (H / 2 - 3); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); g.lineWidth = 1;
      return;
    }
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let k = 1; k < 4; k++) g.fillRect(0, Math.round(k * H / 4), W, 1);
    for (let i = 0; i < n; i++) { const v = a[i], x = 2 + i * sw, y = 2 + (1 - v / G.top) * (H - 4); g.fillStyle = I.color; g.fillRect(x, y, Math.max(1, sw - (sw > 4 ? 1 : 0)), H - 2 - y); }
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
    cv.addEventListener('pointerup', () => { if (!last) return; last = null; this.app.commitInst(); });
  }
  /* ---------- velocity zones ---------- */
  drawZones() {
    const cv = this.zones; if (!cv) return; const g = this.fit(cv), I = this.inst(), W = cv._w, H = cv._h;
    g.fillStyle = '#0b0f15'; g.fillRect(0, 0, W, H);
    const xv = v => 6 + v / 127 * (W - 12);
    const Ls = I.layers, nl = Ls.length;
    Ls.forEach((L, k) => {
      const a = L.from, b = k + 1 < nl ? Ls[k + 1].from : 128, sh = nl > 1 ? -0.35 + 0.7 * k / (nl - 1) : 0;
      const x0 = xv(a), x1 = xv(b);
      g.fillStyle = k === this.S.layer ? shade(I.color, sh) : rgba(I.color, 0.28 + 0.15 * k / Math.max(1, nl - 1));
      g.fillRect(x0, 6, x1 - x0 - 1, H - 22);
      g.fillStyle = k === this.S.layer ? '#0b0f15' : '#dfe6ef'; g.font = '700 10.5px Outfit, "Zen Kaku Gothic New", system-ui'; g.textBaseline = 'middle';
      if (x1 - x0 > 26) g.fillText((L.name || '#' + (k + 1)).slice(0, Math.floor((x1 - x0) / 7)), x0 + 5, 6 + (H - 22) / 2);
      if (k > 0) { g.fillStyle = '#fff'; g.fillRect(x0 - 1.5, 2, 3, H - 14); }
    });
    // the velocity → volume curve of the selected zone
    this.drawCurve(g);
    g.fillStyle = '#6f7b8c'; g.font = '600 9px JetBrains Mono, monospace'; g.textBaseline = 'alphabetic';
    for (const v of [0, 32, 64, 96, 127]) { if (Ls.some((L, k) => k > 0 && Math.abs(L.from - v) < 12)) continue; g.fillText(String(v), Math.min(W - 18, xv(v) - 4), H - 3); }
    for (let k = 1; k < nl; k++) { g.fillStyle = '#e6edf5'; g.fillText(String(Ls[k].from), xv(Ls[k].from) - 6, H - 3); }
  }
  drawCurve(g) {
    const cv = this.zones; if (!cv) return; g = g || this.fit(cv); const I = this.inst(), L = this.layer(); if (L.velVol === false) return;
    const W = cv._w, H = cv._h, xv = v => 6 + v / 127 * (W - 12);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath();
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
    cv.addEventListener('pointerup', () => { if (drag != null) { drag = null; this.app.commitInst(); } });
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
  renderNote() {
    const B = this.noteBox; B.innerHTML = ''; const S = this.S, sel = [...S.sel], P = this.proj();
    const hd = h('div', 'bh'); hd.append(h('b', '', T('notes'))); B.append(hd);
    if (!sel.length) { B.append(h('p', 'hint', T('sel0'))); return; }
    const one = sel.length === 1 ? sel[0] : null, ch = this.app.chan();
    hd.append(h('span', 'sp'), h('em', 'cnt', one ? (ch.kind === 'noise' || ch.kind === 'dpcm' ? this.app.rowName(one.p) : CS.noteName(one.p)) + ' · ' + this.app.fmtPos(one.t) : T('selN', { n: sel.length })));
    const grid = h('div', 'ngrid');
    const field = (lab, el) => { const w = h('label', 'nf'); w.append(h('span', '', lab), el); grid.append(w); return el; };
    const num = (v, min, max, f) => { const i = h('input'); i.type = 'number'; i.min = min; i.max = max; i.value = v; i.onchange = () => this.app.editNotes(() => sel.forEach(n => f(n, Math.max(min, Math.min(max, +i.value || 0))))); return i; };
    const same = f => { const a = f(sel[0]); return sel.every(n => f(n) === a) ? a : ''; };
    // velocity: a slider that shows the zone it falls in
    const vw = h('div', 'nvel'); const vr = h('input'); vr.type = 'range'; vr.min = 0; vr.max = 127; vr.value = same(n => n.v) === '' ? 100 : sel[0].v;
    const vl = h('b', '', String(vr.value)); const vz = h('em', '', '');
    const zoneName = v => { const I = P.insts[sel[0].i]; if (!I) return ''; const L = I.layers[CS.layerOf(I, v)]; return L.name || ''; };
    vz.textContent = zoneName(+vr.value);
    vr.oninput = () => { vl.textContent = vr.value; vz.textContent = zoneName(+vr.value); sel.forEach(n => { n.v = +vr.value; }); this.app.touched(); };
    vr.onpointerdown = () => this.app.begin(); vr.onchange = () => this.app.commit();
    vw.append(h('span', '', T('vel')), vr, vl, vz); B.append(vw);
    const isel = h('select'); P.insts.forEach((I, k) => { const o = h('option', '', I.name); o.value = k; isel.append(o); });
    isel.value = same(n => n.i); isel.onchange = () => this.app.editNotes(() => sel.forEach(n => { n.i = +isel.value; }));
    field(T('inst'), isel);
    if (one) { field(T('dur') + ' (' + T('frames') + ')', num(one.d, 1, 9999, (n, v) => { n.d = v; })); }
    const fx = k => same(n => (n.fx || {})[k] || 0);
    const setFx = (n, k, v) => { n.fx = n.fx || {}; if (v) n.fx[k] = v; else delete n.fx[k]; if (!Object.keys(n.fx).length) delete n.fx; };
    const vd = num(fx('vd'), 0, 64, (n, v) => setFx(n, 'vd', v)), vs = num(fx('vs'), 0, 64, (n, v) => setFx(n, 'vs', v));
    const vb = h('span', 'pair'); vb.append(vd, vs); field(T('vib'), vb);
    field(T('port'), num(fx('port'), 0, 64, (n, v) => setFx(n, 'port', v)));
    if (ch.kind === 'pulse' || ch.kind === 'vpulse' || ch.kind === 'noise' || ch.kind === 'mpulse') {
      const ds = h('select'); const mx = ch.kind === 'vpulse' ? 7 : ch.kind === 'noise' ? 1 : 3; const o0 = h('option', '', T('none')); o0.value = -1; ds.append(o0);
      for (let i = 0; i <= mx; i++) { const o = h('option', '', String(i)); o.value = i; ds.append(o); }
      const cur = same(n => n.fx && n.fx.duty != null ? n.fx.duty : -1); ds.value = cur === '' ? -1 : cur;
      ds.onchange = () => this.app.editNotes(() => sel.forEach(n => { const v = +ds.value; n.fx = n.fx || {}; if (v >= 0) n.fx.duty = v; else delete n.fx.duty; if (!Object.keys(n.fx).length) delete n.fx; }));
      field(T('dutyO'), ds);
    }
    const sl = h('label', 'ck'); const sli = h('input'); sli.type = 'checkbox'; sli.checked = !!fx('slur'); sl.append(sli, h('span', '', T('slur')));
    sli.onchange = () => this.app.editNotes(() => sel.forEach(n => setFx(n, 'slur', sli.checked ? 1 : 0)));
    B.append(grid, sl);
    const acts = h('div', 'nacts');
    const qb = h('button', 'tb', T('quantize')); qb.onclick = () => this.app.quantize();
    const up = h('button', 'tb', '+12'), dn = h('button', 'tb', '−12');
    up.onclick = () => this.app.transpose(12); dn.onclick = () => this.app.transpose(-12);
    acts.append(qb, dn, up); B.append(acts);
  }
  refresh(what) {
    if (!what || what.includes('list')) this.renderList();
    if (!what || what.includes('ed')) this.renderEditor();
    if (!what || what.includes('note')) this.renderNote();
  }
}
window.StudioPanel = Panel; window.StudioMacroText = { toText, fromText };
})();

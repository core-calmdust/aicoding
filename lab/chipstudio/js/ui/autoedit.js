/* BIT8YTE — editing a channel's automation lines (track.auto[k], CS.AUTO_KEYS: vol / exp / mod / pb / pan), shared by the
   lane under the piano roll and the arrange window's tracks. A view (V) tells where the line is drawn:
     { id, k, track() (the channel's track, made if it has none), tx(t) / xt(x), y(v) / v(y) (CS.AUTO[k]'s range),
       x0 / x1 (the drawn span), top / bot, len (the song's end), snap(t) }
   Tools: select (a point: pick and drag, Ctrl / ⌘ held: finer and off the grid, Shift adds; a segment: its two ends up or down together, Alt: bend it;
   the flat line before the first point or after the last: up or down with that point;
   elsewhere a box), draw (freehand; Shift: a
   straight line), erase, curve (bend a segment wherever it is grabbed). A point pressed with any tool is dragged as
   the select tool drags it (the eraser takes it away if it is let go without moving). A double-click puts a point in or takes one
   out. The undo steps and the sound go through the app (begin / commit / touched). */
(function (G) {
'use strict';
const CS = G.CS;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
// the line from tA to tB as (tick, value) steps: the points, and a curved segment in pieces `step` ticks long
function path(P, tA, tB, fn, step) {
  step = Math.max(0.5, step || 1);
  for (let k = 0; k < P.length; k++) {
    const a = P[k], b = P[k + 1];
    if (b && b[0] < tA) continue; if (a[0] > tB) { fn(a[0], a[1]); break; }
    fn(a[0], a[1]);
    if (b && a[2]) for (let t = Math.max(a[0], tA) + step; t < Math.min(b[0], tB + step); t += step) fn(t, a[1] + (b[1] - a[1]) * CS.autoBend((t - a[0]) / (b[0] - a[0]), a[2]));
  }
}
// each line's colour, and the values its scale marks
const LOOK = {
  vol: { c: '#7fd6ff', marks: [0, 50, 100, 150], main: 100 },
  exp: { c: '#f2c14e', marks: [0, 50, 100, 150], main: 100 },
  mod: { c: '#c792ff', marks: [0, 64, 127], main: 0 },
  pb: { c: '#ff8f7a', marks: [-100, -50, 0, 50, 100], main: 0 },
  pan: { c: '#7ce0a8', marks: [-100, -50, 0, 50, 100], main: 0 },
};
// a parameter's line (CS.PARAMS, 'p:…'): one colour, marks at its ends and middle
const PAR_C = '#ff8fd0';
// a bus track's volume (id '@…'): 0 … 200 %, 100 = 0 dB
const BUS_LOOK = { c: '#9fe8c8', marks: [0, 50, 100, 200], main: 100 };
function look(k, id) {
  if (k === 'vol' && CS.isBusId(id)) { const b = CS.busKeyOf(id), A = window.studio; return Object.assign({}, BUS_LOOK, { c: b === CS.BUS_M ? '#ffffff' : A && A.chipColor ? A.chipColor(b.replace(/_\d+$/, '')) : BUS_LOOK.c }); }   // (the chip's colour)
  if (LOOK[k]) return LOOK[k];
  const R = CS.autoR(k, id) || { lo: 0, hi: 1 }, mid = Math.round((R.lo + R.hi) / 2 / (R.st || 1)) * (R.st || 1);
  return { c: PAR_C, marks: [R.lo, mid, R.hi], main: R.lo < 0 && R.hi > 0 ? 0 : R.lo };
}
// a vertical scale for a line between top and bot (pixels): value ↔ y
function geom(k, top, bot, id) {
  const R = CS.autoR(k, id);
  return { y: v => bot - (v - R.lo) / (R.hi - R.lo) * (bot - top), v: y => R.lo + (bot - y) / (bot - top) * (R.hi - R.lo), top, bot };
}
class AutoEdit {
  constructor(app) { this.app = app; this.sel = new Set(); this.hover = null; this.drag = null; }
  static look(k, id) { return look(k, id); }
  static geom(k, top, bot, id) { return geom(k, top, bot, id); }
  pts(V) { const tr = this.app.trackOf(V.id); const P = tr && tr.auto && tr.auto[V.k]; return P && P.length ? P : null; }
  def(V) { return CS.autoDef(V.k, this.app.trackOf(V.id)); }
  // a value from a y: whole numbers in the line's range; a bend in steps keeps to whole semitones
  val(V, y) { return this.norm(V, V.v(y)); }
  // a value made one the line can hold (its range, whole numbers, and each line's own steps)
  norm(V, v) {
    const R = CS.autoR(V.k, V.id); v = Math.max(R.lo, Math.min(R.hi, Math.round(v)));
    if (R.st > 1) v = Math.max(R.lo, Math.min(R.hi, Math.round(v / R.st) * R.st));   // (a parameter's steps: as its knob turns)
    if (V.k === 'pb') { const tr = this.app.song().tracks[V.id]; if (tr && tr.pbs) v = Math.round(CS.pbSnap(v, CS.pbRange(tr)) * 10) / 10; }
    if (V.k === 'vol' && Math.abs(v - 100) <= 2) v = 100;
    if (V.k === 'pan') { if (CS.panKind(CS.chan(V.id)) === 'lcr') v = v < -33 ? -100 : v > 33 ? 100 : 0; else if (Math.abs(v) <= 2) v = 0; }   // the GB: left, both or right
    // the triangle and DPCM have no volume: their volume lines are on (100) or off (0)
    if ((V.k === 'vol' || V.k === 'exp') && /^(TRI|DMC|DPCM)(_2)?$/.test(V.id)) { const c = CS.chan(V.id); if (c && (c.kind === 'tri' || c.kind === 'dpcm')) v = v >= 50 ? 100 : 0; }
    return v;
  }
  // a value as the scale reads it: % / 0-127 / semitones
  label(V, v) {
    if (CS.isPar(V.k)) return CS.parFmt(V.k, v, V.id);
    if (V.k === 'mod') return String(Math.round(v));
    if (V.k === 'pan') return CS.panLabel(v);
    if (CS.isBusId(V.id)) return CS.masterDb(v);
    if (V.k === 'pb') { const tr = this.app.song().tracks[V.id], st = v / 100 * CS.pbRange(tr); return (st > 0 ? '+' : '') + (Math.round(st * 10) / 10) + ' st'; }
    return Math.round(v) + '%';
  }
  selOf(V) { const P = this.pts(V); if (!P) { this.sel.clear(); return this.sel; } for (const q of [...this.sel]) if (!P.includes(q)) this.sel.delete(q); return this.sel; }
  hit(V, x, y) { const P = this.pts(V); if (!P) return null; let best = null, bd = 7; for (const q of P) { const dx = Math.abs(V.tx(q[0]) - x); if (dx > 7) continue; const dd = Math.hypot(dx, V.y(q[1]) - y); if (dd < bd) { bd = dd; best = q; } } return best; }
  // the segment whose line passes near (x, y): its starting point (the one that carries the bend)
  seg(V, x, y, near) {
    const P = this.pts(V); if (!P || P.length < 2) return null; const t = V.xt(x);
    const k = P.findIndex(q => q[0] > t) - 1; if (k < 0 || k + 1 >= P.length) return null;
    return near === false || Math.abs(V.y(CS.autoAt(P, t)) - y) <= 6 ? P[k] : null;
  }
  // the flat line before the first point or after the last one, when (x, y) is near it: { pt (the end point it
  // holds the value of), a / b (its span in ticks) }
  edge(V, x, y) {
    const P = this.pts(V); if (!P) return null; const t = V.xt(x), f = P[0], l = P[P.length - 1];
    const q = t < f[0] ? f : t > l[0] ? l : null; if (!q || Math.abs(V.y(q[1]) - y) > 6 || Math.abs(V.tx(q[0]) - x) <= 7) return null;
    return q === f ? { pt: q, a: 0, b: q[0] } : { pt: q, a: q[0], b: V.len };
  }
  // the points the drawing makes: what was between `a` and `b` goes, then `pts` go in (a channel with none starts at
  // its resting value)
  set(V, a, b, pts) {
    const tr = V.track(), A = tr.auto || (tr.auto = {}); let P = A[V.k] && A[V.k].length ? A[V.k] : [[0, CS.autoDef(V.k, tr)]];
    const lo = Math.min(a, b), hi = Math.max(a, b);
    P = P.filter(q => q[0] < lo || q[0] > hi).concat(pts.map(q => [q[0], q[1]])); P.sort((p, q) => p[0] - q[0]);
    A[V.k] = P; return P;
  }
  // the line cleaned (autoClean / autoTrim make new points): the picks follow by their ticks
  tidy(V, keep) {
    const tr = V.track(); if (!tr.auto) return; const ts = new Set([...this.sel].map(q => q[0]));
    CS.autoClean(tr); CS.autoTrim(tr, keep ? V.k : null); const P = this.pts(V); this.sel = new Set(P ? P.filter(q => ts.has(q[0])) : []);
  }
  remove(V, keep) { const tr = V.track(); if (!tr.auto || !tr.auto[V.k]) return; tr.auto[V.k] = tr.auto[V.k].filter(keep); if (!tr.auto[V.k].length) delete tr.auto[V.k]; }
  // the selected points taken away (Delete / Backspace)
  del(V) {
    const sel = this.selOf(V); if (!sel.size || !this.pts(V)) return false;
    this.app.begin(); this.remove(V, q => !sel.has(q)); sel.clear(); this.tidy(V);
    this.app.commit(); this.app.touched(); return true;
  }
  /* copy and paste. grab: the picked points as the clipboard, { k, pts: [[dt, v, bend?]] } from the first one (a
     bend kept only where the segment it shapes is copied whole) */
  grab(V) {
    const P = this.pts(V), sel = this.selOf(V); if (!P || !sel.size) return null;
    const L = P.filter(q => sel.has(q)), t0 = L[0][0];
    const C = { k: V.k, pts: L.map(q => { const nx = P[P.indexOf(q) + 1]; return q[2] && nx && sel.has(nx) ? [q[0] - t0, q[1], q[2]] : [q[0] - t0, q[1]]; }) };
    if (CS.isPar(V.k)) C.id = V.id;   // (a parameter's range is its channel kind's)
    return C;
  }
  /* the clipboard C put in from tick `at`: the line's points over its span replaced by C's, joined to the points on
     either side (where there is none on a side, the old value holds up to it, so the rest of the line stays). Points
     of another kind of line are read across its range (VOL 100% → MOD 85 …); past the song's end they are cut off.
     The points put in are picked. Returns how many went in (0: none, nothing changed) */
  paste(V, C, at) {
    at = Math.max(0, Math.round(at)); if (!C || !C.pts.length || at > V.len) return 0;
    const tr = V.track(), A = tr.auto || (tr.auto = {}), R0 = CS.autoR(C.k, C.id), R = CS.autoR(V.k, V.id), def = CS.autoDef(V.k, tr);
    const map = R0.lo === R.lo && R0.hi === R.hi ? v => v : v => R.lo + (v - R0.lo) / (R0.hi - R0.lo) * (R.hi - R.lo);
    let add = C.pts.filter(q => q[0] + at <= V.len).map(q => (q[2] ? [q[0] + at, this.norm(V, map(q[1])), q[2]] : [q[0] + at, this.norm(V, map(q[1]))]));
    const cut = add.length < C.pts.length;
    if (cut) { const L = C.pts, k = add.length; add[k - 1] = add[k - 1].slice(0, 2); const a = L[k - 1], b = L[k], u = (V.len - at - a[0]) / (b[0] - a[0]); add.push([V.len, this.norm(V, map(a[1] + (b[1] - a[1]) * CS.autoBend(u, a[2] || 0)))]); }
    const old = A[V.k] && A[V.k].length ? A[V.k] : null, a0 = add[0][0], e = add[add.length - 1][0];
    const out = old ? old.filter(q => q[0] < a0 || q[0] > e) : [];
    // no point before (or after): the old value held up to the pasted ones, as it was
    // (a parameter's line made by the paste: the pasted points alone, its first value before them and its last after)
    if (old || !CS.isPar(V.k)) {
      if (a0 > 0 && !out.some(q => q[0] < a0)) out.push([a0 - 1, CS.autoAt(old, a0 - 1, def)]);
      if (e < V.len && !out.some(q => q[0] > e)) out.push([e + 1, CS.autoAt(old, e + 1, def)]);
    }
    // a bend on the point before the paste now shapes the segment into it: dropped where its old end was taken away
    const prev = out.filter(q => q[0] < a0).pop(); if (prev && prev[2] && old) { const nx = old[old.indexOf(prev) + 1]; if (nx && nx[0] >= a0 && nx[0] <= e) prev.length = 2; }
    A[V.k] = out.concat(add).sort((p, q) => p[0] - q[0]);
    this.sel = new Set(add); this.hover = null; this.tidy(V); return add.length;
  }
  // a double-click: on a point it takes it away, anywhere else it puts one there (on the grid; Alt: free)
  dbl(V, x, y, e) {
    const h = this.hit(V, x, y); this.app.begin();
    if (h) { this.remove(V, q => q !== h); this.sel.delete(h); }
    else { const t = Math.max(0, Math.min(V.len, Math.round(e.altKey ? V.xt(x) : V.snap(V.xt(x))))), q = [t, this.val(V, y)]; this.set(V, t, t, [q]); this.sel.clear(); this.sel.add(q); }
    this.tidy(V, !h); this.hover = null; this.app.commit(); this.app.touched();   // [12-17 こあ] a point put on the dashed line (at the resting value) stays
  }
  // the pointer over the line with no button: what it is over, and the cursor that says what a press does
  over(V, x, y, tool) {
    const h = this.hit(V, x, y); const ch = h !== this.hover; this.hover = h;
    const cur = h ? (this.drag && this.drag.mode === 'move' ? 'grabbing' : 'grab') : (tool === 'select' || tool === 'curve') && this.seg(V, x, y, tool !== 'curve') || tool === 'select' && this.edge(V, x, y) ? 'ns-resize' : tool === 'draw' || tool === 'erase' ? window.StudioRing.cursor(tool) : 'default';
    return { changed: ch, cursor: cur };
  }
  down(V, e, tool, x, y) {
    const A = this.app, tAt = xx => Math.max(0, Math.min(V.len, Math.round(V.xt(xx))));
    this.V = V; const sel = this.selOf(V), hit = this.hit(V, x, y);
    // a point under the pointer is dragged whatever the tool (only the select tool's Shift adds to the picks); the
    // eraser's press that does not move takes it away
    if (hit && tool !== 'select') {
      if (!sel.has(hit)) { sel.clear(); sel.add(hit); }
      A.begin(); this.drag = { mode: 'move', pt: hit, x0: x, y0: y, orig: [...sel].map(q => [q, q[0], q[1]]), tap: tool === 'erase' }; return true;
    }
    if (tool === 'curve') {
      const seg = this.seg(V, x, y, false); if (!seg) { this.drag = { mode: 'none' }; return true; }
      A.begin(); const P = this.pts(V), nx = P[P.indexOf(seg) + 1]; this.drag = { mode: 'bend', seg, c0: seg[2] || 0, y0: y, up: nx[1] >= seg[1] }; return true;
    }
    if (tool === 'select') {
      if (hit) {
        if (e.shiftKey) { if (sel.has(hit)) sel.delete(hit); else sel.add(hit); } else if (!sel.has(hit)) { sel.clear(); sel.add(hit); }
        if (!sel.has(hit)) { this.drag = { mode: 'none' }; return true; }
        A.begin(); this.drag = { mode: 'move', pt: hit, x0: x, y0: y, orig: [...sel].map(q => [q, q[0], q[1]]) }; return true;
      }
      const seg = this.seg(V, x, y);
      if (seg) {
        A.begin(); const P = this.pts(V), nx = P[P.indexOf(seg) + 1];
        if (e.altKey) this.drag = { mode: 'bend', seg, c0: seg[2] || 0, y0: y, up: nx[1] >= seg[1] };
        else { sel.clear(); sel.add(seg); sel.add(nx); this.drag = { mode: 'lift', pt: seg, y0: y, orig: [[seg, seg[1]], [nx, nx[1]]], span: [seg[0], nx[0]] }; }
        return true;
      }
      // the flat line before the first point / after the last: it goes up or down with the point at its end
      const ed = this.edge(V, x, y);
      if (ed) { A.begin(); sel.clear(); sel.add(ed.pt); this.drag = { mode: 'lift', pt: ed.pt, y0: y, orig: [[ed.pt, ed.pt[1]]], span: [ed.a, ed.b] }; return true; }
      if (!e.shiftKey) sel.clear();
      this.drag = { mode: 'band', x0: x, y0: y, x1: x, y1: y, keep: new Set(sel) }; return true;
    }
    A.begin();
    if (tool === 'erase') { this.drag = { mode: 'erase', x0: x }; this.move(V, e, x, y); return true; }
    // the pen: a line drawn freehand (Shift: a straight line from where it started)
    const t0 = tAt(x), v0 = this.val(V, y);
    this.drag = { mode: 'draw', line: e.shiftKey, x0: x, y0: y, x1: x, y1: y, t0, v0, lt: t0, lx: x };
    this.set(V, t0, t0, [[t0, v0]]); A.touched(); return true;
  }
  move(V, e, x, y) {
    const D = this.drag, A = this.app; if (!D) return false; V = this.V || V;
    const tAt = xx => Math.max(0, Math.min(V.len, Math.round(V.xt(xx)))), tr = V.track();
    let fine = false;
    if (D.mode === 'move' || D.mode === 'lift') {
      if (D.mode === 'move' && !D.moved && Math.hypot(x - D.x0, y - D.y0) < 3) return true; D.moved = true;
      // Ctrl (⌘) held: the pointer moves the points a quarter as far, off the grid (from where it is when pressed, so
      // nothing jumps)
      fine = e.ctrlKey || e.metaKey; const f = fine ? 0.25 : 1;
      if (D.lx == null) { D.lx = D.x0 != null ? D.x0 : x; D.ly = D.y0; D.ex = D.lx; D.ey = D.ly; }
      D.ex += (x - D.lx) * f; D.ey += (y - D.ly) * f; D.lx = x; D.ly = y; x = D.ex; y = D.ey;
    }
    if (D.mode === 'move') {
      // the picks move together: by the grid (Alt: free) for the one held, within the points around them
      const P = tr.auto[V.k], sel = this.sel, held = D.orig.find(o => o[0] === D.pt), R = CS.autoR(V.k, V.id);
      let dt = Math.round((e.altKey || fine ? V.xt(x) - V.xt(D.x0) + held[1] : V.snap(V.xt(x) - V.xt(D.x0) + held[1])) - held[1]);
      const dv = V.v(y) - V.v(D.y0);
      let lo = -Infinity, hi = Infinity;
      for (const [q, t0] of D.orig) {
        const k = P.indexOf(q); let j = k - 1; while (j >= 0 && sel.has(P[j])) j--; let m = k + 1; while (m < P.length && sel.has(P[m])) m++;
        lo = Math.max(lo, (j >= 0 ? P[j][0] + 1 : 0) - t0); hi = Math.min(hi, (m < P.length ? P[m][0] - 1 : V.len) - t0);
      }
      dt = Math.max(lo, Math.min(hi, dt));
      const snapV = v => { v = Math.max(R.lo, Math.min(R.hi, Math.round(v))); if (V.k === 'pb' && tr.pbs) v = Math.round(CS.pbSnap(v, CS.pbRange(tr)) * 10) / 10; if (V.k === 'pan' && CS.panKind(CS.chan(V.id)) === 'lcr') v = v < -33 ? -100 : v > 33 ? 100 : 0; return v; };
      for (const [q, t0, v0] of D.orig) { q[0] = t0 + dt; q[1] = snapV(v0 + dv); }
      P.sort((a, b) => a[0] - b[0]);
    } else if (D.mode === 'lift') {
      // the segment's two ends by the same amount, kept in the range together (so the line keeps its shape)
      const R = CS.autoR(V.k, V.id); let dv = V.v(y) - V.v(D.y0);
      for (const [, v0] of D.orig) dv = Math.max(R.lo - v0, Math.min(R.hi - v0, dv));
      const snapV = v => { v = Math.max(R.lo, Math.min(R.hi, Math.round(v))); if (V.k === 'pb' && tr.pbs) v = Math.round(CS.pbSnap(v, CS.pbRange(tr)) * 10) / 10; if (V.k === 'pan' && CS.panKind(CS.chan(V.id)) === 'lcr') v = v < -33 ? -100 : v > 33 ? 100 : 0; return v; };
      for (const [q, v0] of D.orig) q[1] = snapV(v0 + dv);
    } else if (D.mode === 'bend') {
      const c = Math.max(-1, Math.min(1, D.c0 + (y - D.y0) / 70 * (D.up ? 1 : -1)));
      if (Math.abs(c) < 0.03) D.seg.length = 2; else D.seg[2] = Math.round(c * 100) / 100;
    } else if (D.mode === 'band') {
      D.x1 = x; D.y1 = y; const P = this.pts(V) || [];
      const xa = Math.min(D.x0, x), xb = Math.max(D.x0, x), ya = Math.min(D.y0, y), yb = Math.max(D.y0, y);
      this.sel.clear(); for (const q of D.keep) this.sel.add(q);
      for (const q of P) { const qx = V.tx(q[0]), qy = V.y(q[1]); if (qx >= xa && qx <= xb && qy >= ya && qy <= yb) this.sel.add(q); }
      return true;
    } else if (D.mode === 'erase') {
      const a = V.xt(Math.min(D.x0, x) - 4), b = V.xt(Math.max(D.x0, x) + 4);
      this.remove(V, q => q[0] < a || q[0] > b);
    } else if (D.mode === 'draw') {
      D.x1 = x; D.y1 = y; const t = tAt(x), v = this.val(V, y);
      if (D.line) this.set(V, D.t0, t, [[D.t0, D.v0], [t, v]]);
      else {
        if (Math.abs(x - D.lx) < 3 && t !== D.t0) { const last = tr.auto[V.k].find(q => q[0] === D.lt); if (last) last[1] = v; }
        else { this.set(V, D.lt, t, [[D.lt, CS.autoAt(tr.auto[V.k], D.lt, CS.autoDef(V.k, tr))], [t, v]]); D.lt = t; D.lx = x; }
      }
    } else return true;
    A.touched(); return true;
  }
  up() {
    const D = this.drag, V = this.V; this.drag = null; if (!D) return false;
    if (D.mode === 'none' || D.mode === 'band') return true;
    if (D.mode === 'move' && D.tap && !D.moved) { this.remove(V, q => q !== D.pt); this.sel.delete(D.pt); this.hover = null; }
    this.tidy(V); this.app.commit(); this.app.touched(); return true;
  }
  /* the line drawn in a box: o = { g, x0, x1, top, bot, fill (the area under it), points (its handles), scale (marks
     at the resting value and the ends), dim (drawn faint: not the line being edited) } */
  draw(V, o) {
    const g = o.g, L = look(V.k, V.id), P = this.pts(V), tA = V.xt(o.x0), tB = V.xt(o.x1), def = this.def(V), AC = L.c;
    if (o.scale) for (const v of L.marks) { const y = Math.round(V.y(v)) + .5; const main = v === L.main; g.strokeStyle = main ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)'; g.setLineDash(main ? [] : [3, 4]); g.beginPath(); g.moveTo(o.x0, y); g.lineTo(o.x1, y); g.stroke(); }
    g.setLineDash([]);
    g.save(); g.beginPath(); g.rect(o.x0, o.top - 2, o.x1 - o.x0, o.bot - o.top + 4); g.clip();
    if (P) {
      const step = 3 / Math.max(1e-6, (V.tx(1) - V.tx(0)));
      const line = () => { g.beginPath(); g.moveTo(o.x0, V.y(CS.autoAt(P, tA))); path(P, tA, tB, (t, v) => g.lineTo(Math.max(o.x0, Math.min(o.x1, V.tx(t))), V.y(v)), step); g.lineTo(o.x1, V.y(CS.autoAt(P, tB))); };
      if (o.fill) { const base = V.y(V.k === 'pb' || V.k === 'pan' ? 0 : CS.autoR(V.k, V.id).lo); line(); g.lineTo(o.x1, base); g.lineTo(o.x0, base); g.closePath(); g.fillStyle = rgba(AC, o.dim ? .05 : .1); g.fill(); }
      line(); g.strokeStyle = o.dim ? rgba(AC, .45) : AC; g.lineWidth = o.dim ? 1.2 : 2; g.stroke(); g.lineWidth = 1;
      if (o.points && (V.tx(4) - V.tx(0) > 3 || P.length < 400)) {
        const hv = this.hover, dg = this.drag && this.drag.pt, sel = this.sel;
        for (const q of P) { const x = V.tx(q[0]); if (x < o.x0 - 4 || x > o.x1 + 4) continue; const y = V.y(q[1]), on = q === hv || q === dg, pk = sel.has(q); g.fillStyle = on || pk ? '#fff' : AC; const r = on || pk ? 3 : 2; g.fillRect(Math.round(x) - r, Math.round(y) - r, r * 2, r * 2); if (pk) { g.strokeStyle = AC; g.strokeRect(Math.round(x) - 4.5, Math.round(y) - 4.5, 9, 9); } }
        const q = (dg && P.includes(dg) ? dg : null) || (hv && P.includes(hv) ? hv : null);
        if (q && q === dg && this.drag.moved !== false && this.app.tag) {
          // dragged: the help tag (where the point is, its value, how far it went; a segment: its span)
          const D = this.drag, T = G.T, A = this.app, name = A.autoName(V.k, V.id), o0 = D.orig.find(r => r[0] === q), n = D.orig.length;
          const v0 = o0 ? (D.mode === 'lift' ? o0[1] : o0[2]) : q[1], dv = Math.round((q[1] - v0) * 10) / 10, rows = [];
          if (D.mode === 'lift') rows.push([T('dtSpan'), A.fmtPos(D.span[0]) + ' – ' + A.fmtPos(D.span[1])]);
          else rows.push([T('dtPos'), A.fmtPos(q[0])]);
          rows.push([T('dtVal'), this.label(V, q[1])]); if (dv) rows.push([T('dtDelta'), (dv > 0 ? '+' : '−') + this.label(V, Math.abs(dv)).replace(/^\+/, ''), true]);
          A.tag({ title: (D.mode === 'lift' ? T('dtLift') : T('dtPoint')) + ' · ' + name + (D.mode !== 'lift' && n > 1 ? ' ×' + n : ''), color: L.c, rows, cv: g.canvas, x: V.tx(q[0]), y: V.y(q[1]) });
        } else if (q && q !== dg) { const x = V.tx(q[0]), y = V.y(q[1]); g.font = '600 12px "JetBrains Mono", monospace'; g.textBaseline = 'bottom'; const tx = (q === dg ? this.app.fmtPos(q[0]) + '  ' : '') + this.label(V, q[1]), tw = g.measureText(tx).width, lx = Math.min(o.x1 - tw - 6, x + 6), ly = Math.max(o.top + 14, y - 4); g.fillStyle = 'rgba(10,13,18,.85)'; g.fillRect(lx - 3, ly - 14, tw + 6, 16); g.fillStyle = '#fff'; g.fillText(tx, lx, ly); }
      }
    } else if (!o.dim) {
      const y = Math.round(V.y(def)) + .5; g.strokeStyle = rgba(AC, .45); g.setLineDash([6, 5]); g.beginPath(); g.moveTo(o.x0, y); g.lineTo(o.x1, y); g.stroke(); g.setLineDash([]);
    }
    g.restore();
    const D = this.drag;
    const same = this.V && this.V.id === V.id && this.V.k === V.k;
    if (D && same && D.mode === 'band') { g.fillStyle = rgba(AC, .1); g.strokeStyle = rgba(AC, .8); g.fillRect(Math.min(D.x0, D.x1), Math.min(D.y0, D.y1), Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); g.strokeRect(Math.min(D.x0, D.x1) + .5, Math.min(D.y0, D.y1) + .5, Math.abs(D.x1 - D.x0), Math.abs(D.y1 - D.y0)); }
    if (D && same && D.mode === 'draw' && D.line) { g.strokeStyle = '#fff'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(D.x0, D.y0); g.lineTo(D.x1, D.y1); g.stroke(); g.setLineDash([]); }
  }
}
AutoEdit.path = path;
G.StudioAutoEdit = AutoEdit;
})(typeof globalThis !== 'undefined' ? globalThis : this);

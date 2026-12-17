// GHOST TRAIN (PC Engine): capture a scene of the browser game (CONTINUE?, GAME OVER …) frame by frame from the game's own
// drawing (from the SFC port's tools/scenecap.js, with the game.js lines read from the page: tools/page.js serves it changed), split into groups by the line of the scene's function that each drawing call comes from (as cardcap.js):
//   'bg'   pictures that stay in place: cut into 8×8 tiles on the SFC screen's grid; each frame a grid of tile ids
//   'grid' the same, cut into 16×16 cells on the group's own grid (sprites that keep their place: their looks change)
//   'obj'  things that move: each call of the group's method is one instance; each frame each instance's picture
//          (an image id, deduped) and its place
// Calls the ROM makes itself (the beam: storyBeam) are recorded with their arguments instead of drawn.
//   capture(page, spec) → { T, groups: { name: … }, imgs: [{ w, h, b64 }], tiles8: [hex], cells16: [hex], rec: {...} }
// spec: { fn (the game's method), T, setup (code run in the page before), rest: [[a, b, value]] (BBCard.k(t, a, b) held),
//   groups: [{ name, kind, re (a line of fn), to (re: the group runs to this line, exclusive), wrap (obj: a method of the
//   game whose calls are the instances) }], quant: { aim: step } (storyCart's aim rounded), { swing: { 'per,damp': step } }, rec: ['storyBeam'] }
const fs = require('fs'), path = require('path');
let SRC = null;   // (game.js as the page has it)

function fnLines(fn, groups, soft) {
  const L = SRC.split('\n');
  const start = L.findIndex(l => new RegExp('^  ' + fn + '\\([^)]*\\) \\{').test(l)) + 1; if (!start) throw new Error('no ' + fn);
  let end = start; while (!/^  \},?$/.test(L[end])) end++; end++;   // 1-based, the closing line
  const map = {};   // line → group
  for (const g of groups) {
    const re = new RegExp(g.re); let hit = 0;
    for (let l = start; l <= end; l++) if (re.test(L[l - 1])) {
      hit++; map[l] = g.name;
      if (g.to) { const re2 = new RegExp(g.to); for (let m = l + 1; m <= end && !re2.test(L[m - 1]); m++) map[m] = g.name; }
    }
    if (!hit && !soft) throw new Error(fn + ': no line for ' + g.name + ' /' + g.re + '/');
    if (hit) g._hit = 1;
  }
  return { start, end, map };
}
const checkHits = (groups) => { for (const g of groups) if (!g._hit) throw new Error('no line for ' + g.name + ' /' + g.re + '/'); };

// (spec.fns: more functions whose lines are mapped to the groups, as the story scenes (openArt from drawStory); spec.call:
// code run each frame in place of G[fn]() (G, K, D, S, t); spec.grid: the 'bg' groups' grid origin [x, y] (mod 8),
// default [0, 6]; an 'obj' group's wrap may name a method of K ('K.pop'); split: each drawing call is an instance)
async function capture(page, spec) {
  if (!SRC) SRC = await page.evaluate(() => fetch('/bitbox/games/ghost/game.js').then(r => r.text()));
  const fns = [spec.fn, ...(spec.fns || [])];
  const lns = fns.map(f => fnLines(f, spec.groups.filter(g => !g.fn || g.fn === f), true));
  const ln = { ranges: lns.map(l => [l.start, l.end]), map: Object.assign({}, ...lns.map(l => l.map)) };
  checkHits(spec.groups); spec.groups.forEach(g => delete g._hit);
  return page.evaluate(([spec, ln]) => {
    const G = BBX.game, K = BBCard, D = BB.D, W = 320, H = 240, M = spec.margin || 0, OW = W + 2 * M, OH = H + 2 * M;   // (margin: the moving things' canvases reach M past the screen: no clipped looks)
    if (spec.setup) (new Function('G', 'K', 'D', spec.setup))(G, K, D);
    const S = G.S;
    const names = spec.groups.map(g => g.name), kind = {}, split = {}; for (const g of spec.groups) { kind[g.name] = g.kind; split[g.name] = !!g.split; }
    const cv = {}, cx = {};
    for (const n of names) { cv[n] = document.createElement('canvas'); cv[n].width = W; cv[n].height = H; cx[n] = cv[n].getContext('2d'); cx[n].imageSmoothingEnabled = false; }
    const all = names.map(n => cx[n]);
    const groupOf = () => {
      const st = new Error().stack.split('\n');
      for (const s of st) { const m = s.match(/games\/ghost\/game\.js[^:]*:(\d+):/); if (!m) continue; const l = +m[1];
        if (!ln.ranges.some(([a, b]) => l >= a && l <= b)) continue; return ln.map[l] || 'none'; }
      return 'none';
    };
    const ROUTE = new Set(['fillRect', 'drawImage', 'putImageData', 'fill', 'strokeRect', 'fillText', 'stroke']);
    let inst = {};   // obj group → current instance (−1 before the first call)
    const drawn = {};   // obj group → Set of instances that drew this frame
    const fake = new Proxy({}, {
      get(_, k) {
        if (k === 'canvas') return cv[names[0]];
        const v = cx[names[0]][k];
        if (typeof v !== 'function') return v;
        if (ROUTE.has(k)) return (...a) => { const n = groupOf(); if (n === 'none') return; if (kind[n] === 'obj') { if (split[n]) inst[n]++; const i = inst[n]; drawn[n].add(i); objDraw(n, i, k, a); return; } return cx[n][k](...a); };
        return (...a) => { let r; for (const c of all) { const q = c[k](...a); if (c === cx[names[0]]) r = q; }
          for (const c of objAll) { if (M && k === 'setTransform') { if (a.length === 6) c.setTransform(a[0], a[1], a[2], a[3], a[4] + M, a[5] + M); else c.setTransform(new DOMMatrix().translate(M, M).multiply(a[0])); } else if (M && k === 'resetTransform') c.setTransform(1, 0, 0, 1, M, M); else c[k](...a); }
          return r; };
      },
      set(_, k, v) { for (const c of all) c[k] = v; for (const c of objAll) c[k] = v; return true; },
    });
    // obj instances: a canvas each
    const objCv = {}, objAll = [];
    const objCtx = (n, i) => { const key = n + '#' + i; if (!objCv[key]) { const c = document.createElement('canvas'); c.width = OW; c.height = OH; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      // (copy the transform and state of the main context)
      const m = cx[names[0]]; x.setTransform(new DOMMatrix().translate(M, M).multiply(m.getTransform())); x.fillStyle = m.fillStyle; x.strokeStyle = m.strokeStyle; x.lineWidth = m.lineWidth; x.globalAlpha = m.globalAlpha; x.globalCompositeOperation = m.globalCompositeOperation; x.font = m.font; x.textAlign = m.textAlign; x.textBaseline = m.textBaseline;
      objCv[key] = { c, x }; objAll.push(x); } return objCv[key].x; };
    const objDraw = (n, i, k, a) => objCtx(n, i)[k](...a);
    // the instances: wrap the methods
    const saved = {}, savedO = [];
    for (const g of spec.groups) if (g.kind === 'obj') {
      inst[g.name] = -1; drawn[g.name] = new Set();
      if (g.wrap) { const [o, m] = g.wrap.startsWith('K.') ? [K, g.wrap.slice(2)] : [G, g.wrap]; const m0 = o[m]; savedO.push([o, m, m0]); o[m] = function () { inst[g.name]++; return m0.apply(this, arguments); }; }
    }
    // recorded calls
    const rec = {}; for (const m of spec.rec || []) { rec[m] = []; saved[m] = G[m]; }
    let recNow = {};
    for (const m of spec.rec || []) G[m] = function () { (recNow[m] = recNow[m] || []).push([...arguments].map(v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : typeof v === 'object' ? null : v)); };
    if (spec.quant && spec.quant.aim) { const sc = G.storyCart; saved.storyCart = saved.storyCart || sc; const q = spec.quant.aim; G.storyCart = function (x, ry, t, o) { o = Object.assign({}, o, { aim: Math.round(o.aim / q) * q }); return sc.call(this, x, ry, t, o); }; }
    const k0 = K.k, sw0 = K.swing;
    // (quant.swing: { 'per,damp': step }: those swings rounded, so a swinging picture comes back to the same few looks)
    if (spec.quant && spec.quant.swing) K.swing = (t, p, d) => { const v = sw0(t, p, d), q = spec.quant.swing[p + ',' + d]; return q ? Math.round(v / q) * q : v; };
    if (spec.rest) K.k = (t, a, b) => { for (const [ra, rb, v] of spec.rest) if (a === ra && b === rb) return v; return k0(t, a, b); };
    // results
    const tiles8 = new Map(), cells16 = new Map(), imgs = new Map();
    const idOf = (m, hex) => { let i = m.get(hex); if (i === undefined) { i = m.size; m.set(hex, i); } return i; };
    const hexOf = (d, x0, y0, w, h, stride) => { let s = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((y0 + y) * stride + x0 + x) * 4; s += d[o + 3] ? d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + (d[o + 3] === 255 ? '' : '~' + d[o + 3].toString(16).padStart(2, '0')) + '.' : '-'; } return s; };
    const out = { T: spec.T, groups: {}, rec: {} };
    for (const g of spec.groups) out.groups[g.name] = { kind: g.kind, frames: [] };
    const box = {}; for (const n of names) box[n] = [1e9, 1e9, -1, -1];
    const raws = [];
    const old = D.use(fake);
    try {
      for (let t = 0; t < spec.T; t++) {
        S.t = t; S.frame = t; if (spec.each) (new Function('S', 't', 'G', spec.each))(S, t, G);
        for (const c of all) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); }
        for (const key in objCv) { objCv[key].x.setTransform(1, 0, 0, 1, 0, 0); objCv[key].x.clearRect(0, 0, OW, OH); objCv[key].x.setTransform(1, 0, 0, 1, M, M); }
        for (const n in inst) { inst[n] = -1; drawn[n] = new Set(); }
        recNow = {};
        if (spec.call) (new Function('G', 'K', 'D', 'S', 't', spec.call))(G, K, D, S, t); else G[spec.fn]();
        for (const m in rec) rec[m].push(recNow[m] || []);
        const fr = {};
        for (const g of spec.groups) {
          if (g.kind === 'obj') {
            const list = [];
            for (const i of [...drawn[g.name]].sort((a, b) => a - b)) {
              const c = objCv[g.name + '#' + i].x, d = c.getImageData(0, 0, OW, OH).data; let x0 = OW, y0 = OH, x1 = -1, y1 = -1;
              for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) if (d[(y * OW + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
              if (x1 < 0) continue;
              const w = x1 - x0 + 1, h = y1 - y0 + 1, hex = w + 'x' + h + ':' + hexOf(d, x0, y0, w, h, OW);
              list.push([i, idOf(imgs, hex), x0 - M, y0 - M]);
            }
            out.groups[g.name].frames.push(list);
          } else { fr[g.name] = cx[g.name].getImageData(0, 0, W, H).data;
            const d = fr[g.name], b = box[g.name]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } }
        }
        raws.push(fr);
      }
      // bg / grid groups: the grid over the group's box (bg: the SFC screen's 8×8 grid, browser x ≡ 0, y ≡ 6 (mod 8))
      for (const g of spec.groups) {
        if (g.kind === 'obj') continue; const b = box[g.name]; if (b[2] < 0) { out.groups[g.name].empty = 1; continue; }
        const gr = spec.grid || [0, 6], s = g.kind === 'bg' ? 8 : 16, ox = g.kind === 'bg' ? gr[0] : b[0], oy = g.kind === 'bg' ? gr[1] : b[1];
        const gx0 = ox + Math.floor((b[0] - ox) / s) * s, gy0 = oy + Math.floor((b[1] - oy) / s) * s, cols = Math.ceil((b[2] + 1 - gx0) / s), rows = Math.ceil((b[3] + 1 - gy0) / s);
        Object.assign(out.groups[g.name], { x: gx0, y: gy0, cols, rows, size: s });
        const m = s === 8 ? tiles8 : cells16;
        for (const fr of raws) { const d = fr[g.name], ids = [];
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = gx0 + c * s, y = gy0 + r * s; let any = false;
            for (let yy = 0; yy < s && !any; yy++) for (let xx = 0; xx < s; xx++) { const X = x + xx, Y = y + yy; if (X >= 0 && Y >= 0 && X < W && Y < H && d[(Y * W + X) * 4 + 3]) { any = true; break; } }
            if (!any) { ids.push(-1); continue; }
            // (a cell partly off the canvas: the outside is clear)
            let hx = ''; for (let yy = 0; yy < s; yy++) for (let xx = 0; xx < s; xx++) { const X = x + xx, Y = y + yy; if (X < 0 || Y < 0 || X >= W || Y >= H) { hx += '-'; continue; } const o = (Y * W + X) * 4; hx += d[o + 3] ? d[o].toString(16).padStart(2, '0') + d[o + 1].toString(16).padStart(2, '0') + d[o + 2].toString(16).padStart(2, '0') + (d[o + 3] === 255 ? '' : '~' + d[o + 3].toString(16).padStart(2, '0')) + '.' : '-'; }
            ids.push(idOf(m, hx)); }
          out.groups[g.name].frames.push(ids); }
      }
    } finally { D.use(old); K.k = k0; K.swing = sw0; for (const m in saved) G[m] = saved[m]; for (const [o, m, f] of savedO.reverse()) o[m] = f; }
    out.rec = rec;
    if (spec.calc) out.calc = (new Function('G', 'K', 'D', 'S', spec.calc))(G, K, D, S);
    out.tiles8 = [...tiles8.keys()]; out.cells16 = [...cells16.keys()]; out.imgs = [...imgs.keys()];
    return out;
  }, [spec, ln]);
}

// a captured cell / image string → { w, h, px: [hex rgb | null] } (snap the colours with sprpack's snap)
function parse(hex, w, h) {
  if (w === undefined) { const m = hex.match(/^(\d+)x(\d+):/); w = +m[1]; h = +m[2]; hex = hex.slice(m[0].length); }
  const px = []; let i = 0;
  while (i < hex.length) { if (hex[i] === '-') { px.push(null); i++; continue; } const j = hex.indexOf('.', i); const s = hex.slice(i, j); i = j + 1;
    // (the edges of rotated shapes are smoothed by the canvas: half-covered pixels count, the rest are clear)
    if (s.includes('~')) { px.push(parseInt(s.slice(7), 16) >= 128 ? s.slice(0, 6) : null); continue; } px.push(s); }
  if (px.length !== w * h) throw new Error('bad cell ' + px.length + ' ≠ ' + w * h);
  return { w, h, px };
}
module.exports = { capture, parse, fnLines };

// GHOST TRAIN (SFC): the overlay cards (the stage card first) → sprite "movies" for the ROM.  claude/sfc-ghost-spec.md §9
// tools/cardcap.js captures each group of a card at rest, frame by frame, from the game's own drawing. Here:
//   - the colours are the game's palette keys; pixels whose colour runs through the same changes over the movie and
//     that are spread over many cells (the marquee's chasing bulbs) become "animated" palette entries: their colour is
//     rewritten each frame (CGRAM), so those cells never need new tiles;
//   - every other pixel takes its colour's fixed entry. A group is cut in 16×16 cells; each frame, each non-empty
//     cell is a 16×16 sprite piece, its palette (OBJ 4 or 5) the one that holds all its colours;
//   - pieces with the same pixels share VRAM; the frames' changes (new pieces to upload, the cells' pieces and
//     palettes) are what the ROM keeps.
// The caption under the ticket is not sprites: it is drawn on BG3 in a full-width band (tools/cards.js caption()).
const fs = require('fs'), path = require('path');
const SP = require('./sprpack'), C = require('./conv');

const KEYS = Object.keys(SP.PAL);
const HEX = {}; for (const k of KEYS) HEX[SP.PAL[k].map(v => v.toString(16).padStart(2, '0')).join('')] = k;

// RGBA frames → key frames (null = clear)
function keyFrames(g) {
  return g.frames.map(f => { const o = new Array(g.w * g.h).fill(null);
    for (let i = 0; i < g.w * g.h; i++) { const a = f[i * 4 + 3]; if (!a) continue; if (a !== 255) throw new Error('translucent pixel in card'); const h = [f[i * 4], f[i * 4 + 1], f[i * 4 + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); const k = HEX[h]; if (!k) throw new Error('colour not in the palette: #' + h); o[i] = k; }
    return o; });
}

// the animated classes of a group: signature (colours over the frames) → pixels, kept when they change ≥ 3 times
// and cover ≥ minCells cells
function animClasses(kf, w, h, minCells) {
  const T = kf.length, sig = new Map();
  for (let i = 0; i < w * h; i++) {
    let ch = 0, s = ''; for (let t = 0; t < T; t++) { const k = kf[t][i] || '.'; s += k; if (t && k !== (kf[t - 1][i] || '.')) ch++; }
    if (ch < 3) continue;
    let e = sig.get(s); if (!e) sig.set(s, e = { s, px: [], cells: new Set() }); e.px.push(i); e.cells.add(((i / w | 0) >> 4) * 64 + ((i % w) >> 4));
  }
  return [...sig.values()].filter(e => e.cells.size >= minCells);
}


// ---- the palettes ----
// P5 (OBJ palette 5): one fixed palette for the small groups (the chains, the peeking ghost, the conductor)
// P4 (OBJ palette 4): a "line program" down the card: the board's and the ticket's rows use more colours than one
// palette holds, but not on the same lines, so the entries change between them (HDMA, one colour a line) where
// neither the old nor the new colour is drawn. Returns { zones, init: [16 keys/classes], swaps: [{row, idx, key}] }
// rows: [{ y, set: Set }] top to bottom (y absolute, at rest), each set the entries the row needs (keys, '#n' classes)
function lineProgram(rows) {
  // zones: runs of rows whose entries fit in 15
  const zones = []; let cur = null;
  for (const r of rows) {
    if (!r.set.size) { if (cur) cur.rows.push(r); continue; }
    if (cur) { const u = new Set([...cur.set, ...r.set]); if (u.size <= 15) { cur.set = u; cur.rows.push(r); continue; } }
    cur = { set: new Set(r.set), rows: [r] }; zones.push(cur);
  }
  const first = (z, e) => { for (const r of z.rows) if (r.set.has(e)) return r.y; return 1e9; };
  const last = (z, e) => { let y = -1e9; for (const r of z.rows) if (r.set.has(e)) y = r.y; return y; };
  // zone 0: the classes first (they never move), then by first use
  const init = new Array(16).fill(null);
  let k = 1; for (const e of [...zones[0].set].sort((a, b) => (b[0] === '#') - (a[0] === '#') || first(zones[0], a) - first(zones[0], b))) init[k++] = e;
  const swaps = []; let pal = init.slice();
  for (let z = 1; z < zones.length; z++) {
    const Z = zones[z], P = zones[z - 1];
    const need = [...Z.set].filter(e => !pal.includes(e)).sort((a, b) => first(Z, a) - first(Z, b));
    const free = []; for (let i = 1; i < 16; i++) if (!pal[i] || !Z.set.has(pal[i])) free.push(i);
    free.sort((a, b) => (pal[a] ? last(P, pal[a]) : -1e9) - (pal[b] ? last(P, pal[b]) : -1e9));
    if (free.length < need.length) throw new Error('line program: zone ' + z + ' needs ' + need.length + ' entries, ' + free.length + ' free');
    // pair each new entry (by first use) with a free index (by the old colour's last use), then give each swap a line
    const jobs = need.map((e, i) => ({ e, idx: free[i], lo: pal[free[i]] ? last(P, pal[free[i]]) + 1 : -1e9, hi: first(Z, e) }));
    jobs.sort((a, b) => a.hi - b.hi);
    const taken = new Set(swaps.map(s => s.row));
    for (const j of jobs) {
      let y = Math.max(j.lo, j.hi - 40); while (taken.has(y) && y <= j.hi) y++;
      if (y > j.hi) throw new Error('line program: no line for ' + j.e + ' (' + j.lo + '..' + j.hi + ')');
      taken.add(y); swaps.push({ row: y, idx: j.idx, key: j.e }); pal[j.idx] = j.e;
    }
  }
  swaps.sort((a, b) => a.row - b.row);
  return { zones: zones.length, init, swaps };
}
// P4's index of entry e on row y (absolute, at rest)
function p4At(prog, y) { const pal = prog.init.slice(); for (const s of prog.swaps) if (s.row <= y) pal[s.idx] = s.key; return pal; }


// ---- a card → a movie ----
const SX = -32, SY = -6;               // browser screen → SFC screen
const WORLD_Y0 = 16, WORLD_Y1 = 215;   // the lines sprites show on
// 4bpp tiles of a 16×16 piece (TL, TR, BL, BR) from a cell's palette indices (16×16 array)
function pieceBytes(ix) {
  const b = Buffer.alloc(128);
  for (let q = 0; q < 4; q++) { const x0 = (q & 1) * 8, y0 = (q >> 1) * 8, o = q * 32;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const c = ix[(y0 + y) * 16 + x0 + x]; for (let bp = 0; bp < 4; bp++) if (c >> bp & 1) b[o + (bp >> 1) * 16 + y * 2 + (bp & 1)] |= 0x80 >> x; } }
  return b;
}
const c15k = k => C.c15(...SP.PAL[k]);

// The conductor's "CLICK!" right of the ticket (centred at the hole + 40) runs past the SFC screen's right edge
// (browser 255-301 → SFC 223-269): moved left until it ends at 255, and down 10 (under the conductor, who would hide
// its first letters, over the ticket's corner: its shadow keeps it clear). Its pixels: those right of where the ticket itself ends (its rightmost column in the frames without it).
const CLICK_DY = 10;
function clickIn(g) {
  let edge = 1e9;
  for (const f of g.frames) { let mx = -1; for (let i = 0; i < g.w * g.h; i++) if (f[i * 4 + 3]) mx = Math.max(mx, i % g.w); if (mx >= 0) edge = Math.min(edge, mx); }
  if (edge === 1e9) return;
  let mx = -1; for (const f of g.frames) for (let i = 0; i < g.w * g.h; i++) if (f[i * 4 + 3] && i % g.w > edge + 1) mx = Math.max(mx, i % g.w);
  const dx = Math.min(0, 255 - (g.x + SX + mx)) + CLICK_DY * g.w; if (mx < 0 || dx === CLICK_DY * g.w) return;
  g.frames = g.frames.map(f => { const o = Buffer.from(f), w = g.w;
    for (let i = 0; i < w * g.h; i++) if (f[i * 4 + 3] && i % w > edge + 1) o.fill(0, i * 4, i * 4 + 4);
    for (let i = 0; i < w * g.h; i++) if (f[i * 4 + 3] && i % w > edge + 1) f.copy(o, (i + dx) * 4, i * 4, i * 4 + 4);
    return o; });
}

// The NEW ghost plate (stages with a new kind: def.nw). As sprites beside the marquee, the ticket and the rest it
// would take ~165 of the 128 sprites, so on the SFC the marquee, its chains, the peeking ghost and the conductor
// roll up out of sight (taken away from the bottom a row of cells a frame: their pieces stay the same) before the plate rises,
// and the plate takes OBJ palette 5 from them (a palette of its own, set on its first frame: P5b). The plate's
// rise is its own motion (pdy, card.s: group dx flag 2): the frames are put back at its resting place (its box's
// top) and cropped round it, its overshoot left out. Its colours: the box's and the letters' own keys first, the
// portrait's live picture (hundreds of colours) on the few left (nearest); half-transparent pixels (its fade) are
// in from half on.
const PLATE_WIPE = +process.env.PLATE_WIPE || 40, PLATE_HOLD = +process.env.PLATE_HOLD || 0;
const PL_WW = 46, PL_WH = 40;   // its window (tools/cardcap.js)
// The words on it are not in its pieces: src/jp.s PlateText draws them (English in the arcade font, Japanese in
// tools/jp.js's) into the pieces of the cells they cross as those are sent (PlateComp). The game's lines (NWF), a
// few shortened for the SFC's narrower plate (23 letters from x 64), and tools/ja.js's (11 wide letters).
const NWF = (() => { const t = fs.readFileSync(path.join(__dirname, '../../../bitbox/games/ghost/game.js'), 'utf8'); return Function('return ' + t.match(/const NWF = (\{[\s\S]*?\n\});/)[1])(); })();
const NW_SFC = { cog: [, 'THEY ROLL ON THE RAIL.', 'JUMP OR LIGHT THEM!'], comet: [, 'A FAST GHOST OF STARS.'], shell: [, 'EMBERS RAIN ON RAILS.'],
  hand: [, 'CLAWING UP FROM BELOW.', 'JUMP OR LIGHT TO SINK!'] };
const PL_X = 64, PL_EN = [9, 22, 34], PL_JA = [1, 16, 31];
function plateLines(k, top, P5b) {
  const JA = require('./ja'), N = NWF[k], S = NW_SFC[k] || [], col = [N[3], '7', 'E'].map(c => P5b.indexOf(c));
  if (col.some(c => c < 1) || P5b.indexOf('0') < 1) throw new Error('plate colours');
  const en = [0, 1, 2].map(i => ({ s: S[i] || N[i], x: PL_X >> 3, y: top + PL_EN[i], c: col[i], jp: 0 }));
  const ja = [0, 1, 2].map(i => ({ s: JA.nw[k][i], x: PL_X >> 3, y: top + PL_JA[i], c: col[i], jp: 1 }));
  const JP = require('./jp');
  for (const l of en) { if (l.s.length > 23) throw new Error('plate line over 23: ' + l.s); l.w = l.s.length * 8; l.h = 7; }
  for (const l of ja) { const u = JP.units(l.s); if (u > 23) throw new Error('plate line over 23 units: ' + l.s); l.w = u * 8; l.h = 16; }
  return { en, ja, shadow: P5b.indexOf('0') };
}
function prepPlate(cap) {
  const G = cap.groups, g = G.plate; if (!g) return null;
  const T = cap.T, W = g.w, H = g.h;
  const op = g.frames.map(f => { const o = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) if (f[i * 4 + 3] >= 128) { o[i * 4] = f[i * 4]; o[i * 4 + 1] = f[i * 4 + 1]; o[i * 4 + 2] = f[i * 4 + 2]; o[i * 4 + 3] = 255; } return o; });
  const top = op.map(f => { for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < W; x++) if (f[(y * W + x) * 4 + 3]) n++; if (n > 150) return y; } return -1; });
  const rest = top[T - 1], first = top.findIndex(v => v >= 0);
  if (rest < 0 || first < 0) return null;
  const pdy = new Array(T).fill(0);
  // (its rise; then the board's motion — the swing, the exit up — that it hangs from, and its own exit down: + 140 × out)
  const al = op.map((f, t) => { const o = Buffer.alloc(W * H * 4); if (t < first) return o; const d = top[t] - rest;
    pdy[t] = Math.max(0, d) + cap.mot[t][0] + (t >= 94 + cap.E ? Math.round(-cap.mot[t][1] * 140 / 300) : 0);
    for (let y = 0; y < H; y++) { const sy = y + d; if (sy < 0 || sy >= H) continue; f.copy(o, y * W * 4, sy * W * 4, (sy + 1) * W * 4); } return o; });
  // (while it rises and fades in: its first still frame, so the rise loads no new pieces)
  let ts = first; while (ts < T - 1 && !(top[ts] === rest && top.slice(ts).every(v => v === rest))) ts++;
  for (let t = first; t < ts; t++) al[t] = al[ts];
  // (the new face in its window: a still — its most telling frame, the one furthest from the window's usual look —
  // or, with PLATE_HOLD, a frame held that long; the NEW! tag above the box keeps its blink)
  { const pa = cap.plateAt, wx0 = pa.px + 6 - g.x, wy0 = rest + 5, inW = (x, y) => y >= wy0 && y < wy0 + PL_WH && x >= wx0 && x < wx0 + PL_WW, px = (f, i) => f[i * 4] << 16 | f[i * 4 + 1] << 8 | f[i * 4 + 2] | (f[i * 4 + 3] ? 1 << 24 : 0);
    const mode = new Int32Array(W * H); for (let i = 0; i < W * H; i++) { if (!inW(i % W, i / W | 0)) continue; const m = new Map(); let b = 0, bn = 0; for (let t = ts; t < T; t++) { const v = px(al[t], i), n = (m.get(v) || 0) + 1; m.set(v, n); if (n > bn) { bn = n; b = v; } } mode[i] = b; }
    let kf = ts, kn = -1; for (let t = ts; t < T; t++) { let n = 0; for (let i = 0; i < W * H; i++) if (inW(i % W, i / W | 0) && px(al[t], i) !== mode[i]) n++; if (n > kn) { kn = n; kf = t; } }
    const src = t => PLATE_HOLD ? ts + Math.floor((t - ts) / PLATE_HOLD) * PLATE_HOLD : kf;
    for (let t = first; t < T; t++) { const a = al[Math.max(t, ts)], b = al[src(Math.max(t, ts))], o = Buffer.from(a);
      for (let y = wy0; y < wy0 + PL_WH; y++) b.copy(o, (y * W + wx0) * 4, (y * W + wx0) * 4, (y * W + wx0 + PL_WW) * 4); al[t] = o; } }
  // the box round everything it shows: the SFC screen's width (the plate is drawn for it: tools/cardcap.js), its rows
  // from the NEW! tag's top, under the ticket's last row of sprites (the line holds 34 tiles: the ticket's row 28)
  let y0 = 1e9, y1 = -1;
  for (const f of al) for (let i = 0; i < W * H; i++) if (f[i * 4 + 3]) { const y = i / W | 0; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const x0 = -SX - g.x, w = 256, h = y1 - y0 + 1;
  { const tk = G.ticket, tb = tk ? tk.y + SY + 16 * Math.ceil(tk.h / 16) : 0; g.y += Math.max(0, tb - (g.y + y0 + SY)); }
  if (process.env.PLDBG) console.log('plate rows', g.y + y0 + SY, 'box', g.y + rest + SY, 'bottom', g.y + y1 + SY, 'ticket', G.ticket && G.ticket.y + SY, G.ticket && G.ticket.h);
  if (g.y + y1 + SY >= WORLD_Y1) throw new Error('plate under the HUD: ' + (g.y + y1 + SY));
  if (Math.ceil(h / 16) > 4) throw new Error('plate too big: ' + w + '×' + h);
  // its colours: 15 at most
  const cnt = new Map(); for (const f of al) for (let i = 0; i < W * H; i++) if (f[i * 4 + 3]) { const h6 = [f[i * 4], f[i * 4 + 1], f[i * 4 + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); cnt.set(h6, (cnt.get(h6) || 0) + 1); }
  const rgb = h6 => [0, 2, 4].map(k => parseInt(h6.substr(k, 2), 16));
  const kc = NWF[cap.plateAt.k][3], tk = [...new Set(['0', '7', 'E', kc])], h6of = k => SP.PAL[k].map(v => v.toString(16).padStart(2, '0')).join('');
  const keysBy = [...cnt].filter(([h6]) => HEX[h6] && !tk.includes(HEX[h6])).sort((a, b) => b[1] - a[1]);
  const pal = tk.map(h6of); for (const [h6] of keysBy) if (pal.length < 11) pal.push(h6); const NK = pal.length;
  // the rest: a median cut of what is left, into 15 − NK
  const restC = [...cnt].filter(([h6]) => !pal.includes(h6));
  const boxes = [restC.map(([h6, n]) => [rgb(h6), n])];
  while (boxes.length < 15 - NK) {
    let bi = -1, bs = -1, ba = 0; boxes.forEach((b, i) => { if (b.length < 2) return; for (let a = 0; a < 3; a++) { const vs = b.map(e => e[0][a]); const r = (Math.max(...vs) - Math.min(...vs)) * Math.sqrt(b.reduce((s2, e) => s2 + e[1], 0)); if (r > bs) { bs = r; bi = i; ba = a; } } });
    if (bi < 0) break; const b = boxes[bi].sort((p, q) => p[0][ba] - q[0][ba]); let tot = b.reduce((s2, e) => s2 + e[1], 0), acc = 0, k = 0; for (; k < b.length - 1; k++) { acc += b[k][1]; if (acc * 2 >= tot) break; }
    boxes.splice(bi, 1, b.slice(0, k + 1), b.slice(k + 1));
  }
  boxes.forEach((b, i) => { if (!b.length) return; let n = 0; const m = [0, 0, 0]; for (const [c, k] of b) { n += k; for (let a = 0; a < 3; a++) m[a] += c[a] * k; } const c = m.map(v => Math.round(v / n)), key = '~p' + i, h6 = c.map(v => v.toString(16).padStart(2, '0')).join('');
    if (!HEX[h6]) { SP.PAL[key] = c; HEX[h6] = key; } pal.push(h6); });
  const P = pal.map(rgb), near = (c) => { let bi = 0, be = 1e9; P.forEach((p, i) => { const e = 2 * (c[0] - p[0]) ** 2 + 4 * (c[1] - p[1]) ** 2 + 3 * (c[2] - p[2]) ** 2; if (e < be) { be = e; bi = i; } }); return P[bi]; };
  const memo = new Map();
  g.frames = al.map(f => { const o = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x + x0 < 0 || x + x0 >= W) continue; const i = ((y + y0) * W + x + x0) * 4; if (!f[i + 3]) continue; const k = f[i] << 16 | f[i + 1] << 8 | f[i + 2]; let c = memo.get(k); if (!c) memo.set(k, c = near([f[i], f[i + 1], f[i + 2]])); const j = (y * w + x) * 4; o[j] = c[0]; o[j + 1] = c[1]; o[j + 2] = c[2]; o[j + 3] = 255; } return o; });
  g.x += x0; g.y += y0; g.w = w; g.h = h;
  // the marquee, its chains, the peeking ghost and the conductor roll up (P5's, they must be gone before the swap)
  const tb = first - PLATE_WIPE;
  for (const n of ['chain', 'board', 'peek', 'cond']) { const q = G[n]; if (!q) continue;
    q.frames0 = q.frames;   // (the marquee's bulbs: their classes from the frames as they were)
    q.frames = q.frames.map((f, t) => { if (t < tb) return f; const o = Buffer.from(f); o.fill(0, Math.min(q.h, Math.max(0, 16 * (Math.ceil(q.h / 16) - (t - tb + 1)))) * q.w * 4); return o; }); }
  // (5 groups at most: the chains are the plate's group until it rises — on its grid, moved by the same word a
  // frame: the board's dy then — their few pieces re-cut)
  const c = G.chain;
  if (c) { const cx = c.x - g.x, nw = Math.max(g.w, cx + c.w), nh = Math.max(g.h, c.h);
    if (cx < 0 || Math.ceil(nw / 16) * Math.ceil(nh / 16) > 64) throw new Error('chains and plate: ' + cx + ' ' + nw + '×' + nh);
    g.frames = g.frames.map((f, t) => { const o = Buffer.alloc(nw * nh * 4);
      if (t >= first) for (let y = 0; y < g.h; y++) f.copy(o, y * nw * 4, y * g.w * 4, (y + 1) * g.w * 4);
      else { const cf = c.frames[t]; for (let y = 0; y < c.h; y++) cf.copy(o, (y * nw + cx) * 4, y * c.w * 4, (y + 1) * c.w * 4); pdy[t] = c.y - g.y + cap.mot[t][0]; }
      return o; });
    g.w = nw; g.h = nh; delete G.chain; }
  const P5b = [null, ...pal.map(h6 => HEX[h6])];
  return { pdy, swap: first - 1, P5b, text: plateLines(cap.plateAt.k, rest - y0, P5b) };
}

// cap: tools/cardcap.js captureIntro's result. store: { map: Map(hex → id), blocks: [Buffer] } shared by all movies.
// opts: { slots (VRAM pieces the movie may use), budget (uploads a frame), pre (frame 0 has no upload limit) }
function buildIntro(cap, store, opts) {
  const t0 = opts.t0 || 0, T = cap.T - t0, G = cap.groups, kf = {};
  if (G.ticket) clickIn(G.ticket);
  const PL = cap.plateDone || (cap.plateDone = prepPlate(cap) || 'none'); const plate = PL === 'none' ? null : PL;
  if (!plate) delete G.plate;
  for (const n in G) kf[n] = keyFrames(G[n]).slice(t0);
  // the bulbs: animated P4 entries
  const B = G.board, cls = animClasses(B.frames0 ? keyFrames({ w: B.w, h: B.h, frames: B.frames0 }).slice(t0) : kf.board, B.w, B.h, 12), inCls = new Map();
  if (cls.length > 8) throw new Error('too many animated classes: ' + cls.length);
  cls.forEach((c, i) => c.px.forEach(p => inCls.set(p, '#' + i)));
  // P4's line program over the board's and the ticket's rows (all frames)
  const rows = new Map(), addRow = (y, e) => { let s = rows.get(y); if (!s) rows.set(y, s = new Set()); s.add(e); };
  for (const n of ['board', 'ticket']) { const g = G[n]; if (!g) continue; for (const f of kf[n]) for (let i = 0; i < g.w * g.h; i++) if (f[i]) addRow(g.y + (i / g.w | 0), n === 'board' && inCls.has(i) ? inCls.get(i) : f[i]); }
  const ys = [...rows.keys()], R = []; for (let y = Math.min(...ys); y <= Math.max(...ys); y++) R.push({ y, set: rows.get(y) || new Set() });
  const prog = lineProgram(R);
  const p4rows = new Map(); for (const r of R) p4rows.set(r.y, p4At(prog, r.y));
  // P5: the small groups
  const p5 = new Set(); for (const n of ['plate', 'chain', 'peek', 'cond']) if (kf[n]) kf[n].forEach((f, t) => { if (n !== 'plate' || t + t0 <= plate.swap) for (const k of f) if (k) p5.add(k); });
  if (p5.size > 15) throw new Error('P5 over 15: ' + [...p5].join(''));
  const P5 = [null, ...p5];
  // the groups as sprites: ticket and conductor move with the ticket (dx), all with the board (dy)
  const GN = ['chain', 'board', 'peek', 'ticket', 'cond', 'plate'].filter(n => G[n]);
  if (GN.length > 5) throw new Error('groups over 5: ' + GN.join(','));
  const grp = GN.map(n => { const g = G[n]; return { n, g, x: g.x + SX, y: g.y + SY, cols: Math.ceil(g.w / 16), rows: Math.ceil(g.h / 16), dxOn: n === 'plate' ? 2 : n === 'ticket' || n === 'cond' ? 1 : 0, pal: n === 'board' || n === 'ticket' ? 4 : 5 }; });
  const pdy = plate ? plate.pdy.slice(t0) : new Array(T).fill(0);
  for (const q of grp) if (q.cols * q.rows > 255) throw new Error('group too big ' + q.n);
  const mot = cap.mot.slice(t0);   // [dy, dx] per frame
  // the plate's cells its words cross (either language's, with their shadow): composed as sent (src/jp.s PlateComp)
  const tcell = new Set(); if (plate) { const q = grp.find(q => q.n === 'plate');
    for (const l of [...plate.text.en, ...plate.text.ja]) for (let by = l.y >> 4; by <= (l.y + l.h) >> 4; by++) for (let bx = (l.x * 8) >> 4; bx <= (l.x * 8 + l.w) >> 4; bx++) tcell.add(by * q.cols + bx); }
  // each frame: the pieces each cell shows (content hex), those on screen
  const need = [];        // per frame: Map(cellKey → hex)
  for (let t = 0; t < T; t++) {
    const m = new Map();
    for (let gi = 0; gi < grp.length; gi++) { const q = grp[gi], g = q.g, f = kf[q.n][t], [dy, dx] = mot[t];
      for (let by = 0; by < q.rows; by++) for (let bx = 0; bx < q.cols; bx++) {
        const sx = q.x + bx * 16 + (q.dxOn === 1 ? dx : 0), sy = q.y + by * 16 + (q.dxOn === 2 ? pdy[t] : dy);
        if (sx + 16 <= 0 || sx >= 256 || sy + 16 <= WORLD_Y0 || sy >= WORLD_Y1) continue;
        const ix = new Array(256).fill(0); let any = false;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = bx * 16 + x, Y = by * 16 + y; if (X >= g.w || Y >= g.h) continue; const i = Y * g.w + X, k = f[i]; if (!k) continue; any = true;
          let v; if (q.n === 'plate') v = (t + t0 > plate.swap ? plate.P5b : P5).indexOf(k); else if (q.pal === 5) v = P5.indexOf(k); else if (q.n === 'board' && inCls.has(i)) v = prog.init.indexOf(inCls.get(i)); else v = p4rows.get(g.y + Y).indexOf(k);
          if (v < 1) throw new Error('no entry for ' + k + ' in ' + q.n); ix[y * 16 + x] = v; }
        const ci = by * q.cols + bx, comp = q.n === 'plate' && t + t0 > plate.swap && tcell.has(ci);
        if (any || comp) m.set(gi + ':' + ci, (comp ? 'C' + ci + '|' : '') + pieceBytes(ix).toString('hex'));
      } }
    need.push(m);
  }
  // VRAM: slots for the pieces; uploads at most `budget` a frame (frame 0: any number if pre), fetched ahead when needed
  const NS = opts.slots, slotOf = new Map(), free = []; for (let i = NS - 1; i >= 0; i--) free.push(i);
  const nextUse = (hex, t) => { for (let u = t; u < T; u++) for (const h of need[u].values()) if (h === hex) return u; return 1e9; };
  const frames = []; let maxRes = 0, maxUp = 0; const comp = new Map(), compE = [];
  const chg = need.map((m, t) => { if (!t) return m.size; const p = need[t - 1]; let n = 0; for (const [k, h] of m) if (p.get(k) !== h) n++; for (const k of p.keys()) if (!m.has(k)) n++; return n; });
  const cellVal = new Map();   // cellKey → val now
  for (let t = 0; t < T; t++) {
    const want = new Set(need[t].values());
    // free the slots no longer wanted now or within the look-ahead
    for (const [h, sl] of [...slotOf]) if (!want.has(h) && nextUse(h, t) > t + 24) { slotOf.delete(h); free.push(sl); }
    const ups = []; const cap0 = t === 0 && opts.pre ? 1e9 : opts.budget;
    const evict = () => { let best = null, bu = -1; for (const [h, sl] of slotOf) { if (want.has(h)) continue; const u = nextUse(h, t); if (u > bu) { bu = u; best = h; } } if (best == null) return false; free.push(slotOf.get(best)); slotOf.delete(best); return true; };
    for (const h of want) if (!slotOf.has(h)) { if (!free.length && !evict()) throw new Error('out of VRAM slots at t=' + t + ' (' + want.size + ' wanted)'); const sl = free.pop(); slotOf.set(h, sl); ups.push([sl, h]); }
    if (ups.length > cap0) throw new Error('uploads over budget at t=' + t + ': ' + ups.length);
    const nc = () => ups.filter(([, h]) => h[0] === 'C').length;
    if (nc() > PL_COMP) throw new Error('composed pieces over ' + PL_COMP + ' at t=' + t + ': ' + nc());
    if (nc() && chg[t] + ups.length - nc() > PL_LIGHT) console.warn('cards: plate pieces composed on a busy frame, t=' + t);
    // fetch ahead: the next frames' new pieces while the budget and free slots last
    // (not past PF_BUSY of uploads and changed cells together: a frame's drawing has its cost too)
    const cap1 = t === 0 && opts.pre ? cap0 : Math.min(cap0, Math.max(0, PF_BUSY - chg[t]));
    for (let u = t + 1; u < Math.min(T, t + 24) && ups.length < cap1; u++) for (const h of need[u].values()) {
      if (ups.length >= cap1 || free.length <= 2) break; if (slotOf.has(h) || h[0] === 'C') continue; const sl = free.pop(); slotOf.set(h, sl); ups.push([sl, h]); }
    // (the plate's composed pieces early, PL_COMP a frame on the frames with little else to do — the cells that change
    // and the other uploads: their drawing's cost — none on the others; room made by sending away a piece not wanted
    // before them)
    const lim = chg[t] + ups.length - nc() <= PL_LIGHT ? PL_COMP : 0;
    for (let u = t + 1; u < Math.min(T, t + 48) && nc() < lim && ups.length < cap0; u++) for (const h of need[u].values()) {
      if (h[0] !== 'C' || slotOf.has(h) || nc() >= lim || ups.length >= cap0) continue;
      if (free.length <= 2) { let best = null, bu = u; for (const [h2] of slotOf) { if (want.has(h2) || ups.some(e => e[1] === h2)) continue; const nu = nextUse(h2, t); if (nu > bu) { bu = nu; best = h2; } } if (best == null) break; free.push(slotOf.get(best)); slotOf.delete(best); }
      const sl = free.pop(); slotOf.set(h, sl); ups.push([sl, h]); }
    maxRes = Math.max(maxRes, slotOf.size); maxUp = Math.max(maxUp, ups.length);
    // the cells' changes
    const ch = []; const seen = new Set();
    for (const [ck, h] of need[t]) { seen.add(ck); const v = slotOf.get(h) + 1; if (cellVal.get(ck) !== v) { cellVal.set(ck, v); ch.push([ck, v]); } }
    for (const ck of [...cellVal.keys()]) if (!seen.has(ck) && cellVal.get(ck)) { cellVal.set(ck, 0); ch.push([ck, 0]); }
    const blk = h => { let id = store.map.get(h); if (id == null) { id = store.blocks.length; store.map.set(h, id); store.blocks.push(Buffer.from(h, 'hex')); } return id; };
    const up = ups.map(([sl, h]) => { if (h[0] !== 'C') return [sl, blk(h)];
      let j = comp.get(h); if (j == null) { const ci = +h.slice(1, h.indexOf('|')), q = grp.find(q => q.n === 'plate'); j = compE.length; comp.set(h, j); compE.push([blk(h.slice(h.indexOf('|') + 1)), ci % q.cols, ci / q.cols | 0]); }
      return [sl, 0x8000 | j]; });
    frames.push({ up, ch: ch.map(([ck, v]) => { const [gi, ci] = ck.split(':').map(Number); return [gi, ci, v ? v | (grp[gi].pal === 5 ? 0x80 : 0) : 0]; }) });
  }
  // the animated colours per frame
  const clsCol = cls.map(c => [...c.s].map(k => k === '.' ? 0 : c15k(k)));
  // the caption: its band and its text ('m' pixels), drawn on BG2 rows 30-31
  let cap2 = null;
  if (G.caption) { const g = G.caption, kc = kf.caption; let tt = -1; for (let t = 0; t < T; t++) if (kc[t].some(k => k === 'm')) { tt = t; break; }
    if (tt >= 0) { let on = T, off = 0; for (let t = 0; t < T; t++) if (kc[t].some(k => k)) { on = Math.min(on, t); off = Math.max(off, t + 1); }
      const f = kc[tt]; let ty0 = 1e9, ty1 = -1; for (let i = 0; i < g.w * g.h; i++) if (f[i] === 'm') { const y = i / g.w | 0; ty0 = Math.min(ty0, y); ty1 = Math.max(ty1, y); }
      cap2 = { on, off, bandY: g.y + SY, bandH: g.h, textY: g.y + SY + ty0, textH: ty1 - ty0 + 1, x: g.x + SX, w: g.w, px: f.map((k, i) => k === 'm' && (i / g.w | 0) >= ty0 && (i / g.w | 0) <= ty1 ? 1 : 0), ty0 };
    } }
  return { T, t0, grp, mot, prog, P5, cls, clsCol, frames, cap: cap2, maxRes, maxUp, pdy, swap: plate && plate.swap >= t0 ? plate.swap - t0 : 255, P5b: plate ? plate.P5b : null, pl: plate ? { ...plate.text, entries: compE } : null };
}

// the plate's record (src/jp.s PlateText, PlateComp): 0 the shadow's colour, 1 the English lines' offset (word),
// 3 the Japanese lines', 5 the composed pieces, then each: its base piece (word), cell column, row; lines: n, then
// each: column (8 px), row, colour, font (0 the arcade font, 1 tools/jp.js's), its codes, 0
const PL_COMP = +process.env.PL_COMP || 2, PL_LIGHT = +process.env.PL_LIGHT || 4, PF_BUSY = +process.env.PF_BUSY || 24;
function plateRecord(pl) {
  const JP = require('./jp'), E = Buffer.alloc(6 + pl.entries.length * 4);
  E[0] = pl.shadow; E[5] = pl.entries.length; pl.entries.forEach(([b, cx, cy], j) => { E.writeUInt16LE(b, 6 + j * 4); E[8 + j * 4] = cx; E[9 + j * 4] = cy; });
  const lines = ls => Buffer.concat([Buffer.from([ls.length]), ...ls.map(l => Buffer.concat([Buffer.from([l.x, l.y, l.c, l.jp]), l.jp ? JP.enc(l.s) : Buffer.from(l.s + '\0', 'latin1')]))]);
  const en = lines(pl.en), ja = lines(pl.ja); E.writeUInt16LE(E.length, 1); E.writeUInt16LE(E.length + en.length, 3);
  return Buffer.concat([E, en, ja]);
}


// ---- the caption on BG2 rows 30 (and 31): the text in the arcade font, gold ('m', palette 7 index 1), centred; two
// lines when it is wider than the screen allows
const CORE = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8');
const G7 = JSON.parse(CORE.match(/const G7 = (\{.*?\});/)[1]);
// (at most CAP_MAX tiles: card.s card_cslot. A caption over it puts its letters on whole cells, one tile a letter)
const CAP_MAX = 32;
function captionTiles(q, snap) {
  const words = q.split(' '), fit = s => s.length * 8 - 1 <= 240;
  let lines = [q];
  if (!fit(q)) { let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '); const w = Math.max(a.length, b.length); if (fit(a) && fit(b) && (!best || w < best.w)) best = { a, b, w }; } if (!best) throw new Error('caption too long: ' + q); lines = [best.a, best.b]; }
  const tiles = [], tmap = new Map(), maps = [];
  for (const ln of lines) {
    const bm = new Uint8Array(256 * 8), x0 = snap ? (128 - ln.length * 4) & ~7 : 128 - ((ln.length * 8 - 1) >> 1);
    [...ln].forEach((ch, i) => { const g = G7[ch]; if (ch === ' ') return; if (!g) throw new Error('no glyph ' + ch); for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (g[y * 7 + x] === '#') bm[y * 256 + x0 + i * 8 + x] = 1; });
    const row = Buffer.alloc(32);
    for (let c = 0; c < 32; c++) { const t = Buffer.alloc(32); let any = false; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (bm[y * 256 + c * 8 + x]) { t[y * 2] |= 0x80 >> x; any = true; }
      if (!any) continue; const h = t.toString('hex'); let id = tmap.get(h); if (id == null) { id = tiles.length; tmap.set(h, id); tiles.push(t); } row[c] = id + 1; }
    maps.push(row);
  }
  if (tiles.length > CAP_MAX) { if (snap) throw new Error('caption over ' + CAP_MAX + ' tiles: ' + q); return captionTiles(q, true); }
  return { lines: lines.length, tiles, maps };
}

// ---- a movie as bytes (src/card.s reads it). All offsets from the movie's start.
//   0 T  1 groups  2 classes  3 swaps  4 caption on  5 caption off  6 lines  7 tiles
//   8 P5 (15 words)  38 P4 init (15 words: colour, or $8000 + class)  68 offsets: mot, cls, frames, caption tiles, maps (5 words)
//   78 the caption band's first line, 79 its text's first line (the second line's 10 below)
//   80 the caption blinks until this frame (the browser's t < 52; an again card starts at 60, so 0)
//   81 the band's height
//   82 groups × 6: x, y (words, the rest place on the SFC screen), cols, dx (1 = moves with the ticket)
//   then swaps × 5: row (word, at rest), index, colour (word);  mot: T × (dy byte, dx word), then the plate's group's: T × dy word
//   byte, its frame (byte, 255 none), its palette 5 (15 words);  cls: T × classes words;
//   frames: T word offsets, then each: n, n × (slot, block word), m, m × (group, cell, value: slot + 1 | $80 palette 5)
//   caption: tiles (32 bytes each, 4bpp, palette index 1), maps (32 bytes a line: tile + 1, 0 none)
function encode(m) {
  const parts = [], at = () => parts.reduce((a, b) => a + b.length, 0);
  const H = Buffer.alloc(82); parts.push(H);
  H[0] = m.T; H[1] = m.grp.length; H[2] = m.cls.length; H[3] = m.prog.swaps.length;
  const cap = m.capT; H[4] = cap ? m.cap.on : 255; H[5] = cap ? m.cap.off : 0; H[6] = cap ? cap.lines : 0; H[7] = cap ? cap.tiles.length : 0;
  H[78] = cap ? m.cap.bandY : 0; H[79] = cap ? m.cap.textY : 0; H[80] = Math.max(0, 52 - (m.t0 || 0)); H[81] = cap ? m.cap.bandH : 0;
  for (let i = 1; i < 16; i++) H.writeUInt16LE(m.P5[i] ? c15k(m.P5[i]) : 0, 8 + (i - 1) * 2);
  for (let i = 1; i < 16; i++) { const e = m.prog.init[i]; H.writeUInt16LE(e == null ? 0 : e[0] === '#' ? 0x8000 | +e.slice(1) : c15k(e), 38 + (i - 1) * 2); }
  const G = Buffer.alloc(m.grp.length * 6); m.grp.forEach((q, i) => { G.writeInt16LE(q.x, i * 6); G.writeInt16LE(q.y, i * 6 + 2); G[i * 6 + 4] = q.cols; if (q.rows > 7) throw new Error('group rows ' + q.n); G[i * 6 + 5] = q.dxOn | (q.n === 'board' || q.n === 'ticket' || q.n === 'plate' ? q.rows << 2 : 0); }); parts.push(G);   // (bits 2-4: a wide group's rows, which CardFit keeps clear)
  const S = Buffer.alloc(m.prog.swaps.length * 5); m.prog.swaps.forEach((w, i) => { S.writeInt16LE(w.row + SY, i * 5); S[i * 5 + 2] = w.idx; S.writeUInt16LE(c15k(w.key), i * 5 + 3); }); parts.push(S);
  H.writeUInt16LE(at(), 68); const M = Buffer.alloc(m.T * 3); m.mot.forEach(([dy, dx], t) => { M.writeInt8(dy, t * 3); M.writeInt16LE(dx, t * 3 + 1); }); parts.push(M);
  // (then the plate's group's motion, T words, the frame it takes palette 5 on (255 none) and that palette, 15 words)
  const PD = Buffer.alloc(m.T * 2 + 1 + 30); m.pdy.forEach((v, t) => PD.writeInt16LE(v, t * 2)); PD[m.T * 2] = m.swap; if (m.P5b) for (let i = 1; i < 16; i++) PD.writeUInt16LE(m.P5b[i] ? c15k(m.P5b[i]) : 0, m.T * 2 + 1 + (i - 1) * 2); parts.push(PD);
  H.writeUInt16LE(at(), 70); const CL = Buffer.alloc(m.T * m.cls.length * 2); for (let t = 0; t < m.T; t++) m.clsCol.forEach((c, j) => CL.writeUInt16LE(c[t], (t * m.cls.length + j) * 2)); parts.push(CL);
  H.writeUInt16LE(at(), 72); const FO = Buffer.alloc(m.T * 2); parts.push(FO);
  m.frames.forEach((f, t) => { FO.writeUInt16LE(at(), t * 2); const b = Buffer.alloc(2 + f.up.length * 3 + f.ch.length * 3); let o = 0; b[o++] = f.up.length; for (const [sl, id] of f.up) { b[o++] = sl; b.writeUInt16LE(id, o); o += 2; } b[o++] = f.ch.length; for (const [g, c, v] of f.ch) { b[o++] = g; b[o++] = c; b[o++] = v; } parts.push(b); });
  H.writeUInt16LE(at(), 74); if (cap) parts.push(...cap.tiles.map(t => { const b = Buffer.alloc(32); t.copy(b); return b; }));
  H.writeUInt16LE(at(), 76); if (cap) parts.push(...cap.maps);
  const out = Buffer.concat(parts); if (out.length > 0x8000) throw new Error('movie over 32 KB'); return out;
}

module.exports = { plateRecord, keyFrames, animClasses, lineProgram, p4At, buildIntro, captionTiles, encode, SX, SY };

/* GHOST TAXI — the five towns (claude/bitbox-taxi-spec.md §3). A town is a grid of cells (1 unit ≈ 4 m): streets two or
   three cells wide between blocks of houses, made the same way every time from the district's seed. What the picture and
   the play need is worked out here once per district:
   - cell types (ROAD, PLAZA, GRASS, WATER, BUILD, LOW) and for walls their height and facade (style, variant);
   - the street graph (nodes at the crossings, edges along the streets with a lane each way) the night traffic drives;
   - the places (landmarks: a facade with its sign, a stop on the street in front), the kerbs where ghosts wait;
   - the props (lamps, trees, lantern strings, stalls, graves …) and the lights baked into the ground;
   - the distance fields the guide wisp follows (to any cell, made on demand and kept).
   x runs east, y south; a cell (i, j) is x ∈ [i, i+1), y ∈ [j, j+1). */
(function () {
'use strict';
const ROAD = 0, PLAZA = 1, GRASS = 2, WATER = 3, BUILD = 4, LOW = 5;
const SOLID = t => t >= WATER;
const TB = 0.75;   // the roof band (texture rows above the top floor line): a wall's height is n + TB

/* ---------------- the districts ---------------- */
// styles: facade styles of the blocks (tex.js FACADES); hts: [min, max] floors over the ground floor; spacing: the
// block sizes; drop: the share of street segments removed (dead ends and long blocks); feature: the district's own
// shape (a canal, the festival boulevard, the cemetery, the clock tower square); time: seconds on the clock at the start;
// quota: souls to bring home; carsN / hazN: night traffic and things in the way; candle: the passengers' patience scale
const STAGES = [
  { key: 'row', name: 'LANTERN ROW', jp: 'ちょうちん横丁', seed: 1101, size: 38, spacing: [4, 5], wide: [], drop: 0.1, styles: ['machiya', 'kura', 'machiya2', 'teahouse'], hts: [1, 2], ground: 'cobble', feature: 'shrine',
    time: 60, quota: 4, carsN: 3, hazN: 4, candle: 1.25, fog: [22, 26, 54], sky: 'row',
    places: [['TEAHOUSE', 'teahouseL'], ['BATHHOUSE', 'bathL'], ['TOFU SHOP', 'tofuL'], ['SHRINE', 'shrineL'], ['LANTERN MAKER', 'lanternL']] },
  { key: 'canal', name: 'CANAL SIDE', jp: '運河通り', seed: 2203, size: 40, spacing: [4, 6], wide: [1], drop: 0.12, styles: ['brick', 'warehouse', 'stone', 'brick2'], hts: [2, 3], ground: 'asph', feature: 'canal',
    time: 66, quota: 5, carsN: 5, hazN: 6, candle: 1.12, fog: [16, 30, 52], sky: 'canal',
    places: [['FISH MARKET', 'fishL'], ['WAREHOUSE 13', 'whL'], ['LIGHTHOUSE', 'lightL'], ['BOATHOUSE', 'boatL'], ['CUSTOMS', 'customsL']] },
  { key: 'fest', name: 'FESTIVAL AVENUE', jp: 'お祭り大通り', seed: 3307, size: 40, spacing: [4, 5], wide: [1, 3], drop: 0.08, styles: ['shop', 'shop2', 'machiya', 'stone'], hts: [1, 3], ground: 'asph', feature: 'festival',
    time: 72, quota: 6, carsN: 5, hazN: 9, candle: 1.0, fog: [40, 18, 52], sky: 'fest',
    places: [['THEATER', 'theaterL'], ['MASK SHOP', 'maskL'], ['TAIKO STAGE', 'taikoL'], ['SWEETS', 'sweetsL'], ['GOLDFISH', 'fishpondL']] },
  { key: 'hill', name: 'HOLLOW HILL', jp: 'うつろ坂', seed: 4409, size: 40, spacing: [4, 6], wide: [], drop: 0.16, styles: ['manor', 'stone', 'kura', 'cottage'], hts: [1, 2], ground: 'dirt', feature: 'cemetery',
    time: 74, quota: 6, carsN: 4, hazN: 9, candle: 0.95, fog: [24, 34, 40], sky: 'hill',
    places: [['CHAPEL', 'chapelL'], ['MANSION', 'mansionL'], ['OLD MILL', 'millL'], ['CROW INN', 'innL'], ['GATEHOUSE', 'gateL']] },
  { key: 'tower', name: 'CLOCKTOWER HEIGHTS', jp: '時計塔の丘', seed: 5521, size: 42, spacing: [4, 5], wide: [2], drop: 0.06, styles: ['grand', 'stone', 'brick', 'grand2'], hts: [3, 5], ground: 'asph', feature: 'tower',
    time: 80, quota: 7, carsN: 8, hazN: 10, candle: 0.9, fog: [30, 22, 60], sky: 'tower',
    places: [['STATION', 'stationL'], ['GRAND HOTEL', 'hotelL'], ['MUSEUM', 'museumL'], ['OPERA', 'operaL'], ['CLOCK TOWER', 'clockL']] },
];
// the driving school: a small loop of streets with one crossing, no traffic until the lesson asks for it
const TRAIN = { key: 'school', name: 'DRIVING SCHOOL', jp: '教習所', seed: 909, size: 26, spacing: [5, 5], wide: [], drop: 0, styles: ['kura', 'machiya'], hts: [1, 1], ground: 'asph', feature: 'school',
  time: 999, quota: 99, carsN: 0, hazN: 0, candle: 2.5, fog: [22, 26, 54], sky: 'row',
  places: [['GARAGE', 'garageL'], ['SCHOOL', 'schoolL'], ['TEAHOUSE', 'teahouseL']] };

const rndOf = seed => { let s = (seed >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

function build(si, tut) {
  const st = tut ? TRAIN : STAGES[si];
  const rnd = rndOf(st.seed), N = st.size, MW = N, MH = N;
  const cell = new Uint8Array(MW * MH).fill(BUILD), ht = new Float32Array(MW * MH), sty = new Uint8Array(MW * MH), lowk = new Uint8Array(MW * MH);
  const at = (i, j) => (i < 0 || j < 0 || i >= MW || j >= MH) ? BUILD : cell[j * MW + i];
  const set = (i, j, t) => { if (i >= 0 && j >= 0 && i < MW && j < MH) cell[j * MW + i] = t; };
  // ---- the street lines: [start, width] along x and along y ----
  function lines(wideIdx) {
    const L = []; let p = 1, k = 0;
    while (true) {
      const w = wideIdx.includes(k) ? 3 : 2;
      if (p + w > N - 1) break;
      L.push([p, w]); k++;
      p += w + st.spacing[0] + Math.floor(rnd() * (st.spacing[1] - st.spacing[0] + 1));
      if (p + 2 > N - 1) break;
    }
    // pull the last line to the far edge so the map ends in a street
    const last = L[L.length - 1]; if (last && last[0] + last[1] < N - 3) L.push([N - 3, 2]);
    return L;
  }
  const XS = lines(st.wide || []), YS = lines(st.wide || []);
  // ---- the graph: a node at each crossing (xi, yi); edges between neighbours along a line ----
  const nodes = [], nid = (xi, yi) => yi * XS.length + xi;
  for (let yi = 0; yi < YS.length; yi++) for (let xi = 0; xi < XS.length; xi++) nodes.push({ xi, yi, x: XS[xi][0] + XS[xi][1] / 2, y: YS[yi][0] + YS[yi][1] / 2, e: [] });
  let edges = [];
  for (let yi = 0; yi < YS.length; yi++) for (let xi = 0; xi + 1 < XS.length; xi++) edges.push({ a: nid(xi, yi), b: nid(xi + 1, yi), h: 1, line: yi });
  for (let xi = 0; xi < XS.length; xi++) for (let yi = 0; yi + 1 < YS.length; yi++) edges.push({ a: nid(xi, yi), b: nid(xi, yi + 1), h: 0, line: xi });
  // drop some segments (never the outer ring's corners, and only while everything stays connected)
  const connected = es => {
    const adj = nodes.map(() => []); for (const e of es) { adj[e.a].push(e.b); adj[e.b].push(e.a); }
    const seen = new Uint8Array(nodes.length), q = [0]; seen[0] = 1; let n = 1;
    while (q.length) { const v = q.pop(); for (const w of adj[v]) if (!seen[w]) { seen[w] = 1; n++; q.push(w); } }
    // every node that has an edge must be reached
    for (let v = 0; v < nodes.length; v++) if (adj[v].length && !seen[v]) return false;
    return adj.every(a => a.length >= 1);
  };
  const order = edges.map((e, i) => i).sort(() => rnd() - 0.5);
  let dropN = Math.round(edges.length * st.drop);
  for (const i of order) {
    if (dropN <= 0) break;
    const e = edges[i]; if (!e) continue;
    const trial = edges.filter((x, k) => k !== i && x);
    // keep the avenues whole
    if ((e.h && (st.wide || []).includes(e.line)) || (!e.h && (st.wide || []).includes(e.line))) continue;
    if (connected(trial)) { edges[i] = null; dropN--; }
  }
  edges = edges.filter(Boolean);
  // ---- carve the streets ----
  for (const e of edges) {
    const A = nodes[e.a], B = nodes[e.b];
    if (e.h) { const [y0, w] = YS[A.yi]; for (let x = XS[A.xi][0]; x < XS[B.xi][0] + XS[B.xi][1]; x++) for (let y = y0; y < y0 + w; y++) set(x, y, ROAD); }
    else { const [x0, w] = XS[A.xi]; for (let y = YS[A.yi][0]; y < YS[B.yi][0] + YS[B.yi][1]; y++) for (let x = x0; x < x0 + w; x++) set(x, y, ROAD); }
  }
  edges.forEach((e, k) => { e.id = k; nodes[e.a].e.push(k); nodes[e.b].e.push(k); });
  // which street (and its axis) each road cell belongs to: for the lane markings
  const axis = new Int8Array(MW * MH).fill(-1);   // 0: runs along y (vertical street), 1: along x, 2: a crossing
  for (const e of edges) {
    const A = nodes[e.a], B = nodes[e.b];
    if (e.h) { const [y0, w] = YS[A.yi]; for (let x = XS[A.xi][0] + XS[A.xi][1]; x < XS[B.xi][0]; x++) for (let y = y0; y < y0 + w; y++) axis[y * MW + x] = 1; }
    else { const [x0, w] = XS[A.xi]; for (let y = YS[A.yi][0] + YS[A.yi][1]; y < YS[B.yi][0]; y++) for (let x = x0; x < x0 + w; x++) axis[y * MW + x] = 0; }
  }
  for (const n of nodes) if (n.e.length) for (let y = YS[n.yi][0]; y < YS[n.yi][0] + YS[n.yi][1]; y++) for (let x = XS[n.xi][0]; x < XS[n.xi][0] + XS[n.xi][1]; x++) axis[y * MW + x] = n.e.length > 2 ? 2 : axis[y * MW + x] < 0 ? 3 : axis[y * MW + x];

  const props = [], lights = [], places = [], solidP = [];
  const prop = (k, x, y, o) => { const p = Object.assign({ k, x, y }, o || {}); props.push(p); return p; };
  // ---- the district's own shape ----
  const blocksX = [], blocksY = [];
  for (let k = 0; k + 1 < XS.length; k++) blocksX.push([XS[k][0] + XS[k][1], XS[k + 1][0]]);
  for (let k = 0; k + 1 < YS.length; k++) blocksY.push([YS[k][0] + YS[k][1], YS[k + 1][0]]);
  const midX = Math.floor(blocksX.length / 2), midY = Math.floor(blocksY.length / 2);
  let landmarkTall = null;
  if (st.feature === 'canal') {
    // a canal through the middle row of blocks: quay, water, quay; the streets that cross it become bridges
    const [b0, b1] = blocksY[midY], cy = Math.floor((b0 + b1) / 2) - 1;
    for (let x = 0; x < MW; x++) {
      if (at(x, cy) !== BUILD) continue;
      for (let y = b0; y < b1; y++) { set(x, y, y === b0 || y === b1 - 1 ? LOW : WATER); lowk[y * MW + x] = 1; }
    }
    for (let x = 0; x < MW; x++) for (let y = b0; y < b1; y++) if (at(x, y) === WATER && (at(x - 1, y) === ROAD || at(x + 1, y) === ROAD)) { set(x, y, LOW); lowk[y * MW + x] = 1; }
    for (let x = 2; x < MW - 2; x += 5) for (let y = b0 + 1; y < b1 - 1; y++) if (at(x, y) === WATER && (y - b0) === 1) prop('boat', x + 0.5, y + 0.6, { v: x % 3 });
  }
  if (st.feature === 'cemetery') {
    // two blocks of the cemetery behind a stone wall; graves, crooked trees and the mist inside
    for (const [bxk, byk] of [[midX - 1, midY], [midX, midY]]) {
      if (!blocksX[bxk] || !blocksY[byk]) continue;
      const [x0, x1] = blocksX[bxk], [y0, y1] = blocksY[byk];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const edge = x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1;
        set(x, y, edge ? LOW : GRASS); if (edge) lowk[y * MW + x] = 2;
        if (!edge && rnd() < 0.55) prop('grave', x + 0.3 + rnd() * 0.4, y + 0.3 + rnd() * 0.4, { v: Math.floor(rnd() * 4) });
        else if (!edge && rnd() < 0.35) prop('deadtree', x + 0.5, y + 0.5, { v: Math.floor(rnd() * 2) });
      }
    }
  }
  if (st.feature === 'tower' || st.feature === 'shrine') {
    // a square in the middle: paved, drivable round the landmark in its centre (the clock tower / the shrine's sacred tree)
    const bx = blocksX[midX], by = blocksY[midY];
    if (bx && by) {
      for (let y = by[0]; y < by[1]; y++) for (let x = bx[0]; x < bx[1]; x++) set(x, y, PLAZA);
      const cx = Math.floor((bx[0] + bx[1]) / 2) - 1, cyy = Math.floor((by[0] + by[1]) / 2) - 1;
      if (st.feature === 'tower') {
        for (let y = cyy; y < cyy + 2; y++) for (let x = cx; x < cx + 2; x++) { set(x, y, BUILD); ht[y * MW + x] = 13 + TB; sty[y * MW + x] = 255; }
        landmarkTall = { x: cx + 1, y: cyy + 1 };
        prop('fountainS', bx[0] + 1.0, by[0] + 1.0); prop('fountainS', bx[1] - 1.0, by[1] - 1.0);
      } else {
        prop('sacredtree', cx + 1, cyy + 1, { solid: 0.7 });
        prop('well', bx[0] + 1.1, by[1] - 1.1, { solid: 0.35 });
        prop('stonelamp', cx - 0.4, cyy - 0.4); prop('stonelamp', cx + 2.4, cyy + 2.4);
      }
    }
  }
  // ---- the blocks: heights by lots ----
  const H0 = st.hts[0], H1 = st.hts[1];
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const k = j * MW + i; if (cell[k] !== BUILD || ht[k]) continue;
    // a lot: 1–2 cells; same height and facade
    const lw = 1 + (rnd() < 0.4 ? 1 : 0), lh = 1 + (rnd() < 0.3 ? 1 : 0);
    const h = H0 + Math.floor(rnd() * (H1 - H0 + 1)) + TB, s = Math.floor(rnd() * st.styles.length), v = Math.floor(rnd() * 4);
    for (let y = j; y < j + lh; y++) for (let x = i; x < i + lw; x++) { if (at(x, y) !== BUILD) continue; const q = y * MW + x; if (ht[q]) continue; ht[q] = h; sty[q] = s * 4 + v; }
  }
  // the map's outer rim is tall so the town has an end
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) if (i === 0 || j === 0 || i === MW - 1 || j === MH - 1) { const k = j * MW + i; if (cell[k] === BUILD) ht[k] = Math.max(ht[k], H1 + 1 + TB); }
  for (let k = 0; k < MW * MH; k++) if (cell[k] === LOW) ht[k] = lowk[k] === 2 ? 0.42 : 0.32;

  // ---- faces on a street: (cell, side) where a building looks onto a road cell ----
  const FDIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // the road is on this side of the building cell
  const faces = [];
  for (let j = 1; j < MH - 1; j++) for (let i = 1; i < MW - 1; i++) {
    if (cell[j * MW + i] !== BUILD || sty[j * MW + i] === 255) continue;
    for (let d = 0; d < 4; d++) { const [dx, dy] = FDIR[d]; const t = at(i + dx, j + dy); if (t === ROAD || t === PLAZA) faces.push({ i, j, d }); }
  }
  // ---- the places: facades with a sign, far apart; the stop is the road cell in front ----
  const want = st.places.length, picked = [];
  const sh = faces.slice().sort(() => rnd() - 0.5);
  for (const f of sh) {
    if (picked.length >= want) break;
    const sx = f.i + 0.5 + FDIR[f.d][0], sy = f.j + 0.5 + FDIR[f.d][1];
    if (picked.some(p => Math.hypot(p.sx - sx, p.sy - sy) < N * 0.34)) continue;
    // not on the rim of the map, not next to another lot that is already a place
    if (f.i <= 1 || f.j <= 1 || f.i >= MW - 2 || f.j >= MH - 2) continue;
    picked.push(Object.assign({ sx, sy }, f));
  }
  picked.forEach((f, k) => {
    const [name, tex] = st.places[k], q = f.j * MW + f.i;
    sty[q] = 200 + k; ht[q] = Math.max(ht[q], (st.hts[0] + 1) + TB);
    // the stop: half a cell out from the kerb
    const sx = f.i + 0.5 + FDIR[f.d][0] * 1.0, sy = f.j + 0.5 + FDIR[f.d][1] * 1.0;
    places.push({ id: k, name, tex, i: f.i, j: f.j, d: f.d, x: sx, y: sy });
  });
  if (landmarkTall && st.feature === 'tower') {
    // the clock tower itself is the last place: its stop is on the square's road side
    const p = places.find(p => p.tex === 'clockL'); if (p) { p.tower = landmarkTall; }
  }
  // ---- kerbs where the dead wait: road cells against a building face ----
  const kerbs = [];
  for (const f of faces) {
    const rx = f.i + FDIR[f.d][0], ry = f.j + FDIR[f.d][1];
    if (places.some(p => Math.hypot(p.x - (rx + 0.5), p.y - (ry + 0.5)) < 3)) continue;
    kerbs.push({ x: rx + 0.5 - FDIR[f.d][0] * 0.12, y: ry + 0.5 - FDIR[f.d][1] * 0.12, d: f.d, wx: f.i + 0.5, wy: f.j + 0.5 });
  }
  // ---- props along the streets: lamps every few cells on alternate kerbs ----
  const lampK = { row: 'lantern', canal: 'gaslamp', fest: 'lantern', hill: 'oillamp', tower: 'gaslamp2', school: 'gaslamp' }[st.key];
  for (let n = 0; n < faces.length; n++) {
    const f = faces[n]; if ((f.i * 7 + f.j * 13) % 5) continue;
    const x = f.i + 0.5 + FDIR[f.d][0] * 0.62, y = f.j + 0.5 + FDIR[f.d][1] * 0.62;
    if (props.some(p => p.lamp && Math.hypot(p.x - x, p.y - y) < 3.2)) continue;
    prop(lampK, x, y, { lamp: 1 }); lights.push({ x, y, r: st.key === 'row' ? 2.6 : 2.9, c: st.key === 'hill' ? [255, 190, 110] : [255, 200, 120], a: 1 });
  }
  // the district's dressing
  if (st.key === 'row' || st.key === 'fest') {
    // strings of lanterns across the streets
    for (const e of edges) {
      const A = nodes[e.a], B = nodes[e.b]; const L = e.h ? B.x - A.x : B.y - A.y; if (L < 4) continue;
      for (let s = 2; s < L - 1.5; s += st.key === 'fest' ? 2.2 : 3.4) {
        const x = e.h ? A.x + s : A.x, y = e.h ? A.y : A.y + s;
        prop('string', x, y, { across: e.h ? 1 : 0, w: e.h ? YS[A.yi][1] : XS[A.xi][1], v: Math.floor(rnd() * 3) });
      }
    }
  }
  if (st.key === 'fest') {
    // stalls along the avenues' kerbs
    for (const f of faces) if (rnd() < 0.22) { const x = f.i + 0.5 + FDIR[f.d][0] * 0.66, y = f.j + 0.5 + FDIR[f.d][1] * 0.66; if (!props.some(p => Math.hypot(p.x - x, p.y - y) < 1.4)) { prop('stall', x, y, { v: Math.floor(rnd() * 4), d: f.d }); lights.push({ x, y, r: 1.6, c: [255, 150, 90], a: 0.8 }); } }
  }
  if (st.key === 'canal') for (const f of faces) if (rnd() < 0.08) prop('crates', f.i + 0.5 + FDIR[f.d][0] * 0.7, f.j + 0.5 + FDIR[f.d][1] * 0.7, { v: Math.floor(rnd() * 2) });
  if (st.key === 'hill') for (const f of faces) if (rnd() < 0.1) prop('pumpkins', f.i + 0.5 + FDIR[f.d][0] * 0.7, f.j + 0.5 + FDIR[f.d][1] * 0.7, { v: Math.floor(rnd() * 3) });
  if (st.key === 'row') for (const f of faces) if (rnd() < 0.08) prop('pots', f.i + 0.5 + FDIR[f.d][0] * 0.72, f.j + 0.5 + FDIR[f.d][1] * 0.72, { v: Math.floor(rnd() * 3) });
  if (st.key === 'tower') for (const f of faces) if (rnd() < 0.06) prop('bench', f.i + 0.5 + FDIR[f.d][0] * 0.72, f.j + 0.5 + FDIR[f.d][1] * 0.72, { d: f.d });
  // the places' own light over the door
  for (const p of places) lights.push({ x: p.x, y: p.y, r: 1.8, c: [140, 255, 210], a: 0.7 });
  for (const p of props) if (p.solid) solidP.push(p);

  // ---- where the cab starts: a long straight street near the middle, heading along it ----
  // (the open road ahead is counted to the first wall, past the crossings: the driving school wants the longest)
  let start = null, bestRun = -1;
  const runOf = c => { let n = 0, x = c.x, y = c.y; const dx = Math.round(Math.cos(c.a)), dy = Math.round(Math.sin(c.a)); while (n < 60 && !SOLID(at(Math.floor(x + dx), Math.floor(y + dy)))) { x += dx; y += dy; n++; } return n; };
  for (const e of edges.slice().sort((a, b) => (Math.abs(nodes[a.a].x - N / 2) + Math.abs(nodes[a.a].y - N / 2)) - (Math.abs(nodes[b.a].x - N / 2) + Math.abs(nodes[b.a].y - N / 2)))) {
    const A = nodes[e.a], B = nodes[e.b]; const L = e.h ? B.x - A.x : B.y - A.y; if (L < 5) continue;
    const c = e.h ? { x: A.x + 1.4, y: A.y + 0.45, a: 0 } : { x: A.x - 0.45, y: A.y + 1.4, a: Math.PI / 2 }, run = runOf(c);
    if (run > bestRun) { bestRun = run; start = c; }
    if (run >= (tut ? 16 : 9)) break;
  }
  if (!start) start = { x: nodes[0].x, y: nodes[0].y, a: 0 };

  const T = { st, si, tut: !!tut, MW, MH, cell, ht, sty, lowk, axis, XS, YS, nodes, edges, faces, places, kerbs, props, lights, solidP, start, TB, landmarkTall, at, fields: new Map() };
  return T;
}

/* ---------------- driving ---------------- */
// can a cab stand at (x, y)? r is its radius
function free(T, x, y, r) {
  const i0 = Math.floor(x - r), i1 = Math.floor(x + r), j0 = Math.floor(y - r), j1 = Math.floor(y + r);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (!SOLID(T.at(i, j))) continue;
    // the circle against the cell's box
    const cx = Math.max(i, Math.min(x, i + 1)), cy = Math.max(j, Math.min(y, j + 1));
    if ((cx - x) ** 2 + (cy - y) ** 2 < r * r) return false;
  }
  for (const p of T.solidP) if ((p.x - x) ** 2 + (p.y - y) ** 2 < (p.solid + r) ** 2) return false;
  return true;
}
const drivable = (T, i, j) => { const t = T.at(i, j); return t === ROAD || t === PLAZA; };
// the distance (in cells, 4-way) from every drivable cell to the cell (ti, tj): the guide's map. Kept per target.
function field(T, ti, tj) {
  const key = ti + ',' + tj; let F = T.fields.get(key); if (F) return F;
  const MW = T.MW, MH = T.MH; F = new Int16Array(MW * MH).fill(-1);
  const q = new Int32Array(MW * MH); let h = 0, t = 0;
  if (!drivable(T, ti, tj)) {
    // the nearest drivable cell to the target
    let best = null; for (let r = 1; r < 4 && !best; r++) for (let j = tj - r; j <= tj + r; j++) for (let i = ti - r; i <= ti + r; i++) if (drivable(T, i, j) && !best) best = [i, j];
    if (best) { ti = best[0]; tj = best[1]; }
  }
  F[tj * MW + ti] = 0; q[t++] = tj * MW + ti;
  while (h < t) {
    const v = q[h++], i = v % MW, j = (v / MW) | 0, d = F[v] + 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + dx, nj = j + dy; if (ni < 0 || nj < 0 || ni >= MW || nj >= MH) continue;
      const w = nj * MW + ni; if (F[w] >= 0 || !drivable(T, ni, nj)) continue; F[w] = d; q[t++] = w;
    }
  }
  if (T.fields.size > 40) T.fields.clear();
  T.fields.set(key, F); return F;
}
// the path from (x, y) to the target along the field: a list of cell centres, n long, smoothed so it keeps to the
// middle of the street (each point pulled toward the centre line of the cells around it)
function path(T, F, x, y, n) {
  const MW = T.MW; let i = Math.floor(x), j = Math.floor(y); const out = [];
  if (F[j * MW + i] < 0) { // off the field (in a wall corner): the nearest cell that is on it
    let best = null, bd = 1e9; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const v = F[(j + dj) * MW + i + di]; if (v >= 0 && Math.abs(di) + Math.abs(dj) < bd) { bd = Math.abs(di) + Math.abs(dj); best = [i + di, j + dj]; } }
    if (!best) return out; i = best[0]; j = best[1];
  }
  let pd = -1;
  for (let s = 0; s < n; s++) {
    const v = F[j * MW + i]; if (v <= 0) { out.push([i + 0.5, j + 0.5]); break; }
    let bi = i, bj = j, bv = v, bd = -1;
    for (let d = 0; d < 4; d++) {
      const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; const w = F[(j + dy) * MW + i + dx];
      if (w >= 0 && (w < bv || (w === bv - 0 && false) || (w === v - 1 && d === pd))) { if (w < bv || d === pd) { bv = w; bi = i + dx; bj = j + dy; bd = d; } }
    }
    if (bi === i && bj === j) break;
    i = bi; j = bj; pd = bd; out.push([i + 0.5, j + 0.5]);
  }
  // keep to the middle of the street: average with the free cells across the direction of travel
  for (const p of out) {
    const ci = Math.floor(p[0]), cj = Math.floor(p[1]);
    let sx = 0, sy = 0, k = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (drivable(T, ci + di, cj + dj)) { sx += ci + di + 0.5; sy += cj + dj + 0.5; k++; }
    if (k) { p[0] = p[0] * 0.5 + sx / k * 0.5; p[1] = p[1] * 0.5 + sy / k * 0.5; }
  }
  return out;
}

window.TaxiTown = { STAGES, TRAIN, build, free, field, path, drivable, ROAD, PLAZA, GRASS, WATER, BUILD, LOW, SOLID, TB, rndOf };
})();

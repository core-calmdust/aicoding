/* Paper Abyss v4 — ルール（DOM なし。node のツールと画面で共用）
   1手番＝ダイス3個を振る → 1個で進む（目の数まで）→ 残した2個の紋章と目が、着いた先のカードや戦いに効く。
   乱数はすべて S.rs（シード）から。状態 S は JSON にそのまま保存できる。
   act() / choose() / reroll() / potion() は「出来事」の列を返し、画面はそれを順に演出する。 */
(function (G) {
'use strict';
const D = G.AbyssData, R = D.RULE;
const W = 10, H = 12;

// ---- 乱数（mulberry32、状態は S.rs） ----
function rnd(S) { let t = (S.rs = (S.rs + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (S, n) => Math.floor(rnd(S) * n);
const pick = (S, a) => a[ri(S, a.length)];
function shuffle(S, a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(S, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const key = (x, y) => x + ',' + y;
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const secOf = (x, y) => (y < 6 ? 0 : 2) + (x < 5 ? 0 : 1); // 0=左上 1=右上 2=左下 3=右下
const has = (S, g) => S.gear.includes(g);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---- 地図を作る ----
function transform(sec, mir, rot) {
  const rows = sec.rows.map(r => r.split(''));
  const out = []; for (let r = 0; r < 6; r++) { out.push([]); for (let c = 0; c < 5; c++) out[r].push('.'); }
  const map = (c, r) => { if (mir) c = 4 - c; if (rot) { c = 4 - c; r = 5 - r; } return [c, r]; };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const [c2, r2] = map(c, r); out[r2][c2] = rows[r][c]; }
  const walls = sec.walls.map(w => {
    let [k, r, c] = w.split(' '); r = +r; c = +c;
    if (k === 'H') { if (mir) c = 4 - c; if (rot) { c = 4 - c; r = 4 - r; } }
    else { if (mir) c = 3 - c; if (rot) { c = 3 - c; r = 5 - r; } }
    return [k, r, c];
  });
  return { rows: out, walls };
}
function forCells(S, f) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f(S.cells[y][x], x, y); }
function isDoorCell(S, x, y) { return S.doors.some(d => (d.x === x && d.y === y) || (d.d === 'V' ? d.x + 1 === x && d.y === y : d.x === x && d.y + 1 === y)); }
function addFoe(S, kind, x, y, lv) {
  const f = D.FOES[kind], o = { id: S.nid = (S.nid || 0) + 1, kind, lv: lv || f.lv, x, y, hp: f.hp, hpMax: f.hp, awake: false, known: false, round: 0 };
  S.foes.push(o); return o;
}
function genMap(S) {
  const pickSec = kind => pick(S, D.SECTORS[kind]);
  const st = pickSec('start'), tr = pickSec(S.floor >= S.floors ? 'lair' : 'stairs');
  const mids = shuffle(S, D.SECTORS.mid.slice()).slice(0, 2);
  const place = [mids[0], tr, st, mids[1]]; // 左上, 右上, 左下, 右下
  S.cells = []; for (let y = 0; y < H; y++) { S.cells.push([]); for (let x = 0; x < W; x++) S.cells[y].push({ t: '.' }); }
  S.hw = []; S.vw = []; for (let y = 0; y < H; y++) { S.hw.push(Array(W).fill(0)); S.vw.push(Array(W).fill(0)); }
  S.secs = [];
  place.forEach((sec, i) => {
    const qx = i % 2, qy = i >> 1, mir = ri(S, 2), rot = ri(S, 2);
    const t = transform(sec, mir, rot);
    S.secs.push({ id: sec.id, open: i === 2, mir, rot });
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) S.cells[qy * 6 + r][qx * 5 + c] = { t: t.rows[r][c] };
    t.walls.forEach(([k, r, c]) => { const x = qx * 5 + c, y = qy * 6 + r; if (k === 'H') S.hw[y][x] = 1; else S.vw[y][x] = 1; });
  });
  // 区画の境目は壁。扉だけ開ける
  for (let y = 0; y < H; y++) S.vw[y][4] = 1;
  for (let x = 0; x < W; x++) S.hw[5][x] = 1;
  const lockTop = ri(S, 2); // 1なら「左上→右上」が鍵の扉、0なら「右下→右上」
  S.doors = [
    { x: 4, y: 6 + 2 + ri(S, 2), d: 'V', lock: 0 },      // 左下—右下
    { x: 2, y: 5, d: 'H', lock: 0 },                      // 左上—左下
  ];
  if (lockTop) S.doors.push({ x: 4, y: 2 + ri(S, 2), d: 'V', lock: 1 });
  else S.doors.push({ x: 7, y: 5, d: 'H', lock: 1 });
  S.doors.forEach(d => { d.open = !d.lock; if (d.d === 'V') S.vw[d.y][d.x] = 0; else S.hw[d.y][d.x] = 0; });
  const freeMid = () => { const a = []; forCells(S, (c, x, y) => { const s = secOf(x, y); if ((s === 0 || s === 3) && c.t === '.' && !isDoorCell(S, x, y)) a.push([x, y]); }); return a; };
  // 鍵・行商人が中の区画に無ければ置く
  let hasKey = false, hasM = false; forCells(S, c => { if (c.t === 'k') hasKey = true; if (c.t === 'M') hasM = true; });
  if (!hasKey) { const [x, y] = pick(S, freeMid()); S.cells[y][x].t = 'k'; }
  if (!hasM) { const [x, y] = pick(S, freeMid()); S.cells[y][x].t = 'M'; }
  // 敵：数字の印 → 種類は戦うまで伏せる
  S.foes = []; S.boss = 0;
  forCells(S, (c, x, y) => {
    if (/[1-4]/.test(c.t)) { const lv = Math.min(4, +c.t + S.floor - 1); c.t = '.'; addFoe(S, pick(S, D.FOE_BY_LV[lv]), x, y, lv); }
    if (c.t === 'X') { c.t = '.'; const b = addFoe(S, 'scribe', x, y, 5); S.boss = b.id; }
    if (c.t === 'E') { S.x = x; S.y = y; S.ent = [x, y]; }
  });
  // 行商人の品（その階のあいだ変わらない）
  const pool = shuffle(S, Object.keys(D.GEAR).filter(g => !has(S, g)));
  S.shop = { gear: pool.slice(0, 2), sold: {} };
  // 亡骸：前の冒険で倒れた階に、影が遺品を守っている
  const gh = S.ghostSrc;
  if (gh && gh.floor === S.floor && !S.ghostDone) {
    const spots = freeMid(); if (spots.length) { const [x, y] = pick(S, spots); S.cells[y][x].t = 'o'; const f = addFoe(S, 'shade', x, y, 3); f.drop = gh.gear || null; f.grave = 1; S.ghostDone = 1; }
  }
}

// ---- 通れるか ----
function doorAt(S, x, y, nx, ny) {
  return S.doors.find(d => d.d === 'V' ? (d.y === y && d.y === ny && Math.min(x, nx) === d.x && Math.max(x, nx) === d.x + 1) : (d.x === x && d.x === nx && Math.min(y, ny) === d.y && Math.max(y, ny) === d.y + 1));
}
function edgeOpen(S, x, y, nx, ny, ghost) {
  if (!inb(nx, ny)) return false;
  const dr = doorAt(S, x, y, nx, ny);
  if (dr) return ghost || dr.open || !!S.key;
  return !(nx !== x ? S.vw[y][Math.min(x, nx)] : S.hw[Math.min(y, ny)][x]);
}
const foeAt = (S, x, y) => S.foes.find(f => f.x === x && f.y === y && f.hp > 0);
const FEAT = '$hpLk?BS^cRGAFMD';
// 紋章が合うマス：銀貨・宝＝2、燭台・焚き火＝3、祭壇＝6、骨＝1（敵と罠は盾と剣）
const MATCH = { $: 2, c: 2, R: 2, G: 2, L: 3, F: 3, A: 6, B: 1, S: 1 };
// まだ済んでいない記号のマス（止まるとカードや出来事が起きる）
function feature(S, x, y) {
  const c = S.cells[y][x]; if (c.used || !FEAT.includes(c.t)) return null;
  if (c.t === '^' && has(S, 'rope')) return null;
  return c.t;
}
// 進める先：歩数 n 以内（水は2）。記号のマスと、閉じた区画に入った1マス目で止まる
function reach(S, n) {
  n += has(S, 'boots') ? 1 : 0;
  const wc = has(S, 'rope') ? 1 : 2;
  const best = {}; const q = [[S.x, S.y, 0]]; best[key(S.x, S.y)] = { c: 0, from: null };
  while (q.length) {
    q.sort((a, b) => a[2] - b[2]);
    const [x, y, c] = q.shift();
    if (c > best[key(x, y)].c) continue;
    const here = x === S.x && y === S.y;
    if (!S.secs[secOf(x, y)].open) continue;
    if (!here && feature(S, x, y)) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!edgeOpen(S, x, y, nx, ny) || foeAt(S, nx, ny)) continue;
      const cost = c + (S.cells[ny][nx].t === 'W' ? wc : 1);
      if (cost > n) continue;
      const k = key(nx, ny);
      if (!best[k] || best[k].c > cost) { best[k] = { c: cost, from: key(x, y) }; q.push([nx, ny, cost]); }
    }
  }
  return best;
}
function pathTo(Rm, x, y) { const out = []; let k = key(x, y); while (k && Rm[k] && Rm[k].from) { out.unshift(k.split(',').map(Number)); k = Rm[k].from; } return out; }
// 敵に近づいて立つマス：敵の隣（壁ごしは不可）で、記号のマスでない所。いま立っているマスでもよい
function standFor(S, f, Rm) {
  let best = null;
  for (const [dx, dy] of DIRS) {
    const x = f.x + dx, y = f.y + dy; if (!inb(x, y) || !edgeOpen(S, x, y, f.x, f.y)) continue;
    const r = Rm[key(x, y)]; if (!r) continue;
    const here = x === S.x && y === S.y;
    if (!here && (feature(S, x, y) || !S.secs[secOf(x, y)].open)) continue;
    if (!best || r.c < best.c) best = { x, y, c: r.c };
  }
  return best;
}
// いまの3個で何ができるか。cells[key]＝{die,c}（届くいちばん小さい目）、foes[id]＝{die,stand}（die −1＝動かずに3個で戦う）
function options(S) {
  const per = S.dice.map(n => reach(S, n)), cells = {}, foes = {};
  const order = S.dice.map((n, i) => i).sort((a, b) => S.dice[a] - S.dice[b]);
  for (const i of order) for (const k in per[i]) { if (per[i][k].c === 0) continue; if (!cells[k]) cells[k] = { die: i, c: per[i][k].c }; }
  S.foes.forEach(f => {
    if (f.hp <= 0 || !S.secs[secOf(f.x, f.y)].open) return;
    const z = standFor(S, f, { [key(S.x, S.y)]: { c: 0 } });
    if (z) { foes[f.id] = { die: -1, stand: [z.x, z.y], c: 0 }; return; }
    for (const i of order) { const s = standFor(S, f, per[i]); if (s) { foes[f.id] = { die: i, stand: [s.x, s.y], c: s.c }; break; } }
  });
  return { per, cells, foes };
}

// ---- 山札 ----
function draw(S, name, base) {
  if (!S.decks[name] || !S.decks[name].length) S.decks[name] = shuffle(S, base.slice());
  return S.decks[name].pop();
}
function drawGear(S, n, tag) {
  let pool = Object.keys(D.GEAR).filter(g => !has(S, g) && !(S.gearSeen || []).includes(g));
  if (pool.length < n) { S.gearSeen = []; pool = Object.keys(D.GEAR).filter(g => !has(S, g)); }
  shuffle(S, pool);
  if (tag) pool.sort((a, b) => (D.GEAR[b].tag === tag) - (D.GEAR[a].tag === tag));
  const out = pool.slice(0, n); S.gearSeen = (S.gearSeen || []).concat(out); return out;
}
function drawMoon(S, n) {
  if (!S.decks.moon || S.decks.moon.length < n) S.decks.moon = shuffle(S, D.MOON.slice());
  return S.decks.moon.splice(-n, n);
}

// ---- 新しい冒険 ----
function newRun(seed, ghost) {
  const S = { v: 4, floor: 1, floors: 3, seed: seed >>> 0, rs: seed >>> 0, turn: 1, hp: R.hp, hpMax: R.hp, torch: R.torch[0], torchMax: R.torch[0],
    silver: 0, moon: 0, rerolls: R.rerolls, potions: 0, key: 0, gear: [], bless: [], veil: 0, kills: 0, cards: 0,
    route: [], marks: [], shadow: null, over: null, pend: [], decks: {}, pile: [], dice: [], kept: [], used: -1, stage: 0, block: 0, target: 0, ghostSrc: ghost || null };
  genMap(S); S.route.push([S.x, S.y]); roll(S);
  return S;
}
function roll(S) { S.dice = [1 + ri(S, 6), 1 + ri(S, 6), 1 + ri(S, 6)]; S.kept = []; S.used = -1; S.block = 0; S.target = 0; S.stage = 0; }
const mark = (S, x, y, k, c, n) => S.marks.push({ x, y, k, c, n });
const top = S => S.pend[S.pend.length - 1] || null;

// ---- 傷・回復・松明 ----
function hurt(S, n, ev, src, raw) {
  let b = 0; if (!raw) { b = Math.min(S.block, n); S.block -= b; n -= b; }
  S.hp = Math.max(0, S.hp - n); ev.push({ t: 'hurt', n, blocked: b, src });
  if (S.hp <= 0 && !S.over) { S.over = 'dead'; ev.push({ t: 'over', r: 'dead' }); }
  return n;
}
function heal(S, n, ev) { const b = S.hp; S.hp = Math.min(S.hpMax, S.hp + n); ev.push({ t: 'heal', n: S.hp - b }); }
function addTorch(S, n, ev) { S.torchMax += n; S.torch += n; ev.push({ t: 'torch', n }); }
function burn(S, n, ev) { if (n <= 0) return; const b = S.torch; S.torch = Math.max(0, S.torch - n); ev.push({ t: 'torch', n: -(b - S.torch), out: S.torch === 0 && b > 0 }); }
function openSec(S, i, ev) { if (S.secs[i].open) return; S.secs[i].open = true; ev.push({ t: 'unfold', s: i }); }
function gainGear(S, id, ev) {
  S.gear.push(id); ev.push({ t: 'gear', id });
  if (S.gear.length > D.GEAR_MAX) S.pend.push({ type: 'drop', opts: S.gear.slice() });
}

// ---- 行動 ----
// a = { die: i（進むのに使う目。-1＝動かず3個とも残す）, x, y } か { die, foe: id }
function act(S, a) {
  const ev = []; if (S.over || S.stage !== 0 || top(S)) return ev;
  let die = a.die == null ? -1 : a.die, path = [], f = null;
  const here = { [key(S.x, S.y)]: { c: 0, from: null } };
  if (a.foe) {
    f = S.foes.find(q => q.id === a.foe && q.hp > 0); if (!f) return ev;
    let z = standFor(S, f, here);
    if (!z) { if (die < 0) return ev; const Rm = reach(S, S.dice[die]); z = standFor(S, f, Rm); if (!z) return ev; path = pathTo(Rm, z.x, z.y); }
  } else if (a.x === S.x && a.y === S.y) { /* その場にとどまる */ }
  else { if (die < 0) return ev; const Rm = reach(S, S.dice[die]); if (!Rm[key(a.x, a.y)]) return ev; path = pathTo(Rm, a.x, a.y); }
  S.used = die; S.kept = S.dice.filter((n, i) => i !== die);
  S.block = S.kept.filter(n => n === 4).length * (has(S, 'tower') ? 2 : 1);
  S.target = f ? f.id : 0; S.moved = path.length > 0 || (!f && 'MD'.includes(S.cells[S.y][S.x].t));
  ev.push({ t: 'keep', die, kept: S.kept.slice(), block: S.block });
  if (path.length) {
    let px = S.x, py = S.y; const from = [px, py];
    for (const [x, y] of path) { const dr = doorAt(S, px, py, x, y); if (dr && !dr.open) { dr.open = true; ev.push({ t: 'door' }); } S.route.push([x, y]); px = x; py = y; }
    S.x = px; S.y = py; ev.push({ t: 'move', path: [from].concat(path) });
  }
  S.stage = 1; run(S, ev); return ev;
}
function run(S, ev) {
  while (!S.over && !top(S) && S.stage > 0) {
    if (S.stage === 1) { S.stage = 2; if (S.moved) arrive(S, ev); continue; }
    if (S.stage === 2) { S.stage = 3; const f = S.target && S.foes.find(q => q.id === S.target && q.hp > 0); if (f) fight(S, f, ev); continue; }
    if (S.stage === 3) { S.stage = 4; endTurn(S, ev); continue; }
    if (S.stage === 4) { S.stage = 5; continue; }
    if (S.stage === 5) { shade(S, ev); if (S.over) break; S.turn++; roll(S); ev.push({ t: 'roll', dice: S.dice.slice() }); }
  }
}

// ---- 着いたマス ----
function arrive(S, ev) {
  const x = S.x, y = S.y, c = S.cells[y][x];
  openSec(S, secOf(x, y), ev);
  const t = feature(S, x, y); if (!t) return;
  const done = () => { c.used = 1; };
  // 残した紋章が、このマスの種類と合っていればおまけ（MATCH[t]＝合う目）
  const m = MATCH[t] ? S.kept.filter(d => d === MATCH[t]).length : 0;
  if (m) ev.push({ t: 'match', s: D.FACE[MATCH[t]], n: m });
  if (t === '$') { done(); const n = R.coin + m * R.match.coin; S.silver += n; mark(S, x, y, 'o', 'gold', '+' + n); ev.push({ t: 'silver', n, at: [x, y] }); }
  else if (t === 'h') { done(); mark(S, x, y, 'fill', 'green'); heal(S, R.herb, ev); }
  else if (t === 'p') { done(); mark(S, x, y, 'o', 'blue'); if (S.potions < R.potionMax) S.potions++; ev.push({ t: 'potion', n: 1 }); }
  else if (t === 'L') { done(); mark(S, x, y, 'o', 'orange'); addTorch(S, R.candle + m * R.match.torch, ev); }
  else if (t === 'k') { done(); S.key = 1; mark(S, x, y, 'o', 'gold'); ev.push({ t: 'key' }); }
  else if (t === '?') { done(); mark(S, x, y, 'tick', 'green'); card(S, 'loot', draw(S, 'loot', D.LOOT), ev); }
  else if (t === 'B' || t === 'S') { if (m) { S.pend.push({ type: 'bone', at: [x, y], opts: [draw(S, 'bone', D.BONE), draw(S, 'bone', D.BONE)] }); } else { done(); mark(S, x, y, 'tick', 'green'); card(S, 'bone', draw(S, 'bone', D.BONE), ev); } }
  else if (t === '^') { done(); trap(S, draw(S, 'trap', D.TRAP), ev); }
  else if (t === 'c' || t === 'R' || t === 'G') { S.cards++; if (m) { S.silver += m * R.match.coin; ev.push({ t: 'silver', n: m * R.match.coin, at: [x, y] }); } S.pend.push({ type: 'gear', src: t, at: [x, y], opts: drawGear(S, has(S, 'lens') ? 3 : 2, t === 'R' ? 'w' : t === 'G' ? 'a' : '') }); }
  else if (t === 'A') { S.cards++; S.pend.push({ type: 'moon', at: [x, y], opts: drawMoon(S, (has(S, 'lens') ? 3 : 2) + m), src: 'altar' }); }
  else if (t === 'F') { S.cards++; S.pend.push({ type: 'camp', at: [x, y], fire: m * R.match.torch }); }
  else if (t === 'M') { S.pend.push({ type: 'shop' }); }
  else if (t === 'D') { S.pend.push({ type: 'stairs' }); }
}
function card(S, deck, id, ev) {
  S.cards++; S.pile.push(deck + ':' + id); const e = { t: 'card', deck, id }; ev.push(e);
  if (id === 'purse') S.silver += 4; else if (id === 'coins') S.silver += 2; else if (id === 'bsilver') S.silver += 3;
  else if (id === 'vial') { if (S.potions < R.potionMax) S.potions++; }
  else if (id === 'stub') addTorch(S, 3, ev);
  else if (id === 'shard') S.rerolls = Math.min(R.rerollMax + 1, S.rerolls + 1);
  else if (id === 'bats') hurt(S, 1, ev, 'bats');
  else if (id === 'scrap') { const cl = S.secs.map((s, i) => s.open ? -1 : i).filter(i => i >= 0); if (cl.length) openSec(S, cl[0] === 1 && cl.length > 1 ? cl[1] : cl[0], ev); else S.silver += 2; }
  else if (id === 'curse') burn(S, 2, ev);
  else if (id === 'strike') hurt(S, 2, ev, 'strike');
  else if (id === 'bquill') S.rerolls = Math.min(R.rerollMax + 1, S.rerolls + 1);
}
function trap(S, id, ev) {
  const T = D.TRAPS[id], dodge = T.dodge && S.kept.some(n => n >= T.dodge);
  S.cards++; S.pile.push('trap:' + id); ev.push({ t: 'card', deck: 'trap', id, dodge: !!dodge });
  if (dodge) { mark(S, S.x, S.y, 'tick', 'green'); return; }
  mark(S, S.x, S.y, 'o', 'red', '−' + T.dmg);
  hurt(S, T.dmg, ev, 'trap'); if (T.torch) burn(S, T.torch, ev);
}

// ---- 戦い ----
function guardOf(f) { const F = D.FOES[f.kind]; return F.boss && f.hp * 2 <= f.hpMax ? R.bossHalfGuard : F.guard; }
function nextAtk(S, f) { const F = D.FOES[f.kind]; return F.cycle ? F.cycle[f.round % F.cycle.length] : F.atk; }
// 残した目それぞれの傷（画面の予告にも使う）
function hitsOf(S, f, kept) {
  const F = D.FOES[f.kind], g = guardOf(f), rows = [];
  let pre = !f.awake && has(S, 'bow') ? 1 : 0, sum = 0;
  kept.forEach(d => {
    let h = d >= g ? 1 : 0;
    if (d === 2 && has(S, 'gloves')) h = Math.max(h, 1);
    if (d === 1 && has(S, 'charm')) h = Math.max(h, 1);
    if (h && d >= 5 && has(S, 'hammer')) h = 2;
    if (d === 5 && F.trait !== 'hollow') h += 1;
    if (d === 6 && S.bless.includes('edge')) h += 1;
    if (d === 6 && has(S, 'ring')) h += 1;
    rows.push({ d, h }); sum += h;
  });
  const blade = sum + pre > 0 && has(S, 'blade') ? 1 : 0;
  return { rows, pre, blade, total: sum + pre + blade, guard: g };
}
function fight(S, f, ev) {
  const first = !f.known, r = hitsOf(S, f, S.kept);
  f.awake = f.known = true; if (first) { S.cards++; S.pile.push('foe:' + f.kind); }
  f.hp = Math.max(0, f.hp - r.total);
  ev.push({ t: 'fight', id: f.id, kind: f.kind, first, rows: r.rows, pre: r.pre, blade: r.blade, total: r.total, guard: r.guard, hp: f.hp });
  if (f.hp <= 0) {
    const F = D.FOES[f.kind]; S.kills++; S.silver += F.loot; mark(S, f.x, f.y, 'x', 'red');
    ev.push({ t: 'kill', id: f.id, kind: f.kind, loot: F.loot, at: [f.x, f.y] });
    if (f.grave) { S.cells[f.y][f.x].used = 1; if (f.drop && !has(S, f.drop)) gainGear(S, f.drop, ev); else S.silver += 5; ev.push({ t: 'relic', id: f.drop }); }
    if (F.boss) { S.over = 'win'; ev.push({ t: 'over', r: 'win' }); }
  }
}

// ---- 手番の終わり：隣の起きた敵がなぐる → 残した紋章 → 松明 ----
function endTurn(S, ev) {
  ev.push({ t: 'endturn' });
  S.foes.forEach(f => {
    if (S.over || f.hp <= 0 || !f.awake) return;
    if (Math.abs(f.x - S.x) + Math.abs(f.y - S.y) !== 1 || !edgeOpen(S, S.x, S.y, f.x, f.y)) return;
    const a = Math.max(0, nextAtk(S, f) - (has(S, 'mail') ? 1 : 0)); f.round++;
    ev.push({ t: 'foeatk', id: f.id, kind: f.kind, n: a });
    const got = hurt(S, a, ev, 'foe');
    if (got > 0 && D.FOES[f.kind].trait === 'steal' && S.silver > 0) { S.silver--; ev.push({ t: 'stolen' }); }
  });
  if (S.over) return;
  // 松明は毎手番1つ。ランタンがあれば、松明の紋章を残した手番は減らない
  const keep = has(S, 'lantern') && S.kept.includes(3);
  if (keep) ev.push({ t: 'match', s: 'torch', n: 0, why: 'lantern' }); else burn(S, 1, ev);
}

// ---- 影：松明が尽きると入口から追ってくる ----
function shade(S, ev) {
  if (S.torch > 0) return;
  if (!S.shadow) { S.shadow = { x: S.ent[0], y: S.ent[1], sp: R.shadeSpeed, trail: [[S.ent[0], S.ent[1]]] }; ev.push({ t: 'shade', born: 1 }); return; }
  const sh = S.shadow, dist = {}, q = [[S.x, S.y]]; dist[key(S.x, S.y)] = 0;
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!edgeOpen(S, x, y, nx, ny, true)) continue; const k = key(nx, ny); if (dist[k] == null) { dist[k] = dist[key(x, y)] + 1; q.push([nx, ny]); } } }
  const path = [];
  for (let i = 0; i < sh.sp; i++) {
    if ((dist[key(sh.x, sh.y)] || 0) <= 1) break;
    let b = null; for (const [dx, dy] of DIRS) { const nx = sh.x + dx, ny = sh.y + dy; if (!edgeOpen(S, sh.x, sh.y, nx, ny, true)) continue; const d = dist[key(nx, ny)]; if (d != null && (!b || d < b[2])) b = [nx, ny, d]; }
    if (!b) break; sh.x = b[0]; sh.y = b[1]; sh.trail.push([sh.x, sh.y]); path.push([sh.x, sh.y]);
  }
  sh.sp++; ev.push({ t: 'shade', path });
  if ((dist[key(sh.x, sh.y)] || 0) <= 1) {
    if (S.veil) { S.veil = 0; ev.push({ t: 'veil' }); }
    else { ev.push({ t: 'caught' }); hurt(S, R.shadeHit, ev, 'shade', true); }
    sh.x = S.ent[0]; sh.y = S.ent[1]; sh.sp = R.shadeSpeed; sh.trail = [[sh.x, sh.y]];
  }
}

// ---- 選ぶ場面 ----
function shopItems(S) {
  const up = (S.floor - 1) * R.shop.gearUp;
  return S.shop.gear.map(id => ({ k: 'gear', id, price: D.GEAR[id].price + up, sold: !!S.shop.sold[id] || has(S, id) }))
    .concat([{ k: 'potion', price: R.shop.potion, sold: S.potions >= R.potionMax }, { k: 'oil', price: R.shop.oil, sold: false }]);
}
function choose(S, k) {
  const ev = [], p = top(S); if (!p || S.over) return ev;
  const cell = p.at && S.cells[p.at[1]][p.at[0]];
  if (p.type === 'gear') {
    S.pend.pop(); cell.used = 1; mark(S, p.at[0], p.at[1], 'o', 'gold');
    if (k >= 0 && k < p.opts.length) { S.pile.push('gear:' + p.opts[k]); gainGear(S, p.opts[k], ev); } else { S.silver += R.chestSilver; ev.push({ t: 'silver', n: R.chestSilver }); }
  } else if (p.type === 'drop') {
    S.pend.pop(); const id = p.opts[k] || p.opts[0]; S.gear = S.gear.filter(g => g !== id); ev.push({ t: 'drop', id });
  } else if (p.type === 'moon') {
    S.pend.pop(); if (cell) { cell.used = 1; mark(S, p.at[0], p.at[1], 'tick', 'green'); }
    const id = p.opts[k] || p.opts[0]; S.pile.push('moon:' + id); ev.push({ t: 'moon', id });
    if (id === 'full') heal(S, 4, ev); else if (id === 'path') addTorch(S, 4, ev); else if (id === 'rain') S.silver += 6;
    else if (id === 'edge') S.bless.push('edge'); else if (id === 'veil') S.veil = 1;
    else if (id === 'chart') S.secs.forEach((s, i) => openSec(S, i, ev));
    else if (id === 'echo') S.rerolls = Math.min(R.rerollMax + 1, S.rerolls + 2);
    else if (id === 'tide') { S.hpMax += 2; S.hp += 2; ev.push({ t: 'heal', n: 2 }); }
  } else if (p.type === 'bone') {
    S.pend.pop(); cell.used = 1; mark(S, p.at[0], p.at[1], 'tick', 'green'); const id = p.opts[k] || p.opts[0], other = p.opts.find((o, i) => i !== (p.opts[k] ? k : 0));
    if (other) S.decks.bone.unshift(other); card(S, 'bone', id, ev);
  } else if (p.type === 'camp') {
    S.pend.pop(); cell.used = 1; mark(S, p.at[0], p.at[1], 'tick', 'green'); S.pile.push('camp:' + (k ? 'fuel' : 'rest'));
    if (k === 1) addTorch(S, R.campTorch + (p.fire || 0), ev); else { heal(S, R.campHeal, ev); if (p.fire) addTorch(S, p.fire, ev); }
  } else if (p.type === 'shop') {
    const it = shopItems(S)[k];
    if (!it) { S.pend.pop(); ev.push({ t: 'leave' }); }
    else if (it.sold || S.silver < it.price) { ev.push({ t: 'deny' }); return ev; }
    else {
      S.silver -= it.price; ev.push({ t: 'buy', k: it.k, id: it.id, price: it.price });
      if (it.k === 'gear') { S.shop.sold[it.id] = 1; gainGear(S, it.id, ev); }
      else if (it.k === 'potion') S.potions++; else addTorch(S, R.shop.oilTorch, ev);
      return ev;
    }
  } else if (p.type === 'stairs') {
    S.pend.pop();
    if (k === 0) { descend(S, ev); return ev; }
  } else if (p.type === 'boon') {
    S.pend.pop(); if (k === 1) S.rerolls = Math.min(R.rerollMax + 1, S.rerolls + 1); else heal(S, R.boonHeal, ev);
    ev.push({ t: 'boon', k });
  }
  if (!top(S)) run(S, ev);
  return ev;
}
function descend(S, ev) {
  S.floor++; S.torch = S.torchMax = R.torch[S.floor - 1]; S.bless = []; S.shadow = null; S.key = 0; S.route = []; S.marks = [];
  S.decks.loot = S.decks.bone = S.decks.trap = null;
  genMap(S); S.route.push([S.x, S.y]); S.turn++; roll(S);
  ev.push({ t: 'floor', n: S.floor }); S.pend.push({ type: 'boon' });
  ev.push({ t: 'roll', dice: S.dice.slice() });
}
function reroll(S) {
  const ev = []; if (S.over || S.stage !== 0 || top(S) || S.rerolls <= 0) return ev;
  S.rerolls--; S.dice = [1 + ri(S, 6), 1 + ri(S, 6), 1 + ri(S, 6)]; ev.push({ t: 'roll', dice: S.dice.slice(), re: 1 }); return ev;
}
function potion(S) {
  const ev = []; if (S.over || S.stage !== 0 || top(S) || S.potions <= 0 || S.hp >= S.hpMax) return ev;
  S.potions--; ev.push({ t: 'drink' }); heal(S, R.potionHeal, ev); return ev;
}
function score(S) {
  const k = R.score, win = S.over === 'win';
  const rows = [['floor', (S.floor - 1 + (win ? 1 : 0)) * k.floor], ['kill', S.kills * k.kill], ['silver', S.silver * k.silver], ['boss', win ? k.boss : 0], ['torch', win ? S.torch * k.torch : 0]];
  return { rows, total: rows.reduce((a, r) => a + r[1], 0) };
}

G.AbyssEngine = { W, H, newRun, roll, options, reach, pathTo, act, choose, reroll, potion, score, shopItems, hitsOf, guardOf, nextAtk, feature, foeAt, edgeOpen, MATCH, secOf, key, top, has, standFor };
})(typeof window !== 'undefined' ? window : globalThis);

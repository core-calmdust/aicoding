/* Paper Abyss — ルール（DOM なし。node のツールと画面で共用）
   乱数はすべて S.rs（シード）から。状態 S は JSON にそのまま保存できる。
   画面は act() / endTurn() が返す「出来事」の列を見て演出する。 */
(function (G) {
'use strict';
const D = G.ScrawlData;
const W = 10, H = 12;

// ---- 乱数（mulberry32、状態は S.rs） ----
function rnd(S) { let t = (S.rs = (S.rs + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (S, n) => Math.floor(rnd(S) * n);
const pick = (S, a) => a[ri(S, a.length)];
function shuffle(S, a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(S, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const d6 = S => 1 + ri(S, 6);
const key = (x, y) => x + ',' + y;
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const secOf = (x, y) => (y < 6 ? 0 : 2) + (x < 5 ? 0 : 1); // 0=左上 1=右上 2=左下 3=右下
const cheb = (a, b, x, y) => Math.max(Math.abs(a - x), Math.abs(b - y));
const wpn = S => Math.min((D.RULE && D.RULE.weaponCap) || 99, S.weapon + S.might + (S.wf || 0)), arm = S => S.armor + (S.af || 0);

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
function genMap(S) {
  const pickSec = (kind, not) => { const a = D.SECTORS[kind].filter(s => !not || s.id !== not); return pick(S, a); };
  const st = pickSec('start'), tr = pickSec(S.floor >= 3 ? 'lair' : 'stairs');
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
  // 鍵が中の区画に無ければ置く
  let hasKey = false; forCells(S, (c) => { if (c.t === 'k') hasKey = true; });
  if (!hasKey) {
    const spots = []; forCells(S, (c, x, y) => { const s = secOf(x, y); if ((s === 0 || s === 3) && c.t === '.' && !isDoorCell(S, x, y)) spots.push([x, y]); });
    const [kx, ky] = pick(S, spots); S.cells[ky][kx].t = 'k';
  }
  // 行商人は各階に1人（いなければ中の区画の空いた床に置く）
  let hasM = false; forCells(S, c => { if (c.t === 'M') hasM = true; });
  if (!hasM) { const spots = []; forCells(S, (c, x, y) => { const s = secOf(x, y); if ((s === 0 || s === 3) && c.t === '.' && !isDoorCell(S, x, y)) spots.push([x, y]); }); if (spots.length) { const [mx, my] = pick(S, spots); S.cells[my][mx].t = 'M'; } }
  // 敵：数字の印 → 種類は隣に来るまで伏せる
  S.foes = [];
  forCells(S, (c, x, y) => {
    if (/[1-4]/.test(c.t)) { const lv = Math.min(S.floor === 1 ? 3 : 4, +c.t + (D.FLOOR_LV[S.floor] || 0)); c.t = '.'; addFoe(S, pick(S, D.FOE_BY_LV[lv]), x, y, false, lv); }
    if (c.t === 'X') { c.t = '.'; addFoe(S, 'scribe', x, y, false, 5); S.boss = S.nid; const bf = S.foes[S.foes.length - 1]; bf.hp = bf.hpMax = (D.DIFF[S.diff] || D.DIFF.normal).boss; }
    if (c.t === '?') c.cont = wpick(S, D.SCRATCH);
    if (c.t === 'p') c.pot = pick(S, D.POT_COLORS);
    if (c.t === 'E') { S.x = x; S.y = y; S.ent = [x, y]; }
  });
}
function forCells(S, f) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f(S.cells[y][x], x, y); }
function wpick(S, arr) { const tot = arr.reduce((a, b) => a + b[1], 0); let r = rnd(S) * tot; for (const [k, w] of arr) { r -= w; if (r < 0) return k; } return arr[0][0]; }
function isDoorCell(S, x, y) { return S.doors.some(d => (d.x === x && d.y === y) || (d.d === 'V' ? d.x + 1 === x && d.y === y : d.x === x && d.y + 1 === y)); }
function addFoe(S, kind, x, y, awake, lv) {
  const f = D.FOES[kind];
  S.foes.push({ id: S.nid = (S.nid || 0) + 1, kind, lv: f.lv, x, y, hp: f.hp, awake: !!awake, known: !!awake });
}

// ---- 通れるか ----
function doorAt(S, x, y, nx, ny) {
  return S.doors.find(d => d.d === 'V' ? (d.y === y && d.y === ny && Math.min(x, nx) === d.x && Math.max(x, nx) === d.x + 1) : (d.x === x && d.x === nx && Math.min(y, ny) === d.y && Math.max(y, ny) === d.y + 1));
}
function edgeOpen(S, x, y, nx, ny, ghost) {
  if (!inb(nx, ny)) return false;
  let wall;
  if (nx !== x) wall = S.vw[y][Math.min(x, nx)]; else wall = S.hw[Math.min(y, ny)][x];
  const dr = doorAt(S, x, y, nx, ny);
  if (dr) return ghost || dr.open;
  return !wall;
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const foeAt = (S, x, y) => S.foes.find(f => f.x === x && f.y === y && f.hp > 0);
function blocked(S, x, y) {
  const c = S.cells[y][x];
  if (c.t === '?' ) return true;
  if (foeAt(S, x, y)) return true;
  return false;
}
// 進める先：歩数 n 以内（水は2）。閉じた区画へは、扉を越えた最初の1マスだけ
function reach(S, n) {
  const best = {}; const q = [[S.x, S.y, 0, null]]; best[key(S.x, S.y)] = { c: 0, from: null };
  while (q.length) {
    q.sort((a, b) => a[2] - b[2]);
    const [x, y, c] = q.shift();
    if (c > best[key(x, y)].c) continue;
    if (!S.secs[secOf(x, y)].open) continue; // 閉じた区画の中へは進めない（入った1マスで止まる）
    if ((x !== S.x || y !== S.y) && stopCell(S, x, y)) continue; // 物のあるマスで止まる
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!edgeOpen(S, x, y, nx, ny) || blocked(S, nx, ny)) continue;
      const cost = c + (S.cells[ny][nx].t === 'W' ? 2 : 1);
      if (cost > n) continue;
      const k = key(nx, ny);
      if (!best[k] || best[k].c > cost) { best[k] = { c: cost, from: key(x, y) }; q.push([nx, ny, cost]); }
    }
  }
  delete best[key(S.x, S.y)];
  return best;
}
function stopCell(S, x, y) { const t = S.cells[y][x].t; return 'pc$hkMFDEo'.includes(t) && !S.cells[y][x].used; }
function pathTo(R, x, y) { const out = []; let k = key(x, y); while (k && R[k]) { out.unshift(k.split(',').map(Number)); k = R[k].from; } return out; }

// ---- 新しい冒険 ----
function newRun(seed, diff, ghost) {
  const df = D.DIFF[diff] || D.DIFF.normal;
  const S = { v: 3, floor: 1, floors: 3, seed: seed >>> 0, rs: seed >>> 0, diff: diff || 'normal', turn: 0, hp: df.hp, hpMax: df.hp, torch: df.torch, torchMax: df.torch, food: df.food, foodMax: df.food + 2,
    silver: 0, weapon: 0, armor: 0, might: 0, potions: [], potKnown: {}, key: 0, block: 0, sentinel: 0, used: {}, torchSaved: 0, route: [], marks: [], memo: [], kills: 0, shadow: null, over: null, log: [], pending: null, dice: [] };
  genMap(S);
  const types = shuffle(S, Object.keys(D.POTIONS)); S.potMap = {}; D.POT_COLORS.forEach((c, i) => S.potMap[c] = types[i]);
  S.route.push([S.x, S.y]); S.seen = {}; see(S);
  S.ghostSrc = ghost || null; if (ghost && (ghost.floor || 1) === 1) placeGhost(S, ghost);
  return S;
}
function descend(S, ev) {
  S.floor++; S.cleared = (S.cleared || 0) + 1; S.score0 = (S.score0 || 0) + floorScore(S); (S.raws = S.raws || []).push(floorRaw(S)); S.floorT0 = S.turn;
  const left = S.torch;
  S.torch = S.floor >= S.floors && D.RULE.bossFull ? (S.torchMax += (D.RULE.bossTorch || 0)) : Math.min(S.torchMax, S.torch + Math.ceil(S.torchMax * D.RULE.torchCarry)); S.shadow = null; S.route = []; S.marks = []; S.memo = []; S.wf = 0; S.af = 0; S.might = 0; S.ghost = null; S.boss = null;
  S.hp = Math.min(S.hpMax, S.hp + D.RULE.stairsHeal + Math.floor(left * (D.RULE.torchHeal || 0)));
  if (S.food > 0) S.food--; else { S.hpMax = Math.max(8, S.hpMax - 2); S.hp = Math.min(S.hp, S.hpMax); ev.push({ t: 'hungry' }); }
  genMap(S); S.route.push([S.x, S.y]); S.seen = {}; see(S);
  if (S.ghostSrc && (S.ghostSrc.floor || 1) === S.floor && !S.ghostDone) placeGhost(S, S.ghostSrc);
  ev.push({ t: 'descend', floor: S.floor });
}
function placeGhost(S, g) {
  // 前回倒れた場所の近くの空いた床に亡骸を置く
  let best = null, bd = 99;
  forCells(S, (c, x, y) => { if (c.t !== '.' || foeAt(S, x, y) || isDoorCell(S, x, y) || secOf(x, y) === 2) return; const d = Math.abs(x - g.x) + Math.abs(y - g.y); if (d < bd) { bd = d; best = [x, y]; } });
  if (!best) return;
  S.cells[best[1]][best[0]].t = 'o';
  S.ghost = { x: best[0], y: best[1], route: (g.route || []).slice(0, 80), cls: g.cls || 'knight', floor: g.floor || 1 };
}
function see(S) { for (let y = S.y - 2; y <= S.y + 2; y++) for (let x = S.x - 2; x <= S.x + 2; x++) if (inb(x, y) && S.secs[secOf(x, y)].open) S.seen[key(x, y)] = 1; }

// ---- ダイスを振る（と、その場で起きる事件） ----
function roll(S) {
  S.turn++; S.dice = []; for (let i = 0; i < 4; i++) S.dice.push({ v: d6(S), used: 0 });
  S.block = 0; S.sentinel = 0; S.used = {}; S.torchSaved = 0;
  const ev = [{ t: 'roll', dice: S.dice.map(d => d.v) }];
  const cnt = {}; S.dice.forEach(d => cnt[d.v] = (cnt[d.v] || 0) + 1);
  const ones = cnt[1] || 0;
  // ドクロ：光の中のドクロ印・骨の山が起き上がる（1個でも）
  if (ones >= 1) {
    const m = echoCells(S, 'skull')[0];
    if (m) { const c = S.cells[m[1]][m[0]]; c.used = 1; c.t = '.'; addFoe(S, 'bones', m[0], m[1], true); ev.push({ t: 'rise', x: m[0], y: m[1] }); }
  }
  // ドクロ2個以上：さまよう魔物
  if (ones >= 2) {
    const asleep = S.foes.filter(f => f.hp > 0 && !f.awake && S.secs[secOf(f.x, f.y)].open).sort((a, b) => dist(S, a) - dist(S, b));
    if (asleep[0]) { asleep[0].awake = 1; ev.push({ t: 'wander', id: asleep[0].id }); }
    else {
      const spots = []; forCells(S, (c, x, y) => { if (c.t === '.' && S.secs[secOf(x, y)].open && cheb(S.x, S.y, x, y) > 2 && !foeAt(S, x, y) && !isDoorCell(S, x, y)) spots.push([x, y]); });
      if (spots.length) { const [x, y] = pick(S, spots); addFoe(S, 'rat', x, y, true); ev.push({ t: 'wander', x, y, spawn: 1 }); }
    }
  }
  // そろい目：同じ目が3個以上 → 奇跡を選ぶ
  if (Object.values(cnt).some(n => n >= 3)) { S.pending = { type: 'miracle' }; ev.push({ t: 'miracle' }); }
  return ev;
}
const dist = (S, f) => Math.abs(f.x - S.x) + Math.abs(f.y - S.y);
// 紋章と呼応する印（光＝自分の周り2マス、まだ使っていない物）
function echoCells(S, sym) {
  const want = D.ECHO[sym] || ''; const out = [];
  for (let y = S.y - 2; y <= S.y + 2; y++) for (let x = S.x - 2; x <= S.x + 2; x++) {
    if (!inb(x, y) || !S.secs[secOf(x, y)].open) continue; const c = S.cells[y][x];
    if (want.includes(c.t) && !c.used) out.push([x, y]);
  }
  return out.sort((a, b) => cheb(S.x, S.y, a[0], a[1]) - cheb(S.x, S.y, b[0], b[1]));
}
const adjFoes = S => S.foes.filter(f => f.hp > 0 && Math.abs(f.x - S.x) + Math.abs(f.y - S.y) === 1 && edgeOpen(S, S.x, S.y, f.x, f.y));
function adjLocked(S) { return S.doors.find(d => !d.open && ((d.d === 'V' && d.y === S.y && (S.x === d.x || S.x === d.x + 1)) || (d.d === 'H' && d.x === S.x && (S.y === d.y || S.y === d.y + 1)))); }
function adjScratch(S) { const o = []; for (let y = S.y - 1; y <= S.y + 1; y++) for (let x = S.x - 1; x <= S.x + 1; x++) if (inb(x, y) && S.cells[y][x].t === '?' && S.secs[secOf(x, y)].open) o.push([x, y]); return o; }

// ---- このダイスで何ができるか（画面のボタンとボットが使う） ----
function options(S, ids) {
  const ds = ids.map(i => S.dice[i]); if (ds.some(d => !d || d.used) || S.over || S.pending) return {};
  const o = {};
  if (ds.length === 1) {
    const v = ds[0].v, color = ids[0] === 3;
    if (!S.used.move) o.move = 1;
    o.search = 1;
    if (adjFoes(S).length) { o.fight = 1; o.guard = 1; }
    else o.guard = 1;
    const sym = D.FACE[v];
    if (sym !== 'skull') {
      const ok = sym === 'sword' ? adjFoes(S).length > 0 : sym === 'torch' ? !S.torchSaved || echoCells(S, 'torch').length : sym === 'loot' ? true : true;
      if (ok) o.sym = sym;
    }
    if (!S.used.bash && v % 2 === 0 && adjFoes(S).length) o.bash = 1;
    if (!S.used.sentinel && v >= 5) o.sentinel = 1;
    if (!S.used.breach && v >= 5 && adjLocked(S)) o.breach = 1;
    o.color = color;
  } else if (ds.length === 2) {
    if (!S.used.sweep && ds[0].v + ds[1].v >= 8 && adjFoes(S).length) o.sweep = 1;
  }
  return o;
}

// ---- 行動 ----
function useDice(S, ids) { ids.forEach(i => S.dice[i].used = 1); }
function hitFoe(S, f, n, ev) {
  const fa = f.enraged ? 0 : (D.FOES[f.kind].armor || 0); if (fa) n = Math.max(0, n - fa);
  f.hp -= n; f.known = 1; f.awake = 1; ev.push({ t: 'hit', id: f.id, n, x: f.x, y: f.y });
  if (f.hp <= 0 && f.kind === 'inkpot') { f.hp = 0; S.pot = null; S.potBroken = 1; ev.push({ t: 'potbreak', x: f.x, y: f.y }); S.marks.push({ k: 'x', c: 'blue', x: f.x, y: f.y }); return; }
  if (f.hp <= 0) { f.hp = 0; S.kills++; const g = D.FOES[f.kind].loot; S.silver += g; ev.push({ t: 'slain', id: f.id, x: f.x, y: f.y, silver: g }); S.marks.push({ k: 'x', c: 'red', x: f.x, y: f.y }); if (f.kind === 'scribe') { S.over = 'win'; S.score = score(S); ev.push({ t: 'bossdown' }, { t: 'win' }); } return; }
  if (f.kind === 'scribe') {
    const mx = f.hpMax || D.FOES.scribe.hp, ph = f.hp <= mx / 3 ? 3 : f.hp <= mx * 2 / 3 ? 2 : 1;
    if (ph > (f.phase || 1)) { f.phase = ph; ev.push({ t: 'phase', n: ph });
      if (ph === 3 && D.RULE.inkpot) { // 第3段階：主のそばにインク壺。壊すか（松明の減りと、主のインクが止まる）、主を叩き続けるか
        for (const [dx, dy] of DIRS) { const x = f.x + dx, y = f.y + dy; if (inb(x, y) && edgeOpen(S, f.x, f.y, x, y) && !blocked(S, x, y) && !(x === S.x && y === S.y)) { addFoe(S, 'inkpot', x, y, true); S.pot = S.nid; ev.push({ t: 'inkpot', x, y }); break; } } }
      if (ph === 2) { let k = 0; for (const [dx, dy] of DIRS) { const x = f.x + dx, y = f.y + dy; if (k < 2 && inb(x, y) && edgeOpen(S, f.x, f.y, x, y) && !blocked(S, x, y) && !(x === S.x && y === S.y)) { addFoe(S, 'bones', x, y, true); k++; } } }
    }
  }
}
function target(S, tid) { const a = adjFoes(S); return a.find(f => f.id === tid) || a[0]; }
// 決着のあとに起きたこと（薙ぎ払いの残りの撃破など）も点に入るよう、行動と世界の手番の最後で点を数え直す
function act(S, a) { const ev = act0(S, a); if (S.over) S.score = score(S); return ev; }
function act0(S, a) {
  const ev = []; if (S.over) return ev;
  if (a.a === 'miracle') { if (!S.pending || S.pending.type !== 'miracle') return ev; S.pending = null; if (a.op === 'torch') { S.torch = Math.min(S.torchMax, S.torch + 4); ev.push({ t: 'erase', n: 4 }); } else if (a.op === 'hp') { S.hp = Math.min(S.hpMax, S.hp + 4); ev.push({ t: 'heal', n: 4 }); } else { if (D.RULE.miracleFloor) S.wf = (S.wf || 0) + 1; else S.weapon++; ev.push({ t: 'buff', k: 'weapon' }); } return ev; }
  if (a.a === 'chest') return chestAct(S, a, ev);
  if (a.a === 'remains') return remainsAct(S, a, ev);
  if (a.a === 'shop') return shopAct(S, a, ev);
  if (a.a === 'camp') { const p = S.pending; if (!p || p.type !== 'camp') return ev; S.pending = null; if (a.op === 'rest' && S.food > 0) { S.food--; S.hp = Math.min(S.hpMax, S.hp + 6); S.cells[p.y][p.x].used = 1; ev.push({ t: 'heal', n: 6 }, { t: 'food', n: -1 }); } return ev; }
  if (a.a === 'stairs') { if (!S.pending || S.pending.type !== 'stairs') return ev; S.pending = null; if (a.op === 'down') descend(S, ev); return ev; }
  if (a.a === 'drink') return drink(S, a.i, ev);
  if (a.a === 'mark') { S.memo.push({ x: a.x, y: a.y, c: a.c, k: a.k }); return ev; }
  if (S.pending) return ev;
  const ids = a.dice || []; const op = options(S, ids);
  const v = ids.length ? S.dice[ids[0]].v : 0, col = ids.includes(3) ? 1 : 0;
  switch (a.a) {
    case 'move': {
      if (!op.move) return ev; const R = reach(S, v); const k = key(a.x, a.y); if (!R[k]) return ev;
      useDice(S, ids); S.used.move = 1; const path = pathTo(R, a.x, a.y);
      ev.push({ t: 'move', from: [S.x, S.y], path });
      for (const [x, y] of path) {
        S.x = x; S.y = y; S.route.push([x, y]);
        const sec = S.secs[secOf(x, y)];
        if (!sec.open) { sec.open = 1; ev.push({ t: 'unfold', s: secOf(x, y) }); const u = Math.min(S.torch, D.RULE.unfoldTorch); if (u) { S.torch -= u; ev.push({ t: 'torch', left: S.torch, n: u }); } }
        const c = S.cells[y][x];
        if (c.t === '^') { const n = Math.max(1, (D.RULE.trapBase || 2) + (S.floor - 1) - arm(S)); S.hp -= n; ev.push({ t: 'trap', n, x, y }); S.marks.push({ k: 'o', c: 'red', x, y, n: '−' + n }); }
      }
      see(S); arrive(S, ev); break;
    }
    case 'search': {
      if (!op.search) return ev; useDice(S, ids);
      if (v === 1) { wake(S, 3, ev); ev.push({ t: 'noise' }); break; }
      if (v >= 4) { const sc = adjScratch(S); sc.forEach(([x, y]) => scratch(S, x, y, ev)); if (!sc.length) ev.push({ t: 'nothing' }); }
      else ev.push({ t: 'nothing' });
      break;
    }
    case 'fight': {
      if (!op.fight) return ev; useDice(S, ids); const f = target(S, a.tid); const fd = D.FOES[f.kind];
      f.known = 1;
      if (v >= fd.guard) hitFoe(S, f, (v === 6 ? 4 : 2) + wpn(S), ev); else { ev.push({ t: 'miss', id: f.id }); f.awake = 1; }
      break;
    }
    case 'guard': { if (!op.guard) return ev; useDice(S, ids); const n = Math.max(1, v >> 1); S.block += n; ev.push({ t: 'block', n }); break; }
    case 'bash': { if (!op.bash) return ev; useDice(S, ids); S.used.bash = 1; const f = target(S, a.tid); hitFoe(S, f, 3 + col + wpn(S), ev); if (f.hp > 0 && f.kind !== 'scribe') push(S, f, ev); break; }
    case 'sentinel': { if (!op.sentinel) return ev; useDice(S, ids); S.used.sentinel = 1; S.sentinel = 1 + col; ev.push({ t: 'block', n: 'all' }); break; }
    case 'breach': { if (!op.breach) return ev; useDice(S, ids); S.used.breach = 1; const d = adjLocked(S); d.open = 1; ev.push({ t: 'breach' }); wake(S, 3, ev); break; }
    case 'sweep': { if (!op.sweep) return ev; useDice(S, ids); S.used.sweep = 1; adjFoes(S).forEach(f => hitFoe(S, f, 3 + col + wpn(S), ev)); ev.push({ t: 'sweep' }); break; }
    case 'sym': {
      if (!op.sym) return ev; useDice(S, ids); const sym = op.sym; const echo = echoCells(S, sym)[0];
      ev.push({ t: 'sym', sym, echo: !!echo });
      if (echo) { S.cells[echo[1]][echo[0]].used = 1; S.marks.push({ k: 'o', c: sym === 'torch' ? 'orange' : 'gold', x: echo[0], y: echo[1] }); ev.push({ t: 'echo', sym, x: echo[0], y: echo[1] }); }
      if (sym === 'sword') { const f = target(S, a.tid); if (f) hitFoe(S, f, 2 + wpn(S), ev); if (echo) { S.wf = (S.wf || 0) + 1; ev.push({ t: 'buff', k: 'weapon' }); } }
      if (sym === 'shield') { S.block += 2; ev.push({ t: 'block', n: 2 }); if (echo) { S.af = (S.af || 0) + 1; ev.push({ t: 'buff', k: 'armor' }); } }
      if (sym === 'torch') { if (!S.torchSaved) { S.torchSaved = 1; ev.push({ t: 'torchsave' }); } if (echo) { S.torch = Math.min(S.torchMax, S.torch + 2); ev.push({ t: 'erase', n: 2 }); if (S.torch > 0 && S.shadow) S.shadow.stop = 1; } }
      if (sym === 'loot') {
        // 1マス離れた物を拾う／光の中の宝箱を遠くから開ける
        if (echo) { openChest(S, echo[0], echo[1], ev, 1); }
        else { const it = near(S, 'p$hk'); if (it) { collect(S, it[0], it[1], ev); } else ev.push({ t: 'nothing' }); }
      }
      if (sym === 'moon') { moon(S, echo ? 1 : rnd(S) < .2, ev); }
      break;
    }
    default: return ev;
  }
  return ev;
}
function near(S, types) { for (const [dx, dy] of DIRS) { const x = S.x + dx, y = S.y + dy; if (inb(x, y) && types.includes(S.cells[y][x].t) && !S.cells[y][x].used && S.secs[secOf(x, y)].open) return [x, y]; } return null; }
function push(S, f, ev) { const dx = Math.sign(f.x - S.x), dy = Math.sign(f.y - S.y); const nx = f.x + dx, ny = f.y + dy; if (edgeOpen(S, f.x, f.y, nx, ny) && !blocked(S, nx, ny) && !(nx === S.x && ny === S.y)) { f.x = nx; f.y = ny; ev.push({ t: 'push', id: f.id, x: nx, y: ny }); } }
function wake(S, r, ev) { S.foes.forEach(f => { if (f.hp > 0 && !f.awake && Math.abs(f.x - S.x) + Math.abs(f.y - S.y) <= r && S.secs[secOf(f.x, f.y)].open) { f.awake = 1; ev.push({ t: 'wake', id: f.id }); } }); }
function moon(S, good, ev) {
  if (good) { const b = pick(S, D.BLESS); ev.push({ t: 'moon', good: 1, k: b }); if (b === 'heal3') S.hp = Math.min(S.hpMax, S.hp + 3); if (b === 'torch2') S.torch = Math.min(S.torchMax, S.torch + 2); if (b === 'might') S.might++; }
  else { const o = pick(S, D.OMEN); ev.push({ t: 'moon', good: 0, k: o }); if (o === 'torch1') S.torch = Math.max(0, S.torch - 1); if (o === 'hurt1') S.hp--; if (o === 'wake') wake(S, 6, ev); }
}
function scratch(S, x, y, ev) {
  const c = S.cells[y][x]; const k = c.cont; c.t = '.'; c.rev = k; ev.push({ t: 'scratch', x, y, k });
  if (k === 'potion') { c.t = 'p'; c.pot = pick(S, D.POT_COLORS); }
  else if (k === 'coin') c.t = '$';
  else if (k === 'herb') c.t = 'h';
  else if (k === 'trap') { S.silver += 1; S.marks.push({ k: 'x', c: 'pencil', x, y }); }
  else if (k === 'foe') addFoe(S, rnd(S) < .6 ? 'rat' : 'goblin', x, y, true);
}
function collect(S, x, y, ev) {
  const c = S.cells[y][x];
  if (c.t === 'p') { S.potions.push(c.pot); ev.push({ t: 'pick', k: 'potion', c: c.pot, x, y }); }
  else if (c.t === '$') { S.silver += 3; ev.push({ t: 'pick', k: 'coin', n: 3, x, y }); }
  else if (c.t === 'h') { S.hp = Math.min(S.hpMax, S.hp + 2); ev.push({ t: 'pick', k: 'herb', x, y }); S.marks.push({ k: 'fill', c: 'green', x, y }); }
  else if (c.t === 'k') { S.key = 1; S.doors.forEach(d => { if (d.lock) d.open = 1; }); ev.push({ t: 'pick', k: 'key', x, y }); }
  else return;
  if (c.t !== 'h') S.marks.push({ k: 'o', c: 'pencil', x, y });
  c.used = 1; c.t = c.t === 'h' ? 'h' : c.t;
}
function arrive(S, ev) {
  const c = S.cells[S.y][S.x];
  if (c.used) return;
  if ('p$hk'.includes(c.t)) collect(S, S.x, S.y, ev);
  else if (c.t === 'c') openChest(S, S.x, S.y, ev, 0);
  else if (c.t === 'M') { S.pending = { type: 'shop', x: S.x, y: S.y, bought: {} }; ev.push({ t: 'shop' }); }
  else if (c.t === 'F') { S.pending = { type: 'camp', x: S.x, y: S.y }; ev.push({ t: 'camp' }); }
  else if (c.t === 'D') { S.pending = { type: 'stairs' }; ev.push({ t: 'stairs' }); }
  else if (c.t === 'o') { S.pending = { type: 'remains', x: S.x, y: S.y, rolled: 0 }; ev.push({ t: 'remains' }); }
  // 隣の敵の正体が分かる
  adjFoes(S).forEach(f => { if (!f.known) { f.known = 1; ev.push({ t: 'reveal', id: f.id }); } });
}
// 宝箱：表を見て振る。もう1回は 1（罠）が出たら全部失う
function openChest(S, x, y, ev, safe) { S.pending = { type: 'chest', x, y, got: [], rolls: [], safe: safe ? 1 : 0 }; ev.push({ t: 'chest', x, y }); }
function chestAct(S, a, ev) {
  const p = S.pending; if (!p || p.type !== 'chest') return ev;
  if (a.op === 'roll') {
    if (p.rolls.length >= 3 || p.lost) return ev;
    const v = d6(S); p.rolls.push(v); const r = D.CHEST[v]; ev.push({ t: 'chestroll', v, r });
    if (r === 'trap') { if (p.safe) { p.safe = 0; ev.push({ t: 'safe' }); } else { p.lost = 1; p.got = []; S.hp -= 2; ev.push({ t: 'trap', n: 2, x: p.x, y: p.y }); } }
    else p.got.push(r);
    if (p.lost || p.rolls.length >= 3) return chestTake(S, ev);
    return ev;
  }
  return chestTake(S, ev);
}
function chestTake(S, ev) {
  const p = S.pending; S.pending = null;
  p.got.forEach(r => { if (r === 'coin') S.silver += 4; if (r === 'coin6') S.silver += 6; if (r === 'gear') { if (rnd(S) < .5) S.weapon++; else S.armor++; } if (r === 'torch') S.torch = Math.min(S.torchMax, S.torch + 2); if (r === 'potion') S.potions.push(pick(S, D.POT_COLORS)); });
  const c = S.cells[p.y][p.x]; c.used = 1; S.marks.push({ k: 'o', c: p.lost ? 'red' : 'gold', x: p.x, y: p.y });
  ev.push({ t: 'chestdone', got: p.got, lost: !!p.lost });
  return ev;
}
function remainsAct(S, a, ev) {
  const p = S.pending; if (!p || p.type !== 'remains') return ev;
  if (a.op === 'roll' && !p.rolled) {
    const v = d6(S); p.rolled = v; const r = D.REMAINS[v]; ev.push({ t: 'remainsroll', v, r });
    if (r === 'shade') { const sp = DIRS.map(([dx, dy]) => [S.x + dx, S.y + dy]).find(([x, y]) => inb(x, y) && edgeOpen(S, S.x, S.y, x, y) && !blocked(S, x, y)); if (sp) addFoe(S, 'shade', sp[0], sp[1], true); }
    if (r === 'coin') S.silver += 6;
    if (r === 'relic') { S.weapon++; }
    if (r === 'map') { const s = S.secs.findIndex(s => !s.open); if (s >= 0) { S.secs[s].open = 1; ev.push({ t: 'unfold', s }); } }
    return ev;
  }
  if (a.op === 'close') { S.pending = null; S.cells[p.y][p.x].used = 1; S.cells[p.y][p.x].t = '.'; S.ghostDone = 1; ev.push({ t: 'remainsdone' }); }
  return ev;
}
function shopAct(S, a, ev) {
  const p = S.pending; if (!p || p.type !== 'shop') return ev;
  if (a.op === 'buy') {
    const it = D.SHOP.find(s => s.id === a.id); const pr = shopPrice(S, it); if (!it || p.bought[it.id] || S.silver < pr) return ev;
    S.silver -= pr; S.spent = (S.spent || 0) + pr; p.bought[it.id] = 1; ev.push({ t: 'buy', id: it.id });
    if (it.id === 'torch') { S.torch = Math.min(S.torchMax, S.torch + 6); if (S.shadow) S.shadow.stop = 1; }
    if (it.id === 'jerky') S.food++;
    if (it.id === 'whet') S.weapon++;
    if (it.id === 'plate') S.armor++;
    if (it.id === 'heart') { S.hpMax += 3; S.hp += 3; }
    if (it.id === 'tonic') S.hp = Math.min(S.hpMax, S.hp + 6);
  } else if (a.op === 'sell') {
    const c = S.potions[a.i]; if (c == null) return ev; const price = D.POTIONS[S.potMap[c]].price;
    S.potions.splice(a.i, 1); S.silver += price; ev.push({ t: 'sell', c, price });
    S.priceSeen = S.priceSeen || {}; S.priceSeen[c] = price;
  } else if (a.op === 'close') { S.pending = null; if (p.x != null) S.cells[p.y][p.x].used = 1; ev.push({ t: 'shopdone' }); }
  return ev;
}
function drink(S, i, ev) {
  const c = S.potions[i]; if (c == null || S.over) return ev; S.potions.splice(i, 1); const k = S.potMap[c]; S.potKnown[c] = k;
  if (k === 'heal') S.hp = Math.min(S.hpMax, S.hp + 5);
  if (k === 'light') { S.torch = Math.min(S.torchMax, S.torch + 3); if (S.shadow) S.shadow.stop = 1; }
  if (k === 'might') S.might++;
  if (k === 'poison') S.hp -= 3;
  ev.push({ t: 'drink', c, k }); checkDead(S, ev); return ev;
}
function checkDead(S, ev) { if (S.hp <= 0 && !S.over) { S.hp = 0; S.over = 'dead'; S.score = score(S); ev.push({ t: 'dead' }); } }

// 敵の攻撃表（出目1-2/3-4/5-6）：n＝合計、ink＝そのうち鎧を通るインク。カードの表と実際の攻撃はこの1つの関数から作る
function foeAtk(S, kind) { const fd = D.FOES[kind], b = kind === 'scribe' && S.boss && S.foes && S.foes.find(f => f.id === S.boss), add = ((D.DIFF[S.diff] || {}).dmg || 0) + (b && b.enraged ? 1 : 0), ink = kind === 'scribe' && !S.potBroken ? ((D.DIFF[S.diff] || {}).ink || D.RULE.bossInk || [0, 0, 0]) : [0, 0, 0];
  return fd.atk.map((a, i) => ({ n: a + add + (ink[i] || 0), ink: ink[i] || 0 })); }
// ---- 世界の手番 ----
function endTurn(S) { const ev = endTurn0(S); if (S.over) S.score = score(S); return ev; }
function endTurn0(S) {
  const ev = []; if (S.over || S.pending) return ev;
  // 松明欄
  if (!S.torchSaved) { if (S.torch > 0) { S.torch--; ev.push({ t: 'torch', left: S.torch }); } }
  const bs = S.boss && S.foes.find(f => f.id === S.boss && f.hp > 0); if (bs && bs.phase === 3 && !S.potBroken && S.torch > 0 && S.secs[secOf(bs.x, bs.y)].open) { S.torch--; ev.push({ t: 'ink', left: S.torch }); }
  // 暗闇（最後の階より上）：松明が尽きているあいだ、毎手番 体力を削る
  const df0 = D.DIFF[S.diff] || {}, dk = (S.floor === 1 && df0.dark1 != null ? df0.dark1 : df0.dark != null ? df0.dark : D.RULE.darkDrain) || 0;
  if (S.torch <= 0 && S.floor < S.floors && dk) { S.hp -= dk; ev.push({ t: 'dark', n: dk }); checkDead(S, ev); if (S.over) return ev; }
  // 敵：起きる・近づく・攻める
  if (bs && bs.awake) { bs.age = (bs.age || 0) + 1; if (bs.age === D.RULE.enrageAt) { bs.enraged = 1; ev.push({ t: 'enrage' }); } } // 長引いたら激昂：鎧が剥がれ、攻撃が重くなる
  S.foes.forEach(f => {
    if (D.FOES[f.kind].passive) return;
    if (f.hp <= 0 || !S.secs[secOf(f.x, f.y)].open) return;
    if (!f.awake && cheb(f.x, f.y, S.x, S.y) <= 2) { f.awake = 1; f.known = f.known || Math.abs(f.x - S.x) + Math.abs(f.y - S.y) === 1; ev.push({ t: 'wake', id: f.id }); return; }
    if (!f.awake) return;
    if (Math.abs(f.x - S.x) + Math.abs(f.y - S.y) === 1 && edgeOpen(S, f.x, f.y, S.x, S.y)) {
      f.known = 1; const v = d6(S); const fa = foeAtk(S, f.kind)[(v - 1) >> 1]; let n = fa.n;
      if (S.sentinel) { ev.push({ t: 'atk', id: f.id, v, n, blocked: 'all' }); if (S.sentinel) hitFoe(S, f, S.sentinel, ev); S.sentinel = 0; return; }
      const ink = fa.ink > 0 || f.kind === 'scribe'; // 書記のインクは鎧を通る（構える・盾の紋章だけが防ぐ）
      const b = Math.min(n, S.block); S.block -= b; n = Math.max(ink ? 1 : 0, n - b - (ink ? 0 : arm(S))); S.hp -= n; // インクは少なくとも1しみ込む
      ev.push({ t: 'atk', id: f.id, v, n, b, ink: ink ? 1 : 0 }); if (n) S.marks.push({ k: 'tick', c: 'red', x: S.x, y: S.y });
      return;
    }
    const st = stepToward(S, f.x, f.y, S.x, S.y, false);
    if (st) { f.x = st[0]; f.y = st[1]; ev.push({ t: 'fmove', id: f.id, x: f.x, y: f.y }); }
  });
  checkDead(S, ev);
  // 影：松明が尽きたら入口から迫ってくる
  if (!S.over && S.torch <= 0) {
    if (!S.shadow) { S.shadow = { x: S.ent[0], y: S.ent[1], trail: [[S.ent[0], S.ent[1]]] }; ev.push({ t: 'shadow', x: S.shadow.x, y: S.shadow.y, spawn: 1 }); }
    else { S.shadow.stop = 0; S.shadow.age = (S.shadow.age || 0) + 1;
      for (let k = 0, ks = 2 + Math.floor(S.shadow.age * D.RULE.shadeAcc); k < ks; k++) { const st = stepToward(S, S.shadow.x, S.shadow.y, S.x, S.y, true); if (!st) break; S.shadow.x = st[0]; S.shadow.y = st[1]; S.shadow.trail.push(st); if (st[0] === S.x && st[1] === S.y) break; }
      ev.push({ t: 'shadow', x: S.shadow.x, y: S.shadow.y });
      if (Math.abs(S.shadow.x - S.x) + Math.abs(S.shadow.y - S.y) <= 1) {
        const n = Math.max(Math.ceil(S.hp / 2), Math.ceil(S.hpMax * D.RULE.shadeHit)); S.hp -= n; ev.push({ t: 'caught', n }); S.shadow = { x: S.ent[0], y: S.ent[1], trail: [[S.ent[0], S.ent[1]]] }; checkDead(S, ev);
      }
    }
  } else if (S.shadow && S.torch > 0) S.shadow.stop = 1;
  return ev;
}
function stepToward(S, x0, y0, tx, ty, ghost) {
  // 相手（自分）からの距離を幅優先で測り、いちばん近づく隣のマスへ1歩
  const dist = {}; const q = [[tx, ty]]; dist[key(tx, ty)] = 0;
  while (q.length) {
    const [x, y] = q.shift(); const d0 = dist[key(x, y)];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (k in dist || !edgeOpen(S, x, y, nx, ny, ghost)) continue;
      if (!ghost && !S.secs[secOf(nx, ny)].open) continue;
      dist[k] = d0 + 1; q.push([nx, ny]);
    }
  }
  const here = dist[key(x0, y0)]; if (here == null) return null;
  let best = null, bd = here;
  for (const [dx, dy] of DIRS) {
    const nx = x0 + dx, ny = y0 + dy, k = key(nx, ny);
    if (!(k in dist) || dist[k] >= bd || !edgeOpen(S, x0, y0, nx, ny, ghost)) continue;
    if (!ghost && ((nx === tx && ny === ty) || foeAt(S, nx, ny) || S.cells[ny][nx].t === '?')) continue;
    best = [nx, ny]; bd = dist[k];
  }
  return best;
}
function explored(S) { let n = 0; forCells(S, (c, x, y) => { if (S.seen[key(x, y)]) n++; }); return n / (W * H); }
function shopPrice(S, it) { return it ? Math.round(it.price * (1 + .3 * ((S.floor || 1) - 1))) : 0; }
// 「早く広く」：地図を 70%→90% 歩くほど、20手番→24手番より早いほど満額（最大 effBonus）に近づく。急ぎすぎて地図が狭いと届かない
function effBonus(S, exp) { const R = D.RULE, cl = x => Math.max(0, Math.min(1, x)), ft = S.turn - (S.floorT0 || 0);
  return Math.round((R.effBonus || 0) * cl((exp - R.effExplore0) / (R.effExplore - R.effExplore0)) * cl((R.effTurns + R.effSlack - ft) / R.effSlack)); }
function floorRaw(S) { return { eb: effBonus(S, explored(S)) / (D.RULE.effBonus || 1), turn: Math.max(0, (D.RULE.turnPar || 0) - (S.turn - (S.floorT0 || 0))), torch: S.torch, secs: S.secs.filter(s => s.open).length, exp: explored(S) }; }
function floorScore(S) { const r = floorRaw(S), eff = effBonus(S, r.exp); return eff + Math.min(D.RULE.turnCap || 99, r.turn) * (D.RULE.turnScore || 0) + r.torch * (D.RULE.torchScore || 2) + r.secs * 5 + Math.round(r.exp * (D.RULE.exploreScore == null ? 35 : D.RULE.exploreScore)) + 15; }
function scoreParts(S) { const win = S.over === 'win'; const base = (S.score0 || 0) + S.kills * (D.RULE.killScore == null ? 3 : D.RULE.killScore) + (win ? floorScore(S) : 0); const earned = S.silver + (S.spent || 0); const sil = win ? Math.round(earned * (D.RULE.silverWin || 2)) : Math.floor(earned / 2); const sub = base + sil + (win ? 100 : 0); return { base, sil, master: win ? 100 : 0, mult: win ? 1.5 : 1, total: Math.round(sub * (win ? 1.5 : 1)) }; }
function score(S) { return scoreParts(S).total; }

G.ScrawlEngine = { effBonus, foeAtk, floorRaw, shopPrice, scoreParts, wpn, arm, floorScore, W, H, newRun, roll, options, act, endTurn, reach, pathTo, echoCells, adjFoes, adjLocked, adjScratch, foeAt, secOf, edgeOpen, doorAt, isDoorCell, explored, score, key, transform, cheb };
})(typeof window !== 'undefined' ? window : globalThis);

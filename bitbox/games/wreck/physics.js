/* DEMOLITION DROP — the building as tiles and Hanna's movement (claude/bitbox-wreck-spec.md §3). No drawing, no DOM:
   tools/bitbox-wreck-check.js runs the same code. The world is 30 tiles wide (the outer walls are columns 0 and 29) and
   8 rows a floor (7 rows of room, the slab). y grows downward; floor 0 is the roof. */
(function () {
'use strict';
const W = 30, FR = 8, TS = 8, FH = FR * TS;   // tiles across, rows a floor, tile size, floor height (64 px)
const K = { AIR: 0, CON: 1, CRACK: 2, STEEL: 3, GLASS: 4, REBAR: 5, REBAR2: 6, FOUND: 7, BLOCK: 8, ONE: 9, LADDER: 10, WALL: 11, CRATE: 12 };
const SLAB = { '#': K.CON, x: K.CRACK, S: K.STEEL, g: K.GLASS, r: K.REBAR, _: K.AIR, F: K.FOUND, '|': K.LADDER };
const MARK = { G: 'goon', R: 'rat', W: 'welder', O: 'tinbot', Z: 'dozy', T: 'tenant', K: 'cat', C: 'crate', X: 'bomb', $: 'cash', H: 'helmet', J: 'jack', M: 'mega', E: 'exit' };
const SOLID = new Uint8Array(16); [K.CON, K.CRACK, K.STEEL, K.GLASS, K.REBAR, K.REBAR2, K.FOUND, K.BLOCK, K.WALL, K.CRATE].forEach(k => { SOLID[k] = 1; });
const C = {
  GRAV: 0.34, GRAV_HOLD: 0.24, GRAV_CUT: 0.6, JUMP: 4.3, FALL: 5, WALK: 1.5, ACC: 0.3, AIR_ACC: 0.22,
  POUND_WIND: 6, POUND_V: 7, PW: 5, PH: 18, CLIMB: 1.2,
};
const mirror = s => s.split('').reverse().join('');

// build a building from a list of room names (stages.js); spawns are returned in reading order
function makeLevel(rooms, list) {
  const n = list.length, H = n * FR, g = new Uint8Array(W * H), floors = [], spawns = [];
  let exit = null;
  list.forEach((name, fi) => {
    const mir = name.endsWith('~'), rm = rooms[name.replace('~', '')];
    if (!rm) throw new Error('DEMO: no room ' + name);
    const rows = mir ? rm.rows.map(mirror) : rm.rows, slab = mir ? mirror(rm.slab) : rm.slab;
    floors.push({ name: rm.n, mir, theme: rm.theme, f: rm.f, y0: fi * FH });
    for (let r = 0; r < FR; r++) {
      const row = fi * FR + r;
      g[row * W] = K.WALL; g[row * W + W - 1] = K.WALL;
      for (let c = 0; c < 28; c++) {
        const ch = r < 7 ? rows[r][c] : slab[c], i = row * W + c + 1;
        if (r === 7) { g[i] = SLAB[ch] != null ? SLAB[ch] : K.CON; continue; }
        if (ch === '#') g[i] = K.BLOCK; else if (ch === '=') g[i] = K.ONE; else if (ch === '|') g[i] = K.LADDER;
        else if (ch === 'C') {   // a crate: 2×2 tiles standing on what is under its row (its own row and the one above)
          for (const [dr, dc] of [[0, 0], [0, 1], [-1, 0], [-1, 1]]) g[(row + dr) * W + c + 1 + dc] = K.CRATE;
          spawns.push({ type: 'crate', x: (c + 2) * TS, y: (row + 1) * TS, floor: fi, c: c + 1, r: row });
        } else if (MARK[ch]) {
          const sp = { type: MARK[ch], x: (c + 1) * TS + 4, y: (row + 1) * TS, floor: fi };
          if (ch === 'E') exit = sp; else spawns.push(sp);
        }
      }
    }
  });
  return { W, H, g, floors, spawns, exit, n, bottom: n * FH };
}
const tileAt = (L, c, r) => (c < 0 || c >= W) ? K.WALL : (r < 0 ? K.AIR : r >= L.H ? K.FOUND : L.g[r * W + c]);
const at = (L, x, y) => tileAt(L, Math.floor(x / TS), Math.floor(y / TS));
const solid = (L, x, y) => SOLID[at(L, x, y)] === 1;
const isSlabRow = r => r % FR === FR - 1;
const floorOf = y => Math.max(0, Math.floor(y / FH));
const breakable = (k, mega) => k === K.CON || k === K.CRACK || k === K.GLASS || k === K.REBAR || k === K.REBAR2 || (mega && k === K.STEEL);

function newPlayer(x, y) { return { x, y, vx: 0, vy: 0, face: 1, st: 'air', M: 0, wind: 0, hold: 0, ground: 0, coyote: 0, standK: 0, standR: -1, standC: -1, lad: 0 }; }

// what is under the feet (x±PW at y): the tile kind that holds you up, or -1
function under(L, P, y) {
  const r = Math.floor(y / TS), pw = P.w || C.PW;
  for (const dx of [-pw + 1, 0, pw - 1]) {
    const k = at(L, P.x + dx, y);
    // a ladder's top tile holds you like a one-way top (the boss pits' ladders up to the ledges)
    if (SOLID[k] || k === K.ONE || (k === K.LADDER && at(L, P.x + dx, y - TS) !== K.LADDER)) return { k: k === K.LADDER ? K.ONE : k, r, c: Math.floor((P.x + dx) / TS) };
  }
  return null;
}
// horizontal move with the walls (one-way tops don't block sideways)
function moveX(L, P, dx) {
  const step = Math.sign(dx); let left = Math.abs(dx);
  while (left > 0) {
    const d = Math.min(1, left) * step, nx = P.x + d, ex = nx + step * (P.w || C.PW), ph = P.h || C.PH;
    if (solid(L, ex, P.y - 1) || solid(L, ex, P.y - ph / 2) || solid(L, ex, P.y - ph + 1)) { P.vx = 0; return true; }
    P.x = nx; left -= 1;
  }
  return false;
}
// vertical move; returns { land, head, slab } — land: the tile it came to rest on (it may be one the game breaks)
function moveY(L, P, dy, dropThrough) {
  const step = Math.sign(dy); let left = Math.abs(dy), res = null;
  while (left > 0) {
    const d = Math.min(1, left) * step, ny = P.y + d;
    if (step > 0) {
      // feet cross a tile top: solids always, one-way tops only from above
      const top = Math.floor(ny / TS) * TS;
      if (ny > top - 0.001 && P.y <= top + 0.001) {
        const u = under(L, P, top + 1);
        if (u && !(u.k === K.ONE && dropThrough)) { P.y = top; P.vy = 0; return { land: u }; }
      }
    } else {
      const hy = ny - (P.h || C.PH), pw = P.w || C.PW;
      if (solid(L, P.x - pw + 1, hy) || solid(L, P.x + pw - 1, hy)) { P.vy = 0; return { head: true }; }
    }
    P.y = ny; left -= 1;
  }
  return res;
}

window.WreckPhys = { W, FR, TS, FH, K, C, SLAB, MARK, SOLID, makeLevel, tileAt, at, solid, isSlabRow, floorOf, breakable, newPlayer, under, moveX, moveY };
})();

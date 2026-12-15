/* PUFFER RISE — sprites (palette characters from BB.PAL, '.' clear, outlines in '1'). claude/bitbox-puffer-spec.md §5.
   POPO the pufferfish faces right (the game flips her). Her four sizes (0 = squeezed flat … 3 = puffed with spikes) are
   drawn here by rule from one recipe — the same light from the upper left, the cream belly, the brown spots, the blush —
   so every size reads as the same fish. The little sea folk are drawn by hand; LANTERN JAW (the boss) is built by rule
   too (its body, jaw and teeth), and its lure is drawn in game.js. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = Array.isArray(rows) ? rows : rows.trim().split(/\s+/); };
// a W×H grid of palette characters, written to and turned into rows
function grid(w, h) {
  const a = Array.from({ length: h }, () => Array(w).fill('.'));
  return {
    w, h, a,
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) a[y][x] = c; },
    get(x, y) { return x >= 0 && y >= 0 && x < w && y < h ? a[y][x] : '.'; },
    rows() { return a.map(r => r.join('')); },
    // an outline in c around every coloured dot (4-neighbour), drawn on the clear dots only
    outline(c) {
      const add = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const q = this.get(x + dx, y + dy); return q !== '.' && q !== c; })) add.push([x, y]);
      for (const [x, y] of add) a[y][x] = c;
    },
  };
}

/* ---------------- POPO ---------------- */
// body radius by size; spikes from size 2. Frame f: the tail fin up (0) or down (1). eye: 'o' open, 'c' closed, 'x' ouch
const PR = [5, 7, 9, 11], SPK = [0, 0, 2, 3];
function popo(L, f, eye) {
  const R = PR[L], sp = SPK[L], m = sp + 2, tail = 5;
  const W = tail + R * 2 + 1 + m + 1, H = R * 2 + 1 + m * 2;
  const cx = tail + R, cy = m + R, G = grid(W, H);
  // spikes first (the body covers their roots)
  if (sp) {
    const n = L === 3 ? 16 : 12;
    for (let k = 0; k < n; k++) {
      const an = (k + 0.5) / n * Math.PI * 2, dx = Math.cos(an), dy = Math.sin(an);
      if (dx < -0.8) continue;   // none over the tail
      for (let s = R - 1; s <= R + sp; s++) G.set(cx + dx * s, cy + dy * s, s >= R + sp - 0 ? '1' : s > R ? 'E' : 'D');
    }
  }
  // the tail fin on the back (left)
  const ty = f ? 1 : -1;
  for (let i = 0; i < tail; i++) for (let j = -i; j <= i; j++) G.set(tail - 1 - i + 1, cy + j + Math.round(ty * (tail - i) * 0.35), i >= tail - 1 || Math.abs(j) === i ? '1' : (j * ty > 0 ? 'n' : 'm'));
  // the body
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.sqrt(x * x + y * y); if (d > R + 0.35) continue;
    const lit = (-x * 0.6 - y * 0.8) / R;
    let c = 'm';
    if (y > R * 0.18 && x > -R * 0.75) c = y > R * 0.75 || (x > R * 0.7) ? 'E' : 'D';   // the belly
    else if (lit > 0.55) c = 'l';
    else if (lit < -0.35) c = 'n';
    if (d > R - 0.7) c = '1';
    G.set(cx + x, cy + y, c);
  }
  // spots on the back
  const spots = L === 0 ? [[-2, -3]] : [[-3, -4], [1, -5], [-5, -1], [4, -3], [-1, -2]].filter(([x, y]) => x * x + y * y < (R - 1.5) ** 2);
  for (const [x, y] of spots) { const s = R / 7; G.set(cx + Math.round(x * s), cy + Math.round(y * s), 'd'); if (L >= 2) G.set(cx + Math.round(x * s) + 1, cy + Math.round(y * s), 'd'); }
  // the side fin (a little flap behind the eye)
  const fx = cx - Math.round(R * 0.15), fy = cy + Math.round(R * 0.15) + (f ? 1 : 0);
  G.set(fx, fy, 'n'); G.set(fx - 1, fy, 'n'); G.set(fx - 1, fy + 1, 'o'); if (L >= 1) { G.set(fx - 2, fy + 1, 'n'); G.set(fx + 1, fy, 'o'); }
  // the eye, a blush, the mouth
  const ex = cx + Math.round(R * 0.42), ey = cy - Math.round(R * 0.25);
  if (eye === 'c') { G.set(ex - 1, ey + 1, '1'); G.set(ex, ey + 1, '1'); G.set(ex + 1, ey, '1'); }
  else if (eye === 'x') { G.set(ex - 1, ey - 1, '1'); G.set(ex + 1, ey + 1, '1'); G.set(ex, ey, '1'); G.set(ex + 1, ey - 1, '1'); G.set(ex - 1, ey + 1, '1'); }
  else if (L === 0) { G.set(ex, ey, '0'); G.set(ex, ey - 1, '0'); G.set(ex + 1, ey - 1, '7'); }
  else { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, -1], [1, -1]]) G.set(ex + a, ey + b, '0'); G.set(ex + 1, ey - 1, '7'); if (L >= 2) { G.set(ex + 2, ey, '0'); G.set(ex + 2, ey + 1, '0'); G.set(ex + 2, ey - 1, '7'); } }
  G.set(ex - 1, ey + 3, 's'); if (L >= 1) G.set(ex, ey + 3, 's');
  const mx = cx + R - 1, my = cy + Math.round(R * 0.2);
  G.set(mx, my, eye === 'x' ? '1' : 'o'); if (L >= 2) G.set(mx - 1, my, 'o');
  return G.rows();
}
for (let L = 0; L < 4; L++) { put('pp' + L + 'a', popo(L, 0, 'o')); put('pp' + L + 'b', popo(L, 1, 'o')); put('pp' + L + 'c', popo(L, 0, 'c')); put('pp' + L + 'x', popo(L, 1, 'x')); }

/* ---------------- the sea folk ---------------- */
// PURUN the jellyfish (13×17): the dome breathes (a: wide, b: tall), the tentacles sway
function jelly(f) {
  const G = grid(13, 17), wide = f === 0;
  const rx = wide ? 6 : 5, ry = wide ? 5 : 6, cx = 6, cy = wide ? 6 : 6;
  for (let y = -ry; y <= 0; y++) for (let x = -rx; x <= rx; x++) {
    const d = (x * x) / (rx * rx) + (y * y) / (ry * ry); if (d > 1.05) continue;
    let c = 's'; if (d > 0.7) c = 't'; if (x < -1 && y < -ry * 0.4 && d < 0.6) c = 'D'; if (d > 0.92) c = 'u';
    G.set(cx + x, cy + y, c);
  }
  for (let x = -rx; x <= rx; x++) G.set(cx + x, cy + 1, (x & 1) ? 'u' : 't');
  G.set(cx + 2, cy - 2, '1'); G.set(cx - 1, cy - 2, '1');   // two dot eyes
  const sway = f ? 1 : -1;
  [-4, -1, 2, 5].forEach((x0, i) => { for (let y = 2; y < 10; y++) { const xx = x0 + Math.round(Math.sin((y + i) * 0.9) * 0.8) + (y > 6 ? sway : 0); G.set(cx + xx, cy + y, y > 7 ? 'w' : (y & 1 ? 'u' : 't')); } });
  return G.rows();
}
put('jel0', jelly(0)); put('jel1', jelly(1));
// FRY: little lantern fish (9×6) that school across the trench
put('fry0', `
...11....
.11yy11.1
1yxyy0y11
1yyyyyyy1
.11yy11.1
...11....`);
put('fry1', `
...11....
.11yy11..
1yxyy0y11
1yyyyyy11
.11yy11.1
...11...1`);
// GRUMBLE the moray (head 16×11, open and shut); the body is a chain of discs drawn in game.js
put('eelH0', `
....111111......
...1CCCCCC111...
..1CBCCCCCCCC1..
.1CC70CCCCCCCC1.
.1CC00CCCCCCCCC1
1CCCCCCCCCCCCCC1
1CCiiiiiiiiiii1.
1CCCCCCCCCCCC1..
.1CCCCCCCCCC1...
..1111111111....
................`);
put('eelH1', `
....111111......
...1CCCCCC111...
..1CBCCCCCCCC1..
.1CC70CCCCCCCC1.
.1CC00CCCCC1111.
1CCCCCC1117D7D..
1CCCCC1rrrr.....
1CCCCCC1117D7D..
.1CCCCCCCC1111..
..1CCCCCC11.....
...111111.......`);
// sea urchins (8×8), the spines twitch
put('urc0', `
1..1.1.1
.1.v1v1.
..vHHHv1
1vHwHHHv
.vHHHHv.
1vHHHHv1
.1vvvv1.
1.1..1.1`);
put('urc1', `
.1.1..1.
1.1v1v.1
.1vHHHv.
.vHwHHHv
1vHHHHv1
.vHHHHv.
1.vvvv1.
.1..1..1`);
// a pearl (5×5) and a bubble of air (9×9)
put('pearl', `
.EDD.
ED77D
DD7DD
EDDDE
.EEE.`);
put('bub', `
..xxxxx..
.x77...x.
x77.....x
x7......x
x.......x
x.......x
x......7x
.x....7x.
..xxxxx..`);
put('bubS', `
.xxx.
x7..x
x...x
x..7x
.xxx.`);
// the seahorse who keeps the score (11×18) and the fishing hook (9×14)
put('horse', `
...1111....
..1nmmm1...
.1nm0mmm1..
.1nmmmmmm11
..1nmmm1mm1
...1nmm1111
....1nmm1..
...1nmmm1..
..1nmmmm1..
..1nmlmm1..
..1nmlmm1..
...1nmmm1..
....1nmm1..
.....1nm1..
...1.1nm1..
...1n1nm1..
....1nn1...
.....11....`);
put('hook', `
....1....
....8....
....8....
....8....
....8....
....8....
....8....
.1..8....
.8..8....
.81.8....
.88.8....
..888....
...8.....
.........`);
put('worm', `
.pp.
pttp
.pt.
.tp.
.pt.
..t.`);
// a clam (the start of a stage: Popo wakes in it), shut and open (24×12)
function clam(open) {
  const G = grid(24, 14), cx = 12, base = 12;
  for (let x = -11; x <= 11; x++) {
    const hh = Math.round(Math.sqrt(Math.max(0, 1 - (x * x) / 132)) * 5);
    for (let y = 0; y <= hh; y++) G.set(cx + x, base - y, y === hh ? '1' : ((x + 20) % 4 === 0 ? 'F' : y > hh - 2 ? 'E' : 'D'));
    if (!open) for (let y = 0; y <= hh; y++) G.set(cx + x, base - 6 - y + 1 + hh - hh, y === hh ? '1' : ((x + 20) % 4 === 0 ? 'F' : 'E'));
  }
  if (open) for (let x = -11; x <= 11; x += 1) { const k = (x + 11) / 22; G.set(cx + x, 2 + Math.round(k * 2), '1'); G.set(cx + x, 3 + Math.round(k * 2), (x + 20) % 4 === 0 ? 'F' : 'E'); }
  G.set(cx + 1, base - 5, 'D'); G.set(cx, base - 4, '7');
  G.outline('1');
  return G.rows();
}
put('clam0', clam(false)); put('clam1', clam(true));

/* ---------------- LANTERN JAW (the boss, 64×44, facing right) ---------------- */
// open: the jaw drops and shows the gullet and the teeth. The belly (lower middle) is the soft spot Popo butts from below
function angler(open, hurt) {
  const G = grid(64, 46), cx = 30, cy = 21;
  const body = hurt ? ['5', '4', '6'] : ['H', 'v', 'w'];
  for (let y = -17; y <= 17; y++) for (let x = -26; x <= 26; x++) {
    const d = (x * x) / 676 + (y * y) / 289; if (d > 1) continue;
    const lit = (-x * 0.4 - y * 0.9) / 20;
    let c = body[0]; if (lit > 0.45) c = body[2]; else if (lit > 0.05) c = body[1];
    if (y > 6 && x > -16 && x < 12) c = hurt ? '7' : 'u';            // the belly
    if (y > 11 && x > -12 && x < 8) c = hurt ? '7' : 't';
    G.set(cx + x, cy + y, c);
  }
  // fins on top and the tail
  for (let i = 0; i < 8; i++) for (let j = 0; j <= 7 - i; j++) G.set(cx - 22 - i, cy - j + Math.round(i / 2) + (i & 1), 'v');
  for (let i = 0; i < 8; i++) for (let j = 0; j <= 7 - i; j++) G.set(cx - 22 - i, cy + j - Math.round(i / 2), 'H');
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4 - (i >> 2); j++) G.set(cx - 8 + i, cy - 17 - j + (i >> 2), i & 1 ? 'v' : 'w');
  // the jaw: a big underbite, dropped when open
  const drop = open ? 9 : 0;
  for (let y = 0; y <= 8 + drop; y++) for (let x = 10; x <= 33 - (y > 6 + drop ? (y - 6 - drop) * 2 : 0); x++) {
    const top = y < 2 + (open ? 0 : 0);
    if (open && y > 1 && y < 6 + drop && x > 12 && x < 31) { G.set(cx + x - 6, cy + 2 + y, y < 4 ? 'r' : y > drop + 3 ? 'q' : '0'); continue; }
    G.set(cx + x - 6, cy + 2 + y, top ? body[2] : body[0]);
  }
  // teeth on the jaw's rim (upper and lower)
  for (let x = 6; x <= 26; x += 3) { G.set(cx + x, cy + 3, '7'); G.set(cx + x, cy + 4, 'D'); G.set(cx + x + 1, cy + 4 + drop, '7'); G.set(cx + x + 1, cy + 3 + drop, 'D'); }
  // the eye: small, mean, yellow
  for (const [a, b] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, -1]]) G.set(cx + 12 + a, cy - 7 + b, 'm');
  G.set(cx + 13, cy - 7, '0'); G.set(cx + 13, cy - 6, '0'); G.set(cx + 11, cy - 9, '1'); G.set(cx + 12, cy - 9, '1'); G.set(cx + 13, cy - 8, '1'); G.set(cx + 14, cy - 8, '1');
  // freckles of glow on the flank
  for (const [a, b] of [[-14, -6], [-8, -10], [-18, 2], [-3, -4], [4, -11]]) G.set(cx + a, cy + b, hurt ? '7' : 'x');
  G.outline('1');
  return G.rows();
}
put('ang0', angler(false, false)); put('ang1', angler(true, false)); put('angH', angler(false, true)); put('angH1', angler(true, true));

// the life icon (Popo small) and a heart of air (7×6)
put('life', popo(1, 0, 'o'));
put('air', `
.xx.xx.
x77xxxx
x7xxxxx
xxxxxxx
.xxxxx.
..xxx..`);
put('air0', `
.22.22.
2..2..2
2.....2
2.....2
.2...2.
..222..`);

// the rest icon: a tiny Popo (9×7)
put('mini', `
..1111...
.1lmmm1.1
1lm0mmm11
1mmmmmmm1
1DDDDm1.1
.1DDD1...
..111....`);

BB.defSprites(S);
window.PufferSpr = { PR, SPK };
})();

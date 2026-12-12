/* CONVOY KING — sprites (top-down, facing up the screen: the front is the first row). Palette characters from BB.PAL,
   '.' = clear. claude/bitbox-convoy-spec.md. The bosses and the road are painted in game.js. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };
const swap = (rows, map) => rows.map(r => r.replace(/./g, c => map[c] || c));

/* ---------------- THE THUNDER MULE: Buck's tractor (18×32). Red cab and long hood, chrome grille and stacks, twin drive axles.
   The kingpin plate (the hitch) sits in the middle of the frame at the back. */
put('rig', `
....1111111111....
...188877788881...
...1l7188881l71...
..11888888888811..
.0011qqq88qqq1100.
.00q1qpq88qpq1q00.
.00q1qpq88qpq1q00.
.0011qpqqqqpq1100.
...11qpqqqqpq11...
...1qqpqqqqpqq1...
..11qqqqqqqqqq11..
..1zxxxxxxxxxxz1..
.81zx7AAAAAAAxz18.
.81zAAAAAAAAAAz18.
..11qqqqqqqqqq11..
...1qp777qqqqq1...
...1qpqqqqqqqq1...
...1qpqqqqqqqq1...
..81rrrrrrrrrr18..
..871111111111788.
..87199999999178..
.1119999999999111.
.0019991111999100.
.0019911881199100.
.0019918778199100.
.0019911881199100.
.0019991111999100.
.0019999999999100.
.0011999999991100.
.0011.1111111.1100
....1........1....
..................`.replace(/ /g, ''));

/* ---------------- trailers (18×36), the kingpin at row 3. Three cargoes: WATER (a tanker), MAGNET (a flatbed under an
   electromagnet), TNT (crates of blasting powder and barrels) */
const TRAILER = (body) => body;
put('tr_water', TRAILER(`
.......1111.......
.....11yyyy11.....
....1yxxxxxyy1....
...1yx777xxyyz1...
...1yx7xxxxyyz1...
...1yxxxxxxyyz1...
..19111111111191..
..1yxxxxxxxxyyz1..
..1yx7xxxxxxyyz1..
..1yxxxxxxxxyyz1..
..1yxxxx88xxyyz1..
..1yxxxx88xxyyz1..
..1yxxxxxxxxyyz1..
..19111111111191..
..1yxxxxxxxxyyz1..
..1yx7xxxxxxyyz1..
..1yxxxxxxxxyyz1..
..1yxxxx88xxyyz1..
..1yxxxx88xxyyz1..
..1yxxxxxxxxyyz1..
..19111111111191..
..1yxxxxxxxxyyz1..
..1yx7xxxxxxyyz1..
..1yxxxxxxxxyyz1..
..1yxxxxxxxxyyz1..
...1yxxxxxxyyz1...
...1zyyyyyyyzz1...
....1AAAAAAAA1....
..11999999999911..
.0019911111199100.
.0019999999999100.
.0019911111199100.
.0019999999999100.
.0011999999991100.
..11.11111111.11..
..................`));
put('tr_magnet', TRAILER(`
..11111111111111..
..1mmmmmmmmmmmm1..
..1m0m0m0m0m0m01..
..1mn99999999nm1..
..1mn1......1nm1..
..1mn1.1111.1nm1..
..1mn1199991nnm1..
..1mn1988889nnm1..
..1mn98999989nm1..
..1mn98911989nm1..
..1mn98911989nm1..
..1mn98999989nm1..
..1mn1988889nnm1..
..1mn1199991nnm1..
..1mn1.1q11.1nm1..
..1mn1.1q1..1nm1..
..1mn1..1q1.1nm1..
..1mn11111111nm1..
..1mnFFFFFFFFnm1..
..1mnEEEEEEEEnm1..
..1mnFFFFFFFFnm1..
..1mnEEEEEEEEnm1..
..1mnFFFFFFFFnm1..
..1mnEEEEEEEEnm1..
..1mnFFFFFFFFnm1..
..1mnEEEEEEEEnm1..
..1m0m0m0m0m0m01..
..1mmmmmmmmmmmm1..
..11999999999911..
.0019911111199100.
.0019999999999100.
.0019911111199100.
.0019999999999100.
.0011999999991100.
..11.11111111.11..
..................`));
put('tr_tnt', TRAILER(`
..11111111111111..
..1ddddddddddddd1.
..1dc1111111111d1.
..1dc1qqqqpqqq1d1.
..1dc1q7qq7qqq1d1.
..1dc1qq77qqqq1d1.
..1dc1q7qq7qqr1d1.
..1dc1qqqqqqrr1d1.
..1dc1111111111d1.
..1dc1oo11oo11dd1.
..1dc1on11on11dd1.
..1dc1oo11oo11dd1.
..1dc1111111111d1.
..1dc1qqqqpqqq1d1.
..1dc1q7qq7qqq1d1.
..1dc1qq77qqqq1d1.
..1dc1q7qq7qqr1d1.
..1dc1qqqqqqrr1d1.
..1dc1111111111d1.
..1dc1oo11oo11dd1.
..1dc1on11on11dd1.
..1dc1oo11oo11dd1.
..1dc1111111111d1.
..1dc1qqqqpqqq1d1.
..1dc1q7qq7qqq1d1.
..1dc1qq77qqqq1d1.
..1dc1qqqqqqrr1d1.
..1dc1111111111d1.
..1ddddddddddddd1.
..11999999999911..
.0019911111199100.
.0019999999999100.
.0019911111199100.
.0019999999999100.
.0011999999991100.
..11.11111111.11..`));

/* ---------------- the HYENAS (the biker gang). Bikes are 10×18: front wheel at the top, the rider's helmet in the middle.
   SPIKE swings a chain, TORCH throws firebombs, the SIDECAR carries a gunner */
const BIKE = `
....11....
...1001...
...1001...
..118811..
.18.88.81.
.1.1II1.1.
...1HH1...
..1IHHI1..
..1IHHI1..
..1I@@I1..
...1@@1...
...1II1...
...1991...
...1001...
...1001...
...1001...
....11....
..........`;
put('spike0', BIKE.replace(/@/g, 'p').replace(/H/g, 'I'));
put('torch0', BIKE.replace(/@/g, 'n').replace(/H/g, 'o'));
S.spike1 = S.spike0.map((r, y) => (y === 4 ? '.8..88..8.' : r));
S.torch1 = S.torch0.map((r, y) => (y === 4 ? '.8..88..8.' : r));
// a chain swung over the head (spike's wind-up) and a lit bottle (torch's)
put('chain', `
..8.8.8..
.8.....8.
8.......8
.8.....8.
..8.8.8..`);
put('bottle', `
.l.
.n.
1E1
1x1
1x1
.1.`);
put('sidecar', `
....11..........
...1001.........
...1001..11111..
..118811188881..
.18.88.8188881..
.1.1II1.11ww11..
...1vv1.1wvvw1..
..1IvvI11wwww1..
..1IvvI118811...
..1Iu@I1.188....
...1u@1...88....
...1II1.11111...
...1991.18881...
...1001.10001...
...1001..111....
...1001.........
....11..........
................`.replace(/@/g, 'w'));
// HOTROD: a spiked-grille rammer (16×24), green flames on black
put('rod', `
...0.0.0.0.0....
..188888888881..
.1999999999991..
1001hhhhhhhh1001
10019hhhhhh91001
10019h1hh1h91001
.1199h1hh1h9911.
..19999hh99991..
..1h99999999h1..
..1hhzzzzzzhh1..
..1hzxxxxxxzh1..
..1hzAAAAAAzh1..
..1h11111111h1..
..1hh000000hh1..
..1h00000000h1..
..1hhh0000hhh1..
..1hhhhhhhhhh1..
.11hiiiiiiiih11.
1001hhhhhhhh1001
10019hhhhhh91001
10011iiiiii11001
.11.1q1..1q1.11.
....1p1..1p1....
.....1....1.....`);
// BUGGY: a dune buggy with a harpoon gun on a roll bar (16×22)
put('buggy', `
................
.1111......1111.
.1001.1111.1001.
.1001188881001..
.10011n88n11001.
..11.1nnnn1.11..
.....1nnnn1.....
....18877881....
...1n188881n1...
...1n1IbbI1n1...
...1n1IIII1n1...
...1n888888n1...
...1nnnnnnnn1...
..11n1nnnn1n11..
.1111nnnnnn1111.
.1001.1111.1001.
.1001......1001.
.1001......1001.
.1111......1111.
................
................
................`);
// BULWARK: the gang's armoured van (20×32), riveted plates and a ram
put('van', `
....000000000000....
...18888888888881...
...19999999999991...
..1199999999999911..
1001F9F9F99F9F9F1001
10019999999999991001
10018888888888881001
.111911111111119111.
..1999999999999991..
..19zxxxxxxxxxxz91..
..19zAAAAAAAAAAz91..
..1999999999999991..
..19F9999999999F91..
..1999999999999991..
..19F9999999999F91..
..1999999999999991..
..19F9999999999F91..
..1999999999999991..
..19F9999999999F91..
..1999999999999991..
..19F9999999999F91..
..1999999999999991..
..19F9999999999F91..
.119999999999999911.
10019999999999991001
10019999999999991001
10019999999999991001
.111999999999999111.
..1888888888888881..
..1q999999999999q1..
...11111111111111...
....................`);

/* ---------------- things on the road ---------------- */
put('fuel', `
..111111..
.1qqqqq01.
1qp7qqq0q1
1q7qqqqqq1
1qq1111qq1
1qq1mm1qq1
1qq1mm1qq1
1qq1111qq1
1qqqqqqqq1
.11111111.`);
put('wrench', `
.11....11.
1881..1881
1881..1881
.1881188..
..188881..
...1881...
...1881...
...1881...
...1771...
....11....`);
put('star', `
....11....
...1ml1...
...1ml1...
11111ll1111
1mmmmllmmm1
.1mmmmmmm1.
..1mmmmm1..
.1mm1.1mm1.
.1m1...1m1.
..1.....1..`.split('\n').map(r => r.slice(0, 10)).join('\n'));
put('cone', `
...11...
..1oo1..
..1771..
.1oooo1.
.177771.
1oooooo1
11111111`);
put('block', `
11111111111111111111
1q7q7q7q7q7q7q7q7q71
17q7q7q7q7q7q7q7q7q1
1q7q7q7q7q7q7q7q7q71
11111111111111111111
.191............191.
.191............191.
.111............111.`);
put('tumble', `
..1F.F1..
.F.1F.1F.
1.F.11.F1
.1F1..1F.
F.1.F1F.1
.F1F.1.F.
1.F.1F.F1
.1F.F.1F.
..1F.F1..`);
put('rock', `
...1111...
..1FEE81..
.1FEEEE81.
1FEE8EEE91
1FEEEEE891
19EE8EE991
.19EEE991.
..199991..
...1111...`);
put('life', `
.111111.
.1qqqq1.
.1zxxz1.
.1qqqq1.
.10qq01.
.1q99q1.
.109901.
..1111..`);

// the bosses' recoloured copies (a tint map in a cache key would collide): the VIPERS' two rods, KING JACKAL's black rig
S.rodV = swap(S.rod, { h: 'w', i: 'v' });
S.rigX = swap(S.rig, { q: 'v', p: 'w', r: 'H', '8': '9', '7': '8', z: 'r', x: 'q', A: 'r', m: 'p', l: 'n' });
S.trX = swap(S.tr_tnt, { q: '1', p: '9', r: '0', d: 'v', c: 'H', o: '8', n: '9', '7': 'p' });
// sanity: every row of a sprite the same width
for (const k in S) { const w = S[k][0].length; S[k].forEach((r, i) => { if (r.length !== w) throw new Error('convoy sprite ' + k + ' row ' + i + ': ' + r.length + ' != ' + w); }); }
if (window.BB) BB.defSprites(S);
window.ConvoySprites = S;
})();

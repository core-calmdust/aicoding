/* IRON ZEPPELIN — sprites. Palette characters from BB.PAL ('.' = clear). claude/bitbox-zeppelin-spec.md.
   Enemy planes face left (they come in from the right); the game flips them when they fly the other way.
   The big things (the ALBATROSS, the airships, the bosses, the skies) are drawn in game.js / scenery.js. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- GNAT: a little biplane of the Black Squall (19×11). Red fuselage, dark wings, goggled pilot ---------------- */
const GNAT = `
.....1111111111....
....1rrqqqqqqqr1...
.@..111111111111...
.@1...1..1b11......
@1811qqqqp7b1111...
@18pqppppppppppq11.
@1811qqqqqqqqqqqq1q
.@1..111111111111q1
.@..1rrqqqqqqqqr1..
.....1111111111....
.......1....1......`;
put('gnat0', GNAT.replace(/@/g, '8'));
// prop blur frame 1: the blade across the hub instead of the disc's edge
S.gnat1 = S.gnat0.map((r, y) => (y >= 2 && y <= 8 ? (y === 5 ? '9' + r.slice(1) : '.' + r.slice(1)) : r));

/* ---------------- HORNET: a gull-winged dive bomber (22×12). Olive and black, yellow cowl, bomb under the belly ---------------- */
put('hornet', `
........11............
.......1ii1...........
......1iiii1..........
.8...1ii77ii1111......
.81111iijj1iiiiii111..
8m1mmiiiiiiiiiiiiiij11
8m1mmjjjjjjjjjjjjjjjj1
.81111jjjjj1111111ii1.
.8...111ii111.....11..
.......1ii1...........
.......1991...........
........11............`);

/* ---------------- WHIRLIGIG: an autogyro gunship (20×15). The rotor is drawn by the game ---------------- */
put('gyro', `
.........11.........
.........19.........
.........19.........
......11111111......
.....1E7EEEEEE1.....
....1E77E1111EE1....
...1EEEEE1xx1EEE1...
..1qqEEEE1111EEEE1..
.1qqqqEEEEEEEEEEE111
19qqqqqqqqEEEEEEE1E1
1999999999999999911.
.11111111111111111..
....1.......1.......
...181.....181......
....1.......1.......`);

/* ---------------- KITE MINE: a barrage balloon (18×12) with a mine on its cable (9×9) ---------------- */
put('kite', `
.....11111111.....
...118888888811...
..1866666688888111
.18677776888888991
1867788888888899E1
1867888888888899E1
18888888888899999.
.18888888889999911
..1199999999991E91
....111111111....1
.........1........
.........1........`);
put('mine', `
....1....
..1.1.1..
...191...
.1199991.
11999qq11
.1199991.
...191...
..1.1.1..
....1....`);

/* ---------------- ROCKETEER: a trooper with a rocket pack (14×14) ---------------- */
put('rocket', `
.....1111.....
....1bbbb1....
...1b0xx0b1...
...1bbbbbb1...
..119999991...
.1n1999999911.
1nn1qq99999qq1
.1n1qqq99qqq1.
..1199999991..
...1999.9991..
...1991.1991..
...111...111..
...lml........
....l.........`);

/* ---------------- a stranded airman under his parachute (15×20) and the crewman on board (5×7) ---------------- */
put('chute', `
.....11111.....
...117777711...
..17777E77771..
.1777E777E7771.
1E7E77E7E77E7E1
1111111111111.1
.1...1...1...1.
..1...1.1...1..
...1...1...1...
....1..1..1....
.....1.1.1.....
......111......
......1b1......
.....11A11.....
.....1AAA1.....
......1A1......
......1F1......
.....11.11.....
...............
...............`);
put('crew', `
.1b1.
.1b1.
1AAA1
.1A1.
.1F1.
11.11
.....`);
put('crewW', `
.1b1.
.1b1.
1AAA1
1.A.1
.1F1.
.1.1.
1...1`);

/* ---------------- items: P (gun power) and R (repair) in crates on little parachutes (12×16) ---------------- */
const CRATE = `
...111111...
.1177777711.
1777777777E1
111111111111
.1...1.1...1
..1..1.1..1.
...1.1.1.1..
....11111...
..11111111..
.1@@@@@@@@1.
.1@###@@@@1.
.1@#@@#@@@1.
.1@###@@@@1.
.1@#@@@@@@1.
.1@@@@@@@@1.
..11111111..`;
put('itemP', CRATE.replace(/@/g, 'q').replace(/#/g, '7'));
put('itemR', CRATE.replace('.1@#@@@@@@1.', '.1@#@#@@@@1.').replace(/@/g, 'h').replace(/#/g, '7'));   // P with a leg: R

/* ---------------- shots ---------------- */
put('shell', `
.ml.
m77l
.ml.`);
put('ebul', `
.pp.
p77p
p77p
.pp.`);
put('ebulB', `
.xx.
x77x
x77x
.xx.`);
put('shard', `
.n.
n7n
.n.`);
put('bomb', `
.1.
191
191
181
191
.1.`);
put('flak', `
.111.
1o7o1
1omo1
1ooo1
.111.`);

/* ---------------- the HUD's life icon: a tiny ALBATROSS (14×7) ---------------- */
put('life', `
....111111....
..11EEEEE711..
11FEEEEEEEE7E1
1FFFFFFFFFFFE1
.1eeeeeeeeee1.
...11111111...
.....1mm1.....`);

if (window.BB) BB.defSprites(S);
window.ZepSprites = S;
})();

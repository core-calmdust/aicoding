/* IRON ZEPPELIN — sprites. Palette characters from BB.PAL ('.' = clear). claude/bitbox-zeppelin-spec.md.
   Enemy planes face left (they come in from the right); the game flips them when they fly the other way.
   The big things (the ALBATROSS, the airships, the bosses, the skies) are drawn in game.js / scenery.js. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- GNAT: a little biplane of the Black Squall (24×14). Red fuselage, dark wings, goggled pilot ----------------
   (こあ2 2026-12-15「敵機もディティールが甘い」, drawn bigger: lit leading edges and shadowed trailing edges on both wings, the
   struts, a ringed cowl with exhaust stubs, a white roundel on the flank, the goggled pilot, a red tail fin, the wheels) */
put('gnat0', `
......11111111111111....
.....1ppppppqqqqqqqqr1..
.....1rrrrrrrrrrrrrrr1..
......1..1dd1..1.....11.
8.1..1111d7x1111....1q1.
81811988qqpppppppqqqq1q1
8189198qq777qqqqqqqqqrr1
8189198qq7q7qqqqqqrrrr1.
81811988r777rrrrrrrr11..
8.1...11111111111111....
.....1ppppppqqqqqqqr1...
.....1rrrrrrrrrrrrrr1...
......11111111111111....
.......1d1.....1d1......`);
// prop blur frame 1: the blade across the hub instead of the disc's edge
put('gnat1', `
......11111111111111....
.....1ppppppqqqqqqqqr1..
.....1rrrrrrrrrrrrrrr1..
......1..1dd1..1.....11.
..1..1111d7x1111....1q1.
.1811988qqpppppppqqqq1q1
9189198qq777qqqqqqqqqrr1
9189198qq7q7qqqqqqrrrr1.
.1811988r777rrrrrrrr11..
..1...11111111111111....
.....1ppppppqqqqqqqr1...
.....1rrrrrrrrrrrrrr1...
......11111111111111....
.......1d1.....1d1......`);

/* ---------------- HORNET: a gull-winged dive bomber (26×14). Olive and black, yellow cowl, bomb under the belly ----------------
   (the glazed canopy with its frame and glint, the gull wing lit along its fold, a yellow-striped tail fin, a yellow cowl
   ring with its exhaust, a finned bomb on its rack) */
put('hornet', `
..........11..............
.........1gi1.............
........1ix7i1........11..
.......1ixx77i1......1il1.
.8....1iyxx7yi11111..1il1.
.81111iiijj1giiiiiggg1ii1.
8m1mmlgggiiiiiiiijjjjiil11
8m1mmlggiiiiiiiiiijjjjjjj1
8m1mmiiijjjj1jjjjjjjjjiii1
.81111jjjjjj1111111111ii1.
.8...111iij111.......11...
........1ii1..............
........19891.............
.........111..............`);

/* ---------------- WHIRLIGIG: an autogyro gunship (22×16). The rotor is drawn by the game ----------------
   (a riveted cream hull with its shadowed belly, a glazed cabin with a glint, the red nose, the engine cowl and its
   exhaust at the back, skids on struts) */
put('gyro', `
.........111..........
..........19..........
.........1991.........
......1111111111......
.....1D77DDDDDDD11....
....1D77D11111DDE81...
...1DDDD1xxy71DE898...
..1qqDDD1yyyy1E89E91..
.1qpqqDDD1111EEE9E9111
19qqqqqEEEEEEEEF9F91E1
1999qq9FFFFFFFFFF991E1
19919999999999999911..
.1111111111111111111..
....91........91......
....181......181......
...11111....11111.....`);

/* ---------------- KITE MINE: a barrage balloon (22×14) with a mine on its cable (9×9) ----------------
   (the gores of the envelope picked out in seams, the sun on its shoulder, the tail fins, the rigging lines under it;
   the mine's horns and the red arming light) */
put('kite', `
.....1111111111.......
...11777766888811.....
..1777666888898881.11.
.17766688888898888191.
177666888888898888E91.
176668888888898889E91.
17668888888889888911E1
16688888888889889911E1
1888888888889899991E91
.18888888888989999119.
..199999999999999911..
...11111111111111111..
.......1..1..1........
..........111.........`);
put('mine', `
....1....
..1.8.1..
...181...
.1189991.
18999q911
.1199991.
...191...
..1.1.1..
....1....`);

/* ---------------- ROCKETEER: a trooper with a rocket pack (16×16) ----------------
   (a leather flying helmet with a glinting visor, the riveted pack with its fuel bands, a belt with a brass buckle, boots) */
put('rocket', `
......1111......
.....1dddd1.....
....1ddddddd1...
....1d7xxx71d...
....1dbbbbbd1...
...11q99999911..
..1n1qqq9999q1..
.1nl19q99mm9q91.
.1nn1q999mm9qq1.
.1nl1q9999999q1.
..1n11999999911.
....1999F19991..
....1991..1991..
....1FF1..1FF1..
....lml.........
.....l..........`);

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

/* ---------------- items: P (gun power) and R (repair) in crates on little parachutes (16×21) ----------------
   (こあ 2026-12-12「PとEアイテムのデザインを改善」: the old 4×5 R read as an E) — a striped canopy in the crate's colour, shroud
   lines, a brass-banded crate with corner rivets, and a bold 6×7 letter: P gold on crimson (a shell beside it), R white on green
   (a wrench beside it), so they part at a glance by colour, letter and badge */
const GLYPH = {
  P: ['#####.', '##..##', '##..##', '#####.', '##....', '##....', '##....'],
  R: ['#####.', '##..##', '##..##', '#####.', '##.##.', '##..##', '##..##'],
};
const BADGE = {   // 3×7 beside the letter
  P: ['.8.', '878', '888', '888', '999', 'mmm', 'ddd'],   // a steel shell on a brass case
  R: ['8.8', '888', '.8.', '.8.', '.8.', '888', '8.8'],   // a wrench
};
function crate(L, cv, cl, hi, glyph, dark) {
  const rows = [
    '....11111111....', '..11DXXXXXXD11..', '.1DDXXHHXXXXDD1.', '1DDDXXXXXXXXDDD1', '1111111111111111',
    '.1....1..1....1.', '..1...1..1...1..', '...1..1..1..1...', '....1.1..1.1....', '..111111111111..', '.1lmmmmmmmmmml1.'];
  for (let r = 0; r < 7; r++) rows.push('.1' + 'C' + GLYPH[L][r].replace(/#/g, 'G').replace(/\./g, 'C') + 'C' + BADGE[L][r].replace(/\./g, 'C') + 'C1.');
  rows.push('.1lmmmmmmmmmml1.', '..111111111111..');
  return rows.map(r => r.replace(/X/g, cv).replace(/H/g, hi).replace(/C/g, dark).replace(/G/g, glyph)).join('\n');
}
put('itemP', crate('P', 'q', '', 'p', 'm', 'r'));
put('itemR', crate('R', 'h', '', 'g', '7', 'j'));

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

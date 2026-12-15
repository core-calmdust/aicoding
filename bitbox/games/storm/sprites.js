/* STORM HERDER — sprites. Palette characters from BB.PAL ('.' = clear). Characters face right; the game flips them.
   ol() adds the dark '1' rim around every shape (one pixel, 4-neighbours) so the cast reads on the grass. */
(function () {
'use strict';
const S = {};
function ol(rows) {
  const h = rows.length, w = rows[0].length, out = rows.map(r => r.split(''));
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rows[y][x] !== '.';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (rows[y][x] !== '.') continue;
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) out[y][x] = '1';
  }
  return out.map(r => r.join(''));
}
// every sprite gets a clear 1 px border first, so the rim fits
const put = (name, src, raw) => {
  let rows = src.trim().split(/\s+/); const w = Math.max(...rows.map(r => r.length)) + 2;
  rows = ['.'.repeat(w)].concat(rows.map(r => ('.' + r).padEnd(w, '.')), ['.'.repeat(w)]);
  S[name] = raw ? rows : ol(rows);
};

/* ---------------- the sheep (14×9): wool, a black face, legs ---------------- */
const WOOL = `
....DDDD......
..DDDDDDDD.11.
.DDDDDDDDD1111
DDDDDDDDDD1171
DDDDDDDDDD1111
.DEEEEEEED.11.
..EEEEEEEE....`;
put('sh0', WOOL + `
..1..1..1..1..
..1..1..1..1..`);
put('sh1', WOOL + `
...1.1...1.1..
...1..1..1..1.`);
put('shg0', `
....DDDD......
..DDDDDDDD....
.DDDDDDDDDD...
DDDDDDDDDDD...
DDDDDDDDDDD11.
.DEEEEEEEE1111
..EEEEEEEE1171
..1..1..1.111.
..1..1..1..1..`);
put('shg1', `
....DDDD......
..DDDDDDDD....
.DDDDDDDDDD...
DDDDDDDDDDD...
DDDDDDDDDDD...
.DEEEEEEEE.11.
..EEEEEEEE1111
..1..1..1.1171
..1..1..1..11.`);
put('shp', `
....DDDD...11.
..DDDDDDDD1111
.DDDDDDDDD1771
DDDDDDDDDD1111
DDDDDDDDDD.11.
.DEEEEEEED....
..EEEEEEEE....
.1...1..1...1.
1....1..1....1`);
// soaked: the wool flat and grey-blue
put('shw', `
..............
...555555.....
.55555555511..
5555555555111.
5555555555171.
.555555555111.
..44444444....
..1..1..1..1..
..1..1..1..1..`);

/* ---------------- SMOKE, the border collie (20×11) ---------------- */
const DOGTOP = `
..............d..d..
D.............dddd..
ee...........dd1dd..
.ee..........ddDDD1.
..ddddddddddddDDDD..
..ddddddddddddDD....
..DdddddddddddDD....
..DDddddddddddD.....`;
put('dog0', DOGTOP + `
...dd.d.....dd.d....
..dd...d...dd...d...
..D.....D..D.....D..`);
put('dog1', DOGTOP + `
....dd.d..d.dd......
.....d.d..d.d.......
.....D.D..D.D.......`);
put('dogs', DOGTOP + `
...dd.......dd......
...dd.......dd......
...DD.......DD......`);
put('dogb', `
...............d..d.
D..............dddd.
ee............dd1dd.
.ee...........ddDD..
..dddddddddddddD.p..
..ddddddddddddDDDD..
..DdddddddddddDD....
..DDddddddddddD.....
...dd.......dd......
...dd.......dd......
...DD.......DD......`);
put('dogsit', `
........d..d.
........dddd.
.......dd1dd.
.......ddDDD1
......dddDD..
.....ddddDD..
....dddddDD..
...ddddddDD..
e..ddddddDD..
eeeddddd.DD..
...DDDD..DD..`);
put('dogwet', `
.............
.......dddd..
......ddddd..
......dd1dd..
......ddDDD1.
.....dddDD...
....ddddDD...
...dddddDD...
..ddddddDD...
eeeddddd.DD..
...DDDD..DD..`);
put('dogz', `
.............
.............
..d.d........
..dddd.......
.dd1dddddddd.
.dDDDdddddddd
.DDddddddddDe
..DDDDDDDDDee`);
put('doghead', `
.d..d..
.dddd..
dd1ddD.
dddDDD1
.ddDD..`);

/* ---------------- the wolf (21×10) ---------------- */
const WTOP = `
..............9..9...
9.............9999...
99...........99m99...
.999999999999998888..
..99999999999988881..
..9888888888888EE....
..EEEEEEEEEEEEE......`;
put('wo0', WTOP + `
...99.9......99.9....
..99...9....99...9...
..9.....9...9.....9..`);
put('wo1', WTOP + `
....99.9..9.99.......
.....9.9..9.9........
.....9.9..9.9........`);
// tail down, ears back: running off
put('wf0', `
.....................
..............99.....
.............9999....
.............99m99...
..9999999999999988881
.99988888888888888...
99.EEEEEEEEEEEEEE....
...99.9......99.9....
..99...9....99...9...
..9.....9...9.....9..`);
put('wf1', `
.....................
..............99.....
.............9999....
.............99m99...
..9999999999999988881
.99988888888888888...
99.EEEEEEEEEEEEEE....
....99.9..9.99.......
.....9.9..9.9........
.....9.9..9.9........`);
put('wolfhead', `
.9..9..
.9999..
99m99..
999888.
.98881.`);

/* ---------------- the farm ---------------- */
put('tree', `
.....hhhhhh.....
...hhhhhhhhhh...
..hhhghhhhhhhh..
.hhhgghhhhhhihh.
.hhhhhhhhhiihhh.
hhhhhhhhhhhhhhhh
hhihhhhhhhhhhhih
hiihhhhhhhhhhiih
.hhhhhhihhhhhhh.
.hihhhiihhhhihh.
..iiiiiiiiiiii..
...iiiieeiiii...
......edde......
......edde......
......edde......
.....eddde......
....ee.dd.ee....`);
put('rock', `
....8888....
..88866888..
.8866688889.
888888888899
988888888999
.9999999999.`);
put('bush', `
...hhhh.....
.hhhghhhhh..
hhhgghhhhhh.
hhhhhhhihhhh
.hiihhiihhh.
..iiiiiiii..`);
put('sheepi', `
..DDDD..
.DDDDDD1
DDDDDD11
.EEEEE1.
.1.1.1..`);
put('bolti', `
...ll
..ll.
.ll..
lllll
..ll.
.ll..
ll...`, true);
put('drop', `
.5.
.5.
565
.6.`, true);

window.StormSprites = S;
})();

/* DEEP SONAR — sprites. Palette characters from BB.PAL ('.' = clear).
   The sub faces right; sea creatures face left (they swim in from the right) and the game flips them. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- PEARL, the mini-sub (24×14): round yellow hull, two portholes, a lamp on the nose ---------------- */
const SUB = `
..........11111.........
.........1llmm1.........
.........1lmmn1..1......
........11mmmn11.1......
.....111llmmmmm111......
...11llllmmmmmmmmm11....
..1llmm1111m11111mmm1...
.@1lmm1x771m1x771mmmm1..
.@.1mm1xyy1m1xyy1mmmmxx1
.@1nmm11111m11111mmmm11.
..1nnmmmmmmmmmmmmmmmn1..
...1nnnmmmmmmmmmmmnn1...
....11nnnnnnnnnnnnn1....
......1111111111111.....`;
put('sub0', SUB.replace(/@/g, '8'));
put('sub1', SUB.replace(/@/g, '.').replace(/^(\s*\S+\s+\S+\s+\S+\s+\S+\s+\S+\s+\S+\s+)\./, '$18'));
// a little extra frame: the prop blades turned (drawn over sub1's rear)
put('prop0', `
8.
88
8.`);
put('prop1', `
.8
.8
.8`);
put('life', `
..111...
.1mm11..
1mmmmm1.
1mxmxm11
.1nnnn1.
..1111..`);

/* ---------------- shots ---------------- */
put('torp', `
.8888x..
8EEEE7x7
.8888x..`);
put('htorp', `
..11..
.1lm1.
1lmm71
.1nm1.
..11..`);
put('spine', `
.p.
p7p
.p.`);
put('orb', `
.xx.
x77x
x77x
.xx.`);
put('orbB', `
.BB.
B77B
B77B
.BB.`);

/* ---------------- KIBBLE: a little silver fish that swims in schools (10×7) ---------------- */
put('kib0', `
...1111...
..1E7771.1
.1E7177E11
1E7777E8E1
.1E88EE8E1
..1EEEE1.1
...1111...`);
put('kib1', `
...1111...
..1E7771..
.1E7177E1.
1E7777E8E1
.1E88EE811
..1EEEE1.1
...1111...`);

/* ---------------- LAMPLET: a small dark fish with a glowing lure on a stalk (14×12) ---------------- */
put('lamp0', `
..ll..........
.l77l.........
..ll1.........
....1.........
....11111.....
...1vvvvv11.11
..1vw7vvvvv1u1
.1vv71vvvvvuu1
.1uvvvvvuuv1u1
..1q7q7uuuu1.1
...1111111....
..............`);
put('lamp1', `
..ll..........
.l77l.........
..ll1.........
....1.........
....11111.....
...1vvvvv11...
..1vw7vvvvv1.1
.1vv71vvvvvu11
.1uvvvvvuuv1u1
..1q7q7uuuu1u1
...1111111..11
..............`);

/* ---------------- PUFFLE: a puffer fish (12×12), puffed up (16×16) ---------------- */
put('puf0', `
....1111....
..11GGGG11..
.1GG7GGGGG1.
1GG717GGGG11
1GGG7GGGGG1c
1aaGGGcGGG1c
1aaaaGGGGG11
.1aaaaaaaa1.
..11aaaa11..
....1111....
............
............`);
put('puf1', `
....1111....
..11GGGG11..
.1GG7GGGGG1.
1GG717GGGG1.
1GGG7GGGGG11
1aaGGGcGGG1c
1aaaaGGGGG1c
.1aaaaaaaa11
..11aaaa11..
....1111....
............
............`);
put('pufB', `
...c..c..c..c...
..c1111111111c..
.c1GGGGGGGGGG1c.
c1GG77GGGGGGGG1c
.1G7117GGcGGGG1.
c1G7117GGGGcGG1c
.1GG77GGGGGGGG1.
c1GGGGGGGcGGGG1c
.1aaGG11GGGGGG1.
c1aaa1..1GGGGG1c
.1aaaa11aaaaaa1.
c1aaaaaaaaaaaa1c
.c1aaaaaaaaaa1c.
..c1111111111c..
...c..c..c..c...
................`);

/* ---------------- JELLO: a glowing jellyfish (14×16) ---------------- */
put('jel0', `
....111111....
..11ssssss11..
.1ss777sssss1.
1ss7sssstssss1
1ssssttssttss1
1tsstt7stt7st1
.1tttttttttt1.
..1u1u1u1u1u..
..t.s.t.s.t...
..s.t.s.t.s...
...t.s.t.s.t..
...s.t.s.t.s..
..t.s.t.s.t...
..s...s...s...
...t.....t....
..............`);
put('jel1', `
..............
....111111....
..11ssssss11..
.1ss777sssss1.
1ss7sssstssss1
1tsstt7stt7st1
.1tttttttttt1.
..1u1u1u1u1u..
...t.s.t.s.t..
...s.t.s.t.s..
..t.s.t.s.t...
..s.t.s.t.s...
...t.s.t.s.t..
...s...s...s..
..t.....t.....
..............`);

/* ---------------- URCHIN (14×14) ---------------- */
put('urch', `
......w.......
...w..w..w....
....w.w.w.....
.w..1111111.w.
..w1HHvHHvH1w.
...1HvHHvHHH1.
ww1HHH77HHvH1w
..1vHH71HHHH1.
...1HHHHvHH1..
..w1HvHHHHH1w.
.w..1111111..w
....w.w.w.....
...w..w..w....
......w.......`);

/* ---------------- SQUIBB: a small squid (10×16), dashes nose first (faces left: head left) ---------------- */
put('squ0', `
....111111111.
..11ppppppp1..
.1pp7pppppp1..
1pp717ppqqpp1.
1ppp7ppppqqp1.
1qppppqpppppp1
.1qqpppppppp1.
..11qqqqq1111.
....1t.t.t.t..
.....t.t.t.t..
....t.t.t.t...
....t.t.t.t...
.....t.t.t.t..
..............
..............
..............`);
put('squ1', `
....111111111.
..11ppppppp1..
.1pp7pppppp1..
1pp717ppqqpp1.
1ppp7ppppqqp1.
1qppppqpppppp1
.1qqpppppppp1.
..11qqqqq1111.
...1t.t.t.t...
....tt.tt.tt..
......t.t.t.t.
.......t.t.t.t
..............
..............
..............
..............`);

/* ---------------- SNAPPER: a rock crab turret, sits on the floor (16×12) ---------------- */
put('crab0', `
...1.......1....
..1o1.....1o1...
..1o1.....1o1...
.1oo1.1.1.1oo1..
.1oo11717111oo1.
..1oo1q1q1oo1...
...1ooooooooo1..
..1ooqooqooqoo1.
.1oooooooooooo1.
.1ddoooooooodd1.
1d1d1dd1dd1d1d1.
1.1.1..1..1.1.1.`);
put('crab1', `
..1.........1...
.1o1.......1o1..
.1o1.......1o1..
.1oo1.1.1.1oo1..
.1oo11717111oo1.
..1oo1q1q1oo1...
...1ooooooooo1..
..1ooqooqooqoo1.
.1oooooooooooo1.
.1ddoooooooodd1.
.1d1dd1dd1d1d1..
.1.1..1..1.1.1..`);

/* ---------------- GULPER: a moray in a rock hole (head 18×12) ---------------- */
put('gulp0', `
....11111111......
..11CCCCCCCC11....
.1CC7CCCCCCCCC1...
1CC717CCCCiCCCC1..
1CCC7CCCCCCiCCCC11
1hhCCCCCiCCCCCCCC1
1h1111CCCCCCCCCCC1
1h7.7.1CCCCiCCCC11
1h1111CCCCCCCCC1..
.1hhhhhCCCCiCCC1..
..11hhhhhhhhhh1...
....1111111111....`);
put('gulp1', `
....11111111......
..11CCCCCCCC11....
.1CC7CCCCCCCCC1...
1CC717CCCCiCCCC1..
1CCC7CCCCCCiCCCC11
11111CCCiCCCCCCCC1
7.7.7.1CCCCCCCCCC1
......1CCCCiCCCC11
7.7.7.1CCCCCCCC1..
11111hhCCCCiCCC1..
.1hhhhhhhhhhhh1...
..111111111111....`);
put('gulpB', `
1CCCCCC1
CCiCCCCC
CCCCCiCC
hhhhhhhh
1hhhhhh1`);

/* ---------------- SHELLBACK: a nautilus that carries an item (16×16) ---------------- */
put('naut0', `
......11111.....
....11DDDDD11...
...1DDcDDDcDD1..
..1DcDDcccDDcD1.
.1DDcDcDDDcDDcD1
.1DcDcDcccDcDcD1
1DDcDcDcDcDcDcD1
1DcDDcDDcDDcDDD1
1DDcDDcccDDcDDD1
.1DDcDDDDDcDDD1.
11cDDcccccDDD1..
1b71DDDDDDD11...
1b11111111111...
.1b.b.b.........
..b.b.b.b.......
................`);
put('naut1', `
......11111.....
....11DDDDD11...
...1DDcDDDcDD1..
..1DcDDcccDDcD1.
.1DDcDcDDDcDDcD1
.1DcDcDcccDcDcD1
1DDcDcDcDcDcDcD1
1DcDDcDDcDDcDDD1
1DDcDDcccDDcDDD1
.1DDcDDDDDcDDD1.
11cDDcccccDDD1..
1b71DDDDDDD11...
1b11111111111...
..b.b.b.........
.b.b.b.b........
................`);

/* ---------------- items ---------------- */
put('capP', `
...111111...
..1pppppp1..
.1p7pppppp1.
1pp7711pppp1
1ppp71p1ppp1
1ppp7711ppp1
1ppp71pppqp1
1ppp71ppqqp1
.1qqqqqqqq1.
..1qqqqqq1..
...111111...
............`);
put('capA', `
...111111...
..1xxxxxx1..
.1x77xxxxx1.
1xx7x11xxxx1
1xxx1xx1xxx1
1xxx1111xxx1
1xxx1xx1xyx1
1xxx1xx1yyx1
.1yyyyyyyy1.
..1yyyyyy1..
...111111...
............`);
put('bub', `
.66.
6..6
6.76
.66.`);
put('bubS', `
.6.
6.6
.6.`);

/* ---------------- the pilot, for the cast and the story (16×16) ---------------- */
put('pilot', `
.....111111.....
...11yyyyyy11...
..1yyxxxxxxyy1..
.1yx1111111xy1..
.1x1bbbbbbb1x1..
.1x1b1bbb1b1x1..
.1x1bbbbbbb1x1..
.1x1bbcccbb1x1..
..1x1bbbbb1x1...
...11111111.....
..1mmmmmmmmm1...
.1mmm1mmmm1mm1..
.1mm1nmmmmn1m1..
.1mm1nmmmmn1m1..
..11.1nnnn1.11..
.....111111.....`);

if (window.BB) BB.defSprites(S);
window.SonarSprites = S;
})();

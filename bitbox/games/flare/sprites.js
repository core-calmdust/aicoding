/* FLARE DIVE — sprites (palette characters from BB.PAL, '.' clear; outlines in '1'). claude/bitbox-flare-spec.md §6.
   Flint faces right (the game flips him). He wears a caver's orange parka with the hood up, goggles pushed up, and a
   bandolier of red flares across his chest; GLIM, the firefly who rides with him, is his own small light.
   The big things (GRIMWEB, the Gloom, the beacons, the shaft) are drawn in game.js. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- FLINT (14×16) ---------------- */
const HEAD = `
.....11111....
....1nnnnn1...
...1nnnnnnn1..
...1n1111nn1..
...11xx7x1n1..
...1bbbbbb1n1.
...1bb0bb01n1.
...1bbbbbbb1..
....1aaaa11...`;
const head = HEAD.trim().split(/\s+/);
const body = (rows) => head.concat(rows.trim().split(/\s+/));
put('fl_stand', body(`
...1qnnnnoo1..
..1nqlnnnnon1.
..1bnqnnnnob1.
...11qqq1111..
....13331331..
....1ee11ee1..
....111.111...`).join(' '));
put('fl_run0', body(`
...1qnnnnoo1..
..1nqlnnnnon1.
.1bnnqnnnnob1.
..111qqq11111.
...1331.1331..
..1ee1...1ee1.
..111.....11..`).join(' '));
put('fl_run1', body(`
...1qnnnnoo1..
..1nqlnnnnon1.
..1bnqnnnnob1.
...11qqq111...
.....1331.....
.....1ee1.....
.....111......`).join(' '));
// rising: arms up, legs tucked
put('fl_jump', `
.1b1.11111....
.1n11nnnnn1...
..11nnnnnnn1..
...1n1111nn1..
...11xx7x1n1..
...1bbbbbb1n1.
...1bb0bb01n1.
...1bbbbbbb1..
....1aaaa11b1.
...1qnnnnoonn1
..1nqlnnnnon1.
..1nnqnnnnn1..
...11qqq1111..
...1331.1331..
...1ee1..1ee1.
...111....111.`);
// falling: arms out, legs apart, hood blown up
put('fl_fall', `
...1n1111n1...
....1nnnnn1...
...1nnnnnnn1..
...1n1111nn1..
...11xx7x1n1..
...1bbbbbb1n1.
...1bb0bb01n1.
...1bbbbbbb1..
.11.1aaaa1.11.
1b1nqnnnnoo1b1
.11nqlnnnnon1.
...1nqnnnno1..
...11qqq111...
..1331..1331..
..1ee1..1ee1..
..111....111..`);
// diving: head down is too much — a tight tuck with the hood flat and the arms pinned
put('fl_dive', `
....1111111...
...1nnnnnnn1..
...1n1111nn1..
...11xx7x1n1..
...1bbbbbb1n1.
...1bb0bb01n1.
...1bbbbbbb1..
....1aaaa11...
...1qnnnnoo1..
..1bqlnnnnob1.
...1nqnnnno1..
...11qqq111...
....133331....
....1331331...
....1e1.1e1...
....111.111...`.replace(/ /g, '.'));
// throwing a flare down: the right arm swings down under him
put('fl_throw', body(`
...1qnnnnoo1..
..1nqlnnnnon1.
..1bnqnnnnnn1.
...11qqq111b1.
....13311qq1..
....1ee1.1l1..
....111...1...`).join(' '));
put('fl_hurt', `
..............
.....11111....
....1nnnnn1...
...1nnnnnnn1..
...1n1111nn1..
...11xx7x1n1..
.1.1bbbbbb1n11
1b11b0bbb01n1b
.1.1bb11bb11.1
....1aaaa11...
...1qnnnnoo1..
..1nqlnnnnon1.
...1nqnnnno1..
...1133331....
...1ee1.1ee1..
...111..111...`);
put('fl_cheer', `
.1b1.11111.1b1
.1n11nnnnn11n1
..11nnnnnnn11.
...1n1111nn1..
...11xx7x1n1..
...1bbbbbb1n1.
...1b1bb1b1n1.
...1bbaabbb1..
....1aaaa11...
...1qnnnnoo1..
...1qlnnnno1..
...1nqnnnno1..
...11qqq111...
....13311331..
....1ee11ee1..
....111.111...`);

/* ---------------- GLIM, the firefly (5×5) ---------------- */
put('glim0', `
.6.6.
..1..
.1l1.
.lml.
..l..`);
put('glim1', `
6...6
.616.
.1l1.
.lml.
..l..`);

/* ---------------- flares (3×8), sparks ---------------- */
put('flare0', `
.7.
l7l
1q1
1q1
1p1
1q1
1r1
.1.`);
put('flare1', `
7l.
.7l
1q1
1q1
1p1
1q1
1r1
.1.`);
put('flare_dead', `
...
...
.1.
191
191
191
191
.1.`);
put('fl_ico', `
.l.
1q1
1q1
1p1
1q1
1r1`);
put('fl_ico_off', `
...
191
121
121
121
121`);

/* ---------------- pick-ups ---------------- */
put('gem', `
..1.1..
.1x7x1.
1xx7xx1
1zxxxy1
.1zxy1.
..1z1..
...1...`);
put('biggem', `
...111...
..1x7x1..
.1xx77x1.
1xxx7xxy1
1zxxxxxy1
.1zxxxy1.
..1zxy1..
...1z1...
....1....`);
put('heart', `
.11.11.
1pt1tp1
1ppppq1
1qpppq1
.1qpq1.
..1q1..
...1...`);
put('pouch', `
..1111..
.1dccd1.
1cdllcd1
1ddqqdd1
1dcqqcd1
1ddddde1
.1eeee1.
..1111..`);

/* ---------------- lanterns (8×12): hung on the shaft wall ---------------- */
put('lantern_off', `
...11...
..1991..
.111111.
.192291.
1922229.
1922229.
1921129.
1922229.
.192291.
.111111.
..1991..
...11...`.replace(/\./g, '.'));
put('lantern_on', `
...11...
..1mm1..
.111111.
.1mllm1.
1ml77lm1
1l7777l1
1ml77lm1
1mlllml1
.1mllm1.
.111111.
..1nn1..
...11...`);

/* ---------------- foes ---------------- */
// BLINKER, the cave bat: asleep, hanging (eyes shut), and flying
put('bat_hang', `
...1..1...
..1v11v1..
.1vvvvvv1.
1vv1vv1vv1
1v1vvvv1v1
1v1v99v1v1
.11vvvv11.
...1111...`);
put('bat0', `
1.........1.1
11...1.1..11.
1v1.1v1v11v1.
1vv1vvvvv1vv1
.1vvv7v7vvv1.
..11vvvvv11..
....1v1v1....
.....1.1.....`.replace(/^1\.\.\.\.\.\.\.\.\.1\.1$/m, '.............'));
put('bat1', `
.............
.....1.1.....
....1v1v1....
...1vvvvv1...
..1vv7v7vv1..
.1vvvvvvvvv1.
1vv11v1v11vv1
11..1...1..11`);
// GLOOP, the slug: slides along a ledge
put('slug0', `
....1..1....
....1..1....
...1x11x1...
...1h11h1...
..1hhhhhh1..
.1hhggghhh1.
1hhgggghhhh1
111111111111`);
put('slug1', `
.....1..1...
.....1..1...
....1x11x1..
....1h11h1..
...1hhhhh1..
..1hhgghhh1.
.1hhhggghhh1
111111111111`);
// SPINE, the urchin: its back can't be stomped
put('spine0', `
..7..7..7...
.171171171..
.1o1o11o1o1.
1ooooooooo1.
1nnoonnoon17
71nnnnnnnn1.
1nl1nnnnl1n1
.1111111111.`);
put('spine1', `
...7..7..7..
..171171171.
.1o1o11o1o1.
.1ooooooooo1
71noonnoonn1
.1nnnnnnnn17
1n1lnnnnn1l1
.1111111111.`);
// WICK MOTH: drawn to flares, smothers them
put('moth0', `
1...........1
11.1.....1.11
1E11.1.1.11E1
1EEE11811EEE1
.1EEE7887EEE1
..1EEE88EEE1.
...1EE11EE1..
....11..11...`.replace('.1EEE7887EEE1', '1EEE78887EEE1'));
put('moth1', `
.............
.....1.1.....
..11.1.1.11..
.1EE11811EE1.
1EEEE78887EEE1
.1EEE888EEE1.
..11E1.1E11..
....1...1....`.replace('1EEEE78887EEE1', '1EEE78887EEE1'));
// DANGLER, the cave spider on its thread
put('dangler', `
1..1..1..1
.1.1111.1.
..1wwww1..
11w7ww7w11
..1wwww1..
.1.1ww1.1.
1...11...1`);
put('dangler1', `
.1.1..1.1.
1..1111..1
..1wwww1..
.1w7ww7w1.
1.1wwww1.1
..1.ww.1..
.1..11..1.`);

// GULPER, the cave eel: patrols its pool, lunges at a swimmer (faces right)
put('eel0', `
....11111.....
..11zyyyz11...
.1zyyxyyyyz11.
1zy7yyyyyyyzz1
1y1yyyyyyyyyz1
.1zzzAAzzzz11.
..1111..111...`);
put('eel1', `
..............
...11111111...
.11zyyyyyyz111
1zy7yyxyyyyyz1
1y1yyyyyyyyz1.
.1zzAAzzzzz1..
..11111111....`);
// GLASSBACK, the crystal crab: its back is crystal spikes, until a light makes it pull in (then stomp it)
put('crab0', `
...x...x...x...
..1x1.1x1.1x1..
.1xyx1xyx1xyx1.
1dcccccccccccd1
1cc71cccc17ccd1
.1ccccccccccd1.
.1d1.1d..d1.d1.
1d1..1d1.1d1.1.`);
put('crab1', `
...x...x...x...
..1x1.1x1.1x1..
.1xyx1xyx1xyx1.
1dcccccccccccd1
1cc71cccc17ccd1
.1ccccccccccd1.
.1d1..1d1d1.d1.
..1d1.1d.1d1.1.`);
put('crab_in', `
...............
...............
...............
..111111111111.
.1dcccccccccd1.
1cc71cccc17ccd1
1dccccccccccd1.
.111111111111..`);
// CINDERWORM: leaps out of the lava and falls back (can't be burned or stomped: jump over it)
put('ember0', `
...1l1..
..1l7l1.
.1lmmml1
1lmnnnm1
1mnooon1
1nooqon1
.1oqqo1.
..1111..`);
put('ember1', `
..1l1...
.1l7l1..
1lmmml1.
1mnnnml1
1nooonm1
1noqoon1
.1oqqo1.
..1111..`);

window.FlareSprites = S;
})();

/* SHADOWPLAY — sprites. Palette characters from BB.PAL ('.' = clear). Characters face right; the game flips them.
   Kage is a shadow: a black silhouette with big white eyes and a dusky scarf ('1'/'H') that flutters behind him.
   The Night's creatures are black too, told apart by their eyes (yellow-green cat eyes, red drips). */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- Kage (12×18, feet on the bottom row) ---------------- */
// indigo, outlined in black, with two paper-cut tufts and a pink scarf; white eyes looking the way he goes
const HEAD = [
  '....0...0...',
  '...0I0.0I0..',
  '..0IIIIIII0.',
  '.0IIIIIIIII0',
  '0IIIIIIIIII0',
  '0IIIII77I770',
  '0IIIII70I700',
  '0IIIIIIIIII0',
  '.0IIIIIIII0.',
  '..00IIIII0..',
];
const HEADB = HEAD.map((r, i) => i === 5 ? '0IIIIIIIIII0' : i === 6 ? '0IIIII00I000' : r);
const LOOK = HEAD.map((r, i) => i === 5 ? '0IIIII07I070' : i === 6 ? '0IIIII77I770' : r);   // looking up (at the lamp)
const LEGS = {
  stand: ['.ut0IIIII0..', 'utt0IIIIII0.', '.t.0IIIII0..', '...0IIIII0..', '....0I0I0...', '...0I0.0I0..', '...0I0.0I0..', '..00I0.0II0.'],
  w0: ['..ut0IIII0..', '.utt0IIIIII0', 't..0IIIII0..', '...0IIIII0..', '...0II0II0..', '..0I0...0I0.', '.0I0....0I0.', '.000.....000'],
  w1: ['.ut0IIIII0..', 'utt0IIIIII0.', '.t.0IIIII0..', '...0IIIII0..', '....0III0...', '....0II0....', '....0II0....', '...00II0....'],
  w2: ['..ut0IIII0..', '.utt0IIIIII0', 't..0IIIII0..', '...0IIIII0..', '...0II0II0..', '..0I0..0I0..', '..0I0..0I0..', '.000...000..'],
  w3: ['.ut0IIIII0..', 'utt0IIIIII0.', '.t.0IIIII0..', '...0IIIII0..', '....0III0...', '.....0II0...', '.....0II0...', '.....0II00..'],
  jump: ['t..0IIIII0.0', 'ut0IIIIIIII0', '.uu0IIIII0..', '..t0IIIII0..', '...0IIIII0..', '..0II00II0..', '.0I0...0I0..', '..0.....00..'],
  fall: ['0I.0IIIII0I0', '.00IIIIIII0.', 'uu.0IIIII0..', 'utt0IIIII0..', '..t0IIIII0..', '...0I0.0I0..', '..0I0...0I0.', '..00.....00.'],
  cast: ['0I.0IIIII0I0', '.0I0IIIII0I0', '..0IIIIIII0.', 'ut.0IIIII0..', 'utt0IIIII0..', '...0I0.0I0..', '...0I0.0I0..', '..00I0.0II0.'],
  cast1: ['.0.0IIIII0.0', '0I00IIIII00I', '.0IIIIIIIII0', '.ut0IIIII0..', 'utt0IIIII0..', '...0I0.0I0..', '...0I0.0I0..', '..00I0.0II0.'],
};
put('kage', HEAD.concat(LEGS.stand).join(' '));
put('kage_blink', HEADB.concat(LEGS.stand).join(' '));
for (let i = 0; i < 4; i++) put('kage_w' + i, HEAD.concat(LEGS['w' + i]).join(' '));
put('kage_jump', HEAD.concat(LEGS.jump).join(' '));
put('kage_fall', HEAD.concat(LEGS.fall).join(' '));
put('kage_cast', LOOK.concat(LEGS.cast).join(' '));
put('kage_cast1', LOOK.concat(LEGS.cast1).join(' '));
put('kage_hurt', [
  '.0........0.',
  '..0.0..0.0..',
  '..0IIIIIII0.',
  '.0IIIIIIIII0',
  '0IIIIIIIIII0',
  '0III7III7II0',
  '0IIII7I7III0',
  '0III7III7II0',
  '.0IIIIIIII0.',
  '..00IIIII0..',
  '0I.0IIIII0I0',
  '.00IIIIIII0.',
  '...0IIIII0..',
  'ut.0IIIII0..',
  'utt0IIIII0..',
  '..0I0...0I0.',
  '.0I0.....0I0',
  '.00.......00'].join(' '));
put('kage_cheer', HEAD.map((r, i) => i === 5 ? '0IIIII77I770' : i === 6 ? '0IIII7II7II0' : i === 8 ? '.0IIIsIIs I0.'.replace(' ', '') : r).concat(LEGS.cast1).join(' '));
put('life', `
..0..0..
.0I00I0.
0IIIIII0
0III7I70
0IIIIII0
.0IIII0.
tt0II0..
...00...`);

/* ---------------- the Night's creatures ---------------- */
// INKCAT (16×12): prowls the dark, pounces
put('cat0', `
................
.0..0...........
.0000...........
0l00l0..........
000000.......0..
.00000000000.0..
..0000000000.0..
..00000000000...
..00000000000...
..0.0....0.0....
..0.0....0.0....
.00.00..00.00...`);
put('cat1', `
................
.0..0...........
.0000...........
0l00l0..........
000000........0.
.00000000000.0..
..00000000000...
..00000000000...
..00000000000...
...0.0..0.0.....
...0.0..0.0.....
..00.00.00.00...`);
put('cat_crouch', `
................
................
................
.0..0...........
.0000...........
0g00g0.......00.
000000000000.0..
.000000000000...
.000000000000...
.000000000000...
.0.00....0.00...
00.00...00.00...`);
put('cat_pounce', `
.0..0...........
.0000...........
0g00g0........0.
00000000000000..
.0000000000000..
...00000000000..
...0000000000...
..00........00..
.00..........00.
................
................
................`);
put('cat_flat', `
................
................
................
................
................
................
................
................
.0..0...........
.0000..........0
07007000000000..
0000000000000000`);
// a drop of the Night's ink from a crack in the ceiling, and the blob it becomes
put('drip', `
.0..
.0..
000.
0000
0p00
.00.`);
put('blob0', `
..0000..
.000000.
00p00p00
00000000
.000000.
0.0..0.0`);
put('blob1', `
........
..0000..
.000000.
0p0000p0
00000000
00000000`);

/* ---------------- things to pick up ---------------- */
put('star', `
...1....
..1m1...
111l111.
1mllmm1.
.1mmm1..
.1m1m1..
1m1.1m1.
11...11.`);
put('star1', `
...1....
..1l1...
1117111.
1ll7lm1.
.1lll1..
.1l1l1..
1m1.1m1.
11...11.`);
put('marble', `
..1111..
.1xx7x1.
1xx7xyz1
1xxxyzz1
1xyyzzA1
1yzzzAA1
.1zAAA1.
..1111..`);
// checkpoint: a candle stub (unlit / lit is a flame drawn over it)
put('candle', `
...9....
..1E1...
.1DDE1..
.1DDE1..
.1DDE1..
.1DDE1..
11111111
1FFFFFF1
.111111.`);
put('flame0', `
..l.
.lml
.mnm
.lnl
..m.`);
put('flame1', `
.l..
.lm.
lmnl
lnml
.ll.`);
// the goal: a night-light in the shape of a crescent moon, on the shelf
put('moonlamp', `
.....111111.....
...1199999911...
..19988888891...
.19888811118891.
.1888811..1881..
1988811....11...
1988811.........
1988881.........
1988881....11...
.1888881..1881..
.19888811118891.
..19988888891...
...1199999911...
.....111111.....
......1FF1......
....11FFFF11....
...1FFFFFFFF1...
...1111111111...`);
put('moonlamp_on', `
.....111111.....
...11llllll11...
..1lllmmmml1....
.1lmmmm1111ml1..
.1mmmm11..1ml1..
1lmmm11....11...
1lmmm11.........
1lmmmm1.........
1lmmmm1....11...
.1mmmmm1..1ml1..
.1lmmmm1111ml1..
..1lllmmmml1....
...11llllll11...
.....111111.....
......1FF1......
....11FFFF11....
...1FFFFFFFF1...
...1111111111...`);
put('glow', `
.....aaaa.....
...aaaaaaaa...
..aaaaaaaaaa..
.aaaaaaaaaaaa.
.aaaaaaaaaaaa.
aaaaaaaaaaaaaa
aaaaaaaaaaaaaa
aaaaaaaaaaaaaa
aaaaaaaaaaaaaa
.aaaaaaaaaaaa.
.aaaaaaaaaaaa.
..aaaaaaaaaa..
...aaaaaaaa...
.....aaaa.....`);

window.ShadowSprites = S;
})();

/* GHOST TRAIN — sprites. Palette characters from BB.PAL ('.' = clear). Characters face right; the game flips them.
   Same house style as the series: round silhouettes, a dark outline ('1'), shine in the eyes, blush. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- Stella (20×18, waist up, rides in the cart), after her painted picture on the cabinet (cab/stella.webp):
   a big fluffy brown ponytail in a pink scrunchie, an orange cap with a cream band and a star badge, big blue eyes, a
   yellow raincoat with a cream collar, orange toggles and a ghost pin; standing: cream cuffs, red boots with cream soles.
   The head sits in columns 7-18 and takes 13 of the 18 rows; the ponytail fills the four columns on the left.
   Her face looks out at the player, a little to the right: two eyes two dots wide and three tall (lash, glint over
   dark blue, light blue), set wide and low, blush under them, an open smile (red over pink) between them, hair on
   both sides. Blinking and cheering close the eyes; a miss makes them > <. The standing sprites are 20×26. ---------------- */
put('lumi', `
.........1111111....
.111...11nnnnnnn11..
1dcd1.1nnnnn7mnnnn1.
1dddd11nnnnn77nnnoo1
1ddddts1DDDDDDDDDnn1
1edddst1dcdddddd1oo1
1eedddt1dddGdGGdGd1.
.1eeddd1dG11GGG11Gd1
1e1eeddddG7AGGG7AGd1
.1.1ee1ddGAyGGGAyGd1
....11.1dssGqqqGsd1.
........1dbGGptGb1..
.........11bGGGb1...
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
put('lumi_blink', `
.........1111111....
.111...11nnnnnnn11..
1dcd1.1nnnnn7mnnnn1.
1dddd11nnnnn77nnnoo1
1ddddts1DDDDDDDDDnn1
1edddst1dcdddddd1oo1
1eedddt1dddGdGGdGd1.
.1eeddd1dGGGGGGGGGd1
1e1eeddddGGGGGGGGGd1
.1.1ee1ddG11GGG11Gd1
....11.1dssGqqqGsd1.
........1dbGGptGb1..
.........11bGGGb1...
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
// mid-air: the ponytail flies up, mouth open with glee
put('lumi_jump', `
.11......1111111....
1dd1...11nnnnnnn11..
1dcd1.1nnnnn7mnnnn1.
1eddd11nnnnn77nnnoo1
.1eddts1DDDDDDDDDnn1
..1eest1dcdddddd1oo1
...111.1dddGdGGdGd1.
.......1dG11GGG11Gd1
.......1dG7AGGG7AGd1
.......1dGAyGGGAyGd1
.......1dssGqqqGsd1.
........1dbGqptGb1..
.........11bGGGb1...
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
// a ghost got her: eyes shut tight, cap knocked up
put('lumi_ouch', `
..........111111....
.........1nn7mnn1...
........1nnn77nnn1..
.......1DDDDDDDDDD1.
.111....1111111111..
1ddd1ts1dddddddddd1.
1dcdddd1ddcGdGGdGd1.
1eeddddddG1GGGGG1Gd1
.1eed11ddGG1GGG1GGd1
..111..1dG1GGGGG1Gd1
.......1dssGqqqGsd1.
........1dbGqtqGb1..
.........11bGGGb1...
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
// standing, for the title / cast / ending (20×24)
put('lumi_full', `
.........1111111....
.111...11nnnnnnn11..
1dcd1.1nnnnn7mnnnn1.
1dddd11nnnnn77nnnoo1
1ddddts1DDDDDDDDDnn1
1edddst1dcdddddd1oo1
1eedddt1dddGdGGdGd1.
.1eeddd1dG11GGG11Gd1
1e1eeddddG7AGGG7AGd1
.1.1ee1ddGAyGGGAyGd1
....11.1dssGqqqGsd1.
........1dbGGptGb1..
.........11bGGGb1...
.......1mmDDDDmm1...
......1mm7mmmoonm1..
....1GDmm7mmmmmnmDG1
....1G1mmmmmmoonm1G1
.....11mmmmmmmmnm11.
.....1nmmmmmmoonnm1.
....1nmmmmmmmmmnnnm1
....1111111111111111
.......1GG1.1GG1....
.......1pq1.1pq1....
.......1qqq11qqq1...
.......1DDD11DDD1...
........111..111....`);
put('lumi_cheer', `
....1G1..1111111.1G1
.1111D1.1nnnnnnn11D1
1dcd1m1nnnnn7mnnnn11
1dddd1mnnnnn77nnnoo1
1ddddts1DDDDDDDDDnn1
1edddst1dcdddddd1oo1
1eedddt1dddGdGGdGd1.
.1eeddd1dGGGGGGGGGd1
1e1eeddddG11GGG11Gd1
.1.1ee1dd1GG1G1GG1d1
....11.1dssGqqqGsd1.
........1dbGGptGb1..
.........11bGGGb1...
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
.....11mmmmmmmmnm11.
.....1nmmmmmmoonnm1.
....1nmmmmmmmmmnnnm1
....1111111111111111
.......1GG1.1GG1....
.......1pq1.1pq1....
.......1qqq11qqq1...
.......1DDD11DDD1...
........111..111....`);
// the same blink in the air and standing: rows 7-9 of the face with the eyes shut
{ const shut = ['1dGGGGGGGGGd1', '1dGGGGGGGGGd1', '1dG11GGG11Gd1'];
  for (const n of ['lumi_jump', 'lumi_full']) S[n + '_blink'] = S[n].map((r, y) => y >= 7 && y <= 9 ? r.slice(0, 7) + shut[y - 7] : r); }
put('life', `
.111111.
1nn7mnn1
1DDDDnn1
1dAGGAd1
1sGGqGs1
.1GGGG1.
..1111..
........`);

/* ---------------- the cart (32×14): a red coaster car, gold trim, a headlamp, the number 13 ---------------- */
const CART = [
'..............................11',
'.1111111111111111111111111111171',
'1qpppppppppppppppppppppppppppp71',
'1qmmmmmmmmmmmmmmmmmmmmmmmmmmmmm1',
'1qpppppppppppppppppppppppppp1111',
'1qpppp1mm1pppppppp1777771pp1lll1',
'1qppp1m1m1pppppppp1711171pp1lll1',
'1qpppp1mm1pppppppp1777771pp1lll1',
'1qqqqqqqqqqqqqqqqqqqqqqqqqqq1111',
'1rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr1',
'.11999911111111111111119999111..',
'..1988891............1988891....',
'..1989891............1989891....',
'...11111..............11111.....',
];
put('cart0', CART.join(' '));
put('cart1', CART.map((r, i) => i === 11 ? '..1898981............1898981....' : i === 12 ? '..1988891............1988891....' : r).join(' '));

/* ---------------- ghosts ---------------- */
// SHEETY — the classic sheet ghost, a little round and silly
put('sheet0', `
.....111111.....
....17777771....
...1777777771...
..177777777771..
..177001770017..
.1777001770017..
.17777777777771.
.17s7771q17s761.
.17777711177761.
.17777777777761.
.17777777777761.
.16777777777661.
.16677777776661.
.1667667667661..
.1.1661.1661.1..
....11...11.....`);
put('sheet1', `
.....111111.....
....17777771....
...1777777771...
..177777777771..
..177001770017..
.1777001770017..
.17777777777771.
.17s7771q17s761.
.17777711177761.
.17777777777761.
.17777777777761.
.16777777777661.
.16677777776661.
..166766766661..
..1.1661.1661.1.
.....11...11....`);
// caught in the light: eyes wide, mouth an O
put('sheet_lit', `
.....111111.....
....17777771....
...1777777771...
..170077700771..
..170707707071..
.1770077700771..
.17777777777771.
.17s7771117s761.
.17777710177761.
.17777711177761.
.17777777777761.
.16777777777661.
.16677777776661.
.1667667667661..
.1.1661.1661.1..
....11...11.....`);
// POPCORN — tiny ghosts that fly in a line (8×8)
put('pop0', `
..1111..
.177771.
1707707 1
17777771
17s1s771
.1777761
.161616.
..1.1.1.`.replace(/ /g, ''));
put('pop1', `
..1111..
.177771.
17077071
17777771
17s11s71
.1777761
1616161.
.1.1.1..`);
put('pop_lit', `
..1111..
.177771.
10777701
17777771
17s00s71
.1777761
.161616.
..1.1.1.`);
// BOLTON — a green iron gremlin: a hex bolt screwed into his head, riveted cheeks, a steel jaw with teeth, a dark visor with two square LED eyes (12×12)
put('imp0', `
....1111....
...187781...
...198891...
....1991....
..11111111..
.1CCCCCCCC1.
1C11111111C1
1C1xx11xx1C1
18hCCCCCCh81
1i98989898i1
.1i717171i1.
..11....11..`);
put('imp1', `
....1111....
...187781...
...198891...
....1991....
..11111111..
.1CCCCCCCC1.
1C11111111C1
1C1xx11xx1C1
18hCCCCCCh81
1i98989898i1
.1i1qqqq1i1.
..1i1111i1..`);
put('imp_lit', `
....1111....
...1lmml1...
...1mnnm1...
....1991....
..11111111..
.1CCCCCCCC1.
1C11111111C1
1C1pp11pp1C1
18hCCCCCCh81
1i98989898i1
.1i11qq11i1.
..11....11..`);
// PEEKABOO — a mirror ghost: a cool blue glassy body with one big eye, seen only in the light
put('peek0', `
.....111111.....
....1xxxxxx1....
...1x7xxxxxxy1..
..1x77xxxxxxxy1.
..1x7x11111xxy1.
.1xxx1777771xxy1
.1xx177000771xy1
.1xx170000071xy1
.1xx177000771xy1
.1xxx1777771xxy1
.1xxxx11111xxxy1
.1yxxxxxxxxxxyy1
.1yyxxxxxxxxyyz1
.1zyyxyyxyyxyz1.
.1.1zz1.1zz1.1..
....11...11.....`.replace(/^(.{16}).*$/gm, '$1'));
put('peek1', `
.....111111.....
....1xxxxxx1....
...1x7xxxxxxy1..
..1x77xxxxxxxy1.
..1x7x11111xxy1.
.1xxx1777771xxy1
.1xx177700071xy1
.1xx170000071xy1
.1xx177700071xy1
.1xxx1777771xxy1
.1xxxx11111xxxy1
.1yxxxxxxxxxxyy1
.1yyxxxxxxxxyyz1
..1zyyxyyxyyz1..
..1.1zz11zz1.1..
.....11..11.....`.replace(/^(.{16}).*$/gm, '$1'));
put('peek_lit', `
.....111111.....
....1xxxxxx1....
...1x7xxxxxxy1..
..1x77xxxxxxxy1.
..1x7111111xxy1.
.1xx17777771xxy1
.1xx17770771xxy1
.1xx17700771xxy1
.1xx17770771xxy1
.1xx17777771xxy1
.1xxx111111xxxy1
.1yxxxxxxxxxxyy1
.1yyxxxxxxxxyyz1
.1zyyxyyxyyxyz1.
.1.1zz1.1zz1.1..
....11...11.....`.replace(/^(.{16}).*$/gm, '$1'));
// BALLOON — a small purple ghost hanging from a balloon (the balloon is drawn by the game) (12×12)
put('bal0', `
.....11.....
....1771....
...177771...
..17777771..
.1770770771.
.1777777771.
.17s7117s71.
.1777777761.
.1777777761.
..16767661..
..1.1.1.1...
............`);
put('bal_lit', `
.....11.....
....1771....
...177771...
..17777771..
.1700700771.
.1707707071.
.1700700771.
.17s7007s71.
.1777777761.
..16767661..
..1.1.1.1...
............`);

/* ---------------- pick-ups ---------------- */
put('ticket', `
11111111
1ppppp71
1p7p7p71
1ppppp71
1q1q1q71
11111111`);
put('ticket1', `
11111111
1ppppp71
1p7p7p71
1ppppp71
1q1q1q71
11111111`.replace(/p/g, 's'));
put('battery', `
...11...
..1771..
.111111.
1hgggg71
1hhggh71
1hh7hh71
1h777h71
1hh7hh71
1hhhhh71
1iiiiii1
1iiiiii1
.111111.`);
put('candy', `
...111111...
..1ssttss1..
.1sttsssts1.
1sstsssttss1
1tsssttssst1
1sstssssstt1
.1ssttsstt1.
..1tssssss1.
...111111...
.....1E1....
.....1E1....
.....1F1....`);
put('apple', `
....1i1...
...1ig1...
.111111111
1qqqppqqq1
1qqqqqp7q1
1qqqqqqqq1
1rqqqqqqq1
1rrqqqqqr1
.1rrrrrr1.
..1EEEE1..
...1EF1...
...1EF1...`);
put('glow', `
.....7777.....
...77777777...
..7777777777..
.777777777777.
.777777777777.
77777777777777
77777777777777
77777777777777
77777777777777
.777777777777.
.777777777777.
..7777777777..
...77777777...
.....7777.....`);
put('flag', `
1mmmmm1.
1mpmpm1.
1mmmmm1.
1mpmpm1.
11111111
1.......
1.......
1.......
1.......
1.......
1.......
1.......`);
window.GhostSprites = S;
})();

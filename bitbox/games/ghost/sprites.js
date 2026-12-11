/* GHOST TRAIN — sprites. Palette characters from BB.PAL ('.' = clear). Characters face right; the game flips them.
   Same house style as the series: round silhouettes, a dark outline ('1'), shine in the eyes, blush. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- Stella (16×16, waist up, rides in the cart): orange cap, brown ponytail, yellow raincoat ---------------- */
put('lumi', `
.....111111.....
....1nnnnnn1....
...1nn77nnnn1...
..1nnnnnnnnnn1..
.11oooooooooo111
1dd1ddddddddoo1.
1d1ddbdbb11bd1..
.1ddbbbbb70bd1..
1d1dbsbbbz0sd1..
.1.1dbbbbbcbd1..
....11bbbbb11...
...1mmmlmmmm1...
..1mlmmlmmmmm1..
..1mlmmlmmmnm1..
..1mmmmlmmmnm1..
..1nmmmlmmnnm1..`);
put('lumi_blink', `
.....111111.....
....1nnnnnn1....
...1nn77nnnn1...
..1nnnnnnnnnn1..
.11oooooooooo111
1dd1ddddddddoo1.
1d1ddbdbbbbbd1..
.1ddbbbbb11bd1..
1d1dbsbbbbbsd1..
.1.1dbbbbbcbd1..
....11bbbbb11...
...1mmmlmmmm1...
..1mlmmlmmmmm1..
..1mlmmlmmmnm1..
..1mmmmlmmmnm1..
..1nmmmlmmnnm1..`);
// mid-air: the ponytail flies up, mouth open with glee
put('lumi_jump', `
1d...111111.....
1dd.1nnnnnn1....
.1dd1n77nnnn1...
..1dnnnnnnnnn1..
.11oooooooooo111
..11ddddddddoo1.
...1dbdbb11bd1..
...1dbbbb70bd1..
...1dbsbbz0sd1..
...1dbbbbb1qd1..
....11bbbbb11...
...1mmmlmmmm1...
..1mlmmlmmmmm1..
..1mlmmlmmmnm1..
..1mmmmlmmmnm1..
..1nmmmlmmnnm1..`);
// a ghost got her: eyes shut tight, cap knocked up
put('lumi_ouch', `
......111111....
.....1nnnnnn1...
....1nn77nnnn1..
...1oooooooooo1.
..1.1111111111..
1dd1dbbbbbbbb1..
1d1ddbbb0bbb01..
.1ddbbbbb0b0b1..
1d1dbsbbbbbbs1..
.1.1dbbbb111b1..
....11bbb1q1b...
...1mmmlmm11m1..
..1mlmmlmmmmm1..
..1mlmmlmmmnm1..
..1mmmmlmmmnm1..
..1nmmmlmmnnm1..`);
// standing, for the title / cast / ending (16×24)
put('lumi_full', `
.....111111.....
....1nnnnnn1....
...1nn77nnnn1...
..1nnnnnnnnnn1..
.11oooooooooo111
1dd1ddddddddoo1.
1d1ddbdbb11bd1..
.1ddbbbbb70bd1..
1d1dbsbbbz0sd1..
.1.1dbbbbbcbd1..
....11bbbbb11...
...1mmmlmmmm1...
..1mlmmlmmmmm1..
.1bmlmmlmmmnmb1.
.1b1mmmlmmmn1b1.
..11mmmlmmnn11..
...1nmmlmmnn1...
...1mmmlmmmm1...
...1111111111...
....1zz11zz1....
....1zz11zz1....
....1oo11oo1....
...1ooo11ooo1...
...111111111....`);
put('lumi_cheer', `
1b...111111..b1.
1b1.1nnnnnn11b1.
.1m11nn77nnnm1..
..1mnnnnnnnnm1..
.11oooooooooo111
1dd1ddddddddoo1.
1d1ddbdbb11bd1..
.1ddbbbbb70bd1..
1d1dbsbbbz0sd1..
.1.1dbbbbb1qd1..
....11bbbbb11...
...1mmmlmmmm1...
..1mlmmlmmmmm1..
..1mlmmlmmmnm1..
..1mmmmlmmmnm1..
..1nmmmlmmnnm1..
...1nmmlmmnn1...
...1mmmlmmmm1...
...1111111111...
....1zz11zz1....
....1zz11zz1....
....1oo11oo1....
...1ooo11ooo1...
...111111111....`);
put('life', `
.111111.
1nnnnnn1
1oooooo1
1dbb0bb1
1dbbbbs1
.1bbcb1.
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

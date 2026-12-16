/* GHOST TRAIN — sprites. Palette characters from BB.PAL ('.' = clear). Characters face right; the game flips them.
   Same house style as the series: round silhouettes, a dark outline ('1'), shine in the eyes, blush. */
(function () {
'use strict';
const S = {};
const put = (name, rows) => { S[name] = rows.trim().split(/\s+/); };

/* ---------------- Stella (20×18, waist up, rides in the cart), after her painted picture on the cabinet (cab/stella.webp):
   a big fluffy brown ponytail in a pink scrunchie, an orange cap with a cream band and a star badge, big blue eyes, a
   yellow raincoat with a cream collar, orange toggles and a ghost pin; standing: cream cuffs, red boots with cream soles.
   Seen in profile, facing the way she rides (こあ 2026-12-12「やはり横顔の方が自然」): the cap's brim juts out over her
   face (columns 14-19), bangs fall in points over the forehead, one big eye two dots wide and three tall (a lash line
   above, a glint over dark blue, light blue), a little nose at the front edge, blush under the eye, a small smile at the
   front of the chin; the back of the head is hair with a lighter streak and a side lock, the ponytail fills the six
   columns on the left, tied with the scrunchie where it meets the head. Blinking shuts the eye to a line (at the middle of
   the eye), cheering closes it to a smile (at the top of the eye), a miss makes it a > (a dot forward). The standing sprites are 20×26. ---------------- */
put('lumi', `
..........111111....
........11nnnnn711..
.111...1nnnnnnn77n1.
1dcd1.1nnnnnmnnnnnn1
1dccd11DDDDDDDDDDDD1
1dddtt1ddcddd1oooooo
1eddtttdcdddcdcdGG11
.1eedd1ddcddG1111G1.
1eeedd1edcdcGGA7GG1.
.1eed11edcdcGGyAGGG1
..111..1edcGGGssGG1.
........1ecGGGGGq1..
.........11bGGGG11..
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
put('lumi_blink', `
..........111111....
........11nnnnn711..
.111...1nnnnnnn77n1.
1dcd1.1nnnnnmnnnnnn1
1dccd11DDDDDDDDDDDD1
1dddtt1ddcddd1oooooo
1eddtttdcdddcdcdGG11
.1eedd1ddcddGGGGGG1.
1eeedd1edcdcG111GG1.
.1eed11edcdcGGGGGGG1
..111..1edcGGGssGG1.
........1ecGGGGGq1..
.........11bGGGG11..
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
// mid-air: the ponytail flies up, mouth open with glee
put('lumi_jump', `
.11.......111111....
1dd1....11nnnnn711..
1dcd1..1nnnnnnn77n1.
1dccd11nnnnnmnnnnnn1
.1ddtt1DDDDDDDDDDDD1
..1ett1ddcddd1oooooo
...111tdcdddcdcdGG11
......1ddcddG1111G1.
......1edcdcGGA7GG1.
......1edcdcGGyAGGG1
.......1edcGGGssGq1.
........1ecGGGGpq1..
.........11bGGGG11..
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
// a ghost got her: eyes shut tight, cap knocked up
put('lumi_ouch', `
..........111111....
........11nnnnn711..
.111...1nnnnnnn77n1.
1dcd1.1nnnnnmnnnnnn1
1dccd11DDDDDDDDDDDD1
1dddtt1ddcddd1oooooo
1eddtttdcdddcdcdGG11
.1eedd1ddcddGG1GGG1.
1eeedd1edcdcGGG1GG1.
.1eed11edcdcGG1GGGG1
..111..1edcGGGssGG1.
........1ecGGGGqp1..
.........11bGGGG11..
.......1mmDDDDmm1...
......1mm7mmmoonm1..
......1mm7mmmmmnm1..
......1mmmmmmoonm1..
......1nmmmmmmnnm1..`);
// standing, for the title / cast / ending (20×24)
put('lumi_full', `
..........111111....
........11nnnnn711..
.111...1nnnnnnn77n1.
1dcd1.1nnnnnmnnnnnn1
1dccd11DDDDDDDDDDDD1
1dddtt1ddcddd1oooooo
1eddtttdcdddcdcdGG11
.1eedd1ddcddG1111G1.
1eeedd1edcdcGGA7GG1.
.1eed11edcdcGGyAGGG1
..111..1edcGGGssGG1.
........1ecGGGGGq1..
.........11bGGGG11..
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
.11.......111111....
1dd1....11nnnnn711..
1dcd1..1nnnnnnn77n1.
1dccd11nnnnnmnnnnnn1
.1ddtt1DDDDDDDDDDDD1
..1ett1ddcddd1oooooo
...111tdcdddcdcdGG11
......1ddcddGG11GG1.
......1edcdcG1GG1G1.
......1edcdcGGGGGGG1
.......1edcGGGssGq1.
........1ecGGGGpq1..
.........11bGGGG11..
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
// the same blink in the air and standing: rows 7-9 of the head with the eye shut
{ const shut = ['1ddcddGGGGGG1.', '1edcdcG111GG1.', '1edcdcGGGGGGG1'];
  for (const n of ['lumi_jump', 'lumi_full']) S[n + '_blink'] = S[n].map((r, y) => y >= 7 && y <= 9 ? r.slice(0, 6) + shut[y - 7] : r); }
put('life', `
.111111.
1nn7mnn1
1DDDDnn1
1dAGGAd1
1sGGqGs1
.1GGGG1.
..1111..
........`);

/* ---------------- the cart (32×14): a red coaster car with a gold top rail and rivets, Fuwarin painted on its side, a cream 13,
   a chrome-ringed headlamp at the nose and gold hubs (こあ 2026-12-16「トレインのデザインをもう少し書き込んで」) ---------------- */
const CART = [
'.11.............................',
'1nm11111111111111111111111111...',
'1mlmmlmmmmmmlmmmmmmlmmmmmmmmn11.',
'1qpssp111ppppppppppppppppp188111',
'1qppp17771pppDDppDDDppppp18l78q1',
'1qppp71717ppppDrpppDrpppp18ll8q1',
'1qqnn77777qqqqDrqqDDqqqnnn1881q1',
'1qqqq77777qqqqDrqqqDrqqqqqqqqqq1',
'1qqqq7r7r7qqqDDDrDDDrqqqqqqqqE81',
'1rmrrrmrrrmrrrmrrrmrrrmrrrmrrE81',
'.11999911111111111111119999111..',
'..19m8891............19m8891....',
'..1989891............1989891....',
'...11111..............11111.....',
];
const CART1 = [
'.11.............................',
'1nm11111111111111111111111111...',
'1mlmmlmmmmmmlmmmmmmlmmmmmmmmn11.',
'1qpssp111ppppppppppppppppp188111',
'1qppp17771pppDDppDDDppppp18l78q1',
'1qppp71717ppppDrpppDrpppp18ll8q1',
'1qqnn77777qqqqDrqqDDqqqnnn1881q1',
'1qqqq77777qqqqDrqqqDrqqqqqqqqqq1',
'1qqqq7r7r7qqqDDDrDDDrqqqqqqqqE81',
'1rmrrrmrrrmrrrmrrrmrrrmrrrmrrE81',
'.11999911111111111111119999111..',
'..1988m91............1988m91....',
'..1989891............1989891....',
'...11111..............11111.....',
];
put('cart0', CART.join(' '));
put('cart1', CART1.join(' '));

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

/* ---------------- the newer faces (こあ 2026-12-15「ステージごとにギミックや敵キャラを新たに」) ---------------- */
// SPLASHY — a lake ghost that leaps out of the water: a teal droplet body, a fin on its head, a curled tail (12×12)
put('splash0', `
.....11.....
....1yy1....
...1yxxy1...
..1yxxxxy1..
.1yx07x07y1.
.1xx00x00x1.
1yxxxxxxxxy1
1yx7xqqx7xy1
1zyxxqqxxyz1
.1zyyxxyyz1.
..11zzzz11..
....1zz1....`);
put('splash1', `
.....11.....
....1yy1....
...1yxxy1...
..1yxxxxy1..
.1yx07x07y1.
.1xx00x00x1.
1yxxxxxxxxy1
1yx7x11x7xy1
1zyxxxxxxyz1
.1zyyxxyyz1.
..11zzzz11..
...1zz1.....`);
put('splash_lit', `
.....11.....
....1xx1....
...1x77x1...
..1x7777x1..
.1x707707x1.
.1x700700x1.
1x77777777x1
1x777007777x
1yx770077xy1
.1yxx77xxy1.
..11yyyy11..
....1yy1....`.replace(/^(.{12}).*$/gm, '$1'));
// THE SITTER — a portrait ghost that leaves its gilt frame: a pale noble with a powdered wig, a lace ruff, a monocle (16×16)
put('frame0', `
....11111111....
...1E77E77E71...
..1E7777777771..
..17E777777E71..
.1E77711177771..
.17771001700771.
.17771001701771.
.17777117777771.
.177s7711777s71.
.1777771qq77761.
..17777777777761
..1DE7D7E7DE7D1.
.1E7DE7D7ED7E71.
.16777777777661.
.1667667667661..
.1.1661.1661.1..`);
put('frame1', `
....11111111....
...1E77E77E71...
..1E7777777771..
..17E777777E71..
.1E77711177771..
.17771001700771.
.17771001701771.
.17777117777771.
.177s7711777s71.
.17777711177761.
..17777777777761
..1DE7D7E7DE7D1.
.1E7DE7D7ED7E71.
.16777777777661.
..166766766661..
..1.1661.1661.1.`);
put('frame_lit', `
....11111111....
...1E77E77E71...
..1E7777777771..
..17E777777E71..
.1E70077770071..
.17707707707071.
.17700777700771.
.17777777777771.
.177s7700777s71.
.17777700777761.
..17777777777761
..1DE7D7E7DE7D1.
.1E7DE7D7ED7E71.
.16777777777661.
.1667667667661..
.1.1661.1661.1..`);
// DANGLER — an attic spider ghost on its thread: a round violet body with a skull mark, eight legs, glowing eyes (12×12)
put('spider0', `
.....11.....
....1661....
1..166661..1
.1.1w66w1.1.
..1ww11ww1..
11.1pw1p1.11
..1wwwwww1..
.1.1swws1.1.
1..1wssw1..1
..1.1ww1.1..
.1...11...1.
............`);
put('spider1', `
.....11.....
....1661....
...166661...
11.1w66w1.11
..1ww11ww1..
.1.1pw1p1.1.
1.1wwwwww1.1
...1swws1...
.1.1wssw1.1.
1.1.1ww1.1.1
............
............`);
put('spider_lit', `
.....11.....
....1ss1....
1..1ssss1..1
.1.1tsst1.1.
..1tt00tt1..
11.10t10t.11
..1tttttt1..
.1.1sttS1.1.
1..1tsst1..1
..1.1tt1.1..
.1...11...1.
............`.replace(/S/g, 's'));

// COMET — a shooting-star ghost that streaks across the sky: a five-point star with a face (10×10; the tail is drawn by the game)
put('comet0', `
....11....
....1l1...
...1ll1...
1111lll111
1llm0l0ml1
.1lmlllm1.
..1lmqml1.
..1ml1lm1.
.1m1..1m1.
.11....11.`);
put('comet_lit', `
....11....
....1l1...
...17l1...
11117l7111
1l7m0l0m71
.17m7l7m1.
..1lm0ml1.
..1ml1lm1.
.1m1..1m1.
.11....11.`);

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

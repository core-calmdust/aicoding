/* DEMOLITION DROP — sprites. Palette characters from BB.PAL ('.' = clear). Characters face right; the game flips them.
   Hanna is put together from a head, a body and legs so her poses share one face. */
(function () {
'use strict';
const S = {};
const rows = s => s.trim().split(/\s+/);
const put = (name, r) => { S[name] = Array.isArray(r) ? r : rows(r); };
const cat = (...parts) => parts.flatMap(p => Array.isArray(p) ? p : rows(p));
// a sprite turned a quarter (clockwise) — the hammer lying down
const rotR = r => { const h = r.length, w = r[0].length, out = []; for (let x = 0; x < w; x++) { let s = ''; for (let y = h - 1; y >= 0; y--) s += r[y][x]; out.push(s); } return out; };
const flipV = r => r.slice().reverse();

/* ---------------- HANNA (16×20): yellow hardhat, orange ponytail, red shirt, blue overalls, brown boots ---------------- */
const HEAD = `
......111111....
.....1mmmmll1...
....1mmmmmmml1..
....1mmmmmoom1..
...1nmmmmmmmmn1.
..1nnnnnnnnnnnn1
..oo1dddbbbb1b1.
.ooo1ddbbbbb1b1.
.oo.1dbbbbsbcb1.
.o...1bbbbbb11..`;
const HEAD_NOHAT = `
................
......11111.....
.....1ooooo1....
....1ooooooo1...
...1oooooooooo1.
..1oooooooooo1..
..oo1oddbbbb1b1.
.ooo1ddbbbbb1b1.
.oo.1dbbbbsbcb1.
.o...1bbbbbb11..`;
const HEAD_HURT = `
......111111....
.....1mmmmll1...
....1mmmmmmml1..
....1mmmmmmmm1..
...1nmmmmmmmmn1.
..1nnnnnnnnnnnn1
..oo1dddbbb0b01.
.ooo1ddbbbbb0b1.
.oo.1dbbbbb00b1.
.o...1bbbbbb11..`;
const HEAD_JOY = `
......111111....
.....1mmmmll1...
....1mmmmmmml1..
....1mmmmmmmm1..
...1nmmmmmmmmn1.
..1nnnnnnnnnnnn1
..oo1dddbbb101b1
.ooo1ddbbbbbbb1.
.oo.1dbbbbb00b1.
.o...1bbbbbb11..`;
const BODY = `
.....1ppp44p1...
....1bp4444pp1..
...1bb144441bb1.
....1144444411..
.....14444441...
.....14433441...`;
const BODY_GRIP = `
.....1ppp44p1...
....1pp4444pp1..
....1p144441p1..
.....1bb44bb1...
.....14444441...
.....14433441...`;
const BODY_SWING = `
.....1ppp44p1...
....1pp4444pbb1.
....1p144441bb1.
....1144444411..
.....14444441...
.....14433441...`;
const BODY_UP = `
..1bb1pp44p1bb1.
...1bp4444pb1...
....1144441.....
....1144444411..
.....14444441...
.....14433441...`;
const LEG_STAND = `
.....144111441..
.....1441.1441..
....1eee1.1eee1.
....11111.11111.`;
const LEG_RUN_A = `
....1441..1441..
...1441....1441.
..1eee1....1eee1
..11111....11111`;
const LEG_RUN_B = `
.....1444441....
......14441.....
.....1eeee1.....
.....111111.....`;
const LEG_JUMP = `
....1441.1441...
...1eee1.1eee1..
...11111.11111..
................`;
const LEG_SQUAT = `
....11441144 1..`.replace(' ', '1');
put('h_stand', cat(HEAD, BODY, LEG_STAND));
put('h_run1', cat(HEAD, BODY, LEG_RUN_A));
put('h_run2', cat(HEAD, BODY, LEG_RUN_B));
put('h_jump', cat(HEAD, BODY_UP, LEG_JUMP));
put('h_fall', cat(HEAD, BODY, LEG_JUMP));
put('h_pound', cat(HEAD, BODY_GRIP, LEG_JUMP));
put('h_wind', cat(HEAD, BODY_UP, LEG_JUMP));
put('h_swing', cat(HEAD, BODY_SWING, LEG_STAND));
put('h_swingA', cat(HEAD, BODY_SWING, LEG_RUN_A));
put('h_hurt', cat(HEAD_HURT, BODY_UP, LEG_JUMP));
put('h_joy', cat(HEAD_JOY, BODY_UP, LEG_STAND));
put('h_bare', cat(HEAD_NOHAT, BODY, LEG_STAND));
put('h_bare1', cat(HEAD_NOHAT, BODY, LEG_RUN_A));
put('h_bare2', cat(HEAD_NOHAT, BODY, LEG_RUN_B));
put('h_bareJ', cat(HEAD_NOHAT, BODY_UP, LEG_JUMP));
put('h_bareF', cat(HEAD_NOHAT, BODY, LEG_JUMP));
put('h_bareP', cat(HEAD_NOHAT, BODY_GRIP, LEG_JUMP));
put('h_bareS', cat(HEAD_NOHAT, BODY_SWING, LEG_STAND));
void LEG_SQUAT;

/* ---------------- the hammer, BIG BETTY: head up (as carried), lying (swung), head down (the pound) ---------------- */
const HAM = rows(`
11111111
17788881
18888891
18888891
19999991
11111111
...1d1..
...1d1..
...1e1..
...1d1..
...1d1..
...1e1..
...1d1..
...111..`);
put('ham_up', HAM);
put('ham_side', rotR(HAM));
put('ham_down', flipV(HAM));
put('hat', `
...1111...
..1mmll1..
.1mmmmml1.
1nnnnnnnn1
.11111111.`);

/* ---------------- KRUSH's crew ---------------- */
put('goon1', `
....111111....
...1nnnlln1...
..1nnnnnnnn1..
.11oooooooooo1
.1bbbbbbb10b1.
.1bbbbbbbbbbb1
.1b99999999b1.
..1999177991..
...11111111...
..1vvvvvvvvv1.
.1vvvv7vvvvvv1
1bvvvvvvvvvvb1
1b1uuuuuuuu1b1
..1999999991..
..1999119991..
..1991..1991..
.1eee1..1eee1.
.11111..11111.`);
put('goon2', `
....111111....
...1nnnlln1...
..1nnnnnnnn1..
.11oooooooooo1
.1bbbbbbb10b1.
.1bbbbbbbbbbb1
.1b99999999b1.
..1999177991..
...11111111...
..1vvvvvvvvv1.
.1vvvv7vvvvvv1
1bvvvvvvvvvvb1
1b1uuuuuuuu1b1
..1999999991..
..1999119991..
...19911991...
..1eee11eee1..
..1111111111..`);
put('goon_daze', `
..............
....111111....
...1nnnlln1...
..1nnnnnnnn1..
.11oooooooooo1
.1oooooooooo1.
.1b99999999b1.
..1999100991..
...11111111...
..1vvvvvvvvv1.
.1vvvv7vvvvvv1
1bvvvvvvvvvvb1
1b1uuuuuuuu1b1
..1999999991..
..1999119991..
..1991..1991..
.1eee1..1eee1.
.11111..11111.`);
put('goon_flat', `
.....111111.....
...11nnnnnn11...
..1oooooooooo1..
.1bbbb0bb0bbbb1.
1vvvvvvvvvvvvvv1
1111111111111111`);
put('goon_fly', `
..1b1......1b1
..1bb1....1bb1
...1vvvvvvvv1.
...1vvvv7vvv1.
....1vvvvvv1..
.....111111...
...1bbbbbbb1..
..1bb0bb0bbb1.
..1b9917799b1.
...1999999 1..
....11111111..
...1oooooooo1.
...1nnnnnnnn1.
....11111111..`.replace(' ', '9'));
put('rat1', `
.....11...
...11991..
.119999901
1999999999
t19999991.
..1s1.1s1.`);
put('rat2', `
.....11...
...11991..
.119999901
1999999999
t19999991.
.1s1...1s1`);
put('rat_flat', `
..........
..........
.111111...
199999901s
1111111111
..........`);
put('welder', `
....11111.....
...1999991....
..199999991...
..19CCCCC91...
..19CBBBC91...
..199999991...
...1999991....
...11bbb11....
..1FFFFFFF1...
.1bFFFFFFFb1..
1bbFFFFFFFbb11
1b1FFFFFFF1888
..1FFFFFFF1.1.
..199111991...
..1991.1991...
.1eee1.1eee1..
.11111.11111..`);
put('welder_hot', `
....11111.....
...1999991....
..199999991...
..19lllll91...
..19lmmml91...
..199999991...
...1999991....
...11bbb11....
..1FFFFFFF1...
.1bFFFFFFFb1..
1bbFFFFFFFbb1l
1b1FFFFFFF1888
..1FFFFFFF1.1.
..199111991...
..1991.1991...
.1eee1.1eee1..
.11111.11111..`);
put('tinbot1', `
.....1.....
....1p1....
.....1.....
..1111111..
.188888881.
.187pp7881.
.188888881.
.191919191.
..1111111..
.18888888 1
.1999999 91
..1.....1..
.111...111.`.replace(/ /g, '8'));
put('tinbot2', `
.....1.....
....1q1....
.....1.....
..1111111..
.188888881.
.1887pp781.
.188888881.
.191919191.
..1111111..
1888888881.
19999999991
.1.......1.
111.....111`);
put('dozy1', `
........11111.......
.......1AAAAA1......
.......1AxxxA1......
.......1AAAAA1......
1....111mmmmm111....
11..1mmmmmmmmmmm1...
181.1mmmmm1mmmmm1...
1881mmmmmmmmmmmmm1..
18881111111111111...
1888199999999999991.
1881191919191919191.
181.19999999999991..
11...1111111111111..`);
put('dozy2', `
........11111.......
.......1AAAAA1......
.......1AxxxA1......
.......1AAAAA1......
1....111mmmmm111....
11..1mmmmmmmmmmm1...
181.1mmmmm1mmmmm1...
1881mmmmmmmmmmmmm1..
18881111111111111...
1888199999999999991.
1881119191919191911.
181.19999999999991..
11...1111111111111..`);

/* ---------------- the tenants (12×18): tinted per stage by the game ---------------- */
put('tenant', `
....1111....
...1dddd1...
..1dddddd1..
..1dbbbbd1..
..1b0bb0b1..
..1bbbbbb1..
...1bccb1...
....1111....
..1ssssss1..
.1sssssssss1
1bss7ss7ssb1
1b1ssssss1b1
..1ssssss1..
..1ssssss1..
..1bb11bb1..
..1bb1.1bb1.
.1ee1..1ee1.
.1111..1111.`);
put('tenant_joy', `
1b1.1111.1b1
1bb1dddd1bb1
.1ddddddd11.
..1dbbbbd1..
..1b1bb1b1..
..1bbbbbb1..
...1b00b1...
....1111....
..1ssssss1..
..1ssssss1..
..1ss7ss71..
..1ssssss1..
..1ssssss1..
..1ssssss1..
..1bb11bb1..
..1bb1.1bb1.
.1ee1..1ee1.
.1111..1111.`);
put('tenant_run', `
....1111....
...1dddd1...
..1dddddd1..
..1dbbbbd1..
..1b0bb0b1..
..1bbbbbb1..
...1b00b1...
....1111....
..1ssssss1..
.1sssssssss1
1bss7ss7ssb1
1b1ssssss1b1
..1ssssss1..
..1ssssss1..
...1bb1bb1..
..1bb1..1bb1
.1ee1....1ee
.1111....111`);
put('cat1', `
.1.....1..
1s1...1s1.
1771117771
1707777071
1777s77771
.17777771.
1777777771
17171717 1
.11.11.11.`.replace(' ', '7'));
put('cat2', `
.1.....1..
1s1...1s1.
1771117771
1777777771
17101101 1
.17777771.
1777777771
17171717 1
.11.11.11.`.replace(/ /g, '7'));

/* ---------------- things ---------------- */
put('cash', `
...11...
..1mm1..
.1mmmm1.
1mm0mmm1
1m0mm0m1
1mm0mmm1
1mmmmmm1
.111111.`);
put('jack', `
..1111..
.1oooo1.
..1991..
..1991..
.111111.
1nnnnnn1
1n1nn1n1
1nnnnnn1
11111111`);
put('mega', `
.111111.
1qqqqqq1
1p7p7pq1
1p777pq1
1p7p7pq1
1qqqqqq1
1mmmmmm1
1qqqqqq1
.111111.`);
put('bomb', `
....1.1...
.....1....
...11111..
..1qqqqq1.
.1qq7qqqq1
.1q7qqqqq1
.1qqqqqqq1
.1qqqqqqq1
..1qqqqq1.
...11111..`);
put('spark', `
.l.
lml
.l.`);
put('star', `
..l..
.lml.
lmmml
.lml.
..l..`);
put('brick', `
11111111
1oooooo1
1o1oo1o1
1oooooo1
11111111`);
put('chunk', `
.1111.
1989891
.19891
..111.`.replace('1989891', '198981'));

/* ---------------- MR. KRUSH: top hat with a red band, grey hair, a steep V of brows over slit eyes, a gold monocle, a walrus mustache over a lopsided gold-tooth smirk, a pinstripe suit, a gold tie ----------------
   Drawn already shaded (left lit), so the automatic shading below leaves them alone.
   kr_bust/kr_mad (76×96): the story pictures; kr_mini/kr_mini_hurt (17×22): the boss dome and his portrait. */
put('kr_bust', [
  '............................................................................',
  '.......................111111111111111111111111111111.......................',
  '......................13333333333333333333333333222221......................',
  '......................1333332222222222222222222111111.......................',
  '......................133343222222222222222222211111........................',
  '......................133345222222222222222222211111........................',
  '......................133345222222222222222222211111........................',
  '......................133345222222222222222222211111........................',
  '......................133345222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................1333332222222222222222222111111.......................',
  '......................13pppppppppppppppppppppppprrrrr1......................',
  '......................13qqqqqqqqqqqqqqqqqqqqqqqqrrrrr1......................',
  '......................13qqqqqqqqqqqqqqqqqqqqqqqqrrrrr1......................',
  '......................13rrrrrrrrrrrrrrrrrrrrrrrrrrrrr1......................',
  '.................1111113333333333333333333333333331111......................',
  '...............113333333333333333333333333333333331111111111................',
  '..............122222222222222222222222222222222222111111111111..............',
  '...............112222222222222222222222222222222221111111111................',
  '...............1DDDDDDD882222222222222222222222222199EEEEEEE1...............',
  '...............1EDEEEEE88ccccccccccccccccccccccdddd99888888E1...............',
  '...............1DEE8E88EEcccccccccccccccccccccccddd988998988E1..............',
  '...............1EEE8E9988EEaaaaaaaabbbbbbbbbbbbbcc88999989881...............',
  '...............1EE88E119988EEEaaaaaabbbbbbbbbbb888999911899881..............',
  '................1E8E8881199888EEaaaabbbbbbbbb8899999119998911...............',
  '................1E8E8E88a1199988Eaaaabbbbbbb89lln911999898981...............',
  '................1EEE8E88aaa1119988aaadbdbbb9ll911nmc99989881................',
  '.................1EE8E88aaaaaa119988adcdb99l771bbbcm99989881................',
  '................111E8E88a11111dd1199adcdb9nl7dd1111m99889111................',
  '...............1bbbb8E8aa1D1vD111111cabcd1m111vDDDD1m9889dcc1...............',
  '..............1bbbbbEE8adaE1eEEEaaaaaabcbbmbE1eEEEbcm988ddccc1..............',
  '.............1bbbbbbb88acacccccccaaabbbbbbmbccccccccm99ddddccc1.............',
  '.............1bbbbcbbbaaacacccccaaaaaabbbbmmbdddddbmmcccdddccc1.............',
  '.............1bbbcbbbbbaacaaaaaaaaaa7Dabbbcmmbbbbbbmccccddddcc1.............',
  '.............1bbbcbbbbbacaaaaaaaabaaaaabbbcdmmbbbmmcdnccddddcc1.............',
  '.............1bbbcbbbbbacaaaaaaaabbbabbbbccdbbmmmbccdcccddddcc1.............',
  '.............1bbbcbbbbaaaaaaaaaabcbbbbbbccdddbbbbbccccmcddddcc1.............',
  '.............1bbbcbbE8aaaaaaabbbbbbbbbbccddbbbbbbbccccc98dddcc1.............',
  '.............1bbbbbDbaaaaaaacbbbbbdcccccddbdbbbbdccccccmd8ddcc1.............',
  '..............1bbbbDbbaaaaaacbDDDDDDDD9DDDDD88bbdccccccddEddc1..............',
  '...............1bbbbEbbaaaD8DDD8EEE8EE9EEE9E8898889dcccdnddd1...............',
  '................1bbbbEb99888EE88EE88EE9EEE99889988dd9cd8ddd1................',
  '................1bbbbbbbb988888EEE8EEE9EEEE98889ee9dccddmdd1................',
  '................1bbbbbbbbbc999888888889888888eeeEcdddcddddd1................',
  '.................1bbbbbbbbcbb999999999999eeeeEEEecdcdddddn1.................',
  '.................1bbbbbbbbbbbeeeeebbbeeeelnEDEEeccccdddddm1.................',
  '.................1bbbbbbbbbbbbbbbeeeeDDDEmmDDeecccccdddddd1.................',
  '..................1bbbbbbbbbbbbbddddddDDDeeeeccccccddddddn1.................',
  '...................1bbbbbbbbbbbbbbbbbeeeebccccccccdddddd11..................',
  '...................1bbbbbbbbbbbbbbddddddddddddcccddddddd1m1.................',
  '....................1bbbbbbbbbbbbbbaaaaaaaacccccddddddd1.1..................',
  '.....................1bbbbbbbbbbbbbbbccccccccccddddddd1.1n1.................',
  '......................1ccbbbbbbbbccccccccccccdddddddd1..1m1.................',
  '.......................1ccccccccccccccccccccdddddddd1...11..................',
  '........................1ccccccccccccccccdddddddddd1...1n1..................',
  '.........................11cccccccccccddddddddddd11.....1...................',
  '...........................1ccccccdddddddddddddd1......1m1..................',
  '.........................111dddddddddddddddddddd111.....1...................',
  '........................1D77ccccccddddddddccccccEE81...1n1..................',
  '.......................111D7bbbbccccccccccccccccE81111111...................',
  '....................111111DDbbbbcccccccccccccccc8E33333m111.................',
  '.................11111111224333317DDDDDDDDEE111113333333333111..............',
  '..............11111111222433333177mllmmmmDEE111111123333333333111...........',
  '...........11111111222224333333177mmmmmmmDEEE111111122233333333331111.......',
  '.......111111111222222433333331D77DmmmmmDDEE81111111112222333333333331......',
  '......1444444444444224333333331DD7DmmmmmDnE8DE1111111112233333333333331.....',
  '.....1444444444444444333333331DDDD7DDDDDnD8DEEE1111111113333333333333331....',
  '....11444444444444433333333331DDDDDmlmmmnDDDEEE11111111111343333433334331...',
  '...111144444444444331333333313DDDDDmlmmmnDDDEE2211111111211433334333343331..',
  '..1111112322223222243133333313DDDDDmlmmmnDDEEE22111111121223222232223433331.',
  '.111111222222222224333133331222DDDDmlnnnnDDEE2222111112111222222222223333331',
  '.111112223222232243333313312232DDDDmlnnnnDDEE2222111121111132222322223333331',
  '.1111122232222324333psq333122322DDDmlmmmnDEE32222311111111112222322223233331',
  '.1111122232222324333ppqr31222322DDDmlmmmnDEE32222311111111112222322223233331',
  '.1111122222222243333qqr3312222222DDmlmmmnDE222222221111111111222222222233331',
  '.11111222322224333333i33122223222DDmlmmmnEE232222322111111111122322223233331',
  '.1111122232222433333i3h31222232222DmlnnnnE2232222322111111111122322223233331',
  '.111112223222433333333313222232222DmlnnnnE2232222322211111111112322223233331',
  '.111112222222433333333312222222222mmlmmmn2222222222221111111l112222222233331',
  '.111112223224333333333123222232222mlmmmmmn223222232222111111m111322223233331',
  '.111112223224333333331223222232222mlmmmmmn22322n23222211111n1111322223233331',
  '.111112223243333333331223222232222mlmmmmmn223222mn2222311nm11111122223233331',
  '.111112222243333333312222222222222mlnnnnnn22222222m22221m1111111122222233331',
  '.111112223433333333312223222232222mlnnnnnn223222232nmnmn11111111112223233331',
  '.111112223433333333122223222232222mlmmmmmn2232222322223211111111112223233331',
  '.111112224333333333122223222232222mlmmmmmn2232222322223221111111111223233331',
  '.111112243333333331222222222222222mlmmmmmn2222222222222222111111111122233331',
  '.111112243333333331322223222232222mlmmmmmn2232222322223222111111111123233331',
  '.111112433333333312322223222232222mlnnnnnn2232222322223222211111111113233331',
  '.111112223222232222322223222232222mlnnnnnn2232222322223222232222322223233331',
]);
put('kr_mad', [
  '............................................................................',
  '.......................1111111111111.1111111111111111.......................',
  '......................1333333EDDDEEE143333333333222221......................',
  '......................133333888D888881442222222111111.......................',
  '......................133343288888882221422221111111........................',
  '......................133345222282222222144211211111........................',
  '......................133345222282222222221122211111........................',
  '......................133345222282222222222222211111........................',
  '......................133345222282222222222222211111........................',
  '......................133343222282222222222222211111........................',
  '......................1333432222E2222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................133343222222222222222222211111........................',
  '......................1333332222222222222222222111111.......................',
  '......................13pppppppppppppppppppppppprrrrr1......................',
  '......................13qqqqqqqqqqqqqqqqqqqqqqqqrrrrr1......................',
  '......................13qqqqqqqqqqqqqqqqqqqqqqqqrrrrr1......................',
  '......................13rrrrrrrrrrrrrrrrrrrrrrErrrrrr1......................',
  '.................1111113333333333333333333EDDDDDEEE111......................',
  '...............11333333E333333333333333338888D88888811111111................',
  '..............1222222DDDEE222222222222222288888888811111111111..............',
  '...............1122288D8888222222222222222222282281111111111................',
  '...............1DDDDD88888222222222222222222222228199EEEEEEE1...............',
  '...............1EDEEEEE88ccccccccccccccccccccccdd8d99888888E1...............',
  '...............1DEE8E88EEcccccccccccccccccccccccd8d988998988E1..............',
  '...............1EEE8E9988EEaaaaaaaabbbbbbbbbbbbbcE88999989881...............',
  '...............1EE88E119988EEEaaaaaabbbbbbbbbbb888999911899881..............',
  '................1E8E8881199888EEaaaabbbbbbbbb8899999119998911...............',
  '................1E8E8E88a1199988Eaaaabbbbbbb89999911999898981...............',
  '................1EEE8E88aaa1119988aaadbdbbb9999111cc99989881................',
  '.................1EE8E88aacccc119988cdcdc999911ccccc99989881................',
  '................111E8E88ab1111111b99adcdb99c1111111c99889111................',
  '...............1bbbb8E8aa1DDDrDDD111cabcd111DDDrDDD1c9889dcc1...............',
  '..............1bbbbbEE8ad1DDD1DDD1aaaabcbbb1DDD1DDD1d988ddccc1..............',
  '.............1bbbbbbb88acbEDDDDDEbaabbbbbbbcEDDDDDEcc99ddddccc1.............',
  '.............1bbbbcbbbaaaccdddddccaaaabbbbbccdddddccccccdddccc1.............',
  '.............1bbbcbbbbbaacaaaaaaaaaa7Dabbbcbbbbbbbbdccccddddcc1.............',
  '.............1bbbcbbbbbacaaaaaaaabaaaaabbbcdbbbbbbbcdcccddddcc1.............',
  '.............1bbbcbbbbbacaaaaaaaabbbabbbbccdbbbbbbccEcccddddcc1.............',
  '.............1bbbcbbbbaaaaaaaaaabcbbbbbbccdddbbbbbcDEEccddddcc1.............',
  '.............1bbbcbbE8aaaaaaabbbbbbbbbbccddbbbbbbbcDEEc98dddcc1.............',
  '.............1bbbbbDbaaaaaaacbbbbbdcccccddbdbbbbdc8D888dd8ddcc1.............',
  '..............1bbbbDbbaaaaaacbDDDDDDDD9DDDDD88bbdcc888cddEddc1..............',
  '...............1bbbbEbbaaaD8DDD8EEE8EE9EEE9E8898889888cd8ddd1...............',
  '................1bbbbEb99888EE88EE88EE9EEE99889988998cd8ddd1................',
  '................1bbbbbbbb988888EEE8EEE9EEEE988898999ccddddd1................',
  '................1bbbbbbbbbc9998888888898888888999cdcccddddd1................',
  '.................1bbbbbbbbcbb999991111111119999cccdccddddd1.................',
  '.................1bbbbbbbbbbbbbbbDDDEDDDmDDEbcccccccdddddd1.................',
  '.................1bbbbbbbbbbbbbb1eeeeeeeeeee1cccccccdddddd1.................',
  '..................1bbbbbbbbbbbb1eeeeeeeeeeeee1cccccdddddd1..................',
  '...................1bbbbbbEbbbb1eeeeeeeeeeeee1ccccdddddd1...................',
  '...................1bbbbbDEEbbb1eeeeeeeeeeeee1cccddddddd1...................',
  '....................1bbb8D888bbb1eeerrrrreee1cccddddddd1....................',
  '.....................1bbb888bbbbb1qqppppqqq1cccddddddd1.....................',
  '......................1ccb8bbbbbbc111111111ccdddddddd1......................',
  '.......................1ccccccccccccccccccccdddddddd1.......................',
  '........................1ccccccccccccccccdddddddddd1........................',
  '.........................11cccccccccccddddddddddd11.........................',
  '...........................1ccccccdddddddddddddd1...........................',
  '.........................111dddddddddddddddddddd111.........................',
  '........................1D77ccccccddddddddccccccEE81........................',
  '.......................111D7bbbbccccccccccccccccE8111111....................',
  '....................111111DDbbbbcccccccccccccccc8E333333111.................',
  '.................11111111224333317DDDDDDDDEE111113333333333111..............',
  '..............11111111222433333177mllmmmmDEE111111123333333333111...........',
  '..........1111E1111222224333333177mmmmmmmDEEE111111122233333333331111.......',
  '.......111EEDDDEEEE222433333331D77DmmmmmDDEE81111111112222333333333331......',
  '......144EEDDDDDEEEE24333333331DD7DmmmmmDnE8DE1111111112233333333333331.....',
  '.....1448888DDD888888333333331DDDD7DDDDDnD8DEEE1111111113333333333333331....',
  '....11444888888888883333333331DDDDDmlmmmnDDDEEE1111111111134E333433334331...',
  '...111144488888888831333333313DDDDDmlmmmnDDDEE221111111EEDDDDDEEEE33343331..',
  '..1111112322228222243133333313DDDDDmlmmmnDDEEE22111111EEEDDDDDEEEEE23433331.',
  '.111111222222222224333133331222DDDDmlnnnnDDEE222211118888DDDDD88888823333331',
  '.111112223222232243333313312232DDDDmlnnnnDDEE2222111128888888888888223333331',
  '.1111122232222324333psq333122322DDDmlmmmnDEE32222311111888888888882223233331',
  '.1111122232222324333ppqr31222322DDDmlmmmnDEE32222311111111118222322223233331',
  '.1111122222222243333qqr3312222222DDmlmmmnDE222222221111111111222222222233331',
  '.11111222322224333333i33122223222DDmlmmmnEE232222322111111111122322223233331',
  '.1111122232222433333i3h31222232222DmlnnnnE2232222322111111111122322223233331',
  '.111112223222433333333313222232222DmlnnnnEE232222322211111111112322223233331',
  '.111112222222433333333312222222222mmlmmEDDDEEE22222221111111l112222222233331',
  '.111112223224333333333123222232222mlmm888D888882232222111111m111322223233331',
  '.111112223224333333331223222232222mlmmm88888882n23222211111n1111322223233331',
  '.111112223243333333331E23222232222mlmmmmmn823222mn2222311nm11111122223233331',
  '.111112222243333333EDDDEEE22222222mlnnnnnn22222222m22221m1111111122222233331',
  '.11111222343333333EDDDDDEEE2232222mlnnnnnn223222232nmnmn11111111112223233331',
  '.1111122234333333888DDD88888232222mlmmmmmn2232222322223211111111112223233331',
  '.111112224333333338888888882232222mlmmmmmn2232222322223221111111111223233331',
  '.111112243333333331888888822222222mlmmmmmn2222222222222222111111111122233331',
  '.111112243333333331322823222232222mlmmmmmn2232222322223222111111111123233331',
  '.111112433333333312322223222232222mlnnnnnn2232222322223222211111111113233331',
  '.111112223222232222322223222232222mlnnnnnn2232222322223222232222322223233331',
]);
put('kr_mini', [
  '....111111111....',
  '....142222221....',
  '....132222221....',
  '....132222211....',
  '....1ppppppq1....',
  '.122222222222221.',
  '..1111111111111..',
  '.1DEccccccccc891.',
  '.1E899cbbbc99891.',
  '.1E8a191d191c891.',
  '.1bba1Dbcc1Dddc1.',
  '.1bbcca7bdcdddc1.',
  '.1bEDEEede889dc1.',
  '.1E8EEEE98888991.',
  '..1b98999998ed1..',
  '..1bceeeDmDDed1..',
  '...1bcdddddcd1...',
  '...1abbbbccdd1...',
  '..11D1ddddd1E11..',
  '.1343D7mmn7E1221.',
  '1344331DmnE122221',
  '134q3431m12222221',
]);
put('kr_mini_hurt', [
  '....111111111....',
  '....142211221....',
  '....13221.121....',
  '....132222211....',
  '....1ppppppq1....',
  '.122222222222221.',
  '..1111111111111..',
  '.1DEccccccccc891.',
  '.1E899cbbbc99891.',
  '.1E8a191d191c891.',
  '.1bbD1DabcD1Ddc1.',
  '.1bbcca7bdcdddc1.',
  '.1bEDEEede889dc1.',
  '.1E8EEEE98888991.',
  '..1b98e111e89d1..',
  '..1bc1eqqqe1cd1..',
  '...1bc1ppp1cd1...',
  '...1abc111cdd1...',
  '..11D1ddddd1E11..',
  '.1343D7mmn7E1221.',
  '1344331DmnE122221',
  '134q3431m12222221',
]);

/* ---------------- shading: light from above and from the front ----------------
   Every sprite is outlined in '1'. A pixel whose upper neighbour is the outline (or clear) takes the lighter step of
   its colour, one whose lower or back neighbour is takes the darker step: the drawn flats get a rim light and a shade
   side, as a pixel artist would put in by hand. A few hand-placed pixels (eyes, glints) are left alone by RAMP. */
const RAMP = {   // colour: [lighter, darker]
  m: ['l', 'n'], l: ['7', 'm'], n: ['m', 'o'], o: ['n', 'd'], 4: ['5', '3'], 3: ['4', '2'], 5: ['6', '4'], b: ['a', 'c'], c: ['b', 'd'],
  p: ['s', 'q'], q: ['p', 'r'], s: ['7', 't'], t: ['s', 'u'], e: ['d', 'f'], d: ['c', 'e'], v: ['w', 'H'], u: ['t', 'v'], w: ['6', 'v'],
  9: ['8', '2'], 8: ['E', '9'], E: ['D', '8'], F: ['E', 'e'], y: ['x', 'z'], z: ['y', 'A'], x: ['7', 'y'], A: ['z', 'I'], C: ['B', 'i'],
  h: ['g', 'i'], i: ['h', 'j'], r: ['q', 'f'], G: ['a', 'c'], D: ['7', 'E'], 7: ['7', 'E'],
};
const NOSHADE = { spark: 1, star: 1, ham_up: 1, ham_side: 1, ham_down: 1, kr_bust: 1, kr_mad: 1, kr_mini: 1, kr_mini_hurt: 1 };
function shade(rows) {
  const h = rows.length, w = rows[0].length, at = (x, y) => (y < 0 || y >= h || x < 0 || x >= w) ? '.' : rows[y][x];
  const edge = c => c === '.' || c === '1' || c === '0';
  return rows.map((row, y) => row.split('').map((c, x) => {
    const R2 = RAMP[c]; if (!R2) return c;
    const up = edge(at(x, y - 1)), dn = edge(at(x, y + 1)), lf = edge(at(x - 1, y)), rt = edge(at(x + 1, y));
    if (dn && !up) return R2[1];
    if (up && !dn) return R2[0];
    if (lf && !rt && !dn) return R2[0];
    if (rt && !lf) return R2[1];
    return c;
  }).join(''));
}
for (const k in S) if (!NOSHADE[k]) S[k] = shade(S[k]);

window.WreckSprites = S;
})();

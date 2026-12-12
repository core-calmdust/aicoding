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
const NOSHADE = { spark: 1, star: 1, ham_up: 1, ham_side: 1, ham_down: 1 };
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

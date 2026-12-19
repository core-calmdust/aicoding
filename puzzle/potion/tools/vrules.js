/* まぜまぜポーション — the variant rules as generator settings (gen-variants.js, gen-daily-var.js, the tutorial boards).
   lim 手数せいげん (the shortest + slack pours at most) · size いろいろなびん (bottles of 3 to 6 layers) · one ひとしずく (one layer a pour)
   · time タイムアタック (a time limit) · mix まぜこぜ (sizes and a limit together) */
'use strict';
// the sizes of いろいろなびん: one bottle a colour (4 to 6 layers), one or two small ones (3), and an empty one at the end
const cpGen = K => R => { const c = []; for (let i = 0; i < K; i++) c.push([4, 4, 5, 5, 6][Math.floor(R() * 5)]); const sm = 1 + Math.floor(R() * 2); for (let i = 0; i < sm; i++) c.push(3); c.push(4 + Math.floor(R() * 2)); return c; };
const RULE = {
  lim: K => ({ K, c: 4, e: 2 }),
  size: K => ({ K, c: 4, cpGen: cpGen(K) }),
  one: K => ({ K, c: 4, e: 2, one: 1 }),
  time: K => ({ K, c: 4, e: 2 }),
  mix: K => ({ K, c: 4, cpGen: cpGen(K) }),
};
// what goes on the packed puzzle after it is built: the pour limit, the time limit
function finish(k, J, step) {
  const o = { b: J.b, o: J.o, d: J.d, q: J.q, kk: J.kk };
  if (J.cp) o.cp = J.cp; if (J.one) o.one = 1;
  if (k === 'lim' || k === 'mix') o.lim = J.o + [3, 2, 2, 1][Math.min(3, step)];
  if (k === 'time') o.tl = Math.max(20, Math.round((8 + J.o * [3.2, 2.8, 2.5, 2.2][Math.min(3, step)]) / 5) * 5);
  return o;
}
const uses = (k, J) => k === 'size' || k === 'mix' ? !!J.cp && new Set(J.cp).size >= 2 : k === 'one' ? !!J.one : true;
module.exports = { RULE, finish, uses, cpGen };

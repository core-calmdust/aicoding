/* BITBOX attract demos: the lettering over each game's demo play (js/demo.js), in the game's own look — like its stage
   cards and the screens between stages (claude/bitbox-spec.md §2/§3, こあ2 2026-12-12「DEMO PLAYの文字色が全部一緒なので、
   ゲームによってデザインを変えて」「DEMONSTRATIONの文字列で出ることが多い印象」). The words are arcade English for every
   language: DEMONSTRATION at the top, PUSH START at the bottom.
   BB.demo.looks[id](w, h, t): draws onto the current D context over the game's own picture (t: the demo's frame count).
   A game without one gets the plain look (_). They are drawn on every demo picture (30 a second on each cabinet in view),
   so the still parts are baked once into a canvas (bake) and the letters come from BBCard's glyph cache: a look costs a
   handful of drawImage calls and a few rects (measured with the demo: under 0.1 ms). New games add their own here. */
(function () {
'use strict';
const K = window.BBCard, D = BB.D, R = (x, y, w, h, c) => D.rect(x, y, w, h, c);
const WORD = 'DEMONSTRATION', PUSH = 'PUSH START';
const baked = new Map();
// a still piece drawn once into a canvas of w×h (fn draws at 0,0 with D) and kept
function bake(key, w, h, fn) {
  let cv = baked.get(key); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const o = D.use(cv.getContext('2d')); try { fn(w, h); } finally { D.use(o); }
  baked.set(key, cv); return cv;
}
const put = (cv, x, y) => D.g.drawImage(cv, Math.round(x), Math.round(y));
const blink = t => (t >> 4) & 1;

const looks = {
  // the plain one: white letters with a gold shadow (SHADOWPLAY's own demo has these)
  _(w, h, t) {
    if ((t >> 5) & 1) K.big(WORD, w / 2, 40, { a: 'c', s: 2, fill: ['7'], sh: 'm', sd: 1 });
    K.big(PUSH, w / 2, h - 26, { a: 'c', s: 1, fill: [blink(t) ? 'm' : '7'], sh: '0', sd: 1 });
  },

  // PETTANTAN! — a hanging scroll of washi under the moon: wooden rollers, vermilion rules, ink letters and the red seal;
  // PUSH START in gold between two skewers of dango
  mochi(w, h, t) {
    const st = { s: 2, fill: ['f'], lo: '1' }, tw = K.w(WORD, st), bw = tw + 34, bh = 26, x = (w - bw) >> 1, y = 32;
    put(bake('mochi-scroll', bw + 12, bh + 6, (W) => {
      K.dith(6, 3, bw, bh, '9', 16); R(6, 3, bw, bh, 'D'); K.dith(6, 3, bw, bh, 'E', 5);
      R(9, 6, bw - 6, 1, 'q'); R(9, bh - 1, bw - 6, 1, 'q');
      for (const yy of [0, bh + 3]) { R(2, yy, bw + 8, 3, 'e'); R(2, yy, bw + 8, 1, 'd'); R(0, yy, 2, 3, 'n'); R(bw + 10, yy, 2, 3, 'n'); }
      // the seal: a vermilion square with a white mark
      const sx = bw - 14, sy = 9; R(sx, sy, 12, 12, 'q'); R(sx + 1, sy + 1, 10, 10, 'p'); R(sx + 3, sy + 3, 6, 1, 'D'); R(sx + 5, sy + 3, 2, 6, 'D'); R(sx + 3, sy + 8, 6, 1, 'D');
    }), x - 6, y - 3);
    // a little sway of the paper: the ink letters breathe with the moonlight
    K.big(WORD, x + 6, y + 6, st);
    if (blink(t)) {
      const ps = { s: 1, fill: ['l', 'm'], ol: 'e' }, pw = K.w(PUSH, ps), py = h - 26;
      K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
      for (const dx of [-pw / 2 - 18, pw / 2 + 6]) {
        const cx = Math.round(w / 2 + dx); R(cx - 1, py + 3, 14, 1, 'F');
        ['s', 'D', 'h'].forEach((c, i) => { K.disc(cx + 2 + i * 4, py + 3, 2, c); });
      }
    }
  },

  // GHOST TRAIN — a fairground sign of light bulbs on a dark red board hung on chains; the bulbs round the edge chase,
  // the letters are bulbs too; PUSH START on an ADMIT ONE ticket
  ghost(w, h, t) {
    const lit = { s: 2, bulb: 1.9, fill: ['l'], hi: 'D', ol: 'n' }, hot = { s: 2, bulb: 1.9, fill: ['D'], ol: 'l' };
    const tw = K.w(WORD, lit), bw = tw + 22, bh = 28, x = (w - bw) >> 1, y = 30;
    put(bake('ghost-board', bw, bh + 10, () => {
      R(18, 0, 1, 10, '9'); R(bw - 19, 0, 1, 10, '9');
      for (let k = 0; k < 10; k += 3) { R(17, k, 3, 2, '8'); R(bw - 20, k, 3, 2, '8'); }
      R(0, 10, bw, bh, '0'); R(1, 11, bw - 2, bh - 2, 'r'); R(3, 13, bw - 6, bh - 6, 'q'); K.dith(3, 13, bw - 6, bh - 6, 'r', 8);
      R(1, 11, bw - 2, 1, 'n'); R(1, bh + 8, bw - 2, 1, 'e');
    }), x, y - 10);
    // the chase: every third bulb lit, stepping round
    const ph = (t >> 2) % 3; let i = 0;
    for (let bx = x + 4; bx < x + bw - 2; bx += 6, i++) for (const by of [y + 3, y + bh - 2]) { const on = (i + (by > y + 5 ? 1 : 0)) % 3 === ph; R(bx, by - 1, 2, 2, on ? 'l' : 'e'); if (on) D.px(bx, by - 1, 'D'); }
    const flash = (t >> 3) % 24;
    K.big(WORD, x + 11, y + 8, Object.assign({}, lit, { fx: k => (k === flash ? { c: hot } : null) }));
    if (blink(t)) {
      const ps = { s: 1, fill: ['D'] }, pw = K.w(PUSH, ps), tx = (w - pw) / 2 - 10, py = h - 30;
      put(bake('ghost-ticket', pw + 20, 13, (W, H) => {
        R(0, 0, W, H, 'q'); R(1, 1, W - 2, H - 2, 'p'); R(3, 3, W - 6, H - 6, 'q');
        for (let yy = 2; yy < H - 2; yy += 3) { D.px(0, yy, '0'); D.px(W - 1, yy, '0'); }
      }), tx, py - 3);
      K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
    }
  },

  // DEEP SONAR — a line on the sonar console: dark glass, a sweeping ping from the left, green type with a cursor;
  // PUSH START typed at the prompt
  sonar(w, h, t) {
    const st = { s: 2, fill: ['B', 'C'], lo: 'i' }, tw = K.w(WORD, st), bw = tw + 52, bh = 24, x = (w - bw) >> 1, y = 32;
    put(bake('sonar-glass', bw, bh, () => {
      R(0, 0, bw, bh, 'z'); R(1, 1, bw - 2, bh - 2, '0'); K.dith(1, 1, bw - 2, bh - 2, 'k', 6);
      for (let yy = 2; yy < bh - 1; yy += 2) K.dith(1, yy, bw - 2, 1, 'j', 4);
      R(0, 0, 4, 1, 'x'); R(bw - 4, 0, 4, 1, 'x'); R(0, bh - 1, 4, 1, 'x'); R(bw - 4, bh - 1, 4, 1, 'x');
    }), x, y);
    const cx = x + 14, cy = y + bh / 2, r = (t % 48) / 48 * 9;
    K.ring(cx, cy, 8, 'i'); D.px(cx, cy, 'C'); if (r > 0.5) K.ring(cx, cy, r, r > 7 ? 'i' : 'C');
    const n = Math.min(WORD.length, Math.floor((t % 360) / 4));   // typed out, held, then typed again
    K.big(WORD.slice(0, n), x + 27, y + 5, st);
    if (n < WORD.length || ((t >> 4) & 1)) R(x + 27 + K.w(WORD.slice(0, n), st) + (n ? 3 : 0), y + 5, 8, 14, 'C');
    const ps = { s: 1, fill: ['C'] }, line = '> ' + PUSH, lw = K.w(line, ps), px = (w - lw) / 2, py = h - 26;
    R(px - 4, py - 3, lw + 14, 13, '0'); R(px - 4, py - 3, lw + 14, 1, 'z');
    K.big(line, px, py, ps); if (blink(t)) R(px + lw + 3, py, 5, 7, 'C');
  },

  // ROLLER BLAZE — chrome italic letters on synthwave sunset stripes; PUSH START in pink neon
  roller(w, h, t) {
    const st = { s: 2, fill: ['7', '6', 'x', 'u', 't'], ol: '1', ital: 3 }, tw = K.w(WORD, st), y = 34;
    put(bake('roller-bands', w, 22, (W) => {
      [['n', 2], ['o', 6], ['t', 10], ['u', 14], ['v', 18]].forEach(([c, yy], i) => { const g = 26 + i * 6; R(0, yy, (W - tw) / 2 - g + 20, 2 - (i > 2 ? 1 : 0), c); R((W + tw) / 2 + g - 20, yy, (W - tw) / 2 - g + 20, 2 - (i > 2 ? 1 : 0), c); });
    }), 0, y - 3);
    // a glint runs over the chrome
    const gl = Math.floor((t % 120) / 6);
    K.big(WORD, w / 2, y, Object.assign({ a: 'c' }, st, { fx: k => (k === gl ? { c: { s: 2, fill: ['7'], ol: '1', ital: 3 } } : null) }));
    const ps = { s: 1, fill: [blink(t) ? 't' : 's'], sh: 'y', sd: 1 };
    K.big(PUSH, w / 2, h - 26, Object.assign({ a: 'c' }, ps));
  },

  // FIZZ FORCE — a comic caption: a white panel with a heavy black line and a hard drop shadow, red slanted letters,
  // a starburst at the corner; PUSH START in a speech balloon
  fizz(w, h, t) {
    const st = { s: 2, fill: ['p', 'q'], ol: '0', ital: 2 }, tw = K.w(WORD, st), bw = tw + 22, bh = 26, x = (w - bw) >> 1, y = 30;
    put(bake('fizz-panel', bw + 16, bh + 14, () => {
      R(4, 6, bw, bh, 'q'); R(0, 2, bw, bh, '0'); R(2, 4, bw - 4, bh - 4, 'D'); K.dith(2, 4, bw - 4, bh - 4, 'l', 3);
      // the burst
      const bx = bw + 2, by = 9;
      for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2, r = a % 2 ? 5 : 9; R(bx + Math.round(Math.cos(an) * r) - 1, by + Math.round(Math.sin(an) * r) - 1, 3, 3, '0'); }
      K.disc(bx, by, 6, '0'); K.disc(bx, by, 5, 'm'); R(bx - 1, by - 3, 2, 4, 'q'); R(bx - 1, by + 2, 2, 2, 'q');
    }), x, y - 2);
    const pop = K.out(K.k(t % 240, 0, 10));
    K.big(WORD, w / 2 - 2, y + 7 - Math.round((1 - pop) * 3), Object.assign({ a: 'c' }, st));
    if (blink(t)) {
      const ps = { s: 1, fill: ['0'] }, pw = K.w(PUSH, ps), bx = (w - pw) / 2 - 7, py = h - 30;
      put(bake('fizz-balloon', pw + 14, 18, (W) => {
        R(1, 0, W - 2, 13, '0'); R(0, 1, W, 11, '0'); R(2, 1, W - 4, 11, 'D'); R(1, 2, W - 2, 9, 'D');
        R(10, 13, 3, 2, '0'); R(11, 13, 1, 1, 'D'); R(8, 15, 3, 2, '0');
      }), bx, py - 3);
      K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
    }
  },

  // IRON ZEPPELIN — an engraved brass plate with rivets; PUSH START between engine-telegraph chevrons
  zeppelin(w, h, t) {
    const st = { s: 2, fill: ['f'], lo: 'G' }, tw = K.w(WORD, st), bw = tw + 26, bh = 26, x = (w - bw) >> 1, y = 32;
    put(bake('zep-plate', bw, bh, () => {
      R(0, 0, bw, bh, 'e'); R(1, 1, bw - 2, bh - 2, 'n'); R(1, 1, bw - 2, 2, 'm'); R(1, bh - 3, bw - 2, 2, 'o');
      K.dith(3, 3, bw - 6, bh - 6, 'm', 3);
      for (const [rx, ry] of [[4, 4], [bw - 6, 4], [4, bh - 6], [bw - 6, bh - 6]]) { R(rx, ry, 2, 2, 'G'); D.px(rx + 1, ry + 1, 'd'); }
      R(9, 4, bw - 18, 1, 'd'); R(9, bh - 5, bw - 18, 1, 'd');
    }), x, y);
    // a light runs along the brass
    const sx = x + 2 + ((t * 3) % (bw + 60)) - 30; if (sx > x + 2 && sx < x + bw - 6) K.dith(sx, y + 2, 4, bh - 4, 'G', 6);
    K.big(WORD, w / 2, y + 6, Object.assign({ a: 'c' }, st));
    const ps = { s: 1, fill: ['m', 'n'], sh: '1', sd: 1 }, pw = K.w(PUSH, ps), py = h - 26, on = blink(t);
    if (on) K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
    const ph = (t >> 3) % 3;
    for (let k = 0; k < 3; k++) {
      const c = k === ph ? 'l' : 'e';
      K.big('>', w / 2 - pw / 2 - 30 + k * 7, py, { s: 1, fill: [c] }); K.big('<', w / 2 + pw / 2 + 10 + (2 - k) * 7, py, { s: 1, fill: [c] });
    }
  },

  // PETTATATAN! — a plank signboard hung on vines, with leaves; PUSH START on a little leaf tag
  tatan(w, h, t) {
    const st = { s: 2, fill: ['l', 'm'], ol: 'f' }, tw = K.w(WORD, st), bw = tw + 20, bh = 24, x = (w - bw) >> 1, y = 34;
    put(bake('tatan-board', bw, bh + 16, () => {
      for (const vx of [14, bw - 16]) { for (let yy = 0; yy < 18; yy++) R(vx + ((yy >> 2) & 1), yy, 2, 1, 'i'); R(vx - 3, 4, 3, 2, 'h'); R(vx + 3, 10, 3, 2, 'h'); }
      R(0, 16, bw, bh, 'e'); R(1, 17, bw - 2, bh - 2, 'd'); R(1, 17, bw - 2, 1, 'c');
      for (let yy = 23; yy < bh + 14; yy += 6) R(2, yy, bw - 4, 1, 'e');
      for (const [lx, ly] of [[-2, 14], [bw - 6, 34], [bw - 10, 14]]) { R(lx, ly, 6, 3, 'h'); R(lx + 1, ly + 1, 4, 1, 'g'); }
    }), x, y - 16);
    // the board sways a pixel on its vines
    const sw = Math.round(K.swing(t % 180, 60, 1e9) * 0.6);
    K.big(WORD, w / 2 + sw, y + 5, Object.assign({ a: 'c' }, st));
    if (blink(t)) {
      const ps = { s: 1, fill: ['D'], sh: 'j', sd: 1 }, pw = K.w(PUSH, ps), py = h - 26;
      R((w - pw) / 2 - 6, py - 3, pw + 12, 12, 'j'); R((w - pw) / 2 - 5, py - 2, pw + 10, 10, 'i');
      R((w - pw) / 2 - 12, py, 6, 3, 'h'); R((w + pw) / 2 + 6, py + 2, 6, 3, 'h');
      K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
    }
  },
  // BROOM EXPRESS (640×480, drawn here at 320×240 and doubled) — an airmail band: cream paper edged with red and blue
  // stripes, DEMONSTRATION in violet ink; PUSH START on a little postage stamp with a gold crescent
  broom(w, h, t) {
    const st = { s: 2, fill: ['w', 'u'], sh: 'E', sd: 1 }, tw = K.w(WORD, st), bw = tw + 28, bh = 26, x = (w - bw) >> 1, y = 30;
    put(bake('broom-band', bw, bh, () => {
      R(0, 0, bw, bh, '1'); R(1, 1, bw - 2, bh - 2, 'D');
      for (let xx = 1; xx < bw - 1; xx += 8) { R(xx, 1, 4, 2, 'p'); R(xx + 4, 1, 4, 2, 'z'); R(xx, bh - 3, 4, 2, 'z'); R(xx + 4, bh - 3, 4, 2, 'p'); }
      R(5, 9, 6, 1, 'E'); R(bw - 11, 9, 6, 1, 'E'); R(5, 16, 6, 1, 'E'); R(bw - 11, 16, 6, 1, 'E');
    }), x, y);
    K.big(WORD, w / 2, y + 6, Object.assign({ a: 'c' }, st));
    if (blink(t)) {
      const ps = { s: 1, fill: ['m', 'n'], sh: '1', sd: 1 }, pw = K.w(PUSH, ps), py = h - 26, sx = (w - pw) / 2 - 10;
      put(bake('broom-stamp', pw + 22, 16, (W2, H2) => { R(0, 0, W2, H2, 'D'); for (let xx = 1; xx < W2; xx += 3) { D.px(xx, 0, '0'); D.px(xx, H2 - 1, '0'); } R(2, 2, W2 - 4, H2 - 4, 'I'); R(4, 5, 4, 5, 'l'); R(5, 5, 3, 4, 'I'); }), sx, py - 4);
      K.big(PUSH, w / 2 + 5, py, Object.assign({ a: 'c' }, ps));
    }
  },
  // PANCAKE TOWER (640×480, drawn here at 320×240 and doubled) — the café's awning: pink and cream stripes ending in
  // scallops over a cream band, DEMONSTRATION in batter gold with a brown rim and syrup dripping off the band;
  // PUSH START on a little order slip with a red top
  pancake(w, h, t) {
    const st = { s: 2, fill: ['l', 'n'], sh: 'e', sd: 1 }, tw = K.w(WORD, st), bw = tw + 28, bh = 22, x = (w - bw) >> 1, y = 26;
    put(bake('pancake-awning', bw, bh + 16, () => {
      R(0, 0, bw, 8, '1'); for (let xx = 1; xx < bw - 1; xx += 8) { R(xx, 1, 4, 6, 't'); R(xx + 4, 1, 4, 6, 'D'); }
      for (let xx = 1; xx < bw - 1; xx += 8) { R(xx, 7, 4, 2, 't'); R(xx + 1, 9, 2, 1, 't'); R(xx + 4, 7, 4, 2, 'D'); R(xx + 5, 9, 2, 1, 'D'); }
      R(0, 10, bw, bh, '1'); R(1, 11, bw - 2, bh - 2, 'D'); R(1, 11, bw - 2, 1, 'a');
      // syrup over the bottom edge
      for (const [dx, dl] of [[6, 5], [19, 9], [bw - 30, 7], [bw - 12, 4], [bw >> 1, 3]]) { R(dx, 10 + bh - 2, 5, 2, 'd'); R(dx + 1, 10 + bh, 3, dl, 'd'); R(dx + 1, 10 + bh + dl, 2, 1, 'e'); R(dx + 1, 10 + bh - 1, 1, 1, 'n'); }
    }), x, y - 10);
    K.big(WORD, w / 2, y + 5, Object.assign({ a: 'c' }, st));
    if (blink(t)) {
      const ps = { s: 1, fill: ['q'], sh: 'D', sd: 0 }, pw = K.w(PUSH, ps), py = h - 26, sx = (w - pw) / 2 - 8;
      put(bake('pancake-slip', pw + 16, 16, (W2, H2) => { R(0, 0, W2, H2, '1'); R(1, 1, W2 - 2, H2 - 2, 'D'); R(1, 1, W2 - 2, 3, 'q'); R(3, H2 - 4, W2 - 6, 1, 'x'); }), sx, py - 5);
      K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
    }
  },
  // CONVOY KING (TATE) — a green highway guide sign on a steel gantry over the road, white reflective letters and border;
  // PUSH START on a yellow-and-black hazard board
  convoy(w, h, t) {
    const st = { s: 2, fill: ['D'], sh: '0', sd: 1 }, tw = K.w(WORD, st), bw = Math.min(w - 6, tw + 14), bh = 26, x = (w - bw) >> 1, y = 34;
    put(bake('convoy-sign', w, bh + 14, (W) => {
      R(0, 0, W, 6, '9'); for (let xx = 0; xx < W; xx += 12) { R(xx, 0, 1, 6, '8'); R(xx + 6, 2, 1, 3, '2'); } R(0, 0, W, 1, '8');
      R(x + 26, 6, 3, 8, '8'); R(x + bw - 29, 6, 3, 8, '8');
      R(x + 2, 16, bw, bh, '0'); R(x, 14, bw, bh, 'j'); R(x + 2, 16, bw - 4, 1, 'D'); R(x + 2, 14 + bh - 3, bw - 4, 1, 'D'); R(x + 2, 16, 1, bh - 4, 'D'); R(x + bw - 3, 16, 1, bh - 4, 'D');
    }), 0, y - 14);
    // the headlights sweep over the sign: a sheen runs across the letters
    const gl = Math.floor((t % 150) / 5);
    K.big(WORD, w / 2, y + 6, Object.assign({ a: 'c' }, st, { fx: k => (k === gl ? { c: { s: 2, fill: ['l'], sh: '0', sd: 1 } } : null) }));
    if (blink(t)) {
      const ps = { s: 1, fill: ['0'] }, pw = K.w(PUSH, ps), bx = (w - pw) / 2 - 8, py = h - 28;
      put(bake('convoy-hazard', pw + 16, 13, (W, H) => {
        R(0, 0, W, H, '0'); R(1, 1, W - 2, H - 2, 'm');
        for (let xx = -H; xx < W; xx += 8) for (let k = 0; k < 3; k++) for (let yy = 1; yy < H - 1; yy++) { const px = xx + k + yy; if (px > 0 && px < 6 || px > W - 7 && px < W - 1) D.px(px, yy, '0'); }
      }), bx, py - 3);
      K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
      }
    },

  // DEMOLITION DROP — a yellow-and-black hazard barrier board standing at the foot of the screen (the camera keeps Hanna
  // near the top, so the play stays clear), ink letters, a warning lamp blinking on each post; PUSH START on the red
  // plate of a TNT plunger box under it
  wreck(w, h, t) {
    const st = { s: 2, fill: ['1'] }, tw = K.w(WORD, st), bw = tw + 20, bh = 28, x = (w - bw) >> 1, y = h - 76;
    put(bake('wreck-sign', bw, bh + 8, (W) => {
      R(0, 0, W, bh, '1'); R(1, 1, W - 2, bh - 2, 'm');
      for (const yy of [1, bh - 5]) for (let xx = -4; xx < W; xx += 8) for (let k = 0; k < 4; k++) R(Math.max(1, xx + k), yy + k, 4, 1, '1');
      R(1, 5, W - 2, 1, '1'); R(1, bh - 6, W - 2, 1, '1');
      for (const px of [10, W - 13]) { R(px, bh, 3, 8, '1'); R(px + 1, bh, 1, 8, '8'); }
    }), x, y);
    const on = (t >> 3) & 1;
    for (const [lx, lit] of [[x + 10, on], [x + bw - 13, !on]]) { R(lx - 1, y - 6, 5, 6, '1'); R(lx, y - 5, 3, 4, lit ? 'l' : 'e'); if (lit) D.px(lx + 1, y - 5, 'D'); }
    K.big(WORD, x + bw / 2, y + 9, Object.assign({ a: 'c' }, st));
    if (blink(t)) {
      const ps = { s: 1, fill: ['D'] }, pw = K.w(PUSH, ps), px = (w - pw) / 2, py = h - 26;
      put(bake('wreck-plunger', pw + 34, 16, (W, H) => {
        R(0, 3, W, H - 3, '1'); R(1, 4, W - 2, H - 5, 'p'); R(1, 4, W - 2, 1, 'q');
        // the plunger: a T handle on a box at the left end
        R(4, 0, 12, 3, '1'); R(5, 1, 10, 1, '8'); R(9, 3, 2, 3, '8'); R(3, 6, 14, 8, '1'); R(4, 7, 12, 6, 'E');
      }), px - 24, py - 5);
      K.big(PUSH, w / 2 + 6, py, Object.assign({ a: 'c' }, ps));
    }
  },
  // FLARE DIVE — a slab of the shaft's rock hung on two ropes from the top (Flint is kept a third of the way down, so
  // it hangs over the dark he came down), flame letters cut into it and a lit flare wedged at each end; PUSH START in
  // small flame letters on a short slab at the foot
  flare(w, h, t) {
    const st = { s: 2, fill: ['l', 'm', 'n', 'o'], ol: '0', ol2: 'r', sh: '0', sd: 1, hi: '7' }, tw = K.w(WORD, st), bw = tw + 26, bh = 26, x = (w - bw) >> 1, y = 26;
    const stone = (W, H) => {
      R(2, 0, W - 4, H, '0'); R(0, 2, W, H - 4, '0'); R(1, 1, W - 2, H - 2, '0');
      R(2, 2, W - 4, H - 4, '2'); R(2, 2, W - 4, 1, '3'); R(2, 2, 1, H - 4, '3'); R(2, H - 3, W - 4, 1, '1'); R(W - 3, 2, 1, H - 4, '1');
      for (let i = 0; i < W * H / 90; i++) { const a = (i * 97) % (W - 8), b = (i * 37) % (H - 8); D.px(4 + a, 4 + b, i & 1 ? '1' : '3'); }
    };
    put(bake('flare-slab', bw, bh, stone), x, y);
    // the ropes, a little sway
    const sw = Math.round(Math.sin(t / 40));
    for (const rx of [x + 12, x + bw - 13]) for (let yy = 16; yy < y; yy++) { D.px(rx + (yy > y - 5 ? sw : 0), yy, (yy >> 1) & 1 ? 'F' : 'd'); D.px(rx + 1 + (yy > y - 5 ? sw : 0), yy, (yy >> 1) & 1 ? 'd' : 'f'); }
    // a flare at each end: red stick, flickering flame, a spark now and then
    for (const fx of [x - 3, x + bw + 1]) {
      R(fx, y + 10, 3, 9, 'p'); R(fx, y + 13, 3, 1, '7');
      const f = (t >> 2) & 1; R(fx, y + 6 - f, 3, 4 + f, 'n'); R(fx + 1, y + 7 - f, 1, 3, 'l'); D.px(fx + 1, y + 5 - f, 'm');
      if ((t + fx) % 23 < 3) D.px(fx + ((t >> 1) % 5) - 1, y + 2 - ((t + fx) % 23), 'l');
    }
    K.big(WORD, x + bw / 2, y + 7, Object.assign({ a: 'c' }, st));
    if (blink(t)) {
      const ps = { s: 1, fill: ['l', 'n'], sh: '0', sd: 1 }, pw = K.w(PUSH, ps), py = h - 26;
      put(bake('flare-push', pw + 16, 14, stone), (w - pw - 16) >> 1, py - 4);
      K.big(PUSH, w / 2, py, Object.assign({ a: 'c' }, ps));
    }
  },
};
BB.demo.looks = looks;
})();

// PETTANTAN! (NEOGEO): the pictures around the play: banners, boxes and fixed lines of text, drawn ahead of time with
// the browser's own primitives at the Mega Drive version's places on the 320×224 screen (the browser's 240 lines less
// the 16 the HUD shares), then write everything (tools/ngout.js).
'use strict';
const X = require('./ngart.js');
const { N, D, canvasDraw, A } = X;
const scr = (name, fn) => N.addFrame(name, canvasDraw(320, 224, fn), 0, 0);
const tw = (s, sc) => D.tw(s, sc);
const text = (s, x, y, c, sc, a) => D.text(s, x, y, c, { a: a || 'c', s: sc || 1 });

/* ---- banners: a black box framed in the text's colour (game.js banner, 26 tall) ---- */
const bannerAt = (txt, c, y) => { const w = tw(txt, 2) + 24, x = 160 - Math.floor(w / 2); D.rect(x, y, w, 26, '0'); D.frame(x, y, w, 26, c); text(txt, 160, y + 6, c, 2); };
const banner = (txt, c, dy) => bannerAt(txt, c, 104 + (dy || 0) - 16);
scr('bn_ready', () => banner('READY!', 'm', 0));
scr('bn_tclear', () => banner('TUTORIAL CLEAR!', 'm', -16));
scr('tx_pick', () => text('NOW PICK A MODE AND PLAY!', 160, 120, '7'));
scr('bn_clear', () => banner('STAGE CLEAR!', 'm', -16));
scr('bn_gameover', () => banner('GAME OVER', 'p', 0));
scr('bn_pause', () => bannerAt('PAUSE', 'm', 99));
scr('bn_perfect', () => banner('PERFECT!', 'm', -16));
scr('bn_splash', () => banner('SPLASH!', 'p', -16));
scr('bn_timeup', () => banner('TIME UP', 'p', -16));
scr('tx_perfbonus', () => text('PERFECT BONUS 10000', 160, 134, 'm'));
/* ---- CONTINUE? (the countdown, the credits and YES / NO go on it at run time) ---- */
scr('box_cont', () => { D.rect(80, 60, 160, 84, '0'); D.frame(80, 60, 160, 84, 'm'); text('CONTINUE?', 160, 68, 'm', 2); });
/* ---- the bonus stage's curtain: opening over 20 frames, then its words ---- */
for (let t = 1; t <= 20; t++) { const k = Math.floor(88 * t / 20), y0 = 60; scr('bintro' + t, () => { D.rect(0, y0, 320, k, '0'); D.rect(0, y0, 320, 1, 'm'); D.rect(0, y0 + k - 1, 320, 1, 'm'); }); }
scr('bintro_t1', () => { text('BONUS STAGE', 160, 68, 'm', 2); text(A.BONUS.name, 160, 90, '7'); });
scr('bintro_t2', () => { text('TAKE EVERY DANGO!', 160, 104, 'x'); text('PRESS A AS YOU SINK IN = HIGHER', 160, 116, '7'); text('FALL IN THE ZENZAI OR TIME UP = END', 160, 130, '8'); });

X.extra = require('./ngart3.js')(X);
require('./ngout.js')(X);

/* GEM DROP — a falling-jewel puzzle. Columns of three gems drop into a 6×13 well; cycle their order (A / tap) and line up
   three or more of one colour in a row, a column or a diagonal. Cleared gems let the rest fall: chains multiply.
   Modern parts: a landing guide, lock delay, key repeat, hard drop (B / swipe down) and a magic gem every 50 gems. */
(function () {
'use strict';
const { W, H, rnd } = BB;
const CW = 6, CH = 13, CS = 16, X0 = 64, Y0 = 24;
const GC = [['R', 'p', 'r'], ['y', 'Y', 'o'], ['E', 'l', 'e'], ['C', 'a', 'c'], ['V', 'm', 'v'], ['O', 'Y', 't']];
const MAGIC = 9;
// gem sprites: a cut stone, lit from the top-left
GC.forEach(([b, l, d], i) => BB.sprite('gm_' + i, [
  '..kkkkkkkkkk..', '.k' + l + l + l + l + l + l + l + l + l + b + 'k.', 'k' + l + l + 'W' + l + l + l + l + l + b + b + b + 'k', 'k' + l + 'W' + l + b + b + b + b + b + b + b + d + 'k', 'k' + l + l + b + b + b + b + b + b + b + b + d + 'k',
  'k' + l + b + b + l + l + l + l + b + b + b + d + 'k', 'k' + l + b + b + l + b + b + b + b + b + b + d + 'k', 'k' + l + b + b + l + b + b + b + b + b + b + d + 'k', 'k' + l + b + b + b + b + b + b + d + b + b + d + 'k', 'k' + l + b + b + b + b + b + b + d + b + b + d + 'k',
  'k' + b + b + b + d + d + d + d + d + b + d + d + 'k', 'k' + b + b + b + b + b + b + b + b + d + d + d + 'k', '.k' + d + d + d + d + d + d + d + d + d + d + 'k.', '..kkkkkkkkkk..'].map(r => r.slice(0, 14))));
const at = (S, c, r) => r < 0 ? -1 : S.b[r * CW + c];
function newPiece(S) {
  const n = Math.min(6, 4 + Math.floor((S.level - 1) / 3));
  const take = () => (rnd(S) * n) | 0;
  if (!S.next) S.next = [take(), take(), take()];
  S.pc = { c: 2, r: -1, g: S.next, y: -1 };   // r: the row of the bottom gem
  if (S.gems >= S.magicAt) { S.pc.g = [MAGIC, MAGIC, MAGIC]; S.magicAt += 50; } else S.next = [take(), take(), take()];
  S.fallT = 0; S.lockT = 0; S.resets = 0;
  if (at(S, 2, 0) >= 0) { S.over = 1; }
}
const fits = (S, c, r) => c >= 0 && c < CW && r < CH && [0, 1, 2].every(k => r - k < 0 || at(S, c, r - k) < 0);
const ghostRow = S => { let r = S.pc.r; while (fits(S, S.pc.c, r + 1)) r++; return r; };
function lock(S, E) {
  const p = S.pc; S.pc = null;
  if (p.g[0] === MAGIC) {   // the magic gem takes every gem of the colour under it
    const under = at(S, p.c, p.r + 1); let n = 0;
    if (under >= 0) for (let i = 0; i < S.b.length; i++) if (S.b[i] === under) { S.mark[i] = 1; n++; }
    S.score += 500 + n * 50 * S.level; E.pop(X0 + p.c * CS + 8, Y0 + p.r * CS - 20, n ? 'MAGIC ' + n : 'MAGIC', 'm'); BB.sfx('power'); E.flash('m', 8);
    if (n) { S.phase = 'clear'; S.pT = 0; S.chain = 1; } else newPiece(S);
    return;
  }
  for (let k = 0; k < 3; k++) { const r = p.r - k; if (r < 0) { S.over = 1; return; } S.b[r * CW + p.c] = p.g[2 - k]; }
  BB.sfx('land'); S.chain = 0; resolve(S, E);
}
function resolve(S, E) {
  S.mark = {}; let n = 0;
  for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const v = at(S, c, r); if (v < 0) continue;
    for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let k = 1; while (c + dc * k < CW && r + dr * k >= 0 && r + dr * k < CH && at(S, c + dc * k, r + dr * k) === v) k++;
      if (k >= 3) for (let j = 0; j < k; j++) { const i = (r + dr * j) * CW + c + dc * j; if (!S.mark[i]) { S.mark[i] = 1; n++; } } } }
  if (n) { S.chain++; S.phase = 'clear'; S.pT = 0;
    const p = n * 10 * S.level * S.chain * (n > 3 ? 2 : 1); S.score += p;
    const ks = Object.keys(S.mark).map(Number), mc = ks.reduce((a, i) => a + i % CW, 0) / ks.length, mr = ks.reduce((a, i) => a + Math.floor(i / CW), 0) / ks.length;
    E.pop(X0 + mc * CS + 8, Y0 + mr * CS, S.chain > 1 ? S.chain + ' CHAIN ' + p : p, S.chain > 1 ? 'O' : 'Y');
    BB.sfx('gm_clr', { p: (S.chain - 1) * 3 }); if (S.chain > 1) E.shake(2 + S.chain);
    S.bestChain = Math.max(S.bestChain, S.chain);
  } else { S.phase = 'fall'; newPiece(S); }
}
BB.add({
  id: 'gem', name: 'GEM DROP', color: '#3ccf62', ctrl: 'swipe', keys: { a: 1, b: 1 },
  music: { bpm: 118, root: 57, scale: 'dorian', prog: [0, 3, 0, 4, 5, 3, 1, 4], bass: 'walk', arp: 'updown', drum: 'shuffle', seed: 63, leadW: 'tri', dens: .5, arpRate: 1 },
  sfx: { gm_clr: [{ w: 'p25', f: 880, d: .25, a: .15, arp: [0, 4, 7, 12], ast: .04 }], gm_rot: [{ w: 'p12', f: 1320, d: .03, a: .08 }], gm_mv: [{ w: 'p12', f: 520, d: .02, a: .06 }], gm_drop: [{ w: 'noise', bp: 600, d: .1, a: .22 }] },
  init(S) { Object.assign(S, { b: Array(CW * CH).fill(-1), level: 1, gems: 0, magicAt: 50, chain: 0, bestChain: 0, phase: 'fall', pT: 0, mark: {}, next: null, pc: null, das: 0 }); newPiece(S); },
  step(S, I, E) {
    if (S.phase === 'clear') {
      if (++S.pT >= 18) { let n = 0; for (const i in S.mark) { const c = i % CW, r = Math.floor(i / CW), col = GC[S.b[i]] || GC[4]; E.burst(X0 + c * CS + 8, Y0 + r * CS + 8, [col[0], col[1], 'W'], 5, 1.3); S.b[i] = -1; n++; }
        S.gems += n; S.mark = {};
        // collapse
        for (let c = 0; c < CW; c++) { const col = []; for (let r = CH - 1; r >= 0; r--) if (at(S, c, r) >= 0) col.push(at(S, c, r)); for (let r = CH - 1, k = 0; r >= 0; r--, k++) S.b[r * CW + c] = k < col.length ? col[k] : -1; }
        const lv = 1 + Math.floor(S.gems / 30); if (lv > S.level) { S.level = lv; E.banner('LEVEL ' + lv, 60, 'E'); BB.sfx('oneup'); }
        S.phase = 'settle'; S.pT = 0; }
      return;
    }
    if (S.phase === 'settle') { if (++S.pT >= 8) resolve(S, E); return; }
    const p = S.pc; if (!p) return;
    // moves: presses (keys, swipes) and key repeat while held
    let moved = false;
    const tryMove = dc => { if (fits(S, p.c + dc, p.r)) { p.c += dc; moved = true; BB.sfx('gm_mv'); } };
    let hard = I.bp;
    for (const d of I.dirs) { if (d === 1) tryMove(1); else if (d === 3) tryMove(-1); else if (d === 0) { p.g = [p.g[2], p.g[0], p.g[1]]; BB.sfx('gm_rot'); moved = true; } else if (d === 2 && I.touch) hard = true; }
    if (I.ap) { p.g = [p.g[2], p.g[0], p.g[1]]; BB.sfx('gm_rot'); moved = true; }
    if ((I.l || I.r) && !I.touch) { if (++S.das > 10 && S.das % 3 === 0) tryMove(I.r ? 1 : -1); } else S.das = 0;
    if (hard) { const r = ghostRow(S); S.score += (r - p.r) * 2; p.r = r; BB.sfx('gm_drop'); E.shake(2); lock(S, E); return; }
    // fall
    const iv = I.d && !I.touch ? 2 : Math.max(5, 46 - S.level * 4);
    if (fits(S, p.c, p.r + 1)) { S.lockT = 0; if (++S.fallT >= iv) { S.fallT = 0; p.r++; if (I.d) S.score += 1; } }
    else { if (moved && S.resets < 8) { S.lockT = 0; S.resets++; } if (++S.lockT > 26) lock(S, E); }
  },
  draw(S, D) {
    D.clear('z');
    for (let y = 0; y < H; y += 4) D.rect(0, y, W, 1, y % 8 ? 'z' : 'd');
    // the well
    D.rect(X0 - 4, Y0 - 4, CW * CS + 8, CH * CS + 8, 'k'); D.frame(X0 - 3, Y0 - 3, CW * CS + 6, CH * CS + 6, 'e'); D.frame(X0 - 1, Y0 - 1, CW * CS + 2, CH * CS + 2, 'E');
    D.rect(X0, Y0, CW * CS, CH * CS, 'd');
    for (let c = 1; c < CW; c++) D.rect(X0 + c * CS, Y0, 1, CH * CS, 'n');
    for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) { const v = at(S, c, r); if (v < 0) continue; const i = r * CW + c, x = X0 + c * CS + 1, y = Y0 + r * CS + 1;
      if (S.mark[i] && S.phase === 'clear') { if ((S.pT >> 1) % 2) D.rect(x, y, 14, 14, 'W'); else D.spr('gm_' + v, x, y, { tl: true }); }
      else D.spr('gm_' + v, x, y, { tl: true }); }
    const p = S.pc;
    if (p && S.phase === 'fall') {
      const gr = ghostRow(S);
      for (let k = 0; k < 3; k++) { const r = gr - k; if (r >= 0) D.frame(X0 + p.c * CS + 2, Y0 + r * CS + 2, 12, 12, (S.t >> 3) % 2 ? 'g' : 'N'); }
      for (let k = 0; k < 3; k++) { const r = p.r - k; if (r < 0) continue; const v = p.g[2 - k], x = X0 + p.c * CS + 1, y = Y0 + r * CS + 1;
        if (v === MAGIC) { const c = ['R', 'y', 'E', 'C', 'V', 'Q'][((S.t >> 2) + k) % 6]; D.rect(x + 1, y + 1, 12, 12, 'k'); D.rect(x + 2, y + 2, 10, 10, c); D.text('?', x + 4, y + 3, 'W'); }
        else D.spr('gm_' + v, x, y, { tl: true, flash: S.lockT > 18 && (S.t >> 1) % 2 }); } }
    // side panels
    D.text('NEXT', 30, 28, 'G', { a: 'c' }); D.rect(14, 38, 32, 56, 'k'); D.frame(14, 38, 32, 56, 'N');
    if (S.next) S.next.forEach((v, k) => D.spr('gm_' + v, 23, 41 + k * 16, { tl: true }));
    if ((S.pc && S.pc.g[0] === MAGIC)) D.text('MAGIC!', 30, 98, 'm', { a: 'c' });
    D.text('LEVEL', 192, 32, 'G', { a: 'c' }); D.text(String(S.level), 192, 42, 'E', { a: 'c', s: 2 });
    D.text('GEMS', 192, 70, 'G', { a: 'c' }); D.text(String(S.gems), 192, 80, 'w', { a: 'c' });
    D.text('CHAIN', 192, 104, 'G', { a: 'c' }); D.text(String(S.bestChain), 192, 114, 'O', { a: 'c' });
    D.text('MAGIC IN', 192, 140, 'G', { a: 'c' }); D.text(String(Math.max(0, S.magicAt - S.gems)), 192, 150, 'm', { a: 'c' });
    BB.hud(S, {});
  },
  icon(D, x, y, t) {
    D.rect(x, y, 32, 32, 'd');
    D.spr('gm_' + ((t >> 4) % 6), x + 1, y + 1, { tl: true }); D.spr('gm_1', x + 17, y + 1, { tl: true }); D.spr('gm_3', x + 1, y + 17, { tl: true }); D.spr('gm_1', x + 17, y + 17, { tl: true });
  },
  result: S => 'LEVEL ' + S.level + ' · ' + S.gems + ' GEMS',
});
})();

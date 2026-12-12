/* HOOK & LADDER — the five burning buildings. claude/bitbox-hook-spec.md §6.
   A building is written floor by floor, from the top floor down to the first (the ground floor is the lobby, drawn by
   game.js). Each row: five window characters, then tokens.
     windows  .  dark window        o  lit window (nobody)      x  no window (wall)
              f  burning            F  roaring (flames out of the window)       ~  smouldering (smoke only)
              h  someone trapped    b  a backdraft window (seals glowing)       g  a gas cylinder on the sill (CHEMWORKS)
     tokens   B<a>-<b>  a balcony slab under windows a..b (the bucket cannot pass through it)
              A<c>      an air-conditioner box under window c        N<c>  a neon sign hung beside window c (two floors tall)
              P<c>      a standpipe valve beside window c (hook there to fill the tank)
              G         a FIREBUG lets himself down from here once the bucket comes near      D  falling debris from here on
              W< W> w   wind from the right / from the left begins on this floor, w: calm again
   Every trapped window can be reached: nothing overhangs the sill in front of it (game.js checks it in dev). */
(function () {
'use strict';
const ST = [];
const add = o => ST.push(o);

/* 1 — MAPLE COURT: a brick apartment block. Fires and people only; one balcony, a standpipe halfway. */
add({ n: 1, name: 'MAPLE COURT', sub: 'APARTMENTS', skin: 'brick', music: 'st1', struct: 130, rate: 0.8,
  roof: 3, rows: [
    'o.h.F',
    '.F..o',
    'h.f.. A3',
    '..o.F B3-4',
    'F.h..',
    '.o.Fh',
    'f.... P1',
    '.h..f',
    'F..o. B0-1',
    '..F.h',
    'o.h.. A4',
    '..f.o',
    'h...o',
  ] });

/* 2 — GRAND BAZAAR: a department store. Neon signs stand out from the front; the FIREBUGs are at work. */
add({ n: 2, name: 'GRAND BAZAAR', sub: 'DEPARTMENT STORE', skin: 'store', music: 'st2', struct: 130, rate: 0.9,
  roof: 4, rows: [
    'oh.Fo',
    'F..h. G',
    '.o.f.',
    'h.F.. N3',
    '..o.h',
    '.F..o P2',
    'o.h.F G',
    '..f.. N0 D',
    'h.o.F',
    '.F.h. B2-4',
    'o..f.',
    '.h.o. N4',
    'f..o.',
    '..h.f P0',
    'o.F..',
  ] });

/* 3 — HOTEL REGALIA: balconies all the way up, the wind across the tower, backdraft rooms. BLAZE BEAST on the roof. */
add({ n: 3, name: 'HOTEL REGALIA', sub: 'GRAND HOTEL', skin: 'hotel', music: 'st3', struct: 140, rate: 1, boss: 'beast',
  roof: 3, rows: [
    'o.F.h',
    'h.b.. B3-4',
    '.F.o.',
    'o..Fh B0-1 G',
    '.b.o. P2',
    'h..F. B3-4 w',
    '.F.o.',
    'o.h.b B1-2',
    '..F.o',
    'Fo..h B0-0 W<',
    '.h.b. P4',
    'o..F. B2-3 D',
    '.F..h',
    'h.o.. B4-4',
    '..b.F G',
    'o.F.h B0-1',
    '.h..o',
    'F..o. P2',
    '.o.h.',
  ] });

/* 4 — CHEMWORKS TOWER: a laboratory in its own smoke. Gas cylinders on the sills, firebombs thrown from above. */
add({ n: 4, name: 'CHEMWORKS TOWER', sub: 'RESEARCH LABS', skin: 'lab', music: 'st4', struct: 150, rate: 1.05, dark: 1,
  roof: 3, rows: [
    'h.g.o',
    '.F..b',
    'o.h.F G',
    'g..o. P1',
    '.Fh.. B3-4',
    'b..g.',
    'o.F.h A0',
    '.h..g D',
    'F.o.. P3',
    '..g.h B0-1',
    'h.F.o G',
    '.o..b',
    'g.h.F A2',
    '.F.o. P0',
    'o..h.',
    'h.b.. B3-4',
    '.F.g.',
    'o.h.F',
    'g..o. G',
    '.h.F.',
    'F.o.. P4',
    '.o.h.',
    'o.f..',
  ] });

/* 5 — SKYLINE SPIRE: everything at once, 30 floors of glass. INFERNO waits on the helipad. */
add({ n: 5, name: 'SKYLINE SPIRE', sub: 'TOWER OF GLASS', skin: 'spire', music: 'st5', struct: 170, rate: 1.1, boss: 'inferno',
  roof: 4, rows: [
    'o.h.F',
    'h.F.b G',
    '.o..h B2-3',
    'F.b.o P0',
    '.h.F. W>',
    'o..oh',
    '.F.h. N1',
    'h.o.F B3-4',
    '.b..o D',
    'F.h.. P2',
    '.o.F. w',
    'h..o. B0-1 G',
    '.F.h.',
    'o.b.F',
    '.h..o P4',
    'F.o.h W<',
    '.h.F. B2-4',
    'o..b.',
    'h.F.o G',
    '.o.h. P1',
    'F..o.',
    '.h.F. N3 w',
    'o.b.h',
    '.F..o B0-1',
    'h.o.F P3',
    '.F.h.',
    'o..o.',
    '.h.F.',
    'o.f..',
  ] });

/* TRAINING: a low practice tower at the fire academy; the lessons set their own fires and people */
const TRAIN = { n: 0, name: 'FIRE ACADEMY', sub: 'TRAINING TOWER', skin: 'brick', music: 'train', struct: 0, rate: 0, roof: 0,
  rows: ['.....', '.....', '.....', '.....', '.....', '.....'] };

window.HookStages = ST;
window.HookTrain = TRAIN;
})();

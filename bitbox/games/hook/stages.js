/* HOOK & LADDER — the thirty burning buildings. claude/bitbox-hook-spec.md §6.
   koa2 2026-12-12: not five stages but many, with something new every few (the music is shared by the kind of building:
   brick st1, store st2, hotel st3, lab st4, spire st5). nw: the new thing this stage brings (the stage card says what it is).
   Bosses on 10 (BLAZE BEAST), 20 (BLAZE BEAST, lv 2) and 30 (INFERNO). bombs: the FIREBUGs throw firebombs (from 14 on).
   A building is written floor by floor, from the top floor down to the first (the ground floor is the lobby, drawn by
   game.js). Each row: five window characters, then tokens.
     windows  .  dark window        o  lit window (nobody)      x  no window (wall)
              f  burning            F  roaring (flames out of the window)       ~  smouldering (smoke only)
              h  someone trapped    l  someone trapped behind iron bars (hook on at the sill to pry them off)
              c  a cat at the window (a bonus; it runs off if the room catches)
              b  a backdraft window (seals glowing)       g  a gas cylinder on the sill
     tokens   B<a>-<b>  a balcony slab under windows a..b (the bucket cannot pass through it)
              A<c>      an air-conditioner box under window c        N<c>  a neon sign hung beside window c (two floors tall)
              P<c>      a standpipe valve beside window c (hook there to fill the tank)
              S<c>      a sprinkler valve beside window c (hook there: the floors around it are soaked)
              K<c>      the breaker box beside window c (hook there: every live wire goes dead)
              E<a>-<b>  a live wire across the wall under windows a..b (it sparks in a cycle)
              C<c>      a window washer's gondola in column c, working up and down two floors (stop beside it to take him off)
              L<c>-<n>  a glass elevator in column c riding n floors up from here
              M<c>      black smoke pouring up from window c (this row's) over the three floors above, while it burns
              G         a FIREBUG lets himself down from here once the bucket comes near
              D         (old) falling debris from here on: things now fall from the third floor on in every stage
              W< W> w   wind from the right / from the left begins on this floor, w: calm again
   Every trapped window can be reached: nothing overhangs the sill in front of it (the reach check in dev). */
(function () {
'use strict';
const ST = [];
const add = o => ST.push(o);

/* 1 — MAPLE COURT: Fires and people, a standpipe halfway, and what falls from above (a hit costs a life). NEW: deb */
add({ n: 1, name: 'MAPLE COURT', sub: 'APARTMENTS', skin: 'brick', music: 'st1', struct: 125, rate: 0.8, nw: 'deb',
  roof: 3, rows: [
    'o.h.F',
    '.F..o',
    'h.f..',
    '..o.F',
    'F.h..',
    '.o.Fh',
    'f.... P1',
    '.h..f',
    'F..o.',
    '..F.h',
    'o.h..',
    '..f.o',
    'h...o',
  ] });

/* 2 — ELM STREET FLATS: Balconies and air-conditioner boxes stand out from the wall. NEW: bal */
add({ n: 2, name: 'ELM STREET FLATS', sub: 'APARTMENTS', skin: 'brick', music: 'st1', struct: 127, rate: 0.81, nw: 'bal',
  roof: 3, rows: [
    '.FF..',
    'ho.f. A1',
    'h...f',
    'o...f B0-0 P3',
    '...F. A1',
    '...fo',
    '...oh B1-1',
    '.Fo.f B0-1',
    '.h.F. P0',
    'h.F.o B3-3',
    '.hf.. A1',
    '.o.fh',
  ] });

/* 3 — WILLOW HOUSE: The lodgers' cats sit at the windows. NEW: cat */
add({ n: 3, name: 'WILLOW HOUSE', sub: 'BOARDING HOUSE', skin: 'brick', music: 'st1', struct: 128, rate: 0.82, nw: 'cat',
  roof: 4, rows: [
    '..F..',
    'h.of.',
    '.co.h',
    'f.h.F',
    '.fo.. B2-2',
    '.oF..',
    '~Fcoh A1 P0',
    '..Ffo',
    'of.~. B1-1 P0',
    '.hFo.',
    'Fh... A4',
    '..c.f',
    '.ff..',
  ] });

/* 4 — GRAND BAZAAR: Neon signs stand out from the front, two floors tall. NEW: neon */
add({ n: 4, name: 'GRAND BAZAAR', sub: 'DEPARTMENT STORE', skin: 'store', music: 'st2', struct: 130, rate: 0.83, nw: 'neon',
  roof: 3, rows: [
    'oh.Fo',
    'F..h.',
    '.o.f.',
    'h.F.. N3',
    '..o.h',
    '.F..o P2',
    'o.h.F',
    '..f.. N0',
    'h.o.F',
    '.F.h. B2-4',
    'o..f.',
    '.h.o. N4',
    'f..o.',
    '..h.f P0',
    'o.F..',
  ] });

/* 5 — PENNY ARCADE: The FIREBUGs let themselves down on ropes. NEW: bug */
add({ n: 5, name: 'PENNY ARCADE', sub: 'SHOPPING ARCADE', skin: 'store', music: 'st2', struct: 131, rate: 0.84, nw: 'bug',
  roof: 3, rows: [
    '.Fho.',
    'Fh...',
    '.hFo.',
    '.h.o. N2 G',
    '..o.F B1-2 P2',
    '.c~.F',
    '...hF',
    '...fh',
    '...oF B0-0 G',
    '.o.F. N2',
    'h...f P0',
    '.fh.. N2',
    '....f',
    '....F',
  ] });

/* 6 — RIVERSIDE LOFTS: All of it so far, a little taller. */
add({ n: 6, name: 'RIVERSIDE LOFTS', sub: 'WAREHOUSE FLATS', skin: 'brick', music: 'st1', struct: 133, rate: 0.85,
  roof: 4, rows: [
    'c..~F',
    'h.F.F',
    '.f..o',
    '...h. B1-2 G',
    'F.f.. A0 N2',
    '...oF',
    '.ofh. B1-1 P0',
    '.F...',
    '.hF.. N1 P0',
    'f.h~.',
    'fo... A1 G',
    '..fch P2',
    'h...f',
    '.Fof. B2-3',
    '.F...',
  ] });

/* 7 — GOLDEN MILE: The heavy things come down too (air conditioners). NEW: heavy */
add({ n: 7, name: 'GOLDEN MILE', sub: 'DEPARTMENT STORE', skin: 'store', music: 'st2', struct: 134, rate: 0.86, nw: 'heavy',
  roof: 3, rows: [
    '.~.Fo',
    '..ho.',
    'oF...',
    '.of.. B1-1 G',
    '..Fh. N3 P2',
    'fo..h',
    'Fof.. N1',
    '.oF.. P1',
    'Fhf.o',
    '..f.. N2',
    '..cF.',
    '...f. P1 G D',
    '.h..F B2-2',
    '.F...',
    '.f~.h',
  ] });

/* 8 — HARBOR VIEW: The wind off the sea swings the ladder. NEW: wind */
add({ n: 8, name: 'HARBOR VIEW', sub: 'SEASIDE HOTEL', skin: 'hotel', music: 'st3', struct: 136, rate: 0.87, nw: 'wind',
  roof: 3, rows: [
    'F....',
    '.F.oh',
    'o..F. B0-0',
    '.fFh.',
    '.hFf. G',
    '..FFh A4 P2 w',
    'hFo.F B3-4',
    '.~F.o P0',
    '.fh..',
    'c..F. B2-3 D',
    '..h.F',
    '....f W>',
    'f.F.. B1-2',
    '...Fh P2',
    'fo.h.',
    '..Ff.',
  ] });

/* 9 — THE ASTORIA: Sealed rooms glowing at the seams: backdrafts. NEW: bd */
add({ n: 9, name: 'THE ASTORIA', sub: 'OLD HOTEL', skin: 'hotel', music: 'st3', struct: 137, rate: 0.88, nw: 'bd',
  roof: 4, rows: [
    'Foh~.',
    'b.hf.',
    '..FF. B2-3',
    'hf.o.',
    '..f.. P2 G',
    'fo.h.',
    'h.f..',
    'f..h. B2-2 P1 W<',
    'f...o',
    'ho.fb',
    'hb.fF B3-3 G',
    'h...F D',
    'c...F',
    '.b..f B3-4 P3',
    'F.F.o',
    '.hf.~',
    '..o.F',
  ] });

/* 10 — HOTEL REGALIA: BLAZE BEAST on the roof. */
add({ n: 10, name: 'HOTEL REGALIA', sub: 'GRAND HOTEL', skin: 'hotel', music: 'st3', struct: 139, rate: 0.89, boss: 'beast',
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
    '.h.b. P3',
    'o..F. B2-3 D',
    '.F..h',
    'h.o.. B4-4',
    '..b.F G',
    'o.F.h B0-1',
    '.h..o',
    'F..o. P2',
    '.o.h.',
  ] });

/* 11 — IRONGATE ROW: Iron bars on the windows: hook on to pry them off. NEW: bars */
add({ n: 11, name: 'IRONGATE ROW', sub: 'TENEMENTS', skin: 'brick', music: 'st1', struct: 141, rate: 0.9, nw: 'bars',
  roof: 3, rows: [
    'hF...',
    '..F..',
    '..f.. B1-1',
    '.l.f. A2 P2',
    '~hfF.',
    '.f..o',
    'F.h.o',
    '..fhF P2',
    '.f.o. G',
    '.lFo. B3-3',
    '..o.F A1 D',
    'F.o.~ P0',
    '...cf',
    'lF...',
    '....F',
  ] });

/* 12 — CENTRAL MARKET: Bars, firebugs and debris together. */
add({ n: 12, name: 'CENTRAL MARKET', sub: 'MARKET HALL', skin: 'store', music: 'st2', struct: 142, rate: 0.91,
  roof: 4, rows: [
    '..h..',
    '.F.h.',
    'o.F.~',
    '.lf.. N1 G',
    '.F.hc P0',
    'b.F.o B1-1',
    '..hfo N3',
    '.oF.b P1',
    'F.... G',
    'lc..f',
    'o.F..',
    'F.l.f',
    '....F N2 D',
    '...F. B3-3 P3',
    'f.h.o',
    'f.f..',
  ] });

/* 13 — THE MERIDIAN: A window washer's gondola is stuck working up and down the wall. NEW: gond */
add({ n: 13, name: 'THE MERIDIAN', sub: 'HOTEL', skin: 'hotel', music: 'st3', struct: 144, rate: 0.92, nw: 'gond',
  roof: 3, rows: [
    'Ffh..',
    '..hFF',
    '....F B3-4',
    '..f.b',
    'f..oh G',
    'o..f. P0 W>',
    'o.ff.',
    'o.f.. P1',
    '..h.F C3',
    '...f.',
    'ho... B3-3 D',
    '..Fb. B3-4',
    'h.f.o',
    'f...c C1 P2',
    '...f.',
    'l.f.F',
    '..Fo.',
  ] });

/* 14 — NIGHT MARKET: The FIREBUGs throw firebombs now. NEW: bomb */
add({ n: 14, name: 'NIGHT MARKET', sub: 'PLAZA', skin: 'store', music: 'st2', struct: 145, rate: 0.93, nw: 'bomb', bombs: 1,
  roof: 3, rows: [
    '.hoF.',
    'olF..',
    'fho.F G',
    'F..F.',
    'f.... P0',
    '.h..f N1 G',
    'h..Ff',
    '...Fo B0-0',
    'of... N0 P2 G',
    'cf.h.',
    'F..h.',
    '...f.',
    'h..F. C4 B1-1 P0 D',
    'F.F.. N1 G',
    'f.l..',
    'F...h',
    'oFF..',
  ] });

/* 15 — ST. MERCY: Sprinkler valves on the wall: hook on to soak the floors around. NEW: sprk */
add({ n: 15, name: 'ST. MERCY', sub: 'HOSPITAL', skin: 'lab', music: 'st4', struct: 147, rate: 0.94, nw: 'sprk', bombs: 1,
  roof: 4, rows: [
    'f.h.o',
    'lfFo.',
    '.o.F.',
    'h.f.. S3 G',
    'o.f.. B2-3 P0',
    '.f.o. A2',
    'bf..h',
    'F.F..',
    'f.F.. B1-1',
    'oFl.. P3',
    'F...h G',
    'f.f~b A4',
    'f.~o. S3 D',
    'b..hf B0-1 P3',
    '..h.o',
    'Fc...',
    'f....',
    'h.oFF',
  ] });

/* 16 — KINGSWAY: Gondola, sprinklers, bars and wind. */
add({ n: 16, name: 'KINGSWAY', sub: 'DEPARTMENT STORE', skin: 'store', music: 'st2', struct: 148, rate: 0.96, bombs: 1,
  roof: 3, rows: [
    'f...F',
    '.fFhb',
    'oh..F G',
    '.f.of',
    'c..Fo',
    'l..F. B2-3 N2 W<',
    '.F..h P1',
    'hF.o.',
    '.f..h G',
    'o.f.h N2',
    '..of. P2',
    'F...h C1 S3',
    'ffh..',
    '..F~F P3 G',
    'oh... N0 D',
    '.lbFc B3-3',
    '..ho.',
    '.h..f',
  ] });

/* 17 — VOLTA WORKS: Live wires spark across the wall; the breaker box cuts them all. NEW: wire */
add({ n: 17, name: 'VOLTA WORKS', sub: 'POWER COMPANY', skin: 'lab', music: 'st4', struct: 150, rate: 0.97, nw: 'wire', bombs: 1,
  roof: 3, rows: [
    '.of..',
    'h....',
    'f..F. E2-4 G',
    'F..f. B0-0',
    '...fl A3 P1',
    '..fbc',
    'o.f.. E0-1',
    '....h P2',
    '.f...',
    '.of~. A1',
    '...oh E0-3',
    'F.f.o D',
    '~f... E0-3',
    'fbo.h K3 G',
    '.o.fl P0',
    '.h..F B3-4',
    '.F.f.',
    '..hF.',
  ] });

/* 18 — ACME PLASTICS: Gas cylinders on the sills go off near fire. NEW: gas */
add({ n: 18, name: 'ACME PLASTICS', sub: 'FACTORY', skin: 'lab', music: 'st4', struct: 165, rate: 0.98, nw: 'gas', bombs: 1,
  roof: 4, rows: [
    '.of..',
    'h....',
    'o...f',
    '..f.F P1 G',
    'Fgb.h',
    '..hF.',
    'o.f.h',
    'lF.g. B1-1 G',
    'o..f. A2 S3 E0-1',
    '.FF.o P0',
    'oh.bF B0-0',
    '..gFc',
    'ho... E1-2',
    '...lF',
    'Fh... G D',
    '.FFgh K2',
    'g.f.o P1',
    '..ho.',
    '...f.',
  ] });

/* 19 — CHEMWORKS TOWER: A laboratory in its own smoke. NEW: dark */
add({ n: 19, name: 'CHEMWORKS TOWER', sub: 'RESEARCH LABS', skin: 'lab', music: 'st4', struct: 153, rate: 0.99, nw: 'dark', bombs: 1, dark: 1,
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
    'F.o.. P3',
    '.o.h.',
    'o.f..',
  ] });

/* 20 — THE ROYALE: BLAZE BEAST again, angrier. */
add({ n: 20, name: 'THE ROYALE', sub: 'PALACE HOTEL', skin: 'hotel', music: 'st3', struct: 154, rate: 1, boss: 'beast', lv: 2, bombs: 1,
  roof: 3, rows: [
    'F.h..',
    'o..f.',
    '.hF.. B3-4 G',
    'Fb.oh',
    '.hF.o P3',
    'l~.F. W<',
    '.ofh.',
    '..F..',
    'FFo.h B2-2 P0 G',
    '..fb.',
    '.o..F',
    'Foh..',
    'hFco. B1-1 P0 W>',
    '.f..f',
    'Ff~ho S0',
    'h...f G',
    '..Fho D',
    'h~.o. C2 C4 P0',
    'h..b.',
    '.o.l. B0-1',
    '....f',
  ] });

/* 21 — CINDER HEIGHTS: Black smoke pours up from roaring rooms: put the fire out to pass. NEW: smoke */
add({ n: 21, name: 'CINDER HEIGHTS', sub: 'APARTMENTS', skin: 'brick', music: 'st1', struct: 156, rate: 1.01, nw: 'smoke', bombs: 1,
  roof: 4, rows: [
    '.f..o',
    '.oh.f',
    '.h.c. G',
    '.F.h.',
    'F~oF. P3',
    '.of.F B0-0 M4',
    '.b..f A0',
    '..Fl.',
    'Fh..o G',
    '..F.o P1',
    'h.... A0',
    'f.o.F B1-1 M4',
    'l~bF. S0',
    '.F.h.',
    '.F..h B0-0 G D',
    'o.Fc.',
    'h..o. P0',
    'h.f..',
    'f.ohF M4',
  ] });

/* 22 — STARLIGHT MALL: Neon, smoke and a gondola. */
add({ n: 22, name: 'STARLIGHT MALL', sub: 'SHOPPING MALL', skin: 'store', music: 'st2', struct: 158, rate: 1.02, bombs: 1,
  roof: 3, rows: [
    'F....',
    '..h.f',
    'bo.F. N3',
    'h.oF. P2 G',
    '....f',
    '...lF',
    '..Fh. B1-2',
    '.F.Fc M1 S3 G',
    '..F.o N2',
    'o..Fh',
    'f.o.h P3',
    'o.flf G',
    '..F..',
    '.fb.o C1 B3-4',
    '.FohF N3 M4 P3',
    '.Fh..',
    '.F.o. N3 G D',
    'F..o.',
    '.oh..',
    '..hF.',
  ] });

/* 23 — NOVA LABS: Wires, gas and smoke. */
add({ n: 23, name: 'NOVA LABS', sub: 'RESEARCH CENTER', skin: 'lab', music: 'st4', struct: 159, rate: 1.03, bombs: 1,
  roof: 3, rows: [
    '.hf..',
    'F..o.',
    '.F.fl A1 G',
    '.F.g. B1-2',
    '..Fh.',
    'o.h.F P3 E0-1',
    '....F',
    'ob.h.',
    'gF..f',
    '...F.',
    'chf.. G',
    '..hFb P3 E2-4',
    'F.Fho M2',
    'F..g. B2-3',
    'o..Fh A0 M3 P3 E0-3 G',
    'F..l. D',
    '..h.g K2',
    'F..h.',
    'oF...',
    'hF.o.',
  ] });

/* 24 — GLASS PAVILION: A glass elevator rides up and down outside the tower. NEW: lift */
add({ n: 24, name: 'GLASS PAVILION', sub: 'OFFICE TOWER', skin: 'spire', music: 'st5', struct: 175, rate: 1.04, nw: 'lift', bombs: 1,
  roof: 4, rows: [
    '..boF',
    'hFF..',
    '.h.F.',
    '..f.. G',
    'o.f.. P3 E2-4',
    'F.l..',
    '.FFoc M2',
    '.o.F. B3-4',
    '..F.. G',
    'o..h. P2',
    'ohf.b B3-4 S2 W>',
    'o..f. E2-4',
    '.hfo. P2',
    'F.F.. L0-6',
    '..oF.',
    'l..of G D',
    '.b.fh B0-0',
    'o..fh P2',
    'oF..F K0',
    'oF..F',
    '.F..h',
  ] });

/* 25 — GRAND MERIDIAN: Two gondolas in the wind. */
add({ n: 25, name: 'GRAND MERIDIAN', sub: 'HOTEL', skin: 'hotel', music: 'st3', struct: 162, rate: 1.05, bombs: 1,
  roof: 3, rows: [
    '.f.h.',
    '.oF..',
    'o.f.h',
    'l...F',
    '.f... B1-1 P1',
    '.hof. C3 G',
    '.hco.',
    'fFo.. B1-2 M1 w',
    '.Fbo.',
    '.fo.h P0 G',
    '.f...',
    'f.... S0',
    'fb... C3',
    'oh...',
    '...f.',
    'ho.f. B1-1 P2 W<',
    'hf.b. B3-4',
    'F..h. P3 G D',
    '..c.f',
    'h..F.',
    'f.lof',
    '..F.. M2',
  ] });

/* 26 — EMPIRE STORES: Everything a store can throw. */
add({ n: 26, name: 'EMPIRE STORES', sub: 'DEPARTMENT STORE', skin: 'store', music: 'st2', struct: 164, rate: 1.06, bombs: 1,
  roof: 3, rows: [
    'F.F.h',
    '.f~fh',
    '..f.. B2-2',
    '.F...',
    'lo..F N2 G',
    '..Fob P3',
    'F.o.. S1 E2-4',
    'o.h.F M4',
    '~o..f N1 G',
    'ho.F. P1',
    '...h.',
    '.f.hc N2',
    '.F... B3-3 G',
    'of..l',
    'hfF..',
    'ff... P2 E2-3',
    'b.F.F',
    '..h.f B1-1 K1',
    '.F... G',
    '.h.f. N1 P2 D',
    'oh.F. C4 M3',
    '..Fho',
    '..lfo',
  ] });

/* 27 — BLACKWELL CHEMICAL: Gas and wires in the dark. */
add({ n: 27, name: 'BLACKWELL CHEMICAL', sub: 'CHEMICAL PLANT', skin: 'lab', music: 'st4', struct: 165, rate: 1.07, bombs: 1, dark: 1,
  roof: 4, rows: [
    'ff...',
    'f.h.o',
    'F..g. E0-1 G',
    'bF... B1-1',
    'c..fh',
    'g.lf. A1',
    '..F.. P1',
    '..Ffo',
    'hF...',
    '~FboF P3 G',
    'h.F.F M2',
    '..gf. B1-2',
    '..Fh. E2-4 G',
    'f...h',
    'Fg.o.',
    '..lF.',
    'b.fo. S2',
    'Fh... B0-0 P0',
    '.F.F. A2 M1 P2 E1-2 G',
    '.f.g. D',
    '..Fh.',
    'oF... K3',
    'fh..o',
    '..f..',
  ] });

/* 28 — SKYGATE: The elevator, a gondola and the wind. */
add({ n: 28, name: 'SKYGATE', sub: 'OFFICE TOWER', skin: 'spire', music: 'st5', struct: 167, rate: 1.08, bombs: 1,
  roof: 3, rows: [
    'f..ho',
    '.l...',
    'h.~.F',
    '.o.F. B3-4 P3',
    '.F..h G',
    '..f.o',
    '..F.f',
    'fo..h C1 S2',
    '.f.bh E2-4 W<',
    '.f.cF G',
    '...Fo B0-1',
    '...oh P3',
    '.h.Fo E2-4',
    '.F..b G',
    '.Ff.l B2-3 M1',
    '..F..',
    'F.o..',
    '..fFh W>',
    'Fobh. P2 E2-4 G',
    'oFh..',
    'Fl..F L0-7 M4 P1 D',
    '.o..f K2',
    '~f.ho',
    'F.f.. B2-3',
    '....F',
  ] });

/* 29 — OBSIDIAN TOWER: The last tower before the spire. */
add({ n: 29, name: 'OBSIDIAN TOWER', sub: 'TOWER OF GLASS', skin: 'spire', music: 'st5', struct: 168, rate: 1.09, bombs: 1,
  roof: 3, rows: [
    '.h.f.',
    '..b.f',
    'h...F',
    'F..o. G',
    '...Fh C3 P1',
    '..l.c E1-2 w',
    'F.oF. B3-4',
    '.F.oF M4',
    '..h..',
    'F..hg N1 S3',
    '.f.ho B2-2 G',
    'F.ofb',
    'Fof.. L0-7 W>',
    '..F.l P3',
    'F..o. B1-1',
    '.f.h. E1-3',
    '...fo G',
    '.hF..',
    'fF.F. M3 P1',
    '.f.h. S0',
    '.Fho. N0 M1 P2 W<',
    '.c.hF E0-3 G',
    '..l.o D',
    'g.hFF L4-7',
    '.b..F B0-1 K2',
    '.hfF.',
  ] });

/* 30 — SKYLINE SPIRE: Everything at once. INFERNO waits on the helipad. */
add({ n: 30, name: 'SKYLINE SPIRE', sub: 'TOWER OF GLASS', skin: 'spire', music: 'st5', struct: 170, rate: 1.1, boss: 'inferno', bombs: 1,
  roof: 4, rows: [
    'o.h.F',
    'h.F.b G',
    '.o..h B2-3',
    'F.b.o P0',
    '.h.F. W> E0-2',
    'o..oh',
    '.F.h. N1',
    'h.o.F B3-4',
    '.b..o D',
    'F.h.. P2',
    '.o.F. w E1-4',
    'h..o. B0-1 G',
    '.F.h. S0',
    'o.b.F K1',
    '.h..o P3',
    'F.o.l W<',
    '.h.F. B2-4',
    'o..b. L0-5',
    'h.F.o G',
    '.o.l. P1',
    'F..o.',
    '.h.F. N3 w',
    'o.b.h',
    '.F..o B0-1',
    'h.o.F P3 M4',
    '.F.h.',
    'o.co.',
    '.h.F.',
    'o.f..',
  ] });

/* TRAINING: a low practice tower at the fire academy; the lessons set their own fires and people */
const TRAIN = { n: 0, name: 'FIRE ACADEMY', sub: 'TRAINING TOWER', skin: 'brick', music: 'train', struct: 0, rate: 0, roof: 0,
  rows: ['.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....', '.....'] };   // (9 floors: the spraying lesson's fires sit on three of them)

window.HookStages = ST;
window.HookTrain = TRAIN;
})();

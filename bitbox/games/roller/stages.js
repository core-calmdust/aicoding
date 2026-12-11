/* ROLLER BLAZE — the stages (claude/bitbox-roller-spec.md §6). Written with a small builder: each stage is laid out
   piece by piece from left to right, in screen pixels. The road's top is at y 200 (the bottom HUD starts at 224).
   geo  : solid / ramp / plat / rail (see physics.js)       obj : things placed along the way (the game spawns them as
   they come near): cone barrier punk bull biker potman tape letter helmet juice check goal */
(function () {
'use strict';
const GY = 200;
function stage(meta, lay) {
  const geo = [], obj = [];
  const B = {
    GY,
    road(x0, x1, y) { geo.push({ k: 'solid', x0, x1, y: y == null ? GY : y }); },
    block(x0, x1, y) { geo.push({ k: 'solid', x0, x1, y }); },
    ramp(x0, w, h, y) { geo.push({ k: 'ramp', x0, x1: x0 + w, y: y == null ? GY : y, h }); },
    plat(x0, x1, y) { geo.push({ k: 'plat', x0, x1, y }); },
    rail(x0, x1, y) { geo.push({ k: 'rail', x0, x1, y }); },
    o(k, x, y, more) { obj.push(Object.assign({ k, x, y }, more || {})); },
    // tapes: a row, or an arc (h px high in the middle)
    tapes(x, y, n, dx, h) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5; obj.push({ k: 'tape', x: x + i * dx, y: y - (h || 0) * 4 * t * (1 - t) }); } },
    word(xs, y) { 'BLAZE'.split('').forEach((c, i) => obj.push({ k: 'letter', c, x: xs[i], y: Array.isArray(y) ? y[i] : y })); },
  };
  lay(B);
  banks(geo);
  obj.sort((a, b) => a.x - b.x);
  return Object.assign({ geo, obj }, meta);
}

// no dead stops: where the ground steps up by more than STEP (8 px) — a curb, a container, a rooftop — a bank ramp
// leads up to it, so holding → always rolls on (a jump is for pits, barriers and the gang, never to get unstuck)
function banks(geo) {
  const solids = geo.filter(g => g.k === 'solid');
  const groundAt = x => { let y = Infinity; for (const g of solids) if (x >= g.x0 && x < g.x1 && g.y < y) y = g.y; for (const g of geo) if (g.k === 'ramp' && x >= g.x0 && x < g.x1) y = Math.min(y, g.y - g.h * (x - g.x0) / (g.x1 - g.x0)); return y; };
  for (const s of solids.slice()) {
    if (s.wall) continue;
    const before = groundAt(s.x0 - 1), h = before - s.y;
    if (!isFinite(before) || h <= 8 || groundAt(s.x0) !== s.y) continue;
    let w = Math.max(24, Math.round(h * 2.4));
    while (w > 12 && groundAt(s.x0 - w) !== before) w -= 2;   // keep the bank on the level ground before it
    geo.push({ k: 'ramp', x0: s.x0 - w, x1: s.x0, y: before, h, bank: true });
  }
}

/* 1 SUNSET BLVD — learn the moves: push, jump, ramp, rail, kick, then the first punks */
const S1 = stage({ name: 'SUNSET BLVD', theme: 'sunset', music: 'st1', len: 5200, time: 70 }, B => {
  B.road(-200, 1500);
  // street signs that teach the moves (round 1 only)
  B.o('sign', 70, null, { t: ['HOLD → TO SKATE', 'A = JUMP'] });
  B.o('sign', 560, null, { t: ['RAMP AHEAD!', 'KEEP YOUR SPEED'] });
  B.o('sign', 930, null, { t: ['LAND ON THE RAIL', 'TO GRIND'] });
  B.o('sign', 1270, null, { t: ['B = KICK'] });
  B.o('sign', 2580, null, { t: ['B IN THE AIR = SPIN', 'LAND IT TO SCORE!'] });
  B.tapes(220, 192, 6, 22);                         // roll along
  B.o('cone', 420);
  B.tapes(520, 170, 5, 18, 18);                      // jump them
  B.ramp(700, 44, 18);                               // the first ramp
  B.tapes(780, 158, 6, 20, 30);
  B.o('letter', 900, 130, { c: 'B' });
  B.rail(1020, 1260, 172);                           // the first rail
  B.tapes(1040, 160, 9, 26);
  B.o('cone', 1330); B.o('cone', 1360);
  B.o('punk', 1460);
  B.road(1500, 1560, 192); B.road(1560, 2300);       // a curb step
  B.o('check', 1580);
  B.tapes(1640, 184, 4, 20);
  B.o('barrier', 1840);
  B.tapes(1832, 160, 3, 16, 10);
  B.plat(1880, 1980, 170); B.plat(1990, 2090, 150);  // bus-stop roof steps
  B.o('letter', 2040, 120, { c: 'L' });
  B.rail(2120, 2280, 172);
  B.tapes(2130, 162, 6, 26);
  B.o('punk', 2420); B.o('cone', 2470);
  // a trench in the road (the first pit)
  B.road(2300, 2560); B.o('cone', 2530); B.road(2620, 3800);
  B.tapes(2560, 160, 4, 18, 16);
  B.o('helmet', 2700, 180);
  B.ramp(2800, 44, 18);
  B.rail(2900, 3140, 150);                           // a high rail off the ramp
  B.tapes(2910, 140, 8, 28);
  B.o('letter', 3040, 116, { c: 'A' });
  B.o('check', 3260);
  B.o('punk', 3380); B.o('punk', 3480);
  B.o('barrier', 3600);
  B.road(3800, 3880, 194); B.road(3880, 5600, 188);  // up onto the boulevard (two curbs)
  B.rail(3940, 4100, 160); B.rail(4140, 4300, 150);  // two rails: hop from one to the next
  B.tapes(3950, 150, 6, 26); B.tapes(4150, 140, 6, 26);
  B.o('letter', 4120, 120, { c: 'Z' });
  B.o('cone', 4380); B.o('cone', 4400); B.o('cone', 4420);
  B.o('punk', 4560);
  B.ramp(4640, 44, 18, 188);
  B.tapes(4720, 150, 5, 22, 26);
  B.o('letter', 4780, 116, { c: 'E' });
  B.o('juice', 4880, 170);
  B.o('goal', 5000);
});

/* 2 HARBOR — containers, the water, the bulldog and the first biker */
const S2 = stage({ name: 'HARBOR', theme: 'harbor', music: 'st2', len: 5600, time: 70 }, B => {
  B.road(-200, 700);
  B.tapes(200, 192, 5, 22);
  B.o('bull', 520);
  B.block(700, 820, 176); B.road(820, 980);          // a container to step up on (jump)
  B.tapes(708, 168, 5, 22);
  B.road(1040, 1500);                                  // water between the quays
  B.tapes(980, 166, 3, 22, 14);
  B.rail(1120, 1340, 170);
  B.tapes(1130, 160, 8, 26);
  B.o('letter', 1240, 130, { c: 'B' });
  B.o('biker', 1300);
  B.road(1580, 2640);
  B.tapes(1500, 160, 4, 20, 20);
  B.o('check', 1640);
  B.block(1760, 1880, 172); B.block(1880, 2000, 148); B.plat(2000, 2100, 148); // stacked containers
  B.tapes(1890, 140, 9, 22);
  B.o('letter', 2060, 110, { c: 'L' });
  B.o('bull', 2240); B.o('cone', 2300);
  B.ramp(2420, 44, 18);
  B.rail(2520, 2760, 140);                             // a crane's girder
  B.tapes(2530, 130, 9, 26);
  B.road(2700, 3900);
  B.o('biker', 2900); B.o('barrier', 3060);
  B.o('check', 3300);
  B.o('punk', 3400); B.o('bull', 3520);
  B.o('letter', 3560, 148, { c: 'A' });
  B.block(3700, 3820, 176);
  B.road(3960, 4500);
  B.tapes(3830, 160, 5, 26, 16);
  B.o('helmet', 3990, 176);
  B.rail(4060, 4260, 168); B.tapes(4070, 158, 7, 28);
  B.o('letter', 4300, 140, { c: 'Z' });
  B.o('biker', 4300);
  B.road(4580, 5800);
  B.tapes(4500, 160, 4, 22, 16);
  B.o('punk', 4700); B.o('cone', 4760); B.o('cone', 4780);
  B.ramp(4900, 44, 18); B.tapes(4980, 156, 5, 22, 26);
  B.o('letter', 5040, 128, { c: 'E' });
  B.o('goal', 5400);
});

/* 3 DOWNTOWN — night: up from the street onto the rooftops, gaps between the buildings, pipes to grind, flower pots */
const S3 = stage({ name: 'DOWNTOWN', theme: 'downtown', music: 'st3', len: 5800, time: 75 }, B => {
  B.road(-200, 620);
  B.o('potman', 300, 120); B.tapes(300, 190, 3, 20);
  B.o('punk', 520);
  B.block(620, 960, 180);                              // the first roof (jump up)
  B.tapes(640, 170, 4, 20);
  B.rail(700, 900, 160); B.tapes(712, 150, 7, 28);
  B.o('letter', 930, 136, { c: 'B' });
  B.block(1010, 1400, 176);                            // across the first gap
  B.tapes(960, 150, 3, 22, 12);
  B.o('bull', 1200);
  B.plat(1280, 1360, 152);                             // a water-tank stand
  B.tapes(1290, 144, 4, 20);
  B.block(1400, 1600, 160);                            // step up (a stair housing)
  B.ramp(1540, 40, 16, 160);
  B.block(1660, 2100, 184);                            // a lower roof after the jump
  B.tapes(1600, 130, 5, 20, 20);
  B.o('check', 1700);
  B.rail(1800, 2060, 164); B.tapes(1812, 154, 9, 28);
  B.o('punk', 2000);
  B.block(2160, 2560, 176);
  B.tapes(2100, 156, 3, 22, 14);
  B.o('potman', 2380, 116); B.o('barrier', 2300);
  B.o('letter', 2460, 140, { c: 'L' });
  B.block(2620, 2700, 168); B.block(2760, 2840, 160); B.block(2900, 3300, 168);   // stepping stones
  B.tapes(2630, 160, 3, 20); B.tapes(2770, 152, 3, 20);
  B.o('helmet', 2940, 168);
  B.rail(3000, 3240, 148); B.tapes(3010, 138, 8, 28);
  B.o('letter', 3120, 116, { c: 'A' });
  B.o('check', 3360);
  B.block(3360, 3800, 176);
  B.o('bull', 3560); B.o('punk', 3700);
  B.ramp(3740, 44, 18, 176);
  B.block(3860, 4300, 184);
  B.tapes(3800, 136, 5, 22, 24);
  B.rail(3920, 4100, 166); B.rail(4140, 4280, 156); B.tapes(3930, 156, 6, 28); B.tapes(4150, 146, 5, 28);
  B.o('letter', 4120, 132, { c: 'Z' });
  B.block(4360, 4800, 176);
  B.o('potman', 4560, 112); B.o('cone', 4620); B.o('cone', 4640);
  B.road(4860, 6000);                                  // down to the street again
  B.tapes(4800, 160, 4, 20, 16);
  B.o('letter', 5000, 148, { c: 'E' });
  B.o('juice', 5100, 190);
  B.o('punk', 5200);
  B.o('goal', 5560);
});

/* 4 HIGHWAY — night: traffic to ride on, the guard rail, bikers in packs */
const S4 = stage({ name: 'HIGHWAY', theme: 'highway', music: 'st4', len: 6200, time: 75 }, B => {
  B.road(-200, 6400);
  B.o('sign', 120, null, { t: ['JUMP ON THE CARS!'] });
  B.tapes(200, 192, 5, 22);
  B.o('car', 420, null, { v: 1.3 });
  B.tapes(460, 156, 5, 18);
  B.rail(700, 1100, 176); B.tapes(712, 166, 13, 30);    // the guard rail
  B.o('letter', 900, 146, { c: 'B' });
  B.o('biker', 1050);
  B.o('car', 1300, null, { v: 1.4 }); B.o('car', 1420, null, { v: 1.4 });
  B.tapes(1300, 156, 8, 20);
  B.o('check', 1700);
  B.o('barrier', 1920); B.o('cone', 1970); B.o('cone', 1990);
  B.ramp(2000, 44, 18); B.plat(2100, 2260, 148);        // up onto a sign gantry
  B.tapes(2110, 140, 7, 22);
  B.o('letter', 2240, 120, { c: 'L' });
  B.o('biker', 2200); B.o('biker', 2340);
  B.rail(2400, 2800, 176); B.tapes(2410, 166, 13, 30);
  B.o('car', 2700, null, { v: 1.5 });
  B.o('punk', 2900);
  B.o('letter', 3000, 146, { c: 'A' });
  B.o('check', 3300);
  B.o('car', 3460, null, { v: 1.2 }); B.o('car', 3560, null, { v: 1.6 });
  B.tapes(3460, 152, 6, 22);
  B.o('biker', 3600); B.o('biker', 3680);
  B.o('helmet', 3800, 186);
  B.o('barrier', 4000);
  B.rail(4120, 4520, 176); B.tapes(4130, 166, 13, 30);
  B.o('letter', 4400, 146, { c: 'Z' });
  B.o('car', 4560, null, { v: 1.4 });
  B.o('bull', 4700);
  B.ramp(4800, 44, 18); B.plat(4900, 5060, 148); B.tapes(4910, 140, 7, 22);
  B.o('letter', 5040, 120, { c: 'E' });
  B.o('biker', 5100); B.o('car', 5300, null, { v: 1.5 });
  B.o('juice', 5500, 190);
  B.o('goal', 5900);
});

/* 5 NEON ARCADE — the neon district, then BARON on his trike: kick his oil drums back at him */
const S5 = stage({ name: 'NEON ARCADE', theme: 'neon', music: 'st5', len: 99999, time: 99, boss: 4200 }, B => {
  B.road(-200, 1000);
  B.tapes(200, 192, 5, 22);
  B.o('punk', 500); B.o('punk', 600);
  B.ramp(800, 44, 18); B.tapes(870, 150, 4, 22, 16);
  B.road(1060, 1700);
  B.tapes(1000, 152, 4, 18, 14);
  B.o('letter', 1030, 146, { c: 'B' });
  B.rail(1120, 1320, 170); B.tapes(1130, 160, 8, 26);
  B.o('potman', 1400, 116); B.o('bull', 1500);
  B.o('check', 1600);
  B.block(1760, 2000, 180);
  B.tapes(1700, 160, 3, 20, 12);
  B.o('letter', 1900, 150, { c: 'L' });
  B.road(2060, 99999);
  B.tapes(2000, 160, 3, 20, 12);
  B.o('biker', 2100); B.o('punk', 2300);
  B.rail(2400, 2600, 168); B.rail(2640, 2840, 156); B.tapes(2410, 158, 7, 28); B.tapes(2650, 146, 7, 28);
  B.o('letter', 2620, 128, { c: 'A' });
  B.o('barrier', 2960); B.o('cone', 3040);
  B.o('check', 3200);
  B.o('potman', 3360, 112); B.o('punk', 3460);
  B.o('letter', 3560, 150, { c: 'Z' });
  B.ramp(3700, 44, 18); B.tapes(3780, 152, 5, 22, 22);
  B.o('letter', 3840, 128, { c: 'E' });
  B.o('juice', 3960, 190);
  B.o('check', 4100);
  B.o('baron', 4300);
});

window.RollerStages = [S1, S2, S3, S4, S5];
window.RollerGY = GY;
})();

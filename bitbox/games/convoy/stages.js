/* CONVOY KING — the five legs of the run to Hope Springs (and the training yard). claude/bitbox-convoy-spec.md §5.
   A stage is a stretch of road: `road` keypoints [distance, centre x, half width, surface] (eased between points; the
   surface holds until the next point: hw highway, dirt, bridge (girder walls), tunnel (dark), city), and `ev`, what turns up
   at a distance: [d, kind, options]. Distances are in pixels of road; the rig cruises at about 2.3 a frame.
   Kinds — from behind: spike (chain biker), gun (sidecar gunner), rod (rammer), buggy (harpoon), van (armour); from ahead:
   torch (firebomb biker); on the road: oil, cones, block (barricade with a gap), spikes (strip), rock (falls from the cliff),
   tumble; for the rig: depot (a trailer to hitch: water / magnet / tnt), gas (filling station), fuel, wrench, star. */
(function () {
'use strict';
// a run of bikers from behind, n of them, alternating sides (or all on one)
const pack = (d, k, n, side, gap) => Array.from({ length: n }, (_, i) => [d + i * (gap || 70), k, { side: side === 'LR' ? (i % 2 ? 'R' : 'L') : side }]);
const line = (d, n, x, gap) => Array.from({ length: n }, (_, i) => [d + i * (gap || 26), 'star', { x }]);
const cat = (...a) => [].concat(...a).sort((p, q) => p[0] - q[0]);

const STAGES = [
  { name: 'ROUTE 99', music: 'st1', theme: 'desert', boss: 'crusher', len: 9200,
    road: [[0, 120, 58, 'hw'], [1800, 120, 58, 'hw'], [2600, 104, 58, 'hw'], [3600, 136, 58, 'hw'], [4400, 120, 52, 'hw'], [6000, 120, 52, 'hw'], [6800, 100, 58, 'hw'], [7800, 120, 60, 'hw'], [9200, 120, 64, 'hw']],
    ev: cat(
      pack(420, 'spike', 2, 'LR', 120), [[700, 'tumble', { x: 60 }]], line(900, 5, 92),
      pack(1300, 'spike', 3, 'L', 60), pack(1700, 'spike', 3, 'R', 60), [[1950, 'oil', { x: 140 }]],
      pack(2300, 'torch', 2, 'LR', 110), [[2500, 'depot', { cargo: 'tnt', side: 'R' }]], line(2700, 6, 120),
      pack(3000, 'spike', 4, 'LR', 50), [[3300, 'cones', { x: 136, n: 4 }]], pack(3500, 'torch', 3, 'LR', 80),
      [[3900, 'rod', { side: 'L' }], [4300, 'tumble', { x: 180 }], [4500, 'fuel', { x: 100 }]],
      pack(4700, 'spike', 5, 'LR', 45), [[5100, 'block', { gap: 150 }]], [[5400, 'gas', { side: 'L' }]],
      pack(5700, 'gun', 1, 'R'), pack(5900, 'spike', 3, 'L', 50), [[6200, 'oil', { x: 96 }], [6300, 'oil', { x: 140 }]],
      pack(6500, 'torch', 3, 'LR', 70), [[6900, 'rod', { side: 'R' }], [7100, 'rod', { side: 'L' }]], line(7300, 6, 100),
      pack(7600, 'spike', 6, 'LR', 40), [[8000, 'wrench', { x: 120 }]], pack(8200, 'gun', 2, 'LR', 160), [[8600, 'star', { x: 120 }]],
      // the oncoming traffic: a car in the other lane every so often (swing the trailers into it and they crash)
      [[620, 'civ'], [1150, 'civ'], [1500, 'civ'], [2050, 'civ'], [2150, 'civ', { horn: 0 }], [2900, 'civ'], [3400, 'civ'], [4150, 'civ'], [4900, 'civ'],
       [5250, 'civ', { horn: 0 }], [5800, 'civ'], [6400, 'civ'], [7000, 'civ'], [7450, 'civ'], [7900, 'civ'], [8400, 'civ'], [8450, 'civ', { horn: 0 }]]) },
  { name: 'RED CANYON', music: 'st2', theme: 'canyon', boss: 'scorpion', len: 9600,
    road: [[0, 120, 54, 'hw'], [900, 120, 48, 'hw'], [1700, 96, 44, 'hw'], [2600, 144, 44, 'hw'], [3400, 110, 44, 'hw'], [4300, 120, 46, 'hw'], [5000, 120, 34, 'bridge'], [7200, 120, 46, 'hw'], [8000, 140, 46, 'hw'], [8800, 120, 58, 'dirt'], [9600, 120, 62, 'dirt']],
    ev: cat(
      pack(300, 'spike', 3, 'LR', 70), [[800, 'rock', { x: 100 }], [1000, 'rock', { x: 150 }]], pack(1200, 'buggy', 1, 'R'),
      [[1500, 'depot', { cargo: 'water', side: 'L' }]], pack(1800, 'torch', 3, 'LR', 80), [[2100, 'rock', { x: 130 }], [2200, 'rock', { x: 160 }]],
      pack(2400, 'spike', 4, 'L', 50), pack(2800, 'buggy', 2, 'LR', 200), [[3100, 'spikes', { x: 110 }]], line(3300, 6, 110),
      pack(3600, 'gun', 1, 'L'), pack(3800, 'spike', 4, 'R', 50), [[4100, 'fuel', { x: 120 }], [4200, 'rock', { x: 104 }]],
      // the iron bridge: two lanes between the girders, the gang in single file
      pack(5200, 'spike', 4, 'LR', 90), [[5600, 'oil', { x: 120 }]], pack(5900, 'rod', 1, 'L'), pack(6200, 'torch', 3, 'LR', 90),
      [[6500, 'wrench', { x: 120 }]], pack(6700, 'spike', 3, 'R', 60),
      [[7400, 'gas', { side: 'R' }]], pack(7600, 'buggy', 2, 'LR', 160), [[7900, 'rock', { x: 130 }], [8000, 'rock', { x: 160 }]],
      pack(8200, 'spike', 6, 'LR', 40), pack(8700, 'van', 1, 'L'), line(9000, 6, 120)) },
  { name: 'NEON NIGHTS', music: 'st3', theme: 'night', boss: 'vipers', len: 9800,
    road: [[0, 120, 64, 'city'], [2200, 120, 64, 'city'], [2500, 120, 46, 'tunnel'], [3700, 120, 64, 'city'], [4500, 100, 60, 'city'], [5300, 140, 60, 'city'], [6000, 120, 46, 'tunnel'], [7400, 120, 64, 'city'], [9800, 120, 66, 'city']],
    ev: cat(
      pack(300, 'spike', 4, 'LR', 60), pack(700, 'rod', 1, 'R'), [[900, 'depot', { cargo: 'magnet', side: 'L' }]], line(1100, 6, 140),
      pack(1400, 'gun', 2, 'LR', 120), pack(1800, 'torch', 3, 'LR', 70),
      // the first tunnel: only the headlights show
      pack(2600, 'spike', 5, 'LR', 50), pack(3000, 'rod', 1, 'L'), [[3300, 'oil', { x: 120 }]], pack(3400, 'spike', 3, 'R', 50),
      [[3900, 'cones', { x: 100, n: 5 }]], pack(4100, 'van', 1, 'R'), [[4500, 'fuel', { x: 100 }]], pack(4700, 'gun', 2, 'LR', 100),
      [[5100, 'block', { gap: 140 }]], [[5500, 'gas', { side: 'R' }]], pack(5600, 'torch', 4, 'LR', 60),
      pack(6100, 'spike', 6, 'LR', 45), pack(6600, 'rod', 2, 'LR', 160), [[7000, 'wrench', { x: 120 }]],
      pack(7600, 'van', 1, 'L'), pack(7900, 'gun', 2, 'LR', 90), pack(8300, 'spike', 6, 'LR', 40), [[8800, 'depot', { cargo: 'tnt', side: 'R' }]]) },
  { name: 'RAIL RUN', music: 'st4', theme: 'rail', boss: 'mammoth', len: 10200,
    road: [[0, 136, 56, 'hw'], [3000, 136, 56, 'hw'], [3600, 140, 50, 'hw'], [5200, 140, 50, 'hw'], [5800, 132, 58, 'hw'], [10200, 140, 62, 'hw']],
    ev: cat(
      pack(300, 'spike', 4, 'LR', 50), pack(700, 'buggy', 2, 'LR', 150), [[1000, 'depot', { cargo: 'water', side: 'R' }]],
      pack(1400, 'rod', 2, 'LR', 120), pack(1800, 'torch', 4, 'LR', 60), [[2200, 'oil', { x: 120 }], [2300, 'oil', { x: 160 }]],
      pack(2500, 'gun', 2, 'LR', 80), pack(2900, 'van', 1, 'R'), line(3200, 6, 150), pack(3500, 'spike', 6, 'LR', 40),
      [[3900, 'block', { gap: 160 }]], [[4100, 'fuel', { x: 130 }]], pack(4300, 'buggy', 2, 'LR', 120), pack(4700, 'rod', 2, 'LR', 100),
      [[5200, 'gas', { side: 'R' }]], pack(5500, 'torch', 4, 'LR', 50), pack(5900, 'van', 2, 'LR', 300), [[6500, 'wrench', { x: 140 }]],
      pack(6800, 'spike', 7, 'LR', 36), pack(7300, 'gun', 3, 'LR', 80), [[7700, 'spikes', { x: 140 }]], pack(8000, 'buggy', 2, 'LR', 120),
      pack(8400, 'rod', 2, 'LR', 120), [[8800, 'depot', { cargo: 'magnet', side: 'R' }]], pack(9100, 'spike', 6, 'LR', 40)) },
  { name: "JACKAL'S DEN", music: 'st5', theme: 'fort', boss: 'warrig', len: 10600,
    road: [[0, 120, 56, 'dirt'], [1500, 120, 56, 'dirt'], [2200, 120, 40, 'bridge'], [3200, 120, 56, 'dirt'], [4200, 100, 50, 'dirt'], [5000, 140, 50, 'dirt'], [5800, 120, 60, 'dirt'], [7000, 120, 42, 'bridge'], [8000, 120, 60, 'dirt'], [10600, 120, 66, 'dirt']],
    ev: cat(
      pack(300, 'spike', 5, 'LR', 45), pack(700, 'torch', 3, 'LR', 70), [[1000, 'depot', { cargo: 'tnt', side: 'L' }]], pack(1200, 'van', 1, 'R'),
      [[1700, 'block', { gap: 120 }]], pack(2300, 'spike', 4, 'LR', 60), pack(2700, 'rod', 1, 'R'), [[3000, 'fuel', { x: 120 }]],
      pack(3300, 'gun', 3, 'LR', 70), pack(3700, 'buggy', 2, 'LR', 100), [[4000, 'spikes', { x: 100 }], [4050, 'spikes', { x: 140 }]],
      [[4400, 'wrench', { x: 100 }]], pack(4600, 'spike', 7, 'LR', 36), [[5200, 'block', { gap: 150 }]], [[5400, 'gas', { side: 'L' }]],
      pack(5700, 'van', 2, 'LR', 200), pack(6100, 'torch', 5, 'LR', 50), pack(6600, 'rod', 2, 'LR', 120),
      pack(7100, 'spike', 4, 'LR', 80), [[7500, 'oil', { x: 120 }]], pack(7800, 'gun', 2, 'LR', 100), [[8100, 'depot', { cargo: 'water', side: 'R' }]],
      pack(8400, 'buggy', 3, 'LR', 90), pack(8800, 'van', 2, 'LR', 160), pack(9300, 'spike', 8, 'LR', 34), line(9800, 8, 120)) },
];
// the training yard: a long straight with nothing scripted (the lessons put things on the road)
const TRAIN = { name: 'TRAINING YARD', music: 'train', theme: 'desert', len: 1e9, road: [[0, 120, 60, 'hw']], ev: [] };

window.ConvoyStages = STAGES; window.ConvoyTrain = TRAIN;
})();

/* STORM HERDER — the farms. Each is one screen (the field x 6…314, y 44…222): the pen (its gate on one side, and the
   chute: two short rails that run out from the gate), what stands in the way (trees, rocks, bushes, a pond), where the
   flock grazes at the start (in groups: x, y, r, n sheep), how many sheep must be in the pen when the storm breaks, and when the wolves come (at: the part of the
   storm gauge gone, side: l / r / b). time: seconds of storm gauge at NORMAL. claude/bitbox-storm-spec.md §面. */
window.StormStages = [
  { name: 'GREEN HILL', sub: 'A SUNNY MORNING', theme: 'meadow', time: 80, sheep: 10, quota: 8,
    pen: { x: 232, y: 92, w: 74, h: 100, gate: 'l', g0: 124, g1: 162 },
    flock: [{ x: 62, y: 84, r: 16, n: 5 }, { x: 116, y: 186, r: 16, n: 5 }], dog: { x: 30, y: 200 },
    props: [{ k: 'tree', x: 52, y: 70 }, { k: 'tree', x: 150, y: 214 }, { k: 'rock', x: 150, y: 74 }, { k: 'bush', x: 196, y: 214 }, { k: 'tree', x: 300, y: 62 }, { k: 'rock', x: 24, y: 112 }],
    wolves: [{ at: 0.12, side: 'b' }, { at: 0.6, side: 'l' }] },
  { name: 'MILL POND', sub: 'CLOUDS GATHER', theme: 'pond', time: 90, sheep: 12, quota: 10,
    pen: { x: 12, y: 50, w: 80, h: 66, gate: 'b', g0: 34, g1: 72 },
    flock: [{ x: 252, y: 180, r: 18, n: 7 }, { x: 270, y: 76, r: 14, n: 5 }], dog: { x: 300, y: 214 },
    pond: { x: 172, y: 120, rx: 44, ry: 26 },
    props: [{ k: 'tree', x: 120, y: 62 }, { k: 'tree', x: 300, y: 70 }, { k: 'rock', x: 96, y: 168 }, { k: 'bush', x: 230, y: 92 }, { k: 'tree', x: 40, y: 214 }, { k: 'rock', x: 214, y: 160 }],
    wolves: [{ at: 0.22, side: 'r' }, { at: 0.45, side: 'l' }, { at: 0.7, side: 'b' }] },
  { name: 'CRAG TOP', sub: 'THE WIND RISES', theme: 'crag', time: 110, sheep: 14, quota: 10,
    pen: { x: 124, y: 92, w: 76, h: 60, gate: 't', g0: 144, g1: 180 },
    flock: [{ x: 160, y: 200, r: 18, n: 6 }, { x: 44, y: 150, r: 14, n: 4 }, { x: 282, y: 146, r: 14, n: 4 }], dog: { x: 300, y: 214 },
    props: [{ k: 'rock', x: 60, y: 80 }, { k: 'rock', x: 262, y: 104 }, { k: 'rock', x: 96, y: 150 }, { k: 'rock', x: 236, y: 172 }, { k: 'tree', x: 28, y: 214 }, { k: 'tree', x: 296, y: 214 }, { k: 'bush', x: 160, y: 66 }, { k: 'rock', x: 300, y: 60 }],
    wolves: [{ at: 0.15, side: 'l' }, { at: 0.35, side: 'r' }, { at: 0.55, side: 'b' }, { at: 0.72, side: 'l' }] },
];

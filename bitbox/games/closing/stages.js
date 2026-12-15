/* CLOSING TIME — the rounds. All three are the same bar (THE RUSTY ANCHOR) on the same night, later and rowdier.
   start: the customers in the bar when the round starts [kind, x, y]; queue: the ones who come out of the back room
   later, one every `every` frames while fewer than `cap` are on the floor; time: seconds on the clock. */
window.ClosingRounds = [
  { name: 'ROUND 1', sub: 'LAST ORDERS', time: 90, every: 300, cap: 5, music: 'st1',
    start: [['sot', 120, 176], ['sot', 200, 196], ['rowdy', 250, 170], ['sot', 90, 210], ['rowdy', 170, 214]],
    queue: ['sot', 'rowdy', 'sot'] },
  { name: 'ROUND 2', sub: 'THE MUGS FLY', time: 100, every: 280, cap: 6, music: 'st1',
    start: [['sot', 110, 180], ['rowdy', 200, 172], ['slinger', 280, 200], ['sot', 150, 212], ['rowdy', 240, 214]],
    queue: ['rowdy', 'sot', 'slinger', 'rowdy', 'sot'] },
  { name: 'ROUND 3', sub: 'THE BIG LUG', time: 110, every: 260, cap: 6, music: 'st1',
    start: [['lug', 230, 190], ['sot', 120, 176], ['rowdy', 170, 212], ['slinger', 286, 172], ['sot', 96, 206]],
    queue: ['rowdy', 'slinger', 'sot', 'lug', 'rowdy', 'sot', 'rowdy'] },
];

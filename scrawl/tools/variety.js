#!/usr/bin/env node
/* SCRAWL — variety check. node scrawl/tools/variety.js
   1) Map likeness: for two dungeons of the same size, the share of rooms with the same type in the same cell plus the share of shared
      corridors (Jaccard). Measured for 60 days of "today's dungeon" (each day vs the next and vs the next 6), the 8 chapters, and
      floors 1–3 of the same run. 2) Events: how often a run meets the same event card twice; runs of the same card in a row.
   3) Bosses: how often two consecutive days share the same boss line-up. Pass: mean likeness < .35, max < .55 between neighbouring
   days; no two neighbouring days with the same three bosses more than 1 in 10; repeated events in a run < 0.6 on average. */
const E = require('../engine.js'), AI = require('../ai.js'), D = E.D;
function typeMatch(a, b) { if (a.W !== b.W) return 0; let same = 0; a.nodes.forEach((n, i) => { if (n.type === b.nodes[i].type) same++; }); return same / a.nodes.length; }
const ends = m => m.start + '-' + m.lair;
function like(a, b) {
  if (a.W !== b.W || a.H !== b.H) return 0;
  let same = 0; a.nodes.forEach((n, i) => { if (n.type === b.nodes[i].type) same++; });
  const ea = new Set(), eb = new Set(); a.adj.forEach((l, i) => l.forEach(j => { if (j > i) ea.add(i + '-' + j); })); b.adj.forEach((l, i) => l.forEach(j => { if (j > i) eb.add(i + '-' + j); }));
  let inter = 0; ea.forEach(k => { if (eb.has(k)) inter++; });
  return .5 * same / a.nodes.length + .5 * inter / (ea.size + eb.size - inter);
}
const day = k => { const d = new Date(Date.UTC(2026, 11, 1 + k)); return d.toISOString().slice(0, 10); };
const runs = []; for (let k = 0; k < 66; k++) runs.push(E.newRun({ seed: E.dailySeed(day(k)), diff: 1, party: ['knight'] }));
let next = [], week = [], sameBoss = 0, tm = [], sameEnds = 0;
for (let k = 0; k < 60; k++) { next.push(like(runs[k].map, runs[k + 1].map)); tm.push(typeMatch(runs[k].map, runs[k + 1].map)); if (ends(runs[k].map) === ends(runs[k + 1].map)) sameEnds++; for (let j = 2; j <= 6; j++) week.push(like(runs[k].map, runs[k + j].map)); if (runs[k].bosses.join() === runs[k + 1].bosses.join()) sameBoss++; }
const st = a => ({ mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3), max: +Math.max(...a).toFixed(3) });
const ch = []; for (let i = 0; i < D.CHAPTERS.length; i++) for (let j = i + 1; j < D.CHAPTERS.length; j++) { const a = E.newRun({ chapter: D.CHAPTERS[i].id, party: ['knight'] }), b = E.newRun({ chapter: D.CHAPTERS[j].id, party: ['knight'] }); if (a.map.W === b.map.W) ch.push(like(a.map, b.map)); }
// floors of one run: play through with the smart bot and keep each floor's map
const fl = []; for (let s = 0; s < 40; s++) { const S = E.newRun({ seed: 900 + s, diff: 1, party: ['knight'] }); const maps = [S.map]; let f = 0; let n = 0; while (!S.over && n++ < 4000) { AI.apply(S, AI.decide(S, 'smart')); S.fx.length = 0; if (S.floor !== f) { f = S.floor; maps.push(S.map); } } for (let i = 1; i < maps.length; i++) fl.push(like(maps[i - 1], maps[i])); }
// events per run
let rep = 0, back = 0, nr = 0; for (let s = 0; s < 120; s++) { const S = E.newRun({ seed: 3000 + s, diff: s % 5, party: ['rogue', 'cleric'] }); const seen = []; let n = 0; const orig = S.decks; while (!S.over && n++ < 5000) { const d = AI.decide(S, 'smart'); AI.apply(S, d); S.fx.forEach(e => { if (e.t === 'event') seen.push(e.id); }); S.fx.length = 0; } nr++; rep += seen.length - new Set(seen).size; for (let i = 1; i < seen.length; i++) if (seen[i] === seen[i - 1]) back++; }
// chance level: two maps with the same room mix but unrelated seeds
const rnd = []; for (let k = 0; k < 200; k++) rnd.push(like(E.newRun({ seed: 77 + k, diff: 1, party: ['knight'] }).map, E.newRun({ seed: 99000 + k, diff: 1, party: ['knight'] }).map));
const out = { chanceLevel: st(rnd), dailyNext: st(next), dailyRoomTypeSameCell: st(tm), sameEntranceAndLairNextDay: sameEnds + '/60', dailyWeek: st(week), sameBossesNextDay: sameBoss + '/60', chapters: st(ch), floorsOfARun: st(fl), repeatedEventsPerRun: +(rep / nr).toFixed(2), sameEventTwiceInARow: back };
console.log(JSON.stringify(out, null, 1));
const ok = out.dailyNext.mean <= out.chanceLevel.mean + .03 && out.dailyNext.max < .55 && out.dailyRoomTypeSameCell.mean < .25 && sameEnds <= 6 && sameBoss <= 6 && out.repeatedEventsPerRun < .6 && back === 0 && out.floorsOfARun.max < .55;
console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);

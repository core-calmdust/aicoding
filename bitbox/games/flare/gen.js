/* FLARE DIVE — the generated shafts (claude/bitbox-flare-spec.md §12; こあ2 2026-12-13「STORY（通常）＋NORMAL（生成）＋
   デイリーで遊べるように」). STORY plays the stages as they were made. NORMAL draws a new layout of every stage for each
   game; DAILY draws one from the date (UTC), the same for everyone that day.
   A layout keeps all of a stage's chunks — its foes, rock, gems, lanterns and difficulty — and only reorders and mirrors
   the chunks between the first (the start) and the last (the beacon, or the boss's lair). The game draws only from POOL:
   layouts tools/bitbox-flare-gen.js has already put through the same checks as the stages as made
   (tools/bitbox-flare-check.js: the beacon is reached, no pit without a way out, every pick-up can be had) and through
   the rule that no column of shaft opens straight down further than it did in the stage as made.
   A layout code: one token per middle slot in order, the index (base 36) of the chunk put there, '~' before it = mirrored. */
(function () {
'use strict';
// POOL (tools/bitbox-flare-gen.js)
const POOL = [
  ["23~1~5~764~0","21~5~67043","3614~5~70~2","~4~5217~0~36","~5~2607134","~37~4~12~50~6","~571~0~3~2~6~4","4~01~23~7~56","~43~7~6~1052","0~61~4~32~5~7","~16~0572~3~4","7~4~51~0~2~36","~1~743~025~6","6~572~3~14~0","~3~0~7~4~5~2~16","0~1~23~7~564","~06~1437~5~2","~2~4~51~3~0~7~6","13~2570~6~4","~3~1~72~6~45~0","~15~7~2~6~430","~2713~405~6","6~5~371~402","~32~5~6~74~1~0","53~1~7~2604","~1~5724~0~36","7~41253~6~0","27~035~6~41","6072~453~1","41~6~0~3~57~2"],
  ["~6~21~4350","~01653~42","~34~65~0~2~1","~5~162~0~34","0~1~4~65~32","1~2~0543~6","0~1~4~5~3~62","4~56~12~3~0","351~04~26","1~03~4~2~5~6","30~62541","~45012~3~6","~32~1~6~0~45","~3~025~6~14","~2~6~3~015~4","1062~534","~4~2~51~60~3","2~536410","1~453~6~2~0","~3~4521~6~0","531~2604","20~3~6514","6~410~2~35","~0~23~5~461","124~5~3~60","3~5~04~126","2561~0~3~4","~4~61~0~2~53","3~540~12~6","4~21~0~5~6~3"],
  ["~13~0~4~2","2~013~4","~2~014~3","0~1234","2~1~3~0~4","4~0~123","4~2~30~1","~20~1~4~3","0~1~423","2~13~0~4","4~320~1","3~04~21","~0423~1","~3~2~4~01","~32~041","~1~3~0~4~2","0~13~24","~2~3~0~1~4","0~1~324","~4~3~2~0~1","4~2~3~01","32~1~0~4","23~4~0~1","~0~4~321","~32~1~04","~3~0124","~4~230~1","~01~23~4","~0~1234","~3~0~142"],
  ["~5~64~1~20~3","5~63~4~012","120~4~6~5~3","0~512~3~6~4","645120~3","03~42~561","0~2~15436","~14~0~63~25","6~0~4153~2","~5~1062~3~4","1~63~2~04~5","~3~6~5~4~120","~105463~2","0~32~514~6","~360~542~1","~3~015~26~4","~1~56~0~2~4~3","1~2~46~30~5","64~2~3~510","~3~5240~16","6~2~403~1~5","~365~2~1~0~4","~10526~43","~3~2~45~6~0~1","5~143~6~0~2","6~5~2~314~0","~154~6~03~2","52~4~3~061","~56~0~4312","625431~0"],
  ["1~0~2~34","3~01~2~4","012~34","~1230~4","~4~0~2~31","0~312~4","3012~4","~30214","~02~3~14","~3~1~0~24","~0~2~3~41","~34~2~01","3024~1","1~20~34","4~3021","3~201~4","043~2~1","~3~1204","~4~03~2~1","32~041","4~20~31","02~1~3~4","~40~32~1","43~0~2~1","~30421","3~2~104","34~201","031~24","1~203~4","40~23~1"],
];
// END POOL
const flip = id => id[0] === '~' ? id.slice(1) : '~' + id;
const FG = {
  POOL,
  // a stage's chunk list for a layout code
  build(def, code) {
    const ch = def.chunks, mid = ch.slice(1, -1), out = [ch[0]];
    for (const m of code.match(/~?[0-9a-z]/g) || []) { const id = mid[parseInt(m.replace('~', ''), 36)]; out.push(m[0] === '~' ? flip(id) : id); }
    out.push(ch[ch.length - 1]);
    return out;
  },
  // the layout codes of a whole game, one per stage, drawn with seed (any 32-bit number)
  pick(seed, n) {
    let s = seed >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const out = []; for (let i = 0; i < n; i++) { const p = POOL[i] || []; out.push(p.length ? p[Math.floor(r() * p.length)] : null); }
    return out;
  },
  // today (UTC) as 'YYYYMMDD', and the seed of a day
  today(now) { const d = new Date(now || Date.now()); return d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0'); },
  daySeed(day) { let h = 2166136261; for (const c of 'flare-daily-' + day) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; },
};
window.FlareGen = FG;
})();

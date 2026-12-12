// PETTANTAN! (Famicom): the five stages (the bonus, the tutorial) as JSON for the Python art tools
'use strict';
const Ph = require('./phys.js'), { STAGES, BONUS, TUT } = require('./stages.js');
const lv = def =>  { const L = Ph.makeLevel(def); return { name: def.name, theme: def.theme, g: Array.from(L.g), ladders: L.ladders, poles: L.poles, springs: L.springs.map(s => ({ x: s.x, y: s.y })), clouds: L.clouds.map(c => ({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, w: c.w })), dango: L.dango.map(d => ({ c: d.c, r: d.r })), items: L.items, fans: L.fans, mallets: L.mallets, perch: L.perch, start: L.start }; };
const out = STAGES.map(lv);
out.push({ name: BONUS.name, theme: 'night', bonus: BONUS });
// the tutorial's lessons after the bonus (LV[6..15])
for (const t of TUT) out.push(Object.assign(lv(t), { key: t.key }));
process.stdout.write(JSON.stringify(out));

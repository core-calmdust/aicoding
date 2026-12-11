// PETTANTAN! (Famicom): the five stages (and the bonus) as JSON for the Python art tools
'use strict';
const Ph = require('./phys.js'), { STAGES, BONUS } = require('./stages.js');
const out = STAGES.map(def => { const L = Ph.makeLevel(def); return { name: def.name, theme: def.theme, g: Array.from(L.g), ladders: L.ladders, poles: L.poles, springs: L.springs.map(s => ({ x: s.x, y: s.y })), clouds: L.clouds.map(c => ({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, w: c.w })), dango: L.dango.map(d => ({ c: d.c, r: d.r })), items: L.items, fans: L.fans, mallets: L.mallets, perch: L.perch, start: L.start }; });
out.push({ name: BONUS.name, theme: 'night', bonus: BONUS });
process.stdout.write(JSON.stringify(out));

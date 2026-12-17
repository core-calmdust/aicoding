// dump the browser version's sprites (sprites.js) and palette (core.js) as JSON for tools/sprites.py
'use strict';
const fs = require('fs'), path = require('path');
const GB = path.join(__dirname, '../../../bitbox');
globalThis.window = globalThis;
require(path.join(GB, 'games/ghost/sprites.js'));
const core = fs.readFileSync(path.join(GB, 'js/core.js'), 'utf8');
const m = core.match(/const PAL = (\{[\s\S]*?\});/);
const PAL = Function('return ' + m[1])();
// (and the hazards drawn by game.js drawShot: tools/dump-shots.js)
const S = Object.assign({}, globalThis.GhostSprites);
const SH = path.join(__dirname, '../build/art/shots.json');
// (KING CUCKOO's bob, its glow and its weights are blocks of the boss's own: tools/boss.py)
if (fs.existsSync(SH)) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(SH, 'utf8')))) if (!/^(ck(bob|glow|wt)|st(hrt|col))/.test(k)) S[k] = v;   // (the bosses' own blocks: tools/boss.py)
// (what moves in the backdrops: tools/dump-amb.js)
const AM = path.join(__dirname, '../build/art/amb.json');
if (fs.existsSync(AM)) Object.assign(S, JSON.parse(fs.readFileSync(AM, 'utf8')));
process.stdout.write(JSON.stringify({ PAL, S }));

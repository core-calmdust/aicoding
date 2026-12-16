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
if (fs.existsSync(SH)) Object.assign(S, JSON.parse(fs.readFileSync(SH, 'utf8')));
process.stdout.write(JSON.stringify({ PAL, S }));

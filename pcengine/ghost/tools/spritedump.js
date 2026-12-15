// dump the browser version's sprites (sprites.js) and palette (core.js) as JSON for tools/sprites.py
'use strict';
const fs = require('fs'), path = require('path');
const GB = path.join(__dirname, '../../../bitbox');
globalThis.window = globalThis;
require(path.join(GB, 'games/ghost/sprites.js'));
const core = fs.readFileSync(path.join(GB, 'js/core.js'), 'utf8');
const m = core.match(/const PAL = (\{[\s\S]*?\});/);
const PAL = Function('return ' + m[1])();
process.stdout.write(JSON.stringify({ PAL, S: globalThis.GhostSprites }));

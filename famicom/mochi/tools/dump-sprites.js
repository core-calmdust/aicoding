// dump the arcade sprites (bitbox/games/mochi/sprites.js) as JSON for the Famicom converters
const path = require('path');
global.window = global; global.BB = { defSprites() {} };
require(path.join(__dirname, '../../../bitbox/games/mochi/sprites.js'));
const S = window.MochiSprites, out = {};
for (const k in S) out[k] = S[k];
Object.assign(out, require('./king-fc.js'));   // this ROM's own Mochi King (king-fc.js)
process.stdout.write(JSON.stringify(out));

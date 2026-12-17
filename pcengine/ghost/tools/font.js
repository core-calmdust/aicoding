// GHOST TRAIN (PC Engine): the BITBOX arcade font (bitbox/js/core.js FONT, 7×7, marks above) as build/font.bin:
// 10 bytes a glyph (rows -2 … 7; bit 7 = the left column) for codes 32-127, then the extras (EXTRA, codes 128 on).
'use strict';
const fs = require('fs'), path = require('path');
const core = fs.readFileSync(path.join(__dirname, '../../../bitbox/js/core.js'), 'utf8');
const a = core.indexOf('const G7 = '), b = core.indexOf('const FONT = G7;');
const FONT = Function(core.slice(a, b) + '; return G7;')();
const EXTRA = ['★', '♥', '↑', '↓', '→', '←'];
const out = Buffer.alloc((96 + EXTRA.length) * 10);
const put = (i, f) => { if (!f) return; const n = f.length / 7, top = n === 10 ? 0 : 2; for (let r = 0; r < n; r++) { let v = 0; for (let q = 0; q < 7; q++) if (f[r * 7 + q] === '#') v |= 0x80 >> q; out[i * 10 + top + r] = v; } };
for (let c = 32; c < 128; c++) put(c - 32, FONT[String.fromCharCode(c)]);
EXTRA.forEach((ch, i) => { if (!FONT[ch]) console.error('no glyph', ch); put(96 + i, FONT[ch]); });
fs.writeFileSync(path.join(__dirname, '../build/font.bin'), out);
// (the ROM's own copy: rows 0-7 only, 8 bytes a glyph)
const o8 = []; for (let i = 0; i < out.length / 10; i++) for (let r = 2; r < 10; r++) o8.push(out[i * 10 + r]);
fs.writeFileSync(path.join(__dirname, '../build/font.inc'), o8.join(',') + '\n');
fs.writeFileSync(path.join(__dirname, '../build/fontdig.inc'), o8.slice(16 * 8, 26 * 8).join(',') + '\n');   // (the digits alone: src/rec2.c)
if (require.main === module) console.log('glyphs', 96 + EXTRA.length, 'missing ascii:', [...Array(96).keys()].filter(i => !FONT[String.fromCharCode(i + 32)]).map(i => String.fromCharCode(i + 32)).join(''));
module.exports = { EXTRA };

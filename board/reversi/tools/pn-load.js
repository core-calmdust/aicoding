// An engine of its own (a copy of engine.js + engine.wasm in a directory of its own: several can live in one process, each
// with its own weights) — for tools that play two evaluations against each other (tools/pn-match.js) or need the wasm
// exports (tools/pn-mpc.js):   const { E, WX } = require('./pn-load.js')(weightsFile [, variant])
// weightsFile: tables (v4 / v5, .gz) or a network's blob (tools/train/netz/pnet-export.py; raw or .gz); default the site's
// weights.bin.gz. variant: tools/variants/engine_<variant>.wasm instead of engine.wasm.
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
module.exports = function (wfile, variant) {
  const RV = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-pn-'));
  fs.writeFileSync(path.join(dir, 'engine.js'), fs.readFileSync(path.join(RV, 'engine.js'), 'utf8').replace('let WX = null, WON = false;', 'let WX = null, WON = false; globalThis.__rvwx = () => WX;'));
  fs.copyFileSync(variant ? path.join(__dirname, 'variants', `engine_${variant}.wasm`) : path.join(RV, 'engine.wasm'), path.join(dir, 'engine.wasm'));
  const E = require(path.join(dir, 'engine.js')), WX = globalThis.__rvwx();
  let b = fs.readFileSync(wfile || path.join(RV, 'weights.bin.gz'));
  if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b);
  E.setWeights(new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~1))), 30);   // (a v5 file and a blob say what they are)
  return { E, WX };
};

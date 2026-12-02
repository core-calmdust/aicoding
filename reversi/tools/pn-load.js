// (test builds, -DPNET) an engine whose evaluation is the pattern network of tools/train/netz/pnet.py:
//   const { E, WX } = require('./pn-load.js')(weightsFile, pnetBlob [, variant = 'pn'])
// A copy of engine.js beside tools/variants/engine_<variant>.wasm in a directory of its own (engine.js loads the engine.wasm
// next to it), the tables loaded as usual, then the blob (tools/train/netz/pnet-export.py) into the engine's memory.
// pnetBlob = null: the same build with the tables (to compare like with like).
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
module.exports = function (wfile, blob, variant) {
  const RV = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rv-pn-'));
  fs.writeFileSync(path.join(dir, 'engine.js'), fs.readFileSync(path.join(RV, 'engine.js'), 'utf8').replace('let WX = null, WON = false;', 'let WX = null, WON = false; globalThis.__rvwx = () => WX;'));
  fs.copyFileSync(path.join(__dirname, 'variants', `engine_${variant || 'pn'}.wasm`), path.join(dir, 'engine.wasm'));
  for (const f of ['book.bin']) if (fs.existsSync(path.join(RV, f))) fs.copyFileSync(path.join(RV, f), path.join(dir, f));
  const E = require(path.join(dir, 'engine.js')), WX = globalThis.__rvwx();
  const buf = zlib.gunzipSync(fs.readFileSync(wfile || path.join(RV, 'weights.bin.gz')));
  E.setWeights(new Int16Array(buf.buffer, buf.byteOffset, buf.length / 2), 60);
  if (blob) {
    const b = fs.readFileSync(blob), p = WX.pn_alloc(b.length);
    if (!p) throw new Error('pn_alloc');
    new Uint8Array(WX.memory.buffer, p, b.length).set(b);
    if (!WX.pn_set(1)) throw new Error('pn_set: not a pnet blob');
    WX.clear_tt();
  }
  return { E, WX };
};

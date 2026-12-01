/* 共通キャラ図鑑：似ている組を洗い出す。全身の絵を 24×24 に縮めて色つきで比べ、差の小さい順に出す。
   node tools/shared-chars/similar.js [件数=30] */
const path = require('path'), fs = require('fs');
let sharp; try { sharp = require('sharp'); } catch (e) { sharp = require('/opt/npm-tools/node_modules/sharp'); }
const ROOT = path.join(__dirname, '..', '..'), IMG = path.join(ROOT, 'shared', 'chars', 'img');
(async () => {
  const R = require(path.join(ROOT, 'shared', 'chars', 'roster.js')).filter(d => fs.existsSync(path.join(IMG, d.id + '.webp')));
  const V = [];
  for (const d of R) { const { data } = await sharp(path.join(IMG, d.id + '.webp')).flatten({ background: '#ffffff' }).resize(24, 24).raw().toBuffer({ resolveWithObject: true }); V.push(data); }
  const out = [];
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { let s = 0; const a = V[i], b = V[j]; for (let k = 0; k < a.length; k++) { const q = a[k] - b[k]; s += q * q; } out.push([Math.sqrt(s / a.length), i, j]); }
  out.sort((x, y) => x[0] - y[0]);
  const n = +(process.argv[2] || 30);
  out.slice(0, n).forEach(([s, i, j]) => console.log(s.toFixed(1), R[i].id, R[i].b, R[i].n.ja, '|', R[j].id, R[j].b, R[j].n.ja));
})();

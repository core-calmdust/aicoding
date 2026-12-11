// Trade Lab: add one daily market report to reports.json (branch trade-report). The format and the procedure are in claude/tradelab-spec.md.
// usage: node tradelab/tools/report-add.js <path to reports.json> '<json: {"d":20261208,"v":{"jp":0,"us":1,"fut":1,"fx":0,"crypto":-1},"ja":"…","en":"…"}>'
// Checks the record, replaces a record of the same date, keeps the list sorted by date. Never edit past dates: the comparison in paper
// trading is only fair if a view is written BEFORE the market moves.
const fs = require('fs'), [,, file, arg] = process.argv, MK = ['jp', 'us', 'fut', 'fx', 'crypto'];
const r = JSON.parse(arg), die = m => { console.error('NG: ' + m); process.exit(1); };
if (!Number.isInteger(r.d) || r.d < 20261201 || r.d > 20991231) die('d (YYYYMMDD)');
if (!r.v || typeof r.v !== 'object') die('v');
for (const k of MK) if (![-1, 0, 1].includes(r.v[k])) die('v.' + k + ' must be -1, 0 or 1');
for (const k of Object.keys(r.v)) if (!MK.includes(k)) die('unknown market ' + k);
for (const k of ['ja', 'en']) if (typeof r[k] !== 'string' || r[k].length < 20 || r[k].length > 500) die(k + ' (20-500 characters)');
const today = (() => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); })();
if (r.d !== today && !process.env.ANYDATE) die('d must be today in Japan (' + today + '): past and future dates are not written');
let A = []; try { A = JSON.parse(fs.readFileSync(file)); } catch (e) {}
const rec = { d: r.d, at: new Date().toISOString().slice(0, 16) + 'Z', v: Object.fromEntries(MK.map(k => [k, r.v[k]])), ja: r.ja, en: r.en };
A = A.filter(x => x.d !== r.d).concat(rec).sort((x, y) => x.d - y.d);
fs.writeFileSync(file, '[\n' + A.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log('ok', A.length, 'reports, latest', A[A.length - 1].d);

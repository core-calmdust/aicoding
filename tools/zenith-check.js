#!/usr/bin/env node
/* ZENITH（arcade/zenith）の走りの検査：sim.js と track.js をそのまま Node で動かし、自機を AI に任せて 3 周走らせる。
   使い方:
     node tools/zenith-check.js                 全クラス × 4 マシンを 1 回ずつ（順位・タイム・最低 SHIELD・爆発・リタイア）
     node tools/zenith-check.js --burn 40       自機は直線で SHIELD が 40 より上なら BOOST を踏み続ける（燃やしすぎの確認）
     node tools/zenith-check.js --seed 7 --cls master --mach blue
   ページの読み込みと同じく 'zen/track' を './track.js' に直した写しを一時フォルダに作って読む。 */
const fs = require('fs'), path = require('path'), os = require('os');
const SRC = path.join(__dirname, '../arcade/zenith/js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zenith-'));
for (const f of ['track.js', 'sim.js']) fs.writeFileSync(path.join(tmp, f.replace('.js', '.mjs')), fs.readFileSync(path.join(SRC, f), 'utf8').replace(/from 'zen\/(\w+)'/g, "from './$1.mjs'"));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const { COURSES } = await import(path.join(tmp, 'track.mjs'));
  const { Race, PLAYABLE, KMH } = await import(path.join(tmp, 'sim.mjs'));
  const tk = COURSES[0];
  const burnAt = arg('burn') != null ? +arg('burn') : null;
  const classes = arg('cls') ? [arg('cls')] : ['novice', 'standard', 'master'], machs = arg('mach') ? [arg('mach')] : PLAYABLE;
  let fail = 0;
  console.log(`course ${tk.name}: ${tk.N} segments, ${tk.tubes.length} tube(s), height ${tk.ylo.toFixed(0)}..${tk.yhi.toFixed(0)}`);
  for (const cls of classes) for (const mach of machs) {
    const seed = +(arg('seed', 1)) + mach.length * 13 + cls.length;
    const evs = {};
    const r = new Race(tk, { gm: cls, mach, ta: 0, seed, mem: { rel: {} } }, { ev: n => { evs[n] = (evs[n] || 0) + 1; } });
    const P = r.P;
    // the player's machine: the AI's line, and (with --burn) a boost held on the straights while the shield is above the mark
    P.ai = { lane: +arg('lane', 0), skill: 1.0, cd: 999, boostAt: burnAt == null ? 200 : 1e9, wall: 0, auto: burnAt == null ? 2 : 1 };
    const inp = burnAt == null ? null : { h: k => k === 'b' && P.sh > burnAt && Math.abs(tk.C[((Math.floor(P.z + 30) % tk.N) + tk.N) % tk.N]) < 0.004, p: () => false, ax: null };
    let low = 100, burnF = 0, vmax = 0, k = 0, gain = { bloom: 0, wild: 0, load: 0, pit: 0 };
    while (k < 12000 && !(r.S.mode === 'finish' && (r.S.t2 || 0) > 5)) {
      if (inp) { const b = inp.h('b'); P.ai.burnT = b ? 2 : 0; if (b) P.ai.boostAt = 0; }
      r.step(null); k++;
      if (r.S.mode !== 'race' && r.S.mode !== 'finish') continue;
      low = Math.min(low, P.sh); if (P.burn) burnF++; vmax = Math.max(vmax, P.v);
      if (P.chgK && gain[P.chgK] != null) gain[P.chgK] += P.chg;
    }
    const t = P.fin ? (P.fin / 60).toFixed(2) + 's' : '—';
    // a failure is a race that never ends (stuck, or the lap counting broken); a retirement of the AI driver is reported, not failed
    if (r.S.mode !== 'finish') fail++;
    console.log(`${cls.padEnd(8)} ${mach.padEnd(5)} ${r.S.lost ? (r.S.why || 'LOST').padEnd(13) : ('P' + P.rank).padEnd(13)} ${t.padStart(8)}  laps ${P.lapT.map(x => (x / 60).toFixed(2)).join(' / ')}  shield≥${low.toFixed(0)} burn ${burnF}f  top ${(vmax * KMH).toFixed(0)}km/h  +own ${gain.bloom.toFixed(0)} +wild ${gain.wild.toFixed(0)} +dip ${gain.load.toFixed(0)} +pit ${gain.pit.toFixed(0)}  wrecks ${r.S.cars.filter(c => c.gone).length}  ground ${(() => { const B = r.B; let g = 0, a = 0, m = 0; for (let j = 0; j < B.own.length; j++) { const u = (j % 48) / 48 * 4.8 - 2.4; if (Math.abs(u) > 1) continue; if (B.own[j] === 255) a++; else if (B.own[j]) { g++; if (B.own[j] === P.id + 1) m++; } } const n = B.rows * 20; return 'live ' + (g / n * 100).toFixed(0) + '% mine ' + (m / n * 100).toFixed(1) + '% ash ' + (a / n * 100).toFixed(0) + '%'; })()}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (fail) { console.log(`::error::${fail} race(s) never ended`); process.exit(1); }
})();

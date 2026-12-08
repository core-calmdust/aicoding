#!/usr/bin/env node
/* だつごくスライダー！ — check of the rule course boards and texts (2026-12-08).
   node tools/tutcheck.js → for every board of TUT_BASIC / TUT_RULE in app.js: solvable, the optimal move count equals the stored o,
   and for a rule board the rule checks of tools/fun.js pass (the rule really shapes the solution). Then every text the course shows
   exists in all 14 languages. Exit code 1 on any failure. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js'), F = require('./fun.js');
const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const a = src.indexOf('const TUT_BASIC = ['), b = src.indexOf('const TUT_COL');
const { TUT_BASIC, TUT_RULE } = new Function(src.slice(a, b) + '; return { TUT_BASIC, TUT_RULE };')();
let bad = 0;
const fail = (...m) => { bad++; console.log('NG', ...m); };
function check(name, rec0, rule) {
  const rec = Object.assign({ w: 6, h: 6 }, rec0); delete rec.m;
  if (rec.g.length !== rec.w * rec.h) return fail(name, 'grid size');
  const P = E.decode(rec), r = E.solve(P, P.s0, 3000000);
  if (r.n !== rec.o) return fail(name, `optimal ${r.n} ≠ stored ${rec.o}`);
  const an = F.analyze(rec);
  if (rule && !an.ok) return fail(name, an.why.join(', '));
  const pieces = new Set(rec.g.replace(/[.#%kx]/g, '')).size + (rec.g.match(/[kx]/g) || []).length;
  console.log('ok', name.padEnd(14), `o=${rec.o}`, `pieces=${pieces}`, `fun=${an.score}`);
}
TUT_BASIC.forEach((s, i) => check(`basic ${i + 1} ${s.id}`, s.rec, !!s.rec.r));
for (const m of Object.keys(TUT_RULE)) check(`rule ${m}`, TUT_RULE[m], !['silent', 'big'].includes(m));
// texts
global.window = {};
for (const f of ['i18n.js', 'i18n-more.js', 'i18n-v2.js', 'i18n-v3.js', 'i18n-v4.js', 'i18n-tut.js']) require(path.join(__dirname, '..', f));
const I = window.JB_I18N, LANGS = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar'];
const keys = ['help', 'u.next', 'u.prev', 'u.home', 'u.rules', 'tc.over', 'tc.help.ok0', 'tc.rtask', 'tc.rok', 'tc.spot', 'tc.more', 'tc.fin', 'tc.ready', 'tc.left', 'tc.goleft', 'tc.halden', 'tc.play', 'tc.again', 'tc.rdone', 'tc.try', 'ru.d'];
TUT_BASIC.forEach(s => ['h', 'b', 't', 'ok'].forEach(k => keys.push(`tc.${s.id}.${k}`)));
Object.keys(TUT_RULE).forEach(m => keys.push('mo.' + m, 'mo.' + m + '.s', 'mo.' + m + '.r'));
for (const l of LANGS) for (const k of keys) if (!I[l] || !I[l][k]) fail('text', l, k);
console.log(bad ? `${bad} problem(s)` : 'all good');
process.exit(bad ? 1 : 0);

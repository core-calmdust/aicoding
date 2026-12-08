#!/usr/bin/env node
/* にょろろんアナゴン — choose the stages from the candidates (/tmp/nobi-gen, tools/gen.js) and write stages.json and daily.json.
   Per chapter: drop rooms below the chapter's fun line (engine funScore, about the 30th percentile), and the same room twice (also turned or mirrored);
   then 30 rooms spread over the chapter's difficulty (one per band of D, the best fun score in each band), ordered by D with a
   saw-tooth in every five (a small rest before the peak). The first stages of chapter 1 are the smallest rooms (they teach).
   The ★★★ target time (tm, tenths of a second): a model of a focused first try — seeing the room, each cell drawn, each real
   decision, the reading the traps need, the rules to keep in mind.
   Today's puzzles: easy / normal / hard from de / dm / dh, the fun line, and no room that is also a stage. */
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const { sim } = require('./sim.js');
const NEAR = 3, SIM_MAX = .6;   // (2026-12-04 ユーザー「似たようなステージが続く」) no two rooms this alike within 3 places
const DIR = process.argv[2] || '/tmp/nobi-gen';
const PER = 30;
const CH = [   // the fun line of each chapter: about the 30th percentile of its candidates (tools/gen.js), so the duller third is never used
  { set: 'c1', g: 'p', q: 50 }, { set: 'c2', g: 'p', q: 70 }, { set: 'c3', g: 'p', q: 85 }, { set: 'c4', g: 'w', q: 85 },
  { set: 'c5', g: 'o', q: 85 }, { set: 'c6', g: 'o', q: 85 }, { set: 'c7', g: 'z', q: 85 }, { set: 'c8', g: 's', q: 70 },
  { set: 'c9', g: 'f', q: 85 }, { set: 'c10', g: 'x', q: 70 }, { set: 'c11', g: 'x', q: 72 }, { set: 'c12', g: 'x', q: 70 },
  // (2026-12-07 ユーザー「ステージをかなり拡充して欲しい（既存ステージも、新規ルールでも」) one more chapter for every group (13–19) and the new
  // rules: the starfish (20, 21), the sand tunnel (22, 23), the switch and its rocks (24, 25), and all of them (26).
  // pre = the chapter (index) whose 20 cleared stages open this one. The first twelve chapters are never chosen again: they are
  // read from stages.json as they are (the players' records are kept by chapter and stage number).
  { set: 'c13', g: 'p', q: 70, pre: 2 }, { set: 'c14', g: 'w', q: 70, pre: 3 }, { set: 'c15', g: 'o', q: 70, pre: 5 }, { set: 'c16', g: 'z', q: 70, pre: 6 },
  { set: 'c17', g: 's', q: 70, pre: 7 }, { set: 'c18', g: 'f', q: 70, pre: 8 }, { set: 'c19', g: 'x', q: 65, pre: 11 },
  { set: 'c20', g: 'g', q: 60, pre: 2 }, { set: 'c21', g: 'g', q: 70, pre: 19 }, { set: 'c22', g: 't', q: 65, pre: 19 }, { set: 'c23', g: 't', q: 70, pre: 21 },
  { set: 'c24', g: 'k', q: 65, pre: 21 }, { set: 'c25', g: 'k', q: 70, pre: 23 }, { set: 'c26', g: 'x', q: 65, pre: 24 },
];
const KEEP = 12;
const RK = { warp: 'w', arrow: 'o', str: 's', turn: 's', zone: 'z', food: 'f', goal: 'g', tun: 't', sw: 'k' };
// at most 7 cells wide (a 360 px phone keeps 40 px cells, claude/nobiru-quality.md 1b)
const MAXW = 7;
const load = set => { let out = []; for (const f of fs.readdirSync(DIR)) if (f.startsWith(set + '-') && f.endsWith('.json')) out = out.concat(JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))); return out.filter(J => J.w <= MAXW); };
// a room's key, the same for its 8 turns and mirrors
function canon(J) {
  const keys = [];
  for (let t = 0; t < 8; t++) {
    let w = J.w, h = J.h; const cells = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push([x, y, J.g[y * w + x] === '#' ? '#' : '.']);
    const tf = ([x, y, c]) => { let X = x, Y = y; if (t & 1) X = w - 1 - X; if (t & 2) Y = h - 1 - Y; if (t & 4) [X, Y] = [Y, X]; return [X, Y, c]; };
    const W = t & 4 ? h : w, H = t & 4 ? w : h, g = new Array(W * H);
    cells.map(tf).forEach(([X, Y, c]) => { g[Y * W + X] = c; });
    const sx = J.s % w, sy = (J.s / w) | 0, [SX, SY] = tf([sx, sy, '']);
    keys.push(W + 'x' + H + ':' + g.join('') + ':' + (SY * W + SX));
  }
  return keys.sort()[0];
}
function parTime(J) {
  const m = J.m, P = E.parse(J);
  const sec = 1.6 + m.cells * .5 + m.dec * 1.3 + Math.log2(1 + m.wr) * 1.1 + P.ruleList.length * 1.6;
  return Math.round(sec * 10);
}
const seen = new Set();
function choose(list, n, qmin) {
  const pool = list.filter(J => J.q >= qmin && !J.m.ab).filter(J => { const k = canon(J); if (seen.has(k)) return false; J._k = k; return true; });
  if (pool.length < n) console.warn('  only', pool.length, 'above the line');
  pool.sort((a, b) => a.m.D - b.m.D);
  const picked = [];
  if (pool.length <= n) picked.push(...pool);
  else {
    // n bands of difficulty between the 5th and 95th percentile; the best fun score of each band
    const lo = pool[Math.floor(pool.length * .04)].m.D, hi = pool[Math.floor(pool.length * .96)].m.D;
    const used = new Set();
    for (let b = 0; b < n; b++) {
      const a0 = lo + (hi - lo) * b / n, a1 = lo + (hi - lo) * (b + 1) / n;
      let band = pool.filter(J => !used.has(J) && J.m.D >= a0 && (J.m.D < a1 || b === n - 1));
      if (!band.length) band = pool.filter(J => !used.has(J)).sort((x, y) => Math.abs(x.m.D - (a0 + a1) / 2) - Math.abs(y.m.D - (a0 + a1) / 2)).slice(0, 4);
      // the most fun of the band, less what it shares with the rooms already chosen (a room like one chosen loses)
      const score = J => J.q - 120 * Math.max(0, Math.max(0, ...picked.map(Q => sim(J, Q))) - .45) - (J.ns ? 30 : 0);   // one answer first
      band.sort((x, y) => score(y) - score(x)); used.add(band[0]); picked.push(band[0]);
    }
  }
  picked.forEach(J => seen.add(J._k));
  picked.sort((a, b) => a.m.D - b.m.D);
  // the saw-tooth: in each five, the 3rd and 4th swap (a rest before the peak)
  const out = []; for (let i = 0; i < picked.length; i += 5) { const g = picked.slice(i, i + 5); if (g.length === 5) out.push(g[0], g[1], g[3], g[2], g[4]); else out.push(...g); }
  return spread(out);
}
// move alike rooms apart: while two rooms within NEAR places are SIM_MAX alike (or more), swap the later one with the nearest room
// further on (by difficulty) that is not alike its new neighbours
function spread(list, fixed = 0) {
  const bad = (L, i) => { for (let j = Math.max(0, i - NEAR); j <= Math.min(L.length - 1, i + NEAR); j++) if (j !== i && sim(L[i], L[j]) >= SIM_MAX) return true; return false; };
  for (let round = 0; round < 6; round++) { let moved = false;
    for (let i = fixed; i < list.length; i++) { if (!bad(list, i)) continue;
      const cand = []; for (let j = fixed; j < list.length; j++) if (j !== i && Math.abs(j - i) <= 8) cand.push(j);
      cand.sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
      for (const j of cand) { [list[i], list[j]] = [list[j], list[i]]; if (!bad(list, i) && !bad(list, j)) { moved = true; break; } [list[i], list[j]] = [list[j], list[i]]; } }
    if (!moved) break; }
  return list;
}
const slim = J => { const o = { w: J.w, h: J.h, g: J.g, s: J.s, sol: J.sol, tm: parTime(J), d: +J.m.D.toFixed(2), q: J.q }; if (J.ns) o.ns = J.ns; return o; };
const levels = [];
const OLD = (() => { try { const o = JSON.parse(fs.readFileSync(path.join(__dirname, '../stages.json'), 'utf8')); return o.levels && o.levels.length >= KEEP ? o : null; } catch (e) { return null; } })();
if (OLD) { OLD.levels.slice(0, KEEP).forEach(L => { levels.push(L); L.s.forEach(J => seen.add(canon(J))); });
  try { const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../daily.json'), 'utf8')); for (const k in D) if (Array.isArray(D[k])) D[k].forEach(J => seen.add(canon(J))); } catch (e) {} }
CH.forEach((C, i) => {
  if (OLD && i < KEEP) return;
  let list = load(C.set);
  if (i === 0) { // chapter 1: the smallest rooms first, whatever their fun score (they teach)
    list.sort((a, b) => a.m.cells - b.m.cells);
    const tiny = []; for (const J of list.slice(0, 80)) { if (tiny.length >= 5) break; if (seen.has(canon(J)) || tiny.some(Q => sim(J, Q) >= .5)) continue; tiny.push(J); } tiny.forEach(J => { J._k = canon(J); seen.add(J._k); });
    const rest = choose(list.filter(J => !tiny.includes(J)), PER - tiny.length, C.q);
    const st = spread(tiny.concat(rest), 3).map(slim);
    levels.push({ g: C.g, r: '', s: st }); return;
  }
  const chosen = choose(list, PER, C.q);
  // (2026-12-07: the added chapters keep one room width, so neighbours are more alike) swap rooms up to three places apart while that
  // makes neighbours less alike — the order by difficulty stays close
  { const cost = L => { let t = 0; for (let k = 0; k + 1 < L.length; k++) { t += sim(L[k], L[k + 1]); for (let q = k + 1; q <= Math.min(L.length - 1, k + NEAR); q++) { const v = sim(L[k], L[q]); if (v >= SIM_MAX - .04) t += 10 + v; else if (q === k + 2) t += .3 * v; } } return t; };
    for (let round = 0; round < 8; round++) { let moved = false; for (let a2 = 0; a2 < chosen.length; a2++) for (let b2 = a2 + 1; b2 <= Math.min(chosen.length - 1, a2 + 3); b2++) { const c0 = cost(chosen); [chosen[a2], chosen[b2]] = [chosen[b2], chosen[a2]]; if (cost(chosen) < c0 - 1e-9) moved = true; else [chosen[a2], chosen[b2]] = [chosen[b2], chosen[a2]]; } if (!moved) break; } }
  const st = chosen.map(slim);
  const rs = new Set(); st.forEach(J => E.parse(J).ruleList.forEach(k => rs.add(RK[k])));
  const L = { g: C.g, r: ['w', 'o', 's', 'z', 'f', 'g', 't', 'k'].filter(x => rs.has(x)).join(''), s: st }; if (C.pre != null) L.pre = C.pre; levels.push(L);
  console.log(C.set, st.length, 'D', st[0] && st[0].d, '→', st[st.length - 1] && st[st.length - 1].d, 'q med', st.map(x => x.q).sort((a, b) => a - b)[st.length >> 1]);
});
levels.forEach((L, li) => { if (OLD && li < KEEP) return; let b = 0; L.s.forEach((J, i) => { if (J.w * J.h > L.s[b].w * L.s[b].h || (J.w * J.h === L.s[b].w * L.s[b].h && J.q > L.s[b].q)) b = i; }); L.cover = b; });
fs.writeFileSync(path.join(__dirname, '../stages.json'), JSON.stringify({ v: 1, levels }));
if (OLD) { console.log('stages', levels.reduce((a, L) => a + L.s.length, 0), '(the first', KEEP, 'chapters and the daily puzzles kept)'); process.exit(0); }
// today's puzzles
const daily = {};
// the three tiers never overlap in difficulty (D), the same room only once. (2026-12-05 ユーザー「デイリーが難しすぎる、今のかんたんが
// ふつうくらいでよい」: every tier one step easier) easy ≤ 4.5 < 5 ≤ normal ≤ 8.5 < 10 ≤ hard ≤ 19, from all the daily candidates
// (2026-12-09 ユーザー「かんたんとふつうのレベル差があんまり感じられない」: normal made again by tools/daily-m.js — bigger rooms with
// marks, D 7–9.5, from the dm candidates only)
const DR = { e: [0, 4.5], m: [7, 9.5], h: [10, 19] }, DMIN_CELLS = { m: 34 };
const DPOOL = load('de').concat(load('dm'), load('dh')), DSET = { e: null, m: 'dm', h: null };
for (const [k, qmin] of [['e', 50], ['m', 80], ['h', 75]]) {
  const list = (DSET[k] ? load(DSET[k]) : DPOOL).filter(J => J.q >= qmin && !J.m.ab && J.m.D >= DR[k][0] && J.m.D <= DR[k][1] && J.m.cells >= (DMIN_CELLS[k] || 0) && !seen.has(canon(J)) && (seen.add(canon(J)), true));
  // a fixed shuffle (the same file gives the same days)
  const r = E.rng(E.hashStr('nobi-daily-' + k)); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  daily[k] = list.map(slim).map(J => { delete J.tm; return J; });
  console.log('daily', k, daily[k].length, 'D med', daily[k].map(x => x.d).sort((a, b) => a - b)[daily[k].length >> 1]);
}
try { const old = JSON.parse(fs.readFileSync(path.join(__dirname, '../daily.json'), 'utf8')); if (old.pin) daily.pin = old.pin; } catch (e) {}   // the days kept from an earlier list
fs.writeFileSync(path.join(__dirname, '../daily.json'), JSON.stringify(daily));
console.log('stages', levels.reduce((a, L) => a + L.s.length, 0));

/* 今日の問題の変わり種 (2026-12-11 ユーザー「全てのパズルゲームで、こう言うふうにルールを追加した場合はデイリーのふつう〜難しいに取り入れて
   欲しい（もちろん入って無い普通のステージだけの日があってもよい）」).
   Which days today's ふつう / むずかしい come with a variant rule (変わり種), and which rule — the same on every device and in node
   (the tools that build each game's pool of daily variant boards use it to know how many boards a rule needs).
   A week (Monday → Sunday) is laid out by a seeded shuffle of its seven days: むずかしい takes a rule on four of them, ふつう on three,
   two of those days are shared, and two days a week stay ordinary for both. かんたん never takes a rule.
   The rules come in turn: every rule once (in a seeded order) before any comes again, so a pool of boards per rule runs evenly.
     DailyVar.pick(game, date, tier, plan) → null (an ordinary board) or { r: rule, j: the how-many-th time this rule comes (0, 1, …) }
       plan: [{ from: 'YYYY-MM-DD', m: [rules…], h: [rules…] }, …] — the last entry whose from ≤ date counts; adding a rule later means a
       new entry from a future date (the days before keep their boards).
     DailyVar.days(game, from, to, tier, plan) → [{ d, r, j }] the variant days of a span (the pool builders). No DOM: page and node. */
(function (root) {
'use strict';
function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dayNo = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? Math.round(Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5) : NaN; };
const weekOf = n => Math.floor((n + 3) / 7);   // day 0 (1970-01-01) was a Thursday: weeks start on Monday
// the week's seven days (0 = Monday) in a seeded order: むずかしい on the first four, ふつう on the 3rd to 5th
function weekDays(game, w, tier) {
  const R = rng(hash('dvar:' + game + ':' + w)), p = [0, 1, 2, 3, 4, 5, 6];
  for (let i = 6; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; }
  return tier === 'h' ? p.slice(0, 4) : tier === 'm' ? p.slice(2, 5) : [];
}
const PER = { m: 3, h: 4 };
function entryOf(plan, date) { let E = null; (plan || []).forEach(x => { if (x.from <= date && (!E || x.from >= E.from)) E = x; }); return E; }
// the rules' order in turn c (each rule once), seeded; the first of a turn is never the last of the turn before
function order(game, tier, from, rules, c) {
  const R = rng(hash('dvar:o:' + game + ':' + tier + ':' + from + ':' + c)), a = rules.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  if (c > 0 && a.length > 1) { const prev = order(game, tier, from, rules, c - 1); if (a[0] === prev[prev.length - 1]) { const t = a[0]; a[0] = a[1]; a[1] = t; } }
  return a;
}
function pick(game, date, tier, plan) {
  if (tier !== 'm' && tier !== 'h') return null;
  const E = entryOf(plan, date), rules = E && E[tier]; if (!rules || !rules.length) return null;
  const n = dayNo(date), n0 = dayNo(E.from); if (!(n >= n0)) return null;
  const w = weekOf(n), wd = n - (w * 7 - 3), mine = weekDays(game, w, tier);
  if (!mine.includes(wd)) return null;
  // the how-many-th variant day of this tier since the entry's first day
  const w0 = weekOf(n0), wd0 = n0 - (w0 * 7 - 3);
  let k;
  if (w === w0) k = mine.filter(x => x >= wd0 && x < wd).length;
  else { k = weekDays(game, w0, tier).filter(x => x >= wd0).length + (w - w0 - 1) * PER[tier] + mine.filter(x => x < wd).length; }
  const L = rules.length, c = Math.floor(k / L), r = order(game, tier, E.from, rules, c)[k % L];
  return { r, j: c };
}
function days(game, from, to, tier, plan) {
  const out = []; for (let n = dayNo(from); n <= dayNo(to); n++) { const d = new Date(n * 864e5).toISOString().slice(0, 10), x = pick(game, d, tier, plan); if (x) out.push(Object.assign({ d }, x)); }
  return out;
}
const API = { pick, days, dayNo };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DailyVar = API;
})(typeof window !== 'undefined' ? window : globalThis);

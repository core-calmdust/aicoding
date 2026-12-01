/* さんすうクロス — shape pools per difficulty and the stage chapters (shared by the page and tools/) */
(function (root) {
'use strict';
const SHAPES = {
  easy:   ['plus', 'ell', 'tee', 'corner', 'ibeam', 'hbar', 'cup', 'zig', 'ring', 'stairs', 'ladder', 'twin', 'tower'],
  normal: ['twin', 'tower', 'crossWin', 'four', 'chain4', 'steps3', 'snake'],   // (2026-12-01 v2: only shapes where two or more cross-equation steps are the rule)
  hard:   ['window', 'twin', 'tower', 'crossWin', 'four', 'chain4', 'steps3', 'snake'],
  order:  ['ell4', 'comb4', 'step4', 'ring4', 'ring4x'],
  expert: ['four', 'chain4', 'steps3'],
};
// the daily puzzle: three levels, each with its own pool (the large shapes for HARD)
const DAILY = { e: ['easy', ['ring', 'stairs', 'ladder', 'twin', 'tower', 'ibeam', 'zig']], m: ['normal', ['twin', 'tower', 'crossWin', 'four', 'chain4', 'steps3', 'snake']], h: ['hard', ['four', 'chain4', 'crossWin', 'steps3', 'snake', 'twin', 'tower']] };
// stages: 8 chapters × 25
const CHAPTERS = [
  { id: 'first',  diff: 'easy',   shapes: ['plus', 'ell', 'tee', 'corner', 'ibeam', 'hbar', 'cup', 'zig'], color: '#6aa84f' },
  { id: 'rings',  diff: 'easy',   shapes: ['ring', 'stairs', 'ladder', 'twin', 'tower'], color: '#4f9fa8' },
  { id: 'times',  diff: 'normal', shapes: ['twin', 'tower', 'crossWin'], color: '#5b6abf' },
  { id: 'links',  diff: 'normal', shapes: ['four', 'chain4', 'steps3', 'snake'], color: '#7a5cb8' },
  { id: 'divide', diff: 'hard',   shapes: ['window', 'twin', 'tower', 'crossWin'], color: '#b8577a' },
  { id: 'big',    diff: 'hard',   shapes: ['four', 'chain4', 'steps3', 'snake'], color: '#c4703a' },
  { id: 'order',  diff: 'order',  shapes: ['ell4', 'comb4', 'step4', 'ring4', 'ring4x'], color: '#b8902a' },
  { id: 'master', diff: 'expert', shapes: ['four', 'chain4', 'steps3'], color: '#3d3a4a' },
];
const PER = 25, NEED = 15;   // stages per chapter; clears in a chapter that open the next one
const api = { SHAPES, DAILY, CHAPTERS, PER, NEED };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MathCrossPools = api;
})(typeof window !== 'undefined' ? window : this);

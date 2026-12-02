/* さんすうクロス — shape pools per difficulty and the stage chapters (shared by the page and tools/) */
(function (root) {
'use strict';
const SHAPES = {
  easy:   ['plus', 'ell', 'tee', 'corner', 'ibeam', 'hbar', 'cup', 'zig', 'ring', 'stairs', 'ladder', 'twin', 'tower'],
  normal: ['twin', 'tower', 'crossWin', 'steps3', 'snake'],   // (v3: shapes with a long enough chain)
  hard:   ['tower', 'four', 'chain4', 'steps3'],
  order:  ['comb4', 'step4', 'ring4x'],
  expert: ['four', 'chain4'],
};
// the daily puzzle: three levels, each with its own pool (the large shapes for HARD)
const DAILY = { e: ['easy', ['ring', 'stairs', 'ladder', 'twin', 'tower', 'ibeam', 'zig']], m: ['normal', ['twin', 'tower', 'crossWin', 'steps3', 'snake']], h: ['hard', ['four', 'chain4', 'steps3', 'tower']] };
// stages: 8 chapters × 25
const CHAPTERS = [
  { id: 'first',  diff: 'easy',   shapes: ['plus', 'ell', 'tee', 'corner', 'ibeam', 'hbar', 'cup', 'zig'], color: '#6aa84f' },
  { id: 'rings',  diff: 'easy',   shapes: ['ring', 'stairs', 'ladder', 'twin', 'tower'], color: '#4f9fa8' },
  { id: 'times',  diff: 'normal', shapes: ['twin', 'tower', 'crossWin'], color: '#5b6abf' },
  { id: 'links',  diff: 'normal', shapes: ['steps3', 'snake', 'crossWin', 'twin'], color: '#7a5cb8' },
  { id: 'divide', diff: 'hard',   shapes: ['tower', 'steps3', 'four'], color: '#b8577a' },
  { id: 'big',    diff: 'hard',   shapes: ['four', 'chain4', 'steps3'], color: '#c4703a' },
  { id: 'order',  diff: 'order',  shapes: ['comb4', 'step4', 'ring4x'], color: '#b8902a' },
  { id: 'master', diff: 'expert', shapes: ['four', 'chain4'], color: '#3d3a4a' },
];
// stages per chapter (100 since 2026-12-02: 1-25 the course, 26-100 more practice at the same level); clears that open the next chapter
const PER = 100, COURSE = 25, NEED = 15;
const api = { SHAPES, DAILY, CHAPTERS, PER, COURSE, NEED };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MathCrossPools = api;
})(typeof window !== 'undefined' ? window : this);

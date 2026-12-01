/* さんすうクロス — shape pools per difficulty and the stage chapters (shared by the page and tools/) */
(function (root) {
'use strict';
const SHAPES = {
  easy:   ['plus', 'ell', 'tee', 'corner', 'ibeam', 'hbar', 'cup', 'zig', 'ring', 'stairs', 'ladder', 'twin', 'tower'],
  normal: ['ring', 'ibeam', 'hbar', 'zig', 'stairs', 'ladder', 'window', 'flag', 'twin', 'tower', 'key', 'crossWin'],
  hard:   ['window', 'flag', 'twin', 'tower', 'key', 'crossWin', 'four', 'steps3', 'snake', 'ladder'],
  order:  ['ell4', 'comb4', 'step4', 'ring4', 'ring4x'],
  expert: ['ring4x', 'twin', 'four', 'snake', 'crossWin', 'steps3'],
};
// the daily puzzle: three levels, each with its own pool (the large shapes for HARD)
const DAILY = { e: ['easy', ['ring', 'stairs', 'ladder', 'twin', 'tower', 'ibeam', 'zig']], m: ['normal', ['ring', 'stairs', 'ladder', 'window', 'flag', 'twin', 'tower', 'key', 'crossWin']], h: ['hard', ['four', 'crossWin', 'steps3', 'snake', 'twin', 'tower', 'key']] };
// stages: 8 chapters × 25
const CHAPTERS = [
  { id: 'first',  diff: 'easy',   shapes: ['plus', 'ell', 'tee', 'corner', 'ibeam', 'hbar', 'cup', 'zig'], color: '#6aa84f' },
  { id: 'rings',  diff: 'easy',   shapes: ['ring', 'stairs', 'ladder', 'twin', 'tower'], color: '#4f9fa8' },
  { id: 'times',  diff: 'normal', shapes: ['ring', 'ibeam', 'hbar', 'zig', 'stairs', 'ladder'], color: '#5b6abf' },
  { id: 'links',  diff: 'normal', shapes: ['window', 'flag', 'twin', 'tower', 'key', 'crossWin'], color: '#7a5cb8' },
  { id: 'divide', diff: 'hard',   shapes: ['window', 'flag', 'twin', 'tower', 'key', 'ladder'], color: '#b8577a' },
  { id: 'big',    diff: 'hard',   shapes: ['four', 'crossWin', 'steps3', 'snake'], color: '#c4703a' },
  { id: 'order',  diff: 'order',  shapes: ['ell4', 'comb4', 'step4', 'ring4', 'ring4x'], color: '#b8902a' },
  { id: 'master', diff: 'expert', shapes: ['ring4x', 'twin', 'four', 'snake', 'crossWin', 'steps3'], color: '#3d3a4a' },
];
const PER = 25, NEED = 15;   // stages per chapter; clears in a chapter that open the next one
const api = { SHAPES, DAILY, CHAPTERS, PER, NEED };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MathCrossPools = api;
})(typeof window !== 'undefined' ? window : this);

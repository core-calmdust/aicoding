/* すうじループ — the shaped boards of the variant set 「かたちの盤」. 'x' = a cell of the board, '.' = no cell.
   Each shape has a name key (i18n 'shape.<k>'). Shapes stay connected and leave no cell that touches the rest only at a corner. */
'use strict';
const RAW = {
  heart: [
    '.xx..xx.',
    'xxxxxxxx',
    'xxxxxxxx',
    'xxxxxxxx',
    '.xxxxxx.',
    '..xxxx..',
    '...xx...'],
  diamond: [
    '...xx...',
    '..xxxx..',
    '.xxxxxx.',
    'xxxxxxxx',
    'xxxxxxxx',
    '.xxxxxx.',
    '..xxxx..',
    '...xx...'],
  cross: [
    '..xxx..',
    '..xxx..',
    'xxxxxxx',
    'xxxxxxx',
    'xxxxxxx',
    '..xxx..',
    '..xxx..'],
  ring: [
    '.xxxxxx.',
    'xxxxxxxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxxxxxxx',
    '.xxxxxx.'],
  house: [
    '...xx...',
    '..xxxx..',
    '.xxxxxx.',
    'xxxxxxxx',
    '.xxxxxx.',
    '.xxxxxx.',
    '.xxxxxx.'],
  cat: [
    'xx....xx',
    'xxx..xxx',
    'xxxxxxxx',
    'xxxxxxxx',
    'xxxxxxxx',
    '.xxxxxx.',
    '..xxxx..'],
  tree: [
    '...xx...',
    '..xxxx..',
    '.xxxxxx.',
    '..xxxx..',
    '.xxxxxx.',
    'xxxxxxxx',
    '...xx...',
    '...xx...'],
  mushroom: [
    '..xxxx..',
    '.xxxxxx.',
    'xxxxxxxx',
    'xxxxxxxx',
    '..xxxx..',
    '..xxxx..',
    '..xxxx..'],
  butterfly: [
    'xx....xx',
    'xxx..xxx',
    'xxxxxxxx',
    '.xxxxxx.',
    'xxxxxxxx',
    'xxx..xxx',
    'xx....xx'],
  arrow: [
    '...x....',
    '..xxx...',
    '.xxxxx..',
    'xxxxxxx.',
    '..xxx...',
    '..xxx...',
    '..xxx...'],
  moon: [
    '..xxxx.',
    '.xxxx..',
    'xxxx...',
    'xxxx...',
    'xxxx...',
    '.xxxx..',
    '..xxxx.'],
  stairs: [
    'xx......',
    'xxxx....',
    'xxxxxx..',
    'xxxxxxxx',
    'xxxxxxxx',
    '..xxxxxx',
    '....xxxx',
    '......xx'],
};
const LIST = Object.keys(RAW).map(t => { const rows = RAW[t], h = rows.length, w = rows[0].length; return { t, w, h, m: rows.join('').replace(/x/g, '.').replace(/\./g, (c, i) => rows.join('')[i] === 'x' ? '.' : '#') }; });
// m: '.' cell, '#' no cell (the engine's form)
function pick(R) { return LIST[Math.floor(R() * LIST.length)]; }
module.exports = { LIST, pick };

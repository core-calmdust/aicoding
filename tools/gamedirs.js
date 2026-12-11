// The game folders of the site, for tools that used to list the repository root with fs.readdirSync(ROOT).
// Since 2026-12-11 a game may live one level down in a category folder (board/, puzzle/, …; see CATEGORIES and
// claude/game-conventions-addendum.md「カテゴリフォルダ」). gameDirs(ROOT) is a drop-in for fs.readdirSync(ROOT): the same
// names as before, except that each category folder is replaced by its children as 'category/child'
// (e.g. 'deduction/seabattle'), so path.join(ROOT, d, …) still finds the game's files.
const fs = require('fs'), path = require('path');
const CATEGORIES = ['board', 'puzzle', 'card', 'deduction', 'arcade', 'lab'];
function gameDirs(root) {
  const out = [];
  for (const d of fs.readdirSync(root)) {
    if (!CATEGORIES.includes(d)) { out.push(d); continue; }
    let kids = []; try { kids = fs.readdirSync(path.join(root, d), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name); } catch (e) {}
    for (const k of kids.sort()) out.push(d + '/' + k);
  }
  return out;
}
module.exports = gameDirs;
module.exports.CATEGORIES = CATEGORIES;

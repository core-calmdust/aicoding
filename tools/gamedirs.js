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
// Games already moved (the redirect table of 404.html, kept by tools/move-game.js): id → 'category/id'.
const MOVED = (() => { try { const h = fs.readFileSync(path.join(__dirname, '..', '404.html'), 'utf8'), o = {};
  for (const m of h.matchAll(/'([a-z0-9-]+)': '([a-z0-9-]+\/[a-z0-9-]+)'/g)) o[m[1]] = m[2]; return o; } catch (e) { return {}; } })();
// the folder of a game id, relative to the repository root ('slither' → 'puzzle/slither' once moved)
const dirOf = id => MOVED[id] || id;
// a page URL written with the old folder (base + 'puzzle/slither/?x') → the folder it lives in now; for tools that open games by id
const fixUrl = u => String(u).replace(/^((?:[a-z]+:\/\/[^/]+)?\/?(?:aicoding\/)?)([a-z0-9-]+)(?=\/|$|\?|#)/, (m, pre, id) => pre + dirOf(id));
module.exports.MOVED = MOVED; module.exports.dirOf = dirOf; module.exports.fixUrl = fixUrl;
// the game ids (folder names without the category), for tools that use the folder name as the game's id
module.exports.gameIds = root => gameDirs(root).map(d => d.split('/').pop());

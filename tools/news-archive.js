// Moves old NEWS lines into the archive (claude/game-conventions-addendum.md, ユーザー指定 2026-11-17：一定期間を過ぎた更新はアーカイブへ).
//   shared/atlas-updates.js          — the lines of the last KEEP_DAYS days (read by the top page and the portal on every visit)
//   shared/atlas-updates-archive.js  — everything older (read only when 「すべての更新」 › アーカイブ is opened)
// The main file also keeps window.ATLAS_UPD_LAST = { gameId: date } for games whose latest line is archived, so the badges and
// the 更新順 order still know when each game was last updated.
// Lines older than DROP_DAYS before the newest are deleted from the archive too (ユーザー指定 2026-12-09：NEWは天井なしで膨らむので
//期限を設けて不要な情報は破棄). Their game's last date stays in ATLAS_UPD_LAST. git history keeps every deleted line.
// The archive's cache number ATLAS_UPD_ARC_V (read by atlas/app.js) goes up whenever the archive changes, so only the
// main file's atlas-updates.js?v= has to be raised.
// Run: node tools/news-archive.js   (news-check.js says when it is due). The window counts back from the newest line.
const fs = require('fs'), path = require('path');
const KEEP_DAYS = 14, DROP_DAYS = 60;
const ROOT = path.join(__dirname, '..'), MAIN = path.join(ROOT, 'shared/atlas-updates.js'), ARC = path.join(ROOT, 'shared/atlas-updates-archive.js');
const load = (f, key) => { if (!fs.existsSync(f)) return []; global.window = {}; delete require.cache[require.resolve(f)]; require(f); return window[key] || []; };
const main = load(MAIN, 'ATLAS_UPDATES'), oldLast = window.ATLAS_UPD_LAST || {}, oldArcV = window.ATLAS_UPD_ARC_V || 6;
const arc = load(ARC, 'ATLAS_UPDATES_ARCHIVE');
const newest = [...main, ...arc].map(u => u[0]).sort().pop();
const day = n => new Date(new Date(newest + 'T00:00:00Z').getTime() - n * 864e5).toISOString().slice(0, 10);
const cut = new Date(new Date(newest + 'T00:00:00Z').getTime() - KEEP_DAYS * 864e5).toISOString().slice(0, 10);   // lines dated before this go
const keep = main.filter(u => u[0] >= cut), moved = main.filter(u => u[0] < cut);
const merged = [...moved, ...arc].sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));   // newest first (stable within a day)
const dropCut = day(DROP_DAYS), all = merged.filter(u => u[0] >= dropCut), dropped = merged.length - all.length;
const last = {};
const ids = u => Array.isArray(u[1]) ? u[1].filter(x => x[0] !== '#') : [u[1]], kept = id => keep.some(k => ids(k).includes(id));   // (a group line lists several games)
merged.forEach(u => ids(u).forEach(id => { if (!kept(id) && !last[id]) last[id] = u[0]; }));
Object.keys(oldLast).forEach(g => { if (!kept(g) && !(last[g] >= oldLast[g])) last[g] = oldLast[g]; });   // games whose lines were all deleted earlier
const arcV = moved.length || dropped ? oldArcV + 1 : oldArcV;
const rows = L => L.map(u => '  ' + JSON.stringify(u)).join(',\n');
const src = fs.readFileSync(MAIN, 'utf8'), head = src.slice(0, src.indexOf('window.ATLAS_UPDATES = ['));
fs.writeFileSync(MAIN, head + 'window.ATLAS_UPDATES = [\n' + rows(keep) + '\n];\n'
  + '// games whose latest line is in the archive (written by tools/news-archive.js — do not edit by hand)\n'
  + 'window.ATLAS_UPD_LAST = ' + JSON.stringify(last) + ';\n'
  + '// the archive\'s cache number (atlas/app.js; written by tools/news-archive.js)\n'
  + 'window.ATLAS_UPD_ARC_V = ' + arcV + ';\n');
fs.writeFileSync(ARC, `/* World Board Game Atlas — the changelog's archive (written by tools/news-archive.js: lines older than ${KEEP_DAYS} days
   before the newest one move here from shared/atlas-updates.js; lines older than ${DROP_DAYS} days are deleted). Loaded only when 「すべての更新」 › アーカイブ is opened
   (atlas/app.js). Same rows as ATLAS_UPDATES: [date, gameId, ja, en, { the other 12 languages }], newest first. */
window.ATLAS_UPDATES_ARCHIVE = [
${rows(all)}
];
`);
console.log(`kept ${keep.length} (from ${cut}), archived ${moved.length} more, deleted ${dropped} older than ${dropCut} → ${all.length} in the archive (ATLAS_UPD_ARC_V ${arcV})`);
if (moved.length || dropped) console.log('→ shared/atlas-updates.js?v= を index.html と atlas/index.html で上げる');

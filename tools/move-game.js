#!/usr/bin/env node
/* Move a game folder into a category folder (2026-12-11, claude/game-conventions-addendum.md「カテゴリフォルダ」).
   使い方: node tools/move-game.js <old> <category>/<name>      例: node tools/move-game.js seabattle deduction/seabattle
           --dry  … 何も変えずに、書き換える場所の数だけ出す
   すること:
   1) git mv <old> <new>
   2) 動かしたフォルダの中の相対パスのうち、フォルダの外を指すもの（../shared/… や、トップへ戻る href="../"）を、新しい深さで書き直す
   3) ほかのファイルの相対パスのうち、動かしたフォルダの中を指すもの（../seabattle/engine.js など）を、新しい場所に書き直す
   4) リポジトリ基準の書き方（github.io/aicoding/<old>/、localhost:NNNN/<old>/、"/<old>/…"、md やコメントの `<old>/`・node <old>/tools/…）も書き直す
   5) 3) で中身が変わった、フォルダの外のファイルを ?v= で読んでいる側の番号を上げる（tools/check-v.js が通るように）
   6) トップの 404.html の転送表（MOVED）に「<old> → <new>」を足す（旧URLは ? と # を付けたまま新しいURLへ飛ぶ）
   7) 動かしたフォルダに sw.js があったら、旧フォルダに「自分を解除してページを読み直す」sw.js だけを残す
      （旧URLの Service Worker が古いキャッシュを出し続けないように。数か月したら消してよい）
   相対パスの解決は「そのファイルのあるフォルダ」から。ページから読まれる JS も、ゲームの JS はページと同じフォルダにあるのでこれで合う。
   '../' + g.href のように組み立てる URL は、組み立ての部品（'../'）だけを見る（フォルダの外を指すので 2) で深さが直る）。
   終わったら git diff を見て、node tools/check-v.js origin/main と、ゲームを開いての確認をすること。 */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const P = path.posix;
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), DRY = process.argv.includes('--dry');
const [OLD, NEW] = (args[0] && args[1]) ? [args[0].replace(/\/+$/, ''), args[1].replace(/\/+$/, '')] : [];
const { CATEGORIES } = require('./gamedirs.js');
if (!OLD || !NEW) { console.error('使い方: node tools/move-game.js <old> <category>/<name> [--dry]'); process.exit(1); }
if (OLD.includes('/')) { console.error('いまはトップのフォルダだけを動かせます: ' + OLD); process.exit(1); }
if (!CATEGORIES.includes(NEW.split('/')[0]) || NEW.split('/').length !== 2) { console.error('移動先は <category>/<name>。カテゴリは ' + CATEGORIES.join(' / ') + '（tools/gamedirs.js）'); process.exit(1); }
if (!fs.existsSync(path.join(ROOT, OLD))) { console.error('ありません: ' + OLD); process.exit(1); }
if (fs.existsSync(path.join(ROOT, NEW))) { console.error('もうあります: ' + NEW); process.exit(1); }
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });

const TEXT = /\.(html?|js|mjs|cjs|css|json|md|ya?ml|webmanifest|txt|py|sh|svg)$/i;
const all = git('ls-files').split('\n').filter(f => f && (TEXT.test(f) || /(^|\/)\.gitignore$/.test(f)) && !/(^|\/)(node_modules|\.git)\//.test(f));   // (.gitignore: its paths start at the root — tafl/nnwork*/ must follow the folder, or the local training data shows up as new files)
const inside = f => f === OLD || f.startsWith(OLD + '/');
const mapPath = t => (t === OLD ? NEW : t.startsWith(OLD + '/') ? NEW + t.slice(OLD.length) : t);   // a repo path before → after the move
const rel = (fromDir, target, dirLike) => {   // the relative reference from fromDir to target, written the way the source wrote it
  let r = P.relative(fromDir, target) || '.';
  if (!r.startsWith('.')) r = './' + r;
  if (dirLike && !r.endsWith('/')) r += '/';
  return r;
};
// A relative reference: one or more ./ or ../ and then a path (no spaces, quotes, brackets). Starts right after a quote, (, =, space, `, or line start.
const REL = /(^|["'`(=\s,:])((?:\.\.?\/)+[\w@%~+.\/-]*)/gm;
const big = f => { try { return fs.statSync(path.join(ROOT, f)).size > 8e6; } catch (e) { return true; } };

const changes = new Map();   // repo path (after the move) → new text
let nRel = 0, nAbs = 0;
function rewrite(fileBefore) {
  if (big(fileBefore)) return;
  const fileAfter = mapPath(fileBefore);
  const src = fs.readFileSync(path.join(ROOT, fileBefore), 'utf8');
  const dirB = P.dirname(fileBefore), dirA = P.dirname(fileAfter), moved = inside(fileBefore);
  let out = src.replace(REL, (m, pre, ref) => {
    const clean = ref.replace(/[.,:]+$/, ''), tail = ref.slice(clean.length);
    // A script is resolved against the page that loads it, not its own folder (atlas/games/x.js runs in atlas/index.html):
    // when the path does not exist from the file's folder, take the nearest folder above from which it does.
    let base = dirB;
    if (/\.(js|mjs)$/.test(fileBefore) && !fs.existsSync(path.join(ROOT, P.normalize(P.join(dirB, clean))))) {
      for (let d = P.dirname(dirB); ; d = P.dirname(d)) { if (fs.existsSync(path.join(ROOT, P.normalize(P.join(d, clean))))) { base = d; break; } if (d === '.' || d === '/' || d === '') break; }
    }
    const target = P.normalize(P.join(base, clean));
    if (target.startsWith('..')) return m;   // points outside the repository (a URL of the site's parent): leave it
    const dirLike = clean.endsWith('/') || clean === '.' || clean === '..';
    if (moved) {   // 2) from inside the moved folder: only references that leave it change
      if (inside(target)) return m;
      const r = rel(mapPath(base), target, dirLike); if (r === clean) return m;
      nRel++; return pre + r + tail;
    }
    if (!inside(target)) return m;   // 3) from elsewhere: only references into the moved folder change
    const r = rel(mapPath(base), mapPath(target), dirLike); if (r === clean) return m;
    nRel++; return pre + r + tail;
  });
  // 4) repo-rooted spellings
  const esc = OLD.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  out = out.replace(new RegExp(`(github\\.io/aicoding/|GitHub/aicoding/|localhost:\\d+/|127\\.0\\.0\\.1:\\d+/|["'\`(]/)${esc}(?=[/"'\`?#)\\s]|$)`, 'gm'), (m, pre) => { nAbs++; return pre + NEW; });
  if ((!moved || /\.md$/i.test(fileBefore)) && !/\.svg$/i.test(fileBefore)) {   // (an svg's comments: leave them, or its ?v= would have to rise)
    // `seabattle/`, (seabattle/), node seabattle/tools/…, 'seabattle/engine.js' read from the repository root by node tools
    // Only when what follows names something in the folder (or nothing): 'go/open', 'foxgeese/pz' are lesson-set labels of the checking tools, not paths.
    out = out.replace(new RegExp(`(^|[\\s\`'"(\\[（「『])${esc}/([\\w.-]*)`, 'gm'), (m, pre, seg) => {
      if (seg && !fs.existsSync(path.join(ROOT, OLD, seg))) return m;
      nAbs++; return pre + NEW + '/' + seg; });
  }
  if (out !== src) changes.set(fileAfter, out);
}
for (const f of all) rewrite(f);

// the id → folder table for code that builds a path from a game id (shared/gamedir.js: olboard / online3d / the sign-in frame)
{ const f = 'shared/gamedir.js', cur = changes.get(f) || fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (!cur.includes(`'${OLD}':`)) changes.set(f, cur.replace('  /*MOVED-END*/', `  '${OLD}': '${NEW}',\n  /*MOVED-END*/`)); }
// 5) bump ?v= of the readers of the outside files that changed
let outsideChanged = [...changes.keys()].filter(f => !f.startsWith(NEW + '/') && /\.(js|mjs|css|json)$/.test(f));
const BASE_REF = (process.argv.find(a => a.startsWith('--base=')) || '--base=origin/main').slice(7), baseCache = new Map();
const baseHas = f => { if (!baseCache.has(f)) { let t = false; try { t = execFileSync('git', ['show', `${BASE_REF}:${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) {} baseCache.set(f, t); } return baseCache.get(f); };
const bumpV = v => /^\d+$/.test(v) ? String(+v + 1) : v + 'm';
let nV = 0;
for (let round = 0, seen = 0; outsideChanged.length > seen && round < 5; round++) {   // (a reader whose ?v= rose has changed too: its own readers rise in the next round — atlas/museum.js reads museum/read.js)
  seen = outsideChanged.length;
  const VREF = /(["'(=\s])((?:\.\.?\/|[\w-])[\w./-]*\.(?:js|mjs|css|json))\?v=([\w.-]+)/g;
  for (const f of all) {
    const fa = mapPath(f); if (big(f)) continue;
    const cur = changes.has(fa) ? changes.get(fa) : fs.readFileSync(path.join(ROOT, f), 'utf8');
    const next = cur.replace(VREF, (m, pre, ref, v) => {
      const t = P.normalize(P.join(P.dirname(fa), ref));
      if (!outsideChanged.includes(t)) return m;
      if (baseHas(f) === false || !baseHas(f).includes(`${ref}?v=${v}`)) return m;   // already raised on this branch (an earlier move): once is enough
      nV++; return `${pre}${ref}?v=${bumpV(v)}`;
    });
    if (next !== cur) { changes.set(fa, next); if (!fa.startsWith(NEW + '/') && /\.(js|mjs|css|json)$/.test(fa) && !outsideChanged.includes(fa)) outsideChanged.push(fa); }
  }
}

// ids written alone (no slash) that tools or pages may turn into a folder: listed for a look by hand
const lone = [];
for (const f of all) { if (inside(f) || big(f) || /\.md$/i.test(f) || !/\.(js|mjs|html)$/.test(f)) continue;
  const t = changes.get(mapPath(f)) || fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (new RegExp(`['"\`]${OLD}['"\`]`).test(t) && /(path\.join|readFileSync|existsSync|tools\/|\$\{[a-z]+\}\/)/.test(t) && f.startsWith('tools/')) lone.push(f); }
if (lone.length) console.log('要確認（id からフォルダを組み立てているかもしれない道具）: ' + lone.join(' '));
console.log(`${OLD} → ${NEW}: 相対パス ${nRel} か所・リポジトリ基準 ${nAbs} か所・?v= ${nV} か所、${changes.size} ファイル`);
for (const f of [...changes.keys()].sort()) if (!f.startsWith(NEW + '/')) console.log('  ' + f);
if (DRY) process.exit(0);

// 1) move, then write the rewritten texts at their new places
fs.mkdirSync(path.join(ROOT, P.dirname(NEW)), { recursive: true });
const hadSW = fs.existsSync(path.join(ROOT, OLD, 'sw.js'));
git('mv', OLD, NEW);
for (const [f, t] of changes) fs.writeFileSync(path.join(ROOT, f), t);

// the moved game's own Service Worker: a new cache name (its files' paths changed: CLAUDE.md「sw.js があるゲームは CACHE 名も上げる」)
{ const f = P.join(NEW, 'sw.js'), fp = path.join(ROOT, f);
  if (fs.existsSync(fp)) { const t = fs.readFileSync(fp, 'utf8'), u = t.replace(/(CACHE\s*=\s*['"][\w.-]*?)(\d+)(['"])/, (m, a, n, b) => a + (+n + 1) + b);
    if (u !== t) fs.writeFileSync(fp, u); } }
// 6) the redirect table of 404.html
const f404 = path.join(ROOT, '404.html');
let h = fs.readFileSync(f404, 'utf8');
const mark = '/*MOVED-END*/';
if (!h.includes(mark)) { console.error('404.html に ' + mark + ' がありません'); process.exit(1); }
if (!h.includes(`'${OLD}': '${NEW}'`)) h = h.replace(mark, `'${OLD}': '${NEW}',\n    ${mark}`);
fs.writeFileSync(f404, h);

// the list of moved games in the addendum
const fAdd = path.join(ROOT, 'claude/game-conventions-addendum.md');
if (fs.existsSync(fAdd)) { const t = fs.readFileSync(fAdd, 'utf8'), m = t.match(/^- 移動済み：.*$/m);
  if (m && !m[0].includes('`' + OLD + '` →')) fs.writeFileSync(fAdd, t.replace(m[0], m[0].replace(/。?$/, '') + `、\`${OLD}\` → \`${NEW}\`（${new Date().toISOString().slice(0, 10)}）`)); }
// 7) a self-unregistering Service Worker at the old place
if (hadSW) {
  fs.mkdirSync(path.join(ROOT, OLD), { recursive: true });
  fs.writeFileSync(path.join(ROOT, OLD, 'sw.js'), `// ${OLD}/ moved to ${NEW}/ (${new Date().toISOString().slice(0, 10)}). This worker only removes the old one and reloads its pages,
// which then land on 404.html and are sent to the new address. Delete this folder a few months after the move.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
`);
  git('add', P.join(OLD, 'sw.js'));
}
git('add', '-A', '404.html', 'claude/game-conventions-addendum.md', NEW, ...[...changes.keys()].filter(f => !f.startsWith(NEW + '/')));
console.log('済み。git diff --cached を見て、node tools/check-v.js origin/main とページの確認を。' + (hadSW ? `\n旧フォルダ ${OLD}/ に解除用の sw.js を置きました。` : ''));

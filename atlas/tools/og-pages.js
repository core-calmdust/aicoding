#!/usr/bin/env node
/* Writes atlas/s/<id>.html: one small page per game, the link that a shared result points to.
   (2026-12-01 ユーザー「共有するときにサムネ？画像？みたいなのを出すことはできないですか」 → 「1で進めて、将来的に2を検討する」)
   A link to atlas/#games/<id> shows the portal's one preview card, as the part after # never reaches the sites that read the link.
   These pages carry the game's own title, description and picture (images/atlas/og/<id>.jpg, made with og-cards.html) for X, LINE,
   Facebook and the rest, and send a person on to atlas/#games/<id> at once (share.js links here: AtlasShare's url()).
   The move is JavaScript only, on purpose: some sites' readers follow a meta refresh and would then show the portal's card.
   The games, their names and tags come from shared/atlas.js; the one-line taglines from atlas/gamelist-i18n.js ('tl.<id>', ja).
   Run from the repo root after a game is added or its name, line or tags change:  node atlas/tools/og-pages.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), SITE = 'https://core-calmdust.github.io/aicoding/', OUT = path.join(ROOT, 'atlas', 's');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// as atlas/i18n.js 'tag.*' (ja) and og-cards.html's chips
const TAGS = [['ai', 'AI対戦'], ['online', 'ネット対戦'], ['lessons', 'レッスン', 'ls', ''], ['puzzles', 'パズル', 'pz', '問'], ['daily', '今日の一問'], ['openings', '定跡'], ['historical', 'ヒストリカル']];

function games() {   // the GAMES array of shared/atlas.js, run on its own (the rest of the file wants a browser)
  const s = rd('shared/atlas.js'), a = s.indexOf('  const N = '), b = s.indexOf('\n  ];', s.indexOf('const GAMES = [')) + 5;
  return new Function(s.slice(a, b) + '\nreturn GAMES;')();
}
function taglines() {
  const LG = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'zh-TW', 'id', 'tr'], w = { ATLAS_I18N: Object.fromEntries(LG.map(l => [l, {}])) };
  w.window = w; vm.runInNewContext(rd('atlas/gamelist-i18n.js'), w);
  return w.ATLAS_I18N.ja;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function page(g, tl) {
  const ja = g.name.ja, tot = g.total || {}, tags = g.tags || [];
  const feats = TAGS.filter(t => tags.includes(t[0])).map(t => t[1] + (t[2] && tot[t[2]] ? tot[t[2]] + t[3] : '')).slice(0, 4);
  const title = `${ja} — 世界のボドゲ大百科`, desc = [tl, feats.join('・')].filter(Boolean).map(x => /[。！？!?]$/.test(x) ? x : x + '。').join('') + '登録不要でスマホでも遊べます。';
  const url = `${SITE}atlas/s/${g.id}.html`, img = `${SITE}images/atlas/og/${g.id}.jpg`, to = `../#games/${g.id}`;
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<!-- made by atlas/tools/og-pages.js — the link a shared ${g.id} result points to: its preview card, then on to the game -->
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}atlas/">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="CALMDUST COLLECTION">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ja + ' — ' + (tl || g.name.en))}">
<meta property="og:locale" content="ja_JP">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace('${to}' + location.search);</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff3d6;font:700 18px system-ui,sans-serif;color:#2b2b33}a{color:#3b8a5f}</style>
</head><body><a href="${to}">${esc(ja)}を遊ぶ — 世界のボドゲ大百科</a></body></html>
`;
}
const G = games(), T = taglines();
fs.mkdirSync(OUT, { recursive: true });
const miss = G.filter(g => !fs.existsSync(path.join(ROOT, 'images', 'atlas', 'og', g.id + '.jpg'))).map(g => g.id);
if (miss.length) console.log('no picture yet (make it with atlas/tools/og-cards.html):', miss.join(' '));
G.forEach(g => fs.writeFileSync(path.join(OUT, g.id + '.html'), page(g, T['tl.' + g.id] || '')));
console.log(G.length, 'pages in atlas/s/');

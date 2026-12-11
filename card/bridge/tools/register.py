#!/usr/bin/env python3
"""コントラクトブリッジを トップページ・大百科 に登録する（最新 main から作った reg/bridge-N ブランチで、リポジトリの根で実行）。
python3 bridge/tools/register.py   — 文は bridge/tools/reg-texts.json（14言語）。何度実行しても同じ結果（既に入っていれば足さない）。
変更：index.html（GAMES・紹介文・JSON-LD）、shared/atlas.js（GAMES・READ）、shared/atlas-updates.js、shared/rulesoffer.js、
atlas/app.js（R3・CARD2D）、atlas/gamelist.js（一覧・SHOTS）、atlas/gamelist-i18n.js、atlas/i18n.js（about・hist）、atlas/icons3d.js（3Dアイコン）、
各 ?v（index.html・atlas/index.html・bridge/index.html）。画像は別に作る（images/atlas/bridge.webp・images/bridge.webp・atlas/shots/bridge.webp）。"""
import json, re, sys, os
T = json.load(open('bridge/tools/reg-texts.json'))
L14 = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'zh-TW', 'id', 'tr']
changed = []
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s, old):
    if s != old: open(p, 'w', encoding='utf-8').write(s); changed.append(p)
def js(v): return json.dumps(v, ensure_ascii=False)
def ins_after(s, anchor, text, guard):
    if guard in s: return s
    i = s.index(anchor); j = s.index('\n', i) + 1
    return s[:j] + text + s[j:]
def bump(s, pat, f):
    m = re.search(pat, s)
    if not m: raise SystemExit('no match: ' + pat)
    return s[:m.start(1)] + f(m.group(1)) + s[m.end(1):]
inc = lambda v: str(int(v) + 1)
suf = lambda v: v + 'br' if not v.endswith('br') else v

# ---- index.html (top page)
p = 'index.html'; s0 = s = rd(p)
s = ins_after(s, "{ id:'hearts',", "  { id:'bridge',     href:'./bridge/',        thumb:'images/bridge.webp?v=1', icon:'images/icons/bridge.svg?v=1', cat:'card'  , kind:'CARD GAME', key:'br', isNew:true, alpha:true, tags:['classic','card','ai','lessons','puzzles','variants','mobile'], facts:{ ai:20, lessons:10, puzzles:120, players:'1' } },\n", "id:'bridge'")
G = {l: {'br.title': T['gallery'][l][0], 'br.desc': T['gallery'][l][1], 'br.play': T['gallery'][l][2]} for l in ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar']}
blk = "/* コントラクトブリッジ (bridge/) — gallery texts */\n(function (A) { for (const l in A) if (I18N[l]) Object.assign(I18N[l], A[l]); })(" + js(G) + ");\n"
s = ins_after(s, "/* ハーツ (card/hearts/) — gallery texts */\n(function", blk, '(bridge/) — gallery texts')
ld = '  {"@type":"VideoGame","name":"コントラクトブリッジ","alternateName":"Contract Bridge — rubber, Chicago and team (IMP) scoring against a double-dummy AI, with a bidding coach, a hands-on tutorial, lessons and 120 puzzles","url":"https://core-calmdust.github.io/aicoding/card/bridge/","genre":"Card game","gamePlatform":"Web browser","isAccessibleForFree":true},\n'
s = ins_after(s, '"name":"花札"', ld, 'aicoding/bridge/')
s = bump(s, r"shared/atlas\.js\?v=([0-9a-z]+)", suf)
s = bump(s, r"shared/atlas-updates\.js\?v=(\d+)", inc)
wr(p, s, s0)

# ---- shared/atlas.js
p = 'shared/atlas.js'; s0 = s = rd(p)
N = ', '.join(js(T['name'][l]) for l in L14)
s = ins_after(s, "      name: N('掼蛋'", "    { id: 'bridge', cat: 'card', store: ['aicoding-bridge', 'aicoding-bridge-lessons', 'aicoding-bridge-pz'], href: 'bridge/', color: '#5b3f8c', alpha: true, released: '2026-12-04', tags: ['classic', 'card', 'ai', 'lessons', 'puzzles', 'variants', 'mobile'], total: { ls: 10, pz: 120 },\n      name: N(" + N + ") },\n", "id: 'bridge'")
rf = """    bridge: () => {   // boards played, lessons passed, puzzles solved (any star)
      const d = J('aicoding-bridge') || {}, pz = (J('aicoding-bridge-pz') || {}).recs || {};
      return { hd: (d.stats && d.stats.boards) || 0, ls: cntClear(J('aicoding-bridge-lessons'), 'pass'), pz: Object.values(pz).reduce((a, r) => a + (r || []).filter(x => x > 0).length, 0), ru: rules('bridge') };
    },
"""
i = s.index("    guandan: () => {"); j = s.index("    },\n", i) + 7
if "    bridge: () => {" not in s: s = s[:j] + rf + s[j:]
wr(p, s, s0)

# ---- shared/atlas-updates.js (newest first)
p = 'shared/atlas-updates.js'; s0 = s = rd(p)
if '"bridge", "新作' not in s:
    rest = {l: T['news'][l] for l in ['zh', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'zh-TW', 'id', 'tr']}
    line = '  ["2026-12-04", "bridge", ' + js(T['news']['ja']) + ', ' + js(T['news']['en']) + ', ' + js(rest) + '],\n'
    s = s.replace('window.ATLAS_UPDATES = [\n', 'window.ATLAS_UPDATES = [\n' + line, 1)
wr(p, s, s0)

# ---- shared/rulesoffer.js
p = 'shared/rulesoffer.js'; s0 = s = rd(p)
s = ins_after(s, '  hanafuda: {', '  bridge: ' + js(T['offer']) + ',\n', '  bridge: {')
wr(p, s, s0)

# ---- atlas/app.js
p = 'atlas/app.js'; s0 = s = rd(p)
m = re.search(r"const R3 = new Set\(\[[^\]]*\]", s)
if "'bridge'" not in m.group(0): s = s.replace("const R3 = new Set([", "const R3 = new Set(['bridge', ", 1)
s = s.replace("const CARD2D = { poker: true,", "const CARD2D = { bridge: true, poker: true,", 1) if 'CARD2D = { bridge' not in s else s
wr(p, s, s0)

# ---- atlas/gamelist.js
p = 'atlas/gamelist.js'; s0 = s = rd(p)
if "'guandan', 'bridge'" not in s: s = s.replace("'blackjack', 'guandan', ", "'blackjack', 'guandan', 'bridge', ", 1)
s = bump(s, r"const SHOT_V = (\d+);", inc)
wr(p, s, s0)

# ---- atlas/gamelist-i18n.js
p = 'atlas/gamelist-i18n.js'; s0 = s = rd(p)
s = ins_after(s, '    guandan: [', '    bridge: [' + ', '.join(js(T['tl'][l]) for l in L14) + '],\n', '    bridge: [')
wr(p, s, s0)

# ---- atlas/i18n.js
p = 'atlas/i18n.js'; s0 = s = rd(p)
A14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'id', 'tr']
if "add('about.bridge'" not in s:
    s = ins_after(s, "  add('hist.guandan'", "  add('about.bridge', " + js({l: T['about'][l] for l in A14}) + ");\n  add('hist.bridge', " + js({l: T['hist'][l] for l in A14}) + ");\n", "add('about.bridge'")
wr(p, s, s0)

# ---- atlas/icons3d.js: the scene (before guandan) and its plinth colour
p = 'atlas/icons3d.js'; s0 = s = rd(p)
if '    bridge() {' not in s:
    sc = open('bridge/tools/icon-scene.js', encoding='utf-8').read()
    s = s.replace('    guandan() {', sc + '    guandan() {', 1)
if 'bridge: [0x' not in s: s = s.replace('guandan: [0x7a1620, 3.9]', 'guandan: [0x7a1620, 3.9], bridge: [0x3b2266, 3.9]', 1)
wr(p, s, s0)

# ---- atlas/index.html ?v
p = 'atlas/index.html'; s0 = s = rd(p)
s = bump(s, r"shared/atlas\.js\?v=([0-9a-z]+)", suf)
s = bump(s, r"shared/atlas-updates\.js\?v=(\d+)", inc)
s = bump(s, r"i18n/v\.js\?v=([0-9a-z]+)", suf)
s = bump(s, r"var FULL = 'i18n\.js\?v=([0-9a-z]+)'", suf)
s = bump(s, r"gamelist-i18n\.js\?v=([0-9a-z]+)", suf)
s = bump(s, r"'icons3d\.js\?v=(\d+)'", inc)
s = bump(s, r"gamelist\.js\?v=(\d+)", inc)
s = bump(s, r'src="app\.js\?v=(\d+)"', inc)
wr(p, s, s0)

# ---- bridge/index.html: the new RulesOffer text
p = 'bridge/index.html'; s0 = s = rd(p)
s = bump(s, r"shared/rulesoffer\.js\?v=([0-9a-z]+)", suf)
s = bump(s, r"shared/atlas\.js\?v=([0-9a-z]+)", suf)
wr(p, s, s0)
print('changed:', ', '.join(changed) or 'nothing')

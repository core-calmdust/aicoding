#!/usr/bin/env python3
"""ハーツを大百科（atlas/）の一覧に登録する（2Dオンリーのカード：atlas/app.js の CARD2D）。リポジトリの根で実行。
python3 hearts/tools/register-atlas.py — 文は hearts/tools/atlas-texts.json（14言語）。何度実行しても同じ結果。
トップページ（index.html）と shared/rulesoffer.js には既にある。3Dアイコンのシーンは atlas/icons3d.js の hearts()（手で書いたもの）。"""
import json, re
T = json.load(open('hearts/tools/atlas-texts.json', encoding='utf-8'))
L14 = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'zh-TW', 'id', 'tr']
A14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'id', 'tr']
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
suf = lambda v: v if v.endswith('ht') else v + 'ht'

p = 'shared/atlas.js'; s0 = s = rd(p)
N = ', '.join(js(T['name'][l]) for l in L14)
s = ins_after(s, "      name: N('掼蛋'", "    { id: 'hearts', cat: 'card', store: ['aicoding-hearts', 'aicoding-hearts-lessons'], href: 'hearts/', color: '#2a5cbc', alpha: true, released: '2026-11-28', tags: ['classic', 'card', 'ai', 'lessons', 'variants', 'mobile'], total: { ls: 13 },\n      name: N(" + N + ") },\n", "id: 'hearts'")
rf = """    hearts: () => {   // hands played, lessons passed
      const st = (J('aicoding-hearts') || {}).stats || {};
      return { hd: st.hands || 0, ls: cntClear(J('aicoding-hearts-lessons'), 'pass'), ru: rules('hearts') };
    },
"""
i = s.index("    guandan: () => {"); j = s.index("    },\n", i) + 7
if "    hearts: () => {" not in s: s = s[:j] + rf + s[j:]
wr(p, s, s0)

p = 'shared/atlas-updates.js'; s0 = s = rd(p)
if '"hearts", ' + js(T['news']['ja']) not in s:
    rest = {l: T['news'][l] for l in L14[2:]}
    line = '  ["2026-12-05", "hearts", ' + js(T['news']['ja']) + ', ' + js(T['news']['en']) + ', ' + js(rest) + '],\n'
    s = s.replace('window.ATLAS_UPDATES = [\n', 'window.ATLAS_UPDATES = [\n' + line, 1)
wr(p, s, s0)

p = 'atlas/app.js'; s0 = s = rd(p)
m = re.search(r"const R3 = new Set\(\[[^\]]*\]", s)
if "'hearts'" not in m.group(0): s = s.replace("const R3 = new Set([", "const R3 = new Set(['hearts', ", 1)
if 'hanafuda: true, hearts: true' not in s: s = s.replace("solitaire: true, hanafuda: true };", "solitaire: true, hanafuda: true, hearts: true };", 1)
wr(p, s, s0)

p = 'atlas/gamelist.js'; s0 = s = rd(p)
if "'bridge', 'hearts'" not in s: s = s.replace("'guandan', 'bridge', ", "'guandan', 'bridge', 'hearts', ", 1)
s = bump(s, r"const SHOT_V = (\d+);", inc)
wr(p, s, s0)

p = 'atlas/gamelist-i18n.js'; s0 = s = rd(p)
s = ins_after(s, '    bridge: [', '    hearts: [' + ', '.join(js(T['tl'][l]) for l in L14) + '],\n', '    hearts: [')
wr(p, s, s0)

p = 'atlas/i18n.js'; s0 = s = rd(p)
if "add('about.hearts'" not in s:
    s = ins_after(s, "  add('hist.bridge'", "  add('about.hearts', " + js({l: T['about'][l] for l in A14}) + ");\n  add('hist.hearts', " + js({l: T['hist'][l] for l in A14}) + ");\n", "add('about.hearts'")
wr(p, s, s0)

p = 'atlas/index.html'; s0 = s = rd(p)
s = bump(s, r"shared/atlas\.js\?v=([0-9a-z\-]+)", suf)
s = bump(s, r"shared/atlas-updates\.js\?v=(\d+)", inc)
s = bump(s, r"i18n/v\.js\?v=([0-9a-z]+)", suf)
s = bump(s, r"var FULL = 'i18n\.js\?v=([0-9a-z]+)'", suf)
s = bump(s, r"gamelist-i18n\.js\?v=([0-9a-z]+)", suf)
s = bump(s, r"'icons3d\.js\?v=(\d+)'", inc)
s = bump(s, r"gamelist\.js\?v=(\d+)", inc)
s = bump(s, r'src="app\.js\?v=(\d+)"', inc)
wr(p, s, s0)

for p in ['index.html', 'hearts/index.html']:
    s0 = s = rd(p)
    s = bump(s, r"shared/atlas\.js\?v=([0-9a-z\-]+)", suf)
    if p == 'index.html': s = bump(s, r"shared/atlas-updates\.js\?v=(\d+)", inc)
    wr(p, s, s0)
print('changed:', ', '.join(changed) or 'nothing')

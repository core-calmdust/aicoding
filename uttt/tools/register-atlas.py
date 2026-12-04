#!/usr/bin/env python3
"""アルティメット三目並べを大百科（atlas/）の一覧に登録する（3D卓：atlas/app.js の MXG、atlas/games/uttt.js）。リポジトリの根で実行。
python3 uttt/tools/register-atlas.py — 文は uttt/tools/atlas-texts.json（14言語）。何度実行しても同じ結果。
3D卓の登録（lazy.js・tables3d.js・app.js の MXG / RTG / R3）は別に手で書いたもの。3Dアイコンのシーンは atlas/icons3d.js の uttt()。"""
import json, re
T = json.load(open('uttt/tools/atlas-texts.json', encoding='utf-8'))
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
suf = lambda v: v if v.endswith('ut') else v + 'ut'

p = 'shared/atlas.js'; s0 = s = rd(p)
N = ', '.join(js(T['name'][l]) for l in L14)
s = ins_after(s, "      name: N('コネクトフォー'", "    { id: 'uttt', cat: 'line', also: ['paper'], store: ['aicoding-uttt', 'uttt-online-name'], href: 'uttt/', color: '#ff9a76', alpha: true, released: '2026-11-28', tags: ['classic', 'ai', 'rated', 'daily', 'lessons', 'puzzles', 'variants', 'mobile'], total: { pz: 150, ls: 8 },\n      name: N(" + N + ") },\n", "id: 'uttt'")
rf = "    uttt: () => { const pz = J('aicoding-uttt-puzzles'); return { pz: cntPos(pz), st: starsOf(pz), ls: cntClear(J('aicoding-uttt-lessons')), dl: daily('aicoding-uttt-daily'), rt: rated('aicoding-uttt-rated'), ru: rules('uttt') }; },\n"
if "    uttt: () =>" not in s: s = s.replace("    breakthrough: () =>", rf + "    breakthrough: () =>", 1)
wr(p, s, s0)

p = 'shared/atlas-updates.js'; s0 = s = rd(p)
if '"uttt", ' + js(T['news']['ja']) not in s:
    rest = {l: T['news'][l] for l in L14[2:]}
    line = '  ["2026-12-05", "uttt", ' + js(T['news']['ja']) + ', ' + js(T['news']['en']) + ', ' + js(rest) + '],\n'
    s = s.replace('window.ATLAS_UPDATES = [\n', 'window.ATLAS_UPDATES = [\n' + line, 1)
wr(p, s, s0)

p = 'atlas/gamelist.js'; s0 = s = rd(p)
if "'connect4', 'uttt'" not in s: s = s.replace("'connect4', ", "'connect4', 'uttt', ", 1)
s = bump(s, r"const SHOT_V = (\d+);", inc)
wr(p, s, s0)

p = 'atlas/gamelist-i18n.js'; s0 = s = rd(p)
s = ins_after(s, '    hearts: [', '    uttt: [' + ', '.join(js(T['tl'][l]) for l in L14) + '],\n', '    uttt: [')
wr(p, s, s0)

p = 'atlas/i18n.js'; s0 = s = rd(p)
if "add('about.uttt'" not in s:
    s = ins_after(s, "  add('hist.hearts'", "  add('about.uttt', " + js({l: T['about'][l] for l in A14}) + ");\n  add('hist.uttt', " + js({l: T['hist'][l] for l in A14}) + ");\n", "add('about.uttt'")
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

for p in ['index.html', 'uttt/index.html']:
    s0 = s = rd(p)
    if 'shared/atlas.js?v=' in s: s = bump(s, r"shared/atlas\.js\?v=([0-9a-z\-]+)", suf)
    if p == 'index.html': s = bump(s, r"shared/atlas-updates\.js\?v=(\d+)", inc)
    wr(p, s, s0)
print('changed:', ', '.join(changed) or 'nothing')

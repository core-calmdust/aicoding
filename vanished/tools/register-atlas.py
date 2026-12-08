#!/usr/bin/env python3
"""消えた所蔵品を大百科（atlas/）とトップページに登録する。リポジトリの根で実行。何度実行しても同じ結果。
python3 vanished/tools/register-atlas.py — 文は vanished/tools/atlas-texts.json（14言語）。
- shared/atlas.js：GAMES（cat 'deduce'・ALPHA）と READ、atlas-updates.js の公開行
- atlas/gamelist.js・gamelist-i18n.js・i18n.js（about./hist.）・lazy.js（3D飾り盤 models/vanished.js）・app.js（R3＝3Dアイコンあり）
- atlas/index.html と index.html の ?v、トップの GAMES と一覧の文（キー vn）
3Dアイコンのシーンは atlas/icons3d.js の vanished()（images/atlas/vanished.webp）。"""
import json, re
T = json.load(open('vanished/tools/atlas-texts.json', encoding='utf-8'))
L14 = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'zh-TW', 'id', 'tr']        # shared/atlas.js N() / gamelist-i18n order
A14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'hi', 'ar', 'ru', 'id', 'tr']        # atlas/i18n.js add()
P14 = ['ja', 'en', 'zh', 'zh-TW', 'ko', 'es', 'fr', 'pt', 'de', 'ru', 'tr', 'id', 'hi', 'ar']        # top page blocks
changed = []
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s, old):
    if s != old: open(p, 'w', encoding='utf-8').write(s); changed.append(p)
def js(v): return json.dumps(v, ensure_ascii=False)
def ins_after_line(s, anchor, text, guard):
    if guard in s: return s
    i = s.index(anchor); j = s.index('\n', i) + 1
    return s[:j] + text + s[j:]
def bump(s, pat, f):
    m = re.search(pat, s)
    if not m: raise SystemExit('no match: ' + pat)
    return s[:m.start(1)] + f(m.group(1)) + s[m.end(1):]
inc = lambda v: str(int(v) + 1)
suf = lambda v: v if v.endswith('vn') else v + 'vn'

# ---- shared/atlas.js
p = 'shared/atlas.js'; s0 = s = rd(p)
N = ', '.join(js(T['name'][l]) for l in L14)
entry = ("    { id: 'vanished', original: true, cat: 'deduce', store: ['aicoding-vanished'], href: 'vanished/', color: '#2b3142', alpha: true, released: '2026-12-08', tags: ['ai', 'mobile'], total: {},   /* (2026-12-08: 博物館の所蔵品の盗難事件を推理する手札消去の推理ゲーム。2D専用の新作、3Dは飾り盤。claude/vanished-spec.md) */\n"
         "      name: N(" + N + ") },\n")
if "id: 'vanished'" not in s:
    i = s.index("    { id: 'hitblow',"); j = s.index('\n', s.index('      name: N(', i)) + 1
    s = s[:j] + entry + s[j:]
rf = "    vanished: () => { const st = (J('aicoding-vanished') || {}).stats || {}; return { hd: st.games || 0, ru: rules('vanished') }; },\n"
if "    vanished: () =>" not in s: s = s.replace("    hitblow: () =>", rf + "    hitblow: () =>", 1)
wr(p, s, s0)

# ---- shared/atlas-updates.js
p = 'shared/atlas-updates.js'; s0 = s = rd(p)
if '"vanished", ' not in s:
    rest = {l: T['news'][l] for l in L14[2:]}
    line = '  ["2026-12-08", "vanished", ' + js(T['news']['ja']) + ', ' + js(T['news']['en']) + ', ' + js(rest) + '],\n'
    s = s.replace('window.ATLAS_UPDATES = [\n', 'window.ATLAS_UPDATES = [\n' + line, 1)
wr(p, s, s0)

# ---- atlas/gamelist.js (no play-screen thumbnail yet: the card shows the 3D icon) · gamelist-i18n.js
p = 'atlas/gamelist-i18n.js'; s0 = s = rd(p)
s = ins_after_line(s, '    hitblow: [', '    vanished: [' + ', '.join(js(T['tl'][l]) for l in L14) + '],\n', '    vanished: [')
wr(p, s, s0)
p = 'atlas/gamelist.js'; s0 = s = rd(p)
if "'chaturaji', 'vanished'" not in s: s = s.replace("'mines', 'chaturaji'", "'mines', 'chaturaji', 'vanished'", 1)
wr(p, s, s0)

# ---- atlas/i18n.js
p = 'atlas/i18n.js'; s0 = s = rd(p)
if "add('about.vanished'" not in s:
    s = ins_after_line(s, "  add('hist.hitblow'", "  add('about.vanished', " + js({l: T['about'][l] for l in A14}) + ");\n  add('hist.vanished', " + js({l: T['hist'][l] for l in A14}) + ");\n", "add('about.vanished'")
wr(p, s, s0)

# ---- atlas/lazy.js: the 3D showcase board (the museum model)
p = 'atlas/lazy.js'; s0 = s = rd(p)
if '"vanished": [' not in s:
    s = s.replace('const G = {', 'const G = {"vanished": ["models/vanished.js?v=1"], ', 1)
    s = s.replace('const F = {', 'const F = {"vanished": {"t3": true}, ', 1)
wr(p, s, s0)

# ---- atlas/app.js: has a 3D icon
p = 'atlas/app.js'; s0 = s = rd(p)
if "'liarsdice', 'vanished'," not in s: s = s.replace("const R3 = new Set(['liarsdice',", "const R3 = new Set(['liarsdice', 'vanished',", 1)
wr(p, s, s0)

# (the ?v= bumps in atlas/index.html and index.html were made by hand with the first registration, PR of 2026-12-08)
print('changed:', ', '.join(changed) or 'nothing')

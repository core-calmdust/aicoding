#!/usr/bin/env python3
"""Keep Google Fonts' CSS in this repo (shared/fonts/gf-*.css) instead of linking fonts.googleapis.com (2026-12-01).

Why: a <link rel=stylesheet> to fonts.googleapis.com holds the whole page until Google answers; where Google is slow or
unreachable (mainland China, a bad connection) the page stays white. The CSS here comes from our own site (cached with ?v
by the service workers); the font files stay on fonts.gstatic.com with font-display: swap, so the text shows at once.

Use: python3 tools/gfonts-local.py   — finds every <link href="https://fonts.googleapis.com/css2?..."> in */index.html,
     */*/index.html and index.html, saves one CSS per family spec, and rewrites the link(s) to ../shared/fonts/gf-<family>.css?v=1.
     (Links built in JavaScript are left alone.) addendum「フォントの読み込み」.
"""
import re, glob, subprocess, os, urllib.parse
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
LINK = r'<link\b[^>]*href="(https://fonts\.googleapis\.com/css2\?[^"\']+)"[^>]*>'
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(root)
pages = glob.glob('*/index.html') + glob.glob('*/*/index.html') + ['index.html']
specs = lambda u: [p[7:] for p in u.replace('&amp;', '&').split('?', 1)[1].split('&') if p.startswith('family=')]
fams = {}
for f in pages:
    for m in re.finditer(LINK, open(f, encoding='utf-8').read()):
        for s in specs(m.group(1)): fams[s] = None
os.makedirs('shared/fonts', exist_ok=True)
for s in fams:
    slug = re.sub(r'[^a-z0-9]+', '-', urllib.parse.unquote(s).lower()).strip('-')[:60]
    name = 'gf-' + slug + '.css'; fams[s] = name
    if os.path.exists('shared/fonts/' + name): continue
    real = 'https://fonts.googleapis.com/css2?family=' + s + '&display=swap'
    css = subprocess.run(['curl', '-s', '-A', UA, real], capture_output=True, text=True).stdout
    assert '@font-face' in css and 'woff2' in css, (s, css[:200])
    open('shared/fonts/' + name, 'w').write('/* Google Fonts CSS for ' + urllib.parse.unquote(s).replace('+', ' ') + ' — kept here so a page does not wait on fonts.googleapis.com (2026-12-01,\n   addendum「フォントの読み込み」). The font files stay on fonts.gstatic.com (font-display: swap). Source: ' + real + ' */\n' + css)
for f in pages:
    h = open(f, encoding='utf-8').read(); o = h
    rel = os.path.relpath('shared/fonts', os.path.dirname(f) or '.')
    h = re.sub(LINK, lambda m: ''.join(m.group(0).replace(m.group(1), rel + '/' + fams[s] + '?v=1') for s in specs(m.group(1))), h)
    h = re.sub(r'<link rel="preconnect" href="https://fonts\.googleapis\.com"\s*/?>', '', h)
    if h != o: open(f, 'w', encoding='utf-8').write(h); print('rewrote', f)

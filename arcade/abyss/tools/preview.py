# プレビュー（claude.ai のアーティファクト）用に、サイト共通の部品に頼らない単体のフォルダを作る。python3 tools/preview.py [出力先]
import re, os, sys, shutil
src = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); d = sys.argv[1] if len(sys.argv) > 1 else '/tmp/abyss-preview'
shutil.rmtree(d, ignore_errors=True); os.makedirs(d + '/i18n'); shutil.copytree(src + '/art', d + '/art')
for f in ['i18n/ja.js', 'i18n/en.js', 'style.css', 'data.js', 'engine.js', 'art.js', 'print.js', 'cards.js', 'sound.js', 'i18n.js', 'game.js']: shutil.copy(src + '/' + f, d + '/' + f)
h = open(src + '/index.html').read()
h = re.sub(r'<link href="\.\./shared/fonts/[^>]*>\n', '', h)
h = h.replace('<link href="style.css?v=40" rel="stylesheet">', '<link href="https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&family=Shippori+Mincho+B1:wght@500;700;800&family=Zen+Kaku+Gothic+New:wght@400;500;700;900&display=swap" rel="stylesheet">\n<link href="style.css" rel="stylesheet">')
h = re.sub(r'<script src="\.\./shared/[^>]*></script>\n', '', h); h = h.replace(',viewport-fit=cover', '')
h = re.sub(r'<link rel="icon"[^>]*>\n|<meta property="og:[^>]*>\n|<meta name="twitter[^>]*>\n', '', h); h = re.sub(r'\?v=\d+', '', h)
h = re.sub(r'<a class="ib" id="bHome".*?</a>\n', '', h, flags=re.S)
open(d + '/index.html', 'w').write(h)
for f in ['i18n.js', 'cards.js', 'game.js']:
    s = open(d + '/' + f).read()
    s = s.replace("s.src = 'i18n/' + l + '.js?v=' + V;", "s.src = 'i18n/' + l + '.js';"); s = re.sub(r"\.webp\?v=3'", ".webp'", s)
    s = s.replace('.webp?v=${ART_V}`', '.webp`').replace("  if (!fromPop) location.href = '../';", '')
    open(d + '/' + f, 'w').write(s)
print(d)

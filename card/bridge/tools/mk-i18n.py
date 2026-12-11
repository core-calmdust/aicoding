# writes bridge/i18n.js from tools/shared-ja-en.json + tools/texts-ja.json + tools/texts-en.json (bridge's own texts override)
import json, os
D = os.path.dirname(os.path.abspath(__file__))
sh = json.load(open(os.path.join(D, 'shared-ja-en.json')))
out = '/* コントラクトブリッジ — texts (bridge/i18n.js): ja and en. Built by tools/mk-i18n.py from tools/texts-*.json (+ the design / dialog words shared with hearts).\n   The other 12 languages: i18n-more.js (built by tools/i18n-build.js from i18n-src/<lang>*.json, same keys). */\nwindow.I18N = window.I18N || {};\n'
for l in ['ja', 'en']:
    d = dict(sh[l])
    for f in sorted(os.listdir(D)):
        if f.startswith('texts-' + l) and f.endswith('.json'):
            d.update(json.load(open(os.path.join(D, f))))
    out += 'I18N.%s = %s;\n' % (l if l != 'en' else 'en', json.dumps(d, ensure_ascii=False, indent=0))
open(os.path.join(D, '..', 'i18n.js'), 'w').write(out)
print('ok', len(d), 'keys')

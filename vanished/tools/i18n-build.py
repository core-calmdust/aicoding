#!/usr/bin/env python3
"""Build vanished/i18n-more.js from vanished/i18n-src/<lang>.py (12 languages besides ja/en).
Checks every key and {placeholder} against the English text in vanished/i18n.js."""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'i18n-src')
LANGS = [('zh', 'zh'), ('zh-TW', 'tw'), ('ko', 'ko'), ('es', 'es'), ('fr', 'fr'), ('pt', 'pt'), ('de', 'de'),
         ('ru', 'ru'), ('tr', 'tr'), ('id', 'id'), ('hi', 'hi'), ('ar', 'ar')]
en = json.loads(subprocess.check_output(['node', '-e',
    "global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.I18N.en))",
    os.path.join(ROOT, 'i18n.js')]))
ph = lambda s: sorted(set(re.findall(r'\{\w+\}', s)))
out = ['/* 消えた所蔵品 — texts in the other 12 languages (vanished/i18n-more.js). Built by vanished/tools/i18n-build.py from i18n-src/<lang>.py — edit those. */']
bad = 0
for code, f in LANGS:
    ns = {}
    exec(open(os.path.join(SRC, f + '.py'), encoding='utf-8').read(), ns)
    d = ns.get(f) or ns.get(f + '_')
    miss, extra = set(en) - set(d), set(d) - set(en)
    if miss or extra: print(code, 'missing', sorted(miss), 'extra', sorted(extra)); bad += 1
    for k in d:
        if k in en and ph(d[k]) != ph(en[k]): print(code, k, 'placeholders', ph(d[k]), '!=', ph(en[k])); bad += 1
    out.append('I18N[%s] = %s;' % (json.dumps(code), json.dumps({k: d[k] for k in en if k in d}, ensure_ascii=False, separators=(',', ':'))))
open(os.path.join(ROOT, 'i18n-more.js'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('ok' if not bad else 'problems: %d' % bad)
sys.exit(1 if bad else 0)

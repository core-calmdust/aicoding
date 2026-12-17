#!/usr/bin/env python3
"""GHOST TRAIN (SFC): the glyphs of tools/ja.js that the browser's jpfont.js does not have -> tools/jpextra.json.
Drawn as tools/bitbox-jpfont.py draws them (DotGothic16, SIL OFL 1.1, rendered at 16px, thinned).

  npm pack @fontsource/dotgothic16 && tar xzf fontsource-dotgothic16-*.tgz   (in some scratch folder)
  pip install fonttools pillow
  python3 superfamicom/ghost/tools/jpfont.py <that folder>/package/files
"""
import importlib.util, json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('bj', os.path.join(HERE, '../../../tools/bitbox-jpfont.py'))
bj = importlib.util.module_from_spec(spec); spec.loader.exec_module(bj)
need = json.loads(subprocess.check_output(['node', '-e', "const J=require('./jp');process.stdout.write(JSON.stringify(J.missing()))"], cwd=HERE))
cmap = bj.load_cmap(sys.argv[1])
out = {c: bj.glyph_hex(c, cmap) for c in need}
path = os.path.join(HERE, 'jpextra.json')
old = json.load(open(path)) if os.path.exists(path) else {}
old.update(out)
json.dump(old, open(path, 'w'), ensure_ascii=False, indent=0, sort_keys=True)
print('jpextra:', ''.join(sorted(old)))

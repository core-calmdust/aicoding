"""BORROWED TIME — frames redrawn by hand in the dot editor (lab/dotedit) and kept over the generator.

  python3 tools/borrowed/hand.py import EDITS.zip [...]   take in a bundle saved from the editor (ファイル → 編集をまとめて保存)
  python3 tools/borrowed/hand.py list                     the hand-drawn frames, and which ones the generator has changed since
  python3 tools/borrowed/hand.py drop KEY [...]           give a frame back to the generator

The frames live in tools/borrowed/hand/<key>.png with their anchors in tools/borrowed/hand/hand.json. build.py puts each
one in place of the generated frame of the same key (Atlas.add), so a rebuild never paints over them. hand.json also keeps
the generated frame the drawing was made over (size, anchor, hash): when the generator changes that frame later, build.py
says so, and the hand-drawn one still wins until it is dropped or redrawn. After an import run build.py and bump the ?v=.
Spec: claude/bitbox-borrowed-spec.md §7."""
import io, json, os, sys, zipfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, 'hand')
MAN = os.path.join(DIR, 'hand.json')


def load():
    try:
        return json.load(open(MAN))
    except FileNotFoundError:
        return {}


def save(m):
    os.makedirs(DIR, exist_ok=True)
    json.dump(dict(sorted(m.items())), open(MAN, 'w'), indent=1, ensure_ascii=False)
    open(MAN, 'a').write('\n')


def fname(key):
    return ''.join(c if c.isalnum() or c in '.-_' else '_' for c in key) + '.png'


def phash(im):
    """the editor's hash (lab/dotedit app.js hash): FNV-1a over rgb+255 where fully opaque, else the alpha alone"""
    a = np.asarray(im.convert('RGBA'), dtype=np.uint8).reshape(-1, 4)
    h = 0x811c9dc5
    for r, g, b, al in a.tolist():
        for v in ((r, g, b, 255) if al == 255 else (al,)):
            h = ((h ^ v) * 0x01000193) & 0xffffffff
    return '%08x' % h


def overrides():
    """key → (image, ax, ay, entry) for build.py"""
    out = {}
    for k, e in load().items():
        p = os.path.join(DIR, e['file'])
        if os.path.exists(p):
            out[k] = (Image.open(p).convert('RGBA'), e['ax'], e['ay'], e)
    return out


def cmd_import(paths):
    m = load(); n = 0
    for zp in paths:
        z = zipfile.ZipFile(zp)
        mf = next((x for x in z.namelist() if x.endswith('edits.json')), None)
        if not mf:
            sys.exit('%s: edits.json がない（DOT EDIT の ZIP ではない）' % zp)
        root = mf[:-len('edits.json')]
        man = json.loads(z.read(mf))
        for k, e in man['frames'].items():
            im = Image.open(io.BytesIO(z.read(root + e['file']))).convert('RGBA')
            os.makedirs(DIR, exist_ok=True)
            fn = fname(k); im.save(os.path.join(DIR, fn))
            old = m.get(k) or {}
            # gen: the generated frame the drawing stands in for. A redraw of a frame that was already hand-drawn was made
            # over the hand version, so it keeps the first record (build.py fills it in when it is missing).
            m[k] = {'file': fn, 'ax': e['ax'], 'ay': e['ay'], 'gen': old.get('gen') if old else e.get('base'),
                    'from': os.path.basename(zp), 'saved': man.get('saved')}
            n += 1
            print('  ', k, '%dx%d' % im.size, 'anchor', e['ax'], e['ay'])
    save(m)
    print('imported', n, 'frames → tools/borrowed/hand/  (now: python3 tools/borrowed/build.py, then bump ?v=)')


def cmd_list():
    m = load()
    for k, e in m.items():
        print('%-28s %-10s %s' % (k, '%sx%s' % Image.open(os.path.join(DIR, e['file'])).size, e.get('from', '')))
    print(len(m), 'hand-drawn frames')


def cmd_drop(keys):
    m = load()
    for k in keys:
        e = m.pop(k, None)
        if not e:
            print('  not hand-drawn:', k); continue
        p = os.path.join(DIR, e['file'])
        if os.path.exists(p):
            os.remove(p)
        print('  dropped', k)
    save(m)


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] not in ('import', 'list', 'drop'):
        sys.exit(__doc__)
    {'import': lambda: cmd_import(a[1:]), 'list': cmd_list, 'drop': lambda: cmd_drop(a[1:])}[a[0]]()

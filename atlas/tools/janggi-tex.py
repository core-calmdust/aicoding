# Writes the janggi 3D boards' and pieces' pictures (images/atlas/janggi3d/*.webp), 2026-12-11 — atlas/models/janggi.js reads them.
#   python3 atlas/tools/janggi-tex.py [ginkgo hwagak … | pc | pc-boxwood …]      (numpy, scipy, Pillow)
# The fonts (Yuji Syuku for Han's brush regular hand, Zhi Mang Xing for Cho's running cursive, Noto Serif KR for the seals) are
# Google Fonts subsets, fetched once into /tmp/fonts-jg (jgtex_common.font_path).
# Boards (jgtex_boards.py): top-<look>, side-<look>, and the parts (legs, apron, stand …), each with "-m" (R height, G roughness, B metal).
# Pieces (jgtex_pieces.py): pc-<set> (7 × 2 octagonal faces) and pcs-<set> (the sides), with "-m".
# Afterwards: python3 atlas/tools/mobile-tex.py (the phones' -h copies), then node atlas/tools/img-ktx2.js add … (KTX2) — see claude/janggi-3d.md.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jgtex_boards, jgtex_pieces
from jgtex_common import put
if __name__ == '__main__':
    names = sys.argv[1:] or list(jgtex_boards.LOOK) + ['pc']
    for n in names:
        if n in jgtex_boards.LOOK:
            for f in jgtex_boards.LOOK[n]:
                for k, (c, m) in f().items(): put(k, c, m)
        elif n == 'pc': jgtex_pieces.run()
        elif n.startswith('pc-'): jgtex_pieces.run(n[3:])

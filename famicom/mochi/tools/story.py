# PETTANTAN! (Famicom): the story panels (opening, the throne, the two endings), the title and the stage intros,
# laid out for 256 x 240 from the arcade's drawStory / drawAttract / drawIntro (bitbox/games/mochi/game.js).
# Text is the arcade's own, only re-broken into lines that fit the Famicom's width (15 kanji / 29 letters).
import math, random
import numpy as np
from screens import Pic, Screen, build_screen, auto_pals, preview, rgb, arc, JP

BOX_TOP = 17          # text box: tile rows 17-28 (the IRQ switches the CHR banks at the top of row 17)
TEXT_ROWS = [18, 20, 22, 24, 26]

STORY = {
  # sc: (EN lines, JA lines, lines that are the speaker's (pink) as a char range of the arcade's first line)
  'bite': (['THE NIGHT OF THE FULL MOON.', 'TSUKIMI CREPT INTO THE MOON', "PALACE AND BIT THE KING'S", 'OWN MOCHI.'],
           ['満月の夜。', 'ツキミは月の宮殿にしのびこみ、', '大王の餅をかじってしまった。'], False),
  'king': (['MOCHI KING: A THIEF IN MY', 'PALACE! THAT BITE WILL COST', 'YOU YOUR SOUL, LITTLE', 'RABBIT...'],
           ['餅大王：わが宮殿にどろぼうめ！', 'そのひとくちの代わりに', 'おまえの魂をもらうぞ、', '子うさぎ…'], True),
  'deal': (['...UNLESS YOU COLLECT MY', 'DEBTS. THE YOKAI BELOW WHO', "COULDN'T PAY - I ROLLED", 'THEIR SOULS INTO DANGO.'],
           ['…だが、取り立て役をやるなら', '別だ。地上の妖怪はみな、', 'わしに借りがある。払えぬやつの', '魂は、団子に丸めてある。'], False),
  'sign': (['BRING BACK EVERY LAST ONE.', 'MY BAILIFF KUROBANE WILL', 'WATCH. NOW... SIGN HERE.'],
           ['ひとつ残らず持ってこい。', '見張りは取り立て人クロバネだ。', 'さあ…ここに判を押せ。'], False),
  'throne': (['MOCHI KING: HA! THE DEBT IS', 'PAID... ALMOST. ONE SOUL IS', 'STILL MISSING. SERVE ME', 'FOREVER - OR TEAR IT UP?'],
             ['餅大王：はっは！借金は返った…', '…いや、魂がひとつ足りぬな。', '永遠に仕えるか、契約を破るか？'], True),
  'serve': (['TSUKIMI BOWED AND KEPT HER', 'WORD. NOW SHE COLLECTS FOR', 'THE KING, AND NO ONE ON', 'EARTH SEES HER SMILE.'],
            ['ツキミはひれ伏し、', '契約に従った。いまは大王の', 'ために取り立てを続け、', '地上で笑うことは二度とない。'], False),
  'tear': (['TSUKIMI TORE THE CONTRACT', 'APART! MOCHI KING:', 'INSOLENT RABBIT! THEN PAY', 'IT ALL AGAIN - WITH INTEREST!'],
           ['ツキミは契約書を', 'びりびりに破った！', '餅大王：生意気なうさぎめ！', 'ならば利息をつけて、', 'ぜんぶ払い直せ！'], None),
  # round 2 on: the same scenes (BASE), the King rattled (game.js ENDING2 / TEAR2, こあ2 2026-12-14 B案)
  'throne2': (['MOCHI KING: GRR... YOU AGAIN?', "MORE DEBTORS, AND YOU WON'T", 'QUIT. SERVE ME FOREVER - OR', 'TEAR AGAIN?'],
              ['餅大王：ぐぬぬ…', 'また集めてきたか。借り手を', '増やしても音を上げぬとは。', '永遠に仕えるか、また破るか？'], True),
  'tear2': (['TSUKIMI TORE IT UP ONCE MORE!', 'MOCHI KING: THIS STUBBORN', "RABBIT! NEXT TIME YOU'LL PAY", 'EVEN MORE!'],
            ['ツキミは契約書を', 'また破り捨てた！', '餅大王：ええい、', 'しぶというさぎめ！', '次はもっと払わせてやる！'], None),
}
# round 3 on: his bluster peels away (game.js ENDING3 / TEAR3, こあ2 2026-12-14 B案)
STORY['throne3'] = (["MOCHI KING: WH-WHY WON'T YOU", "QUIT? I'M THE ONE WHO WANTS", 'TO QUIT... SERVE ME FOREVER', '- OR TEAR AGAIN?'],
                    ['餅大王：な、なぜ', '音を上げぬのだ…', 'わしの方が音を上げそうだ。', '永遠に仕えるか、また破るか？'], True)
STORY['tear3'] = (['TSUKIMI TORE IT UP YET AGAIN!', 'MOCHI KING: EEK! S-STOP IT...', "I'LL... CUT THE INTEREST..."],
                  ['ツキミはまたも契約書を破った！', '餅大王：ひいっ！', 'や、やめてくれ…', '利息は…ま、まけてやるから…'], None)
BASE = {'throne2': 'throne', 'tear2': 'tear', 'throne3': 'throne', 'tear3': 'tear'}   # the scene a panel's picture is (its own text over it)
# where the speaker's words begin (index into the joined text, spaces between lines not counted): the arcade colours
# the line with a colon pink ('p')
def speaker_range(sc, lines, ja):
    joined = ''.join(lines) if ja else ' '.join(lines)
    if BASE.get(sc, sc) == 'tear':   # the king speaks from his name on
        k = joined.find('餅大王' if ja else 'MOCHI KING')
        return (k, len(joined))
    if STORY[sc][2]:
        first = {'king': ('MOCHI KING: A THIEF IN MY PALACE!', '餅大王：わが宮殿にどろぼうめ！'),
                 'throne': ('MOCHI KING: HA! THE DEBT IS PAID...', '餅大王：はっは！借金は返った…'),
                 'throne2': ('MOCHI KING: GRR... YOU AGAIN?', '餅大王：ぐぬぬ…また集めてきたか。'),
                 'throne3': ("MOCHI KING: WH-WHY WON'T YOU QUIT?", '餅大王：な、なぜ音を上げぬのだ…')}[sc]
        return (0, len(first[1] if ja else first[0]))
    return (0, 0)

def stars(p, t=0, n=40, ymax=128, cols=('2', '3')):
    for i in range(n):
        x = (i * 97 + 13) % 256; y = 8 + (i * 61 + 7) % (ymax - 8)
        p.px(x, y, cols[0] if i % 3 else cols[1])

def scene(sc, kf, ph):
    """the picture above the text box for scene sc, king frame kf, phase ph"""
    p = Pic('0'); stars(p)
    red = sc != 'bite'
    p.disc(128, 60, 44, 'r' if red else '4'); p.disc(128, 60, 41, 'q' if red else '6')
    p.rect(0, 120, 256, 12, '1')
    k = 'king%d' % kf
    if sc == 'bite':
        p.spr('fullmoon', 140, 72, 3)
        p.spr('py_cheer' if ph else 'py_stand', 66, 72, 3)
        if ph:
            for (bx, by, r) in ((140 + 46, 72 + 12, 6), (140 + 39, 72 + 5, 4)): p.disc(bx, by, r, '0')
    elif sc == 'king':
        p.spr(k, 80, 24, 3); p.spr('py_ouch', 18, 88, 2)
    elif sc == 'deal':
        p.spr(k, 14, 56, 2); p.spr('contract', 120, 48, 2)
    elif sc == 'sign':
        p.spr('contract', 98, 48, 2); p.spr('py_sad' if ph else 'py_stand', 44, 88, 2)   # after the stamp she cries (こあ2 2026-12-14)
        if ph: p.spr('paw', 150, 94, 2)
        p.spr('tg_idle%d' % kf, 198, 72, 2, flip=True)
    elif sc == 'throne':
        p.spr(k, 80, 24, 3); p.spr('py_stand', 24, 88, 2); p.spr('tg_idle%d' % kf, 200, 72, 2, flip=True)
    elif sc == 'serve':
        p.spr(k, 80, 12, 3); p.spr('py_stand', 104, 72, 3, tint='r')
    elif sc == 'tear':
        p.spr(k, 10, 48, 2)
        kk = 1.0 if ph else 0.0
        cx0, cy0, cw, chh = 100, 46, 96, 72        # the contract x2
        for side, hx0 in ((-1, 0), (1, 48)):
            ang = side * kk * 0.35; dx = side * kk * 18; dy = kk * (20 if side < 0 else 27)
            px0, py0 = cx0 + hx0 + 24 + (0 if side < 0 else -24) , cy0 + 36   # pivot: the tear line's middle
            piv = (cx0 + 48, cy0 + 36)
            src = SPRITE_RGB('contract', 2)
            ca, sa = math.cos(-ang), math.sin(-ang)
            for y in range(cy0 - 30, cy0 + chh + 40):
                for x in range(cx0 - 40, cx0 + cw + 40):
                    # inverse: screen → contract space
                    X = x - dx - piv[0]; Y = y - dy - piv[1]
                    sx = X * ca - Y * sa + piv[0] - cx0; sy = X * sa + Y * ca + piv[1] - cy0
                    sx = int(round(sx)); sy = int(round(sy))
                    if not (hx0 <= sx < hx0 + 48 and 0 <= sy < chh): continue
                    col = src.get((sx, sy))
                    if col: p.px(x, y, col)
        p.spr('py_cheer', 196, 88, 2)
    return p

_SPR_CACHE = {}
def SPRITE_RGB(name, s):
    if (name, s) not in _SPR_CACHE:
        from screens import SPR
        rows = SPR[name]; d = {}
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in '. ': continue
                for a in range(s):
                    for b in range(s): d[(i * s + a, j * s + b)] = arc(ch)
        _SPR_CACHE[(name, s)] = d
    return _SPR_CACHE[(name, s)]

def text_layout(lines, ja, sc):
    """chars as (char, row, col, colour, index) on the tile grid"""
    out = []; i = 0
    sp = speaker_range(sc, lines, ja)
    for li, ln in enumerate(lines):
        r = TEXT_ROWS[li]; c = 1 if ja else 2
        for ch in ln:
            col = 'p' if sp[0] <= i < sp[1] else '7'
            out.append((ch, r, c, col, i))
            c += 2 if (ja and ord(ch) >= 128) else 1
            i += 1
        if not ja: i += 1   # the space the line break replaced
    return out, i

# the sign's box is blue (the text palette's fourth colour): Tsukimi's tears after the stamp (py_sad) take it, as no other
# palette of the scene has white and a light blue (こあ2 2026-12-14「悲しい顔に」)
FRAME_COL = {'sign': '5'}
# the scenes' palettes (the fourth is the text box's, also used by Pyon): the moon crimson ($15 on a $05 rim), the king
# white with a gold crown, the contract cream with red and brown, Kurobane navy, blue and red
# (the King's gold $27: king-fc.js gives him the arcade's orange daidai, and one orange serves crown and daidai, こあ 2026-12-16)
KING, RIM, CONTRACT, TENGU = [0x0F, 0x30, 0x15, 0x27], [0x0F, 0x05, 0x15, 0x30], [0x0F, 0x30, 0x15, 0x17], [0x0F, 0x02, 0x15, 0x12]
SCENE_PALS = {
    'bite': [[0x0F, 0x27, 0x38, 0x30], [0x0F, 0x30, 0x27, 0x37], [0x0F, 0x38, 0x30, 0x27]],
    'king': [KING, RIM, [0x0F, 0x05, 0x30, 0x36]],
    'deal': [KING, RIM, CONTRACT],
    'sign': [TENGU, RIM, CONTRACT],
    'throne': [KING, RIM, TENGU],
    'serve': [KING, RIM, [0x0F, 0x05, 0x15, 0x06]],
    'tear': [KING, RIM, CONTRACT],
}
def story_screen(sc, ja, opening=False):
    EN, JA_, _ = STORY[sc]
    lines = JA_ if ja else EN
    tsc, sc = sc, BASE.get(sc, sc)   # (tsc: whose text; sc: the scene drawn)
    nk = 2 if sc != 'bite' else 1
    phases = {'bite': (0, 60), 'sign': (0, 120), 'tear': (0, 12)}.get(sc, (0,))
    bg = []
    for ph in range(len(phases)):
        for kf in range(nk):
            bg.append(scene(sc, kf, ph).c)
    S = Screen(('st_%s_' % tsc) + ('ja' if ja else 'en'), None, split_row=BOX_TOP, nk=nk, phases=phases)
    S.base = bg
    fc = FRAME_COL.get(sc, 'q')
    # the box: a 1 px frame
    for b in S.base:
        pass
    box = Pic('0')
    box.rect(4, 139, 248, 1, fc); box.rect(4, 228, 248, 1, fc); box.rect(4, 139, 1, 90, fc); box.rect(251, 139, 1, 90, fc)
    for b in S.base:
        b[136:232] = box.c[136:232]
    chars, n = text_layout(lines, ja, tsc)
    for (ch, r, c, col, i) in chars:
        if ch == ' ': continue
        if ja and ord(ch) >= 128:
            S.tx.jglyph(ch, c * 8, r * 8, col); S.tx_mask[r * 8:r * 8 + 16, c * 8:c * 8 + 16] = True
            S.reveal.append((2 * i + 2, r, c, 2, 2))
        else:
            y = r * 8 + (4 if ja else 0)
            S.tx.text(ch, c * 8, y, col)
            if ja:
                S.tx_mask[r * 8:r * 8 + 16, c * 8:c * 8 + 8] = True; S.reveal.append((2 * i + 2, r, c, 1, 2))
            else:
                S.tx_mask[r * 8:r * 8 + 8, c * 8:c * 8 + 8] = True; S.reveal.append((2 * i + 2, r, c, 1, 1))
    full = n * 2 + 20
    S.full = full
    S.phases = list(phases)
    if opening:   # START = SKIP, small and grey, bottom right of the box
        x = S.tx.text('START:SKIP', 244, 216, fc, align='r'); S.tx_mask[216:224, x:244] = True
    if sc == 'throne':   # the choice, on the fifth line: the chosen word white with a blinking >, the other red
        words = (('仕える', 4), ('破る', 18)) if ja else (('SERVE', 5), ('TEAR IT UP', 17))
        S.alts = []
        for (w, col0) in words:
            imgs = []
            for on in (True, False):
                q = Pic('0'); c = col0
                if ja:
                    for ch in w: q.jglyph(ch, c * 8, 26 * 8, '7' if on else 'q'); c += 2
                else:
                    q.text(w, c * 8, 26 * 8 + 4, '7' if on else 'q'); c += len(w)
                if on: q.text('>', (col0 - 2) * 8, 26 * 8 + 4, '7')
                imgs.append(q.c)
            S.alts.append((26, col0 - 2, c - col0 + 2, 2, imgs[0], imgs[1]))
    if sc == 'serve':   # BAD END, after the text
        ban = Pic('0'); w = len('BAD END') * 16 + 24; x0 = 128 - w // 2
        S.tx.rect(x0, 40, w, 26, '0'); S.tx.rect(x0, 40, w, 1, 'q'); S.tx.rect(x0, 65, w, 1, 'q'); S.tx.rect(x0, 40, 1, 26, 'q'); S.tx.rect(x0 + w - 1, 40, 1, 26, 'q')
        S.tx.text('BAD END', 128, 46, 'q', 2, 'c'); S.tx_mask[40:66, x0:x0 + w] = True
        r0, r1 = 40 // 8, (66 + 7) // 8; c0, c1 = x0 // 8, (x0 + w + 7) // 8
        S.reveal.append((full + 1, r0, c0, c1 - c0, r1 - r0))
    # palettes: the text box: [black, white, pink, frame]; choice: yellow / grey
    tp = [0x0F, 0x30, 0x26, 0x21 if fc == '5' else 0x16]
    fixed = {3: tp}
    final = []
    for b in S.base:
        f = b.copy(); f[S.tx_mask] = S.tx.c[S.tx_mask]; final.append(f)
    S.pals = SCENE_PALS[sc] + [tp]
    # the moon's blocks keep to the scene palettes (the text palette's red would turn its crimson orange)
    for by in range(BOX_TOP // 2):
        for bx in range(16):
            nx = min(max(128, bx * 16), bx * 16 + 15); ny = min(max(60, by * 16), by * 16 + 15)
            if (nx - 128) ** 2 + (ny - 60) ** 2 <= 45 * 45: S.attr_force[(bx, by)] = [0, 1, 2]
    if sc == 'serve':   # Pyon, red in the king's shadow: the rim's palette (crimson, dark red, white)
        for by in range(72 // 16, 120 // 16 + 1):
            for bx in range(104 // 16, 152 // 16 + 1): S.attr_force[(bx, by)] = 1
    # the box (rows 17-28) all palette 3, except the choice blocks
    for by in range(BOX_TOP // 2, 15):
        for bx in range(16):
            if (bx, by) not in S.attr_force: S.attr_force[(bx, by)] = 3
    return S

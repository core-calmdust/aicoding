# PETTANTAN! (Famicom): the title screen (Japanese / English logo) and the stage intros, from the arcade's
# drawAttract / logo / drawIntro, laid out for 256 x 240.
import numpy as np
from screens import Pic, Screen, JP
from story import stars

TITLE_SPLIT = 13          # tile row where the IRQ switches to the lower half's CHR (characters, dango, font)
# P0 logo + Pyon, P1 moon + yellow / white text (font letters colour 3, digits colour 2), P2 Kurobane, P3 dango
TITLE_PALS = [[0x0F, 0x05, 0x26, 0x30], [0x0F, 0x38, 0x30, 0x27], [0x0F, 0x02, 0x16, 0x12], [0x0F, 0x26, 0x30, 0x2A]]
TITLE_ROWS = {'push': 22, 'hi': 24, 'copy': 28}
TITLE_SEL = 25            # rows 25-26: SELECT > the other language (in the picture)

def logo_en(p, cx, y):
    txt = 'PETTANTAN!'; s = 3; w = len(txt) * 8 * s; x = cx - w // 2
    p.text(txt, x + 3, y + 3, '1', s); p.text(txt, x + 2, y + 2, 'r', s); p.text(txt, x, y, 'p', s)
    for (col, rows) in (('s', 9), ('7', 3)):
        q = Pic('0'); q.c[:] = 0; q.text(txt, x, y, col, s)
        m = (q.c != 0).any(axis=2); m[:y] = False; m[y + rows:] = False
        p.c[m] = q.c[m]

def logo_ja(p, cx, y):
    layers = [('1', 3, 3, 16), ('1', 4, 3, 16), ('r', 2, 2, 16), ('r', 3, 2, 16), ('p', 0, 0, 16), ('p', 1, 0, 16), ('s', 0, 0, 5), ('s', 1, 0, 5), ('7', 0, 0, 2), ('7', 1, 0, 2)]
    p.jtext('ぺったんたん！', cx, y, 'p', 2, 'c', layers)

def logo_centered(p, ja):
    # the logo is centred on its ink, not on its character cells (こあ 2026-12-11「タイトルロゴが左寄り」): the cells
    # leave blank columns on the right (the thin ! / ！), so a cell-centred logo sat to the left
    q = Pic('0'); q.c[:] = 0
    if ja: logo_ja(q, 128, 28)
    else: logo_en(q, 128, 38)
    m = (q.c != 0).any(axis=2); xs = np.where(m.any(axis=0))[0]
    dx = 128 - (int(xs.min()) + int(xs.max()) + 1) // 2
    q.c = np.roll(q.c, dx, axis=1); m = np.roll(m, dx, axis=1)
    p.c[m] = q.c[m]

def title_screen(ja):
    S = Screen('title_' + ('ja' if ja else 'en'), TITLE_PALS, split_row=TITLE_SPLIT, font=True, nk=4, kshift=3)
    S.base = []
    for k in range(4):
        kf, bob = k >> 1, k & 1
        p = Pic('0'); stars(p, n=60, ymax=232, cols=('3', '5'))
        p.disc(128, 56, 38, '6'); p.disc(128, 56, 35, 'D')
        for (x, y, r) in ((116, 44, 6), (140, 63, 4), (136, 40, 2), (120, 70, 3)): p.disc(x, y, r, 'E')
        logo_centered(p, ja)
        p.text('DANGO COLLECTOR', 128, 70, 'm', 1, 'c')
        # the language switch, named in the other language's own script (こあ 2026-12-11「英語verのみ？」)
        if ja: p.text('SELECT > ENGLISH', 128, TITLE_SEL * 8 + 4, 'm', 1, 'c')
        else: p.text('SELECT > JAPANESE', 128, TITLE_SEL * 8 + 4, 'm', 1, 'c')   # (こあ 2026-12-11「にほんごの文字が大きいのでJAPANESEでOK」)
        p.spr('py_cheer', 72, 120, 2)
        p.spr('tg_idle%d' % kf, 160, 104, 2, flip=True)
        for i in range(5): p.spr('dango_p', 106 + i * 11, 148 + ((i + bob) % 2))
        S.base.append(p.c)
    # the font rows: PUSH START, the best scores, the copyright (written by the ROM): palette 1
    for r in list(TITLE_ROWS.values()) + [TITLE_SEL + 1]:
        for bx in range(16): S.attr_force[(bx, r // 2)] = 1
    S.blank = [(r, 0, 32, 1) for r in TITLE_ROWS.values()]
    # the logo's blocks: palette 0; the moon's: 1
    return S

QUOTES = ['THE TANUKI OWE ME.|TAKE IT ALL.', 'EVEN THE GODS PAY THEIR DEBTS.', 'POUND THEM FLAT IF YOU MUST.', 'THE ONI NEVER PAY. MAKE THEM.', 'COME HOME, LITTLE COLLECTOR.']
QUOTES_JA = ['たぬきどもの借りだ。|根こそぎ取れ。', '神とて借りは返すものよ。', '払わぬなら、|餅のようについてしまえ。', '鬼は決して払わぬ。払わせろ。', '帰ってこい、|小さな取り立て人よ。']
ROUND_EN = 'ROUND #: THE INTEREST|HAS GROWN.'
ROUND_JA = '#周目：利息がふくらんだぞ。'
NAMES = ['BAMBOO GROVE', 'SHRINE STEPS', 'MOCHI WORKSHOP', 'CASTLE ROOFS', 'MOON PALACE']
# P0 white / pink text, P1 font (yellow letters, white digits) + grey, P2 the big yellow STAGE n
INTRO_PALS = [[0x0F, 0x30, 0x26, 0x10], [0x0F, 0x10, 0x30, 0x27], [0x0F, 0x27, 0x37, 0x38], [0x0F, 0x30, 0x26, 0x10]]
INTRO_ROUND_ROW = 8      # ROUND n (font, by the ROM, rounds 2+)

def intro_screen(stage, ja, rnd):
    """rnd: the 'round 2+' version of stage 1's quote (the round number is written by the ROM in the # cell)"""
    S = Screen('intro%d%s_%s' % (stage, 'r' if rnd else '', 'ja' if ja else 'en'), INTRO_PALS, font=True)
    p = Pic('0')
    S.base = [p.c]
    t = S.tx
    t.text('STAGE %d' % (stage + 1), 128, 80, 'm', 2, 'c'); S.tx_mask[80:94, :] = True
    t.text(NAMES[stage], 128, 104, '7', 1, 'c'); S.tx_mask[104:112, :] = True
    S.reveal.append((20, 10, 0, 32, 2)); S.reveal.append((20, 13, 0, 32, 1))
    q = (ROUND_JA if ja else ROUND_EN) if rnd else (QUOTES_JA if ja else QUOTES)[stage]
    lines = q.split('|')
    S.digit = None
    for li, ln in enumerate(lines):
        if ja:
            w = sum(16 if ord(ch) >= 128 or ch == '#' else 8 for ch in ln); x = (128 - w // 2) // 8 * 8; y = (16 + li * 2) * 8
            for ch in ln:
                if ch == '#': S.digit = (y // 8, x // 8, 2); x += 16; continue
                if ord(ch) >= 128: t.jglyph(ch, x, y, 'p'); x += 16
                else: t.text(ch, x, y + 4, 'p'); x += 8
            S.tx_mask[y:y + 16, :] = True; S.reveal.append((50, y // 8, 0, 32, 2))
        else:
            w = len(ln) * 8; x = (128 - w // 2) // 8 * 8; y = (16 + li * 2) * 8
            for ch in ln:
                if ch == '#': S.digit = (y // 8, x // 8, 1); x += 8; continue
                t.text(ch, x, y, 'p'); x += 8
            S.tx_mask[y:y + 8, :] = True; S.reveal.append((50, y // 8, 0, 32, 1))
    sig = '― 餅大王' if ja else '- MOCHI KING'
    if ja:
        x = 240 - 16 * 4 - 8; y = 21 * 8
        for ch in sig:
            if ch == ' ': x += 8; continue
            t.jglyph(ch, x, y, '8'); x += 16
        S.tx_mask[y:y + 16, :] = True; S.reveal.append((50, 21, 0, 32, 2))
    else:
        t.text(sig, 240, 21 * 8, '8', 1, 'r'); S.tx_mask[168:176, :] = True; S.reveal.append((50, 21, 0, 32, 1))
    if rnd and ja:   # the full-width digits the ROM puts in the # cell
        S.digits = []
        for d in '０１２３４５６７８９':
            q2 = Pic('0'); q2.jglyph(d, 0, 0, 'p'); S.digits.append(q2.c[:16, :16].copy())
    for bx in range(16): S.attr_force[(bx, INTRO_ROUND_ROW // 2)] = 1
    return S

# THE END (EASY, after its one round): the moon, Pyon cheering, THANK YOU FOR PLAYING!, the score (ROM, font)
END_PALS = [[0x0F, 0x30, 0x27, 0x37], [0x0F, 0x10, 0x30, 0x28], [0x0F, 0x26, 0x30, 0x16], [0x0F, 0x2C, 0x30, 0x2C]]
END_SCORE_ROW = 26
def end_screen():
    S = Screen('theend', END_PALS, font=True, nk=2, kshift=4)
    S.base = []
    for k in range(2):
        p = Pic('0'); stars(p, n=60, ymax=232, cols=('3', '5'))
        p.spr('moon', 96, 24, 4)
        p.spr('py_cheer' if k else 'py_stand', 112, 96, 2)
        w = 7 * 16 + 24; x0 = 128 - w // 2; y0 = 140
        p.rect(x0, y0, w, 1, 'm'); p.rect(x0, y0 + 25, w, 1, 'm'); p.rect(x0, y0, 1, 26, 'm'); p.rect(x0 + w - 1, y0, 1, 26, 'm')
        p.text('THE END', 128, y0 + 6, 'm', 2, 'c')
        p.text('THANK YOU FOR PLAYING!', 128, 192, 'x', 1, 'c')
        S.base.append(p.c)
    for bx in range(16): S.attr_force[(bx, 12)] = 3; S.attr_force[(bx, END_SCORE_ROW // 2)] = 1
    S.blank = [(END_SCORE_ROW, 0, 32, 1)]
    return S

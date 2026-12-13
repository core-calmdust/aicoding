"""ZERO LINE v4 — TITAN v12: the composite of the hand-drawn parts plus the hand touch-ups (the master for the idle frame)."""
import grid
import titan5 as T5, titan6 as T6, titan9 as T9

PAL = dict(T6.WARM, w='#e8e0d0', g='#aaa49a', G='#6e6870', D='#3c3644')
GUN = [
    "......KKKKKKKKKK...........KKKKK...",
    "...KKKGggggggggGKKKKKKKKKKKKgWgKKK.",
    "..KGggggGKDDDDDKGgggggggggggggGKKKK",
    ".KGgGGGGGKDCCCDKGGKGKGKGKGKGKGDKWgK",
    "KGGGGGGGDKDcccDKGGGGGGGGGGGGGGDKggK",
    "KGGGGGGGDKDcccDKGcCCCCCCCCCCcGDKGGK",
    "KOOOOOORRKDDDDDKOOOOOOOOOORRRDDKDDK",
    "KDDDDDDDDKDDDDDKDDDDDDDDDDDDDDDKKKK",
    ".KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK...",
    ".........KDDK.........KGGK.........",
    "..........KK..........KKK..........",
]


def figure(close=True):
    from px4 import Canvas
    from titan4 import bubble
    c = Canvas(52, 48, PAL)
    c.stamp(7, 13, T9.PACK)
    c.stamp(4, 31, T9.FARLEG)
    c.stamp(14, 27, T9.NEARLEG)
    c.stamp(20, 20, T9.TORSO)
    c.stamp(22, 4, T9.HEAD)
    bubble(c, 31.5, 11.5, 9.8)
    c.stamp(22, 19, T6.COLLAR)
    c.stamp(14, 27, T6.BELT)
    c.stamp(20, 23, GUN)
    c.stamp(12, 17, T9.PAULDRON)
    c.stamp(11, 25, T9.ARM)
    c.stamp(27, 29, T5.GLOVE)
    c.stamp(41, 30, T5.GLOVE)
    if close:
        c.close()
    P = lambda x, y, s: grid.patch(c, x, y, [s])
    # hand touch-ups
    for (x, y, ch) in ((14, 20, 'W'), (14, 21, 'G'), (20, 19, 'W'), (20, 20, 'g')):
        c.g[y, x] = ch
    P(23, 22, "KwWWCcwggGK")
    P(23, 18, "KKK")
    P(9, 24, "KDDK"); P(9, 25, "KDDK")
    P(32, 12, "kkk"); P(33, 17, "skkKS")
    c.g[14, 28] = 's'; c.g[15, 29] = 's'
    c.g[5, 38] = 'W'; c.g[6, 39] = 'C'
    for y in range(16, 20):
        for x in range(36, 43):
            if c.g[y, x] == 'C':
                c.g[y, x] = 'K'
    c.g[29, 18] = 'g'; c.g[30, 18] = 'G'; c.g[30, 22] = 'W'; c.g[31, 22] = 'G'
    c.g[33, 23] = 'G'; c.g[34, 24] = 'W'
    P(23, 41, "GgGGWGGDDDD"); P(6, 41, "GgGGGGGDD")
    c.g[21, 16] = 'g'; c.g[21, 17] = 'W'
    # hair: three spikes swept back and a tall crest at the front
    P(22, 3, "....KKWWW...K.KK....")
    P(22, 4, "...KKW..K..KYK..KK..")
    P(22, 5, "..KW...KYK.KYYK.WK..")
    P(22, 6, ".KK.KOYYKKYYhhYK.CK.")
    P(22, 7, ".KOYYYhYYhhhhhYhK.K.")
    # elbow pad sticking out behind
    P(8, 28, "KKYOO"); P(8, 29, "KYOOR"); P(8, 30, "KROORR"); P(8, 31, "KKRRR"); P(9, 32, "KK")
    return c


if __name__ == '__main__':
    grid.save(figure(), 'art/titan_idle.txt')

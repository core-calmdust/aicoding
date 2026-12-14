"""ZERO LINE v4 — TITAN v13 (younger face, straighter back; こあ2 2026-12-14 「オジサンくさい」「腰が曲がって見える」). Was v12: the composite of the hand-drawn parts plus the hand touch-ups (the master for the idle frame)."""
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
    c.stamp(5, 12, T9.PACK)
    c.stamp(4, 31, T9.FARLEG)
    c.stamp(14, 27, T9.NEARLEG)
    c.stamp(20, 20, T9.TORSO)
    import os
    HEAD = [l for l in open(os.path.join(os.path.dirname(__file__), 'art/head_young.txt')).read().split('\n') if l]
    c.stamp(18, 1, HEAD)
    bubble(c, 29.5, 10.0, 10.8)
    c.stamp(20, 19, T6.COLLAR)
    c.stamp(14, 27, T6.BELT)
    c.stamp(20, 23, GUN)
    c.stamp(11, 17, T9.PAULDRON)
    c.stamp(11, 25, T9.ARM)
    c.stamp(27, 29, T5.GLOVE)
    c.stamp(41, 30, T5.GLOVE)
    if close:
        c.close()
    P = lambda x, y, s: grid.patch(c, x, y, [s])
    # hand touch-ups
    for (x, y, ch) in ((13, 20, 'W'), (13, 21, 'G'), (19, 19, 'W'), (19, 20, 'g')):
        c.g[y, x] = ch
    P(23, 22, "KwWWCcwggGK")
    P(9, 24, "KDDK"); P(9, 25, "KDDK")
    for y in range(16, 20):
        for x in range(36, 43):
            if c.g[y, x] == 'C':
                c.g[y, x] = 'K'
    c.g[29, 18] = 'g'; c.g[30, 18] = 'G'; c.g[30, 22] = 'W'; c.g[31, 22] = 'G'
    c.g[33, 23] = 'G'; c.g[34, 24] = 'W'
    P(23, 41, "GgGGWGGDDDD"); P(6, 41, "GgGGGGGDD")
    c.g[21, 16] = 'g'; c.g[21, 17] = 'W'
    c.g[4, 36] = 'W'; c.g[5, 37] = 'C'
    for y in range(13, 20):
        for x in range(32, 41):
            if c.g[y, x] == 'C':
                c.g[y, x] = '.'
    # elbow pad sticking out behind
    P(8, 28, "KKYOO"); P(8, 29, "KYOOR"); P(8, 30, "KROORR"); P(8, 31, "KKRRR"); P(9, 32, "KK")
    return c


if __name__ == '__main__':
    grid.save(figure(), 'art/titan_idle.txt')

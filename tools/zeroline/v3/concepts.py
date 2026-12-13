"""ZERO LINE v3 — concept sprites: three heroes, three enemy factions (kit shading). Facing right, ground y=80."""
import math
import numpy as np
from PIL import Image
from kit import Sprite, M
import faces

W, H, GY = 96, 84, 80
WHITE = M('#dedcd2', gloss=0.6, top=6)
WHITED = M('#a2a4b0', gloss=0.4, top=5)
ORANGE = M('#f06a1a', gloss=0.4, top=6)
ORANGED = M('#a8441a', top=5)
SUIT = M('#2c3446', top=5, tex=0.03)
SUITD = M('#1e2434', top=4)
STEEL = M('#8e96ac', gloss=1.0, top=6)
GUNK = M('#3a3e50', gloss=0.8, top=6)
GOLD = M('#e0a630', gloss=0.9, top=6)
SOLE = M('#1e1a22', top=4)
CY = ['#e8ffff', '#6ef0ff', '#22b4dc', '#146a94']


def leg(S, hip, knee, ank, near, g, thigh_m, shin_m, tw=7.0, sw=7.4, boot=8.0, bootm=None, cap=None, foot=0.0):
    S.part(S.limb([hip, knee], tw, tw - 0.8), thigh_m, bulge=0.9, group=g)
    S.part(S.limb([knee, (ank[0], ank[1] - 1)], sw, sw - 0.6), shin_m, bulge=1.0, group=g + 1)
    ax, ay = ank
    bm = bootm or shin_m
    S.part(S.poly([(ax - sw / 2, ay - 3), (ax + sw / 2, ay - 3), (ax + boot * 0.55, ay - 1.5), (ax + boot, ay + 1.2), (ax + boot - 0.6, ay + 3.4), (ax - sw / 2 - 0.4, ay + 3.4)]), bm, bulge=0.9, group=g + 2)
    S.part(S.poly([(ax - sw / 2 - 0.4, ay + 2.6), (ax + boot + 0.2, ay + 2.6), (ax + boot - 0.2, ay + 4.6), (ax - sw / 2 - 0.4, ay + 4.6)]), SOLE, bulge=0.3, group=g + 2)
    if cap is not None:
        S.part(S.ell(knee[0] + 0.8, knee[1], 2.8, 3.0), cap, bulge=0.7, group=g + 3)


def visor(S, pts_rows, x, y):
    for j, row in enumerate(pts_rows):
        for i, ch in enumerate(row):
            if ch != '.':
                S.px(x + i, y + j, CY[int(ch)])


def rifle(S, grip, L=16, col=WHITE):
    gx, gy = grip
    S.part(S.poly([(gx - 7, gy - 3), (gx - 1, gy - 3.6), (gx - 1, gy + 1), (gx - 5, gy + 2.6), (gx - 7.5, gy + 2)]), GUNK, bulge=0.5, group=60)
    S.part(S.poly([(gx - 2, gy - 4.4), (gx + 9, gy - 4.4), (gx + 9.6, gy + 1.0), (gx - 2, gy + 1.4)]), col, bulge=0.9, group=61, lift=0.1)
    S.part(S.poly([(gx + 1, gy - 5.2), (gx + 8, gy - 5.2), (gx + 8, gy - 3.2), (gx + 1, gy - 3.2)]), ORANGE, bulge=0.4, group=62)
    S.part(S.poly([(gx + 9, gy - 3.2), (gx + L, gy - 3.2), (gx + L, gy - 0.8), (gx + 9, gy - 0.6)]), STEEL, bulge=0.5, group=63)
    S.part(S.poly([(gx + L - 1, gy - 4.2), (gx + L + 1.6, gy - 4.2), (gx + L + 1.6, gy + 0.2), (gx + L - 1, gy + 0.2)]), GUNK, bulge=0.4, group=64)
    S.part(S.poly([(gx + 4, gy + 1), (gx + 7, gy + 1), (gx + 6.4, gy + 5), (gx + 4, gy + 5)]), GUNK, bulge=0.4, group=65)
    S.px(gx + 3, gy - 2, CY[1]); S.px(gx + 4, gy - 2, CY[0])


def fist(S, p, m, g):
    S.part(S.ell(p[0] + 0.3, p[1] + 0.4, 3.1, 3.0), m, bulge=0.7, group=g)


# ================================================================ heroes
def hero_a():
    """HALO — a slim white hardsuit; a broken gravity ring floats behind the shoulders, a swept helmet crest"""
    S = Sprite(W, H)
    # the ring (behind): three arcs of a gold hoop with lit nodes
    cx, cy, R = 36.5, 44.5, 12.5
    for a0, a1 in ((100, 170), (185, 262), (278, 330)):
        pts = [(cx + math.cos(math.radians(a)) * R, cy + math.sin(math.radians(a)) * R * 1.05) for a in range(a0, a1 + 1, 6)]
        S.part(S.limb(pts, 3.2), GOLD, bulge=0.5, group=3)
    for a in (100, 170, 185, 262, 278, 330):
        S.px(cx + math.cos(math.radians(a)) * R - .5, cy + math.sin(math.radians(a)) * R * 1.05 - .5, CY[1])
    # far arm
    S.part(S.limb([(49, 48), (53, 54), (58, 57)], 5.0), SUITD, bulge=0.8, group=40)
    leg(S, (41, 59), (37.5, 66.5), (35, 73), False, 20, SUITD, WHITED, bootm=WHITED)
    S.part(S.ell(44, 59.5, 7.0, 4.0), SUIT, bulge=0.8, group=10)
    leg(S, (46.5, 59.5), (52, 66), (51, 73), True, 10, SUIT, WHITE, cap=ORANGE)
    # torso: a V — narrow waist, broad chest plate
    S.part(S.poly([(39, 59), (49.5, 59), (51, 53), (38, 53)]), SUIT, bulge=1.0, group=50)
    S.part(S.poly([(37, 54), (52, 54), (55, 48), (53.5, 44.5), (40, 43.5), (35.5, 47.5)]), WHITE, bulge=2.0, group=51, lift=0.3)
    S.part(S.poly([(46, 54), (52, 54), (54.6, 48.6), (50, 49)]), ORANGE, bulge=0.6, group=52)
    S.px(50, 51, CY[0]); S.px(51, 51, CY[1]); S.px(50, 52, CY[1]); S.px(51, 52, CY[2])
    S.part(S.poly([(38.5, 58.2), (50, 58.2), (50, 60), (38.5, 60)]), GUNK, bulge=0.3, group=53)
    # helmet: a smooth shell, a long crest swept back, a dark visor with a lit slit
    S.part(S.poly([(47, 31.5), (30, 27), (40, 35.5)]), ORANGE, bulge=0.6, group=899)
    S.part(S.ell(47.5, 37.5, 7.6, 7.2) | S.poly([(48, 31), (55, 34), (56.5, 40), (53, 44.5), (45, 44.6)]), WHITE, bulge=2.0, group=900, lift=0.2)
    S.part(S.poly([(50.5, 34.6), (55.4, 35.6), (56.4, 39.6), (53.4, 42), (49.6, 41)]), GUNK, bulge=0.6, group=901)
    visor(S, ["..01", ".011", "112."], 51, 36)
    S.tones(S.line1([(42, 41), (47, 43.5)]), -1)
    # weapon, near arm with a big round pauldron
    rifle(S, (57, 55))
    S.part(S.limb([(43, 48), (46, 55), (57, 56)], 5.6, 5.0), SUIT, bulge=0.9, group=80)
    S.part(S.limb([(50, 55.4), (56, 56)], 6.4, 6.0), WHITE, bulge=0.9, group=81, lift=0.1)
    fist(S, (57, 56), GUNK, 82)
    S.part(S.ell(42.5, 47.5, 5.4, 5.0), WHITE, bulge=1.2, group=83, lift=0.2)
    S.part(S.poly([(38, 49), (47.4, 49), (46.6, 51.4), (39.4, 51.4)]) & S.ell(42.5, 47.5, 5.4, 5.0), ORANGE, bulge=0.3, group=83)
    return S


def hero_b():
    """ANCHOR — bottom-heavy: huge magnetic greaves, a short mantle, a round helmet with twin swept fins, a heavy cannon"""
    S = Sprite(W, H)
    # mantle (behind): an orange half-cape off the shoulders
    S.part(S.poly([(41, 44), (47, 45), (40, 58), (33, 63), (27, 62), (31, 55), (30, 50), (35, 46)]), ORANGED, bulge=1.0, group=3)
    S.crease([(40, 46), (33, 60)]); S.crease([(36, 48), (30, 58)], light=False)
    S.part(S.limb([(50, 48), (55, 54), (60, 58)], 5.0), SUITD, bulge=0.8, group=40)
    leg(S, (41, 58), (37, 63.5), (34, 70), False, 20, SUITD, WHITED, tw=6.4, sw=10.5, boot=11, bootm=WHITED)
    S.part(S.ell(44, 58.5, 6.6, 3.8), SUIT, bulge=0.8, group=10)
    leg(S, (47, 58.5), (52, 63.5), (52, 70), True, 10, SUIT, WHITE, tw=6.6, sw=11.5, boot=12, cap=None)
    # greave details: an orange clamp, lit magnet slots
    S.part(S.poly([(46, 66.5), (58.2, 66.5), (58.2, 68.6), (46, 68.6)]), ORANGE, bulge=0.3, group=13)
    for x in (48, 52, 56, 60):
        S.px(x, 76, CY[1])
    for x in (31, 35, 39):
        S.px(x, 76, CY[2])
    # slim torso
    S.part(S.poly([(40, 58), (49, 58), (51, 47), (48, 44), (41, 44), (38, 48)]), SUIT, bulge=1.4, group=50)
    S.part(S.poly([(43, 55), (51, 55), (52.6, 48), (50, 45), (44, 45.5)]), WHITE, bulge=1.4, group=51, lift=0.3)
    S.part(S.ell(48.8, 50.6, 2.2, 2.2), GUNK, bulge=0.4, group=52)
    S.px(48, 50, CY[0]); S.px(49, 50, CY[1]); S.px(48, 51, CY[1]); S.px(49, 51, CY[2])
    S.part(S.poly([(39.4, 57), (49.6, 57), (49.6, 59), (39.4, 59)]), GOLD, bulge=0.3, group=53)
    # helmet: a round bowl, a wide visor band, two fins swept up and back
    S.part(S.poly([(43, 35), (30, 25), (39, 39)]), WHITED, bulge=0.6, group=898)
    S.part(S.poly([(45, 33), (36, 22), (43, 37)]), WHITE, bulge=0.6, group=899, lift=0.2)
    S.part(S.ell(47, 38, 7.8, 7.2), WHITE, bulge=2.0, group=900, lift=0.2)
    S.part(S.poly([(46, 35.4), (54.8, 35.8), (55.2, 39.8), (46, 40.4)]) & S.ell(47, 38, 7.8, 7.2), GUNK, bulge=0.5, group=901)
    visor(S, ["2110011", ".221122"], 47, 37)
    S.part(S.poly([(44, 42.6), (53, 42.2), (52, 45.2), (45, 45.4)]), ORANGE, bulge=0.4, group=902)
    # cannon: a fat drum-fed launcher held low
    gx, gy = 58, 58
    S.part(S.poly([(gx - 8, gy - 4), (gx + 8, gy - 4.6), (gx + 8, gy + 2.6), (gx - 8, gy + 2)]), WHITE, bulge=1.2, group=61, lift=0.1)
    S.part(S.poly([(gx + 8, gy - 5.4), (gx + 15, gy - 5.4), (gx + 15, gy + 3.2), (gx + 8, gy + 3.2)]), GUNK, bulge=1.0, group=62)
    S.part(S.poly([(gx + 14, gy - 6.2), (gx + 17, gy - 6.2), (gx + 17, gy + 4), (gx + 14, gy + 4)]), STEEL, bulge=0.6, group=63)
    S.part(S.ell(gx + 1, gy + 3.6, 4.0, 3.6), ORANGE, bulge=0.9, group=64)
    S.px(gx + 16, gy - 2, CY[1]); S.px(gx + 16, gy - 1, CY[0]); S.px(gx + 16, gy, CY[1])
    S.part(S.limb([(44, 47.5), (47, 55), (55, 58.5)], 5.6, 5.0), SUIT, bulge=0.9, group=80)
    S.part(S.limb([(50, 56.6), (55, 58.5)], 6.4), WHITE, bulge=0.8, group=81)
    fist(S, (56, 59), GUNK, 82)
    S.part(S.ell(43.5, 46.5, 4.6, 4.2), WHITE, bulge=1.0, group=83, lift=0.2)
    return S


def hero_c():
    """MANTLE — her face shows: an open collar helmet ring, hair streaming back, one huge pauldron with the gravity
    core, two armoured tail plates off the hips"""
    S = Sprite(W, H)
    # tail plates (behind)
    S.part(S.poly([(40, 56), (44, 58), (36, 70), (27, 73), (32, 63)]), WHITED, bulge=0.9, group=3)
    S.part(S.poly([(31, 68.6), (35.6, 70), (27, 73)]), ORANGED, bulge=0.3, group=3)
    S.part(S.limb([(50, 48), (54, 54), (58, 56.5)], 5.0), SUITD, bulge=0.8, group=40)
    leg(S, (41, 59), (37.5, 66.5), (35, 73), False, 20, SUITD, WHITED, bootm=WHITED)
    S.part(S.ell(44, 59.5, 7.0, 4.0), SUIT, bulge=0.8, group=10)
    leg(S, (46.5, 59.5), (52, 66), (51, 73), True, 10, SUIT, WHITE, cap=ORANGE)
    S.part(S.poly([(43, 57), (48, 59), (44, 70), (37, 72), (40, 63)]), WHITE, bulge=0.9, group=14, lift=0.1)
    S.part(S.poly([(40.4, 68.4), (44.6, 67.6), (44, 70), (37, 72)]), ORANGE, bulge=0.3, group=14)
    # torso
    S.part(S.poly([(39, 59), (49.5, 59), (51, 53), (38, 53)]), SUIT, bulge=1.0, group=50)
    S.part(S.poly([(37.5, 54), (52, 54), (54.6, 48.5), (53, 45), (40, 44.5), (36, 48)]), WHITE, bulge=2.0, group=51, lift=0.3)
    S.part(S.poly([(38.5, 58.2), (50, 58.2), (50, 60), (38.5, 60)]), GOLD, bulge=0.3, group=53)
    # high collar ring, the head, hair
    S.part(S.poly([(41, 45.5), (54, 44.5), (55, 41.5), (41, 42.5)]), ORANGE, bulge=0.6, group=890)
    n = faces.NAIRA_N
    hx0, hy0 = 49 - n[0], 43 - n[1]
    b0 = (hx0 + 3.0, hy0 + 5.5)
    pts = [b0] + [(b0[0] - i * 3.0, b0[1] + i * 1.0 - (1.2 if i == 1 else 0) + math.sin(1 + i * 1.1) * 0.9) for i in range(1, 6)]
    S.part(S.limb(pts, 5.0, 1.2), M('#dca83e', top=6), bulge=0.9, group=905)
    S.stamp(hx0, hy0, faces.NAIRA, dict(faces.PAL), group=910, line=True)
    S.part(S.poly([(44, 45.6), (55, 44.4), (55.6, 42.6), (53, 43.6), (44, 44.4)]), ORANGE, bulge=0.4, group=911)
    rifle(S, (57, 55))
    S.part(S.limb([(43, 49), (46, 55), (57, 56)], 5.6, 5.0), SUIT, bulge=0.9, group=80)
    S.part(S.limb([(50, 55.4), (56, 56)], 6.4, 6.0), WHITE, bulge=0.9, group=81, lift=0.1)
    fist(S, (57, 56), GUNK, 82)
    # the pauldron: a big shell rising above the shoulder, the core lit in it
    S.part(S.poly([(35, 50), (36, 43), (41, 39.5), (47.5, 42), (49, 48), (46, 52.5), (39, 53)]), WHITE, bulge=1.8, group=83, lift=0.25)
    S.part(S.poly([(36, 43), (41, 39.5), (47.5, 42), (46.5, 43.4), (41, 41.4), (37.4, 44)]), ORANGE, bulge=0.3, group=84)
    S.part(S.ell(42.5, 47.5, 3.0, 3.0), GUNK, bulge=0.5, group=85)
    visor(S, ["01", "12"], 42, 47)
    return S


# ================================================================ enemies
RUST = M('#c8962a', gloss=0.5, top=6, tex=0.05)
RUSTD = M('#8a6420', top=5, tex=0.05)
IRON = M('#4a4650', gloss=0.6, top=6)
AMB = ['#fff2b0', '#ffb428', '#d86a12', '#7a3008']


def enemy_a():
    """IRON TIDE — salvage-guild hardsuits: a ball of a body with the head sunk in it, one amber porthole, a pincer"""
    S = Sprite(W, H)
    # exhaust stacks on the back
    for x in (30, 35):
        S.part(S.limb([(x, 50), (x - 1, 36)], 4.2), IRON, bulge=0.8, group=3)
        S.part(S.limb([(x - 1.2, 36), (x - 1.2, 35)], 5.4), RUSTD, bulge=0.4, group=4)
    S.part(S.limb([(50, 50), (57, 57)], 7.0), RUSTD, bulge=0.9, group=40)
    leg(S, (40, 62), (37, 68), (36, 73), False, 20, IRON, RUSTD, tw=7.5, sw=8.5, boot=8.5, bootm=IRON)
    leg(S, (48, 62), (51, 68), (51, 73), True, 10, IRON, RUST, tw=8.0, sw=9.0, boot=9.5, bootm=IRON)
    body = S.ell(43.5, 51.5, 13.0, 12.5)
    S.part(body, RUST, bulge=3.0, group=50, lift=0.1)
    # belly seam, rivets, hazard stripes on the hip plate
    S.tones(S.line1([(31.5, 55.5), (56, 55.5)]), -1)
    for x in range(34, 56, 4):
        S.px(x, 57, (RUST, 6))
    hz = S.poly([(33, 58.5), (54, 58.5), (51, 63.5), (36, 63.5)]) & body
    S.part(hz, IRON, bulge=0.4, group=51)
    for i in range(34, 54, 5):
        S.tones(S.poly([(i, 58.5), (i + 2.4, 58.5), (i + 0.4, 63.5), (i - 2, 63.5)]) & hz, +3)
    # the porthole: iron rim, dark glass, an amber eye
    S.part(S.ell(49.5, 46.5, 6.2, 6.2), IRON, bulge=0.8, group=52)
    S.part(S.ell(49.5, 46.5, 4.4, 4.4), M('#1a1420', gloss=1.0, top=6), bulge=0.8, group=53)
    for (x, y, c) in ((50, 46, 0), (51, 46, 1), (50, 47, 1), (51, 47, 2), (49, 46, 2), (50, 45, 2), (52, 46, 3)):
        S.px(x, y, AMB[c])
    S.px(47, 44, '#8a90a8')
    # top hatch and a lamp
    S.part(S.poly([(38, 40.5), (46, 38.6), (47, 40.6), (39, 42.4)]), IRON, bulge=0.4, group=54)
    S.px(42, 38, AMB[0]); S.px(42, 39, AMB[1])
    # near arm: a fat shoulder ball, a short forearm, a three-jaw pincer
    S.part(S.limb([(41, 51), (48, 58), (57, 59)], 8.0, 7.0), RUST, bulge=1.0, group=80)
    S.part(S.ell(40.5, 50.5, 5.6, 5.6), RUSTD, bulge=1.2, group=81, lift=0.25)
    S.part(S.limb([(55, 59), (58, 59)], 8.6), IRON, bulge=0.6, group=82)
    S.part(S.poly([(59, 54.5), (68, 52.5), (70.5, 55), (64, 57.5), (59, 58)]), STEEL, bulge=0.6, group=83)
    S.part(S.poly([(59, 60), (64, 60.5), (70.5, 63.5), (68, 66), (59, 63.5)]), STEEL, bulge=0.6, group=84)
    return S


SHELL = M('#6a3e8a', gloss=0.7, top=6)
SHELLD = M('#44285e', gloss=0.4, top=5)
BELLY = M('#2e8a84', top=6)
BONE = M('#d8cfc0', gloss=0.7, top=6)
MAG = ['#ffe0ff', '#ff5ad2', '#c0208a', '#5e1050']


def enemy_b():
    """THE REEF — vacuum-grown: an arched shell with spines, a low head, two bone scythes, lit magenta sacs"""
    S = Sprite(W, H)
    # far scythe and far legs
    S.part(S.limb([(52, 52), (60, 42), (66, 46)], 4.0, 3.0), SHELLD, bulge=0.7, group=20)
    S.part(S.poly([(64.5, 45), (67.5, 44), (72, 60), (66, 52)]), M('#a89c90', top=5), bulge=0.5, group=21)
    for hip, knee, foot in (((36, 62), (30, 66), (31, 78)), ((48, 63), (45, 68), (47, 78))):
        S.part(S.limb([hip, knee, foot], 4.6, 2.4), SHELLD, bulge=0.7, group=22)
    # abdomen and the belly
    S.part(S.ell(41, 61, 13.5, 7.0), BELLY, bulge=1.6, group=30)
    for x in (33, 38, 43, 48):
        S.tones(S.line1([(x, 60), (x - 1, 67)]), -1)
    for (x, y) in ((31, 63), (36, 65), (42, 66)):
        S.px(x, y, MAG[1]); S.px(x + 1, y, MAG[0]); S.px(x, y + 1, MAG[2]); S.px(x + 1, y + 1, MAG[1])
    # the shell: an arch with back-swept spines
    arch = S.poly([(24, 62), (26, 52), (33, 44.5), (43, 41.5), (52, 44), (57, 50.5), (56, 57), (48, 55), (38, 55.5), (29, 60)])
    spines = S.poly([(30, 48), (20, 38), (35, 44)]) | S.poly([(38, 43.5), (32, 30), (44, 41.5)]) | S.poly([(47, 42.5), (47, 31), (52, 44.5)]) | S.poly([(25, 56), (15, 52), (27, 52)])
    S.part(arch | spines, SHELL, bulge=2.2, group=40)
    S.crease([(33, 45), (30, 59)]); S.crease([(42, 42), (40, 55)]); S.crease([(50, 44), (49, 54.5)])
    # the head: low and forward, bone mandibles, three eyes
    S.part(S.poly([(53, 50), (61, 51), (65, 55.5), (62, 60), (54, 60), (51, 56)]), SHELLD, bulge=1.2, group=50)
    S.part(S.poly([(60, 58.5), (66, 60), (67, 64), (63, 62.5), (59, 62)]), BONE, bulge=0.4, group=51)
    S.part(S.poly([(56, 60), (60, 62), (60, 66), (57, 64)]), BONE, bulge=0.4, group=52)
    for (x, y, c) in ((58, 53, 0), (59, 53, 1), (61, 54, 1), (62, 55, 0), (60, 56, 2)):
        S.px(x, y, MAG[c])
    # near legs
    for hip, knee, foot in (((33, 63), (26, 68), (27, 79)), ((45, 64), (50, 70), (52, 79))):
        S.part(S.limb([hip, knee], 5.6, 4.4), SHELL, bulge=0.8, group=60)
        S.part(S.limb([knee, foot], 4.0, 1.8), SHELL, bulge=0.7, group=61)
    # near scythe: a jointed arm raised, a long bone blade
    S.part(S.limb([(50, 54), (57, 40), (64, 43)], 5.0, 3.6), SHELL, bulge=0.8, group=70)
    S.part(S.poly([(62, 41), (66.5, 40), (75, 62), (71, 58), (64, 47)]), BONE, bulge=0.6, group=71, lift=0.1)
    S.tones(S.line1([(65, 43), (73, 59)]), -1)
    return S


IVORY = M('#e6e0cc', gloss=0.7, top=6)
IVORYD = M('#a8a290', top=5)
CLOTH = M('#3a3470', top=5, tex=0.04)
BLUE = ['#f0fbff', '#8ad8ff', '#2a8aff', '#1a3ea8']


def enemy_c():
    """THE CHORUS — old machines that never touch the floor: a tall tapering shell, a gold halo, a long mask with
    one slit of light, thin arms with blade fingers, hanging cloth"""
    S = Sprite(W, H)
    # halo behind the head
    cx, cy = 45, 25
    pts = [(cx + math.cos(math.radians(a)) * 11.5, cy + math.sin(math.radians(a)) * 11.5) for a in range(0, 361, 8)]
    S.part(S.limb(pts, 2.8), GOLD, bulge=0.5, group=3)
    for a in range(0, 360, 45):
        r = 15.0
        S.part(S.limb([(cx + math.cos(math.radians(a)) * 12.5, cy + math.sin(math.radians(a)) * 12.5), (cx + math.cos(math.radians(a)) * r, cy + math.sin(math.radians(a)) * r)], 2.0, 1.0), GOLD, bulge=0.3, group=3)
    # cloth strips
    for x0, x1, yb in ((38, 33, 70), (42, 39, 76)):
        S.part(S.poly([(x0, 40), (x0 + 4, 40), (x1 + 3, yb), (x1, yb - 3)]), CLOTH, bulge=0.6, group=5)
    # far arm
    S.part(S.limb([(50, 37), (57, 44), (63, 41)], 3.0, 2.2), IVORYD, bulge=0.6, group=20)
    # the body: shoulders wide, tapering to a point
    S.part(S.poly([(37, 36), (53, 35), (55, 40), (50, 54), (46, 72), (43, 55), (36, 41)]), IVORY, bulge=2.0, group=30, lift=0.15)
    S.part(S.poly([(41, 44), (50.6, 43), (48.6, 53), (45.4, 62), (43.6, 53.5)]), CLOTH, bulge=0.6, group=31)
    for (y, c) in ((46, 0), (47, 1), (49, 1), (50, 2), (53, 2)):
        S.px(46, y, BLUE[c])
    S.part(S.poly([(37, 36), (53, 35), (54, 37.4), (37.4, 38.6)]), GOLD, bulge=0.4, group=32)
    # hover light under the point
    for (x, y, c) in ((45, 74, 0), (46, 75, 1), (45, 76, 1), (46, 77, 2), (45, 78, 3)):
        S.px(x, y, BLUE[c])
    # the mask
    S.part(S.limb([(45, 34), (45.6, 31)], 3.4), IVORYD, bulge=0.4, group=40)
    S.part(S.poly([(41, 18), (47, 15.5), (52, 19), (53, 27), (50, 33), (45, 31), (41, 26)]), IVORY, bulge=1.8, group=41, lift=0.2)
    S.part(S.poly([(41, 18), (47, 15.5), (52, 19), (50, 20.6), (46.6, 18), (42.4, 20)]), GOLD, bulge=0.3, group=42)
    for (y, c) in ((21, 2), (22, 1), (23, 0), (24, 0), (25, 1), (26, 1), (27, 2)):
        S.px(49, y, BLUE[c])
    S.px(50, 23, BLUE[1]); S.px(50, 24, BLUE[1])
    # near arm: thin, long, three blade fingers
    S.part(S.limb([(40, 38), (47, 49), (58, 47)], 3.6, 2.6), IVORY, bulge=0.7, group=80)
    S.part(S.ell(39.5, 37.5, 3.8, 3.6), GOLD, bulge=0.9, group=81)
    for dy in (-3.5, 0, 3.5):
        S.part(S.poly([(57, 46.2), (58.4, 47.8), (69, 47 + dy), (58, 46)]), M('#b8c8e8', gloss=1.0, top=6), bulge=0.3, group=82)
    return S


def render(S):
    S.finish(); return S.img()


def sil(im, col=(18, 14, 26, 255)):
    a = np.array(im); o = np.zeros_like(a); o[a[..., 3] > 0] = col
    return Image.fromarray(o, 'RGBA')


if __name__ == '__main__':
    Z = 5
    rows = [[hero_a, hero_b, hero_c], [enemy_a, enemy_b, enemy_c]]
    CW, CH = 76, 74
    sheet = Image.new('RGBA', (3 * 2 * CW * Z // 1, 2 * CH * Z), (74, 88, 102, 255))
    for r, fs in enumerate(rows):
        for c, f in enumerate(fs):
            im = render(f())
            a = np.array(im)[..., 3] > 0; ys = np.nonzero(a.any(1))[0]; xs = np.nonzero(a.any(0))[0]
            print(f.__name__, 'h', ys.max() - ys.min() + 1, 'w', xs.max() - xs.min() + 1, 'bottom', ys.max())
            cr = (10, 12, 10 + CW, 12 + CH)
            for k, pic in enumerate((sil(im), im)):
                p = pic.crop(cr).resize((CW * Z, CH * Z), Image.NEAREST)
                sheet.alpha_composite(p, ((c * 2 + k) * CW * Z, r * CH * Z))
    sheet.convert('RGB').save('/tmp/v3_concepts.png')

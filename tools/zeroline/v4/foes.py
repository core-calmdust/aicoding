"""ZERO LINE v4 — the three enemy factions, one grunt each, hand-pixelled in the arcade format (drawn facing right,
mirrored in game so they face the player)."""
import grid
from px4 import Canvas

# 1 SALVAGE GANG: dock crews turned pirates, in patched diving-bell hardsuits (ochre and rust, teal pipes)
PAL1 = {'Y': '#ffe08a', 'y': '#e8b448', 'o': '#b87a2a', 'r': '#6e4020', 'T': '#7ed6cc', 't': '#2e7c86',
        'm': '#b4b8c0', 'n': '#5c5e6e', 'S': '#ffd0a4', 's': '#e3936a', 'k': '#8e4830', 'W': '#ffffff',
        'D': '#2a2438', 'X': '#ff4a2a'}
GANG = [
    "...........KKKKKKKK.............",
    ".........KKYYYyyyyoKK...........",
    "........KYYYyyyyyyyooK..........",
    ".......KYYyyyymmmmmyyoK.........",
    "......KYYyyymnnnnnnmyorK........",
    "......KYyyymnKKKKKKnmyrK........",
    ".....KYyyyynKkkssSSKnmorK.......",
    ".....KyyyymnKkSSSKSKnmorK.......",
    ".....KyyyymnKkSSSKSSKnorK.......",
    ".....KoyyymnKksSSSSSKnorK.......",
    ".....KoyyymnKkrrrrrSKnorK.......",
    ".....KooyyymnKrrrrKKnmorK.......",
    "......KooyyymnKKKKnnmorK........",
    "......KKooyyymmmmmmyorKK........",
    ".....KtTKKoooyyyyyoorKKtK.......",
    "....KtTTtKKKrrrrrrrKKKTtK.......",
    "...KYyyyKtTTTTTTTTTTtKyyoK......",
    "..KYyyyyoKKKKKKKKKKKKyyyoK......",
    "..KYyyyyoKYyyyyyyyyoKoyyoK......",
    "..KyyyyooKYyyyyyyyyoKKooKKKKKKKK",
    "..KoyyoorKyyyyyyyyooKnmmmmmmmmnK",
    "...KoorrKKyyyyyyyoorKnmXXmnnnnnK",
    "...KKKKKKyyKKKKKKyyoKnmmmmmmmnK.",
    ".....KyKKyyKtTTtKyyoKKKKKKKKKK..",
    ".....KYyKKoKKKKKKoorKSSKK.......",
    ".....KYyyKKoyyyyyooKSSsK........",
    "......KKKKKKKKKKKKKKKKKK........",
    "........KnmmnK..KnmmnK..........",
    "........KnmnnK..KnmnnK..........",
    ".......KYyyyoK.KYyyyoK..........",
    "......KYyyyyooKYyyyyyoK.........",
    "......KyyyyyoorKyyyyoorK........",
    ".....KyyyyyyoorKyyyyyoorK.......",
    ".....KDDDDDDDDDKDDDDDDDDK.......",
    "......KKKKKKKKKKKKKKKKKK........",
]


GANG2 = [
    "...............KKKKKKK...........",
    ".............KKYYYyyyoKK.........",
    "............KYYyyyyyyyooK........",
    "....KKKK...KYYyyyymmmmmyoK.......",
    "...KTTtnK.KYyyyymnnnnnnmyoK......",
    "..KTTTtnKKYyyyymnKKKKKKnmorK.....",
    "..KTttnnKYyyyyynKkssSSSKnmorK....",
    "..KttnnnKyyyyymnKkSSSKSSKnorK....",
    "..KtnnnDKyyyyymnKkSSSKSSKnorK....",
    "..KnnnDDKoyyyymnKksSSSSSSKorK....",
    "..KnnDDDKoyyyymnKkrrrrrSSKorK....",
    "..KKnDDKKooyyymnKkrrrrKKKnorK....",
    "...KKKKKKKooyyymnKKKKKnnmoorK....",
    "....KtnKYyKKooyyymmmmmmyoorKK....",
    "...KYyyyyyoKKKoooooooooorrKyK....",
    "..KYyyyyyyyoKtTTTTTTTTttKKyyoK...",
    "..KYyyyyyyyoKKKKKKKKKKKKKyyyoK...",
    "..KyyyyyyyooKYyyyyyyyoKoyyyoKKKKK",
    "..KoyyyyyoorKYyyXyyyyoKKoooKmmmnK",
    "...KooyyoorKKyyyyyyyooKSSKKnnmmnK",
    "...KKooorrKtKyyyyyyyooKSSsKXnnnK.",
    "....KKKKKKtKKoyyyyyoorKKKKKKKKK..",
    "......KttKKKKKKKKKKKKKK..........",
    ".......KKnnmmnKKKnmmnK...........",
    "........KnmnnK.KKnmnnK...........",
    ".......KYyyyoK..KYyyyK...........",
    "......KYyyyyoK.KYyyyyoK..........",
    "......KyyyyyorK.KyyyyyoK.........",
    ".....KYyyyyyoorKKyyyyyoorK.......",
    ".....KyyyyyyoorKyyyyyyoorK.......",
    ".....KDDDDDDDDDKDDDDDDDDDK.......",
    "......KKKKKKKKKKKKKKKKKKK........",
]


GANG3 = [
    "...............KKKKKKK.............",
    ".............KKYYXyyyoKK...........",
    "............KYYyyKyyyyooK..........",
    "...KKKKK...KYYyyyymmmmmyoK.........",
    "..KTTTtnK.KYyyyymnWnnWnmyoK........",
    "..KTTttnKKYyyyymnKKKKKKnmorK.......",
    "..KTttnnKYyyyyynKkssSSSKnmorK......",
    "..KttnnDKyyyyWmnKkSSSKSSKnorK......",
    "..KtnnDDKyyyyymWKkSSSKSSKWorK......",
    "..KnnDDDKoyyyymnKksSSSSSSKorK......",
    "..KKnDDKKoyyyymnKkrrrrrSSKorK......",
    "...KKKKKKooyyymnKkrrrrKKKnorK......",
    "....KDnKKKooyyymWKKKKKnWmoorK......",
    "...KDnnnDKKKooyyymmmmmmyoorKK......",
    "..KnnnnnnDKKKKoooooooooorrKKK......",
    "..KnmnnnnDDKYyKYKYKyKyKyKKnnDK.....",
    "..KnnnnnDDDKyKYKyKyKyKyoKnnnDK.....",
    "..KDnnnDDDKKYyyyyyyyyyyoKKnnDKKKKKKKKK",
    "...KDDDDDKKyyyyyyyyyyyooKKDDKmmmmmmmnK",
    "....KKKKKKKoyyyyyyyyyoorKDDDKnnXXnnnnK",
    ".....KDDDDKKooyyyyyyoorKKDDKKmmmmmmnK.",
    ".....KDnDDDKKKKKKKKKKKKKKKKKKKKKKKKK..",
    "......KnDDDDKKnnnnnnnnnnnK.........",
    ".......KKKKKKnnDDKKKKnnDDK.........",
    "........KnnDDDK...KnnDDDK..........",
    "........KnDDDDK...KnDDDDK..........",
    ".......KYyyyyoK..KYyyyyoK..........",
    "......KYyyyyyooK.KYyyyyyoK.........",
    ".....KYyyyyyyoorKKyyyyyyooK........",
    ".....KoooooooorrKoooooooorrK.......",
    ".....KDDDDDDDDDDKDDDDDDDDDDK.......",
    "......KKKKKKKKKKKKKKKKKKKKK........",
]


def gang():
    c = Canvas(39, 32, PAL1)
    c.stamp(0, 0, GANG3)
    c.close()
    return c

# 2 THE REEF: vacuum-born shell beasts that grow on hulls (violet carapace, bone blades, a cold green glow)
PAL2 = {'P': '#eab8f6', 'p': '#b474d6', 'q': '#7a3c9a', 'Q': '#44205c', 'B': '#f6eedc', 'b': '#c8b896',
        'c': '#8a7a60', 'G': '#9affd0', 'g': '#2aa880', 'X': '#ff3a5a', 'D': '#241830'}
REEF = [
    "..........K.......K......................",
    ".........KPK.....KPK.....K...............",
    "........KPpK....KPpK....KPK..............",
    ".....K..KPpqK..KPpqK...KPpK..............",
    "....KPK.KPpqK.KPppqK..KPpqK....KKK.......",
    "....KPpKKPppqKKPppqKKKPppqK...KBBbK......",
    ".....KPpKPpppqKPpppqKPpppqK..KBbbcK......",
    "..KK.KPppPpppppppppppppppqQK.KBbcK.......",
    ".KPpKKPPPppppppppppppppppqQQKKBbcK.......",
    "..KPpPPpppppppppppppppppqqQQKBbcK........",
    "...KPPppppqqqqppppppppppqqQKKBbcK........",
    "...KPppppqqKKqqpppppppqqqQQKBbcK.........",
    "..KPpppqqKGGKqqppppppqqQQQKBbcK..........",
    "..KPppqqKGGgKqqqppppqqqQQKBbcKK..........",
    ".KPppqqqKGgKqqqqqqqqqqqQQKKbcKbK.........",
    ".KpppqqqQKKqqqqqqqqqqQQQKXXKcKbbK........",
    ".KppqqqQQQQQQQQQQQQQQQQKXXDDKKKbbK.......",
    "..KKqqQQKKKKKKKKKKKKKKKGGDDKBKKKbK.......",
    "...KKKKKgGGgGGgGGgGGgGGgDDKBBK.KKK.......",
    "....KQqKKgggggggggggggDDDKKbK............",
    "....KQqK.KKKKKKKKKKKKKKKK.KbK............",
    "...KQqqK...KQqK.....KQqK..KcK............",
    "...KQqK....KQqK.....KQqqK..KK............",
    "..KQqK....KQqK.......KQqK................",
    "..KBbK....KBbK........KBbK...............",
    ".KBbK....KBbK..........KBbK..............",
    ".KKK.....KKK............KKK..............",
]

# 3 THE CHORUS: an old machine choir that drifts through the dark (porcelain masks, gold halos, robes of cable)
PAL3 = {'W': '#fffaf0', 'w': '#e6dccc', 'g': '#b0a494', 'G': '#6e6460', 'A': '#ffe28a', 'a': '#e0a830',
        'o': '#9a6418', 'U': '#5a4ab0', 'u': '#34286e', 'v': '#1c1638', 'C': '#8af4ff', 'c': '#2c9ccc', 'X': '#ff5a3a'}
CHORUS = [
    "........KKKKKKKK........",
    "......KKAAAaaaaoKK......",
    ".....KAaKK....KKaoK.....",
    "....KAaK..KKKK..KaoK....",
    "...KAaK..KWWwgK..KaoK...",
    "...KAK..KWWWwwgK..KoK...",
    "..KAaK..KWWwwwgK..KaoK..",
    "..KAK..KWKKwwKKgK..KoK..",
    "..KAK..KWCCwwCCgK..KoK..",
    "..KAaK.KWwwwwwggK.KaoK..",
    "...KAK.KwwwKKwggK.KoK...",
    "...KAaKKwwwwwwggKKaoK...",
    "....KAaKKwwwwggKKaoK....",
    ".....KKAKKGGGGKKaoK.....",
    "......KKaKKKKKKaKK......",
    ".....KUUKAAaaooKUuK.....",
    "....KUUUUKKKKKKUuuuK....",
    "...KUUuuWwwwwwgguuuuK...",
    "..KUUuuKWwCCwwgKuuuvK...",
    "..KUuuKKwwccwggKKuuvKKKK",
    ".KUUuKwwKwwwwgKgwKuvKCCK",
    ".KUuuKwgKUUuuuKgwKvvKKK.",
    ".KUuuKKKKUUuuuuKKKuvK...",
    "..KUuuK.KUUuuuuK.KuvK...",
    "..KUuuK.KUuuuuvK.KuvK...",
    "...KUuK.KUuuuuvK.KvK....",
    "...KUuK..KUuuvK..KvK....",
    "....KUK..KUuuvK..KK.....",
    "....KUK...KUuvK.........",
    ".....KK...KUuK..........",
    "..........KUvK..........",
    "...........KK...........",
    "..........C..C..........",
    "...........CC...........",
]


def reef():
    c = Canvas(41, 27, PAL2); c.stamp(0, 0, REEF); c.close(); return c


def chorus():
    c = Canvas(24, 34, PAL3); c.stamp(0, 0, CHORUS); c.close(); return c

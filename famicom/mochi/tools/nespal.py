# The 2C02 palette as FCEUX shows it by default (RGB), for picking colours and previews.
NES = [
 0x747474,0x24188C,0x0000A8,0x44009C,0x8C0074,0xA80010,0xA40000,0x7C0800,0x402C00,0x004400,0x005000,0x003C14,0x183C5C,0x000000,0x000000,0x000000,
 0xBCBCBC,0x0070EC,0x2038EC,0x8000F0,0xBC00BC,0xE40058,0xD82800,0xC84C0C,0x887000,0x009400,0x00A800,0x009038,0x008088,0x000000,0x000000,0x000000,
 0xFCFCFC,0x3CBCFC,0x5C94FC,0xCC88FC,0xF478FC,0xFC74B4,0xFC7460,0xFC9838,0xF0BC3C,0x80D010,0x4CDC48,0x58F898,0x00E8D8,0x787878,0x000000,0x000000,
 0xFCFCFC,0xA8E4FC,0xC4D4FC,0xD4C8FC,0xFCC4FC,0xFCC4D8,0xFCBCB0,0xFCD8A8,0xFCE4A0,0xE0FCA0,0xA8F0BC,0xB0FCCC,0x9CFCF0,0xC4C4C4,0x000000,0x000000]
def rgb(i): v = NES[i & 63]; return ((v >> 16) & 255, (v >> 8) & 255, v & 255)
# the arcade palette (bitbox/js/core.js BB.PAL)
ARC = {
  '0': '#000000', '1': '#1a1028', '2': '#2b2350', '3': '#3d3a7a', '4': '#5b5fb5', '5': '#8a91e0', '6': '#c3c8ff', '7': '#ffffff',
  '8': '#9aa0b5', '9': '#5d6278',
  'a': '#ffe8d0', 'b': '#f5c6a0', 'c': '#e08a5a', 'd': '#a8532e', 'e': '#6b2e1b', 'f': '#3a1a12',
  'g': '#c8f070', 'h': '#6cc644', 'i': '#2f8a3a', 'j': '#164a2a', 'k': '#0b2418',
  'l': '#fff27a', 'm': '#ffd23f', 'n': '#f29b1d', 'o': '#d9561c', 'p': '#ff4d6d', 'q': '#c81e3a', 'r': '#7a0f2a',
  's': '#ffb3c7', 't': '#ff7aa8', 'u': '#b63a8c', 'v': '#6b2a7a', 'w': '#b07ae0',
  'x': '#7ee8ff', 'y': '#2ec4e6', 'z': '#1a7fa8', 'A': '#0e4a73', 'B': '#a6ffd8', 'C': '#45d6a0',
  'D': '#f9f6e8', 'E': '#d8d2b8', 'F': '#8f7a52', 'G': '#ffcf9e', 'H': '#4a2a6e', 'I': '#241640',
}
def arc(c): h = ARC[c]; return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16))
def dist(a, b):
    # perceptual-ish weighted RGB distance
    rm = (a[0] + b[0]) / 2
    dr, dg, db = a[0] - b[0], a[1] - b[1], a[2] - b[2]
    return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db

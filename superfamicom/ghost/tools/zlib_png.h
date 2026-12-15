/* a PNG writer with stored (uncompressed) deflate blocks: no zlib needed */
#include <stdio.h>
#include <stdint.h>
static uint32_t png_crc_t[256];
static void png_crc_init(void) { for (uint32_t n = 0; n < 256; n++) { uint32_t c = n; for (int k = 0; k < 8; k++) c = c & 1 ? 0xedb88320u ^ (c >> 1) : c >> 1; png_crc_t[n] = c; } }
static uint32_t png_crc(uint32_t c, const uint8_t *b, size_t n) { c = ~c; for (size_t i = 0; i < n; i++) c = png_crc_t[(c ^ b[i]) & 255] ^ (c >> 8); return ~c; }
static void png_be(uint8_t *p, uint32_t v) { p[0] = v >> 24; p[1] = v >> 16; p[2] = v >> 8; p[3] = v; }
static void png_chunk(FILE *f, const char *t, const uint8_t *d, uint32_t n) {
  uint8_t h[8]; png_be(h, n); memcpy(h + 4, t, 4); fwrite(h, 1, 8, f); if (n) fwrite(d, 1, n, f);
  uint32_t c = png_crc(0, (const uint8_t *)t, 4); c = png_crc(c, d, n); png_be(h, c); fwrite(h, 1, 4, f);
}
static void png_write(const char *fn, const uint8_t *rgb, int w, int h) {
  static int init; if (!init) { png_crc_init(); init = 1; }
  FILE *f = fopen(fn, "wb"); if (!f) return; fwrite("\x89PNG\r\n\x1a\n", 1, 8, f);
  uint8_t ih[13]; png_be(ih, w); png_be(ih + 4, h); ih[8] = 8; ih[9] = 2; ih[10] = ih[11] = ih[12] = 0; png_chunk(f, "IHDR", ih, 13);
  size_t raw = (size_t)(w * 3 + 1) * h, nb = (raw + 65534) / 65535; uint8_t *z = malloc(2 + raw + nb * 5 + 4), *o = z;
  uint8_t *r = malloc(raw); for (int y = 0; y < h; y++) { r[y * (w * 3 + 1)] = 0; memcpy(r + y * (w * 3 + 1) + 1, rgb + y * w * 3, w * 3); }
  *o++ = 0x78; *o++ = 1; uint32_t a = 1, b2 = 0;
  for (size_t i = 0; i < raw; i++) { a = (a + r[i]) % 65521; b2 = (b2 + a) % 65521; }
  for (size_t off = 0; off < raw; off += 65535) { size_t n = raw - off > 65535 ? 65535 : raw - off; *o++ = off + n >= raw; *o++ = n; *o++ = n >> 8; *o++ = ~n; *o++ = (~n) >> 8; memcpy(o, r + off, n); o += n; }
  png_be(o, (b2 << 16) | a); o += 4;
  png_chunk(f, "IDAT", z, o - z); png_chunk(f, "IEND", 0, 0); fclose(f); free(z); free(r);
}

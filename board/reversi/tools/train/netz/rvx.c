// Positions of rvtrain (17-byte records, one file per ply) -> the records of netz.py / pnet.py (130 bytes: 62 uint16
// pattern indices within each pattern's table, 4 uint8 extras, the ply, the target), with the plies mixed so that the
// file can be read from the start to the end.
//   cc -O3 -o rvx netz/rvx.c -lz && ./rvx <folder with plyNN.bin> out.x [--every N] [--skip K]
//   --every N: one position in N (default 4, about 300 million of 1.2 billion = 40 GB); --skip K: start at the K-th of
//   each N (a different K gives positions that the first file does not have: use it for valid.x)
//   --add folder2[:M] (2026-12-09, more than once): the ply files of another folder too (e.g. self-play from rvlabel gen-export),
//   one position in M of it (default 1), mixed into the same file in proportion to the sizes
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "../rvcommon.h"
#define NF 240
int main(int argc, char **argv) {
  if (argc < 3) { fprintf(stderr, "usage: rvx folder out.x [--every N] [--skip K]\n"); return 1; }
  int every = 4, skip = 0; long maxn = 0;
  const char *dir[4] = { argv[1] }; int dev[4] = { 0 }, nd = 1;
  for (int i = 3; i < argc; i++) { if (!strcmp(argv[i], "--every")) every = atoi(argv[++i]); else if (!strcmp(argv[i], "--skip")) skip = atoi(argv[++i]); else if (!strcmp(argv[i], "--max")) maxn = atol(argv[++i]);
    else if (!strcmp(argv[i], "--add") && nd < 4) { char *a = argv[++i], *c = strrchr(a, ':'); dev[nd] = 1; if (c && c[1] >= '0' && c[1] <= '9') { *c = 0; dev[nd] = atoi(c + 1); } dir[nd++] = a; } }
  dev[0] = every;
  Model m; model_init(&m, 'B', 60, 4);
  FILE *in[NF], *out = fopen(argv[2], "wb"); long size[NF], big = 0, total = 0; int n = 0, ev[NF], sk[NF];
  for (int d = 0; d < nd; d++) for (int p = 0; p < 60; p++) { char fn[1024]; snprintf(fn, sizeof fn, "%s/ply%02d.bin", dir[d], p); FILE *f = fopen(fn, "rb"); if (!f) continue;
    fseek(f, 0, SEEK_END); size[n] = ftell(f) / sizeof(Rec) / (dev[d] > 0 ? dev[d] : 1); fseek(f, 0, SEEK_SET); if (!size[n]) { fclose(f); continue; }
    if (size[n] > big) big = size[n]; ev[n] = dev[d] > 0 ? dev[d] : 1; sk[n] = d ? 0 : skip; in[n++] = f; }
  if (!n || !out) { fprintf(stderr, "cannot open\n"); return 1; }
  /* Each ply file is read from SEG places in turn (its 16ths), not from the start to the end: the end of every file holds
     games of another kind (the second data set), and read in order they all landed in the last part of out.x — the
     training error rose there on every pass (2026-12-02). */
  enum { CH = 8192, SEG = 16 }; int mev = 1; for (int k = 0; k < n; k++) if (ev[k] > mev) mev = ev[k];
  Rec *rb = malloc((size_t)CH * mev * sizeof(Rec)); uint8_t *ob = malloc((size_t)(CH + 1) * mev * 130); uint32_t f[70]; long cnt[NF] = {0};
  static long cur[NF][SEG], end[NF][SEG]; int alive = n; long round = 0;
  for (int k = 0; k < n; k++) for (int g = 0; g < SEG; g++) { const long raw = size[k] * ev[k]; cur[k][g] = raw * g / SEG; end[k][g] = raw * (g + 1) / SEG; }
  while (alive && (!maxn || total < maxn)) {
    alive = 0; const int g = (int)(round++ % SEG);
    for (int k = 0; k < n; k++) {                               // a chunk of each ply, in proportion to its size
      long want = (long)((double)CH * size[k] / big) * ev[k]; if (want < 1) want = 1;   /* (raw records: one in ev[k] is kept) */
      if (want > end[k][g] - cur[k][g]) want = end[k][g] - cur[k][g];
      for (int h = 0; h < SEG; h++) if (cur[k][h] < end[k][h]) { alive = 1; break; }
      if (want <= 0) continue;
      fseek(in[k], cur[k][g] * (long)sizeof(Rec), SEEK_SET);
      long got = fread(rb, sizeof(Rec), want, in[k]); if (got <= 0) { cur[k][g] = end[k][g]; continue; }
      cur[k][g] += got; long w = 0;
      for (long i = 0; i < got; i++) {
        if ((cnt[k]++ % ev[k]) != sk[k]) continue;
        const Rec *r = rb + i; uint8_t *o = ob + w * 130; rv_features(&m, r->P, r->O, f);
        for (int j = 0; j < 62; j++) { uint16_t v = (uint16_t)(f[j] - PT_OFF[m.set][j]); memcpy(o + 2 * j, &v, 2); }
        for (int j = 0; j < 4; j++) o[124 + j] = (uint8_t)(f[62 + j] - m.extOff - 64 * j);
        o[128] = (uint8_t)(rv_pc(r->P | r->O) - 4); o[129] = (uint8_t)r->t; w++;
      }
      fwrite(ob, 130, w, out); total += w;
    }
  }
  fclose(out); printf("%ld positions -> %s (%.1f GB)\n", total, argv[2], total * 130 / 1e9); return 0;
}

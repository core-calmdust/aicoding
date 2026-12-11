#define main usimatch_main
#include "usimatch.c"
#undef main
/* treecmp <net> <depth> <position index>: one fixed-depth search from scratch (KPPARAMS, OURTRACE) */
int main(int argc, char **argv) {
  init(); if (!loadKP(argv[1])) return 1; nue_enable(1);
  { const char *ps = getenv("KPPARAMS"); int k, v, q; while (ps && sscanf(ps, "%d=%d%n", &k, &v, &q) == 2) { set_param(k, v); ps += q; if (*ps == ',') ps++; } }
  int d = atoi(argv[2]), idx = atoi(argv[3]); FILE *f = fopen(getenv("OPENINGS") ? getenv("OPENINGS") : "openings.txt", "r"); char line[2048];
  for (int k = 0; k <= idx; k++) fgets(line, sizeof line, f);
  nh = 0; setStart(); char *p = line, tok[16]; int nn;
  while (sscanf(p, " %15s%n", tok, &nn) == 1) { p += nn; int m = fromUsi(tok); if (!m) break; play_move(m); }
  tt_clear(); reset_search(); int m = root_search(0, d, 0); char b[8]; toUsi(m, b);
  printf("nodes %d best %s score %d\n", res[2], b, (int)resScore);
  return 0;
}

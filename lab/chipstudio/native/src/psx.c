/* BIT8YTE — the PS1's SPU (psx.js), written for this project from the chip's documented behaviour (the hardware notes'
   formulas: the ADPCM's filters, the Gaussian interpolation, the ADSR, the noise, the pitch modulation, the reverb). */
#include "chips.h"
#define SPU_RATE 44100.0
enum { ATT, DEC, SUS, REL };
static const int32_t GAUSS[512] = {
  -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
  0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3,
  3, 4, 4, 5, 5, 6, 7, 7, 8, 9, 9, 10, 11, 12, 13, 14,
  15, 16, 17, 18, 19, 21, 22, 24, 25, 27, 28, 30, 32, 33, 35, 37,
  39, 41, 44, 46, 48, 51, 53, 56, 58, 61, 64, 67, 70, 73, 77, 80,
  84, 87, 91, 95, 99, 103, 107, 111, 116, 120, 125, 130, 135, 140, 145, 150,
  156, 161, 167, 173, 179, 186, 192, 199, 205, 212, 219, 227, 234, 242, 250, 257,
  266, 274, 283, 291, 300, 309, 319, 328, 338, 348, 358, 369, 379, 390, 401, 412,
  424, 436, 448, 460, 473, 485, 498, 512, 525, 539, 553, 567, 582, 597, 612, 627,
  643, 659, 675, 692, 708, 726, 743, 761, 779, 797, 816, 835, 854, 874, 894, 914,
  935, 956, 977, 999, 1020, 1043, 1066, 1089, 1112, 1136, 1160, 1184, 1209, 1234, 1260, 1286,
  1312, 1339, 1366, 1394, 1422, 1450, 1479, 1508, 1537, 1567, 1598, 1628, 1660, 1691, 1723, 1756,
  1789, 1822, 1856, 1890, 1925, 1960, 1995, 2031, 2067, 2104, 2141, 2179, 2217, 2256, 2295, 2334,
  2374, 2415, 2456, 2497, 2539, 2581, 2624, 2667, 2710, 2754, 2799, 2844, 2889, 2935, 2982, 3029,
  3076, 3124, 3173, 3222, 3272, 3322, 3372, 3423, 3474, 3526, 3579, 3632, 3685, 3739, 3793, 3848,
  3903, 3959, 4015, 4072, 4129, 4187, 4245, 4304, 4363, 4423, 4483, 4544, 4605, 4667, 4729, 4791,
  4871, 4935, 5000, 5065, 5131, 5197, 5264, 5332, 5399, 5468, 5536, 5606, 5676, 5746, 5817, 5888,
  5959, 6032, 6104, 6177, 6251, 6325, 6400, 6475, 6550, 6626, 6702, 6779, 6856, 6934, 7012, 7091,
  7170, 7249, 7329, 7409, 7490, 7571, 7653, 7735, 7817, 7900, 7983, 8067, 8151, 8235, 8320, 8404,
  8489, 8575, 8661, 8748, 8834, 8922, 9009, 9097, 9185, 9273, 9362, 9451, 9541, 9630, 9720, 9811,
  9901, 9991, 10082, 10174, 10265, 10356, 10449, 10540, 10633, 10725, 10818, 10910, 11003, 11096, 11189, 11283,
  11376, 11469, 11563, 11657, 11750, 11845, 11939, 12033, 12127, 12221, 12315, 12409, 12503, 12597, 12691, 12785,
  12879, 12973, 13066, 13160, 13253, 13347, 13440, 13533, 13626, 13719, 13811, 13904, 13996, 14088, 14179, 14271,
  14361, 14452, 14543, 14633, 14723, 14812, 14901, 14990, 15079, 15167, 15254, 15342, 15429, 15515, 15601, 15687,
  15692, 15785, 15877, 15970, 16061, 16153, 16244, 16336, 16426, 16517, 16607, 16697, 16786, 16875, 16964, 17052,
  17140, 17228, 17315, 17402, 17488, 17574, 17660, 17745, 17830, 17914, 17998, 18081, 18164, 18245, 18329, 18411,
  18492, 18572, 18649, 18729, 18807, 18885, 18963, 19039, 19116, 19191, 19266, 19341, 19415, 19488, 19560, 19632,
  19703, 19774, 19844, 19913, 19982, 20050, 20117, 20183, 20249, 20314, 20378, 20442, 20504, 20566, 20628, 20688,
  20748, 20807, 20865, 20922, 20979, 21034, 21089, 21143, 21196, 21249, 21300, 21351, 21401, 21450, 21498, 21545,
  21592, 21637, 21682, 21726, 21769, 21810, 21851, 21892, 21931, 21969, 22006, 22043, 22078, 22113, 22146, 22179,
  22211, 22241, 22271, 22299, 22327, 22354, 22379, 22404, 22427, 22450, 22471, 22492, 22511, 22530, 22547, 22563,
  22578, 22593, 22606, 22618, 22629, 22639, 22648, 22655, 22662, 22667, 22672, 22675, 22677, 22678, 22679, 22679,
};
static const int32_t RFIR[39] = { -1, 0, 2, 0, -10, 0, 35, 0, -103, 0, 266, 0, -616, 0, 1332, 0, -2960, 0, 10246, 16384, 10246, 0, -2960, 0, 1332, 0, -616, 0, 266, 0, -103, 0, 35, 0, -10, 0, 2, 0, -1 };
static const int POS[5] = { 0, 60, 115, 98, 122 }, NEG[5] = { 0, 0, -52, -55, -60 };
static inline int c16(int v) { return v > 32767 ? 32767 : v < -32768 ? -32768 : v; }
static inline int sx16(int v) { return (int16_t)(uint16_t)(uint32_t)v; }
static inline int mul(int a, int b) { return (int)(((int64_t)a * b) >> 15); }   /* (JS: Math.floor(a * b / 32768)) */
static inline int byteAt(const Pcm *B, int i) { return i >= 0 && i < B->len ? B->d.u8[i] : 0; }
static int vagStep(int n, int sh, int f, int p1, int p2) { return c16(((n * 4096) >> sh) + ((p1 * POS[f] + p2 * NEG[f] + 32) >> 6)); }
static void vagBlock(const Pcm *B, int at, int16_t *out, int *P1, int *P2) {
  int hd = byteAt(B, at), sh = hd & 15, f = (hd >> 4) & 7, p1 = *P1, p2 = *P2; if (sh > 12) sh = 9; if (f > 4) f = 4;
  for (int i = 0; i < 28; i++) {
    int by = byteAt(B, at + 2 + (i >> 1)), nb = i & 1 ? by >> 4 : by & 15, n = nb & 8 ? nb - 16 : nb;
    int s = vagStep(n, sh, f, p1, p2); out[i] = (int16_t)s; p2 = p1; p1 = s;
  }
  *P1 = p1; *P2 = p2;
}
static int envStep(PVoice *V, int exp, int dec, int sh, int st, int never) {
  if (never) return V->env;
  int step = 7 - st; if (dec) step = ~step;
  step = step * (1 << (11 - sh > 0 ? 11 - sh : 0));
  int inc = 0x8000 >> (sh - 11 > 0 ? sh - 11 : 0);
  if (exp && !dec && V->env > 0x6000) { if (sh < 10) step >>= 2; else if (sh >= 11) inc >>= 2; else { step >>= 1; inc >>= 1; } }
  else if (exp && dec) step = (step * V->env) >> 15;
  if (inc < 1) inc = 1;
  V->cnt += inc; if (!(V->cnt & 0x8000)) return V->env;
  V->cnt = 0;
  int e = V->env + step;
  if (!dec) e = e > 0x7FFF ? 0x7FFF : e; else if (e < 0) e = 0;
  return e;
}
static void v_reset(PVoice *V) { pcm_unref(V->B); memset(V, 0, sizeof *V); V->ph = REL; V->bp = 28; V->stop = 1; }
static void setEsa(Spu *c, int a) {
  a &= 0xFFFF; if (a == c->esa && c->rb) return; c->esa = a;
  int n = (0x80000 - a * 8) >> 1; if (n < 2) n = 2;
  b8_free(c->rb); c->rb = (int16_t *)b8_alloc(sizeof(int16_t) * n); memset(c->rb, 0, sizeof(int16_t) * n); c->rbN = n; c->ra = 0;
}
static void spu_reset(Spu *c) {
  for (int k = 0; k < 24; k++) v_reset(&c->v[k]);
  c->mvl = c->mvr = c->evl = c->evr = c->pmon = c->non = c->eon = c->attr = 0;
  c->nlv = 0; c->ntm = 0; memset(c->rv, 0, sizeof c->rv); c->esa = 0x10000; setEsa(c, 0xFFFE);
  memset(c->dnL, 0, sizeof c->dnL); memset(c->dnR, 0, sizeof c->dnR); memset(c->upL, 0, sizeof c->upL); memset(c->upR, 0, sizeof c->upR); c->hp = 0; c->odd = 0;
}
void spu_init(Spu *c, Blip *L, Blip *R, double clock) {
  memset(c, 0, sizeof *c); c->L = L; c->R = R; c->step = clock / SPU_RATE; c->g = 1; c->K = 0.34; spu_reset(c);
}
void spu_free(Spu *c) { for (int k = 0; k < 24; k++) { pcm_unref(c->v[k].B); c->v[k].B = 0; } plist_clear(&c->smp); b8_free(c->smp.e); c->smp.e = 0; c->smp.cap = 0; b8_free(c->rb); c->rb = 0; }
static int nextSmp(PVoice *V) {
  if (V->stop) return 0;
  if (V->bp >= 28) {
    Pcm *B = V->B; int blocks = (int)B->a;
    if (!V->first) {
      int fl = byteAt(B, V->blk * 16 + 1);
      if (fl & 1) { if (fl & 2) V->blk = V->lpB; else { V->stop = 1; V->ph = REL; V->env = 0; return 0; } } else V->blk++;
      if (V->blk >= blocks) { V->stop = 1; V->ph = REL; V->env = 0; return 0; }
    }
    V->first = 0;
    if (byteAt(B, V->blk * 16 + 1) & 4) V->lpB = V->blk;
    vagBlock(B, V->blk * 16, V->buf, &V->p1, &V->p2); V->bp = 0;
  }
  return V->buf[V->bp++];
}
static void keyOn(Spu *c, int k) {
  PVoice *V = &c->v[k]; Pcm *B = plist_get(&c->smp, V->srcn);
  pcm_ref(B); pcm_unref(V->B); V->B = B; V->blk = 0; V->lpB = 0; V->bp = 28; V->p1 = V->p2 = 0; V->h0 = V->h1 = V->h2 = 0; V->ctr = 0;
  V->env = 0; V->ph = ATT; V->cnt = 0; V->stop = !B; V->first = 1; V->h3 = nextSmp(V);
}
static void envTick(PVoice *V) {
  int a1 = V->a1, a2 = V->a2;
  if (V->ph == ATT) {
    int r = (a1 >> 8) & 0x7F; V->env = envStep(V, a1 >> 15 & 1, 0, r >> 2, r & 3, r == 0x7F);
    if (V->env >= 0x7FFF) { V->ph = DEC; V->cnt = 0; }
  } else if (V->ph == DEC) {
    V->env = envStep(V, 1, 1, (a1 >> 4) & 15, 0, 0);
    if (V->env <= ((a1 & 15) + 1) * 0x800) { V->ph = SUS; V->cnt = 0; }
  } else if (V->ph == SUS) {
    int r = (a2 >> 6) & 0x7F; V->env = envStep(V, a2 >> 15 & 1, !!(a2 & 0x4000), r >> 2, r & 3, r == 0x7F);
  } else {
    int sh = a2 & 31; V->env = envStep(V, a2 >> 5 & 1, 1, sh, 0, sh == 31);
  }
}
/* the 39-tap filter over a ring whose newest is at h (a half-band filter: the odd taps but the centre are 0, left out) */
static int fir(const int32_t *x, int h) { int64_t s = 0; for (int i = 0; i < 39; i += 2) { int j = h - i; if (j < 0) j += 39; s += (int64_t)RFIR[i] * x[j]; } int j = h - 19; if (j < 0) j += 39; s += (int64_t)16384 * x[j]; return (int)(s >> 15); }
/* a place in the work area: (ra + o) mod n, the remainder only when one wrap does not do */
static inline int at(const Spu *c, int o) { int n = c->rbN, j = c->ra + o; if (j >= n) { j -= n; if (j >= n) j %= n; } else if (j < 0) { j += n; if (j < 0) { j %= n; if (j < 0) j += n; } } return j; }
static int rd(Spu *c, int o) { return c->rb[at(c, o)]; }
static void put(Spu *c, int o, int x, int wr) { if (!wr) return; c->rb[at(c, o)] = (int16_t)c16(x); }
static void reverb(Spu *c, int inL, int inR, int *oL, int *oR) {
  const int *v = c->rv; int wr = (c->attr & 0x80) != 0;
  int dAPF1 = v[0] * 4, dAPF2 = v[1] * 4, vIIR = sx16(v[2]), vC1 = sx16(v[3]), vC2 = sx16(v[4]), vC3 = sx16(v[5]), vC4 = sx16(v[6]), vWALL = sx16(v[7]), vAPF1 = sx16(v[8]), vAPF2 = sx16(v[9]);
  int vLIN = sx16(v[30]), vRIN = sx16(v[31]);
#define m(i) (v[i] * 4)
  int Lin = mul(inL, vLIN), Rin = mul(inR, vRIN);
  put(c, m(10), mul(Lin + mul(rd(c, m(16)), vWALL) - rd(c, m(10) - 1), vIIR) + rd(c, m(10) - 1), wr);
  put(c, m(11), mul(Rin + mul(rd(c, m(17)), vWALL) - rd(c, m(11) - 1), vIIR) + rd(c, m(11) - 1), wr);
  put(c, m(18), mul(Lin + mul(rd(c, m(25)), vWALL) - rd(c, m(18) - 1), vIIR) + rd(c, m(18) - 1), wr);
  put(c, m(19), mul(Rin + mul(rd(c, m(24)), vWALL) - rd(c, m(19) - 1), vIIR) + rd(c, m(19) - 1), wr);
  int Lo = mul(vC1, rd(c, m(12))) + mul(vC2, rd(c, m(14))) + mul(vC3, rd(c, m(20))) + mul(vC4, rd(c, m(22)));
  int Ro = mul(vC1, rd(c, m(13))) + mul(vC2, rd(c, m(15))) + mul(vC3, rd(c, m(21))) + mul(vC4, rd(c, m(23)));
  int x = rd(c, m(26) - dAPF1); Lo = c16(Lo - mul(vAPF1, x)); put(c, m(26), Lo, wr); Lo = mul(Lo, vAPF1) + x;
  x = rd(c, m(27) - dAPF1); Ro = c16(Ro - mul(vAPF1, x)); put(c, m(27), Ro, wr); Ro = mul(Ro, vAPF1) + x;
  x = rd(c, m(28) - dAPF2); Lo = c16(Lo - mul(vAPF2, x)); put(c, m(28), Lo, wr); Lo = mul(Lo, vAPF2) + x;
  x = rd(c, m(29) - dAPF2); Ro = c16(Ro - mul(vAPF2, x)); put(c, m(29), Ro, wr); Ro = mul(Ro, vAPF2) + x;
#undef m
  c->ra = c->ra + 1 >= c->rbN ? 0 : c->ra + 1;
  *oL = mul(c16(Lo), c->evl); *oR = mul(c16(Ro), c->evr);
}
static void tick(Spu *c) {
  int A = c->attr;
  { int nsh = (A >> 10) & 15, nst = ((A >> 8) & 3) + 4; c->ntm -= nst; int lv = c->nlv, par = ((lv >> 15) ^ (lv >> 12) ^ (lv >> 11) ^ (lv >> 10) ^ 1) & 1;
    if (c->ntm < 0) { c->nlv = ((lv << 1) | par) & 0xFFFF; c->ntm += 0x20000 >> nsh; if (c->ntm < 0) c->ntm += 0x20000 >> nsh; } }
  int mL = 0, mR = 0, eL = 0, eR = 0, prev = 0;
  for (int k = 0; k < 24; k++) {
    PVoice *V = &c->v[k];
    if (V->ph == REL && V->env == 0) { V->out = 0; prev = 0; continue; }
    int s;
    if (c->non >> k & 1) s = sx16(c->nlv);
    else {
      int i = (V->ctr >> 4) & 0xFF;
      s = ((GAUSS[0xFF - i] * V->h0) >> 15) + ((GAUSS[0x1FF - i] * V->h1) >> 15) + ((GAUSS[0x100 + i] * V->h2) >> 15) + ((GAUSS[i] * V->h3) >> 15);
    }
    envTick(V);
    int o = (s * V->env) >> 15; V->out = o;
    int st = V->pitch;
    if (k && (c->pmon >> k & 1)) st = mul(sx16(st), prev + 0x8000) & 0xFFFF;
    if (st > 0x3FFF) st = 0x4000;
    V->ctr += st; while (V->ctr >= 0x1000) { V->ctr -= 0x1000; V->h0 = V->h1; V->h1 = V->h2; V->h2 = V->h3; V->h3 = nextSmp(V); }
    prev = o;
    if (c->mute >> k & 1) continue;
    int l = (o * (V->vl * 2)) >> 15, r = (o * (V->vr * 2)) >> 15;
    mL += l; mR += r; if (c->eon >> k & 1) { eL += l; eR += r; }
  }
  mL = c16(mL); mR = c16(mR); eL = c16(eL); eR = c16(eR);
  int h = c->hp; c->dnL[h] = eL; c->dnR[h] = eR;
  int uL = 0, uR = 0;
  if (c->odd) reverb(c, fir(c->dnL, h), fir(c->dnR, h), &uL, &uR);
  /* (the return holds a sample every other step, zeros between: after a step the reverb ran, the even taps meet the
     samples; else only the centre tap, the odd taps' other coefficients being 0) */
  c->upL[h] = uL; c->upR[h] = uR;
  int rL, rR;
  if (c->odd) { rL = c16(fir(c->upL, h) * 2); rR = c16(fir(c->upR, h) * 2); }
  else { int j = h - 19; if (j < 0) j += 39; rL = c16((int)(((int64_t)16384 * c->upL[j]) >> 15) * 2); rR = c16((int)(((int64_t)16384 * c->upR[j]) >> 15) * 2); }
  c->odd ^= 1;
  c->hp = h == 38 ? 0 : h + 1;
  c->o16L = c16(((mL * (c->mvl * 2)) >> 15) + rL); c->o16R = c16(((mR * (c->mvr * 2)) >> 15) + rR);
}
static void spu_run(Spu *c, double tEnd) {
  double st = c->step, K = c->K * c->g / 32768;
  while (c->next < tEnd) {
    tick(c); double a = c->o16L * K, b = c->o16R * K;
    if (c->R) { if (a != c->oL) { blip_add(c->L, c->next, a - c->oL); c->oL = a; } if (b != c->oR) { blip_add(c->R, c->next, b - c->oR); c->oR = b; } }
    else { double mm = (a + b) / 2; if (mm != c->oL) { blip_add(c->L, c->next, mm - c->oL); c->oL = mm; } }
    c->next += st;
  }
}
void spu_write(Spu *c, int a, int v, double t) {
  spu_run(c, t);
  int k = (a >> 12) & 0xF, r = a & 0xFFF;
  if (k == 0) {
    int x = r >> 4, q = r & 15; if (x >= 24) return; PVoice *V = &c->v[x];
    if (q == 0) V->vl = v; else if (q == 1) V->vr = v; else if (q == 2) V->pitch = v & 0xFFFF; else if (q == 3) V->srcn = v;
    else if (q == 4) V->a1 = v & 0xFFFF; else if (q == 5) V->a2 = v & 0xFFFF;
  } else if (k == 1) {
    if (r == 0) c->mvl = v; else if (r == 1) c->mvr = v; else if (r == 2) c->evl = sx16(v); else if (r == 3) c->evr = sx16(v);
    else if (r == 4 || r == 5) { int b = r == 4 ? 0 : 16; for (int i = 0; i < 16 && b + i < 24; i++) if (v >> i & 1) keyOn(c, b + i); }
    else if (r == 6 || r == 7) { int b = r == 6 ? 0 : 16; for (int i = 0; i < 16 && b + i < 24; i++) if (v >> i & 1) { c->v[b + i].ph = REL; c->v[b + i].cnt = 0; } }
    else if (r == 8) c->pmon = (c->pmon & 0xFF0000) | (v & 0xFFFE); else if (r == 9) c->pmon = (c->pmon & 0xFFFF) | ((v & 0xFF) << 16);
    else if (r == 10) c->non = (c->non & 0xFF0000) | (v & 0xFFFF); else if (r == 11) c->non = (c->non & 0xFFFF) | ((v & 0xFF) << 16);
    else if (r == 12) c->eon = (c->eon & 0xFF0000) | (v & 0xFFFF); else if (r == 13) c->eon = (c->eon & 0xFFFF) | ((v & 0xFF) << 16);
    else if (r == 14) c->attr = v & 0xFFFF;
  } else if (k == 2) { if (r < 32) c->rv[r] = v & 0xFFFF; else if (r == 32) setEsa(c, v); }
}
void spu_end(Spu *c, double len) { spu_run(c, len); c->next -= len; }

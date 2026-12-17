/* BIT8YTE — the SFC's S-DSP (spc.js), written for this project from the chip's documented behaviour. */
#include "chips.h"
#define SDSP_RATE 32000.0
enum { ATT, DEC, SUS, REL };
static const int RATE[32] = { 0, 2048, 1536, 1280, 1024, 768, 640, 512, 384, 320, 256, 192, 160, 128, 96, 80, 64, 48, 40, 32, 24, 20, 16, 12, 10, 8, 6, 5, 4, 3, 2, 1 };
static int32_t GAUSS[512]; static int gaussOk;
static double bell(double d) { return m_exp(-1.1424 * d * d - 0.1073 * d * d * d * d); }
static void initGauss(void) {
  if (gaussOk) return; gaussOk = 1;
  static const int A[17][2] = { { 15, 0 }, { 16, 1 }, { 32, 2 }, { 48, 6 }, { 64, 11 }, { 80, 18 }, { 96, 28 }, { 112, 41 }, { 128, 58 }, { 144, 78 }, { 160, 104 }, { 176, 134 }, { 192, 171 }, { 208, 212 }, { 224, 260 }, { 240, 314 }, { 255, 370 } };
  for (int i = 0; i < 256; i++) {
    if (i < 16) { GAUSS[i] = 0; continue; }
    int k = 1; while (A[k][0] < i) k++;
    int a = A[k - 1][0], va = A[k - 1][1], b = A[k][0], vb = A[k][1]; double t = (double)(i - a) / (b - a);
    GAUSS[i] = va > 0 ? (int32_t)js_round(m_exp(m_log(va) * (1 - t) + m_log(vb) * t)) : vb;
  }
  for (int f = 0; f < 256; f++) {
    double want = 2048 - GAUSS[f] - GAUSS[255 - f], p = bell((255 - f) / 256.0), q = bell(f / 256.0), sc = want / (p + q);
    GAUSS[256 + f] = (int32_t)js_round(p * sc); GAUSS[511 - f] = (int32_t)(want - js_round(p * sc));
  }
}
static inline int c16(int v) { return v > 32767 ? 32767 : v < -32768 ? -32768 : v; }
static inline int w16(int v) { return (int16_t)(uint16_t)(uint32_t)v; }
static int brrStep(int n, int sh, int flt, int p1, int p2) {
  int s = sh <= 12 ? (n * (1 << sh)) >> 1 : (n < 0 ? -2048 : 0);
  int a = p1 >> 1, b = p2 >> 1;
  if (flt == 1) s += a + ((-a) >> 4);
  else if (flt == 2) s += 2 * a + ((-3 * a) >> 5) - b + (b >> 4);
  else if (flt == 3) s += 2 * a + ((-13 * a) >> 6) - b + ((3 * b) >> 4);
  s = c16(s);
  return w16(s * 2);
}
static inline int byteAt(const Pcm *B, int i) { return i >= 0 && i < B->len ? B->d.u8[i] : 0; }   /* (past the end: JS's undefined, 0 in the bit operations) */
static void brrBlock(const Pcm *B, int at, int16_t *out, int *P1, int *P2) {
  int hd = byteAt(B, at), sh = hd >> 4, flt = (hd >> 2) & 3, p1 = *P1, p2 = *P2;
  for (int i = 0; i < 16; i++) {
    int by = byteAt(B, at + 1 + (i >> 1)), nb = i & 1 ? by & 15 : by >> 4, n = nb & 8 ? nb - 16 : nb;
    int s = brrStep(n, sh, flt, p1, p2); out[i] = (int16_t)s; p2 = p1; p1 = s;
  }
  *P1 = p1; *P2 = p2;
}
static void v_reset(DVoice *V) { pcm_unref(V->B); memset(V, 0, sizeof *V); V->mode = REL; V->bp = 16; V->stop = 1; }
static void setEdl(Sdsp *c, int n) {
  c->edl = n; int len = n * 512 > 1 ? n * 512 : 1;
  if (!c->eb || c->ebLen != len * 2) { b8_free(c->eb); c->eb = (int16_t *)b8_alloc(sizeof(int16_t) * len * 2); c->ebLen = len * 2; c->ep = 0; }
}
static void sdsp_reset(Sdsp *c) {
  memset(c->r, 0, sizeof c->r); for (int k = 0; k < 8; k++) { v_reset(&c->v[k]); v_reset(&c->gv[k]); }
  c->r[0x6C] = 0xE0; c->mvl = c->mvr = c->evl = c->evr = c->efb = 0; memset(c->fir, 0, sizeof c->fir);
  c->eon = c->non = c->pmon = c->koff = 0; c->flg = 0xE0; c->noise = 0x4000; c->ncnt = 0;
  c->edlW = 0; setEdl(c, 0); memset(c->fhL, 0, sizeof c->fhL); memset(c->fhR, 0, sizeof c->fhR); c->fp = 0;
}
void sdsp_init(Sdsp *c, Blip *L, Blip *R, double clock) {
  memset(c, 0, sizeof *c); c->L = L; c->R = R; c->step = clock / SDSP_RATE; c->g = 1; c->K = 0.34; initGauss(); sdsp_reset(c);
}
void sdsp_free(Sdsp *c) { for (int k = 0; k < 8; k++) { pcm_unref(c->v[k].B); c->v[k].B = 0; pcm_unref(c->gv[k].B); c->gv[k].B = 0; } plist_clear(&c->smp); b8_free(c->smp.e); c->smp.e = 0; c->smp.cap = 0; b8_free(c->eb); c->eb = 0; }
static int sv(int v) { return v > 127 ? v - 256 : v; }
/* the declick (c->dc): the sound a key on cuts goes on as a ghost fading over 2 ms; the volume glides (spc.js keyOn) */
static void keyOn(Sdsp *c, int k) {
  DVoice *V = &c->v[k]; Pcm *B = plist_get(&c->smp, V->srcn);
  if (c->dc && V->env > 0 && V->B && !V->stop && V->delay == 0) {
    DVoice *G = &c->gv[k]; Pcm *old = G->B; *G = *V; pcm_ref(G->B); pcm_unref(old); G->fd = (V->env >> 6) + 1;
  }
  V->cl = V->vl * 256; V->cr = V->vr * 256;
  pcm_ref(B); pcm_unref(V->B); V->B = B; V->blk = 0; V->bp = 16; V->p1 = V->p2 = 0; V->h0 = V->h1 = V->h2 = V->h3 = 0; V->frac = 0;
  V->env = 0; V->mode = ATT; V->cnt = 0; V->delay = 5; V->stop = !B; V->first = 1;
  c->koff &= ~(1 << k);
}
static int nextSmp(DVoice *V) {
  if (V->stop) return 0;
  if (V->bp >= 16) {
    Pcm *B = V->B;
    if (!V->first) { int hd = byteAt(B, V->blk * 9); if (hd & 1) { if ((hd & 2) && (int)B->a >= 0) V->blk = (int)B->a; else { V->stop = 1; V->mode = REL; V->env = 0; return 0; } } else V->blk++; }
    V->first = 0;
    brrBlock(B, V->blk * 9, V->buf, &V->p1, &V->p2); V->bp = 0;
  }
  return V->buf[V->bp++];
}
static void envStep(DVoice *V) {
  if (V->mode == REL) { V->env -= 8; if (V->env < 0) V->env = 0; return; }
  int rate, d;
  if (V->a1 & 0x80) {
    if (V->mode == ATT) { rate = (V->a1 & 15) * 2 + 1; d = rate == 31 ? 1024 : 32; }
    else if (V->mode == DEC) { rate = ((V->a1 >> 4) & 7) * 2 + 16; d = -(((V->env - 1) >> 8) + 1); }
    else { rate = V->a2 & 31; d = -(((V->env - 1) >> 8) + 1); }
  } else {
    int g = V->gain;
    if (!(g & 0x80)) { V->env = (g & 0x7F) << 4; return; }
    rate = g & 31; int m = (g >> 5) & 3;
    d = m == 0 ? -32 : m == 1 ? -(((V->env - 1) >> 8) + 1) : m == 2 ? 32 : V->env < 0x600 ? 32 : 8;
  }
  if (!rate || ++V->cnt < RATE[rate]) return;
  V->cnt = 0; int e = V->env + d;
  if (V->a1 & 0x80) {
    if (V->mode == ATT && e >= 0x7E0) { e = e < 0x7FF ? e : 0x7FF; V->mode = DEC; }
    else if (V->mode == DEC && (e >> 8) <= ((V->a2 >> 5) & 7)) V->mode = SUS;
  }
  V->env = e < 0 ? 0 : e > 0x7FF ? 0x7FF : e;
}
static int interp(const DVoice *V) {
  int f = (V->frac >> 4) & 0xFF;
  int s = w16((GAUSS[255 - f] * V->h0 >> 11) + (GAUSS[511 - f] * V->h1 >> 11) + (GAUSS[256 + f] * V->h2 >> 11));
  return c16(s + (GAUSS[f] * V->h3 >> 11)) & ~1;
}
static inline int glide(int cur, int tg) { int d = tg - cur; if (!d) return cur; return d > 0 ? cur + ((d >> 5) > 1 ? d >> 5 : 1) : cur - (((-d) >> 5) > 1 ? (-d) >> 5 : 1); }
static void tick(Sdsp *c) {
  int F = c->flg, nr = F & 31;
  if (nr && ++c->ncnt >= RATE[nr]) { c->ncnt = 0; int n = c->noise; c->noise = (n >> 1) | (((n ^ (n >> 1)) & 1) << 14); }
  int mL = 0, mR = 0, eL = 0, eR = 0, prev = 0;
  for (int k = 0; k < 8; k++) {
    DVoice *V = &c->v[k], *G = &c->gv[k];
    if (G->env > 0) {
      int s = (c->non >> k & 1) ? w16(c->noise * 2) : interp(G), o = ((s * G->env) >> 11) & ~1;
      G->frac += G->pitch; while (G->frac >= 0x1000) { G->frac -= 0x1000; G->h0 = G->h1; G->h1 = G->h2; G->h2 = G->h3; G->h3 = nextSmp(G); }
      G->env -= G->fd; if (G->env <= 0) { G->env = 0; pcm_unref(G->B); G->B = 0; }
      if (!(c->mute >> k & 1)) {
        int l = (o * G->cl) >> 15, r = (o * G->cr) >> 15; mL = c16(mL + l); mR = c16(mR + r);
        if (c->eon >> k & 1) { eL = c16(eL + l); eR = c16(eR + r); }
      }
    }
    if (V->delay > 0) { V->delay--; V->out = 0; prev = 0; continue; }
    if (!V->B && V->env == 0) { V->out = 0; prev = 0; continue; }
    int p = V->pitch;
    if (c->pmon >> k & 1) { p += ((prev >> 5) * p) >> 10; p = p < 0 ? 0 : p > 0x7FFF ? 0x7FFF : p; }
    int s = (c->non >> k & 1) ? w16(c->noise * 2) : interp(V);
    envStep(V);
    int o = ((s * V->env) >> 11) & ~1; V->out = o; prev = o;
    V->frac += p; while (V->frac >= 0x1000) { V->frac -= 0x1000; V->h0 = V->h1; V->h1 = V->h2; V->h2 = V->h3; V->h3 = nextSmp(V); }
    if (V->stop && V->env == 0 && V->mode == REL) { pcm_unref(V->B); V->B = 0; }
    if (c->mute >> k & 1) continue;
    int l, r;
    if (c->dc) { V->cl = glide(V->cl, V->vl * 256); V->cr = glide(V->cr, V->vr * 256); l = (o * V->cl) >> 15; r = (o * V->cr) >> 15; }
    else { V->cl = V->vl * 256; V->cr = V->vr * 256; l = (o * V->vl) >> 7; r = (o * V->vr) >> 7; }
    mL = c16(mL + l); mR = c16(mR + r);
    if (c->eon >> k & 1) { eL = c16(eL + l); eR = c16(eR + r); }
  }
  int16_t *eb = c->eb; int n = c->ebLen >> 1, at = c->ep * 2;
  int fp = c->fp = (c->fp + 1) & 7; c->fhL[fp] = eb[at] >> 1; c->fhR[fp] = eb[at + 1] >> 1;
  int fL = 0, fR = 0; for (int i = 0; i < 7; i++) { int j = (fp + 1 + i) & 7; fL += c->fir[i] * c->fhL[j] >> 6; fR += c->fir[i] * c->fhR[j] >> 6; }
  if (c->dc) { fL = c16(fL); fR = c16(fR); } else { fL = w16(fL); fR = w16(fR); }   /* (the declick: clipped, not wrapped) */
  fL = c16(fL + (c->fir[7] * c->fhL[fp] >> 6)) & ~1; fR = c16(fR + (c->fir[7] * c->fhR[fp] >> 6)) & ~1;
  if (!(F & 0x20)) { eb[at] = (int16_t)(c16(eL + ((fL * c->efb) >> 7)) & ~1); eb[at + 1] = (int16_t)(c16(eR + ((fR * c->efb) >> 7)) & ~1); }
  if (++c->ep >= n) { c->ep = 0; if (c->edlW != c->edl) setEdl(c, c->edlW); }
  if (F & 0x40) { c->o16L = c->o16R = 0; return; }
  c->o16L = c16(((mL * c->mvl) >> 7) + ((fL * c->evl) >> 7)); c->o16R = c16(((mR * c->mvr) >> 7) + ((fR * c->evr) >> 7));
}
static void sdsp_run(Sdsp *c, double tEnd) {
  double st = c->step, K = c->K * c->g / 32768;
  while (c->next < tEnd) {
    tick(c); double a = c->o16L * K, b = c->o16R * K;
    if (c->R) { if (a != c->oL) { blip_add(c->L, c->next, a - c->oL); c->oL = a; } if (b != c->oR) { blip_add(c->R, c->next, b - c->oR); c->oR = b; } }
    else { double m = (a + b) / 2; if (m != c->oL) { blip_add(c->L, c->next, m - c->oL); c->oL = m; } }
    c->next += st;
  }
}
void sdsp_write(Sdsp *c, int r, int v, double t) {
  sdsp_run(c, t);
  r &= 127; v &= 255; c->r[r] = (uint8_t)v;
  int lo = r & 15, x = r >> 4; DVoice *V = &c->v[x];
  if (lo == 0) V->vl = sv(v); else if (lo == 1) V->vr = sv(v);
  else if (lo == 2) V->pitch = (V->pitch & 0x3F00) | v; else if (lo == 3) V->pitch = (V->pitch & 0xFF) | ((v & 0x3F) << 8);
  else if (lo == 4) V->srcn = v; else if (lo == 5) V->a1 = v; else if (lo == 6) V->a2 = v; else if (lo == 7) V->gain = v;
  else if (lo == 0xF) c->fir[x] = sv(v);
  else if (r == 0x0C) c->mvl = sv(v); else if (r == 0x1C) c->mvr = sv(v);
  else if (r == 0x2C) c->evl = sv(v); else if (r == 0x3C) c->evr = sv(v);
  else if (r == 0x4C) { for (int k = 0; k < 8; k++) if (v >> k & 1) keyOn(c, k); }
  else if (r == 0x5C) { c->koff = v; for (int k = 0; k < 8; k++) if (v >> k & 1) c->v[k].mode = REL; }
  else if (r == 0x6C) { c->flg = v; if (v & 0x80) { for (int k = 0; k < 8; k++) { c->v[k].mode = REL; c->v[k].env = 0; c->gv[k].env = 0; pcm_unref(c->gv[k].B); c->gv[k].B = 0; } } }
  else if (r == 0x0D) c->efb = sv(v); else if (r == 0x2D) c->pmon = v & 0xFE; else if (r == 0x3D) c->non = v; else if (r == 0x4D) c->eon = v;
  else if (r == 0x7D) c->edlW = v & 15;
}
void sdsp_end(Sdsp *c, double len) { sdsp_run(c, len); c->next -= len; }

/* BIT8YTE — the chips and the output stage put together (render.js's Renderer, less its sequencer, which stays in the
   script and hands the register writes over: core_write, then core_render for the block). */
#include "chips.h"

typedef struct Core {
  double sr; int block;
  Blip blip, blipF; Apu apu; Vrc6 vrc6; Opll vrc7; Fds fds; Mmc5 mmc5; N163 n163; S5b s5b;
  uint8_t dmem[0x4000]; int chips;
  double fdsA, fdsLp;
  int hw, stereo; Mach *mach; Blip blipL, blipR; int hasLR; double mF;
  double gain, hwG, master; int raw;
  double h1, h2, lpA, fl[2][5]; int setl, sk;   /* setl, sk: the settling (core_settle) */
  float *tmp, *tmpR, *tmpF, *outL, *outR; double pk[2];
} Core;

B8_EXPORT(core_new) Core *core_new(double sr, int block) {
  Core *c = (Core *)b8_alloc(sizeof(Core));
  c->sr = sr; c->block = block ? block : 1024;
  blip_init(&c->blip, CPU_CLOCK, sr, c->block);
  memset(c->dmem, 0x55, sizeof c->dmem);
  apu_init(&c->apu, &c->blip, c->dmem); vrc6_init(&c->vrc6, &c->blip);
  Bus b = { &c->blip, 0 }; opll_init(&c->vrc7, b, 1);
  blip_init(&c->blipF, CPU_CLOCK, sr, c->block); fds_init(&c->fds, &c->blipF);
  c->fdsA = 1 - m_exp(-2 * PI * 2000 / sr); c->fdsLp = 0;
  mmc5_init(&c->mmc5, &c->blip); n163_init(&c->n163, &c->blip); s5b_init(&c->s5b, &c->blip);
  c->chips = C_VRC6; c->hw = HW_FC; c->gain = 1.35; c->hwG = 1.12; c->master = 1;
  int B = c->block;
  c->tmp = (float *)b8_alloc(4 * B); c->tmpR = (float *)b8_alloc(4 * B); c->tmpF = (float *)b8_alloc(4 * B);
  c->outL = (float *)b8_alloc(4 * B); c->outR = (float *)b8_alloc(4 * B);
  return c;
}
B8_EXPORT(core_free) void core_free(Core *c) {
  blip_done(&c->blip); blip_done(&c->blipF);
  if (c->mach) mach_free(c->mach);
  if (c->hasLR) { blip_done(&c->blipL); blip_done(&c->blipR); }
  b8_free(c->tmp); b8_free(c->tmpR); b8_free(c->tmpF); b8_free(c->outL); b8_free(c->outR); b8_free(c);
}
B8_EXPORT(core_outL) float *core_outL(Core *c) { return c->outL; }
B8_EXPORT(core_outR) float *core_outR(Core *c) { return c->outR; }
B8_EXPORT(core_peak) double core_peak(Core *c, int side) { return c->pk[side & 1]; }
B8_EXPORT(core_dmem) uint8_t *core_dmem(Core *c) { return c->dmem; }
/* the hardware (Renderer.setProject when it changes): a machine at its clock with its two Blips, or the Famicom */
B8_EXPORT(core_set_hw) void core_set_hw(Core *c, int hw, int stereo, double hwG) {
  c->hw = hw; c->stereo = stereo; c->hwG = hwG;
  if (hw != HW_FC) {
    if (c->mach) mach_free(c->mach);
    if (c->hasLR) { blip_done(&c->blipL); blip_done(&c->blipR); }
    double clk = mach_clock(hw); c->mF = clk / CPU_CLOCK;
    blip_init(&c->blipL, clk, c->sr, c->block); blip_init(&c->blipR, clk, c->sr, c->block); c->hasLR = 1;
    c->mach = mach_new(hw, &c->blipL, &c->blipR);
  } else if (c->mach) { mach_free(c->mach); c->mach = 0; }
}
/* the output stage's coefficients (reset: its filters' state too, as render.js setStage makes them new) */
B8_EXPORT(core_stage) void core_stage(Core *c, double h1, double h2, double lpA, int reset) { c->h1 = h1; c->h2 = h2; c->lpA = lpA; if (reset) memset(c->fl, 0, sizeof c->fl); }
/* a machine just made: for its first n samples the output stage only follows its input, putting out nothing, and
   starts from the level it came to (render.js settle; n 0 ends it) */
B8_EXPORT(core_settle) void core_settle(Core *c, int n) { c->setl = n; }
B8_EXPORT(core_master) void core_master(Core *c, double master, int raw) { c->master = master; c->raw = raw; }
B8_EXPORT(core_chips) void core_chips(Core *c, int flags, int paulaSep) {
  int was = c->chips; c->chips = flags;
  if (c->mach) mach_set_chips(c->mach, flags, paulaSep);
  if ((flags & C_VRC7) && !(was & C_VRC7)) { opll_reset(&c->vrc7); c->vrc7.next = 0; }
  if ((flags & C_FDS) && !(was & C_FDS)) { fds_reset(&c->fds); c->fds.next = 0; }
  if ((flags & C_MMC5) && !(was & C_MMC5)) mmc5_reset(&c->mmc5);
  if ((flags & C_N163) && !(was & C_N163)) { n163_reset(&c->n163); c->n163.next = 0; }
  if ((flags & C_5B) && !(was & C_5B)) { s5b_reset(&c->s5b); c->s5b.next = 0; }
}
B8_EXPORT(core_dc) void core_dc(Core *c, int on) {
  c->apu.dc = c->vrc6.dc = c->mmc5.dc = c->n163.dc = c->s5b.dc = c->fds.dc = on;
  if (c->mach) mach_set_dc(c->mach, on);
}
/* mute bits: slot 0 2A03, 1 VRC6, 2 VRC7, 3 FDS, 4 MMC5, 5 N163, 6 5B, 7 the machine */
B8_EXPORT(core_mute) void core_mute(Core *c, int slot, int m) {
  switch (slot) { case 0: c->apu.mute = m; break; case 1: c->vrc6.mute = m; break; case 2: c->vrc7.mute = m; break; case 3: c->fds.mute = m; break;
    case 4: c->mmc5.mute = m; break; case 5: c->n163.mute = m; break; case 6: c->s5b.mute = m; break; case 7: if (c->mach) mach_set_mute(c->mach, m); break; }
}
B8_EXPORT(core_gain) void core_gain(Core *c, int slot, double g) {
  switch (slot) { case G_2A03: c->apu.g = g; break; case G_VRC6: c->vrc6.g = g; break; case G_VRC7: c->vrc7.g = g; break; case G_FDS: c->fds.g = g; break;
    case G_MMC5: c->mmc5.g = g; break; case G_N163: c->n163.g = g; break; case G_5B: c->s5b.g = g; break; default: if (c->mach) mach_set_g(c->mach, slot, g); }
}
B8_EXPORT(core_pcm_clear) void core_pcm_clear(Core *c) { if (c->mach) mach_pcm_clear(c->mach); }
B8_EXPORT(core_pcm_add) void core_pcm_add(Core *c, int kind, const void *data, int len, double a, double b, double x) { if (c->mach) mach_pcm_add(c->mach, kind, data, len, a, b, x); }

/* a write as the CPU makes it, or one of the sequencer's pseudo addresses (render.js Renderer.write) */
B8_EXPORT(core_write) void core_write(Core *c, int a, int v, double t) {
  if (c->mach) { mach_write(c->mach, a, v, t * c->mF); return; }
  int C = c->chips;
  if (a >= 0x10000) {
    int k = a >> 16, r = a & 0xFFFF;
    if (k == 1 && (C & C_VRC7)) opll_writeReg(&c->vrc7, r, v, t);
    else if (k == 2 && (C & C_N163)) n163_writeRam(&c->n163, r, v, t);
    else if (k == 3 && (C & C_5B)) s5b_setReg(&c->s5b, r, v, t);
    return;
  }
  if (a >= 0x4000 && a <= 0x4017) apu_write(&c->apu, a, v, t);
  else if (a >= 0x4040 && a <= 0x408A) { if (C & C_FDS) fds_write(&c->fds, a, v, t); }
  else if (a >= 0x5000 && a <= 0x5015) { if (C & C_MMC5) mmc5_write(&c->mmc5, a, v, t); }
  else if (a == 0x9010 || a == 0x9030) { if (C & C_VRC7) opll_writePort(&c->vrc7, a, v, t); }
  else if (a >= 0x9000 && a <= 0xB003 && (C & C_VRC6) && (a & 0xFFF) <= 3) vrc6_write(&c->vrc6, a, v, t);
  else if (a == 0xF800 || a == 0x4800) { if (C & C_N163) n163_write(&c->n163, a, v, t); }
  else if (a == 0xC000 || a == 0xE000) { if (C & C_5B) s5b_write(&c->s5b, a, v, t); }
}
static void ends(Core *c, double len) {
  if (c->mach) { mach_end(c->mach, len * c->mF); return; }
  int C = c->chips; apu_end(&c->apu, len); vrc6_end(&c->vrc6, len);
  if (C & C_VRC7) opll_end(&c->vrc7, len); else c->vrc7.next = 0;
  if (C & C_FDS) fds_end(&c->fds, len); else c->fds.next = 0;
  if (C & C_MMC5) mmc5_end(&c->mmc5, len);
  if (C & C_N163) n163_end(&c->n163, len); else c->n163.next = 0;
  if (C & C_5B) s5b_end(&c->s5b, len); else c->s5b.next = 0;
}
/* the output stage: the high-pass(es), the low-pass, the gain and a soft knee (render.js post) */
static void post(Core *c, const float *T, float *out, int n, int sd) {
  double *F = c->fl[sd];
  double h1 = c->h1, h2 = c->h2, a = c->lpA; int raw = c->raw; double g = c->gain * c->hwG * (raw ? 1 : c->master);
  double x1 = F[0], y1 = F[1], x2 = F[2], y2 = F[3], lp = F[4], pk = 0; int i = 0;
  for (; i < c->sk; i++) { x1 = T[i]; out[i] = 0; }   /* (settling: the input followed, nothing out) */
  if (i) y1 = x2 = y2 = lp = 0;
  for (; i < n; i++) {
    double x = T[i]; double y = h1 * (y1 + x - x1); x1 = x; y1 = y;
    if (h2) { double z = h2 * (y2 + y - x2); x2 = y; y2 = z; y = z; }
    lp += a * (y - lp); double o = lp * g; double ab = o < 0 ? -o : o; if (ab > pk) pk = ab;
    if (!raw && (o > 0.8 || o < -0.8)) { double m = m_fabs(o) - 0.8; o = js_sign(o) * (0.8 + 0.2 * m_tanh(m / 0.2)); }
    out[i] = (float)o;
  }
  F[0] = x1; F[1] = y1; F[2] = x2; F[3] = y2; F[4] = lp;
  if (pk > c->pk[sd]) c->pk[sd] = pk; if (!sd && !c->stereo && pk > c->pk[1]) c->pk[1] = pk;
}
/* the block: the chips to its end (len CPU cycles), n samples into outL (and outR when wantR: a mono machine copies;
   without it stereo hardware is folded to mono). The peaks of this block: core_peak. */
B8_EXPORT(core_render) void core_render(Core *c, double len, int n, int wantR) {
  c->pk[0] = c->pk[1] = 0; c->sk = n < c->setl ? n : c->setl; c->setl -= c->sk;
  ends(c, len);
  float *T = c->tmp; memset(T, 0, 4 * n);
  if (c->mach) {
    Mach *M = c->mach;
    if (mach_mono(M)) { blip_read(&c->blipL, T, n, 1, 0); if (mach_has_filter(M)) mach_filter(M, T, n, 0, c->sr); post(c, T, c->outL, n, 0); if (wantR) memcpy(c->outR, c->outL, 4 * n); return; }
    float *R = c->tmpR; memset(R, 0, 4 * n); blip_read(&c->blipL, T, n, 1, 0); blip_read(&c->blipR, R, n, 1, 0);
    if (mach_has_filter(M)) { mach_filter(M, T, n, 0, c->sr); mach_filter(M, R, n, 1, c->sr); }
    if (wantR) { post(c, T, c->outL, n, 0); post(c, R, c->outR, n, 1); }
    else { for (int i = 0; i < n; i++) T[i] = (float)(((double)T[i] + R[i]) * 0.5); post(c, T, c->outL, n, 0); }
    return;
  }
  blip_read(&c->blip, T, n, 1, 0);
  if (c->chips & C_FDS) {
    float *Fb = c->tmpF; memset(Fb, 0, 4 * n); blip_read(&c->blipF, Fb, n, 1, 0); double a = c->fdsA, y = c->fdsLp;
    for (int i = 0; i < n; i++) { y += a * (Fb[i] - y); T[i] = (float)(T[i] + y); } c->fdsLp = y;
  }
  post(c, T, c->outL, n, 0);
  if (wantR) memcpy(c->outR, c->outL, 4 * n);
}

/* a channel's level for the mixer's meters (kind 0: the VRC7; else mach_lv) */
B8_EXPORT(core_lv) double core_lv(Core *c, int kind, int ch) { if (kind == 0) return opll_lv(&c->vrc7, ch); return c->mach ? mach_lv(c->mach, kind, ch) : -1; }

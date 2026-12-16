/* BIT8YTE — the Famicom Disk System's sound (fds.js): the wavetable voice and its frequency modulator. */
#include "chips.h"
static const int MVOL[4] = { 30, 20, 15, 12 };
static const int MODD[8] = { 0, 1, 2, 4, 0, -4, -2, -1 };
#define K (2.4 * (95.88 / (8128.0 / 15 + 100)) / (63 * 32 * 30))

void fds_reset(Fds *c) {
  Blip *b = c->bus; int mute = c->mute, dc = c->dc; double g = c->g;
  memset(c, 0, sizeof *c); c->bus = b; c->mute = mute; c->dc = dc; c->g = g;
  c->halt = 1; c->vDirect = 1; c->mDirect = 1; c->mHalt = 1; c->espd = 0xE8; c->lastG = -1;
}
void fds_init(Fds *c, Blip *bus) { memset(c, 0, sizeof *c); c->bus = bus; c->g = 1; fds_reset(c); }
static int modPitch(Fds *c) {
  if (c->mGain == 0) return c->pitch;
  int x = c->cnt >= 64 ? c->cnt - 128 : c->cnt;
  int t = x * c->mGain; int r = t & 15; t >>= 4;
  if (r > 0 && !(t & 0x80)) t += x < 0 ? -1 : 2;
  if (t >= 192) t -= 256; else if (t < -64) t += 256;
  t = c->pitch * t; int r2 = t & 0x3F; t >>= 6; if (r2 >= 32) t += 1;
  int p = c->pitch + t; return p > 0 ? p : 0;
}
static void envTick(Fds *c) {
  int per = 8 * (c->espd + 1);
  if (!c->envOff && c->espd) {
    if (!c->vDirect && --c->vT <= 0) { c->vT = (double)per * (c->vSpd + 1) / 16; if (c->vUp) { if (c->vGain < 32) c->vGain++; } else if (c->vGain > 0) c->vGain--; }
    if (!c->mDirect && --c->mT <= 0) { c->mT = (double)per * (c->mSpd + 1) / 16; if (c->mUp) { if (c->mGain < 32) c->mGain++; } else if (c->mGain > 0) c->mGain--; }
  }
}
static double level(Fds *c) {
  if (c->wren) return c->hold;
  int g = c->vGain < 32 ? c->vGain : 32;
  return (double)c->wave[c->wpos] * g * MVOL[c->mvol];
}
static double mean(Fds *c, double L) {
  if (c->wren || c->halt || !c->pitch) return L;
  if (!c->wmOk) { double m = 0; for (int j = 0; j < 64; j++) m += c->wave[j]; c->wm = m / 64; c->wmOk = 1; }
  return c->wm * (c->vGain < 32 ? c->vGain : 32) * MVOL[c->mvol];
}
static void emit(Fds *c, double t) {
  double L = level(c); c->hold = L;
  double o = c->mute & 1 ? 0 : (c->dc ? L - mean(c, L) : L) * K * c->g;
  if (o != c->out) { blip_add(c->bus, t, o - c->out); c->out = o; }
}
static void run(Fds *c, double tEnd) {
  while (c->next < tEnd) {
    double t = c->next; c->next += 16;
    envTick(c);
    if (!c->mHalt && c->mf) {
      c->macc += c->mf;
      while (c->macc >= 4096) { c->macc -= 4096; int d = c->mtab[c->mpos >> 1]; c->mpos = (c->mpos + 1) & 63; c->cnt = d == 4 ? 0 : (c->cnt + MODD[d]) & 0x7F; }
    }
    if (c->halt || c->wren) continue;
    int p = modPitch(c); if (!p) continue;
    c->wacc += p; int moved = 0;
    while (c->wacc >= 4096) { c->wacc -= 4096; c->wpos = (c->wpos + 1) & 63; moved = 1; }
    if (moved || c->vGain != c->lastG) { c->lastG = c->vGain; emit(c, t); }
  }
}
void fds_write(Fds *c, int a, int v, double t) {
  run(c, t);
  if (a >= 0x4040 && a <= 0x407F) { if (c->wren) { c->wave[a - 0x4040] = v & 63; c->wmOk = 0; } return; }
  int per = 8 * (c->espd + 1);
  switch (a) {
    case 0x4080: c->vDirect = !!(v & 0x80); c->vUp = !!(v & 0x40); c->vSpd = v & 63; if (c->vDirect) c->vGain = v & 63; c->vT = (double)per * (c->vSpd + 1) / 16; break;
    case 0x4082: c->pitch = (c->pitch & 0xF00) | v; break;
    case 0x4083: c->pitch = (c->pitch & 0xFF) | ((v & 15) << 8); c->halt = !!(v & 0x80); c->envOff = !!(v & 0x40); if (c->halt) { c->wacc = 0; c->wpos = 0; } break;
    case 0x4084: c->mDirect = !!(v & 0x80); c->mUp = !!(v & 0x40); c->mSpd = v & 63; if (c->mDirect) c->mGain = v & 63; c->mT = (double)per * (c->mSpd + 1) / 16; break;
    case 0x4085: c->cnt = v & 0x7F; break;
    case 0x4086: c->mf = (c->mf & 0xF00) | v; break;
    case 0x4087: c->mf = (c->mf & 0xFF) | ((v & 15) << 8); c->mHalt = !!(v & 0x80); if (c->mHalt) c->macc = 0; break;
    case 0x4088: if (c->mHalt) { c->mtab[c->mw] = v & 7; c->mw = (c->mw + 1) & 31; c->mpos = (c->mw * 2) & 63; } break;
    case 0x4089: c->wren = !!(v & 0x80); c->mvol = v & 3; break;
    case 0x408A: c->espd = v; break;
  }
  emit(c, t);
}
void fds_end(Fds *c, double len) { run(c, len); c->next -= len; }

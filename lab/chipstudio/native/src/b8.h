/* BIT8YTE — the sound engine in C: the chips, the band-limited output buffers and the output stage, the same code
   for the page (WebAssembly, build.sh) and, later, the native apps. It is a line-by-line port of the scripts in js/core and plays
   the same samples: every value is kept in the type the script keeps it in (a JS number is a double, a Float32Array
   slot a float, an Int16Array slot an int16_t ...), the arithmetic is done in the same order, and in WebAssembly the
   transcendental functions are the page's own Math (imported), so the output is bit for bit the script's.
   Written for this project (Apache-2.0 like the rest of BIT8YTE's code); the parts that follow other people's work
   say so in their files (vrc7.c: emu2413, MIT; fm4.c / opn.c / x68k.c: ymfm, BSD-3; msx.c: ayumi's DAC table, MIT). */
#ifndef B8_H
#define B8_H
#include <stdint.h>
#include <stddef.h>

#if defined(__wasm__)
#define B8_IMPORT(name) __attribute__((import_module("m"), import_name(#name)))
B8_IMPORT(sin) double m_sin(double);
B8_IMPORT(cos) double m_cos(double);
B8_IMPORT(tan) double m_tan(double);
B8_IMPORT(exp) double m_exp(double);
B8_IMPORT(log) double m_log(double);
B8_IMPORT(log2) double m_log2(double);
B8_IMPORT(pow) double m_pow(double, double);
B8_IMPORT(tanh) double m_tanh(double);
B8_IMPORT(random) double m_random(void);
#define m_sqrt __builtin_sqrt
#define m_floor __builtin_floor
#define m_ceil __builtin_ceil
#define m_trunc __builtin_trunc
#define m_fabs __builtin_fabs
#define B8_EXPORT(name) __attribute__((export_name(#name)))
void *memset(void *d, int c, size_t n);
void *memcpy(void *d, const void *s, size_t n);
void *memmove(void *d, const void *s, size_t n);
#else
#include <math.h>
#include <string.h>
#include <stdlib.h>
#define m_sin sin
#define m_cos cos
#define m_tan tan
#define m_exp exp
#define m_log log
#define m_log2 log2
#define m_pow pow
#define m_tanh tanh
#define m_random() ((double)rand() / ((double)RAND_MAX + 1))
#define m_sqrt sqrt
#define m_floor floor
#define m_ceil ceil
#define m_trunc trunc
#define m_fabs fabs
#define B8_EXPORT(name)
#endif

#define PI 3.141592653589793
/* JS's Math.round: the nearest integer, halves up */
static inline double js_round(double x) { double f = m_floor(x); return x - f >= 0.5 ? f + 1 : f; }
static inline double js_min(double a, double b) { return a < b ? a : b; }
static inline double js_max(double a, double b) { return a > b ? a : b; }
static inline double js_sign(double x) { return x > 0 ? 1 : x < 0 ? -1 : x; }
/* JS's ToInt32 (x | 0, x >> 0) of a double */
static inline int32_t toi32(double x) {
  if (!(x == x) || x == 1.0 / 0.0 || x == -1.0 / 0.0) return 0;
  double t = m_trunc(x);
  if (t >= -2147483648.0 && t <= 2147483647.0) return (int32_t)t;
  double m = t - 4294967296.0 * m_floor(t / 4294967296.0);   // 0 .. 2^32
  return (int32_t)(uint32_t)m;
}
/* a JS % of doubles (the sign of the dividend) */
static inline double js_mod(double a, double b) { double q = m_trunc(a / b); double r = a - q * b; if (r != 0 && ((r < 0) != (a < 0))) r += (a < 0 ? -1 : 1) * m_fabs(b); return r; }

/* memory */
void *b8_alloc(size_t n);       /* zeroed */
void b8_free(void *p);

/* ---------------- the band-limited output buffer (blip.js) ---------------- */
#define BLIP_PH 64
#define BLIP_TAPS 16
#define BLIP_HALF 8
typedef struct Resamp { double r, sr, per; int n, ph; double delay; float *k; } Resamp;
typedef struct Blip {
  double f, sr; int size;
  float *buf; double acc;
  float *ibuf; int ibufLen;
  Resamp R; int hasR;
} Blip;
void blip_init(Blip *b, double clock, double sr, int size);
void blip_done(Blip *b);
void blip_add(Blip *b, double t, double d);
void blip_imp(Blip *b, double t, double v, double per);
void blip_imp2(Blip *b, Blip *c, double t, double vl, double vr, double per);
void blip_read(Blip *b, float *out, int n, double g, int off);
void blip_clear(Blip *b);

/* a sink for chips that write into one or two Blips (the splitters of the machines: "both") */
typedef struct Bus { Blip *a, *b; } Bus;
static inline void bus_add(const Bus *s, double t, double d) { blip_add(s->a, t, d); if (s->b) blip_add(s->b, t, d); }
static inline void bus_imp(const Bus *s, double t, double v, double per) { if (s->b) blip_imp2(s->a, s->b, t, v, v, per); else blip_imp(s->a, t, v, per); }

#define CPU_CLOCK 1789773.0
#endif

/* ngcore — a small wasm front end over Geolith (BSD-3-Clause, Rupert Carmichael) for BITBOX CONSOLE.
   Cartridge mode only, Neo Geo AES (home console), raw YM2610 output (~55.9 kHz stereo). */
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include "geo.h"
#include "geo_lspc.h"
#include "geo_mixer.h"
#include "geo_neo.h"
#include "geo_m68k.h"
#include "geo_rtc.h"

#define EXPORT __attribute__((used, visibility("default")))

static uint32_t vbuf[LSPC_WIDTH * LSPC_SCANLINES];
static uint32_t rgba[LSPC_WIDTH * 224];
static int16_t abuf[4096];
static size_t asamps;
static unsigned pad[2] = { 0xff, 0xff }, stat = 0x0f, stat_a = 0x1f, systype = 0xc0;
static uint8_t *bios, *rom;
static size_t biossz, romsz;

static void nolog(int l, const char *f, ...) { (void)l; (void)f; }
static void cb_audio(size_t n) { asamps = n >> 1; }
static unsigned in_js(unsigned p) { return pad[p & 1]; }
static unsigned in_stat_a(void) { return stat_a; }   /* coins and service, active low (ng_set_input) */
static unsigned in_stat_b(void) { return stat & 0x0f; }   /* a memory card in, not write-protected (the game keeps its records there) */
static unsigned in_sys(void) { return systype; }      /* bit 7: the test button (active low) */
static unsigned in_dip(void) { return 0xff; }

EXPORT uint8_t *ng_alloc(size_t n) { return malloc(n); }
EXPORT void ng_free(void *p) { free(p); }

/* bios: a zip with neo-epo.bin, 000-lo.lo, sfix.sfix, sm1.sm1 (nullbios). rom: a .neo file. */
EXPORT int ng_load(uint8_t *biosz, size_t bsz, uint8_t *neo, size_t nsz) {
    geo_log_set_callback(nolog);
    geo_rtc_set_callback(NULL);
    geo_lspc_set_buffer(vbuf);
    geo_mixer_set_buffer(abuf);
    geo_mixer_set_callback(cb_audio);
    geo_set_region(REGION_US);
    geo_set_system(SYSTEM_AES);
    geo_mixer_init();
    geo_mixer_set_raw(1);
    geo_init();
    if (!geo_bios_load_mem(biosz, bsz)) return 0;
    if (!geo_neo_load(neo, nsz)) return 0;
    bios = biosz; biossz = bsz; rom = neo; romsz = nsz;
    geo_input_set_callback(0, in_js);
    geo_input_set_callback(1, in_js);
    geo_input_sys_set_callback(0, in_stat_a);
    geo_input_sys_set_callback(1, in_stat_b);
    geo_input_sys_set_callback(2, in_sys);
    geo_input_sys_set_callback(3, in_dip);
    geo_input_sys_set_callback(4, in_dip);
    geo_lspc_set_sprlimit(96);
    geo_lspc_set_palette(0);              /* the console's resistor network, like the real hardware */
    geo_reset(1);
    return 1;
}
/* bits (1 = pressed): up 1 down 2 left 4 right 8 A 16 B 32 C 64 D 128 START 256 SELECT 512, and on player 1 the
   cabinet's own (the game's own test mode and coins, こあ2 2026-12-15): COIN 1024 on REG_STATUS_A bit 3 (an MVS's coin
   slot 3: nullbios watches slots 1 and 2 and resets to the title on a coin there), SERVICE 2048 on bit 2, TEST 4096 on
   REG_SYSTYPE bit 7, as on an MVS board */
EXPORT void ng_set_input(int p, unsigned m) {
    pad[p & 1] = ~m & 0xff;
    if (!p) {
        stat_a = 0x1f & ~((m & 1024 ? 8 : 0) | (m & 2048 ? 4 : 0));
        systype = m & 4096 ? 0x40 : 0xc0;
    }
    unsigned s = stat;
    unsigned st = p ? 0x04 : 0x01, se = p ? 0x08 : 0x02;
    if (m & 256) s &= ~st; else s |= st;
    if (m & 512) s &= ~se; else s |= se;
    stat = s;
}
/* run-ahead (as the Mega Drive core's md_set_skip; こあ2 2026-12-13「スマホはまだ熱くなる」): 1 = the next frame's
   picture is never shown — nothing is drawn or converted (geo_lspc_set_novid keeps the sprite line buffers as drawing
   would where the next frame reads them), so the frames shown stay the same, bit for bit. Reset after each frame */
static unsigned skip = 0;
EXPORT void ng_set_skip(unsigned s) { skip = s; }
EXPORT void ng_run_frame(void) {
    unsigned sk = skip; skip = 0;
    geo_lspc_set_novid(sk == 1);
    geo_exec();
    geo_lspc_set_novid(0);
    geo_lspc_set_lastline(geo_lspc_line_now());
    if (sk == 1) return;
    /* XRGB8888 words -> RGBA bytes: the 224 visible lines (raster lines 16..239) start 24 lines down the buffer
       (Geolith draws line n at row n + 8: libretro.c crops 8 + 16 at the top) */
    const uint32_t *s = vbuf + LSPC_WIDTH * 24;
    for (int i = 0; i < LSPC_WIDTH * 224; ++i) {
        uint32_t c = s[i];
        rgba[i] = 0xff000000u | ((c & 0xff) << 16) | (c & 0xff00) | ((c >> 16) & 0xff);
    }
}
EXPORT uint32_t *ng_framebuffer(void) { return rgba; }
EXPORT int ng_width(void) { return LSPC_WIDTH; }
EXPORT int ng_height(void) { return 224; }
EXPORT int ng_fps_x1000(void) { return (int)(FRAMERATE_AES * 1000); }
EXPORT int16_t *ng_audio(void) { return abuf; }
EXPORT int ng_audio_frames(void) { return (int)asamps; }
EXPORT int ng_audio_rate_x1000(void) { return 55943490; }
EXPORT void ng_reset(void) { geo_reset(0); }
EXPORT const void *ng_ram(void) { return geo_mem_ptr(GEO_MEMTYPE_MAINRAM, NULL); }
EXPORT const void *ng_vram(void) { return geo_mem_ptr(GEO_MEMTYPE_VRAM, NULL); }
EXPORT void *ng_memcard(void) { return geo_mem_ptr(GEO_MEMTYPE_MEMCARD, NULL); }   /* 2 KB, kept by the page */
EXPORT size_t ng_state_size(void) { return geo_state_size(); }
EXPORT const void *ng_state_save(void) { return geo_state_save_raw(); }
EXPORT int ng_state_load(const void *p) { return geo_state_load_raw(p); }

/* ngcore: cartridge-only build, the Neo Geo CD side of Geolith is left out. */
#include <stdint.h>
#include <stddef.h>
void geo_cd_irq_clear(uint8_t b) { (void)b; }
uint8_t geo_cd_irq_pending(void) { return 0; }
void geo_cd_frame_end(void) {}
void geo_cd_init(void) {}
void geo_cd_reset(void) {}
void geo_cd_tick(unsigned m) { (void)m; }
unsigned geo_cd_m68k_read_8(unsigned a) { (void)a; return 0xff; }
unsigned geo_cd_m68k_read_16(unsigned a) { (void)a; return 0xffff; }
void geo_cd_m68k_write_8(unsigned a, unsigned v) { (void)a; (void)v; }
void geo_cd_m68k_write_16(unsigned a, unsigned v) { (void)a; (void)v; }
int geo_cd_vbl_enabled(void) { return 0; }
void geo_cd_set_vbl_pending(void) {}
void geo_cd_read_cdda(int16_t *o, size_t n) { (void)o; (void)n; }
void geo_cd_state_load(uint8_t *s, unsigned v) { (void)s; (void)v; }
void geo_cd_state_save(uint8_t *s) { (void)s; }
const void *geo_cd_bram_ptr(void) { return 0; }

/* GHOST TRAIN (NEOGEO) — the hardware: registers, VRAM, palettes, the sound latch. */
#ifndef NG_H
#define NG_H
typedef unsigned char u8; typedef signed char s8; typedef unsigned short u16; typedef signed short s16;
#ifdef HOST   /* (tools/physcheck.js builds the logic on the PC to check it against the browser version) */
typedef unsigned int u32; typedef signed int s32;
#else
typedef unsigned long u32; typedef signed long s32;
#endif
#define REG8(a)  (*(volatile u8 *)(a))
#define REG16(a) (*(volatile u16 *)(a))
#define REG_P1CNT    REG8(0x300000)
#define REG_DIPSW    REG8(0x300001)   /* write: kick the watchdog */
#define REG_SOUND    REG8(0x320000)
#define REG_STATUS_A REG8(0x320001)
#define REG_P2CNT    REG8(0x340000)
#define REG_STATUS_B REG8(0x380000)
#define REG_VRAMADDR REG16(0x3C0000)
#define REG_VRAMRW   REG16(0x3C0002)
#define REG_VRAMMOD  REG16(0x3C0004)
#define REG_LSPCMODE REG16(0x3C0006)
#define REG_TIMERHI  REG16(0x3C0008)
#define REG_TIMERLO  REG16(0x3C000A)
#define REG_IRQACK   REG16(0x3C000C)
#define REG_NOSHADOW REG8(0x3A0001)
#define REG_CRTFIX   REG8(0x3A001B)   /* fix tiles from the cartridge */
#define REG_PALBANK0 REG8(0x3A001F)   /* the palette bank the CPU writes and the screen shows */
#define REG_PALBANK1 REG8(0x3A000F)
#define PALRAM ((volatile u16 *)0x400000)
#define BACKDROP REG16(0x401FFE)
/* VRAM (words): SCB1 sprite tiles 0x0000 (64 words a sprite), fix map 0x7000 (32 rows a column), SCB2 shrink 0x8000,
   SCB3 y/sticky/size 0x8200, SCB4 x 0x8400 */
#define SCB1(n) ((u16)((n) << 6))
#define SCB2 0x8000
#define SCB3 0x8200
#define SCB4 0x8400
#define FIXMAP 0x7000
static inline void vram_at(u16 a) { REG_VRAMADDR = a; }
static inline void vram_put(u16 v) { REG_VRAMRW = v; }
static inline void watchdog(void) { REG_DIPSW = 0; }
/* the console's buttons (REG_P1CNT, active low there): pad_read turns them into the game's B_* bits (md.h) */
#define NGB_UP 0x01
#define NGB_DN 0x02
#define NGB_LF 0x04
#define NGB_RT 0x08
#define NGB_A  0x10
#define NGB_B  0x20
#define NGB_C  0x40
#define NGB_D  0x80
#define REG_LINE ((REG_LSPCMODE >> 7) & 0x1FF)   /* the raster line now (0xF8..0x1FF; the picture is 0x110..0x1EF) */
#endif

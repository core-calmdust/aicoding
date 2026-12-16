/* GHOST TRAIN (NEOGEO) — the 68000's side of the sound: one-byte commands to the Z80 driver (z80/snd.c) through the
   sound latch. Each is answered on the reply latch (a counter that changes), so the next never overwrites it. */
#include "snd.h"
#undef REG_SOUND
#define REG_SOUND (*(volatile u8 *)0x320000)
static u8 cur = 0xFF;
static void send(u8 b) {
#ifdef NOSND
  (void)b; return;
#else
  u8 r0 = REG_SOUND; u16 n;
  REG_SOUND = b;
  for (n = 0; n < 3000 && REG_SOUND == r0; n++) { }
#endif
}
void snd_init(void) { u16 n; for (n = 0; n < 60000 && !(REG_SOUND & 0x80); n++) { } }   /* the Z80 says it is ready */
void snd_vblank(void) { }
u8 snd_mute;   /* the HOW TO PLAY demonstration with DEMO SOUND OFF (howto.c) */
void snd_play(u8 song) { if (snd_mute) return; cur = song; send(0x10 + song); }
void snd_stop(void) { cur = 0xFF; send(0x20); }
void snd_sfx(u8 id) { if (!snd_mute) send(0x40 + id); }
void snd_tempo(u16 t) { send(t != 256 ? 0x23 : 0x24); }
void snd_pause(u8 on) { send(on ? 0x21 : 0x22); }
u8 snd_playing(void) { return cur != 0xFF; }
